"use strict";

// «Хроника рубежа»: the screens of the card mode on the tactical field.
const fieldMode = (() => {
  const F = fieldDuel, {cards, classes, story} = F;
  const state = () => library.field;
  let view = "chapters", chapter = 0, sel = {unit: null, card: null}, busy = false, pick = null, choice = null, inspect = null;
  const act = (key, text, cls = "nb-button", off = false, tip = "") => btn("fd-" + key, text, cls, tip, off);
  const gold = (key, text, off = false) => act(key, text, "primary", off);
  const heroName = (i) => heroes[classes[i].hero].name;
  const suitName = (n) => '<strong class="nb-suit nb-s' + n + '">' + F.suits[n] + "</strong>";

  function save() {
    commitLibrary();
    saveNative();
  }
  function open() {
    library.field ??= F.fresh();
    if (!F.valid(state())) {
      toast("Не удалось прочитать «Хронику рубежа». Начата новая хроника.");
      library.field = F.fresh();
    }
    const s = state();
    chapter = s.battle?.n ?? Math.min(s.cleared, story.chapters.length - 1);
    view = s.battle ? "battle" : s.picked || s.cleared ? "chapters" : "roster";
    sel = {unit: null, card: null};
    busy = false;
    screen = "field";
    render();
  }

  // Card text uses the same symbols as «Книга имён».
  function effect(e) {
    return [
      e.hit && e.hit + " урона", (e.block || e.chill) && "щит " + ((e.block || 0) + (e.chill || 0)), e.heal && "+" + e.heal + " ОЗ",
      e.spirit && "+" + e.spirit + " к духу", e.draw && "добор " + e.draw, e.mana && "+" + e.mana + " маны",
      e.burn && "ожог " + e.burn, e.scorch && "урон за ожог ×" + e.scorch, e.riposte && "удар щитом",
      e.echo && "урон за дух ×" + e.echo, e.grave && "урон за сброс", e.flame && "Огонь +4 до конца хода",
    ].filter(Boolean).join(" · ") || "без эффекта";
  }
  function picture(id) {
    const c = cards[id];
    return c.legend ? art(c.portrait) : miniature(c.art);
  }
  function kindText(id) {
    const c = cards[id];
    if (c.kind !== "unit") return F.kinds[c.kind];
    const look = F.profile(id), {atk, hp} = duels.summon(id, {chain: []});
    return "Существо " + atk + "/" + hp + " · шаг " + look.mv + " · дальность " + look.rng;
  }
  function cardFace(id, b) {
    const c = cards[id], e = b ? F.power(b, id) : c.base;
    return '<span class="fd-card nb-s' + c.suit + '">' + panelFrame + picture(id) +
      '<span class="price">' + ic("mana") + "<strong>" + (b ? F.price(b, id) : c.cost) + "</strong></span>" +
      "<b>" + c.name + "</b><small>" + suitName(c.suit) + " · " + kindText(id) + "</small>" +
      '<span class="effect">' + effect(e) + "</span>" +
      '<span class="fd-bonus">После ' + ["огня", "леса", "тени"][c.after] + ": " + effect(c.bonus) + "</span></span>";
  }

  // ——— Menus ———
  function bar(title) {
    return '<div class="nb-bar">' + act("back", "‹ " + (view === "chapters" ? "Режимы" : "Назад"), "nb-back") +
      "<b>" + title + "</b>" + act("rules", ic("menu") + " Правила", "nb-back") + "</div>";
  }
  function roster(s) {
    return bar("Выберите героя") + '<p class="fd-lead">Колода, умение и характер героя пришли из «Книги имён». На поле герой сам ходит и бьёт. Сменить героя можно между главами.</p>' +
      '<div class="fd-roster">' + classes.map((c, i) => {
        const L = F.leaders[i];
        return act("hero-" + i, likeness(c.hero) + '<span class="fd-info"><b>' + heroName(i) + "</b><small>" + c.title + "</small>" +
          '<span class="fd-stats">' + stat("heart", c.hp, "Здоровье") + stat("sword", L.atk, "Атака") + stat("move", L.mv, "Шаг") + stat("bow", L.rng, "Дальность") + "</span>" +
          "<span>" + c.trait + "</span><span><b>" + c.skill + ".</b> " + c.tip + "</span></span>", "nb-button fd-hero" + (i === s.active ? " chosen" : ""));
      }).join("") + "</div>";
  }
  function chapters(s) {
    const c = F.page(s, chapter), cleared = chapter < s.cleared;
    const list = story.chapters.map((_, n) => {
      const p = F.page(s, n), open = n <= s.cleared && n < story.chapters.length;
      return act("chapter-" + n, '<em>' + (n + 1) + "</em><span>" + (open ? p.title : "Глава скрыта") + "</span>" + (n < s.cleared ? ic("check") : ""),
        "nb-button fd-step" + (n === chapter ? " current" : ""), !open);
    }).join("");
    const deck = s.decks[s.active];
    const ending = s.done ? '<div class="fd-ending"><h3>Эпилог</h3><p>' + story.endings[s.choices[5] ?? 0] + "</p></div>" : "";
    return bar("Хроника рубежа") + '<div class="fd-chapters"><nav class="fd-steps">' + list + "</nav>" +
      '<article class="fd-page">' + painting(c.art, c.title) + '<div class="fd-text"><small>Глава ' + (chapter + 1) + (cleared ? " · пройдена" : "") + "</small><h3>" + c.title + "</h3>" +
      "<p>" + c.intro + "</p>" + '<p class="fd-foe">' + art(c.pic) + "<span><b>" + c.foe + "</b><small>" + ic("heart") + c.hp + " " + ic("sword") + c.atk + " " + ic("move") + c.mv + " " + ic("bow") + c.rng +
      (c.roam ? " · выходит в бой" : " · держит знамя") + "</small></span></p>" + '<p class="fd-tip">' + c.tip + "</p>" + ending + "</div>" +
      '<div class="fd-actions">' + gold("start", "В бой " + ic("next"), deck.length !== F.size) +
      act("deck", ic("deck") + " Колода " + deck.length + "/" + F.size) + act("heroes", likeness(classes[s.active].hero) + " " + heroName(s.active), "nb-button fd-who") + "</div></article></div>";
  }
  function deckView(s) {
    const d = s.decks[s.active];
    const all = cards.map((_, id) => id).filter((id) => F.available(s, id));
    return bar("Колода · " + heroName(s.active)) +
      '<p class="fd-lead">Нажмите карту в колоде, чтобы убрать её, и карту из коллекции, чтобы добавить. Нужно ' + F.size + " карт, не больше двух копий.</p>" +
      "<h3>В колоде " + d.length + " / " + F.size + '</h3><div class="fd-grid">' +
      d.slice().sort((a, b) => cards[a].cost - cards[b].cost || a - b).map((id) => act("remove-" + id, cardFace(id), "fd-pick")).join("") + "</div>" +
      '<h3>Коллекция</h3><div class="fd-grid">' + all.map((id) => {
        const n = F.count(d, id), full = n >= F.cap(id) || d.length >= F.size;
        return act("add-" + id, cardFace(id) + "<i>" + n + "/" + F.cap(id) + "</i>", "fd-pick" + (n ? " owned" : ""), full);
      }).join("") + "</div>";
  }
  function rules() {
    showModal("Правила · Хроника рубежа",
      "<p><b>Цель.</b> Сразите вражеского героя. Если падёт ваш герой, главу можно переиграть.</p>" +
      "<p><b>Ход.</b> В начале хода мана восстанавливается: 3 на первом ходу, затем на 1 больше, до 5. Вы добираете до трёх карт, в руке помещается пять. Четвёртая и следующие карты хода стоят на 1 больше.</p>" +
      "<p><b>Существа.</b> Выберите карту и свободную клетку в первых двух столбцах или рядом с героем. Существо вступает в бой со следующего хода. Огонь ходит на 2 клетки, Лес на 1 и крепче, Тень стреляет на 2 клетки.</p>" +
      "<p><b>Шаг и удар.</b> Выберите своего бойца: бирюзовые клетки — шаг, красные — удар. Каждый боец делает шаг и удар раз за ход. После удара ходить нельзя. Если вы стоите в досягаемости цели, она отвечает ударом.</p>" +
      "<p><b>Чары.</b> Урон чар выбирает любую вражескую цель. Щит, лечение и мана достаются герою. Дух и проклятия бьют вражеского героя в конце каждого вашего хода, ожог слабеет на 1 за ход. Артефакт даёт 2 щита в конце хода, ловушка снижает сильный удар по герою на 3 и ранит нападающего.</p>" +
      "<p><b>Связки.</b> Как в «Книге имён»: карта после нужной масти получает бонус, первые три карты хода складываются в тройку, у героя есть черта и одно умение на бой.</p>" +
      "<p><b>Поле.</b> Стены не пропускают. Горящая плита ранит бойца, который заканчивает на ней ход. Герой на плите маны получает 1 лишнюю ману в начале хода.</p>");
  }

  // ——— Battle ———
  const battle = () => state().battle;
  const mine = (u) => u && u.side === 0;
  function options(b) {
    const out = {};
    if (busy || !F.live(b) || b.phase !== "player") return out;
    if (sel.card != null) {
      for (const p of F.targets(b, b.sides[0].hand[sel.card])) out[p] = "cast";
      return out;
    }
    const u = b.units[sel.unit];
    if (!mine(u) || u.hp <= 0) return out;
    if (F.canMove(u)) for (const p of F.reach(b, u)) out[p] = "walk";
    if (F.canAttack(u)) for (const v of F.inRange(b, u)) out[v.p] = "attack";
    return out;
  }
  function land() {
    return F.page(state(), battle()?.n ?? chapter).land;
  }
  function portraitOf(u) {
    return u.hero ? likeness(classes[battle().role].hero) : art(u.pic);
  }
  // The arena paints the same scene as the flat board.
  const scene = {
    units: () => battle()?.units ?? [],
    terrain: () => battle()?.terrain ?? [],
    land,
    reachable: (u, parents) => F.reach(battle(), u, parents),
    portrait: portraitOf,
    hero: () => classes[battle().role].hero,
    color: () => heroes[classes[battle().role].hero].color,
    selected: () => sel.unit ?? -1,
    busy: () => busy,
    effects: () => battle()?.fx ?? [],
    scene: () => battle(),
  };
  function slabOf(p, t) {
    const col = F.px(p) === 0 ? 0 : F.px(p) === 8 ? 2 : 1, row = F.py(p) === 0 ? 0 : F.py(p) === 5 ? 2 : 1;
    const corner = row !== 1 && col !== 1, inlay = corner || t === "mana";
    const plain = (p * 7 + F.py(p) * 5 + land()) % 11 < 6;
    const sheet = inlay ? 4 : plain ? 2 : 3, n = inlay ? 2 : 3;
    const slot = inlay ? (corner ? 0 : 1) : plain ? (11 * F.px(p) + 7 * F.py(p) + 5 * land()) % 9 : row * 3 + col;
    return `<i class="slab glyph sheet${sheet}" style="background-size:${n * 100}% ${n * 100}%;background-position:${slot % n * 100 / (n - 1)}% ${Math.floor(slot / n) * 100 / (n - 1)}%"></i>`;
  }
  function piece(u) {
    return '<span data-piece="' + u.id + '" class="unit ' + (u.foe ? "enemy" : u.hero ? "leader" : "ally") + (!u.foe && u.used && u.moved ? " spent" : "") + '">' +
      portraitOf(u) + '<b class="pow" title="Атака">' + ic("attackMedal") + u.atk + '</b><b class="hp" title="Здоровье">' + ic("healthMedal") + u.hp + "</b>" +
      (u.shield ? '<small class="ward">' + ic("shield") + u.shield + "</small>" : "") + "</span>";
  }
  function cell(b, p, opts) {
    const u = F.at(b, p), t = b.terrain[p];
    const cls = "cell " + t + " " + (opts[p] || "") + (u && u.id === sel.unit ? " selected" : "");
    const label = (u ? u.name + ", атака " + u.atk + ", здоровье " + u.hp + ". " : "") +
      ({walk: "Можно пройти. ", attack: "Можно атаковать. ", cast: "Можно применить. "}[opts[p]] || "") +
      (ground[t]?.[0] ?? "") + ", " + (F.px(p) + 1) + " × " + (F.py(p) + 1);
    return btn("fd-cell-" + p, arena.enabled ? "" : slabOf(p, t) + (t !== "floor" ? ic(t) : "") + (u ? piece(u) : ""), cls, "", false, label);
  }
  function unitInfo(b, u) {
    if (!u) return "";
    const sideName = u.foe ? "Враг" : "Ваш боец";
    const card = u.card != null ? cards[u.card] : null;
    return '<div class="fd-unit">' + portraitOf(u) + "<b>" + u.name + "</b><small>" + sideName + (card ? " · " + suitName(card.suit) : u.lead ? " · герой" : "") + "</small>" +
      '<span class="fd-stats">' + stat("heart", u.hp + "/" + u.max, "Здоровье") + stat("sword", u.atk, "Атака") + stat("move", u.mv, "Шаг") + stat("bow", u.rng, "Дальность") +
      (u.shield ? stat("shield", u.shield, "Щит") : "") + "</span>" +
      (!u.foe ? '<span class="fd-flags">' + (u.fresh ? "Вступит в бой со следующего хода" : (u.moved ? "Шаг сделан" : "Шаг доступен") + " · " + (u.used ? "Удар сделан" : "Удар доступен")) + "</span>" : "") +
      "</div>";
  }
  function statusLine(b) {
    if (busy || b.phase !== "player") return "Ход врага";
    if (sel.card != null) {
      const id = b.sides[0].hand[sel.card];
      if (cards[id].kind === "unit") return "Выберите клетку для существа";
      return F.needsTarget(b, id) ? "Выберите вражескую цель" : "Нажмите «Применить»";
    }
    if (sel.unit != null && mine(b.units[sel.unit])) return "Шаг или удар";
    return "Ваш ход";
  }
  function sidePanel(b, side) {
    const s = b.sides[side], L = F.lead(b, side);
    const marks = [s.spirit && ic("star") + " дух " + s.spirit, s.curse && ic("skull") + " проклятие " + s.curse,
      s.burn && ic("will") + " ожог " + s.burn, s.relic && ic("shield") + " артефакт", s.traps && ic("ice") + " ловушки " + s.traps].filter(Boolean);
    return "<h3>" + (side ? "Противник" : "Вы") + "</h3>" + '<div class="fd-chief">' + portraitOf(L) + "<span><b>" + L.name + "</b>" +
      '<span class="fd-life"><i style="width:' + 100 * L.hp / L.max + '%"></i><em>' + L.hp + " / " + L.max + (L.shield ? " · щит " + L.shield : "") + "</em></span></span></div>" +
      (marks.length ? '<p class="fd-marks">' + marks.join(" · ") + "</p>" : "") +
      (side ? '<p class="fd-marks">' + ic("deck") + " в руке " + s.hand.length + " · колода " + s.pile.length + "</p>" : "");
  }
  function handCard(b, id, j) {
    const me = b.sides[0], n = F.price(b, id), lit = me.last === cards[id].after;
    const c = cards[id];
    return btn("fd-card-" + j, panelFrame + picture(id) + (lit ? '<span class="combo-star" aria-hidden="true">★</span>' : "") +
      '<span class="price">' + ic("mana") + "<strong>" + n + "</strong></span><b>" + c.name + '</b><span class="effect">' +
      (c.kind === "unit" ? (({atk, hp}) => ic("sword") + atk + " " + ic("heart") + hp + " · ")(duels.summon(id, {chain: me.chain})) : "") + effect(F.power(b, id)) + "</span>",
      "card fd-hand c" + cards[id].suit + (j === sel.card ? " picked" : "") + (n > me.mana ? " expensive" : ""), "", false,
      cards[id].name + " · Мана " + n + ". " + effect(F.power(b, id)), j === sel.card);
  }
  function duel(s, b) {
    const c = F.page(s, b.n), opts = options(b), me = b.sides[0];
    const picked = sel.card != null ? me.hand[sel.card] : null;
    const shown = b.units[sel.unit] ?? (inspect != null ? b.units[inspect] : null);
    const canSkill = !me.used && b.phase === "player" && !busy && F.skill(b);
    return '<section class="combat fd-combat ' + (arena.enabled ? "depth" : "") + '">' +
      '<aside class="left c' + classes[b.role].hero % 4 + '">' + panelFrame + sidePanel(b, 0) +
      '<div class="passive"><b>' + classes[b.role].title + "</b><p>" + classes[b.role].trait + "</p></div>" +
      btn("fd-skill", "<b>" + classes[b.role].skill + "</b>", "ability", classes[b.role].tip, !canSkill, classes[b.role].skill + ". " + classes[b.role].tip) +
      '<div class="skill-info"><p>' + (me.used ? "Умение уже использовано в этом бою." : classes[b.role].tip) + "</p></div>" + unitInfo(b, shown) + "</aside>" +
      '<div class="center"><div class="combathead"><span><b>' + statusLine(b) + "</b><small>Ход " + b.turn + "</small></span>" +
      act("menu", "‹ Главы", "undo", false, "Вернуться к главам") +
      '<div class="camera-switch" role="group" aria-label="Вид поля">' + ironFrame +
      ["2D", "3D"].map((label, i) => {
        const current = arena.enabled === Boolean(i);
        return btn(current ? "fd-view" : "fd-camera", label, "camera", i ? "Объёмный вид" : "Вид сверху", current, i ? "Объёмный вид" : "Вид сверху", current);
      }).join("") + "</div></div>" +
      '<div class="field-window">' + (arena.enabled ? '<div class="arena"><canvas width="1500" height="862" aria-hidden="true"></canvas>' : '<div class="board">') +
      Array.from({length: F.cols * F.rows}, (_, p) => cell(b, p, opts)).join("") + "</div></div>" +
      '<div class="hint" aria-live="polite">' + c.title + " · " + c.foe + "</div></div>" +
      '<aside class="right">' + panelFrame + sidePanel(b, 1) + '<p class="fd-tip">' + c.tip + "</p>" +
      '<div class="fd-log">' + b.log.slice(-6).map((t) => "<p>" + t + "</p>").join("") + "</div></aside></section>" +
      '<div class="bottom"><div class="resources"><div class="pools">' + stat("mana", me.mana, "Мана") + "<span>Мана</span>" + "</div>" +
      act("swap", '<span class="swap-full">Заменить карту</span><span class="swap-short">Обмен</span>', "replace", me.swapped || sel.card == null || busy, "Сбросить выбранную карту и взять новую. Раз за ход.") +
      (picked != null && cards[picked].kind !== "unit" && !F.needsTarget(b, picked) ? act("apply", "Применить", "primary", busy) : "") +
      "<small>" + (me.swapped ? "Замена использована" : "Одна замена за ход") + "</small></div>" +
      '<div class="hand">' + me.hand.map((id, j) => handCard(b, id, j)).join("") + "</div>" +
      '<div class="finish">' + act("end", busy ? "Ход врага" : "Конец хода", "primary", busy || b.phase !== "player") +
      '<small><span class="draw-pile">' + ic("deck") + " Колода " + me.pile.length + '</span><span class="discard-pile">' + ic("swap") + " Сброс " + me.discard.length + "</span></small></div></div>";
  }
  function result(s, b) {
    const c = F.page(s, b.n), won = F.lead(b, 1).hp <= 0, first = b.n === s.cleared;
    const offer = won && first ? F.rewards(s, b.n) : [];
    const base = story.chapters[b.n];
    const needChoice = won && first && base.choice;
    const last = b.n === story.chapters.length - 1;
    const text = won ? (last ? story.endings[s.choices[5] ?? 0] : c.win) : "Ваш герой падает. Рубеж ещё держится: соберитесь с силами и попробуйте снова.";
    return '<div class="fd-result">' + painting(c.art, c.title) + '<div class="fd-text"><small>Глава ' + (b.n + 1) + "</small><h2>" + (won ? "Победа" : "Поражение") + "</h2><p>" + text + "</p>" +
      (offer.length ? "<h3>Награда · выберите карту</h3>" + '<div class="fd-grid">' + offer.map((id) => act("reward-" + id, cardFace(id), "fd-pick" + (pick === id ? " chosen" : ""))).join("") + "</div>" : "") +
      (needChoice ? "<h3>Куда дальше?</h3>" + '<div class="fd-choice">' + base.choice.map((t, i) => act("choice-" + i, t, "nb-button" + (choice === i ? " chosen" : ""))).join("") + "</div>" : "") +
      '<div class="fd-actions">' + (won ? gold("claim", last ? "Завершить хронику" : "Дальше " + ic("next"), (offer.length && pick == null) || (needChoice && choice == null)) :
        gold("retry", "Ещё раз") + act("leave", "К главам")) + "</div></div></div>";
  }

  function render() {
    const s = state(), b = s.battle;
    const fighting = view === "battle" && b && F.live(b);
    arena.use(fighting ? scene : null);
    document.body.classList.add("playing");
    root.innerHTML = fighting ? duel(s, b) : '<section class="nb fd fd-screen-' + view + '">' +
      (view === "battle" && b ? result(s, b) : view === "roster" ? roster(s) : view === "deck" ? deckView(s) : chapters(s)) + "</section>";
    if (fighting) {
      arena.refresh();
      const fx = arena.enabled ? [] : b.fx || [];
      const count = {};
      for (const f of fx) {
        const el = document.createElement("em");
        el.textContent = f.msg;
        el.style.color = f.color;
        el.style.animationDelay = arena.impactDelay + (count[f.p] || 0) * 130 + "ms";
        count[f.p] = (count[f.p] || 0) + 1;
        root.querySelector('[data-a="fd-cell-' + f.p + '"]')?.append(el);
      }
    }
  }
  // Every visible action goes through the arena so the move, hit and fall are animated in both views.
  function perform(fn, kind, id, target) {
    const b = battle();
    arena.beginAction(id, kind, target);
    const ok = fn();
    if (!ok) {
      arena.finishAction();
      return false;
    }
    const time = arena.finishAction();
    b.fx = b.fx || [];
    render();
    b.fx = [];
    return time || 1;
  }
  function after(b) {
    if (!F.live(b)) {
      sel = {unit: null, card: null};
      pick = choice = null;
      save();
      setTimeout(render, 650);
    } else save();
  }
  function enemyTurn() {
    const b = battle();
    if (!b || b.phase !== "enemy") {
      busy = false;
      save();
      return render();
    }
    // Rehearse the step on a copy to learn which figure moves, then play it for real.
    const probe = JSON.parse(JSON.stringify(b));
    const step = F.enemyStep(probe);
    if (!step) {
      F.enemyStep(b);
      busy = false;
      after(b);
      return render();
    }
    const kind = step.kind === "enemy" ? "walk" : step.kind === "attack" ? "attack" : "cast";
    const target = step.kind === "summon" ? probe.units[step.id].p : step.target;
    const time = perform(() => {
      F.enemyStep(b);
      return true;
    }, kind, step.kind === "summon" ? F.lead(b, 1).id : step.id, target);
    if (!F.live(b)) {
      busy = false;
      return after(b);
    }
    setTimeout(enemyTurn, Math.max(260, Math.min(1100, time + 120)));
  }
  function clickCell(b, p) {
    const opts = options(b), u = F.at(b, p);
    if (sel.card != null) {
      const id = b.sides[0].hand[sel.card];
      if (opts[p] !== "cast") {
        sel.card = null;
        return render();
      }
      const summon = cards[id].kind === "unit", index = sel.card;
      sel.card = null;
      perform(() => F.play(b, index, p), "cast", F.lead(b, 0).id, p);
      if (summon) sel.unit = null;
      return after(b);
    }
    const me = b.units[sel.unit];
    if (mine(me) && opts[p] === "walk") {
      perform(() => F.move(b, me.id, p), "walk", me.id, p);
      return after(b);
    }
    if (mine(me) && opts[p] === "attack") {
      perform(() => F.attack(b, me.id, p), "attack", me.id, p);
      return after(b);
    }
    if (u && mine(u)) sel.unit = u.id === sel.unit ? null : u.id;
    else {
      sel.unit = null;
      inspect = u ? u.id : null;
    }
    render();
  }
  function handle(cmd, i) {
    const s = state(), b = s.battle;
    if (cmd === "rules") return rules();
    if (cmd === "back") {
      if (view === "deck" || view === "roster") {
        view = "chapters";
        return render();
      }
      if (view === "battle" && b) {
        view = "chapters";
        sel = {unit: null, card: null};
        return render();
      }
      screen = "home";
      pickingMode = true;
      arena.use(null);
      return window.render();
    }
    if (view === "roster" && cmd === "hero" && F.changeHero(s, i)) {
      s.picked = true;
      view = "chapters";
      save();
      return render();
    }
    if (view === "chapters") {
      if (cmd === "heroes") {
        view = "roster";
        return render();
      }
      if (cmd === "chapter" && i <= s.cleared && i < story.chapters.length) {
        chapter = i;
        return render();
      }
      if (cmd === "deck") {
        view = "deck";
        return render();
      }
      if (cmd === "start") {
        if (b) {
          view = "battle";
          return render();
        }
        if (!F.start(s, chapter)) return toast("В колоде должно быть " + F.size + " карт.");
        view = "battle";
        sel = {unit: null, card: null};
        inspect = null;
        save();
        return render();
      }
    }
    if (view === "deck") {
      if (cmd === "remove" && F.edit(s, null, i)) {
        save();
        return render();
      }
      if (cmd === "add" && F.edit(s, i, null)) {
        save();
        return render();
      }
    }
    if (view !== "battle" || !b) return;
    if (!F.live(b)) {
      if (cmd === "reward") {
        pick = i;
        return render();
      }
      if (cmd === "choice") {
        choice = i;
        return render();
      }
      if (cmd === "claim" && F.claim(s, pick, choice)) {
        chapter = Math.min(s.cleared, story.chapters.length - 1);
        pick = choice = null;
        view = "chapters";
        save();
        return render();
      }
      if (cmd === "retry") {
        const n = b.n;
        F.retreat(s);
        F.start(s, n);
        save();
        return render();
      }
      if (cmd === "leave") {
        F.retreat(s);
        view = "chapters";
        save();
        return render();
      }
      return;
    }
    if (cmd === "menu") {
      view = "chapters";
      return render();
    }
    if (cmd === "camera" || cmd === "view") {
      if (cmd === "camera") arena.toggle();
      return render();
    }
    if (busy || b.phase !== "player") return;
    if (cmd === "cell") return clickCell(b, i);
    if (cmd === "card") {
      const id = b.sides[0].hand[i];
      if (id == null) return;
      if (sel.card === i) sel.card = null;
      else if (F.price(b, id) > b.sides[0].mana) {
        sel.card = null;
        toast("Не хватает маны: нужно " + F.price(b, id) + ".");
      } else {
        sel.card = i;
        sel.unit = null;
        if (!F.targets(b, id).length && cards[id].kind === "unit") toast("Нет свободной клетки рядом с героем.");
      }
      return render();
    }
    if (cmd === "apply" && sel.card != null) {
      const index = sel.card;
      sel.card = null;
      perform(() => F.play(b, index, null), "cast", F.lead(b, 0).id, null);
      return after(b);
    }
    if (cmd === "swap" && sel.card != null && F.swap(b, sel.card)) {
      sel.card = null;
      save();
      return render();
    }
    if (cmd === "skill") {
      perform(() => F.cast(b), "cast", F.lead(b, 0).id, F.lead(b, 1).p);
      return after(b);
    }
    if (cmd === "end") {
      sel = {unit: null, card: null};
      inspect = null;
      busy = true;
      perform(() => F.end(b), "cast", F.lead(b, 0).id, null);
      if (!F.live(b)) {
        busy = false;
        return after(b);
      }
      setTimeout(enemyTurn, 450);
    }
  }
  return {open, render, handle, get busy() { return busy; }};
})();
