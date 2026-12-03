// Builds the HyperFrames project in video/film from video/vo/cues.json (the voice is the clock).
// One scene per beat, every hero move anchored to the cue that names it. Run: node video/build_film.mjs
// Every figure on screen comes from the sources table in video/SCRIPT.md.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FILM = path.join(DIR, "film");
fs.mkdirSync(path.join(FILM, "compositions"), { recursive: true });
fs.copyFileSync(path.join(DIR, "vo", "guide-track.mp3"), path.join(FILM, "assets", "narration.mp3"));
const { total: TOTAL, cues } = JSON.parse(fs.readFileSync(path.join(DIR, "vo", "cues.json"), "utf8"));
const C = Object.fromEntries(cues.map((c) => [c.cue, c]));
const r2 = (n) => Math.round(n * 100) / 100;

// ---------- shared look (SPEC.md) ----------
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>')}")`;
const BASE = `
#root{position:absolute;inset:0;overflow:hidden;background:#0A0C10;color:#ECEFF4;font-family:Inter,sans-serif;font-variant-numeric:tabular-nums}
.paper{position:absolute;inset:0;background:#0A0C10;background-image:${GRAIN}}
.stage{position:absolute;inset:0}
.line{position:absolute;top:0;bottom:0;left:0;width:2px;background:#D9B36C}
.mono{font-family:"JetBrains Mono",monospace}
.disp{font-family:Inter,sans-serif;font-weight:700;letter-spacing:-0.035em;line-height:1.02}
.ink2{color:#AEB6C4}.ink3{color:#7D8796}.brass{color:#D9B36C}.clear{color:#349A78}.flag{color:#D64B55}
.row{position:absolute;left:120px;right:120px;height:64px;display:flex;align-items:center;gap:28px;border-bottom:1px solid #232A36;font-family:"JetBrains Mono",monospace;font-size:28px;white-space:nowrap}
.row .t{color:#7D8796;width:140px;flex:none}.row .i{color:#AEB6C4;width:470px;flex:none;overflow:hidden}.row .p{flex:1;color:#ECEFF4;overflow:hidden}.row .w{color:#7D8796;width:230px;flex:none;text-align:right}
.panel{position:absolute;background:#141821;border:1px solid #232A36;border-radius:14px;overflow:hidden}
.sheet{position:absolute;left:100px;top:64px;width:1720px;height:952px;overflow:hidden;border-radius:14px;border:1px solid #2E3644;background:#0F1218}
.sheet .in{position:absolute;left:0;top:0;width:1920px;height:1400px;transform-origin:0 0}
.sheet img{position:absolute;left:0;top:0;width:1920px;height:1400px}
.hl{position:absolute;border:3px solid #D9B36C;border-radius:10px}
.cap{position:absolute;font-family:Inter,sans-serif;font-weight:700;letter-spacing:-0.02em;font-size:40px;color:#ECEFF4}
.chip{display:inline-block;padding:10px 18px;border:2px solid currentColor;border-radius:8px;font-family:"JetBrains Mono",monospace;font-size:28px}
`;

// ---------- scene builder ----------
const scenes = [];
function scene(id, first, build) { scenes.push({ id, first, build }); }
const typed = (sel, at, chars) => `tl.fromTo("${sel}",{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:${r2(Math.max(0.3, chars / 40))},ease:"steps(${Math.max(4, Math.min(60, chars))})"},${r2(at)});`;
const enter = (sel, at, from = "y:40", dur = 0.5) => `tl.fromTo("${sel}",{opacity:0,${from}},{opacity:1,x:0,y:0,scale:1,duration:${dur},ease:"power3.out"},${r2(at)});`;
const show = (sel, at, dur = 0.35) => `tl.fromTo("${sel}",{opacity:0},{opacity:1,duration:${dur},ease:"power1.out"},${r2(at)});`;
const hide = (sel, at, dur = 0.35) => `tl.to("${sel}",{opacity:0,duration:${dur},ease:"power2.in"},${r2(at)});`;
const draw = (sel, at) => `tl.fromTo("${sel}",{clipPath:"inset(0 100% 100% 0)",opacity:1},{clipPath:"inset(0 0% 0% 0)",opacity:1,duration:0.45,ease:"power2.out"},${r2(at)});`;
const short = (s) => `${s.slice(0, 4)}…${s.slice(-4)}`;

// Act 1 -------------------------------------------------------------
const BARCLAYS = [
  ["18:02:11", "SANCTIONS_SCREENING_MATCH", '{"name":"Barclays PLC"}'],
  ["18:02:14", "CORPORATE_REGISTRY_LOOKUP", '{"company":"Barclays PLC","jurisdiction":"GB"}'],
  ["18:02:18", "REGULATORY_FILING_MONITOR", '{"entity":"Barclays PLC"}'],
  ["18:02:21", "NEWS_SEARCH", '{"query":"Barclays PLC"}'],
];
const PAYER = "0xa327b26325B6A0de2BC28aFCbcf4ddd2b37Fb992";
scene("feed", "01", (a) => {
  const rows = BARCLAYS.map((r, i) => `<div id="fd-r${i}" class="row" style="top:${300 + i * 78}px"><span class="t">${r[0]}</span><span class="i">${r[1]}</span><span id="fd-p${i}" class="p">${r[2].replace(/"/g, "&quot;")}</span><span id="fd-w${i}" class="w">${short(PAYER)}</span></div>`).join("");
  const wall = Array.from({ length: 9 }, (_, i) => `<div class="row" style="top:${(i < 3 ? 20 + i * 70 : 640 + (i - 3) * 70)}px;opacity:.55;filter:blur(${i % 2 ? 5 : 4}px)"><span class="t">18:0${1 + (i % 3)}:${10 + i * 3}</span><span class="i">${["WEATHER_FORECAST", "CRYPTO_PRICE_USD", "GRID_POWER_PRICE", "VESSEL_TELEMETRY_VERIFY", "TOKEN_HOLDER_COUNT", "SPORTS_SCORE", "WEB_SEARCH", "FX_NOW_EUR", "STORM_ALERT"][i]}</span><span class="p">{ … }</span><span class="w">0x…</span></div>`).join("");
  const cursors = [[260, 250], [1500, 270], [900, 610], [1640, 560], [520, 640]].map(([x, y], i) => `<svg id="fd-c${i}" style="position:absolute;left:${x}px;top:${y}px;opacity:0" width="34" height="42" viewBox="0 0 17 21"><path d="M1 1v16l4.5-4 3 7 2.6-1.1-3-6.9H14z" fill="#ECEFF4" stroke="#0A0C10" stroke-width="1"/></svg>`).join("");
  return {
    html: `<div class="mono ink3" style="position:absolute;left:120px;top:236px;font-size:28px">devnode.telegraphprotocol.com · public question feed</div><div id="fd-wall" style="position:absolute;inset:0;opacity:0.3">${wall}</div>
      <div id="fd-rows" style="position:absolute;inset:0">${rows}</div>
      <div id="fd-glow" style="position:absolute;left:110px;right:110px;top:292px;height:312px;border:3px solid #D9B36C;border-radius:12px;opacity:0"></div>
      ${cursors}
      <div id="fd-rec" class="panel" style="left:1180px;top:690px;width:620px;height:250px;padding:26px 30px;opacity:0">
        <div class="mono ink3" style="font-size:28px">/engine/v1/signal/0x9561…e70d</div>
        <div class="mono" style="font-size:28px;margin-top:18px;line-height:1.7">miner&nbsp;&nbsp;tacitum-adverse-media<br>payer&nbsp;&nbsp;${short(PAYER)}<br><span class="clear">receipt verified</span></div></div>
      <div id="fd-zoom" class="hl" style="left:1500px;top:290px;width:300px;height:320px;opacity:0"></div>`,
    js: BARCLAYS.map((r, i) => typed(`#fd-r${i}`, a("01", 0.1 + i * 1.7), 60)).join("") +
      `tl.to("#fd-wall",{opacity:0.6,duration:0.8},${r2(a("02", 0))});` + enter("#fd-rec", a("02", 2.6), "y:30") +
      draw("#fd-glow", a("03", 1.0)) + [0, 1, 2, 3, 4].map((i) => enter(`#fd-c${i}`, a("03", 2.2 + i * 0.25), `x:${i % 2 ? 60 : -60},y:0`, 0.6)).join("") +
      hide("#fd-rec", a("04", -0.2)) + `tl.to("#fd-rows",{scale:1.45,x:-1060,y:-150,duration:1.1,ease:"power2.inOut",transformOrigin:"50% 50%"},${r2(a("04", -0.3))});` +
      `tl.to(["#fd-glow","#fd-wall","#fd-c0","#fd-c1","#fd-c2","#fd-c3","#fd-c4"],{opacity:0,duration:0.3},${r2(a("04", -0.3))});`,
  };
});

