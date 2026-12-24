"""Verify the painted difficulty and oath menus in a separate profile."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport=dict(width=392,height=823),is_mobile=True,has_touch=True,reduced_motion="reduce")
 p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto((Path(sys.argv[1]).resolve() if len(sys.argv)>1 else base/'index.html').as_uri())
 p.wait_for_selector("#launch",state="detached")
 p.locator('[data-a="expedition"]').click()
 p.locator('.welcome-actions [data-a="close"]').click()
 ev=p.evaluate
 ev('muted=true;document.fonts.ready.then(()=>true)')
 def tap(key):
  p.locator('[data-a="'+key+'"]').first.tap(timeout=4000)
 def check(n):
  assert ev("""n=>{
    const f=dialog.querySelector(".folio"), rows=[...f.querySelectorAll(".rule-choice")];
    return rows.length===n && rows.filter(a=>a.ariaPressed==="true").length===1 &&
    f.scrollWidth<=f.clientWidth+4 && rows.every(a=>{
      const pic=a.querySelector(".painting");
      return pic.clientWidth>55 && getComputedStyle(pic).backgroundImage.startsWith("url(") && a.scrollWidth<=a.clientWidth+3
    })
  }""",n)
 for w,h in [(392,823),(823,392),(320,640),(640,320),(360,740),(740,360),(840,1200),(1200,840)]:
  p.set_viewport_size(dict(width=w,height=h))
  for text in [0,2]:
   ev('applyPreferences({text:'+str(text)+'})')
   tap("hard")
   check(4)
   tap("trial-1")
   assert ev("rank===1&&hard&&!dialog.open")
   tap("oaths")
   check(8)
   assert ev("dialog.querySelectorAll('.rule-choice:disabled').length===5")
   tap("oath-0")
   assert ev("!dialog.open&&oath===0")
  print(w,h,"OK")
 ev("applyPreferences({text:0});unlocked=[0,1,2,3,4]")
 for i in range(8):
  tap('oaths')
  check(8)
  tap(f'oath-{i}')
  assert ev('oath')==i
 for i in range(4):
  tap('hard')
  tap(f'trial-{i}')
  assert ev('rank')==i and ev('hard')==bool(i)
 ev("handle('hard');handle('trial-1');handle('oaths');handle('oath-0');launch(21,true);handle('read-0');handle('read-0');inventory(1)")
 assert ev("R.rank===1&&R.hard&&R.oath===0&&dialog.querySelectorAll('.rule-picture .painting').length===2")
 for i in range(2):
  p.locator('.rule-picture').nth(i).tap()
  assert ev("enlarged.open")
  ev("enlarged.close()")
 ev("dialog.close();handle('home');handle('today')")
 assert ev("dialog.querySelectorAll('.rule-picture .painting').length===2")
 assert not errors,errors[:4]
 print("All 12 choices, unlocks, large font, run summary and zoom OK")
 b.close()
