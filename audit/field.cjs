"use strict";
// «Хроника рубежа»: a simple policy plays every chapter for every class. Checks rules, saves and that each chapter can be won.
// Usage: node audit/field.cjs [runs per chapter, default 3]
const fs = require("fs"),
  path = require("path"),
  assert = require("assert/strict");
const root = path.join(__dirname, "..");
let seed = 1;
const rng = Object.create(Math);
rng.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const heroes = Array.from({ length: 12 }, (_, i) => ({ name: "Герой" + i }));
const src = ["book-acts.js", "duel-story.js", "book-world.js", "duels.js", "field-story.js", "field-duel.js"]
  .map((f) => fs.readFileSync(path.join(root, f), "utf8"))
  .join("\n");
const F = new Function("Math", "heroes", src + ";return fieldDuel;")(rng, heroes);
// The old direct-damage deck could clear chapters 4–8 from the starting tile.
// Check every card, including a combo bonus, against a stationary commander.
for (const n of [3, 5, 6, 7]) {
  const s = F.fresh();
  s.cleared = n;
  s.owned.push(12, 17, 25);
  s.decks[0] = [6, 6, 9, 9, 10, 10, 12, 12, 17, 17, 25, 25];
  assert(F.start(s, n));
  const b = s.battle;
  for (const id of new Set(s.decks[0])) {
    b.sides[0].last = F.cards[id].after;
    assert(!F.targets(b, id).includes(F.lead(b, 1).p), F.cards[id].name);
  }
}
// Save round-trip, every new card, all branches, objective and phase transitions.
function setup(n = 0, extra = null) {
  const s = F.fresh();
  s.cleared = 32;
  F.upgrade(s);
  assert(F.start(s, n, extra));
  return s;
}
{
  const s = setup(7);
  s.v = 1;
  s.choices.length = 8;
  s.cleared = 8;
  s.done = true;
  const old = JSON.parse(JSON.stringify(s));
  assert(F.valid(old));
  F.upgrade(old);
  assert(F.valid(old));
  assert.equal(old.cleared, 8);
  assert.equal(old.choices.length, 32);
  assert.equal(old.done, false);
  assert.equal(old.battle.n, 7);
}
for (let n = 0; n < 32; n++)
  for (const branch of [0, 1]) {
    const s = F.fresh();
    s.cleared = n;
    s.choices.fill(branch);
    assert(F.start(s, n));
    const b = s.battle;
    assert.equal(new Set(F.alive(b).map((u) => u.p)).size, F.alive(b).length);
    assert(F.alive(b).every((u) => !["wall", "fragile"].includes(b.terrain[u.p])));
    if (b.goal === "capture") assert.equal(b.terrain.filter((t) => t === "altar").length, 2);
  }
