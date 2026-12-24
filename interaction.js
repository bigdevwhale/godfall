"use strict";

let savedUndo = null, lastCommit = "", nativeReady = false;
function send(op, data = {}) {
  if (nativeReady) window.Chronicle.postMessage(JSON.stringify({op,...data}));
}
const preferences={preview:false,quality:0,reduce:false,volume:2,haptic:true,text:0,contrast:false,guard:false,speed:0,welcomed:false};
const enemySpeed=()=>[1,2,4][preferences.speed];
function applyPreferences(values) {
  Object.assign(preferences,values);
  document.documentElement.classList.toggle("still",preferences.reduce);
  if(preferences.reduce) cardMotion.clear();
  document.documentElement.dataset.text=preferences.text;
  document.documentElement.classList.toggle("contrast",preferences.contrast);
}
function saveOptions() {
  try { localStorage.setItem("godfall-prefs",JSON.stringify(preferences)); } catch {}
  send("options",{options:{muted,depth:arena.enabled,prefs:preferences}});
}
function settings() {
  const values=[
    ["Предпросмотр хода",preferences.preview?"С подтверждением":"Быстрый ход"],
    ["Графика",["Авто","Экономная","Высокая"][preferences.quality]],
    ["Анимации",preferences.reduce?"Минимум":"Как в системе"],
    ["Громкость эффектов",muted?"Без звука":["Тихо","Средне","Громко"][preferences.volume]]
  ];
  values.push(["Вибрация",preferences.haptic?"Вкл":"Выкл"],["Размер текста",["Обычный","Крупный","Очень крупный"][preferences.text]],["Контраст",preferences.contrast?"Высокий":"Обычный"],["Подтверждать конец хода",preferences.guard?"Да":"Нет"]);
  values.push(["Скорость врагов","×"+enemySpeed()]);
  const before=dialog.querySelector(".options")?.parentElement.scrollTop || 0;
  showModal("Настройки",'<div class="options">'+values.map(([k,v],i)=>i===4&&!window.Chronicle?"":
    btn("pref-"+i,"<span>"+k+"</span><b>"+v+" ›</b>","option",k+" · "+v+" · изменить")+
    (i===0?'<small>Золотая стрелка на враге показывает остаток ОЗ после удара. Включите подтверждение для подробного прогноза.</small>':"")).join("")+"</div>"+
    (window.Chronicle?"":btn("full","На весь экран","secondary"))+
    '<div class="guide">'+(screen==="home"?btn("lesson","Обучение")+btn("transfer","Сохранения"):"")+btn("stories","Вступления")+btn("licence","Об игре · "+edition)+'</div>',true);
  dialog.querySelector(".folio").scrollTop=before;
}
function switchOption(i) {
  if (i===0) preferences.preview=!preferences.preview;
  if (i===1) preferences.quality=(preferences.quality+1)%3;
  if (i===2) applyPreferences({reduce:!preferences.reduce});
  if (i===3) {
    if (muted) { preferences.volume=0; handle("sound"); }
    else if (preferences.volume===2) handle("sound");
    else preferences.volume++;
  }
  if (i===4) preferences.haptic=!preferences.haptic;
  if (i===5) applyPreferences({text:(preferences.text+1)%3});
  if (i===6) applyPreferences({contrast:!preferences.contrast});
  if (i===7) preferences.guard=!preferences.guard;
  if (i===8) preferences.speed=(preferences.speed+1)%3;
  saveOptions();
  if (i===1 || i===2 || i===8) render();
  settings();
  const current=dialog.querySelector('[data-a="pref-'+i+'"]');
  current?.focus({preventScroll:true});
  current?.scrollIntoView({block:"nearest"});
  ding();
}
function confirmTarget(p) {
  highlight(p);
  const label=selection.card!=null ? cards[B.hand[selection.card]][0] :
    selection.skill ? ability(byId(selection.id))[0] : options[p]==="walk"?"Шаг":"Атака";
  const fee=selection.card!=null ? valueIcon("mana",cost(selection.card)) : selection.skill ? valueIcon("will",ability(byId(selection.id))[2]) : "";
  showModal(label,'<div class="confirmation">'+fee+'<p>'+$("#hint").innerHTML+'</p></div>'+
    row([primary("commit-"+p,options[p]==="walk"?"Шагнуть":"Применить"),btn("close","Назад","secondary")]));
}
function pulse() { if (preferences.haptic) send("pulse"); }
function saveNative() {
  if (!nativeReady) return;
  const state = {version:1,run:save,undo:savedUndo,gods:unlocked,library};
  const json = JSON.stringify(state);
  if (lastCommit !== json) {
    send("save",{state});
    lastCommit = json;
  }
}
function finishLaunch(){
  const cover=document.getElementById("launch");
  if(!cover)return;
  const still=preferences.reduce || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const started=performance.now();
  let timer;
  function dismiss(event){
    if(event?.type==="keydown" && !["Enter","Space","Escape"].includes(event.code))return;
    if(event?.type==="click" || event?.type==="keydown"){
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    clearTimeout(timer);
    document.removeEventListener("click",dismiss,true);
    document.removeEventListener("keydown",dismiss,true);
    dialog.removeEventListener("close",dismiss);
    cover.classList.add("reveal");
    if(dialog.open) dialog.querySelector(".close")?.focus({preventScroll:true});
    if(still || event)return cover.remove();
    const fade={duration:240,easing:"ease-out"};
    cover.animate([{opacity:1},{opacity:0}],fade).onfinish=()=>cover.remove();
    if(dialog.open) dialog.animate([{opacity:0},{opacity:1}],fade);
  }
  document.addEventListener("click",dismiss,true);
  document.addEventListener("keydown",dismiss,true);
  dialog.addEventListener("close",dismiss);
  timer=setTimeout(dismiss,2500);
  // Rotating while the splash decodes can cancel the old <picture> source.
  Promise.allSettled([cover.querySelector("img").decode(),document.fonts.ready]).then(()=>{
    if(!cover.isConnected)return;
    clearTimeout(timer);
    timer=setTimeout(dismiss,Math.max(0,950-(performance.now()-started)));
  });
}
function welcome(){
  if(preferences.welcomed || save || library.runs.length || library.cycle.length || unlocked.length)return;
  preferences.welcomed=true;
  saveOptions();
  showModal("Засада у ворот",lessonWelcome(),false,
    '<div class="welcome-actions">'+primary("lesson","Пройти обучение")+btn("close","К выбору героя","secondary")+'</div>');
}
// The world opening plays on first launch, a mode opening on the first visit to the mode.
// Both can be replayed from the settings.
const prologueKey=story=>story==="world"?"godfall-prologue":"godfall-prologue-"+story;
const prologueSlides=story=>story==="world"?worldPrologue:modePrologues[story]?.[1];
let prologue=null, prologueDone=null, prologueStory="world";
function showPrologue(i=0,story=prologueStory,then=null){
  const slides=prologueSlides(story);
  if(!slides?.[i])return;
  prologueStory=story;
  if(then)prologueDone=then;
  if(!prologue){
    prologue=document.createElement("dialog");
    prologue.className="prologue";
    prologue.addEventListener("close",()=>{
      try{localStorage.setItem(prologueKey(prologueStory),"seen");}catch{}
      const next=prologueDone;
      prologueDone=null;
      next?.();
    });
  }
  const [title,text,pic=i]=slides[i], last=i===slides.length-1;
  prologue.setAttribute("aria-label",title);
  prologue.innerHTML='<div class="prologue-art slide-'+pic+'" role="img" aria-label="'+title+'"></div>'+
    '<div class="prologue-text">'+(slides.length>1?'<div class="prologue-dots" aria-label="'+(i+1)+' из '+slides.length+'">'+
    slides.map((_,n)=>'<i'+(n===i?' class="on"':'')+'></i>').join("")+'</div>':"")+
    '<h2>'+title+'</h2>'+paragraphs(text)+'<div class="row">'+
    (last?primary("prologue-end",story!=="world"?"Дальше":screen==="home" && pickingMode?"К выбору режима":"Закрыть"):
      primary("prologue-"+(i+1),"Дальше")+btn("prologue-end","Пропустить","secondary"))+'</div></div>';
  if(!prologue.isConnected)document.body.append(prologue);
  if(!prologue.open)prologue.showModal();
  prologue.querySelector(".primary")?.focus({preventScroll:true});
}
function prologueSeen(story="world"){
  try{return localStorage.getItem(prologueKey(story))==="seen";}catch{return true;}
}
function introduce(story,then=null){
  if(prologueSeen(story))then?.();
  else showPrologue(0,story,then);
}
function storyMenu(){
  showModal("Вступления",'<div class="options">'+btn("intro-world","<span>Мир Godfall</span><b>›</b>","option")+
    Object.entries(modePrologues).map(([key,[name]])=>btn("intro-"+key,"<span>"+name+"</span><b>›</b>","option")).join("")+'</div>');
}
function openHome(){
  memory=validMemory();
  render();
  finishLaunch();
  if(!prologueSeen())showPrologue(0,"world");
}
function boot() {
  loadLibrary();
  try { applyPreferences(JSON.parse(localStorage.getItem("godfall-prefs"))); } catch {}
  try { savedUndo = JSON.parse(localStorage.getItem(slot+"-undo")); } catch {}
  if(!Array.isArray(unlocked))unlocked=[];
  if(save && (!heroes[save.h] || !save.map || !Array.isArray(save.deck) || (save.mode==="battle"&&!save.b?.units))){
    save=savedUndo=null;
    toast("Повреждён поход. Откройте резервную копию в Чертоге.");
  }
  if (!window.Chronicle) return openHome();
  nativeReady = true;
  let loaded = false;
  const ready = state => {
    if (loaded) return;
    loaded = true;
    if (state.version === 1) {
      if (state.library) library=state.library;
      save = state.run;
      unlocked = state.gods;
      savedUndo = state.undo;
    }
    if (state.options) {
      applyPreferences(state.options.prefs);
      muted = state.options.muted;
      if (arena.enabled !== state.options.depth) arena.toggle();
    }
    openHome();
  };
  window.Chronicle.onmessage = event => {
    const data = JSON.parse(event.data);
    if(data.fileStatus){fileResult(data);return;}
    if(data.recovered)toast("Восстановлена предыдущая запись");
    if(data.error){
      lastCommit="";
      if(loaded && !dialog.open)showModal("Ошибка записи","<p>Проверьте свободное место. Последний шаг мог не сохраниться в базе. Резервный файл можно создать в Чертоге памяти.</p>"+primary("retrywrite","Повторить запись"));
      else toast("Ошибка хранилища. Проверьте свободное место и резервную копию.");
    }
    if (!data.ok) ready(data);
  };
  send("load");
  setTimeout(()=>ready({}),3500);
}
window.godfallBack = () => {
  if (enlarged?.open) { enlarged.close(); return true; }
  if (dialog.open) { if(!returnToCodex())dialog.close(); return true; }
  if(lesson){if(!busy)pauseLesson();return true;}
  if (screen === "home") {if(pickingMode)return false;handle("modes");return true;}
  if (screen === "book") { handle("ccg-back"); return true; }
  if (screen === "field") { if(!fieldMode.busy)handle("fd-back"); return true; }
  if (!busy) handle(screen === "battle" && (selection.skill || selection.swap || selection.card != null) ? "reset" : "menu");
  return true;
};
document.addEventListener("visibilitychange",()=>{
  if (document.hidden) {
    ctx?.suspend();
    if(nativeReady&&!lesson&&!busy&&screen==="battle"&&!dialog.open&&!enlarged?.open)handle("menu");
  }
  else if (!muted) ctx?.resume();
});

// Scene IDs are stable across app updates. Archive only finished stories, never combat snapshots.
let library = {cycle:[], runs:[]};
let openedBook = null, enlarged = null;
const libraryKey = "godfall-chronicles-1";
function loadLibrary() {
  try {
    const data=JSON.parse(localStorage.getItem(libraryKey));
    if (Array.isArray(data?.runs) && Array.isArray(data.cycle)) library=data;
  } catch {}
}
function commitLibrary() {
  try { localStorage.setItem(libraryKey,JSON.stringify(library)); }
  catch { toast("Не удалось сохранить летопись на устройстве"); }
}
function freshWorld() {
  let seed=Date.now()>>>0;
  if (library.cycle.length>=mysteries.length) library.cycle=[];
  const excluded=new Set(library.cycle);
  // A new cycle should not immediately repeat the last case.
  if (!excluded.size && library.last!=null) excluded.add(library.last);
  for (let n=0;n<512 && excluded.has(storyRoll(seed).caseId);n++) seed=(seed+1)>>>0;
  library.last=storyRoll(seed).caseId;
  library.cycle.push(library.last);
  commitLibrary();
  return seed;
}
function archiveEnding() {
  if (!R.tale || !["won","lost"].includes(R.mode) || nextPage()) return;
  const {h,seed,mode,wins,kills,tale,hard,oath}=R;
  const id=[seed,h,mode,tale.caseId,tale.boon,tale.promise,tale.vow,R.rank||0,R.pact?.ending||0,R.daily||"",R.memory||0,R.school||0,tale.crossroad??"",R.judge??5].join(".")+(R.mastered?".mastery":"");
  if (R.progress) return;
  const entry={id,h,seed,mode,wins,kills,hard,oath,act:R.act,rank:R.rank??Number(hard),daily:R.daily||"",memory:R.memory||0,
    school:R.school||0,rules:R.rules,judge:R.judge,party:R.team.length,lost:R.fallen.length,gods:[...R.vanquished],companion:R.pact?.ally,secret:R.pact?.defeated,tale:{caseId:tale.caseId,judge:R.judge,crossroad:tale.crossroad,boon:tale.boon,promise:tale.promise,vow:tale.vow,history:tale.history}};
  entry.mastered=!!R.mastered;
  const r=records(),count=r.medals.length,priorSchool=schoolProgress(),priorMastery=masteryProgress(h);
  record(entry);
  library.runs=[entry,...library.runs.filter(book=>book.id!==id)].slice(0,24);
  const gained=traditions.find(([,,n])=>n>priorSchool && n<=schoolProgress());
  R.progress={earned:r.medals.length-count,unlocks:[
    ...memories.filter(([,,n])=>n>count&&n<=r.medals.length).map(([name])=>"Карта «"+name+"»"),
    ...(gained?["Школа «"+gained[0]+"»"]:[]),
    ...(priorMastery<3 && masteryProgress(h)>=3?["Мастерство · "+cards[masteryCards[h]][0]]:[])
  ]};
  commitLibrary();
}
const artNames = ["world","road","road2","trace","trace2","lands","realms","horizons","case","case2","clue","clue2","ford","hound"];
function painting([sheet,index],label) {
  const x=index%2, y=Math.floor(index/2);
  return '<span class="painting plate-'+sheet+'" style="--column:'+x+';--line:'+y+'" role="img" aria-label="'+label+'"></span>';
}
function plateButton(art,label,cls="illustration") {
  return btn("zoom-"+art.join("-"),painting(art,label),cls,"Увеличить · "+label);
}
function enlargeArt(sheet,index) {
  if ((sheet!=="manual" && !artNames.includes(sheet) && !/^(?:[0-9]|10)$/.test(sheet)) || !Number.isInteger(index) || index<0 || index>5) return;
  enlarged ??= document.createElement("dialog");
  enlarged.className="viewer";
  enlarged.innerHTML=painting([sheet,index],sheet==="manual"?manual[index][2]:"Иллюстрация главы").replace("plate-manual","plate-manual scene-"+index)+btn("unzoom",ic("close"),"round close","Закрыть");
  bindPainting(enlarged);
  if (!enlarged.isConnected) document.body.append(enlarged);
  enlarged.showModal();
}
const paragraphs = text => text.split("|").map(p=>"<p>"+p+"</p>").join("");
function travelCompanion(i) {
  const [name,role,,,skill]=companions[i];
  return '<div class="travel-companion">'+allyFace(i)+'<div><b>'+name+' · '+role.toLowerCase()+
    '</b><div>'+skills[skill][1]+'</div></div></div>';
}
function ambushCast() {
  return '<div class="ambush-cast"><div class="cast-label">С вами в походе</div>'+
    R.team.map(t=>travelCompanion(t.i)).join("")+
    allies().filter(u=>u.summon).map(u=>'<div class="summon-note">'+u.name+
      (u.pic===summons[2][1]?' · призван клятвой «Чаща»':' · призван реликвией')+'</div>').join("")+
    '<div class="cast-label">Стража Судьи</div><div class="guards">'+
    foes().map(u=>'<div>'+portrait(u)+'<span>'+u.name+'</span></div>').join("")+'</div></div>';
}
function storyView(p) {
  const number=R.tale.history.length+1;
  const page=pageArt(p.id,R.h,R.tale);
  const seal=["promise","echo","trial"].indexOf(p.id)+1;
  return '<section class="story chapter-'+p.id+'"><article>'+panelFrame+
    '<div class="frontispiece">'+plateButton(page,p.title)+
    (p.id==="dawn"?ambushCast():'<div class="caption">'+rule+''+(seal?"Печать "+seal+" из 3":"Лист "+number)+' · '+heroes[R.h].name+rule+'</div>')+'</div>'+
    '<div class="verse"><small>'+(seal?'<span class="seal-count">'+seal+' / 3 · </span>':"")+p.label+'</small><h2>'+p.title+'</h2>'+paragraphs(p.text)+
    '<div class="answers">'+p.buttons.map((b,i)=>btn("read-"+i,b.replace(/ · ([+−-].+)$/, ' <span class="outcome'+(/\+\d+% пробуждения/.test(b)?" risk":"")+'">$1</span>'),p.buttons.length===1?"primary":"secondary")).join("")+
    '</div></div></article></section>';
}
function journal(book=R) {
  openedBook=book;
  const t=book.tale;
  const history=t.history.map((p,i)=>btn("chapter-"+i,painting(pageArt(p.id,book.h,t),p.title)+
    '<span><small>'+p.label+'</small><b>'+p.title+'</b>'+(p.choice?'<em>'+p.choice+'</em>':"")+'</span>',"chapter-link"));
  showModal("Летопись · "+book.seed,
    (t.boon != null ? "<p>"+mysteries[t.caseId][0]+" · "+(t.boon ? "+1 к мане в первом раунде" : "+3 к щиту в начале боя")+"</p>" : "")+
    (history.length ? history.join("") : "<p>Здесь останутся прочитанные главы и ваши решения.</p>"),true,
    row([...(history.length?[btn("chapter-"+(history.length-1),"Последняя глава","secondary")]:[]),
      ...(book!==R?[btn("archive","В архив","secondary"),btn("replay","Повторить","secondary")]:[])]));
}
function chapter(i) {
  const book=openedBook, t=book.tale,p=t.history[i];
  showModal(p.title, '<div class="book-page">'+plateButton(pageArt(p.id,book.h,t),p.title)+
    '<div><small>'+p.label+'</small>'+paragraphs(p.text)+(p.choice?'<p><b>Ваш выбор · '+p.choice+'</b></p>':"")+'</div></div>',true,
    row([btn("chapter-"+(i-1),"‹","round","Назад",!i),btn("contents","Оглавление","secondary"),btn("chapter-"+(i+1),"›","round","Дальше",i+1===t.history.length)]));
}
function archive() {
  const lines=library.runs.map((b,i)=>btn("book-"+i,
    painting(pageArt(b.mode==="won"?"coda":"loss",b.h,b.tale),heroes[b.h].name)+
    '<span><small>'+(b.mode==="won"?"Победа":"Поражение")+' · Мир '+b.seed+(b.act!=null?' · Земля '+(b.act+1):' · Побед '+b.wins)+'</small><b>'+heroes[b.h].name+'</b><em>'+
    (b.tale.boon==null ? confessions[b.h][0] : mysteries[b.tale.caseId][0])+'</em></span>',"chapter-link")).join("");
  showModal("Архив походов",lines || "<p>Завершите первый поход, чтобы открыть его здесь. В архиве хранятся последние 24 истории.</p>"+btn("close","К героям","secondary"),true);
}
function resultView() {
  const win=R.mode==="won";
  return '<section class="story result"><article>'+panelFrame+'<div class="frontispiece">'+plateButton(battleArt(),win?"Падение Судьи":destinies[R.h][1])+
    '<div class="caption">'+rule+'Мир '+R.seed+rule+'</div>'+(R.tale?progressSummary():"")+'</div><div class="verse"><small>'+heroes[R.h].name+' · '+(win?"Судья повержен":"Поход окончен")+'</small>'+
    '<h2>'+(win?(R.tale?.vow?"Свободный рассвет":"Хранитель книги"):destinies[R.h][1])+'</h2>'+
    '<div class="tally">'+[["fight","Победы",R.wins],["skull","Враги",R.kills],["cache","Реликвии",R.relics.length],["boss","Боги",R.vanquished.length]].map(([k,t,n])=>'<span>'+t+" "+valueIcon(k,n)+'</span>').join("")+'</div>'+
    (win && R.tale?.history ? '<p>'+(R.tale.history.find(p=>p.id==="trial")?.choice || "")+'</p>' : "")+
    (!win && R.b?'<p>'+(R.b.fatal?R.b.fatal.source+" · −"+R.b.fatal.damage+" ОЗ · ":"")+btn("log","Последний ход","text-action")+'</p>':"")+
    '<div class="answers">'+primary("home","Выбор героя")+(R.tale ? btn("journal","Перечитать историю","secondary"):"")+btn("repeat","Повторить этот мир","secondary")+'</div></div></article></section>';
}
function victoryBanner() {
  const art=battleArt();
  if (!art) return "";
  if(R.mode==="event")return plateButton(art,sites[R.event][0],"victory-art site-art");
  return plateButton(art,R.mode==="god"?monsters[R.god+18][0]:place()[0],"victory-art");
}
const roles=[
 ["Передовая","Пусть Рея стреляет из-за вашего плеча. В строю сильнее оба."],
 ["Призыв","Поднимите скелета на могиле. Он сразу может идти."],
 ["Контроль поля","Сковывайте врагов в шипах. Ваш отряд их не боится."],
 ["Засада","Ударьте, примените «Подмену» и атакуйте ещё раз."],
 ["Урон по области","Выманите врагов на соседние клетки и бейте в колокол."],
 ["Поджог","Зажгите проход и займите его сами. Пламя усилит вашу атаку."],
 ["Поддержка","Дождитесь, пока союзник ударит, и верните ему атаку."],
 ["Защита","Смените Рею на передовой. «Порог» даст обоим щиты."],
 ["Ближний бой","Скуйте врага и подойдите вплотную для сильного удара."],
 ["Исцеление","Соберите раненых вокруг одного бойца и пойте для всего отряда."],
 ["Манёвр","«Тропа» на 3 клетки даст +2 маны и +2 к атаке."]
];
function heroSheet(i,tab=0) {
  const h=heroes[i], [story,lead]=confessions[i], [role,hint]=roles[i];
  const [name,job,,,skill]=companions[h.ally];
  const [hp,atk,move,range]=h.stats;
  const tabs=["В бою","Колода","История"].map((n,j)=>btn("bio-"+i+"-"+j,n,j===tab?"active":"","",false,n,j===tab)).join("");
  const numbers=[["heart",hp,"ОЗ"],["sword",atk,"Атака"],["move",move,"Шаг"],["bow",range,"Радиус"]]
    .map(([k,v,t])=>'<span>'+ic(k)+'<b>'+v+'</b><small>'+t+'</small></span>').join("");
  const banner='<div class="identity">'+btn("zoom-"+i+"-0",painting([i,0],h.name)+
    '<span class="hero-insignia">'+likeness(i)+'</span><span class="hero-role">'+role+'</span>',"bio-banner","Увеличить иллюстрацию · "+h.name)+
    '<div class="bio-numbers">'+numbers+'</div></div>';
  const trait=(icon,n,t,type)=>'<div class="bio-trait"><div>'+icon+'</div><div><small>'+type+'</small><h3>'+n+'</h3><p>'+accent(t)+'</p></div></div>';
  let body="";
  if(tab===0){
    body=trait(ic(h.icon),h.skill+'　'+valueIcon("will",2),h.tip,"Умение")+
      trait(ic("shield"),h.passive,passiveRule(i),"Свойство")+
      trait(ic("star"),talents[i][0],talents[i][1],"Талант")+
      trait("✦",classLinks[i][0],classLinks[i].slice(1).join(" "),"Связка · раз за ход")+
      trait(allyFace(h.ally),name+" · "+job,skills[skill][1],"С вами с начала похода")+
      '<p class="bio-tip">'+hint+'</p><details class="paths"><summary>После победы над первым богом</summary>'+
      specs[i].map(([n,t],j)=>trait(art((4*i+j)%16,"spells"),n,t,"Специализация")).join("")+'</details>';
  }else if(tab===1){
    const deck=starterDeck(i,masteryEnabled(i));
    const gift=memory?memories[memory][3]:null;
    if(gift!=null)deck.push(gift);
    body=masteryChoice(i,"bio")+'<h3>Стартовая колода · '+deck.length+'</h3>'+
      withBaseRules(()=>deckList(deck,gift));
  }else{
    body='<div class="bio-story"><small>'+epigraphs[i]+'</small><h3>'+story+'</h3>'+paragraphs(lead)+
      '<p class="bio-tip">'+destinies[i][0]+'</p>'+travelCompanion(h.ally)+paragraphs(firstMeetings[i])+'</div>';
  }
  const browse=screen==="home";
  const footer=browse?'<div class="browse-heroes">'+btn("bio-"+((i+heroes.length-1)%heroes.length)+"-"+tab,"‹","round","Предыдущий герой")+
    primary("recruit-"+i,chosen===i?"Герой выбран":"Выбрать героя")+btn("bio-"+((i+1)%heroes.length)+"-"+tab,"›","round","Следующий герой")+'</div>':"";
  showModal(h.name,'<div class="hero-bio" style="--class-color:'+h.color+'">'+banner+
    '<div class="bio-pages"><div class="guide bio-tabs">'+tabs+'</div>'+body+'</div></div>',true,footer);
}
function dossier(u) {
  if (!u) return;
  const h=heroes[R.h], ab=ability(u), plan=pred?.plans.find(p=>p.id === u.id);
  const flags=[u.stun && "Оглушение",u.root && "Скован",u.bound && "Путы",u.sleep && "Пропуск хода",flanked(u) && "Окружение",u.cast && "Умение использовано"].filter(Boolean);
  const role=u.foe ? u.boss ? "Бог" : "Враг" : u.hero ? "Герой" : u.mate != null ? companions[u.mate][1]+" · Травмы "+(R.team.find(t=>t.i===u.mate)?.w || 0)+"/3" : "Призван до конца боя";
  const [tileName,detail]=ground[tile(u.p)];
  const subtitle=u.foe ? "Ход "+(u.order || "—")+" · "+aiText[u.ai] : (u.moved ? "Шаг потрачен" : "Шаг доступен")+" · "+(u.used ? "Атака потрачена" : "Атака доступна");
  const stats=[["heart","ОЗ",u.hp+"/"+u.max],["sword","Атака",power(u)],["move","Шаг",u.mv],["bow","Радиус",u.range],["shield","Щит",u.shield],["shield","Броня",armor(u)]];
  const risk=plan ? '<section class="dossier-card dossier-intent"><h3>Намерение</h3><p>'+(plan.loss.join(" · ") || "Отряд не потеряет здоровье")+'</p>'+threatGrid(plan)+'</section>' :
    pred && !u.foe?'<section class="dossier-card"><p>После хода врагов · '+valueIcon("heart",Math.max(0,pred.health[u.id]))+'</p></section>':"";
  const pct=Math.max(0,Math.min(100,Math.round(u.hp/Math.max(1,u.max)*100)));
  const mood=u.boss?"is-boss":u.foe?"is-foe":"is-ally";
  let info='<div class="unit-book '+mood+'"><div><div class="profile dossier-hero"><div class="bust">'+portrait(u)+'</div><div><span class="dossier-tag">'+role+'</span><div class="dossier-hp"><i style="width:'+pct+'%"></i><span>'+ic("heart")+' '+u.hp+' / '+u.max+'</span></div><p>'+subtitle+'</p></div></div>'+
    '<div class="read-stats">'+stats.map(([k,s,v])=>'<span><small>'+s+'</small>'+valueIcon(k,v)+'</span>').join("")+'</div>'+
    (flags.length?'<div class="dossier-pills">'+flags.map(f=>'<span class="dossier-pill is-warn">'+f+'</span>').join("")+'</div>':"")+'</div><div class="dossier-sections">'+risk;
  if(u.mate!=null)info+='<section class="dossier-card"><h3>В вашем отряде</h3><p>'+recruitReasons[u.mate]+"</p><p>Доверие · "+(R.team.find(t=>t.i===u.mate)?.trust||0)+"/2. Каждый уровень даёт 2 ОЗ. На втором уровне спутник также получает +1 к атаке.</p></section>";
  if(u.hero && R.rules)info+='<section class="dossier-card"><h3>'+talents[R.h][0]+"</h3><p>"+(R.h===8 && R.rules<6?"Рассол создаёт на герое 4 щита.":talents[R.h][1])+"</p></section>";
  if (u.boss) info+='<section class="dossier-card dossier-boss"><h3>'+rites[R.god][0]+"</h3><p>"+rites[R.god][1]+"</p></section>";
  if (ab) info+='<section class="dossier-card"><h3>'+ab[0]+" · "+valueIcon("will",ab[2])+"</h3>"+skillInfo(ab)+"</section>";
  if (!u.foe && R.rules>=6)info+='<section class="dossier-card">'+linkInfo()+'</section>';
  if (u.hero) info+='<section class="dossier-card"><h3>'+h.passive+"</h3><p>"+accent(passiveRule(R.h,R.rules||0))+"</p>"+(R.spec>=0?"<p>"+specs[R.h][R.spec%3].join(" · ")+"</p>":"")+"</section>";
  info+='<section class="dossier-card dossier-ground"><h3>'+tileName+"</h3><p>"+detail+"</p></section>";
  const [chapter,memoryText]=fieldNote(u);
  if(memoryText)info+='<section class="field-note"><h3>'+ic("book")+chapter+'</h3><p>'+memoryText+'</p></section>';
  showModal(u.name,info+'</div></div>',true,'<div class="facestrip">'+alive().map(t=>btn("inspect-"+t.id,portrait(t),"token"+(u===t?" current":""),t.name)).join("")+"</div>");
}
function cardSheet(i,price) {
  if (i==null) return;
  showModal(cards[i][0],'<div class="big-card"><div class="enlarge">'+miniature(i)+'</div><p>'+valueIcon("mana",price ?? cards[i][1])+' · '+accent(describe(i))+'</p></div>',true);
}
const explanations={
  "Мана":"Оплачивает карты. С каждым ходом базовый запас растёт на 1, вплоть до 9.",
  "Воля":"Нужна для умений всего отряда. В начале хода восстанавливается. Боец на алтаре даёт ещё 1 волю.",
  "Здоровье":"При нуле ОЗ боец выбывает. Смерть героя завершает поход.",
  "Атака":"Столько урона наносит обычный удар до учёта защиты и окружения.",
  "Движение":"Столько клеток можно пройти за ход. Двигайтесь по горизонтали или вертикали. Ударить можно и по диагонали.",
  "Дальность":"Радиус обычной атаки. Колонны и бойцы закрывают обзор.",
  "Щит и броня":"Броня уменьшает каждый удар, щит расходуется при поглощении урона."
};
const mapHelp={
  bond:"Личная история спутника. Ищите след слева от старта в каждой земле.",vault:"Тайное сражение за реликвию подземной реки.",
  boss:"Победите бога, чтобы перейти в следующую землю.",elite:"Трудный бой с наградой и реликвией.",
  camp:"Можно вылечиться, забыть карту или замедлить пробуждение.",cache:"Выберите реликвию для похода.",
  friend:"Если в отряде есть место, к вам может присоединиться спутник.",event:"Здесь вас ждёт встреча и выбор.",
  fight:"После победы можно взять карту или отдохнуть.",flag:"Нажмите соседнюю клетку по горизонтали или вертикали."
};
function tileSheet(p) {
  const [name,text]=ground[tile(p)];
  showModal(name,"<p>"+(tile(p)!=="floor"?ic(tile(p))+" ":"")+text+"</p><p>Клетка "+(x(p)+1)+" × "+(y(p)+1)+"</p>");
}
function explain(el,hold=false,point) {
  const b=el.closest("[data-a]"), [cmd,v]=(b?.dataset.a || "").split("-"), i=Number(v);
  if (b && !hold && !b.disabled) return false;
  if (cmd==="sound") settings();
  else if(cmd==="pick" && b.disabled && R.mode==="camp")toast("В колоде должно остаться хотя бы шесть карт.");
  else if(cmd==="pick" && b.disabled && R.mode==="event")toast(R.event%5===1 && i===0?"В колоде должно остаться хотя бы шесть карт.":"Недостаточно здоровья.");
  else if (cmd==="hero") heroSheet(i);
  else if (cmd==="travel" || el.closest(".key")) {
    const k=cmd==="travel" ? i===R.map.p ? "flag" : R.map.seen.includes(i)||i===25 ? R.map.tiles[i] : "fog" : el.closest(".key").classList[1];
    mapLegend(k);
  } else if (cmd==="pick" && ["reward","prune"].includes(R.mode)) cardSheet((R.mode==="prune"?R.deck:R.offer)[i]);
  else if (cmd==="card") cardSheet(B.hand[i],cost(i));
  else if (cmd==="cell") {
    const u=at(i) || (arena.enabled && point && actorAt(point));
    if (u) dossier(u); else tileSheet(i);
  } else if (cmd==="intent") dossier(byId(i));
  else if (cmd==="skill" || el.closest(".left")) dossier(byId(selection.id));
  else if (el.closest(".top > b,.top > span")) screen==="battle"?dossier(hero()):heroSheet(R.h);
  else if (el.closest(".location,.world aside,.forecast,#inspect,.combathead>span")) {
    const f=el.closest(".forecast");
    if (f) showModal("Прогноз",allies().map(t=>"<p>"+t.name+" · "+t.hp+" → "+pred.health[t.id]+" ОЗ</p>").join(""));
    else showModal(place()[0],"<p>"+place()[2]+"</p><p>Каждый шаг прибавляет "+pace()+"% пробуждения. На 100% придёт Пожиратель.</p>"+(screen==="battle" && foes().some(u=>u.boss) ? inspect():""));
  } else if (el.closest(".finish small")) showModal("Стопки карт", [B.draw,B.discard].map((pile,j)=>"<h3>"+(j?"Сброс":"В колоде")+"</h3><p>"+(pile.map(i=>cards[i][0]).sort().join(" · ") || "Пусто")+"</p>").join(""));
  else if (el.closest(".hint")) lesson ? lessonHelp() : help();
  else if (cmd==="zoom") { const [,sheet,idx]=b.dataset.a.split("-"); enlargeArt(sheet,+idx); }
  else if (el.closest(".resources small")) toast("Замените карту в руке на другую из колоды.");
  else if (el.closest(".pools span")) {
    const key=[...el.closest(".pools").children].indexOf(el.closest(".pools span"))<2 ? "Мана" : "Воля";
    showModal(key,"<p>"+ic(key==="Мана"?"mana":"will")+" "+explanations[key]+"</p>");
  } else if (b?.title) toast(explanations[b.title] || b.title);
  else return false;
  return true;
}
function actorAt(point) {
  // Above the base, hit the visible body even where it crosses into an empty row.
  return alive().find(t=>{
    const box=document.querySelector('[data-a="cell-'+t.p+'"]')?.getBoundingClientRect();
    return box && Math.abs(point.x-box.left-box.width/2)<box.width*.38 &&
      point.y>=box.top-box.height*.6 && point.y<box.top+box.height*.52;
  });
}
function bindInspection() {
  let press, block=false;
  const cancel=()=>{ clearTimeout(press?.timer);clearTimeout(press?.lens);document.querySelector(".lens")?.remove();press=null; };
  document.addEventListener("pointerdown",e=>{
    cancel();
    block=false;
    if (!e.isPrimary || e.button!==0 || !root.contains(e.target) || dialog.open) return;
    const target=e.target, start={x:e.clientX,y:e.clientY};
    press={...start,timer:setTimeout(()=>{
      if (target.isConnected && !dialog.open) { block=explain(target,true,start); if (block) pulse(); }
    },460)};
    if(e.pointerType==="touch" && target.closest(".cell") && screen==="battle")
      press.lens=setTimeout(()=>magnifyCell(target),130);
  },true);
  document.addEventListener("pointermove",e=>{
    if (press && Math.hypot(e.clientX-press.x,e.clientY-press.y)>10) cancel();
  },true);
  for(const name of ["pointerup","pointercancel","scroll","blur"]) window.addEventListener(name,cancel,true);
  document.addEventListener("click",e=>{
    if (block && e.detail) { block=false; e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (root.contains(e.target) && explain(e.target)) e.stopImmediatePropagation();
  },true);
  root.addEventListener("keydown",e=>{
    if ((e.key==="F10" && e.shiftKey) || e.key==="ContextMenu") {
      if (explain(e.target,true)) e.preventDefault();
    }
  });
  dialog.addEventListener("click",e=>{ if(e.target===dialog && !returnToCodex())dialog.close(); });
  dialog.addEventListener("cancel",e=>{ if(returnToCodex())e.preventDefault(); });
}

function mapLegend(k) {
  showModal(marks[k] || (k==="fog"?"Туман":"Дорога"),"<p>"+(marks[k]?ic(mapSymbol(k))+" ":"")+
    (mapHelp[k] || "Приблизьтесь к клетке, чтобы исследовать путь.")+"</p>");
}
function battleLog() {
  let round=-1;
  const lines=B.log.map((text,i)=>{
    const turn=B.logTurns?.[i];
    const heading=turn===round?"":"<h3>"+(turn?"Ход "+turn:"Ранее")+"</h3>";
    round=turn;
    return heading+"<p>"+accent(text)+"</p>";
  }).join("");
  showModal("Журнал боя",'<div class="rounds">'+(lines||"<p>Здесь появятся события боя.</p>")+'</div>');
}
function threatGrid(plan) {
  if(!plan.area.length)return "";
  return '<div class="threat-grid" aria-label="Зона удара">'+cells.map(p=>{
    const unit=at(p);
    return '<i class="'+(plan.area.includes(p)?"hit ":"")+(plan.from===p?"origin":"")+'">'+
      (p===plan.from?ic("skull"):unit&&!unit.foe?ic("heart"):"")+'</i>';
  }).join("")+'</div>';
}
// Map the original painting to a movable viewport without modifying its atlas.
function bindPainting(view) {
  const img=view.querySelector(".painting"), points=new Map();
  let scale=1, dx=0, dy=0, pinch=0, last;
  const limit=(v,d)=>Math.min(d,Math.max(-d,v));
  function paint() {
    dx=limit(dx,Math.max(0,(img.offsetWidth*scale-view.clientWidth)/2));
    dy=limit(dy,Math.max(0,(img.offsetHeight*scale-view.clientHeight)/2));
    img.style.transform="translate("+dx+"px,"+dy+"px) scale("+scale+")";
  }
  function distance() {
    const [a,b]=points.values();
    return b?Math.hypot(a.x-b.x,a.y-b.y):0;
  }
  view.onpointerdown=e=>{
    if(e.target.closest("button"))return;
    view.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    pinch=distance();
  };
  view.onpointermove=e=>{
    const old=points.get(e.pointerId);
    if(!old)return;
    const cur={x:e.clientX,y:e.clientY};
    points.set(e.pointerId,cur);
    if(points.size===1){ dx+=cur.x-old.x;dy+=cur.y-old.y; }
    else if(pinch){const d=distance();scale=Math.max(1,Math.min(4,scale*d/pinch));pinch=d;}
    paint();
  };
  view.onpointerup=view.onpointercancel=e=>{
    const gap=performance.now()-(last||0);
    if(e.type==="pointerup" && points.size===1 && gap<300 && last){
      scale=scale>1?1:2.4;paint();
    }
    last=points.size===1 && !pinch ? performance.now():0;
    points.delete(e.pointerId);
    if(!points.size)pinch=0;
  };

  view.onwheel=e=>{e.preventDefault();scale=Math.max(1,Math.min(4,scale-e.deltaY*.004));paint()};
}

function drawThreat(plan) {
  const box=root.querySelector(".arena,.combat .board");
  const rect=box.getBoundingClientRect();
  const point=p=>{
    const cell=box.querySelector('[data-a="cell-'+p+'"]').getBoundingClientRect();
    return [cell.x+cell.width/2-rect.x,cell.y+cell.height/2-rect.y];
  };
  if(!plan.victims.length)return;
  const [a,b]=point(plan.from);
  const links=plan.victims.map(q=>{
    const [x,y]=point(q), angle=Math.atan2(y-b,x-a), gap=Math.min(16,Math.hypot(y-b,x-a)*.32);
    return '<path d="M'+a+' '+b+' L'+(x-gap*Math.cos(angle))+' '+(y-gap*Math.sin(angle))+'" marker-end="url(#dest)"/>';
  }).join("");
  box.insertAdjacentHTML("beforeend",'<svg class="attack-path" viewBox="0 0 '+rect.width+' '+rect.height+'"><defs><marker id="dest" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill="#ffb797" d="M0 0L6 3L0 6Z"/></marker></defs><g stroke="#ffab87" stroke-width="2.2" stroke-dasharray="5 3">'+links+'</g></svg>');
}
// Brief stationary contact previews the tile. The normal hold still opens its dossier.
function magnifyCell(target) {
  const button=target.closest('[data-a^="cell-"]'),board=button?.closest(".arena");
  if(button && !board && !busy && screen==="battle") highlight(+button.dataset.a.split("-")[1]);
  const src=board?.querySelector("canvas");
  if(!src || busy || screen!=="battle" || !button.isConnected)return;
  const tileIndex=+button.dataset.a.split("-")[1];
  highlight(tileIndex);
  const b=board.getBoundingClientRect(), r=button.getBoundingClientRect();
  const x=r.left+r.width/2,y=r.top+r.height/2;
  const lens=document.createElement("canvas");
  lens.className="lens"; lens.width=240;lens.height=168;
  lens.style.left=Math.max(2,Math.min(innerWidth-122,x-60))+"px";
  lens.style.top=(y>114?y-112:y+38)+"px";
  document.body.append(lens);
  const ctx=lens.getContext("2d");
  const scale=src.width/b.width;
  function paint(){
    if(!lens.isConnected)return;
    ctx.clearRect(0,0,240,168);
    ctx.drawImage(src,(x-b.x-30)*scale,(y-b.y-21)*scale,60*scale,42*scale,0,0,240,168);
    requestAnimationFrame(paint);
  }
  paint();
}
