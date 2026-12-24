"""Cold launch, orientation change, skip and return in a disposable profile."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/"index.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    errors = []
    page = browser.new_page(viewport=dict(width=392,height=823), is_mobile=True, has_touch=True)
    page.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url,wait_until="commit")
    ev = page.evaluate
    page.wait_for_function("document.querySelector('#launch img')?.naturalWidth > 0")
    assert not page.locator(".welcome").is_visible()
    if "--shots" in sys.argv:
        page.screenshot(path="docs/screenshots/splash.png")
    page.wait_for_selector("#launch",state="detached")
    page.locator('[data-a="expedition"]').click()
    page.wait_for_selector(".welcome:visible")
    page.locator(".welcome-actions .secondary").tap()
    assert ev("!dialog.open")
    page.wait_for_selector("#launch",state="detached",timeout=3500)
    page.set_viewport_size(dict(width=823,height=392))
    page.emulate_media(reduced_motion="reduce")
    page.reload(wait_until="commit")
    page.wait_for_function("document.querySelector('#launch img')?.naturalWidth > 1800")
    if "--shots" in sys.argv:
        page.screenshot(path="docs/screenshots/splash-wide.png")
    page.set_viewport_size(dict(width=392,height=823))
    page.wait_for_function("document.querySelector('#launch img')?.naturalWidth === 1536 && document.querySelector('.home')")
    page.touchscreen.tap(185,385)
    assert ev("!document.getElementById('launch') && !dialog.open && screen==='home'")
    assert not errors, errors
    browser.close()
    print("Splash, welcome, rotation, reduced motion and skip OK")
