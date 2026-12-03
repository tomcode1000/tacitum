# Tacitum

[![tests](https://github.com/tomcode1000/tacitum/actions/workflows/test.yml/badge.svg)](https://github.com/tomcode1000/tacitum/actions/workflows/test.yml)
[![test count](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ftomcode1000%2Ftacitum%2Fmain%2Fdocs%2Fassets%2Ftest-summary.json&query=%24.label&label=tests&color=brightgreen)](docs/assets/test-summary.json)
[![coverage](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ftomcode1000%2Ftacitum%2Fmain%2Fdocs%2Fassets%2Ftest-summary.json&query=%24.coverageLabel&label=coverage&color=brightgreen)](docs/TESTS.md)
[![CodeQL](https://github.com/tomcode1000/tacitum/actions/workflows/codeql.yml/badge.svg)](https://github.com/tomcode1000/tacitum/actions/workflows/codeql.yml)
[![live demo](https://img.shields.io/badge/live%20demo-tacitum-c9a227)](https://tacitum.54-255-109-186.sslip.io)
[![Telegraph](https://img.shields.io/badge/built%20on-Telegraph-1f2937)](https://telegraphprotocol.com)
[![miner on Anjoman](https://img.shields.io/badge/miner-active%20on%20Anjoman-1f2937)](https://anjoman.ai/dashboard/explore/miners/tacitum-adverse-media)
[![pool-depth miner](https://img.shields.io/badge/pool--depth%20miner-registered%207314403-1f2937)](depth-miner/README.md)

**The private, compliant buying layer for [Telegraph](https://telegraphprotocol.com). Screen anyone. Tell no one. Prove everything.**

Tacitum is the dark pool for due diligence. Agents and desks buy counterparty checks hidden among decoys, paid from a sanctions-screened pool, with every answer receipted on Telegraph and a sealed record that only the auditor's key can open.

Every claim on this page cites its source: **M** = our saved measurement, **C** = the line of code, **T** = the test, **R** = an outside record (Telegraph, Etherscan, Anjoman). All of them are listed in [docs/REFERENCES.md](docs/REFERENCES.md).

## For judges

**Check it in two minutes. No wallet, keys or money needed:**

```bash
git clone https://github.com/tomcode1000/tacitum && cd tacitum
npm ci      # about a minute (Node 20+)
npm test    # 147 tests pass in about 35 seconds, the same suite as CI
```

| Claim | Proof |
|---|---|
| Every answer is a real, paid Telegraph answer with a receipt [[M6]](docs/REFERENCES.md#m6) [[R2]](docs/REFERENCES.md#r2) | [EVIDENCE §1](EVIDENCE.md#1-every-answer-is-a-real-paid-telegraph-answer) |
| The desk's wallet never touches the purchase [[C6]](docs/REFERENCES.md#c6) | [EVIDENCE §2](EVIDENCE.md#2-the-desks-wallet-never-touches-the-purchase) |
| Every pool depositor is sanctions-screened through Telegraph first [[C7]](docs/REFERENCES.md#c7) | [EVIDENCE §3](EVIDENCE.md#3-every-depositor-is-screened-through-telegraph-first) |
| The market can't tell who was screened (best attacker 0.31 vs a blind 0.25, 32 live runs) [[M2]](docs/REFERENCES.md#m2) | [EVIDENCE §4](EVIDENCE.md#4-the-market-cannot-tell-who-was-screened) |
| An auditor can re-check every claim, and nobody else can [[C11]](docs/REFERENCES.md#c11) [[M7]](docs/REFERENCES.md#m7) | [EVIDENCE §5](EVIDENCE.md#5-an-auditor-can-re-check-everything-and-nobody-else-can) |
| Supplier check: APPROVE with receipts where the open web stops at REVIEW [[M10]](docs/REFERENCES.md#m10) [[T5]](docs/REFERENCES.md#t5) | [EVIDENCE](EVIDENCE.md#supplier-check-before-payment-tacitum) |
| Pre-trade check: GO on a clean wallet, STOP on an OFAC-listed one [[M9]](docs/REFERENCES.md#m9) | [EVIDENCE](EVIDENCE.md#pre-trade-check-tacitum-using-the-pool-depth-miner) |
| Adverse-media miner, active on Anjoman [[R4]](docs/REFERENCES.md#r4) [[M12]](docs/REFERENCES.md#m12) | [EVIDENCE](EVIDENCE.md#second-entry-the-adverse-media-miner-track-02) |
| Pool-depth miner: 12 of 12 within 2% of GeckoTerminal [[M14]](docs/REFERENCES.md#m14) | [EVIDENCE](EVIDENCE.md#third-entry-the-pool-depth-miner-track-02) |
| Tested other builders' miners through Tacitum (DelayClaim, a route-ETA miner) [[M16]](docs/REFERENCES.md#m16) [[M18]](docs/REFERENCES.md#m18) | [EVIDENCE](EVIDENCE.md#other-builders-miners-tested-through-tacitum) |
| Every test, and coverage by file [[M20]](docs/REFERENCES.md#m20) | [docs/TESTS.md](docs/TESTS.md) |
| What is **not** proven yet | [EVIDENCE](EVIDENCE.md#what-is-not-proven-yet) |

Live site: https://tacitum.54-255-109-186.sslip.io. Everything runs on Sepolia testnet against Telegraph's public devnode. The paid runs need a funded testnet wallet (see [Run](#run-this-repo)); the tests and the saved records do not.

Telegraph Hackathon Season II, three entries:
- **Track 01, Apps & Agents** (Mission 03, Institutional Markets): Tacitum itself, this README.
- **Track 02, Miners / Providers**: the `tacitum-adverse-media` miner, [active on Anjoman](https://anjoman.ai/dashboard/explore/miners/tacitum-adverse-media); see [miner/README.md](miner/README.md). Blind-test precision 0.91, recall 0.71 [[M12]](docs/REFERENCES.md#m12).
- **Track 02, Miners / Providers**: the `tacitum-pool-depth` miner for `LIQUIDITY_DEPTH_VERIFY_GENERAL`, the most-failed intent on the network (603 asks, 32% usable) [[M13]](docs/REFERENCES.md#m13). It reads Solana pools no miner could, covering 230 of the 402 asks that had never been answered, and declines with a reason where reserves can't be attributed. 12 of 12 within 2% of GeckoTerminal [[M14]](docs/REFERENCES.md#m14); see [depth-miner/README.md](depth-miner/README.md).

| | |
|---|---|
| **Hidden from the market** | Who was screened (real target among matched decoys; attackers within sampling error of chance: best 0.31, 95% interval 0.18–0.49, 32 live runs [[M2]](docs/REFERENCES.md#m2)) and who asked (payer funded by a zero-knowledge withdraw [[C6]](docs/REFERENCES.md#c6)) |
| **Clean by construction** | Every pool depositor is sanctions-screened through Telegraph before their money can be spent; the receipt is on chain with the approval [[C7]](docs/REFERENCES.md#c7) |
| **Provable to anyone** | Every answer keeps its Telegraph receipt; 6 of 6 verified in the live run [[M6]](docs/REFERENCES.md#m6) |
| **Open to the auditor** | Each assessment is sealed to an auditor key; the auditor re-checks all 27 claims of the live run against public data [[M7]](docs/REFERENCES.md#m7) |
| **Tested** | 147 automated tests, 80% line coverage of the library [[M20]](docs/REFERENCES.md#m20), run in CI on every push with CodeQL scanning. Every rule, money path and failure path: the assessment verdicts and which miners get paid, the paid Telegraph client (signed escrow payments, price cap, retries), decoy matching and cover sets, the private bundle, the audit envelope and verifier, spend caps, the screening fallback, the watchlist monitor, the privacy tracer, both miners, the pre-trade check, the supplier check (including a replay of the saved live Siemens runs), and the pool contract on a local chain. Full list: [docs/TESTS.md](docs/TESTS.md) |

**Judges:** [EVIDENCE.md](EVIDENCE.md) is a two-minute path with a verify link for every claim. [THREAT-MODEL.md](THREAT-MODEL.md) covers who can learn what, and the mainnet checklist.

![Tacitum: screen counterparties on Telegraph without telling the market](docs/screenshots/product-hero.png)

## In one live run (15 Nov 2026, Sepolia)

- A desk's deposit entered a pool where **every depositor is screened through Telegraph sanctions** first; at the withdraw that pool held 8 approved deposits [[M4]](docs/REFERENCES.md#m4). The current pool (v4) held 34 at the 3 Dec 2026 trial, each approved with a Telegraph receipt [[M5]](docs/REFERENCES.md#m5).
- A zero-knowledge withdraw funded a **brand-new payer from the pool**, so the desk's wallet never appears.
- The payer bought a full assessment of Barclays PLC **among 3 matched decoys**. Over 32 live runs the best attacker picks the real company 31% of the time (95% interval 18–49%) against a blind 25% [[M2]](docs/REFERENCES.md#m2).
- News came from **our own adverse-media miner**, registered on Telegraph.
- **6 of 6 receipts** verify against Telegraph's public signal record [[M6]](docs/REFERENCES.md#m6).

![The assessment memo: every answer links to its Telegraph receipt](docs/screenshots/product-memo.png)

![The screened pool: deposit, screen, approved set, zero-knowledge withdraw, pay](docs/screenshots/product-pool.png)

Run the site locally: `npm run web:build && npm run web`, then open http://localhost:8080 (pages: How it works, Live run, Privacy, Screened pool, Adverse media, Docs). Full run instructions are on the Docs page (`web/docs.html`); design rules are in [DESIGN.md](DESIGN.md).

## The problem

Every paid Telegraph request is public. `GET /daemon/api/questions` lists the question text, and `GET /engine/v1/signal/{hash}` adds the paying wallet, the answer and the settlement transaction. No login is needed for either.

A desk that screens a counterparty through Telegraph tells everyone watching who it is screening, and which wallet is doing it. Funds, legal teams and listing desks cannot use the network that way.

## Journey

**Decoys that hold up (4–13 Nov).** Each real assessment is bought together with 3 decoys. With random decoys our attacker found the real one every time. Five rounds later, after matching fame, name format, registry answers and SEC filings, and fixing the decoy groups across runs, every attacker is within sampling error of chance [[M3]](docs/REFERENCES.md#m3) [[M2]](docs/REFERENCES.md#m2).

![Privacy experiment v5: random decoys are caught every time; matched decoys leave every attacker at 0.25](docs/screenshots/experiment-v5.png)

| Version | Best attacker (chance 0.25) | Change |
|---|---|---|
| random | 1.00 | none |
| v1 | 0.50 | match fame and name format |
| v2 | 0.57 | match registry answers |
| v3 | 0.45 | match SEC filer status |
| v4 | 0.38 | match filing volume |
| v5 | 0.26 | fixed decoy groups, re-probed miners |
| v6 | 0.31 (32 runs, 95% interval 0.18–0.49) | twice the runs, current miners |

## What Tacitum does

An agent assesses a counterparty (sanctions from two miners, company registry, regulatory filings, adverse news [[C12]](docs/REFERENCES.md#c12)) with intelligence bought through Telegraph, and:

- **hides the payer**: each purchase comes from a one-time wallet funded from a pool that only screened depositors can enter [[C5]](docs/REFERENCES.md#c5) [[C7]](docs/REFERENCES.md#c7)
- **hides the question**: the real request is bought among paid decoys, matched companies an observer cannot tell apart from it [[C2]](docs/REFERENCES.md#c2) [[C4]](docs/REFERENCES.md#c4)
- **keeps the proof**: every receipt stays verifiable, and an auditor's viewing key reveals the full record [[C10]](docs/REFERENCES.md#c10) [[C11]](docs/REFERENCES.md#c11)
- **measures the privacy**: attackers are run against our own traffic and their success rate is published [[C1]](docs/REFERENCES.md#c1) [[C9]](docs/REFERENCES.md#c9) [[M5]](docs/REFERENCES.md#m5)

It is a layer on top of Telegraph. Every answer is still bought from Telegraph miners.

### Three checks on the same private layer

Each check is a library method and an MCP tool. Each buys its answers from a one-time wallet, among decoys, with a receipt behind every fact.

| Check | Call | Answers | Evidence |
|---|---|---|---|
| **Counterparty assessment** | `t.assess()` / `private_assess` | Sanctions (two miners), registry, regulatory filings and adverse media on a company; a sealed memo | [EVIDENCE.md](EVIDENCE.md), [[M6]](docs/REFERENCES.md#m6) |
| **Pre-trade check** | `t.preTrade()` / `pre_trade_check` | Before a Solana swap: pool depth and price impact at your size, plus sanctions on the counterparty. GO, CAUTION, HOLD or STOP | [evidence/pretrade-2026-11-28.json](evidence/pretrade-2026-11-28.json), [[M9]](docs/REFERENCES.md#m9) |
| **Supplier check** | `t.supplierCheck()` / `supplier_check` | Before an invoice is paid: legal identity (two registries), sanctions (three screens), the website's TLS certificate and URL safety, a sourced FX rate, and the invoice / PO / goods-received match. APPROVE, HOLD or REVIEW; never moves money | [docs/supplier-with-without-telegraph.md](docs/supplier-with-without-telegraph.md), [[M10]](docs/REFERENCES.md#m10) |

The supplier check is the Telegraph team's own Siemens payment-release example. Run by the same agent with and without Telegraph, it could APPROVE with a receipt for every check; on the open web the agent had to stop at REVIEW (the sanctions API wanted a key, no live TLS check, the ECB rate service was down). 5 of 5 test cases were decided as expected [[M11]](docs/REFERENCES.md#m11), and the saved live answers replay offline to the same decisions [[T5]](docs/REFERENCES.md#t5). It does not yet check that the invoice's bank account belongs to the supplier.

## Status

- [x] Testnet payer wallet and x402 client (`npm run wallet`, `npm run first-call`)
- [x] First paid call: one $0.01 sanctions screen, settled in tx `0x26bbada3…09fad1` on Sepolia. The public feed shows our wallet and the question (`evidence/`)
- [x] Counterparty assessment workflow (`npm run assess -- "Barclays PLC" GB`), see PLAN.md
- [x] Decoy engine and privacy measurement: matched decoys at k=4; best attacker 0.31 (95% interval 0.18–0.49) over 32 live runs (v6), within sampling error of the blind 0.25. v5 (16 runs): 0.26 [0.10–0.49]
- [x] Private mode v0: decoys plus a one-time payer per assessment (`npm run private`); funding still linkable on chain
- [x] Cover sets: decoy groups are fixed and shared, so bundles look the same whichever member was wanted and repeat screens reveal nothing (`data/cover-sets.json`)
- [x] Library and MCP server (`tacitum`, `tacitum-mcp`), below
- [x] Screened funding pool (removes the funding link): v2 on Sepolia with reclaim after 24h; contract tested on a local chain
- [x] Audit records sealed to an auditor key (`node scripts/audit.mjs open <file> --verify`): 27 of 27 claims verified for the live run

## Use it in your project

```bash
npm install github:tomcode1000/tacitum
```

**Chain: Ethereum Sepolia, not Base Sepolia.** Telegraph's escrow lives there, so the funder needs a little Sepolia ETH as well as test USDC.

You need a Sepolia key with some test USDC and a little ETH (`npm run wallet` in this repo makes one). It is only the **funder**: it pays into a fresh one-time wallet's Telegraph escrow, and that wallet buys the answers.

```js
import { tacitum } from "tacitum";
import { privateKeyToAccount } from "viem/accounts";

const t = tacitum({ funder: privateKeyToAccount(process.env.FUNDER_KEY), k: 4 });

// Counterparty screen among 3 matched decoys: sanctions (two miners), registry, filings, news.
const { memo, assessment } = await t.assess({ name: "Barclays PLC", jurisdiction: "GB" });

// Any intent, with decoys you supply (same params shape, plausible values).
const { answer } = await t.ask("SANCTIONS_SCREENING_MATCH_GENERAL", { name: "Acme Trading Ltd" }, {
  decoys: [{ name: "Brindle Supplies Ltd" }, { name: "Corvel Logistics Ltd" }, { name: "Dunmore Metals Ltd" }],
});
```

```js
// Ongoing monitoring: re-screen a watchlist for adverse media every day, each name among decoys.
const run = await t.monitor([{ name: "Tesco PLC", jurisdiction: "GB" }, { name: "BP P.L.C.", jurisdiction: "GB" }]);
```

From this repo: `node scripts/monitor.mjs watchlists/uk-suppliers.json [--pool]` saves the run to `assessments/monitor/` and prints what changed since the last run. Run it from cron or a systemd timer for daily monitoring.

Spend caps are on by default: at most $0.10 per miner payment and $2.00 per `tacitum()` instance [[C13]](docs/REFERENCES.md#c13). Pass `maxPerPaymentUsd` / `maxTotalUsd` to change them. A call that would pass the cap throws before any money moves.

Pool mode: pass `pool: { relayer }` (a separate wallet with Sepolia ETH) and each one-time payer is funded by a zero-knowledge withdraw from the screened pool instead of by the funder. `t.deposit()` adds the funder's deposit; `t.poolStatus()` shows the approved set.

A private call takes at least two minutes: the node only sees a new escrow deposit after a delay, and a payer it has seen empty is refused until the epoch closes, so Tacitum waits before the first paid call.

State (caches, cover sets, one-time keys) goes to `./.tacitum`, or `TACITUM_HOME` / `TACITUM_KEYS`. Keep the keys: they are what lets you open the record for an auditor.

### As an MCP server

```bash
claude mcp add tacitum -e TACITUM_FUNDER_KEY=0x... -- npx -y github:tomcode1000/tacitum
```

Each tool call takes 2–8 minutes (the node needs about two minutes to see a new payer's escrow). Raise your client's tool timeout: in Claude Code, set `MCP_TOOL_TIMEOUT=600000`. State, including the one-time payer keys, goes to `~/.tacitum` (or `TACITUM_HOME`), never into the project you run the agent in. The spend caps cover the whole session, across every tool.

Tools: `private_assess` (name, jurisdiction, k) returns the memo; `private_ask` (intent, params, decoys, minerId) returns only the real answer; `pre_trade_check` (pool, sizeUsd, counterparty, maxImpactPct) returns GO, CAUTION, HOLD or STOP for a Solana swap: pool depth and price impact from `tacitum-pool-depth` plus sanctions on the counterparty, bought among decoy pools and wallets; `supplier_check` (legalName, jurisdiction, lei, website, invoice, po, acceptance) returns APPROVE, HOLD or REVIEW before an invoice is paid; `pool_deposit` and `pool_status` manage the screened pool. Set `TACITUM_RELAYER_KEY` to fund payers from the pool, `AUDITOR_PUBKEY` to seal every record for an auditor, and `TACITUM_MAX_PAYMENT_USD` / `TACITUM_MAX_TOTAL_USD` to change the spend caps.

### What it hides, and what it does not

- Hidden: which counterparty you cared about (one of k, measured against attackers in `data/privacy-results.json`), and the link between this question and your other questions (a new wallet each time).
- Without pool mode, the funding deposit is on chain, so the one-time wallet can be traced to the funder. Pool mode removes that link: the payer is funded by a zero-knowledge withdraw, and the funder is one screened depositor among the approved set.
- The full picture (screener, relayer, auditor, node operator, timing) is in [THREAT-MODEL.md](THREAT-MODEL.md).
- Decoys you pass to `ask()` are only as good as they are plausible. A famous name among made-up ones hides nothing.

## Run (this repo)

Node 20 or later.

Free, no wallet needed:

```bash
npm ci
npm test                              # 147 tests, about 35 s
node scripts/test-summary.mjs         # the same with coverage; rewrites docs/TESTS.md and the badge data
node scripts/experiment.mjs score     # re-scores the 32 saved privacy runs (data/privacy-results.json)
node miner/eval/run.mjs               # adverse-media classifier: tuning, holdout and blind sets
node benchmarks/liquidity-depth/eval.mjs --reuse   # pool-depth accuracy against the frozen GeckoTerminal sets
node scripts/audit.mjs open assessments/audit/2026-11-15-private-barclays-plc.audit.json --verify   # needs the auditor key; output saved in evidence/
npm run web:build && npm run web      # the site on http://localhost:8080
```

Paid, on Sepolia testnet (needs a funded testnet key):

```bash
npm install
npm run wallet       # creates a testnet-only key in .env and mints test USDC once it has Sepolia ETH
npm run first-call   # one paid sanctions screen, then prints what the public feed shows about it
npm run probe        # tests candidate miners against known answers (about $0.15)
npm run assess -- "Barclays PLC" GB   # full counterparty memo, about $0.06
npm run private -- "Barclays PLC" GB  # same memo, bought among 3 decoys by a one-time wallet, about $0.21
```
