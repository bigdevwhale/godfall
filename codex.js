"use strict";

const codexTabs=["Земли","Противники","Спутники","Карты","Реликвии"];
let codexView;
const codexBlock=(title,text)=>'<section><h3>'+title+'</h3><p>'+text+'</p></section>';
const codexLore=(text,title="Из записей путника")=>'<section class="field-note"><h3>'+ic("book")+title+'</h3><p>'+text+'</p></section>';
const statStrip=stats=>'<div class="read-stats">'+["heart","sword","move","bow"].map((k,j)=>
  "<span>"+indicators[k]+" "+valueIcon(k,stats[j])+"</span>").join("")+"</div>";

const enemyTactics={
 hunt:"Идёт за намеченной жертвой. Уведите её за колонну или преградите путь другим бойцом.",
 push:"Преследует цель и отталкивает её после удара. Проверьте, нет ли за спиной стены или бездны.",
 shot:"Целится в клетку. Уведите бойца с линии выстрела. На его место можно заманить врага.",
 web:"Следует за целью. После попадания жертва пропустит следующее перемещение.",
 blast:"Бьёт по намеченной клетке и четырём соседним по прямой. Диагональные клетки в зону взрыва не входят.",
 slam:"Накрывает квадрат 3 × 3. Отведите отряд хотя бы на две клетки от центра удара.",
 line:"Бьёт по трём клеткам поперёк направления атаки. Разведите бойцов и сверьтесь с прогнозом."
};
const landNotes=[
 "В пепле до сих пор проступают отпечатки сапог. Местные идут по ним в обратную сторону, чтобы вернуться домой.",
 "У ворот каждого сада висит колокольчик. Ветер здесь стих много лет назад. Звон означает, что деревья меняют места.",
 "Имена на плитах читают шёпотом. Стоит произнести одно во весь голос, и снизу постучат в ответ.",
 "В этом краю тень продают на локти. К полудню даже короли жмутся под один навес с нищими.",
 "Города висят на языках колоколов. Когда Глас начинает службу, жители привязывают дома к утёсам.",
 "Путники здесь ходят по двое. Третий силуэт на льду всегда идёт навстречу."
];
function regionEntries(add,r){
  lands.forEach(([name,god,rule,group],i)=>add(name,god+" · "+rule,painting(i>=4?["horizons",i-4]:["realms",i],name),()=>
    codexBlock("Закон земли",accent(rule))+codexBlock("Бог земли",god)+
    codexBlock("Здесь встречаются",group.map(id=>monsters[id][0]).join(", "))+codexLore(landNotes[i])));
  add("Подземная река","След спутника и тайная переправа",painting(["road2",3],"Подземная река"),()=>
    codexBlock("Где искать","В первой земле сверните на клетку со следом слева от флага. Во второй земле снова отыщите след этого спутника.")+
    codexBlock("Переправа","После второй встречи путь к стражу откроется к северу от следа. Первое решение определит, кто выйдет вам навстречу. Вернитесь к реке в третьей земле, чтобы узнать исход.")+
    codexBlock("Открытия","Побеждено разных стражей · "+r.secrets.length+" из 2"));
  mysteries.forEach(([name,card,hook,choices],i)=>{
    const seen=r.stories.includes(i);
    const title=seen?name:"Дело "+(i+1);
    add(title,seen?"Дорожная история · "+cards[card][0]:"История ещё не открыта",seen?painting(pageArt("case",0,{caseId:i}),title):ic("book"),()=>
      seen?codexLore(hook,"Начало дела")+codexBlock("Первый выбор","«"+choices[0]+"» или «"+choices[1]+"».")+
        codexBlock("Улика","На карте можно взять «"+cards[card][0]+"» за +10% пробуждения или отказаться от карты и снизить пробуждение на 8%."):
        codexBlock("Как открыть","Завершите поход с этой дорожной историей. После первой засады вы узнаете, какое дело вам досталось. Побеждать Судью необязательно.")+
        codexBlock("Найдено дел",r.stories.length+" из "+mysteries.length+". Начните новый мир, чтобы увидеть следующую историю."));
  });
}
function enemyEntries(add,r){
  monsters.forEach(([name,pic,stats,ai],i)=>{
    const god=i-18;
    const region=regionalGods.indexOf(god);
    const final=finalGods.includes(god);
    const seen=god<0 || (final ? (r.judges?.includes(god) || god===5 && (r.legacyJudge || (!r.judges && r.wins))) :
      region>=0 || god===4 ? r.gods.includes(god)||unlocked.includes(god) : r.secrets.includes(god));
    if(!seen){
      const hint=region>=0?"Дойдите до короны в земле «"+lands[region][0]+"» и победите её бога.":
        god===4?"Доведите пробуждение до 100% и победите пришедшего за вами противника.":
        final?"Пройдите три земли и победите этого Судью. Его облик зависит от мира.":
        "На первой встрече у Подземной реки "+(god===6?"продайте воспоминание":"сохраните тайну спутника")+". Во второй земле пройдите через переправу и победите стража.";
      return add("Печать "+(god+1),"Коснитесь, чтобы узнать условие",ic("boss"),()=>codexBlock("Как снять печать",hint));
    }
    const where=god<0?lands.filter(l=>l[3].includes(i)).map(l=>l[0]).join(", "):region>=0?lands[region][0]:
      god===4?"Пробуждение достигло 100%":final?"Престол после третьей земли":"Подземная река · вторая земля";
    add(name,aiText[ai]+" · "+stats[0]+" ОЗ · атака "+stats[1],god>=8?horizonPortrait(god):i===23?likeness(11):art(pic),()=>
      statStrip(stats)+codexBlock(aiText[ai],enemyTactics[ai])+
      (god>=0?codexBlock("Ритуал · "+rites[god][0],rites[god][1]):"")+
      codexBlock("Где встретить",where||"Засада или призыв")+
      '<small>Указаны базовые показатели. В походе они зависят от земли и сложности.</small>'+codexLore(bestiary[i]));
  });
}
function allyEntries(add,r){
  companions.forEach(([name,role,,stats,key],i)=>{
    const [skill,desc,will]=skills[key];
    const starts=heroes.filter(h=>h.ally===i).map(h=>h.name);
    add(name,role+" · "+skill,allyFace(i),()=>statStrip(stats)+
      codexBlock(role+" · "+skill+" "+valueIcon("will",will),accent(desc))+
      codexBlock("Как встретить","Ищите странников на карте."+(starts.length?" Стартовые герои · "+starts.join(", ")+".":""))+
      codexBlock("Доверие и травмы","Каждый уровень доверия даёт 2 ОЗ. На втором ещё +1 к атаке. Каждая травма отнимает 2 ОЗ, третья смертельна.")+
      codexLore(companyNotes[i],keepsakes[i][0])+
      (r.allies.includes(i)?codexBlock("Память реки",keepsakes[i][1]):'<small>Чтобы открыть воспоминание, найдите след этого спутника и завершите поход.</small>'));
  });
}

