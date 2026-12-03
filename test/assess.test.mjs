// The counterparty assessment: which miners get paid, how answers become verdicts, and how
// every receipt is re-checked against the public record. Offline: a fake Telegraph client
// answers the questions, and the public records are pre-seeded in the on-disk cache.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "tacitum-assess-"));
process.env.TACITUM_HOME = HOME;
const { CHECKS, ADVERSE_MINER, runCheck, judge, assess } = await import("../src/assess.js");
const { renderMemo } = await import("../src/memo.js");

const PAYER = "0x1111111111111111111111111111111111111111";
const ok = (result, extra = {}) => ({ ok: true, status: 200, data: { result, miner_name: "m", cost_usd: "0.01", signal_hash: extra.signal, ...extra.data }, payment: extra.tx ? { transaction: extra.tx } : null, receipt: null });
const fail = (status = 503, error = "down") => ({ ok: false, status, data: { error }, payment: null, receipt: null });

// A client whose answers are scripted per miner id; it records every paid ask in order.
function fakeClient(byMiner) {
  const asked = [];
  return {
    payer: PAYER,
    asked,
    askMiner: async (minerId, intent, params) => {
      asked.push({ minerId, intent, params });
      const r = byMiner[minerId];
      return typeof r === "function" ? r(params) : r ?? fail(404, "no such miner");
    },
  };
}
const check = (answers) => ({ answers });
const a = (result, minerId = 1) => ({ ok: true, minerId, result });

test("sanctions are asked of miners in order until two give a definite answer", async () => {
  const [m1, m2, m3] = CHECKS.sanctions.miners;
  const c = fakeClient({ [m1]: ok({ matched: false }), [m2]: ok({ matched: null }), [m3]: ok({ matched: "no" }) });
  const r = await runCheck(c, CHECKS.sanctions, { name: "Barclays PLC", jurisdiction: "GB" });
  assert.deepEqual(c.asked.map((x) => x.minerId), [m1, m2, m3], "a null answer does not count toward the two");
  assert.deepEqual(r.params, { name: "Barclays PLC" });
});

test("sanctions stop paying once two miners have answered definitely", async () => {
  const [m1, m2] = CHECKS.sanctions.miners;
  const c = fakeClient({ [m1]: ok({ matched: false }), [m2]: ok({ matched: false }) });
  await runCheck(c, CHECKS.sanctions, { name: "X", jurisdiction: "GB" });
  assert.equal(c.asked.length, 2, "the third miner is not paid");
});

test("registry stops after two usable answers; news stops at the first answer", async () => {
  const [r1, r2] = CHECKS.registry.miners;
  const c = fakeClient({ [r1]: ok({ active: true }), [r2]: ok({ active: "yes" }) });
  await runCheck(c, CHECKS.registry, { name: "X", jurisdiction: "GB" });
  assert.equal(c.asked.length, 2);
  const [n1, n2] = CHECKS.news.miners;
  const c2 = fakeClient({ [n1]: fail(), [n2]: ok({ result_count: 3, brief: "x" }) });
  const r = await runCheck(c2, CHECKS.news, { name: "X", jurisdiction: "GB" });
  assert.deepEqual(c2.asked.map((x) => x.minerId), [n1, n2], "falls back past a failed miner, then stops");
  assert.equal(r.answers[0].ok, false);
  assert.equal(r.answers[0].costUsd, 0, "a failed call costs nothing");
  assert.equal(r.answers[1].costUsd, 0.01);
});

test("an answer with a null result is not counted as an answer", async () => {
  const [n1, n2] = CHECKS.news.miners;
  const c = fakeClient({ [n1]: ok(null), [n2]: ok({ result_count: 1 }) });
  const r = await runCheck(c, CHECKS.news, { name: "X", jurisdiction: "GB" });
  assert.equal(r.answers[0].ok, false);
  assert.equal(c.asked.length, 2);
});

const base = () => ({
  sanctions: check([a({ matched: false }), a({ matched: false })]),
  registry: check([a({ active: true })]),
  filings: check([a({ filing_count: 4 })]),
  news: check([a({ answer: "No adverse media found", result_count: 0 }, ADVERSE_MINER)]),
});

test("judge: two definite clears and a clean adverse-media screen give CLEAR", () => {
  assert.deepEqual(judge(base()), { overall: "CLEAR", verdicts: { sanctions: "CLEAR", registry: "CLEAR", filings: "INFO", news: "CLEAR" } });
});

test("judge: any sanctions match is a FLAG, whatever the other miner said", () => {
  const c = base();
  c.sanctions = check([a({ matched: false }), a({ matched: "match" })]);
  assert.equal(judge(c).verdicts.sanctions, "FLAG");
  assert.equal(judge(c).overall, "FLAG");
});

test("judge: one clear is not enough, and a null answer neither clears nor blocks", () => {
  const c = base();
  c.sanctions = check([a({ matched: false }), a({ matched: null })]);
  assert.equal(judge(c).verdicts.sanctions, "REVIEW");
  assert.equal(judge(c).overall, "REVIEW");
  c.sanctions = check([a({ matched: false }), a({ matched: null }), a({ matched: "clear" })]);
  assert.equal(judge(c).verdicts.sanctions, "CLEAR");
});

test("judge: an inactive registry entry is a FLAG; no registry answer is REVIEW", () => {
  const c = base();
  c.registry = check([a({ active: true }), a({ active: false })]);
  assert.equal(judge(c).verdicts.registry, "FLAG");
  c.registry = check([{ ok: false, minerId: 1, result: null }]);
  assert.equal(judge(c).verdicts.registry, "REVIEW");
  c.filings = check([]);
  assert.equal(judge(c).verdicts.filings, "REVIEW");
});

