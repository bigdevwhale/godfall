"""Replay the audit cases in an isolated Chromium profile. Optionally save comparison shots."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
base = Path(__file__).resolve().parent
steps = json.loads((base/'cases.json').read_text(encoding="utf-8"))
save = '--shots' in sys.argv
out = base/'chromium'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch()
 errors=[]
 problems={}
 for w,h,o in [(392,823,'p'),(823,392,'l'),(360,740,'s'),(740,360,'w'),(320,640,'t'),(640,320,'x'),(600,960,'a'),(768,1024,'i'),(840,1200,'b'),(1200,840,'c'),(960,600,'d')]:
    p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True,reduced_motion="reduce")
    p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto((base.parent/'index.html').as_uri())
    p.wait_for_selector("#launch",state="detached")
    p.locator('[data-a="expedition"]').click()
    p.locator('.welcome-actions [data-a="close"]').click()
    p.evaluate('if(!arena.enabled)arena.toggle();muted=true;document.fonts.ready.then(()=>true)')
    failures=[]
    for i,(name,cmd) in enumerate(steps,1):
      if i==72:p.wait_for_timeout(50)
      p.evaluate('()=>{'+cmd+'}')
      if i==1:p.evaluate('document.fonts.ready.then(()=>true)')
      if i==12:p.wait_for_selector('.arena:not(.waiting)')
      if i in (38,56):p.wait_for_timeout(20)
      d=p.evaluate("""()=>{const doc=document.documentElement;
      const view=enlarged?.open?enlarged:dialog.open?dialog:root;
      const q=sel=>[...view.querySelectorAll(sel)].filter(e=>e.getClientRects().length);
      let bad=[];
      // The top ray of the painted ornament reaches 16% of the card height.
      for(const hero of q('.champ')){
        const card=hero.getBoundingClientRect();
        const stats=hero.querySelector('.stats').getBoundingClientRect();
        const summary=hero.querySelector('.summary').getBoundingClientRect();
        const icons=[...hero.querySelectorAll('.stats .icon')];
        const limit=card.bottom-card.height*.16;
        if(summary.bottom>stats.top+.5 || stats.bottom>limit || icons.some(icon=>icon.getBoundingClientRect().bottom>limit))
          bad.push([hero.dataset.a,'stats overlap',stats.bottom-limit]);
      }
      for(let e of q('button,.choice span,.card>.effect,.key,.hand,.folio,.intents,.board,.mapboard,.top,.combathead,.ability,.read-stats,.hint,.pools,.unit-book,.summary')){
        let r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        let id=e.dataset.a||e.className;
        const el=document.elementFromPoint(x,y);
        if(e.closest(".folio") || e.closest(".prune .offers"))continue;
        if(!dialog.open&&screen==='battle' && e.matches('.intent,.card,.ability,.replace,[data-a=end],.camera,[data-a=undo]') && !e.contains(el))bad.push([id,"blocked",el?.closest("button")?.dataset.a]);
        if(r.bottom>innerHeight+2 || r.left < -2 || r.right>innerWidth+2 || r.y< -2)bad.push([id,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]);
        if(e.scrollHeight-e.clientHeight>5 && e.matches('.effect,.intents,.hint,.summary') || e.scrollWidth-e.clientWidth>6&&e.matches('.intents,.board,.card,.choice,.top,.hand,.folio,.pools,.hint,.ability,.effect,.summary'))bad.push([id,'spill',e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
      }return [doc.scrollWidth-innerWidth,doc.scrollHeight-innerHeight,bad,screen]}""")
      if max(d[:2])>2 or d[2]:failures.append((i,d[:2],d[2][:3]))
      if save and o in 'pl':
        p.wait_for_timeout(65)
        p.screenshot(path=str(out/f'{o}{i:02}.jpg'),quality=88)
    if failures: problems[o]=failures
    print(o,len(failures),str(failures)[:1500],flush=True)
    p.close()
 b.close()
 assert not errors,errors[:4]
 assert not problems, problems
