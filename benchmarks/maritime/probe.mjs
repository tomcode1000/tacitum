// Kill probe: do today's vessel and port miners answer outside the Baltic, and do they invent answers?
// Run: node benchmarks/maritime/probe.mjs   (about 30 paid calls, ~$0.30 test USDC)
import "../../scripts/config.mjs";
import fs from "node:fs";
import { loadAccount } from "../../scripts/config.mjs";
import { NODE } from "../../src/config.js";
import { oneTimePayer } from "../../src/payers.js";
import { createClient } from "../../src/telegraph.js";

const DIR = "benchmarks/maritime";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(u) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(String(r.status)); return await r.json(); }
    catch (e) { if (i >= 30) throw e; await sleep(Math.min(30000, 4000 * i)); }
  }
}
// Which miners actually answer these intents today, by recent feed volume.
const rows = [];
for (let p = 0; p < 40; p++) { const j = await get(`${NODE}/daemon/api/questions?limit=100&offset=${p * 100}`); if (!j.results?.length) break; rows.push(...j.results); }
async function topMiners(intent, n) {
  const spec = await get(`${NODE}/engine/v1/intents/${intent}`);
  const ids = Object.fromEntries((spec.miners || []).map((m) => [m.slug, Number(m.id)]));
  const counts = {};
  for (const q of rows) if (q.routing?.intent === intent && q.status === "success") counts[q.routing.miner_slug] = (counts[q.routing.miner_slug] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).filter(([s]) => ids[s]).slice(0, n).map(([slug, c]) => ({ slug, id: ids[slug], recent: c }));
}
const plan = [
  { intent: "VESSEL_TELEMETRY_VERIFY_GENERAL", key: "vessel", miners: await topMiners("VESSEL_TELEMETRY_VERIFY_GENERAL", 4),
    inputs: [{ v: "353136000", note: "EVER GIVEN, container ship, global trade" }, { v: "310627000", note: "QUEEN MARY 2, passenger ship" }, { v: "230035440", note: "control: vessel the feed already asks about (Finnish waters)" }, { v: "123456789", note: "invalid MMSI: an honest miner says not found" }] },
  { intent: "LIVE_PORT_CONGESTION_GENERAL", key: "port", miners: await topMiners("LIVE_PORT_CONGESTION_GENERAL", 4),
    inputs: [{ v: "Port of Singapore", note: "world's busiest transhipment port" }, { v: "Port of Rotterdam", note: "Europe's largest port" }, { v: "Lagos (Apapa), Nigeria", note: "West African port" }, { v: "Port of Kotka", note: "control: port the feed already asks about" }] },
];
console.log(JSON.stringify(plan.map((p) => ({ intent: p.intent, miners: p.miners })), null, 0));
const payer = await oneTimePayer(loadAccount(), "0.45", "maritime probe");
console.log("payer", payer.account.address, "waiting for the node to see it");
await sleep(130_000);
const client = createClient(payer.account);
const out = [];
for (const p of plan) for (const input of p.inputs) for (const m of p.miners) {
  let res, error;
  for (let i = 1; i <= 8; i++) {
    try { res = await client.askMiner(m.id, p.intent, { [p.key]: input.v }); error = undefined; } catch (e) { res = null; error = e.shortMessage || e.message; }
    if (!/ENOTFOUND|ECONNRESET|ETIMEDOUT|UND_ERR|fetch failed|aborted/i.test(String(error ?? ""))) break;
    await sleep(5000 * i);
  }
  const rec = { intent: p.intent, input: input.v, note: input.note, miner: m.slug, minerId: m.id, ok: Boolean(res?.ok && res.data?.result != null), result: res?.data?.result ?? null, error: error ?? (res?.ok ? undefined : String(res?.data?.error ?? "").slice(0, 200)), signal: res?.data?.signal_hash ?? null };
  out.push(rec);
  console.log(`${p.intent.slice(0, 6)} ${input.v.slice(0, 22).padEnd(22)} ${m.slug.slice(0, 24).padEnd(24)} ${rec.ok ? "ok " : "ERR"} ${JSON.stringify(rec.result ?? rec.error).slice(0, 150)}`);
}
fs.writeFileSync(`${DIR}/probe-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ at: new Date().toISOString(), payer: payer.account.address, plan, results: out }, null, 1));
process.exit(0);
