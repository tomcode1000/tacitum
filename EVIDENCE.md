# Evidence: a judge's guide

Two minutes, a claim per section, and a way to check each one yourself without trusting us. Every ID in brackets, like [[M2]](docs/REFERENCES.md#m2), is listed with its source in [docs/REFERENCES.md](docs/REFERENCES.md).

**What Tacitum is:** the private, compliant buying layer for Telegraph. An agent or desk buys a counterparty check (sanctions, registry, filings, adverse media) hidden among matched decoys, paid by a one-time wallet funded from a sanctions-screened pool. Every answer keeps its Telegraph receipt, and a sealed record lets an auditor re-check all of it.

Everything below is on Sepolia testnet against Telegraph's public devnode.

Receipt links open Telegraph's public signal record for that answer. If the devnode is slow or down, the same answers and their signal hashes are saved in [assessments/](assessments/) and [evidence/](evidence/), and every payment and pool transaction can be checked on Sepolia Etherscan.

## The two-minute path

1. Read the table at the top of the [README](README.md).
2. Open the live site: https://tacitum.54-255-109-186.sslip.io (Live run, then Screened pool).
3. Pick any one proof below and click its verify link.

## 1. Every answer is a real, paid Telegraph answer

**Claim:** the Barclays run of 15 Nov 2026 bought every answer through Telegraph, and all 6 of its receipts verify [[M6]](docs/REFERENCES.md#m6).

**Check it yourself:**
- Open https://devnode.telegraphprotocol.com/engine/v1/signal/0x95611954943fbc324bb13bcf66b8155a0044e0c5e64cee8ee8977762a911e70d (the news answer for the real target). Then compare the payer with `0xa327b26325B6A0de2BC28aFCbcf4ddd2b37Fb992`.
- The full list of receipts is in [assessments/2026-11-15-private-barclays-plc.json](assessments/2026-11-15-private-barclays-plc.json).

## 2. The desk's wallet never touches the purchase

**Claim:** the payer was funded by a zero-knowledge withdraw from the screened pool, not by the desk.

**Check it yourself:**
- Open the pool [0x615c…2f11 on Etherscan](https://sepolia.etherscan.io/address/0x615cacc9f7613e435a5c39e3ac55efa16e442f11) and the [withdraw transaction](https://sepolia.etherscan.io/tx/0x54ba86dbc949f1aea37d0e28c3238148ac77abbfc503c2787cb593c735ffa510).
- The withdraw sends funds into the payer's Telegraph escrow. The desk wallet `0xa722…23c2` appears only as one of the 8 approved depositors at the time [[M4]](docs/REFERENCES.md#m4). Later runs hid among 16 (Vodafone, 19 Nov) and 22 (Siemens, 23 Nov); the current pool held 34 approved deposits on 3 Dec [[M5]](docs/REFERENCES.md#m5).

**Where to look:** [contracts/ScreenedPool.sol](contracts/ScreenedPool.sol) and [circuits/withdraw.circom](circuits/withdraw.circom).

## 3. Every depositor is screened through Telegraph first

**Claim:** a deposit cannot be spent until its depositor has been screened through a Telegraph sanctions miner. The receipt hash is stored on chain with the approval [[C7]](docs/REFERENCES.md#c7).

**Check it yourself:**
- On the pool contract above, read the `Approved` events. Each one carries a signal hash; open it at `/engine/v1/signal/<hash>`.
- The screening outputs are in [data/pool-v1/screening/](data/pool-v1/screening/).

## 4. The market cannot tell who was screened

**Claim:** across 32 live runs with 3 decoys each, the best of our attackers picks the real company 31% of the time (95% interval 18–49%). A blind guess scores 25% [[M2]](docs/REFERENCES.md#m2).

**Check it yourself:**
- Run `node scripts/experiment.mjs score`. It is free: it re-scores the saved runs and writes [data/privacy-results.json](data/privacy-results.json).
- The attackers are in [scripts/experiment.mjs](scripts/experiment.mjs).

**Honest reading:** 0.31 is within sampling error of chance, but it is not proof of zero leakage.

## 5. An auditor can re-check everything, and nobody else can

**Claim:**
- Each assessment is sealed to an auditor key (X25519, HKDF-SHA256, AES-256-GCM).
- The auditor's verifier re-checks every claim against public data. It confirmed 27 of 27 claims for Barclays, 30 of 30 for the Tesco run that an AI agent made on its own, 29 of 29 for Vodafone and 28 of 28 for Siemens [[M7]](docs/REFERENCES.md#m7).

**Check it yourself:**
- Read the verifier output in [evidence/audit-verify-2026-11-15-barclays.txt](evidence/audit-verify-2026-11-15-barclays.txt) and [evidence/audit-verify-2026-11-15-agent-tesco.txt](evidence/audit-verify-2026-11-15-agent-tesco.txt). The latest run, Vodafone on 19 Nov 2026 through the current pool (16 approved deposits, screened with miner fallback), verified 29 of 29: [evidence/audit-verify-2026-11-19-vodafone.txt](evidence/audit-verify-2026-11-19-vodafone.txt). Siemens Aktiengesellschaft on 23 Nov (22 approved deposits) verified 28 of 28: [evidence/audit-verify-2026-11-23-siemens.txt](evidence/audit-verify-2026-11-23-siemens.txt), memo [assessments/2026-11-23-private-siemens-aktiengesellschaft.md](assessments/2026-11-23-private-siemens-aktiengesellschaft.md).
- The command is `node scripts/audit.mjs open <record> --verify`.
- The agent's sanitized transcript is in [evidence/agent-run-2026-11-15-tesco-plc.jsonl](evidence/agent-run-2026-11-15-tesco-plc.jsonl).

## Supplier check before payment (Tacitum)

**Claim:** `t.supplierCheck()` and the MCP tool `supplier_check` check a supplier before an invoice is paid, bought privately like every Tacitum check. This is the Telegraph team's Siemens example, run by the same agent twice:
- **With Telegraph:** APPROVE on the clean invoice, HOLD on the mismatch. Every fact comes from 2+ miners with receipts.
- **Without Telegraph:** REVIEW on the clean invoice, because a sanctions API needed a key and no live TLS check was possible. HOLD on the mismatch.

Run directly, 5 of 5 cases were decided as expected [[M11]](docs/REFERENCES.md#m11). The saved live answers replay offline to the same APPROVE and HOLD in the test suite [[T5]](docs/REFERENCES.md#t5). See [docs/supplier-with-without-telegraph.md](docs/supplier-with-without-telegraph.md) [[M10]](docs/REFERENCES.md#m10).

## Second entry: the adverse-media miner (Track 02)

- **Listing:** [active on Anjoman](https://anjoman.ai/dashboard/explore/miners/tacitum-adverse-media), id 7314402, registration 5307.
- **Blind test** on 63 headlines never seen while tuning: precision 0.91, recall 0.71, F1 0.80 [[M12]](docs/REFERENCES.md#m12). Rerun it with `node miner/eval/run.mjs`.
- **Paid calls:** receipts are in `evidence/miner-paid-call-*.json`. For example, the [signal 0xdf10…8526](https://devnode.telegraphprotocol.com/engine/v1/signal/0xdf108a624160b162b559045c6ca2418012d93ae16b753bd30acf2c3f26808526).

## Third entry: the pool-depth miner (Track 02)

**Claim:** `tacitum-pool-depth` answers `LIQUIDITY_DEPTH_VERIFY_GENERAL`, the most-failed intent on the network (603 asks, 32% usable, 24–27 Nov 2026), for Solana pools no miner could read, and its figures match an independent indexer.

**Check it yourself:**
- **Registration:** id 7314403, registration 6222, [transaction](https://sepolia.etherscan.io/tx/0xb74e4b4114c77e44b2827e5a2cd1e69b1e309ba28403c7984953c987e29b6f55). The hosted [miner.yaml](https://depth.54-255-109-186.sslip.io/miner.yaml) hashes to the registered `0x62511ff7…9a43`.
- **Before and after on Telegraph:** the BisonFi pool asked 216 times with no answer now has one: [$4,170,858](https://devnode.telegraphprotocol.com/engine/v1/signal/0x598da16ea5cbe6524374e38e222f2214fb67de5e8eeacc74e1df6f00aaf8a500). The router's own pick for the same pool answered [$0](https://devnode.telegraphprotocol.com/engine/v1/signal/0xe8945486aea958b1a3cb3fb6eee60bb058f3211099ce2a62ce9776e8708d3140). All three pools are in [depth-miner/README.md](depth-miner/README.md#on-telegraph-before-and-after-28-nov-2026).
- **Accuracy:** on every Solana pool asked on the feed, 12 of 12 are within 2% of GeckoTerminal. On GeckoTerminal's own top 50 pools worth $1k or more, 50 of 50 are answered and 46 are within 10%. Both sets were frozen with a sha256 first. Re-run `node benchmarks/liquidity-depth/eval.mjs --reuse` (free). Write-up: [FINDINGS.md](benchmarks/liquidity-depth/FINDINGS.md).
- **Try any pool:** https://tacitum.54-255-109-186.sslip.io/depth.html

## Pre-trade check (Tacitum, using the pool-depth miner)

**Claim:** `t.preTrade()` and the MCP tool `pre_trade_check` give a verdict before a Solana swap [[M9]](docs/REFERENCES.md#m9). They check pool depth and price impact at the trade size, plus sanctions on the counterparty wallet, and buy both among decoy pools and wallets.

**Check it yourself:** [evidence/pretrade-2026-11-28.json](evidence/pretrade-2026-11-28.json).
- Own wallet with a $25k trade gave **GO**: [depth](https://devnode.telegraphprotocol.com/engine/v1/signal/0xb2e214596c5459cba7aefc74788a68d40117ba1e89f5a502d13d89177a1cc6ac) and [sanctions](https://devnode.telegraphprotocol.com/engine/v1/signal/0x21f7e8161cd89d4131d6ffcb4e67c5bd800578d4c70381a4e452dff1e32a8956) receipts.
- The OFAC-listed Lazarus Group wallet gave **STOP**: [sanctions receipt](https://devnode.telegraphprotocol.com/engine/v1/signal/0x2dffe122e800ed49c0166a5c2c2215db0df562708ea2cf42fa7595a7cbece18e).

The first GO run returned CAUTION, because Telegraph hands the buyer only `liquidity_usd`. The fix reads the full answer from the public record, and the file says so.

## Other builders' miners, tested through Tacitum

Telegraph asks builders to use each other's intelligence. We bought other teams' answers through Tacitum, from one-time wallets, and saved every receipt:
- **DelayClaim** (`TRAVEL_DISRUPTION_GENERAL`): the real flight asked among three decoy flights, 8 of 8 answered [[M16]](docs/REFERENCES.md#m16). We also tested DelayClaim's hosted app end to end: 4 paid answers, and the claim was correctly blocked [[M17]](docs/REFERENCES.md#m17).
- **A route-ETA miner** (7319206, `ROUTE_ETA_GENERAL`): 6 paid questions across clear, ambiguous and sea-crossing routes, 6 answered [[M18]](docs/REFERENCES.md#m18).

## Tests

`npm test` runs 147 tests, the same suite as CI, with 80% line coverage of the library [[M20]](docs/REFERENCES.md#m20). Every test is listed by file in [docs/TESTS.md](docs/TESTS.md), with coverage per file. No wallet, key or network is needed. They cover:
- the counterparty assessment: which miners get paid, and every CLEAR / FLAG / REVIEW rule
- receipt re-verification: a record paid by another wallet, or settled by a different tx, is caught
- the paid Telegraph client: the signed escrow payment timed by the node's clock, the per-payment price cap, retries, and the unpaid-422 resend
- decoys: name styling, fame, registry resolution, fixed cover sets, and the private bundle that shuffles every check of every party
- the withdraw circuit and Merkle tree
- the audit envelope, the auditor's verifier and the funding facts it is given
- the spend caps and the library's guard rails
- the screening fallback (a down miner, or an answer without a receipt, never approves a deposit)
- the watchlist monitor (verdicts, change detection, decoys bought but not reported)
- the privacy tracer's scoring (the attacker that tries to link a payer to its deposit)
- the adverse-media miner: the headline classifier and its full answer (de-duplication across feeds, law-firm adverts, the risk rule, a source down)
- the pool-depth miner: the reserve rule, the Raydium and PumpSwap layouts, ratio pricing, every decline, the vault cache and the time budget
- the supplier check: every APPROVE / HOLD / REVIEW rule, and a replay of the saved live Siemens runs
- the pre-trade check: every verdict, the decoy mix, sanctions fallback and reading the full answer from the public record
- the ScreenedPool contract on a local chain: gasless deposits, screener-only approval, refunds, reclaim after 24h, withdraw into escrow, double spend, unknown roots, bound recipients and the fee cap

## What is not proven yet

- **No outside users.** Every request to our miners so far was paid by our own wallets [[M19]](docs/REFERENCES.md#m19). Telegraph's router does not yet pick `tacitum-pool-depth` by itself; agents reach it by naming it.
- **Timing leak, found by our own tracer.** On 23 Nov 2026 a trial payer was linked to its deposit because it spent the newest deposit in the pool. A deposit now needs 3 newer approved deposits before it can be spent [[C8]](docs/REFERENCES.md#c8). The twice-daily trials have run 8 times since: in every one the tracer's best guess was exactly chance, while the set it had to search grew from 23 to 34 deposits [[M5]](docs/REFERENCES.md#m5). Eight trials is still a small sample. See [THREAT-MODEL.md](THREAT-MODEL.md).
- **Self-seeded pool.** We made the deposits that hide the desk ourselves. A real anonymity set needs independent depositors.
- **No bank-account check.** The supplier check does not verify that the invoice's bank account belongs to the supplier. The agent without Telegraph raised this, and it is the next check to add.
- **Testnet only.** It has not been audited. [THREAT-MODEL.md](THREAT-MODEL.md) lists what would have to change before mainnet.
