"use strict";
const $ = (q) => document.querySelector(q),
  root = $("#root"),
  dialog = $("#dialog");
let selection = { id: 0 },
  chosen = 0,
  hard = false,
  busy = false,
  pred,
  options,
  muted = false,
  ctx,
  timer,
  save,
  screen = "home";
const paths = {
  sword: "M3 21l5-5m-4-4 8 8m-6-6L17 3l5-1-1 5L10 18M8 16 19 5",
  skull: "M8 21v-4C-1 14 2 3 12 3s13 11 4 14v4zM10 19v2m4-2v2M6 10l4 1-1 2H7Zm12 0-4 1 1 2h2Zm-6 4-1 2h2Z",
  leaf: "M12 22V10m0 9Q3 18 2 9l8 5-3-9 5 5 5-5-3 9 8-5q-1 9-10 10M12 7V2",
  mask: "M3 4Q12 1 21 4L19 15l-7 7-7-7ZM6 9l4 1v2l-3-1zm12 0-4 1v2l3-1zM12 14v3",
  heart: "M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z",
  move: "M3 21 16 8m-7 7V8l7-6v6h6l-7 7Zm-5 1-2 5h5m8-6 3-3M9 10l3-3",
  bow: "M3 3q17-1 18 18ZM3 21 21 3m-6 0h6v6M3 17h4v4",
  close: "M5 5l14 14m0-14L5 19",
  camera: "M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  menu: "M3 5h18M3 12h18M3 19h18",
  sound: "M3 9v6h4l6 5V4L7 9ZM16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9v6h4l6 5V4L7 9Zm13 0 6 6m0-6-6 6",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  closer: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6M10 7v6",
  farther: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6",
  book: "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
  deck: "M7 3h12v16H7zM4 6v16h12m-3-15 3 4-3 4-3-4Z",
  star: "M12 1l2 8 8 3-8 2-2 9-2-9-8-2 8-3Z",
  shield: "M12 2 3 5l1 9 8 8 8-8 1-9ZM12 3v18",
  mana: "M12 1 4 12l8 11 8-11ZM4 12h16L12 5Z",
  will: "M12 1q-1 7-6 9v-4q-8 16 6 16T18 6l-1 6Z",
  undo: "M9 5 3 11l6 6M4 11h10q7 0 7 8",
  swap: "M3 7h17l-4-4m5 14H4l4 4",
  camp: "M2 21 15 3M22 21 9 3M3 20h18m-12 0 3-5 3 5",
  fight: "M3 21l5-5m-4-4 8 8M6 14 18 2h4v4L10 18m4-4 7 7m-1-9-8 8M9 12 2 6V2h4l6 6",
  friend: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21q0-9 9-9t9 9z",
  event: "M7 8c0-7 11-7 10 0 0 4-5 3-5 8M12 20v1",
  cache: "M2 9h20v12H2zM2 9l3-5h14l3 5M9 9v5h6V9",
  boss: "M3 17 1 6l6 6 5-10 5 10 6-6-2 11ZM4 21h16",
  flag: "M5 22V3h16l-4 5 4 5H5",
  check: "M3 12l6 6L21 5",
  next: "M3 12h18l-7-7m7 7-7 7",
  wall: "M4 21h16M3 3h18v3H3zM6 6v13h12V6m-8 2v9m4-9v9",
  grave: "M10 2h4v5h6v4h-6v11h-4V11H4V7h6Z",
  ice: "M2 12h20M12 2v20M5 5l14 14M5 19 19 5",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  shade: "M14 2A10 10 0 1 0 22 15Q10 19 14 2Z",
  well: "M12 2Q-4 21 12 22 28 21 12 2ZM8 15q0 3 3 3",
  pit: "M3 10 7 5l7 3 6-3 2 6-6 9-6-3-4 2Z",
  altar: "M5 21h14M8 18l1-6-5-2V7h16v3l-5 2 1 6M12 1v4",
  eye: "M1 12Q12-4 23 12 12 28 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
};
paths.footprints = "M6 3a3 5 -10 1 1 1 10l-2-2L4 7ZM6 16l4-1 1 3-4 1ZM18 7a3 5 12 1 0-1 10l2-2 1-4ZM13 19l4 1-1 3-4-1Z";
paths.elite = paths.skull;
paths.fire = paths.will;
paths.briar = paths.leaf;
// The same generated sheets supply both in-world and interface artwork.
const glyphs = {
  attackMedal: 0,
  healthMedal: 1,
  wall: 16,
  fire: 19,
  grave: 20,
  briar: 21,
  well: 22,
  ice: 23,
  altar: 24,
  sun: 25,
  shade: 26,
  pit: 27,
};
const jewels = {
  heart: 0,
  sword: 1,
  move: 2,
  bow: 3,
  shield: 4,
  mana: 5,
  will: 6,
  eye: 7,
  star: 8,
  skull: 9,
  leaf: 10,
  mask: 11,
  camp: 12,
  fight: 13,
  event: 14,
  cache: 15,
  friend: 16,
  boss: 17,
  flag: 18,
  elite: 19,
};
// Uneven edges in the painted icon sheet need individual sampling windows.
const jewelBounds = [
  [8, 7, 244, 240],
  [254, 7, 244, 240],
  [501, 7, 248, 240],
  [752, 7, 246, 240],
  [1006, 7, 242, 240],
  [7, 252, 238, 238],
  [253, 251, 245, 243],
  [499, 251, 254, 239],
  [757, 251, 242, 242],
  [1007, 252, 234, 242],
  [3, 496, 242, 233],
  [253, 498, 240, 229],
  [500, 494, 252, 235],
  [758, 494, 243, 235],
  [1007, 496, 242, 233],
  [3, 739, 241, 233],
  [254, 738, 238, 234],
  [500, 738, 250, 234],
  [759, 738, 241, 234],
  [1006, 738, 242, 234],
  [2, 978, 244, 250],
  [250, 978, 246, 250],
  [499, 978, 249, 250],
  [755, 978, 246, 250],
  [1006, 978, 242, 250],
];
function jewel(i, k = "") {
  const [x, y, w, h] = jewelBounds[i];
  return (
    '<i aria-hidden="true" class="icon glyph jewel ' +
    k +
    '" style="background-size:' +
    125400 / w +
    "% " +
    125400 / h +
    "%;background-position:" +
    (100 * x) / (1254 - w) +
    "% " +
    (100 * y) / (1254 - h) +
    '%"></i>'
  );
}
function horizonPortrait(god){
  const n=god-6;
  return '<i class="art horizon-face plate-horizons" style="--column:'+(n%2)+';--line:'+Math.floor(n/2)+'"></i>';
}
const openingCards = [50, 1, 2, 0, 52, 3];
function miniature(i) {
  const tile = openingCards.indexOf(i);
  if (tile >= 0) {
    const x = tile%2 ? 99 : 1;
    const y = 0.6 + Math.floor(tile/2)*49.4;
    return `<i class="art miniature" aria-hidden="true" style="--ratio:2.25"><i class="print opening" style="background-size:204% 306%;background-position:${x}% ${y}%"></i></i>`;
  }
  if(i>=90)return '<i class="art miniature" aria-hidden="true" style="--ratio:1.5"><i class="print plate-horizons" style="background-size:204% 306%;background-position:'+(i===90?"1%":"99%")+' 50%"></i></i>';
  const volume = Math.floor(i / 30),
    row = Math.floor((i % 30) / 5),
    col = i % 5;
  const x = (col * 1536) / 5 + 4,
    y = (row * 1024) / 6 + 4,
    w = 1536 / 5 - 8,
    h = 1024 / 6 - 8;
  return `<i class="art miniature" aria-hidden="true" style="--ratio:${w / h}"><i class="print volume${volume}" style="background-size:${153600 / w}% ${102400 / h}%;background-position:${(100 * x) / (1536 - w)}% ${(100 * y) / (1024 - h)}%"></i></i>`;
}

const indicators = {
  heart: "Здоровье",
  shield: "Щит",
  sword: "Атака",
  fight: "Урон",
  move: "Движение",
  bow: "Дальность",
  mana: "Мана",
  will: "Воля",
  eye: "Пробуждение",
  deck: "Карты",
  fire: "Поджог",
};
function valueIcon(key, value, label = indicators[key]) {
  return (
    '<span class="amount" title="' +
    label +
    '" aria-label="' +
    label +
    " " +
    value +
    '">' +
    ic(key) +
    "<strong>" +
    value +
    "</strong></span>"
  );
}
// In prose, keep each number with its unit. Icons belong in compact readouts.
function accent(t) {
  return t.replace(/[+−]?\d+(?:[×/]\d+)?%?/g, "<strong>$&</strong>")
    .replace(/<\/strong> (?=ОЗ|урона|ман|воли|клет|к |щит|брон|ход)/g, "</strong> ");
}
// Sample the painted UI atlas in independent strips, preserving corner proportions.
// Only straight edges and the interior change size as the content changes.
function frame(name, xs, ys) {
  let html = '<i aria-hidden="true" class="frame ' + name + '">';
  for (let j = 1; j < ys.length; j++) {
    for (let i = 1; i < xs.length; i++) {
      const x = xs[i-1], y = ys[j-1], w = xs[i]-x, h = ys[j]-y;
      html += `<i style="background-size:${125400/w}% ${125400/h}%;background-position:${100*x/(1254-w)}% ${100*y/(1254-h)}%"></i>`;
    }
  }
  return html + "</i>";
}
const panelFrame = frame("inlay", [423, 524, 720, 820], [75, 177, 750, 850]);
const buttonFrame = frame("gilt", [7, 120, 539, 651], [899, 1053]);
// The text and the HP forecast remain live over these painted strips.
const bloodFrame = frame("vestment blood", [10, 184, 1071, 1245], [160, 296]);
const skillFrame = frame("vestment sigil", [10, 340, 916, 1245], [398, 594]);
const activeFrame = frame("vestment sigil", [10, 340, 916, 1245], [677, 865]);
const ironFrame = frame("vestment iron", [10, 240, 1015, 1245], [936, 1123]);
function commandArt(c) {
  const [kind, state] = c.split(" ");
  if (kind === "primary") return buttonFrame;
  if (kind === "round") return ic("attackMedal");
  if (state === "active" && (kind === "ability" || kind === "replace")) return activeFrame;
  if (kind === "ability") return skillFrame;
  return ["log", "replace", "secondary", "hard", "undo", "library"].includes(kind) ? ironFrame : "";
}
const atlasStyles = document.createElement("style");
atlasStyles.textContent = ["icons", "shrine", "paving", "masonry", "frieze", "offerings"]
  .map(
    (name, i) => ".glyph.sheet" + i + '{background-image:url("' + (document.getElementById(name).dataset.src||document.getElementById(name).src) + '")}',
  )
  .join("");
