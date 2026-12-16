"use strict";

// Only the first round is scripted. From round two the regular battle rules apply.
const exercises=[
  ["cell-21","Инквизитор выбран. Шагните на голубой кристалл.",
    "Вы в красном плаще. Рея в зелёном капюшоне стоит позади вас. Голубые клетки показывают, куда можно пройти. Источник под кристаллом даст 2 маны."],
  ["cell-22","Мана +2. Ударьте Мертвеца. Удар бесплатный.",
    "За ход каждый боец может один раз переместиться и один раз атаковать. Обычный удар не расходует ни ману, ни волю. На красном значке врага виден запас здоровья."],
  ["card-0","У врага 3 ОЗ. Выберите «Осколок» за 1 ману.",
    "ОЗ — очки здоровья. Вы уже атаковали, но всё ещё можете разыграть карту. Число в синем кристалле на карте — её цена. Запас маны показан над рукой."],
  ["cell-22","Нажмите на Мертвеца. «Осколок» снимет 3 ОЗ.",
    "Сначала выбирают карту в руке, затем цель на поле. Мана спишется только при розыгрыше. Передумали? Снова нажмите на карту."],
  ["skill","Мана −1. Выберите «Натиск» за 2 воли.",
    "Золотое пламя показывает волю. Её тратят на умения все бойцы отряда. У каждого своё умение. Кнопка находится рядом с характеристиками выбранного бойца."],
  ["cell-14","Воля общая для отряда. Оттолкните Гончую.",
    "За ход боец может применить своё умение один раз, даже после обычного удара. При столкновении с препятствием Гончая потеряет 4 ОЗ."],
  ["intent-3","Кому грозит выстрел? Нажмите портрет Культиста.",
    "Найдите ряд портретов врагов. У Культиста красный капюшон. Нажмите на его портрет в этом ряду, чтобы увидеть линию выстрела и ожидаемый урон."],
  ["protect","Рея потеряет 3 ОЗ. Выберите щит или отведите Рею.",
    "Выберите «Щит веры» или «Оберег», затем нажмите на Рею. Щит примет удар. Можно сберечь ману и сразу выбрать Рею на поле, чтобы вывести её из-под обстрела."],
  ["cell-28","Дайте щит Рее в зелёном капюшоне.",
    "Щит расходуется при получении урона. Выбрана защитная карта. Нажмите на портрет Реи на поле, а не в списке врагов."],
  ["cell-28","Щит спасёт Рею. Выберите её для ответного удара.",
    "Теперь выстрел не отнимет здоровье. Нажмите на Рею ещё раз, чтобы отдать ей приказ. У спутницы есть свой шаг и своя атака."],
  ["cell-30","Шагните на солнце. Свет и строй дадут по +2 к атаке.",
    "Отсюда Культист не достанет Рею. Солнце даёт +2 к атаке. Рядом с Инквизитором действует строй — ещё +2. Атака Реи вырастет с 3 до 7."],
  ["cell-34","Атака Реи выросла до 7. Выстрелите в Культиста.",
    "У Культиста 5 ОЗ. Рея может атаковать издалека. Нажмите на противника в красном капюшоне справа на поле."],
  ["end","Завершите ход.",
    "После вашего хода враги действуют по очереди. Красные числа показывают возможные потери. Затем бойцы снова смогут ходить и атаковать, мана и воля восстановятся, а рука пополнится до пяти карт."]
];
const lessonStages=["Основы боя","Карты и умения","Тактика","Награды и карта"];
const guidedLesson=()=>!!lesson && lesson.step<exercises.length;
const lessonStage=()=>R.mode!=="battle"?3:lesson.step<2?0:lesson.step<6?1:2;

