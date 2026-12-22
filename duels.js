"use strict";

// The Book uses its own rules and piles. Only art indices refer to the expedition.
const duels = (() => {
  const size = 12, life = 30;
  const suits = ["Огонь", "Лес", "Тень"];
  const [fire, wood, shade] = [0, 1, 2];
  const card = (name, art, suit, cost, base, after, bonus) =>
    ({ name, art, suit, cost, base, after, bonus });
  // IDs are permanent. After the starting twelve, each chapter owns one trio.
  const cards = [
    card("Искра", 51, fire, 1, {hit:3}, shade, {hit:3}),
    card("Лоза", 24, wood, 1, {block:4}, fire, {hit:3}),
    card("Полумесяц", 36, shade, 1, {hit:2}, wood, {draw:1}),
    card("Жаровня", 7, fire, 2, {hit:6}, wood, {hit:4}),
    card("Дубрава", 35, wood, 2, {block:6}, shade, {heal:3}),
    card("Эхо", 37, shade, 1, {draw:1}, fire, {block:4}),
    card("Алый стяг", 6, fire, 2, {hit:4, block:3}, fire, {hit:4}),
    card("Лесной дух", 75, wood, 3, {spirit:2}, wood, {block:5}),
    card("Укус ночи", 41, shade, 2, {hit:4, heal:2}, shade, {hit:4}),
    card("Уголёк", 5, fire, 1, {hit:2}, wood, {draw:1}),
    card("Шип", 87, wood, 1, {hit:2, block:2}, shade, {block:3}),
    card("Ворон", 46, shade, 2, {spirit:1, hit:2}, fire, {spirit:1}),

    card("Почтовый огонь", 52, fire, 1, {hit:3}, wood, {block:4}),
    card("Верная гончая", 29, wood, 2, {spirit:1, block:3}, fire, {hit:5}),
    card("Тайное письмо", 38, shade, 1, {block:3}, fire, {draw:1}),
    card("Молот кузнеца", 76, fire, 3, {hit:10}, shade, {hit:6}),
    card("Кора", 28, wood, 1, {block:4}, wood, {spirit:1}),
    card("Чёрная сталь", 40, shade, 2, {hit:5}, wood, {hit:3, heal:2}),
    card("Огонь святого", 66, fire, 2, {hit:5}, shade, {heal:5}),
    card("Белый цветок", 25, wood, 1, {heal:3}, shade, {hit:4}),
    card("Спящий страж", 86, shade, 3, {spirit:2, block:3}, fire, {hit:6}),
    card("Маяк", 72, fire, 2, {hit:5}, fire, {spirit:2}),
    card("Речная роса", 33, wood, 1, {block:3}, fire, {heal:3}),
    card("Переправа", 42, shade, 1, {hit:3}, wood, {draw:1}),
    card("Старое клеймо", 62, fire, 1, {hit:3}, fire, {hit:4}),
    card("Капкан", 71, wood, 2, {hit:4, block:4}, shade, {hit:5}),
    card("Стая", 69, shade, 2, {spirit:1}, shade, {spirit:2}),
    card("Медный зов", 90, fire, 3, {hit:8, block:4}, wood, {spirit:2}),
    card("Корни башни", 27, wood, 3, {spirit:2, block:4}, shade, {block:6}),
    card("Последний звон", 43, shade, 2, {hit:5}, fire, {hit:4, draw:1}),
    card("Гнев солнца", 68, fire, 3, {hit:9}, fire, {hit:7}),
    card("Дикая изгородь", 83, wood, 2, {block:8}, wood, {hit:7}),
    card("Бледная луна", 84, shade, 1, {draw:1}, shade, {hit:5}),
    card("Первый рассвет", 79, fire, 2, {hit:6, heal:2}, wood, {hit:6}),
    card("Дар весны", 77, wood, 2, {spirit:2}, fire, {block:6}),
    card("Ночь без лиц", 88, shade, 2, {hit:6}, shade, {spirit:2}),
    // Each class also has three exclusive cards.
    card("Клятва стали",0,fire,1,{block:3},wood,{hit:4}),
    card("Оплот",8,wood,2,{block:6},fire,{riposte:1}),
    card("Возмездие",9,shade,2,{hit:4,riposte:1},wood,{draw:1}),
    card("Бутон",32,wood,1,{block:3},wood,{heal:3}),
    card("Тлеющий сад",30,fire,2,{hit:4,echo:2},wood,{spirit:1}),
    card("Дикий рой",34,wood,2,{spirit:1,hit:3},shade,{draw:1}),
    card("Ложный шаг",44,shade,1,{hit:3},fire,{draw:1}),
    card("Чужая маска",39,fire,2,{hit:4},shade,{hit:4,block:3}),
    card("Подмена",45,wood,1,{block:3},shade,{mana:1}),
    card("Эпитафия",12,shade,1,{hit:2},wood,{grave:1}),
    card("Хор костей",20,wood,2,{spirit:1,grave:1},shade,{block:4}),
    card("Поминки",21,fire,2,{block:4,heal:2},shade,{grave:1}),
    card("Фитиль",15,fire,1,{hit:3},fire,{mana:1}),
    card("Белый уголь",70,fire,2,{hit:6},shade,{hit:5}),
    card("Ветер с гор",64,shade,1,{draw:1},fire,{hit:4}),
    card("Песчинка",53,wood,1,{draw:1},fire,{block:4}),
    card("Минута тишины",91,shade,2,{block:5},wood,{mana:1}),
    card("Полночь",58,fire,2,{hit:5},shade,{mana:1,hit:2}),
    // The second volume follows the fixed class-card range in earlier saves.
    card("Красный сургуч",1,fire,1,{burn:2},shade,{hit:3}),
    card("Почтовый дуб",56,wood,2,{block:6},fire,{burn:3}),
    card("Лёд на окне",16,shade,1,{chill:3},wood,{draw:1}),
    card("Печать горна",3,fire,2,{hit:6},wood,{scorch:2}),
    card("Оберег гонца",48,wood,1,{block:4},shade,{mana:1}),
    card("Перевёртыш",49,shade,2,{hit:5},fire,{chill:5}),
    card("Налог на слово",74,fire,2,{burn:3},fire,{draw:1}),
    card("Ядовитая речь",26,wood,1,{hit:3},fire,{scorch:1}),
    card("Украденный зов",11,shade,2,{chill:4},shade,{hit:7}),
    card("Дно колодца",59,fire,3,{hit:10},shade,{burn:3}),
    card("Глоток воздуха",60,wood,1,{heal:3},wood,{mana:1}),
    card("Белый след",73,shade,2,{chill:6},fire,{scorch:2}),
    card("Клякса",13,fire,1,{hit:3},wood,{burn:2}),
    card("Тростник",31,wood,2,{block:6},shade,{echo:2}),
    card("Чернильница",17,shade,1,{draw:1},wood,{grave:1}),
    card("Горящий парус",2,fire,2,{hit:6},fire,{burn:3}),
    card("Точный выстрел",50,wood,2,{hit:5},fire,{riposte:1}),
    card("Якорь",54,shade,1,{chill:3},fire,{hit:4}),
    card("Медный разряд",47,fire,2,{hit:6},shade,{mana:1}),
    card("Крыло",85,wood,2,{block:8},wood,{spirit:2}),
    card("Чёрное перо",22,shade,1,{hit:3},shade,{burn:2}),
    card("Последний взмах",81,fire,3,{hit:12},fire,{scorch:3}),
    card("Завтрашний день",57,wood,2,{heal:4,block:5},shade,{mana:1}),
    card("Пустая строка",89,shade,2,{chill:5},wood,{grave:2}),
  ];
  const W=bookWorld,A=bookActs;
  W.expand(cards);
  const classes=[
    {hero:0,hp:32,title:"Стальной суд",style:"Копит щит и бьёт им врага",trait:"Первая карта с щитом в основном эффекте за ход наносит ещё 2 урона.",
      skill:"Натиск",tip:"Получить 4 щита и ударить на величину всего щита.",deck:[0,1,1,2,3,3,4,6,36,36,37,38]},
    {hero:2,hp:26,title:"Дикий сад",style:"Копит дух и лечит раны",trait:"Вторая карта Леса за ход даёт +1 к духу.",
      skill:"Цветение",tip:"Получить +2 к духу и вылечить 2 ОЗ за каждую единицу духа после прибавки.",deck:[0,1,1,2,3,5,7,10,39,39,40,41]},
    {hero:3,hp:26,title:"Отражение",style:"Собирает связки и повторяет карты",trait:"Первая связка из двух карт в ходу возвращает 1 ману и даёт 2 щита.",
      skill:"Вторая маска",tip:"Повторить основной эффект последней карты дважды, без бонусов связки.",deck:[0,0,1,2,2,5,8,11,42,42,43,44]},
    {hero:1,hp:29,title:"Зов могил",style:"Черпает силу из сброса",trait:"Первая карта Тени за ход даёт 1 щит за каждую карту в сбросе.",
      skill:"Жатва",tip:"Нанести 2 урона за каждую карту в сбросе и призвать духа силой 1.",deck:[0,1,2,2,4,5,8,11,45,45,46,47]},
    {hero:5,hp:29,title:"Пожар",style:"Сжигает врага цепочками Огня",trait:"Огонь сразу после Огня наносит ещё 3 урона и даёт 3 щита.",
      skill:"Всполох",tip:"До конца хода все карты Огня наносят ещё 4 урона.",deck:[0,0,1,2,3,5,6,9,48,48,49,50]},
    {hero:6,hp:27,title:"Три удара",style:"Решает бой третьей картой за ход",trait:"Третья карта за ход даёт 3 щита и лечит 1 ОЗ.",
      skill:"Лишний час",tip:"Получить 2 маны и добрать до двух карт, максимум пять в руке.",deck:[0,1,2,3,4,5,8,10,51,51,52,53]},
  ];
  const {chapters,detours}=bookStory;
  const awardChapter=id=>id>=84?id-68:id<36?Math.floor((id-size)/3):8+Math.floor((id-54)/3);
  const path=s=>s.paths[s.active];
  const leader=s=>s.paths?.[s.active]?.hero??s.active;
  const deck=s=>s.decks[leader(s)];
  function setLevel(s,i) {
    if((s.battle && live(s.battle)) || !Number.isInteger(i) || !W.levels[i])return false;
    s.difficulty=i;
    return true;
  }
  function changeHero(s,i) {
    if(s.battle || !Number.isInteger(i) || !classes[i])return false;
    path(s).hero=i;
    return true;
  }
  const count=(list,id)=>list.filter(i=>i===id).length;
  const owner=id=>id>=36 && id<54?Math.floor((id-36)/3):null;
  const available=(s,id)=>owner(id)===leader(s) || s.owned.includes(id);
  const rewards=(s,n)=>(n>=16?[68+n]:[0,1,2].map(i=>size+3*n+i+(n>=8?18:0))).filter(i=>!s.owned.includes(i));
  const starter=i=>classes[i].deck.slice();
  function newPath(cleared=0) {
    return {cleared,choices:Array.from({length:chapters.length/2},(_,i)=>2*i<cleared?0:null),endings:[]};
  }
  function fresh() {
    return {owned:Array.from({length:size},(_,i)=>i),decks:classes.map((_,i)=>starter(i)),
      atlas:W.fresh(),difficulty:1,active:0,cleared:0,paths:classes.map(()=>newPath()),battle:null};
  }
  // Old saves had three shared decks and one campaign. Preserve their order and any live duel.
  function upgrade(s) {
    s.atlas??=W.fresh(s.cleared);
    s.atlas.acts??=A.fresh();
    s.difficulty??=1;
    if(!s.paths){
      const paths=classes.map((_,i)=>newPath(i<3?s.cleared:0));
      if(s.battle)paths[s.active].choices[Math.floor(s.battle.n/2)]=0;
      s.paths=paths;
      s.decks.push(starter(3),starter(4),starter(5));
    }
    for(const [i,p] of s.paths.entries()){
      while(p.choices.length<chapters.length/2)p.choices.push(null);
      const b=i===s.active?s.battle:p.paused;
      if(!b)continue;
      if(!b.pack)b.pack=s.decks[p.hero??i].slice();
      if(live(b) && !b.field)openField(b);
    }
  }
  function choose(s,n,i) {
    if(s.battle || n!==path(s).cleared || !chapters[n]?.choice || ![0,1].includes(i))return false;
    path(s).choices[n/2]=i;
    return true;
  }
  function switchClass(s,i) {
    if(!classes[i] || (s.battle && !live(s.battle)))return false;
    path(s).paused=s.battle;
    s.active=i;
    s.battle=path(s).paused??null;
    delete path(s).paused;
    return true;
  }
  function edit(s,add,remove) {
    const d=deck(s);
    if(s.battle || (remove!=null && !d.includes(remove)))return false;
    if(add!=null && (!cards[add] || !available(s,add) || count(d,add)>=W.cap(add) || (remove==null && d.length>=size)))return false;
    if(remove!=null)d.splice(d.indexOf(remove),1);
    if(add!=null)d.push(add);
    return true;
  }
  function fill(b,limit) {
    while(b.hand.length<Math.min(5,limit)) {
      if(!b.pile.length)b.pile=b.discard.splice(0);
      if(!b.pile.length)break;
      b.hand.push(...b.pile.splice(Math.floor(Math.random()*b.pile.length),1));
    }
  }
  function start(s,n,side,trial) {
    if(trial!=null && (side!=null || path(s).cleared!==chapters.length || !A.trials[trial] ||
       n!==A.trials[trial][2][Math.min(2,s.atlas.acts.records[trial])]))return false;
    if(side!=null && (s.paths.some(p=>p.paused?.side===side) || !W.missions[side] || s.atlas.quests[side]!==1 || n!==W.missions[side].gate-1 || n>=path(s).cleared))return false;
    if(s.battle || !Number.isInteger(n) || !chapters[n] || n>path(s).cleared || deck(s).length!==size)return false;
    const branch=path(s).choices[Math.floor(n/2)];
    if(branch==null)return false;
    const c=W.page(s,n,side);
    // Challenge routes keep one set of rules, so their records stay comparable.
    const level=trial!=null?1:s.difficulty??1,strength=W.vigor(level,c.hp);
    s.battle={n,role:leader(s),branch,pack:deck(s).slice(),hp:classes[leader(s)].hp,enemy:strength,block:0,ward:0,spirit:0,
      turn:1,mana:3,last:null,swapped:false,hand:[],pile:deck(s).slice(),discard:[],
      burn:0,chill:0,chain:[],used:false,flame:false};
    if(side!=null)s.battle.side=side;
    W.create(s,s.battle,strength,level);
    if(trial!=null){
      s.battle.war.trial=trial;
      if(trial===1){s.battle.used=true;s.battle.ward+=8;}
    }
    openField(s.battle);
    fill(s.battle,5);
    // Keep an opening deployment possible even in a spell-heavy deck.
    const {hand,pile}=s.battle;
    if(!hand.some(id=>creature(s.battle,id))){
      const units=pile.filter(id=>creature(s.battle,id));
      if(units.length){
        const i=pile.indexOf(units[Math.floor(Math.random()*units.length)]);
        [hand[0],pile[i]]=[pile[i],hand[0]];
      }
    }
    return true;
  }
  const maxHp=b=>(classes[b.role]?.hp??life)+(b.war?.perks?.[0]===0?4:0);
  const creature=(b,id)=>!!cards[id] && (!b.war || cards[id].kind==='unit');
  const foe=b=>b.branch===1 && detours[b.n] || chapters[b.n];
  function openField(b) {
    b.field={ours:[null,null,null],theirs:[null,null,null]};
    reinforce(b);
  }
  // The school determines the creature, the player picks its position.
  function placement(b,id) {
    if(!b?.field || !creature(b,id))return;
    const {ours,theirs}=b.field;
    const preferred=cards[id].suit;
    const lanes=[preferred,(preferred+1)%3,(preferred+2)%3];
    return lanes.find(i=>!ours[i] && theirs[i])??lanes.find(i=>!ours[i])??preferred;
  }
  function summon(id,b,m=b?.war?.memory[id]) {
    const c=cards[id];
    const bonus=b?.war?.perks[1]===0 && !b.chain.some(i=>creature(b,i))?2:0;
    const trained=c.cost>1 || !b?.chain?.some(i=>creature(b,i));
    const atk=c.cost+Number(c.suit===fire)+Number(trained && m?.wins>=10)+Number(c.legend);
    const hp=c.cost+(c.suit===wood?3:1)+Number(trained && m?.wins>=3)+bonus;
    return {id,atk,hp:Math.min(9,hp),spectral:trained && !!m?.ghost};
  }
  function inscribe(row,i,unit) {
    const prev=row[i];
    if(prev) {
      unit.atk=Math.min(6,Math.max(unit.atk,prev.atk+1));
      unit.hp=Math.min(9,unit.hp+Math.ceil(prev.hp/2));
    }
    row[i]=unit;
  }
  function reinforce(b) {
    if(b.war)return W.reinforce(b,inscribe);
    const {ours,theirs}=b.field;
    const id=(b.n+b.turn-1+(b.branch??0))%6;
    const lanes=[id%3,(id+1)%3,(id+2)%3];
    // Block the strongest exposed attacker, then fill a gap or shore up a weak flank.
    const threat=i=>theirs[i]?-theirs[i].hp:(ours[i]?.atk??0);
    const i=lanes.sort((a,c)=>threat(c)-threat(a))[0];
    inscribe(theirs,i,{atk:1+Math.floor(b.n/6)+Number(id%3===fire),
      hp:2+Math.floor(b.n/4)+Number(id%3===wood),id});
    b.field.arrival=i;
  }
  // All three combats are simultaneous. Only a clear lane hits the opposing hero.
  function clash(b) {
    if(b.war)return W.clash(b);
    let outgoing=0,incoming=0;
    const field=b.field && {ours:b.field.ours.slice(),theirs:b.field.theirs.slice()};
    if(field)for(let i=0;i<3;i++) {
      const a=field.ours[i],d=field.theirs[i];
      if(a && d) {
        field.ours[i]=a.hp>d.atk?{...a,hp:a.hp-d.atk}:null;
        field.theirs[i]=d.hp>a.atk?{...d,hp:d.hp-a.atk}:null;
      } else if(a && i!==b.guard)outgoing+=a.atk;
      else if(d)incoming+=d.atk;
    }
    return {outgoing,incoming,field};
  }
  function protect(b,i) {
    if(!live(b) || !Number.isInteger(i) || !b.field?.ours[i] || b.field.theirs[i])return false;
    b.guard=b.guard===i?null:i;
    return true;
  }
  // The forecast and the actual enemy action use the same counter condition.
  function challenge(b) {
    if(!b.chain || !b.n)return null;
    const played=b.chain.map(i=>cards[i].suit);
    const different=new Set(played).size;
    const paired=b.chain.some((id,i)=>i && cards[id].after===played[i-1]);
    const mirror=played.length>=3 && played[0]===played[2];
    if(b.n>=16)return [
      ["Связка",paired,"ward",6],["Две масти",different>=2,"hit",3],
      ["Карта за 2 или 3",b.chain.some(i=>cards[i].cost>=2),"heal",5],
      ["Две одной масти",played.length>different,"ward",6]
    ][b.n%4];
    switch(b.n) {
      case 8:return ["Связка",paired,"ward",6];
      case 9:return b.branch?["Две масти",different>=2,"hit",4]:["Две одной масти",played.length>different,"heal",5];
      case 10:return ["Смена масти",different>=2,"ward",8];
      case 11:return b.branch?["Связка",paired,"hit",4]:["Масти 1 и 3 совпали",mirror,"heal",5];
      case 12:return ["Три карты",played.length>=3,"hit",4];
      case 13:return b.branch?["Две одной масти",played.length>different,"heal",6]:["Три масти",different===3,"ward",6];
      case 14:return ["Связка",paired,"hit",5];
      case 15:return b.branch?["Три масти",different===3,"heal",6]:["Масти 1 и 3 совпали",mirror,"ward",7];
      case 1:return b.branch?["Две масти",different>=2,"hit",3]:["Связка",paired,"ward",5];
      case 2:return ["Три карты",played.length>=3,"heal",4];
      case 3:return b.branch?["Связка",paired,"heal",5]:["Две масти",different>=2,"hit",4];
      case 4:return ["Две одной масти",played.length>different,"ward",6];
      case 5:return b.branch?["Три масти",different===3,"hit",4]:["Три карты",played.length>=3,"hit",5];
      case 6:return ["Связка",paired,"ward",7];
      case 7:return b.branch?["Две одной масти",played.length>different,"hit",5]:["Три масти",different===3,"heal",6];
    }
  }
  function intent(b,battle=clash(b)) {
    const moves=foe(b).moves;
    const [name,hit,ward=0,heal=0]=moves[(b.turn-1)%moves.length];
    const move=b.war?W.order(b):{name,hit:hit+Math.floor((b.turn-1)/moves.length)*2,ward,heal};
    const test=challenge(b);
    if(test && !test[1])move[test[2]]+=test[3];
    move.hit=Math.max(0,move.hit+battle.incoming-(b.chill||0));
    if(b.war){
      if(b.side==null && b.n===11)move.heal+=4*battle.dead.length;
      move.trapped=b.war.traps>0 && move.hit>=8;
      if(move.trapped)move.hit-=4;
      if(b.n===23)move.heal+=3*(b.war.traps-Number(move.trapped));
    }
    return move;
  }
  function outcome(b) {
    const battle=clash(b), move=intent(b,battle);
    let damage=(b.n===27 && b.turn%2?0:b.spirit)+(b.burn||0)+battle.outgoing+(b.war?.curse||0)+(move.trapped?2:0);
    if(b.war?.school===4)damage+=2*Math.max(0,b.war.curse-1);
    let lethal=damage>=b.enemy+b.ward;
    const shield=(b.war?.school===5 && b.guard!=null?4:0)+(battle.intercept||0)+(b.war?.relic?(b.field.ours.some(u=>u?.id===83)?4:2):0);
    const unblocked=lethal?0:Math.max(0,move.hit-b.block-shield);
    const guard=battle.field?.ours[b.guard];
    const absorbed=Math.min(guard?.hp??0,unblocked);
    const dead=battle.dead||[];
    if(absorbed){
      if(b.war?.school===5){damage+=2*absorbed;lethal=damage>=b.enemy+b.ward;}
      const survivor=guard.hp>absorbed?{...guard,hp:guard.hp-absorbed}:b.war?W.fallen(guard,dead):null;
      battle.field.ours[b.guard]=survivor;
      if(b.war && !survivor && cards[guard.id].trait===2){
        damage+=5;
        lethal=damage>=b.enemy+b.ward;
      }
    }
    return {move,field:battle.field,damage,lethal,absorbed,loss:lethal?0:unblocked-absorbed,
      heal:battle.heal||0,spirit:battle.spirit||0,dead,shield};
  }
  // Read only the first three plays. Later cards still get pair and class bonuses.
  const patterns=[
    ["Три искры",{hit:7}],["Старая роща",{spirit:2}],["Затмение",{hit:4,heal:4}],
    ["Костёр",{hit:5,block:2}],["Венок",{block:6,draw:1}],["Мираж",{hit:3,mana:1}],
    ["Молот",{hit:5}],["Корни",{block:5}],["Шёпот",{draw:1,mana:1}],
    ["Рассвет",{hit:4,draw:1}],["Плод",{heal:4,block:3}],["Двойник",{spirit:1,hit:3}],
    ["Звездопад",{hit:5,spirit:1}],["Первоцвет",{heal:3,spirit:1}],["Полярная ночь",{hit:3,block:6}],
  ];
  function pattern(a,b,c) {
    if(a===b && b===c)return c;
    if(a===c)return 3+c;
    if(a===b)return 6+a;
    if(b===c)return 9+c;
    return 12+c;
  }
  function triple(b,id) {
    const cardsForPlay=b.catalog||cards;
    if(b.chain?.length!==2)return null;
    return patterns[pattern(...b.chain.map(i=>cardsForPlay[i].suit),cardsForPlay[id].suit)];
  }
  function merge(e,extra) {
    for(const [k,v] of Object.entries(extra))e[k]=(e[k]||0)+v;
    return e;
  }
  function resolve(b,e) {
    const {riposte,grave,echo,scorch,...out}=e;
    if(scorch)merge(out,{hit:(b.burn||0)*scorch});
    if(riposte)merge(out,{hit:(b.block+(out.block||0))*riposte});
    if(grave)merge(out,{hit:b.discard.length*grave});
    if(echo)merge(out,{hit:b.spirit*echo});
    return out;
  }
  function trait(b,id) {
    if(!b.chain)return null;
    const catalog=b.catalog||cards, c=catalog[id], played=b.chain.map(i=>catalog[i]);
    switch(b.role) {
      case 0:
        if(c.base.block && !played.some(x=>x.base.block))return {hit:2};
        break;
      case 1:
        if(c.suit===wood && played.filter(x=>x.suit===wood).length===1)return {spirit:1};
        break;
      case 2:
        if(c.after===b.last && !played.some((x,i)=>i && x.after===played[i-1].suit))return {mana:1,block:2};
        break;
      case 3:
        if(c.suit===shade && !played.some(x=>x.suit===shade))return {block:b.discard.length};
        break;
      case 4:
        if(c.suit===fire && b.last===fire)return {hit:3,block:3};
        break;
      case 5:
        if(played.length===2)return {block:3,heal:1};
    }
    return null;
  }
  function power(b,id) {
    const c=(b.catalog||cards)[id], e={...c.base};
    if(c.after===b.last)merge(e,c.bonus);
    if(b.flame && c.suit===fire)merge(e,{hit:4});
    merge(e,trait(b,id)||{});
    merge(e,triple(b,id)?.[1]||{});
    const result=resolve(b,e);
    if(b.war){
      if(c.kind==="spell" && !b.chain.some(i=>cards[i].kind==="spell")){
        if(b.war.perks[1]===1)merge(result,{hit:3});
        if(b.war.guild===5 && b.war.order===9 && result.hit)result.hit=Math.max(0,result.hit-4);
      }
      A.power(b,id,result);
      if(c.suit===fire && b.field.ours.some(u=>u?.id===81))merge(result,{burn:2});
    }
    return result;
  }
  function hitEnemy(b,amount) {
    b.enemy=Math.max(0,b.enemy-Math.max(0,amount-b.ward));
    b.ward=Math.max(0,b.ward-amount);
  }
  function apply(b,e) {
    hitEnemy(b,e.hit||0);
    b.block+=e.block||0;
    b.hp=Math.min(maxHp(b),b.hp+(e.heal||0));
    b.spirit+=e.spirit||0;
    if(e.burn)b.burn=(b.burn||0)+e.burn;
    if(e.chill)b.chill=(b.chill||0)+e.chill;
    b.mana+=e.mana||0;
    if(e.draw)fill(b,b.hand.length+e.draw);
  }
  const live=b=>b && b.hp>0 && b.enemy>0;
  function skill(b) {
    if(!live(b) || b.used)return null;
    switch(b.role) {
      case 0:return {block:4,hit:b.block+4};
      case 1:return {spirit:2,heal:(b.spirit+2)*2};
      case 2:{
        if(!b.chain.length)return null;
        const base=(b.catalog||cards)[b.chain.at(-1)].base;
        return resolve(b,merge({...base},base));
      }
      case 3:return {hit:2*b.discard.length,spirit:1};
      case 4:return {flame:1};
      case 5:return {mana:2,draw:Math.min(2,5-b.hand.length)};
      default:return null;
    }
  }
  function cast(b) {
    const e=skill(b);
    if(!e)return false;
    apply(b,e);
    if(e.flame)b.flame=true;
    if(b.war?.perks[2]===0)for(const u of b.field.ours)if(u){u.atk=Math.min(6,u.atk+1);u.hp=Math.min(9,u.hp+2);}
    if(b.war?.perks[2]===1)apply(b,{mana:2,draw:1});
    b.used=true;
    return true;
  }
  function price(b,id){
    const base=cards[id].cost;
    if(!b?.war)return base;
    return base+Number(b.chain.length>=3);
  }
  function resolveCard(b,id,e,lane) {
    const c=cards[id];
    const prior=b.field?.ours[lane];
    b.mana-=price(b,id);
    b.last=c.suit;
    if(b.field && creature(b,id))inscribe(b.field.ours,lane,summon(id,b));
    b.chain?.push(id);
    if(b.war){
      const w=b.war;
      if(c.kind==="curse")w.curse=Math.min(3,w.curse+1);
      if(c.kind==="relic")w.relic=true;
      if(c.kind==="trap")w.traps=Math.min(2,w.traps+1);
      if(b.chain.length===3)w.triples++;
      A.play(b,id,lane,prior);
      if(c.legend && !w.spoken.includes(id))w.spoken.push(id);
    }
    apply(b,e);
    if(b.war)b.war.heat=Math.max(b.war.heat||0,b.burn||0);
  }
  // Draws never affect this turn's damage forecast. Preview must not consume RNG.
  function preview(b,id,lane=placement(b,id)) {
    if(!b.field || !cards[id] || price(b,id)>b.mana || (creature(b,id) && ![0,1,2].includes(lane)))return b;
    const next={...b,chain:b.chain?.slice(),field:{...b.field,ours:b.field.ours.slice()}};
    if(b.war)next.war={...b.war,spoken:b.war.spoken.slice(),dead:b.war.dead.slice()};
    resolveCard(next,id,{...power(b,id),draw:0},lane);
    return next;
  }
  function play(b,index,swap=false,lane) {
    if(!live(b) || !Number.isInteger(index))return false;
    const id=b.hand[index], c=cards[id];
    if(!c || (swap ? b.swapped : b.mana<price(b,id)))return false;
    if(!swap && b.field && creature(b,id)){
      if(lane===undefined)lane=placement(b,id);
      if(![0,1,2].includes(lane))return false;
    }
    b.hand.splice(index,1);
    if(swap) {
      b.swapped=true;
      if(b.war?.school===3)b.mana++;
      fill(b,b.hand.length+1);
    } else {
      resolveCard(b,id,power(b,id),lane);
    }
    b.discard.push(id);
    return true;
  }
  function end(b) {
    if(!live(b))return false;
    const {move:m,field,damage,loss,dead,absorbed,heal,spirit}=outcome(b);
    if(b.war){
      b.war.dead.push(...dead);
      if(absorbed)b.war.covered=true;
      if(m.trapped)b.war.traps--;
      if(b.n===23)b.war.traps=0;
      b.war.raised=false;
      b.spirit+=spirit;
      b.hp=Math.min(maxHp(b),b.hp+heal);
      if(b.n===7 && b.side==null && b.discard.length && b.war.exile.length<6)b.war.exile.push(b.discard.shift());
    }
    if(b.field)b.field=field;
    delete b.guard;
    hitEnemy(b,damage);
    if(b.burn)b.burn--;
    if(!b.enemy)return true;
    b.hp=Math.max(0,b.hp-loss);
    if(!b.hp)return true;
    b.enemy=Math.min(b.war?.hp??foe(b).hp,b.enemy+m.heal);
    b.ward=m.ward;
    b.block=0;
    if(b.chill)b.chill=0;
    b.last=null;
    if(b.chain){b.chain=[];b.flame=false;}
    b.swapped=false;
    b.turn++;
    if(b.field)reinforce(b);
    b.mana=Math.min(5,b.turn+2);
    fill(b,b.war?b.hand.length+3:5);
    return true;
  }
  function pass(s){
    const b=s.battle,p=path(s);
    if(!b || b.hp || b.side!=null || b.n<16 || b.n!==p.cleared || b.n%8===7)return false;
    (p.debts??=[]).push(b.n);
    p.cleared++;
    s.cleared=Math.max(s.cleared,p.cleared);
    s.battle=null;
    return true;
  }
  function claim(s,id) {
    const b=s.battle;
    if(!b || b.enemy)return false;
    if(b.side!=null){
      W.settle(s,b);
      s.battle=null;
      return true;
    }
    const choices=rewards(s,b.n);
    if(choices.length && !choices.includes(id))return false;
    if(choices.length){s.owned.push(id);s.atlas.acts.origins[id]=b.n+1;}
    W.settle(s,b);
    const p=path(s);
    if(p.debts)p.debts=p.debts.filter(i=>i!==b.n);
    p.cleared=Math.max(p.cleared,b.n+1);
    s.cleared=Math.max(s.cleared,p.cleared);
    if(b.n%8===7) {
      const code=p.choices.slice(0,(b.n+1)/2).join("");
      if(!p.endings.includes(code))p.endings.push(code);
      if(s.atlas.voices.length){
        p.voices??={};
        p.voices[code]=s.atlas.voices.at(-1);
      }
    }
    s.battle=null;
    return true;
  }
  function valid(s) {
    const num=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
    const list=(a,test)=>Array.isArray(a)&&a.every(test);
    const old=s?.paths===undefined;
    const slots=old?3:classes.length;
    if(!s || (s.atlas!==undefined && !W.valid(s.atlas)) || !num(s.difficulty??1,2) || !num(s.cleared,chapters.length) || !num(s.active,slots-1) ||
      !list(s.owned,i=>num(i,cards.length-1) && owner(i)===null && (i>=108?!!s.atlas?.acts:i>=78 && i<84?s.atlas?.quests[Math.floor((i-78)/2)]>=(i%2)+1:awardChapter(i)<s.cleared)) || new Set(s.owned).size!==s.owned.length ||
      !fresh().owned.every(i=>s.owned.includes(i)) ||
      !list(s.decks,(d,k)=>d?.length<=size && list(d,i=>num(i,cards.length-1) &&
        (s.owned.includes(i) || (!old && owner(i)===k)) && count(d,i)<=W.cap(i))) || s.decks.length!==slots)return false;
    if(!old && (!list(s.paths,p=>p && num(p.cleared,s.cleared) &&
      list(p.choices,(v,i)=>num(v,1) || (v===null && 2*i>=p.cleared)) && (p.choices.length===20 || (p.choices.length===8 && p.cleared<=16) || (p.choices.length===4 && p.cleared<=8)) && (p.hero===undefined || num(p.hero,slots-1)) &&
      num(p.friend??0,1) && (p.debts===undefined || list(p.debts,i=>num(i,p.cleared-1) && i>=16 && i%8!==7)) &&
      (p.voices===undefined || (p.voices && typeof p.voices==="object" && !Array.isArray(p.voices) &&
        Object.entries(p.voices).every(([code,id])=>Array.isArray(p.endings) && p.endings.includes(code) && num(id,110) && A.isLegend(id) && s.atlas?.voices.includes(id)))) &&
      list(p.endings,v=>typeof v==="string" && /^(?:[01]{4}){1,5}$/.test(v))) || s.paths.length!==slots))return false;
    if(!old && !s.paths.every((p,i)=>p.paused==null ||
        (i!==s.active && live(p.paused) && validBattle({...s,active:i,battle:p.paused}))))return false;
    return s.battle===null || validBattle(s);
  }
  function validBattle(s) {
    const b=s.battle, old=!s.paths;
    const num=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
    const pack=b?.pack??deck(s);
    if(b?.war!==undefined && (b.role===undefined || !s.atlas || !W.validWar(b)))return false;
    if(b?.side!=null && (!b.war || !num(b.side,2) || s.atlas.quests[b.side]!==1 || b.n!==W.missions[b.side].gate-1))return false;
    if(!Array.isArray(pack) || pack.length!==size || !pack.every(id=>num(id,cards.length-1) && available(s,id) && count(pack,id)<=W.cap(id)))return false;
    if(b?.field!==undefined && !["ours","theirs"].every(k=>{
      const row=b.field?.[k];
      return Array.isArray(row) && row.length===3 && row.every(u=>u===null ||
        (u && num(u.atk,6) && u.atk>0 && num(u.hp,9) && u.hp>0 &&
          (k==="ours"?pack.includes(u.id) && creature(b,u.id):num(u.id,5))));
    }))return false;
    if(b?.field?.arrival!==undefined && (!num(b.field.arrival,2) || !b.field.theirs[b.field.arrival]))return false;
    if(b?.guard!=null && (!num(b.guard,2) || !b.field?.ours[b.guard] || b.field.theirs[b.guard]))return false;
    if(!b || !num(b.burn??0,1000) || !num(b.chill??0,1000) || !num(b.n,old?s.cleared:path(s).cleared) || !chapters[b.n] || !num(b.hp,maxHp(b)) ||
      !num(b.enemy,b.war?.hp??foe(b).hp) || !(b.hp||b.enemy) || !num(b.mana,20) ||
      !num(b.turn,1000) || !b.turn || !num(b.block,1000) || !num(b.ward,1000) || !num(b.spirit,10000) ||
      !(b.last===null || num(b.last,2)) || typeof b.swapped!=="boolean" ||
      ![b.hand,b.pile,b.discard].every(Array.isArray) || b.hand.length>5 )return false;
    if(b.role!==undefined) {
      if(old || b.role!==leader(s) || !num(b.branch,1) || b.branch!==path(s).choices[Math.floor(b.n/2)] ||
        !Array.isArray(b.chain) || b.chain.length>30 || !b.chain.every(i=>pack.includes(i)) || (cards[b.chain.at(-1)]?.suit??null)!==b.last ||
        typeof b.used!=="boolean" || typeof b.flame!=="boolean")return false;
    } else if(b.chain!==undefined || b.branch!==undefined)return false;
    const all=b.hand.concat(b.pile,b.discard,b.war?.exile||[]);
    return all.length===size && pack.every(i=>count(all,i)===count(pack,i));
  }
  return {size,suits,cards,classes,chapters,starter,fresh,upgrade,path,newPath,choose,switchClass,changeHero,setLevel,leader,awardChapter,deck,count,owner,available,
    rewards,edit,start,maxHp,price,creature,summon,placement,preview,clash,protect,outcome,challenge,intent,power,trait,triple,patterns,pattern,skill,cast,live,play,end,pass,claim,valid};
})();
