"use strict";
let R,
  B,
  undo,
  effects = [];
const seq = (n) => Array.from({ length: n }, (_, i) => i),
  cells = seq(54),
  x = (p) => p % 9,
  y = (p) => Math.floor(p / 9);
const pos = (a, b) => (a >= 0 && a < 9 && b >= 0 && b < 6 ? a + 9 * b : -1);
const dist = (a, b) => Math.max(Math.abs(x(a) - x(b)), Math.abs(y(a) - y(b)));
const cross = (p) => cells.filter((q) => Math.abs(x(p) - x(q)) + Math.abs(y(p) - y(q)) === 1);
const around = (p) => cells.filter((q) => dist(p, q) <= 1);
const towards = (p, q, sign = 1) =>
  pos(x(p) + sign * Math.sign(x(q) - x(p)), y(p) + sign * Math.sign(y(q) - y(p)));
function rand(n) {
  R.rng = (Math.imul(R.rng, 1664525) + 1013904223) >>> 0;
  return Math.floor((R.rng / 4294967296) * n);
}
const pick = (a) => a[rand(a.length)];
function sample(a, n) {
  a = [...a];
  let list = [];
  while (a.length && list.length < n) list.push(...a.splice(rand(a.length), 1));
  return list;
}
const has = (i) => Number(R.relics.includes(i)),
  organ = (i) => R.organs.includes(i),
  law = (i) => R.laws.includes(i);
const spec = (i) => R.spec === i,
  land = () => R.route[R.act],
  place = () => lands[land()];
const healHero = (n) => (R.hp = Math.min(R.max, R.hp + n));
function relic(i) {
  if (i === 2) {
    R.max += 8;
    healHero(8);
  }
  R.relics.push(i);
}
const inClassPool=(h,i,rules=6)=>heroes[h].deck ? starterDeck(h,false,rules).includes(i) : Math.floor(i / 12)===h;
const pool = () => seq(76).filter((i) => i >= 48 || inClassPool(R.h,i,R.rules||0));
function starterDeck(h,mastered=false,rules=6) {
  const deck=heroes[h].deck?.slice() || [0, 1, 2, 3, 0, 2].map((n) => 12 * h + n).concat([48, 49, 50, 52]);
  if(rules>=6){
    if(h===3)deck[deck.lastIndexOf(38)]=44;
    if(h===7)deck[deck.indexOf(61)]=11;
    if(h===10)deck[deck.indexOf(38)]=43;
  }
  if(mastered)deck[deck.indexOf(masteryCost(h))]=masteryCards[h];
  return deck;
}
function start(h, seed = Date.now() >>> 0, hard = false, oath = 0, setup = {}) {
  const rules=setup.rules??7, mastered=!!setup.mastered && !setup.daily && rules>=5;
  R = {
    seed, rules, mastered, school:setup.daily ? 0 : setup.school || 0, rank:setup.rank ?? Number(hard), memory:setup.daily?0:setup.memory||0, daily:setup.daily||"",
    rng: seed,
    h,
    hp: heroes[h].stats[0],
    max: heroes[h].stats[0],
    hard,
    act: 0,
    wins: 0,
    kills: 0,
    deck: starterDeck(h,mastered,rules),
    team: [{ i: heroes[h].ally, w: 0 }],
    organs: [],
    laws: [],
    relics: [],
    spec: -1,
    fallen: [],
    events: [],
  };
  if (R.memory) R.deck.push(memories[R.memory][3]);
  R.oath = oath;
  R.vanquished = [];
  if (oath === 1) {
    R.max -= 6;
    R.hp = R.max;
    relic(rand(30));
  }
  R.route = sample(seq(R.rules>=4 ? lands.length : 4), 3);
  if(R.rules>=4) R.judge=pick(finalGods);
  newMap();
  fight("ambush");
}
function newMap() {
  let spots = sample(
    cells.filter((p) => ![19, 25, 20, 10, 28].includes(p)),
    25,
  );
  R.map = { p: 19, seen: [], tiles: { 25: "boss", 20: "event", 10: "camp", 28: "friend" }, wake: 0 };
  for (let kind of [
    "elite",
    "elite",
    "friend",
    "camp",
    "camp",
    "event",
    "event",
    "event",
    "cache",
    "cache",
    ...Array(12).fill("fight"),
  ])
    R.map.tiles[spots.pop()] = kind;
  if (R.rules && (R.act===0 || R.pact?.step===R.act)) R.map.tiles[18]="bond";
  if(R.rules>=5){
    // Keep the story trail and throne fixed. A recruit is always visible, sometimes two steps away.
    const near=sample([10,20,28],3), tiles=R.map.tiles;
    tiles[near[0]]="event";
    tiles[near[1]]="camp";
    tiles[near[2]]="friend";
    if(rand(3)!==0){
      const recruit=pick([1,11,21,29,37]);
      tiles[near[2]]=pick(["cache","fight","event"]);
      tiles[recruit]="friend";
    }
  }
  reveal();
  R.mode = "map";
}
function reveal() {
  const m = R.map;
  m.seen = [...new Set(m.seen.concat(cells.filter((p) => dist(m.p, p) <= 2 + has(14) + Number(R.school===2))))];
}
const pace = () => R.school===4 && !R.map.stepped ? 0 : 6 - has(13) + Number(R.hard) + Number(R.rank>=2) + 2*has(32) + (R.oath === 2 ? 2 : 0);
const smallParty=()=>R.rules>=6 && R.team.length<=1;
const marchReady=()=>R.rules>=6 && R.map.wake<100 && (R.map.steps||0)+Math.abs(x(R.map.p)-7)+Math.abs(y(R.map.p)-2)<=6;
const crownShield=()=>R.rules>=6 ? Math.max(0,6-3*(R.map.objectives||0)) : 0;
function travel(p) {
  let m = R.map;
  if (R.mode !== "map" || !cross(m.p).includes(p)) return;
  m.p = p;
  if(R.rules>=6)m.steps=(m.steps||0)+1;
  m.wake = Math.min(100, m.wake + pace());
  m.stepped=true;
  reveal();
  let k = m.tiles[p];
  if (R.tale) R.tale.trail.push(k || "road");
  delete m.tiles[p];
  if (m.wake >= 100 || k === "boss") return fight("boss");
  if (k==="bond" && R.tale) {
    R.pact ??= {ally:R.team[0]?.i??heroes[R.h].ally,step:0};
    R.pact.waiting=true;
    return;
  }
  if (k==="vault" && R.pact) return fight("secret");
  if (k==="bond")return;
  if (k === "fight" || k === "elite" || (!k && m.wake >= 75 && rand(4) === 0))
    return fight(k === "elite" || (m.wake >= 25 && rand(3) === 0) ? "elite" : "fight");
  if (k === "friend" && R.team.length < (R.pact?.deserted && !R.pact.returned ? 2 : 3)) {
    R.offer = sample(
      seq(companions.length).filter((i) => !R.team.some((t) => t.i === i) && !R.fallen.includes(i) && !(R.pact?.deserted && R.pact.ally===i)),
      3,
    );
    if (R.offer.length) return (R.mode = "friend");
  }
  if (k === "camp") return (R.mode = "camp");
  if (k === "event") {
    R.event = pick(seq(sites.length).filter((i) => !R.events.includes(i)));
    R.events.push(R.event);
    R.offer = [pick(pool()), pick(commonRelics())];
    return (R.mode = "event");
  }
  if (k) offerRelics();
}
function commonRelics(){
  return seq(relics.length).filter(i=>!has(i)&&(i<30 || (R.rules>=4 && i>=resonanceStart && (R.rules>=5 || i<resonanceStart+4))));
}
function offerRelics() {
  R.offer = sample(
    commonRelics(),
    3,
  );
  if(R.rules>=4 && R.offer.length){
    const fits=commonRelics().filter(i=>i>=resonanceStart && R.deck.some(id=>resonanceFor(id)===i-resonanceStart));
    if(fits.length && !R.offer.some(i=>fits.includes(i)))R.offer[0]=pick(fits);
  }
  R.mode = R.offer.length ? "relic" : "map";
}
function choice(i) {
  const mode = R.mode,
    val = R.offer?.[i];
  R.mode = "map";
  switch (mode) {
    case "friend":
      if (i >= 0) R.team.push({ i: val, w: 0 });
      break;
    case "camp":
      if (i === 0) {
        healHero(10);
        R.team.forEach((t) => (t.w = Math.max(0, t.w - 1)));
      }
      if (i === 1) R.mode = "prune";
      if (i === 2) R.map.wake = Math.max(0, R.map.wake - 22);
      break;
    case "prune":
      if (i >= 0) R.deck.splice(i, 1);
      else R.mode = "camp";
      break;
    case "event":
      takeEvent(i);
      break;
    case "reward":
      if (i >= 0) R.deck.push(val);
      else healHero(R.rank>=2?2:4);
      if (R.last === "elite" || R.last === "ambush") offerRelics();
      break;
    case "relic":
      relic(val);
      break;
    case "god":
      if (i === 0) R.organs.push(R.god);
      if (i === 1) R.deck.push(godCard(R.god));
      if (i === 2) R.laws.push(R.god);
      if (!R.act) R.mode = "spec";
      else advance();
      break;
    case "spec":
      R.spec = 3 * R.h + i;
      advance();
      break;
  }
}
function advance() {
  healHero(10);
  if (R.act === 2) return fight("final");
  R.act++;
  newMap();
}
const alive = () => B.units.filter((u) => u.hp > 0),
  allies = () => alive().filter((u) => !u.foe),
  foes = () => alive().filter((u) => u.foe);
