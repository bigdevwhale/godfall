"use strict";
// Permanent discoveries live beside the bounded archive. Replaying a world
// can unlock a new ending, but cannot farm marks for the same victory.
let rank=0, memory=0, lesson=null, dailyOffer;
function records(){
  if(!library.records){
    library.records={runs:0,wins:0,kills:0,battles:0,best:0,heroes:[],gods:[],days:[],medals:[],stories:[],allies:[],secrets:[],last:""};
    for(const entry of [...library.runs].reverse())record(entry);
  }
  return library.records;
}
function record(book){
  const r=library.records;
  const best=masteryScores(r);
  best[book.h]=Math.max(best[book.h],Math.min(3,book.wins||0));
  if(r.last===book.id)return;
  r.last=book.id;
  const add=(list,v)=>{if(!list.includes(v))list.push(v)};
  if(book.gods?.length){
    r.schools??=library.runs.filter(b=>b.gods?.length).map(b=>b.h);
    add(r.schools,book.h);
  }
  if(book.mode==="won"){
    if(!r.judges && r.wins)r.legacyJudge=true;
    r.judges??=[];
    add(r.judges,book.judge??5);
  }
  r.runs++;r.battles+=book.wins;r.kills+=book.kills;
  r.best=Math.max(r.best,book.wins);
  r.party=Math.max(r.party||0,book.party||0);
  add(r.stories,book.tale.caseId);
  for(const g of book.gods||[])add(r.gods,g);
  if(book.companion!=null)add(r.allies,book.companion);
  if(book.secret!=null)add(r.secrets,book.secret);
  if(book.mode==="won"){
    r.wins++;
    add(r.heroes,book.h);
    if(book.daily)add(r.days,book.daily);
  }
  for(const [key,,,achieved] of achievements(r,book))if(achieved)add(r.medals,key);
}
function achievements(r,b={}){
  return [
    ["ink","Первая запись","Завершить поход",r.runs>0],
    ["blood","Кости престола","Сразить первого бога",r.gods.length>0 || r.wins>0],
    ["dawn","Рассвет","Победить Судью",r.wins>0],
    ["party","У одного огня","Закончить поход с тремя спутниками",b.party===3],
    ["seal","Собрание дел","Открыть все 12 дорожных историй",r.stories.length===mysteries.length],
    ["river","Подземная река","Одолеть тайного стража",r.secrets.length>0],
    ["two","Оба берега","Встретить обоих тайных стражей и победить",r.secrets.length>=2],
    ["day","Один день","Выиграть ежедневное испытание",r.days.length>0],
    ["night","За затмением","Победить на третьем уровне сложности или выше",b.mode==="won" && b.rank>=2],
    ["faith","Беречь своих","Победить без потерь спутников",b.mode==="won" && b.lost===0],
    ["steel","Упрямство","Победить в десяти боях одного похода",r.best>=10],
    ["all","Одиннадцать имён","Победить каждым классом",r.heroes.length===11]
  ];
}
function libraryMenu(){
  const r=records();
  const today=dailySetup();
  const links=[
    ["lesson",["lands",4],"Обучение","Учебная засада"],
    ["today",[today.h,0],"Испытание дня",today.daily],
    ["memory",["trace2",1],"Наследие",memories[memory][0]],
    ["honors",["world",2],"Достижения",r.medals.length+" из "+achievements(r).length],
    ["codex",["trace",2],"Энциклопедия","Боги, земли, спутники"],
    ["archive",["world",4],"Летопись",library.runs.length+" из 24"],
    ["settings",["road",2],"Настройки","Текст и управление"],
    ["transfer",["lands",5],"Сохранения","Экспорт и импорт"]
  ];
  const tiles=links.map(([key,plate,name,caption])=>btn(key,
    painting(plate,name)+"<span><b>"+name+"</b><small>"+caption+"</small></span>",
    "hall-link","",false,name+" · "+caption));
  showModal("Чертог памяти",'<div class="hall">'+tiles.join("")+'</div>',true);
}
function hallPage(title,body){
  showModal(title,body,true,screen==="home"?btn("hall","Чертог памяти","secondary"):btn("close","К итогам","secondary"));
}
const medalArt={
  ink:["world",4],blood:["world",2],dawn:["world",5],party:["lands",4],
  seal:["trace",2],river:["road2",3],two:["trace2",3],day:["road",5],
  night:["world",0],faith:["road2",4],steel:["road",2],all:["world",3]
};
function honors(){
  const r=records(),list=achievements(r);
  const counters={seal:[r.stories.length,mysteries.length],two:[r.secrets.length,2],steel:[r.best,10],all:[r.heroes.length,11],party:[r.party||0,3]};
  const panels=list.map(([id,n,t])=>{
    const won=r.medals.includes(id),[count,total]=counters[id]||[0,1];
    const label=won?"✓ Получено":Math.min(count,total)+" / "+total;
    return '<article class="medal '+(won?"earned":"")+'">'+plateButton(medalArt[id],n,"medal-art")+
      '<div><small>'+label+'</small><h3>'+n+'</h3><p>'+t+'</p></div></article>';
  });
  hallPage("Достижения",'<div class="tally"><span>Походов · '+r.runs+'</span><span>Побед · '+r.wins+'</span><span>Врагов · '+r.kills+'</span><span>Боёв выиграно · '+r.battles+'</span></div>'+
    '<p class="medal-count">Знаков · '+r.medals.length+' из '+list.length+'　 Лучший поход · '+r.best+' побед</p>'+
    '<div class="medals">'+panels.join("")+"</div>");
}
function masteryScores(r=records()){
  if(!r.mastery){
    r.mastery=heroes.map(()=>0);
    for(const book of library.runs)r.mastery[book.h]=Math.max(r.mastery[book.h],Math.min(3,book.wins||0));
  }
  return r.mastery;
}
const masteryProgress=h=>masteryScores()[h];
const masteryEnabled=h=>masteryProgress(h)>=3 && !!library.training?.includes(h);
function masteryChoice(h,source){
  const score=masteryProgress(h),id=masteryCards[h],active=masteryEnabled(h);
  const original="«"+cards[masteryCost(h)][0]+"»";
  return btn("mastery-"+h+"-"+source,"<b>"+heroes[h].name+" · "+(score<3?score+" / 3":active?"✓ В колоде":"Заменить "+original)+"</b>"+
    cards[id][0]+" · "+cards[id][1]+" маны · "+withBaseRules(()=>cardText(id))+
    (active?" · Вернуть "+original:""),"oath training","",score<3,"",active);
}
function progressSummary(){
  const entry=R.progress, score=masteryProgress(R.h), marks=records().medals.length;
  const next=memories.find(([,,n])=>n>marks);
  const title=entry?.unlocks?.length?"Открыто · "+entry.unlocks.join(" · "):
    next?"До карты «"+next[0]+"» · "+marks+" / "+next[2]+" знаков":"Все карты наследия открыты";
  return btn("memory","<b>"+title+"</b><span>"+(entry?.earned?"+"+entry.earned+" ★ · ":"")+"Мастерство "+score+"/3 · Наследие ›</span>","progress-link");
}
function schoolProgress(){
  const r=records();
  return new Set([...r.heroes,...(r.schools||[]),...library.runs.filter(b=>b.gods?.length).map(b=>b.h)]).size;
}
function selectedSchool(){
  const i=library.school;
  return traditions[i] && schoolProgress()>=traditions[i][2]?i:0;
}
function chooseGift(){
  const n=records().medals.length, progress=schoolProgress();
  const schools=traditions.map(([name,desc,need],i)=>btn("school-"+i,
    "<b>"+(selectedSchool()===i?"✓ ":"")+name+"</b>"+desc+
    (progress<need?" · нужно классов "+need:""),"oath","",progress<need)).join("");
  const h=screen==="home"?chosen:R.h;
  hallPage("Наследие","<h3>Мастерство класса</h3><p>Выиграйте 3 боя за один поход этим героем. После завершения похода можно заменить «"+cards[masteryCost(h)][0]+"» в стартовой колоде. Бонусы действуют в новых походах, кроме испытания дня.</p>"+masteryChoice(h,"memory")+
    "<h3>Школа отряда · "+progress+" / 11</h3><p>Каждый класс приносит один знак школы, если за поход он победил хотя бы одного бога земли. Знак появится в конце похода. Выберите одну школу и одну карту для новых походов.</p>"+schools+"<h3>Карта наследия</h3>"+'<p>У вас '+n+' знаков. Каждое достижение даёт один знак. Выберите одну дополнительную карту для новых походов. Знаки остаются у вас.</p>'+
    memories.map(([name,desc,need,id],i)=>btn("gift-"+i,"<b>"+(i===memory?"✓ ":"")+name+"</b>"+
      (id?withBaseRules(()=>cardText(id))+" · мана "+cards[id][1]:desc)+(n<need?" · нужно знаков "+need:""),"oath","",n<need)).join(""));
}
// Card descriptions normally reflect active run modifiers.
function withBaseRules(fn){
  const prior=R;
  try { R={relics:[],organs:[],laws:[],spec:-1,oath:0};return fn(); }finally{R=prior;}
}
function dailySetup(date=new Date()){
  const daily=date.toISOString().slice(0,10), seed=(Math.imul(Math.floor(date.getTime()/86400000),2654435761)>>>0);
  return {daily,seed,h:seed%heroes.length,oath:(seed>>>8)%3,rank:1+(seed>>>12)%2,memory:0};
}
// The same painted scene identifies each rule in selection, daily and run details.
const trialArt=[[10,0],[1,2],["world",0],["lands",0]];
const oathArt=[["road2",5],[5,1],[6,2],["realms",0],["lands",1],[3,1],["lands",3],["road2",3]];
const oathLocked=i=>i>=3&&!unlocked.includes(i-3);
function rulePicker(isOath){
  const rules=isOath?oaths:trials, plates=isOath?oathArt:trialArt;
  const selected=isOath?oath:rank;
  function option([name,description],i){
    const locked=isOath&&oathLocked(i);
    const label=locked?"Победите босса «"+monsters[15+i][0]+"»":description;
    const [gift,price]=isOath&&!locked?label.split(/\. |, но |, (?=враги)/):[label];
    const text=price?gift+'<span class="costline">Цена · '+price+"</span>":gift;
    return btn((isOath?"oath-":"trial-")+i,painting(plates[i],name)+
      '<span class="rule-copy"><b>'+name+(i===selected?" "+ic("check"):"")+'</b>'+text+'</span>',
      "rule-choice","",locked,name+". "+label,i===selected);
  }
  function group(locked){
    const rows=rules.map((rule,i)=>(isOath&&oathLocked(i))===locked?option(rule,i):"").join("");
    return rows?(locked?"<h3>Закрытые клятвы</h3>":"")+'<div class="rule-group">'+rows+"</div>":"";
  }
  showModal(isOath?"Клятвы":"Сложность",group(false)+group(true),true);
}
function runRules(level,vow){
  const row=([name,description],plate)=>'<div class="rule-summary">'+plateButton(plate,name,"rule-picture")+
    '<div><b>'+name+'</b><p>'+accent(description)+'</p></div></div>';
  return row(trials[level],trialArt[level])+row(oaths[vow],oathArt[vow]);
}
function offerDaily(){
  const d=dailyOffer=dailySetup(),h=heroes[d.h],won=records().days.includes(d.daily);
  const ongoing=save?.daily===d.daily;
  showModal("Испытание дня",'<article class="daily"><div>'+plateButton([d.h,0],h.name,"daily-art")+
    '<small>'+d.daily+" · мир "+d.seed+'</small></div><div><h3>'+h.name+'</h3>'+runRules(d.rank,d.oath)+
    '<p>Победите Судью без школы и карты наследия. Новый мир откроется в полночь по UTC.</p>'+
    (won?'<p class="day-won">✓ Испытание пройдено</p>':"")+
    (save&&!ongoing?'<p class="costline">Будет заменён поход «'+savedPlace()+'».</p>':"")+'</div></article>',true,
    row([btn("hall","Назад","secondary"),primary("daygo",ongoing?"Продолжить":save?"Заменить поход":"Начать")]));
}
const exercises=[
 ["cell-21","Шагните на голубой источник. Он даёт 2 маны."],
 ["cell-22","Ударьте стоящего рядом Мертвеца."],
 ["card-0","Выберите «Осколок». Синий кристалл показывает цену."],
 ["cell-22","Добейте раненого врага картой."],
 ["skill","Выберите Натиск. Умения расходуют общую волю."],
 ["cell-14","Оттолкните врага с подсвеченной клетки."],
 ["intent-3","Нажмите на портрет Культиста. Кого он ранит?"],
 ["protect","Рея потеряет 3 ОЗ. Выберите карту щита или Рею, чтобы уйти."],
 ["cell-28","Примените щит к Рее. Он поглотит урон."],
 ["cell-28","Теперь Рея в безопасности. Выберите её для своего хода."],
 ["cell-30","Шагните на солнце. Вы уйдёте от выстрела и получите +2 к атаке."],
 ["cell-34","Рея бьёт издалека. Атакуйте Культиста."],
 ["end","Рея цела. Проверьте прогноз и завершите ход."]
];
function practice(){
  dialog.close();
  lesson={step:0,prior:{chosen,hard,oath,rank,memory}};
  start(0,21,false,0,{rules:3});
  B.hand=[52,0,2,48,50];
  B.units[2].hp=7;
  screen="battle";selection={id:0};render();
}
function lessonHint(){
  if(!lesson || busy || screen!=="battle" || lesson.step>=exercises.length)return;
  root.querySelectorAll(".teach").forEach(e=>e.classList.remove("teach"));
  const [cmd,text]=exercises[lesson.step];
  const targets=cmd==="protect"?["card-0","card-2","cell-28"]:[cmd];
  for(const key of targets)$('[data-a="'+key+'"]')?.classList.add("teach");
  $("#hint").innerHTML='<span class="lesson-text">'+ (lesson.step+1)+'/'+exercises.length+' · '+text+'</span>';
  const badge=$(".top .location");
  badge.innerHTML=btn("quitlesson","Выйти из урока","text-action");
}
function leavePractice(){
  if(!lesson)return;
  ({chosen,hard,oath,rank,memory}=lesson.prior);
  lesson=null;
  dialog.close();
  R=B=undo=null;
  screen="home";render();
}
function advanceLesson(a){
  if(!lesson || dialog.open || screen!=="battle")return false;
  if(busy)return true;
  if(a==="quitlesson"||a==="menu"){leavePractice();return true;}
  if(["view","camera","help","sound","details","deck","log"].includes(a))return false;
  const goal=exercises[lesson.step][0];
  if(goal==="protect" && a==="cell-28")lesson.step=10;
  else if(a===goal || (goal==="protect" && ["card-0","card-2"].includes(a)))lesson.step++;
  else {lessonHint();return true;}
  if(goal==="end"){
    endTurn().then(()=>{
      leavePractice();
      showModal("Засада пройдена","<p>Рея избежала потери здоровья. У каждого бойца есть свой шаг и атака, а воля общая. Щит расходуется, броня снижает каждый обычный удар.</p><p>В походе можно отменить последнее действие до конца боя или хода. Удерживайте карту или бойца для подробностей.</p>"+btn("close","К героям","secondary"));
    });
    return true;
  }
  return false;
}