function lessonWelcome(){
  return '<div class="welcome"><div class="lesson-cast">'+
    '<div>'+likeness(0)+'<b>Инквизитор</b>Ваш герой</div>'+
    '<div>'+allyFace(heroes[0].ally)+'<b>Рея</b>Ваша спутница</div></div>'+
    '<p>Стража Судьи перекрыла дорогу. Культист целится в Рею. Помогите ей пережить засаду.</p>'+
    '<small>Четыре этапа от первого удара до выбора пути. Нажмите на подсказку в бою, чтобы узнать подробности.</small></div>';
}
function lessonBar(){
  const n=lessonStage();
  return '<div class="top lesson-bar">'+btn("menu",ic("menu"),"round","Пауза")+
    btn("coach",'<span>'+(n+1)+'/4</span> '+lessonStages[n]+' ⓘ',"lesson-stage","Подсказка · "+lessonStages[n])+
    btn("deck",ic("deck")+" "+R.deck.length,"library","Учебная колода и свита")+
    btn("quitlesson","Выйти","lesson-exit","Выйти из урока")+'</div>';
}
function practice(){
  dialog.close();
  lesson={step:0,prior:{chosen,hard,oath,rank,memory}};
  start(0,21,false,0,{rules:3});
  B.hand=[52,0,2,48,50];
  // The next draw always offers an alternative to Rea's ranged attack.
  B.draw=[0,2,49,1,52];
  R.deck=[...B.hand,...B.draw];
  B.units[2].hp=7;
  R.map.tiles[18]="cache";
  screen="battle";
  selection={id:0};
  render();
}
function leavePractice(){
  clearTimeout(lesson.warning);
  ({chosen,hard,oath,rank,memory}=lesson.prior);
  lesson=null;
  dialog.close();
  R=B=undo=null;
  selection={id:0};
  effects=[];
  screen="home";
  render();
  window.scrollTo(0,0);
}
function pauseLesson(){
  if(!lesson || busy)return;
  showModal("Урок на паузе","<p>Если выйти, в следующий раз урок начнётся сначала. Ваш основной поход останется без изменений.</p>"+
    '<div class="guide">'+btn("settings","Настройки")+
    (lesson.checkpoint && screen==="battle"?btn("retrylesson","Повторить второй ход"):"")+"</div>",
    false,row([primary("close","Продолжить"),btn("leavelesson","Выйти из урока","secondary")]));
}
function restoreLessonTurn(){
  R=structuredClone(lesson.checkpoint);
  B=R.b;
  undo=null;
  selection={id:0};
  effects=[];
  cardMotion.clear();
}
function prepareLessonScreen(){
  if(R.mode==="lost"){
    restoreLessonTurn();
    showModal("Попробуйте ещё раз","<p>Вернулись к началу второго хода. У Гончей осталось всего 1 ОЗ. Попробуйте ударить картой или выбрать Рею для выстрела.</p>",false,primary("close","В бой"));
  }
  if(R.mode==="battle" && !guidedLesson() && !lesson.checkpoint)lesson.checkpoint=structuredClone(R);
  if(R.mode==="reward")R.offer=[52,0,50];
  if(R.mode==="relic")R.offer=[0,6,5];
}
function lessonRoute(){
  return btn("coach","Выберите соседнюю клетку. "+ic("boss")+" — цель пути.","route-link");
}
function lessonHelp(){
  if(busy)return;
  let title=lessonStages[lessonStage()], text="", action="";
  if(guidedLesson()){
    const step=exercises[lesson.step];
    title=lessonInstruction();
    text=step[2];
  } else if(screen==="battle"){
    title="Как победить Гончую";
    text="После хода врагов вы добрали карты. Попробуйте «Осколок» или выберите Рею и выстрелите в Гончую. Можно найти свой способ. Удерживайте карту или бойца, чтобы узнать подробности.";
    action=btn("retrylesson","Повторить второй ход","secondary");
  } else if(screen==="reward"){
    text="Выберите одну из трёх карт. Она останется в колоде до конца похода. В начале хода рука пополняется из колоды. Чем больше колода, тем реже приходит каждая карта. Можно отказаться от награды.";
  } else if(screen==="relic"){
    text="Кнопка с картами наверху открывает колоду. У реликвий нет цены в мане, и они не занимают место в руке. Выберите одну. Её можно найти в разделе «Свита и дары».";
  } else {
    text="Флажок — ваш отряд. Можно идти на одну клетку вверх, вниз, вправо или влево. Каждый шаг ускоряет пробуждение. При 100% придёт Пожиратель. Доберитесь до короны и победите хранителя, чтобы снять печать. За тремя печатями вас ждёт Судья.";
  }
  showModal(title,"<p>"+text+"</p>"+action,false,primary("close","Продолжить"));
}
function lessonInstruction(){
  if(lesson.step===12){
    const loss=allies().reduce((n,u)=>n+Math.max(0,u.hp-pred.health[u.id]),0);
    return "Прогноз потерь — "+loss+" ОЗ. Завершите ход.";
  }
  return exercises[lesson.step][1];
}
function lessonHint(){
  if(!lesson || busy)return;
  if(screen==="map"){
    $(".mapboard .flag")?.classList.add("teach");
    return;
  }
  if(screen!=="battle")return;
  const line=$("#hint");
  if(!guidedLesson())return;
  const [cmd]=exercises[lesson.step];
  const targets=cmd==="protect"?["card-0","card-2","cell-28"]:[cmd];
  root.querySelectorAll(".teach").forEach(e=>e.classList.remove("teach"));
  for(const key of targets)$('[data-a="'+key+'"]')?.classList.add("teach");
  $(".combat").classList.add("guided");
  line.innerHTML='<span class="lesson-text">'+lessonInstruction()+'</span>';
  line.classList.remove("lesson-error");
}
function lessonMistake(a){
  const cmd=exercises[lesson.step][0];
  const text=a==="end"?"Ещё рано. Сначала выполните выделенное действие.":
    a==="replace"?"Обмен станет доступен на следующем ходу.":
    cmd==="intent-3"?"Нужен портрет в ряду врагов, а не на поле.":
    cmd==="skill"?"Нажмите «Натиск» рядом со здоровьем героя.":
    cmd==="card-0"?"Выберите «Осколок» среди карт внизу.":
    cmd==="protect"?"Нажмите на Рею или выберите одну из двух карт щита.":
    cmd==="end"?"Теперь нажмите «Конец хода».":
    "Нажмите на клетку в золотой рамке.";
  const line=$("#hint");
  line.textContent=text;
  line.classList.add("lesson-error");
  line.scrollTop=0;
  clearTimeout(lesson.warning);
  lesson.warning=setTimeout(()=>{
    if(line.isConnected && line.classList.contains("lesson-error"))lessonHint();
  },2100);
}
function lessonDestination(i){
  const kind=R.map.tiles[i];
  showModal(marks[kind],"<p>"+mapHelp[kind]+"</p><p>Пробуждение вырастет с "+R.map.wake+"% до "+(R.map.wake+pace())+"%. При 100% придёт Пожиратель.</p><p>Сделайте шаг, чтобы закончить урок.</p>",false,
    row([btn("close","Назад","secondary"),primary("lessonmove-"+i,"Идти сюда")]));
}
function finishLesson(i){
  const kind=R.map.tiles[i], relicName=relics[R.relics[0]][0];
  travel(i);
  const summary="<p>"+lesson.reward+" Ваша реликвия — «"+relicName+"».</p>"+
    "<p>Первый шаг — «"+marks[kind]+"». Пробуждение выросло до "+R.map.wake+"%. В походе идите к короне, чтобы снять печать. Снимите три печати и найдите Судью.</p>"+
    "<p>Учебные награды останутся здесь. "+(save?"Можно продолжить свой поход.":"Выберите героя и начните свой поход.")+"</p>";
  leavePractice();
  showModal("Урок пройден",summary,false,primary("close","К героям"));
}
function advanceLesson(a){
  if(!lesson)return false;
  if(dialog.open){
    if(a==="leavelesson"){leavePractice();return true;}
    if(a==="retrylesson" && lesson.checkpoint){
      dialog.close();restoreLessonTurn();render();return true;
    }
    if(a.startsWith("lessonmove-") && screen==="map"){
      finishLesson(Number(a.split("-")[1]));return true;
    }
    return false;
  }
  if(busy)return true;
  if(a==="quitlesson" || a==="menu"){pauseLesson();return true;}
  if(a==="coach"){lessonHelp();return true;}
  if(screen==="reward" && (a.startsWith("pick-") || a==="skip")){
    lesson.reward=a==="skip"?"Колода не изменилась.":"Ваша новая карта — «"+cards[R.offer[Number(a.split("-")[1])]][0]+"».";
  }
  if(screen==="map" && a.startsWith("travel-")){
    const i=Number(a.split("-")[1]);
    if(cross(R.map.p).includes(i))lessonDestination(i);
    return true;
  }
  if(!guidedLesson())return false;
  if(["view","camera","help","sound","details","deck","log"].includes(a))return false;
  // Cancel an unplayed card or skill before undoing a committed action.
  const s=selection;
  if((s.skill || s.card!=null) && (["undo","reset"].includes(a) || (s.skill?a==="skill":a==="card-"+s.card))){
    lesson.step--;
    selection={id:s.id};
    render();
    return true;
  }
  if(a==="undo" && undo && lesson.before){
    lesson.step=lesson.before.step;
    selection=lesson.before.selection;
    lesson.before=null;
    return false;
  }
  const goal=exercises[lesson.step][0];
  if(a!==goal && !(goal==="protect" && ["card-0","card-2","cell-28"].includes(a))){
    lessonMistake(a);
    return true;
  }
  if(a.startsWith("cell-") && options[Number(a.split("-")[1])]){
    lesson.before={step:lesson.step,selection:{...s}};
  }
  lesson.step=goal==="protect" && a==="cell-28"?10:lesson.step+1;
  if(goal==="end"){
    endTurn();
    return true;
  }
  return false;
}
