# References

Every number and claim in the [README](../README.md) and [EVIDENCE.md](../EVIDENCE.md) points here.

- **M** = our saved measurement or record in this repo. Most can be re-checked for free.
- **C** = the line of code that does it.
- **T** = the test that proves the rule.
- **R** = an outside source: Telegraph's public records, Etherscan, Anjoman, GeckoTerminal.

Telegraph receipt links open `https://devnode.telegraphprotocol.com/engine/v1/signal/<hash>`. The answers and hashes behind them are also saved in this repo, so a slow devnode does not block checking.

## The problem

| ID | Claim | Source |
|---|---|---|
| <a id="r1"></a>R1 | Every paid Telegraph question is public, with no login | [devnode /daemon/api/questions](https://devnode.telegraphprotocol.com/daemon/api/questions) lists the question text |
| <a id="r2"></a>R2 | A signal record adds the paying wallet, the answer and the settlement tx | Any record, e.g. [0x9561…e70d](https://devnode.telegraphprotocol.com/engine/v1/signal/0x95611954943fbc324bb13bcf66b8155a0044e0c5e64cee8ee8977762a911e70d) (`signal.wallet_address`, `payload.request`) |
| <a id="m1"></a>M1 | Our first paid call showed our wallet and the question on the feed | [evidence/0xaac9af9e….json](../evidence/0xaac9af9e0ec8dfdb8ca510bad78add3360e85de3f21dab9ce362802b643ba6bc.json) |

## Who was screened: decoys

| ID | Claim | Source |
|---|---|---|
| <a id="m2"></a>M2 | Best attacker 0.31 (95% interval 0.18–0.49) over 32 live runs at k=4; a blind guess is 0.25 | [data/privacy-results.json](../data/privacy-results.json). Re-score free: `node scripts/experiment.mjs score`. Runs: [data/runs-v6/](../data/runs-v6/). Re-scoring reproduces the best attacker (0.31) and its interval; two attackers that break ties at random move by about ±0.03 between re-scores |
| <a id="m3"></a>M3 | Version history: random 1.00, v1 0.50, v2 0.57, v3 0.45, v4 0.38, v5 0.26 (16 runs each) | [data/privacy-results-v1.json](../data/privacy-results-v1.json) … [v5](../data/privacy-results-v5.json) |
| <a id="c1"></a>C1 | The attackers (first, famous, format, learned, rarest) | [scripts/experiment.mjs](../scripts/experiment.mjs) |
| <a id="c2"></a>C2 | Decoys matched on fame, name format, registry answer and SEC filings | [src/decoys.js](../src/decoys.js) (`styleLike`, `resolves`, `pickMatched`) |
| <a id="c3"></a>C3 | Fixed cover sets: a bundle looks the same whichever member was wanted | [src/decoys.js `coverSetFor`](../src/decoys.js), [data/cover-sets.json](../data/cover-sets.json) |
| <a id="c4"></a>C4 | Every check of every party is shuffled together and spaced with jitter | [src/private.js](../src/private.js) |
| <a id="t1"></a>T1 | Tests for C2–C4 | [test/decoys.test.mjs](../test/decoys.test.mjs) |

## Who asked: one-time payers and the screened pool

| ID | Claim | Source |
|---|---|---|
| <a id="c5"></a>C5 | Each purchase uses a brand-new wallet, funded into its Telegraph escrow | [src/payers.js `oneTimePayer`](../src/payers.js) |
| <a id="c6"></a>C6 | Pool mode: the payer is funded by a zero-knowledge withdraw | [src/payers.js `poolPayer`](../src/payers.js), [circuits/withdraw.circom](../circuits/withdraw.circom), [contracts/ScreenedPool.sol](../contracts/ScreenedPool.sol) |
| <a id="c7"></a>C7 | A deposit is spendable only after the screener approves it with a Telegraph sanctions receipt, stored on chain | [contracts/ScreenedPool.sol `approve(commitment, screeningSignal)`, line 137](../contracts/ScreenedPool.sol#L137); [src/screener.js](../src/screener.js) |
| <a id="c8"></a>C8 | Timing rule: a deposit needs 3 newer approved deposits before it can be spent | [src/payers.js line 67](../src/payers.js#L67) |
| <a id="t2"></a>T2 | Tests: circuit, Merkle tree, contract on a local chain, screening fallback, timing rule | [test/pool-circuit.test.mjs](../test/pool-circuit.test.mjs), [test/pool-contract.test.mjs](../test/pool-contract.test.mjs), [test/screener.test.mjs](../test/screener.test.mjs), [test/cover.test.mjs](../test/cover.test.mjs) |
| <a id="r3"></a>R3 | Current pool (v4) and its deploy | [0xff7b…e309 on Etherscan](https://sepolia.etherscan.io/address/0xff7b916dee345bcba14a732685e50a9dc82de309); [data/pool.json](../data/pool.json) |
| <a id="m4"></a>M4 | Hiding set at each private run: 8 (Barclays, 15 Nov, pool v1), 16 (Vodafone, 19 Nov), 22 (Siemens, 23 Nov) | `privacy.anonymitySet` in [assessments/2026-11-15-private-barclays-plc.json](../assessments/2026-11-15-private-barclays-plc.json), [Vodafone](../assessments/2026-11-19-private-vodafone-group-plc.json), [Siemens](../assessments/2026-11-23-private-siemens-aktiengesellschaft.json) |
| <a id="m5"></a>M5 | Twice-daily privacy trials: 9 spending trials; the tracer linked only the first (23 Nov, before the timing rule). In the 8 since, its best guess was exactly chance each time, while the set grew from 23 to 34 approved deposits (3 Dec) | [data/trials/](../data/trials/) (`trace` in each file), [data/trials/summary.json](../data/trials/summary.json) |
| <a id="c9"></a>C9 | The tracer: an attacker that sees only public chain data | [src/tracer.js](../src/tracer.js), tested in [test/tracer.test.mjs](../test/tracer.test.mjs) |

## Every answer has a receipt

| ID | Claim | Source |
|---|---|---|
| <a id="m6"></a>M6 | Barclays live run (15 Nov): 6 of 6 receipts re-verified (payer and settlement tx match) | `real.verification` in [assessments/2026-11-15-private-barclays-plc.json](../assessments/2026-11-15-private-barclays-plc.json); memo [.md](../assessments/2026-11-15-private-barclays-plc.md) |
| <a id="c10"></a>C10 | Each receipt is re-fetched from the public record and compared with the payer and tx | [src/assess.js `verify`](../src/assess.js) |
| <a id="t3"></a>T3 | Tests: a record paid by another wallet, or with a different tx, is caught | [test/assess.test.mjs](../test/assess.test.mjs) |

## The auditor

| ID | Claim | Source |
|---|---|---|
| <a id="c11"></a>C11 | Records sealed to an auditor key: X25519 → HKDF-SHA256 → AES-256-GCM | [src/audit.js line 5](../src/audit.js#L5) |
| <a id="m7"></a>M7 | Verifier output: Barclays 27/27, Tesco (bought by an AI agent on its own) 30/30, Vodafone 29/29, Siemens 28/28 | [evidence/audit-verify-2026-11-15-barclays.txt](../evidence/audit-verify-2026-11-15-barclays.txt), [agent-tesco](../evidence/audit-verify-2026-11-15-agent-tesco.txt), [vodafone](../evidence/audit-verify-2026-11-19-vodafone.txt), [siemens](../evidence/audit-verify-2026-11-23-siemens.txt) |
| <a id="m8"></a>M8 | The agent's own run (sanitized transcript) | [evidence/agent-run-2026-11-15-tesco-plc.jsonl](../evidence/agent-run-2026-11-15-tesco-plc.jsonl) |
| <a id="t4"></a>T4 | Tests: envelope, verifier, funding facts | [test/audit.test.mjs](../test/audit.test.mjs), [test/audit-verify.test.mjs](../test/audit-verify.test.mjs) |

## The three checks

| ID | Claim | Source |
|---|---|---|
| <a id="c12"></a>C12 | Counterparty assessment: sanctions (two miners must agree), registry, filings, adverse news → CLEAR / FLAG / REVIEW | [src/assess.js `CHECKS`, `judge`](../src/assess.js); tests [test/assess.test.mjs](../test/assess.test.mjs) |
| <a id="m9"></a>M9 | Pre-trade: own wallet, $25k trade → GO (price moves 0.16%); Lazarus Group wallet → STOP | [evidence/pretrade-2026-11-28.json](../evidence/pretrade-2026-11-28.json); rules [src/pretrade.js](../src/pretrade.js), tests [test/pretrade.test.mjs](../test/pretrade.test.mjs) |
| <a id="m10"></a>M10 | Supplier check, Siemens: with Telegraph APPROVE (clean) and HOLD (13 invoiced, 12 accepted); the same agent without Telegraph stopped at REVIEW | [docs/supplier-with-without-telegraph.md](supplier-with-without-telegraph.md), transcripts [evidence/agent-supplier/](../evidence/agent-supplier/) |
| <a id="t5"></a>T5 | The saved Siemens answers replay offline to the same APPROVE and HOLD | [test/supplier-replay.test.mjs](../test/supplier-replay.test.mjs); rules [test/supplier.test.mjs](../test/supplier.test.mjs) |
| <a id="m11"></a>M11 | 5 of 5 supplier cases decided as expected | [cases/supplier/](../cases/supplier/), results [assessments/supplier/](../assessments/supplier/) |

## Spend safety

| ID | Claim | Source |
|---|---|---|
| <a id="c13"></a>C13 | Caps on by default: $0.10 per miner payment, $2.00 per instance, checked before any money moves | [src/index.js lines 61–72](../src/index.js#L61-L72); MCP: one instance per session, [src/mcp.js](../src/mcp.js) |
| <a id="c14"></a>C14 | A price over the per-payment cap is refused before signing | [src/telegraph.js `escrowFetch`](../src/telegraph.js) |
| <a id="t6"></a>T6 | Tests | [test/caps.test.mjs](../test/caps.test.mjs), [test/telegraph.test.mjs](../test/telegraph.test.mjs), [test/library.test.mjs](../test/library.test.mjs) |

## The two miners

| ID | Claim | Source |
|---|---|---|
| <a id="r4"></a>R4 | `tacitum-adverse-media` active on Anjoman, id 7314402, registration 5307 | [Anjoman listing](https://anjoman.ai/dashboard/explore/miners/tacitum-adverse-media) |
| <a id="m12"></a>M12 | Adverse-media blind test: precision 0.91, recall 0.71, F1 0.80 (63 headlines never seen while tuning) | `test` in [miner/eval/results.json](../miner/eval/results.json); re-run `node miner/eval/run.mjs` |
| <a id="m13"></a>M13 | `LIQUIDITY_DEPTH_VERIFY` was the most-failed intent: 603 asks in 24–27 Nov, 32% usable; 10 pools asked 402 times with 0 answers | [benchmarks/liquidity-depth/FINDINGS.md](../benchmarks/liquidity-depth/FINDINGS.md) |
| <a id="m14"></a>M14 | Pool-depth miner: 12 of 12 within 2% of GeckoTerminal (median error 0.13%); 50 of 50 top pools answered | `summary` in [eval-results.json](../benchmarks/liquidity-depth/eval-results.json) and [eval-wide-results.json](../benchmarks/liquidity-depth/eval-wide-results.json); re-run `node benchmarks/liquidity-depth/eval.mjs --reuse` |
| <a id="r5"></a>R5 | BisonFi pool: ours $4,170,858; the router's pick $0 | [ours](https://devnode.telegraphprotocol.com/engine/v1/signal/0x598da16ea5cbe6524374e38e222f2214fb67de5e8eeacc74e1df6f00aaf8a500), [router's pick](https://devnode.telegraphprotocol.com/engine/v1/signal/0xe8945486aea958b1a3cb3fb6eee60bb058f3211099ce2a62ce9776e8708d3140) |
| <a id="r6"></a>R6 | Pool-depth registration 6222, id 7314403 | [tx on Etherscan](https://sepolia.etherscan.io/tx/0xb74e4b4114c77e44b2827e5a2cd1e69b1e309ba28403c7984953c987e29b6f55) |
| <a id="m15"></a>M15 | The BisonFi answer bought through Tacitum among 3 decoy pools | [evidence/depth-through-tacitum-2026-11-28.json](../evidence/depth-through-tacitum-2026-11-28.json) |

## Other builders' miners, tested through Tacitum

| ID | Claim | Source |
|---|---|---|
| <a id="m16"></a>M16 | DelayClaim's `TRAVEL_DISRUPTION_GENERAL` question asked through Tacitum among decoy flights: 8 of 8 answered | [evidence/delayclaim-through-tacitum-2026-12-02.json](../evidence/delayclaim-through-tacitum-2026-12-02.json), [scripts/try-delayclaim.mjs](../scripts/try-delayclaim.mjs) |
| <a id="m17"></a>M17 | DelayClaim's hosted app tested live: 4 paid answers, claim correctly blocked | [evidence/delayclaim-app-test-2026-12-02.json](../evidence/delayclaim-app-test-2026-12-02.json) |
| <a id="m18"></a>M18 | A route-ETA miner (7319206, `ROUTE_ETA_GENERAL`): 6 paid questions, 6 answered, receipts saved | [evidence/route-miner-test-2026-12-01.json](../evidence/route-miner-test-2026-12-01.json), [scripts/try-route-miner.mjs](../scripts/try-route-miner.mjs) |

## Limits we state

| ID | Claim | Source |
|---|---|---|
| <a id="m19"></a>M19 | No outside users yet: every request to our miners was paid by our own wallets | [evidence/miner-usage-2026-11-23.json](../evidence/miner-usage-2026-11-23.json) (27 of 27 ours) |
| <a id="m20"></a>M20 | Tests: count and coverage, generated by CI's command | [docs/assets/test-summary.json](assets/test-summary.json), [docs/TESTS.md](TESTS.md) |
