"""Play the new-player flow, forecasts and mastery in a disposable browser profile."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/"index.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":411,"height":890}, is_mobile=True, has_touch=True)
    page.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    ev = page.evaluate
    def tap(key):
        page.locator('[data-a="'+key+'"]:visible').last.tap(timeout=3000)
    page.goto(url)
    page.wait_for_selector("#launch",state="detached")
    page.locator('[data-a="expedition"]').click()
    page.wait_for_selector(".welcome-actions [data-a=lesson]:visible")
    for w,h in [(411,890),(320,640),(640,320),(823,392)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert ev("""dialog.open && [...dialog.querySelectorAll('.welcome-actions button')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth && b.clientWidth>=b.scrollWidth-1;
        })"""), (w,h)
    tap("lesson")
    assert ev("lesson.step===0 && !dialog.open")
    tap("quitlesson")
    assert ev("dialog.open && lesson.step===0")
    tap("leavelesson")
    assert ev("!lesson && screen==='home'")
    page.reload()
    assert ev("preferences.welcomed && !dialog.open && !save")
    ev("muted=true;launch(21);R.relics=[41];B.hand=[52];byId(2).root=true;render()")
    tap("card-0")
    assert ev("!!document.querySelector('.combo-star')")
    before=ev("JSON.stringify([R,undo,effects])")
    for _ in range(2):
        assert ev("document.querySelector('[data-a=cell-22] .after-hit').textContent")== "→1"
        tap("camera")
        if ev("arena.enabled"):
            page.wait_for_selector(".arena:not(.waiting)")
    assert ev("JSON.stringify([R,undo,effects])")==before
    tap("cell-22")
    assert ev("byId(2).hp===1 && !!B.combo")
    tap("undo")
    tap("cell-21")
    assert ev("!!document.querySelector('[data-a=cell-22] .after-hit.linked') && !B.linkUsed")
    hp=ev("document.querySelector('[data-a=cell-22] .after-hit').textContent")
    tap("cell-22")
    assert ev("B.linkUsed && B.link.includes(classLinks[0][0])")
    assert hp=="→"+str(ev("byId(2).hp"))
    tap("speed")
    tap("speed")
    assert ev("enemySpeed()===4")
    page.reload()
    tap("continue")
    assert ev("enemySpeed()===4 && !!undo")
    phase=ev("JSON.stringify(R)")
    outcomes=[]
    for depth in [False,True]:
        for rate in range(3):
            ev("""([data,depth,rate])=>{
              R=JSON.parse(data);B=R.b;preferences.speed=rate;
              if(arena.enabled!==depth)arena.toggle();
              render();
            }""",[phase,depth,rate])
            if depth:
                page.wait_for_selector(".arena:not(.waiting)")
            tap("end")
            page.wait_for_function("!busy")
            outcomes.append(ev("JSON.stringify(R)"))
    assert len(set(outcomes))==1
    ev("""()=>{chosen=7;launch(21,true);while(screen==='story')handle('read-0');
        R.wins=3;hero().hp=0;check();render();while(screen==='story')handle('read-0')}""")
    tap("memory")
    tap("mastery-7-memory")
    assert ev("masteryEnabled(7) && parseBackup(JSON.stringify(backupData())).library.training.includes(7)")
    tap("close")
    tap("repeat")
    assert ev("!R.mastered && R.deck.includes(0)")
    page.reload()
    ev("chosen=7;launch(42)")
    assert ev("R.mastered && R.deck.includes(4) && !R.deck.includes(0)")
    ev("handle('home');heroSheet(7,1)")
    tap("mastery-7-bio")
    assert ev("!masteryEnabled(7) && save.mastered")
    assert not errors,errors
    print("Welcome, touch forecasts, undo, two cameras, three speeds, mastery, backup and replay OK")
    browser.close()