const at = (p) => alive().find((u) => u.p === p),
  hero = () => B.units[0],
  byId = (id) => B.units.find((u) => u.id === id);
const tile = (p) => B.terrain[p],
  free = (p) => p >= 0 && p < 54 && !at(p) && !["wall", "pit"].includes(tile(p));
const note = (s) => {
  B.logTurns ??= [];
  B.logTurns.unshift(Math.max(1,B.turn));
  B.logTurns.length = Math.min(40,B.logTurns.length);
  B.log.unshift(s);
  B.log.length = Math.min(40, B.log.length);
};
const fx = (p, msg, color = "#ffc572") => effects.push({ p, msg, color });
function spawn(p, name, pic, [max, atk, mv, range], extra = {}) {
  let u = { id: B.units.length, p, name, pic, max, hp: max, atk, mv, range:range+Number(law(9)), shield: 0, foe: false, ...extra };
  if (!u.foe) {
    u.mv += has(3) + Number(spec(1));
    u.atk += Number(spec(1));
  }
  B.units.push(u);
  return u;
}
function enemy(i, p, boost = 0) {
  let [name, pic, stats, ai] = monsters[i],
    boss = i >= 18;
  let u = spawn(p, name, pic, stats, { foe: true, ai, boss, type: i });
  if (R.oath === 6) u.mv++;
  if (R.oath === 3) u.atk++;
  if (R.oath === 4) u.max += 3;
  u.max += R.act * (boss ? 10 : 2) + boost + (R.hard ? 3 : 0) + (R.rank>=2 ? 2 : 0);
  u.hp = u.max;
  u.atk += Number(law(8)) + Number(R.act === 2) + Number(R.hard) + Number(R.rank>=3) + Number(R.map.wake >= 50);
  return u;
}
function summonStats(i) {
  const stats = [...summons[i][2]];
  stats[0] += spec(4) ? 5 : spec(3) && i === 1 ? 2 : 0;
  stats[1] += 2 * has(10) + (spec(3) && i === 1 ? 2 : 0);
  return stats;
}
function summon(i, p) {
  if (!free(p)) return;
  const [name, pic] = summons[i],
    u = spawn(p, name, pic, summonStats(i), { summon: true });
  u.moved = u.used = true;
  fx(p, "Призыв");
  if (law(1)) {
    allies().forEach((a) => (a.shield += 2));
    foes().forEach((a) => a.atk++);
  }
  enter(u, p);
}
// Missions are an alternate victory condition. Rout remains possible on blocked maps.
const missions = {
  rescue:["Освобождение","Стража держит в плену путника. Встаньте героем на его клетку. Только герой может открыть замок."],
  seal:["Срыв ритуала","Враги проводят ритуал. Чтобы сорвать его, займите обе печати. Можно по очереди, в разные ходы."],
  shrine:["Стражи алтаря","Защитите алтарь от врагов. В конце двух раундов на нём должен стоять боец вашего отряда. Раунды могут идти не подряд."],
  hold:["Последний рубеж","Удерживайте проход три раунда. Во втором и третьем раундах к врагу подойдёт подкрепление."]
};
function setupMission(){
  R.encounters=(R.encounters||0)+1;
  const kind=["rescue","seal","shrine","hold",null][(R.seed+R.encounters)%5];
  if(!kind)return;
  const choose=(column)=>pick(cells.filter(p=>x(p)===column && free(p) && tile(p)!=="mana"));
  const points=kind==="hold"?[]:kind==="seal"?[choose(3),choose(5)]:[choose(kind==="rescue"?6:4)];
  if(points.some(p=>p==null))return;
  for(const p of points)B.terrain[p]=kind==="shrine"?"altar":"floor";
  B.mission={kind,points,progress:0};
}
function missionText(){
  const {kind,progress}=B.mission;
  return {rescue:"Спасите пленника",seal:"Займите печати · "+progress+"/2",
    shrine:"Держите алтарь · "+progress+"/2",hold:"Выживите · "+progress+"/3"}[kind];
}
function missionComplete(roundEnded){
  const m=B.mission;
  if(!m)return false;
  const friendly=p=>at(p)?.foe===false;
  switch(m.kind){
    case "rescue":return m.points.includes(hero().p);
    case "seal":
      m.points=m.points.filter(p=>!friendly(p));
      m.progress=2-m.points.length;
      return !m.points.length;
    case "shrine":
      if(roundEnded && friendly(m.points[0]))m.progress++;
      return m.progress>=2;
    case "hold":
      if(roundEnded)m.progress++;
      return m.progress>=3;
  }
}
function activeResonance(id){
  const i=resonanceFor(id);
  return i>=0 && has(resonanceStart+i);
}
function resolveResonance(id,targets,before){
  const i=resonanceFor(id);
  if(i<0 || !has(resonanceStart+i))return;
  let triggered=false;
  if(i===5 && targets.length>=2){
    B.will++;
    fx(hero().p,"+1 воля");
    triggered=true;
  }
  if(i===4)for(const [u,hp] of before){
    const extra=Math.min(4,Math.max(0,cards[id][4]-(u.max-hp)));
    if(extra){u.shield+=extra;fx(u.p,"+"+extra+" щит");triggered=true;}
  }
  if(i===1 && !B.refunded){
    B.mana++;
    B.refunded=triggered=true;
    fx(hero().p,"+1 мана");
  }
  for(const u of targets){
    if(!u?.hp)continue;
    if(i===0){u.atk++;fx(u.p,"+1 атака");triggered=true;}
    if(i===2 && (tile(u.p)==="fire" || cross(u.p).some(p=>tile(p)==="wall"))){
      harm(u,3);triggered=true;
    }
    if(i===3){harm(u,2);triggered=true;}
    if(i===6 && (u.root||u.stun)){harm(u,3);triggered=true;}
  }
  if(triggered){
    B.combo=relics[resonanceStart+i][0]+" · "+resonances[i][2];
    note(B.combo);
  }
}
function fight(kind) {
  R.mode = "battle";
  undo = null;
  effects = [];
  B = R.b = {
    kind,
    units: [],
    terrain: cells.map(() => "floor"),
    log: [],
    shadows: [],
    turn: 0,
    hand: [],
    draw: sample(R.deck, 99),
    discard: [],
  };
  const h = heroes[R.h],
    a = spawn(19, h.name, -1, h.stats, { hero: true, hp: R.hp, max: R.max });
  if (R.oath === 6) a.mv += 2;
  if(has(30))a.hp=R.hp=Math.max(1,R.hp-3);
  if (R.oath === 7) {
    R.hp = Math.max(1, R.hp - 5);
    a.hp = R.hp;
  }
  a.atk += has(4) + (kind === "final" && R.tale?.vow ? 2 : 0);
  if (R.spec >= 12 && R.spec % 3 === 2) { a.mv++; a.atk++; }
  a.range += has(15);
  R.team.forEach(({ i, w }, j) => {
    let [name, role, pic, stats, skill] = companions[i],
      s = spawn([28, 10, 37][j], name, pic, stats, { mate: i, skill });
    const bond=R.team[j].trust||0;
    s.max += 5 * has(21) - 2 * w + bond*2;
    if(bond>=2)s.atk++;
    s.hp = s.max;
    s.atk += has(29);
  });
  if (has(20)) summon(0, 20);
  if (R.oath === 4) summon(2, 18);
  let group = place()[3],
    elite = kind === "elite";
  if (kind === "ambush") {
    // Keep the original five layouts for archived worlds and the first one for the lesson.
    const variant=R.rules>=5 && Math.imul(R.seed,2654435761)>=0 ? 5 : 0;
    const opening=R.rules>=4 ? variant+((R.seed>>>0)+4)%5 : 0;
    B.opening=opening;
    const {pack,spots}=openings[opening];
    pack.forEach((id,i)=>enemy(id,spots[i]));
  } else if(kind==="secret") {
    R.god=R.pact.debt?6:7;
    enemy(18+R.god,25);
    for(const p of [15,34])enemy(pick(group),p);
    if(R.pact.deserted) {
      const [name,,pic,stats]=companions[R.pact.ally];
      const turncoat=spawn(22,name,pic,stats,{foe:true,ai:"hunt",betrayer:true});
      turncoat.atk++;
    }
  } else if (kind === "boss" || kind === "final") {
    R.god = kind === "final" ? R.judge ?? 5 : R.map.wake >= 100 ? 4 : regionalGods[land()];
    const lord=enemy(18 + R.god, 25, R.map.wake >= 100 ? 6 : 0);
    if(kind==="boss")lord.shield+=crownShield();
    [7, 43, 32, 14]
      .slice(0, kind === "final" ? 4 : 2 + Number(R.act > 0))
      .forEach((p) => enemy(pick(group), p));
  } else {
    const spots=R.rules>=4 ? pick([[22,15,34,41,7,26],[14,33,23,6,43,31],[32,5,40,25,15,22]]) : [22,15,34,41,7,26];
    sample(group, 3 + R.act + Number(elite)).forEach((i, j) =>
      enemy(i, spots[j], elite ? 2 : 0),
    );
  }
  const source=kind==="ambush" ? openings[B.opening].mana : R.rules>=4 ? pick([11,20,21,29].filter(free)) : 21;
  let choices = sample(
    cells.filter((p) => p!==source && free(p) && x(p) >= 2 && x(p) <= 7 && p !== 21 && p !== 30),
    22,
  );
  const scatter = (k, n) => {
    while (n-- && choices.length) B.terrain[choices.pop()] = k;
  };
  scatter("wall", 2);
  scatter("pit", 1);
  scatter("well", 1);
  scatter("altar", 1);
  scatter("ice", 1);
  scatter("shade", 2);
  scatter(place()[4], 4);
  if (R.h === 1 || land() === 2) scatter("grave", 2);
  if (R.h === 2) scatter("briar", 3);
  B.terrain[20] = "floor";
  B.terrain[source] = "mana";
  B.terrain[30] = R.h === 1 ? "grave" : R.h === 2 ? "briar" : "sun";
  allies().forEach((u) => (u.shield = has(9) * 3));
  if (R.tale?.boon === 0) a.shield += 3;
  a.shield += has(33)*5 + (R.school===1 ? 4 : 0);
  if(R.rules>=4 && (kind==="fight" || kind==="elite"))setupMission();
  note(kind === "final" ? "У престола · "+monsters[R.god+18][0] : kind==="ambush" ? "Стража Судьи перекрыла дорогу. Победите всех противников." : "Бой начался.");
  if(kind==="boss" && marchReady() && R.map.p===25){
    a.shield+=5;
    note("Быстрый марш · +5 к щиту героя");
  }
  if(kind!=="ambush" && smallParty())note("Малый отряд · первая карта хода дешевле на 1");
  if(B.mission) note(missionText()+" · награда +3 ОЗ");
  begin();
}
function draw() {
  if (!B.draw.length) {
    B.draw = sample(B.discard, 999);
    B.discard = [];
  }
  if (B.draw.length) B.hand.push(B.draw.pop());
}
function begin() {
  B.turn++;
  B.mana = Math.min(9, 2 + B.turn) + has(0);
  B.will = 3 + has(6) + Number(R.oath === 2);
  if (R.oath === 5 && B.turn === 1) B.mana -= 2;
  B.swaps = 1 + has(8) + Number(R.school===3 && B.turn===1);
  B.will+=2*Number(law(8));
  if(organ(9))hero().shield+=2;
  B.refunded=false;
  if(B.turn>1 && B.mission?.kind==="hold") {
    const p=pick(cells.filter(p=>x(p)>=6&&free(p)&&tile(p)==="floor"));
    if(p!=null)enemy(pick(place()[3]),p);
  }
  B.will+=2*has(30)-Number(B.turn===1 && R.rank>=3);
  if(B.turn===1)B.mana+=2*has(34);
  if (R.h === 6 && B.turn > 1 && B.played <= 1) B.mana += spec(19) ? 4 : 2;
  if (R.h === 9 && allies().length >= 3) B.will += spec(28) ? 2 : 1;
  if (R.tale?.boon === 1 && B.turn === 1) B.mana++;
  B.surveyed = false;
  B.played = 0;
  B.harvest = 0;
  if(R.rules>=6){
    delete B.link;
    B.linkUsed=false;
    B.fresh=[];
    B.linkTargets=[];
  }
  if (B.turn > 1 && (R.h === 2 || land() === 1)) {
    let roots = cells.filter((p) => tile(p) === "briar");
    sample(roots, 3).forEach((p) => {
      let q = pick(cross(p).filter((v) => tile(v) === "floor"));
      if (q != null) B.terrain[q] = "briar";
    });
  }
  if (land() === 2 && B.turn % 3 === 0) {
    let p = pick(cells.filter((q) => tile(q) === "grave" && free(q)));
    if (p !== undefined) {
      B.terrain[p] = "floor";
      enemy(1, p);
    }
  }
  for (let u of allies()) {
    u.moved = !!u.bound;
    u.used = u.cast = u.bound = false;
    if (tile(u.p) === "altar") {
      B.will++;
      if(land()===4 && !(B.turn%2))B.mana+=2;
    }
    if (u.hero) u.shield += 2 * has(25);
    if (B.turn > 1) heal(u, has(16) + (spec(6) ? 2 : 0) + (u.hero && organ(1) ? 3 : 0));
  }
  while (B.hand.length < 5 + Number(has(5) || R.oath === 5) && B.draw.length + B.discard.length) draw();
  foes().forEach(plan);
  B.marks = foes().some((u) => u.boss) ? markRite() : [];
  undo = null;
}
function check(roundEnded=false) {
  R.hp = hero().hp;
  if (R.hp <= 0) {
    R.mode = "lost";
    return true;
  }
  const achieved=missionComplete(roundEnded);
  if (foes().length && !achieved) return false;
  R.lastMission=achieved?B.mission.kind:null;
  if(achieved && R.rules>=6)R.map.objectives=Math.min(2,(R.map.objectives||0)+1);
  R.wins++;
  R.last = B.kind;
  for (let t of R.team)
    if (B.units.some((u) => u.mate === t.i && u.hp <= 0)) {
      t.w++;
      if (t.w >= 3) R.fallen.push(t.i);
    }
  R.team = R.team.filter((t) => t.w < 3);
  healHero(2 + (achieved?3:0) + 4 * has(7) + has(24) * Math.min(6, B.turn));
  if (B.kind==="secret") {
    R.pact.defeated=R.god;
    R.pact.treasure=true;
    R.mode="map";
  }
  else if (B.kind === "final") R.mode = "won";
  else if (B.kind === "boss") {
    R.vanquished.push(R.god);
    R.mode = "god";
  } else {
    R.mode = "reward";
    const available=R.rules && R.last==="elite"?[...pool(),84,85,86,87,88]:pool();
    R.offer = sample(available,3);
    if(R.rules>=4 && R.relics.some(i=>i>=resonanceStart)){
      const matches=available.filter(id=>activeResonance(id));
      if(matches.length && !R.offer.some(id=>activeResonance(id)))R.offer[2]=pick(matches);
    }
  }
  delete R.b;
  return true;
}