document.head.append(atlasStyles);
const ic = (k) =>
  jewels[k] != null
    ? jewel(jewels[k], k)
    : glyphs[k] != null
      ? '<i aria-hidden="true" class="icon glyph ' +
        k +
        " sheet" +
        Math.floor(glyphs[k] / 16) +
        '" style="background-position:' +
        ((glyphs[k] % 4) * 100) / 3 +
        "% " +
        (Math.floor((glyphs[k] % 16) / 4) * 100) / 3 +
        '%"></i>'
      : '<svg class="icon ' +
        k +
        '" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        paths[k] +
        '"/></svg>';
const btn = (a, t, c = "", tip = "", disabled = false, label = tip, pressed = null) =>
  '<button data-a="' +
  a +
  '" class="' +
  c +
  '" ' +
  (tip ? 'title="' + tip + '"' : "") +
  (label ? ' aria-label="' + label + '"' : "") +
  (pressed == null ? "" : ' aria-pressed="' + pressed + '"') +
  (disabled ? " disabled" : "") +
  ">" +
  commandArt(c) + t +
  "</button>";
function art(id, set = "faces", cols = 4, rows = cols) {
  const row = Math.floor(id / cols);
  const x = ((id % cols) * 100) / (cols - 1);
  // The four painted rows of spell icons have uneven heights.
  const y = set.startsWith("spells") ? [0.7, 32.2, 63.9, 97.4][row] : row * 100 / (rows - 1);
  return `<i class="art ${set}" style="background-position:${x}% ${y}%"></i>`;
}
const likeness = i => art(i%4, "heroes ink"+Math.floor(i/4), 2);
function allyFace(i){
  if(i<4)return art(companions[i][2]);
  return art(i-4, "companion-face", 3, 2);
}
const portrait = u => u.type>=26 ? horizonPortrait(u.type-18) : u.mate!=null ? allyFace(u.mate) : u.betrayer?allyFace(R.pact.ally):u.pic === -1 ? likeness(R.h) : u.type === 23 ? likeness(11) : art(u.pic);
const rule = '<span class="rule"></span>';
const controls = () =>
  "<nav>" +
  btn("help", ic("book"), "round", "Правила") +
  btn("sound", ic(muted ? "mute" : "sound"), "round", "Звук") +
  (screen !== "home" && R.tale ? btn("journal", ic("eye"), "round", "Летопись похода") :
     btn("archive",ic("eye"),"round","Архив походов")) +
  "</nav>";
const title = (t) => '<div class="eyebrow">' + rule + t + rule + "</div>";
const primary = (id, label) => btn(id, label, "primary");
const row = (a) => '<div class="row">' + a.join("") + "</div>";
const stat = (k, v, t) => '<span title="' + t + '">' + ic(k) + v + "</span>";
function toast(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  $("#toast").className = "on";
  timer = setTimeout(() => ($("#toast").className = ""), 2400);
}
// Short filtered noise envelopes.
let foley;
function noise(from,to,len,level=1,attack=.006,delay=0){
  if(muted||document.hidden||!window.AudioContext)return;
  try{
    ctx??=new AudioContext();
    if(ctx.state==="suspended")ctx.resume();
    if(!foley){
      foley=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.6),ctx.sampleRate);
      const samples=foley.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),t=ctx.currentTime+delay;
    source.buffer=foley;
    filter.type="bandpass";filter.Q.value=1.15;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+len);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime([.08,.18,.32][preferences.volume]*level,t+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,t+len);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t);source.stop(t+len);
  }catch{}
}
function ding(freq=380,len=.16){
  noise(freq*3,freq*.55,len,.48);
}
function foleyAction(k,id){
  if(k==="walk")return noise(640,170,.19,.85);
  if(k==="attack"||k==="enemy"){
    noise(2650,690,.19,.37,.06);
    return noise(470,82,.31,1.7,.009,.13);
  }
  if(k==="cast"){
    const e=cards[id]?.[3];
    if(bloodPrice(id))noise(180,69,.67,1.6,.02);
    if(["summon","twins"].includes(e))return noise(144,670,.66,1.45,.16);
    if(["ward","heal","rally","buff"].includes(e))return noise(860,4100,.57,.45,.12);
    noise(440,2200,.3,.66,.09);
    noise(1180,147,.42,1.1,.008,.25);
  }
}
let oath = 0,
  unlocked = [];
const slot = "godfall-run-1";
try {
  unlocked = JSON.parse(localStorage.getItem("godfall-gods")) || [];
} catch {}
try {
  save = JSON.parse(localStorage.getItem(slot));
  muted = localStorage.getItem("godfall-mute") === "1";
} catch {}
function persist() {
  if(lesson)return;
  for (let g of R.vanquished || [])
    if (!unlocked.includes(g)) {
      unlocked.push(g);
      try {
        localStorage.setItem("godfall-gods", JSON.stringify(unlocked));
      } catch {}
    }
  archiveEnding();
  save = ["won","lost"].includes(R.mode) && !nextPage() ? null : structuredClone(R);
  savedUndo = save?.mode === "battle" && undo ? structuredClone(undo) : null;
  saveNative();
  try {
    const back=JSON.stringify(savedUndo),current=JSON.stringify(save);
    if(localStorage.getItem(slot+"-undo")!==back)localStorage.setItem(slot+"-undo",back);
    if (save) {if(localStorage.getItem(slot)!==current)localStorage.setItem(slot,current);}
    else localStorage.removeItem(slot);
  } catch {
    toast("Сохранение доступно только до закрытия страницы");
  }
}
function savedPlace() {
  return heroes[save.h].name+" · земля "+(save.act+1)+(save.b && save.mode==="battle" ? " · ход "+save.b.turn : "");
}
let pickingMode=true;
const newcomer=()=>!save && !library.runs.length && !library.cycle.length && !unlocked.length &&
  !library.book?.cleared && !library.book?.battle && !library.field?.cleared && !library.field?.battle;
