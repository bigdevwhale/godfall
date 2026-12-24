"""Mobile smoke test for the tactical card mode. Pass Godfall.html to test the offline build."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":393,"height":851}, has_touch=True, is_mobile=True)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`);
      localStorage.setItem("godfall-prefs",'{"welcomed":true}');""")
    page.goto((root / (sys.argv[1] if len(sys.argv)>1 else 'index.html')).as_uri(),timeout=90000)
    ev = page.evaluate

    def button(key):
        return page.locator('[data-a="fd-'+key+'"]').first

    def tap(key):
        button(key).tap()

    def enter():
        page.wait_for_selector("#launch",state="detached",timeout=30000)
        page.locator('[data-a="fieldccg"]').tap()

    enter()
    tap('hero-1')
    tap('hero-0')
    tap('enter')
    assert not page.locator('[data-a="fd-deck"],[data-a="fd-level"],.fd-acts').count()
    ev("handle('fd-deck')")
    tap('remove-0')
    tap('suit-1')
    assert ev("[...document.querySelectorAll('[data-a^=fd-add-]')].every(e=>fieldDuel.cards[+e.dataset.a.split('-')[2]].suit===0)")
    tap('suit-0')
    tap('add-111')
    tap('back')
    tap('start')
    tap('cell-28')
    tap('cell-20')
    tap('hint')
    assert ev('library.field.battle.units[0].p') == 20
    tap('undo')
    assert ev('library.field.battle.units[0].p') == 28
    ev("library.field.battle.sides[0].hand=[135,112,126,9,10]; fieldMode.render()")
    tap('card-0')
    tap('cell-28')
    tap('cell-20')
    tap('hint')
    assert ev('library.field.battle.units[0].p') == 20
    tap('speed')
    tap('speed')
    tap('end')
    page.wait_for_function("!fieldMode.busy && library.field.battle.turn===2")
    assert ev("fieldDuel.valid(library.field)")
    page.reload(timeout=90000)
    enter()
    assert ev('library.field.battle.turn')==2
    tap('menu')
    tap('abandon')
    tap('confirm')
    # A victory shows the story, the unlocked card and the choice of a reward one after another.
    for n in (0,1):
        ev("""n=>{const s=library.field;s.battle=null;s.cleared=n;
          if(!fieldDuel.start(s,n))throw Error('start');s.battle.result='win';fieldMode.open()}""",n)
        assert not page.locator('.fd-card').count()
        if n==1:
            assert button('next').is_disabled()
            tap('choice-1')
        tap('next')
        assert page.locator('.fd-prize .fd-card').count()==1
        tap('next')
        assert button('claim').is_disabled()
        assert ev("new Set([...document.querySelectorAll('.fd-offer .fd-card')].map(e=>e.offsetWidth+'x'+e.offsetHeight)).size")==1
        page.locator('.fd-offer .fd-pick').nth(1).tap()
        tap('claim')
        assert ev('library.field.cleared')==n+1
    assert ev('library.field.choices[1]')==1
    ev("library.field.cleared=32; fieldDuel.upgrade(library.field); fieldMode.render()")
    tap('talents')
    tap('train-0')
    assert ev('library.field.talents[0][0]')==0
    tap('back')
    tap('extra')
    tap('trial-6')
    tap('camera')
    page.wait_for_timeout(1200)
    assert page.locator(".arena canvas").is_visible()
    for n in range(32):
        ev("""n=>{const s=library.field;fieldDuel.retreat(s);
          if(!fieldDuel.start(s,n))throw Error('start '+n);fieldMode.render()}""",n)
        assert page.locator('.fd-combat .cell').count()==54
        page.wait_for_timeout(65)
        assert not errors, (n,errors[:3])
    tap('end')
    page.wait_for_function("!fieldMode.busy")
    assert not errors,errors[:3]
    print('Mobile deck, undo, teleport, saves, speed, talents, endless, 32 boards in 3D passed.')
    browser.close()