function validMemory(){
  const m=library.memory;
  return Number.isInteger(m)&&memories[m]&&(library.records?.medals?.length||0)>=memories[m][2]?m:0;
}
function mapSymbol(k){return k==="bond"?"footprints":k==="vault"?"skull":k}
async function licences(){
  showModal("Godfall · 0.6.0","<p>Мёртвые боги · тактическое приключение. Походы и настройки хранятся на устройстве. Для переноса используйте «Сохранения» в Чертоге памяти.</p><details><summary>Шрифт Alegreya · SIL OFL 1.1</summary><pre id='ofl'>Copyright 2011 The Alegreya Project Authors · SIL Open Font License 1.1 · assets"+"/Alegreya.txt</pre></details>",true);
  const el=$("#ofl");
  if($("#font-licenses"))el.textContent=$("#font-licenses").textContent;
  else if(location.protocol!=="file:")try{
    const res=await fetch("assets"+"/Alegreya.txt");
    if(res.ok)el.textContent=await res.text();
  }catch{}
}
let incoming;
function backupMenu(){
  incoming=null;
  hallPage("Сохранения","<p>"+(save?savedPlace():"Нет активного похода")+" · Записей в летописи "+library.runs.length+"</p><p>Файл содержит поход, открытия, летопись и настройки. Для переноса на другое устройство сохраните файл и откройте его в игре. Выберите место, которому доверяете.</p>"+row([primary("export","Сохранить файл"),btn("import","Открыть файл","secondary")]));
}
function backupData(){
  return {version:1,game:"Godfall",run:save,undo:savedUndo,gods:unlocked,library,options:{prefs:preferences,depth:arena.enabled,muted}};
}
function exportGame(){
  const state=backupData();
  if(nativeReady)return send("export",{state});
  const link=document.createElement("a");
  link.download="Godfall-"+new Date().toISOString().slice(0,10)+".json";
  link.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:"application/json"}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function pickBackup(){
  if(nativeReady)return send("import");
  const input=document.createElement("input");
  input.type="file";input.accept=".json,application/json";
  input.onchange=async()=>{
    const f=input.files[0];
    if(!f)return;
    try{
      if(f.size>1048576)throw Error();
      fileResult({fileStatus:"import",text:await f.text()});
    }catch{fileResult({fileStatus:"error"})}
  };
  input.click();
}
function checkState(s){
  const check=v=>{if(!v)throw Error("Некорректная запись")};
  const idx=(v,list)=>Number.isInteger(v)&&v>=0&&v<list.length;
  const array=(a,test)=>Array.isArray(a)&&(!test||a.every(test));
  const history=t=>idx(t.caseId,mysteries)&&array(t.history,p=>typeof p.id==="string"&&typeof p.text==="string"&&array(p.buttons));
  check(s.version===1&&array(s.gods,i=>idx(i,rites)));
  const l=s.library;
  check(array(l.cycle,i=>idx(i,mysteries))&&array(l.runs,e=>idx(e.h,heroes)&&history(e.tale)));
  if(l.school!=null)check(idx(l.school,traditions));
  if(l.training!=null)check(array(l.training,h=>idx(h,heroes)));
  if(l.records){
    if(l.records.mastery!=null)check(array(l.records.mastery,n=>Number.isInteger(n)&&n>=0&&n<=3)&&l.records.mastery.length===heroes.length);
    if(l.records.schools!=null)check(array(l.records.schools,h=>idx(h,heroes)));
    if(l.records.judges!=null)check(array(l.records.judges,j=>finalGods.includes(j)));
    for(const k of ["heroes","gods","days","medals","stories","allies","secrets"])check(array(l.records[k]));
    for(const k of ["runs","wins","best","kills","battles"])check(Number.isInteger(l.records[k]));
  }
  for(const a of [s.run,s.undo]){
    if(a===null)continue;
    check(idx(a.h,heroes)&&array(a.route,i=>idx(i,lands))&&a.route.length===3&&idx(a.act,a.route));
    check(idx(a.school??0,traditions)&&finalGods.includes(a.judge??5));
    check(idx(a.oath,oaths)&&idx(a.rank??0,trials)&&idx(a.memory??0,memories));
    check(["map","battle","prune","friend","camp","spec","event","reward","relic","god","lost","won"].includes(a.mode));
    check(array(a.deck,i=>idx(i,cards))&&array(a.team,u=>idx(u.i,companions))&&array(a.relics,i=>idx(i,relics)));
    for(const k of ["laws","organs","events","fallen","vanquished"])check(array(a[k]));
    check(idx(a.map.p,cells)&&array(a.map.seen)&&a.map.tiles);
    if(a.rules>=6){
      check(Number.isSafeInteger(a.map.steps??0)&&(a.map.steps??0)>=0);
      check([0,1,2].includes(a.map.objectives??0));
    }
    if(a.lastMission)check(Object.hasOwn(missions,a.lastMission));
    if(a.tale)check(history(a.tale)&&idx(a.tale.witness,witnesses)&&array(a.tale.trail));
    if(a.pact)check(idx(a.pact.ally,companions));
    if(["reward","friend","relic"].includes(a.mode))check(array(a.offer,i=>idx(i,a.mode==="reward"?cards:a.mode==="friend"?companions:relics)));
    if(a.mode==="battle"){
      const b=a.b;
      check(array(b.hand,i=>idx(i,cards))&&array(b.units,u=>idx(u.p,cells)&&Number.isFinite(u.hp))&&b.units[0].id===0);
      check(array(b.terrain,t=>Object.hasOwn(ground,t))&&b.terrain.length===54&&array(b.marks));
      check(array(b.log)&&array(b.shadows)&&array(b.draw,i=>idx(i,cards))&&array(b.discard,i=>idx(i,cards)));
      if(a.rules>=6)check(array(b.fresh,p=>idx(p,cells))&&array(b.linkTargets,id=>idx(id,b.units))&&typeof b.linkUsed==="boolean");
      if(b.mission)check(Object.hasOwn(missions,b.mission.kind)&&array(b.mission.points,p=>idx(p,cells))&&Number.isInteger(b.mission.progress));
      if(b.units.some(u=>u.boss))check(idx(a.god,rites));
    }
  }
  if(s.undo)check(s.run.mode==="battle"&&s.undo.mode==="battle"&&s.undo.h===s.run.h&&s.undo.seed===s.run.seed&&s.undo.b.turn===s.run.b.turn);
  return s;
}
function parseBackup(text){
  if(text.length>1048576)throw Error();
  const s=JSON.parse(text,(key,v)=>{
    if(["__proto__","constructor","prototype"].includes(key)||/[<>"&]/.test(key)||typeof v==="string"&&/[<>"&]/.test(v))throw Error();
    return v;
  });
  const o=s.options;
  if(s.game!=="Godfall"||typeof o.depth!=="boolean"||typeof o.muted!=="boolean")throw Error();
  for(const [k,v] of Object.entries(o.prefs)){
    if(!Object.hasOwn(preferences,k)||typeof preferences[k]!==typeof v||typeof v==="number"&&![0,1,2].includes(v))throw Error();
  }
  return checkState(s);
}
function fileResult(data){
  if(data.fileStatus==="cancel")return;
  if(data.fileStatus==="saved")return toast("Файл сохранён");
  try{
    incoming=parseBackup(data.text);
    const a=incoming.run;
    showModal("Заменить данные?","<p>В файле · "+(a?heroes[a.h].name+" · земля "+(a.act+1):"нет активного похода")+". Записей · "+incoming.library.runs.length+".</p><p>Текущий поход, летопись, настройки и открытия будут заменены. Сначала сохраните их в отдельный файл.</p>"+row([btn("transfer","Отмена","secondary"),primary("restore","Заменить")]));
  }catch{
    incoming=null;
    showModal("Данные не изменены","<p>Не удалось прочитать или записать файл. Проверьте формат Godfall JSON, доступ и свободное место.</p>"+btn("transfer","Назад","secondary"));
  }
}
function restoreBackup(){
  if(!incoming||screen!=="home")return;
  const s=incoming;
  const values={[slot]:s.run,[slot+"-undo"]:s.undo,[libraryKey]:s.library,"godfall-gods":s.gods,"godfall-prefs":s.options.prefs};
  const old=[];
  try{
    for(const [key,value] of Object.entries(values)){
      old.push([key,localStorage.getItem(key)]);
      localStorage.setItem(key,JSON.stringify(value));
    }
    localStorage.setItem("godfall-mute",s.options.muted?"1":"0");
  }catch{
    for(const [key,v] of old.reverse())v===null?localStorage.removeItem(key):localStorage.setItem(key,v);
    return fileResult({fileStatus:"error"});
  }
  incoming=null;save=s.run;savedUndo=s.undo;library=s.library;unlocked=s.gods;
  memory=validMemory();muted=s.options.muted;
  applyPreferences(s.options.prefs);
  if(s.options.depth!==arena.enabled)arena.toggle();
  saveNative();saveOptions();dialog.close();render();toast("Сохранение загружено");
}