// Where the player stopped in a card mode: the line for the card and the label of its button.
function modePlace(key) {
  const s=library[key],b=s?.battle;
  if(!b && !s?.cleared)return null;
  try {
    const book=key==="book",r=duels.classes[book?duels.leader(s):s.active],name=heroes[r.hero].name;
    const live=b && (book?duels.live(b):fieldDuel.live(b));
    if(live)return ["Ход "+b.turn+" · "+name,book?"Продолжить дуэль":"Продолжить бой"];
    const done=book?duels.path(s).cleared:s.cleared,all=book?duels.chapters.length:fieldStory.chapters.length;
    return [(done<all?"Глава "+(done+1):"Сюжет пройден")+" · "+name,b?"Итог боя":"Продолжить"];
  } catch {return null;}
}
function modes() {
  const mode=(key,pic,icon,type,name,lead,start,place=null,first=false)=>btn(key,
    painting(pic,name)+(first?'<em class="mode-first">Начните здесь</em>':"")+
    '<span class="mode-text"><small'+(place?' class="mode-place"':"")+'>'+ic(icon)+' '+(place?.[0]??type)+'</small><strong>'+name+
    '</strong><span>'+lead+'</span><b>'+(place?.[1]??start)+' '+ic("next")+'</b></span>',"mode-card mode-"+pic[0]);
  root.innerHTML='<section class="home modes"><span class="embers" aria-hidden="true">'+"<i></i>".repeat(9)+'</span><h1 aria-label="Godfall"></h1><div class="mode-pair mode-trio">'+
    mode(save?"continue":"expedition",["world",1],"fight","Поход отрядом","Падение богов",
      "Каждое утро стоит кому-то жизни. Остановите Судью.","Выбрать героя",
      save && [savedPlace(),"Продолжить"],newcomer())+
    mode("bookccg",["book-entry",0],"deck","Дуэли на картах","Книга имён",
      "Вам пишет брат, которого никогда не было.","Открыть письмо",modePlace("book"))+
    mode("fieldccg",["ford",0],"move","Карты на поле боя","Хроника рубежа",
      "Через реку идут люди без имён.","Принять заставу",modePlace("field"))+
    '</div>'+(save?btn("expedition","Другой герой или новый поход","resume-run"):"")+
    '<div class="mode-footer">'+btn("hall",ic("star")+" Чертог","portal")+
    btn("settings",ic("menu")+" Настройки","portal")+btn("sound",ic(muted?"mute":"sound"),"round","Звук")+'</div></section>';
}
function home() {
  const first=Math.floor(chosen/4)*4;
  screen = "home";
  pickingMode=false;
  root.innerHTML =
    '<section class="home"><div class="hall-tools">'+
    btn("modes","‹ Режимы","portal")+
    btn("hall",ic("star")+"<span>Чертог</span>","portal","Чертог памяти · испытания и наследие")+btn("lesson",ic("move")+"<span>Урок</span>","portal","Пройти обучение")+'</div><div class="tools">' +
    controls() +
    '</div><header><h1 aria-label="Godfall"></h1>' +
    '<div class="pages">' + btn("page-"+((Math.floor(chosen/4)+2)%3), "‹", "round","Предыдущие герои") +
    btn("about","Герои "+(first+1)+"–"+Math.min(first+4,heroes.length)+" из "+heroes.length, "hero-sheet","История и умения героя") +
    btn("page-"+((Math.floor(chosen/4)+1)%3), "›", "round","Следующие герои") + "</div>" +
    '</header><div class="roster">' +
    heroes
      .map((h, i) => {
        if (Math.floor(i/4) !== Math.floor(chosen/4)) return "";
        const [hp, a, m, r] = h.stats;
        return btn(
          "hero-" + i,
          likeness(i) + (i===chosen?'<span class="more-info">Подробнее</span>':"")+
            '<span class="etch"></span><span class="details"><span class="crest">' +
            (i<4 ? jewel(20+i) : ic(h.icon)) +
            "</span><strong>" +
            h.name +
            '</strong><span class="summary">' +
            h.info +
            '</span><span class="stats">' +
            stat("heart", hp, "Здоровье") +
            stat("sword", a, "Атака") +
            stat("move", m, "Движение") +
            stat("bow", r, "Дальность") +
            '</span></span><i class="tick">' +
            ic("check") +
            "</i>",
          "champ c" + i%4 + (chosen === i ? " chosen" : ""),
          "", false, h.name + ". " + h.info, chosen === i,
        );
      })
      .join("") +
    '</div>' + motive(chosen) + '<div class="start">' +
    (save
      ? btn("continue", '<span>Продолжить<small>'+savedPlace()+'</small></span>', "primary","Продолжить · "+savedPlace()) + btn("new", "Новый поход", "secondary")
      : primary("new", "Начать поход " + ic("next"))) +
    '</div><div class="row">' +
    btn("oaths", ic("star") + oaths[oath][0] + ic("next"), "hard", "Выбрать дар и проклятие") +
    btn(
      "hard",
      ic("skull") + trials[rank][0] + " " + ic("next"),
      "hard",
      "Сменить сложность",
    ) +
    "</div></section>";
}
function showModal(name, content, wide = false, footer = "") {
  dialog.classList.toggle("wide", wide);
  dialog.setAttribute("aria-labelledby", "dialog-title");
  dialog.innerHTML = panelFrame +
    '<header><h2 id="dialog-title">' + name + '</h2>' +
    btn("close", ic("close"), "round close", "Закрыть") +
    '</header><div class="folio" tabindex="0">' + content + "</div>" + (footer ? '<footer>'+footer+'</footer>' : "");
  if (!dialog.open) dialog.showModal();
  hintScroll();
}
function help(i=0){
  const [chapter,title,alt,lead,example,detail]=manual[i];
  const contents=manual.map(([caption],n)=>btn("guide-"+n,caption,n===i?"active":"","Открыть главу «"+caption+"»",false,caption,n===i)).join("");
  const controls=[btn("guide-"+(i-1),"‹ Назад","", "",i===0),"<span>"+(i+1)+" / "+manual.length+"</span>",
    i<manual.length-1?btn("guide-"+(i+1),manual[i+1][0]+" ›"):btn("close","К игре")];
  const legend=["sword","fight","heart","shield","mana","will"].map(k=>"<span>"+ic(k)+indicators[k]+"</span>").join("");
  const keys=!window.Chronicle && !matchMedia("(pointer:coarse)").matches ? "<p>Клавиши · 1–6 выбирают карту, Q — умение, Z — отмена действия, пробел — конец хода, Esc — снять выбор.</p>":"";
  showModal("Книга похода",'<div class="manual-tabs guide">'+contents+'</div><article class="manual">'+
    '<div>'+btn("zoom-manual-"+i,painting(["manual",i],alt).replace("plate-manual","plate-manual scene-"+i)+'<span>Нажмите для увеличения</span>',"manual-pic",alt+" · увеличить")+'</div>'+
    '<div><h3>'+title+'</h3><p>'+lead+'</p><p class="example">'+example+'</p><p>'+detail+'</p></div></article>'+
    (i===0?'<div class="legend">'+legend+'</div>':"")+(i===4?keys:"")+
    '<div class="guide manual-extra">'+(screen==="home"?btn("lesson","Попробовать в бою"):"")+btn("settings","Настройки")+'</div>',true,
    '<div class="manual-nav">'+controls.join("")+'</div>');
}
function deckSlots() {
  return R.deck.map((id,i)=>R.deck.indexOf(id)===i?i:-1).filter(i=>i>=0);
}
function copies(i,deck=R.deck) {
  const n=deck.filter(id=>id===i).length;
  return n>1 ? " ×"+n : "";
}
function deckList(deck,gift=null){
  return '<div class="deck-list">'+[...new Set(deck)].map(i=>
    '<div class="item">'+miniature(i)+'<div><div class="deck-heading"><b>'+
    cards[i][0]+copies(i,deck)+(i===gift?" · дар":"")+'</b>'+valueIcon("mana",cards[i][1])+
    '</div><p>'+accent(describe(i))+'</p></div></div>').join("")+'</div>';
}
function linkInfo(){
  const [name,how,bonus]=classLinks[R.h];
  return "<h3>✦ "+name+"</h3><p>"+how+" <b>"+bonus+"</b>. "+
    (R.mode==="battle" && B.linkUsed?"Уже сработала в этом ходу.":"Один раз за ход.")+"</p>";
}
function inventory(tab=0) {
  const h = heroes[R.h];
  showModal(
    h.name + " · Поход",
    '<div class="guide">'+["Колода","Свита и дары"].map((s,i)=>btn("inventory-"+i,s,tab===i?"active":"")).join("")+"</div>"+
    (tab ? "<p>" +
      accent(passiveRule(R.h,R.rules||0)) + "</p>" +
      (R.rules>=6?linkInfo():"")+
      (R.school?"<p>Школа · "+traditions[R.school][0]+" · "+traditions[R.school][1]+"</p>":"") +
      runRules(R.rank??Number(R.hard),R.oath??0) +
      (R.spec >= 0 ? "<p>" + accent(specs[R.h][R.spec % 3].join(" • ")) + "</p>" : "") +
      (R.team.length || R.fallen.length ? "<h3>Спутники</h3>" : "") +
      R.team
        .map(t => travelCompanion(t.i)+"<p>"+recruitReasons[t.i]+"</p><p>Травмы "+t.w+"/3 · Доверие "+(t.trust||0)+"/2</p>")
        .join("") +
      (R.fallen.length
        ? "<p>Пали в бою — " + R.fallen.map((i) => companions[i][0]).join(", ") + "</p>"
        : "") +
      (R.relics.length || R.organs.length || R.laws.length ? "<h3>Дары и реликвии</h3>" : "") +
      [
        ...R.relics.map((i) => [...relics[i],i]),
        ...R.organs.map((i) => gods[i].slice(0, 2)),
        ...R.laws.map((i) => gods[i].slice(2)),
      ]
        .map(([n,t,id])=>'<div class="entry">'+(id!=null?relicImage(id):ic("boss"))+'<div><b>'+n+'</b> '+accent(t)+'</div></div>')
        .join("") :
      "<h3>" +
      ic("deck") +
      " Колода · " +
      R.deck.length +
      "</h3>" +
      (lesson?.reward?"<p>"+lesson.reward+" В начале боя вы берёте пять карт. Разыгранные карты уходят в сброс. Когда колода опустеет, сброс вернётся в колоду.</p>":"")+
      deckList(R.deck)) +
      "<p>Код мира · " +
      R.seed +
      "</p>",
    true,
  );
}
function battleBrief() {
  const [title,reason] = {
    ambush:["Засада","Стража Судьи перекрыла дорогу к первой печати. Победите всех противников, чтобы пройти через заставу."],
    fight:["Дозор","Путь к печати преграждает вражеский дозор. Победите всех врагов, чтобы продолжить путь."],
    elite:["Элита","Этот отряд охраняет реликвию. Победите всех врагов, чтобы получить её."],
    boss:["Печать "+(R.act+1)+" из 3","Защитники печати преграждают путь к Судье. Победите бога и его свиту, чтобы снять печать."],
    secret:["Переправа","Страж реки преграждает дорогу к тайнику. Победите его и всех его союзников."],
    final:["Престол","Все три печати сняты. Победите Судью и его свиту, чтобы решить, какой ценой наступит рассвет."]
  }[B.kind];
  return {title,reason};
}
function battleHeading() {
  if(B.mission) return btn("mission",missionText()+" ⓘ","mission-link","Задача боя");
  const title = lesson ? "Учебный бой" : B.kind==="final" ? monsters[18+R.god][0] : battleBrief().title;
  return btn("brief",(B.linkUsed?"✓ ":"")+title+" ⓘ","mission-link","Цель боя и состав отряда");
}
function topBar() {
  if(lesson)return lessonBar();
  if (["story","won","lost"].includes(screen)) return '<div class="top reading">'+
    btn("menu",ic("menu"),"round","Меню")+'<div class="location">'+heroes[R.h].name+'</div>'+
    (screen==="story"?'<button class="jump-answers" data-a="answers" hidden>К выбору ↓</button>':"")+
    (R.tale?btn("journal",ic("eye"),"round","Летопись похода"):"")+"</div>";
  return (
    '<div class="top">' +
    btn("menu", ic("menu"), "round", "Меню") +
    "<b>" +
    heroes[R.h].name +
    "</b>" +
    stat("heart", R.hp + " / " + R.max, "Здоровье героя") +
    '<div class="location">' +
    (R.mode==="battle" ? battleHeading()
      : '<small>Земля ' + (R.act + 1) + ' из 3</small>' + place()[0]) +
    "</div>" +
    btn("deck", ic("deck") + " " + R.deck.length, "library", "Колода и свита") +
    controls() +
    "</div>"
  );
}
function unit(u) {
  let lost = pred ? u.hp - pred.health[u.id] : 0;
  return (
    '<span data-piece="' + u.id + '" class="unit ' +
    (u.foe ? "enemy" : u.hero ? "leader" : "ally") +
    (u.used && u.moved ? " spent" : "") +
    '">' +
    portrait(u) +
    '<b class="pow" title="Атака">' + ic("attackMedal") +
    power(u) +
    '</b><b class="hp" title="Здоровье">' + ic("healthMedal") +
    u.hp +
    "</b>" +
    (u.shield || armor(u) ? '<small class="ward">' + ic("shield") + (u.shield + armor(u)) + "</small>" : "") +
    (lost > 0 ? '<small class="loss">−' + lost + "</small>" : "") +
    (u.foe ? '<small class="num" title="Порядок хода">' + (u.stun ? "×" : u.root ? "⊥" : u.order) + "</small>" : "") +
    "</span>"
  );
}
function slab(p, t) {
  // The orthographic grid uses the same painted materials as the 3D tiles.
  const col = x(p) === 0 ? 0 : x(p) === 8 ? 2 : 1;
  const row = y(p) === 0 ? 0 : y(p) === 5 ? 2 : 1;
  const corner = row !== 1 && col !== 1;
  const inlay = corner || ["sun", "shade", "mana", "well"].includes(t);
  const plain = (p * 7 + y(p) * 5 + land()) % 11 < 6;
  const sheet = inlay ? 4 : plain ? 2 : 3;
  const slot = inlay ? (corner ? 0 : 1) : plain ? (11*x(p) + 7*y(p) + 5*land())%9 : row*3+col;
  const n = inlay ? 2 : 3;
  return `<i class="slab glyph sheet${sheet}" style="background-size:${n*100}% ${n*100}%;background-position:${slot%n*100/(n-1)}% ${Math.floor(slot/n)*100/(n-1)}%"></i>`;
}
// Preview only occupied hostile targets. An area spell can also be aimed at empty ground.
let linkReady=false;
function targetOutcome(p,u){
  if(guidedLesson() || !options[p])return {};
  const extra=R.rules>=6 && !B.linkUsed && (
    (R.h===1 && selection.skill && B.fresh.includes(p)) ||
    (R.h===7 && selection.skill && u) ||
    (R.h===10 && hero().used && selection.id===0));
  if(!u?.foe && !extra)return {};
  return simulate(()=>{
    act(selection,p);
    const after=u && byId(u.id);
    return {link:B.link,hp:u?.foe && (after.hp!==u.hp || after.shield!==u.shield || options[p]==="attack") ? after.hp : null};
  });
}
function square(p) {
  let u = at(p),
    t = tile(p),
    danger = pred?.plans.some((f) => f.area.includes(p));
  const goal=B.mission?.points.includes(p);
  const {hp,link}=targetOutcome(p,u);
  if(link)linkReady=true;
  const marker=(goal?'<span class="quest-mark">'+(u?"":ic({shrine:"altar",rescue:"friend",seal:"star"}[B.mission.kind]))+'</span>':"")+
    (hp==null&&!link?"":'<span class="after-hit'+(hp===0?" lethal":"")+(link?" linked":"")+'">'+(hp==null?"":"→"+hp)+'</span>');
  let cname =
    "cell " +
    t +
    " " +
    (options[p] || "") +
    (danger ? " danger" : "") +
    (B.marks.includes(p) && foes().some((v) => v.boss && !v.stun) ? " marked" : "") +
    (u?.id === selection.id ? " selected" : "");
  return btn(
    "cell-" + p,
    arena.enabled
      ? marker
      : marker + slab(p,t) + (t !== "floor" ? ic(t) : "") +
          (B.shadows.includes(p) ? '<i class="shadow">' + ic("mask") + "</i>" : "") +
          (u ? unit(u) : "") +
          (danger ? '<i class="warning"></i>' : ""),
    cname,
    "", false,
    (u ? u.name + ", атака " + power(u) + ", здоровье " + u.hp + ". " : "") +
    (hp==null?"":"После удара "+hp+" ОЗ. ")+
    (link?"Связка "+link+". ":"")+
    ({walk:"Можно пройти. ",attack:"Можно атаковать. ",cast:"Можно применить. "}[options[p]]||"") +
    (goal?missions[B.mission.kind][0]+". ":"")+ground[t][0] + ", " + (x(p)+1) + " × " + (y(p)+1),
  );
}
// A compact face for the hand. The long form remains accessible after selection.
function cardSummary(i) {
  const { e, n, atk: attack, hp: health } = cardValues(i);
  const dmg = valueIcon("fight", n);
  const hp = (k) => valueIcon("heart", k);
  const atk = (k) => valueIcon("sword", k);
  const join = (a, b) => a + "<br>" + b;
  switch (e) {
    case "summon":
    case "twins":
      return join(e === "summon" ? "Призыв" : "Два бойца", atk(attack) + "　" + hp(health));
    case "ward":
      return join(valueIcon("shield", "+" + n), "Союзнику");
    case "rally":
      return join(valueIcon("shield", "+" + n), "Всему отряду");
    case "buff":
      return join(atk("+" + n), "До конца боя");
    case "hit":
      return join(dmg, "Врагу");
    case "push":
      return join(dmg, "Толчок на 2");
    case "pull":
      return join(dmg, "Тянет на 2");
    case "line":
      return join(dmg, "Врагам в ряду");
    case "wave":
      return join(dmg, "Всем врагам");
    case "area":
      return join(dmg, "В зоне 3×3");
    case "stop":
      return join(dmg, "Оглушение");
    case "root":
      return join(dmg, "Без движения");
    case "burn":
      return join(dmg, "Поджог");
    case "corpse":
      return join(dmg, "Взрыв могилы");
    case "blood":
      return join(hp("−3") + "　" + valueIcon("mana", "+" + n), "Герою");
    case "leech":
    case "drain":
      return join(dmg, hp(e === "leech" ? "+4" : "+2") + " герою");
    case "devour":
      return join("За могилу", hp("+" + n) + "　" + atk("+1"));
    case "crush":
      return join(valueIcon("fight", weakCrush() + " → " + n), "Если скован");
    case "heal":
      return join(hp("+" + n), "Союзнику");
    case "cure":
      return join(hp("+" + n), "Всему отряду");
    case "kill":
      return join("Казнь", hp("≤" + n));
    case "again":
      return "Ещё шаг и атака";
    case "vines":
      return "Сковывает всех врагов";
    case "shade":
      return join("Тень", valueIcon("shield", "+1"));
    case "thorns":
      return "Шипы крестом";
    case "graves":
      return "Могилы крестом";
    case "wall": return "Колонна";
    case "swap": return "Обмен местами";
    case "jump": return "Перенос героя";
    default:
      return describe(i);
  }
}
function handCard(i, j) {
  const [name, , , kind] = cards[i],
    n = cost(j), price=Math.min(hero().hp-1,bloodPrice(i)+has(31));
  const family = i < 48 ? Math.floor(i / 12) : 4;
  const type = ["twins", "summon"].includes(kind)
    ? "Призыв"
    : ["ward", "rally", "buff", "again", "heal", "cure"].includes(kind)
      ? "Поддержка"
      : ["wall", "thorns", "graves", "jump", "swap", "vines", "shade"].includes(kind)
        ? "Манёвр"
        : "Заклинание";
  const info = describe(i),
    suit = family < 4 ? heroes[family].name : "Общая карта";
  const face =
    panelFrame + miniature(i) + (activeResonance(i)?'<span class="combo-star" aria-hidden="true">★</span>':"")+
    (price?'<span class="blood-price">−'+price+' ОЗ</span>':"")+
    '<span class="price">' +
    ic("mana") +
    "<strong>" +
    n +
    "</strong></span><b>" +
    name +
    '</b><span class="effect">' +
    cardSummary(i) +
    "</span>";
  return btn(
    "card-" + j,
    face +
      '<span class="enlarged" aria-hidden="true">' +
      panelFrame + miniature(i) +
      "<small>" +
      suit +
      " · " +
      type +
      "</small><b>" +
      name +
      '</b><span class="effect">' +
      accent(info) +
      "</span><small>" +
      valueIcon("mana", n) +
      "　·　Клавиша " +
      (j + 1) +
      "</small></span>",
    "card c" +
      family +
      (name.length >= 14 ? " long-name" : "") +
      (j === selection.card ? " picked" : "") +
      (n > B.mana ? " expensive" : ""),
    "",
    false,
    name + " · Мана " + n + ". " + info,
    selection.card === j,
  );
}
function actionStatus(u) {
  function indicator(label, spent, title) {
    return `<span class="${spent ? "spent" : ""}" title="${title}" aria-label="${title}"><i></i>${label}</span>`;
  }
  return '<div class="actions">' +
    indicator("Шаг", u.moved, u.moved ? "Шаг использован" : "Шаг доступен") +
    indicator("Атака", u.used, u.used ? "Атака использована" : "Атака доступна") + "</div>";
}
function skillInfo(ab) {
  const statLine = (label, key, n) => '<div class="parameter">' + label + valueIcon(key, n) + "</div>";
  const [hp, atk] = summonStats(1);
  switch (ab[3]) {
    case "ram": return "<p>Отбрасывает врага на 2 клетки.</p>" +
      statLine("Дальность", "bow", 3) + statLine("Урон при столкновении", "fight", 4 + 4 * has(18));
    case "raise": return "<p>Поднимает скелета из свободной могилы.</p>" +
      statLine("Атака", "sword", atk + Number(spec(1)) + (law(3) ? 2 : 0)) + statLine("Здоровье", "heart", hp);
    case "grove": return "<p>Шипы растут крестом и лишают врагов движения.</p>" +
      statLine("Урон от шипов", "fight", spec(8) ? 4 : 2);
    case "shift": return "<p>Меняет героя местами с тенью или врагом в пределах 4 клеток.</p>" +
      statLine("Щит героя", "shield", "+3");
    default: return "<p>" + accent(ab[1]) + "</p>";
  }
}
function unitPanel(u, h, ab) {
  const hpAfter = Math.min(u.hp, pred?.health[u.id] ?? u.hp);
  const loss = u.hp - hpAfter;
  const healthTitle = loss ? "После хода врагов останется " + hpAfter + " ОЗ" : "Здоровье";
  const bar = `<div class="vital" role="meter" aria-label="Здоровье" aria-valuemin="0"
    aria-valuenow="${u.hp}" aria-valuemax="${u.max}" title="${healthTitle}">
    ${bloodFrame}
    <span class="reservoir">
      <i class="missing" style="left:${100*u.hp/u.max}%"></i>
      <i class="at-risk" style="left:${100*hpAfter/u.max}%;width:${100*loss/u.max}%"></i>
    </span>
    <b>${u.hp} / ${u.max}</b>
  </div>`;
  return (
    '<aside class="left c' +
    R.h%4 +
    '">' +
    panelFrame + btn("details", portrait(u), "unit-info shrine", "Сведения о бойце") +
    "<h2>" +
    u.name +
    "</h2>" +
    bar +
    '<div class="stats">' +
    stat("sword", power(u), "Атака") +
    stat("move", u.mv, "Движение") +
    stat("bow", u.range, "Дальность") +
    stat("shield", u.shield + armor(u), "Щит и броня") +
    "</div>" +
    actionStatus(u) +
    (ab
      ? btn(
          "skill",
          "<b>" + ab[0] + "</b>" + valueIcon("will", ab[2]),
          "ability" + (selection.skill ? " active" : ""),
          u.cast ? "Умение уже использовано" : ab[2] > B.will ? "Недостаточно воли" : ab[0] + " (Q)",
          u.cast || ab[2] > B.will || busy,
          ab[0] + " · Воля " + ab[2], !!selection.skill,
        ) +
        '<div class="skill-info">' + skillInfo(ab) + '</div>'
      : "") +
    (u.hero
      ? '<div class="passive">' +
        "<b>" +
        h.passive +
        "</b><p>" +
        accent(passiveRule(R.h,R.rules||0)) +
        "</p></div>"
      : u.mate != null
        ? '<div class="passive"><b>' + companions[u.mate][1] + "</b><p>Травмы · " +
          (R.team.find(t => t.i === u.mate)?.w ?? 0) + " из 3</p></div>"
        : '<div class="passive"><b>Призванный боец</b><p>Останется в отряде до конца боя.</p></div>') +
    "</aside>"
  );
}
function damageForecast() {
  if (!pred) return "";
  const lost = allies().reduce((total, u) => total + Math.max(0, u.hp - pred.health[u.id]), 0);
  return '<div class="forecast" title="Прогноз до следующего хода"><span>Ожидаемый урон</span>' +
    (lost ? valueIcon("heart", "−" + lost, "Потеря здоровья к следующему ходу") : "<strong>Нет</strong>") +
    '</div>';
}
// The field scrolls independently of the hand. Keep the same view as actions redraw the board.
function showFieldCell(target, center=false) {
  const field = $(".field-window.zoomed");
  if (!field || !target) return;
  const view = field.getBoundingClientRect();
  const cell = target.getBoundingClientRect();
  if (center || cell.left < view.left || cell.right > view.right || cell.top < view.top || cell.bottom > view.bottom)
    field.scrollBy(cell.x + cell.width/2 - view.x - view.width/2, cell.y + cell.height/2 - view.y - view.height/2);
}
function setFieldZoom(position) {
  const field = $(".field-window");
  const on = !!position;
  field.classList.toggle("zoomed", on);
  const button = $(".field-zoom");
  button.innerHTML = ic(on ? "farther" : "closer");
  button.title = on ? "Показать всё поле" : "Увеличить поле боя";
  button.setAttribute("aria-label",button.title);
  if (on) field.scrollTo(position.left,position.top);
}
function combat() {
  const u = byId(selection.id),
    ab = ability(u),
    h = heroes[R.h],
    card = selection.card != null;
  options = busy || selection.swap ? {} : targets(selection);
  linkReady=false;
  pred = busy ? null : forecast();
  const status = busy
    ? "Ход врага"
    : selection.swap ? "Замена карты"
    : selection.skill || card
      ? Object.keys(options).length ? "Выберите цель" : "Нет целей"
      : "Ваш ход";
  return (
    '<section class="combat ' +
    (arena.enabled ? "depth" : "") +
    '">' +
    unitPanel(u, h, ab) +
    '<div class="center"><div class="combathead"><span><b>' + status +
    '</b><small>' + (status === "Ваш ход" || busy ? B.turn : "Ход " + B.turn) + "</small></span>" +
    (lesson?"":btn("speed","×"+enemySpeed(),"turn-speed","Скорость врагов ×"+enemySpeed()+" · Изменить"))+
    btn("undo", "Отмена", "undo", "Отменить последнее действие", (!undo && !(guidedLesson() && (selection.card!=null || selection.skill))) || busy) +
    btn("fieldzoom", ic("closer"), "field-zoom", "Увеличить поле боя") +
    '<div class="camera-switch" role="group" aria-label="Вид поля">' + ironFrame +
    ["2D", "3D"].map((label, i) => {
      const current = arena.enabled === Boolean(i);
      return btn(current ? "view" : "camera", label, "camera", i ? "Объёмный вид" : "Вид сверху", current,
        i ? "Объёмный вид" : "Вид сверху", current);
    }).join("") + "</div>" +
    '</div><div class="field-window">' +
    (arena.enabled
      ? '<div class="arena"><canvas width="1500" height="862" aria-hidden="true"></canvas>'
      : '<div class="board">') +
    cells.map(square).join("") +
    '</div></div><div class="hint" id="hint" aria-live="polite">' +
    hint() +
    "</div></div>" +
    '<aside class="right">' + panelFrame + '<h3>Намерения врагов</h3><div class="intents">' +
    foes()
      .map((v) =>
        btn(
          "intent-" + v.id,
          '<span class="face">' +
            portrait(v) +
            "<em>" +
            v.order +
            "</em></span><span><b>" +
            v.name +
            "</b><small>" +
            (v.sleep ? "Призван" : v.stun ? "Оглушён" : aiText[v.ai]) +
            "</small></span>" +
            (v.stun || v.sleep ? "" : "<strong"+(pred?.plans.find(p=>p.id===v.id)?.loss.length?' class="risk-hp"':"")+">" + ic("sword") + power(v) + "</strong>"),
          "intent",
          v.name + " · " + (v.sleep ? "Призван" : v.stun ? "Оглушён" : aiText[v.ai] + " · Атака " + power(v)),
        ),
      )
      .join("") +
    "</div>" +
    damageForecast() +
    '<div id="inspect">' +
    inspect() +
    "</div>" +
    btn("log", "Журнал боя", "log") +
    "</aside></section>" +
    '<div class="bottom"><div class="resources">' +
    '<div class="pools">' +
    stat("mana", B.mana, "Мана") + '<span>Мана</span>' +
    stat("will", B.will, "Воля") + '<span>Воля</span></div>' +
    btn(
      "replace",
      selection.swap ? "Отмена" :
        '<span class="swap-full">Заменить карту</span><span class="swap-short">Обмен</span><span class="swap-count">' + B.swaps + '</span>',
      "replace" + (selection.swap ? " active" : ""),
      selection.swap ? "Отменить замену" : "Заменить карту · Осталось замен " + B.swaps,
      !B.swaps || busy || (!B.draw.length && !B.discard.length),
      selection.swap ? "Отменить замену" : "Заменить карту · Осталось замен " + B.swaps, !!selection.swap,
    ) +
    "<small>" + (B.swaps === 1 ? "Осталась 1 замена" : B.swaps ? "Осталось " + B.swaps + " замены" : "Замен больше нет") + "</small></div>" +
    '<div class="hand'+(selection.swap?" trading":"")+'">' +
    B.hand.map(handCard).join("") +
    '</div><div class="finish">' +
    btn("end", busy ? "Ход врага" : "Конец хода", "primary", "Завершить ход (Пробел)", busy) +
    '<small><span class="draw-pile">' + ic("deck") + " Колода " + B.draw.length +
    '</span><span class="discard-pile">' + ic("swap") + " Сброс " + B.discard.length + "</span>" +
    "</small></div></div>"
  );
}
function hint() {
  if (busy) return "Враги действуют по порядку";
  if (selection.swap) return "Выберите карту для обмена";
  if(linkReady && !selection.skill && selection.card==null)
    return "<span>✦ "+classLinks[R.h][0]+" · "+classLinks[R.h][2]+"</span>";

  if (selection.card != null) {
    let i = B.hand[selection.card];
    const tip = bloodPrice(i)>=hero().hp ? "Недостаточно здоровья" : cost(selection.card) > B.mana ? "Нужно ещё "+(cost(selection.card)-B.mana)+" маны · можно заменить" :
      !Object.keys(options).length ? "Нет подходящих целей" : cards[i][0];
    return "<span><b>" + tip + "</b> · " + accent(describe(i)) + "</span>";
  }
  if (selection.skill) {
    const ab=ability(byId(selection.id)), key=ab[3];
    if (!Object.keys(options).length)
      return key === "raise" ? "На поле нет свободных могил" : "Нет подходящих целей для умения";
    const detail={
      ram: "Оттолкнуть на 2 клетки · радиус 3",
      trap: "Выберите врага в пределах 3 клеток",
      pin: "Выберите врага для выстрела",
      raise: "Выберите свободную могилу",
      grove: "Выберите центр зарослей",
      shift: "Выберите тень или врага в пределах 4 клеток",
      guard: "Выберите союзника для защиты",
      heal: "Выберите союзника для лечения",
      bell: "Выберите любого союзника, чтобы дать щит всему отряду",
      fire: "Выберите свободную клетку для поджога",
    }[key] || ab[1];
    return '<span>'+detail+" · "+valueIcon("will",ab[2])+'</span>';
  }
  if(lesson && !guidedLesson())return '<span class="lesson-text">У Гончей '+foes()[0].hp+' ОЗ. Победите её своим способом.</span>';
  if(!lesson && B.kind==="ambush" && B.turn===1 && selection.id===0 && !hero().moved && !hero().used && !hero().cast && !B.played)
    return "<span>Победите стражу. "+(R.team.length?"Выберите спутника, чтобы отдать ему приказ.":"Берегите героя.")+"</span>";
  if(!lesson && R.wins<3 && Object.values(options).includes("attack"))
    return "<span>Стрелка показывает, сколько ОЗ останется у врага после удара.</span>";
  if(B.mission)return "<span>Выполните задачу (+3 ОЗ"+(crownShield()?", −3 к щиту бога":"")+") или победите всех врагов.</span>";
  if(B.marks.length && foes().some(u=>u.boss&&!u.stun))return '<span class="rite-hint">'+rites[R.god][0]+" · "+rites[R.god][1]+"</span>";
  if(!lesson && R.wins<3){
    if(pred?.plans.some(f=>f.loss.length))return "<span>Красным показаны потери. Нажмите портрет врага для прогноза.</span>";
    if(B.hand.some(activeResonance))return "<span>★ Карта усилена реликвией. Удерживайте карту для подробностей.</span>";
    return "<span>Карты тратят ману, умения — волю. У каждого бойца свой шаг и удар.</span>";
  }
  return '<span class="legend-move">Шаг</span><span class="legend-hit">Атака</span><span>Выберите бойца, карту или умение</span>';
}
function unitReadout(u) {
  return (
    [
      valueIcon("heart", u.hp + "/" + u.max),
      valueIcon("sword", power(u)),
      valueIcon("move", u.mv),
      valueIcon("bow", u.range),
    ].join(" ") +
    "<br>" +
    valueIcon("shield", u.shield) +
    " Щит · " +
    valueIcon("shield", armor(u), "Броня") +
    " Броня"
  );
}
function inspect(p) {
  if (p == null && foes().some((u) => u.boss))
    return "<b>" + rites[R.god][0] + "</b><p>До атаки босса · " + accent(rites[R.god][1]) + "</p>";
  if (p == null) return "<b>" + place()[0] + "</b><p>" + accent(place()[2]) + "</p>";
  let u = at(p),
    [n, d] = ground[tile(p)];
  return (
    (u
      ? "<b>" +
        u.name +
        '</b><p class="readout">' +
        unitReadout(u) +
        (flanked(u) ? "<br>В окружении" : "") +
        "</p>"
      : "") + (u && tile(p) === "floor" ? "" : "<b>" + n + "</b><p>" + accent(d) + "</p>")
  );
}
function highlight(p,enemyIntent=false) {
  if(guidedLesson()&&!enemyIntent)return lessonHint();
  if (busy || screen !== "battle") return;
  let plan = pred.plans.find((f) => f.from === p);
  document
    .querySelectorAll(".focus,.impact,.tracking,.route,.aim-zone,.aim-point,.victim")
    .forEach((e) => e.classList.remove("focus", "impact", "tracking","route","aim-zone","aim-point","victim"));
  root.querySelectorAll(".ghost,.attack-path").forEach(e=>e.remove());
  if (plan && (enemyIntent || !options[p])) {
    drawThreat(plan);
    $('[data-a="intent-' + plan.id + '"]')?.classList.add("tracking");
    for (let q of plan.area) $('[data-a="cell-' + q + '"]').classList.add("impact");
    for (let q of [p, plan.to]) $('[data-a="cell-' + q + '"]').classList.add("focus");
  }
  if (!arena.enabled && options[p] === "walk") {
    const parents = {};
    reachable(byId(selection.id), parents);
    for (let q = p; parents[q] != null; q = parents[q])
      $('[data-a="cell-' + q + '"]').classList.add("route");
  }
  $("#inspect").innerHTML = inspect(p);
  let t = hint();
  if (!enemyIntent && p != null && options[p]) {
    const button=q=>$('[data-a="cell-'+q+'"]');
    const card=selection.card!=null?cards[B.hand[selection.card]]:null;
    const type=card?.[3] || (selection.skill?ability(byId(selection.id))[3]:"");
    const zone=["area","corpse","hymn","toll"].includes(type)?around(p):
      ["grove","graves","thorns"].includes(type)?[p,...cross(p)]:type==="line"?cells.filter(q=>y(q)===y(p)):[];
    for(const q of zone) button(q).classList.add("aim-zone");
    button(p).classList.add("aim-point");
    const action=options[p];
    const preview=simulate(()=>{
      const stats=B.units.map(u=>({...u})), mana=B.mana, will=B.will;
      act(selection,p);
      const changes=[];
      for(const u of B.units){
        const prev=stats[u.id];
        if(!prev) {changes.push("Призыв · "+u.name);continue;}
        if(u.hp!==prev.hp)changes.push(u.name+" "+prev.hp+" → "+u.hp+" ОЗ");
        if(u.shield!==prev.shield)changes.push(u.name+" · щит "+prev.shield+" → "+u.shield);
        if(u.atk!==prev.atk)changes.push(u.name+" · атака "+prev.atk+" → "+u.atk);
        if(u.root&&!prev.root)changes.push(u.name+" · скован");
        if(u.stun&&!prev.stun)changes.push(u.name+" · оглушён");
      }
      if(R.mode==="reward"&&B.mission)changes.push("Победа");
      if(R.mode==="lost")changes.push("Поход закончится");
      if(R.mode==="battle" && B.marks.includes(hero().p) && foes().some(u=>u.boss&&!u.stun))changes.push("Герой под ритуалом");
      if(B.mana>mana)changes.push("+"+(B.mana-mana)+" маны · станет "+B.mana);
      if(B.will>will)changes.push("+"+(B.will-will)+" воли · станет "+B.will);
      if(B.combo)changes.push(B.combo);
      if(B.link)changes.unshift("✦ "+B.link);
      return {changes,units:B.units.slice(stats.length)};
    });
    for(const u of preview.units){
      const ghost=document.createElement("span");
      ghost.className="ghost";ghost.innerHTML=portrait(u);ghost.dataset.pic=u.pic;
      button(u.p).append(ghost);
    }
    t=(action==="walk"?ground[tile(p)][0]+" · ":"")+
      (preview.changes.join(" · ") || (action==="walk"?"Переместиться":action==="attack"?"Ударить":card?describe(B.hand[selection.card]):ability(byId(selection.id))[1]));
  } else if (p != null) t = (at(p)?.name || ground[tile(p)][0]) + " · " + ground[tile(p)][1];
  if (plan && (enemyIntent || !options[p]))
    t = byId(plan.id).name + " · " + (plan.loss.length ? plan.loss.join(" · ") : "Союзники не получат урона");
  $("#hint").innerHTML = p == null ? hint() : "<span>" + accent(t) + "</span>";
}
const marks = {
  boss: "Бог региона",
  elite: "Элита",
  camp: "Лагерь",
  cache: "Реликвия",
  friend: "Спутник",
  event: "Событие",
  fight: "Бой",
  flag: "Отряд",
  bond:"След", vault:"Переправа",
};
function routeInfo(){
  const m=R.map;
  showModal("Путь к короне",
    "<p>На клетке с короной вас ждёт хранитель печати. Победите его и его свиту. Когда снимете все три печати, путь к Судье откроется.</p>"+
    "<h3>Быстрый марш · "+(marchReady()?"возможен":"упущен")+"</h3><p>Если дойдёте до короны за 6 шагов до полного пробуждения, герой получит 5 единиц щита в начале боя. Шагов сделано — "+(m.steps||0)+".</p>"+
    "<h3>Задачи · щит бога "+crownShield()+"</h3><p>У бога этой земли 6 единиц щита. Каждая выполненная задача в бою снимает 3 единицы. Если просто победить всех врагов, щит останется прежним.</p>"+
    "<h3>Малый отряд · "+(smallParty()?"скидка активна":"скидки нет")+"</h3><p>С одним спутником или без спутников первая карта каждого хода стоит на 1 ману меньше. Призванные существа не влияют на скидку.</p>"+
    "<p>Марш и задания можно совместить. В следующей земле шаги и задачи считаются заново.</p>");
}
function world() {
  let m = R.map;
  const next=Math.min(100,m.wake+pace());
  const phase=m.wake>=75?"Охота":m.wake>=50?"Ярость":m.wake>=25?"Элита":"Пробуждение";
  const border=m.wake>=75?"100% · Пожиратель":m.wake>=50?"75% · начало охоты":m.wake>=25?"50% · враги бьют сильнее":"25% · чаще встречается элита";
  let map = cells
    .map((p) => {
      const here = p === m.p,
        fog = !m.seen.includes(p) && p !== 25,
        k = here ? "flag" : fog ? "" : m.tiles[p],
        ok = cross(m.p).includes(p);
      return btn(
        "travel-" + p,
        k ? ic(mapSymbol(k)) : fog ? "" : "·",
        "cell spot " + (k || "") + (fog ? " fog" : "") + (ok ? " near" : ""),
        marks[k] || (fog ? "Туман" : "Дорога"),
        !ok,
      );
    })
    .join("");
  return (
    '<section class="world"><div>' +
    title("Хранитель печати · " + place()[1]) +
    "<h2>" +
    place()[0] +
    '</h2><div class="board mapboard'+(land()===0?' ash':'')+'" style="--column:'+(land()%2)+';--line:'+Math.floor(land()/2)+'">' +
    map +
    "</div>"+(lesson ? lessonRoute() : R.rules>=6 ? btn("route","К короне"+(marchReady()?" · Марш "+(m.steps||0)+"/6":"")+" · Щит бога "+crownShield()+" ⓘ","route-link","Путь к короне и бонусы отряда") :
    "<p>Победите бога на клетке с короной "+ic("boss")+", чтобы снять печать.</p>")+
    "</div><aside class=\""+(m.wake>=75?"hunting":"")+"\">" + panelFrame + "<h3>" +
    ic("eye") +
        " "+phase+" · "+m.wake+"% → "+next+'%</h3><meter value="'+m.wake+'" max="100" low="25" high="75" optimum="0"></meter>'+
    '<p class="threshold">'+border+'</p><p>'+accent(place()[2])+'</p><div class="map-keys">'+
    Object.entries(marks).filter(([k])=>!["bond","vault"].includes(k)||Object.values(m.tiles).includes(k)).map(([k,v])=>btn("key-"+k,ic(mapSymbol(k))+v,"key "+k)).join("")+
    "</div></aside></section>"
  );
}

