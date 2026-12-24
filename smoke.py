from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
base = Path(__file__).parent.resolve()
test = (base/'test.cjs').read_text(encoding="utf-8")
bot = test[test.index("function tactic("):test.index('let stats')]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":1366,"height":768})
    page.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    errors=[]
    page.on('pageerror',lambda e: (errors.append(str(e)),print(ascii(e.stack))))
    page.goto((Path(sys.argv[1]).resolve() if len(sys.argv)>1 else base/'index.html').as_uri())
    def click(a):
        page.locator('[data-a="'+a+'"]').first.click(timeout=2500)
    ev=page.evaluate
    page.wait_for_selector("#launch",state="detached")
    page.locator('[data-a="expedition"]').click()
    page.locator('.welcome-actions [data-a="close"]').click()
    ev("Date.now=()=>21")
    assert ev("getComputedStyle(document.querySelector('h1')).backgroundImage.startsWith('url(')")
    click('oaths')
    click('oath-2')
    click('help')
    click('close')
    click('hero-1')
    click('new')
    click('read-0')
    assert ev("""nextPage().id==="dawn" &&
        document.querySelector(".travel-companion").textContent.includes(companions[R.team[0].i][0]) &&
        [...document.querySelectorAll(".guards span")].map(n=>n.textContent).join()===foes().map(u=>u.name).join()""")
    click('read-0')
    click('brief')
    assert ev("dialog.open && dialog.innerText.includes(companions[R.team[0].i][0])")
    click('close')
    page.wait_for_selector(".arena:not(.waiting) canvas")
    assert ev("arena.enabled && document.querySelectorAll('.arena button[style]').length===54")
    assert ev("""Object.entries(frames).every(([name,boxes])=>{
       const sheet=document.getElementById(name)
       return boxes.length===(name==="offerings"?2:16)&&boxes.every(([x,y,w,h])=>x>=0&&y>=0&&w>0&&h>0&&
           x+w<=sheet.naturalWidth&&y+h<=sheet.naturalHeight)
    })""")
    assert ev("""['.left','.right','.primary','.card'].every(sel=>{
        const f=document.querySelector(sel+' > .frame');
        return f && f.children.length===(sel==='.primary'?3:9) &&
          getComputedStyle(f.firstChild).backgroundImage.startsWith('url(')
    })""")
    ev("document.fonts.ready")
    assert ev("""['.vital','.ability','.log','.replace','.undo'].every(sel=>{
        const f=document.querySelector(sel+' > .vestment');
        return f && f.children.length===3 &&
          getComputedStyle(f.firstChild).backgroundImage.startsWith('url(')
    })""")
    assert ev("""()=>{
        const u=hero(), current=u.hp;
        try {
            u.hp=Math.floor(u.max/2);
            const tmp=document.createElement("div");
            tmp.innerHTML=unitPanel(u, heroes[R.h], ability(u));
            return +tmp.querySelector(".vital").getAttribute("aria-valuenow")===u.hp &&
                tmp.querySelector(".missing").style.left==="50%";
        } finally {u.hp=current}
    }""")
    # Switching units must not move the skill. Status indicators and
    # secondary actions must remain distinct from the main turn action.
    skill = page.locator('.ability').bounding_box()
    click('cell-28')
    assert page.locator('.ability').bounding_box()==skill
    click('cell-19')
    assert ev("$('.actions').querySelectorAll('span').length===2 && !$('.actions button')")
    assert ev("$('.combathead [data-a=undo]').disabled && $('.finish .primary')!==null")
    click('help')
    # The illustrated guide has separate chapters. Check both a desktop
    # chapter that fits and a phone chapter that needs to scroll.
    assert ev("dialog.querySelectorAll('.manual-tabs button').length===6 && !!dialog.querySelector('.manual-pic')")
    page.set_viewport_size({"width":390,"height":670})
    page.locator('.scroll-more').wait_for(state="visible")
    assert ev("""()=>{
        const f=dialog.querySelector('.folio'),btn=dialog.querySelector('button.close');
        const y=btn.getBoundingClientRect().top;
        if(btn.querySelector('.attackMedal').clientWidth>btn.clientWidth*1.25) return false;
        f.scrollTop=f.scrollHeight;
        return f.scrollTop>0 && btn.getBoundingClientRect().top===y &&
          f.getBoundingClientRect().bottom<dialog.getBoundingClientRect().bottom-12
    }""")
    click('close')
    page.set_viewport_size({"width":1366,"height":768})
    ev("document.fonts.ready")
    assert ev("Array.from(document.fonts).every(f=>f.status==='loaded')")
    assert ev("new Set(cards.map((_,i)=>miniature(i))).size===cards.length")
    def check_card_art():
        assert ev("""[...document.querySelectorAll('.miniature')].filter(el=>el.offsetWidth).every(el=>{
          const art=el.querySelector('.print'), box=el.getBoundingClientRect(), image=art.getBoundingClientRect();
          return getComputedStyle(art).backgroundImage.startsWith('url(') &&
              Math.abs(image.width/image.height-parseFloat(el.style.getPropertyValue('--ratio')))<0.002 &&
              image.width+0.1>=box.width && image.height+0.1>=box.height
        })""")
    page.locator(".card").first.hover()
    page.locator(".enlarged").first.wait_for(state="visible")
    check_card_art()
    assert ev("!!document.querySelector('.card .effect .amount .icon')")
    page.locator(".intent").first.hover()
    assert ev("!!document.querySelector('.tracking')&&!!document.querySelector('.cell.focus')")
    page.set_viewport_size({"width":390,"height":844})
    check_card_art()
    click("details")
    assert ev("dialog.open")
    click("close")
    assert ev("document.body.scrollWidth <= innerWidth && $('.hand').scrollWidth <= $('.hand').clientWidth")
    click("replace")
    assert ev("selection.swap && !Object.keys(options).length")
    click("card-0")
    assert ev("!B.swaps && !selection.swap && B.hand.length===5")
    page.set_viewport_size({"width":1366,"height":768})
    click('camera')
    assert page.locator('.board .unit').count()==5
    assert ev("""[...document.querySelectorAll('.board .slab')].length===54 &&
        [...document.querySelectorAll('.board .slab,.board .unit b i')].every(e=>
           getComputedStyle(e).backgroundImage.startsWith('url('))""")
    page.locator('[data-a="cell-21"]').hover()
    assert ev("document.querySelectorAll('.route').length===2")
    assert ev("""()=>{
        handle('cell-21');
        const hero=$('[data-piece="0"]');
        return hero.classList.contains('moving') && hero.getAnimations().length>0;
    }""")
    click('undo')
    click('camera')
    click('cell-21')
    click('undo')
    assert ev('hero().p')==19
    click('skill')
    click('cell-30')
    assert ev('at(30).summon')
    click('deck')
    check_card_art()
    click('close')
    click('end')
    page.wait_for_function('!busy')
    state=ev('JSON.stringify(R)')
    page.reload()
    click("continue")
    assert ev('JSON.stringify(R)')==state
    click("menu")
    click("home")
    click("expedition")
    click("oaths")
    click("oath-0")
    click("hero-2")
    click("new")
    ev("Date.now=()=>20")
    click("confirm")
    print("reload and skill checks passed")
    ev("window.setTimeout=(f,t)=>queueMicrotask(f);muted=true;")
    ev("window.bot = "+bot+";")
    for seed in range(20,25):
        if seed!=20:
            ev(f"Date.now=()=>{seed}")
            click("home")
            click("expedition")
            click("new")
        result=ev("""async ()=>{
        function click(id){
          let b=document.querySelector('[data-a="'+id+'"]');
          if(!b||b.disabled)throw Error('Missing button '+id+' / '+R.mode);
          b.click()
        }
        let count=0;
        for(let i=0;i<800;i++){
          while(busy)await Promise.resolve();
          if(screen==="story"){click("read-0");continue}
          if(R.mode==="won"||R.mode==="lost")return [R.mode,R.wins,count]
          if(R.mode==="battle"){
            let m=bot();
            if(m){
             let [s,p]=m;
             if(s.card!=null)click("card-"+s.card);
             else{
               if(selection.id!==s.id)click("cell-"+byId(s.id).p);
               if(s.skill)click("skill")
             }
             click("cell-"+p);count++
            }else{
             click("end");while(busy)await Promise.resolve()
            }
          }else if(R.mode==="map"){
            if(!$('.world aside .frame') || $('.world').textContent.includes('panelFrame')) throw Error('Map UI');
            let p=R.map.p;click("travel-"+(y(p)>2?p-9:p+1))
          }else click(R.mode==="reward"?"skip":"pick-"+(R.mode==="event"?2:R.mode==="god"?1:0))
        }
        throw Error('Run stalled')
        }""")
        print(seed,result)
        if result[0]=="won":break
    assert result[0]=="won"
    assert ev("unlocked.length")>=1
    # Resolve each real card once. The effect planner must have a drawable
    # sequence, and must leave the run unchanged, even for lethal hits.
    assert ev("""async()=>{
        const realPlan=spellFX.plan;
        let count=0;
        try{
          spellFX.plan=(e)=>{
             const state=JSON.stringify(R);
             const layers=realPlan(e);
             if(!layers.length||JSON.stringify(R)!==state||
                !layers.every(a=>cells.includes(a.pos)&&a.frame>=0&&a.frame<16&&a.life>0)){
                  throw Error("Bad spell animation "+e.card);
             }
             ++count;
             return layers;
          };
          for(let i=0;i<cards.length;i++){
             chosen=i===13||i===19?1:0;
             launch(445);
             B.hand=[i];B.mana=15;
             handle("card-0");
             const t=Object.keys(options)[0];
             if(t==null)throw Error("No target "+i);
             handle("cell-"+t);
             while(busy)await Promise.resolve();
          }
          return count===cards.length;
        }finally{spellFX.plan=realPlan;}
    }""")
    print("All card animations passed.")
    page.set_viewport_size({"width":1440,"height":810})
    page.mouse.move(2,2)
    assert ev("""()=>{
        chosen=0;launch(21);handle("cell-21");
        const bounds=()=>$('.ability').getBoundingClientRect();
        const y=bounds().y;
        handle("cell-28");
        if(bounds().y!==y)return false;
        handle("cell-21");
        handle("card-3");
        const tile=Object.keys(options)[0];
        const from=$('.card').getBoundingClientRect().left;
        handle("cell-"+tile);
        return B.hand.length===4 && $('.card').getAnimations().length>0 &&
            Math.abs($('.card').getBoundingClientRect().left-from)<1;
    }""")
    page.emulate_media(reduced_motion="reduce")
    assert ev("""()=>{
        launch(21);handle('replace');handle('card-0');
        return !$('.card').getAnimations().length
    }""")
    page.emulate_media(reduced_motion="no-preference")
    page.evaluate("launch(21);handle('camera')")
    assert ev("""()=>{
        B.hand=[52];handle('card-0');handle('cell-22');
        return !!$('.board .flat-effects') && !!$('.board .unit.enemy .hp')
    }""")
    print("Interface checks passed.")
    assert not errors,errors[:5]
    print("All checks passed.")
    browser.close()
