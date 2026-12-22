"use strict";
// Run with node audit/duels.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
let seed = 41;
const rng = Object.create(Math);
rng.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const source=["book-acts.js","duel-story.js","book-world.js","duels.js"].map(file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8")).join("\n");
const [D,story,W,A]=new Function("Math",source+"\nreturn [duels,bookStory,bookWorld,bookActs];")(rng);

const s = D.fresh();
assert(D.valid(s));
assert(!D.start(s, 1));
assert(!D.start(s, 0));
assert(D.choose(s,0,0));
assert(!D.edit(s, 39, 3)); // another class
assert(!D.edit(s, 1, 3)); // third copy
assert(!D.edit(s, 12, 3)); // locked
assert(D.edit(s, null, 3));
assert(!D.start(s, 0)); // incomplete
assert(D.edit(s, 3, null));
assert(D.edit(s, 10, 6));
assert(D.start(s, 0));
const b = s.battle;
assert(!D.edit(s, null, 3));
assert(!D.claim(s, 12));
assert(D.play(b, 0, true));
assert(!D.play(b, 0, true));
assert(D.valid(s));
assert(!D.valid({...s,battle:{...b,hand:[]}}));
assert(!D.valid({...s,owned:[...s.owned,19]}));
assert(!D.valid({...s,decks:[[1,1,1],[],[]]}));
while (D.live(b)) D.end(b);
assert.equal(b.hp, 0);
assert(!D.claim(s, 12));
assert.equal(s.cleared, 0);

for (const [id,c] of D.cards.entries()) {
  const mock={burn:2,block:2,spirit:2,discard:[1,2],last:c.after};
  const combo=D.power(mock,id);
  for(const [k,v] of Object.entries(c.bonus)) {
    if(["grave","riposte","echo","scorch"].includes(k))assert(combo.hit>=2);
    else assert(combo[k]>=(c.base[k]||0)+v);
  }
}
const names=new Set();
for(let i=0;i<27;i++) {
  const chain=[Math.floor(i/9),Math.floor(i/3)%3], id=i%3;
  const [name,extra]=D.triple({chain},id);
  names.add(name);
  for(const [key,v] of Object.entries(extra))assert(D.power({chain},id)[key]>=v);
}
assert.equal(names.size,15);
const old={active:0,cleared:0,owned:s.owned,decks:Array.from({length:3},()=>s.owned.slice()),battle:{
  n:0,turn:2,mana:4,enemy:20,hp:30,block:0,ward:0,spirit:0,last:null,swapped:false,
  hand:s.owned.slice(0,5),pile:s.owned.slice(5),discard:[]
}};
assert(D.valid(old));
const snap=JSON.stringify(old.battle);
D.upgrade(old);
const {field,pack,...legacy}=old.battle;
assert(D.valid(old) && snap===JSON.stringify(legacy));
assert.equal(field.theirs.filter(Boolean).length,1);
assert.deepEqual(pack,old.decks[0]);
assert(D.play(old.battle,0));
assert(D.valid(old));
const hand = {...legacy, hp:30, enemy:22, hand:[1,3,2], last:null, mana:3, turn:1};
assert(D.play(hand,0));
assert(D.play(hand,0));
assert.equal(hand.enemy,12);
assert.equal(hand.mana,0);
assert(!D.play(hand,0));
D.end(hand);
assert.deepEqual([hand.hp,hand.block,hand.last,hand.mana],[30,0,null,4]);
Object.assign(hand,{hp:1,spirit:2,enemy:1,ward:1});
D.end(hand);
assert.equal(hand.hp,1);
assert.equal(hand.enemy,0);

// A hero change stays in the same story. A suspended duel keeps its original deck.
const campaign=D.fresh();
campaign.paths.forEach(p=>p.choices.length=4);
campaign.cleared=campaign.paths[0].cleared=8;
campaign.paths[0].choices.fill(1);
campaign.paths[0].endings=["1111"];
assert(D.valid(campaign));
D.upgrade(campaign);
assert.deepEqual(D.path(campaign).choices,[1,1,1,1,...Array(16).fill(null)]);
assert(D.choose(campaign,8,1));
assert(D.changeHero(campaign,1));
assert.equal(D.path(campaign).cleared,8);
assert.equal(D.leader(campaign),1);
assert(D.start(campaign,8));
assert(!D.changeHero(campaign,0));
const saved=structuredClone(campaign.battle);
assert(D.switchClass(campaign,1));
assert(D.edit(campaign,null,3));
assert(D.valid(campaign));
assert(D.switchClass(campaign,0));
assert.deepEqual(campaign.battle,saved);
assert.deepEqual(D.rewards(campaign,8),[54,55,56]);
assert(D.valid(campaign));
const battle=campaign.battle, idx=battle.hand.findIndex(id=>D.creature(battle,id)), id=battle.hand[idx], lane=(D.cards[id].suit+1)%3;
assert(!D.play(battle,idx,false,3));
assert.deepEqual(battle,saved);
const predicted=D.preview(battle,id,lane);
assert(D.play(battle,idx,false,lane));
assert.deepEqual(battle.field,predicted.field);
assert.equal(battle.field.ours[lane].id,id);
assert(D.valid(campaign));
campaign.battle.field.ours[0]={id:77,atk:3,hp:3};
assert(!D.valid(campaign));

const example={...structuredClone(saved),hand:[54,56,2],enemy:20,mana:5,field:{
  ours:[null,null,null],theirs:[{id:0,atk:2,hp:2},null,null]
}};
const frozen=structuredClone(example);
const forecast=D.preview(example,54);
assert.deepEqual(example,frozen);
assert(D.play(example,0));
assert.deepEqual(forecast.field,example.field);
assert.deepEqual(D.intent(forecast),D.intent(example));
assert.equal(example.burn,2);
assert.equal(D.power({...example,last:1},57).hit,12);
const strike=D.intent(example).hit;
assert(D.play(example,0));
assert.equal(D.intent(example).hit,Math.max(0,strike-3));
assert.deepEqual(example.field.ours,[null,null,null]); // spells never summon
example.field.theirs[0]=null;
assert(D.play(example,0,false,2));
const expectedEnemy=example.enemy-D.outcome(example).damage+D.intent(example).heal;
D.end(example);
assert.equal(example.burn,1);
assert.equal(example.chill,0);
assert.equal(example.field.ours[0],null);
assert.equal(example.field.arrival,2);
assert(example.field.theirs[2]);
assert.equal(example.field.ours[2].atk,1);
assert.equal(example.enemy,expectedEnemy);
const defended=structuredClone(example);
defended.field.theirs[2]=null;
delete defended.field.arrival;
assert(!D.protect(defended,1));
assert(D.protect(defended,2));
const final=D.outcome(defended);
assert.equal(final.absorbed,2);
assert.equal(final.damage,defended.burn+defended.spirit);
assert(D.protect(defended,2));
assert.equal(D.outcome(defended).damage,final.damage+1);
assert(D.protect(defended,2));
D.end(defended);
assert.equal(defended.field.ours[2],null);
assert.equal(defended.hp,example.hp-final.loss);
assert.equal(defended.guard,undefined);

// Difficulty changes health and orders. Level 1 and saves without a level keep the original rules.
{
  const s=D.fresh();
  assert(D.choose(s,0,0));
  const base=W.page(s,0).hp,hits=[];
  for(const level of [0,1,2]){
    assert(D.setLevel(s,level));
    assert(D.start(s,0));
    assert.equal(s.battle.enemy,W.vigor(level,base));
    assert(!D.setLevel(s,1));
    assert(D.valid(JSON.parse(JSON.stringify(s))));
    s.battle.war.order=6;s.battle.war.poison=0;s.battle.n=15;
    hits.push(W.order(s.battle).hit);
    s.battle=null;
  }
  assert(hits[0]<hits[1] && hits[1]<hits[2]);
  assert.equal(W.vigor(1,base),base);
  assert(!D.setLevel(s,3) && !D.valid({...s,difficulty:3}));
  delete s.difficulty;
  assert(D.valid(s) && D.start(s,0));
  assert.equal(s.battle.enemy,base);
  delete s.battle.war.level;
  assert(D.valid(s));
  D.upgrade(s);
  assert.equal(s.difficulty,1);
}

// Each starter must be able to earn the whole collection through legal moves.
function playTurn(b) {
  while (D.live(b)) {
    if((b.role===4 && b.turn===2 && !b.chain.length) || b.role===1 ||
      (b.role===0 && (b.block>=5 || b.turn===4)) ||
      (b.role===2 && b.chain.length && D.cards[b.chain.at(-1)].cost>1) ||
      (b.role===3 && b.discard.length>=5) || (b.role===5 && b.hand.length<=3))D.cast(b);
    if(!D.live(b))break;
    const moves = b.hand.map((id,i)=>{
      const {hit=0,block=0,heal=0,spirit=0,draw=0,mana=0}=D.power(b,id);
      const cost=D.price(b,id);
      const gain=hit+Math.min(block,Math.max(0,D.intent(b).hit-b.block))*.75+
        Math.min(D.maxHp(b)-b.hp,heal)*.84+spirit*Math.min(5,b.enemy/9+1)+draw*1.65+mana*3;
      return {i,cost,score:gain/cost};
    }).filter(m=>m.cost<=b.mana).sort((a,b)=>b.score-a.score);
    if(!moves.length)return D.end(b);
    assert(D.play(b,moves[0].i));
  }
}
const endings=new Set(), encounters=new Set();
for(let i=0;i<16;i++)endings.add(story.ending([...i.toString(2).padStart(4,"0")].map(Number)).name);
assert.equal(endings.size,4);
for(let i=0;i<256;i++)endings.add(story.ending([...i.toString(2).padStart(8,"0")].map(Number)).name);
assert.equal(endings.size,8);
for(let active=0;active<D.classes.length;active++)for(const branch of [0,1]) {
  const run=D.fresh();
  run.active=active;
  for(let n=0;n<D.chapters.length;n++) {
    if(n%2===0)assert(D.choose(run,n,branch));
    encounters.add(story.page(run,n).foe);
    for(let win=0;win<4;win++) {
      let attempts=0;
      do {
        assert(++attempts<100,[active,branch,n]);
        run.battle=null;
        for(const [j,[level]] of W.talents.entries())if(run.atlas.heroes[active].xp>=level)assert(W.train(run,j*2));
        assert(D.start(run,n));
        if(n===0 && win===0){
          const sample=structuredClone(run.battle);
          if(active===2)D.play(sample,0);
          assert(D.cast(sample));
          assert(!D.cast(sample));
        }
        while(D.live(run.battle)) {
          playTurn(run.battle);
          assert(D.valid(run));
        }
      } while(!run.battle.hp);
      const offer=D.rewards(run,n);
      assert.equal(offer.length,n<16?3-win:Number(win===0));
      if(offer.length)assert(!D.claim(run,0));
      assert(D.claim(run,offer[0]));
      assert(!D.claim(run,offer[0]));
      assert(D.valid(run));
    }
  }
  assert.equal(run.owned.filter(i=>i<78).length,60);
  assert.equal(D.path(run).endings.length,5);
  run.active=(active+1)%D.classes.length;
  assert.equal(D.path(run).cleared,0);
  assert.equal(run.cleared,D.chapters.length);
}
assert.equal(encounters.size,60);
// New effects use the same combat resolution in previews and on the actual turn.
const kit={...structuredClone(saved),hand:[6,10,45],mana:5,block:0,enemy:60};
for(let i=0;i<3;i++){
  const before=structuredClone(kit),p=D.preview(kit,kit.hand[0]);
  assert.deepEqual(kit,before);
  assert(D.play(kit,0));
  assert.deepEqual(D.outcome(kit),D.outcome(p));
}
assert.deepEqual(kit.field.ours,[null,null,null]);
assert.deepEqual([kit.war.relic,kit.war.traps,kit.war.curse],[true,1,1]);
assert.equal(D.price(kit,0),2);
const cover=structuredClone(saved);
cover.field.ours[0]={id:79,hp:1,atk:4};
cover.field.theirs=[null,null,null];
assert(D.protect(cover,0));
assert.deepEqual(D.outcome(cover).field.ours[0],{id:79,hp:3,atk:4,reborn:true});
assert.equal(cover.field.ours[0].hp,1);
cover.field.ours[0]={id:15,hp:1,atk:4};
cover.enemy=5;
assert(D.outcome(cover).lethal);
assert(D.end(cover));
assert.equal(cover.enemy,0);
assert.deepEqual(cover.war.dead,[15]);

// Survival counts once per card per victory, including when both copies survive.
const memory=D.fresh();
assert(D.choose(memory,0,0));
for(let i=0;i<11;i++){
  assert(D.start(memory,0));
  const b=memory.battle;
  const unit=D.summon(1,b);
  assert.equal(unit.hp,i>=3?5:4);
  assert.equal(unit.atk,i>=10?2:1);
  if(i<10)b.field.ours=[unit,{...unit},null];
  else b.war.dead.push(1);
  b.enemy=0;
  assert(D.claim(memory,D.rewards(memory,0)[0]));
  assert(D.valid(memory));
}
assert(D.start(memory,0));
assert.deepEqual(memory.atlas.memory[1],{wins:10,ghost:true,first:1,fall:1});
const ghost=memory.battle;
ghost.field.ours[0]=D.summon(1,ghost);
ghost.field.theirs[0]={id:1,atk:6,hp:8};
assert.equal(D.outcome(ghost).field.ours[0].hp,1);
assert(!D.outcome(ghost).field.ours[0].spectral);
assert(ghost.field.ours[0].spectral);
const corrupt=structuredClone(memory);
corrupt.battle.war.stock.pop();
assert(!D.valid(corrupt));

const journey=D.fresh();
function win(n,side,guard=false){
  for(let i=0;i<100;i++){
    journey.battle=null;
    assert(D.start(journey,n,side));
    const b=journey.battle;
    if(guard){
      const idx=b.hand.findIndex(id=>D.creature(b,id)),lane=b.field.theirs.indexOf(null);
      if(idx<0)continue;
      assert(D.play(b,idx,false,lane));
      assert(D.protect(b,lane));
      assert(D.end(b));
    }
    while(D.live(b))playTurn(b);
    assert(D.valid(JSON.parse(JSON.stringify(journey))));
    if(!b.hp)continue;
    const ending=W.page(journey,n).ending;
    assert(D.claim(journey,side==null?D.rewards(journey,n)[0]:undefined));
    assert(D.valid(journey));
    if(side==null)assert.equal(W.page(journey,n).ending,ending);
    return;
  }
  assert.fail("Unwinnable fight "+[n,side]);
}
assert(!W.train(journey,0));
for(let n=0;n<16;n++){
  if(n%2===0)assert(D.choose(journey,n,1));
  win(n);
  if(n===1){
    assert(W.train(journey,0));
    assert(W.buy(journey,13));
    assert(!W.buy(journey,13));
    assert.equal(journey.atlas.ink,1);
  }
  if(n===5)assert(W.train(journey,2));
  if(n===9)assert(W.train(journey,5));
  for(const [i,q] of W.missions.entries()){
    if(n!==q.gate-1)continue;
    for(let k=0;k<30 && !journey.atlas.quests[i];k++)win(0,undefined,i===2);
    assert.equal(journey.atlas.quests[i],1);
    if(i===0){
      assert(D.start(journey,n,i));
      assert(D.switchClass(journey,1));
      assert(D.choose(journey,0,1));
      win(0);win(1);
      assert(!D.start(journey,n,i));
      assert(D.switchClass(journey,0));
      assert(D.valid(journey));
    }
    win(n,i);
    assert.equal(journey.cleared,n+1);
    assert.equal(journey.atlas.quests[i],2);
    assert(!D.start(journey,n,i));
    assert(D.edit(journey,79+i*2,D.deck(journey)[0]));
    assert(!D.edit(journey,79+i*2,D.deck(journey)[0]));
  }
}
assert(journey.atlas.voices.length);
assert(W.coda(D.path(journey),"11111111"));
assert.deepEqual(journey.atlas.quests,[2,2,2]);
assert(D.valid(journey));
assert.equal(D.cards.length,111);
assert(D.cards.every((c,id)=>c.voice || A.lore[id]));
assert.equal(D.chapters.length,40);
for(let n=12;n<=20;n+=4)for(let variant=0;variant<4;variant++){
  const code=Array(n).fill(0);
  code[n-1]=variant>>1;code[n-2]=variant%2;
  endings.add(story.ending(code).name);
}
assert.equal(endings.size,20);
const expanded=D.fresh();
expanded.paths[0].cleared=expanded.cleared=40;
expanded.paths[0].choices.fill(0);
expanded.owned=D.cards.flatMap((c,i)=>!c.legend && D.owner(i)==null?[i]:[]);
expanded.atlas.heroes[0]={xp:40,perks:[0,0,1]};
assert(D.valid(expanded));
// Exercise the actual trigger of each school separately from the campaign AI.
function sampleSchool(i,hand){
  const s=structuredClone(expanded);
  assert(A.recipe(s,i));
  assert(D.start(s,18));
  return {...s.battle,mana:15,hand,hp:20,enemy:100,field:{ours:[null,null,null],theirs:[null,null,null]}};
}
const necro=sampleSchool(0,[2,8]);
D.play(necro,0,false,0);D.play(necro,0,false,0);
assert.equal(necro.field.ours[1].id,2);
assert.equal(necro.spirit,1);
const blood=sampleSchool(1,[0]);
D.play(blood,0);
assert.deepEqual([blood.hp,blood.enemy],[18,92]);
const forest=sampleSchool(2,[1,7]);
D.play(forest,0);D.play(forest,0);
assert(forest.field.ours.some(u=>u?.id===1 && u.atk===2));
const clock=sampleSchool(3,[2]);
assert(D.play(clock,0,true));
assert.equal(clock.mana,16);
const curse=sampleSchool(4,[24,35]);
D.play(curse,0);D.play(curse,0);
assert.equal(D.outcome(curse).damage,curse.spirit+4);
const order=sampleSchool(5,[4]);
D.play(order,0,false,1);
order.block=0;
assert(D.protect(order,1));
const defense=D.outcome(order);
assert(defense.absorbed>0 && defense.damage===defense.absorbed*2);
const mix=sampleSchool(6,[5,10]);
D.play(mix,0);D.play(mix,0);
assert.equal(mix.hp,23);
const mad=sampleSchool(7,[0]);
mad.war.rune=2;
assert.equal(D.power(mad,0).mana,2);
const god=sampleSchool(8,[7,15,30]);
for(let i=0;i<3;i++)D.play(god,0);
assert(god.field.ours[1].ancient && god.war.seals===3);
const vault=structuredClone(expanded);
assert(D.start(vault,0));
Object.assign(vault.battle,{enemy:0,hp:2,burn:7});
vault.battle.field.ours=[0,1,2].map(id=>D.summon(id,vault.battle));
assert(D.claim(vault));
assert([108,109,110].every(id=>vault.owned.includes(id)));
assert(D.valid(vault));
for(let school=0;school<9;school++){
  const s=structuredClone(expanded);
  assert(A.recipe(s,school));
  assert.equal(A.school(s),school);
  for(let n=16;n<40;n++){
    assert(D.start(s,n));
    const b=s.battle;
    assert.equal(b.war.school,school);
    while(D.live(b)){
      const snap=structuredClone(b);
      for(const id of b.hand)D.preview(b,id);
      assert.deepEqual(b,snap);
      playTurn(b);
      assert(D.valid(s),school+" / "+n);
    }
    s.battle=null;
  }
}
const loss=D.fresh();
loss.cleared=16;loss.paths[0]=D.newPath(16);
assert(D.choose(loss,16,0));
assert(D.start(loss,16));
while(D.live(loss.battle))D.end(loss.battle);
assert(D.pass(loss) && D.valid(loss));
assert(D.start(loss,16));
assert.equal(loss.battle.ward,3);
assert(!loss.owned.includes(84));
loss.battle.enemy=0;
assert(D.claim(loss,84) && D.valid(loss));
assert.deepEqual(loss.paths[0].debts,[]);
assert(D.edit(loss,84,0));
assert(D.start(loss,17));
assert.equal(loss.battle.war.imprints[84],0);
assert(D.valid(loss));
expanded.decks[0]=[0,0,1,1,2,2,13,13,25,25,33,33];
expanded.paths[0].friend=1;
for(const [i,[,,stages]] of A.trials.entries()){
  for(const n of stages){
    for(let k=0;;k++){
      assert(k<150,[i,n]);
      assert(D.start(expanded,n,null,i));
      assert(D.valid(expanded));
      while(D.live(expanded.battle))playTurn(expanded.battle);
      if(expanded.battle.hp)break;
      expanded.battle=null;
    }
    assert(D.claim(expanded));
    assert(D.valid(expanded));
  }
}
assert.deepEqual(expanded.atlas.acts.records,[3,3,3]);
// The timed finale must be possible with every suggested deck, without veterans.
for(const [i,[name]] of A.paths.entries()){
  let wins=0;
  for(let r=0;r<150;r++){
    seed=77321*r+5463;
    const s=structuredClone(expanded);
    s.atlas.memory={};
    assert(A.recipe(s,i));
    s.difficulty=2;
    assert(D.start(s,39,null,2));
    assert.equal(s.battle.war.level,1);
    while(D.live(s.battle))playTurn(s.battle);
    wins+=Number(!s.battle.enemy);
  }
  assert(wins>0,name);
  console.log(name,wins+"/150");
}
console.log("40 chapters, 6 classes, 60 opponents, 3 secret bosses, 9 schools, 9 challenges, 15 triples, 20 endings and saves passed.");
