"use strict";
// Compare play policies on the same initial seeds. Each fight starts without earned talents or veterans.
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
let seed;
const rng=Object.create(Math);
rng.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const source=["book-acts.js","duel-story.js","book-world.js","duels.js"].map(file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8")).join("\n");
const [D,W]=new Function("Math",source+";return [duels,bookWorld];")(rng);

function play(role,n,branch,sample,deck,first) {
  seed=(sample+4421)*3153+234023*n+197814*branch+50*role;
  const s=D.fresh();
  s.difficulty=Number(process.env.LEVEL??1);
  s.active=role;
  s.cleared=s.paths[role].cleared=n;
  s.paths[role].choices.fill(branch);
  if(deck) {
    for(const id of deck)if(!D.available(s,id))s.owned.push(id);
    s.decks[role]=deck;
    assert(D.valid(s));
  }
  assert(D.start(s,n));
  return fight(s.battle,role,first);
}
function fight(b,role,first=false){
  while(D.live(b)) {
    if(role===4 && b.turn===2 && !b.chain.length || role===1 && b.turn===1 ||
      role===0 && (b.block>=5 || b.turn===4) || role===2 && b.chain.length && D.cards[b.chain.at(-1)].cost>1 ||
      role===3 && b.discard.length>=5 || role===5 && b.hand.length<=3)D.cast(b);
    if(!D.live(b))break;
    const incoming=D.intent(b).hit;
    const moves=b.hand.map((id,i)=>{
      const {hit=0,block=0,heal=0,spirit=0,draw=0,mana=0}=D.power(b,id),cost=D.price(b,id);
      const gain=hit+Math.min(block,Math.max(0,incoming-b.block))*.75+Math.min(D.maxHp(b)-b.hp,heal)*.84+
        spirit*Math.min(5,b.enemy/9+1)+draw*1.65+mana*3;
      return {i,cost,score:gain/cost};
    }).filter(m=>m.cost<=b.mana);
    if(!first)moves.sort((a,b)=>b.score-a.score);
    if(moves.length)assert(D.play(b,moves[0].i));
    else D.end(b);
  }
  return {win:Number(!!b.hp),turn:b.turn};
}
// Match the original comparison through chapter 16, then test the new volumes.
function campaign(mode,length,runs){
  const firstWins=Array(length).fill(0);
  let flawless=0;
  for(let role=0;role<6;role++)for(let r=1;r<=runs;r++){
    const s=D.fresh();
    s.active=role;
    if(mode==="cheap")s.decks[role]=[0,0,1,1,2,2,5,5,9,9,10,10];
    let perfect=true;
    for(let n=0;n<length;n++){
      if(n%2===0)assert(D.choose(s,n,(((r*73)%256)>>((n/2)%8))%2));
      for(const [j,[level]] of W.talents.entries())if(n===level)assert(W.train(s,j*2));
      if(mode==="hound" && n===8)s.decks[role]=[0,0,1,1,2,2,13,13,25,25,33,33];
      for(let retry=0;;retry++){
        assert(retry<300,[role,n,mode]);
        seed=(r+4421)*3153+234023*n+197814*retry+50*role;
        assert(D.start(s,n));
        if(!fight(s.battle,role).win){perfect=false;s.battle=null;continue;}
        if(!retry)firstWins[n]++;
        const offer=D.rewards(s,n);
        assert(D.claim(s,offer.find(i=>[13,25,33].includes(i))??offer[0]));
        break;
      }
    }
    assert(D.valid(s));
    if(perfect)flawless++;
  }
  const total=runs*6,rate=x=>(100*x/total).toFixed(1)+"%";
  console.log(mode,total,"runs of",length,"flawless",rate(flawless),"last four on first try",rate(firstWins.slice(-4).reduce((a,b)=>a+b)/4));
}
if(process.argv[2]==="campaign"){
  for(const mode of ["starter","cheap","hound"])campaign(mode,16,64);
  for(const mode of ["starter","hound"])campaign(mode,40,16);
  process.exit(0);
}
const samples=Number(process.argv[2])||40;
function bench(name,from,to,deck,first=false) {
  let total=0,wins=0,turns=0;
  const series=[];
  for(let n=from-1;n<to;n++) {
    let count=0;
    for(let k=0;k<6;k++)for(let branch=0;branch<2;branch++)for(let i=0;i<samples;i++){
      const b=play(k,n,branch,i,deck,first);
      total++;wins+=b.win;count+=b.win;turns+=b.turn;
    }
    series.push((100*count/(12*samples)).toFixed(1));
  }
  console.log(name,total,(100*wins/total).toFixed(1)+"%",(turns/total).toFixed(2)+" turns",series.join(" "));
}
bench("First affordable 1–4",1,4,null,true);
bench("Starter 1–16",1,16);
bench("Starter 13–16",13,16);
bench("One mana 13–16",13,16,[0,0,1,1,2,2,5,5,9,9,10,10]);
bench("Spells and traps 13–16",13,16,[0,0,1,1,2,2,17,17,25,25,33,33]);
bench("Hound and traps 13–16",13,16,[0,0,1,1,2,2,13,13,25,25,33,33]);
