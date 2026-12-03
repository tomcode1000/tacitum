// The auditor's verifier on an opened record, and the funding facts it is given. Offline: public
// records are pre-seeded in the cache. The pool-funded path (on-chain deposit, approval and
// withdraw) is checked live; its saved output is evidence/audit-verify-*.txt.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "tacitum-auditv-"));
process.env.TACITUM_HOME = HOME;
process.env.TACITUM_KEYS = path.join(HOME, "keys");
globalThis.fetch = async () => new Response("", { status: 404 }); // anything not seeded is unpublished
const { verifyRecord, fundingFor } = await import("../src/audit.js");

const PAYER = "0x1111111111111111111111111111111111111111";
const sig = (n) => `0x${String(n).padStart(64, "0")}`;
function seed(signal, wallet) {
  const dir = path.join(HOME, "cache", "signals");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${signal}.json`), JSON.stringify({ signal: { wallet_address: wallet } }));
}
const record = (signals) => ({
  payer: PAYER,
  calls: [
    { real: true, party: "Tesco PLC", answers: [{ check: "sanctions", signal: signals[0] }, { check: "registry", signal: signals[1] }] },
    { real: false, party: "Next PLC", answers: [{ check: "sanctions", signal: signals[2] }] },
  ],
  funding: { fundingTx: "0xfeedbeef00", funder: "0xDesk" },
});

test("every receipt, real and decoy, must be a public record paid by the payer", async () => {
  [1, 2, 3].forEach((n) => seed(sig(n), PAYER.toUpperCase().replace("0X", "0x")));
  const r = await verifyRecord(record([sig(1), sig(2), sig(3)]));
  assert.equal(r.pass, true);
  assert.equal(r.lines.length, 4);
  assert.match(r.lines[0].what, /^REAL  Tesco PLC/);
  assert.match(r.lines[2].what, /^decoy Next PLC/);
  assert.match(r.lines[3].what, /funded directly by 0xDesk.*not pool-funded/, "direct funding is stated, not hidden");
});

test("a receipt paid by another wallet, or missing from the feed, fails the record", async () => {
  seed(sig(11), "0x2222222222222222222222222222222222222222");
  const r = await verifyRecord(record([sig(1), sig(11), sig(99)]));
  assert.equal(r.pass, false);
  assert.deepEqual(r.lines.slice(0, 3).map((l) => l.pass), [true, false, false]);
});

test("funding facts come from the payer's saved key record", async () => {
  fs.mkdirSync(process.env.TACITUM_KEYS, { recursive: true });
  const pool = { pool: "0xPoolPoolPoolPoolPoolPoolPoolPoolPoolPool", deployBlock: 100 };
  fs.writeFileSync(path.join(process.env.TACITUM_KEYS, "0xDirect.json"), JSON.stringify({ funder: "0xDesk", fundingTx: "0x01", amountUsd: 0.4 }));
  const notePath = path.join(HOME, "note.json");
  fs.writeFileSync(notePath, JSON.stringify({ commitment: "5", nullifier: "1", secret: "2", nullifierHash: "6", depositor: "0xDesk", depositTx: "0x02", extra: "not copied" }));
  fs.writeFileSync(path.join(process.env.TACITUM_KEYS, "0xPooled.json"), JSON.stringify({ funder: pool.pool.toLowerCase(), fundingTx: "0x03", amountUsd: 1, note: notePath }));

  assert.deepEqual(await fundingFor("0xUnknown", pool), { known: false });
  assert.deepEqual(await fundingFor("0xDirect", pool), { viaPool: false, funder: "0xDesk", fundingTx: "0x01", amountUsd: 0.4 });
  const pooled = await fundingFor("0xPooled", pool);
  assert.equal(pooled.viaPool, true);
  assert.equal(pooled.withdrawTx, "0x03");
  assert.equal(pooled.poolDeployBlock, 100);
  assert.deepEqual(Object.keys(pooled.note).sort(), ["commitment", "depositTx", "depositor", "nullifier", "nullifierHash", "secret"], "only the note fields the auditor needs");
});
