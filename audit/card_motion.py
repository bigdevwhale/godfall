"""Verify card transfers, motion preferences and game state in an isolated Chromium profile."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/"index.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    errors = []
    page = browser.new_page(viewport={"width":392,"height":823},is_mobile=True,has_touch=True)
    page.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    page.on("pageerror",lambda error: errors.append(str(error)))
    ev = page.evaluate
    page.goto(url)
    ev("dialog.close();muted=true;document.fonts.ready")
    for w,h in [(392,823),(823,392),(1440,810)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(80)
        ev("""() => {
          const check=(v,msg)=>{if(!v)throw Error(msg)};
          const count=cls=>document.querySelectorAll(".card-flight."+cls).length;
          const cast=()=>{handle("card-1");handle("cell-22")};
          chosen=0; oath=5; launch(21);
          check(count("dealing")===6,"six-card deal");
          check(!document.querySelector(".card-flight [data-a]"),"non-interactive copies");
          check(document.documentElement.scrollWidth<=innerWidth,"no horizontal scroll");
          if(arena.enabled)handle("camera");
          oath=0; launch(21);
          check(count("dealing")===5,"opening hand");
          B.hand=[52,52,0,1,2]; B.draw=[52]; B.discard=[]; B.mana=10; render();
          const before=JSON.stringify(B);
          const source=document.querySelector('[data-a="card-1"]').getBoundingClientRect();
          cast();
          const flight=document.querySelector(".casting");
          check(flight && count("spent")===1 && B.hand.length===4,"play and discard");
          check(Math.abs(flight.getBoundingClientRect().x-source.x)<2,"correct duplicate slot");
          handle("undo");
          check(JSON.stringify(B)===before && count("returning")===1 && !count("casting"),"reverse play");
          handle("replace"); handle("card-0");
          check(count("exchanging")===1 && count("dealing")===1 && B.hand.at(-1)===52,"exchange");
          B.swaps=1;handle("replace");handle("card-2");
          check(count("shuffling")===3 && count("dealing")===1,"empty draw stack");
          B.hand=[52,1,0]; B.draw=[3,2]; render();
          begin(); render();
          check(count("dealing")===2 && B.hand.join()==="52,1,0,2,3","refill retained cards");
          R.mode="reward"; R.offer=[1,52,0]; R.last="fight";render();
          handle("pick-1");
          check(count("collecting")===1 && R.deck.at(-1)===52,"add to deck");
          R.mode="prune"; render();handle("pick-0",true);
          check(count("forgetting")===1,"remove from deck");
          applyPreferences({reduce:true});launch(21);handle("replace");handle("card-1");
          check(!document.querySelector(".card-flight,.pile-note,.card-flash"),"minimal mode");
          applyPreferences({reduce:false});
          handle("camera"); launch(21);B.hand=[52,52];B.mana=8;render();
          cast();
          check(count("casting")===1,"depth mode");
        }""")
        page.wait_for_timeout(900)
        assert ev("!document.querySelector('.card-flight,.card-flash,.pile-note')"),w
        assert ev("document.querySelector('.hand .card').getBoundingClientRect().width>0"),w
        print(w,"OK")
    page.emulate_media(reduced_motion="reduce")
    assert ev("launch(21);!document.querySelector('.card-flight') && !$('.hand .card').getAnimations().length")
    assert not errors,errors
    browser.close()
