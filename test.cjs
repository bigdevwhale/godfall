// Run with node test.cjs. No packages or browser required.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const source = ["data.js", "game.js", "story.js"].map((f) => fs.readFileSync(__dirname + "/" + f, "utf8")).join("\n");
function tests() {
  const snap = () => JSON.stringify(R);
  for (let h of seq(4)) {
    start(h, 9876);
    const state = snap();
    forecast();
    assert.equal(snap(), state);
    start(h, 9876);
    assert.equal(snap(), state);
    assert(act({ id: 0 }, 21));
    assert.equal(B.mana, 5);
    assert.equal(JSON.stringify(undo), state);
    if (h === 3) assert(B.shadows.includes(19));
    assert(act({ id: 0 }, 22));
    assert(byId(2).hp < 7);
    const pred = forecast();
    for (let u of foes()) enemyTurn(u.id);
    roundHazards();
    assert.deepEqual(
      B.units.map((u) => u.hp),
      pred.health,
    );
  }
  for (let i of seq(cards.length)) {
    start(i === 13 || i === 19 ? 1 : 0, 446);
    B.mana = 15;
    B.hand = [i];
    let s = { id: 0, card: 0 };
    assert(describe(i));
    let p = Object.keys(targets(s))[0];
    assert(p != null, "No targets for " + i);
    assert(act(s, +p));
    assert.equal(B.hand.length, 0);
    assert(B.mana >= 0);
  }
  // Permanent changes must be reflected on the card before it is used.
  start(1, 445);
  R.relics = [10, 11, 28];
  R.spec = 3;
  R.oath = 3;
  assert.equal(cardValues(0).n, 9);
  assert.equal(cardValues(3).n, 9);
  assert.equal(cardValues(12).atk, 7);
  assert.equal(cardValues(12).hp, 6);
  assert.equal(cardValues(9).n, 9);
  for (let j of seq(5)) {
    start(j % 4, 123 + j);
    R.map.wake = 99;
    R.mode = "map";
    travel(20);
    assert.equal(R.god, 4);
    assert.equal(B.kind, "boss");
    assert.equal(B.turn, 1);
  }
  for (let oath of seq(oaths.length)) {
    start(1, 1111, false, oath);
    assert.equal(B.will, oath === 2 ? 4 : 3);
    assert.equal(B.hand.length, oath === 5 || has(5) ? 6 : 5);
    assert.equal(snap(), JSON.stringify(JSON.parse(snap())));
  }
  function tactic() {
    let best = 0,
      action;
    function consider(s, p, w) {
      if (w > best) {
        action = [s, p];
        best = w;
      }
    }
    for (let u of allies()) {
      let s = { id: u.id };
      for (let [key, k] of Object.entries(targets(s))) {
        let p = +key;
        if (k === "attack") consider(s, p, 100 + power(u) - at(p).hp * 0.1);
        else if (!["pit", "fire", "briar", "ice"].includes(tile(p))) {
          let near = (q) => Math.min(...foes().map((t) => dist(q, t.p)));
          let gain = near(u.p) - near(p);
          if (gain > 0 || tile(p) === "mana") consider(s, p, (tile(p) === "mana" ? 15 : 0) + gain);
        }
      }
      if (u.hero && R.h === 3 && B.marks.includes(u.p)) {
        const a = { id: u.id, skill: true };
        for (let k of Object.keys(targets(a))) {
          if (!B.marks.includes(+k)) consider(a, +k, 11);
        }
      }
      if (u.hero && R.h >= 4) {
        const a={id:u.id,skill:true};
        for(const target of Object.keys(targets(a))){
          const p=+target, t=at(p), danger=B.marks.includes(p);
          const cluster=foes().filter(v=>dist(v.p,p)<=1).length;
          const weight={
            toll:cluster*14,
            ember:t?.hp<=6 ? 130 : 13,
            rewind:t?.used ? 18 : 0,
            gate:t && !danger && !["fire","briar"].includes(tile(p))
              ? (!u.used && foes().some(m=>dist(m.p,p)<=1) ? 90 : u.used || u.moved ? 7 : 0) : 0,
            salt:dist(u.p,p)===1 ? 120 : 17,
            hymn:allies().filter(v=>dist(v.p,p)<=1).reduce((n,v)=>n+Math.min(3,v.max-v.hp),0)*3,
            chart:!danger && dist(p,u.p)>=3 && !["fire","briar"].includes(tile(p)) &&
              foes().some(v=>dist(p,v.p)===3 && sight(p,v.p)) ? 105 : 0,
          }[ability(u)[3]];
          consider(a,p,weight);
        }
      }
      if (u.hero && [1, 2].includes(R.h)) {
        let a = { id: u.id, skill: true };
        for (let k of Object.keys(targets(a))) {
          let w = R.h === 1 ? 10 : foes().filter((t) => [+k, ...cross(+k)].includes(t.p)).length * 5;
          consider(a, +k, w);
        }
      }
    }
    for (let i of seq(B.hand.length)) {
      let s = { id: 0, card: i },
        [, , , e, n] = cards[B.hand[i]];
      for (let k of Object.keys(targets(s))) {
        let p = +k,
          u = at(p),
          w = 0;
        if (["summon", "twins"].includes(e)) w = 9 + x(p) / 4;
        else if (e === "area" || e === "corpse") w = foes().filter((t) => dist(t.p, p) <= 1).length * n * 2;
        else if (["ward", "heal", "buff"].includes(e)) w = u.hero ? 4 : 1;
        else if (u?.foe && !["swap", "grove", "vines"].includes(e)) w = n * 2 + 2;
        consider(s, p, w);
      }
    }
    return action;
  }
  let stats = [];
  assert.equal(heroes.length,11);
  assert.equal(confessions.length, heroes.length);
  assert.equal(firstMeetings.length, heroes.length);
  assert.equal(recruitReasons.length, companions.length);
  const ambushLayouts = new Set();
  for (const h of seq(heroes.length)) {
    // One world for each ambush layout, including the rarer mixed packs.
    for (const seed of [1,17,3,9,30,26,2,13,4,0]) {
      start(h,seed);
      beginStory();
      readPage(0);
      const before = JSON.stringify(R);
      const page = nextPage();
      assert.equal(page.id,"dawn");
      assert(page.label.includes(place()[0]));
      assert(page.text.includes(companions[R.team[0].i][0]));
      for (const u of foes()) assert(page.text.includes(u.name.toLowerCase()));
      assert.equal(JSON.stringify(R),before);
      readPage(0);
      assert.equal(R.tale.history[1].text,page.text);
      assert(!nextPage());
      ambushLayouts.add(B.opening);
    }
  }
  assert.equal(ambushLayouts.size,openings.length);
  for (const boon of [0,1]) {
    start(0,20);
    beginStory();
    R.tale.boon=boon;
    fight("fight");
    assert.equal(hero().shield, boon===0 ? 3 : 0);
    assert.equal(B.mana,boon===1 ? 4 : 3);
    begin();
    assert.equal(B.mana,4);
  }
  const variants = new Set();
  for (let h of seq(heroes.length)) {
    for (let index of seq(3)) {
      start(h,111);
      R.spec = h*3+index;
      fight("ambush");
      if (h===6) byId(1).used=true;
      const s={id:0,skill:true};
      const targetsNow=Object.keys(targets(s));
      assert(targetsNow.length>0, "skill "+h);
      const n=ability(hero())[2], will=B.will;
      assert(act(s,+targetsNow[0]));
      assert.equal(B.will,will-n);
      assert.equal(Object.keys(targets(s)).length,0);
    }
    let wins = 0,
      deepest = 0;
    for (let seed of seq(Number(process.env.GODFALL_RUNS || 12))) {
      start(h, seed + 20);
      beginStory();
      variants.add(R.tale.caseId);
      assert.equal(nextPage().id,"origin");
      readPage(0);
      assert.equal(nextPage().id,"dawn");
      readPage(0);
      for (let step = 0; step < 300; step++) {
        const chapter = nextPage();
        if (chapter) {
          assert(!chapter.text.includes("undefined"));
          readPage(chapter.buttons.length===1 ? 0 : (seed+step)%2);
          continue;
        }
        if (["lost", "won"].includes(R.mode)) break;
        if (R.mode === "map") {
          let p = R.map.p;
          travel(y(p) > 2 ? p - 9 : p + 1);
        } else if (R.mode !== "battle") {
          choice(R.mode === "event" ? 2 : R.mode === "god" ? 1 : R.mode === "reward" ? -1 : 0);
        } else {
          assert(B.turn < 65, "stall");
          for (let j = 0; j < 48 && R.mode === "battle"; j++) {
            let m = tactic();
            if (!m) break;
            assert(act(...m));
            assert(B.mana >= 0 && B.will >= 0);
            assert.equal(new Set(alive().map((u) => u.p)).size, alive().length);
          }
          if (R.mode === "battle") {
            const pred = forecast();
            for (let u of foes()) enemyTurn(u.id);
            roundHazards();
            assert.deepEqual(
              B.units.map((u) => u.hp),
              pred.health,
            );
            if (!check(true)) begin();
          }
        }
      }
      assert(["lost", "won"].includes(R.mode));
      assert.equal(R.tale.history.at(-1).id, R.mode === "won" ? "coda" : "loss");
      wins += Number(R.mode === "won");
      deepest = Math.max(deepest, R.wins);
    }
    stats.push({ hero: h, wins, deepest });
  }
  assert.equal(variants.size,mysteries.length);
  console.table(stats);
  console.log("Checks passed.");
}
eval(source + "\n(" + tests.toString() + ")()");
