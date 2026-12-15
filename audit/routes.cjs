// node audit/routes.cjs [rules=6] [worlds=40] [offset=20] [stride=1] [direct|recruit|pair]
// Both routes use the same test.cjs player. Do not mix results across different world samples.
const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const read=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const tests=read("test.cjs");
const bot=tests.slice(tests.indexOf("function tactic("),tests.indexOf("let stats"));
function compare(){
  const rules=Number(process.argv[2]||6), count=Number(process.argv[3]||40);
  const offset=Number(process.argv[4]||20), stride=Number(process.argv[5]||1);
  const routes=process.argv[6]?[process.argv[6]]:["direct","recruit"];
  function detour(){
    const d=p=>Math.abs(x(p)-1)+Math.abs(y(p)-2);
    const dest=R.map.seen.filter(p=>R.map.tiles[p]==="friend"&&d(p)<=2).sort((a,b)=>d(a)-d(b))[0];
    if(dest==null)return [];
    return d(dest)===2?[cross(19).find(q=>cross(q).includes(dest)&&q!==18),dest]:[dest];
  }
  for(const route of routes){
    const row={rules,route,count,wins:0,rounds:0,links:0,missions:0};
    const scores=[];
    for(const h of seq(heroes.length)){
      let wins=0;
      for(const index of seq(count)){
        start(h,(offset+Math.imul(index,stride))>>>0,false,0,{rules});
        beginStory();readPage(0);readPage(0);
        let path=[];
        for(let step=0;step<300;step++){
          const chapter=nextPage();
          if(chapter){readPage(chapter.buttons.length===1?0:(index+step)%2);continue;}
          if(["won","lost"].includes(R.mode))break;
          if(R.mode==="map"){
            const p=R.map.p;
            if(route==="recruit" && !R.map.stepped && R.team.length<3)path=detour();
            travel(path.length?path.shift():y(p)>2?p-9:y(p)<2?p+9:p+1);
          }else if(R.mode==="battle"){
            row.rounds++;
            for(let action=0;action<48 && R.mode==="battle";action++){
              const m=tactic();
              if(!m)break;
              assert(act(...m));
              if(B.link)row.links++;
            }
            if(R.mode==="battle"){
              for(const v of foes())enemyTurn(v.id);
              endPhase();
            }
            if(R.mode==="reward" && R.lastMission)row.missions++;
          }else{
            choice(R.mode==="event"?2:R.mode==="god"?1:R.mode==="reward"||R.mode==="friend"&&route==="pair"?-1:0);
          }
        }
        assert(["won","lost"].includes(R.mode));
        if(R.mode==="won")wins++;
      }
      scores.push(wins);
      row.wins+=wins;
    }
    console.log(JSON.stringify({...row,scores}));
  }
}
eval(["data.js","game.js","story.js"].map(read).join("\n")+"\n"+bot+"\n("+compare.toString()+")()");
