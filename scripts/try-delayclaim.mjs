// DelayClaim (another Season II team) asks TRAVEL_DISRUPTION_GENERAL with the passenger's flight and date,
// in the open: the public feed shows the flight next to the wallet that paid. This runs the same question
// through Tacitum: the real flight among 3 decoy flights of the same shape, from a one-time wallet, on the
// two providers that answered most in their own results. Writes evidence/delayclaim-through-tacitum-<date>.json.
import "./config.mjs";
import fs from "node:fs";
import { loadAccount } from "./config.mjs";
import { tacitum } from "../src/index.js";

const INTENT = "TRAVEL_DISRUPTION_GENERAL";
const day = new Date().toISOString().slice(0, 10);
const REAL = { route_or_flight: `BA117 LHR-JFK on ${day}` }; // the flight DelayClaim uses in its own runs
const DECOYS = [
  { route_or_flight: `LH400 FRA-JFK on ${day}` },
  { route_or_flight: `AF6 CDG-JFK on ${day}` },
  { route_or_flight: `KL641 AMS-JFK on ${day}` },
];
const MINERS = [[6204, "ChainSight"], [6121, "TxLens"]];

const t = tacitum({ funder: loadAccount(), maxTotalUsd: 0.4, log: (m) => console.log(m) });
const runs = await Promise.all(MINERS.map(async ([minerId, name]) => {
  try {
    const r = await t.ask(INTENT, REAL, { decoys: DECOYS, minerId, fundUsd: 0.12 });
    return { minerId, name, payer: r.payer, fundingTx: r.fundingTx, status: r.answer?.status ?? null,
      real: { params: REAL, result: r.answer?.data?.result ?? null, signal: r.answer?.data?.signal_hash ?? null, error: r.answer?.ok ? undefined : r.answer?.data?.error ?? null },
      decoys: r.cover };
  } catch (e) { return { minerId, name, error: e.shortMessage || e.message }; }
}));
for (const r of runs) console.log(`\n${r.name} (${r.minerId}) payer ${r.payer ?? "-"}\n  real: ${JSON.stringify(r.real?.result ?? r.real?.error ?? r.error).slice(0, 500)}\n  signal ${r.real?.signal ?? "-"}\n  decoys: ${(r.decoys || []).map((d) => `${d.status}`).join(", ")}`);
fs.writeFileSync(`evidence/delayclaim-through-tacitum-${day}.json`, JSON.stringify({ at: new Date().toISOString(), intent: INTENT, real: REAL, decoys: DECOYS, runs }, null, 1));
process.exit(0);