// Waterfall entry: words whip up from below, each starting before the last settles; binary arrival, no fade.
const words = (id, text, cls = "") => text.split(" ").map((w, k) => `<span style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:0.08em"><span id="${id}-w${k}" class="${cls}" style="display:inline-block">${w}</span></span>`).join(" ");
const waterfall = (id, n, at) => Array.from({ length: n }, (_, k) => `tl.fromTo("#${id}-w${k}",{yPercent:110,rotation:4},{yPercent:0,rotation:0,duration:0.55,ease:"power4.out"},${r2(at + k * 0.065)});`).join("");
// Count-up whose scale grows with the value (counting-dynamic-scale), seek-safe through a proxy.
const countUp = (sel, to, at, dur, fmt = "n") => `{const o={v:0};tl.fromTo(o,{v:0},{v:${to},duration:${dur},ease:"power3.out",onUpdate:()=>{const e=document.querySelector("${sel}");const v=Math.round(o.v);e.textContent=${fmt === "usd" ? `"$"+v.toLocaleString("en-US")` : "String(v)"};gsap.set(e,{scale:0.82+0.18*(o.v/${to})});}},${r2(at)});}`;

scene("title", "05", (a) => ({
  html: `<div class="disp" style="position:absolute;left:150px;top:330px;font-size:104px">
      <div>${words("tt1", "The receipts are the point.")}</div>
      <div style="margin-top:26px">${words("tt2", "The audience is the problem.").replace(">audience<", ' class="brass">audience<')}</div></div>`,
  js: waterfall("tt1", 5, a("05", 0.05)) + waterfall("tt2", 5, a("05", 1.35)),
}));

// Act 2 -------------------------------------------------------------
// Product screens are a page held in 3D: tilted on arrival, the camera settles it flat as the voice reaches it.
function sheet(prefix, img, boxes = []) {
  return `<div style="position:absolute;inset:0;perspective:2400px"><div class="sheet" id="${prefix}-sheet" style="transform-origin:50% 60%"><div class="in" id="${prefix}-in" style="transform:scale(0.896)"><img src="assets/shots/${img}.png" alt="">${boxes.map((b, i) => `<div id="${prefix}-h${i}" class="hl" style="left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px;opacity:0"></div>`).join("")}</div></div></div>`;
}
const push = (prefix, s, d, to = 0.93, y = -40, x = 0) =>
  `tl.fromTo("#${prefix}-sheet",{rotationX:16,rotationY:-9,z:-160},{rotationX:0,rotationY:0,z:0,duration:${r2(Math.min(2.2, d * 0.5))},ease:"power3.out"},${r2(s)});` +
  `tl.fromTo("#${prefix}-in",{scale:0.896,x:0,y:0},{scale:${to},x:${x},y:${y},duration:${r2(d)},ease:"sine.inOut"},${r2(s)});`;

scene("landing", "06", (a, len) => ({ html: sheet("ld", "landing"), js: push("ld", 0, len, 0.95, -20) }));

scene("code", "06b", (a) => ({
  html: `<div class="panel" style="left:100px;top:170px;width:980px;height:560px;padding:48px">
      <div class="mono ink3" style="font-size:28px">// a developer</div>
      <div id="cd-1" class="mono" style="font-size:38px;margin-top:22px;line-height:1.6"><span class="brass">const</span> t = tacitum({ funder });</div>
      <div id="cd-2" class="mono" style="font-size:38px;line-height:1.6"><span class="brass">await</span> t.assess({ name: <span class="clear">"Barclays PLC"</span> });</div></div>
    <div class="panel" style="left:1120px;top:170px;width:700px;height:560px;padding:44px">
      <div class="mono ink3" style="font-size:28px">// an AI agent</div>
      <div id="cd-3" class="mono" style="font-size:28px;margin-top:22px">$ claude mcp add tacitum</div>
      <div id="cd-t0" class="mono" style="font-size:34px;margin-top:30px">▸ private_assess</div>
      <div id="cd-t1" class="mono" style="font-size:34px;margin-top:12px">▸ private_ask</div>
      <div id="cd-t2" class="mono brass" style="font-size:34px;margin-top:12px">▸ pre_trade_check</div>
      <div id="cd-t3" class="mono brass" style="font-size:34px;margin-top:12px">▸ supplier_check</div></div>
    <div id="cd-pay" class="disp" style="position:absolute;left:100px;top:780px;font-size:58px">Tacitum pays Telegraph's miners. <span class="ink3">About a cent an answer.</span></div>`,
  js: typed("#cd-1", a("06b", 0.2), 30) + typed("#cd-2", a("06b", 1.0), 40) + typed("#cd-3", a("06b", 2.0), 24) +
    [0, 1, 2, 3].map((i) => enter(`#cd-t${i}`, a("06b", 2.9 + i * 0.25), "x:-20,y:0", 0.4)).join("") + enter("#cd-pay", a("06b", 4.4)),
}));

