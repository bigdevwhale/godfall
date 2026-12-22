"use strict";

// «Хроника рубежа»: «Книга имён» cards played on the 9×6 tactical board.
// Rules only. The state is plain JSON and is saved in library.field.
// Card ids 111–146 belong only to the frontier. Save ids never depend on deck order.
const fieldKit = (() => {
  const list = [
    ["Огненный рывок", 2, 15, "dash", 3, "free", "Переносит героя и бьёт ближайшего соседа на 4.", 4],
    ["Метеор", 4, 68, "meteor", 3, "area", "5 урона врагам на площади 3×3.", 5],
    ["Огненная стена", 3, 7, "wallfire", 4, "area", "Зажигает три клетки по вертикали."],
    ["Взрыв", 2, 47, "push", 4, "foe", "3 урона и толчок на две клетки.", 3],
    ["Последний натиск", 3, 6, "rally", 0, "self", "Соседи героя снова могут атаковать."],
    ["Огненная стрела", 2, 50, "arrow", 6, "foe", "4 урона сквозь щит.", 4],
    ["Раскол", 1, 76, "break", 4, "foe", "Снимает щит, наносит 2 урона. Сносит стену.", 2],
    ["Громовой удар", 3, 58, "stun", 3, "foe", "3 урона. Цель пропустит следующую атаку.", 3],
    ["Угли", 1, 5, "ember", 4, "area", "Поджигает клетку и ранит цель на 2.", 2],
    ["Линия огня", 3, 72, "line", 4, "area", "4 урона в горизонтальной полосе из трёх клеток.", 4],
    ["Огнеборец", 2, 0, "knight", 0, "unit", "Боец 3/4. Пробивает щиты."],
    ["Солнечный вестник", 3, 79, "sun", 9, "global", "Все враги теряют 2 ОЗ. Прикрытие действует.", 2],
    ["Корни", 2, 27, "root", 4, "foe", "Лишает цель шага на ход."],
    ["Живая изгородь", 2, 83, "hedge", 4, "free", "Ставит две хрупкие стены по вертикали."],
    ["Священная роща", 3, 35, "grove", 3, "area", "На три хода создаёт зону лечения +2 ОЗ в радиусе 1."],
    ["Страж дубравы", 3, 86, "guard", 0, "unit", "Защитник 3/7. Перехватывает удары по герою."],
    ["Перегруппировка", 1, 42, "swap", 4, "friend", "Меняет местами двух союзников."],
    ["Живая вода", 1, 33, "heal", 3, "friend", "Восстанавливает союзнику 5 ОЗ."],
    ["Дубовый щит", 2, 28, "oak", 3, "friend", "Даёт 6 щита и свойство защитника."],
    ["Следопыт", 2, 29, "scout", 0, "unit", "Стрелок 2/4 с дальностью 3."],
    ["Ступени", 1, 90, "hill", 4, "area", "Превращает обычную клетку в высоту."],
    ["Зыбучая топь", 2, 31, "bog", 4, "area", "Превращает обычные клетки в болото 3×3."],
    ["Зов предков", 2, 75, "revive", 3, "grave", "Возвращает павшего бойца с 2 ОЗ."],
    ["Зелёный дождь", 3, 77, "rain", 9, "global", "Тушит огонь и лечит весь отряд на 2 ОЗ."],
    ["Теневой шаг", 2, 44, "blink", 4, "friend", "Переносит союзника на расстояние до 4."],
    ["Притяжение", 1, 11, "pull", 4, "foe", "Тянет врага на две клетки к герою."],
    ["Двойник", 3, 39, "copy", 4, "friend", "Создаёт рядом копию существа на два хода."],
    ["Обмен судьбами", 3, 45, "trade", 4, "friend", "Меняет союзника и вражеское существо местами."],
    ["Завеса", 2, 36, "veil", 3, "friend", "Скрывает до первой атаки или следующего хода."],
    ["Ледяная тропа", 1, 73, "ice", 4, "area", "Покрывает льдом три обычные клетки в ряд."],
    ["Дымка", 2, 84, "mist", 4, "area", "Создаёт туман на обычных клетках 3×3."],
    ["Песочные часы", 2, 53, "refresh", 3, "friend", "Возвращает шаг одному союзнику."],
    ["Клинок ночи", 2, 40, "blade", 3, "foe", "2 урона сквозь щит, ещё 4 по раненым.", 2],
    ["Могильная метка", 1, 12, "graveyard", 4, "area", "Создаёт кладбище на обычной клетке."],
    ["Беззвучный", 2, 41, "rogue", 0, "unit", "Убийца 3/3. Скрыт до первой атаки."],
    ["Ночная стража", 3, 43, "night", 9, "global", "Снимает с союзников корни и оглушение, даёт 3 щита."],
  ];
  const cards = duels.cards.slice();
  list.forEach(([name, cost, art, op, range, aim, text, hit], i) => {
    const suit = Math.floor(i / 12);
    cards[111 + i] = {
      name,
      cost,
      art,
      op,
      range,
      aim,
      text,
      suit,
      kind: aim === "unit" ? "unit" : "spell",
      base: hit ? { hit } : {},
      after: (suit + 2) % 3,
      bonus: suit === 0 ? { block: 2 } : suit === 1 ? { heal: 2 } : { draw: 1 },
    };
  });
  ["Заря", "Ива", "Ночная птица"].forEach((name, i) => {
    cards[147 + i] = {
      name,
      cost: 3,
      suit: i,
      kind: "unit",
      legend: true,
      portrait: [4, 2, 6][i],
      aim: "unit",
      op: ["phoenix", "elder", "owl"][i],
      text: ["Возрождается один раз.", "Защищает героя и лечит соседей.", "Стреляет сквозь щит с расстояния 3."][i],
      base: {},
      after: (i + 2) % 3,
      bonus: { block: 3 },
    };
  });
  const units = { knight: [3, 4], guard: [3, 7], scout: [2, 4], rogue: [3, 3], phoenix: [4, 4], elder: [3, 8], owl: [3, 5] };
  const roles = [
    ["Бастион", "Снижает урон соседям на 1. Натиск даёт им по 3 щита."],
    ["Садовница", "Цветение создаёт рощу и опутывает ближайшего врага."],
    ["Тень", "Удвоенный бонус фланга. Вторая маска даёт один прыжок на 4 клетки."],
    ["Костяной зов", "Жатва поднимает последнего павшего союзника на месте гибели."],
    ["Пожар", "Всполох поджигает ближайшую цель. Удары по огню задевают соседних врагов."],
    ["Возврат", "Лишний час возвращает шаг и удар всем вступившим в бой союзникам."],
  ];
  // Saves keep talent indices. Every talent changes a decision on the board, not just a number.
  const talents = [
    [
      "Стена · соседям +2 щита каждый ход",
      "Суд · удары пробивают щит",
      "Шипы · ударивший героя вплотную получает 2 урона",
      "Молот · удар героя отталкивает цель на клетку",
      "Караул · перехватчик получает 2 щита",
      "Приговор · Натиск оглушает цель",
    ],
    [
      "Семя · павший союзник оставляет рощу на два хода",
      "Чаща · призыв Леса сковывает соседних врагов",
      "Лоза · удары героя сковывают",
      "Ветви · бойцов можно призывать в своей роще",
      "Весна · роща лечит ещё 2",
      "Крапива · ударивший бойца в роще получает 2 урона",
    ],
    [
      "След · если герой не ходил, он может сделать шаг после удара",
      "Игла · удары пробивают щит",
      "Обман · герой скрывается в конце хода, если рядом нет врагов",
      "Месть · раз в ход убийство возвращает герою удар",
      "Отражение · Вторая маска скрывает соседних союзников",
      "Плащ · первый удар по герою за раунд слабее вдвое",
    ],
    [
      "Останки · поднятые бойцы сразу вступают в бой",
      "Кости · гибель союзника лечит героя на 2",
      "Могила · гибель союзника даёт герою +1 к атаке, до трёх раз",
      "Дань · гибель врага даёт 1 духа",
      "Хор · Жатва поднимает ещё одного",
      "Коса · удар героя задевает соседей цели на 2",
    ],
    [
      "Искры · гибель огненного бойца наносит соседним врагам 2 урона",
      "Пламя · герою не вредят плиты огня",
      "Уголь · удар героя поджигает клетку цели",
      "Вспышка · цепной огонь отталкивает задетых врагов",
      "Жар · Всполох поджигает клетки вокруг цели",
      "Зола · на горящей плите герой лечится на 2",
    ],
    [
      "Пружина · если герой не ходил, он может ударить дважды",
      "Секунда · раз за бой герой переживает смертельный удар с 1 ОЗ",
      "Ритм · третья карта за ход возвращает герою удар",
      "Такт · цель не отвечает на удар героя",
      "Завод · +1 мана с хода 3",
      "Маятник · обмен карты даёт герою ещё один шаг",
    ],
  ];
  const tiles = {
    height: ["Высота", "+1 к дальности стрелка", "▲"],
    bog: ["Болото", "Шаг стоит 2. Медленный боец тратит весь ход.", "≈"],
    ice: ["Лёд", "Скольжение ещё на клетку по ходу движения", "❄"],
    altar: ["Алтарь", "Занявший отряд получает +1 щита в начале хода", "✦"],
    portal: ["Портал", "Переносит на свободный парный портал", "◎"],
    mist: ["Туман", "На 2 меньше урона издалека", "≋"],
    fragile: ["Хрупкая стена", "Ломается одним обычным ударом", "▤"],
    grave: ["Кладбище", "Воскрешение с дополнительными 3 ОЗ", "†"],
    fire: ["Огонь", "В конце хода −1 ОЗ", "♨"],
    mana: ["Мана", "+1 мана герою в начале хода", "♦"],
    wall: ["Стена", "Нельзя пройти", "▥"],
    void: ["Разлом", "Нельзя пройти", "×"],
  };
  return { cards, units, roles, talents, tiles };
})();
const fieldDuel = (() => {
  const { classes, suits } = duels,
    { cards } = fieldKit;
  const story = fieldStory;
  const size = 12,
    hand = 5,
    cols = 9,
    rows = 6;
  const cells = Array.from({ length: cols * rows }, (_, i) => i);
  const px = (p) => p % cols,
    py = (p) => Math.floor(p / cols);
  const at2 = (a, b) => (a >= 0 && a < cols && b >= 0 && b < rows ? a + cols * b : -1);
  const dist = (a, b) => Math.max(Math.abs(px(a) - px(b)), Math.abs(py(a) - py(b)));
  // Heroes keep the class identity of «Книги имён» and get board stats.
  const leaders = [
    { atk: 3, mv: 2, rng: 1 },
    { atk: 2, mv: 2, rng: 2 },
    { atk: 2, mv: 3, rng: 1 },
    { atk: 2, mv: 2, rng: 1 },
    { atk: 2, mv: 2, rng: 2 },
    { atk: 3, mv: 2, rng: 2 },
  ];
  // Creature looks follow «Книгу имён»: suit and cost pick the figure.
  const figures = [
    [8, 15, 11],
    [9, 13, 10],
    [14, 12, 7],
  ];
  const kinds = { unit: "Существо", spell: "Чары", relic: "Артефакт", trap: "Ловушка", curse: "Проклятие" };
  const home = [at2(1, 3), at2(7, 2)];
  function profile(id) {
    const c = cards[id];
    if (c.legend) return { mv: 2, rng: 1, pic: c.portrait };
    return { mv: [2, 1, 1][c.suit], rng: [1, 1, 2][c.suit], pic: figures[c.suit][Math.min(2, c.cost - 1)] };
  }
  const owner = (id) => (id >= 36 && id < 54 ? Math.floor((id - 36) / 3) : null);
  const pool = (id) => id >= 0 && id < 78 && owner(id) === null && !cards[id].legend;

  const gifts = [
    111, 114, 123, 126, 135, 136, 112, 115, 124, 125, 137, 139, 113, 116, 127, 128, 138, 140, 117, 118, 129, 130, 141, 142,
    119, 120, 131, 132, 143, 144, 121, 122, 133, 134, 145, 146,
  ];
  function upgrade(s) {
    if (s?.v !== 1 && s?.v !== 2) return s;
    if (s.v === 1) {
      s.v = 2;
      while (s.choices.length < story.chapters.length) s.choices.push(null);
      s.done = s.cleared === story.chapters.length;
      s.difficulty = 1;
      s.speed = 1;
      s.records = [];
      s.best = 0;
      s.talents = classes.map(() => [-1, -1, -1]);
      if (s.battle) {
        const b = s.battle;
        Object.assign(b, { goal: "duel", difficulty: 1, perks: [], stage: 1, groves: [], fallen: [], held: 0 });
        if (b.n === 6 && b.branch === 1) {
          const stacked = alive(b).find((u) => !u.lead && u.p === lead(b, 1).p);
          if (stacked) stacked.p = cells.find((p) => open(b, p) && adjacent(stacked, p)) ?? stacked.p;
        }
      }
    }
    for (const id of gifts.slice(0, 6 + s.cleared)) if (!s.owned.includes(id)) s.owned.push(id);
    return s;
  }
  function fresh() {
    return upgrade({
      v: 1,
      active: 0,
      owned: Array.from({ length: 12 }, (_, i) => i),
      decks: classes.map((c) => c.deck.slice()),
      cleared: 0,
      choices: [],
      battle: null,
      done: false,
    });
  }
  function train(s, i) {
    const tier = Math.floor(i / 2);
    if (s.battle || !Number.isInteger(i) || i < 0 || i >= 6 || s.cleared < [2, 6, 12][tier]) return false;
    s.talents[s.active][tier] = i;
    return true;
  }
  const perk = (b, k, i) => b.role === k && b.perks.includes(i);
  const available = (s, id) => owner(id) === s.active || s.owned.includes(id);
  const cap = (id) => (cards[id]?.legend ? 1 : 2);
  const count = (list, id) => list.filter((i) => i === id).length;
  function valid(s) {
    const num = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
    if (!s || ![1, 2].includes(s.v) || !num(s.active, 5) || !num(s.cleared, story.chapters.length)) return false;
    if (!Array.isArray(s.owned) || !s.owned.every((i) => num(i, 149))) return false;
    if (
      !Array.isArray(s.choices) ||
      s.choices.length !== (s.v === 1 ? 8 : story.chapters.length) ||
      !s.choices.every((v) => v === null || v === 0 || v === 1)
    )
      return false;
    if (
      s.v === 2 &&
      (!num(s.difficulty, 2) ||
        ![1, 2, 3].includes(s.speed) ||
        !Array.isArray(s.records) ||
        !num(s.best, 1e9) ||
        !Array.isArray(s.talents) ||
        s.talents.length !== 6 ||
        !s.talents.every((t) => Array.isArray(t) && t.length === 3 && t.every((v, j) => [-1, 2 * j, 2 * j + 1].includes(v))))
    )
      return false;
    if (!Array.isArray(s.decks) || s.decks.length !== 6) return false;
    if (
      !s.decks.every(
        (d, k) =>
          Array.isArray(d) &&
          d.length <= size &&
          d.every((i) => num(i, 149) && (s.owned.includes(i) || owner(i) === k) && count(d, i) <= cap(i)),
      )
    )
      return false;
    const b = s.battle;
    if (!b) return true;
    if (
      !num(b.n, 31) ||
      !num(b.role, 5) ||
      !num(b.turn, 1e9) ||
      !["player", "enemy"].includes(b.phase) ||
      (b.extra != null && !num(b.extra, 6)) ||
      !Array.isArray(b.units) ||
      !Array.isArray(b.queue) ||
      !Array.isArray(b.sides) ||
      b.sides.length !== 2 ||
      !Array.isArray(b.terrain) ||
      b.terrain.length !== cells.length
    )
      return false;
    if (
      s.v === 2 &&
      (!Object.hasOwn(story.goals, b.goal) ||
        !Array.isArray(b.perks) ||
        !Array.isArray(b.groves) ||
        !Array.isArray(b.fallen))
    )
      return false;
    return (
      b.units.every(
        (u, i) =>
          u && u.id === i && num(u.p, 53) && num(u.side, 1) && Number.isFinite(u.hp) && (u.card == null || num(u.card, 149)),
      ) &&
      [0, 1].every(
        (side) =>
          lead(b, side) &&
          ["pile", "discard", "hand", "chain"].every(
            (key) => Array.isArray(b.sides[side]?.[key]) && b.sides[side][key].every((i) => num(i, 149)),
          ),
      )
    );
  }
  function edit(s, add, remove) {
    const d = s.decks[s.active];
    if (s.battle || (remove != null && !d.includes(remove))) return false;
    if (
      add != null &&
      (!cards[add] || !available(s, add) || count(d, add) >= cap(add) || (remove == null && d.length >= size))
    )
      return false;
    if (remove != null) d.splice(d.indexOf(remove), 1);
    if (add != null) d.push(add);
    return true;
  }
  function branch(s, n) {
    // Variants follow the choice made after the previous chapter.
    return n > 0 ? (s.choices[n - 1] ?? 0) : 0;
  }
  const page = (s, n) => story.page(n, branch(s, n));

  // Units. The array index is the permanent id, fallen units keep hp 0.
  function spawn(b, side, p, stats) {
    const u = {
      id: b.units.length,
      side,
      foe: side === 1,
      p,
      shield: 0,
      moved: true,
      used: true,
      fresh: true,
      order: 0,
      ...stats,
    };
    u.max ??= u.hp;
    b.units.push(u);
    return u;
  }
  const lead = (b, side) => b.units.find((u) => u.lead && u.side === side);
  const alive = (b) => b.units.filter((u) => u.hp > 0);
  const at = (b, p) => b.units.find((u) => u.hp > 0 && u.p === p);
  const live = (b) => !!b && !b.result && lead(b, 0).hp > 0 && (b.goal !== "duel" || lead(b, 1).hp > 0);
  const enemiesOf = (b, side) => alive(b).filter((u) => u.side !== side);
  const open = (b, p) => p >= 0 && p < 54 && !["wall", "fragile", "void"].includes(b.terrain[p]) && !at(b, p);

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function draw(side, n) {
    for (let k = 0; k < n && side.hand.length < hand; k++) {
      if (!side.pile.length) side.pile = shuffle(side.discard.splice(0));
      if (!side.pile.length) return;
      side.hand.push(side.pile.pop());
    }
  }
  const newSide = (deck) => ({
    hand: [],
    pile: shuffle(deck.slice()),
    discard: [],
    mana: 3,
    chain: [],
    last: null,
    spirit: 0,
    burn: 0,
    relic: false,
    traps: 0,
    curse: 0,
    flame: false,
    used: false,
    swapped: false,
  });

  function start(s, n, extra = null) {
    if (!valid(s)) return false;
    upgrade(s);
    if (
      s.battle ||
      !Number.isInteger(n) ||
      n < 0 ||
      n > s.cleared ||
      n >= story.chapters.length ||
      s.decks[s.active].length !== size
    )
      return false;
    if (extra != null && (!story.extras[extra] || s.cleared < story.extras[extra].unlock)) return false;
    const c = story.page(n, branch(s, n), extra),
      role = s.active,
      h = classes[role];
    const b = {
      n,
      role,
      extra,
      branch: branch(s, n),
      turn: 1,
      phase: "player",
      units: [],
      log: [],
      goal: c.goal || "duel",
      difficulty: s.difficulty,
      perks: s.talents[role].slice(),
      stage: 1,
      groves: [],
      fallen: [],
      held: 0,
      boss: c.boss ? (c.phase ?? Math.floor(n / 8)) : null,
      terrain: cells.map((p) =>
        c.altar?.includes(p)
          ? "altar"
          : c.walls.includes(p)
            ? "wall"
            : Object.keys(fieldKit.tiles).find((t) => c[t]?.includes(p)) || "floor",
      ),
      sides: [newSide(s.decks[role]), newSide(c.deck)],
      queue: [],
      fx: [],
      last: null,
    };
    const hero = spawn(b, 0, home[0], {
      lead: true,
      hero: true,
      name: heroes[h.hero]?.name ?? h.title,
      hp: h.hp,
      ...leaders[role],
      pic: -1,
    });
    if (perk(b, 0, 1) || perk(b, 2, 1)) hero.pierce = true;
    if (perk(b, 2, 2)) hero.hidden = true;
    spawn(b, 1, home[1], {
      lead: true,
      boss: true,
      name: c.foe,
      hp: c.hp,
      atk: c.atk,
      mv: c.mv,
      rng: c.rng,
      pic: c.pic,
      order: 1,
    });
    for (const [id, p] of c.units) {
      const u = creature(b, 1, id, p);
      u.fresh = false;
      if (b.boss === 0 && (p === 15 || p === 42)) {
        u.banner = true;
        u.name = "Знаменосец";
      }
    }
    const token = (side, p, name, hp, pic, kind) => {
      b.terrain[p] = "floor";
      return spawn(b, side, p, { name, hp, pic, atk: 0, mv: 0, rng: 0, token: kind });
    };
    if (["defend", "endless"].includes(b.goal)) token(0, 9, "Маяк", 22, 5, "beacon");
    if (b.goal === "escort") token(0, 19, "Повозка", 44, 3, "cart");
    if (b.goal === "siege") for (const p of [6, 51]) token(1, p, "Башня", 10, 5, "tower");
    if (b.goal === "hunt") token(1, n === 27 ? 23 : 34, "Гонец", 10, 7, "runner");
    for (const side of b.sides) draw(side, hand);
    const me = b.sides[0];
    if (!me.hand.some((i) => cards[i].kind === "unit")) {
      const k = me.pile.findIndex((i) => cards[i].kind === "unit");
      if (k >= 0) [me.hand[0], me.pile[k]] = [me.pile[k], me.hand[0]];
    }
    refresh(b, 0);
    s.battle = b;
    return true;
  }
  const info = (b) => story.page(b.n, b.branch, b.extra);
  const stats = (id, chain = []) => {
    const pair = fieldKit.units[cards[id].op];
    return pair ? { atk: pair[0], hp: pair[1] } : duels.summon(id, { chain });
  };
  function creature(b, side, id, p) {
    const c = cards[id],
      look = profile(id),
      v = stats(id, b.sides[side].chain);
    const u = spawn(b, side, p, {
      card: id,
      name: c.name,
      atk: v.atk,
      hp: v.hp,
      mv: look.mv,
      rng: ["scout", "owl"].includes(c.op) ? 3 : look.rng,
      pic: look.pic,
      guard: ["guard", "elder"].includes(c.op),
      hidden: c.op === "rogue",
      pierce: ["knight", "owl"].includes(c.op),
    });
    u.order = side ? alive(b).filter((v) => v.side === 1).length : 0;
    return u;
  }
  // The rules engine of «Книги имён» computes suits, pairs, triples and class traits.
  function view(b, side) {
    const me = b.sides[side],
      foe = b.sides[1 - side];
    return {
      catalog: cards,
      last: me.last,
      flame: me.flame,
      chain: me.chain,
      role: side ? -1 : b.role,
      burn: foe.burn,
      block: lead(b, side).shield,
      discard: me.discard,
      spirit: me.spirit,
      used: me.used,
      hand: me.hand,
    };
  }
  const price = (b, id, side = 0) => cards[id].cost + Number(b.sides[side].chain.length >= 3);
  const power = (b, id, side = 0) => duels.power(view(b, side), id);
  const adjacent = (a, p) => dist(a.p, p) === 1;
  const near = (b, p, side) => alive(b).filter((u) => u.side === side && adjacent(u, p) && !u.token);
  const inGrove = (b, p, side) => b.groves.some((g) => g.side === side && dist(g.p, p) <= 1);
  const visible = (u, p) => !(u.hidden || u.veil) || dist(u.p, p) <= 1;
  const range = (b, u) => u.rng + Number(u.rng > 1 && b.terrain[u.p] === "height");
  const castRange = (id) =>
    cards[id].range ?? ([29, 70].includes(id) ? 6 : cards[id].cost >= 3 ? 3 : cards[id].base.heal ? 3 : 4);
  const aim = (b, id, side = 0) =>
    cards[id].aim ?? (cards[id].kind === "unit" ? "unit" : power(b, id, side).hit ? "foe" : "self");
  const needsTarget = (b, id, side = 0) => !["unit", "self", "global"].includes(aim(b, id, side));
  const two = (id) => ["swap", "blink", "trade"].includes(cards[id].op);
  function zone(b, side) {
    const hero = lead(b, side);
    if (!side && b.extra === 3) return [];
    const grown = (p) => !side && perk(b, 1, 3) && inGrove(b, p, 0);
    return cells.filter((p) => open(b, p) && ((side ? px(p) >= 7 : px(p) <= 1) || adjacent(hero, p) || grown(p)));
  }
  function targets(b, id, side = 0, first = null) {
    const c = cards[id],
      from = lead(b, side).p,
      type = aim(b, id, side),
      op = c.op;
    if (type === "unit") return zone(b, side);
    if (!needsTarget(b, id, side)) return [];
    return cells.filter((p) => {
      const u = at(b, p);
      if (first != null && two(id)) {
        if (p === first) return false;
        if (op === "blink") return open(b, p) && dist(first, p) <= 4;
        return (
          u &&
          !u.token &&
          dist(from, p) <= 4 &&
          (op === "swap" ? u.side === side : u.side !== side && !u.lead && visible(u, from))
        );
      }
      if (dist(from, p) > castRange(id)) return false;
      if (type === "free") return open(b, p) && (op !== "hedge" || b.terrain[p] === "floor");
      if (type === "grave") return open(b, p) && b.fallen.some((v) => v.p === p && v.side === side);
      if (type === "area")
        return (
          !["wall", "void"].includes(b.terrain[p]) &&
          (!["hill", "graveyard", "ice", "mist", "bog"].includes(op) || b.terrain[p] === "floor")
        );
      if (type === "friend")
        return (
          u && u.side === side && !u.token && (op !== "copy" || (!u.lead && cells.some((q) => adjacent(u, q) && open(b, q))))
        );
      return (op === "break" && ["wall", "fragile"].includes(b.terrain[p])) || (u && u.side !== side && visible(u, from));
    });
  }
  function area(b, id, p) {
    if (p == null) return [];
    const op = cards[id].op;
    if (["meteor", "grove", "bog", "mist"].includes(op)) return cells.filter((q) => dist(p, q) <= 1);
    if (["line", "ice"].includes(op)) return cells.filter((q) => py(q) === py(p) && dist(p, q) <= 1);
    if (["wallfire", "hedge"].includes(op))
      return cells.filter((q) => px(q) === px(p) && dist(p, q) <= 1 && (op !== "hedge" || q >= p));
    return [p];
  }
  function mark(b, p, msg, color = "#b8ebff") {
    b.fx.push({ p, msg, color });
  }
  function hurt(b, u, n, from = null, pierce = false) {
    if (!u || u.hp <= 0 || n <= 0) return 0;
    const side = b.sides[u.side];
    if (u.lead && side.traps > 0 && n >= 4 && from) {
      side.traps--;
      n -= 3;
      mark(b, u.p, "Ловушка");
      hurt(b, from, 2);
    }
    const blocked = pierce ? 0 : Math.min(u.shield, n);
    u.shield -= blocked;
    const loss = Math.min(u.hp, n - blocked);
    u.hp -= loss;
    mark(b, u.p, loss ? "−" + loss : "Щит", "#ff9f79");
    if (!u.hp) {
      if (u.card === 147 && !u.reborn) {
        u.reborn = true;
        u.hp = 2;
        mark(b, u.p, "Заря");
        return loss;
      }
      if (u.hero && perk(b, 5, 1) && !u.saved) {
        u.saved = true;
        u.hp = 1;
        mark(b, u.p, "Секунда");
        return loss;
      }
      b.log.push(u.name + " пал.");
      if (u.card != null && !u.copy) b.fallen.push({ p: u.p, card: u.card, side: u.side });
      if (!u.lead && !u.token) mourn(b, u);
    }
    return loss;
  }
  // Talents that answer to a death.
  function mourn(b, u) {
    const hero = lead(b, 0);
    if (u.foe) {
      if (perk(b, 3, 3)) b.sides[0].spirit = Math.min(4, b.sides[0].spirit + 1);
      return;
    }
    if (perk(b, 1, 0)) b.groves.push({ p: u.p, side: 0, left: 2 });
    if (perk(b, 3, 1) && hero.hp) hero.hp = Math.min(hero.max, hero.hp + 2);
    if (perk(b, 3, 2) && (hero.grief || 0) < 3) {
      hero.grief = (hero.grief || 0) + 1;
      hero.atk++;
    }
    if (perk(b, 4, 0) && cards[u.card]?.suit === 0) near(b, u.p, 1).forEach((v) => hurt(b, v, 2));
  }
  function cover(b, u) {
    if (!u.lead) return 0;
    const count = near(b, u.p, u.side).length + (u.foe ? alive(b).filter((v) => v.banner).length : 0);
    return Math.min(3, count);
  }
  function protect(b, v) {
    return v.lead ? (near(b, v.p, v.side).find((w) => w.guard) ?? v) : v;
  }
  function damage(b, target, n, from, { spell = false, pierce = false, area = false } = {}) {
    if (!target?.hp || n <= 0) return;
    const v = area ? target : protect(b, target);
    if (v !== target) {
      mark(b, v.p, "Перехват");
      if (!v.foe && perk(b, 0, 4)) v.shield += 2;
    }
    if (spell) n = Math.ceil((n * (5 - cover(b, v))) / 5);
    if (!v.foe && !v.lead && b.role === 0 && adjacent(lead(b, 0), v.p)) n--;
    if (from && dist(v.p, from.p) > 1 && b.terrain[v.p] === "mist") n -= 2;
    if (v.hero && from && !spell && perk(b, 2, 5) && !v.dodged) {
      v.dodged = true;
      n = Math.ceil(n / 2);
    }
    const p = v.p;
    hurt(b, v, n, spell ? null : from, pierce);
    if (!spell && from?.foe && from.hp && !v.foe) {
      const thorns = v.hero && perk(b, 0, 2) && dist(from.p, p) === 1;
      if (thorns || (!v.token && perk(b, 1, 5) && inGrove(b, p, 0))) hurt(b, from, 2);
    }
  }
  function magic(b, side, target, n, opts = {}) {
    damage(b, target, n, lead(b, side), { ...opts, spell: true });
  }
  function apply(b, side, e, target) {
    const me = b.sides[side],
      foe = b.sides[1 - side],
      chief = lead(b, side);
    if (e.hit) magic(b, side, target, e.hit);
    const shield = (e.block || 0) + (e.chill || 0);
    if (shield) {
      chief.shield += shield;
      mark(b, chief.p, "+" + shield + " щит");
    }
    if (e.heal) {
      const healed = Math.min(chief.max - chief.hp, e.heal);
      chief.hp += healed;
      if (healed) mark(b, chief.p, "+" + healed + " ОЗ");
    }
    me.spirit = Math.min(4, me.spirit + (e.spirit || 0));
    foe.burn += e.burn || 0;
    me.mana += e.mana || 0;
    if (e.flame) me.flame = true;
    if (e.draw) draw(me, e.draw);
  }
  function nearest(b, side, p, r = 4) {
    return enemiesOf(b, side)
      .filter((u) => visible(u, p) && dist(p, u.p) <= r)
      .sort((a, c) => dist(a.p, p) - dist(c.p, p) || Number(!!c.lead) - Number(!!a.lead))[0];
  }
  function bringBack(b, side, p = null) {
    if (!side && b.extra === 3) return;
    const k = b.fallen.findLastIndex((v) => v.side === side && (p == null || p === v.p) && open(b, v.p));
    if (k < 0) return;
    const v = b.fallen.splice(k, 1)[0],
      u = creature(b, side, v.card, v.p);
    u.hp = 2 + (b.terrain[u.p] === "grave" ? 3 : 0);
    u.max = Math.max(u.hp, u.max);
    if (!side && perk(b, 3, 0)) u.fresh = u.moved = u.used = false;
    mark(b, u.p, "Возврат");
  }
  function push(b, u, origin, dir, steps = 2) {
    if (!u?.hp || u.token) return;
    for (let i = 0; i < steps; i++) {
      const p = at2(px(u.p) + dir * Math.sign(px(u.p) - px(origin)), py(u.p) + dir * Math.sign(py(u.p) - py(origin)));
      if (!open(b, p)) break;
      u.p = p;
    }
  }
  function fire(b, p) {
    if (["floor", "mist", "bog", "ice", "grave", "height", "fragile"].includes(b.terrain[p])) b.terrain[p] = "fire";
  }
  function relocate(b, u, p) {
    mark(b, u.p, "✦");
    u.p = p;
    mark(b, p, "✦");
    b.last.warp = true;
  }
  function tactical(b, side, id, p, first, e) {
    const op = cards[id].op,
      u = at(b, p),
      hero = lead(b, side),
      points = area(b, id, p);
    const allies = alive(b).filter((w) => w.side === side),
      enemies = enemiesOf(b, side);
    const strike = (v, hit = e.hit, opts) => magic(b, side, v, hit, opts);
    const convert = (t) =>
      points.forEach((q) => {
        if (b.terrain[q] === "floor") b.terrain[q] = t;
      });
    switch (op) {
      case "dash":
        relocate(b, hero, p);
        strike(nearest(b, side, p, 1));
        break;
      case "meteor":
      case "line":
      case "sun":
        for (const v of enemies) if (op === "sun" || points.includes(v.p)) strike(v, e.hit, { area: true });
        break;
      case "wallfire":
        points.forEach((q) => fire(b, q));
        break;
      case "push":
        strike(u);
        push(b, u, hero.p, 1);
        break;
      case "rally":
        near(b, hero.p, side).forEach((v) => {
          if (!v.fresh) v.used = false;
        });
        break;
      case "arrow":
      case "blade":
        strike(u, e.hit + Number(op === "blade" && u.hp < u.max) * 4, { pierce: true });
        break;
      case "break":
        if (u) {
          u.shield = 0;
          strike(u);
        } else b.terrain[p] = "floor";
        break;
      case "stun":
        strike(u);
        u.stun = true;
        break;
      case "ember":
        fire(b, p);
        if (u?.side !== side) strike(u);
        break;
      case "root":
        u.root = true;
        break;
      case "hedge":
        points.forEach((q) => {
          if (open(b, q) && b.terrain[q] === "floor") b.terrain[q] = "fragile";
        });
        break;
      case "grove":
        b.groves.push({ p, side, left: 3 });
        break;
      case "swap":
      case "trade": {
        const a = at(b, first);
        relocate(b, a, p);
        relocate(b, u, first);
        break;
      }
      case "heal":
        u.hp = Math.min(u.max, u.hp + 5);
        mark(b, p, "Лечение");
        break;
      case "oak":
        u.shield += 6;
        u.guard = true;
        break;
      case "hill":
        convert("height");
        break;
      case "bog":
      case "ice":
      case "mist":
        convert(op);
        break;
      case "revive":
        bringBack(b, side, p);
        break;
      case "rain":
        b.terrain = b.terrain.map((t) => (t === "fire" ? "floor" : t));
        allies.forEach((v) => (v.hp = Math.min(v.max, v.hp + 2)));
        break;
      case "blink":
        relocate(b, at(b, first), p);
        break;
      case "pull":
        push(b, u, hero.p, -1);
        break;
      case "copy": {
        const q = cells.find((x) => adjacent(u, x) && open(b, x));
        const copy = creature(b, side, u.card, q);
        copy.copy = 3;
        break;
      }
      case "veil":
        u.veil = true;
        break;
      case "refresh":
        u.moved = false;
        break;
      case "graveyard":
        convert("grave");
        break;
      case "night":
        allies.forEach((v) => {
          v.root = v.stun = false;
          v.shield += 3;
        });
        break;
    }
    // A triple may add damage to a support card. It still needs a nearby enemy.
    if (!cards[id].base.hit && e.hit) strike(nearest(b, side, hero.p));
  }

  function play(b, index, p, side = 0, first = null) {
    const me = b.sides[side],
      id = me.hand[index],
      c = cards[id];
    if (!live(b) || b.phase !== (side ? "enemy" : "player") || !c || price(b, id, side) > me.mana) return false;
    if (two(id) && !targets(b, id, side).includes(first)) return false;
    if ((c.kind === "unit" || needsTarget(b, id, side)) && !targets(b, id, side, first).includes(p)) return false;
    const e = power(b, id, side);
    delete b.undo;
    b.fx = [];
    me.mana -= price(b, id, side);
    me.hand.splice(index, 1);
    let target = at(b, p);
    if (c.kind === "unit") {
      const u = creature(b, side, id, p);
      if (e.hit) target = nearest(b, side, p, 3);
      b.last = { kind: "summon", id: u.id, target: target?.p ?? null };
      if (!side && c.suit === 1 && perk(b, 1, 1)) near(b, p, 1).forEach((v) => (v.root = true));
    } else {
      if (c.kind === "relic") me.relic = true;
      if (c.kind === "trap") me.traps = Math.min(2, me.traps + 1);
      if (c.kind === "curse") me.curse = Math.min(3, me.curse + 1);
      b.last = { kind: "cast", id: lead(b, side).id, target: p };
      if (c.op) {
        tactical(b, side, id, p, first, e);
        e.hit = 0;
      }
    }
    me.chain.push(id);
    me.last = c.suit;
    if (!side && me.chain.length === 3 && perk(b, 5, 2)) lead(b, 0).used = false;
    me.discard.push(id);
    apply(b, side, e, target);
    b.log.push((side ? "Враг · " : "") + c.name);
    settle(b);
    return true;
  }
  function swap(b, index) {
    const me = b.sides[0];
    if (!live(b) || b.phase !== "player" || me.swapped || me.hand[index] == null || (!me.pile.length && !me.discard.length))
      return false;
    delete b.undo;
    me.discard.push(...me.hand.splice(index, 1));
    me.swapped = true;
    if (perk(b, 5, 5)) lead(b, 0).step = true;
    draw(me, 1);
    return true;
  }
  function skill(b) {
    const me = b.sides[0];
    if (!live(b) || b.phase !== "player" || me.used) return null;
    return duels.skill({ ...view(b, 0), hp: 1, enemy: 1, used: false });
  }
  function cast(b) {
    const e = skill(b);
    if (!e) return false;
    delete b.undo;
    b.fx = [];
    const h = lead(b, 0),
      target = nearest(b, 0, h.p);
    b.last = { kind: "cast", id: h.id, target: target?.p ?? null };
    switch (b.role) {
      case 0:
        near(b, h.p, 0).forEach((u) => (u.shield += 3));
        if (target && perk(b, 0, 5)) target.stun = true;
        break;
      case 1:
        b.groves.push({ p: h.p, side: 0, left: 3 });
        if (target) target.root = true;
        break;
      case 2:
        h.jump = true;
        if (perk(b, 2, 4)) near(b, h.p, 0).forEach((u) => (u.veil = true));
        break;
      case 3:
        bringBack(b, 0);
        if (perk(b, 3, 4)) bringBack(b, 0);
        break;
      case 4:
        if (target) {
          fire(b, target.p);
          if (perk(b, 4, 4)) for (const p of cells) if (adjacent(target, p) && at(b, p)?.side !== 0) fire(b, p);
        }
        break;
      case 5:
        alive(b)
          .filter((u) => !u.foe && !u.fresh && !u.token)
          .forEach((u) => (u.used = u.moved = false));
        break;
    }
    apply(b, 0, e, target);
    b.sides[0].used = true;
    b.log.push("Умение · " + classes[b.role].skill);
    settle(b);
    return true;
  }
  // Weighted movement. The origin is final, even when a cheaper path to another cell is found.
  function reach(b, u, parents = {}) {
    if (!u || u.hp <= 0 || u.token || u.rooted) return [];
    if (u.jump) return cells.filter((p) => dist(u.p, p) <= 4 && open(b, p));
    const cost = { [u.p]: 0 },
      todo = [u.p];
    while (todo.length) {
      todo.sort((a, c) => cost[a] - cost[c]);
      const p = todo.shift();
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++) {
          const q = at2(px(p) + dx, py(p) + dy);
          if (!open(b, q)) continue;
          const n = cost[p] + (b.terrain[q] === "bog" ? Math.min(2, u.mv) : 1);
          if (n > u.mv || n >= (cost[q] ?? Infinity)) continue;
          cost[q] = n;
          parents[q] = p;
          todo.push(q);
        }
    }
    return Object.keys(parents).map(Number);
  }
  function route(b, u, p, parents = {}) {
    if (!reach(b, u, parents).includes(p)) return [];
    const path = [p];
    while (parents[path[0]] != null) path.unshift(parents[path[0]]);
    if (u.jump) return [u.p, p];
    const prev = path.at(-2);
    if (b.terrain[p] === "ice") {
      const q = at2(px(p) * 2 - px(prev), py(p) * 2 - py(prev));
      if (open(b, q)) path.push(q);
    }
    if (b.terrain[p] === "portal") {
      const q = cells.find((x) => x !== p && b.terrain[x] === "portal" && open(b, x));
      if (q != null) path.push(q);
    }
    return path;
  }
  const canMove = (u) => u.hp > 0 && !u.token && !u.fresh && (u.jump || u.step || (!u.moved && !u.used)) && !u.rooted;
  const canAttack = (u) => u.hp > 0 && !u.token && !u.used && !u.fresh && !u.stunned;
  const inRange = (b, u) => enemiesOf(b, u.side).filter((v) => visible(v, u.p) && dist(u.p, v.p) <= range(b, u));
  function undo(b) {
    if (!b.undo || !live(b) || b.phase !== "player") return false;
    Object.assign(b, b.undo);
    delete b.undo;
    return true;
  }
  function move(b, id, p) {
    const u = b.units[id];
    if (!live(b) || !u || !canMove(u) || u.side !== (b.phase === "player" ? 0 : 1)) return false;
    const path = route(b, u, p);
    if (!path.length) return false;
    delete b.undo;
    if (!u.foe) b.undo = JSON.parse(JSON.stringify(b));
    b.fx = [];
    b.last = { kind: u.foe ? "enemy" : "walk", id, target: p };
    const q = path.at(-1);
    if (!u.jump)
      for (const w of enemiesOf(b, u.side)) {
        if (w.rng === 1 && !w.stunned && !w.reacted && adjacent(w, u.p) && dist(w.p, q) > 1 && visible(u, w.p)) {
          w.reacted = true;
          damage(b, u, w.atk, w);
          mark(b, w.p, "Дозор");
          if (!u.hp) break;
        }
      }
    if (u.hp) {
      if (u.jump || b.terrain[p] === "portal") relocate(b, u, q);
      else u.p = q;
    }
    u.jump = u.step = false;
    u.moved = true;
    settle(b);
    return true;
  }
  function attack(b, id, p) {
    const u = b.units[id],
      v = at(b, p);
    if (!live(b) || !u || !canAttack(u) || u.side !== (b.phase === "player" ? 0 : 1) || dist(u.p, p) > range(b, u))
      return false;
    if (v ? v.side === u.side || !visible(v, u.p) : b.terrain[p] !== "fragile") return false;
    delete b.undo;
    b.fx = [];
    b.last = { kind: "attack", id, target: p };
    const still = u.hero && !u.moved;
    u.hidden = u.veil = false;
    u.used = u.moved = true;
    if (still && perk(b, 2, 0)) u.step = true;
    if (still && perk(b, 5, 0)) u.used = false;
    if (!v) {
      b.terrain[p] = "floor";
      mark(b, p, "Пролом");
      return true;
    }
    const flank = at2(px(p) + Math.sign(px(p) - px(u.p)), py(p) + Math.sign(py(p) - py(u.p)));
    const ally = at(b, flank);
    const bonus = ally?.side === u.side && !ally.token ? (!u.foe && b.role === 2 ? 2 : 1) : 0;
    if (bonus) mark(b, p, "Фланг +" + bonus);
    const defender = protect(b, v);
    damage(b, v, u.atk + bonus, u, { pierce: u.pierce });
    if (u.hero && perk(b, 1, 2)) defender.root = true;
    if (u.hero && b.role === 4 && b.terrain[p] === "fire")
      for (const w of near(b, p, 1)) {
        magic(b, 0, w, 2, { area: true });
        if (perk(b, 4, 3)) push(b, w, p, 1, 1);
      }
    if (u.hero && perk(b, 3, 5)) for (const w of near(b, p, 1)) if (w !== defender) damage(b, w, 2, null, { area: true });
    if (u.hero && perk(b, 4, 2)) fire(b, p);
    const silent = u.hero && perk(b, 5, 3);
    if (!silent && defender.hp && u.hp && !defender.stunned && dist(u.p, defender.p) <= range(b, defender)) {
      defender.hidden = false;
      damage(b, u, defender.atk, defender, { pierce: defender.pierce });
    }
    if (u.hero && u.hp && !defender.hp && perk(b, 2, 3) && !u.avenged) {
      u.avenged = true;
      u.used = false;
    }
    if (u.hero && defender.hp && perk(b, 0, 3)) push(b, defender, u.p, 1, 1);
    settle(b);
    return true;
  }
  function forecast(b, id, p) {
    const probe = JSON.parse(JSON.stringify({ ...b, undo: null }));
    if (!attack(probe, id, p)) return null;
    const loss = (side) => b.units.reduce((n, u) => n + (u.side === side ? u.hp - probe.units[u.id].hp : 0), 0);
    return [loss(1), loss(0)];
  }

  function reinforcements(b, positions, card = 2, boost = 0) {
    for (const p of positions) {
      const q = open(b, p) ? p : cells.filter((x) => open(b, x) && px(x) >= 5).sort((a, c) => dist(a, p) - dist(c, p))[0];
      if (q == null) break;
      const u = creature(b, 1, card, q);
      u.atk += boost;
      u.max = u.hp += boost;
    }
  }
  function bossPhase(b, enemy) {
    const type = b.boss;
    const thresholds = type === 0 ? [30, 15] : [Math.ceil(enemy.max * 0.6), Math.ceil(enemy.max * 0.3)];
    while (enemy.hp > 0 && enemy.hp <= thresholds[b.stage - 1]) {
      const mid = ++b.stage === 2;
      mark(b, enemy.p, "Фаза " + b.stage);
      b.log.push(story.bosses[type][0] + " · " + b.stage);
      if (type === 0) {
        if (mid) {
          b.terrain = b.terrain.map((t) => (["wall", "fragile"].includes(t) ? "floor" : t));
          reinforcements(b, [5, 50]);
        } else {
          enemy.atk += Math.min(3, b.fallen.length);
          enemy.double = true;
          collapse(b);
        }
      } else if (type === 1) {
        if (mid) b.terrain = b.terrain.map((t, p) => (t === "floor" && px(p) % 2 === 0 ? "bog" : t));
        else for (const u of enemiesOf(b, 1)) push(b, u, at2(8, py(u.p)), 1);
      } else if (type === 2) {
        if (mid)
          enemiesOf(b, 1)
            .filter((u) => u.card != null)
            .slice(0, 2)
            .forEach((u, i) => reinforcements(b, [i ? 51 : 6], u.card));
        else {
          for (const u of enemiesOf(b, 1)) u.shield = 0;
          b.sides[0].burn += 4;
        }
      } else if (type === 3) {
        if (mid) {
          for (const p of [13, 22, 31, 40]) if (open(b, p)) b.terrain[p] = "fragile";
        } else {
          enemy.double = true;
          reinforcements(b, [5, 50], b.fallen.at(-1)?.card ?? 2);
        }
      } else if (type === 4) {
        if (mid) reinforcements(b, [6, 15, 42], 1);
        else enemy.hp += Math.min(12, alive(b).filter((u) => u.foe && !u.lead).length * 2);
      } else if (type === 5) {
        if (mid) b.terrain = b.terrain.map((t) => (t === "floor" ? "ice" : t));
        else for (const u of enemiesOf(b, 1)) u.root = true;
      } else if (type === 6) {
        if (mid) cells.filter((p) => adjacent(enemy, p)).forEach((p) => fire(b, p));
        else for (const u of enemiesOf(b, 1)) hurt(b, u, 4);
      }
    }
  }
  function collapse(b) {
    const depth = Math.min(2, (b.depth = (b.depth || 0) + 1));
    for (const p of cells)
      if (Math.min(px(p), 8 - px(p), py(p), 5 - py(p)) < depth) {
        const v = at(b, p);
        if (v) hurt(b, v, 3);
        if (!v?.hp) b.terrain[p] = "void";
      }
  }
  function settle(b) {
    if (b.result) return;
    const me = lead(b, 0),
      enemy = lead(b, 1);
    if (b.boss != null && enemy.hp) bossPhase(b, enemy);
    const cart = b.units.find((u) => u.token === "cart");
    if (!me.hp || cart?.hp === 0 || b.units.some((u) => u.token === "beacon" && !u.hp)) b.result = "loss";
    else if (
      (b.goal === "duel" && !enemy.hp) ||
      (b.goal === "siege" && !alive(b).some((u) => u.token === "tower")) ||
      (b.goal === "hunt" && !alive(b).some((u) => u.token === "runner")) ||
      (b.goal === "escape" && px(me.p) === 8) ||
      (cart && px(cart.p) === 8) ||
      b.held >= 3
    )
      b.result = "win";
    if (b.result) delete b.undo;
  }
  function progress(b) {
    const cart = alive(b).find((u) => u.token === "cart");
    if (cart) cart.shield = 0;
    if (cart && near(b, cart.p, 0).length) {
      cart.shield = 5;
      const q = [0, -1, 1].map((d) => at2(px(cart.p) + 1, py(cart.p) + d)).find((p) => open(b, p));
      if (q != null) cart.p = q;
    }
    settle(b);
    if (!b.result && ((b.goal === "hunt" && b.turn >= 6) || (b.extra === 4 && b.turn >= 3))) b.result = "loss";
  }
  function nextRound(b) {
    if (b.goal === "capture")
      b.held = cells.filter((p) => b.terrain[p] === "altar" && at(b, p)?.side === 0).length >= 2 ? b.held + 1 : 0;
    if (b.goal === "defend" && b.turn >= 7) b.result = "win";
    for (const [turn, positions, card, boost = 0] of info(b).waves || [])
      if (turn === b.turn && !b.result) reinforcements(b, positions.slice(0, 2 + b.difficulty), card, boost);
    if (b.goal === "endless" && b.turn % 3 === 0) {
      const wave = Math.floor(b.turn / 3);
      reinforcements(b, [6, 51, 34], wave % 3, wave);
      const enemy = lead(b, 1);
      if (!enemy.hp) {
        const p = cells.find((x) => px(x) >= 6 && open(b, x));
        if (p != null) {
          enemy.hp = enemy.max;
          enemy.p = p;
          enemy.atk++;
        }
      }
      hurt(
        b,
        b.units.find((u) => u.token === "beacon"),
        wave,
      );
    }
    if (b.boss === 0 && b.stage === 3) collapse(b);
    settle(b);
    if (!live(b)) return;
    b.turn++;
    b.phase = "player";
    draw(b.sides[0], 3);
    refresh(b, 0);
    b.log = b.log.slice(-12);
    if (b.goal === "endless") {
      // Keep old corpses and the action snapshots out of long-running wave saves.
      b.units = b.units.filter((u) => u.lead || u.hp);
      b.units.forEach((u, id) => (u.id = id));
      b.fallen = b.fallen.slice(-30);
    }
  }
  function upkeep(b, side) {
    const me = b.sides[side],
      foe = b.sides[1 - side],
      enemy = lead(b, 1 - side);
    b.fx = [];
    const total = me.spirit + me.curse;
    if (total && lead(b, side).hp) {
      const origin = lead(b, side).p;
      const target = enemy.hp && dist(origin, enemy.p) <= 4 && visible(enemy, origin) ? enemy : nearest(b, side, origin, 4);
      if (target) magic(b, side, target, Math.min(5, total));
    }
    if (foe.burn) {
      hurt(b, enemy, foe.burn);
      foe.burn--;
    }
    if (me.relic) lead(b, side).shield += 2;
    for (const u of alive(b).filter((v) => v.side === side)) {
      if (u.copy && !--u.copy) {
        u.hp = 0;
        continue;
      }
      if (b.terrain[u.p] === "fire") {
        if (u.hero && perk(b, 4, 5)) u.hp = Math.min(u.max, u.hp + 2);
        else if (!(u.hero && perk(b, 4, 1))) hurt(b, u, 1);
      }
      if (u.hero && perk(b, 2, 2) && !enemiesOf(b, 0).some((v) => adjacent(v, u.p))) u.hidden = true;
      if (u.hp && u.card === 148) near(b, u.p, side).forEach((w) => (w.hp = Math.min(w.max, w.hp + 2)));
    }
    for (const g of b.groves)
      if (g.side === side) {
        for (const v of alive(b))
          if (v.side === side && dist(g.p, v.p) <= 1) v.hp = Math.min(v.max, v.hp + 2 + 2 * Number(!side && perk(b, 1, 4)));
        g.left--;
      }
    b.groves = b.groves.filter((g) => g.left > 0);
    settle(b);
  }
  function refresh(b, side) {
    const me = b.sides[side];
    me.mana =
      Math.min(5, b.turn + 2) +
      Number(b.terrain[lead(b, side).p] === "mana") +
      Number(!side && perk(b, 5, 4) && b.turn >= 3);
    if (!side && b.extra === 5) me.mana = 3;
    me.chain = [];
    me.last = null;
    me.flame = false;
    me.swapped = false;
    lead(b, side).shield = 0;
    for (const u of alive(b))
      if (u.side === side) {
        u.moved = u.used = u.fresh = u.reacted = u.veil = u.step = u.avenged = u.dodged = false;
        u.stunned = !!u.stun;
        u.rooted = !!u.root;
        u.stun = u.root = false;
        if (u.hero) u.jump = false;
        if (b.terrain[u.p] === "altar") u.shield++;
        if (!side && perk(b, 0, 0) && adjacent(u, lead(b, 0).p)) u.shield += 2;
      }
  }
  function end(b) {
    if (!live(b) || b.phase !== "player") return false;
    delete b.undo;
    upkeep(b, 0);
    if (live(b)) progress(b);
    if (!live(b)) return true;
    b.phase = "enemy";
    draw(b.sides[1], 3);
    refresh(b, 1);
    b.queue = [
      "cards",
      ...alive(b)
        .filter((u) => u.foe && !u.token)
        .sort((a, c) => px(a.p) - px(c.p) || a.id - c.id)
        .map((u) => u.id),
    ];
    return true;
  }

  // Three search depths: first legal action, positional scoring, then look ahead for a pair.
  function value(b, u, v, n) {
    const kill = n >= v.hp + v.shield;
    return (
      (kill ? (v.lead ? 500 : 35) : 0) +
      (v.token ? 35 : v.lead ? 14 : v.atk * 2) +
      Math.min(n, v.hp) -
      (u && dist(u.p, v.p) <= range(b, v) && !kill && v.atk >= u.hp + u.shield ? 18 : 0)
    );
  }
  function chooseCard(b) {
    const side = b.sides[1],
      chief = lead(b, 1),
      foe = lead(b, 0);
    const limit = [1, b.n >= 8 && b.extra == null && b.turn >= 3 ? 3 : 2, 4][b.difficulty];
    if (!chief.hp || side.chain.length >= limit) return null;
    let best;
    side.hand.forEach((id, i) => {
      const cost = price(b, id, 1);
      if (cost > side.mana) return;
      const c = cards[id],
        e = power(b, id, 1),
        type = aim(b, id, 1);
      if (type === "unit" && alive(b).filter((u) => u.foe && u.card != null).length >= 4 + b.difficulty) return;
      const opts = ["self", "global"].includes(type) ? [null] : targets(b, id, 1);
      for (const p of opts) {
        const u = at(b, p),
          q = two(id) ? targets(b, id, 1, p)[0] : null;
        if (two(id) && q == null) continue;
        let score = 3 + (e.block || 0) / 2 + (e.spirit || 0) * 2 + (e.draw || 0) * 2;
        if (type === "unit") {
          score = 7 + c.cost * 2 - dist(p, foe.p);
          if (adjacent(chief, p) && cover(b, chief) < 2) score += 5;
          if (b.terrain[p] === "fire") score -= 5;
          if (b.terrain[p] === "altar") score += 8;
        } else if (type === "foe" && u) score += value(b, null, u, e.hit || 1);
        else if (type === "area") score += area(b, id, p).reduce((n, x) => n + (at(b, x)?.side === 0 ? 4 : 0), 0);
        else if (type === "friend") score += u.max - u.hp;
        if (b.difficulty === 2) {
          if (c.after === side.last) score += 5;
          if (side.hand.some((k, j) => j !== i && cards[k].after === c.suit && price(b, k, 1) + cost <= side.mana))
            score += 3;
        }
        score /= cost;
        if (!best || (b.difficulty && score > best.score))
          best = { i, p: two(id) ? q : p, first: two(id) ? p : null, score };
      }
    });
    return best;
  }
  function act(b, u) {
    const chief = lead(b, 1);
    const strike = () => {
      const list = inRange(b, u);
      if (!list.length || !canAttack(u)) return null;
      const v = b.difficulty ? list.sort((a, c) => value(b, u, c, u.atk) - value(b, u, a, u.atk))[0] : (list.find((v) => !v.token) ?? list[0]);
      if (!attack(b, u.id, v.p)) return null;
      if (u.double && !u.second && u.hp) {
        u.second = true;
        u.used = false;
        b.queue.unshift(u.id);
      }
      return b.last;
    };
    if (!u.moved) u.second = false;
    const inReach = inRange(b, u),
      retreat = b.difficulty && u.hp <= u.max / 3 && inReach.some((v) => v.atk >= u.hp && v.hp > u.atk);
    if (
      inReach.length &&
      !retreat &&
      (u.rng === 1 || !b.difficulty || u.moved || inReach.every((v) => dist(v.p, u.p) > v.rng))
    )
      return strike();
    const stays = u.banner || (u.lead && (b.boss === 0 ? b.stage === 1 : !info(b).roam && b.stage === 1));
    if (stays || !canMove(u) || (u.lead && b.turn < 3)) return strike();
    const foes = enemiesOf(b, 1),
      points = reach(b, u);
    const objectives = b.goal === "capture" ? cells.filter((p) => b.terrain[p] === "altar" && !at(b, p)?.foe) : [];
    // In the handmade defences the raiders march on the beacon instead of chasing the hero.
    const lure = info(b).waves ? 5 : 2;
    function score(p) {
      const distance = Math.min(...foes.map((v) => dist(v.p, p) - (v.token ? lure : v.lead ? 0.4 : 0)));
      if (!b.difficulty) return distance;
      const danger = foes.reduce((n, v) => n + (dist(v.p, p) <= range(b, v) ? v.atk : 0), 0);
      let weight = Math.max(0, distance - u.rng) * 5 + danger * (retreat ? 5 : b.difficulty === 2 ? 1.1 : 0.55);
      if (retreat) weight -= distance * 2;
      if (b.terrain[p] === "fire") weight += 4;
      if (u.rng > 1 && distance < u.rng) weight += 2;
      if (b.terrain[p] === "height" && u.rng > 1) weight -= 3;
      if (!u.lead && chief.hp < chief.max * 0.5 && adjacent(chief, p)) weight -= 4;
      if (objectives.length) weight = Math.min(weight, Math.min(...objectives.map((q) => dist(q, p))) * 4 - 4);
      if (b.terrain[p] === "altar") weight -= 8;
      return weight;
    }
    const best = points.map((p) => ({ p, w: score(p) })).sort((a, c) => a.w - c.w)[0];
    if (!best || best.w >= score(u.p)) return strike();
    const id = u.id;
    if (!move(b, id, best.p)) return strike();
    if (canAttack(u) && inRange(b, u).length) b.queue.unshift(id);
    return b.last;
  }
  function enemyStep(b) {
    if (!live(b) || b.phase !== "enemy") return null;
    while (b.queue.length) {
      if (b.queue[0] === "cards") {
        const m = chooseCard(b);
        if (m && play(b, m.i, m.p, 1, m.first)) return b.last;
        b.queue.shift();
        continue;
      }
      const u = b.units[b.queue.shift()];
      if (!u?.hp) continue;
      const step = act(b, u);
      if (step) return step;
    }
    upkeep(b, 1);
    if (live(b)) nextRound(b);
    return null;
  }
  function rewards(s, n) {
    return (story.rewards[n] || []).filter((id) => !s.owned.includes(id));
  }
  function won(b) {
    return b.result === "win" || (!b.result && b.goal === "duel" && !lead(b, 1).hp && lead(b, 0).hp > 0);
  }
  function claim(s, id, choice) {
    const b = s.battle;
    if (!b || live(b) || !won(b)) return false;
    if (b.extra != null) {
      if (!s.records.includes(b.extra)) s.records.push(b.extra);
      if (b.extra < 3 && !s.owned.includes(147 + b.extra)) s.owned.push(147 + b.extra);
      s.battle = null;
      return true;
    }
    const first = b.n === s.cleared,
      c = story.chapters[b.n],
      offer = first ? rewards(s, b.n) : [];
    if ((offer.length && !offer.includes(id)) || (first && c.choice && ![0, 1].includes(choice))) return false;
    if (offer.length) s.owned.push(id);
    if (first) {
      if (c.choice) s.choices[b.n] = choice;
      s.cleared++;
      s.done = s.cleared === story.chapters.length;
      upgrade(s);
    }
    s.battle = null;
    return true;
  }
  function retreat(s) {
    if (!s.battle) return false;
    if (s.battle.goal === "endless") s.best = Math.max(s.best, s.battle.turn - 1);
    s.battle = null;
    return true;
  }
  function changeHero(s, i) {
    if (s.battle || !classes[i]) return false;
    s.active = i;
    return true;
  }
  return {
    size,
    cells,
    cols,
    rows,
    px,
    py,
    dist,
    leaders,
    kinds,
    suits,
    cards,
    classes,
    story,
    kit: fieldKit,
    gifts,
    upgrade,
    train,
    stats,
    info,
    won,
    fresh,
    valid,
    edit,
    available,
    cap,
    count,
    owner,
    pool,
    page,
    branch,
    start,
    lead,
    alive,
    at,
    live,
    price,
    power,
    range,
    cover,
    castRange,
    aim,
    needsTarget,
    targets,
    two,
    area,
    zone,
    play,
    swap,
    skill,
    cast,
    reach,
    route,
    canMove,
    canAttack,
    inRange,
    move,
    attack,
    forecast,
    undo,
    end,
    enemyStep,
    rewards,
    claim,
    retreat,
    changeHero,
    profile,
  };
})();