function cardTarget(effect,n){
  if(["corpse","devour"].includes(effect))return "Свободная могила.";
  if(["thorns","graves","area"].includes(effect))return "Любая клетка, кроме колонны и бездны.";
  if(["ward","heal","buff","again","rally","cure"].includes(effect))return "Союзник или сам герой.";
  if(["wall","shade","jump"].includes(effect))return "Свободная клетка.";
  if(effect==="swap")return "Любой боец, кроме героя.";
  if(effect==="kill")return "Враг, у которого осталось не больше "+n+" ОЗ.";
  if(effect==="blood")return "Свой герой. У него должно быть больше 3 ОЗ.";
  if(effect==="summon"||effect==="twins")return "Свободная клетка рядом с союзником."+(effect==="twins"?" Для второго бойца нужна ещё одна свободная клетка рядом по прямой.":"");
  return "Вражеский боец.";
}
function cardSources(id){
  const starts=heroes.filter((_,h)=>starterDeck(h).includes(id)).map(h=>h.name);
  const sources=[];
  if(starts.length)sources.push("Стартовая колода · "+(starts.length===heroes.length?"все классы":starts.join(", ")));
  if(id<48){
    const classes=heroes.filter((h,i)=>inClassPool(i,id));
    sources.push("Награды за бои и события · "+classes.map(h=>h.name).join(", "));
  }else if(id<76)sources.push("Награды за бои и события у всех классов");
  else if(id<81)sources.push("Подчинение после победы · "+monsters[id-76+18][0]);
  else if(id<84)sources.push("Сделка с Перевозчиком у Подземной реки");
  else if(id<89)sources.push("Награда за элитный бой");
  else if(id>=90)sources.push("Подчинение после победы · "+monsters[id-90+26][0]);
  else sources.push("Последний выбор у Подземной реки");
  const paths=crossroads.flatMap((c,h)=>[c[3],c[5]].includes(id)?[heroes[h].name]:[]);
  if(paths.length)sources.push("Личная встреча · "+paths.join(", "));
  const gift=memories.find(m=>m[3]===id);
  if(gift)sources.push("Наследие · нужно знаков "+gift[2]);
  return sources.join(". ")+".";
}
function cardEntries(add){
  cards.forEach(([name,cost,,effect,n],i)=>{
    const call=["summon","twins"].includes(effect);
    const kind=bloodPrice(i)?"Проклятие":call?"Призыв":
      ["ward","rally","buff","again","heal","cure"].includes(effect)?"Поддержка":
      ["wall","shade","swap","jump","graves","thorns","vines"].includes(effect)?"Манёвр":"Заклинание";
    add(name,kind+" · "+valueIcon("mana",cost)+(bloodPrice(i)?" · −"+bloodPrice(i)+" ОЗ":""),miniature(i),()=>
      codexBlock(kind+" · "+valueIcon("mana",cost),accent(withBaseRules(()=>describe(i))))+
      codexBlock("Цель",cardTarget(effect,n))+
      (call?codexLore(conjuredNotes[n],summons[n][0]):"")+
      codexBlock("Как получить",cardSources(i))+
      '<small>Значения показаны без усилений похода.</small>');
  });
}
const relicHints=[
  "В первом раунде можно сразу сыграть карту за 4 маны.",
  "Броня снижает урон каждого удара. Особенно полезна против нескольких слабых врагов.",
  "Дополнительное здоровье можно потратить на сделки и проклятые карты.",
  "Увеличивает и шаг героя, и шаг его союзников. Помогает быстрее зайти с фланга.",
  "Усиливает обычные атаки героя. Хорошо сочетается с картами повторного удара.",
  "Чем больше карт вы разыграете до конца хода, тем больше новых получите в начале следующего.",
  "Можно чаще применять умения героя и спутника в одном раунде.",
  "За обычную победу герой восстанавливает 6 ОЗ вместо 2, если ему хватает потерянного здоровья.",
  "Можно заменить две карты за ход. Начните с тех, для которых на поле пока нет цели.",
  "Отряд получает защиту до первого хода. Это даёт время занять выгодную позицию.",
  "Карта с двумя призванными бойцами усилит обоих.",
  "Урон заклинаний по площади возрастает для каждой задетой цели.",
  "Союзники могут проходить через огонь. Для противников пламя по-прежнему опасно.",
  "За шесть переходов сэкономите 6% пробуждения. Можно позволить себе крюк к лагерю.",
  "Дальше видны опасности и награды. Удобно выбирать путь к короне.",
  "Дальность удара героя вырастет, но колонны по-прежнему перекрывают обзор.",
  "Лечение начинается со второго раунда боя. Защитите раненых щитом до следующего хода.",
  "Следите за прогнозом урона. Восстановив больше половины здоровья, герой потеряет прибавку к атаке.",
  "Столкновение врага с препятствием теперь наносит 8 урона. Направляйте толчки в сторону колонн.",
  "Сначала добейте раненого врага, затем потратьте полученную волю на умение.",
  "Используйте дополнительного бойца, чтобы прикрыть стрелка или окружить врага.",
  "Увеличивает запас здоровья спутников. После падения травмы по-прежнему накапливаются.",
  "Если цель зажата между двумя бойцами, прибавка к урону от окружения составит 5.",
  "Снижает стоимость карт призыва, в том числе тех, что создают двух бойцов.",
  "Дополнительное лечение ограничено 6 ОЗ за бой. Затягивать бой после шестого раунда ради него бессмысленно.",
  "Сохраняйте щит за укрытием. Неиспользованная защита останется до конца боя.",
  "Убейте двух врагов за один ход, чтобы вернуть герою до 4 ОЗ ещё до ответного удара.",
  "Сначала сыграйте карту с ненулевой ценой, чтобы не потерять скидку.",
  "Заклинание, дающее щит всему отряду, усилит защиту каждого бойца.",
  "Пригласите больше спутников. Каждый из них получит прибавку к атаке.",
  "Дополнительная воля доступна каждый ход. Перед следующим боем проверьте здоровье героя.",
  "Сыграйте дорогую карту первой. За следующие карты герой тоже будет платить здоровьем.",
  "Дополнительные 2% пробуждения за каждый переход особенно заметны на длинных маршрутах.",
  "Щит героя действует с самого начала боя. Его можно сохранить для поздних раундов.",
  "Потратьте дополнительную ману в первом раунде. На следующий ход она не переносится.",
  "«Ряды сомкнуть» усилят атаку сразу всей свиты. Личный щит от умения не сработает.",
  "«Костяк» фактически станет бесплатным один раз за раунд. При призыве двойни мана вернётся один раз.",
  "Заманите врага к колонне картой «Крюк» или столкните на огонь «Толчком».",
  "«Ураган» сковывает сразу всех врагов. Затем можно сыграть «Вьюгу».",
  "Сыграйте «Сияние» до удара врагов. Здоровые бойцы получат щит, а раненые восстановят силы.",
  "Соберите врагов в одном ряду и сыграйте «Гнев». Вернувшуюся волю можно потратить на умение.",
  "Сначала скуйте врагов «Ураганом», затем ударьте «Вьюгой» или «Осколком»."
];
function relicEntries(add){
  relics.forEach(([name,rule],i)=>add(name,rule,relicImage(i),()=>
    codexBlock("Свойство",accent(rule))+codexBlock("В походе",relicHints[i])+
    codexBlock("Где найти",i<30||i>=resonanceStart?"В тайнике, на встречах в пути или после победы в засаде или элитном бою.":
      i<33?"На второй встрече у Подземной реки. Предложенная реликвия зависит от спутника.":
      "За победу над тайным стражем Подземной реки.")));
}

