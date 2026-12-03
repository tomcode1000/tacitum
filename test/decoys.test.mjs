// Decoys: name styling (a decoy must look typed by the same person), fame buckets, reuse of fixed
// cover sets, and the private bundle that shuffles every check of every party together.
// Offline: Wikipedia and GLEIF are faked through global fetch; Telegraph through a fake client.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "tacitum-decoys-"));
process.env.TACITUM_HOME = HOME;
const { styleLike, fameBucket, fameHits, resolves, coverSetFor, pickDecoys } = await import("../src/decoys.js");
const { privateAssess } = await import("../src/private.js");
const { CHECKS } = await import("../src/assess.js");

test("decoy names copy the target's casing and suffix", () => {
  assert.equal(styleLike("Barclays PLC", "TESCO LIMITED"), "Tesco PLC");
  assert.equal(styleLike("BARCLAYS PLC", "Tesco Ltd"), "TESCO PLC", "all-caps target, all-caps decoy");
  assert.equal(styleLike("Barclays", "Tesco PLC"), "Tesco", "no suffix on the target, none on the decoy");
  assert.equal(styleLike("Barclays PLC", "GSK plc"), "GSK PLC", "mixed-case sources keep acronyms");
  assert.equal(styleLike("Barclays PLC", "BP P.L.C."), "BP PLC", "short all-caps acronyms are not title-cased");
  assert.equal(styleLike("Barclays PLC", "THE SAGE GROUP"), "The Sage PLC", "common words are title-cased");
});

test("fame buckets: no hits, a few, many", () => {
  assert.equal(fameBucket(0), "obscure");
  assert.equal(fameBucket(30), "known");
  assert.equal(fameBucket(31), "famous");
});

test("fame is looked up once, on Wikipedia, and cached", async () => {
  let n = 0;
  globalThis.fetch = async (url) => {
    n++;
    assert.match(String(url), /^https:\/\/en\.wikipedia\.org\/w\/api\.php/, "never Telegraph");
    assert.match(String(url), /%22Acme%20Widgets%20PLC%22/, "exact-phrase search on the styled name");
    return new Response(JSON.stringify({ query: { searchinfo: { totalhits: 12 } } }));
  };
  assert.equal(await fameHits("Acme Widgets PLC"), 12);
  assert.equal(await fameHits("Acme Widgets PLC"), 12);
  assert.equal(n, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(HOME, "cache", "fame.json"), "utf8")), { "Acme Widgets PLC": 12 });
});

test("a name resolves only if GLEIF has that exact legal name (punctuation aside)", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ data: [{ attributes: { entity: { legalName: { name: "ACME WIDGETS P.L.C." } } } }, { attributes: { entity: { legalName: { name: "Acme Widgets Holdings PLC" } } } }] }));
  assert.equal(await resolves("Acme Widgets PLC", "GB"), false, "P.L.C. and PLC are different names to the registry");
  assert.equal(await resolves("ACME WIDGETS P.L.C.", "GB"), true);
});

test("a known cover set is reused, so every member is screened with the same bundle", async () => {
  globalThis.fetch = async () => { throw new Error("no lookups needed for a known set"); };
  const set = coverSetFor({ name: "barclays plc", jurisdiction: "GB" }, 4);
  assert.deepEqual(set.members, ["Barclays PLC", "AstraZeneca PLC", "GSK PLC", "National Grid PLC"]);
  const forBarclays = await pickDecoys({ name: "Barclays PLC", jurisdiction: "GB" }, 3);
  const forGsk = await pickDecoys({ name: "GSK PLC", jurisdiction: "GB" }, 3);
  assert.deepEqual(forBarclays.map((d) => d.name), ["AstraZeneca PLC", "GSK PLC", "National Grid PLC"]);
  assert.deepEqual(new Set([...forGsk.map((d) => d.name), "GSK PLC"]), new Set(set.members), "same four names whichever was wanted");
  assert.equal(coverSetFor({ name: "Barclays PLC", jurisdiction: "US" }, 4), undefined, "sets are per jurisdiction");
});

test("random decoys (the baseline) come from a GLEIF registration day and never include the target", async () => {
  globalThis.fetch = async (url) => {
    const u = decodeURIComponent(String(url));
    if (u.endsWith("page[size]=1")) return new Response(JSON.stringify({ meta: { pagination: { total: 500 } } }));
    return new Response(JSON.stringify({ data: ["Target Ltd", "Alpha Ltd", "Beta Ltd", "Gamma Ltd"].map((name) => ({ attributes: { entity: { legalName: { name } } } })) }));
  };
  const d = await pickDecoys({ name: "Target Ltd", jurisdiction: "GB" }, 2, "random");
  assert.equal(d.length, 2);
  assert.equal(d.some((x) => x.name === "Target Ltd"), false);
  assert.equal(d.every((x) => x.jurisdiction === "GB"), true);
});

test("private bundle: k parties, every check of every party shuffled together, only the real memo returned", async () => {
  globalThis.fetch = async () => new Response("", { status: 404 }); // public records not published yet
  const asked = [];
  const client = {
    payer: "0x1111111111111111111111111111111111111111",
    askMiner: async (minerId, intent, params) => {
      asked.push(params.name ?? params.company ?? params.entity ?? params.query);
      return { ok: true, status: 200, data: { result: { matched: false, active: true, filing_count: 1, answer: "No adverse media found", result_count: 0 }, cost_usd: "0.01" }, payment: null, receipt: null };
    },
  };
  const r = await privateAssess(client, { name: "Tesco PLC", jurisdiction: "GB" }, { k: 4, jitterMs: [0, 0] });
  assert.equal(r.k, 4);
  assert.equal(r.parties.length, 4);
  assert.equal(r.parties[r.targetIndex], "Tesco PLC");
  assert.equal(r.real.counterparty.name, "Tesco PLC");
  assert.equal(r.decoys.length, 3);
  assert.equal(r.decoys.some((d) => d.counterparty.name === "Tesco PLC"), false);
  assert.equal(r.order.length, 4 * Object.keys(CHECKS).length, "every check bought for every party");
  assert.deepEqual(new Set(asked), new Set(r.parties), "the feed sees all four names asked");
  assert.equal(r.costUsd, Number((asked.length * 0.01).toFixed(4)));
});

test("a one-time payer waits for notBefore before its first paid call", async () => {
  globalThis.fetch = async () => new Response("", { status: 404 });
  let firstAt = 0;
  const client = { payer: "0x1", askMiner: async () => { firstAt ||= Date.now(); return { ok: false, status: 503, data: {} }; } };
  const notBefore = Date.now() + 300;
  await privateAssess(client, { name: "Tesco PLC", jurisdiction: "GB" }, { k: 4, jitterMs: [0, 0], notBefore });
  assert.ok(firstAt >= notBefore, "no paid call before the escrow deposit is visible");
});
