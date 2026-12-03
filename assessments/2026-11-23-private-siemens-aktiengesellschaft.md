# Counterparty assessment: Siemens Aktiengesellschaft

**Overall: CLEAR** · jurisdiction DE · 2026-11-23T12:54:10.819Z

| Check | Verdict |
|---|---|
| Sanctions (two independent miners) | CLEAR |
| Company registry | CLEAR |
| Regulatory filings | INFO |
| Adverse news | CLEAR |

**Cost:** $0.06 across 6 paid Telegraph calls, paid by `0xB68F6D03159600CB7715f98e9D5D555326fd7666`.
**Receipts:** 6 of 6 re-verified against the public signal record (payer and settlement tx match).

## Evidence

### Sanctions
- Counterproof Sanctions Screener: matched = false, lists: US OFAC SDN and non-SDN Consolidated lists (published 2026-11-09), UN Security Council Consolidated List (published 2026-11-12), EU Consolidated Financial Sanctions List (published 2026-10-23), UK Sanctions List (published 2026-11-10) · $0.01 · signal `0xaee5c795…2ec5d1`
- Sanctions Name Evidence: matched = false, lists: OFAC SDN, OFAC Consolidated (non-SDN), UK Sanctions List (entities only), Canada autonomous sanctions (entities only) · $0.01 · signal `0x08b9d203…620519`

### Company registry
- ZK Corporate Registry — Exact Identity and Status: Siemens Aktiengesellschaft · id HRB 6684 · active = true · $0.01 · signal `0x0228b4f0…9d4eda`
- 5186: no answer (404, miner_not_found)
- DataWire Corporate Registry Lookup: Siemens Aktiengesellschaft · id HRB 6684 · active = true · $0.01 · signal `0x1d8ac19c…b3e8e9`

### Regulatory filings
- Filing Window: 0 filings in the last 12 months · $0.01 · signal `0x84721005…367788`

### Adverse news
- Tacitum Adverse Media Screen: No adverse media on Siemens Aktiengesellschaft in 12 months (0 sources) · $0.01 · signal `0x2df78515…330af3`

## Private mode (screened pool)

| | |
|---|---|
| Payer | one-time wallet `0xB68F6D03159600CB7715f98e9D5D555326fd7666`, used for this assessment only |
| Cover | 4 complete assessments bought together, checks shuffled and spaced with random gaps |
| Total paid | $0.22 for all 4 (this memo's share $0.06) |
| Observer picking the real one | blind guess 0.25; best measured attacker 0.31 (95% interval 0.18–0.49, 32 runs) |
| Funding | the Tacitum screened pool `0xff7b916dee345bcba14a732685e50a9dc82de309` paid $0.5 into the payer's escrow through a zero-knowledge withdraw, tx `0xbc13b908…ba0462`. The desk's deposit is one of 22 approved deposits, each screened through Telegraph sanctions before it could be spent |

The feed shows 4 counterparties assessed by a new wallet, in no particular order: `Volkswagen Aktiengesellschaft`, `Siemens Aktiengesellschaft`, `Deutsche Bank Aktiengesellschaft`, `Bayer Aktiengesellschaft`. Nothing in the questions marks which one the desk wanted.

**Funding:** the payer was funded by the pool, not by the desk. Anyone can see which wallets deposited, but not which deposit paid for this assessment: it is one of 22 approved deposits, so that set size is the number to watch. On testnet the other depositors are seeded by us.

Decoy results stay in the local run record and are not part of this memo.

## Audit record

The full record (real target, decoys, every receipt, the payer and the pool deposit that funded it) is sealed to auditor key `5dbf68a454022585` in `assessments/audit/2026-11-23-private-siemens-aktiengesellschaft.audit.json` (sha256 `9cf986b434542900…`). The auditor opens and verifies it with `node scripts/audit.mjs open assessments/audit/2026-11-23-private-siemens-aktiengesellschaft.audit.json --verify`.
