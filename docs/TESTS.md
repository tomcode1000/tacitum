# Tests

**147 of 147 passing** across 19 files · line coverage **80.2%** of library code (test files excluded) · generated 2026-12-03 by `node scripts/test-summary.mjs`, the same command CI runs.

No wallet, key or network is needed. Telegraph, GLEIF, Wikipedia and the news feeds are faked in the tests; the pool contract runs on a local Hardhat chain; the withdraw circuit proves locally. Paid behaviour is also checked by replaying answers saved from live runs ([test/supplier-replay.test.mjs](../test/supplier-replay.test.mjs)).

```bash
npm ci && npm test            # the suite
node scripts/test-summary.mjs # with coverage; rewrites this file and docs/assets/test-summary.json
```

## Coverage by file

The code not covered here is what sends real Sepolia transactions: funding one-time payers, pool deposits and withdraws, the screener's approvals and the tracer's log scans. The live runs exercise it, and their records are in [evidence/](../evidence/), [assessments/](../assessments/) and [data/trials/](../data/trials/).

| File | Lines | Branches | Functions |
|---|---|---|---|
| `depth-miner/lib/depth.js` | 95% | 85% | 90% |
| `miner/lib/adverse.js` | 100% | 82% | 94% |
| `src/assess.js` | 100% | 98% | 100% |
| `src/audit.js` | 71% | 85% | 78% |
| `src/config.js` | 81% | 100% | 0% |
| `src/decoys.js` | 63% | 75% | 77% |
| `src/index.js` | 68% | 65% | 33% |
| `src/memo.js` | 100% | 81% | 100% |
| `src/monitor.js` | 95% | 79% | 80% |
| `src/payers.js` | 33% | 100% | 20% |
| `src/pool.js` | 64% | 95% | 59% |
| `src/pretrade.js` | 100% | 86% | 95% |
| `src/private.js` | 100% | 100% | 100% |
| `src/screener.js` | 49% | 100% | 40% |
| `src/supplier.js` | 99% | 89% | 98% |
| `src/telegraph.js` | 93% | 84% | 94% |
| `src/tracer.js` | 56% | 95% | 70% |

## Every test

### [test/assess.test.mjs](../test/assess.test.mjs)

The counterparty assessment: which miners get paid, how answers become verdicts, and how every receipt is re-checked against the public record. Offline: a fake Telegraph client answers the questions, and the public records are pre-seeded in the on-disk cache.

- sanctions are asked of miners in order until two give a definite answer
- sanctions stop paying once two miners have answered definitely
- registry stops after two usable answers; news stops at the first answer
- an answer with a null result is not counted as an answer
- judge: two definite clears and a clean adverse-media screen give CLEAR
- judge: any sanctions match is a FLAG, whatever the other miner said
- judge: one clear is not enough, and a null answer neither clears nor blocks
- judge: an inactive registry entry is a FLAG; no registry answer is REVIEW
- judge: the adverse-media miner's items found are a FLAG; an unclear answer is REVIEW
- judge: for general news, no sources is REVIEW, adverse words are a FLAG
- assess(): buys every check, re-verifies each receipt, and totals the cost
- memo: failed answers are listed with their status, and private mode explains the cover

### [test/audit-verify.test.mjs](../test/audit-verify.test.mjs)

The auditor's verifier on an opened record, and the funding facts it is given. Offline: public records are pre-seeded in the cache. The pool-funded path (on-chain deposit, approval and withdraw) is checked live; its saved output is evidence/audit-verify-*.txt.

- every receipt, real and decoy, must be a public record paid by the payer
- a receipt paid by another wallet, or missing from the feed, fails the record
- funding facts come from the payer's saved key record

### [test/audit.test.mjs](../test/audit.test.mjs)

Audit envelope: round trip, wrong key, tampering. Run: npm test

- the auditor opens what was sealed to them
- another key cannot open it
- a changed byte is detected
- the envelope reveals nothing readable

### [test/caps.test.mjs](../test/caps.test.mjs)

Spend caps are on by default. These checks run offline: the cap trips before any network call.

- default total cap ($2) refuses an assessment that would fund more
- a raised cap is honoured only when set explicitly
- ask() is capped the same way
- the total cap covers every call on an instance, whatever k each call uses
- the MCP server keeps one instance, so its cap is per session, not per call
- the MCP server keeps state in the home folder, not the project it runs in

### [test/cover.test.mjs](../test/cover.test.mjs)

Timing rule: the newest deposits cannot be spent, because "most recent deposit" would identify them.

