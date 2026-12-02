#!/usr/bin/env node
// Tacitum MCP server: lets an agent buy Telegraph answers privately, as tools.
//
//   claude mcp add tacitum -e TACITUM_FUNDER_KEY=0x... -- npx -y github:tomcode1000/tacitum
//
// TACITUM_FUNDER_KEY is a Sepolia key holding test USDC and a little ETH. It only funds one-time
// payers; it never pays a miner itself. Ethereum Sepolia (not Base Sepolia): it also needs a little Sepolia ETH.
// The spend caps (TACITUM_MAX_PAYMENT_USD, TACITUM_MAX_TOTAL_USD) cover the whole session, every tool included.
// Each tool call takes 2-8 minutes: raise your client's tool timeout (Claude Code: MCP_TOOL_TIMEOUT=600000).
// Optional: TACITUM_HOME (state dir, default ~/.tacitum), RPC_URL, TELEGRAPH_NODE.
// TACITUM_RELAYER_KEY switches assessments to pool funding (a separate wallet that sends the
// withdraw). AUDITOR_PUBKEY seals every assessment for the auditor (P5).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { privateKeyToAccount } from "viem/accounts";
import { z } from "zod";

// State (one-time payer keys included) lives in ~/.tacitum unless TACITUM_HOME says otherwise, never in
// the folder the agent happens to run in, where the keys could end up committed to someone's repo.
// Set before Tacitum's modules load, because config.js reads it once.
process.env.TACITUM_HOME ||= path.join(os.homedir(), ".tacitum");
const { tacitum, POOL } = await import("./index.js");
const { HOME } = await import("./config.js");
const { seal, auditRecord, fundingFor } = await import("./audit.js");

const key = process.env.TACITUM_FUNDER_KEY;
if (!/^0x[0-9a-fA-F]{64}$/.test(key || "")) {
  console.error("tacitum-mcp: set TACITUM_FUNDER_KEY to a Sepolia private key (test USDC + a little ETH)");
  process.exit(1);
}
const relayerKey = process.env.TACITUM_RELAYER_KEY;
const pool = /^0x[0-9a-fA-F]{64}$/.test(relayerKey || "") ? { relayer: privateKeyToAccount(relayerKey) } : null;
// stdout carries the MCP protocol, so progress goes to stderr.
const log = (m) => console.error(`tacitum: ${m}`);
const caps = { maxPerPaymentUsd: Number(process.env.TACITUM_MAX_PAYMENT_USD || 0.1), maxTotalUsd: Number(process.env.TACITUM_MAX_TOTAL_USD || 2) };
const t = tacitum({ funder: privateKeyToAccount(key), pool, log, ...caps });
const text = (s) => ({ content: [{ type: "text", text: s }] });

// Every agent purchase leaves the same trail as a desk run: memo, full record, sealed audit record.
async function keep(record, memo) {
  const slug = `${new Date().toISOString().slice(0, 10)}-agent-${record.real.counterparty.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const dir = path.join(HOME, "assessments");
  fs.mkdirSync(path.join(dir, "audit"), { recursive: true });
  fs.writeFileSync(path.join(dir, `${slug}.json`), JSON.stringify(record, null, 2));
  let note = "";
  if (process.env.AUDITOR_PUBKEY) {
    const funding = await fundingFor(record.real.payer, POOL);
    const env = seal(auditRecord({ run: record, desk: funding.note?.depositor || funding.funder, funding }), process.env.AUDITOR_PUBKEY);
    fs.writeFileSync(path.join(dir, "audit", `${slug}.audit.json`), JSON.stringify(env, null, 2));
    note = `\n## Audit record\n\nSealed to auditor key \`${env.auditor}\` in \`assessments/audit/${slug}.audit.json\` (sha256 \`${env.sha256.slice(0, 16)}…\`).\n`;
  }
  fs.writeFileSync(path.join(dir, `${slug}.md`), memo + note);
  return { slug, memo: memo + note };
}

const server = new McpServer({ name: "tacitum", version: "0.1.0" });

server.registerTool(
  "private_assess",
  {
    title: "Private counterparty assessment",
    description:
      "Screens a company (sanctions from two miners, company registry, regulatory filings, adverse news) through Telegraph without " +
      "revealing who was screened or who asked: the checks are bought among k-1 matched decoy companies by a one-time wallet. " +
      "Returns the assessment memo with verifiable receipts. Takes about 4-8 minutes and costs about $0.06 per party (k parties).",
    inputSchema: {
      name: z.string().describe('Company name as a person would type it, e.g. "Barclays PLC"'),
      jurisdiction: z.string().length(2).default("GB").describe("ISO country code"),
      k: z.number().int().min(2).max(8).default(4).describe("Parties in the bundle, real one included"),
    },
  },
  async ({ name, jurisdiction, k }) => {
    const { memo, record } = await t.assess({ name, jurisdiction }, { k });
    const kept = await keep(record, memo);
    return text(kept.memo);
  },
);