const relicSigns=["mana","boss","leaf","move","sword","event","will","heart","ice","shield","fight","deck","fire","flag","cache","bow",
  "well","mask","wall","grave","friend","camp","elite","star","sun","briar","pit","shade","eye","altar","skull","fire","boss","shield","well","flag","mana","wall","ice","heart","will","bow"];
function relicImage(i){
  return i===26?art(5,"spells abyss-art"):ic(relicSigns[i]);
}
function encounter() {
  let titleText = "",
    desc = "",
    list = [],
    skip = "",
    label = "Путь к престолу";
  let o = R.offer;
  switch (R.mode) {
    case "reward":
      label = R.lastMission?"Задача выполнена · +3 ОЗ":"Победа";
      titleText = "Выберите карту";
      desc = "Добавьте карту в колоду или восстановите герою "+(R.rank>=2?2:4)+" ОЗ.";
      if(R.rules>=6 && R.lastMission)desc="Щит бога земли · "+crownShield()+". "+desc;
      list = o.map(i=>{
        const combo=resonanceFor(i);
        const tag=combo>=0 && has(resonanceStart+combo) ? " · ★ "+relics[resonanceStart+combo][0] : "";
        return [cards[i][0],cardText(i),miniature(i),"Мана "+valueIcon("mana",cards[i][1])+tag];
      });
      skip = "Отдохнуть · " + valueIcon("heart",R.rank>=2?"+2":"+4");
      if(lesson){
        desc="Карта пополнит колоду. В следующем бою вы сможете вытянуть её в руку.";
        if(R.hp===R.max)skip="Пропустить";
      }
      break;
    case "friend":
      titleText = "Кого взять в отряд?";
      desc = smallParty() && R.team.length===1
        ? "Со вторым спутником пропадёт скидка на первую карту каждого хода."
        : "У каждого свои счёты с Судьёй. Выберите одного спутника или пройдите мимо.";
      list = o.map((i) => {
        let [n, r, p, s, k] = companions[i];
        return [n, recruitReasons[i]+" "+skills[k][1], allyFace(i), r + " · " + valueIcon("heart", s[0])];
      });
      skip = "Пройти мимо";
      break;
    case "camp":
      titleText = "Тихий костёр";
      desc = "До рассвета есть время на одно дело.";
      list = [
        ["Перевязка", "Здоровье "+R.hp+" → "+Math.min(R.max,R.hp+10)+". Травм излечится · "+R.team.filter(t=>t.w).length, ic("heart")],
        ["Забвение", "Удалить одну карту из колоды.", ic("deck"), "", R.deck.length <= 6],
        ["Усыпление", "Пробуждение "+R.map.wake+"% → "+Math.max(0,R.map.wake-22)+"%", ic("eye")],
      ];
      break;
    case "prune":
      titleText = "Забыть карту";
      list = deckSlots().map(j=>{const i=R.deck[j];return [cards[i][0]+copies(i),describe(i),miniature(i)]});
      skip = "Назад";
      break;
    case "event":
      [titleText, desc] = sites[R.event];
      label = "Событие";
      list = eventChoice().map(([n,t,p,locked],i)=>{
        const kind=R.event%5, wake=R.map.wake;
        let img=i===0?(kind===1?ic("heart"):relicImage(o[1])):i===1?kind===2?ic("eye"):miniature(o[0]):ic(kind===4?"fight":kind===3?"friend":"move");
        if(kind===1 && i===0) p="Отдать «"+cards[R.deck.at(-1)][0]+"»";
        if(kind===2 && i===1) t="Пробуждение "+wake+"% → "+Math.max(0,wake-30)+"%";
        if(kind===3 && i===2){
          const names=R.team.filter(t=>t.w).map(t=>companions[t.i][0]);
          t=names.length?"Снять травмы · "+names.join(", "):"У спутников нет травм";
        }
        if(i===1 && kind!==2 || i===2 && kind===3) p="Пробуждение "+wake+"% → "+Math.min(99,wake+(i===1?10:4))+"%";
        return [n,t,img,p,locked];
      });
      break;
    case "relic":
      titleText = "Выберите реликвию";
      desc = "Её сила останется с вами до конца похода.";
      if(lesson)desc=lesson.reward+" Реликвия действует сама до конца похода.";
      list = o.map(i=>{
        const fits=i>=resonanceStart?R.deck.filter(id=>resonanceFor(id)===i-resonanceStart):[];
        return [...relics[i],relicImage(i),fits.length?"★ В колоде · "+fits.length:""];
      });
      break;
    case "god": {
      let g = gods[R.god];
      label = monsters[18 + R.god][0] + ([1,9].includes(R.god) ? " повержена" : " повержен");
      titleText = "Наследие бога";
      desc =
        R.god>=8?"После ритуала +10 ОЗ. Выберите один дар.":"После ритуала +10 ОЗ. Открыта клятва «" + oaths[R.god + 3][0] + "».";
      list = [
        [g[0], g[1], ic("heart"), "Поглощение"],
        [cards[godCard(R.god)][0], describe(godCard(R.god)), miniature(godCard(R.god)), "Подчинение • карта"],
        [g[2], g[3], ic("eye"), "Осквернение • закон"],
      ];
      break;
    }
    case "spec":
      titleText = "Выберите специализацию";
      desc="Усиление действует до конца похода.";
      list = specs[R.h].map((s, i) => [...s, art((4 * R.h + i)%16, "spells")]);
      break;
    default: return resultView();
  }
  return (
    '<section class="encounter '+R.mode+'"><div class="offer-intro">' +
    victoryBanner() + (lesson && R.mode==="relic" ? btn("deck",ic("deck")+" Проверить колоду","lesson-deck") : title(label)) +
    "<h2>" +
    titleText +
    "</h2><p>" +
    accent(desc) +
    '</p></div><div class="offers">' +
    list
      .map(([name, t, img, sub, locked], i) =>
        btn(
          "pick-" + (R.mode==="prune"?deckSlots()[i]:i),
          panelFrame + img + "<small>" + (sub || "") + "</small><b>" + name + "</b><span>" + accent(t) + "</span>",
          "choice"+(R.mode==="event"?" exchange":"")+(R.mode==="event"&&R.event%5===4&&i===2?" peril":""),
          "",
          !!locked,
        ),
      )
      .join("") +
    "</div>" +
    (skip ? btn("skip", skip, "secondary skip") : "") +
    "</section>"
  );
}
function swapCard(index) {
  const swaps = B.swaps;
  replace(index);
  if (B.swaps < swaps) cardMotion.take(index);
}
function updateStoryJump() {
  const jump = root.querySelector(".jump-answers");
  if (!jump) return;
  const answers = root.querySelector(".verse .answers");
  jump.hidden = answers.getBoundingClientRect().bottom + scrollY <= innerHeight;
  jump.textContent = answers.childElementCount > 1 ? "К выбору ↓" : "К концу ↓";
}
const storySize = new ResizeObserver(updateStoryJump);
window.addEventListener("resize", updateStoryJump);
function render() {
  storySize.disconnect();
  document.body.classList.toggle("playing", screen !== "home");
  if (screen === "field") return fieldMode.render();
  arena.use(null);
  if (screen === "book") return nameBook.render();
  bookMotion.score(null);
  if (screen === "home") {
    cardMotion.clear();
    if(pickingMode)modes();else home();
    arena.refresh();
    return;
  }
  const oldScreen=screen;
  if(lesson && !busy)prepareLessonScreen();
  const page = !busy && nextPage();
  if ((page?.id==="dawn" || page?.id?.startsWith("herald")) && arena.enabled) arena.warmUp();
  screen = page ? "story" : R.mode;
  if (screen === "battle" && !byId(selection.id)?.hp) selection = { id: 0 };
  if (!busy) persist();
  const animateCards = cardMotion.beforeRender();
  const focusKey = root.querySelector("button:focus-visible")?.dataset.a;
  const field = screen==="battle" && $(".field-window.zoomed");
  const position = field && {left:field.scrollLeft, top:field.scrollTop};
  root.innerHTML = topBar() + (page ? storyView(page) : screen === "battle" ? combat() : screen === "map" ? world() : encounter());
  if (position) setFieldZoom(position);
  if (page) storySize.observe(root.querySelector(".story article"));
  arena.refresh();
  if (oldScreen!==screen || page) window.scrollTo(0,0);
  if(oldScreen!==screen){
    if(["reward","relic","god"].includes(screen))noise(4200,1340,.56,.52,.025);
    if(screen==="lost"||page?.id==="loss")noise(540,60,1.45,1.6,.08);
    if(screen==="won"||page?.id==="verdict")noise(340,1680,1.35,.88,.25);
    if(screen==="map"||screen==="story")noise(210,480,1.45,.57,.28);
  }
  if (focusKey) root.querySelector('[data-a="' + focusKey + '"]')?.focus({ preventScroll: true });
  animateCards?.();
  if(lesson)lessonHint();
  if (position && guidedLesson()) showFieldCell($(".cell.teach"));
  if (screen === "battle") {
    let counts = {};
    for (let f of arena.enabled && !matchMedia("(prefers-reduced-motion: reduce)").matches ? [] : effects) {
      let el = document.createElement("em");
      el.textContent = f.msg;
      el.style.color = f.color;
      el.style.animationDelay = arena.impactDelay + (counts[f.p] || 0) * 130 + "ms";
      counts[f.p] = (counts[f.p] || 0) + 1;
      $('[data-a="cell-' + f.p + '"]').append(el);
    }
  }
  effects = [];
}
function launch(seed, story = false, setup={rank:hard?Math.max(1,rank):0,memory,school:selectedSchool(),mastered:masteryEnabled(chosen)}) {
  start(chosen, seed, hard, oath,setup);
  if (story) beginStory();
  screen = "battle";
  $("#toast").className="";
  selection = { id: 0 };
  ding(170, 0.8);
  render();
}
async function endTurn() {
  busy = true;
  undo = null;
  R.pendingEnemy = true;
  persist();
  selection = { id: 0 };
  effects = [];
  render();
  for (let v of foes()) {
    if (!hero().hp || !foes().length) break;
    if (!v.hp) continue;
    const rate=enemySpeed();
    arena.beginAction(v.id, "enemy",null,null,rate);
    const from = v.p,
      area = enemyTurn(v.id);
    const duration = arena.finishAction(area);
    foleyAction(area.length?"enemy":"walk");
    render();
    for (let p of [from, v.p, ...area]) $('[data-a="cell-' + p + '"]').classList.add("impact");
    await new Promise((f) => setTimeout(f, Math.max(320, duration)/rate));
  }
  arena.beginAction(0, "phase");
  endPhase();
  delete R.pendingEnemy;
  if (effects.length) arena.finishAction();
  busy = false;
  render();
  ding(440, 0.4);
}
function handle(a, confirmed=false) {
  let feedback="";
  let [cmd, v] = a.split("-"),
    i = Number(v);
  if(cmd==="retrywrite"){dialog.close();lastCommit="";saveNative();return;}
  if(cmd==="bookccg" && screen==="home"){nameBook.open();if(!library.book.battle)introduce("book");return;}
  if(cmd==="fieldccg" && screen==="home"){fieldMode.open();if(!library.field.battle)introduce("field");return;}
  if(cmd==="fd" && screen==="field")return fieldMode.handle(v,Number(a.split("-")[2]));
  if(cmd==="expedition" && screen==="home"){home();introduce("expedition",welcome);return;}
  if(cmd==="modes" && screen==="home"){pickingMode=true;render();return;}
  if(cmd==="ccg" && screen==="book")return nameBook.handle(v,Number(a.split("-")[2]));
  if (cmd==="fieldzoom" && screen==="battle") {
    const zoom = !$(".field-window.zoomed");
    setFieldZoom(zoom && {left:0,top:0});
    if (arena.enabled) arena.refresh();
    if (zoom) {
      showFieldCell($(".cell.teach") || $(".cell.focus") || $(".cell.selected"), true);
      if (!guidedLesson()) toast("Двигайте поле пальцем");
    }
    return;
  }
  if(advanceLesson(a))return;
  if(cmd==="route")return routeInfo();
  if(cmd==="brief" && R.mode==="battle"){
    const {title,reason}=battleBrief();
    return showModal(title,"<p>"+reason+"</p><h3>Противники</h3><p>"+foes().map(u=>u.name).join(" · ")+"</p>"+
      (R.team.length?"<h3>Ваши спутники</h3>"+R.team.map(t=>travelCompanion(t.i)).join("")+
        (B.kind==="ambush"?"<p>"+firstMeetings[R.h]+"</p>":"")+
        "<p>Нажмите на спутника на поле, чтобы отдать ему приказ. За ход каждый боец может переместиться и атаковать. Воля общая для всего отряда.</p>":"")+
      (R.rules>=6 ? linkInfo()+"<p>Знак ✦ на клетке отмечает действие, которое завершит связку.</p>":"")+
      "<h3>"+place()[0]+"</h3><p>"+place()[2]+"</p>");
  }
  if(cmd==="mission" && B?.mission){
    const [name,desc]=missions[B.mission.kind];
    return showModal(name,"<p>"+desc+"</p><p>Чтобы победить, выполните задачу или одолейте всех врагов. За выполнение задачи герой дополнительно восстановит 3 ОЗ.</p>"+(crownShield()?"<p>Щит бога ослабнет на 3 единицы.</p>":"")+(R.rules>=6?linkInfo():"")+"<h3>"+place()[0]+"</h3><p>"+place()[2]+"</p>");
  }
  if(cmd==="hall")return libraryMenu();
  if(cmd==="honors")return honors();
  if(cmd==="codex")return codex(i||0);
  if(cmd==="entry")return codexEntry(i);
  if(cmd==="entries")return returnToCodex();
  if(cmd==="memory")return chooseGift();
  if(cmd==="mastery" && heroes[i] && masteryProgress(i)>=3){
    const enabled=new Set(library.training);
    if(enabled.has(i))enabled.delete(i);else enabled.add(i);
    library.training=[...enabled];
    commitLibrary();saveNative();
    return a.endsWith("-bio")?heroSheet(i,1):chooseGift();
  }
  if(cmd==="speed" && screen==="battle"){
    preferences.speed=(preferences.speed+1)%3;
    saveOptions();
    const button=$(".turn-speed");
    button.textContent="×"+enemySpeed();
    button.title="Скорость врагов ×"+enemySpeed()+" · Изменить";
    button.setAttribute("aria-label",button.title);
    return toast("Скорость врагов ×"+enemySpeed());
  }
  if(cmd==="school" && traditions[i] && schoolProgress()>=traditions[i][2]){
    library.school=i;commitLibrary();saveNative();return chooseGift();
  }
  if(cmd==="gift" && memories[i] && records().medals.length>=memories[i][2]){
    memory=i;library.memory=i;commitLibrary();saveNative();return screen==="home"?libraryMenu():chooseGift();
  }
  if(cmd==="lesson" && screen==="home")return practice();
  if(cmd==="today")return offerDaily();
  if(cmd==="daygo" && dailyOffer){
    dialog.close();
    const d=dailyOffer;dailyOffer=null;
    if(save?.daily===d.daily)return handle("continue");
    if(dailySetup().daily!==d.daily)return offerDaily();
    chosen=d.h;oath=d.oath;hard=true;rank=d.rank;
    return launch(d.seed,true,d);
  }
  if(cmd==="transfer")return backupMenu();
  if(cmd==="export")return exportGame();
  if(cmd==="import")return pickBackup();
  if(cmd==="restore")return restoreBackup();
  if(cmd==="licence")return licences();
  if(cmd==="prologue"){
    if(v==="end")return prologue?.close();
    return showPrologue(i);
  }
  if(cmd==="stories")return storyMenu();
  if(cmd==="intro"){
    dialog.close();
    return showPrologue(0,v);
  }
  if(cmd==="close"){
    if(returnToCodex())return;
    dialog.close();
    return;
  }
  if (cmd === "sound") {
    muted = !muted;
    if(muted)ctx?.suspend();
    saveOptions();
    try {
      localStorage.setItem("godfall-mute", +muted);
    } catch {}
    const soundButton=$('button[data-a="sound"]');
    if(soundButton) soundButton.innerHTML = commandArt("round") + ic(muted ? "mute" : "sound");
    ding();
    return;
  }
  if (cmd === "full") {
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => toast("Полноэкранный режим недоступен"));
    return;
  }
  if(cmd==="guide")return help(i);
  if (cmd==="inventory") return inventory(i);
  if (cmd==="log" && B) return battleLog();
  if (cmd === "settings") return settings();
  if (cmd === "pref") return switchOption(i);
  if (cmd==="answers") {
    const answers=root.querySelector(".verse .answers");
    answers?.scrollIntoView({block:"end",behavior:preferences.reduce || matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    answers?.querySelector("button")?.focus({preventScroll:true});
    return;
  }
  if(cmd==="upward"){dialog.querySelector(".folio").scrollTop=0;return;}
  if(cmd==="further"){
    const f=dialog.querySelector(".folio");
    if(f)f.scrollBy({top:Math.max(72,f.clientHeight*.78),behavior:preferences.reduce?"instant":"smooth"});
    return;
  }
  if (cmd === "commit" && screen==="battle" && dialog.open) {
    dialog.close();
    if (options[i]) return handle("cell-"+i,true);
    return;
  }
  if (cmd === "inspect") return dossier(byId(i));
  if (cmd === "journal") return journal();
  if (cmd === "archive") return archive();
  if (cmd === "book") return journal(library.runs[i]);
  if (cmd === "contents") return journal(openedBook);
  if (cmd === "chapter") return chapter(i);
  if (cmd === "zoom") return enlargeArt(v,Number(a.split("-")[2]));
  if (cmd === "unzoom") return enlarged.close();
  if (cmd === "replay" && save) return showModal("Повторить мир?","<p>Мир "+openedBook.seed+" заменит поход «"+savedPlace()+"». Завершённые истории останутся в архиве.</p>"+row([primary("replaygo","Повторить"),btn("archive","Назад","secondary")]));
  if (cmd === "replay" || cmd === "replaygo") {
    dialog.close();
    chosen=openedBook.h;
    hard=openedBook.hard;
    oath=openedBook.oath;
    rank=openedBook.rank??Number(hard);
    return launch(openedBook.seed,true,{...openedBook,rules:openedBook.rules??3});
  }
  if (cmd === "about") return heroSheet(chosen);
  if(cmd==="bio"&&heroes[i])return heroSheet(i,Number(a.split("-")[2]));
  if(cmd==="recruit"&&heroes[i]&&screen==="home"){
    chosen=i;dialog.close();return home();
  }
  if (cmd === "page") { chosen = i*4; return home(); }
  if (cmd === "read" && screen === "story") {
    const id=nextPage()?.id;
    cardMotion.choose(a,()=>readPage(i));
    if (["coda","loss","promise"].includes(id)) pulse();
    ding(id==="loss"?116:id==="coda"?510:238,.24);
    return render();
  }
  if (busy) return;
  ding(300 + Math.random() * 65);
  if (cmd === "help") return help();
  if (cmd === "deck") return inventory();
  if (cmd === "menu")
    return showModal(
      "Пауза",
      "<p>Поход автоматически сохраняется на этом устройстве.</p>" + row([btn("settings","Настройки","secondary"),btn("help","Правила","secondary"),...(screen==="battle"?[btn("log","Журнал боя","secondary")]:[])]) +
        row([primary("close", screen === "battle" ? "Продолжить бой" : "Продолжить"), btn("home", "Главное меню", "secondary")]),
    );
  if (cmd === "home") {
    dialog.close();
    window.scrollTo(0,0);
    screen = "home";
    pickingMode=true;
    render();
    return;
  }
  if (cmd === "hero") {
    if (chosen === i) return heroSheet(i);
    chosen = i;
    return home();
  }
  if(cmd==="oaths"||cmd==="hard")return rulePicker(cmd==="oaths");
  if(cmd==="oath"||cmd==="trial"){
    if(cmd==="oath"){
      if(!oaths[i]||oathLocked(i))return;
      oath=i;
    }else{
      if(!trials[i])return;
      rank=i;
      hard=rank>0;
    }
    dialog.close();
    return home();
  }
  if (cmd === "continue") {
    R = structuredClone(save);
    chosen = R.h;
    hard = R.hard;rank=R.rank??Number(hard);
    oath = R.oath;
    B = R.b;
    undo = savedUndo ? structuredClone(savedUndo) : null;
    selection = { id: 0 };
    screen = R.mode;
    if (R.pendingEnemy) return endTurn();
    render();
    return;
  }
  if (cmd === "new" && save)
    return showModal(
      "Начать заново?",
      "<p>Будет потерян текущий поход «"+savedPlace()+"».</p>" +
        row([primary("confirm", "Заменить поход"), btn("close", "Назад", "secondary")]),
    );
  if (["confirm", "new", "repeat"].includes(cmd)) {
    dialog.close();
    return cmd==="repeat"?launch(R.seed,true,R):launch(freshWorld(),true);
  }
  if(cmd==="cross" && dialog.open && screen==="map"){dialog.close();return handle("travel-"+i,true);}
  if (cmd==="key") return mapLegend(v);
  if (cmd === "travel") {
    if(!confirmed && cross(R.map.p).includes(i) && (R.map.wake+pace()>=100 || R.map.tiles[i]==="vault"))
      return showModal("Опасный переход","<p>"+(R.map.wake+pace()>=100?"Пробуждение достигнет 100%. На вас нападёт Пожиратель.":"На другом берегу вас ждёт тайный страж.")+"</p>"+row([btn("close","Назад","secondary"),primary("cross-"+i,"В бой")]));
    travel(i);
    selection = { id: 0 };
  }
  if(cmd==="forget" && screen==="prune" && dialog.open) {dialog.close();return handle("pick-"+i,true);}
  if (cmd === "pick" || cmd === "skip") {
    if(screen==="prune" && cmd==="pick" && !confirmed)
      return showModal("Забыть карту?",'<p>Из колоды исчезнет одна копия «'+cards[R.deck[i]][0]+'».</p>'+row([btn("close","Назад","secondary"),primary("forget-"+i,"Забыть")]));
    cardMotion.choose(a,()=>choice(cmd === "skip" ? -1 : i));
    selection = { id: 0 };
  }
  if (screen === "battle") {
    let s = selection;
    if (cmd === "camera") { arena.toggle(); saveOptions(); }
    if(cmd==="endgo"&&dialog.open){dialog.close();return handle("end",true);}
    if (cmd === "end") {
      if(preferences.guard&&!confirmed)return showModal("Закончить ход?","<p>Противники начнут действовать. Отменить ход после этого нельзя.</p>"+row([btn("close","Назад","secondary"),primary("endgo","Закончить")]));
      return endTurn();
    }
    if (cmd === "details") return dossier(byId(s.id));
    if (cmd === "undo" && undo) {
      cardMotion.undoPlay();
      effects=[];
      feedback="Действие отменено";
      R = undo;
      B = R.b;
      undo = null;
      selection = guidedLesson() ? s : { id: s.id };
    }
    if (cmd === "reset") selection = { id: s.id };
    if (cmd === "replace") {
      if (s.card == null) {
        selection = { id: s.id, swap: !s.swap };
        return render();
      }
      swapCard(s.card);
      selection = { id: s.id };
    }
    if (cmd === "card" && B.hand[i] != null) {
      if (s.swap) {
        swapCard(i);
        selection = { id: s.id };
        return render();
      }
      selection = s.card === i ? { id: s.id } : { id: s.id, card: i };

    }
    if (cmd === "skill" && ability(byId(s.id))) {
      const u = byId(s.id);
      if (u.cast || ability(u)[2] > B.will) return toast("Умение недоступно");
      selection = { id: s.id, skill: !s.skill };
    }
    if (cmd === "intent") {
      showFieldCell($('[data-a="cell-'+byId(i).p+'"]'));
      highlight(byId(i).p,true);
      if (pred) {
        const plan = pred.plans.find((f) => f.id === i);
        $("#hint").innerHTML =
          "<span>" +
          byId(i).name +
          " · " +
          (byId(i).stun ? "Оглушён" : byId(i).sleep ? "Призван" : aiText[byId(i).ai]) +
          " · " +
          (plan?.loss.length ? accent(plan.loss.join(" · ")) : "Отряд не потеряет здоровье") +
          "</span>";
      }
      if(guidedLesson())lessonHint();
      return;
    }
    if (cmd === "cell") {
      let t = at(i);
      if (options[i]) {
        if (!guidedLesson() && preferences.preview && !confirmed) return confirmTarget(i);
        let k = options[i];
        arena.beginAction(s.card != null ? 0 : s.id, k, i, s.card != null ? B.hand[s.card] : null);
        const mana=B.mana;
        foleyAction(k,B.hand[s.card]);
        act(s, i);
        if(B.combo)feedback=B.combo;
        if(k==="walk" && B.mana>mana)feedback="Источник · +"+(B.mana-mana)+" маны";
        if(B.link)feedback="✦ "+B.link;
        const duration = arena.finishAction();
        if (s.card != null) cardMotion.take(s.card,i);
        if (duration && R.mode !== "battle") {
          busy = true;
          persist();
          setTimeout(() => {
            busy = false;
            render();
          }, duration);
          return;
        }
        selection = { id: s.id };

      } else if (t && !t.foe) {
        selection={id:t.id};
        const spent=[t.moved?"шаг сделан":"",t.used?"атака потрачена":"",t.cast?"умение применено":""].filter(Boolean);
        if(spent.length)feedback=t.name+" · "+spent.join(" · ");
      }
      else if (s.card != null || s.skill) selection = { id: s.id };
      else {
        highlight(i);
        return;
      }
    }
  }
  render();
  if(feedback && !guidedLesson() && screen==="battle") {
    const line=$("#hint");
    line.textContent=feedback;
    setTimeout(()=>{if(line.isConnected && line.textContent===feedback)line.innerHTML=hint()},1600);
  }
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-a]");
  if (b) handle(b.dataset.a);
});
root.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (guidedLesson() || screen !== "battle" || busy || e.pointerType === "touch" || e.sourceCapabilities?.firesTouchEvents || e.button !== 2) return;
  let b = e.target.closest('[data-a^="card-"]');
  if (b) {
    swapCard(+b.dataset.a.split("-")[1]);
    selection = { id: selection.id };
    render();
  } else handle("reset");
});
root.addEventListener("pointerover", (e) => {
  if (screen !== "battle" || busy) return;
  let b = e.target.closest("button");
  if (!b || b.contains(e.relatedTarget)) return;
  let [k, v] = b.dataset.a.split("-");
  if (guidedLesson() || e.pointerType === "touch") return;
  if (k === "cell" || k === "intent") highlight(k === "intent" ? byId(+v).p : +v,k==="intent");
});
root.addEventListener("pointerout", (e) => {
  let b = e.target.closest("button");
  if (
    !guidedLesson() && e.pointerType !== "touch" &&
    screen === "battle" &&
    b &&
    !b.contains(e.relatedTarget) &&
    /^(cell|intent)/.test(b.dataset.a)
  )
    highlight();
});
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && e.target.closest?.("button")) return;
  if (dialog.open || enlarged?.open || busy || e.repeat || e.altKey || e.ctrlKey) return;
  let cmd;
  if(screen==="book" && e.key==="Escape")cmd="ccg-back";
  if(screen==="field" && e.key==="Escape")cmd="fd-back";
  if(screen==="field" && e.code==="Space" && !fieldMode.busy)cmd="fd-end";
  if(lesson && e.key==="Escape"){
    e.preventDefault();
    return selection.card!=null || selection.skill || selection.swap ? handle("reset") : pauseLesson();
  }
  if (screen === "battle")
    cmd =
      { Space: "end", Escape: "reset", KeyQ: "skill", KeyZ: "undo" }[e.code] ||
      (/^[1-6]$/.test(e.key) ? "card-" + (Number(e.key) - 1) : null);
  if (screen === "map" && e.key.startsWith("Arrow"))
    cmd = "travel-" + (R.map.p + { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]);
  if(screen==="home" && !pickingMode && e.key==="Escape")cmd="modes";
  if (screen === "home" && !pickingMode && e.key === "Enter" && document.activeElement === document.body)
    cmd = save ? "continue" : "new";
  if (cmd) {
    e.preventDefault();
    handle(cmd);
  }
});
bindInspection();
boot();