const DECOYS = ["GSK PLC", "Barclays PLC", "AstraZeneca PLC", "National Grid PLC"];
scene("decoys", "07", (a) => ({
  html: DECOYS.map((n, i) => `<div id="dc-c${i}" class="panel" style="left:${150 + i * 420}px;top:250px;width:400px;height:300px;padding:40px;transform-origin:50% 120%">
      <div class="mono ink3" style="font-size:28px">GB · FTSE 100</div><div class="disp" style="font-size:46px;margin-top:80px">${n}</div></div>`).join("") +
    DECOYS.map((n, i) => `<div id="dc-r${i}" class="row" style="top:${330 + i * 92}px"><span class="t">18:0${2 + i}:${11 + i * 7}</span><span class="i">SANCTIONS_SCREENING_MATCH</span><span class="p">{"name":"${n}"}</span><span class="w">0xa327…b992</span></div>`).join("") +
    `<svg id="dc-cur" style="position:absolute;left:1500px;top:360px;opacity:0" width="40" height="50" viewBox="0 0 17 21"><path d="M1 1v16l4.5-4 3 7 2.6-1.1-3-6.9H14z" fill="#D9B36C" stroke="#0A0C10"/></svg>
    <div id="dc-cap" class="cap" style="left:120px;top:180px">Same country. Same public profile. Shuffled, spaced out.</div>`,
  js: [0, 1, 2, 3].map((i) => `tl.fromTo("#dc-c${i}",{y:700,rotation:0,opacity:0},{y:0,rotation:${[-9, -3, 3, 9][i]},opacity:1,duration:0.6,ease:"power3.out"},${r2(a("07", 0.2 + i * 0.25))});`).join("") +
    enter("#dc-cap", a("07", 2.4), "y:20", 0.45) +
    `tl.to("#dc-c1",{x:420,duration:0.5,ease:"power2.inOut"},${r2(a("07", 3.6))});tl.to("#dc-c2",{x:-420,duration:0.5,ease:"power2.inOut"},${r2(a("07", 3.6))});` +
    `tl.to("#dc-c0",{x:1260,duration:0.5,ease:"power2.inOut"},${r2(a("07", 4.4))});tl.to("#dc-c3",{x:-1260,duration:0.5,ease:"power2.inOut"},${r2(a("07", 4.4))});` +
    `tl.to(["#dc-c0","#dc-c1","#dc-c2","#dc-c3"],{opacity:0,y:120,duration:0.4,ease:"power2.in",stagger:0.06},${r2(a("08", -0.7))});` +
    [0, 1, 2, 3].map((i) => typed(`#dc-r${i}`, a("08", -0.3 + i * 0.25), 30)).join("") +
    `tl.fromTo("#dc-cur",{opacity:0,x:0,y:0},{opacity:1,duration:0.3},${r2(a("08", 0.9))});` +
    [1, 3, 0, 2].map((k, i) => `tl.to("#dc-cur",{y:${k * 92},duration:0.6,ease:"power2.inOut"},${r2(a("08", 1.2 + i * 0.8))});`).join(""),
}));

scene("chart", "09", (a) => {
  const X = (p) => 160 + (p / 60) * 1600;
  return {
    html: `<div class="disp" style="position:absolute;left:160px;top:150px;font-size:64px">We attacked it ourselves. <span class="ink3">32 live runs.</span></div>
      <div style="position:absolute;left:160px;top:520px;width:1600px;height:2px;background:#2E3644"></div>
      ${[0, 10, 20, 30, 40, 50, 60].map((p) => `<div class="mono ink3" style="position:absolute;left:${X(p) - 30}px;top:540px;width:60px;text-align:center;font-size:28px">${p}%</div>`).join("")}
      <div id="ch-ci" style="position:absolute;left:${X(18)}px;top:384px;width:${X(49) - X(18)}px;height:96px;border:2px solid #7D8796;border-radius:6px;opacity:0"></div>
      <div id="ch-cil" class="mono ink3" style="position:absolute;left:${X(49) + 16}px;top:410px;font-size:28px;opacity:0">95% interval 18–49%</div>
      <div id="ch-bar" style="position:absolute;left:160px;top:400px;height:64px;width:${X(31) - 160}px;background:#D9B36C;border-radius:4px;transform-origin:0 50%"></div>
      <div id="ch-v" class="disp brass" style="position:absolute;left:${X(31) - 200}px;top:270px;font-size:96px;width:200px;text-align:right;opacity:0">31%</div>
      <div id="ch-vl" class="mono" style="position:absolute;left:160px;top:350px;font-size:28px;opacity:0">best attacker</div>
      <div id="ch-dash" style="position:absolute;left:${X(25)}px;top:330px;height:260px;border-left:3px dashed #ECEFF4;opacity:0"></div>
      <div id="ch-dl" class="mono" style="position:absolute;left:${X(25) - 110}px;top:610px;font-size:28px;opacity:0">blind guess 25%</div>`,
    js: `tl.fromTo("#ch-bar",{scaleX:0},{scaleX:1,duration:0.9,ease:"power3.out"},${r2(a("09", 3.0))});` + show("#ch-vl", a("09", 3.2)) + enter("#ch-v", a("09", 3.7), "y:20", 0.4) +
      show("#ch-ci", a("09", 4.4), 0.5) + show("#ch-cil", a("09", 4.6)) + draw("#ch-dash", a("09", 6.3)) + show("#ch-dl", a("09", 6.5)),
  };
});

