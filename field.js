"use strict";

// «Хроника рубежа»: the screens of the card mode on the tactical field.
const fieldMode = (() => {
  const F = fieldDuel,
    { cards, classes, story } = F;
  const state = () => library.field;
  let view = "chapters",
    chapter = 0,
    sel = { unit: null, card: null },
    busy = false,
    pick = null,
    choice = null,
    step = 0,
    inspect = null,
    deckSuit = 0,
    deckKind = 0,
    shownView = "";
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
    const s = F.upgrade(state());
    if (s.battle?.phase === "enemy" && F.live(s.battle)) {
      while (F.enemyStep(s.battle)) {}
      save();
    }
    chapter = s.battle?.n ?? Math.min(s.cleared, story.chapters.length - 1);
    view = s.battle ? "battle" : s.picked || s.cleared ? "chapters" : "roster";
    pick = choice = null;
    step = 0;
    reset();
    busy = false;
    screen = "field";
    render();
  }

  // Card text uses the same symbols as «Книга имён».
  function effect(e) {
    return (
      [
        e.hit && e.hit + " урона",
        (e.block || e.chill) && "щит " + ((e.block || 0) + (e.chill || 0)),
        e.heal && "+" + e.heal + " ОЗ",
        e.spirit && "+" + e.spirit + " к духу",
        e.draw && "добор " + e.draw,
        e.mana && "+" + e.mana + " маны",
        e.burn && "ожог " + e.burn,
        e.scorch && "урон за ожог ×" + e.scorch,
        e.riposte && "удар щитом",
        e.echo && "урон за дух ×" + e.echo,
        e.grave && "урон за сброс",
        e.flame && "Огонь +4 до конца хода",
      ]
        .filter(Boolean)
        .join(" · ") || "без эффекта"
    );
  }
  function picture(id) {
    const c = cards[id];
    return c.legend ? art(c.portrait) : miniature(c.art);
  }
  function kindText(id) {
    const c = cards[id];
    if (c.kind !== "unit")
      return (
        F.kinds[c.kind] + (c.aim === "global" ? " · всё поле" : c.aim === "self" ? "" : " · до " + F.castRange(id) + " кл.")
      );
    const look = F.profile(id),
      { atk, hp } = F.stats(id);
    return (
      "Существо " + atk + "/" + hp + " · шаг " + look.mv + " · дальность " + (["owl", "scout"].includes(c.op) ? 3 : look.rng)
    );
  }
  function cardFace(id, b) {
    const c = cards[id],
      e = b ? F.power(b, id) : c.base;
    return (
      '<span class="fd-card nb-s' +
      c.suit +
      '">' +
      panelFrame +
      picture(id) +
      '<span class="price">' +
      ic("mana") +
      "<strong>" +
      (b ? F.price(b, id) : c.cost) +
      "</strong></span>" +
      "<b>" +
      c.name +
      "</b><small>" +
      suitName(c.suit) +
      " · " +
      kindText(id) +
      "</small>" +
      '<span class="effect">' +
      (c.op ? c.text : effect(e)) +
      "</span>" +
      '<span class="fd-bonus nb-s' +
      c.after +
      '">После ' +
      ["огня", "леса", "тени"][c.after] +
      ": " +
      effect(c.bonus) +
      "</span></span>"
    );
  }

  // ——— Menus ———
  function bar(title) {
    return (
      '<div class="nb-bar">' +
      act("back", "‹ " + (view === "chapters" ? "Режимы" : "Назад"), "nb-back") +
      "<b>" +
      title +
      "</b>" +
      act("rules", ic("book"), "round", false, "Правила") +
      "</div>"
    );
  }
  function roster(s) {
    const i = s.active,
      c = classes[i],
      L = F.leaders[i];
    return (
      bar("Выберите героя") +
      '<div class="nb-portraits">' +
      classes
        .map((r, n) =>
          act(
            "hero-" + n,
            likeness(r.hero) + "<span><b>" + heroName(n) + "</b><small>" + r.title + "</small></span>",
            "nb-hero" + (n === i ? " nb-current" : ""),
          ),
        )
        .join("") +
      '</div><div class="nb-about"><h2>' +
      heroName(i) +
      '</h2><p class="fd-stats">' +
      stat("heart", c.hp, "Здоровье") +
      stat("sword", L.atk, "Атака") +
      stat("move", L.mv, "Шаг") +
      stat("bow", L.rng, "Дальность") +
      "</p>" +
      motive(c.hero) +
      '<p class="hero-style">' +
      c.style +
      " · " +
      act("about", "Подробнее", "nb-link") +
      '</p></div><div class="nb-actions">' +
      gold("enter", s.picked || s.cleared ? "К главам" : "Начать хронику") +
      "</div>"
    );
  }
  function about(i) {
    const c = classes[i];
    showModal(
      heroName(i),
      '<div class="duel-profile">' +
        likeness(c.hero) +
        "<div><h3>" +
        F.kit.roles[i][0] +
        "</h3><p>" +
        F.kit.roles[i][1] +
        "</p><p>" +
        c.trait +
        '</p></div></div><div class="skill-page"><h3>' +
        ic("will") +
        c.skill +
        " · раз за бой</h3><p>" +
        c.tip +
        "</p></div>",
    );
  }
  const levelNames = ["Ученик", "Тактик", "Стратег"];
  // Before the first victory the chapter holds only the story, the hero and the battle.
  const beginner = (s) => !s.cleared && s.decks[s.active].length === F.size;
  function chapters(s) {
    const c = F.page(s, chapter),
      cleared = chapter < s.cleared,
      b = s.battle;
    const a = Math.floor(chapter / 8);
    const list = story.chapters
      .map((_, n) => {
        if (Math.floor(n / 8) !== a) return "";
        const p = F.page(s, n),
          open = n <= s.cleared;
        return act(
          "chapter-" + n,
          "<em>" +
            (n + 1) +
            "</em><span>" +
            (open ? p.title : "Глава скрыта") +
            "</span>" +
            (n < s.cleared ? ic("check") : ""),
          "nb-button fd-step" + (n === chapter ? " current" : ""),
          !open,
        );
      })
      .join("");
    const tabs = story.acts
      .map((name, i) =>
        act(
          "act-" + i,
          ["I", "II", "III", "IV"][i] + " · " + name,
          "nb-button" + (i === a ? " chosen" : ""),
          i * 8 > s.cleared,
        ),
      )
      .join("");
    const epilogue =
      chapter === 7 && cleared
        ? story.endings[s.choices[5] ?? 0]
        : chapter === 31 && s.done
          ? story.finales[s.choices[28] ?? 0]
          : null;
    const deck = s.decks[s.active];
    const actions = b
      ? gold("start", "Вернуться · " + F.info(b).title) + act("abandon", "Покинуть бой")
      : gold("start", "В бой " + ic("next"), deck.length !== F.size) +
        (beginner(s) ? "" : act("deck", ic("deck") + " Колода " + deck.length + "/12"));
    const more = b
      ? ""
      : '<div class="fd-actions fd-more">' +
        act("heroes", likeness(classes[s.active].hero) + " " + heroName(s.active), "nb-button fd-who") +
        (beginner(s) ? "" : act("talents", "Таланты") + act("extra", "Испытания")) +
        (beginner(s) && s.difficulty === 1 ? "" : act("level", "Сложность · " + levelNames[s.difficulty])) +
        "</div>";
    return (
      bar("Хроника рубежа") +
      (beginner(s) ? "" : '<div class="fd-acts">' + tabs + "</div>") +
      '<div class="fd-chapters"><nav class="fd-steps">' +
      list +
      '</nav><article class="fd-page">' +
      painting(c.art, c.title) +
      '<div class="fd-text"><small>Глава ' +
      (chapter + 1) +
      (cleared ? " · пройдена" : "") +
      "</small><h3>" +
      c.title +
      "</h3><p>" +
      c.intro +
      '</p><p class="fd-foe">' +
      art(c.pic) +
      "<span><b>" +
      c.foe +
      "</b><small>" +
      ic("heart") +
      c.hp +
      " " +
      ic("sword") +
      c.atk +
      " " +
      ic("move") +
      c.mv +
      " " +
      ic("bow") +
      c.rng +
      "</small></span></p>" +
      '<p class="fd-tip">' +
      (c.goal && c.goal !== "duel" ? story.goals[c.goal] + " " : "") +
      (c.boss ? story.bosses[a][1] + (chapter > 7 ? " " + c.tip : "") : c.tip === story.goals[c.goal] ? "" : c.tip) +
      "</p>" +
      (epilogue ? '<div class="fd-ending"><h3>Эпилог</h3>' + epilogue + "</div>" : "") +
      '</div><div class="fd-actions fd-go">' +
      actions +
      "</div>" +
      more +
      "</article></div>"
    );
  }
  function talents(s) {
    const role = s.active,
      perks = s.talents[role];
    return (
      bar(heroName(role)) +
      '<p class="fd-lead">' +
      F.kit.roles[role].join(" · ") +
      "</p>" +
      [2, 6, 12]
        .map(
          (n, j) =>
            "<h3>" +
            (j + 1) +
            " круг · " +
            (s.cleared < n ? "после главы " + n : "выберите один талант") +
            "</h3>" +
            '<div class="fd-choice">' +
            [j * 2, j * 2 + 1]
              .map((i) =>
                act("train-" + i, F.kit.talents[role][i], "nb-button" + (perks[j] === i ? " chosen" : ""), s.cleared < n),
              )
              .join("") +
            "</div>",
        )
        .join("") +
      "<p>Между боями выбор можно поменять бесплатно. У каждого героя свой набор талантов.</p>"
    );
  }
  function trials(s) {
    return (
      bar("Испытания") +
      '<div class="fd-roster">' +
      story.extras
        .map((c, i) => {
          const locked = c.unlock > s.cleared;
          const title = i < 3 ? "Тайный босс" : i === 6 ? "Оборона" : "Испытание";
          return act(
            "trial-" + i,
            art(c.pic) +
              '<span class="fd-info"><small>' +
              title +
              (s.records.includes(i) ? " · пройдено" : "") +
              "</small><b>" +
              (locked ? "После главы " + c.unlock : c.title) +
              "</b>" +
              (locked ? "" : story.goals[c.goal] + " " + (c.boss ? story.bosses[c.phase][1] : c.limit || "")) +
              "<small>" +
              (i < 3 ? "Легенда · " + cards[147 + i].name : i === 6 ? "Рекорд · " + s.best + " ходов" : "") +
              "</small></span>",
            "nb-button fd-hero",
            locked || s.decks[s.active].length !== 12,
          );
        })
        .join("") +
      "</div>" +
      (s.decks[s.active].length !== 12 ? "<p>Для боя нужно 12 карт.</p>" : "")
    );
  }
  const kindKeys = Object.keys(F.kinds);
  function deckView(s) {
    const d = s.decks[s.active];
    const unique = [...new Set(d)].sort((a, b) => cards[a].cost - cards[b].cost || a - b);
    const all = cards
      .map((_, id) => id)
      .filter(
        (id) =>
          F.available(s, id) &&
          (!deckSuit || cards[id].suit === deckSuit - 1) &&
          (!deckKind || cards[id].kind === kindKeys[deckKind - 1]),
      );
    const tabs = (key, names, now) =>
      '<div class="nb-tabs">' +
      names.map((name, i) => act(key + "-" + i, name, "nb-link" + (i === now ? " nb-on" : ""))).join("") +
      "</div>";
    return (
      bar("Колода · " + heroName(s.active)) +
      '<h3 class="fd-total">В колоде ' +
      d.length +
      " / " +
      F.size +
      "<small>" +
      F.suits.map((_, i) => suitName(i) + " " + d.filter((id) => cards[id].suit === i).length).join(" · ") +
      "</small></h3>" +
      '<div class="fd-list">' +
      unique
        .map((id) =>
          act(
            "remove-" + id,
            picture(id) +
              '<span class="fd-cost">' +
              ic("mana") +
              cards[id].cost +
              "</span><b>" +
              cards[id].name +
              "</b><em>×" +
              F.count(d, id) +
              "</em>",
            "nb-button fd-chip nb-s" + cards[id].suit,
            false,
            "Убрать · " + cards[id].name,
          ),
        )
        .join("") +
      "</div>" +
      '<p class="fd-lead">' +
      (d.length < F.size
        ? "Добавьте ещё " + (F.size - d.length) + ". Не больше двух копий карты."
        : "Нажмите на карту в списке, чтобы убрать её и освободить место.") +
      "</p>" +
      '<div class="nb-toolbar">' +
      tabs("suit", ["Все масти", ...F.suits], deckSuit) +
      tabs("kind", ["Все типы", ...kindKeys.map((k) => F.kinds[k])], deckKind) +
      '</div><div class="fd-grid">' +
      all
        .map((id) => {
          const n = F.count(d, id),
            full = n >= F.cap(id) || d.length >= F.size;
          return act(
            "add-" + id,
            cardFace(id) + "<i>" + n + "/" + F.cap(id) + "</i>",
            "fd-pick" + (n ? " owned" : ""),
            full,
          );
        })
        .join("") +
      (all.length ? "" : "<p>Таких карт пока нет.</p>") +
      "</div>"
    );
  }
  function rules() {
    const b = battle();
    showModal(
      "Хроника рубежа",
      (b
        ? "<h3>" + F.info(b).title + "</h3><p>" + objective(b) + "</p><p>" + F.kit.roles[b.role].join(" · ") + "</p>"
        : "") +
        "<p><b>Ход.</b> Начните с 3 маны. Каждый ход запас растёт до 5, в руку приходят до трёх карт. Четвёртая и последующие карты стоят на 1 больше. Удерживайте карту для подробностей. Раз в ход можно обменять карту.</p>" +
        "<p><b>Связки.</b> Предыдущая масть даёт бонус. Первые три карты образуют заклинание. Умение героя доступно раз за бой. Дух и проклятия вместе наносят до 5 урона в конце хода герою в пределах 4 клеток или ближайшему врагу. Ожог слабеет на 1.</p>" +
        "<p><b>Призыв.</b> Ставьте бойцов в первых двух столбцах или рядом с героем. Урон при призыве достаётся ближайшей видимой цели в пределах 3 клеток. Существо вступит в бой со следующего хода.</p>" +
        "<p><b>Манёвр.</b> Выберите бойца, затем клетку. Второе касание подтверждает путь или атаку. После удара обычный шаг недоступен. Цель в пределах своей дальности ответит. При выходе из ближнего боя враг может ударить вдогонку один раз за раунд. Союзник с противоположной стороны цели даёт +1 к удару.</p>" +
        "<p><b>Защита.</b> Каждый сосед героя уменьшает урон чар на 20%, всего до 60% с округлением урона вверх. Защитник перехватывает одиночный удар. Пробивание обходит щит. Ловушка срезает 3 с удара от 4 и отвечает на 2. Артефакт даёт 2 щита.</p>" +
        "<p><b>Состояния.</b> Скрытую цель видно только вблизи до её атаки. Корни отнимают шаг, оглушение лишает атаки на ход. Касание врага показывает угрозу. Дальность считается по клеткам, включая диагонали.</p>" +
        Object.values(F.kit.tiles)
          .map(([name, desc, icon]) => "<p><b>" + icon + " " + name + "</b> · " + desc + "</p>")
          .join(""),
    );
  }
  function objective(b) {
    const c = F.info(b);
    return (
      story.goals[b.goal] +
      (c.limit ? " " + c.limit : "") +
      (c.waves ? " Подкрепления врага придут в начале ходов " + c.waves.map(([n]) => n + 1).join(", ") + "." : "") +
      (b.boss != null ? " Фаза " + b.stage + " · " + story.bosses[b.boss][1] : "")
    );
  }
  function mission(b) {
    const token = (t) => b.units.find((u) => u.token === t);
    switch (b.goal) {
      case "capture":
        return "Оба алтаря · " + b.held + "/3";
      case "defend":
      case "endless":
        return (
          "Маяк " +
          token("beacon").hp +
          " ОЗ · " +
          (b.goal === "endless" ? "Волна " + (1 + Math.floor((b.turn - 1) / 3)) : b.turn + "/7")
        );
      case "hunt":
        return "Гонец " + token("runner").hp + " ОЗ · " + b.turn + "/6";
      case "escort":
        return "Повозка " + token("cart").hp + " ОЗ · вправо →";
      case "escape":
        return "Герой к правому краю →" + (b.extra === 4 ? " " + b.turn + "/3" : "");
      case "siege":
        return "Башни · " + F.alive(b).filter((u) => u.token === "tower").length + "/2";
      default:
        return b.boss != null ? F.info(b).foe + " · фаза " + b.stage : F.info(b).title;
    }
  }
  // ——— Battle ———
  const battle = () => state().battle;
  const mine = (u) => u && u.side === 0;
  function options(b) {
    const out = {};
    if (busy || !F.live(b) || b.phase !== "player") return out;
    if (sel.card != null) {
      if (F.price(b, b.sides[0].hand[sel.card]) <= b.sides[0].mana)
        for (const p of F.targets(b, b.sides[0].hand[sel.card], 0, sel.first)) out[p] = "cast";
      return out;
    }
    const u = b.units[sel.unit];
    if (!mine(u) || u.hp <= 0) return out;
    if (F.canMove(u)) for (const p of F.reach(b, u)) out[p] = "walk";
    if (F.canAttack(u)) {
      for (const v of F.inRange(b, u)) out[v.p] = "attack";
      for (const p of F.cells) if (b.terrain[p] === "fragile" && F.dist(u.p, p) <= F.range(b, u)) out[p] = "attack";
    }
    return out;
  }
  function land() {
    return battle() ? F.info(battle()).land : F.page(state(), chapter).land;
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
    tileLabel: (t) => F.kit.tiles[t]?.[2],
    warp: () => !!battle()?.last?.warp,
  };
  function slabOf(p, t) {
    const col = F.px(p) === 0 ? 0 : F.px(p) === 8 ? 2 : 1,
      row = F.py(p) === 0 ? 0 : F.py(p) === 5 ? 2 : 1;
    const corner = row !== 1 && col !== 1,
      inlay = corner || t === "mana";
    const plain = (p * 7 + F.py(p) * 5 + land()) % 11 < 6;
    const sheet = inlay ? 4 : plain ? 2 : 3,
      n = inlay ? 2 : 3;
    const slot = inlay ? (corner ? 0 : 1) : plain ? (11 * F.px(p) + 7 * F.py(p) + 5 * land()) % 9 : row * 3 + col;
    return `<i class="slab glyph sheet${sheet}" style="background-size:${n * 100}% ${n * 100}%;background-position:${((slot % n) * 100) / (n - 1)}% ${(Math.floor(slot / n) * 100) / (n - 1)}%"></i>`;
  }
  function piece(u) {
    return (
      '<span data-piece="' +
      u.id +
      '" class="unit ' +
      (u.foe ? "enemy" : u.hero ? "leader" : "ally") +
      (!u.foe && u.used && u.moved && !u.step ? " spent" : "") +
      '">' +
      portraitOf(u) +
      '<b class="pow" title="Атака">' +
      ic("attackMedal") +
      u.atk +
      '</b><b class="hp" title="Здоровье">' +
      ic("healthMedal") +
      u.hp +
      "</b>" +
      (u.shield ? '<small class="ward">' + ic("shield") + u.shield + "</small>" : "") +
      "</span>"
    );
  }
  function flags(u) {
    return [
      u.guard && "Щит",
      u.banner && "Знамя",
      u.token && "Цель",
      u.stunned || u.stun ? "Оглушён" : "",
      u.rooted || u.root ? "Корни" : "",
      (u.veil || u.hidden) && "Тень",
      u.jump && "Прыжок",
      u.pierce && "Пробой",
      u.copy && "Копия",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  function cell(b, p, opts) {
    const u = F.at(b, p),
      t = b.terrain[p],
      tile = F.kit.tiles[t],
      grove = b.groves.some((g) => F.dist(g.p, p) <= 1);
    const zone = sel.path?.includes(p),
      risk = sel.risk?.includes(p);
    const route =
      zone && sel.unit != null && !u && sel.path.length > 1
        ? '<span class="fd-path">' + sel.path.indexOf(p) + "</span>"
        : "";
    const cls = [
      "cell",
      t,
      opts[p],
      u && u.id === sel.unit && "selected",
      zone && "aim-zone",
      sel.point === p && "aim-point",
      risk && "danger",
    ]
      .filter(Boolean)
      .join(" ");
    const label =
      (u ? u.name + ", атака " + u.atk + ", здоровье " + u.hp + ". " + flags(u) + " " : "") +
      ({ walk: "Можно пройти. ", attack: "Можно атаковать. ", cast: "Можно применить. " }[opts[p]] || "") +
      (tile?.[0] ?? "") +
      ", " +
      (F.px(p) + 1) +
      " × " +
      (F.py(p) + 1);
    const icon =
      t === "void" || (tile && !["mana", "wall", "fire"].includes(t))
        ? '<i class="fd-tile">' + tile[2] + "</i>"
        : tile
          ? ic(t)
          : "";
    const tag = u ? (F.cover(b, u) ? "−" + F.cover(b, u) * 20 + "%" : flags(u).split(" · ")[0]) : "";
    const badge = tag ? '<small class="fd-tag">' + tag + "</small>" : "";
    return btn(
      "fd-cell-" + p,
      (arena.enabled ? "" : slabOf(p, t) + icon + (u ? piece(u) : "")) +
        badge +
        route +
        (grove ? '<i class="fd-leaf">✤</i>' : ""),
      cls,
      label,
      false,
      label,
    );
  }
  function hint(b) {
    if (sel.point != null) {
      const p = sel.point;
      if (sel.card != null) return "Применить · " + cards[b.sides[0].hand[sel.card]].name + " ✓";
      const forecast = F.forecast(b, sel.unit, p);
      if (forecast) return "Удар −" + forecast[0] + " ОЗ · ответ −" + forecast[1] + " ОЗ ✓";
      return "Пройти · " + (F.px(p) + 1) + " × " + (F.py(p) + 1) + " ✓";
    }
    const u = b.units[sel.unit ?? inspect];
    if (u) return u.name + " · шаг " + u.mv + " · дальность " + F.range(b, u) + (flags(u) ? " · " + flags(u) : "");
    if (sel.card != null) {
      const id = b.sides[0].hand[sel.card];
      return (
        cards[id].name +
        " · " +
        (cards[id].op && cards[id].kind !== "unit" ? cards[id].text.replace(/\.$/, "") + " · " : "") +
        (F.aim(b, id) === "unit"
          ? "призыв"
          : F.aim(b, id) === "global"
            ? "всё поле"
            : F.needsTarget(b, id)
              ? "до " + F.castRange(id) + " кл."
              : "герой")
      );
    }
    if (b.goal === "duel" && b.turn >= 3 && F.dist(F.lead(b, 0).p, F.lead(b, 1).p) > 4)
      return "Враг далеко · подведите героя для чар";
    return mission(b);
  }
  function unitInfo(b, u) {
    if (!u) return "";
    const sideName = u.foe ? "Враг" : "Ваш боец";
    const card = u.card != null ? cards[u.card] : null;
    return (
      '<div class="fd-unit">' +
      portraitOf(u) +
      "<b>" +
      u.name +
      "</b><small>" +
      sideName +
      (card ? " · " + suitName(card.suit) : u.lead ? " · герой" : "") +
      "</small>" +
      '<span class="fd-stats">' +
      stat("heart", u.hp + "/" + u.max, "Здоровье") +
      stat("sword", u.atk, "Атака") +
      stat("move", u.mv, "Шаг") +
      stat("bow", u.rng, "Дальность") +
      (u.shield ? stat("shield", u.shield, "Щит") : "") +
      "</span>" +
      (!u.foe
        ? '<span class="fd-flags">' +
          (u.fresh
            ? "Вступит в бой со следующего хода"
            : (F.canMove(u) ? "Шаг доступен" : "Шаг сделан") + " · " + (u.used ? "Удар сделан" : "Удар доступен")) +
          "</span>"
        : "") +
      "</div>"
    );
  }
  function statusLine(b) {
    if (busy || b.phase !== "player") return "Ход врага";
    if (sel.point != null) return "Ещё раз для подтверждения";
    if (sel.card != null) {
      const id = b.sides[0].hand[sel.card];
      if (cards[id].kind === "unit") return "Выберите клетку для существа";
      if (F.price(b, id) > b.sides[0].mana) return "Только обмен";
      if (sel.first != null) return "Вторая цель";
      return F.needsTarget(b, id)
        ? (F.aim(b, id) === "friend" ? "Союзник" : "Цель") + " · до " + F.castRange(id)
        : "Применить";
    }
    if (sel.unit != null && mine(b.units[sel.unit])) return "Шаг или удар";
    return "Ваш ход";
  }
  function sidePanel(b, side) {
    const s = b.sides[side],
      L = F.lead(b, side);
    const marks = [
      s.spirit && ic("star") + " дух " + s.spirit,
      s.curse && ic("skull") + " проклятие " + s.curse,
      s.burn && ic("will") + " ожог " + s.burn,
      s.relic && ic("shield") + " артефакт",
      s.traps && ic("ice") + " ловушки " + s.traps,
    ].filter(Boolean);
    return (
      "<h3>" +
      (side ? "Противник" : "Вы") +
      "</h3>" +
      '<div class="fd-chief">' +
      portraitOf(L) +
      "<span><b>" +
      L.name +
      "</b>" +
      '<span class="fd-life"><i style="width:' +
      (100 * L.hp) / L.max +
      '%"></i><em>' +
      L.hp +
      " / " +
      L.max +
      (L.shield ? " · щит " + L.shield : "") +
      "</em></span></span></div>" +
      (marks.length ? '<p class="fd-marks">' + marks.join(" · ") + "</p>" : "") +
      (side ? '<p class="fd-marks fd-stock">' + ic("deck") + " в руке " + s.hand.length + " · колода " + s.pile.length + "</p>" : "")
    );
  }
  function handCard(b, id, j) {
    const me = b.sides[0],
      n = F.price(b, id),
      lit = me.last === cards[id].after;
    const c = cards[id];
    return btn(
      "fd-card-" + j,
      panelFrame +
        picture(id) +
        (lit ? '<span class="combo-star" aria-hidden="true">★</span>' : "") +
        '<span class="price">' +
        ic("mana") +
        "<strong>" +
        n +
        "</strong></span><b>" +
        c.name +
        "</b>" +
        suitName(c.suit) +
        '<span class="effect">' +
        (c.kind === "unit"
          ? (({ atk, hp }) =>
              '<span class="fd-body"><span>' + ic("sword") + atk + "</span><span>" + ic("heart") + hp + "</span></span>")(
              F.stats(id, me.chain),
            )
          : "") +
        '<span class="fd-text-line">' +
        (c.op ? c.text : effect(F.power(b, id))) +
        '</span><span class="fd-after nb-s' +
        c.after +
        (lit ? " ready" : "") +
        '">' +
        (lit ? "✦ Связка" : '<b class="nb-suit">После ' + ["огня", "леса", "тени"][c.after] + "</b> " + effect(c.bonus)) +
        "</span></span>",
      "card fd-hand c" + cards[id].suit + (j === sel.card ? " picked" : "") + (n > me.mana ? " expensive" : ""),
      "",
      false,
      c.name +
        " · " +
        F.suits[c.suit] +
        " · Мана " +
        n +
        ". " +
        (c.op ? c.text : effect(F.power(b, id))) +
        ". " +
        (lit ? "Связка готова" : "После " + ["огня", "леса", "тени"][c.after] + ": " + effect(c.bonus)),
      j === sel.card,
    );
  }
  // Desktop only: the task, the enemy hero and every kind of ground on this board.
  function brief(b) {
    const c = F.info(b),
      foe = F.lead(b, 1),
      ground = [...new Set(b.terrain)].filter((t) => F.kit.tiles[t]);
    return (
      '<div class="fd-brief"><p class="fd-stats">' +
      stat("sword", foe.atk, "Атака") +
      stat("move", foe.mv, "Шаг") +
      stat("bow", F.range(b, foe), "Дальность") +
      "</p><h3>Задача</h3><p>" +
      objective(b) +
      (c.tip && !objective(b).includes(c.tip) ? " " + c.tip : "") +
      "</p>" +
      (ground.length
        ? "<h3>На поле</h3>" +
          ground
            .map((t) => {
              const [name, text, icon] = F.kit.tiles[t];
              return "<p><b>" + icon + " " + name + "</b> · " + text + "</p>";
            })
            .join("")
        : "") +
      "</div>"
    );
  }
  function duel(s, b) {
    const c = F.info(b),
      opts = options(b),
      me = b.sides[0];
    const picked = sel.card != null ? me.hand[sel.card] : null;
    const shown = b.units[sel.unit] ?? (inspect != null ? b.units[inspect] : null);
    const canSkill = !me.used && b.phase === "player" && !busy && F.skill(b);
    return (
      '<section class="combat fd-combat ' +
      (arena.enabled ? "depth" : "") +
      '">' +
      '<aside class="left c' +
      (classes[b.role].hero % 4) +
      '">' +
      panelFrame +
      sidePanel(b, 0) +
      '<div class="passive"><b>' +
      classes[b.role].title +
      "</b><p>" +
      classes[b.role].trait +
      "</p></div>" +
      btn(
        "fd-skill",
        "<b>" + classes[b.role].skill + "</b>",
        "ability",
        classes[b.role].tip,
        !canSkill,
        classes[b.role].skill + ". " + classes[b.role].tip,
      ) +
      '<div class="skill-info"><p>' +
      (me.used ? "Умение уже использовано в этом бою." : classes[b.role].tip) +
      "</p></div>" +
      unitInfo(b, shown ?? F.lead(b, 0)) +
      "</aside>" +
      '<div class="center"><div class="combathead"><span><b>' +
      statusLine(b) +
      "</b><small>Ход " +
      b.turn +
      "</small></span>" +
      act("speed", "×" + s.speed, "turn-speed", false, "Скорость противника") +
      (b.undo ? act("undo", "↶", "turn-speed", false, "Отменить ходьбу") : "") +
      act("menu", "‹ Главы", "undo", busy, "Вернуться к главам") +
      '<div class="camera-switch" role="group" aria-label="Вид поля">' +
      ironFrame +
      ["2D", "3D"]
        .map((label, i) => {
          const current = arena.enabled === Boolean(i);
          return btn(
            current ? "fd-view" : "fd-camera",
            label,
            "camera",
            i ? "Объёмный вид" : "Вид сверху",
            current,
            i ? "Объёмный вид" : "Вид сверху",
            current,
          );
        })
        .join("") +
      "</div></div>" +
      '<div class="field-window">' +
      (arena.enabled
        ? '<div class="arena"><canvas width="1500" height="862" aria-hidden="true"></canvas>'
        : '<div class="board">') +
      Array.from({ length: F.cols * F.rows }, (_, p) => cell(b, p, opts)).join("") +
      "</div></div>" +
      act("hint", hint(b), "hint fd-hint", busy, "Прогноз и правила") +
      "</div>" +
      '<aside class="right">' +
      panelFrame +
      sidePanel(b, 1) +
      brief(b) +
      '<div class="fd-log"><h3>Ход боя</h3>' +
      (b.log.length ? "" : "<p>Пока тихо.</p>") +
      b.log
        .slice(-6)
        .map((t) => "<p>" + t + "</p>")
        .join("") +
      "</div></aside></section>" +
      '<div class="bottom"><div class="resources"><div class="pools">' +
      stat("mana", me.mana, "Мана") +
      "<span>Мана</span>" +
      "</div>" +
      act(
        "swap",
        '<span class="swap-full">Заменить карту</span><span class="swap-short">Обмен</span>',
        "replace",
        me.swapped || sel.card == null || busy,
        "Сбросить выбранную карту и взять новую. Раз за ход.",
      ) +
      (picked != null && cards[picked].kind !== "unit" && !F.needsTarget(b, picked)
        ? act("apply", "Применить", "primary", busy || F.price(b, picked) > me.mana)
        : "") +
      "<small>" +
      (me.swapped ? "Замена использована" : "Одна замена за ход") +
      "</small></div>" +
      '<div class="hand">' +
      me.hand.map((id, j) => handCard(b, id, j)).join("") +
      "</div>" +
      '<div class="finish">' +
      act("end", busy ? "Ход врага" : "Конец хода", "primary", busy || b.phase !== "player") +
      '<small><span class="draw-pile">' +
      ic("deck") +
      " Колода " +
      me.pile.length +
      '</span><span class="discard-pile">' +
      ic("swap") +
      " Сброс " +
      me.discard.length +
      "</span></small></div></div>"
    );
  }
  // A victory is told first. The card it unlocks and the choice of a reward follow on their own screens.
  function result(s, b) {
    const c = F.info(b),
      won = F.won(b),
      first = b.extra == null && b.n === s.cleared;
    const offer = won && first ? F.rewards(s, b.n) : [];
    const needChoice = won && first && c.choice,
      last = b.extra == null && b.n === 31;
    const gift = won && b.extra != null && b.extra < 3 && !s.records.includes(b.extra) ? 147 + b.extra : null;
    const unlock = won && first ? F.gifts[b.n + 6] : null;
    const ending = b.n === 7 ? story.endings[s.choices[5] ?? 0] : last ? story.finales[s.choices[28] ?? 0] : c.win;
    const text =
      b.goal === "endless"
        ? "Продержались " + (b.turn - 1) + " ходов. Рекорд · " + Math.max(s.best, b.turn - 1)
        : won
          ? b.extra != null
            ? "Испытание пройдено."
            : ending
          : "Задача не выполнена. " + objective(b);
    const prize = gift ?? (s.owned.includes(unlock) ? null : unlock);
    const steps = ["story", prize != null && "prize", offer.length && "offer"].filter(Boolean),
      now = steps[step] ?? "story";
    const onward = (off) =>
      '<div class="fd-actions fd-go">' +
      (now === steps.at(-1)
        ? gold("claim", last ? "Завершить хронику" : now === "offer" ? "Взять карту" : "Дальше " + ic("next"), off)
        : gold("next", "Дальше " + ic("next"), off)) +
      "</div>";
    if (now === "prize")
      return (
        '<div class="fd-result fd-reward"><h2>' +
        (gift ? "Легенда в коллекции" : "Новая карта в коллекции") +
        '</h2><div class="fd-prize">' +
        cardFace(prize) +
        "</div>" +
        onward(false) +
        "</div>"
      );
    if (now === "offer")
      return (
        '<div class="fd-result fd-reward"><h2>Выберите награду</h2><div class="fd-grid fd-offer">' +
        offer.map((id) => act("reward-" + id, cardFace(id), "fd-pick" + (pick === id ? " chosen" : ""))).join("") +
        "</div>" +
        onward(pick == null) +
        "</div>"
      );
    return (
      '<div class="fd-result">' +
      painting(c.art, c.title) +
      '<div class="fd-text"><small>' +
      c.title +
      "</small><h2>" +
      (won ? "Победа" : b.goal === "endless" ? "Конец обороны" : "Поражение") +
      "</h2><p>" +
      text +
      "</p>" +
      (first && won && [1, 5, 11].includes(b.n)
        ? '<p class="fd-tip">Открыт новый круг талантов. Выберите талант на экране главы.</p>'
        : "") +
      (needChoice
        ? '<h3>Куда дальше?</h3><div class="fd-choice">' +
          c.choice.map((t, i) => act("choice-" + i, t, "nb-button" + (choice === i ? " chosen" : ""))).join("") +
          "</div>"
        : "") +
      (won && needChoice && choice == null ? '<p class="fd-lead">Чтобы продолжить, выберите путь.</p>' : "") +
      (won
        ? onward(needChoice && choice == null)
        : '<div class="fd-actions fd-go">' +
          gold("retry", "Ещё раз") +
          act("leave", "К главам") +
          act("level", "Сложность · " + levelNames[s.difficulty]) +
          "</div>") +
      "</div></div>"
    );
  }
  function render() {
    const s = state(),
      b = s.battle;
    const fighting = view === "battle" && b && F.live(b);
    arena.use(fighting ? scene : null);
    document.body.classList.add("playing");
    root.innerHTML = fighting
      ? duel(s, b)
      : '<section class="nb fd fd-screen-' +
        view +
        (view === "roster" ? " nb-roster" : "") +
        '">' +
        (view === "battle" && b
          ? result(s, b)
          : view === "roster"
            ? roster(s)
            : view === "deck"
              ? deckView(s)
              : view === "talents"
                ? talents(s)
                : view === "extra"
                  ? trials(s)
                  : chapters(s)) +
        "</section>";
    if (shownView !== view + chapter) window.scrollTo(0, 0);
    shownView = view + chapter;
    if (fighting) {
      arena.refresh();
      for (const el of root.querySelectorAll(".fd-hand")) {
        let timer;
        const cancel = () => clearTimeout(timer);
        el.addEventListener("pointerdown", () => {
          timer = setTimeout(() => {
            if (!el.isConnected || busy) return;
            const id = b.sides[0].hand[Number(el.dataset.a.split("-")[2])];
            showModal(cards[id].name, '<div class="fd-prize">' + cardFace(id, b) + "</div>");
          }, 450);
        });
        for (const name of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(name, cancel);
        el.oncontextmenu = (e) => e.preventDefault();
      }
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
    arena.beginAction(id, kind, target, null, busy ? state().speed : 1);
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
      sel = { unit: null, card: null };
      pick = choice = null;
      step = 0;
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
    // Stage once, so a reshuffle cannot change the animated action.
    const probe = JSON.parse(JSON.stringify(b));
    const step = F.enemyStep(probe);
    if (!step) {
      Object.assign(b, probe);
      busy = false;
      after(b);
      return render();
    }
    const kind = step.kind === "enemy" ? "walk" : step.kind === "attack" ? "attack" : "cast";
    const target = step.kind === "summon" ? probe.units[step.id].p : step.target;
    const time = perform(
      () => {
        Object.assign(b, probe);
        return true;
      },
      kind,
      step.kind === "summon" ? F.lead(b, 1).id : step.id,
      target,
    );
    if (!F.live(b)) {
      busy = false;
      return after(b);
    }
    setTimeout(enemyTurn, Math.max(260, Math.min(1100, time + 120)) / state().speed);
  }
  function reset() {
    sel = { unit: null, card: null };
    inspect = null;
  }
  function clickCell(b, p) {
    const opts = options(b),
      u = F.at(b, p),
      me = b.units[sel.unit];
    if (sel.card != null && opts[p] === "cast") {
      const index = sel.card,
        id = b.sides[0].hand[index],
        first = sel.first;
      if (F.two(id) && first == null) {
        if (!F.targets(b, id, 0, p).length) return toast("Нет подходящей второй цели.");
        sel.first = p;
        sel.path = [p];
        return render();
      }
      if (cards[id].op && cards[id].kind !== "unit" && sel.point !== p) {
        sel.point = p;
        sel.path = F.area(b, id, p);
        return render();
      }
      reset();
      perform(() => F.play(b, index, p, 0, first), "cast", F.lead(b, 0).id, p);
      return after(b);
    }
    if (mine(me) && ["walk", "attack"].includes(opts[p])) {
      const walk = opts[p] === "walk";
      if (sel.point !== p) {
        sel.point = p;
        sel.path = walk ? F.route(b, me, p) : [p];
        return render();
      }
      sel.point = sel.path = null;
      perform(() => (walk ? F.move(b, me.id, p) : F.attack(b, me.id, p)), opts[p], me.id, p);
      if (!me.hp) reset();
      return after(b);
    }
    const previous = sel.unit;
    reset();
    if (u && mine(u) && !u.token) sel.unit = u.id === previous ? null : u.id;
    else if (u) {
      inspect = u.id;
      if (u.foe && !u.token) {
        const cells = u.rooted ? [u.p] : [u.p, ...F.reach(b, u)];
        sel.risk = F.cells.filter((q) => cells.some((x) => F.dist(q, x) <= F.range(b, { ...u, p: x })));
      }
    } else if (F.kit.tiles[b.terrain[p]]) toast(F.kit.tiles[b.terrain[p]].slice(0, 2).join(" · "));
    render();
  }
  function begin(s, n, extra = null) {
    if (!F.start(s, n, extra)) return toast("Проверьте состав колоды и доступность главы.");
    view = "battle";
    pick = choice = null;
    step = 0;
    reset();
    save();
    render();
  }
  function handle(cmd, i) {
    const s = state(),
      b = s.battle;
    if (cmd === "rules") return rules();
    if (cmd === "speed") {
      s.speed = (s.speed % 3) + 1;
      save();
      return render();
    }
    if (busy) return;
    if (cmd === "back" || cmd === "menu") {
      if (view !== "chapters") {
        view = "chapters";
        reset();
        return render();
      }
      screen = "home";
      pickingMode = true;
      arena.use(null);
      return window.render();
    }
    if (cmd === "act" && i * 8 <= s.cleared) {
      chapter = Math.min(s.cleared, i * 8 + 7);
      return render();
    }
    if (view === "roster" && cmd === "hero" && F.changeHero(s, i)) {
      save();
      return render();
    }
    if (view === "roster" && cmd === "about") return about(s.active);
    if (cmd === "level" && (view === "chapters" ? !b : b && !F.live(b))) {
      s.difficulty = (s.difficulty + 1) % 3;
      save();
      return render();
    }
    if (view === "roster" && cmd === "enter") {
      s.picked = true;
      view = "chapters";
      save();
      return render();
    }
    if (view === "talents" && cmd === "train" && F.train(s, i)) {
      save();
      return render();
    }
    if (view === "extra" && cmd === "trial") return begin(s, chapter, i);
    if (view === "chapters") {
      if (cmd === "chapter" && i <= s.cleared && story.chapters[i]) {
        chapter = i;
        return render();
      }
      if (cmd === "abandon" && b)
        return showModal(
          "Покинуть бой?",
          "<p>Прогресс текущего боя будет потерян. Пройденные главы останутся.</p>",
          false,
          act("confirm", "Покинуть бой"),
        );
      if (cmd === "confirm" && b) {
        dialog.close();
        F.retreat(s);
        save();
        return render();
      }
      if (cmd === "start") {
        if (!b) return begin(s, chapter);
        view = "battle";
        return render();
      }
      if (b) return;
      if (["heroes", "deck", "talents", "extra"].includes(cmd)) {
        view = cmd === "heroes" ? "roster" : cmd;
        return render();
      }
    }
    if (view === "deck") {
      if (cmd === "suit") deckSuit = i;
      if (cmd === "kind") deckKind = i;
      if (cmd === "suit" || cmd === "kind") return render();
      if ((cmd === "remove" && F.edit(s, null, i)) || (cmd === "add" && F.edit(s, i, null))) {
        const scroll = window.scrollY;
        save();
        render();
        window.scrollTo(0, scroll);
      }
      return;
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
      if (cmd === "next" && F.won(b)) {
        step++;
        render();
        return window.scrollTo(0, 0);
      }
      if (cmd === "claim" && F.claim(s, pick, choice)) {
        chapter = Math.min(s.cleared, story.chapters.length - 1);
        pick = choice = null;
        step = 0;
        view = b.extra != null ? "extra" : "chapters";
        save();
        return render();
      }
      if (cmd === "retry") {
        F.retreat(s);
        return begin(s, b.n, b.extra);
      }
      if (cmd === "leave") {
        F.retreat(s);
        view = b.extra != null ? "extra" : "chapters";
        save();
        return render();
      }
      return;
    }
    if (cmd === "camera") {
      arena.toggle();
      return render();
    }
    if (b.phase !== "player") return;
    if (cmd === "undo" && F.undo(b)) {
      reset();
      save();
      return render();
    }
    if (cmd === "cell") return clickCell(b, i);
    if (cmd === "hint") return sel.point != null ? clickCell(b, sel.point) : rules();
    if (cmd === "card") {
      const id = b.sides[0].hand[i],
        was = sel.card;
      reset();
      if (id == null || was === i) return render();
      sel.card = i;
      if (F.price(b, id) > b.sides[0].mana) toast("Не хватает маны. Карту можно обменять.");
      else if ((cards[id].kind === "unit" || F.needsTarget(b, id)) && !F.targets(b, id).length)
        toast(
          F.aim(b, id) === "foe"
            ? "Подведите героя ближе. Дальность · " + F.castRange(id)
            : "Нет подходящей цели. Можно обменять карту.",
        );
      return render();
    }
    if (cmd === "apply" && sel.card != null) {
      const index = sel.card;
      reset();
      perform(() => F.play(b, index, null), "cast", F.lead(b, 0).id, null);
      return after(b);
    }
    if (cmd === "swap" && sel.card != null && F.swap(b, sel.card)) {
      reset();
      save();
      return render();
    }
    if (cmd === "skill") {
      reset();
      perform(() => F.cast(b), "cast", F.lead(b, 0).id, F.lead(b, 1).p);
      return after(b);
    }
    if (cmd === "end") {
      reset();
      busy = true;
      perform(() => F.end(b), "cast", F.lead(b, 0).id, null);
      if (!F.live(b)) {
        busy = false;
        return after(b);
      }
      save();
      setTimeout(enemyTurn, 450 / s.speed);
    }
  }
  return {
    open,
    render,
    handle,
    get busy() {
      return busy;
    },
  };
})();
