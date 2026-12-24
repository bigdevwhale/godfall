"""Isolated progression, backup and accessibility acceptance tests."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent
with sync_playwright() as pw:
 b=pw.chromium.launch()
 errors=[]
 p=b.new_page(viewport=dict(width=392,height=823),is_mobile=True,has_touch=True,reduced_motion="reduce")
 p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
 p.on("pageerror",lambda e: errors.append(str(e)))
 p.goto((base.parent/'index.html').as_uri())
 ev=p.evaluate
 ev("muted=true")
 for w,h in [(392,823),(740,360),(320,640),(960,600)]:
  p.set_viewport_size(dict(width=w,height=h))
  for i in range(6):
   ev(f"handle('guide-{i}')")
   assert ev("document.querySelector('.manual-nav span').textContent")==f"{i+1} / 6"
   assert ev("getComputedStyle(document.querySelector('.manual-pic .painting')).backgroundImage.includes('guide-')")
   assert ev("!dialog.querySelector('.scroll-more').hidden || dialog.querySelector('.folio').scrollHeight<=dialog.querySelector('.folio').clientHeight+3")
   p.locator('.manual-pic').click()
   assert ev("enlarged.open")
   ev("enlarged.close()")
  ev("dialog.close()")
 p.set_viewport_size(dict(width=392,height=823))
 ev("help()")
 p.locator('.scroll-more').tap(timeout=2500)
 p.wait_for_function("dialog.querySelector('.folio').scrollTop>0")
 ev("dialog.close()")
 print("Guide screenshots, scrolling and zoom OK")
 for w,h in [(392,823),(823,392),(320,640),(640,320)]:
  p.set_viewport_size(dict(width=w,height=h))
  for cmd,count in [('hall',8),('honors',12),('today',3)]:
   ev(f"handle('{cmd}')")
   assert ev("dialog.querySelectorAll('.painting').length")==count
   assert ev("dialog.scrollWidth<=dialog.clientWidth+4 && dialog.querySelector('.folio').scrollWidth<=dialog.querySelector('.folio').clientWidth+4"),(w,h,cmd)
   if cmd!='hall':
    p.locator('.folio .painting').first.tap(timeout=3000)
    assert ev("enlarged.open")
    ev("enlarged.close()")
  ev("dialog.close()")
 ev("handle('today');handle('daygo');handle('read-0');handle('home');handle('today');handle('daygo')")
 assert ev("save.tale.history.length===1 && R.daily===dailySetup().daily")
 ev("handle('home')")
 print("Daily continuation and 12 illustrated achievements OK")
 ev("""()=>{dialog.close();screen="home";render();
 const note=u=>{if(!fieldNote(u)[1])throw Error(u.name)};
 monsters.forEach(([name],type)=>note({foe:true,name,type}));
 companions.forEach(([name],mate)=>note({name,mate}));
 summons.forEach(([name])=>note({name,summon:true}));
 heroes.forEach((h,i)=>{R.h=i;note({hero:true})});
 }""")
 for w,h in [(392,823),(823,392),(320,640),(640,320)]:
  p.set_viewport_size(dict(width=w,height=h))
  ev("""()=>{for(const i of seq(11))for(const tab of seq(3)){
    heroSheet(i,tab);
    const f=dialog.querySelector('.folio');
    if(f.scrollWidth>f.clientWidth+6 || dialog.innerHTML.includes("undefined") || !f.querySelector(".bio-banner .painting") || (tab===1&&!f.querySelector(".miniature")))throw Error("bio "+[i,tab,innerWidth]);
    if(dialog.querySelector("footer").getBoundingClientRect().bottom>innerHeight)throw Error('footer')
  }}""")
 ev("heroSheet(1);handle('bio-2-1')")
 assert ev("""()=>{const rows=[...dialog.querySelectorAll('.deck-list .item')];
   return rows.length===new Set(starterDeck(2)).size && rows.every(row=>{
     const desc=row.querySelector('p');
     return desc.innerText.trim() && desc.offsetHeight>0 && !row.querySelector('details');
   })}""")
 ev("handle('recruit-2')")
 assert ev("chosen===2&&!dialog.open")
 p.set_viewport_size(dict(width=392,height=823))
 ev("launch(21);dossier(hero())")
 for i in range(5):
  ev(f"handle('inspect-{i}')")
  assert ev("!!dialog.querySelector('.field-note p') && !dialog.innerText.includes('undefined')")
 ev("dialog.close();R.mode='relic';R.offer=[15,26,12];render()")
 assert ev("!!root.querySelector('.abyss-art')")
 ev("handle('home');handle('codex-4')")
 assert ev("""async()=>{const imgs=Array.from(dialog.querySelectorAll(".entry"),d=>d.firstElementChild);
 if(imgs.length!==42)return false;
 await Promise.all(imgs.map(el=>{if(el.tagName.toLowerCase()==="svg"){if(!el.firstElementChild.getAttribute("d"))throw Error();return}
 const img=new Image();img.src=getComputedStyle(el).backgroundImage.slice(5,-2);return img.decode()}));return true}""")
 print("Hero profiles, battlefield lore, 42 relic icons OK")
 ev("localStorage.clear()")
 p.reload()
 ev("muted=true")
 for cmd in ['hall','today','memory','honors','codex','codex-1','codex-2','codex-3','codex-4','transfer','settings','pref-5','pref-5','pref-6','pref-7','licence']:
  ev(f"handle('{cmd}')")
  assert ev('dialog.open&&!dialog.innerHTML.includes("undefined")'),cmd
 ev("dialog.close();launch(21,true);while(screen==='story')handle('read-0');handle('cell-21');handle('home')")
 saved=ev('JSON.stringify(backupData())')
 ev("parseBackup(JSON.stringify(backupData()))")
 def finish_lesson(*moves):
  p.wait_for_function("!busy && B.turn===2")
  assert ev("!guidedLesson() && !document.querySelector('.teach')")
  for key in moves:
   p.locator('[data-a="'+key+'"]:visible').last.tap(timeout=3000)
  p.wait_for_function("screen==='reward'")
  for key in ['pick-1','pick-0','travel-28','lessonmove-28']:
   p.locator('[data-a="'+key+'"]:visible').last.tap(timeout=3000)
  assert ev("!lesson && dialog.open && screen==='home'")
 for w,h in [(392,823),(823,392)]:
  p.set_viewport_size(dict(width=w,height=h))
  ev("handle('lesson')")
  for i in range(ev("exercises.length")):
   assert ev("lesson.step")==i
   p.locator('[data-a=card-2].teach' if i==7 else '.teach').first.tap(timeout=3000)
  finish_lesson('cell-30','cell-14')
  ev('dialog.close()')
  assert ev('JSON.stringify(backupData())')==saved
 ev("handle('lesson')")
 for i in [*range(8),10,11,12]:
  assert ev('lesson.step')==i
  p.locator('[data-a=cell-28].teach' if i==7 else '.teach').first.tap(timeout=3000)
  if i==10:assert ev("pred.health[1]===byId(1).hp")
 finish_lesson('card-4','cell-14')
 ev("dialog.close()")
 assert ev("JSON.stringify(backupData())")==saved
 print('Both lesson paths and live save OK')
 ev("handle('continue');handle('end')")
 assert ev("dialog.open&&!busy")
 ev("handle('close');handle('home')")
 with p.expect_download() as downloaded:ev("exportGame()")
 file=downloaded.value.path()
 for bad in ['{','{}',saved.replace('"h":0','"h":99'),saved.replace('"Godfall"','"<img>"')]:
  assert ev("s=>{fileResult({fileStatus:'import',text:s});return !incoming}",bad)
  assert ev("JSON.stringify(backupData())")==saved
 ev("dialog.close();launch(93,true);handle('home')")
 with p.expect_file_chooser() as picker:ev("pickBackup()")
 picker.value.set_files(file)
 p.wait_for_function("!!incoming")
 assert ev("save.seed===93")
 ev("handle('restore')")
 assert ev('JSON.stringify(backupData())')==saved
 p.reload()
 assert ev("save.seed===21 && savedUndo!=null && preferences.guard")
 ev("handle('continue');handle('undo')")
 assert ev("hero().p===19")
 print('Invalid imports, download, restore, reload and undo OK')
 ev("""()=>{
 const check=(v,s)=>{if(!v)throw Error(s)};
 const verify=()=>{persist();parseBackup(JSON.stringify(backupData()))};
 const pages=()=>{let n=0;while(nextPage()){if(++n>6)throw Error('loop');verify();readPage(0)}};
 const win=()=>{foes().forEach(u=>u.hp=0);checkBattle()};
 function checkBattle(){window.check();verify()}
 const day=dailySetup();
 check(JSON.stringify(day)===JSON.stringify(dailySetup()),"daily");
 for(let i=0;i<11;i++){
   start(i,21+i,true,0,{rank:2,daily:day.daily});beginStory();pages();win();pages();choice(0);choice(0);
   for(let act=0;act<3;act++){
     check(R.act===act&&R.map.tiles[18]==="bond","trail "+act);
     travel(18);verify();
     check(["pledge","crossing","shore"].includes(nextPage()?.id),"river");
     readPage(act===1?((i>>1)%2):i%2);pages();
     if(act===1){
       travel(9);verify();
       check(B.kind==="secret" && R.god===(i%2?6:7)&&B.marks.length,"boss");
       resolveRite(foes().find(u=>u.boss));win();pages();
       check(R.team.some(t=>t.i===R.pact.ally),"companion");
     }
     fight("boss");pages();win();pages();choice(0);if(!act)choice(2);pages();
   }
   check(B.kind==="final","final");
   win();pages();verify();
   check(R.tale.history.some(p=>p.id==="otherbank"),"ending");
 }
 check(records().heroes.length===11 && records().secrets.length===2 && records().days.length===1,"unlock");
 check(records().runs===11,"double record");
 screen="home";render();handle("gift-1");dialog.close();launch(123,true);
 check(R.deck.includes(memories[1][3]),"gift");handle("home");handle("today");handle("daygo");
 check(R.daily===day.daily&&R.h===day.h&&!R.memory,"daily rules");
 }""")
 print('All classes, river, secret battles, both endings, daily, records and legacy OK')
 assert not errors,errors[:5]
 b.close()