const manual=[
 ["Ход","Как достать врага за один ход","Синие клетки вокруг Инквизитора и источник маны справа",
  "Проведите героя через три земли и свергните Судью. Поход сохраняется после действий. С гибелью героя путь заканчивается.",
  "На снимке справа от героя мерцает источник. Шагните на него, получите 2 маны и ударьте мертвеца рядом.",
  "У каждого бойца есть одно перемещение и одна атака. Порядок выбираете вы. Если сначала ударить, можно отступить за колонну. Она перекроет линию выстрела. На поле с золотыми метками нажмите название задачи. Можно освободить пленника, занять две печати, защитить алтарь или выжить три раунда. Победа над всеми врагами тоже завершит бой."],
 ["Карты","Оставить ману или потратить сейчас?","Пять карт, в том числе Стрелок и Осколок",
  "Число в синем кристалле показывает цену карты. Выберите карту, затем золотую клетку. Повторное нажатие снимает выбор.",
  "У вас 3 маны. «Осколок» за 1 добьёт врага с 3 ОЗ. Оставшихся 2 хватит на «Стрелка». Поставьте его рядом с союзником. В следующем раунде он сможет стрелять.",
  "Начальный запас маны растёт с 3 до 9. Умения расходуют общую волю отряда. Сочетания карт и реликвий отмечены звездой в наградах. Для замены нажмите «Обмен» и укажите ненужную карту. Красная цена на проклятой карте оплачивается здоровьем героя."],
 ["Враги","Кто попадёт под выстрел","Карточка Культиста и прогноз потери 3 ОЗ у Реи",
  "Цифры на портретах показывают порядок действий противников. Коснитесь портрета для прогноза. Удерживайте врага, чтобы увидеть его цель и зону удара.",
  "Культист действует вторым. Если закончить ход сейчас, Рея потеряет 3 ОЗ. Дайте ей щит или уведите с линии огня. Перед концом хода снова сверьтесь с прогнозом.",
  "Преследователи идут за целью. Удары по клеткам задевают и своих. Полосатая область предупреждает о ритуале. Выйдите за её пределы или оглушите бога."],
 ["Путь","Сколько стоит крюк","Флаг отряда и четыре пути к соседним местам",
  "От флага можно двигаться на одну клетку по вертикали или горизонтали. Корона отмечает бога земли. Каждый переход приближает пробуждение.",
  "Слева от флага виден след. Там начнётся личная история спутника. Значок капюшона отмечает нового бойца. В каждом мире ищите его заново, в одном или двух шагах от старта.",
  "При 25% пробуждения чаще встречается элита, с 50% враги бьют сильнее, с 75% начинается охота. На 100% придёт Пожиратель. Три травмы губят спутника. Отдых у костра снимает одну."],
 ["Жесты","Как прочитать поле","Вид сверху с отрядом, препятствиями и противниками",
  "Переключайтесь между 2D и 3D прямо в бою. Удерживайте клетку, бойца или карту примерно полсекунды, чтобы открыть подробности. В окне бойца можно менять портреты внизу.",
  "Слева указана атака, справа здоровье. Золотая стрелка показывает, сколько ОЗ останется у цели после удара. Красный минус предупреждает о потерях отряда. Кнопка ×1 над полем ускоряет ход врагов до ×2 или ×4.",
  "Если трудно попадать в клетки, выберите 2D и включите предпросмотр хода. В настройках также есть подтверждение конца хода, крупный текст и высокий контраст."],
 ["Дары","Что оставить себе от бога","Три награды после победы над богом войны",
  "После победы над богом выберите одну из трёх наград. Она останется с вами до конца похода. Первые пять богов открывают клятвы. Победы разными классами открывают школы в Чертоге памяти.",
  "«Сердце войны» даёт ману при ударах по герою. «Молот войны» добавляет в колоду карту с толчком. «Натиск» меняет ближний бой для обеих сторон. Враги тоже начнут отбрасывать ваших бойцов.",
  "Столкновение с препятствием наносит 4 урона. Прежде чем менять закон мира, посмотрите, как часто ваша свита сражается спиной к стене."]
];
let scrollSize;
function hintScroll(){
  const f=dialog.querySelector(".folio");
  const hint=document.createElement("button");
  hint.className="scroll-more";
  hint.dataset.a="further";
  hint.innerHTML="<span>Листайте ниже ↓</span>";
  hint.hidden=true;
  f.after(hint);
  const update=()=>{
    if(!f.isConnected||!dialog.open)return;
    const space=f.scrollHeight-f.clientHeight;
    const natural=f.clientHeight+(hint.hidden?0:hint.offsetHeight);
    const long=f.scrollHeight>natural+3;
    hint.hidden=!long;
    const bottom=space>0 && space-f.scrollTop<=3;
    hint.firstChild.textContent=bottom?"К началу ↑":"Листайте ниже ↓";
    hint.dataset.a=bottom?"upward":"further";
    hint.style.setProperty("--read",Math.min(100,(f.scrollTop+f.clientHeight)*100/Math.max(1,f.scrollHeight))+"%");
  };
  scrollSize?.disconnect();
  scrollSize=new ResizeObserver(update);
  scrollSize.observe(f);
  f.addEventListener("scroll",update,{passive:true});
  f.addEventListener("toggle",update,true);
  update();
}
