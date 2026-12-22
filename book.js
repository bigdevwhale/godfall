"use strict";

const nameBook = (() => {
  const {suits,cards,chapters,size,classes,path,deck,count,rewards}=duels;
  const W=bookWorld,A=bookActs;
  function picture(id){
    const c=cards[id];
    if(!state().atlas.acts.skins.includes(id) || !alternate(state(),id))return c.legend?art(c.portrait):miniature(c.art);
    if(id<12 && c.kind==="unit")return art(summonOf(id)[1]);
    const scene=c.legend?W.missions[Math.floor((id-78)/2)].art:id<12?
      ({5:["clue",0],6:["world",3],9:["road",2],10:["lands",1]})[id]:chapters[duels.awardChapter(id)].art;
    return '<i class="art miniature book-variant">'+painting(scene,c.name)+'</i>';
  }
  let picking, chapter, editing, filter, kind, selected, report;
  const categories=["Все типы","Существа","Чары","Артефакты","Ловушки","Проклятия","Легенды"];
  const byKind=(id,k)=>!k || (k===6?cards[id].legend:cards[id].kind===Object.keys(W.kinds)[k-1]);
  const state=()=>library.book;
  const action=(key,text,cls="nb-button",off=false,tip="")=>btn("ccg-"+key,text,cls,tip,off);
  const gold=(key,text,off=false)=>action(key,text,"primary",off);
  const suit=n=>'<strong class="nb-suit nb-s'+n+'">'+suits[n]+'</strong>';
  const total=d=>d.length+" / "+size;
  const roleName=i=>heroes[classes[i].hero].name;
  const allies=[
    [["Рыцарь",8],["Паладин",15],["Титан",11]],
    [["Лучница",9],["Древень",13],["Старец",10]],
    [["Призрак",14],["Вестник",12],["Жрица",7]]
  ];
  const foes=[["Каратель",4],["Паучиха",6],["Лич",5],["Волк",0],["Огр",3],["Палач",1]];
  const summonOf=id=>cards[id].legend?[cards[id].name,cards[id].portrait]:allies[cards[id].suit][cards[id].cost-1];
  const positions=["слева","в центре","справа"];
  const back='<span class="card-back"><i></i></span>';
  const unlocked=s=>Math.min(path(s).cleared,chapters.length-1);
  function open() {
    if(!library.book)library.book=duels.fresh();
    if(!duels.valid(state()))return toast("Не удалось прочитать Книгу имён. Проверьте резервную копию.");
    duels.upgrade(state());
    chapter=state().battle?.n??unlocked(state());
    editing=false;
    picking=!state().battle && !path(state()).cleared;
    selected=null;
    report="";
    screen="book";
    render();
  }
  function roster(s) {
    const role=classes[duels.leader(s)], current=path(s);
    return bar("Режимы")+'<div class="nb-portraits">'+classes.map((r,i)=>{
      const p=s.paths[i];
      const paused=i===s.active?s.battle:p.paused;
      return action("role-"+i,likeness(r.hero)+'<span><b>'+roleName(i)+'</b><small>'+r.title+
        '</small></span>'+(paused?'<em>Ход '+paused.turn+'</em>':p.cleared?'<em>'+p.cleared+' / '+chapters.length+'</em>':""),
        "nb-hero"+(i===s.active?" nb-current":""));
    }).join("")+'</div><div class="nb-about">'+(s.active!==duels.leader(s)?'<p>История · '+roleName(s.active)+'</p>':"")+'<h2>'+roleName(duels.leader(s))+" · "+ic("heart")+role.hp+'</h2>'+motive(role.hero)+'<p class="hero-style">'+role.style+' · '+
      action("info","Подробнее","nb-link")+'</p></div>'+
      '<div class="nb-actions">'+gold("enter",s.battle?"Продолжить дуэль":current.cleared===chapters.length?"К главам":current.cleared?"Продолжить":"Начать историю")+
      (s.battle || beginner(s)?"":action("edit",ic("deck")+" Колода · "+total(deck(s))))+'</div>'+
      '<div class="nb-meta">Общая коллекция · '+(s.owned.length+18)+' / '+cards.length+' · '+action("archive","Финалы "+s.paths.reduce((n,p)=>n+p.endings.length,0),"nb-link")+'</div>';
  }
  function archive(s) {
    const list=s.paths.map((p,i)=>p.endings.map(code=>{
      const e=bookStory.ending([...code].map(Number));
      return '<h3>'+roleName(i)+" · "+e.name+'</h3><p>'+e.text+W.coda(p,code)+'</p>';
    }).join("")).join("");
    showModal("Прочитанные финалы",list||"<p>У каждого тома свой финал. Каждые восемь глав открывается новый финал. Судьба семьи зависит от ваших решений. Для каждого класса сохраняется свой путь.</p>");
  }
  function classInfo(s,b) {
    const r=classes[duels.leader(s)];
    const e=b && duels.skill(b);
    showModal(roleName(duels.leader(s)),'<div class="duel-profile">'+likeness(r.hero)+'<div><h3>'+r.title+'</h3>'+
      (b?ic("heart")+b.hp+" / "+duels.maxHp(b)+"　"+ic("shield")+b.block+"　Дух "+b.spirit:ic("heart")+r.hp)+
      '<p>'+r.trait+'</p></div></div><div class="skill-page"><h3>'+ic("will")+r.skill+' · раз за дуэль</h3><p>'+r.tip+'</p>'+
      (b?(b.used?"<p>Умение уже использовано.</p>":!e?"<p>Сначала сыграйте карту.</p>":
        '<p>Сейчас · '+effect(e)+'</p>'+gold("cast","Применить")):
        '<h3>Карты класса</h3><div class="nb-rewards">'+r.deck.slice(-3).map(i=>face(i)).join("")+'</div>')+
      '</div><p>'+action("patterns","Все комбинации")+'</p>',true);
  }
  function patterns(d) {
    const rows=duels.patterns.map(([name,bonus],k)=>{
      const examples=[];
      let best=null,price=Infinity;
      for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
        if(duels.pattern(a,b,c)!==k)continue;
        examples.push([a,b,c].map(suit).join(" → "));
        const pool=d.slice().sort((i,j)=>cards[i].cost-cards[j].cost);
        const ids=[];
        for(const m of [a,b,c]) {
          const index=pool.findIndex(i=>cards[i].suit===m);
          if(index<0)break;
          ids.push(pool.splice(index,1)[0]);
        }
        const cost=ids.reduce((sum,id)=>sum+cards[id].cost,0);
        if(ids.length===3 && cost<price){best=ids;price=cost;}
      }
      return '<section class="spell-recipe"><h3>'+name+' · '+effect(bonus)+'</h3>'+
        (best?'<div class="recipe-cards">'+best.map(i=>'<div class="nb-s'+cards[i].suit+'">'+picture(i)+
          '<span>'+ic("mana")+cards[i].cost+' '+cards[i].name+'</span></div>').join("")+'</div>':"<p>В колоде не хватает карт нужной масти.</p>")+
        '<p>'+(best?ic("mana")+price+" · ":"")+examples.join("　/　")+'</p></section>';
    });
    showModal("Три карты","<p>Первые три карты каждого хода складываются в заклинание. Указаны примеры из вашей колоды. Для дорогих троек пригодится возврат маны.</p>"+rows.join(""));
    dialog.querySelector(".folio").scrollTop=0;
  }
  function saveBook() {
    commitLibrary();
    saveNative();
  }
  function effect(e) {
    return [
      e.hit && e.hit+" урона", e.block && "щит "+e.block, e.heal && "+"+e.heal+" ОЗ",
      e.spirit && "+"+e.spirit+" к духу",e.draw && "добор "+e.draw,e.mana && "+"+e.mana+" маны",
      e.burn && "ожог "+e.burn,e.chill && "холод "+e.chill,e.scorch && "ожог ×"+e.scorch,
      e.riposte && "удар щитом",e.echo && "урон за дух ×2",e.grave && "урон за сброс"+(e.grave>1?" ×"+e.grave:""),e.flame && "Огонь +4 до конца хода",
    ].filter(Boolean).join(" · ") || "без эффекта";
  }
  function symbols(e) {
    const icons={hit:"sword",block:"shield",heal:"heart",mana:"mana",draw:"deck",burn:"will",chill:"ice"};
    return Object.entries(e).map(([k,v])=>{
      if(icons[k])return ic(icons[k])+v;
      if(k==="grave")return ic("sword")+"×"+ic("grave")+(v>1?"×"+v:"");
      if(k==="riposte")return ic("sword")+"×"+ic("shield");
      if(k==="scorch")return ic("will")+"×"+v;
      if(k==="echo")return "дух ×"+v;
      return "дух +"+v;
    }).join(" ");
  }
  function face(id,lit=false,triple=null,b=null) {
    const c=cards[id],unit=b?duels.creature(b,id):c.kind==="unit";
    const m=b?b.war?.memory[id]:state().atlas.memory[id];
    const tag=!unit?W.kinds[c.kind]:cards[id].legend?"Легенда":m?.wins===10?W.veteran(id):summonOf(id)[0];
    return '<span class="nb-card nb-s'+c.suit+(lit?' nb-lit':'')+(triple?' nb-third':'')+(cards[id].legend?' nb-legend':'')+'">'+panelFrame+picture(id)+
      (c.rare?'<span class="rarity">'+(cards[id].legend?'★':c.rare==="Редкая"?'◆':'✦')+'</span>':"")+
      '<span class="price nb-price">'+ic("mana")+'<strong>'+duels.price(b,id)+'</strong></span>'+suit(c.suit)+(unit?stats(duels.summon(id,b,m)):'')+
      '<b style="--letters:'+c.name.length+';--word:'+Math.max(...c.name.split(" ").map(x=>x.length))+'">'+c.name+'</b><span aria-label="'+effect(c.base)+'">'+symbols(c.base)+'</span><span class="nb-bonus">'+
      (lit?'✦ Связка':'После <strong class="nb-s'+c.after+' nb-suit">'+["огня","леса","тени"][c.after]+'</strong>')+
      '<br><span aria-label="'+effect(c.bonus)+'">+ '+symbols(c.bonus)+'</span></span><small>'+(m?.ghost?'☾ ':m?.wins===10?'★ ':'')+tag+'</small></span>';
  }
  function rules(tab=0) {
    const row=(icon,title,text)=>'<div class="rule-row"><span class="rule-emblem">'+icon+'</span><div><b>'+title+'</b><p>'+text+'</p></div></div>';
    const pages=[
      ["Главное",
        row(ic("heart"),"Цель","Снизьте ОЗ врага до нуля.")+
        row(ic("sword"),"Существа","Перетащите карту в нижний ряд. В конце хода существа бьют того, кто стоит напротив. Если там пусто, бьют героя.")+
        row(ic("mana"),"Мана","Сначала 3, потом до 5 за ход. Цена указана в углу карты. Раз в ход карту можно бесплатно заменить.")+
        row(ic("fight"),"Прогноз","Рядом с врагом видно, сколько ОЗ потеряете вы и сколько он.")],
      ["Связки",
        row("✦","Две карты","Карта получает бонус после карты нужной масти. Готовый бонус светится ✦.")+
        row(ic("deck"),"Три карты","Первые три карты хода дают ещё и заклинание. Нажмите на масти над рукой, чтобы увидеть все.")+
        row(ic("star"),"Умение","Бесплатно, раз за дуэль. Кнопка рядом с портретом героя.")],
      ["Защита",
        row(ic("shield"),"Щит","Действует один ход. Холод тоже ослабляет ближайший удар.")+
        row(ic("heart"),"Прикрытие","Нажмите на существо без противника напротив. Оно пропустит атаку и примет удар за героя.")+
        row(ic("will"),"Условие врага","Выполните его под портретом, и враг потеряет прибавку. Каждые три хода его удар растёт на 2.")],
      ["Тонкости",
        row(ic("swap"),"Замена бойца","Новый боец на занятом месте получает половину ОЗ прежнего и атаку не ниже его +1. Предел 6 / 9.")+
        row(ic("mana"),"Цена темпа","Четвёртая и следующие карты за ход дороже на 1. С 5-й главы три карты за 1 ману дают врагу 4 щита и +1 к удару.")+
        row(ic("will"),"Дух и ожог","Бьют врага в конце каждого хода. Ожог слабеет на 1.")+
        row(ic("book"),"Колода","12 карт, до двух копий, легенда одна. ◆ редкая, ★ легенда. Повторная победа приносит оставшиеся награды.")]
    ];
    const current=Math.max(0,Math.min(pages.length-1,Number(tab)||0));
    const tabs='<div class="nb-tabs rules-tabs">'+pages.map(([name],i)=>
      action("rules-"+i,name,"nb-link"+(i===current?" nb-on":""))).join("")+'</div>';
    showModal("Книга имён",'<div class="rules-book">'+tabs+'<div class="rules-ornament" aria-hidden="true">◆</div><div class="rules-list">'+pages[current][1]+'</div></div>');
  }
  function bar(label) {
    return '<div class="nb-bar">'+action("back","‹ "+label,"nb-back")+
      '<b>Книга имён</b>'+action("rules",ic("book"),"round",false,"Правила дуэли")+'</div>';
  }
  function scene(c,tag,title,text) {
    return '<article class="nb-scene"><div>'+painting(c.art,c.title)+'</div><div class="nb-prose"><small>'+
      tag+'</small><h2>'+title+'</h2><p>'+text+'</p></div></article>';
  }
  function route(s,vol=Math.floor(chapter/8)){
    const p=path(s),a=s.atlas;
    const points=[[10,71],[21,47],[35,54],[41,26],[56,36],[62,63],[77,50],[89,25]];
    const map='<div class="journey-map">'+painting([["world",2],["world",5],["lands",3],["lands",1],["realms",5]][vol],"Путь по главам")+
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+points.map(p=>p.join(",")).join(" ")+'"/></svg>'+
      points.map(([x,y],j)=>{
        const n=vol*8+j;
        return '<span style="left:'+x+'%;top:'+y+'%">'+action("chapter-"+n,(n<p.cleared?"✓":"")+(n+1),
          "nb-node"+(chapter===n?" nb-on":""),n>p.cleared,chapters[n].title)+'</span>';
      }).join("")+'</div>';
    showModal("Карта путешествия",'<div class="nb-tabs volumes">'+A.volumes.map((name,v)=>action("map-"+v,name,
      "nb-link"+(v===vol?" nb-on":""),p.cleared<v*8)).join("")+'</div>'+map+
      '<div class="nb-actions">'+action("market","Лавка · чернила "+a.ink)+action("training","Таланты")+action("memory","Живые карты")+'</div>'+
      '<h3>Тайные встречи</h3><div class="journey-list">'+W.missions.map((q,i)=>{
        const stage=a.quests[i];
        return action("quest-"+i,painting(q.art,q.title)+'<span><b>'+q.title+'</b><br>'+
          (stage===2?"✓ "+q.boss:stage===1?"Вызов · "+q.boss:s.cleared<q.gate?"С главы "+q.gate:q.task)+'</span>',"nb-button");
      }).join("")+"</div>",true);
  }
  function quest(s,i){
    const q=W.missions[i],stage=s.atlas.quests[i];
    const paused=s.paths.findIndex(p=>p.paused?.side===i);
    const ready=path(s).cleared>=q.gate && deck(s).length===size;
    showModal(q.title,'<div class="journey-scene">'+painting(q.art,q.title)+'</div><p>'+q.text+'</p>'+
      (stage?"<p>"+q.reveal+"</p>":"<h3>Задание · с главы "+q.gate+"</h3><p>"+q.task+"</p>")+
      [0,1].map(j=>{const id=78+i*2+j;return '<h3>'+(stage>j?"✓ ":"")+(j?"За победу над боссом":"За задание")+' · '+cards[id].name+'</h3><p>'+cards[id].text+'</p>';}).join("")+
      (stage===2?'<p>'+q.ending+'</p>':stage===1?'<h3>'+q.boss+'</h3><p>'+q.rule+'</p>'+
        (paused>=0?"<p>Дуэль отложена. Продолжите путь «"+roleName(paused)+"».</p>":ready?gold("side-"+i,"Вызвать на дуэль"):"<p>Пройдите главу "+q.gate+" на этом пути и соберите колоду из 12 карт.</p>"):"")+
      '<p>'+action("map","К карте","nb-link")+"</p>");
  }
  function market(s){
    const stock=cards.map((_,i)=>i).filter(i=>i>=12 && i<78 && duels.owner(i)==null && duels.awardChapter(i)<s.cleared && !s.owned.includes(i));
    showModal("Лавка переплётчика",'<p>Чернила · '+s.atlas.ink+'</p><p>Первая победа в главе приносит две капли чернил, повторная — одну. За три капли можно купить обе копии карты.</p>'+
      action("map","К карте","nb-link")+'<div class="nb-grid">'+stock.map(id=>'<div class="nb-item">'+face(id)+
        action("buy-"+id,"Купить · 3","nb-button",s.atlas.ink<3)+'</div>').join("")+'</div>'+(stock.length?"":"<p>Новые товары появятся после победы в следующей главе.</p>"),true);
  }
  function training(s){
    const h=s.atlas.heroes[duels.leader(s)];
    showModal(roleName(duels.leader(s))+" · победы "+h.xp,'<p>Выберите одну специализацию в каждой паре. До боя выбор можно менять. Прогресс хранится у героя.</p>'+
      W.talents.map(([level,...options],j)=>'<h3>'+["Начало пути","Ремесло","Мастерство"][j]+' · от '+level+' побед</h3>'+
        '<div class="nb-choices">'+options.map(([title,text],i)=>action("learn-"+(2*j+i),'<span><b>'+(h.perks[j]===i?"✓ ":"")+title+'</b><br>'+text+'</span>',"nb-button"+(h.perks[j]===i?" nb-on":""),h.xp<level)).join("")+'</div>').join("")+'<p>'+action("map","К карте","nb-link")+"</p>",true);
  }
  function memoryLine(m,id){
    if(!m)return "";
    return (m.ghost?"Тень · вернётся с 1 ОЗ после гибели. ":"")+(m.wins===10?"Ветеран "+W.veteran(id)+" · +1 атака, +1 ОЗ":m.wins+" / 10 побед"+(m.wins>=3?" · +1 ОЗ":""));
  }
  function memories(s){
    const a=s.atlas;
    showModal("Живые карты","<p>Выжившие после победы запоминают её. После трёх побед карта получает +1 ОЗ, после десяти — имя и +1 к атаке. Если ни одна копия павшего бойца не уцелела, он вернётся тенью. Тень переживёт один смертельный удар. Для бойцов за 1 ману бонусы выживших действуют только при первом призыве за ход. В колоде нажмите на карту ветерана, чтобы выбрать его дар.</p>"+
      action("map","К карте","nb-link")+'<div class="journey-list">'+Object.entries(a.memory).sort((a,b)=>b[1].wins-a[1].wins).map(([id,m])=>
        '<div>'+art(summonOf(+id)[1])+'<span><b>'+cards[id].name+'</b><br>'+memoryLine(m,+id)+'</span></div>').join("")+
      '</div><h3>Голоса в переплёте</h3>'+(a.voices.map(id=>'<p>'+cards[id].name+' · «'+cards[id].voice+'»</p>').join("")||"<p>Сыграйте легендарную карту. Последний открытый голос дополнит финал тома.</p>"));
  }
  function warInfo(b,c){
    const w=b.war,g=W.guilds[w.guild];
    const titles=foes.map(f=>f[0]).concat(W.moves(b).map(m=>m[0]));
    const chips=ids=>ids.length?'<div class="dossier-chips">'+ids.map(i=>action("ecard-"+i,titles[i],"dossier-chip"+(i<6?" is-unit":""),false,titles[i])).join("")+'</div>':'<p class="dossier-empty">Пусто</p>';
    const move=duels.intent(b);
    const pct=Math.max(0,Math.min(100,Math.round(b.enemy/Math.max(1,w.hp)*100)));
    const hand=w.hand.map(id=>action("ecard-"+id,(id<6?art(foes[id][1]):ic("sword"))+'<span><b>'+titles[id]+
      '</b><small>'+(id<6?W.enemySkills[id]:id===9?g[2]:"Приказ")+'</small></span>',"enemy-card",false,titles[id])).join("");
    const statuses=[
      ['Яд '+w.poison,w.poison>0],
      ['Ловушки '+w.traps,w.traps>0],
      ['Проклятия '+w.curse,w.curse>0],
      ['Артефакт: '+(w.relic?'есть':'нет'),w.relic]
    ].map(([label,on])=>'<span class="dossier-pill'+(on?' is-on':'')+'">'+label+'</span>').join("");
    const mods=[
      w.trial!=null?A.trials[w.trial][1]:"",
      w.school!=null?'<b>'+A.paths[w.school][0]+':</b> '+A.paths[w.school][2]:"",
      b.n>=4?'Три карты ценой 1 за ход дают врагу +1 к удару и +4 щита.':""
    ].filter(Boolean);
    showModal(c.foe,
      '<div class="war-dossier">'+
        '<div class="duel-profile opposing">'+(b.side!=null?picture(79+b.side*2):painting(c.art,c.title))+
          '<div><span class="dossier-tag">'+g[0]+'</span>'+
          '<div class="dossier-hp"><i style="width:'+pct+'%"></i><span>'+ic("heart")+' '+b.enemy+' / '+w.hp+(b.ward?'　'+ic("shield")+' '+b.ward:'')+'</span></div>'+
          '<p><b>'+g[1]+'.</b> '+g[2]+'</p></div></div>'+
        '<div class="skill-page dossier-intent"><small>Приказ на этот ход</small><h3>'+titles[w.order]+'</h3>'+
          '<div class="dossier-numbers"><span>'+ic("sword")+' '+move.hit+'</span>'+
          (move.ward?'<span>'+ic("shield")+' '+move.ward+'</span>':'')+
          (move.heal?'<span>'+ic("heart")+' +'+move.heal+'</span>':'')+'</div>'+
          (b.side!=null||W.bosses[b.n]?'<p>'+(b.side!=null?W.missions[b.side].rule:W.bosses[b.n])+'</p>':'')+'</div>'+
        '<div class="dossier-pills">'+statuses+'</div>'+
        '<section class="dossier-card"><h3>Рука врага <small class="dossier-sub">нажмите для подробностей</small></h3><div class="enemy-hand">'+(hand||'<p class="dossier-empty">Пусто</p>')+'</div></section>'+
        '<div class="dossier-split">'+
          '<section class="dossier-card"><h3>Колода · '+w.stock.length+'</h3>'+chips(w.stock)+'</section>'+
          '<section class="dossier-card"><h3>Сброс · '+w.spent.length+'</h3>'+chips(w.spent)+'</section>'+
        '</div>'+
        (mods.length?'<section class="dossier-card dossier-mods"><h3>Условия боя</h3>'+mods.map(m=>'<p>'+m+'</p>').join("")+'</section>':'')+
        (w.exile.length?'<section class="dossier-card"><h3>Вычеркнуты до конца боя</h3><div class="dossier-chips">'+w.exile.map(i=>'<span class="dossier-chip is-exile">'+cards[i].name+'</span>').join("")+'</div></section>':'')+
      '</div>');
  }
  function enemyCard(b,id){
    const w=b.war,g=W.guilds[w.guild],moves=W.moves(b);
    const isUnit=id<6,title=isUnit?foes[id]?.[0]:moves[id-6]?.[0];
    if(!title)return;
    const count=list=>list.filter(x=>x===id).length;
    const copies='<div class="dossier-pills">'+
      '<span class="dossier-pill'+(count(w.hand)?' is-on':'')+'">В руке: '+count(w.hand)+'</span>'+
      '<span class="dossier-pill'+(count(w.stock)?' is-on':'')+'">В колоде: '+count(w.stock)+'</span>'+
      '<span class="dossier-pill">В сбросе: '+count(w.spent)+'</span></div>';
    let body="";
    if(isUnit){
      const atk=1+Math.floor(Math.min(b.n,15)/7)+Number([0,5].includes(id));
      const hp=2+Math.floor(Math.min(b.n,15)/5)+Number(id===4)*2;
      body='<div class="duel-profile opposing">'+art(foes[id][1])+
        '<div><span class="dossier-tag">Боец врага</span>'+
        '<div class="dossier-numbers"><span>'+ic("sword")+' '+atk+'</span><span>'+ic("heart")+' '+hp+'</span></div>'+
        '<p>'+W.enemySkills[id]+'</p></div></div>';
    } else {
      const [,hit,ward=0,heal=0]=moves[id-6];
      const scale=[1.18,1.55,1.43,1.34,1.28,.91,1,.85,1.1,1.05,1.13,.94,1,.96,.93,.76][b.n]??.95;
      const totalHit=Math.round(hit*scale*W.might(b))+Math.floor((b.turn-1)/3)*2+w.poison;
      const totalWard=Math.ceil(ward*.75);
      body='<div class="skill-page dossier-intent"><small>'+(id===9?'Особый приказ · '+g[0]:'Приказ врага')+'</small><h3>'+title+'</h3>'+
        '<div class="dossier-numbers"><span>'+ic("sword")+' '+totalHit+'</span>'+
        (totalWard?'<span>'+ic("shield")+' '+totalWard+'</span>':'')+
        (heal?'<span>'+ic("heart")+' +'+heal+'</span>':'')+'</div>'+
        '<p>'+(id===9?g[1]+'. '+g[2]:'Выбирается из руки врага и действует в конце вашего хода.')+'</p></div>';
    }
    showModal(title,'<div class="war-dossier">'+body+copies+'<div class="nb-actions">'+action("enemy","‹ К врагу","nb-button")+'</div></div>');
  }
  function piles(b,discard) {
    const list=discard?b.discard:b.pile;
    const tabs='<div class="nb-choices">'+["Колода","Сброс"].map((label,i)=>action("piles-"+i,label+" · "+(i?b.discard:b.pile).length,"nb-button"+(i===discard?" nb-on":""))).join("")+'</div>';
    const ids=discard?list.slice().reverse():list.slice().sort((a,b)=>cards[a].cost-cards[b].cost||a-b);
    showModal("Ваши карты",tabs+(ids.length?'<div class="duel-piles">'+ids.map(id=>
      action((discard?"discard":"draw")+"-"+id,face(id),"nb-detail",false,cards[id].name)).join("")+'</div>':
      '<p>'+(discard?"В сбросе пока нет карт.":"Колода пуста.")+'</p>'),true);
  }
  function inspectCard(b,i,pile=null){
    const live=pile==null,id=live?b.hand[i]:i,c=cards[id],cost=duels.price(live?b:null,id),poor=cost>b.mana;
    const unit=duels.creature(b,id)?duels.summon(id,live?b:null,b.war?.memory[id]):null,lane=duels.placement(b,id);
    const combo=live && b.last===c.after,triple=live && duels.triple(b,id);
    const rules='<b>'+effect(c.base)+'</b><span'+(combo?' class="linked"':'')+'>'+
      (combo?'✦ Связка':'После «'+suits[c.after]+'»')+' · '+effect(c.bonus)+'</span>'+
      (b.war && c.kind!=="spell"?'<span>'+c.text+'</span>':'');
    const card=largeCard("hand-preview nb-s"+c.suit+(c.legend?" nb-legend":""),picture(id),c.name,rules,
      c.legend?"Легенда":unit?identity(b,unit,false)[0]:W.kinds[c.kind],unit,
      '<span class="price nb-price">'+ic("mana")+'<strong>'+cost+'</strong></span>'+suit(c.suit));
    const play=poor?"Мало маны":unit?(b.field.ours[lane]?"Заменить бойца ":"Выставить ")+positions[lane]:"Применить";
    const memory=unit && memoryLine(b.war?.memory[id],id);
    const next=(live?'<div class="hand-power">'+(triple?triple[0]:"Сейчас")+' · '+effect(duels.power(b,id))+'</div>'+
      (poor?"":'<div class="hand-outcome">'+forecast(b,duels.preview(b,id),lane)+'</div>')+
      '<div class="hand-actions">'+gold("use-"+i,play,poor)+
      (unit?action("aim-"+i,"Выбрать место","nb-button",poor):"")+
      action("exchange-"+i,"Замена","nb-button",b.swapped)+'</div>':action("piles-"+pile,pile?"К сбросу":"К колоде"))+
      (memory?'<small>'+memory+'</small>':"");
    showCard((live?"В руке":pile?"В сбросе":"В колоде")+(c.rare?" · "+c.rare:""),card,next);
  }
  // Systems appear one at a time. Progress on any path keeps them open.
  const unlocks=[
    ["market",1,"Лавка","покупайте за чернила карты, от которых отказались."],
    ["map",2,"Карта пути","ищите тайные встречи и легенды."],
    ["camp",3,"У костра","личные задания героя и разговоры со спутниками."],
    ["schools",4,"Школы колод и альбом","две ключевые карты в колоде дают ей особое правило. Кнопки на экране колоды."]
  ];
  const opened=(s,key)=>s.cleared>=unlocks.find(u=>u[0]===key)[1];
  // Before the first victory the chapter holds only the story, the choice and the duel.
  const beginner=s=>!s.cleared && deck(s).length===size;
  const lessons=[
    "Ставьте существ напротив врага, чтобы остановить его. На пустой линии они бьют героя.",
    "Следите за мастями. Если карта светится ✦, она сработает с бонусом. Условие под портретом врага снимает его прибавку.",
    "Сыграйте три карты за ход. Вместе они дают ещё одно заклинание.",
    "Нажмите на существо без противника напротив и выберите «Прикрыть героя». Оно примет удар на себя.",
    "Три карты за 1 ману в один ход усиливают врага. Берите в колоду и дорогие карты."
  ];
  function levelMenu(s) {
    showModal("Сложность","<p>Действует со следующей дуэли, меняется в любой момент между боями. Награды одинаковы. Испытания после финала всегда идут на «Тактике».</p>"+
      '<div class="nb-choices nb-levels">'+W.levels.map(([name,,,,text],i)=>action("level-"+i,"<span><b>"+(s.difficulty===i?"✓ ":"")+name+"</b><br>"+text+"</span>",
        "nb-button"+(s.difficulty===i?" nb-on":""))).join("")+"</div>");
  }
  const levelLink=s=>action("level","Сложность · "+W.levels[s.difficulty][0]+" ▾","nb-button nb-level");
  function story(s) {
    const p=path(s), c=W.page(s,chapter), n=chapter+1, d=deck(s), left=rewards(s,chapter).length;
    const branch=p.choices[Math.floor(chapter/2)], final=chapter%8===7 && p.cleared>chapter;
    const choice=c.choice?'<div class="nb-choices">'+c.choice.map((t,i)=>
      action("choose-"+i,(branch===i?"✓ ":"")+t,"nb-button"+(branch===i?" nb-on":""),chapter<p.cleared)).join("")+'</div>':"";
    const volume=Math.floor(chapter/8);
    const h=s.atlas.heroes[duels.leader(s)];
    const perk=W.talents.some(([gate],i)=>h.xp>=gate && h.perks[i]===null);
    const lesson=chapter===s.cleared && lessons[chapter];
    return bar("Классы")+'<div class="route-tools">'+(opened(s,"map")?action("map",ic("star")+" Карта пути"+(s.atlas.quests.includes(1)?" ✦":""),"nb-button"):"")+
      (s.atlas.heroes.some(x=>x.xp>=W.talents[0][0])?action("training","Таланты"+(perk?" ✦":""),"nb-button"):"")+
      (opened(s,"market")?action("market","Лавка · "+s.atlas.ink,"nb-button"):"")+(opened(s,"camp")?action("camp","У костра"):"")+(p.cleared===chapters.length?action("trials","Испытания"):"")+'</div><div class="nb-tabs volumes">'+(beginner(s)?[]:A.volumes).map((t,i)=>
      action("chapter-"+Math.min(8*i+7,p.cleared),t,"nb-link"+(volume===i?" nb-on":""),p.cleared<8*i)).join("")+'</div>'+
      '<div class="nb-path" aria-label="Главы">'+chapters.map((item,i)=>Math.floor(i/8)!==volume?"":
      action("chapter-"+i,(i<p.cleared?"✓ ":"")+(i+1),"nb-node"+(chapter===i?" nb-on":""),i>p.cleared,
        "Глава "+(i+1)+(i>p.cleared?" · Закрыто":" · "+W.page(s,i).title))).join("")+'</div>'+
      scene(c,"Глава "+n+" из "+chapters.length+(p.cleared===chapters.length?" · Сюжет пройден":""),c.title,c.intro)+choice+
      (chapter>=16?'<p class="nb-tip">'+(branch==null?"<b>Развилка:</b> слева +5 щита и +2 щита картам · справа +1 мана и +2 урона картам":branch?"<b>Путь справа:</b> +1 мана · +2 урона наградам":"<b>Путь слева:</b> +5 щита · +2 щита наградам")+(p.debts?.length?" · <b>Долги:</b> +"+Math.min(9,3*p.debts.length)+" щита врагу":"")+'</p>':"")+
      (W.bosses[chapter]?'<p class="nb-tip"><b>Правило боя:</b> '+W.bosses[chapter]+'</p>':'')+
      (chapter>=16 && d.some(id=>cards[id].legend)?'<p class="nb-tip"><em>'+companionLine(d,chapter)+'</em></p>':"")+
      (lesson?'<p class="nb-tip"><b>Урок:</b> '+lesson+'</p>':"")+
      '<div class="nb-versus"><b>'+ic("fight")+" "+c.foe+" "+ic("heart")+W.vigor(s.difficulty,c.hp)+'</b><span>'+
      (left?"Новые карты · "+left+" из "+(chapter<16?3:1):"Все карты главы собраны")+'</span>'+(beginner(s) && s.difficulty===1?"":levelLink(s))+'</div>'+
      '<div class="nb-actions">'+(d.length===size?gold("fight",branch==null?"Выберите путь":chapter<p.cleared?"Реванш":"Начать дуэль",branch==null):"<b>Для дуэли нужно 12 карт</b>")+
      (beginner(s)?"":action("edit",ic("deck")+' <span>Колода · '+total(d)+'<small>Карты и связки</small></span>'))+'</div>'+
      '<div class="nb-meta">'+action("heroes",ic("swap")+" Сменить героя","nb-link")+action("info",roleName(duels.leader(s))+" · "+classes[duels.leader(s)].skill,"nb-link")+
      (chapter<p.cleared?action("ending",final?"Прочитать финал":"Чем закончилась глава","nb-link"):"")+
      (final && chapter===chapters.length-1?action("rewind","Другой путь","nb-link"):"")+'</div>';
  }
  function companionLine(d,n){
    const voices=d.filter(id=>cards[id].legend),id=voices[n%voices.length];
    const words=[
      ["Я держу мост. Уводи детей.","Под снегом у моста ещё одна арка.","Мост кончается здесь. Дальше вплавь."],
      ["На дне реки весь мой двор.","В моих рёбрах зимуют пчёлы.","Я тоже хочу сойти на берег."],
      ["Вода не размывает почтовые печати.","Письмо от отца. Боишься открыть?","Я досчитал до сорока одного."],
      ["Помню эту воду. Здесь меня погасили.","Протяни ладони, я их согрею.","Огонь на маяке пахнет маминой кухней."],
      ["За стеной кто-то плачет.","У мальчика уже есть тень. Видишь?","Я нарисую нам дверь в борту."],
      ["Я строил эту плотину. Прости.","Покажи мне, где привит ствол.","Корабль ещё держится. Люди устали."]
    ];
    return cards[id].name+" · «"+(words[id-78]?.[Math.floor((n-16)/8)]??cards[id].voice)+"»";
  }
  function techniques(s){
    const hero=s.atlas.acts.schools[duels.leader(s)];
    showModal("Школы колод","<p>Для школы нужны обе ключевые карты. Выберите одну школу или соберите готовую колоду из шести пар. Замена колоды не меняет коллекцию.</p>"+
      action("school-9","Играть без школы","nb-link")+
      A.paths.map(([name,ids,rule],i)=>{
        const keys=ids.slice(0,2),ready=keys.every(id=>deck(s).includes(id));
        const locked=ids.filter(id=>!duels.available(s,id));
        const names=ids.map(id=>cards[id].name+(!duels.available(s,id)?" (гл. "+(duels.awardChapter(id)+1)+")":""));
        return '<h3>'+(i===hero?(ready?"✦ ":"◇ "):"")+name+'</h3><p>'+rule+'</p><p><b>'+names.slice(0,2).join(" + ")+'</b> · '+names.slice(2).join(" · ")+'</p>'+
          action("school-"+i,i===hero&&ready?"Активна":ready?"Выбрать школу":"Нужны ключевые карты","nb-button",!ready || i===hero)+
          (locked.length?"":" "+action("recipe-"+i,"Собрать 12 карт"));
      }).join(""),true);
  }
  function album(s){
    const a=s.atlas.acts;
    showModal("Альбом переплётчика","<p>Завершите серию и откройте вторые иллюстрации для её карт. Выбор рисунка доступен в описании карты. Победа во всех трёх боях испытания открывает новый облик двух легенд.</p>"+
      A.sets.map(([name,lo,hi],i)=>{
        const done=A.complete(s,A.sets[i]);
        return '<h3>'+name+' · '+s.owned.filter(id=>id>=lo && id<hi).length+'/'+(hi-lo)+'</h3>'+
          (done?"<p>✦ Открыты новые иллюстрации</p>":"")+
          '<div class="nb-stamps">'+Array.from({length:hi-lo},(_,j)=>action("combos-"+(lo+j),picture(lo+j),"stamp"+(s.owned.includes(lo+j)?"":" dim"),false,cards[lo+j].name)).join("")+'</div>';
      }).join("")+'<h3>Тайники</h3>'+A.hidden.map(([name,,,task],i)=>s.owned.includes(108+i)?
        "<p>★ "+name+" · "+task+"</p>":"<p>◇ "+["Масти уцелевших бойцов","Жар на поле","На волосок от гибели"][i]+"</p>").join(""),true);
  }
  function alternate(s,id){
    if(id<12)return s.atlas.acts.mastery[duels.leader(s)]===3;
    if(id>=78 && id<84)return s.atlas.acts.records[Math.floor((id-78)/2)]===3;
    return A.sets.some(set=>id>=set[1] && id<set[2] && A.complete(s,set));
  }
  function journal(s,id){
    const m=s.atlas.memory[id],a=s.atlas.acts,found=a.origins[id],c=cards[id];
    const where=id<12?"Из первой колоды":duels.owner(id)!=null?"Дар класса":found===0?"Из лавки переплётчика":
      found?"Получена в главе "+found:duels.available(s,id)?"Из старой коллекции":"Ещё не получена";
    const mark=id>=84 && id<108?path(s).choices[Math.floor((id-68)/2)]:null;
    return (mark!=null?"<p>Решение этого пути · "+(mark?"+2 урона":"+2 щита")+"</p>":"")+
      "<h3>История карты</h3><p>"+(c.voice?"«"+c.voice+"»":A.lore[id])+"</p><p>"+where+
      (m?.fall?" · Шрам из главы "+m.fall:"")+(m?.first?" · Первая победа в главе "+m.first:"")+"</p>"+
      (alternate(s,id)?action("skin-"+id,a.skins.includes(id)?"Вернуть первый рисунок":"Сменить рисунок"):"")+
      (m?.wins===10?"<h3>Судьба ветерана</h3><p>Один раз за бой при первом призыве.</p>"+
        action("evolve-"+(id*2),"✓ ".repeat(Number(m.gift===0))+"Страж · 4 щита")+" "+
        action("evolve-"+(id*2+1),"✓ ".repeat(Number(m.gift===1))+"Вестник · добор карты"):"");
  }
  function companions(s){
    const a=s.atlas.acts,p=path(s),r=duels.leader(s),level=a.mastery[r],line=A.lines[r];
    const goal=["Сохраните 6 щита к победе","Соберите 3 духа","Используйте умение и соберите тройку","Потеряйте бойца","Доведите ожог до 4","Соберите две тройки"][r];
    showModal("У костра","<h3>"+roleName(r)+" · "+line[0]+"</h3><p>"+line.slice(1,Math.max(1,level)+1).join("</p><p>")+"</p><p>"+
      ["Выиграйте бой этим героем.",goal+" и выиграйте бой.","Победите в главе с номером, кратным четырём.","✦ Открыты вторые рисунки стартовых карт."][level]+"</p>"+
      (p.cleared>=16?"<h3>Лина</h3><p>"+(p.debts?.length?"«Я прикрыла твой отход. Когда вернёмся за остальными?» Долги в главах "+p.debts.map(n=>n+1).join(", "):p.choices[11]===1?"«Корона до сих пор оставляет след на лбу. Помнишь?»":"«Где бы ты ни был, оставь для меня место у огня».")+"</p>":"")+
      (s.atlas.voices.map(id=>"<h3>"+cards[id].name+"</h3><p>«"+cards[id].voice+"»</p>").join(""))+
      (p.cleared>=16?"<p>Кому доверить следующую дуэль? Спутник помогает в начале боя.</p>"+
        action("friend-0",(p.friend===0?"✓ ":"")+"Лина · 3 щита")+" "+action("friend-1",(p.friend===1?"✓ ":"")+"Ян · 1 дух"):""),true);
  }
  function challenges(s){
    showModal("После последней сдачи","<p>Три маршрута по три боя с особыми правилами. Поражение сохраняет пройденные этапы. Пройдите маршрут ради новых рисунков легенд.</p>"+
      A.trials.map(([title,text,stages],i)=>{
        const count=s.atlas.acts.records[i],n=stages[Math.min(count,2)];
        return "<h3>"+title+" · "+count+"/3</h3><p>"+text+"</p><p>"+cards[78+i*2].name+" и "+cards[79+i*2].name+"</p>"+
          action("trial-"+i,count===3?"Реванш":W.page(s,n).foe,"nb-button",deck(s).length!==size);
      }).join(""),true);
  }
  function collection(s) {
    const d=deck(s);
    const tabs=["Доступны","В колоде","Все "+cards.length];
    const ids=cards.map((_,i)=>i).filter(i=>byKind(i,kind) && (filter===2 || (filter===1?d.includes(i):duels.available(s,i))))
      .sort((a,b)=>Number(duels.owner(b)===duels.leader(s))-Number(duels.owner(a)===duels.leader(s)));
    return bar(picking?"Классы":"К главе")+'<div class="nb-toolbar"><div class="nb-tabs nb-tools">'+action("patterns","Тройки ✦")+
      (opened(s,"schools") || s.atlas.acts.schools.some(i=>i!=null)?
        action("schools",A.school(s)!=null?A.paths[A.school(s)][0]:"Школы колод")+action("album","Альбом"):"")+action("reset","Сброс","nb-link",false,"Вернуть стартовую колоду")+
      '</div><div class="nb-line"><b>'+roleName(duels.leader(s))+' · '+total(d)+'</b>'+suits.map((_,i)=>suit(i)+" "+d.filter(id=>cards[id].suit===i).length).join(" · ")+" · Существа "+d.filter(id=>byKind(id,1)).length+
      '</div><div class="nb-tabs">'+tabs.map((t,i)=>action("filter-"+i,t,"nb-link"+(filter===i?" nb-on":""))).join("")+action("kinds",categories[kind]+" ▾","nb-button")+'</div></div>'+
      (s.atlas.acts.schools[duels.leader(s)]!=null && A.school(s)==null?"<p>Школа неактивна. Верните ключевые карты.</p>":"")+
      (ids.length?"":'<p>Таких карт здесь пока нет. '+action("kind-0","Все типы","nb-link")+'</p>')+
      '<p class="nb-tip">'+(d.length===size?"Нажмите + для замены.":"Добавьте карты до 12. Легенду можно взять один раз.")+" Нажмите на карту, чтобы увидеть связки.</p>"+
      '<div class="nb-grid">'+ids.map(id=>{
        const copies=count(d,id), own=duels.available(s,id), name=cards[id].name, owner=duels.owner(id);
        if(id>=108 && !own)return '<div class="nb-item nb-locked">'+back+'<b>Тайник · см. альбом</b></div>';
        return '<div class="nb-item'+(own?"":" nb-locked")+'">'+action("combos-"+id,face(id),"nb-detail")+
          (own?'<div>'+action("remove-"+id,"−","nb-button",!copies,"Убрать · "+name)+
            '<b>'+(owner!=null?"✦ ":"")+'× '+copies+'</b>'+action("add-"+id,"+","nb-button",copies===W.cap(id),"Добавить · "+name)+'</div>':
            '<b>'+(cards[id].legend?W.missions[Math.floor((id-78)/2)].title:owner!=null?roleName(owner):"Глава "+(1+duels.awardChapter(id)))+'</b>')+'</div>';
      }).join("")+'</div>';
  }
  function combos(d,id) {
    const c=cards[id];
    const others=d.slice();
    if(others.includes(id))others.splice(others.indexOf(id),1);
    const matches=test=>[...new Set(others)].filter(i=>test(cards[i])).map(i=>
      action("combos-"+i,picture(i)+"<span>"+cards[i].name+" · "+suit(cards[i].suit)+
        "<br>"+ic("mana")+ (cards[i].cost+c.cost)+" за пару</span>")).join("");
    const before=matches(other=>other.suit===c.after);
    const after=matches(other=>other.after===c.suit);
    showModal(c.name,'<div class="enlarge">'+picture(id)+'</div><p>'+suit(c.suit)+" · "+ic("mana")+c.cost+
      " · "+effect(c.base)+". В колоде × "+count(d,id)+".</p>"+
      "<h3>"+(c.rare?c.rare+" · ":"")+W.kinds[c.kind]+"</h3><p>"+c.text+"</p>"+
      (c.kind==="unit"?"<p>Призыв · "+summonOf(id)[0]+" "+statsText(id)+"</p><p>"+memoryLine(state().atlas.memory[id],id)+"</p>":"")+
      journal(state(),id)+"<h3>Сначала сыграйте карту масти «"+suits[c.after]+"»</h3><p>Бонус для «"+c.name+"» — "+effect(c.bonus)+".</p>"+
      '<div class="nb-replace">'+(before||"В колоде нет подходящих карт.")+"</div>"+
      '<h3>Чем продолжить связку</h3><div class="nb-replace">'+(after||"Добавьте карты с бонусом от масти «"+suits[c.suit]+"».")+"</div>");
    dialog.querySelector(".folio").scrollTop=0;
  }
  function swapMenu(s,id) {
    const d=deck(s);
    showModal("Добавить «"+cards[id].name+"»","<p>Какую карту заменить?</p><div class='nb-replace'>"+
      [...new Set(d)].filter(i=>i!==id).map(i=>action("replace-"+i,picture(i)+
        '<span>'+cards[i].name+' × '+count(d,i)+'<br>'+suit(cards[i].suit)+" · "+effect(cards[i].base)+'</span>')).join("")+'</div>');
    dialog.dataset.incoming=id;
  }
  function victoryNotes(s,b){
    if(!b.war)return "";
    const earned=b.side!=null?3:b.n>=path(s).cleared?2:1;
    const notes=["Чернила +"+earned+" · Победы героя +1"];
    if(b.side==null && b.n===s.cleared)for(const [,gate,name,text] of unlocks)if(gate===b.n+1)notes.push("<b>Открыто · "+name+":</b> "+text);
    if(b.side!=null)notes.push("★ "+cards[79+2*b.side].name);
    if(W.talents.some(([level])=>level===s.atlas.heroes[b.role].xp+1))notes.push("Доступен новый талант");
    for(const id of new Set(b.field.ours.filter(Boolean).map(u=>u.id))){
      const wins=s.atlas.memory[id]?.wins;
      if(wins===2)notes.push(cards[id].name+" · +1 ОЗ");
      if(wins===9)notes.push(cards[id].name+" · ветеран "+W.veteran(id)+" · +1 к атаке");
    }
    return '<p class="nb-tip">'+notes.join("<br>")+"</p>";
  }
  function result(s,b,c) {
    if(!b.enemy) {
      const offer=b.side!=null?[]:rewards(s,b.n);
      return bar("Меню")+scene(c,"Победа · ход "+b.turn,c.coda?.name??c.title,c.ending)+victoryNotes(s,b)+
        (offer.length?'<h3>Выберите карту в коллекцию</h3><div class="nb-rewards">'+
          offer.map(id=>action("take-"+id,face(id)+"<b>Забрать × 2</b>","nb-prize")).join("")+'</div>':
          '<div class="nb-actions">'+gold("take",b.war?.trial!=null?"К испытаниям":"К главам")+'</div>');
    }
    return bar("К главе")+scene(c,"Поражение · ход "+b.turn,c.foe,
      "Ваша коллекция в сохранности. "+(b.enemy<=10?"До победы оставалось всего "+b.enemy+" ОЗ. Попробуйте собрать связку из двух ударов.":"Добавьте в колоду больше защиты или призовите духов в начале боя. Они бьют каждый ход."))+
      (b.n>=16 && b.n===path(s).cleared && b.n%8!==7?'<p>Лина предлагает вывести вас из боя. Карта останется у врага. Каждый долг даст врагам 3 щита в новых томах, до 9. Вернитесь за реваншем, чтобы снять долг.</p>'+action("pass","Принять помощь Лины"):"")+
      '<div class="nb-actions">'+gold("retry","Повторить")+action("edit","Изменить колоду")+'</div>'+
      (b.war?.trial==null?'<div class="nb-meta">'+levelLink(s)+'</div>':"");
  }
  function health(now,max,shield) {
    return '<div class="nb-health">'+ic("heart")+now+" / "+max+" "+ic("shield")+shield+
      '<span><span style="width:'+(now/max*100)+'%"></span></span></div>';
  }
  function openingHint(b) {
    for(const [j,id] of b.hand.entries()) {
      const next=b.hand.find((other,k)=>k!==j && cards[id].suit===cards[other].after &&
        cards[id].cost+cards[other].cost<=b.mana);
      if(next!=null)return "Связка · "+cards[id].name+" → "+cards[next].name+" · + "+effect(cards[next].bonus).replace(/^\+/,"");
    }
    return "Раз в ход можно бесплатно заменить карту.";
  }
  function crest(i) {
    return '<span class="seal-gem nb-s'+i+'">'+ic(["will","leaf","mask"][i])+'</span>';
  }
  function stats(u) {
    return '<span class="mark-atk">'+u.atk+'</span><span class="mark-hp">'+u.hp+'</span>';
  }
  function statsText(id){
    const unit=duels.summon(id,null,state().atlas.memory[id]);
    return ic("sword")+unit.atk+" "+ic("heart")+unit.hp;
  }
  // Use the stone, votives and altar pieces painted for the expedition.
  const materials={shrine:[1,1254,1254],offerings:[5,1774,887]};
  function votive(sheet,id,cls){
    const [x,y,w,h]=frames[sheet][id], [index,width,height]=materials[sheet];
    return '<i class="'+cls+' glyph sheet'+index+'" style="aspect-ratio:'+w+'/'+h+
      ';background-size:'+100*width/w+'% '+100*height/h+'%;background-position:'+100*x/(width-w)+'% '+100*y/(height-h)+'%"></i>';
  }
  function altar(b){
    const guild=b.war?.guild??0, relic=[12,4,0,9,13,2][guild];
    return '<div class="duel-altar">'+
      '<i class="glyph sheet4 altar-base"></i>'+
      '<div class="altar-bed"><i class="glyph sheet'+(guild%2?3:2)+' altar-paving"></i><i class="glyph sheet4 altar-dial"></i>'+
        '<i class="altar-light"></i>'+(b.hp<=duels.maxHp(b)/3?'<i class="glyph sheet2 fracture"></i>':"")+panelFrame+'</div>'+
      [0,1].map(i=>'<div class="altar-wing">'+votive("shrine",1,"brazier")+
        '<i class="firelight"></i><i class="sparks"></i>'+
        action("touch-"+i,votive("offerings",i,"offering"),"offering-button",false,i?"Коснуться чаши":"Коснуться свечей")+(i?votive("shrine",relic,"idol"):"")+'</div>').join("")+'</div>';
  }
  function offeringInfo(s,b,cup) {
    const c=W.page(s,b.n),result=duels.outcome(b);
    const blocked=Math.min(result.move.hit,b.block+result.shield);
    const scene=cup?'<div class="bowl-reading">'+forecast(b,b)+'</div><p>'+
      (result.lethal?"Фигура врага растворяется в воде. Вы победите в этом ходу.":
        (blocked?"Щит поглотит "+blocked+" урона. ":"")+(result.absorbed?"Прикрытие примет "+result.absorbed+" урона. ":"")+
        (result.loss?"После удара останется "+Math.max(0,Math.min(duels.maxHp(b),b.hp+result.heal)-result.loss)+" ОЗ.":"Удар не заденет героя."))+'</p>':
      '<p>'+(b.side!=null?W.missions[b.side].text:c.intro)+'</p>';
    showModal(cup?"Чаша предвидения":"Свечи памяти",'<div class="altar-vision">'+painting(c.art,c.title)+
      votive("offerings",cup?1:0,"vision-object")+'</div><div class="vision-text"><h3>'+
      (cup?"Конец хода · "+b.turn:c.title)+'</h3>'+scene+
      action("touch-"+(cup?0:1),cup?"Зажечь свечи":"Заглянуть в чашу")+'</div>');
  }
  function identity(b,unit,enemy) {
    if(enemy)return foes[unit.id];
    if(unit.ancient)return ["Древний",11];
    const [name,portrait]=summonOf(unit.id);
    const veteran=!cards[unit.id].legend && b.war?.memory[unit.id]?.wins===10;
    return [veteran?W.veteran(unit.id):name,portrait];
  }
  function lane(b,i,enemy,target) {
    const unit=b.field[enemy?"theirs":"ours"][i];
    const [name,portrait]=unit?identity(b,unit,enemy):[];
    const active=!enemy && target!=null;
    const title=(active?"Выставить "+summonOf(b.hand[selected])[0]:enemy?"Вражеское место":"Ваше место")+" "+positions[i]+
      (unit?" · "+name+" · атака "+unit.atk+" · здоровье "+unit.hp:"");
    const shell="piece "+(enemy?"hostile":"friendly")+(unit?" occupied":" empty")+
      (active?" available"+(target===i?" projected":""):"")+(!enemy && i===b.guard?" guarding":"");
    const body=unit?art(portrait)+'<span class="unit-name'+(name.length>9?' long':'')+'">'+name+'</span>'+stats(unit):
      '<i aria-hidden="true" class="glyph sheet4 socket"></i>'+(enemy?"":'<span class="place-mark">+</span>');
    return action((enemy?"foe":"ally")+"-"+i,body+(active && unit?'<span class="replace-mark">+</span>':""),shell,false,title);
  }
  function showCard(title,card,next) {
    showModal(title,'<div class="field-inspect">'+card+'<div class="field-next">'+next+'</div></div>');
  }
  function largeCard(cls,image,name,skill,source,u,extra="") {
    return '<article class="nb-card field-card '+cls+'">'+panelFrame+
      '<div class="field-portrait">'+image+'</div>'+extra+'<strong class="field-name">'+name+'</strong>'+
      '<div class="field-skill">'+skill+'</div><div class="field-source">'+source+'</div>'+
      (u?'<span class="mark-atk" aria-label="Атака '+u.atk+'">'+ic("sword")+u.atk+'</span>'+
      '<span class="mark-hp" aria-label="Здоровье '+u.hp+'">'+ic("heart")+u.hp+'</span>':'')+'</article>';
  }
  function fieldCard(b,u,enemy) {
    const [name,portrait]=identity(b,u,enemy),c=enemy || u.ancient?null:cards[u.id];
    const source=enemy?(b.war?W.guilds[b.war.guild][0]:"Соперник"):u.ancient?"Третья печать":c.legend?"Легенда":c.name;
    let skill=!b.war?"Обменивается ударами с существом напротив. Если путь открыт, бьёт героя.":
      enemy?W.enemySkills[u.id]:u.ancient?"Призван тремя печатями древних богов.":c.text;
    if(u.reborn)skill="Уже воскрес. Второй раз не вернётся.";
    if(u.spectral)skill+=" Тень вернётся с 1 ОЗ.";
    const cls=enemy?"field-foe":u.ancient?"nb-legend":"nb-s"+c.suit+(c.legend?" nb-legend":"");
    return largeCard(cls,art(portrait),name,skill,source,u);
  }
  function laneInfo(b,i,enemy) {
    const a=b.field.ours[i],d=b.field.theirs[i];
    if(!a && !d)return showModal("Место "+positions[i],"<p>Оба места свободны. Выберите карту существа и коснитесь места в нижнем ряду.</p>");
    if(!a || !d)enemy=!!d;
    const result=duels.outcome(b);
    function forecastUnit(u,foe) {
      const [name,portrait]=identity(b,u,foe),hp=result.field[foe?"theirs":"ours"][i]?.hp||0;
      const body=art(portrait)+'<span>'+name+'<br>'+ic("heart")+u.hp+' → '+hp+'</span>';
      return foe===enemy?'<div class="duelist current">'+body+'</div>':
        action((foe?"foe":"inspect")+"-"+i,body+'<span>›</span>',"duelist",false,"Открыть карту · "+name);
    }
    const next=a && d?'<div>После обмена ударами</div><div class="field-pair">'+forecastUnit(a,false)+forecastUnit(d,true)+'</div>':
      d?"Путь открыт. Противник атакует вашего героя.":
      '<p>'+(i===b.guard?"Примет "+result.absorbed+" урона за героя.":"Может пропустить атаку и принять урон, который пройдёт сквозь щит героя.")+'</p>'+
        gold("guard-"+i,b.guard===i?"Вернуть в атаку":"Прикрыть героя");
    showCard((enemy?"Враг":"Союзник")+" "+positions[i],fieldCard(b,enemy?d:a,enemy),next);
  }
  function forecast(b,future,target) {
    const {move:m,damage,lethal,loss,heal}=duels.outcome(future);
    const dealt=b.enemy-future.enemy+Math.max(0,damage-future.ward);
    return (future!==b?'<b>'+(target==null?'После карты':'Если '+positions[target])+'</b>':'<b>'+m.name+' '+ic("sword")+m.hit+'</b>')+
      (dealt?'<span class="safe">Врагу −'+Math.min(dealt,b.enemy)+' ОЗ</span>':"")+
      (!lethal && (m.ward || m.heal)?'<span>'+(m.ward?ic("shield")+"+"+m.ward:"")+(m.heal?" "+ic("heart")+"+"+m.heal:"")+'</span>':"")+
      '<span class="'+(lethal || !loss?"safe":"risk")+'">'+
      (lethal?"Победный ход":loss>=Math.min(duels.maxHp(future),future.hp+heal)?"Смертельный удар":loss?"Вам −"+loss+" ОЗ":"Вы защищены")+'</span>';
  }
  function duel(s,b,c) {
    const id=b.hand[selected], card=cards[id], future=duels.preview(b,id);
    const test=duels.challenge(future);
    const counter=test?'<span class="nb-counter'+(test[1]?" done":"")+'">'+(test[1]?"✓ ":"")+test[0]+
      ' → отмена '+ic({hit:"sword",ward:"shield",heal:"heart"}[test[2]])+"+"+test[3]+'</span>':"";
    const role=classes[duels.leader(s)];
    const triple=card && duels.triple(b,id);
    const preview=card?'<b>'+card.name+(b.last===card.after?" ✦":"")+(triple?" · "+triple[0]:"")+'</b> · '+effect(duels.power(b,id)):
      report || (b.hand.some(i=>duels.price(b,i)<=b.mana)?(b.last==null?openingHint(b):"Последняя масть · "+suit(b.last)):"Завершите ход");
    const sequence=b.chain?.length>=3?"✦ "+duels.patterns[duels.pattern(...b.chain.slice(0,3).map(i=>cards[i].suit))][0]:
      [0,1,2].map(j=>j<b.chain?.length?crest(cards[b.chain[j]].suit):"◇").join(" · ");
    const target=future===b?null:duels.placement(b,id);
    const arrival=b.field.theirs[b.field.arrival];
    const order=card && !duels.creature(b,id)?W.kinds[card.kind]+" · без призыва":target!=null?summonOf(id)[0]+" · выберите место":arrival?"Враг выставил · "+foes[arrival.id][0]:"Верхний ряд · враг";
    const hint=!card && !report && !b.field.ours.some(Boolean)?"Нажмите на карту или перетащите её на поле":preview;
    const w=b.war, status=w?[w.school===7?["Руна · урон 10","Руна · щит 10","Руна · мана 2"][w.rune]:w.school===8?"Печати "+w.seals+"/3":w.school!=null?A.paths[w.school][0]:"",w.poison && "Яд "+w.poison,w.relic && "Артефакт",w.curse && "Порча "+w.curse,w.traps && "Ловушки "+w.traps,w.exile.length && "Вне боя "+w.exile.length].filter(Boolean).join(" · "):"";
    const details=card?action("select-"+selected,hint+" ⓘ","ribbon-info"):hint;
    const row=enemy=>'<div class="rank">'+[0,1,2].map(i=>lane(b,i,enemy,target)).join("")+'</div>';
    return '<div class="duel-top">'+painting(c.art,c.title)+'<i aria-hidden="true" class="book-weather"></i>'+action("back","‹ Меню","nb-back")+
      '<span>Ход '+b.turn+'</span>'+action("rules",ic("book"),"round",false,"Правила дуэли")+'</div>'+
      '<div class="rival">'+action("enemy",b.side!=null?picture(79+b.side*2):painting(c.art,c.title),"avatar enemy-face",false,"Колода противника")+
      '<div class="rival-name"><strong>'+c.foe+'</strong>'+health(b.enemy,w?.hp??c.hp,b.ward)+
      (b.burn?'<small>Ожог '+b.burn+'</small>':"")+'</div>'+
      '<div class="edict">'+forecast(b,future,target)+'</div>'+counter+'</div>'+
      '<div class="field-felt">'+altar(b)+
      action("piles-0",'<span class="card-stack">'+back+'</span><b>'+b.pile.length+'</b>',"stack draw-stack",false,"Колода")+
      '<div class="lanes">'+row(true)+'<div class="meridian" role="status"><span>'+ironFrame+order+'</span></div>'+row(false)+'</div>'+
      action("piles-1",'<span class="card-stack">'+(b.discard.length?picture(b.discard.at(-1)):back)+'</span><b>'+b.discard.length+'</b>',"stack discard-stack",false,"Сброс")+'</div>'+
      '<div class="champion">'+action("info",likeness(role.hero),"avatar hero-face",!b.chain,role.skill)+
      '<div class="identity-life">'+health(b.hp,duels.maxHp(b),b.block)+
      (b.chain?action("info",(b.used?"✓ ":"✦ ")+role.skill,"hero-power"):"")+'</div>'+
      '<div class="mana-bar"><b>'+ic("mana")+b.mana+" / "+Math.max(b.mana,Math.min(5,b.turn+2))+'</b>'+
      '<span>Дух '+b.spirit+'</span></div>'+
      action("patterns",sequence,"spell-chain",false,"Комбинации трёх карт")+'</div>'+
      '<div class="ribbon" role="status">'+details+'</div>'+
      '<div class="fan">'+b.hand.map((i,j)=>{
        const offset=j-(b.hand.length-1)/2;
        return '<div class="fan-slot" style="--step:'+offset+';--sag:'+offset*offset+'">'+
          action("select-"+j,face(i,b.last===cards[i].after,duels.triple(b,i),b)+back,
            "in-hand"+(selected===j?" raised":"")+(duels.price(b,i)>b.mana?" tired":""))+'</div>';
      }).join("")+(!b.hand.length?"Новые карты придут в начале хода.":"")+'</div>'+
      '<div class="duel-commands">'+action("swap",ic("swap")+" "+(b.swapped?"0":"Замена"),"nb-button",!card || b.swapped)+
      gold("play",card && duels.price(b,id)>b.mana?"Мало маны":card && !duels.creature(b,id)?"Применить":"Выставить",!card || duels.price(b,id)>b.mana)+
      action("end","Конец хода","nb-button nb-pass")+'</div>'+
      '<div class="table-foot">'+action("pause","Другой путь","nb-link")+(w?action("enemy",status||"Карты врага","war-link"):"")+action("retreat","Сдаться","nb-link")+'</div>';
  }
  function changeMenu(s) {
    showModal("Сменить героя","<p>Глава и решения останутся прежними. Герой принесёт свою колоду и умение. Другие истории сохранятся.</p>"+
      '<div class="nb-replace">'+classes.map((r,i)=>action("lead-"+i,likeness(r.hero)+
        '<span><b>'+roleName(i)+'</b> · '+s.decks[i].length+'/12<br>'+r.trait+'</span>',"nb-button",i===duels.leader(s))).join("")+"</div>");
  }
  function renderBook(keep=false) {
    const s=state(), b=s.battle, c=b && W.page(s,b.n);
    const scroll=keep?window.scrollY:0, focus=root.querySelector("button:focus-visible")?.dataset.a;
    const fighting=!picking && !editing && duels.live(b);
    bookMotion.score(fighting?b:null);
    root.innerHTML='<section class="nb '+(editing?"nb-editor":picking?"nb-roster":fighting?"table-game climate-"+Math.floor(b.n/8):"nb-story")+'">'+
      (editing?collection(s):picking?roster(s):!b?story(s):duels.live(b)?duel(s,b,c):result(s,b,c))+'</section>';
    if(!picking && duels.live(b))bookMotion.bind(b,handleBook,(id,i)=>forecast(b,duels.preview(b,id,i),i));
    window.scrollTo(0,scroll);
    if(focus)root.querySelector('[data-a="'+focus+'"]')?.focus({preventScroll:true});
  }
  function handleBook(cmd,i,lane) {
    const s=state(), b=s.battle, d=deck(s);
    if(cmd==="touch" && duels.live(b)){
      const item=root.querySelector('[data-a="ccg-touch-'+i+'"]');
      item?.classList.toggle("lit");
      bookMotion.chime(i?2:0,false);
      return offeringInfo(s,b,i===1);
    }
    if(!b && cmd==="camp")return companions(s);
    if(!b && cmd==="friend" && (i===0||i===1) && path(s).cleared>=16){
      path(s).friend=i;saveBook();return companions(s);
    }
    if(!b && cmd==="trials" && path(s).cleared===chapters.length)return challenges(s);
    if(!b && cmd==="trial" && A.trials[i]){
      const n=A.trials[i][2][Math.min(2,s.atlas.acts.records[i])];
      if(duels.start(s,n,null,i)){
        dialog.close();chapter=n;selected=null;report=A.trials[i][1];
        const animation=bookMotion.capture("fight",null,null);
        saveBook();renderBook();animation?.(s.battle);
      }
      return;
    }
    if(cmd==="pass" && duels.pass(s)){
      chapter=unlocked(s);saveBook();return renderBook();
    }
    if(editing && !b){
      const a=s.atlas.acts,h=duels.leader(s);
      if(cmd==="schools")return techniques(s);
      if(cmd==="album")return album(s);
      if(cmd==="skin" && alternate(s,i)){
        a.skins=a.skins.includes(i)?a.skins.filter(x=>x!==i):[...a.skins,i];
        saveBook();renderBook(true);return combos(d,i);
      }
      if(cmd==="evolve" && a && s.atlas.memory[Math.floor(i/2)]?.wins===10){
        s.atlas.memory[Math.floor(i/2)].gift=i%2;saveBook();return combos(d,Math.floor(i/2));
      }
      if(cmd==="school" && (i===9 || A.paths[i]?.[1].slice(0,2).every(id=>d.includes(id)))){
        a.schools[h]=i===9?null:i;dialog.close();saveBook();return renderBook();
      }
      if(cmd==="recipe" && A.paths[i])return showModal(A.paths[i][0],"<p>Заменить текущую колоду героя шестью парами карт и взять эту школу?</p>"+gold("build-"+i,"Собрать колоду")+" "+action("schools","Назад"));
      if(cmd==="build" && A.recipe(s,i)){
        filter=1;kind=0;dialog.close();saveBook();return renderBook();
      }
    }
    if(cmd==="rules")return rules(i);
    if(cmd==="level" && !duels.live(b)){
      if(!Number.isInteger(i))return levelMenu(s);
      if(!duels.setLevel(s,i))return;
      dialog.close();saveBook();return renderBook(true);
    }
    if(cmd==="select" && duels.live(b) && cards[b.hand[i]]){
      if(selected!=null){selected=null;renderBook(true);}
      return inspectCard(b,i);
    }
    if((cmd==="use" || cmd==="exchange" || cmd==="aim") && dialog.open && duels.live(b) && cards[b.hand[i]]){
      dialog.close();
      if(cmd==="aim"){
        const motion=bookMotion.capture("select",b,selected);
        selected=i;
        renderBook(true);
        return motion?.(b);
      }
      selected=i;
      cmd=cmd==="use"?"play":"swap";
    }
    if(cmd==="enemy" && b)return b.war?warInfo(b,W.page(s,b.n)):rules();
    if(cmd==="ecard" && b?.war)return enemyCard(b,i);
    if(!b && !editing && !picking){
      if(cmd==="map")return route(s,Number.isInteger(i)?i:undefined);
      if(cmd==="market")return market(s);
      if(cmd==="memory")return memories(s);
      if(cmd==="training")return training(s);
      if(cmd==="quest" && W.missions[i])return quest(s,i);
      if(cmd==="learn" && W.train(s,i)){saveBook();renderBook(true);return training(s);}
      if(cmd==="buy" && W.buy(s,i)){saveBook();renderBook(true);market(s);if(A.sets.some(set=>i>=set[1] && i<set[2] && A.complete(s,set)))toast("Серия собрана · новые иллюстрации");return;}
      if(cmd==="side" && W.missions[i] && duels.start(s,W.missions[i].gate-1,i)){
        dialog.close();chapter=s.battle.n;selected=null;report=W.missions[i].rule;
        const motion=bookMotion.capture("fight",null,null);
        saveBook();renderBook();return motion?.(s.battle);
      }
    }
    if(cmd==="heroes" && !b)return changeMenu(s);
    if(cmd==="lead" && duels.changeHero(s,i)){
      dialog.close();saveBook();return renderBook();
    }
    if(cmd==="ally" && duels.live(b) && duels.creature(b,b.hand[selected])){
      if(duels.price(b,b.hand[selected])>b.mana)return toast("Не хватает маны");
      lane=i;cmd="play";
    }
    if((cmd==="ally" || cmd==="foe" || cmd==="inspect") && duels.live(b))return laneInfo(b,i,cmd==="foe");
    if(cmd==="guard" && dialog.open && duels.protect(b,i)){
      dialog.close();
      selected=null;
      report=identity(b,b.field.ours[i],false)[0]+(b.guard===i?" прикрывает героя · примет "+duels.outcome(b).absorbed+" урона":" снова атакует");
      saveBook();
      return renderBook();
    }
    if(cmd==="archive")return archive(s);
    if(cmd==="patterns")return patterns(b?.pack??d);
    if(cmd==="info")return classInfo(s,b);
    if(cmd==="pause" && duels.live(b)){
      picking=true;report="";selected=null;return renderBook();
    }
    if(cmd==="role" && picking && !editing && duels.switchClass(s,i)) {
      chapter=s.battle?.n??unlocked(s);saveBook();return renderBook();
    }
    if(cmd==="enter" && picking) {
      picking=false;chapter=b?.n??unlocked(s);saveBook();return renderBook();
    }
    if(cmd==="choose" && duels.choose(s,chapter,i)){saveBook();return renderBook(true);}
    if(cmd==="rewind" && !b && path(s).cleared===chapters.length)return showModal("Пройти другим путём?",
      "<p>Класс начнёт с первой главы. Колода, карты и прочитанные финалы сохранятся. Другие классы продолжат свои истории.</p>"+gold("restart","С первой главы"));
    if(cmd==="restart" && !b && path(s).cleared===chapters.length) {
      dialog.close();
      s.paths[s.active]={...duels.newPath(),endings:path(s).endings,voices:path(s).voices};
      chapter=0;saveBook();return renderBook();
    }
    if(cmd==="back") {
      if(editing)editing=false;
      else if(b && !b.hp){s.battle=null;saveBook();}
      else if(!b && !picking)picking=true;
      else {window.scrollTo(0,0);pickingMode=true;screen="home";return render();}
      return renderBook();
    }
    if(cmd==="edit" && (!b || !b.hp)) {
      if(b){s.battle=null;saveBook();}
      editing=true;
      filter=0;
      kind=0;
      return renderBook();
    }
    if(editing) {
      if(cmd==="combos" && cards[i] && (i<108 || s.owned.includes(i)))return combos(d,i);
      if(cmd==="filter"){filter=i;return renderBook();}
      if(cmd==="kinds")return showModal("Тип карты",categories.map((name,k)=>
        action("kind-"+k,(kind===k?"✓ ":"")+name)).join(" "));
      if(cmd==="kind" && categories[i]){dialog.close();kind=i;return renderBook();}
      if(cmd==="reset")return showModal("Вернуть колоду «"+roleName(duels.leader(s))+"»?",
        "<p>Состав этой колоды вернётся к стартовому. Открытые карты останутся в коллекции.</p>"+gold("restore","Вернуть"));
      if(cmd==="restore"){dialog.close();s.decks[duels.leader(s)]=duels.starter(duels.leader(s));s.atlas.acts.schools[duels.leader(s)]=null;}
      else if(cmd==="add" && d.length===size && count(d,i)<W.cap(i) && duels.available(s,i))return swapMenu(s,i);
      else if(cmd==="replace" && dialog.open) {
        if(!duels.edit(s,Number(dialog.dataset.incoming),i))return;
        dialog.close();
      } else if(cmd==="add" || cmd==="remove") {
        if(!duels.edit(s,cmd==="add"?i:null,cmd==="remove"?i:null))return;
      } else return;
      saveBook();
      return renderBook(cmd!=="restore");
    }
    if(cmd==="chapter" && !b && chapters[i] && i<=path(s).cleared) {
      dialog.close();chapter=i;
      return renderBook();
    }
    if(cmd==="ending" && chapter<path(s).cleared){
      const c=W.page(s,chapter);
      return showModal(c.title,"<p>"+c.ending+"</p>");
    }
    if(cmd==="drag" && cards[b?.hand[i]]){selected=i;cmd="play";}
    if(cmd==="play" && lane===undefined)lane=duels.placement(b,b.hand[selected]);
    const before=s.owned.length;
    const complete=cmd==="take"?A.sets.map(set=>A.complete(s,set)):[];
    const motion=bookMotion.capture(cmd,b,selected,lane);
    if((cmd==="fight" && !b) || (cmd==="retry" && b && !b.hp)) {
      s.battle=null;
      if(!duels.start(s,chapter,b?.side,b?.war?.trial))return;
      report=b?.side!=null?W.missions[b.side].rule:W.bosses[chapter]||"";
      ding(250);
    } else if(cmd==="take" && duels.claim(s,i)) {
      const legends=s.owned.slice(before).filter(id=>cards[id].legend);
      const series=A.sets.filter((set,j)=>!complete[j] && A.complete(s,set));
      if(legends.length)bookMotion.chime(cards[legends[0]].suit,true);
      if(legends.length)showModal("Легенда в коллекции",'<div class="nb-rewards unveil">'+legends.map(id=>face(id)).join("")+'</div>'+
        legends.map(id=>'<h3>'+cards[id].name+'</h3><p>«'+cards[id].voice+'»</p><p>'+cards[id].text+'</p>').join("")+
        '<p>Добавьте легенду в колоду. Сыграйте её и победите, чтобы услышать её голос в финале.</p>'+action("map","Карта пути"));
      else if(series.length)showModal("Серия собрана","<p>"+series[0][0]+" · новые иллюстрации открыты в коллекции.</p>");
      else if(b.war?.trial!=null)challenges(s);
      else if(cards[i])toast("В коллекции · "+cards[i].name+" × 2");
      chapter=b.side!=null || b.war?.trial!=null?unlocked(s):Math.min(chapter+1,unlocked(s));
    } else if(duels.live(b)) {
      if(cmd==="piles")return piles(b,i===1?1:0);
      if(cmd==="draw" && b.pile.includes(i))return inspectCard(b,i,0);
      if(cmd==="discard" && b.discard.includes(i))return inspectCard(b,i,1);
      if(cmd==="retreat")return showModal("Сдаться?","<p>Дуэль закончится без награды. Чтобы сохранить бой, вернитесь в меню.</p>"+gold("giveup","Сдаться"));
      if(cmd==="giveup"){dialog.close();s.battle=null;}
      else if(cmd==="cast" && dialog.open) {
        const e=duels.skill(b);
        if(!duels.cast(b))return;
        dialog.close();report=classes[duels.leader(s)].skill+" · "+effect(e);ding(700);
      }
      else if(cmd==="play" || cmd==="swap") {
        const id=b.hand[selected], card=cards[id], swap=cmd==="swap";
        if(!card)return;
        const combo=b.last===card.after, triple=duels.triple(b,id), trait=duels.trait(b,id);
        const power=duels.power(b,id);
        if(!duels.play(b,selected,swap,lane))return;
        report=swap?"Замена · "+cards[b.hand.at(-1)].name:(duels.creature(b,id)?summonOf(id)[0]+" "+positions[lane]:W.kinds[card.kind])+" · "+(combo?"✦ ":"")+(trait?classes[b.role].title:card.name)+" · "+effect(power);
        if(!swap && card.legend)report=card.name+" · «"+cards[id].voice+"»";
        if(!swap && duels.creature(b,id) && b.n===0 && b.turn===1 && b.field && !b.field.theirs[lane])
          report+=" · Нажмите на существо для защиты";
        if(swap)ding();else {
          bookMotion.chime(card.suit,card.legend);
          if(triple){noise(380,2800,.6);pulse();}
          else foleyAction("cast",card.art);
        }
      } else if(cmd==="end" || cmd==="confirm") {
        if(cmd==="end" && preferences.guard)return showModal("Закончить ход?",gold("confirm","Конец хода"));
        dialog.close();
        const hp=b.hp,enemyBefore=b.enemy, {move:m,absorbed}=duels.outcome(b);
        duels.end(b);
        const reply=b.enemy<=b.war?.hp/4 && b.enemy<enemyBefore?["«Стая ещё здесь!»","«Сломай мою печать!»","«Поднимайтесь!»","«Яд ещё действует…»","«Стоять!»","«Перепишем конец»."][b.war.guild]:m.name;
        report=reply+" · "+(b.hp>=hp?"без потерь ОЗ":"−"+(hp-b.hp)+" ОЗ")+(absorbed?" · прикрытие "+absorbed:"");
        foleyAction("enemy");
      } else return;
      if(!b.enemy)noise(340,1680,1.35,.88,.25);
    } else return;
    selected=null;
    saveBook();
    renderBook();
    motion?.(s.battle);
  }
  return {open,render:renderBook,handle:handleBook};
})();
