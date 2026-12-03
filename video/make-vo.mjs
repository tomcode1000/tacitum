// Tacitum demo narration with Fish Audio library voices (no cloned real people).
// Lines come straight from video/SCRIPT.md, so script and audio never drift apart.
// The key is read from FISH_ENV (default: the Tuesday Never Happened .env) and never printed or copied.
// Every cue is loudness-normalised to the same level (-16 LUFS, true peak -1.5 dBTP).
// Output -> video/vo/: one mp3 per cue, guide-track.mp3, narration.srt, cues.json, cues.md
// Usage: node video/make-vo.mjs [--force]      (needs ffmpeg + ffprobe on PATH)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, "vo");
fs.mkdirSync(OUT, { recursive: true });
const ENV = process.env.FISH_ENV || path.join(DIR, "..", "..", "tuesday-never-happened", ".env");
const KEY = (fs.readFileSync(ENV, "utf8").match(/^FISH_AUDIO_API_KEY=(.*)$/m)?.[1] || "").trim();
if (!KEY) throw new Error("FISH_AUDIO_API_KEY missing");

const VOICE = {
  Narrator: { id: "0327fdb5da9e4fd782899a8058c8ae2b", speed: 1.0 }, // "Narrator" (Fish library), as in the Doris film
  Watcher: { id: "b536a16acd254686b1722f806739f8ff", speed: 0.95 }, // "Analog Whisper" (Fish library)
};
const ACT_STARTS = new Set(["06", "13", "19", "21b", "22"]); // a longer breath before each new act

const script = fs.readFileSync(path.join(DIR, "SCRIPT.md"), "utf8");
const CUES = [...script.matchAll(/^\| (\d\d\w?) \| [\d:]+ \| (Narrator|Watcher) \| "([^|]+)" \|/gm)].map((m) => ({
  cue: m[1], who: m[2],
  text: m[3].replace(/…/g, "... ").replace(/P-L-C/g, "P. L. C.").replace(/\s+/g, " ").trim(),
}));
if (CUES.length < 20) throw new Error(`only ${CUES.length} cues parsed from SCRIPT.md`);

async function tts(text, { id, speed }) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const r = await fetch("https://api.fish.audio/v1/tts", {
        method: "POST",
        headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", model: "s1" },
        body: JSON.stringify({ text, reference_id: id, format: "mp3", mp3_bitrate: 192, latency: "normal", prosody: { speed, volume: 0 } }),
      });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      console.warn(`  attempt ${attempt}: HTTP ${r.status}`);
    } catch (e) { console.warn(`  attempt ${attempt}: ${e.message}`); }
    await new Promise((res) => setTimeout(res, 2000 * attempt));
  }
  throw new Error("TTS failed");
}
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
const ts = (s) => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor(ms / 60000) % 60).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
const mmss = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

const placed = [];
let prevEnd = 0.8; // a beat of room tone before the first word
for (const c of CUES) {
  const raw = path.join(OUT, `${c.cue}-${c.who}.raw.mp3`);
  const file = path.join(OUT, `${c.cue}-${c.who}.mp3`);
  const textFile = raw + ".txt";
  const stale = !fs.existsSync(raw) || !fs.existsSync(textFile) || fs.readFileSync(textFile, "utf8") !== c.text;
  if (stale || process.argv.includes("--force")) {
    process.stdout.write(`cue ${c.cue} (${c.who})... `);
    fs.writeFileSync(raw, await tts(c.text, VOICE[c.who]));
    fs.writeFileSync(textFile, c.text);
  } else process.stdout.write(`cue ${c.cue} cached... `);
  // Trim leading/trailing silence, then loudness-normalise so every line sits at the same level.
  execFileSync("ffmpeg", ["-y", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-b:a", "192k", file], { stdio: "ignore" });
  const d = dur(file);
  const prev = placed.at(-1);
  const gap = placed.length === 0 ? 0 : ACT_STARTS.has(c.cue) ? 1.6 : c.who !== prev.who ? 0.7 : 0.45;
  const start = Number((prevEnd + gap).toFixed(2));
  placed.push({ ...c, file: path.basename(file), start, d: Number(d.toFixed(2)) });
  prevEnd = start + d;
  console.log(`${d.toFixed(1)}s @ ${mmss(start)}`);
}

const total = prevEnd + 4;
const args = ["-y"];
placed.forEach((p) => args.push("-i", path.join(OUT, p.file)));
const filters = placed.map((p, i) => `[${i}:a]adelay=${Math.round(p.start * 1000)}|${Math.round(p.start * 1000)},apad[a${i}]`).join(";");
const mix = placed.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${placed.length}:normalize=0,atrim=0:${total.toFixed(2)}[out]`;
args.push("-filter_complex", `${filters};${mix}`, "-map", "[out]", "-ac", "2", "-ar", "48000", "-b:a", "192k", path.join(OUT, "guide-track.mp3"));
execFileSync("ffmpeg", args, { stdio: "ignore" });

fs.writeFileSync(path.join(OUT, "cues.json"), JSON.stringify({ total: Number(total.toFixed(2)), cues: placed }, null, 1));
fs.writeFileSync(path.join(OUT, "narration.srt"), placed.map((p, i) => `${i + 1}\n${ts(p.start)} --> ${ts(p.start + p.d)}\n${p.text}\n`).join("\n"));
fs.writeFileSync(path.join(OUT, "cues.md"), `# Narration cue sheet\n\n| Cue | Voice | Starts | Length | Line |\n|---|---|---|---|---|\n${placed.map((p) => `| ${p.cue} | ${p.who} | ${mmss(p.start)} | ${p.d.toFixed(1)}s | ${p.text} |`).join("\n")}\n\nNarration ends at ${mmss(prevEnd)}; film length ${mmss(total)}.\n`);
console.log(`\n${placed.length} cues, narration ends ${mmss(prevEnd)}, film ${mmss(total)} -> ${OUT}`);
