// Fairness retry: verireceipt rejected "YYYY-MM-DD" periods; try other formats on three issuers.
import "../../scripts/config.mjs";
import fs from "node:fs";
import { savedPayer } from "../../src/payers.js";
import { createClient } from "../../src/telegraph.js";
const probe = JSON.parse(fs.readFileSync(fs.readdirSync("benchmarks/eu-filings").filter((f) => /^probe-.*\.json$/.test(f)).map((f) => "benchmarks/eu-filings/" + f).pop(), "utf8"));
const client = createClient(savedPayer(probe.payer).account);
const out = [];
for (const [entity, year] of [["MAPFRE S.A.", "2025"], ["Envipco Holding N.V.", "2025"], ["Desenio Group AB (publ)", "2025"]]) {
  for (const period of [year, `FY${year}`, `${year}-Q4`]) {
    const res = await client.askMiner(774921, "REGULATORY_FILING_MONITOR_GENERAL", { entity, period }).catch((e) => ({ ok: false, data: { error: e.message } }));
    const r = { entity, period, ok: Boolean(res.ok && res.data?.result != null), result: res.data?.result ?? null, error: res.ok ? undefined : String(res.data?.error ?? "").slice(0, 160) };
    out.push(r);
    console.log(entity.slice(0, 22).padEnd(22), period.padEnd(8), r.ok ? "ok " : "ERR", JSON.stringify(r.result ?? r.error).slice(0, 170));
    if (r.ok) break;
  }
}
fs.writeFileSync("benchmarks/eu-filings/retry-verireceipt.json", JSON.stringify(out, null, 1));
process.exit(0);
