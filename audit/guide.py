"""Take the guide illustrations directly from gameplay, without a player's save."""
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport=dict(width=823,height=392),device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion="reduce")
 p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
 p.on("pageerror",lambda e: print(e))
 p.goto((base/'index.html').as_uri())
 p.wait_for_selector("#launch",state="detached")
 p.locator('[data-a="expedition"]').click()
 p.locator('.welcome-actions [data-a="close"]').click()
 ev=p.evaluate
 ev("if(!arena.enabled)arena.toggle();muted=true;launch(21,true,{rules:3});handle('read-0');handle('read-0');document.fonts.ready.then(()=>true)")
 p.wait_for_selector('.arena:not(.waiting)')
 def snap(i,selector):
  p.wait_for_timeout(330)
  el=p.locator(selector).first
  el.screenshot(path=str(base/'assets'/f'guide-{i}.png'))
  print(i,el.bounding_box())
 snap(0,'.arena')
 ev("handle('cell-21');handle('cell-22');handle('card-0')")
 print(ev('B.hand.map(i=>cards[i][0])'))
 snap(1,'.hand')
 ev("handle('reset');dossier(foes().find(u=>pred.plans.find(p=>p.id===u.id)?.loss.length)||foes()[0])")
 print(ev("dialog.innerText"))
 snap(2,'#dialog')
 ev("dialog.close();handle('camera')")
 snap(4,'.board')
 ev("foes().forEach(u=>u.hp=0);check();render();handle('read-0');handle('pick-0');handle('pick-0')")
 snap(3,'.mapboard')
 ev("fight('boss');foes().forEach(u=>u.hp=0);check();render();handle('read-0')")
 snap(5,'.offers')
 b.close()
