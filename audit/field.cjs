"use strict";
// «Хроника рубежа»: a simple policy plays every chapter for every class. Checks rules, saves and that each chapter can be won.
// Usage: node audit/field.cjs [runs per chapter, default 12]
const fs=require("fs"),path=require("path"),assert=require("assert/strict");
const root=path.join(__dirname,"..");
let seed=1;const rng=Object.create(Math);rng.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const heroes=Array.from({length:12},(_,i)=>({name:"Герой"+i}));
const src=["book-acts.js","duel-story.js","book-world.js","duels.js","field-story.js","field-duel.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("\n");
const F=new Function("Math","heroes",src+";return fieldDuel;")(rng,heroes);
// Simple player policy: play affordable cards (units near front, spells at best target), then units advance and attack.
function playerTurn(b){
  for(let guard=0;guard<20;guard++){
    const me=b.sides[0];
    const opts=me.hand.map((id,i)=>({id,i})).filter(o=>F.price(b,o.id)<=me.mana);
    if(!opts.length)break;
    const o=opts.sort((a,c)=>F.cards[c.id].cost-F.cards[a.id].cost)[0];
    const t=F.targets(b,o.id);
    let p=null;
    if(F.cards[o.id].kind==="unit"){if(!t.length)break;p=t.sort((a,c)=>F.px(c)-F.px(a))[0];}
    else if(F.needsTarget(b,o.id)){p=F.lead(b,1).p;const kill=F.alive(b).find(u=>u.side===1&&!u.lead&&u.hp+u.shield<=F.power(b,o.id).hit);if(kill)p=kill.p;}
    if(!F.play(b,o.i,p))break;
    if(!F.live(b))return;
  }
  if(!b.sides[0].used && b.turn>=3)F.cast(b);
  for(const u of F.alive(b).filter(u=>u.side===0)){
    if(!F.live(b))return;
    const strike=()=>{const vs=F.inRange(b,u);if(!vs.length||!F.canAttack(u))return false;const v=vs.sort((a,c)=>Number(!!c.lead)-Number(!!a.lead)||a.hp-c.hp)[0];return F.attack(b,u.id,v.p);};
    if(strike())continue;
    if(u.lead && b.turn<4)continue;
    if(F.canMove(u)){const goal=F.lead(b,1);const r=F.reach(b,u);if(r.length){const best=r.sort((a,c)=>F.dist(a,goal.p)-F.dist(c,goal.p))[0];if(F.dist(best,goal.p)<F.dist(u.p,goal.p))F.move(b,u.id,best);}}
    strike();
  }
}
function run(s,n){
  assert(F.start(s,n));const b=s.battle;
  while(F.live(b)&&b.turn<40){playerTurn(b);if(!F.live(b))break;assert(F.end(b));let k=0;while(F.enemyStep(b)){assert(k++<200);}}
  return {win:F.lead(b,1).hp<=0,turn:b.turn,hp:F.lead(b,0).hp};
}
const wins=[];
const N=Number(process.argv[2])||12;
for(let role=0;role<6;role++){
  const row=[];
  for(let n=0;n<8;n++){let w=0,t=0;for(let r=0;r<N;r++){seed=r*7919+n*104729+role*31;const s=F.fresh();s.active=role;s.cleared=n;s.choices=s.choices.map((_,i)=>(r>>i)&1);const res=run(s,n);w+=res.win;t+=res.turn;JSON.parse(JSON.stringify(s));assert(F.valid(s));}row.push(String(Math.round(100*w/N)).padStart(3)+"%/"+(t/N).toFixed(1));}
  console.log("class",role,row.join(" "));
  wins.push(row);
}
for(let n=0;n<8;n++)assert(wins.some(row=>parseInt(row[n])>0),"chapter "+(n+1)+" was never won");
console.log("8 chapters, 6 classes, saves and rules passed.");
