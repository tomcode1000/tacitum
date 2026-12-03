// Runs the full test suite with coverage and writes:
//   docs/assets/test-summary.json   test counts + line coverage (read by the README badges)
//   docs/TESTS.md                   every test, by file, with what it covers
// Usage: node scripts/test-summary.mjs   (exits non-zero if any test fails)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DIRS = ["test", "miner/test", "depth-miner/test"];
const r = spawnSync(
  process.execPath,
  ["--test", "--experimental-test-coverage", "--test-coverage-exclude=**/test/**", "--test-coverage-exclude=node_modules/**", "--test-reporter=tap", ...DIRS.map((d) => `${d}/**/*.test.mjs`)],
  { encoding: "utf8", maxBuffer: 64 << 20 },
);
const out = r.stdout || "";
const num = (k) => Number((out.match(new RegExp(`^# ${k} (\\d+)`, "m")) || [])[1] || 0);

// Coverage rows look like "#   assess.js | 100.00 | 97.56 | 100.00 | ..."; folders are rows with no numbers.
const coverage = { files: {} };
const stack = [];
for (const line of out.split("\n")) {
  const m = line.match(/^#(\s+)(\S+)\s*\|\s*([\d.]*)\s*\|\s*([\d.]*)\s*\|\s*([\d.]*)\s*\|/);
  if (!m) continue;
  const [, indent, name, lines, branches, funcs] = m;
  if (name === "file" || name === "all") continue;
  const depth = Math.floor((indent.length - 1) / 1);
  while (stack.length && stack.at(-1).depth >= depth) stack.pop();
  if (!lines) { stack.push({ depth, name }); continue; }
  coverage.files[[...stack.map((s) => s.name), name].join("/")] = { lines: Number(lines), branches: Number(branches), functions: Number(funcs) };
}
const all = out.match(/^# all files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/m);
if (all) Object.assign(coverage, { lines: Number(all[1]), branches: Number(all[2]), functions: Number(all[3]) });

const testFiles = DIRS.flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith(".test.mjs")).map((f) => path.posix.join(d, f)));
const summary = { tests: num("tests"), passed: num("pass"), failed: num("fail"), files: testFiles.length, coverage: { lines: coverage.lines, branches: coverage.branches, functions: coverage.functions }, generatedAt: new Date().toISOString(), node: process.version };
summary.label = summary.failed ? `${summary.passed}/${summary.tests} passing` : `${summary.passed} passing`;
summary.color = summary.failed ? "red" : "brightgreen";
summary.coverageLabel = coverage.lines ? `${Math.round(coverage.lines)}% lines` : "n/a";
fs.mkdirSync("docs/assets", { recursive: true });
fs.writeFileSync("docs/assets/test-summary.json", JSON.stringify(summary, null, 2) + "\n");

// docs/TESTS.md: test names come from the files themselves, so the list cannot drift from the code.
const head = (src) => (src.match(/^((?:\/\/.*\r?\n)+)/) || ["", ""])[1].split(/\r?\n/).map((l) => l.replace(/^\/\/\s?/, "")).join(" ").replace(/\s+/g, " ").trim();
const names = (src) => [...src.matchAll(/\btest\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2].replace(/\$\{[^}]*\}/g, "…"));
const rows = testFiles.map((f) => {
  const src = fs.readFileSync(f, "utf8");
  const list = names(src);
  return { f, about: head(src), list, loop: list.some((n) => n.includes("…")) };
});
const covRows = Object.entries(coverage.files).sort(([a], [b]) => a.localeCompare(b))
  .map(([f, c]) => `| \`${f}\` | ${c.lines.toFixed(0)}% | ${c.branches.toFixed(0)}% | ${c.functions.toFixed(0)}% |`).join("\n");
const md = `# Tests

**${summary.passed} of ${summary.tests} passing** across ${summary.files} files · line coverage **${coverage.lines?.toFixed(1)}%** of library code (test files excluded) · generated ${summary.generatedAt.slice(0, 10)} by \`node scripts/test-summary.mjs\`, the same command CI runs.

No wallet, key or network is needed. Telegraph, GLEIF, Wikipedia and the news feeds are faked in the tests; the pool contract runs on a local Hardhat chain; the withdraw circuit proves locally. Paid behaviour is also checked by replaying answers saved from live runs ([test/supplier-replay.test.mjs](../test/supplier-replay.test.mjs)).

\`\`\`bash
npm ci && npm test            # the suite
node scripts/test-summary.mjs # with coverage; rewrites this file and docs/assets/test-summary.json
\`\`\`

## Coverage by file

The code not covered here is what sends real Sepolia transactions: funding one-time payers, pool deposits and withdraws, the screener's approvals and the tracer's log scans. The live runs exercise it, and their records are in [evidence/](../evidence/), [assessments/](../assessments/) and [data/trials/](../data/trials/).

| File | Lines | Branches | Functions |
|---|---|---|---|
${covRows}

## Every test

${rows.map(({ f, about, list, loop }) => `### [${f}](../${f})\n\n${about}\n\n${list.map((n) => `- ${n}`).join("\n")}${loop ? "\n\n*(Names with … are one test per case in the file's table.)*" : ""}`).join("\n\n")}
`;
fs.writeFileSync("docs/TESTS.md", md);
console.log(JSON.stringify(summary));
process.exit(summary.failed || !summary.tests ? 1 : 0);
