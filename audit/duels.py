"""Run with python audit/duels.py [Godfall.html] after installing Playwright Chromium."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":393,"height":851}, has_touch=True, is_mobile=True)
    page.set_default_timeout(7000)
    page.set_default_navigation_timeout(90000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""
        for(const k of [``,`-expedition`,`-book`,`-field`])localStorage.setItem(`godfall-prologue`+k,`seen`);
        localStorage.setItem("godfall-prefs",'{"welcomed":true}');
        let seed=5;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    """)
    root = Path(__file__).resolve().parents[1]
    page.goto((root / (sys.argv[1] if len(sys.argv)>1 else "index.html")).as_uri())
    ev = page.evaluate

    def click(key):
        page.locator('[data-a="' + key + '"]').first.tap()

    def book():
        page.wait_for_selector("#launch",state="detached")
        click("bookccg")

    def inspect_unit(piece):
        piece.tap()
        card = page.locator("#dialog .field-card")
        assert card.is_visible()
        assert card.locator("strong").inner_text() == piece.locator(".unit-name").inner_text()
        assert card.locator(".faces").get_attribute("style") == piece.locator(".faces").get_attribute("style")
        for mark in [".mark-atk", ".mark-hp"]:
            assert card.locator(mark).inner_text() == piece.locator(mark).inner_text()
        assert card.locator(".field-skill").inner_text()

    page.wait_for_selector("#launch",state="detached")
    assert page.locator(".mode-card").count()==3
    click("expedition")
    ev("launch(123)")
    expedition = ev("JSON.stringify(save)")
    click("menu")
    click("home")
    book()
    assert page.locator(".nb-hero").count()==6
    click("ccg-role-1")
    # A newcomer sees the story first. The deck opens after the first victory.
    assert not page.locator('[data-a="ccg-edit"]').count() and page.locator(".motive").is_visible()
    ev("handle('ccg-edit')")
    click("ccg-kinds")
    click("ccg-kind-4")
    assert page.locator('.nb-item').count()==1
    click("ccg-kinds")
    click("ccg-kind-0")
    click("ccg-remove-0")
    click("ccg-back")
    click("ccg-enter")
    assert not page.locator('[data-a="ccg-fight"]').count()
    click("ccg-edit")
    click("ccg-add-0")
    click("ccg-combos-3")
    assert "Лоза" in page.locator("#dialog").inner_text()
    click("close")
    click("ccg-back")
    click("ccg-back")
    click("ccg-role-0")
    click("ccg-enter")
    assert page.locator('[data-a="ccg-fight"]').is_disabled()
    # A new player meets the first chapter without shop, map, camp or talents.
    assert not page.locator('.route-tools button').count()
    assert "Урок" in page.locator(".nb-story").inner_text()
    assert not page.locator('[data-a="ccg-level"],[data-a="ccg-edit"],.volumes button').count()
    ev("handle('ccg-level')")
    page.locator('#dialog [data-a="ccg-level-0"]').tap()
    assert ev("library.book.difficulty")==0 and "Ученик" in page.locator(".nb-versus").inner_text()
    click("ccg-level")
    page.locator('#dialog [data-a="ccg-level-1"]').tap()
    click("ccg-choose-1")
    click("ccg-fight")
    assert page.locator(".hostile.occupied").count()==1
    assert "Враг выставил" in page.locator(".meridian").inner_text()
    assert page.locator(".friendly.empty").count()==3
    assert page.locator(".duel-altar .brazier").count()==2
    assert ev("""[...document.querySelectorAll('.altar-bed .glyph,.altar-wing .glyph,.socket')]
        .every(el=>getComputedStyle(el).backgroundImage.startsWith('url('))""")
    assert ev("""[...document.querySelectorAll('.field-felt button')].every(el=>{
        const r=el.getBoundingClientRect();
        return r.left>=0 && r.right<=innerWidth && r.width>=40 && r.height>=40;
    })""")
    inspect_unit(page.locator(".hostile.occupied").first)
    assert page.locator(".field-foe").count()==1
    click("close")
    click("ccg-enemy")
    assert "Рука врага" in page.locator("#dialog").inner_text()
    assert page.locator(".duel-profile.opposing").is_visible()
    click("close")
    before = ev("library.book.battle")
    click("ccg-piles-0")
    assert page.locator(".duel-piles .nb-card").count()==len(before["pile"])
    page.locator(".duel-piles button").first.tap()
    assert page.locator(".hand-preview").is_visible() and not page.locator(".hand-actions").count()
    page.locator('#dialog [data-a="ccg-piles-0"]').tap()
    page.locator('#dialog [data-a="ccg-piles-1"]').tap()
    assert "В сбросе пока нет карт" in page.locator("#dialog").inner_text()
    click("close")
    click("ccg-touch-0")
    assert page.locator(".altar-vision").is_visible()
    page.locator('#dialog [data-a="ccg-touch-1"]').tap()
    assert page.locator(".bowl-reading").is_visible()
    click("close")
    assert ev("library.book.battle")==before
    click("ccg-patterns")
    assert page.locator("#dialog h3").count()==15
    click("close")
    click("ccg-info")
    assert page.locator(".duel-profile .heroes").is_visible()
    click("ccg-cast")
    assert ev("library.book.battle.used")
    before = ev("library.book.battle")
    click("ccg-select-0")
    assert page.locator(".hand-preview .field-name").inner_text()==ev("duels.cards[library.book.battle.hand[0]].name")
    assert page.locator(".hand-preview .field-portrait .art").is_visible()
    click("close")
    assert ev("library.book.battle")==before
    click("ccg-select-0")
    click("ccg-exchange-0")
    assert ev("library.book.battle.swapped && !dialog.open")
    snap = ev("library.book")
    click("ccg-pause")
    click("ccg-role-5")
    assert ev("!library.book.battle && duels.valid(library.book)")
    click("ccg-role-0")
    click("ccg-enter")
    assert ev("library.book.battle")==snap["battle"]
    page.reload()
    book()
    assert ev("library.book.battle") == snap["battle"]
    assert ev("parseBackup(JSON.stringify(backupData())).library.book.battle") == snap["battle"]
    assert ev("""()=>{
        const copy=structuredClone(backupData());
        copy.library.book.battle.hand.push(99);
        try{parseBackup(JSON.stringify(copy));return false;}catch{return true;}
    }""")
    page.set_viewport_size({"width":820,"height":393})
    while ev("duels.live(library.book.battle)"):
        i = ev("""()=>{
            const b=library.book.battle;
            return b.hand.findIndex(id=>duels.price(b,id)<=b.mana && duels.power(b,id).hit);
        }""")
        if i<0:
            click("ccg-end")
        else:
            click("ccg-select-"+str(i))
            if page.locator('[data-a="ccg-aim-'+str(i)+'"]').count():
                click("ccg-aim-"+str(i))
                assert page.locator(".friendly.available").count()==3
                target=ev("duels.placement(library.book.battle,library.book.battle.hand["+str(i)+"])")
                click("ccg-ally-"+str(target))
                assert ev("!!library.book.battle.field.ours["+str(target)+"]")
            else:
                click("ccg-use-"+str(i))
    assert ev("library.book.battle.hp")>0
    page.reload()
    book()
    click("ccg-take-12")
    if ev("dialog.open"):
        assert "Легенда" in page.locator("#dialog").inner_text()
        click("close")
    assert ev("library.book.cleared") == 1
    assert page.locator('.route-tools [data-a="ccg-market"]').count()==1
    assert page.locator('.route-tools button').count()==1
    assert "Ошейник" in page.locator(".nb-scene").inner_text()
    click("ccg-back")
    click("ccg-role-1")
    assert ev("duels.path(library.book).cleared===0 && library.book.owned.includes(12)")
    click("ccg-role-0")
    click("ccg-enter")
    click("ccg-edit")
    click("ccg-add-12")
    click("ccg-replace-0")
    assert 12 in ev("library.book.decks[0]")
    click("ccg-back")
    click("ccg-heroes")
    click("ccg-lead-3")
    assert ev("duels.leader(library.book)===3 && duels.path(library.book).choices[0]===1")
    click("ccg-fight")
    assert page.locator(".nb-counter").count()==1
    assert ev("library.book.battle.role===3")
    initial_count=page.locator(".table-game .hostile.occupied").count()
    page.set_viewport_size({"width":393,"height":851})
    page.wait_for_timeout(900)
    i = ev("""()=>{
        const b=library.book.battle;
        return b.hand.findIndex(id=>duels.creature(b,id) && duels.price(b,id)<=b.mana);
    }""")
    assert i>=0
    card = page.locator(".in-hand").nth(i)
    card.tap()
    assert page.locator(".hand-preview .mark-hp").is_visible()
    click("ccg-aim-"+str(i))
    assert page.locator(".piece.projected").count()==1
    page.wait_for_timeout(350)
    destination=ev("""index=>{
        const b=library.book.battle;
        return b.field.theirs.findIndex((unit,i)=>!unit && i!==duels.cards[b.hand[index]].suit);
    }""",i)
    assert destination>=0
    card.drag_to(page.locator('[data-a="ccg-ally-'+str(destination)+'"]'))
    assert not ev("dialog.open")
    assert ev("library.book.battle.chain.length===1")
    lane = ev("library.book.battle.field.ours.findIndex(Boolean)")
    assert lane==destination
    inspect_unit(page.locator('[data-a="ccg-ally-'+str(lane)+'"]'))
    click("ccg-guard-"+str(lane))
    assert ev("library.book.battle.guard")==lane
    assert ev("duels.valid(library.book)")
    click("ccg-end")
    assert ev("library.book.battle.turn===2 && library.book.battle.guard==null")
    page.wait_for_timeout(600)
    assert not page.locator(".duel-impact,.card-flight").count()
    expected=min(3,initial_count+ev("library.book.battle.war.guild===2 && library.book.battle.war.order===9 ? 2 : 1"))
    assert ev("library.book.battle.field.theirs.filter(Boolean).length")==expected,ev("library.book.battle")
    assert page.locator(".table-game .hostile.occupied").count()==expected
    assert "Враг выставил" in page.locator(".meridian").inner_text()
    assert page.evaluate("document.body.scrollHeight<=innerHeight")
    assert ev("library.book.battle.n")==1
    assert ev("godfallBack() && screen==='home'")
    assert ev("JSON.stringify(save)") == expedition
    click("continue")
    assert ev("R.seed === 123 && screen === 'battle'")
    click("menu")
    click("home")
    # A two-volume save should open on the first new decision.
    ev("""()=>{
        const s=library.book=duels.fresh();
        s.cleared=s.paths[0].cleared=16;
        s.paths.forEach(p=>p.choices.length=8);
        s.paths[0].choices.fill(1);
        delete s.atlas.acts;
    }""")
    book()
    # A started story opens on its chapter, without the class screen.
    assert "Третья миска" in page.locator(".nb-scene").inner_text()
    click("ccg-choose-0")
    click("ccg-fight")
    ev("""()=>{
        const b=library.book.battle;
        while(duels.live(b))duels.end(b);
        nameBook.render();
    }""")
    click("ccg-pass")
    assert ev("library.book.paths[0].debts[0]===16 && duels.valid(library.book)")
    # Completed story with sets and a veteran, for the editor and postgame.
    ev("""()=>{
        const s=library.book;
        s.cleared=s.paths[0].cleared=40;
        s.paths[0].debts=[];
        s.paths[0].choices.fill(1);
        s.owned=duels.cards.flatMap((c,i)=>duels.owner(i)==null?[i]:[]);
        s.atlas.quests=[2,2,2];s.atlas.memory[1]={wins:10,ghost:false};
        nameBook.render();
    }""")
    click("ccg-camp")
    click("ccg-friend-1")
    click("close")
    click("ccg-edit")
    click("ccg-schools")
    click("ccg-recipe-8")
    click("ccg-build-8")
    assert ev("bookActs.school(library.book)===8")
    click("ccg-album")
    page.locator('#dialog [data-a="ccg-combos-12"]').tap()
    click("ccg-skin-12")
    assert ev("library.book.atlas.acts.skins.includes(12)")
    click("close")
    click("ccg-filter-2")
    click("ccg-combos-1")
    click("ccg-evolve-3")
    click("close")
    click("ccg-kinds")
    click("ccg-kind-6")
    assert page.locator(".nb-grid .nb-item").count()==9
    click("ccg-back")
    click("ccg-trials")
    click("ccg-trial-1")
    click("ccg-touch-1")
    assert page.locator(".bowl-reading").is_visible()
    click("close")
    assert ev("library.book.battle.war.trial===1 && library.book.battle.used && duels.valid(library.book)")
    assert ev("parseBackup(JSON.stringify(backupData())).library.book.battle.war.school===8")
    # Inspect either combatant in a contested lane without replacing the ally.
    lane = ev("""()=>{
        const b=library.book.battle,i=b.field.theirs.findIndex(Boolean);
        b.field.ours[i]={id:7,atk:6,hp:3,ancient:true};
        nameBook.render();
        return i;
    }""")
    before = ev("library.book.battle")
    inspect_unit(page.locator('[data-a="ccg-foe-'+str(lane)+'"]'))
    click("ccg-inspect-"+str(lane))
    assert page.locator(".field-card strong").inner_text()=="Древний"
    assert page.locator(".field-card .mark-hp").inner_text()=="3"
    page.locator("#dialog .duelist[data-a]").tap()
    assert page.locator(".field-foe").is_visible()
    click("close")
    assert ev("library.book.battle")==before
    ev("""()=>{
        const b=library.book.battle;
        b.hand=[0,5,79];b.mana=2;b.swapped=true;
        nameBook.render();
    }""")
    click("ccg-select-2")
    assert page.locator('[data-a="ccg-use-2"]').is_disabled()
    assert page.locator('[data-a="ccg-exchange-2"]').is_disabled()
    click("close")
    target=ev("duels.placement(library.book.battle,0)")
    click("ccg-select-0")
    click("ccg-use-0")
    assert ev("library.book.battle.field.ours["+str(target)+"].id===0 && !dialog.open")
    click("ccg-select-0")
    assert page.locator(".hand-preview .field-name").inner_text()=="Эхо"
    assert not page.locator(".hand-preview .mark-hp").count()
    click("ccg-use-0")
    assert ev("library.book.battle.chain.slice(-2).join() === '0,5' && !dialog.open")
    assert not errors, errors
    browser.close()
    print("Book UI, saves and expedition isolation passed.")