function heal(u, n) {
  if (u.hp <= 0 || !n) return;
  let v = Math.min(u.max - u.hp, n);
  if (v > 0) {
    u.hp += v;
    fx(u.p, "+" + v, "#73ffb0");
  }
}
function harm(u, n, source) {
  if (!u || u.hp <= 0 || !n) return;
  let v = Math.min(n, u.shield);
  u.shield -= v;
  n -= v;
  if (n <= 0) {
    fx(u.p, "Щит");
    return;
  }
  u.hp = Math.max(0, u.hp - n);
  fx(u.p, "−" + n, "#ff9379");
  note(u.name + " −" + n + " ОЗ");
  if (u.hero && organ(0)) B.mana++;
  if (u.hp > 0) return;
  if (!u.revived && ((u.hero && organ(2)) || (!u.hero && !u.boss && law(2)))) {
    u.hp = u.hero ? 8 : 1;
    u.revived = true;
    fx(u.p, "Возврат");
    return;
  }
  if (u.hero) {
    B.fatal = {source:source || B.attacker || "Полученный урон", damage:n, turn:B.turn};
    return;
  }
  B.terrain[u.p] = "grave";
  note("Гибель · " + u.name);
  if (organ(4)) hero().atk++;
  if (R.h === 1 && !(R.rules>=6 && u.summon)) {
    B.harvest=(B.harvest || 0)+1;
    if (B.harvest<=2) B.mana++;
    if (!u.foe) hero().shield += 2;
  }
  if (u.foe) {
    if(R.rules>=6 && R.h===1)B.fresh.push(u.p);
    R.kills++;
    B.will += has(19);
    heal(hero(), has(26) * 2 + (R.oath === 7 ? 3 : 0));
  }
  if (spec(5))
    foes()
      .filter((v) => dist(v.p, u.p) <= 1)
      .forEach((v) => harm(v, 3));
}
function hazard(u) {
  if (tile(u.p) === "fire" && (u.foe || (!has(12) && !(u.hero && R.h === 5)))) harm(u, 3, "Огонь");
  if (tile(u.p) === "briar" && (u.foe || R.h !== 2)) harm(u, spec(8) ? 4 : 2, "Шипы");
}
function enter(u, old) {
  if (u.hero && R.h === 10 && dist(old, u.p) >= 3) B.surveyed = true;
  if (!u.foe && ["mana", "well"].includes(tile(u.p))) {
    if (tile(u.p) === "mana") {
      B.mana += 2;
      fx(u.p, "+2 маны", "#7acaff");
    } else heal(u, 5);
    B.terrain[u.p] = "floor";
  }
  hazard(u);
  if (old !== u.p && tile(u.p) === "ice") {
    let p = towards(u.p, old, -1);
    if (free(p)) move(u, p);
  }
}
function move(u, p) {
  let old = u.p;
  u.p = p;
  enter(u, old);
}
function push(u, from, count = 2, dir = -1) {
  if (!u || u.hp <= 0) return;
  for (let i = 0; i < count; i++) {
    let p = towards(u.p, from, dir);
    if (tile(p) === "pit") {
      harm(u, u.hero || u.boss ? 6 : u.hp + u.shield);
      break;
    }
    if (!free(p)) {
      if (tile(p) === "wall") B.terrain[p] = "floor";
      if (at(p) && p !== from) harm(at(p), 2);
      harm(u, 4 + (u.foe ? 4 * has(18) : 0));
      break;
    }
    move(u, p);
    if (u.hp <= 0) break;
  }
}
function swap(a, b) {
  let p = a.p;
  a.p = b.p;
  b.p = p;
  enter(a, p);
  enter(b, a.p);
}
const formed = (u) => R.h === 0 && !u.foe && !u.hero && dist(hero().p, u.p) === 1;
function power(u) {
  return (
    u.atk + (u.foe?0:has(32)*2) +
    (formed(u) || (R.rules && u.hero && R.h===0 && allies().some(v=>v!==u&&dist(v.p,u.p)===1)) ? 2 : 0) +
    (u.hero && R.h === 5 && tile(u.p) === "fire" ? spec(16) ? 6 : 3 : 0) +
    (u.hero && R.h === 8 && foes().some(t => t.root && dist(u.p,t.p) === 1) ? spec(25) ? 6 : 3 : 0) +
    (u.hero && R.h === 10 && B.surveyed ? spec(31) ? 4 : 2 : 0) +
    (tile(u.p) === "sun" || (land() === 0 && tile(u.p) === "grave") ? 2 : 0) +
    (law(3) ? 2 : 0) +
    (u.hero ? (organ(3) ? 2 : 0) + (u.hp * 2 <= u.max ? has(17) * 4 : 0) : 0)
  );
}
const armor = (u) => (R.rules && u.hero && R.h===0 ? 1 : 0) + (R.h === 7 && !u.foe && (u.hero ? allies().some(v=>dist(v.p,u.p)===1) : dist(hero().p,u.p)===1) ? spec(22) ? 4 : 2 : 0) +  (tile(u.p) === "shade" ? 2 : 0) + (formed(u) && spec(0) ? 2 : 0) + (u.hero ? has(1) : 0);
function flanked(v) {
  return around(v.p).some((p) => at(p)?.foe === !v.foe && at(towards(v.p, p, -1))?.foe === !v.foe);
}
function strike(u, v) {
  if (!v || v.hp <= 0 || !u.hp) return;
  let n =
    power(u) +
    (flanked(v) ? 2 + (u.foe ? 0 : 3 * has(22)) : 0) +
    (v.foe && spec(7) && tile(v.p) === "briar" ? 4 : 0) +
    (u.hero && spec(9) && v.hp === v.max ? 5 : 0) -
    (u.hero && organ(3) ? 0 : armor(v));
  note(u.name + " → " + v.name);
  harm(v, Math.max(1, n));
  if (u.hero) for (let p of B.shadows) if (dist(p, v.p) <= (spec(11) ? 2 : 1)) harm(v, spec(11) ? 6 : 3);
  if (!v.hp && law(4)) heal(u, 6);
  if (v.hp && (u.ai === "push" || (u.hero && spec(2)) || (law(0) && dist(u.p, v.p) === 1)))
    push(v, u.p, u.hero && spec(2) ? 2 : 1);
  if (u.ai === "web") v.bound = true;
}
function reachable(u, parents) {
  const list = [u.p];
  let steps = { [u.p]: 0 };
  for (let p of list)
    if (steps[p] < u.mv)
      for (let q of cross(p))
        if (steps[q] == null && free(q)) {
          if (parents) parents[q] = p;
          steps[q] = steps[p] + 1;
          list.push(q);
        }
  return list;
}
function sight(a, b) {
  let n = dist(a, b);
  for (let i = 1; i < n; i++) {
    let p = pos(Math.round(x(a) + ((x(b) - x(a)) * i) / n), Math.round(y(a) + ((y(b) - y(a)) * i) / n));
    if (at(p) || tile(p) === "wall") return false;
  }
  return true;
}
function canHit(u, v) {
  return dist(u.p, v.p) <= u.range && sight(u.p, v.p);
}
const aiText = {
  hunt: "Преследует",
  push: "Удар с толчком",
  shot: "Выстрел",
  web: "Путы",
  blast: "Взрыв крестом",
  slam: "Удар по площади",
  line: "Удар по линии",
};
function plan(u, i) {
  let t = allies().sort((a, b) => dist(u.p, a.p) - dist(u.p, b.p) || a.hp - b.hp)[0];
  u.sleep = u.root = u.stun = false;
  u.target = t.id;
  u.aim = t.p;
  u.order = i + 1;
}
function enemyTurn(id) {
  B.attacker = byId(id).name;
  try { return resolveEnemy(id); } finally { delete B.attacker; }
}
function resolveEnemy(id) {
  let u = byId(id);
  if (!u?.hp || u.sleep || !hero().hp) return [];
  if (u.stun) {
    fx(u.p, "Оглушён");
    return [];
  }
  resolveRite(u);
  if (!hero().hp) return [];
  const fixed = ["shot", "blast", "line", "slam"].includes(u.ai),
    v = byId(u.target);
  let aim = fixed ? u.aim : v.hp ? v.p : hero().p;
  const possible = (p) => dist(p, aim) <= u.range && p !== aim && sight(p, aim);
  if (!u.root && !possible(u.p)) {
    const score = (p) =>
      dist(p, aim) + (possible(p) ? -10 : 0) + (["briar", "fire"].includes(tile(p)) ? 1 : 0);
    let p = reachable(u).sort((a, b) => score(a) - score(b))[0];
    if (p !== u.p) move(u, p);
  }
  if (!u.hp || !possible(u.p)) return [];
  let area = [aim];
  if (u.ai === "slam") area = around(aim);
  if (u.ai === "blast") area = area.concat(cross(aim));
  if (u.ai === "line") {
    const dx = x(aim) - x(u.p),
      dy = y(aim) - y(u.p);
    area = area
      .concat(
        Math.abs(dx) >= Math.abs(dy)
          ? [pos(x(aim), y(aim) - 1), pos(x(aim), y(aim) + 1)]
          : [pos(x(aim) - 1, y(aim)), pos(x(aim) + 1, y(aim))],
      )
      .filter((p) => p >= 0);
  }
  const targets = area.map(at).filter((t) => t && t !== u);
  if (!targets.length) fx(aim, "Мимо");
  targets.forEach((t) => strike(u, t));
  return area;
}
// Forecast and combat use the same rules. No preview can consume run RNG.
function simulate(fn) {
  const orig = R,
    battle = B,
    old = undo,
    queue = effects;
  try {
    R = structuredClone(R);
    B = R.b;
    effects = [];
    return fn();
  } finally {
    R = orig;
    B = battle;
    undo = old;
    effects = queue;
  }
}
function roundHazards(){
  for(const u of alive()){
    hazard(u);
    if(land()===5 && tile(u.p)==="ice")harm(u,2,"Зеркальный лёд");
  }
}
function forecast() {
  return simulate(() => {
    let plans = [];
    for (let u of foes()) {
      const before = allies().map((v) => [v, v.hp]);
      let from = u.p,
        marks = u.boss && !u.stun ? [...B.marks] : [],
        area = marks.concat(enemyTurn(u.id));
      const loss = before
        .filter(([v, hp]) => v.hp < hp)
        .map(([v, hp]) => v.name + " −" + (hp - v.hp) + " ОЗ");
      plans.push({ id: u.id, from, to: u.p, area, loss, victims:before.filter(([v,hp])=>v.hp<hp).map(([v])=>v.p) });
    }
    roundHazards();
    return { plans, health: B.units.map((u) => u.hp) };
  });
}
function endPhase() {
  roundHazards();
  if (!check(true)) begin();
}
function shadow(p) {
  hero().shield += 1;
  B.shadows = [p, ...B.shadows.filter((q) => q !== p)].slice(0, 3);
}
function cost(i) {
  let [, n, , e] = cards[B.hand[i]];
  return Math.max(
    0,
    n -
      (!B.played ? has(31)*2 + has(27) + Number(smallParty() && B.kind!=="ambush") + (spec(10) && i === 0 ? 2 : 0) : 0) -
      (["twins", "summon"].includes(e) ? has(23) : 0),
  );
}
function replace(i) {
  if (!B.swaps || B.hand[i] == null || (!B.draw.length && !B.discard.length)) return;
  undo = null;
  B.swaps--;
  let old = B.hand.splice(i, 1)[0];
  draw();
  B.discard.push(old);
}
// Card text and resolution share the same permanent modifiers.
const spellDamage = (n) => n + 2 * has(11) + (R.oath === 3 ? 2 : 0);
const weakCrush = () => 3 + 2 * has(11);
const spellShield = (n) => n + 3 * has(28);
function cardValues(id) {
  const [, , , e, base] = cards[id];
  if (e === "twins" || e === "summon") {
    const [hp, atk] = summonStats(base);
    return { e, n: base, hp, atk: atk + Number(spec(1)) + (law(3) ? 2 : 0) };
  }
  if (e === "ward" || e === "rally") return { e, n: spellShield(base) };
  const damage = [
    "hit",
    "push",
    "pull",
    "corpse",
    "area",
    "burn",
    "line",
    "drain",
    "leech",
    "stop",
    "wave",
    "root",
    "crush",
  ];
  return { e, n: damage.includes(e) ? spellDamage(base) : base };
}
function play(e, n, p) {
  let u = at(p),
    a = hero(),
    d = spellDamage(n),
    w = spellShield(n);
  switch (e) {
    case "ward":
      u.shield += w;
      break;
    case "push":
    case "pull":
      harm(u, d);
      push(u, a.p, 2, e === "pull" ? 1 : -1);
      break;
    case "twins": {
      let q = cross(p).find(free);
      summon(n, p);
      if (q != null) summon(n, q);
      break;
    }
    case "summon":
      summon(n, p);
      break;
    case "corpse":
      B.terrain[p] = "floor"; // falls through
    case "area":
      foes()
        .filter((v) => dist(p, v.p) <= 1)
        .forEach((v) => harm(v, d));
      break;
    case "rally":
      allies().forEach((v) => (v.shield += w));
      break;
    case "buff":
      u.atk += n;
      break;
    case "again":
      u.moved = u.used = false;
      break;
    case "burn":
      B.terrain[p] = "fire";
      harm(u, d);
      break;
    case "wall":
      B.terrain[p] = "wall";
      break;
    case "kill":
      harm(u, u.hp + u.shield);
      break;
    case "line":
      foes()
        .filter((v) => y(v.p) === y(p))
        .forEach((v) => harm(v, d));
      break;
    case "drain":
    case "leech":
      harm(u, d);
      heal(a, e === "drain" ? 2 : 4);
      break;
    case "blood":
      a.hp -= 3;
      B.mana += n;
      break;
    case "stop":
      u.stun = true;
      harm(u, d);
      break;
    case "graves":
    case "thorns":
    case "grove":
      for (let q of [p, ...cross(p)])
        if (!["pit", "wall"].includes(tile(q))) {
          B.terrain[q] = e === "graves" ? "grave" : "briar";
          let v = at(q);
          if (e === "grove" && v?.foe) {
            v.root = true;
            hazard(v);
          }
        }
      break;
    case "wave":
      foes().forEach((v) => harm(v, d));
      break;
    case "devour":
      B.terrain[p] = "floor";
      heal(a, n);
      a.atk++;
      break;
    case "root":
      u.root = true;
      harm(u, d);
      break;
    case "heal":
      heal(u, n);
      break;
    case "crush":
      harm(u, u.root || u.stun ? d : weakCrush());
      break;
    case "vines":
      foes().forEach((v) => (v.root = true));
      break;
    case "cure":
      allies().forEach((v) => heal(v, n));
      break;
    case "hit":
      harm(u, d);
      break;
    case "jump":
      if (R.h === 3) shadow(a.p);
      move(a, p);
      break;
    case "shade":
      shadow(p);
      break;
    case "swap":
      swap(a, u);
      break;
  }
}
function ability(u) {
  if (u.hero) return [heroes[R.h].skill, heroes[R.h].tip, R.spec >= 12 && R.spec % 3 === 2 ? 1 : 2, heroes[R.h].key || ["ram", "raise", "grove", "shift"][R.h]];
  if (u.skill) return [...skills[u.skill], u.skill];
}
function legal(e, n, p, caster) {
  let t = at(p),
    a = hero(),
    ally = t && !t.foe,
    near = dist(caster.p, p) <= 3;
  switch (e) {
    case "gate": return ally && t !== a;
    case "rewind": return ally && t !== a && (t.moved || t.used);
    case "chart": return free(p) && dist(a.p, p) <= 4;
    case "hymn": return ally;
    case "toll":
    case "salt":
    case "ram":
    case "trap":
      return t?.foe && near;
    case "raise":
    case "corpse":
    case "devour":
      return tile(p) === "grave" && free(p);
    case "grove":
    case "thorns":
    case "graves":
    case "area":
      return !["pit", "wall"].includes(tile(p));
    case "shift":
      return (free(p) && B.shadows.includes(p)) || (t?.foe && dist(a.p, p) <= 4);
    case "shiftAlly":
    case "swap":
      return t && t !== a;
    case "ward":
    case "heal":
    case "buff":
    case "guard":
    case "bell":
    case "again":
    case "rally":
    case "cure":
      return ally;
    case "twins":
    case "summon":
      return free(p) && allies().some((v) => dist(v.p, p) === 1) && (e !== "twins" || cross(p).some(free));
    case "wall":return free(p) && !B.mission?.points.includes(p);
    case "fire":
    case "shade":
    case "jump":
      return free(p);
    case "kill":
      return t?.foe && t.hp <= n;
    case "blood":
      return t === a && a.hp > 3;
    default:
      return t?.foe;
  }
}
function targets(s) {
  let u = byId(s.id),
    actions = {};
  if (!u || u.foe || u.hp <= 0) return actions;
  if (s.card != null || s.skill) {
    let e, n;
    if (s.skill) {
      let ab = ability(u);
      if (!ab || u.cast || ab[2] > B.will) return actions;
      e = ab[3];
    } else {
      if (cost(s.card) > B.mana || bloodPrice(B.hand[s.card])>=hero().hp) return actions;
      [, , , e, n] = cards[B.hand[s.card]];
    }
    for (let p of cells) if (legal(e, n, p, u)) actions[p] = "cast";
  } else {
    if (!u.moved) for (let p of reachable(u)) if (p !== u.p) actions[p] = "walk";
    if (!u.used) for (let v of foes()) if (canHit(u, v)) actions[v.p] = "attack";
  }
  return actions;
}
// Resolve only player actions. The pre-action snapshot keeps terrain and targets
// available even if a hit kills or displaces its victim.
function resolveLink(s,k,p,u,v){
  if(B.linkUsed || !hero().hp)return;
  const prev=undo.b, hit=k==="attack", skill=s.skill && ability(u)[3];
  const effect=s.card!=null ? cards[prev.hand[s.card]][3] : skill;
  const marked=t=>B.linkTargets.includes(t.id);
  const mark=t=>B.linkTargets.push(t.id);
  const was=v && prev.units.find(t=>t.id===v.id);
  switch(R.h){
    case 0:
      if(!hit || !was.root || !v.hp)return;
      harm(v,3);
      break;
    case 1:
      if(skill!=="raise" || !B.fresh.includes(p) || !at(p)?.summon)return;
      at(p).used=false;
      break;
    case 2:
      if(!hit || prev.terrain[p]!=="briar")return;
      B.will++;
      break;
    case 3:
      if(!hit || !u.hero || !B.shadows.some(q=>dist(q,p)<=(spec(11)?2:1)))return;
      u.shield+=4;
      break;
    case 4:
      if(skill!=="toll" || !prev.units.find(t=>t.hero).shield)return;
      B.will++;
      break;
    case 5:
      if(hit)mark(v);
      if(!v?.foe || !marked(v) || !(hit ? prev.terrain[p]==="fire" : tile(p)==="fire" && prev.terrain[p]!=="fire"))return;
      hero().shield+=5;
      break;
    case 6:
      if(skill==="rewind")mark(v);
      if(!hit || !marked(u) || !v.hp)return;
      harm(v,4);
      break;
    case 7:
      if(skill==="gate"){mark(u);mark(v);}
      if(!(hit && marked(u)) && !(skill==="gate" && (u.used || v.used && !v.summon)))return;
      allies().filter(marked).forEach(t=>t.shield+=3);
      break;
    case 8:
      if(!["push","pull","ram"].includes(effect) || !was?.root || !v.hp)return;
      harm(v,3);
      break;
    case 9:
      if(skill==="hymn")allies().filter(t=>dist(t.p,p)<=1).forEach(mark);
      if(!hit || !marked(u) || !v.hp)return;
      harm(v,3);
      break;
    case 10:
      if(!B.surveyed || !hero().used)return;
      hero().shield+=2;
      break;
    default:return;
  }
  const [name,,bonus]=classLinks[R.h];
  B.linkUsed=true;
  B.link=name+" · "+bonus;
  note("✦ "+B.link);
  fx(u.p,"✦ "+name,"#88ffe4");
}
function act(s, p) {
  let k = targets(s)[p],
    u = byId(s.id),
    v = at(p);
  if (!k) return false;
  undo = structuredClone(R);
  delete B.combo;
  delete B.link;
  if (k === "walk") {
    if (u.hero && R.h === 3) shadow(u.p);
    u.moved = true;
    move(u, p);
  } else if (k === "attack") {
    u.used = true;
    strike(u, v);
  } else if (s.card != null) {
    let i = s.card,
      id = B.hand[i];
    B.mana -= cost(i);
    const price=bloodPrice(id)+has(31);
    if(price){
      const lost=Math.min(hero().hp-1,price);
      hero().hp-=lost;
      if(lost){fx(hero().p,"−"+lost,"#ff9983");note("Цена крови · −"+lost+" ОЗ");}
    }
    if(!B.played && organ(8))B.will++;
    B.played++;
    B.hand.splice(i, 1);
    B.discard.push(id);
    note(cards[id][0]);
    const effect=cards[id][3];
    const affected=effect==="rally"||effect==="cure"?allies():
      effect==="vines"||effect==="wave"?foes():
      effect==="line"?foes().filter(t=>y(t.p)===y(p)):
      effect==="area"||effect==="corpse"?foes().filter(t=>dist(t.p,p)<=1):[v];
    const before=resonanceFor(id)===4 ? affected.map(t=>[t,t.hp]) : [];
    play(...cards[id].slice(3), p);
    resolveResonance(id,affected,before);
  } else {
    const origin=u.p;
    let [name, , n, e] = ability(u);
    const tollCount=e==="toll"?foes().filter(t=>dist(t.p,p)<=1).length:0;
    u.cast = true;
    B.will -= n;
    note(name);
    if (e === "toll") {
      foes().filter(t => dist(t.p,p) <= 1).forEach(t => harm(t,(t===v ? 3 : 2) + (spec(12) ? 2 : 0)));
      allies().forEach(t => t.shield += spec(13) ? 3 : 1);
    }
    if (e === "ember") { B.terrain[p] = "fire"; harm(v,spec(15) ? 6 : 3); }
    if (e === "rewind") { v.moved = v.used = false; if (spec(18)) v.shield += 5; }
    if (e === "gate") { for (const t of [v,u]) t.shield += spec(21) ? 6 : 3; swap(u,v); }
    if (e === "salt") {
      for (const t of foes()) if (t === v || (spec(24) && dist(t.p,p) <= 1)) t.root = true;
      harm(v,3);
    }
    if (e === "hymn") for (const t of allies()) if (dist(t.p,p) <= 1) {
      heal(t,3); if (spec(27)) t.shield += 2;
    }
    if (e === "chart") { if (spec(30)) u.shield += 4; move(u,p); }
    if (e === "ram") push(v, u.p);
    if (e === "raise") summon(1, p);
    if (e === "grove") play("grove", 0, p);
    if (e === "shift") {
      u.shield += 3;
      if (v) swap(u, v);
      else {
        B.shadows = B.shadows.filter((q) => q !== p);
        shadow(u.p);
        move(u, p);
      }
    }
    if (e === "guard") v.shield += 5;
    if (e === "pin") {
      v.root = true;
      harm(v, 3);
    }
    if (e === "heal") heal(v, 4);
    if (e === "trap") v.stun = true;
    if (e === "bell") allies().forEach((t) => (t.shield += 2));
    if (e === "fire") B.terrain[p] = "fire";
    if(R.rules && u.hero && u.hp){
      if(e==="ram")for(const a of allies())if(dist(u.p,a.p)<=1)a.shield+=3;
      if(e==="raise" && at(p)?.summon)at(p).moved=false;
      if(e==="grove" && foes().filter(t=>t.root).length>=2)u.shield++;
      if(e==="shift" || e==="rewind")u.used=false;
      if(e==="toll" && tollCount>=3)B.will++;
      if(e==="ember")B.mana+=tile(u.p)==="fire"?2:1;
      if(e==="gate")v.moved=false;
      if(e==="salt")u.shield+=R.rules>=6?3:4;
      if(e==="hymn" && allies().some(t=>t!==v && dist(t.p,p)<=1))allies().forEach(t=>t.shield+=2);
      if(e==="chart" && dist(origin,p)>=3)B.mana+=2;
    }
  }
  if(R.rules>=6)resolveLink(s,k,p,u,v);
  check();
  return true;
}

