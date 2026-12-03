// The adverse-media miner's full answer, from fake news feeds: de-duplication across feeds,
// law-firm adverts kept out of the count, the risk rule, and what happens when sources fail.
// Offline: GDELT and Google News RSS are faked through global fetch.
import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, collect } from "../lib/adverse.js";

const rss = (items) => `<?xml version="1.0"?><rss><channel>${items.map(([title, source, date]) => `<item><title><![CDATA[${title} - ${source}]]></title><link>https://news.example/${encodeURIComponent(title)}</link><pubDate>${date}</pubDate><source url="https://${source}">${source}</source></item>`).join("")}</channel></rss>`;
function feeds({ gdelt, google }) {
  globalThis.fetch = async (url) => {
    const u = String(url);
    const r = u.includes("gdeltproject") ? gdelt : google;
    if (r instanceof Error) throw r;
    return new Response(r.body, { status: r.status ?? 200 });
  };
}
const gdeltJson = (articles) => ({ body: JSON.stringify({ articles: articles.map(([title, domain, seendate]) => ({ title, domain, url: `https://${domain}/a`, seendate, sourcecountry: "UK" })) }) });

test("items found in both feeds are counted once; serious items from 2+ outlets are high risk", async () => {
  feeds({
    gdelt: gdeltJson([["Acme Bank fined £40m over money laundering failings", "ft.com", "20261120T100000Z"]]),
    google: { body: rss([["Acme Bank fined £40m over money laundering failings", "BBC", "Thu, 20 Nov 2026 09:00:00 GMT"], ["Acme Bank charged with fraud in US probe", "Reuters", "Mon, 01 Dec 2026 09:00:00 GMT"]]) },
  });
  const r = await screen("Acme Bank PLC");
  assert.equal(r.result_count, 2, "the syndicated copy is not a second item");
  assert.equal(r.risk, "high");
  assert.equal(r.adverse, true);
  assert.equal(r.articles[0].published, "2026-12-01", "newest first");
  assert.equal(r.articles[0].title, "Acme Bank charged with fraud in US probe", "the ' - Publisher' suffix is stripped");
  assert.match(r.answer, /^2 adverse news items naming Acme Bank PLC in the last 12 months from 2 sources/);
  assert.ok(r.brief.length <= 80);
  assert.deepEqual(r.provenance.map((p) => [p.provider, p.ok]), [["gdelt", true], ["google_news_rss", true]]);
});

test("law-firm investor adverts are listed but not counted as adverse reporting", async () => {
  feeds({
    gdelt: { body: "", status: 429 },
    google: { body: rss([["Rosen Law Firm encourages Acme Bank investors to inquire about securities class action investigation", "PR Newswire", "Mon, 01 Dec 2026 09:00:00 GMT"]]) },
  });
  const r = await screen("Acme Bank PLC");
  assert.equal(r.result_count, 0);
  assert.equal(r.solicitations, 1);
  assert.equal(r.risk, "low");
  assert.equal(r.provenance[0].ok, true, "an empty GDELT body counts as answered with nothing");
});

test("one source down is fine; a clean screen says so plainly", async () => {
  feeds({ gdelt: new Error("timeout"), google: { body: rss([["Acme Bank opens new branch in Leeds", "Yorkshire Post", "Mon, 01 Dec 2026 09:00:00 GMT"]]) } });
  const r = await screen("Acme Bank PLC");
  assert.equal(r.result_count, 0);
  assert.equal(r.risk, "none");
  assert.equal(r.adverse, false);
  assert.match(r.answer, /^No adverse media naming Acme Bank PLC found/);
  assert.equal(r.scanned, 1);
});

test("a single outlet or non-serious categories are elevated, not high", async () => {
  feeds({ gdelt: { body: "no articles found" }, google: { body: rss([["Acme Bank charged with fraud", "Reuters", "Mon, 01 Dec 2026 09:00:00 GMT"]]) } });
  assert.equal((await screen("Acme Bank PLC")).risk, "elevated");
});

test("no source answering is an error (503), never an empty clean result", async () => {
  feeds({ gdelt: new Error("down"), google: new Error("down") });
  await assert.rejects(screen("Acme Bank PLC"), (e) => e.status === 503 && /no news source answered/.test(e.message));
});

test("an empty query is refused (400)", async () => {
  await assert.rejects(screen("   "), (e) => e.status === 400);
});

test("collect() returns both raw feeds for the evaluation set builder", async () => {
  feeds({ gdelt: gdeltJson([["Acme Bank fined", "ft.com", "20261120T100000Z"]]), google: { body: rss([]) } });
  const r = await collect("Acme Bank PLC");
  assert.deepEqual(r.feeds.map((f) => [f.name, f.items.length]), [["gdelt", 1], ["google_news_rss", 0]]);
  assert.equal(r.feeds[0].items[0].published, "2026-11-20");
});
