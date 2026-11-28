// Kill probe: do today's REGULATORY_FILING_MONITOR miners find European issuers' latest annual reports?
// Truth: the ESEF filings index (filings.xbrl.org), keyless and current. Run: node benchmarks/eu-filings/probe.mjs
import "../../scripts/config.mjs";
import fs from "node:fs";
import { loadAccount } from "../../scripts/config.mjs";
import { NODE } from "../../src/config.js";
import { oneTimePayer } from "../../src/payers.js";
import { createClient } from "../../src/telegraph.js";

const DIR = "benchmarks/eu-filings";
const INTENT = "REGULATORY_FILING_MONITOR_GENERAL";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(u) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(40000) }); if (!r.ok) throw new Error(`${r.status} ${u}`); return await r.json(); }
    catch (e) { if (i >= 25) throw e; await sleep(Math.min(30000, 4000 * i)); }
  }
}

// 1. Truth first, frozen before any miner is called: recent annual reports of well-known issuers.
const X = "https://filings.xbrl.org/api";
const truth = [];
for (const c of ["GB", "FR", "NL", "IT", "ES", "BE", "FI", "SE", "DK", "IE"]) {
  const j = await get(`${X}/filings?filter%5Bcountry%5D=${c}&sort=-date_added&page%5Bsize%5D=40&include=entity`);
  const ents = Object.fromEntries((j.included || []).filter((e) => e.type === "entity").map((e) => [e.id, e.attributes]));
  for (const f of j.data || []) {
    const e = ents[f.relationships?.entity?.data?.id];
    if (!e?.name || !/12-31$/.test(f.attributes?.period_end || "")) continue;
    if (truth.some((t) => t.lei === e.identifier)) continue;
    truth.push({ country: c, name: e.name, lei: e.identifier, period_end: f.attributes.period_end, indexed: f.attributes.date_added?.slice(0, 10) });
    break;
  }
}
const cases = truth.slice(0, 8);
fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(`${DIR}/truth.json`, JSON.stringify({ frozenAt: new Date().toISOString(), source: "filings.xbrl.org", cases }, null, 1));
console.log("truth:", cases.map((c) => `${c.name} (${c.country}) FY ${c.period_end}`).join(" | "));

// 2. The miners that actually answer this intent, by recent feed volume.
const spec = await get(`${NODE}/engine/v1/intents/${INTENT}`);
const params = (spec.request?.params || []).map((p) => p.name);
const ids = Object.fromEntries((spec.miners || []).map((m) => [m.slug, Number(m.id)]));
const counts = {};
for (let p = 0; p < 40; p++) {
  const j = await get(`${NODE}/daemon/api/questions?limit=100&offset=${p * 100}`);
  if (!j.results?.length) break;
  for (const q of j.results) if (q.routing?.intent === INTENT && q.status === "success") counts[q.routing.miner_slug] = (counts[q.routing.miner_slug] || 0) + 1;
}
const miners = Object.entries(counts).sort((a, b) => b[1] - a[1]).filter(([s]) => ids[s]).slice(0, 4).map(([slug, n]) => ({ slug, id: ids[slug], recent: n }));
console.log("params", JSON.stringify(params), "miners", JSON.stringify(miners));

// 3. Ask each miner about each issuer.
const payer = await oneTimePayer(loadAccount(), "0.40", "eu-filings probe");
console.log("payer", payer.account.address, "waiting for the node to see it");
await sleep(130_000);
const client = createClient(payer.account);
const ask = (c) => {
  const q = `Has ${c.name} (${c.country}) published its annual financial report for the financial year ending ${c.period_end}? Give the filing date and period.`;
  const p = {};
  for (const name of params) p[name] = /issuer|company|entity|name|ticker/i.test(name) ? c.name : /jurisdiction|country/i.test(name) ? c.country : q;
  if (!Object.keys(p).length) p.query = q;
  return p;
};
const out = [];
for (const c of cases) for (const m of miners) {
  let res, error;
  for (let i = 1; i <= 8; i++) {
    try { res = await client.askMiner(m.id, INTENT, ask(c)); error = undefined; } catch (e) { res = null; error = e.shortMessage || e.message; }
    if (!/ENOTFOUND|ECONNRESET|ETIMEDOUT|UND_ERR|fetch failed|aborted/i.test(String(error ?? ""))) break;
    await sleep(5000 * i);
  }
  const text = JSON.stringify(res?.data?.result ?? "");
  const year = c.period_end.slice(0, 4);
  const rec = { issuer: c.name, country: c.country, period_end: c.period_end, miner: m.slug, ok: Boolean(res?.ok && res.data?.result != null), mentionsPeriod: text.includes(c.period_end) || text.includes(year), result: res?.data?.result ?? null, error: error ?? (res?.ok ? undefined : String(res?.data?.error ?? "").slice(0, 200)), signal: res?.data?.signal_hash ?? null };
  out.push(rec);
  console.log(`${c.name.slice(0, 26).padEnd(26)} ${m.slug.slice(0, 26).padEnd(26)} ${rec.ok ? "ok " : "ERR"} period? ${rec.mentionsPeriod ? "Y" : "n"} ${text.slice(0, 120)}${rec.error ? " | " + rec.error.slice(0, 90) : ""}`);
}
fs.writeFileSync(`${DIR}/probe-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ at: new Date().toISOString(), payer: payer.account.address, params, miners, results: out }, null, 1));
process.exit(0);