server.registerTool(
  "private_ask",
  {
    title: "Private Telegraph question",
    description:
      "Asks any Telegraph intent from a one-time wallet, mixed with decoy questions you supply. Decoys must have the same " +
      "params shape as the real question and plausible values (e.g. other company names of similar size), or they hide nothing. " +
      "Only the real answer is returned.",
    inputSchema: {
      intent: z.string().describe("Telegraph intent id, e.g. SANCTIONS_SCREENING_MATCH_GENERAL"),
      params: z.record(z.string(), z.any()).describe("The real question's params"),
      decoys: z.array(z.record(z.string(), z.any())).min(1).max(7).describe("Decoy params, same shape as params"),
      minerId: z.number().int().optional().describe("Ask one miner directly instead of auto-routing"),
    },
  },
  async ({ intent, params, decoys, minerId }) => {
    const { answer, payer } = await t.ask(intent, params, { decoys, minerId });
    return text(JSON.stringify({ status: answer.status, result: answer.data?.result ?? answer.data, signal: answer.data?.signal_hash, payer }, null, 2));
  },
);

server.registerTool(
  "pre_trade_check",
  {
    title: "Private pre-trade check (Solana pool)",
    description:
      "Before swapping through a Solana pool: reads the pool's real liquidity and the price impact at your trade size " +
      "(tacitum-pool-depth, from the pool's own vaults on chain) and screens the counterparty wallet for sanctions. Both are " +
      "bought from a one-time wallet among decoy pools and wallets, so the public feed does not show which pool you are about " +
      "to trade. Returns GO, CAUTION (trade large for the pool), HOLD (a check could not be answered) or STOP (sanctions match), " +
      "with reasons and Telegraph receipts. About 2-4 minutes, $0.05-0.15.",
    inputSchema: {
      pool: z.string().describe("Solana pool account address (base58)"),
      sizeUsd: z.number().positive().describe("Trade size in US dollars"),
      counterparty: z.string().optional().describe("Counterparty wallet to screen (Solana or EVM address); optional"),
      maxImpactPct: z.number().positive().default(1).describe("Largest acceptable price impact, percent"),
    },
  },
  async ({ pool: p, sizeUsd, counterparty, maxImpactPct }) => {
    const r = await t.preTrade({ pool: p, sizeUsd, counterparty, maxImpactPct });
    return text(JSON.stringify({ verdict: r.verdict, reasons: r.reasons, liquidity_usd: r.depth?.liquidity_usd ?? null, depth: r.depth?.depth ?? null, receipts: r.receipts, privacy: { decoyPools: r.privacy.decoyPools, decoyWallets: r.privacy.decoyWallets }, payer: r.payer }, null, 2));
  },
);

server.registerTool(
  "supplier_check",
  {
    title: "Supplier check before payment release",
    description:
      "Checks a supplier through Telegraph before an invoice is paid: legal identity and active registry status (two registries), " +
      "sanctions (three screens), the website's TLS certificate and URL safety, a sourced FX rate to USD (two or more sources), and a " +
      "three-way match of invoice, purchase order and goods acceptance. Bought by a one-time wallet so the feed does not show who asked. " +
      "Returns APPROVE only if every check passed and the documents agree; otherwise HOLD (a check failed) or REVIEW (a check is missing), " +
      "with the provider and Telegraph receipt behind each result. Never executes a payment. About 3-5 minutes, about $0.13.",
    inputSchema: {
      legalName: z.string().describe('Registered legal name, e.g. "Siemens Aktiengesellschaft" (not the trading name)'),
      jurisdiction: z.string().length(2).describe("ISO country code, e.g. DE"),
      lei: z.string().optional().describe("Legal Entity Identifier, if known. Without it, similarly named companies can make identity ambiguous."),
      website: z.string().describe("Supplier website, e.g. https://www.siemens.com"),
      invoice: z.object({ currency: z.string(), units: z.number(), unitPrice: z.number(), total: z.number() }),
      po: z.object({ currency: z.string(), units: z.number(), unitPrice: z.number() }),
      acceptance: z.object({ unitsAccepted: z.number(), date: z.string() }),
    },
  },
  async ({ legalName, jurisdiction, lei, website, invoice, po, acceptance }) => {
    const r = await t.supplierCheck({ supplier: { legalName, jurisdiction, lei, website }, invoice, po, acceptance });
    const dir = path.join(HOME, "assessments", "supplier");
    fs.mkdirSync(dir, { recursive: true });
    const slug = `${new Date().toISOString().slice(0, 16).replace(/:/g, "")}-agent-${legalName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const { raw, ...pub } = r;
    fs.writeFileSync(path.join(dir, `${slug}.json`), JSON.stringify({ ...pub, raw }, null, 2));
    return text(r.memo + `\n\nPayer: ${r.payer}. Receipts verify at https://devnode.telegraphprotocol.com/engine/v1/signal/<hash>.`);
  },
);

server.registerTool(
  "pool_deposit",
  {
    title: "Deposit into the screened pool",
    description:
      "Deposits 1 test USDC into Tacitum's screened pool on Sepolia. The deposit becomes spendable after the funder's wallet " +
      "passes Telegraph sanctions screening. Every approved deposit enlarges the set that private payers are hidden in. " +
      "The spending note is saved locally under TACITUM_HOME.",
    inputSchema: {},
  },
  async () => text(JSON.stringify(await t.deposit(), null, 2)),
);

server.registerTool(
  "pool_status",
  {
    title: "Screened pool status",
    description: "How many approved deposits the pool holds (the hiding set for pool-funded payers) and how many notes this funder holds.",
    inputSchema: {},
  },
  async () => text(JSON.stringify(await t.poolStatus(), null, 2)),
);

await server.connect(new StdioServerTransport());
