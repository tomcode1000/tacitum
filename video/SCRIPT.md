# Tacitum demo video: script

**Runtime:** about 4:00 with pauses (the rules allow 2–5 min). **Format:** 1920×1080, narration plus a second voice, on-screen proof for every number.
**For:** Telegraph Season II judges. They must leave knowing the problem, the solution and how it works, and be able to check every claim.

## The idea

Telegraph's feed is public. That is its strength (every answer has a receipt) and, for due diligence, its flaw: the audience sees what you ask. So the film has two voices:

- **The Narrator:** calm, precise, explains.
- **The Watcher:** someone reading the public feed. Close-miked, curious, slightly too pleased with himself. At first he sees everything. Each time Tacitum adds a layer, he sees less. His last line is the payoff.

The Watcher is a character, not a real person, and the feed rows on screen are ours: only our own wallets appear in full (repo ground rule). Other rows, if any, are blurred.

## What the last video taught us (Doris, 28 Nov)

- **A number in the first breath.** Doris opened on the size of the problem. Here: the feed row itself.
- **One concrete case followed all the way through.** Doris followed one scam email. Here: one Barclays check, then one BisonFi pool.
- **A character voice for the emotional beats; the narrator for facts.** The Watcher plays the role Doris's own voice played.
- **Measured results said plainly, near the end,** then one quotable closing line.
- **One short line per idea.** No line over about 12 seconds.
- Same build pipeline: Fish Audio library voices (no cloned real people), a cue sheet, a HyperFrames film from real screenshots, CapCut for the final pass.

## Script

Timings assume about 2.5 words a second. "Proof" is what a judge can open to check the line.

### Act 1: The window (0:00–0:38)

| # | Time | Voice | Line | On screen | Proof |
|---|---|---|---|---|---|
| 01 | 0:00 | Watcher | "Barclays P-L-C. Sanctions. Company registry. Filings. Adverse news. Somebody's about to do a deal with Barclays." | Black. Then a single live feed row types itself in, monospace: `[intent] SANCTIONS_SCREENING_MATCH_GENERAL → {"name":"Barclays PLC"}`, then three more rows. | Our open baseline run (`assessOpen`), our wallet |
| 02 | 0:09 | Narrator | "On Telegraph, every question is public. That's the point: every answer has a receipt anyone can check." | Pull back: the feed is a long scrolling wall. One receipt opens at `/engine/v1/signal/…`. | devnode `/daemon/api/questions` |
| 03 | 0:17 | Narrator | "But when a bank, a fund or an agent screens a counterparty, the whole market learns who, before the deal is signed." | The Barclays row glows; small "watchers" (cursor icons) gather around it. | |
| 04 | 0:26 | Watcher | "And I can see who paid." | Zoom to the payer column: one wallet address, highlighted. | Open run's signal record (`wallet_address`) |
| 05 | 0:32 | Narrator | "So the institutions Telegraph wants most can't use it for due diligence." | Title card, quiet: **The receipts are the point. The audience is the problem.** | |

### Act 2: Tacitum (0:38–1:42)