test("judge: the adverse-media miner's items found are a FLAG; an unclear answer is REVIEW", () => {
  const c = base();
  c.news = check([a({ answer: "2 adverse items", result_count: 2 }, ADVERSE_MINER)]);
  assert.equal(judge(c).verdicts.news, "FLAG");
  c.news = check([a({ answer: "?", result_count: 0 }, ADVERSE_MINER)]);
  assert.equal(judge(c).verdicts.news, "REVIEW");
});

test("judge: for general news, no sources is REVIEW, adverse words are a FLAG", () => {
  const c = base();
  c.news = check([a({ brief: "Quarterly results", result_count: 0 }, 7329)]);
  assert.equal(judge(c).verdicts.news, "REVIEW", "no sources is not the same as no adverse news");
  c.news = check([a({ brief: "Results", titles: ["Bank fined by regulator"], result_count: 5 }, 7329)]);
  assert.equal(judge(c).verdicts.news, "FLAG");
  c.news = check([a({ brief: "Opens a new branch", result_count: 5 }, 7329)]);
  assert.equal(judge(c).verdicts.news, "CLEAR");
});

// Public records as the node would publish them, written to the cache publicRecord() reads first.
function seed(signal, { wallet = PAYER, tx, request = "{}" } = {}) {
  const dir = path.join(HOME, "cache", "signals");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${signal}.json`), JSON.stringify({ signal: { wallet_address: wallet, tx_hash: tx }, payload: { request } }));
}
const sig = (n) => `0x${String(n).padStart(64, "0")}`;

test("assess(): buys every check, re-verifies each receipt, and totals the cost", async () => {
  const [s1, s2] = CHECKS.sanctions.miners;
  const [r1, r2] = CHECKS.registry.miners;
  const [f1] = CHECKS.filings.miners;
  const [n1] = CHECKS.news.miners;
  seed(sig(1), { tx: "0xaa", request: '{"name":"Acme PLC"}' });
  seed(sig(2));
  seed(sig(3), { wallet: "0x2222222222222222222222222222222222222222" }); // someone else's record
  seed(sig(4));
  seed(sig(5), { tx: "0xbb" });
  seed(sig(6));
  const c = fakeClient({
    [s1]: ok({ matched: false }, { signal: sig(1), tx: "0xAA" }),
    [s2]: ok({ matched: false }, { signal: sig(2) }),
    [r1]: ok({ active: true, legal_name: "ACME PLC", registration_id: "123" }, { signal: sig(3) }),
    [r2]: ok({ active: true }, { signal: sig(4) }),
    [f1]: ok({ filing_count: 2 }, { signal: sig(5), tx: "0xcc" }), // tx does not match the record
    [n1]: ok({ answer: "No adverse media found", result_count: 0 }, { signal: sig(6) }),
  });
  const r = await assess(c, { name: "Acme PLC", jurisdiction: "GB" });
  assert.equal(r.overall, "CLEAR");
  assert.equal(r.paidCalls, 6);
  assert.equal(r.costUsd, 0.06);
  assert.equal(r.verification.length, 6);
  const row = (n) => r.verification.find((v) => v.signal === sig(n));
  assert.equal(row(1).payerMatches && row(1).txMatches, true, "tx compared case-insensitively");
  assert.equal(row(1).publicQuestion, '{"name":"Acme PLC"}');
  assert.equal(row(3).payerMatches, false, "a record paid by another wallet is caught");
  assert.equal(row(5).txMatches, false, "a receipt whose settlement tx differs is caught");

  const memo = renderMemo(r);
  assert.match(memo, /# Counterparty assessment: Acme PLC/);
  assert.match(memo, /\*\*Overall: CLEAR\*\*/);
  assert.match(memo, /4 of 6 re-verified/);
  assert.match(memo, /ACME PLC · id 123 · active = true/);
  assert.match(memo, /What the public feed shows/, "an open run says plainly what leaked");
});

test("memo: failed answers are listed with their status, and private mode explains the cover", () => {
  const checks = base();
  checks.sanctions.answers.push({ ok: false, minerId: 4433, status: 503, error: "upstream timeout" });
  for (const c of Object.values(checks)) c.answers.forEach((x) => Object.assign(x, { costUsd: 0.01, signal: sig(9) }));
  const record = { counterparty: { name: "Acme PLC", jurisdiction: "GB" }, finishedAt: "2026-12-03", payer: PAYER, ...judge(checks), costUsd: 0.05, paidCalls: 5, checks, verification: [] };
  const priv = { ...record, privacy: { k: 4, costUsd: 0.2, parties: ["A PLC", "Acme PLC", "B PLC", "C PLC"], funder: "0xpool", fundedUsd: 0.4, fundingTx: sig(7), viaPool: true, anonymitySet: 34, measured: { best: 0.31, ci: [0.18, 0.49], runs: 32 } } };
  const memo = renderMemo(priv);
  assert.match(memo, /4433: no answer \(503, upstream timeout\)/);
  assert.match(memo, /## Private mode \(screened pool\)/);
  assert.match(memo, /one of 34 approved deposits/);
  assert.match(memo, /blind guess 0\.25; best measured attacker 0\.31 \(95% interval 0\.18–0\.49, 32 runs\)/);
  assert.doesNotMatch(memo, /What the public feed shows/);
  const v0 = renderMemo({ ...priv, privacy: { ...priv.privacy, viaPool: false, measured: null } });
  assert.match(v0, /## Private mode \(v0\)/);
  assert.match(v0, /Not hidden in v0/, "v0 states the funding link it does not hide");
  assert.match(v0, /not measured/);
});
