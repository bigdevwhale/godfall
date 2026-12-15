// Run against the same source files loaded by the browser. No user state is read.
const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const source=["data","game","story"].map(n=>fs.readFileSync(path.join(__dirname,"..",n+".js"),"utf8")).join("\n");
function testHorizons(){
  const formations=new Set(), worlds=new Set(), judges=new Set();
  for(let i=0;i<150;i++){
    const seed=(i*100003+19)>>>0;
    start(i%11,seed);
    formations.add(foes().map(u=>u.type+"-"+u.p).join());
    R.route.forEach(j=>worlds.add(j));
    judges.add(R.judge);
    assert.equal(B.terrain.filter(t=>t==="mana").length,1);
    const before=JSON.stringify(R);
    start(i%11,seed);
    assert.equal(JSON.stringify(R),before);
  }
  assert.deepEqual([formations.size,worlds.size,judges.size],[10,6,3]);
  const recruits=new Set();
  for(let seed=0;seed<150;seed++){
    start(0,seed,false,0,{rules:4});
    assert.equal(R.map.tiles[28],"friend");
    assert.equal(B.opening,(seed+4)%5);
    assert(!commonRelics().includes(39));
    start(0,seed);
    assert.equal(R.map.tiles[18],"bond");
    assert.equal(R.map.tiles[25],"boss");
    const near=R.map.seen.filter(p=>R.map.tiles[p]==="friend" && Math.abs(x(p)-1)+Math.abs(y(p)-2)<=2);
    assert(near.length);
    near.forEach(p=>recruits.add(p));
  }
  assert(recruits.size>=8);
  for(const h of seq(11)){
    start(h,21,false,0,{mastered:true});
    assert.equal(R.deck.length,10);
    assert(R.deck.includes(masteryCards[h])&&!R.deck.includes(masteryCost(h)));
    start(h,21,false,0,{daily:"2026-12-15",mastered:true,school:1,memory:2});
    assert.deepEqual(R.deck,starterDeck(h));
    assert(!R.mastered&&!R.school&&!R.memory);
  }
  start(0,21,false,0,{rules:3});
  assert.deepEqual(foes().map(u=>u.p),[22,34,14]);
  assert(R.route.every(i=>i<4));
  fight("fight");assert(!B.mission);
  fight("final");assert.equal(R.god,5);

  for(const [index,kind] of Object.keys(missions).entries()){
    start(0,index+4);
    fight("fight");
    assert.equal(B.mission.kind,kind);
    const before=JSON.stringify(R);
    forecast();
    assert.equal(JSON.stringify(R),before);
    hero().hp=20;
    const jump=p=>{
      B.hand=[55]; B.mana=3;
      assert(act({id:0,card:0},p));
    };
    if(kind==="rescue"){
      const p=B.mission.points[0];
      move(byId(1),p);
      assert(!check());
      move(byId(1),28);
      jump(p);
    }else if(kind==="seal"){
      jump(B.mission.points[0]);
      assert.equal(B.mission.progress,1);
      assert.equal(undo.b.mission.progress,0);
      jump(B.mission.points[0]);
    }else if(kind==="shrine"){
      jump(B.mission.points[0]);
      assert.equal(B.mission.progress,0);
      endPhase();assert.equal(B.mission.progress,1);
      endPhase();
    }else{
      const n=foes().length;
      endPhase();assert(foes().length>n);
      endPhase();assert.equal(R.mode,"battle");
      endPhase();
    }
    assert.equal(R.mode,"reward");
    assert.equal(R.lastMission,kind);
    assert.equal(R.hp,25);
    assert(foes().length>0);
  }
  for(const g of [8,9,10,11]){
    start(0,21);
    R.route[0]=g===8?4:5;
    if(g>=10)R.judge=g;
    fight(g>=10?"final":"boss");
    assert.equal(R.god,g);
    assert.equal(foes()[0].name,monsters[18+g][0]);
    assert(B.marks.length>0);
    const pred=forecast();
    foes().forEach(u=>enemyTurn(u.id));roundHazards();
    assert.deepEqual(B.units.map(u=>u.hp),pred.health);
    if(g<10){
      foes().forEach(u=>u.hp=0);check();choice(1);
      assert.equal(R.deck.at(-1),godCard(g));
    }
  }
  start(0,21);
  R.route[0]=4;
  B.terrain[19]="altar";begin();
  assert.equal(B.mana,6);assert.equal(B.will,4);
  R.route[0]=5;B.terrain[19]="ice";roundHazards();assert.equal(hero().hp,33);
  for(const h of seq(11))for(const branch of [0,1]){
    start(h,21);beginStory();
    readPage(0);readPage(0);
    R.mode="map";R.act=1;
    assert.equal(nextPage().id,"crossroads");
    readPage(branch);
    assert.equal(R.deck.at(-1),crossroads[h][3+branch*2]);
    assert(!nextPage());
    R.mode="god";R.vanquished=[0,1,2];R.god=2;
    assert(nextPage().text.includes(crossroads[h][6+branch]));
  }
  for(let school=1;school<=4;school++){
    start(0,21,false,0,{school});
    assert.equal(hero().shield,school===1?4:0);
    assert.equal(R.map.seen.length,school===2?30:20);
    assert.equal(B.swaps,school===3?2:1);
    R.mode="map";travel(10);
    assert.equal(R.map.wake,school===4?0:6);
    assert.equal(pace(),6);
    start(0,21,false,0,{school,daily:"2026-12-15"});
    assert.equal(R.school,0);
  }
  const cast=(id,p)=>{
    B.hand=[id];B.mana=8;
    const before=JSON.stringify(R);
    assert(act({id:0,card:0},p));
    assert.equal(JSON.stringify(undo),before);
  };
  start(0,21);R.relics=[35,36,37,38];
  B.terrain.fill("floor");
  cast(4,19);assert.equal(hero().atk,5);assert.equal(byId(1).atk,4);
  cast(2,20);assert.equal(B.mana,7);
  cast(2,10);assert.equal(B.mana,6);
  B.terrain[15]="wall";
  const v=at(22);v.hp=12;
  cast(49,22);assert.equal(v.p,24);assert.equal(v.hp,7);
  cast(71,24);assert.equal(v.hp,3);
  assert(v.root);
  start(0,21);R.relics=[39,40,41];
  hero().hp-=2;
  cast(33,19);
  assert.equal(hero().shield,2);assert.equal(byId(1).shield,4);
  assert.equal(hero().hp,hero().max);
  const will=B.will;
  cast(51,34);assert.equal(B.will,will);
  cast(51,22);assert.equal(B.will,will+1);
  byId(2).hp=10;
  cast(52,22);assert.equal(byId(2).hp,7);
  byId(2).root=true;
  cast(52,22);assert.equal(byId(2).hp,1);assert(B.combo.includes(relics[41][0]));
  start(0,21);R.organs=[8,9];R.laws=[8,9];fight("ambush");
  assert.equal(B.will,5);assert.equal(hero().shield,2);assert.equal(hero().range,2);
  assert.equal(foes()[0].atk,monsters[1][2][1]+1);
  cast(0,19);cast(0,19);assert.equal(B.will,6);
  console.log("Horizons passed: generation, migration, objectives, bosses, regions, stories, schools, gifts and combinations.");
}
eval(source+"\n("+testHorizons.toString()+")()");