- the newest deposit is never spendable
- a deposit becomes spendable once enough newer deposits exist
- an unknown deposit is not spendable

### [test/decoys.test.mjs](../test/decoys.test.mjs)

Decoys: name styling (a decoy must look typed by the same person), fame buckets, reuse of fixed cover sets, and the private bundle that shuffles every check of every party together. Offline: Wikipedia and GLEIF are faked through global fetch; Telegraph through a fake client.

- decoy names copy the target's casing and suffix
- fame buckets: no hits, a few, many
- fame is looked up once, on Wikipedia, and cached
- a name resolves only if GLEIF has that exact legal name (punctuation aside)
- a known cover set is reused, so every member is screened with the same bundle
- random decoys (the baseline) come from a GLEIF registration day and never include the target
- private bundle: k parties, every check of every party shuffled together, only the real memo returned
- a one-time payer waits for notBefore before its first paid call

### [test/library.test.mjs](../test/library.test.mjs)

The library's guard rails: refuse unsafe setups before any wallet is funded. Offline.

- a funder account is required
- pool mode refuses a relayer that is the funder itself (it would link the withdraw to the desk)
- ask() without a decoy is refused: one question alone hides nothing
- monitor() without a watchlist is refused
- pool mode is capped by the pool's fixed deposit size, not the requested amount
- shipped constants: the pool on Sepolia, the funding settle time, and the four checks

### [test/monitor.test.mjs](../test/monitor.test.mjs)

Watchlist monitor, offline: verdict rule, change detection, and that decoys are bought but not reported.

- news verdict: clean screen, items found, and failures
- every name is asked with its decoys, only real names are reported
- diff reports new names and changed verdicts only

### [test/pool-circuit.test.mjs](../test/pool-circuit.test.mjs)

Circuit + tree tests (no chain needed). Run: node --test test/

- a member of the approved set can withdraw
- the proof is bound to its recipient and fee
- a note that was never approved cannot prove membership
- tree root matches an independent rebuild after more inserts

### [test/pool-contract.test.mjs](../test/pool-contract.test.mjs)

ScreenedPool contract tests on a local chain (Hardhat node, chainId 11155111). Run: npm test Deploys the real pool, Poseidon hasher and Groth16 verifier against mock USDC and escrow, and checks every rule: gasless deposits bound to their commitment, screener-only approval, refunds, reclaim after the delay, withdraw into escrow, double spend, unknown roots, bound recipients, fee cap.

- a gasless deposit lands as pending under the signer's name
- a copied signature cannot fund a different commitment
- only the screener can approve
- a rejected deposit is refunded and never enters the set
- an unscreened deposit can be reclaimed by its depositor only after the delay
- withdraw: a valid proof funds the payer's escrow; reuse, bad roots, swapped recipients and high fees fail

### [test/pretrade.test.mjs](../test/pretrade.test.mjs)

Pre-trade check: every verdict path, the privacy mix, and the decoy formats. Offline.

- GO: deep pool, small trade, clear counterparty
- GO without a counterparty: depth only
- STOP: sanctions match beats everything
- HOLD: sanctions answer without a receipt is not clear
- HOLD: pool declined by the miner (no figure)
- STOP outranks HOLD
- CAUTION: price impact above the limit
- CAUTION: trade larger than the measured sizes
- CAUTION: trade too large relative to the pool
- CAUTION: route not confirmed through this pool
- decoy wallets keep the real wallet's format
- decoy pools never include the real pool
- run: real pool and wallet are hidden among decoys, only the real answer returns
- run: sanctions match on the real wallet only -> STOP
- run: miner declines the pool -> HOLD, decoys still bought
- run: sanctions fall back to the next miner when the first gives no receipt
- run: input checks
- full answer: taken from the public record when the buyer only gets liquidity_usd
- full answer: record unavailable -> thin answer kept, and the verdict stays cautious
- full answer: used as-is when the buyer already has it

### [test/screener.test.mjs](../test/screener.test.mjs)

Screening fallback: a down miner or an answer without a receipt never approves a deposit.

- skips a miner that is down and takes the next clear answer
- an answer without a receipt is not clear, even if it says no match
- a match on the first clear miner stops there (no shopping for a clean answer)
- a non-boolean matched value is not clear

### [test/supplier-replay.test.mjs](../test/supplier-replay.test.mjs)

Replays the real 19 Nov 2026 supplier runs offline: every miner answer saved in evidence/agent-supplier/records/ is fed back through supplierCheck() by a fake client, and the decision must come out the same as it did live. Then the failure paths around it.