scene("path", "10", (a) => {
  const dots = Array.from({ length: 31 }, (_, i) => `<div id="pt-d${i}" style="position:absolute;left:${640 + (i % 8) * 46}px;top:${380 + Math.floor(i / 8) * 46}px;width:30px;height:30px;border-radius:50%;border:2px solid #AEB6C4"></div>`).join("");
  const node = (id, x, title, sub) => `<div id="${id}" style="position:absolute;left:${x}px;top:420px;width:300px;opacity:0"><div class="disp" style="font-size:40px">${title}</div><div class="mono ink3" style="font-size:28px;margin-top:10px">${sub}</div></div>`;
  return {
    html: `<div class="disp" style="position:absolute;left:110px;top:120px;font-size:120px">${words("pt-q", "Who paid?")}</div><div style="position:absolute;inset:0;transform:translateY(90px)">` + node("pt-desk", 110, "Desk", "the buyer's own wallet") +
      `<div id="pt-pool" style="position:absolute;inset:0;opacity:0">${dots}<div class="mono ink2" style="position:absolute;left:640px;top:340px;font-size:28px">screened pool · 31 deposits</div></div>` +
      node("pt-zk", 1060, "ZK withdraw", "proves one deposit, not which") + node("pt-new", 1420, "Fresh payer", "a wallet with no history") +
      `<div id="pt-l1" style="position:absolute;left:330px;top:450px;width:290px;height:3px;background:#D9B36C;transform-origin:0 50%"></div>
       <div id="pt-l2" style="position:absolute;left:1020px;top:450px;width:30px;height:3px;background:#D9B36C;transform-origin:0 50%"></div>
       <div id="pt-l3" style="position:absolute;left:1340px;top:450px;width:70px;height:3px;background:#D9B36C;transform-origin:0 50%"></div>
       <div id="pt-tg" class="disp" style="position:absolute;left:1420px;top:560px;font-size:34px;opacity:0">→ pays Telegraph</div>
       <div id="pt-cap" class="cap" style="left:640px;top:600px;font-size:30px;opacity:0">each screened through Telegraph sanctions · receipt on chain</div>
       <div id="pt-trace" style="position:absolute;left:1060px;top:470px;width:420px;height:3px;border-top:3px dashed #D64B55;transform-origin:100% 50%;opacity:0"></div>
       <div id="pt-one" class="disp flag" style="position:absolute;left:640px;top:240px;font-size:56px;opacity:0">1 of 31?</div></div>`,
    js: waterfall("pt-q", 2, a("10", 0.3)) + `tl.fromTo("#pt-desk",{opacity:0,scale:0.6},{opacity:1,scale:1,duration:0.45,ease:"back.out(1.8)"},${r2(a("10", 0.2))});` + `tl.fromTo("#pt-l1",{scaleX:0},{scaleX:1,duration:0.5,ease:"power2.out"},${r2(a("10", 0.9))});` + show("#pt-pool", a("10", 1.2), 0.5) +
      `tl.fromTo("#pt-zk",{opacity:0,scale:0.6},{opacity:1,scale:1,duration:0.45,ease:"back.out(1.8)"},${r2(a("10", 2.6))});` + `tl.fromTo("#pt-l2",{scaleX:0},{scaleX:1,duration:0.3},${r2(a("10", 2.5))});` +
      `tl.fromTo("#pt-l3",{scaleX:0},{scaleX:1,duration:0.4},${r2(a("10", 3.4))});` + `tl.fromTo("#pt-new",{opacity:0,scale:0.6},{opacity:1,scale:1,duration:0.45,ease:"back.out(1.8)"},${r2(a("10", 3.6))});` + show("#pt-tg", a("10", 4.6)) +
      `tl.to([${Array.from({ length: 31 }, (_, i) => `"#pt-d${i}"`).join(",")}],{background:"#349A78",borderColor:"#349A78",duration:0.2,stagger:0.07},${r2(a("10b", 0.8))});` + enter("#pt-cap", a("10b", 2.6), "y:16", 0.4) +
      `tl.fromTo("#pt-trace",{scaleX:0,opacity:1},{scaleX:1,opacity:1,duration:0.8,ease:"power2.out"},${r2(a("11", 0.1))});` +
      `tl.to("#pt-trace",{opacity:0,duration:0.4},${r2(a("11", 1.6))});tl.fromTo("#path-cam",{x:0,filter:"none"},{x:-14,filter:"drop-shadow(6px 0 0 rgba(214,75,85,0.7)) drop-shadow(-6px 0 0 rgba(92,134,204,0.6))",duration:0.06,yoyo:true,repeat:5,ease:"steps(1)"},${r2(a("11", 1.3))});tl.set("#path-cam",{x:0,filter:"none"},${r2(a("11", 1.75))});` + enter("#pt-one", a("11", 2.0), "y:16", 0.4),
  };
});

scene("audit", "12", (a) => ({
  html: `<div id="au-memo" style="position:absolute;inset:0">${sheet("au", "memo")}</div>
    <div id="au-seal" class="panel" style="left:1260px;top:640px;width:520px;height:250px;padding:34px;opacity:0;border-color:#D9B36C">
      <div class="disp brass" style="font-size:44px">Sealed</div><div class="mono ink2" style="font-size:28px;margin-top:14px;line-height:1.6">to the auditor's key<br>X25519 · AES-256-GCM</div></div>
    <div id="au-term" class="panel" style="left:100px;top:110px;width:1720px;height:860px;padding:50px;opacity:0;background:#0F1218">
      <div class="mono ink3" style="font-size:28px">AI agent · 15 Nov 2026 · sanitized transcript</div>
      <div id="au-l1" class="mono" style="font-size:29px;margin-top:36px">tool  <span class="brass">mcp__tacitum__private_assess</span></div>
      <div id="au-l2" class="mono ink2" style="font-size:29px;margin-top:12px">      {"name":"Tesco PLC","jurisdiction":"GB","k":4}</div>
      <div id="au-l3" class="mono" style="font-size:29px;margin-top:36px">←     Counterparty assessment: Tesco PLC · bought among 4 parties</div>
      <div id="au-l4" class="mono ink2" style="font-size:29px;margin-top:12px">      every answer with its Telegraph receipt</div>
      <div id="au-l5" class="mono" style="font-size:29px;margin-top:56px">auditor verify  <span id="au-n" class="disp clear" style="font-size:110px;margin-left:20px"><span id="au-n-v" style="display:inline-block">0</span>/30</span></div>
      <div id="au-l6" class="mono ink3" style="font-size:28px;margin-top:6px">claims confirmed against public data</div></div>`,
  js: push("au", 0, 8, 0.93, -120) + enter("#au-seal", a("12", 2.0), "y:30") +
    `tl.to("#au-memo",{opacity:0.0,duration:0.4},${r2(a("12b", -0.3))});tl.to("#au-seal",{opacity:0,duration:0.3},${r2(a("12b", -0.3))});` + show("#au-term", a("12b", -0.2), 0.4) +
    typed("#au-l1", a("12b", 1.6), 30) + typed("#au-l2", a("12b", 2.4), 46) + typed("#au-l3", a("12b", 4.0), 62) + typed("#au-l4", a("12b", 5.2), 40) +
    show("#au-l5", a("12b", 7.2), 0.2) + show("#au-n", a("12b", 7.6), 0.1) + countUp("#au-n-v", 30, a("12b", 7.6), 0.9) + show("#au-l6", a("12b", 8.0)),
}));

