// Replays the real 19 Nov 2026 supplier runs offline: every miner answer saved in
// evidence/agent-supplier/records/ is fed back through supplierCheck() by a fake client, and the
// decision must come out the same as it did live. Then the failure paths around it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { supplierCheck, renderSupplier, SUPPLIER_CHECKS, FX_CHECKS } from "../src/supplier.js";

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const CLEAN = "evidence/agent-supplier/records/2026-11-19T2008-agent-siemens-aktiengesellschaft.json";
const MISMATCH = "evidence/agent-supplier/records/2026-11-19T2013-agent-siemens-aktiengesellschaft.json";
const INTENTS = { ...SUPPLIER_CHECKS, fxConvert: FX_CHECKS.convert, fxRate: FX_CHECKS.rate };

// A client that answers each (intent, miner) with what that miner said in the saved run.
function replay(record) {
  const byKey = new Map();
  for (const [k, v] of Object.entries(record.raw)) for (const a of v.answers) byKey.set(`${INTENTS[k].intent}:${a.minerId}`, a);
  const asked = [];
  return {
    asked,
    askMiner: async (minerId, intent, params) => {
      asked.push({ minerId, intent, params });
      const a = byKey.get(`${intent}:${minerId}`);
      if (!a) return { ok: false, status: 404, data: { error: "not in the saved run" } };
      return a.ok
        ? { ok: true, status: 200, data: { result: a.result, miner_name: a.miner, signal_hash: a.signal, cost_usd: String(a.costUsd ?? 0) } }
        : { ok: false, status: 503, data: { error: a.error, miner_name: a.miner } };
    },
  };
}
const caseOf = (record, invoiceUnits) => {
  const c = read("cases/supplier/1-siemens-clean.json");
  if (invoiceUnits) c.invoice = { ...c.invoice, units: invoiceUnits, total: invoiceUnits * c.invoice.unitPrice };
  return { ...c, supplier: record.supplier };
};

test("the saved clean Siemens run replays to APPROVE, with the same answers per check", async () => {
  const saved = read(CLEAN);
  const client = replay(saved);
  const r = await supplierCheck(client, caseOf(saved));
  assert.equal(r.decision, saved.decision);
  assert.equal(r.decision, "APPROVE");
  for (const k of Object.keys(saved.results)) assert.equal(r.results[k].status, saved.results[k].status, k);
  assert.equal(r.paymentExecuted, false, "a supplier check never moves money");
  assert.deepEqual(new Set(client.asked.map((x) => x.intent)), new Set(Object.values(INTENTS).map((c) => c.intent)), "every check was asked");
  const memo = renderSupplier(r);
  assert.match(memo, /\*\*Decision: APPROVE\*\*\. No payment was executed\./);
  assert.match(memo, /computed from the documents/);
});

test("the saved mismatch run replays to HOLD on the three-way match alone", async () => {
  const saved = read(MISMATCH);
  const r = await supplierCheck(replay(saved), caseOf(saved, 13));
  assert.equal(r.decision, "HOLD");
  assert.equal(r.decision, saved.decision);
  assert.deepEqual(r.failed, ["match"]);
  assert.match(renderSupplier(r), /Failed: match\./);
});

test("every miner down gives REVIEW, never APPROVE", async () => {
  const down = { askMiner: async () => ({ ok: false, status: 503, data: { error: "upstream unavailable" } }) };
  const r = await supplierCheck(down, read("cases/supplier/1-siemens-clean.json"));
  assert.equal(r.decision, "REVIEW");
  assert.equal(r.costUsd, 0);
  assert.ok(r.missing.includes("registry") && r.missing.includes("sanctions"));
  assert.match(renderSupplier(r), /\(no answer\)/);
});

test("a client that throws is recorded as a failed answer, not a crash", async () => {
  const boom = { askMiner: async () => { throw Object.assign(new Error("price 200000 uUSDC is over the cap 100000"), { shortMessage: "over the cap" }); } };
  const r = await supplierCheck(boom, read("cases/supplier/1-siemens-clean.json"));
  assert.equal(r.decision, "REVIEW");
  assert.equal(r.providers.registry[0].error, "over the cap");
});
