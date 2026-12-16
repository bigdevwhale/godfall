"""Run with python touch.py after installing Playwright Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":393,"height":851}, has_touch=True, is_mobile=True)
    page.add_init_script("localStorage.setItem('godfall-prologue','seen')")
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    ev = page.evaluate
    cdp = page.context.new_cdp_session(page)
    def tap(key, duration=0, dy=0, cancel=False):
        box = page.locator('[data-a="'+key+'"]').first.bounding_box()
        xy = dict(x=box['x']+box['width']/2, y=box['y']+box['height']*(.5+dy))
        def send(name, pts):
            cdp.send('Input.dispatchTouchEvent', dict(type='touch'+name,touchPoints=pts))
        send("Start", [xy])
        if cancel:
            send("Move", [dict(x=xy["x"]+18,y=xy["y"])])
        page.wait_for_timeout(duration or 50)
        send("Cancel" if cancel else "End", [])
        page.wait_for_timeout(120)
    def check(key, name, dy=0):
        before = ev("JSON.stringify([R,selection])")
        tap(key,620,dy)
        assert ev("dialog.open"),key
        assert ev("document.querySelector('#dialog-title').textContent")==name,key
        assert ev("JSON.stringify([R,selection])")==before,key
        tap('close')
        assert not ev("dialog.open")
    page.locator('.welcome-actions [data-a="close"]').tap()
    tap('page-1')
    tap('hero-5')
    tap('new')
    assert ev('R.h === 5 && screen==="story"')
    tap('read-0')
    page.reload()
    tap('continue')
    assert ev('nextPage().id==="dawn"')
    tap('read-0')
    for width,height in [(393,851),(851,393)]:
        page.set_viewport_size(dict(width=width,height=height))
        ev('chosen=1;launch(21);handle("skill");handle("cell-30");handle("card-0")')
        for _ in range(2):
            page.wait_for_selector('.combat .cell')
            for pos,name in ev("alive().map(u=>[u.p,u.name])"):
                check("cell-"+str(pos),name)
            check("intent-2",ev("byId(2).name"))
            check("card-0",ev("cards[B.hand[0]][0]"))
            if ev("arena.enabled"):
                check("cell-19",ev("hero().name"),-.65)
            tap('cell-21',560,cancel=True)
            assert not ev("dialog.open")
            tap('camera')
        ev('fight("final");selection={id:0};render()')
        check("cell-25",ev('at(25).name'))
        assert ev("document.documentElement.scrollWidth<=innerWidth+1")
        if width>height:
            assert ev("$('.finish button').getBoundingClientRect().bottom<=innerHeight")
            assert ev("$('.hand').getBoundingClientRect().bottom<=innerHeight")
        print(width,"OK")
    ev('chosen=0;launch(21);handle("cell-21")')
    page.reload()
    tap("continue")
    assert ev("hero().p===21 && !!undo")
    tap("undo")
    assert ev("hero().p===19")
    ev("handle('end')")
    page.reload()
    tap("continue")
    page.wait_for_function("!busy")
    assert ev("B.turn===2 && !R.pendingEnemy")
    assert not errors,errors
    print("Touch inspection and recovery passed.")
    browser.close()
