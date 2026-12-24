"""Exercise chapter art, save migration boundaries, archive and preview in Chromium."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

base = Path(__file__).parent.resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":393,"height":823},has_touch=True,is_mobile=True)
    page.add_init_script("for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`)")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((Path(sys.argv[1]).resolve() if len(sys.argv)>1 else base/"index.html").as_uri())
    page.wait_for_selector("#launch",state="detached")
    page.locator('[data-a="expedition"]').click()
    page.locator('.welcome-actions [data-a="close"]').click()
    ev = page.evaluate
    assert ev("""async()=>{
      const images = await Promise.all([...seq(11),...artNames].map(async sheet=>{
        const el=document.createElement('span');
        el.className='painting plate-'+sheet;
        document.body.append(el);
        let image=new Image();
        image.src=getComputedStyle(el).backgroundImage.slice(5,-2);
        await image.decode();
        el.remove();
        return image.naturalWidth===image.naturalHeight && image.naturalWidth>=1024;
      }));
      return images.length===19 && images.every(Boolean);
    }""")
    assert ev("""()=>{
      const cases=seq(36).map(()=>storyRoll(freshWorld()).caseId);
      return [0,12,24].every(i=>new Set(cases.slice(i,i+12)).size===12 &&
        (!i || cases[i]!==cases[i-1]));
    }""")
    ev("""()=>{
      muted=true;
      for(let h of seq(11)) for(let branch of [0,1,2]){
        chosen=h;
        launch(200+h,true);
        const assertScene = (id,art) => {
          if(nextPage()?.id!==id || document.querySelector('.illustration')?.dataset.a!=='zoom-'+art ||
             document.body.innerText.includes("undefined")) throw Error([id,art,h,branch]);
        };
        assertScene("origin",h+"-0");
        handle("read-0");
        assertScene("dawn","world-0");
        handle("read-0");
        if(branch===2){
          hero().hp=0;
          check();
          render();
          assertScene("loss",h+"-3");
        }else{
          foes().forEach(u=>u.hp=0);
          check();render();
          handle("read-"+branch);
          if(!document.querySelector(".victory-art"))throw Error("Victory art missing");
          R.mode="god";R.god=0;R.vanquished=[0];render();
          assertScene("promise",h+"-1");handle("read-"+branch);
          R.vanquished.push(1);render();assertScene("echo",h+"-2");handle("read-0");
          R.vanquished.push(2);render();assertScene("trial",R.judge>=10?"horizons-"+(R.judge-6):"world-1");handle("read-"+branch);
          R.mode="won";render();assertScene("verdict","world-"+(branch+4));handle("read-0");
          assertScene("coda",h+"-"+(branch+4));
        }
        handle('read-0');
        if(save || !document.querySelector('.result')) throw Error("Incomplete ending");
      }
    }""")
    page.reload()
    ev("handle('archive')")
    assert ev("library.runs.length===24 && document.querySelectorAll('.chapter-link').length===24")
    def click(cmd):
        page.locator('button[data-a="'+cmd+'"]:visible').first.click(timeout=4000)
    click("book-0")
    click("chapter-0")
    page.locator("dialog[open] .illustration").click()
    assert ev("enlarged.open")
    click("unzoom")
    assert ev("!enlarged.open && dialog.open")
    click("contents")
    click("replay")
    assert ev("R.h===10 && nextPage().id==='origin' && R.seed===210")
    click("read-0")
    click("read-0")
    click("menu")
    click("settings")
    click("pref-0")
    click("pref-1")
    click("close")
    ev("if(!arena.enabled)arena.toggle();chosen=0;launch(21)")
    page.wait_for_selector(".arena:not(.waiting)")
    before=ev("JSON.stringify(R)")
    click("cell-21")
    assert ev("dialog.open && JSON.stringify(R)") == before
    click("close")
    assert ev("JSON.stringify(R)")==before
    click("cell-21")
    click("commit-21")
    assert ev("hero().p===21 && B.mana===5")
    page.reload()
    assert ev("preferences.preview && preferences.quality===1 && save.b.units[0].p===21")
    assert not errors,errors
    print("Story art, 33 endings, archive, world cycle, zoom, settings, preview and restore passed.")
    browser.close()
