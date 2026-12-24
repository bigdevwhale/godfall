"""Exercise 0.4 additions on touch screens and through the save codec."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
base = Path(__file__).resolve().parent.parent
url = (Path(sys.argv[1]).resolve() if len(sys.argv)>1 else base/"index.html").as_uri()
with sync_playwright() as pw:
    b=pw.chromium.launch()
    errors=[]
    p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True,reduced_motion="reduce")
    p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto(url)
    p.wait_for_selector("#launch",state="detached")
    p.locator('[data-a="expedition"]').click()
    p.locator('.welcome-actions [data-a="close"]').tap()
    ev=p.evaluate
    ev("muted=true;document.fonts.ready")
    assert ev("!arena.enabled")
    def tap(key):
        p.locator('[data-a="'+key+'"]:visible').last.tap(timeout=3000)
    ev("launch(21);B.hand=[52,0];render()")
    before=ev("JSON.stringify(R)")
    tap("card-0");tap("cell-22")
    assert ev("B.hand.length===1 && undo.b.hand.length===2")
    p.reload()
    tap("continue");tap("undo")
    assert ev("JSON.stringify(R)") == before
    ev("launch(20);fight('fight');render()")
    assert ev("B.mission.kind==='seal'&&document.querySelectorAll('.quest-mark').length===2")
    tap("mission")
    assert ev("dialog.open&&dialog.innerText.includes(missions.seal[1])")
    tap("close")
    ev("B.hand=[55,55];render()")
    tap("card-0")
    tap("cell-"+str(ev("B.mission.points[0]")))
    assert ev("B.mission.progress===1 && parseBackup(JSON.stringify(backupData())).run.b.mission.progress===1")
    p.reload()
    tap("continue")
    assert ev("B.mission.progress===1")
    tap("card-0")
    tap("cell-"+str(ev("B.mission.points[0]")))
    assert ev("screen==='reward'&&R.lastMission==='seal'")
    ev("""()=>{handle('home');records().schools=seq(9);handle('memory');handle('school-4');dialog.close();launch(55);
        if(R.school!==4||pace()!==0)throw Error('Missing school');
        handle('home');handle('today');handle('daygo');
        if(R.school!==0)throw Error('Daily school');
        launch(21,true,{rules:3});handle('read-0');handle('read-0');
        parseBackup(JSON.stringify(backupData()));
    }""")
    p.reload()
    tap("continue")
    assert ev("R.rules===3 && !R.judge && B.kind==='ambush'")
    for w,h in [(320,640),(392,823),(640,320),(823,392),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        ev("""()=>{const check=msg=>{
            if(root.innerHTML.includes("undefined")||document.documentElement.scrollWidth>innerWidth+2)throw Error(msg);
            for(const e of root.querySelectorAll('.top,.mission-link,.hand,.hint,.choice,.choice span')){
              if(e.scrollWidth>e.clientWidth+6 && e.clientWidth)throw Error([msg,e.className,'width']);
              if(e.matches('.mission-link,.hint') && e.scrollHeight>e.clientHeight+5)throw Error([msg,e.className,'height']);
            }
          };
          for(const h of seq(11)){
            chosen=h;launch(4+h,true);
            readPage(0);readPage(0);
            R.mode='map';R.act=1;render();check('story'+h);
            handle('read-0');check('map'+h);
            fight('fight');render();check('mission'+h);
          }
          for(const god of [8,9,10,11]){
            launch(21);
            R.route[0]=god===8?4:5;
            if(god>9)R.judge=god;
            fight(god>9?'final':'boss');render();check('boss'+god);
            if(god<10){
              R.mode='god';render();check('gift'+god);
            }
          }
          R.relics=[35,36,37,38];R.mode='reward';R.offer=[4,12,71];render();check('combos');
        }""")
    ev("launch(21);handle('camera')")
    p.wait_for_selector(".arena:not(.waiting)")
    for g in [8,9,10,11]:
        ev(f"R.route[0]={4 if g==8 else 5};R.judge={g if g>9 else 5};fight('{'final' if g>9 else 'boss'}');render()")
        p.wait_for_timeout(120)
        assert ev("document.querySelectorAll('.arena .cell').length===54")
    assert not errors,errors[:3]
    b.close()
    print("0.4 touch, undo, mission save, legacy run, schools, bosses and viewport checks OK")