// Act 3 -------------------------------------------------------------
const USABLE = [["LIQUIDITY_DEPTH_VERIFY", 603, 32], ["EVENT_OUTCOME_RESOLUTION", 106, 66], ["SANCTIONS_SCREENING_MATCH", 1850, 78], ["CORPORATE_REGISTRY_LOOKUP", 243, 82], ["SECURITY_REVIEW", 609, 83], ["VULNERABILITY_TRIAGE", 105, 84], ["TASK_EXECUTION_QUALITY", 289, 91], ["REGULATORY_FILING_MONITOR", 230, 93]];
scene("gap", "13", (a) => ({
  html: `<div class="mono ink3" style="position:absolute;left:120px;top:100px;font-size:28px">usable answers by intent · 10,000 Telegraph requests · 24–27 Nov · intents with 100+ asks</div>
    ${USABLE.map(([n, asks, pct], i) => `<div id="gp-r${i}" style="position:absolute;left:120px;top:${170 + i * 74}px;width:1680px;height:56px;opacity:0">
      <div class="mono ${i === 0 ? "" : "ink2"}" style="position:absolute;left:0;top:12px;font-size:28px;width:520px">${n}</div>
      <div id="gp-b${i}" style="position:absolute;left:540px;top:8px;height:40px;width:${pct * 10}px;background:${i === 0 ? "#D64B55" : "#2E3644"};border-radius:3px;transform-origin:0 50%"></div>
      <div class="mono ${i === 0 ? "flag" : "ink3"}" style="position:absolute;left:${560 + pct * 10}px;top:12px;font-size:28px">${pct}% · ${asks.toLocaleString("en")} asks</div></div>`).join("")}
    <div id="gp-q" class="disp" style="position:absolute;left:120px;top:780px;font-size:76px">How much money is in this Solana pool?</div>
    <div id="gp-big" style="position:absolute;inset:0;opacity:0;background:#0A0C10">
      <div class="mono ink3" style="position:absolute;left:120px;top:200px;font-size:28px">BisonFi pool 8FnX3xo2…6oj3veJpbFzLo</div>
      <div class="disp" style="position:absolute;left:120px;top:270px;font-size:150px">asked <span id="gp-216" style="display:inline-block;transform-origin:0 80%">0</span></div>
      <div id="gp-zero" class="disp flag" style="position:absolute;left:120px;top:460px;font-size:150px;opacity:0">answered 0</div>
      ${[0, 1, 2, 3].map((i) => `<div id="gp-e${i}" class="mono flag" style="position:absolute;left:120px;top:${700 + i * 50}px;font-size:28px;opacity:0">400 unsupported_pool · not an Orca, Raydium or Meteora pool</div>`).join("")}</div>`,
  js: USABLE.map((_, i) => `tl.fromTo("#gp-r${i}",{opacity:0},{opacity:1,duration:0.25},${r2(a("13", 0.6 + i * 0.12))});tl.fromTo("#gp-b${i}",{scaleX:0},{scaleX:1,duration:0.6,ease:"power3.out"},${r2(a("13", 0.6 + i * 0.12))});`).join("") +
    `tl.to("#gp-r0",{x:12,duration:0.08,yoyo:true,repeat:3},${r2(a("13", 3.6))});` + typed("#gp-q", a("13", 5.0), 38) +
    `tl.to([${USABLE.map((_, i) => `"#gp-r${i}"`).join(",")},"#gp-q"],{opacity:0,duration:0.25},${r2(a("14", 2.2))});` + show("#gp-big", a("14", 2.4), 0.35) + countUp("#gp-216", 216, a("14", 2.6), 1.1) +
    enter("#gp-zero", a("14", 6.3), "y:20", 0.3) + [0, 1, 2, 3].map((i) => show(`#gp-e${i}`, a("14", 3.4 + i * 0.15), 0.15)).join(""),
}));

scene("depth", "15", (a, len) => ({
  html: sheet("dp", "depth-bison", [[150, 350, 520, 75], [1372, 490, 120, 100], [1528, 370, 236, 42]]) +
    `<div id="dp-cap" class="cap" style="left:100px;top:960px;font-size:30px;opacity:0;background:#0A0C10;padding:12px 22px;border-radius:8px;border:1px solid #2E3644">tacitum-pool-depth · free to try on our site</div>`,
  js: push("dp", 0, len, 1.02, -300, -150) + draw("#dp-h0", a("15", 1.2)) + draw("#dp-h1", a("15", 3.6)) + draw("#dp-h2", a("15", 6.4)) + show("#dp-cap", a("15", 0.6)),
}));

const BUY = [["18:31:02", "3ucNos4N…omsUxv"], ["18:31:05", "8FnX3xo2…JpbFzLo"], ["18:31:09", "BZtgQEyS…R8mUU"], ["18:31:12", "58oQChx4…LYQo2"]];
scene("bought", "16", (a) => ({
  html: BUY.map(([t, p], i) => `<div id="bt-r${i}" class="row" style="top:${220 + i * 82}px"><span class="t">${t}</span><span class="i">LIQUIDITY_DEPTH_VERIFY</span><span class="p">{"pool":"${p}"}</span><span class="w">0x4b17…F805</span></div>`).join("") +
    `<div id="bt-new" class="mono brass" style="position:absolute;left:1440px;top:580px;font-size:28px;opacity:0">↑ a wallet with no history</div>
    <div id="bt-split" style="position:absolute;inset:0;opacity:0;background:#0A0C10">
      <div class="panel" style="left:100px;top:180px;width:840px;height:620px;padding:50px;border-color:#349A78">
        <div class="mono ink3" style="font-size:28px">tacitum-pool-depth · bought via Tacitum</div>
        <div class="disp" style="font-size:118px;margin-top:90px"><span id="bt-ours" style="display:inline-block;transform-origin:0 80%">$0</span></div>
        <div class="mono ink2" style="font-size:28px;margin-top:40px">signal 0x598d…a500</div><div class="mono clear" style="font-size:28px;margin-top:10px">= the pool's own vaults on chain</div></div>
      <div class="panel" style="left:980px;top:180px;width:840px;height:620px;padding:50px;border-color:#D64B55">
        <div class="mono ink3" style="font-size:28px">the router's pick · liq-bitstamp-book</div>
        <div id="bt-zero" class="disp flag" style="font-size:118px;margin-top:90px;opacity:0">$0</div>
        <div class="mono ink2" style="font-size:28px;margin-top:40px">signal 0xe894…3140</div><div class="mono ink3" style="font-size:28px;margin-top:10px">same pool, same question</div></div></div>`,
  js: BUY.map((_, i) => typed(`#bt-r${i}`, a("16", 2.0 + i * 0.4), 60)).join("") + `tl.to("#bt-r1",{backgroundColor:"rgba(217,179,108,0.12)",duration:0.3},${r2(a("16", 4.2))});` +
    enter("#bt-new", a("16", 5.0), "y:16", 0.4) + show("#bt-split", a("16b", -0.3), 0.35) +
    countUp("#bt-ours", 4170858, a("16b", 0.2), 1.4, "usd") +
    `tl.fromTo("#bt-zero",{opacity:0,scale:1.6},{opacity:1,scale:1,duration:0.28,ease:"back.out(2.4)"},${r2(a("16b", 3.6))});tl.fromTo("#bt-split",{x:0},{x:9,duration:0.05,yoyo:true,repeat:5,ease:"none"},${r2(a("16b", 3.85))});`,
}));

