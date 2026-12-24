"""Exercise the actual illustrated hall and every reference entry in a clean profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
base=Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport=dict(width=392,height=823),is_mobile=True,has_touch=True,reduced_motion="reduce")
 p.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto((Path(sys.argv[1]).resolve() if len(sys.argv)>1 else base/'index.html').as_uri())
 ev=p.evaluate
 ev('muted=true;document.fonts.ready.then(()=>true)')
 def tap(which):
  p.locator('#dialog [data-a="'+which+'"]').first.tap(timeout=3000)
 for w,h in [(392,823),(823,392),(320,640),(640,320),(360,740),(740,360),(840,1200),(1200,840)]:
  p.set_viewport_size(dict(width=w,height=h))
  ev("handle('hall')")
  layout=ev("""async()=>{
    const f=dialog.querySelector('.folio');
    const pictures=[...dialog.querySelectorAll('.hall-link .painting')];
    const ids=await Promise.all(pictures.map(async el=>{
     const style=getComputedStyle(el), image=new Image();
     image.src=style.backgroundImage.slice(5,-2);await image.decode();
     return el.className+style.backgroundPosition;
    }));
    return [new Set(ids).size,f.scrollWidth-f.clientWidth,f.scrollHeight-f.clientHeight]
  }""")
  print(w,h,layout)
  assert layout[0]==8 and layout[1]<=2 and layout[2]<=3
  tap('codex')
  assert ev('!!dialog.querySelector(".codex-tabs")')
  for page,index in [(0,2),(1,3),(2,5),(3,72),(4,26)]:
   if page:tap(f'codex-{page}')
   row=p.locator(f'#dialog [data-a="entry-{index}"]')
   row.scroll_into_view_if_needed()
   top=ev("dialog.querySelector('.folio').scrollTop")
   row.tap()
   assert ev("!!dialog.querySelector('.codex-detail') && dialog.querySelector('.folio').scrollWidth<=dialog.querySelector('.folio').clientWidth+3"),(page,index,w)
   if page==0:tap('close')
   elif page==1:ev("window.godfallBack()")
   elif page==2:p.keyboard.press('Escape')
   else:tap('entries')
   assert ev("codexView.page") == page
   assert abs(ev("dialog.querySelector('.folio').scrollTop")-top)<=2,(w,page,top)
   ev("dialog.querySelector('.folio').scrollTop=0")
  ev("dialog.close()")
 for w,h in [(392,823),(640,320)]:
  p.set_viewport_size(dict(width=w,height=h))
  ev("applyPreferences({text:2});handle('hall')")
  assert ev("dialog.querySelector('.folio').scrollWidth<=dialog.querySelector('.folio').clientWidth+3")
  ev("applyPreferences({text:0});dialog.close()")
 assert ev("""()=>{
   launch(21,true);handle('home');records();
   const before=JSON.stringify([R,save,library]);
   for(const full of [false,true]){
    const prior=library;
    if(full)library={...library,records:{...records(),gods:seq(12),judges:[5,10,11],allies:seq(10),stories:seq(12),secrets:[6,7],wins:1}};
    let total=0;
    for(const page of seq(5)){
     codex(page);
     const size=dialog.querySelectorAll(".codex-link").length;
     for(let i=0;i<size;i++){
       dialog.querySelector('[data-a="entry-'+i+'"]').click();
       const detail=dialog.querySelector(".codex-detail");
       if(!detail||/undefined|NaN/.test(dialog.innerHTML)||!detail.querySelector("p"))throw Error([page,i,"incomplete"]);
       if(page===1 && i>=18 && detail.innerText.includes(monsters[i][0]) && !full)throw Error('spoiler');
       if((page===1&&i>=18||page===0&&i>=7)&&full&& !detail.querySelector(".field-note"))throw Error("locked");
       if(detail.scrollWidth>detail.clientWidth+4||dialog.scrollWidth>dialog.clientWidth+4)throw Error([page,i,"width"]);
       handle("entries");
       total++;
     }
    }
    if(total!==193)throw Error(total);
    library=prior;
   }
   return before===JSON.stringify([R,save,library]);
 }""")
 assert not errors,errors[:4]
 print('8 hall scenes, 193 entries locked and unlocked, back navigation and state OK')
 b.close()