for (let id = 111; id < 150; id++) {
  const s = setup(),
    b = s.battle,
    me = b.sides[0];
  b.units[2].p = 31;
  me.hand = [1, id];
  me.mana = 15;
  b.fallen.push({ p: 20, side: 0, card: 1 });
  assert(F.play(b, 0, 29));
  const picks = F.targets(b, id);
  const first = F.two(id) ? 29 : null;
  const p = first != null ? F.targets(b, id, 0, first)[0] : F.cards[id].op === "copy" ? 29 : picks[0];
  assert(F.play(b, 0, p, 0, first), F.cards[id].name);
  assert(F.valid(JSON.parse(JSON.stringify(s))));
  assert.equal(F.alive(b).length, new Set(F.alive(b).map((u) => u.p)).size);
  assert.equal(me.chain.at(-1), id);
}
{
  const s = setup(),
    b = s.battle;
  b.sides[0].hand = [12];
  const before = JSON.stringify(b);
  assert(!F.play(b, 0, 25));
  assert.equal(JSON.stringify(b), before);
  assert(F.move(b, 0, 20));
  assert(F.undo(b));
  assert.equal(JSON.stringify(b), before);
  b.units[2].p = 29;
  const preview = F.forecast(b, 0, 29);
  assert(F.attack(b, 0, 29));
  assert.equal(4 - b.units[2].hp, preview[0]);
  assert(!F.undo(b));
}
for (const [n, extra] of [[7], [15], [23], [31], [0, 0], [0, 1], [0, 2]]) {
  const s = setup(n, extra),
    b = s.battle;
  const enemy = F.lead(b, 1);
  b.sides[0].hand = [10, 10];
  b.sides[0].mana = 9;
  for (const [hp, stage] of [
    [Math.ceil(0.6 * enemy.max), 2],
    [Math.ceil(0.3 * enemy.max), 3],
  ]) {
    enemy.hp = hp;
    b.units[2].p = 30;
    b.units[2].hp = 20;
    assert(F.play(b, 0, 30));
    assert.equal(b.stage, stage);
  }
  assert(F.valid(s));
}
console.log("Save migration, deployment, all 39 cards, undo, forecast and 7 bosses passed.");
// Choose legal actions, including mission objectives and two-target spells.
function playerTurn(b) {
  const hero = F.lead(b, 0),
    own = () => F.alive(b).filter((u) => !u.foe && !u.token);
  const priority = (v) => (v.token ? 100 : v.lead ? 50 : 0);
  const score = (u, p) => {
    const goal = b.goal;
    if (goal === "escape" && u.hero) return -F.px(p);
    if (goal === "capture") {
      const alt = F.cells.filter((q) => b.terrain[q] === "altar" && (q === u.p || F.at(b, q)?.side !== 0));
      if (alt.length) return Math.min(...alt.map((q) => F.dist(p, q)));
    }
    const cart = F.alive(b).find((v) => v.token === "cart");
    if (cart && u.hero) return Math.abs(1 - F.dist(p, cart.p)) + (F.px(p) > F.px(cart.p) ? 1 : 0);
    const targets = F.alive(b).filter((v) => v.foe);
    return Math.min(...targets.map((v) => F.dist(p, v.p) - priority(v) / 10));
  };
  function piece(u) {
    if (!F.live(b) || !u.hp) return;
    const dest = F.canMove(u) && F.reach(b, u).sort((a, c) => score(u, a) - score(u, c))[0];
    if (dest !== false && dest != null && score(u, dest) < score(u, u.p)) assert(F.move(b, u.id, dest));
    if (!F.live(b) || !F.canAttack(u)) return;
    const v = F.inRange(b, u).sort((a, c) => priority(c) - priority(a) || a.hp - c.hp)[0];
    if (v) assert(F.attack(b, u.id, v.p));
  }
  if (b.goal === "escape" || b.turn < 3) piece(hero);
  for (let guard = 0; guard < 12 && F.live(b); guard++) {
    const me = b.sides[0];
    const opts = me.hand
      .map((id, i) => ({ id, i }))
      .filter((o) => F.price(b, o.id) <= me.mana)
      .sort((a, c) => F.cards[c.id].cost - F.cards[a.id].cost);
    let ok = false;
    for (const { id, i } of opts) {
      let t = F.targets(b, id),
        p = null,
        first = null;
      if (F.cards[id].kind === "unit") {
        p = t.sort((a, c) => score({}, a) - score({}, c) || F.px(c) - F.px(a))[0];
        if (p == null) continue;
      } else if (F.needsTarget(b, id)) {
        p = t.sort((a, c) => priority(F.at(b, c) || {}) - priority(F.at(b, a) || {}))[0];
        if (p == null) continue;
        if (F.two(id)) {
          first = p;
          p = F.targets(b, id, 0, first)[0];
          if (p == null) continue;
        }
      }
      assert(F.play(b, i, p, 0, first));
      ok = true;
      break;
    }
    if (!ok) break;
  }
  if (!F.live(b)) return;
  if (!b.sides[0].used && b.turn >= 3 && b.role !== 5) F.cast(b);
  for (const u of own()) piece(u);
  if (b.role === 5 && b.turn >= 3 && F.live(b) && F.cast(b)) for (const u of own()) piece(u);
}
function run(s, n, extra = null) {
  assert(F.start(s, n, extra));
  const b = s.battle;
  while (F.live(b) && b.turn < 36) {
    playerTurn(b);
    if (!F.live(b)) break;
    assert(F.end(b));
    let k = 0;
    while (F.enemyStep(b)) assert(k++ < 200);
    assert.equal(new Set(F.alive(b).map((u) => u.p)).size, F.alive(b).length);
  }
  assert(F.valid(JSON.parse(JSON.stringify(s))));
  return { win: F.won(b), turn: b.turn, hp: F.lead(b, 0).hp };
}
const N = Number(process.argv[2]) || 3;
const totals = Array(32).fill(0);
for (let role = 0; role < 6; role++) {
  const row = [];
  for (let n = 0; n < 32; n++) {
    let w = 0,
      t = 0;
    for (let r = 0; r < N; r++) {
      seed = r * 7919 + n * 104729 + role * 31;
      const s = F.fresh();
      s.active = role;
      s.cleared = n;
      s.choices.fill(r % 2);
      const res = run(s, n);
      w += res.win;
      t += res.turn;
      if (res.win) assert(F.claim(s, F.rewards(s, n)[0], r % 2));
    }
    totals[n] += w;
    row.push(w + "/" + (t / N).toFixed(1));
  }
  console.log("class", role, row.join(" "));
}
console.log("wins per chapter out of", 6 * N, totals.join(" "));
if (N >= 3)
  assert(
    totals.every((n) => n > 0),
    "One or more chapters were never won",
  );
for (let i = 0; i < 7; i++) {
  let success = 0;
  for (let sample = 0; sample < 24; sample++) {
    // Independent seeds keep challenge results invariant when N changes.
    const role = sample % 6;
    seed = 127 * sample + 7919 * i;
    const s = F.fresh();
    s.cleared = 32;
    s.active = role;
    F.upgrade(s);
    if (i === 3) s.decks[role] = [111, 111, 114, 114, 115, 115, 116, 116, 125, 125, 128, 128];
    if (i === 4) F.train(s, 0);
    const res = run(s, 0, i);
    if (i === 6) {
      assert(!res.win);
      assert(F.retreat(s));
      assert.equal(s.best, res.turn - 1);
      success++;
    } else if (res.win) {
      assert(F.claim(s));
      assert(s.records.includes(i));
      if (i < 3) assert(s.owned.includes(147 + i));
      success++;
    }
  }
  assert(success, F.story.extras[i].title);
  console.log(F.story.extras[i].title, success, "/ 24", i === 6 ? "records" : "wins");
}
console.log("32 chapters, 6 classes, saves and actions passed.");
