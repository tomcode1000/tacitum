"""Capture the real product screens for the Tacitum film. Each shot is a 1920x1400 slice
starting just above an anchor, so a scene can move through it. Site shots come from the local
server (same files as the live site), live data from the deployed miner.
Run: python video/capture_shots.py [name ...]"""

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent / "film" / "assets" / "shots"
OUT.mkdir(parents=True, exist_ok=True)
SITE = "http://localhost:8080"
GH = "https://github.com/tomcode1000/tacitum"

# name, url, anchor css (None = top), px above anchor, optional action before the shot
SHOTS = [
    ("landing", f"{SITE}/index.html", None, 0, None),
    ("pool", f"{SITE}/pool.html", None, 0, None),
    ("memo", f"{SITE}/live-run.html", None, 0, None),
    ("docs-tools", f"{SITE}/docs.html", "text=pre_trade_check", 420, None),
    ("depth-bison", f"{SITE}/depth.html", "#try", 180, ("click", "[data-p='8FnX3xo2yYw3EUE6w3nQA4GfXGS9wpK6oj3veJpbFzLo']", "#result table")),
    ("depth-scorch", f"{SITE}/depth.html", "#try", 180, ("click", "[data-p='9mzt81moHM2tCkFzWxETM4ztTnhjzWt4e1iMrZBf29NP']", "#result .chip")),
    ("depth-quality", f"{SITE}/depth.html", "#quality", 60, None),
    ("gh-evidence", f"{GH}/blob/main/EVIDENCE.md", "article", 40, None),
    ("gh-ci", f"{GH}/actions", "main", 0, None),
    ("anjoman-depth", "https://anjoman.ai/dashboard/explore/miners/tacitum-pool-depth", "text=Tacitum Solana Pool Depth", 220, None),
    ("anjoman-adverse", "https://anjoman.ai/dashboard/explore/miners/tacitum-adverse-media", "text=Requests served", 360, None),
    ("etherscan-reg", "https://sepolia.etherscan.io/tx/0xb74e4b4114c77e44b2827e5a2cd1e69b1e309ba28403c7984953c987e29b6f55", None, 0, None),
]
only = set(sys.argv[1:])

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    for name, url, anchor, above, action in SHOTS:
        if only and name not in only:
            continue
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=120000)
            page.wait_for_timeout(3500)  # fonts, live data, reveal animations
            page.add_style_tag(content=".site-head{position:absolute !important} .reveal-up{opacity:1 !important;transform:none !important}")
            if action:
                kind, sel, wait_for = action
                page.click(sel)
                page.wait_for_selector(wait_for, timeout=90000)
                page.wait_for_timeout(800)
            top = 0
            if anchor:
                loc = page.locator(anchor).first
                loc.wait_for(timeout=30000)
                top = max(0, int(loc.evaluate("e => e.getBoundingClientRect().top + window.scrollY")) - above)
            height = page.evaluate("document.documentElement.scrollHeight")
            top = min(top, max(0, height - 1400))
            page.screenshot(path=str(OUT / f"{name}.png"), full_page=True, clip={"x": 0, "y": top, "width": 1920, "height": 1400})
            print(name, "ok top", top)
        except Exception as e:  # keep going; report what failed
            print(name, "FAILED", str(e).splitlines()[0][:140])
    b.close()
