"use strict";

// «Хроника рубежа»: «Книга имён» cards played on the 9×6 tactical board.
// Rules only. The state is plain JSON and is saved in library.field.
const fieldDuel = (() => {
  const {cards, classes, suits} = duels;
  const story = fieldStory;
  const size = 12, hand = 5, cols = 9, rows = 6;
  const cells = Array.from({length: cols * rows}, (_, i) => i);
  const px = (p) => p % cols, py = (p) => Math.floor(p / cols);
  const at2 = (a, b) => (a >= 0 && a < cols && b >= 0 && b < rows ? a + cols * b : -1);
  const dist = (a, b) => Math.max(Math.abs(px(a) - px(b)), Math.abs(py(a) - py(b)));
  // Heroes keep the class identity of «Книги имён» and get board stats.
  const leaders = [
    {atk: 3, mv: 2, rng: 1}, {atk: 2, mv: 2, rng: 2}, {atk: 2, mv: 3, rng: 1},
    {atk: 2, mv: 2, rng: 1}, {atk: 2, mv: 2, rng: 2}, {atk: 3, mv: 2, rng: 2},
  ];
  // Creature looks follow «Книгу имён»: suit and cost pick the figure.
  const figures = [[8, 15, 11], [9, 13, 10], [14, 12, 7]];
  const kinds = {unit: "Существо", spell: "Чары", relic: "Артефакт", trap: "Ловушка", curse: "Проклятие"};
  const home = [at2(1, 3), at2(7, 2)];
  function profile(id) {
    const c = cards[id];
    if (c.legend) return {mv: 2, rng: 1, pic: c.portrait};
    return {mv: [2, 1, 1][c.suit], rng: [1, 1, 2][c.suit], pic: figures[c.suit][Math.min(2, c.cost - 1)]};
  }
  const owner = (id) => (id >= 36 && id < 54 ? Math.floor((id - 36) / 3) : null);
  const pool = (id) => id >= 0 && id < 78 && owner(id) === null && !cards[id].legend;

  function fresh() {
    return {v: 1, active: 0, owned: Array.from({length: 12}, (_, i) => i),
      decks: classes.map((c) => c.deck.slice()), cleared: 0, choices: story.chapters.map(() => null), battle: null, done: false};
  }
  const available = (s, id) => owner(id) === s.active || s.owned.includes(id);
  const cap = (id) => (cards[id]?.legend ? 1 : 2);
  const count = (list, id) => list.filter((i) => i === id).length;
  function valid(s) {
    const num = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
    if (!s || s.v !== 1 || !num(s.active, 5) || !num(s.cleared, story.chapters.length)) return false;
    if (!Array.isArray(s.owned) || !s.owned.every((i) => num(i, cards.length - 1))) return false;
    if (!Array.isArray(s.choices) || s.choices.length !== story.chapters.length || !s.choices.every((v) => v === null || v === 0 || v === 1)) return false;
    if (!Array.isArray(s.decks) || s.decks.length !== 6) return false;
    if (!s.decks.every((d, k) => Array.isArray(d) && d.length <= size &&
      d.every((i) => num(i, cards.length - 1) && (s.owned.includes(i) || owner(i) === k) && count(d, i) <= cap(i)))) return false;
    if (s.battle != null) {
      const b = s.battle;
      if (typeof b !== "object" || !num(b.n, story.chapters.length - 1) || !Array.isArray(b.units) || !Array.isArray(b.sides) ||
        b.sides.length !== 2 || !Array.isArray(b.terrain) || b.terrain.length !== cells.length) return false;
    }
    return true;
  }
  function edit(s, add, remove) {
    const d = s.decks[s.active];
    if (s.battle || (remove != null && !d.includes(remove))) return false;
    if (add != null && (!cards[add] || !available(s, add) || count(d, add) >= cap(add) || (remove == null && d.length >= size))) return false;
    if (remove != null) d.splice(d.indexOf(remove), 1);
    if (add != null) d.push(add);
    return true;
  }
  function branch(s, n) {
    // Variants follow the choice made after the previous chapter.
    return n > 0 ? s.choices[n - 1] ?? 0 : 0;
  }
  const page = (s, n) => story.page(n, branch(s, n));

  // Units. The array index is the permanent id, fallen units keep hp 0.
  function spawn(b, side, p, stats) {
    const u = {id: b.units.length, side, foe: side === 1, p, shield: 0, moved: true, used: true, fresh: true, order: 0, ...stats};
    u.max ??= u.hp;
    b.units.push(u);
    return u;
  }
  const lead = (b, side) => b.units.find((u) => u.lead && u.side === side);
  const alive = (b) => b.units.filter((u) => u.hp > 0);
  const at = (b, p) => b.units.find((u) => u.hp > 0 && u.p === p);
  const live = (b) => !!b && lead(b, 0).hp > 0 && lead(b, 1).hp > 0;
  const enemiesOf = (b, side) => alive(b).filter((u) => u.side !== side);
  const open = (b, p) => p >= 0 && b.terrain[p] !== "wall" && !at(b, p);

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function draw(side, n) {
    for (let k = 0; k < n && side.hand.length < hand; k++) {
      if (!side.pile.length) side.pile = shuffle(side.discard.splice(0));
      if (!side.pile.length) return;
      side.hand.push(side.pile.pop());
    }
  }
  const newSide = (deck) => ({hand: [], pile: shuffle(deck.slice()), discard: [], mana: 3, chain: [], last: null,
    spirit: 0, burn: 0, relic: false, traps: 0, curse: 0, flame: false, used: false, swapped: false});

  function start(s, n) {
    if (s.battle || !Number.isInteger(n) || n < 0 || n > s.cleared || n >= story.chapters.length) return false;
    if (s.decks[s.active].length !== size) return false;
    const c = page(s, n), role = s.active, h = classes[role];
    const b = {n, role, branch: branch(s, n), turn: 1, phase: "player", units: [], log: [],
      terrain: cells.map((p) => (c.walls.includes(p) ? "wall" : c.fire.includes(p) ? "fire" : c.mana.includes(p) ? "mana" : "floor")),
      sides: [newSide(s.decks[role]), newSide(c.deck)], queue: [], fx: [], last: null};
    spawn(b, 0, home[0], {lead: true, hero: true, name: heroes[h.hero]?.name ?? h.title, hp: h.hp, max: h.hp, ...leaders[role], pic: -1});
    spawn(b, 1, home[1], {lead: true, boss: true, name: c.foe, hp: c.hp, max: c.hp, atk: c.atk, mv: c.mv, rng: c.rng, pic: c.pic, order: 1});
    for (const [id, p] of c.units) {
      const u = creature(b, 1, id, p);
      u.fresh = false;
    }
    const [me] = b.sides;
    draw(me, hand);
    // The first hand always holds a creature when the deck has one.
    if (!me.hand.some((id) => cards[id].kind === "unit")) {
      const k = me.pile.findIndex((id) => cards[id].kind === "unit");
      if (k >= 0) [me.hand[0], me.pile[k]] = [me.pile[k], me.hand[0]];
    }
    draw(b.sides[1], hand);
    refresh(b, 0);
    s.battle = b;
    return true;
  }
  function creature(b, side, id, p) {
    const {atk, hp} = duels.summon(id, {chain: b.sides[side].chain});
    const look = profile(id);
    const u = spawn(b, side, p, {card: id, name: cards[id].name, atk, hp, max: hp, mv: look.mv, rng: look.rng, pic: look.pic});
    u.order = side ? alive(b).filter((v) => v.side === 1).length : 0;
    return u;
  }
  // The rules engine of «Книги имён» computes suits, pairs, triples and class traits.
  function view(b, side) {
    const me = b.sides[side], foe = b.sides[1 - side];
    return {last: me.last, flame: me.flame, chain: me.chain, role: side ? -1 : b.role, burn: foe.burn,
      block: lead(b, side).shield, discard: me.discard, spirit: me.spirit, used: me.used, hand: me.hand};
  }
  const price = (b, id, side = 0) => cards[id].cost + Number(b.sides[side].chain.length >= 3);
  const power = (b, id, side = 0) => duels.power(view(b, side), id);
  const needsTarget = (b, id, side = 0) => cards[id].kind !== "unit" && (power(b, id, side).hit || 0) > 0;
  function zone(b, side) {
    const me = lead(b, side);
    return cells.filter((p) => open(b, p) && (side ? px(p) >= 7 : px(p) <= 1 || dist(p, me.p) <= 1));
  }
  // Where a card can go: summon cells for a creature, enemy targets for an attacking spell, nothing otherwise.
  function targets(b, id, side = 0) {
    if (cards[id].kind === "unit") return zone(b, side);
    if (needsTarget(b, id, side)) return enemiesOf(b, side).map((u) => u.p);
    return [];
  }
  function hurt(b, u, n, from) {
    if (!u || u.hp <= 0 || n <= 0) return 0;
    const side = b.sides[u.side];
    if (u.lead && side.traps > 0 && n >= 4 && from) {
      side.traps--;
      n -= 3;
      b.fx.push({p: u.p, msg: "Ловушка", color: "#9fe7ff"});
      hurt(b, from, 2);
    }
    const blocked = Math.min(u.shield, n);
    u.shield -= blocked;
    const loss = Math.min(u.hp, n - blocked);
    u.hp -= loss;
    b.fx.push({p: u.p, msg: "−" + n, color: "#ff8f6b"});
    if (u.hp <= 0) b.log.push(u.name + " пал.");
    return loss;
  }
  function apply(b, side, e, target) {
    const me = b.sides[side], foe = b.sides[1 - side], chief = lead(b, side);
    if (e.hit) hurt(b, target ?? lead(b, 1 - side), e.hit, null);
    const shield = (e.block || 0) + (e.chill || 0);
    if (shield) {
      chief.shield += shield;
      b.fx.push({p: chief.p, msg: "+" + shield + " щит", color: "#9fd8ff"});
    }
    if (e.heal) {
      const healed = Math.min(chief.max - chief.hp, e.heal);
      chief.hp += healed;
      if (healed) b.fx.push({p: chief.p, msg: "+" + healed, color: "#9df19d"});
    }
    me.spirit += e.spirit || 0;
    foe.burn += e.burn || 0;
    me.mana += e.mana || 0;
    if (e.flame) me.flame = true;
    if (e.draw) draw(me, e.draw);
  }
  // Nearest living enemy to a cell, the hero first when distances tie.
  function nearest(b, side, p) {
    return enemiesOf(b, side).sort((a, c) => dist(a.p, p) - dist(c.p, p) || Number(!!c.lead) - Number(!!a.lead))[0];
  }
  function play(b, index, p, side = 0) {
    const me = b.sides[side], id = me.hand[index], c = cards[id];
    if (!live(b) || b.phase !== (side ? "enemy" : "player") || c == null || price(b, id, side) > me.mana) return false;
    let target = null;
    if (c.kind === "unit") {
      if (!zone(b, side).includes(p)) return false;
    } else if (needsTarget(b, id, side)) {
      target = at(b, p);
      if (!target || target.side === side) return false;
    }
    b.fx = [];
    const e = power(b, id, side);
    me.mana -= price(b, id, side);
    me.hand.splice(index, 1);
    if (c.kind === "unit") {
      const u = creature(b, side, id, p);
      if (e.hit) target = nearest(b, side, p);
      b.last = {kind: "summon", id: u.id, target: target?.p ?? null};
    } else {
      if (c.kind === "relic") me.relic = true;
      if (c.kind === "trap") me.traps = Math.min(2, me.traps + 1);
      if (c.kind === "curse") me.curse = Math.min(3, me.curse + 1);
      b.last = {kind: "cast", id: lead(b, side).id, target: target?.p ?? (e.hit ? lead(b, 1 - side).p : null)};
    }
    me.chain.push(id);
    me.last = c.suit;
    me.discard.push(id);
    apply(b, side, e, target);
    b.log.push((side ? "Враг: " : "") + c.name + ".");
    return true;
  }
  function swap(b, index) {
    const me = b.sides[0];
    if (!live(b) || b.phase !== "player" || me.swapped || me.hand[index] == null || (!me.pile.length && !me.discard.length)) return false;
    me.discard.push(...me.hand.splice(index, 1));
    me.swapped = true;
    draw(me, 1);
    return true;
  }
  // Class skill once a battle. Damage goes to the enemy hero.
  function skill(b) {
    const me = b.sides[0];
    if (!live(b) || b.phase !== "player" || me.used) return null;
    return duels.skill({...view(b, 0), hp: 1, enemy: 1, used: false});
  }
  function cast(b) {
    const e = skill(b);
    if (!e) return false;
    b.fx = [];
    b.last = {kind: "cast", id: lead(b, 0).id, target: e.hit ? lead(b, 1).p : null};
    apply(b, 0, e, null);
    b.sides[0].used = true;
    b.log.push("Умение: " + classes[b.role].skill + ".");
    return true;
  }
  // Movement: eight directions, walls and units block, every step costs one.
  function reach(b, u, parents = {}) {
    if (!u || u.hp <= 0) return [];
    const seen = new Set([u.p]);
    let edge = [u.p];
    const out = [];
    for (let step = 0; step < u.mv; step++) {
      const next = [];
      for (const p of edge)
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            const q = at2(px(p) + dx, py(p) + dy);
            if (q < 0 || seen.has(q) || !open(b, q)) continue;
            seen.add(q);
            parents[q] = p;
            next.push(q);
            out.push(q);
          }
      edge = next;
    }
    return out;
  }
  const canMove = (u) => u.hp > 0 && !u.moved && !u.used && !u.fresh;
  const canAttack = (u) => u.hp > 0 && !u.used && !u.fresh;
  const inRange = (b, u) => enemiesOf(b, u.side).filter((v) => dist(u.p, v.p) <= u.rng);
  function move(b, id, p) {
    const u = b.units[id];
    if (!live(b) || !u || !canMove(u) || u.side !== (b.phase === "player" ? 0 : 1) || !reach(b, u).includes(p)) return false;
    b.fx = [];
    b.last = {kind: u.side ? "enemy" : "walk", id, target: p};
    u.p = p;
    u.moved = true;
    return true;
  }
  function attack(b, id, p) {
    const u = b.units[id], v = at(b, p);
    if (!live(b) || !u || !canAttack(u) || !v || v.side === u.side || dist(u.p, p) > u.rng) return false;
    if (u.side !== (b.phase === "player" ? 0 : 1)) return false;
    b.fx = [];
    b.last = {kind: "attack", id, target: p};
    hurt(b, v, u.atk, u);
    // A defender strikes back when the attacker stands within its reach.
    if (v.hp > 0 && u.hp > 0 && dist(u.p, v.p) <= v.rng) hurt(b, u, v.atk, v);
    u.used = u.moved = true;
    return true;
  }
  // Damage over time, relics and burning floor at the end of a side's turn.
  function upkeep(b, side) {
    const me = b.sides[side], foe = b.sides[1 - side], enemy = lead(b, 1 - side);
    b.fx = [];
    const total = me.spirit + me.curse;
    if (total) hurt(b, enemy, total);
    if (foe.burn) {
      hurt(b, enemy, foe.burn);
      foe.burn--;
    }
    if (me.relic) lead(b, side).shield += 2;
    for (const u of alive(b)) if (u.side === side && b.terrain[u.p] === "fire") hurt(b, u, 1);
  }
  function refresh(b, side) {
    const me = b.sides[side];
    me.mana = Math.min(5, b.turn + 2) + (b.terrain[lead(b, side).p] === "mana" ? 1 : 0);
    me.chain = [];
    me.last = null;
    me.flame = false;
    me.swapped = false;
    for (const u of alive(b))
      if (u.side === side) {
        u.moved = u.used = u.fresh = false;
      }
    lead(b, side).shield = 0;
  }
  function end(b) {
    if (!live(b) || b.phase !== "player") return false;
    upkeep(b, 0);
    if (!live(b)) return true;
    b.phase = "enemy";
    draw(b.sides[1], 3);
    refresh(b, 1);
    b.queue = ["cards"];
    for (const u of alive(b).filter((u) => u.side === 1).sort((a, c) => px(a.p) - px(c.p) || a.id - c.id)) b.queue.push(u.id);
    return true;
  }
  const foeInfo = (b) => story.page(b.n, b.branch);
  // Score a target: finishing blows first, then the hero, then the strongest attacker.
  function value(b, attacker, v, dmg) {
    if (dmg >= v.hp + v.shield) return 100 + (v.lead ? 1000 : v.atk * 3 + v.max);
    return (v.lead ? 30 : 0) + v.atk * 2 + Math.min(dmg, v.hp + v.shield);
  }
  // The enemy acts one step at a time so the screen can show every move.
  function enemyStep(b) {
    if (!live(b) || b.phase !== "enemy") return null;
    const side = b.sides[1];
    while (b.queue.length) {
      const next = b.queue[0];
      if (next === "cards") {
        const options = side.hand.map((id, i) => ({id, i})).filter(({id}) => price(b, id, 1) <= side.mana && side.chain.length < 4);
        let best = null;
        for (const {id, i} of options) {
          const c = cards[id], e = power(b, id, 1);
          let score = 0, p = null;
          if (c.kind === "unit") {
            const spots = zone(b, 1);
            if (!spots.length) continue;
            const foeLead = lead(b, 0);
            p = spots.sort((a, q) => dist(a, foeLead.p) - dist(q, foeLead.p))[0];
            score = 6 + c.cost * 3;
          } else if (needsTarget(b, id, 1)) {
            const pick = enemiesOf(b, 1).map((v) => ({v, s: value(b, null, v, e.hit)})).sort((a, q) => q.s - a.s)[0];
            if (!pick) continue;
            p = pick.v.p;
            score = 4 + pick.s / 4;
          } else {
            score = 3 + (e.block || 0) / 2 + (e.spirit || 0) * 3 + (e.heal ? Math.min(e.heal, lead(b, 1).max - lead(b, 1).hp) : 0) + (e.draw || 0) * 2 +
              (["relic", "trap", "curse"].includes(c.kind) ? 4 : 0);
          }
          score /= Math.max(1, price(b, id, 1));
          if (!best || score > best.score) best = {i, p, score};
        }
        if (best && play(b, best.i, best.p, 1)) return b.last;
        b.queue.shift();
        continue;
      }
      const u = b.units[b.queue.shift()];
      if (!u || u.hp <= 0) continue;
      const step = act(b, u);
      if (step) return step;
    }
    upkeep(b, 1);
    b.phase = "player";
    b.turn++;
    if (!live(b)) return null;
    draw(b.sides[0], 3);
    refresh(b, 0);
    return null;
  }
  function act(b, u) {
    const c = foeInfo(b);
    const strike = () => {
      const pick = inRange(b, u).map((v) => ({v, s: value(b, u, v, u.atk) - (dist(u.p, v.p) <= v.rng && v.atk >= u.hp ? 20 : 0)}))
        .sort((a, q) => q.s - a.s)[0];
      return pick && attack(b, u.id, pick.v.p) ? b.last : null;
    };
    if (canAttack(u) && inRange(b, u).length) return strike();
    // Banner keepers stay home unless the chapter lets them roam or a foe comes close.
    if (u.lead && !(c.roam && b.turn >= 3) && !enemiesOf(b, 1).some((v) => dist(v.p, u.p) <= 2)) return null;
    if (!canMove(u)) return null;
    const goals = enemiesOf(b, 1);
    const route = reach(b, u);
    if (!goals.length || !route.length) return null;
    const score = (p) => Math.min(...goals.map((v) => Math.max(0, dist(p, v.p) - u.rng) * 10 - (v.lead ? 3 : 0))) +
      (b.terrain[p] === "fire" ? 6 : 0);
    const best = route.sort((a, q) => score(a) - score(q))[0];
    if (score(best) >= score(u.p)) return null;
    move(b, u.id, best);
    const moved = b.last;
    // The strike after a step is shown as its own action.
    if (canAttack(u) && inRange(b, u).length) b.queue.unshift(u.id);
    return moved;
  }
  function rewards(s, n) {
    return (story.rewards[n] || []).filter((id) => !s.owned.includes(id));
  }
  // Victory: first clear opens the next chapter and a reward, the branch choice follows it.
  function claim(s, id, choice) {
    const b = s.battle;
    if (!b || live(b) || lead(b, 1).hp > 0) return false;
    const first = b.n === s.cleared;
    const offer = first ? rewards(s, b.n) : [];
    if (offer.length && !offer.includes(id)) return false;
    const c = story.chapters[b.n];
    if (first && c.choice && choice !== 0 && choice !== 1) return false;
    if (offer.length) s.owned.push(id);
    if (first && c.choice) s.choices[b.n] = choice;
    if (first) s.cleared = Math.min(story.chapters.length, b.n + 1);
    if (b.n === story.chapters.length - 1) s.done = true;
    s.battle = null;
    return true;
  }
  function retreat(s) {
    if (!s.battle) return false;
    s.battle = null;
    return true;
  }
  function changeHero(s, i) {
    if (s.battle || !classes[i]) return false;
    s.active = i;
    return true;
  }
  return {size, cells, cols, rows, px, py, dist, leaders, kinds, suits, cards, classes, story,
    fresh, valid, edit, available, cap, count, owner, pool, page, branch, start, lead, alive, at, live, price, power,
    needsTarget, targets, zone, play, swap, skill, cast, reach, canMove, canAttack, inRange, move, attack, end,
    enemyStep, rewards, claim, retreat, changeHero, profile};
})();
