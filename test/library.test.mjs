// The library's guard rails: refuse unsafe setups before any wallet is funded. Offline.
import { test } from "node:test";
import assert from "node:assert/strict";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { tacitum, POOL, FUNDING_SETTLE_MS, CHECKS } from "../src/index.js";

const funder = privateKeyToAccount(generatePrivateKey());

test("a funder account is required", () => {
  assert.throws(() => tacitum({}), /needs a viem account/);
});

test("pool mode refuses a relayer that is the funder itself (it would link the withdraw to the desk)", () => {
  assert.throws(() => tacitum({ funder, pool: { relayer: funder } }), /separate wallet/);
  assert.throws(() => tacitum({ funder, pool: {} }), /separate wallet/);
  assert.doesNotThrow(() => tacitum({ funder, pool: { relayer: privateKeyToAccount(generatePrivateKey()) } }));
});

test("ask() without a decoy is refused: one question alone hides nothing", async () => {
  await assert.rejects(tacitum({ funder }).ask("NEWS_SEARCH_GENERAL", { query: "x" }), /at least one decoy/);
});

test("monitor() without a watchlist is refused", async () => {
  await assert.rejects(tacitum({ funder }).monitor([]), /needs a watchlist/);
});

test("pool mode is capped by the pool's fixed deposit size, not the requested amount", async () => {
  const t = tacitum({ funder, maxTotalUsd: Number(POOL.denominationUsd ?? 1) - 0.01, pool: { relayer: privateKeyToAccount(generatePrivateKey()) } });
  await assert.rejects(t.assess({ name: "Example Ltd", jurisdiction: "GB" }, { fundUsd: 0.01 }), /spend cap/);
});

test("shipped constants: the pool on Sepolia, the funding settle time, and the four checks", () => {
  assert.match(POOL.pool, /^0x[0-9a-fA-F]{40}$/);
  assert.equal(FUNDING_SETTLE_MS, 120_000);
  assert.deepEqual(Object.keys(CHECKS), ["sanctions", "registry", "filings", "news"]);
});