scene("accuracy", "17", (a) => ({
  html: `<div id="ac-n" class="disp" style="position:absolute;left:120px;top:190px;font-size:230px">12<span class="ink3">/12</span></div>
    <div id="ac-l" class="disp" style="position:absolute;left:130px;top:450px;font-size:58px">within 2% of GeckoTerminal</div>
    <div id="ac-s" class="mono ink3" style="position:absolute;left:130px;top:540px;font-size:28px">every Solana pool asked on Telegraph that GeckoTerminal indexes · and 50 of 50 top pools answered</div>
    <div id="ac-sc" style="position:absolute;inset:0;opacity:0">${sheet("sc", "depth-scorch", [[150, 345, 1630, 135]])}</div>
    <div id="ac-an" style="position:absolute;inset:0;opacity:0">${sheet("an", "anjoman-depth", [[495, 330, 370, 60]])}
      <div id="ac-reg" class="mono" style="position:absolute;left:1180px;top:880px;font-size:28px;opacity:0;background:#141821;padding:14px 20px;border-radius:8px">registration 6222 · Sepolia</div></div>`,
  js: enter("#ac-n", a("17", 0.3), "y:30") + enter("#ac-l", a("17", 1.6)) + show("#ac-s", a("17", 2.6)) +
    show("#ac-sc", a("17", 5.0), 0.35) + draw("#sc-h0", a("17", 7.2)) + show("#ac-an", a("18", -0.2), 0.35) + draw("#an-h0", a("18", 1.0)) + show("#ac-reg", a("18", 2.4)),
}));

// Act 4 -------------------------------------------------------------
scene("pretrade", "19", (a) => {
  const rows = [["LIQUIDITY_DEPTH_VERIFY", '{"pool":"Czfq3x…u44zE"}'], ["SANCTIONS_SCREENING_MATCH", '{"name":"0x7f2c…91ab"}'], ["LIQUIDITY_DEPTH_VERIFY", '{"pool":"8FnX3x…bFzLo"}'], ["SANCTIONS_SCREENING_MATCH", '{"name":"0x3be0…c5d2"}'], ["LIQUIDITY_DEPTH_VERIFY", '{"pool":"58oQCh…LYQo2"}'], ["SANCTIONS_SCREENING_MATCH", '{"name":"0x83e8…0d0a"}'], ["LIQUIDITY_DEPTH_VERIFY", '{"pool":"C8Gr6A…NNwg"}'], ["SANCTIONS_SCREENING_MATCH", '{"name":"0xd41a…77e0"}']];
  return {
    html: `<div id="pr-call" class="panel" style="left:100px;top:120px;width:1720px;height:170px;padding:40px">
        <div id="pr-c1" class="mono" style="font-size:32px"><span class="brass">pre_trade_check</span>({ pool: "8FnX…FzLo", sizeUsd: 25000, counterparty: "0x…" })</div></div>
      ${rows.map(([i, p], k) => `<div id="pr-r${k}" class="row" style="top:${340 + k * 66}px;font-size:28px"><span class="t">one wallet</span><span class="i">${i}</span><span class="p">${p}</span><span class="w">0x83e8…0d0a</span></div>`).join("")}
      <div id="pr-v" style="position:absolute;inset:0;opacity:0;background:#0A0C10">
        <div id="pr-go" class="panel" style="left:100px;top:200px;width:840px;height:600px;padding:56px;border:3px solid #349A78;opacity:0">
          <div class="disp clear" style="font-size:150px">GO</div>
          <div class="mono" style="font-size:28px;margin-top:40px;line-height:1.7">own wallet · $25,000 trade<br>pool holds $4.17M<br>price moves 0.16%<br><span class="ink3">counterparty clear of sanctions</span></div></div>
        <div id="pr-stop" class="panel" style="left:980px;top:200px;width:840px;height:600px;padding:56px;border:3px solid #D64B55;opacity:0">
          <div class="disp flag" style="font-size:150px">STOP</div>
          <div class="mono" style="font-size:28px;margin-top:40px;line-height:1.7">Lazarus Group wallet<br>0x098B…2f96<br>matched a sanctions list<br><span class="ink3">receipt on Telegraph</span></div></div></div>`,
    js: typed("#pr-c1", a("19", 1.6), 70) + rows.map((_, k) => typed(`#pr-r${k}`, a("19b", 0.6 + k * 0.45), 60)).join("") +
      `tl.to(["#pr-r2","#pr-r5"],{backgroundColor:"rgba(217,179,108,0.10)",duration:0.3},${r2(a("19b", 1.8))});tl.to(["#pr-r2","#pr-r5"],{backgroundColor:"rgba(217,179,108,0)",duration:0.4},${r2(a("20", 0.3))});` +
      
      show("#pr-v", a("21", -0.3), 0.3) + `tl.fromTo("#pr-go",{opacity:0,scale:1.25,rotation:-3},{opacity:1,scale:1,rotation:0,duration:0.38,ease:"back.out(2.2)"},${r2(a("21", 1.4))});` + `tl.fromTo("#pr-stop",{opacity:0,scale:1.35,rotation:3},{opacity:1,scale:1,rotation:0,duration:0.3,ease:"back.out(2.6)"},${r2(a("21", 3.9))});tl.fromTo("#pr-v",{x:0},{x:10,duration:0.05,yoyo:true,repeat:5,ease:"none"},${r2(a("21", 4.15))});`,
  };
});