function codex(page=0,bookmark=null){
  const items=[];
  const build=[regionEntries,enemyEntries,allyEntries,cardEntries,relicEntries][page];
  if(!build)return;
  build((title,subtitle,image,body)=>items.push({title,subtitle,image,body}),records());
  codexView={page,items};
  const tabs=codexTabs.map((t,i)=>btn("codex-"+i,t,i===page?"active":"","",false,t,i===page)).join("");
  const list=items.map(({title,subtitle,image},i)=>btn("entry-"+i,image+
    '<span><b>'+title+'</b><span>'+subtitle+'</span></span>',"entry codex-link","",false,"Подробнее · "+title)).join("");
  hallPage("Энциклопедия",'<div class="guide codex-tabs">'+tabs+'</div>'+list);
  if(bookmark){
    const f=dialog.querySelector(".folio");
    f.scrollTop=bookmark.top;
    f.querySelector('[data-a="entry-'+bookmark.index+'"]')?.focus({preventScroll:true});
  }
}
function codexEntry(index){
  const item=codexView?.items[index];
  if(!item||!dialog.querySelector(".codex-tabs"))return;
  const {page}=codexView;
  codexView.bookmark={index,top:dialog.querySelector(".folio").scrollTop};
  showModal(item.title,'<article class="codex-detail"><div class="codex-picture">'+item.image+
    '<small>'+codexTabs[page]+'</small></div><div>'+item.body()+'</div></article>',true,
    btn("entries","‹ К списку","secondary"));
}
function returnToCodex(){
  if(!dialog.querySelector(".codex-detail"))return false;
  codex(codexView.page,codexView.bookmark);
  return true;
}
