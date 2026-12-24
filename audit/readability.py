"""Check touch navigation and large print, including dialogs outside the campaign."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parent
cases = json.loads((base / "cases.json").read_text(encoding="utf-8"))
extra = [
    "dialog.close();handle('home');handle('hall')",
    "handle('codex-3')", "handle('entry-2')", "handle('today')", "handle('honors')",
    "dialog.close();heroSheet(2,1)", "heroSheet(0,2)", "dialog.close();handle('lesson')",
    "handle('quitlesson');handle('leavelesson');oath=0;chosen=0;launch(21);handle('brief')",
    "inventory(1)", "dialog.close();settings()", "dialog.close();handle('home');handle('memory')",
    "dialog.close();handle('hard')",
    "dialog.close();chosen=2;launch(21);R.mode='friend';R.offer=[4,5,6];render()",
]
cases.extend((cmd, cmd) for cmd in extra)

check = """() => {
    const view = enlarged?.open ? enlarged : dialog.open ? dialog : root;
    const failures = [];
    if (document.documentElement.scrollWidth > innerWidth + 2) failures.push('page width');
    const blocks = '.folio,.option,.choice,.verse,.answers button,.hall-link,.summary,.effect,.hint,.top,footer,.guide,.manual-nav,header,.manual,.entry,.folio button';
    for (const e of view.querySelectorAll(blocks)) {
        if (!e.clientHeight) continue;
        if (e.scrollWidth > e.clientWidth + 4 ||
            (e.matches('.summary,.effect,.hint,.option') && e.scrollHeight > e.clientHeight + 5)) {
            failures.push(e.dataset.a || e.className || e.tagName);
        }
    }
    return failures;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    errors = []
    for w, h in [(320,640), (640,320), (392,823), (823,392), (1366,768)]:
        page = browser.new_page(viewport=dict(width=w, height=h), has_touch=True,
                                is_mobile=w < 1000, reduced_motion="reduce")
        page.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto((base.parent / "index.html").as_uri())
        ev = page.evaluate
        ev("dialog.close(); muted=true; if(!arena.enabled)arena.toggle(); settings(); document.fonts.ready.then(()=>true)")
        for size in (1, 2):
            page.locator('[data-a="pref-5"]').tap()
            assert ev("preferences.text") == size
            assert ev("""() => {
                const e = dialog.querySelector('[data-a="pref-5"]');
                const box = e.getBoundingClientRect(), f = e.closest('.folio').getBoundingClientRect();
                return document.activeElement === e && box.top >= f.top-1 && box.bottom <= f.bottom+1;
            }"""), (w, size)
        ev("dialog.close();applyPreferences({contrast:true})")
        for n, (name, cmd) in enumerate(cases, 1):
            ev("()=>{" + cmd + "}")
            if n == 11 and w == 320:
                page.locator(".jump-answers").tap(timeout=3000)
                assert ev("document.querySelector('.answers button').getBoundingClientRect().bottom <= innerHeight+1")
                assert ev("screen==='story' && document.activeElement.dataset.a==='read-0'")
            if n == 12:
                page.wait_for_selector(".arena:not(.waiting)")
            failures = ev(check)
            assert not failures, (w, h, name, failures)
        page.close()
        print(w, h, len(cases), "passed", flush=True)
    browser.close()
    assert not errors, errors[:4]