// The third check on the same layer: a supplier before an invoice is paid (Siemens, 19 Nov runs).
const CHECKS = [["Legal identity + registry", "2 registries agree · HRB 6684 · active"], ["Sanctions", "2 screens agree · no match"], ["Website", "TLS valid (2 miners) · URL safe (PREFLIGHT)"], ["EUR → USD", "3 sources within 0.5% · $9,233.28"], ["Invoice · PO · acceptance", "12 · 12 · 12 units"]];
scene("supplier", "21b", (a) => ({
  html: `<div class="panel" style="left:100px;top:110px;width:1720px;height:150px;padding:40px">
      <div id="su-c1" class="mono" style="font-size:30px"><span class="brass">supplier_check</span>({ legalName: "Siemens Aktiengesellschaft", jurisdiction: "DE", … })</div></div>
    ${CHECKS.map(([k, v], i) => `<div id="su-r${i}" class="row" style="top:${320 + i * 84}px;height:72px;font-size:30px"><span class="clear" style="width:40px;flex:none">✓</span><span style="width:560px;flex:none;color:#ECEFF4">${k}</span><span class="ink2" style="flex:1">${v}</span><span class="w">receipt</span></div>`).join("")}
    <div id="su-v" style="position:absolute;inset:0;opacity:0;background:#0A0C10">
      <div class="mono ink3" style="position:absolute;left:100px;top:150px;font-size:30px">Siemens AG · invoice €8,400 · the Telegraph team's own example</div>
      ${[["su-ok", "APPROVE", "#349A78", "clear", "with Tacitum<br>12 invoiced · 12 accepted<br>every check passed"], ["su-hold", "HOLD", "#D64B55", "flag", "with Tacitum<br>13 invoiced · 12 accepted<br>documents disagree"], ["su-rev", "REVIEW", "#7D8796", "ink3", "same agent, no Telegraph<br>sanctions API needed a key<br>no live TLS check"]].map(([id, t, col, cls, body], i) => `<div id="${id}" class="panel" style="left:${100 + i * 590}px;top:250px;width:540px;height:560px;padding:48px;border:3px solid ${col};opacity:0">
        <div class="disp ${cls}" style="font-size:96px">${t}</div>
        <div class="mono" style="font-size:28px;margin-top:44px;line-height:1.75">${body}</div></div>`).join("")}
      <div id="su-foot" class="mono ink3" style="position:absolute;left:100px;top:870px;font-size:28px">Never executes a payment. Every fact from 2+ miners, bought by a one-time wallet.</div></div>`,
  js: typed("#su-c1", a("21b", 0.2), 80) + CHECKS.map((_, i) => typed(`#su-r${i}`, a("21b", 2.2 + i * 1.05), 50)).join("") +
    show("#su-v", a("21c", -0.3), 0.3) +
    `tl.fromTo("#su-ok",{opacity:0,scale:1.25,rotation:-3},{opacity:1,scale:1,rotation:0,duration:0.38,ease:"back.out(2.2)"},${r2(a("21c", 1.6))});` +
    `tl.fromTo("#su-hold",{opacity:0,scale:1.3,rotation:3},{opacity:1,scale:1,rotation:0,duration:0.32,ease:"back.out(2.4)"},${r2(a("21c", 4.0))});` +
    enter("#su-rev", a("21c", 6.4), "y:30", 0.5) + show("#su-foot", a("21c", 7.0), 0.4),
}));

// Close -------------------------------------------------------------
scene("close", "22", (a) => ({
  html: ["gh-ci", "gh-evidence", "anjoman-adverse", "docs-tools"].map((s, i) => `<div id="cl-s${i}" style="position:absolute;inset:0;opacity:0">${sheet(`cl${i}`, s)}</div>`).join("") +
    `<div id="cl-feed" style="position:absolute;inset:0;opacity:0;background:#0A0C10">${[0, 1, 2, 3, 4, 5].map((k) => `<div class="row" style="top:${200 + k * 90}px"><span class="t">—</span><span class="i">${["NEWS_SEARCH", "SANCTIONS_SCREENING_MATCH", "LIQUIDITY_DEPTH_VERIFY", "CORPORATE_REGISTRY_LOOKUP", "SANCTIONS_SCREENING_MATCH", "LIQUIDITY_DEPTH_VERIFY"][k]}</span><span class="p ink3">{ one of four }</span><span class="w">0x…(new)</span></div>`).join("")}</div>
    <div id="cl-end" style="position:absolute;inset:0;opacity:0;background:#0A0C10">
      <div class="disp" style="position:absolute;left:150px;top:330px;font-size:150px">Tacitum</div>
      <div id="cl-tag" class="disp" style="position:absolute;left:156px;top:510px;font-size:52px">Screen anyone. Tell no one. <span class="brass">Prove everything.</span></div>
      <div class="mono ink3" style="position:absolute;left:156px;top:640px;font-size:28px;line-height:1.8">github.com/tomcode1000/tacitum<br>tacitum.54-255-109-186.sslip.io</div></div>`,
  js: [0, 1, 2, 3].map((i) => show(`#cl-s${i}`, a("22", i * 2.9), 0.25) + push(`cl${i}`, a("22", i * 2.9), 3.2, 0.92, -60)).join("") +
    show("#cl-feed", a("23", -0.6), 0.4) + show("#cl-end", a("24", -0.2), 0.5) + hide("#cl-feed", a("24", 0.2), 0.2) + enter("#cl-tag", a("24", 0.9), "y:20", 0.5),
}));

// ---------- assemble ----------
const order = scenes.map((s) => ({ ...s, start: s.first === "01" ? 0 : r2(C[s.first].start - 0.45) }));
order.forEach((s, i) => { s.end = i + 1 < order.length ? r2(order[i + 1].start + 0.65) : TOTAL; s.len = r2(s.end - s.start); });

// Transitions carry meaning: a new act opens with ledger blinds (rows close, then open on the next
// sheet); inside an act the next sheet pushes the last one aside (continuity). XF = overlap.
const ACT_OPEN = new Set(["landing", "gap", "pretrade", "close"]);
const XF = 0.65;
const SHEETS = new Set(["landing", "depth"]);
for (const [i, s] of order.entries()) {
  const a = (cue, off = 0) => C[cue].start - s.start + off;
  const { html, js } = s.build(a, s.len);
  const next = order[i + 1];
  const blinds = ACT_OPEN.has(s.id);
  let enterJs = "";
  if (i > 0 && blinds) {
    // 8 bands grow from the left over the outgoing scene, then retract to the right revealing this one.
    enterJs = `tl.fromTo("#${s.id}-stage",{opacity:0},{opacity:1,duration:0.02},0.34);` +
      `tl.fromTo(".${s.id}-band",{scaleX:0,transformOrigin:"0% 50%"},{scaleX:1,duration:0.34,ease:"power3.in",stagger:0.025},0);` +
      `tl.to(".${s.id}-band",{scaleX:0,transformOrigin:"100% 50%",duration:0.42,ease:"power3.out",stagger:0.025},0.36);`;
  } else if (i > 0) {
    enterJs = `tl.fromTo("#${s.id}-stage",{x:1920},{x:0,duration:${XF},ease:"power3.inOut"},0);` +
      `tl.fromTo("#${s.id}-edge",{opacity:1},{opacity:0,duration:0.2},${XF});`;
  }
  // The outgoing half of a push: this scene slides 30% left and dims under the incoming sheet.
  const exitJs = next && !ACT_OPEN.has(next.id) ? `tl.to("#${s.id}-stage",{x:-576,opacity:0.35,duration:${XF},ease:"power3.inOut"},${r2(s.len - XF)});` : "";
  // A slow camera on scenes that are not already moving through a sheet (no dead stretches).
  const camJs = SHEETS.has(s.id) ? "" : `tl.fromTo("#${s.id}-cam",{scale:1},{scale:1.03,duration:${r2(s.len)},ease:"sine.inOut",transformOrigin:"50% 45%"},0);`;
  const bands = blinds && i > 0 ? Array.from({ length: 8 }, (_, k) => `<div class="${s.id}-band" style="position:absolute;left:0;width:1920px;top:${k * 135}px;height:136px;background:#141821;border-top:2px solid #D9B36C"></div>`).join("") : "";
  fs.writeFileSync(path.join(FILM, "compositions", `${s.id}.html`), `<template>
  <style>${BASE}</style>
  <div id="root" data-composition-id="${s.id}" data-width="1920" data-height="1080">
    <div id="${s.id}-stage" class="stage"><div class="paper"></div><div id="${s.id}-cam" class="stage">${html}</div>
      ${i > 0 && !blinds ? `<div id="${s.id}-edge" style="position:absolute;left:0;top:0;bottom:0;width:3px;background:#D9B36C"></div>` : ""}</div>
    ${bands}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${enterJs}${camJs}${js}${exitJs}
    window.__timelines["${s.id}"] = tl;
  </script>
</template>
`);
}

