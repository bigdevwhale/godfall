from pathlib import Path
from playwright.sync_api import sync_playwright
import json
base=Path(__file__).resolve().parent
steps=json.loads((base/"cases.json").read_text(encoding="utf-8"))
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(392,823),(823,392)]:
  p=b.new_page(viewport={"width":w,"height":h},is_mobile=True,has_touch=True,reduced_motion="reduce")
  p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
  errors=[]
  p.on("pageerror",lambda e: errors.append(str(e)))
  p.goto((base.parent/"index.html").as_uri())
  p.wait_for_selector("#launch",state="detached")
  p.locator('[data-a="expedition"]').click()
  p.locator('.welcome-actions [data-a="close"]').click()
  ev=p.evaluate
  def tap(key):
   p.locator('[data-a="'+key+'"]:visible').last.tap(timeout=3000)
  ev("if(!arena.enabled)arena.toggle();muted=true;chosen=0;launch(21)")
  p.wait_for_selector(".arena:not(.waiting)")
  cd=p.context.new_cdp_session(p)
  def touch(kind,pts):
   cd.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(pts)]))
  point=ev("""()=>{let r=$('[data-a="cell-21"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}""")
  before=ev("JSON.stringify(R)")
  touch("Start",[point])
  p.wait_for_timeout(240)
  assert ev('!!$(".lens") && $("#hint").textContent.includes("+2")')
  p.wait_for_timeout(350)
  touch("End",[])
  assert ev('dialog.open && !$(".lens") && JSON.stringify(R)')==before
  tap("close")
  tap("menu")
  tap("log")
  assert ev('dialog.open && dialog.textContent.includes("Ход 1")')
  tap("close")
  tap("deck")
  tap("inventory-1")
  assert ev('dialog.textContent.includes("Свита")')
  tap("close")
  ev("handle('home');save=null;chosen=0;home()")
  for i,(_,cmd) in enumerate(steps,1):
   ev("()=>{"+cmd+"}")
   if i==10:
    touch('Start',[(w/2-40,h/2),(w/2+40,h/2)])
    touch('Move',[(w/2-92,h/2),(w/2+92,h/2)])
    p.wait_for_timeout(140)
    assert ev('new DOMMatrix(getComputedStyle(enlarged.querySelector(".painting")).transform).a>1.5')
    touch("End",[])
   if i==38:
    before=ev("JSON.stringify(R.deck)")
    tap("pick-0")
    assert ev("dialog.open && JSON.stringify(R.deck)")==before
    tap("close")
    tap("pick-0")
    tap("forget-0")
    assert ev("R.deck.length")==len(json.loads(before))-1
   if i in (54,55):
    tap("intent-6")
    assert ev("""$('[data-a="intent-6"]').classList.contains("tracking") && !dialog.open""")
   if i==62:break
  ev("dialog.close();chosen=0;launch(21);hero().hp=1;harm(hero(),3,'Огонь');check();render()")
  assert ev('$(".result").textContent.includes("Огонь")')
  tap("log")
  assert ev("dialog.open")
  assert not errors,errors
  print(w,h,"OK")
  p.close()
 b.close()
