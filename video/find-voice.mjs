// Lists Fish Audio library voices for a search term. Reads the key from FISH_ENV without printing it.
import fs from "node:fs";
const env = process.env.FISH_ENV || "../tuesday-never-happened/.env";
const KEY = (fs.readFileSync(env, "utf8").match(/^FISH_AUDIO_API_KEY=(.*)$/m)?.[1] || "").trim();
if (!KEY) throw new Error("FISH_AUDIO_API_KEY missing");
for (const q of process.argv.slice(2)) {
  const r = await fetch(`https://api.fish.audio/model?page_size=8&title=${encodeURIComponent(q)}&sort_by=score`, { headers: { Authorization: `Bearer ${KEY}` } });
  const j = await r.json();
  console.log(`== ${q} (${r.status})`);
  for (const m of j.items || []) console.log(`${m._id}  ${String(m.title).slice(0, 40).padEnd(40)} ${(m.languages || []).join(",")} likes ${m.like_count} uses ${m.task_count}`);
}
