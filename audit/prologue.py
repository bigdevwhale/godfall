"""Play the world opening on first launch, then the story pages it leads to, in several window sizes."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / "index.html").as_uri()
shots = root / "audit" / "shots"
shots.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for w, h in [(392, 823), (320, 640), (823, 392), (1366, 768), (412, 915)]:
        page = browser.new_page(viewport=dict(width=w, height=h), is_mobile=w < 1000, has_touch=w < 1000, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        ev = page.evaluate
        page.goto(url)
        page.wait_for_selector("dialog.prologue[open] .primary:visible")
        for i in range(4):
            page.wait_for_function("!document.querySelector('#launch')?.matches(':not(.reveal)')")
            page.wait_for_timeout(300)
            assert ev("""(()=>{const d=document.querySelector('dialog.prologue');
              const r=d.querySelector('.row').getBoundingClientRect(), t=d.querySelector('.prologue-text');
              return getComputedStyle(d.querySelector('.prologue-art')).backgroundImage.includes('url(') &&
                r.bottom<=innerHeight && r.top>=0 && t.scrollWidth<=t.clientWidth+1})()"""), (w, h, i)
            page.screenshot(path=str(shots / f"prologue-{w}x{h}-{i}.png"))
            page.locator("dialog.prologue .primary:visible").tap() if w < 1000 else page.locator("dialog.prologue .primary:visible").click()
        page.wait_for_timeout(300)
        assert ev("!document.querySelector('dialog.prologue').open && localStorage.getItem('godfall-prologue')==='seen'")
        assert ev("!dialog.open && root.querySelectorAll('.mode-card').length===2")
        page.locator('[data-a="expedition"]').click()
        assert ev("dialog.open && !!dialog.querySelector('.welcome-actions')"), "expedition tutorial"
        page.reload()
        page.wait_for_timeout(1500)
        assert ev("!document.querySelector('dialog.prologue')?.open"), "the opening plays once"
        # Replay from the settings and skip.
        ev("dialog.open&&dialog.close();handle('settings')")
        page.locator('[data-a="prologue-0"]:visible').click()
        assert ev("document.querySelector('dialog.prologue').open && !dialog.open")
        page.locator('[data-a="prologue-end"]:visible').click()
        assert ev("!document.querySelector('dialog.prologue').open && !dialog.open")
        # The ambush page keeps its painting on every screen.
        ev("muted=true;launch(7,true);handle('read-0')")
        page.wait_for_timeout(400)
        assert ev("nextPage().id==='dawn'")
        if h > 780:
            assert ev("document.querySelector('.chapter-dawn .illustration').getBoundingClientRect().height>40"), (w, h)
        page.screenshot(path=str(shots / f"dawn-{w}x{h}.png"), full_page=True)
        assert not errors, errors
        page.close()
    browser.close()
print("Prologue checks passed.")
