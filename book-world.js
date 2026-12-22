"use strict";

// Permanent card numbers are shared by decks, the collection and older save files.
const bookWorld=(()=>{
  const A=bookActs;
  const legends=[
    ["Ива",0,2,{block:5},1,{hit:6},15,"Бойцы рядом получают +2 к атаке.","Я держала этот мост, когда ты ещё помещался в корзине.","Ива открывает проход по старому мосту. Дети впервые идут в город без пропусков."],
    ["Костяной король",2,3,{hit:7},0,{grave:1},12,"Возвращается после гибели с 3 ОЗ один раз за призыв.","На моих костях вырезаны имена пропавших.","Король читает имена с собственных рёбер. На площади один за другим поднимаются безымянные."],
    ["Филин",1,2,{draw:1,block:3},2,{mana:1},10,"В конце хода даёт +1 к духу, пока жив.","Я знаю, где прячутся непрочитанные письма.","Филин разносит забытые письма. На пустой улице зажигаются окна."],
    ["Соль",0,3,{burn:4},1,{hit:7},8,"Каждая следующая карта Огня при живой Соли добавляет 2 ожога.","Не дай моему огню проглотить бумагу.","В золе Соль находит оборванную строчку «Ян был здесь». Ты уносишь её домой."],
    ["Мара",2,2,{hit:5},0,{heal:4},14,"Её удар лечит вас на величину атаки даже при столкновении.","Твоя тень тоже хочет жить.","Мара оставляет на стене две детские тени. Одна протягивает другой яблоко."],
    ["Зодчий",1,3,{block:8},2,{spirit:2},11,"Когда жив, удваивает эффект артефакта.","Дома тоже умеют помнить.","Зодчий встраивает в стену почтовый ящик. Теперь письма можно отправлять и в прошлое."]
  ].map(([name,suit,cost,base,after,bonus,portrait,text,voice,ending])=>
    ({name,suit,cost,base,after,bonus,portrait,text,voice,ending}));
  const missions=[
    {gate:2,title:"Пустой караул",task:"Закончите бой с двумя уцелевшими существами.",art:["world",3],
      text:"Страж с моста стряхивает снег со второго стула. «Нас было двое. Я каждый день ставлю чайник и забываю, кого жду».",
      reveal:"Под сиденьем второго стула вырезано имя Ивы. Она берёт копьё и просит вас спуститься под мост.",
      boss:"Костяной король",rule:"Первый павший враг в каждом столкновении встаёт с 1 ОЗ.",ending:"Король складывает оружие. У чайника сегодня три чашки."},
    {gate:6,title:"Станция на дереве",task:"Соберите две тройки за одну дуэль.",art:["lands",1],
      text:"В ветвях застряла почтовая карета. Сова на козлах дважды отстукивает клювом по три ноты. Замок на дверце прислушивается.",
      reveal:"В карете спит мальчик по прозвищу Филин. У него в руке горит письмо, которое никак не сгорает.",
      boss:"Хозяйка пепла",rule:"За каждую вашу карту после второй удар врага растёт на 2.",ending:"Под огнём проступает настоящее имя Хозяйки. Соль. Филин тихонько зовёт её мамой."},
    {gate:11,title:"Дом без дверей",task:"Победите в дуэли, в которой союзник принял урон прикрытием.",art:["clue2",5],
      text:"Тень девочки за стеной повторяет каждое ваше движение. На кирпичах нацарапано «Встань между мной и солнцем».",
      reveal:"Ваша тень открывает дверь. Мара шагает на улицу. Внутри дома кто-то замуровывает окна.",
      boss:"Зодчий",rule:"За каждое пустое место в вашем ряду враг получает 3 щита.",ending:"Зодчий оставляет в стене проём ровно в рост Мары. Теперь она может возвращаться по желанию."}
  ];
  const talents=[
    [2,["Дозор","+4 к начальному здоровью."],["Искатель","+1 к мане в первый ход."]],
    [5,["Кузнец","Первый призыв за ход получает +2 ОЗ."],["Чародей","Первое заклинание за ход наносит ещё 3 урона."]],
    [9,["Наставник","При использовании умения класса все союзники получают +1 к атаке и +2 ОЗ."],["Проводник","Умение класса также даёт 2 маны и 1 карту."]]
  ];
  const skills=[
    "Провокация · принимает до 2 урона вместо героя, если путь открыт.",
    "Знамя · соседние союзники получают +1 к атаке.",
    "Последний гром · при гибели наносит врагу 5 урона.",
    "Дальний выстрел · наносит врагу 1 урон даже в схватке.",
    "Рост · выжив после обмена ударами, получает +1 к атаке.",
    "Воскрешение · при первой гибели возвращается с 2 ОЗ.",
    "Вампиризм · лечит 1 ОЗ при ударе по герою.",
    "Помин · когда враг напротив погибает, даёт 1 духа.",
    "Благословение · восстанавливает герою 2 ОЗ каждый ход."
  ];
  const kinds={unit:"Существо",spell:"Чары",relic:"Артефакт",trap:"Ловушка",curse:"Проклятие"};
  const extra={relic:"Даёт 2 щита в конце каждого хода. Повторный эффект не суммируется.",trap:"Когда противник ударит на 8 или больше, снизит удар на 4 и нанесёт 2 урона. Можно накопить до двух.",curse:"В конце каждого хода наносит ещё 1 урон. До трёх проклятий."};
  function expand(cards){
    for(const hero of legends)cards.push({...hero,art:0});
    A.addCards(cards);
    cards.forEach((c,i)=>{
      c.legend=A.isLegend(i);
      // The hound already brings a spirit and a shield, so it gets less extra damage.
      if(i>=12 && i<78 && (i<36 || i>=54) && c.cost>=2)c.base.hit=(c.base.hit||0)+(i===13?1:2);
      c.kind??=[5,9,12,17,18,19,23,29,30,32,33,38,42,50,51,54,56,59,63,64,69,70,72,75].includes(i)?"spell":
        [6,21,34,52,58,71].includes(i)?"relic":[10,14,25,31,44,55,61,73].includes(i)?"trap":
        [24,35,45,57,60,62,68,74,77].includes(i)?"curse":"unit";
      c.trait=c.legend?9+i-78:c.suit*3+c.cost-1;
      c.rare=c.legend?"Легенда":i>=36&&i<54?"Классовая":i>=12&&(i>=84 || c.cost===3 || c.kind==="relic" || c.kind==="curse")?"Редкая":"";
      c.text=c.kind==="unit"?(c.text??skills[c.trait]):extra[c.kind]||"Срабатывает сразу, без призыва.";
    });
  }
  const cap=id=>A.isLegend(id)?1:2;
  const fresh=(cleared=0)=>({acts:A.fresh(),ink:cleared*2,quests:[0,0,0],memory:{},heroes:Array.from({length:6},()=>({xp:0,perks:[null,null,null]})),voices:[]});
  function train(s,i){
    const t=s.atlas.heroes[duels.leader(s)],stage=Math.floor(i/2);
    if(s.battle || !talents[stage] || t.xp<talents[stage][0])return false;
    t.perks[stage]=i%2;
    return true;
  }
  function buy(s,id) {
    if(s.battle || s.atlas.ink<3 || s.owned.includes(id) || id<12 || id>=78 || duels.owner(id)!=null || duels.awardChapter(id)>=s.cleared)return false;
    s.owned.push(id);s.atlas.acts.origins[id]=0;s.atlas.ink-=3;
    return true;
  }
  const veteran=id=>["Лев","Рута","Энн","Кай","Ада","Аксель","Север","Агат","Мирт"][id%9];
  function settle(s,b) {
    const a=s.atlas,w=b.war;
    if(!w)return;
    const hero=a.heroes[b.role],before=s.owned.length;
    A.record(s,b);
    hero.xp=Math.min(99,hero.xp+1);
    a.ink+=b.side!=null?3:b.n>=duels.path(s).cleared?2:1;
    const alive=new Set(b.field.ours.filter(Boolean).map(u=>u.id));
    for(const id of new Set([...w.dead,...alive])){
      const m=a.memory[id]??={wins:0,ghost:false};
      if(alive.has(id))m.first??=b.n+1;
      if(w.dead.includes(id))m.fall=b.n+1;
      if(alive.has(id))m.wins=Math.min(10,m.wins+1);
      m.ghost=!alive.has(id);
    }
    for(const id of w.spoken)if(!a.voices.includes(id))a.voices.push(id);
    const feats=[b.field.ours.filter(Boolean).length>=2,w.triples>=2,w.covered];
    missions.forEach(({gate},i)=>{
      if(b.side===i && a.quests[i]===1){a.quests[i]=2;s.owned.push(79+i*2);}
      else if(a.quests[i]===0 && Math.max(s.cleared,b.n+1)>=gate && feats[i]){
        a.quests[i]=1;s.owned.push(78+i*2);
      }
    });
    for(const id of s.owned.slice(before))a.acts.origins[id]=b.n+1;
  }
  function coda(p,code) {
    const id=p.voices?.[code];
    return id==null?"":" "+duels.cards[id].ending;
  }
  function page(s,n,side=s.battle?.side){
    const c=bookStory.page(s,n),q=missions[side];
    if(q)return {...c,title:q.title,foe:q.boss,art:q.art,ending:q.ending,choice:null,coda:null,hp:58+side*24};
    const p=duels.path(s);
    let extra="";
    if(c.coda){
      const code=p.choices.slice(0,(n+1)/2).join("");
      if(s.battle?.n===n){
        const voices=new Set([...s.atlas.voices,...(s.battle.war?.spoken||[])]);
        if(voices.size)extra=" "+duels.cards[[...voices].at(-1)].ending;
      }else extra=coda(p,code);
    }
    return {...c,hp:c.hp+18+Math.floor(Math.min(16,n)*1.35)+Math.max(0,Math.min(10,n-6)),ending:c.ending+extra};
  }
  // Each adversary carries six creatures and six orders. Both piles are finite.
  const guilds=[
    ["Стая","Охота","Волки выбирают свободное место и получают +1 к атаке.",[3,3,3,0,1,5]],
    ["Инквизиция","Развеяние","Уничтожает ваш артефакт перед ударом.",[0,0,4,0,5,4]],
    ["Могильщики","Подъём","Призывает скелета на свободное место.",[2,2,5,5,4,2]],
    ["Ведьмы","Отрава","Накапливает яд. Каждая доза добавляет 1 к будущим ударам.",[1,1,2,3,1,4]],
    ["Часовые","Караул","Даёт всем бойцам противника +2 ОЗ.",[4,0,4,4,1,5]],
    ["Писцы","Зачёркивание","В этот ход первое заклинание теряет до 4 урона.",[5,2,0,5,1,0]]
  ];
  const bosses={
    3:"При замене карты враг получает 4 щита.",
    7:"Судья каждый ход вычёркивает одну карту из сброса до конца дуэли. Оставит хотя бы шесть.",
    11:"Колодец лечит соперника на 4 ОЗ за каждого погибшего союзника.",
    15:"Редактор отражает повторения. За каждую карту той же масти подряд его удар растёт на 2.",
    19:"Кондуктор наносит на 4 больше, пока центр вашего ряда пуст.",
    23:"Река смывает все ловушки в конце каждого хода. Неиспользованные ловушки лечат врага на 3 ОЗ каждая.",
    27:"Сестра усыпляет духов. В нечётные ходы они не атакуют.",
    31:"На четвёртом ходу отец возвращает 18 ОЗ. Остановите его холодом.",
    35:"В начале каждого хода враг меняет крайних бойцов местами.",
    39:"Ян повторяет первую карту хода. Огонь усиливает его удар на 4, Лес даёт 6 щита, Тень лечит на 5."
  };
  const enemySkills=["Если переживает схватку, получает +1 к атаке.","Если проход открыт, добавляет 1 к удару.","Каждый живой лич усиливает соседей на 1.","Волк в открытом ряду добавляет 1 к удару.","Получает на 1 урон меньше при столкновении.","При гибели добавляет 2 к удару врага."];
  // Name, enemy health, order damage, randomness of enemy choices. Level 1 is the original balance.
  const levels=[
    ["Ученик",.8,.75,10,"У врага на 20% меньше ОЗ, его приказы бьют на четверть слабее, он чаще ошибается."],
    ["Тактик",1,1,5,"Обычные правила."],
    ["Стратег",1.08,1.08,2,"У врага на 8% больше ОЗ, его приказы бьют на 8% сильнее, он почти всегда выбирает лучший ход."]
  ];
  const vigor=(level,hp)=>Math.round(hp*levels[level][1]);
  const might=b=>levels[b.war.level??1][2];
  function create(s,b,hp,level=1){
    const guild=b.side!=null?[2,3,4][b.side]:[0,1,4,2,3,4,5,1,5,1,3,2,4,0,3,5,2,1,0,4,5,2,3,1,3,4,0,5,2,3,1,4,5,3,0,2,4,1,3,5][b.n];
    const g=(guild+(b.side==null && b.n%2?b.branch:0))%6;
    const profile=s.atlas.heroes[b.role];
    b.war={guild:g,hp,level,school:A.school(s),heat:0,seals:0,rune:0,perks:profile.perks.slice(),memory:{},dead:[],spoken:[],covered:false,triples:0,
      stock:guilds[g][3].concat([6,7,8,9,9,6+(b.n%3)]),hand:[],spent:[],exile:[],order:6,
      relic:false,poison:0,traps:0,curse:0};
    b.war.imprints={};
    for(const id of b.pack){
      if(s.atlas.memory[id])b.war.memory[id]={...s.atlas.memory[id]};
      if(id>=84 && id<108)b.war.imprints[id]=duels.path(s).choices[Math.floor((id-68)/2)];
    }
    if(b.n>=16){
      if(b.branch)b.mana++;else b.block+=5;
      const friend=duels.path(s).friend;
      if(friend===0)b.block+=3;
      if(friend===1)b.spirit++;
      if(duels.path(s).debts?.length)b.ward+=Math.min(9,3*duels.path(s).debts.length);
    }
    if(profile.perks[0]===0)b.hp+=4;
    if(profile.perks[0]===1)b.mana++;
  }
  function moves(b){
    const w=b.war,c=b.branch===1 && bookStory.detours[b.n] || bookStory.chapters[b.n];
    const special=[guilds[w.guild][1],Math.round(c.moves[0][1]*.83),0,0];
    return [...c.moves,special];
  }
  function reinforce(b,inscribe){
    const w=b.war,{ours,theirs}=b.field;
    const {hand,stock}=w;
    if(w.school===7)w.rune=Math.floor(Math.random()*3);
    if(b.n===35 && b.turn>1)theirs.reverse();
    function draw(units){
      const match=i=>units===(i<6);
      if(!stock.some(match)){
        stock.push(...w.spent.filter(match));
        w.spent=w.spent.filter(i=>!match(i));
      }
      const pool=stock.filter(match);
      const id=pool[Math.floor(Math.random()*pool.length)];
      hand.push(stock.splice(stock.indexOf(id),1)[0]);
    }
    // Recycle each half independently, preserving the other half's discard.
    for(const units of [true,false]){
      while(hand.filter(i=>(i<6)===units).length<3)draw(units);
    }
    const crowd=ours.filter(Boolean).length;
    const rank=id=>{
      if(id<6)return [crowd+1,3-crowd,2*theirs.filter(Boolean).length,3-crowd,crowd+1,2][id];
      const [,hit,shield=0,heal=0]=moves(b)[id-6];
      const special=[2,w.relic?14:1,theirs.filter(Boolean).length<2?9:0,6,3,4][w.guild];
      return hit+Math.min(w.hp-b.enemy,heal)*1.5+shield*(b.enemy<w.hp/2?1.3:.55)+(id===9?special:0);
    };
    const take=units=>{
      const choices=hand.filter(id=>(id<6)===units).map(id=>[id,rank(id)+Math.random()*levels[w.level??1][3]]);
      const id=choices.sort((a,c)=>c[1]-a[1])[0][0];
      hand.splice(hand.indexOf(id),1);w.spent.push(id);return id;
    };
    const id=take(true);
    w.order=take(false);
    const threat=i=>theirs[i]?-10-theirs[i].hp:(!ours[i] && id===3?8:ours[i]?.atk??0);
    const lane=[1,0,2].sort((a,c)=>threat(c)-threat(a))[0];
    inscribe(theirs,lane,{id,atk:1+Math.floor(Math.min(b.n,15)/7)+Number([0,5].includes(id)),hp:2+Math.floor(Math.min(b.n,15)/5)+Number(id===4)*2});
    b.field.arrival=lane;
    if(w.order!==9)return;
    const space=theirs.indexOf(null);
    if(w.guild===0)for(const u of theirs)if(u?.id===3)u.atk=Math.min(6,u.atk+1);
    if(w.guild===1)w.relic=false;
    if(w.guild===2 && space>=0)theirs[space]={id:5,hp:2,atk:1};
    if(w.guild===3)w.poison=Math.min(4,w.poison+1);
    if(w.guild===4)for(const u of theirs)if(u)u.hp=Math.min(9,u.hp+2);
  }
  function order(b){
    const w=b.war;
    const [name,hit,ward=0,heal=0]=moves(b)[w.order-6];
    const scale=[1.18,1.55,1.43,1.34,1.28,.91,1,.85,1.1,1.05,1.13,.94,1,.96,.93,.76][b.n]??.95;
    const move={name,hit:Math.round(hit*scale*might(b))+Math.floor((b.turn-1)/3)*2+w.poison,ward:Math.ceil(ward*.75),heal};
    if(b.side===1)move.hit+=2*Math.max(0,b.chain.length-2);
    if(b.side===2)move.ward+=3*b.field.ours.filter(u=>!u).length;
    if(b.side==null && b.n===3 && b.swapped)move.ward+=4;
    if(b.side==null && b.n===15)move.hit+=2*b.chain.filter((id,i)=>i && duels.cards[id].suit===duels.cards[b.chain[i-1]].suit).length;
    if(b.n>=4 && b.chain.filter(id=>duels.cards[id].cost===1).length>=3){move.ward+=4;move.hit++;}
    if(b.n===19 && !b.field.ours[1])move.hit+=4;
    if(b.n===31 && b.turn===4 && !b.chill)move.heal+=18;
    if(b.n===39 && b.chain.length) {
      const first=duels.cards[b.chain[0]].suit;
      if(first===0)move.hit+=4;
      if(first===1)move.ward+=6;
      if(first===2)move.heal+=5;
    }
    if(w.trial===0)move.ward+=2*b.field.ours.filter(Boolean).length;
    if(w.trial===2 && b.turn>=9)move.hit+=99;
    return move;
  }
  const trait=u=>u && !u.ancient?duels.cards[u.id].trait:-1;
  function fallen(unit,dead){
    const t=trait(unit);
    if(unit.spectral)return {...unit,hp:1,spectral:false};
    if((t===5 || t===10) && !unit.reborn)return {...unit,hp:t===10?3:2,reborn:true};
    dead.push(unit.id);
    return null;
  }
  function clash(b){
    const field={ours:[],theirs:[]};
    const {ours,theirs}=b.field;
    let outgoing=0,incoming=0,heal=0,spirit=0,intercept=0;
    const dead=[];
    let risen=false;
    for(let i=0;i<3;i++){
      const a=ours[i],d=theirs[i],t=trait(a);
      let ally=a && {...a},foe=d && {...d};
      const near=[i-1,i+1];
      const attack=a?a.atk+near.reduce((n,j)=>n+(trait(ours[j])===1?1:trait(ours[j])===9?2:0),0):0;
      const strike=d?d.atk+near.filter(j=>theirs[j]?.id===2).length:0;
      if(a && d){
        ally.hp-=strike;
        foe.hp-=Math.max(0,attack-Number(d.id===4));
        if(t===3)outgoing++;
        if(ally.hp<=0){
          ally=fallen(a,dead);
          if(!ally && t===2)outgoing+=5;
        }else if(t===4)ally.atk=Math.min(6,ally.atk+1);
        if(foe.hp<=0){
          if(b.side===0 && !risen){foe.hp=1;risen=true;}
          else {foe=null;if(d.id===5)incoming+=2;if(t===7)spirit++;}
        }else if(d.id===0)foe.atk=Math.min(6,foe.atk+1);
      }else if(a && i!==b.guard){
        outgoing+=attack;
        if(t===0)intercept+=2;
        if(t===6)heal++;
      }else if(d)incoming+=strike+Number(d.id===1 || d.id===3);
      if(t===8)heal+=2;
      if(t===13 && i!==b.guard)heal+=attack;
      if(t===11)spirit++;
      field.ours.push(ally);field.theirs.push(foe);
    }
    return {outgoing,incoming,field,heal,spirit,dead,intercept};
  }
  const num=(n,max)=>Number.isInteger(n) && n>=0 && n<=max;
  const list=(a,count,fn)=>Array.isArray(a) && a.length===count && a.every(fn);
  const memory=m=>m && typeof m==="object" && !Array.isArray(m) && Object.entries(m).every(([k,v])=>
    num(+k,110) && String(+k)===k && v && num(v.wins,10) && typeof v.ghost==="boolean" &&
    num(v.first??0,40) && num(v.fall??0,40) && num(v.gift??0,1));
  const voices=a=>Array.isArray(a)&&a.every(id=>A.isLegend(id) && num(id,110));
  function valid(a){
    return a && (a.acts===undefined || A.valid(a.acts)) && num(a.ink,1e8) && list(a.quests,3,n=>num(n,2)) && memory(a.memory) && voices(a.voices) &&
      list(a.heroes,6,h=>h && num(h.xp,99) && list(h.perks,3,(v,i)=>v===null || (num(v,1) && talents[i][0]<=h.xp)));
  }
  function validWar(b){
    const w=b.war;
    if(!w || !b.field || !b.pack || !Array.isArray(b.pack) || !num(w.guild,5) || !num(w.level??1,2) || !num(w.hp,200) || !w.hp || !num(w.order,9) || w.order<6 ||
       !num(w.poison,4) || !num(w.traps,2) || !num(w.curse,3) || typeof w.relic!=="boolean" ||
       !num(w.triples,1000) || typeof w.covered!=="boolean" || !memory(w.memory) || !voices(w.spoken) ||
       !list(w.perks,3,v=>v===null || num(v,1)) || ![w.stock,w.hand,w.spent,w.dead,w.exile].every(Array.isArray) ||
       !w.dead.every(id=>b.pack.includes(id)) || !w.exile.every(id=>b.pack.includes(id)) || w.exile.length>6)return false;
    if(w.hand.length!==4 || w.hand.filter(id=>id<6).length!==2 || !w.spent.includes(w.order))return false;
    if((w.imprints!=null && (typeof w.imprints!=="object" || Object.values(w.imprints).some(v=>v!==null && !num(v,1)))) ||
       (w.gifts!=null && (!Array.isArray(w.gifts) || !w.gifts.every(id=>b.pack.includes(id)))) ||
       (w.school!=null && !num(w.school,8)) || !num(w.seals??0,3) || !num(w.rune??0,2) || !num(w.heat??0,1000) ||
       (w.trial!=null && (!num(w.trial,2) || !A.trials[w.trial][2].includes(b.n))))return false;
    const pool=w.stock.concat(w.hand,w.spent);
    if(!pool.every(id=>num(id,9)))return false;
    pool.sort();
    return pool.join()===guilds[w.guild][3].concat([6,7,8,9,9,6+(b.n%3)]).sort().join();
  }
  return {legends,levels,vigor,might,missions,talents,kinds,guilds,bosses,enemySkills,expand,cap,fresh,train,buy,veteran,settle,coda,page,create,moves,reinforce,order,clash,fallen,valid,validWar};
})();