// Each boss marks a distinct pattern before the player acts. The marks stay fixed.
const rites = [
  ["Кровавый вал", "6 урона по горизонтали."],
  ["Дикое семя", "3 урона в шипах и новые заросли под свитой."],
  ["Зов склепа", "5 урона рядом с могилами. Поднимется мертвец."],
  ["Полдень", "6 урона по вертикали и диагоналям."],
  ["Пир", "5 урона вокруг цели. Лечит босса за каждую жертву."],
  ["Весы суда", "7 урона по клеткам одного цвета. Цвет меняется каждый ход."],
  ["Запах крови","5 урона по кресту вокруг самого раненого союзника."],
  ["Отлив","4 урона и путы на двух полосах прилива. Полосы движутся каждый ход."],
  ["Медное эхо","5 урона кольцом вокруг героя. В центре безопасно."],
  ["Зазеркалье","5 урона по отражениям отряда и соседним клеткам. Плиты покроются льдом."],
  ["Солнечный клинок","7 урона крестом через героя. Уходите по диагонали."],
  ["Тень крыла","6 урона и путы. Опасность чередуется между краями и центром поля."],
];
function markRite() {
  const h = hero().p;
  switch (R.god) {
    case 0:
      return cells.filter((p) => y(p) === y(h) || y(p) === y(B.units[1].p));
    case 1:
      return cells.filter((p) => tile(p) === "briar" || at(p)?.foe === false);
    case 2:
      return [
        ...new Set(
          cells
            .filter((p) => tile(p) === "grave")
            .flatMap(around)
            .concat(h),
        ),
      ];
    case 3:
      return cells.filter((p) => x(h) === x(p) || Math.abs(x(h) - x(p)) === Math.abs(y(h) - y(p)));
    case 4:
      return around(h);
    case 5:
      return cells.filter((p) => p % 2 === B.turn % 2);
    case 6: {
      const target=allies().sort((a,b)=>a.hp/a.max-b.hp/b.max)[0].p;
      return [target,...cross(target)];
    }
    case 7:return cells.filter(p=>y(p)%3===(B.turn-1)%3);
    case 8:return cells.filter(p=>dist(h,p)===1);
    case 9:return [...new Set(allies().flatMap(u=>around(pos(8-x(u.p),y(u.p)))))];
    case 10:return cells.filter(p=>x(p)===x(h)||y(p)===y(h));
    case 11:return cells.filter(p=>(Math.abs(x(p)-4)>2)===Boolean(B.turn%2));
  }
}
function resolveRite(u) {
  if (!u.boss || !B.marks.length) return;
  note(rites[R.god][0]);
  for (let p of B.marks) {
    if(R.god===9 && tile(p)==="floor")B.terrain[p]="ice";
    if (R.god === 1 && tile(p) === "floor") B.terrain[p] = "briar";
    let v = at(p);
    if (!v || v.foe) continue;
    if (R.god===7 || R.god===11)v.bound=true;
    harm(v, [6, 3, 5, 6, 5, 7, 5, 4, 5, 5, 7, 6][R.god], u.name+" · "+rites[R.god][0]);
    if (R.god === 4) heal(u, 5);
  }
  if (R.god === 2) {
    let p = B.marks.find((q) => tile(q) === "grave" && free(q));
    if (p != null) {
      B.terrain[p] = "floor";
      let a = enemy(1, p);
      a.sleep = true;
      a.order = foes().length;
    }
  }
  B.marks = [];
}
function eventChoice() {
  const type = R.event % 5;
  const [card, treasure] = R.offer;
  let base = [
    [relics[treasure][0], relics[treasure][1], "Потерять 4 ОЗ", R.hp <= 4],
    [cards[card][0], describe(card), "+10% пробуждения"],
    ["Покинуть место", "Восстановить 5 ОЗ и снизить пробуждение на 3%.", ""],
  ];
  if (type === 1)
    base[0] = [
      "Разделить жизнь",
      "Увеличить запас здоровья на 5 и восстановить 5 ОЗ.",
      "Удалить последнюю карту из колоды",
      R.deck.length <= 6,
    ];
  if (type === 2) base[1] = ["Короткий путь", "Снизить пробуждение на 30%.", "Потерять 2 ОЗ", R.hp <= 2];
  if (type === 3) base[2] = ["Золотая нить", "Снять все травмы со спутников.", "+4% пробуждения"];
  if (type === 4) base[2] = ["Бросить вызов", "Сразитесь с элитным отрядом за карту и реликвию.", "Немедленный бой"];
  return base;
}
function takeEvent(i) {
  const t = R.event % 5;
  if (i === 0 && t === 1) {
    R.deck.pop();
    R.max += 5;
    healHero(5);
  } else if (i === 0) {
    R.hp -= 4;
    relic(R.offer[1]);
  } else if (i === 1 && t === 2) {
    R.hp -= 2;
    R.map.wake = Math.max(0, R.map.wake - 30);
  } else if (i === 1) {
    R.deck.push(R.offer[0]);
    R.map.wake = Math.min(99, R.map.wake + 10);
  } else if (t === 3) {
    R.team.forEach((a) => (a.w = 0));
    R.map.wake = Math.min(99, R.map.wake + 4);
  } else if (t === 4) fight("elite");
  else {
    healHero(5);
    R.map.wake = Math.max(0, R.map.wake - 3);
  }
}
