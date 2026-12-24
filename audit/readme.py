"""Capture the README gallery from the actual game in a fresh Chromium profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / "docs" / "screenshots"
out.mkdir(exist_ok=True, parents=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 392, "height": 823}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto((root / "index.html").as_uri())
    page.wait_for_selector("#launch",state="detached")
    page.locator('[data-a="expedition"]').click()
    page.locator(".welcome-actions .secondary").tap()
    ev = page.evaluate
    ev("muted=true;document.fonts.ready.then(()=>true)")

    def capture(name):
        page.wait_for_timeout(650)
        page.screenshot(path=str(out / (name + ".png")))

    capture("0-heroes")
    ev("chosen=1;launch(21,true)")
    capture("1-confession")
    ev("handle('read-0');handle('read-0')")
    capture("2-ambush")
    ev("newMap();R.route[0]=5;R.map.seen=cells.slice();render()")
    capture("3-map")
    ev("handle('hall')")
    capture("4-hall")
    page.set_viewport_size({"width": 1060, "height": 556})
    ev("dialog.close();if(!arena.enabled)arena.toggle();chosen=2;launch(20);R.judge=10;fight('final');render()")
    page.wait_for_selector(".arena:not(.waiting)")
    capture("5-judge")
    assert not errors, errors
    browser.close()
