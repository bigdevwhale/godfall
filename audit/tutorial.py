"""Exercise the tutorial with real taps, including recovery, both branches and a live save."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
url = (Path(sys.argv[1]).resolve() if len(sys.argv)>1 and sys.argv[1]!="--shots" else base/"index.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    errors = []
    for w,h in [(392,823),(320,640),(640,320),(823,392),(1366,768)]:
        touch=w<1000
        p=browser.new_page(viewport=dict(width=w,height=h),is_mobile=touch,has_touch=touch,reduced_motion="reduce")
        p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.set_default_timeout(4500)
        ev=p.evaluate
        def choose(key):
            button=p.locator('[data-a="'+key+'"]:visible').last
            button.tap() if touch else button.click()
        def snap(name):
            if w==392 and '--shots' in sys.argv:
                p.wait_for_timeout(350)
                p.screenshot(path=str(base/'docs'/'screenshots'/('lesson-'+name+'.png')))
        def check(where):
            problems=ev("""()=> {
                const f=document.documentElement;
                const view=dialog.open?dialog:root;
                const issues=[];
                if(f.scrollWidth>innerWidth+2||f.scrollHeight>innerHeight+2)
                    issues.push(['page',f.scrollWidth-innerWidth,f.scrollHeight-innerHeight]);
                for(const e of view.querySelectorAll('.hint,.lesson-bar,.lesson-stage,.lesson-deck,.top,.choice,.folio,footer,.teach')){
                    if(!e.clientHeight)continue;
                    if(e.scrollWidth>e.clientWidth+4||(!e.matches('.folio,.cell')&&e.scrollHeight>e.clientHeight+3))
                        issues.push([e.className,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
                }
                return issues;
            }""")
            assert not problems,(w,h,where,problems)
        p.goto(url,timeout=30000)
        p.wait_for_selector('#launch',state='detached')
        choose("expedition")
        snap("welcome")
        choose("close")
        ev("muted=true;chosen=2;launch(21);handle('cell-21');handle('home')")
        choose("expedition")
        saved=ev('JSON.stringify(backupData())')
        choose("lesson")
        if ev('arena.enabled'): p.wait_for_selector('.arena:not(.waiting)')
        check("intro")
        snap("first")
        choose("card-0")
        assert ev("lesson.step===0 && !!$('.lesson-error')")
        p.locator("#hint").click()
        assert ev("dialog.open")
        choose("close")
        choose("cell-21")
        choose("menu")
        assert ev("dialog.open && lesson.step===1")
        choose("close")
        choose("undo")
        assert ev("lesson.step===0 && hero().p===19 && B.mana===3")
        choose("cell-21")
        assert ev("window.godfallBack() && dialog.open")
        choose("leavelesson")
        assert ev("!lesson && chosen===2 && JSON.stringify(backupData())")==saved
        choose("lesson")
        for key in ["cell-21","cell-22","card-0","undo","card-0","cell-22","undo"]:
            choose(key)
        assert ev("lesson.step===3 && selection.card===0 && B.mana===5 && at(22).hp===3")
        for key in ["cell-22","skill","cell-14","undo"]:
            choose(key)
        assert ev("lesson.step===5 && selection.skill && B.will===3 && at(14).hp===5")
        choose("cell-14")
        choose("intent-3")
        check("protect")
        snap("choice")
        if w in (392,640,1366):
            choose("card-0")
            choose("cell-28")
            assert ev("byId(1).shield===6 && lesson.step===9")
        choose("cell-28")
        choose("cell-30")
        assert ev("power(byId(1))===7 && pred.health[1]===10")
        choose("cell-34")
        assert ev("$('#hint').textContent.includes('0 ')")
        choose("end")
        p.wait_for_function("!busy && B.turn===2")
        assert ev("!guidedLesson() && !$('.teach') && B.hand.includes(52)")
        check("free")
        snap("turn")
        choose("cell-30")
        choose("menu")
        check("pause")
        choose("retrylesson")
        assert ev("B.turn===2 && selection.id===0 && !dialog.open")
        if w==823:
            choose("skill")
        elif w==320:
            choose("cell-30")
        else:
            ev("preferences.preview=true")
            choose("card-"+str(ev("B.hand.indexOf(52)")))
        choose("cell-14")
        if ev("preferences.preview"):
            choose("commit-14")
            ev("preferences.preview=false")
        p.wait_for_function("screen==='reward'")
        check("reward")
        choose("skip" if w==320 else "pick-2")
        check("relic")
        snap("relic")
        p.locator(".lesson-deck").click()
        assert ev("dialog.open && !!$('.deck-list') && R.deck.length")== (10 if w==320 else 11)
        choose("close")
        choose("pick-0")
        check("map")
        snap("map")
        choose("travel-10")
        choose("close")
        assert ev("R.map.p===19 && R.map.wake===0 && screen==='map'")
        dest={320:10,392:28,640:18,823:20,1366:28}[w]
        choose("travel-"+str(dest))
        check("route")
        choose("lessonmove-"+str(dest))
        assert ev("dialog.open && !lesson && screen==='home' && dialog.innerText.includes('6%')")
        choose('close')
        assert ev('JSON.stringify(backupData())')==saved
        choose("continue")
        assert ev("hero().p===21 && !!undo && !document.querySelector('.lesson-bar')")
        print(w,h,"OK",flush=True)
        p.close()
    assert not errors,errors[:5]
    browser.close()