- the saved clean Siemens run replays to APPROVE, with the same answers per check
- the saved mismatch run replays to HOLD on the three-way match alone
- every miner down gives REVIEW, never APPROVE
- a client that throws is recorded as a failed answer, not a crash

### [test/supplier.test.mjs](../test/supplier.test.mjs)

Supplier check decision rules, offline: every check, the three-way match, and the final decision.

- registry passes only when two registries confirm an active company with the same legal name
- sanctions: any match fails, two clear screens pass, one is not enough
- TLS and URL safety
- FX needs two agreeing sources; EUR rate is EUR per USD
- three-way match catches unit, price, total and acceptance mismatches
- decision: any failure holds, any gap reviews, all pass approves

### [test/telegraph.test.mjs](../test/telegraph.test.mjs)

The paid Telegraph client, against a fake node: how a 402 is answered with a signed escrow message, the per-payment price cap, retries, the 422 resend, and the public-record cache. Offline: global fetch is replaced for the whole file.

- a 402 is answered with a signed escrow message, timed by the node's clock
- a price over the per-payment cap is refused before anything is signed
- a 402 without an escrow offer is returned as is, unpaid
- insufficient escrow stops the run instead of retrying into refusals
- dropped connections are retried, then reported as status 0 without throwing
- a predicted failure (unpaid 422) is resent once with acknowledge_warnings
- public records are fetched once and then served from the cache
- a record not yet published is null with no wait, and is not cached

### [test/tracer.test.mjs](../test/tracer.test.mjs)

Tracer scoring rule: the probability its top pick is the real deposit, with ties shared.

- timing attack wins when the real deposit is the most recent one
- ties share the score; a feature every candidate shares scores chance
- a heuristic that points elsewhere scores 0

### [miner/test/classify.test.mjs](../miner/test/classify.test.mjs)

Headline classification cases taken from real answers. Run: node --test miner/test/

- …: …

*(Names with … are one test per case in the file's table.)*

### [miner/test/screen.test.mjs](../miner/test/screen.test.mjs)

The adverse-media miner's full answer, from fake news feeds: de-duplication across feeds, law-firm adverts kept out of the count, the risk rule, and what happens when sources fail. Offline: GDELT and Google News RSS are faked through global fetch.

- items found in both feeds are counted once; serious items from 2+ outlets are high risk
- law-firm investor adverts are listed but not counted as adverse reporting
- one source down is fine; a clean screen says so plainly
- a single outlet or non-serious categories are elevated, not high
- no source answering is an error (503), never an empty clean result
- an empty query is refused (400)
- collect() returns both raw feeds for the evaluation set builder

### [depth-miner/test/depth.test.mjs](../depth-miner/test/depth.test.mjs)

Offline tests for the pool-depth miner: every rule and failure path, with a fake chain and Jupiter.

- chain must be Solana; common spellings accepted
- pool must be a base58 address, not a name
- liquidity is the USD sum of the two pool-owned reserve vaults
- route verified only when Jupiter routes through this exact pool
- no route at all still answers with medium confidence
- depth never quotes more than the out-side reserve
- unpriced and dust tokens are excluded from the headline figure
- a third priced token is reported separately, not added
- two vaults of the same mint: the larger is the reserve
- zero-balance vaults are ignored
- missing account -> 404 pool_not_found
- token mint or wallet -> not_a_pool
- reserves held outside the pool: declined with the DEX's reason, never guessed
- unknown program with one funded vault: declined generically
- no prices -> unpriced_reserves, not a zero
- only one side priced -> unpriced_reserves
- answer carries what a checker needs: vaults, slot, method, sources
- liquidity_usd stays inside the intent's declared range
- Jupiter down: reserves still answered, depth empty
- slow Jupiter quotes are cut off by the time budget
- base58 encodes known keys
- Raydium v4: reserves come from the vaults named in the pool, spam sent to the pool is ignored
- Raydium v4 account too short to be a pool -> not_a_pool
- Raydium v4 vaults missing -> declined, not zero
- layout table: offsets fit inside the declared account size
- PumpSwap: unpriced token valued by the pool ratio, so both sides are equal
- ratio pricing is never used for pools that are not constant-product
- both sides unpriced: declined even for constant-product pools
- pool worth under $1: dust_pool decline, never an out-of-range number
- indexed RPC calls skip providers that refuse them
- known vaults: re-read with getMultipleAccounts, no indexed lookup
- known vault whose owner changed is not counted; falls back to a fresh lookup
- Jupiter price API down -> 503 price_unavailable, retryable, not 'unpriced'
