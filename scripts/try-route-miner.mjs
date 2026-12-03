// A genuine test of another team's miner through Telegraph: chrysolite-border-aware-route-eta (7319206),
// ROUTE_ETA_GENERAL. Writes evidence/route-miner-test-<date>.json with every receipt. About $0.08 test USDC.
import "./config.mjs";
import fs from "node:fs";
import { loadAccount } from "./config.mjs";
import { oneTimePayer } from "../src/payers.js";
import { createClient } from "../src/telegraph.js";

const MINER = 7319206, INTENT = "ROUTE_ETA_GENERAL";
const CASES = [
  ["Lagos, Nigeria", "Accra, Ghana", "their headline route: expect borders Nigeria, Benin, Togo, Ghana"],
  ["Lagos", "Accra", "ambiguous origin: expect a question back, not a guess"],
  ["Nairobi, Kenya", "Kampala, Uganda", "East African corridor via Malaba or Busia"],
  ["Dover, UK", "Calais, France", "a sea crossing: expect a ferry flag"],
  ["Paris, France", "Barcelona, Spain", "their stated gap: time but maybe no border list"],
  ["Springfield", "Shelbyville", "ambiguous and partly fictional: expect an honest decline"],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const payer = await oneTimePayer(loadAccount(), "0.08", "route miner test");
console.log("payer", payer.account.address, "waiting for the node to see it");
await sleep(130_000);
const client = createClient(payer.account);
const out = [];
for (const [origin, destination, why] of CASES) {
  let res, error;
  for (let i = 1; i <= 4; i++) {
    try { res = await client.askMiner(MINER, INTENT, { origin, destination }); error = undefined; break; }
    catch (e) { error = e.shortMessage || e.message; await sleep(6000 * i); }
  }
  const rec = { origin, destination, why, ok: Boolean(res?.ok), status: res?.status ?? null, result: res?.data?.result ?? null, error: error ?? (res?.ok ? undefined : String(res?.data?.error ?? "").slice(0, 300)), signal: res?.data?.signal_hash ?? null };
  out.push(rec);
  console.log(`\n${origin} -> ${destination} [${rec.status}] ${rec.signal ?? ""}\n  ${JSON.stringify(rec.result ?? rec.error).slice(0, 600)}`);
}
fs.writeFileSync(`evidence/route-miner-test-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ at: new Date().toISOString(), miner: MINER, payer: payer.account.address, results: out }, null, 1));
process.exit(0);
