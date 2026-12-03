// The paid Telegraph client, against a fake node: how a 402 is answered with a signed escrow
// message, the per-payment price cap, retries, the 422 resend, and the public-record cache.
// Offline: global fetch is replaced for the whole file.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { verifyMessage } from "viem";

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "tacitum-tg-"));
process.env.TACITUM_HOME = HOME;
process.env.TELEGRAPH_NODE = "https://node.test";
const { createClient, publicRecord } = await import("../src/telegraph.js");

const account = privateKeyToAccount(generatePrivateKey());
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
const NODE_DATE = "Wed, 02 Dec 2026 10:00:00 GMT";
const challenge = (amount = "10000", scheme = "escrow") =>
  new Response("{}", {
    status: 402,
    headers: {
      Date: NODE_DATE,
      "PAYMENT-REQUIRED": b64({ accepts: [{ scheme, amount, payTo: "0xMiner", extra: { message: "pay {from} nonce {nonce} after {validAfter} before {validBefore}" } }] }),
    },
  });
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });

let calls;
let script;
beforeEach(() => {
  calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const next = script.shift();
    if (!next) throw new Error(`unexpected fetch ${url}`);
    return typeof next === "function" ? next(url, init) : next;
  };
});

test("a 402 is answered with a signed escrow message, timed by the node's clock", async () => {
  script = [challenge(), json({ result: { matched: false }, signal_hash: "0xabc" }, 200, { "X-TELEGRAPH-RECEIPT": b64({ id: 7 }) })];
  const c = createClient(account);
  const r = await c.ask("SANCTIONS_SCREENING_MATCH_GENERAL", { name: "Acme" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.receipt, { id: 7 });
  assert.equal(calls[0].url, "https://node.test/engine/v1/ask");
  assert.deepEqual(JSON.parse(calls[0].init.body), { intent: "SANCTIONS_SCREENING_MATCH_GENERAL", params: { name: "Acme" } });
  const pay = JSON.parse(Buffer.from(calls[1].init.headers["X-PAYMENT"], "base64").toString());
  assert.equal(pay.scheme, "escrow");
  assert.equal(pay.payload.authorization.from, account.address.toLowerCase());
  const nodeNow = Date.parse(NODE_DATE) / 1000;
  assert.equal(pay.payload.authorization.validAfter, String(nodeNow - 30), "the node's Date header, not the local clock");
  assert.equal(pay.payload.authorization.validBefore, String(nodeNow + 85), "inside the node's 2-minute window");
  const { authorization: au, signature } = pay.payload;
  const message = `pay ${au.from} nonce ${au.nonce} after ${au.validAfter} before ${au.validBefore}`;
  assert.equal(await verifyMessage({ address: account.address, message, signature }), true, "the signature is the payer's");
});

test("a price over the per-payment cap is refused before anything is signed", async () => {
  script = [challenge("200000"), challenge("200000"), challenge("200000")];
  const r = await createClient(account, { maxPerPayment: "100000" }).ask("X", {});
  assert.equal(r.ok, false);
  assert.match(r.data.error, /over the cap 100000/);
  assert.equal(calls.some((c) => c.init.headers?.["X-PAYMENT"]), false, "no paid request was ever sent");
});

test("a 402 without an escrow offer is returned as is, unpaid", async () => {
  script = [challenge("1", "exact"), challenge("1", "exact"), challenge("1", "exact")];
  const r = await createClient(account).ask("X", {});
  assert.equal(r.ok, false);
  assert.equal(r.status, 402);
  assert.equal(calls.every((c) => !c.init.headers?.["X-PAYMENT"]), true);
});

test("insufficient escrow stops the run instead of retrying into refusals", async () => {
  script = [challenge(), json({ reason: "Insufficient escrow balance" }, 402)];
  await assert.rejects(createClient(account).ask("X", {}), /escrow refused/);
});

test("dropped connections are retried, then reported as status 0 without throwing", async () => {
  const drop = () => { throw Object.assign(new Error("fetch failed"), { cause: { code: "ECONNRESET" } }); };
  script = [drop, drop, drop];
  const r = await createClient(account).ask("X", {});
  assert.deepEqual({ ok: r.ok, status: r.status, error: r.data.error }, { ok: false, status: 0, error: "ECONNRESET" });
  assert.equal(calls.length, 3, "two retries");
});

test("a predicted failure (unpaid 422) is resent once with acknowledge_warnings", async () => {
  script = [json({ warnings: ["param too long"] }, 422), json({ result: { ok: 1 } })];
  const r = await createClient(account).askMiner(731002, "X", { name: "Acme" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.warnings, ["param too long"]);
  assert.equal(calls[1].url, "https://node.test/engine/v1/ask/731002");
  assert.equal(JSON.parse(calls[1].init.body).acknowledge_warnings, true);
});

test("public records are fetched once and then served from the cache", async () => {
  const h = `0x${"ab".repeat(32)}`;
  script = [json({ signal: { wallet_address: "0xP" } })];
  assert.deepEqual(await publicRecord(h), { signal: { wallet_address: "0xP" } });
  assert.equal(calls[0].url, `https://node.test/engine/v1/signal/${h}`);
  assert.deepEqual(await publicRecord(h), { signal: { wallet_address: "0xP" } });
  assert.equal(calls.length, 1, "second read comes from disk");
  assert.equal(fs.existsSync(path.join(HOME, "cache", "signals", `${h}.json`)), true);
});

test("a record not yet published is null with no wait, and is not cached", async () => {
  const h = `0x${"cd".repeat(32)}`;
  script = [new Response("", { status: 404 })];
  assert.equal(await publicRecord(h), null);
  assert.equal(fs.existsSync(path.join(HOME, "cache", "signals", `${h}.json`)), false);
});