| # | Time | Voice | Line | On screen | Proof |
|---|---|---|---|---|---|
| 06 | 0:38 | Narrator | "Tacitum is the private, compliant buying layer for Telegraph. Screen anyone. Tell no one. Prove everything." | Logo, then the landing page hero. | tacitum.54-255-109-186.sslip.io |
| 06b | 0:45 | Narrator | "Buying through it is one line of code, or one tool call for an AI agent. Tacitum pays Telegraph's miners for you, about a cent an answer." | Split: the code `t.assess({ name: "Barclays PLC" })`, and an agent terminal listing Tacitum's tools (`private_assess`, `private_ask`, `pre_trade_check`, `supplier_check`). | README "Use it"; `src/mcp.js` |
| 07 | 0:47 | Narrator | "Every real check is bought alongside three decoys: companies from the same country, with the same public profile, shuffled and spaced out in time." | Four company cards deal onto the table like playing cards and shuffle. | `src/decoys.js` |
| 08 | 0:56 | Watcher | "Barclays. GSK. AstraZeneca. National Grid. …Which one?" | The four real feed rows from the 15 Nov run, identical in shape. The Watcher's cursor hovers between them. | `assessments/2026-11-15-private-barclays-plc.json` |
| 09 | 1:03 | Narrator | "We attacked it ourselves. Thirty-two live runs. Our best attacker finds the real company thirty-one percent of the time. A blind guess gets twenty-five." | Experiment chart (`docs/screenshots/experiment-v5.png`): bars against the 25% line, interval 18–49%. | `node scripts/experiment.mjs score` |
| 10 | 1:13 | Narrator | "Then, who paid. The buyer is a brand-new wallet, funded by a zero-knowledge withdraw from a shared pool." | Animated path: desk wallet → pool → ZK proof → fresh payer → Telegraph. | `circuits/withdraw.circom` |
| 10b | 1:20 | Narrator | "And the pool stays clean: every depositor is screened through Telegraph sanctions first, with the receipt stored on chain." | The Screened pool page; one `Approved` event opens to show its signal hash. | Pool page; `Approved` events on Etherscan |
| 11 | 1:28 | Watcher | "A wallet I've never seen. Funded by… one of thirty-one." | 31 deposit dots light up; the Watcher's line to the payer fades out. | `data/screening/pool-v4-approvals.json` |
| 12 | 1:33 | Narrator | "Private from the market, never from the auditor. Every purchase is sealed to the auditor's key, and their verifier re-checks each claim against public data." | The memo with receipt links; a padlock seals it to "auditor key". | `src/audit.js` |
| 12b | 1:41 | Narrator | "On the fifteenth of November, an AI agent used Tacitum's tool by itself and bought a check on Tesco. The auditor's verdict: thirty of thirty claims confirmed." | The agent's sanitized transcript: the `private_assess` call, the memo coming back; then the verifier output landing on "30/30". | `evidence/agent-run-2026-11-15-tesco-plc.jsonl`, `evidence/audit-verify-2026-11-15-agent-tesco.txt` |

### Act 3: The question nobody could answer (1:42–2:42)

| # | Time | Voice | Line | On screen | Proof |
|---|---|---|---|---|---|
| 13 | 1:42 | Narrator | "Then we asked what Telegraph fails to answer. Across ten thousand requests, the most-failed question was: how much money is in this Solana pool?" | The feed analysis: intents ranked by unanswered asks; LIQUIDITY_DEPTH at the top. | `benchmarks/liquidity-depth/FINDINGS.md` |
| 14 | 1:53 | Narrator | "Six hundred and three asks in three days. One BisonFi pool was asked two hundred and sixteen times. Answered: zero." | Counter rolls to 216; a row of red "unsupported_pool" errors. | `benchmarks/liquidity-depth/cases.json` |
| 15 | 2:02 | Narrator | "So we built a miner. It reads the pool's own vaults from the chain, names every account it used, and confirms through Jupiter that trades really route through that pool." | The Pool depth page: paste the address, the answer lands with the vault table and Solscan links (caption: "free to try on our site"). | depth.html, live |
| 16 | 2:13 | Narrator | "Then we bought the answer on Telegraph the way an agent would: through Tacitum, from a one-time wallet, hidden among three ordinary pools." | Four pool rows in the feed, BisonFi among Orca and Raydium; the payer `0x4b17…F805` is a wallet with no history. | `evidence/depth-through-tacitum-2026-11-28.json` |
| 16b | 2:22 | Narrator | "Four point one seven million dollars. Asked the same question, the miner Telegraph's router picked said zero." | Split screen of two public receipts: ours $4,170,858, the router's pick $0. | The two signal links in `depth-miner/README.md` |
| 17 | 2:20 | Narrator | "Against GeckoTerminal: twelve of twelve within two percent. And where an exchange keeps its money outside the pool, it declines and says why, instead of guessing." | Accuracy stats (12/12 within 2%; 50/50 top pools answered as a caption); then the Scorch example: "Declined: Scorch keeps inventory in vaults shared across its pools." | `eval-results.json`, `eval-wide-results.json` |
| 18 | 2:33 | Narrator | "Registered on Telegraph as tacitum-pool-depth. The pools behind two hundred and thirty unanswered requests now have an answer." | Anjoman listing, "Active"; registration tx. | Registration 6222 |

### Act 4: Together (2:42–3:12)

