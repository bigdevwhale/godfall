"""Capture actual game screens in a clean browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent.parent
out=base/'release'/'screens'/'0.6.0'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(392,823),(823,392)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True,device_scale_factor=3,reduced_motion="reduce")
  p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
  p.goto((base/'index.html').as_uri())
  p.wait_for_selector("#launch",state="detached")
  p.locator('[data-a="expedition"]').click()
  p.locator('.welcome-actions [data-a="close"]').click()
  ev=p.evaluate
  ev("if(!arena.enabled)arena.toggle();document.fonts.ready.then(()=>true)")
  def capture(name):
   p.wait_for_timeout(650)
   p.screenshot(path=str(out/(name+'.png')))
  if w<h:
   capture('heroes')
   ev("handle('hard');handle('trial-1');handle('hard')")
   capture('difficulty')
   ev("dialog.close();handle('oaths')")
   capture('oaths')
   ev("dialog.close();handle('hard');handle('trial-0')")
   for cmd,name in [('hall','hall'),('codex-3','codex'),('entry-2','codex-card'),('today','daily'),('honors','medals'),('help','guide')]:
    ev("handle('"+cmd+"')")
    capture(name)
   ev("dialog.close();heroSheet(0)")
   capture("profile")
   ev("heroSheet(2,1)")
   capture("deck")
   ev("dialog.close();chosen=2;launch(20,true)")
   capture('prologue')
   ev("handle('read-0');handle('read-0')")
   p.wait_for_selector('.arena:not(.waiting)')
   capture('arena')
   ev("dossier(foes()[0])")
   capture("enemy")
   ev("dialog.close()")
   ev("handle('camera')")
   capture('tactics')
  else:
   ev("chosen=1;launch(21,true);handle('read-0');handle('read-0')")
   p.wait_for_selector('.arena:not(.waiting)')
   capture('ambush')
   ev("foes().forEach(u=>u.hp=0);check();render();handle('read-0')")
   capture('reward')
   ev("handle('pick-0');handle('pick-0')")
   capture('map')
   ev("launch(20);fight('fight');render()")
   capture('seals')
   ev("R.judge=10;fight('final');render()")
   capture('judge')
   ev("R.mode='god';R.god=9;render()")
   capture('ice-gifts')
   ev("R.route[R.act]=5;R.mode='map';render()")
   capture('ice-map')
  p.close()
 b.close()