// The Watcher's own lines, typed on screen in his colour: the character has a face, and it is accessible.
const W = cues.filter((c) => c.who === "Watcher");
fs.writeFileSync(path.join(FILM, "compositions", "watcher.html"), `<template>
  <style>
    #root{position:absolute;inset:0;pointer-events:none}
    .wq{position:absolute;left:120px;bottom:72px;max-width:1500px;padding:18px 26px;background:rgba(10,12,16,0.88);border-left:4px solid #D64B55;font-family:"JetBrains Mono",monospace;font-size:34px;color:#ECEFF4;opacity:0}
    .wq b{color:#D64B55;font-weight:500;margin-right:16px}
  </style>
  <div id="root" data-composition-id="watcher" data-width="1920" data-height="1080">
    ${W.map((c, k) => `<div id="wqc${k}" class="clip" data-start="${r2(c.start - 0.15)}" data-duration="${r2(Math.max(c.d + 0.7, 2.1) + 0.45)}"><div id="wq${k}" class="wq"><b>the watcher</b><span id="wq${k}-t">${c.text.replace(/\.\.\. ?/g, "… ").replace(/P\. L\. C\./g, "PLC")}</span></div></div>`).join("\n    ")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${W.map((c, k) => `tl.fromTo("#wq${k}",{opacity:0,x:-24},{opacity:1,x:0,duration:0.3,ease:"power3.out"},${r2(c.start - 0.15)});` +
      `tl.fromTo("#wq${k}-t",{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:${r2(Math.max(0.4, c.d * 0.85))},ease:"steps(${Math.min(60, c.text.length)})"},${r2(c.start)});` +
      `tl.to("#wq${k}",{opacity:0,duration:0.3,ease:"power2.in"},${r2(c.start + Math.max(c.d + 0.7, 2.1))});`).join("\n    ")}
    window.__timelines["watcher"] = tl;
  </script>
</template>
`);

// Sound: narration, music bed (if present), effects with a cause on screen, rotated takes.
const SFXLEN = { "click-soft": 0.37, "glitch-1": 2.64, "impact-bass-1": 2.12, "key-press": 0.4, pop: 0.72, riser: 10.03, typing: 1.5, "whoosh-cinematic": 5.54, "whoosh-short": 0.57, whoosh: 0.57 };
const sfx = [];
const add = (file, t, vol = 0.5) => sfx.push({ file, t: r2(Math.max(0, t)), vol });
const whooshes = ["whoosh", "whoosh-short", "whoosh-cinematic"];
order.slice(1).forEach((s, i) => add(whooshes[i % 3], s.start + 0.05, 0.32));
[0, 1, 2, 3].forEach((i) => add("typing", C["01"].start + 0.1 + i * 1.7, 0.22));
add("pop", C["06b"].start + 2.9, 0.3); add("pop", C["09"].start + 3.7, 0.35); add("glitch-1", C["11"].start + 0.1, 0.25);
add("pop", C["12b"].start + 7.6, 0.35); add("typing", C["13"].start + 5.0, 0.2); add("pop", C["14"].start + 2.6, 0.3);
add("click-soft", C["15"].start + 0.2, 0.4); add("typing", C["16"].start + 2.0, 0.2); add("impact-bass-1", C["16b"].start + 3.6, 0.45);
add("pop", C["17"].start + 0.3, 0.3); add("typing", C["19"].start + 1.6, 0.2); add("pop", C["21"].start + 1.4, 0.32); add("impact-bass-1", C["21"].start + 3.9, 0.35);
[0, 1, 2, 3, 4].forEach((i) => add("key-press", C["21b"].start + 2.3 + i * 1.05, 0.25)); add("pop", C["21c"].start + 1.6, 0.32); add("impact-bass-1", C["21c"].start + 4.0, 0.3); add("click-soft", C["21c"].start + 6.4, 0.3);
add("riser", C["24"].start - 2.6, 0.3);
const music = fs.existsSync(path.join(FILM, "assets", "music.mp3"));
const hosts = order.map((s, i) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.start}" data-duration="${s.len}" data-track-index="${1 + (i % 2)}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:${i + 1}"></div>`).join("\n");
fs.writeFileSync(path.join(FILM, "index.html"), `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>* { margin: 0; padding: 0; box-sizing: border-box; } html, body { width: 1920px; height: 1080px; overflow: hidden; background: #0A0C10; }</style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
${hosts}
      <div id="watcher" data-composition-id="watcher" data-composition-src="compositions/watcher.html" data-start="0" data-duration="${TOTAL}" data-track-index="7" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:100"></div>
      <audio id="narration" class="clip" src="assets/narration.mp3" data-start="0" data-duration="${TOTAL}" data-track-index="3" data-volume="1"></audio>
${music ? `      <audio id="music" class="clip" src="assets/music.mp3" data-start="0" data-duration="${TOTAL}" data-track-index="4" data-volume="0.2"></audio>\n` : ""}${sfx.map((x, i) => `      <audio id="sfx${i}" class="clip" src="assets/sfx/${x.file}.mp3" data-start="${x.t}" data-duration="${SFXLEN[x.file]}" data-track-index="${5 + (i % 2)}" data-volume="${x.vol}"></audio>`).join("\n")}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log(`${order.length} scenes, ${sfx.length} effects, music ${music ? "yes" : "not yet"}, ${TOTAL}s`);
for (const s of order) console.log(`  ${s.id.padEnd(9)} ${s.start}–${s.end}`);