| # | Time | Voice | Line | On screen | Proof |
|---|---|---|---|---|---|
| 19 | 2:42 | Narrator | "Then we joined the two. An agent about to swap calls one Tacitum tool: pre-trade check." | Agent terminal: `pre_trade_check({ pool: "8FnX…FzLo", sizeUsd: 25000, counterparty: "0x…" })`. | `src/mcp.js` |
| 19b | 2:48 | Narrator | "Tacitum buys the pool's depth from our miner, and the counterparty's sanctions screen from Telegraph's sanctions miners, from one fresh wallet, among decoy pools and decoy wallets." | Diagram: agent → Tacitum → one-time wallet → Telegraph → (tacitum-pool-depth ×4, sanctions miners ×4) → receipts back. | `src/pretrade.js` |
| 20 | 2:54 | Watcher | "Four pools. Four wallets. They could be trading any of them." | The Watcher's view: eight identical-looking rows. | `evidence/pretrade-2026-11-28.json` |
| 21 | 2:59 | Narrator | "Our own wallet, a twenty-five-thousand-dollar trade: GO. A Lazarus Group wallet: STOP. Every answer has a receipt." | Two verdict cards: green GO with "price moves 0.16%", red STOP with "matched a sanctions list". | GO and STOP receipts |
| 21b | 3:07 | Narrator | "The same layer checks a supplier before an invoice is paid: its registry, sanctions, website and exchange rate, and the invoice against the order." | Agent terminal: `supplier_check({ legalName: "Siemens Aktiengesellschaft", jurisdiction: "DE", … })`; five check rows tick in, each with its miner count. | `src/supplier.js`, `docs/supplier-with-without-telegraph.md` |
| 21c | 3:16 | Narrator | "Siemens, every check passed: APPROVE. An invoice for one unit too many: HOLD. Without Telegraph, the same agent couldn't finish the checks, and stopped at REVIEW." | Three verdict cards: green APPROVE (12 invoiced, 12 accepted), red HOLD (13 invoiced, 12 accepted), grey REVIEW labelled "same agent, no Telegraph". | `evidence/agent-supplier/` (19 Nov) |

### Close (3:12–3:32)

| # | Time | Voice | Line | On screen | Proof |
|---|---|---|---|---|---|
| 22 | 3:12 | Narrator | "A library and an MCP server any agent can install. Two miners filling Telegraph's gaps. Ninety-nine tests, a receipt for every claim. Testnet today; the mainnet checklist is in the repo." | Fast montage: `claude mcp add tacitum`, both Anjoman listings, CI green, EVIDENCE.md, THREAT-MODEL.md. | GitHub |
| 23 | 3:24 | Watcher | "…I've got nothing." | The feed again, the same rows, now meaningless. | |
| 24 | 3:27 | Narrator | "Tacitum. Screen anyone. Tell no one. Prove everything." | Logo, repo URL, live demo URL. | |

## Every number, and where it comes from

| Number | Source |
|---|---|
| 32 runs, best attacker 31% (95% interval 18–49%), chance 25% | `data/privacy-results.json` |
| 31 approved, screened deposits in the current pool | `data/screening/pool-v4-approvals.json` (28 Nov) |
| Agent-bought Tesco check, auditor 30/30 (15 Nov) | `evidence/agent-run-2026-11-15-tesco-plc.jsonl`, `evidence/audit-verify-2026-11-15-agent-tesco.txt` |
| BisonFi answer bought through Tacitum among 3 decoy pools, payer 0x4b17…F805 | `evidence/depth-through-tacitum-2026-11-28.json` |
| 603 asks, 32% usable; 216 asks on the BisonFi pool, 0 answered | feed of 24–27 Nov, `FINDINGS.md` |
| $4,170,858 ours vs $0 router pick | signal records in `depth-miner/README.md` |
| 12/12 within 2%; 50/50 answered | `eval-results.json`, `eval-wide-results.json` |
| Pools behind 230 of the 402 never-answered asks now answered | `eval-results.json` |
| GO (price moves 0.16%) and STOP (Lazarus) | `evidence/pretrade-2026-11-28.json` |
| Siemens: APPROVE (clean), HOLD (13 invoiced, 12 accepted); without Telegraph REVIEW | `docs/supplier-with-without-telegraph.md`, `evidence/agent-supplier/` |
| 99 tests | `docs/assets/test-summary.json` |

## Deliberately left out

- Adverse-media precision and recall (0.91 / 0.71): true, but one more number slows Act 2. It appears in the montage (cue 22) as a listing card.
- The timing leak our tracer found and fixed: it's in EVIDENCE and THREAT-MODEL. In a 3:30 film it would need a whole beat to explain fairly, so it's better told in full in the docs than half-told here.
- Outside adoption: there isn't any yet, so the film doesn't imply it. "Two hundred and thirty requests now have one" refers to the asked pools, not to outside callers.

## Optional 90-second cut (Track 02 only)

Cues 13–18, then 19 and 21, then 24, with "Tacitum" replaced by "tacitum-pool-depth" in the last line.
