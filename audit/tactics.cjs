// Run from the project root with node audit/tactics.cjs.
const fs=require("node:fs"), assert=require("node:assert/strict");
function tactics(){
  const hit={id:0}, skill={id:0,skill:true}, mate={id:1};
  function arena(h,rules=6){
    start(h,21,false,0,{rules});
    B.units.length=4;
    B.terrain.fill("floor");
    byId(3).p=52;
    const target=byId(2);
    target.p=20;
    target.max=target.hp=80;
    B.will=10;
    B.mana=15;
    return target;
  }
  function doIt(s,p){
    assert(act(s,p),"illegal action "+[R.h,JSON.stringify(s),p]);
  }
  function combo(s,p,verify){
    const snapshot=JSON.stringify([R,undo,effects]);
    const preview=simulate(()=>{doIt(s,p);return JSON.stringify(R)});
    assert.equal(JSON.stringify([R,undo,effects]),snapshot);
    doIt(s,p);
    assert.equal(JSON.stringify(R),preview);
    assert(B.linkUsed && B.link.startsWith(classLinks[R.h][0]),"link "+R.h);
    assert(!undo.b.linkUsed);
    verify();
    begin();
    assert(!B.linkUsed && !B.link && !B.fresh.length && !B.linkTargets.length);
  }
  assert.equal(heroes.length,classLinks.length);
  let t=arena(0);
  doIt({...mate,skill:true},20);
  combo(hit,20,()=>assert.equal(t.hp,80-3-power(hero())-3));
  t=arena(1);
  t.hp=1;doIt(hit,20);
  combo(skill,20,()=>assert(at(20).summon && !at(20).used && !at(20).moved));
  for(const rules of [5,6]){
    arena(1,rules);
    summon(1,21);
    harm(at(21),100);
    assert.equal(hero().shield,rules===5?2:0);
    assert.equal(B.mana,rules===5?16:15);
  }
  arena(2);
  doIt(skill,20);
  combo(hit,20,()=>{
    assert.equal(B.will,9);
    doIt(mate,20);
    assert(!B.link && B.linkUsed);
    assert.equal(B.will,9);
  });
  arena(3);
  doIt(hit,10);
  combo(hit,20,()=>assert.equal(hero().shield,5));
  arena(4);
  doIt({...mate,skill:true},19);
  combo(skill,20,()=>assert.equal(B.will,10-skills.bell[2]-1));
  for(const [a,b] of [[skill,hit],[hit,skill]]){
    arena(5);
    doIt(a,20);
    combo(b,20,()=>assert.equal(hero().shield,5));
  }
  t=arena(6);
  doIt(mate,20);doIt(skill,28);
  combo(mate,20,()=>assert.equal(t.hp,80-2*power(byId(1))-4));
  for(const first of [true,false]){
    arena(7);
    doIt(first?skill:hit,first?28:20);
    combo(first?hit:skill,first?20:28,()=>assert.deepEqual(allies().map(t=>t.shield),[6,6]));
  }
  t=arena(8);
  B.hand=[49];doIt(skill,20);
  combo({...hit,card:0},20,()=>assert.equal(t.hp,80-3-2-3));
  t=arena(9);
  doIt(skill,19);
  combo(hit,20,()=>assert.equal(t.hp,80-power(hero())-3));
  for(const first of [true,false]){
    arena(10);
    doIt(first?skill:hit,first?22:20);
    combo(first?hit:skill,first?20:22,()=>assert.equal(hero().shield,2));
  }
  arena(10,5);doIt(skill,22);doIt(hit,20);
  assert(!B.link && !hero().shield);
  assert(starterDeck(10,false,5).includes(38) && starterDeck(10).includes(43));
  start(0,21);
  assert.equal(R.rules,6);
  newMap();
  R.map.tiles={25:"boss"};
  travel(25);assert(!R.map.steps);
  for(let p=20;p<=25;p++)travel(p);
  assert.equal(B.kind,"boss");assert.equal(hero().shield,5);
  assert.equal(at(25).shield,6);assert.equal(R.map.steps,6);
  B.hand=[48,48];
  assert.equal(cost(0),cards[48][1]-1);
  doIt({...hit,card:0},19);assert.equal(cost(0),cards[48][1]);
  R.team.push({i:0,w:0});begin();assert.equal(cost(0),cards[48][1]);
  newMap();R.map.tiles={25:"boss"};travel(10);
  assert(!marchReady());
  for(const expected of [3,0,0]){
    fight("fight");
    B.mission={kind:"rescue",progress:0,points:[hero().p]};
    assert(check());assert.equal(crownShield(),expected);
  }
  fight("boss");assert.equal(at(25).shield,0);assert.equal(hero().shield,0);
  newMap();assert.equal(crownShield(),6);assert(marchReady());
  fight("final");assert.equal(at(25).shield,0);
  console.log("11 class links, both orders, forecast, reset, legacy, route and formation bonuses OK");
}
eval(["data.js","game.js","story.js"].map(p=>fs.readFileSync(p,"utf8")).join("\n")+"\n("+tactics.toString()+")()");
