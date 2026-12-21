# Changelog

<!--
Telegram: end each version's section with a hidden block for the StillCraft chat. Start it with a
line "<!-- tg", then 2-4 short lines in Russian for users (what is new, what is fixed), no markdown,
then close it like any HTML comment. The release notes carry it, and the chat bot posts those lines.
-->

## [0.11.0] - 2026-12-21

- Expanded «Хроника рубежа» to 32 chapters across four acts. Previous chapter progress, choices and decks carry over.
- Added 36 tactical cards, three legendary creatures, six talent trees, three difficulty levels and seven mission types.
- Added phased bosses, challenges and endless defense. The board now supports spell ranges, cover, flanking, reactions, portals, fog and destructible barriers.
- Added attack previews, movement undo, threat highlighting and faster opponent turns. Added rule and mobile browser tests.

<!-- tg
«Хроника рубежа» выросла до 32 глав. После прежнего финала можно сразу начать второй акт.
36 тактических карт, три легенды, таланты героев и семь типов заданий.
Сразитесь с тайными боссами и проверьте, сколько волн выдержит маяк.
-->

## [0.10.0] - 2026-12-19

- **New mode: «Хроника рубежа».** A tactical CCG: «Книга имён» cards and heroes on the 9×6 board of the expedition, in both the flat and the 3D view. Eight story chapters with three branch choices, two epilogues, card rewards and a separate collection and deck per hero.
- **Shared arena.** The 3D arena can now draw a board lent by another mode (`arena.use`).
- **New audit script.** `node audit/field.cjs` plays every chapter with every hero and checks rules and saves.

<!-- tg
Новый режим «Хроника рубежа»: колода «Книги имён» на клеточном поле тактического похода, в 2D и 3D.
8 сюжетных глав с развилками и двумя эпилогами, герой сам ходит и бьёт на поле.
-->

## [0.9.0] - 2026-12-19

- **New single-player CCG mode: «Книга имён».** Choose one of 6 classes, build a 12-card deck from 111 cards across 9 schools, and follow a branching story through 5 volumes, 40 chapters, 60 encounters, 3 secret bosses, and post-game trials.
- **New mode entry art.** Replaced the sprite-sheet frame on the mode selector with a dedicated illustrated cover (`assets/book-entry.png`) featuring the three suits, the open Book of Names, the wax-sealed letter, and the black eclipse.
- **Rebalanced deck schools.** Buffed Alchemy (added creatures to the recipe and boosted mixture damage to 6), Curses (+2 shield on cast), Blood Pact (+2 shield with the first Fire card), Madness (runes boosted to 10 damage / 10 shield), and Sacred Order (+4 shield on guard).
- **Clearer rules and chapter tips.** Split the «Книга имён» rules book into 4 scannable tabs with icon medallions (Start, Lanes, Combos, Later) and condensed chapter-screen modifiers.
- **Upgraded enemy & unit dossiers.** Redesigned inspection screens in both modes with role-tinted double-gold frames, live HP bars, status pills, card chips, and clickable inspection of every card in the enemy's hand, deck, and discard pile.

<!-- tg
Вышел Godfall 0.9.0 — добавлен одиночный сюжетный режим ККИ «Книга имён»: 5 томов, 40 глав, 111 карт, 6 классов, 9 школ колод и испытания после финала.
Обновлена обложка входа в ККИ, выровнен баланс слабых школ («Алхимия», «Проклятия», «Кровавый договор», «Безумие», «Священный орден»).
Переработана книга правил (4 вкладки с иконками) и досье врагов в обоих режимах: теперь можно подробно смотреть каждую карту в руке, колоде и сбросе противника.
-->

## [0.8.1] - 2026-12-17

- **Larger battlefield on phones.** The 2D board uses more of the screen, with larger portraits and clearer attack and health numbers. The 3D camera brings the back row closer in portrait mode.
- **Zoom in during battle.** Tap the magnifying glass beside 2D and 3D, then drag the field with one finger. Tap an enemy portrait to bring that enemy into view. Tap the magnifying glass again to see the whole board.
- **Short screens.** The hand and turn controls stay on screen while you move around the battlefield.

<!-- tg skip -->

## [0.8.0] - 2026-12-16

- **World opening.** On first launch four painted slides tell how the gods fell, why the sun went out, what the Judge does with the Book of the Living and why the road leads through three seals. Replay it from «Настройки → Пролог».
- **One case against the Judge.** The mystery after the ambush is now framed as evidence against the Judge: it opens after the gate, gains a clue on the map and closes at the third seal. The ambush page explains the premise in plain words and keeps its painting on phones.
- **More story with art.** Entering the second and third land shows a page about that land and its fallen god. Each fallen god speaks before the fight for its seal. Rewards after ordinary fights cycle through five paintings instead of repeating one.
- **Matching art.** New paintings for all 12 cases and their clues. Events show the panel closest to their text.
- **New app icon.** The hero's helm before the black sun.
- New story pages apply to new runs; saved runs keep their pages.

<!-- tg skip -->

## [0.7.0] - 2026-12-16

- **New tutorial.** The lesson has four stages: battle basics, cards and skills, tactics, rewards and the map. Tap the hint under the board or the stage name for an explanation; the pause menu replays the free part of the fight. The training run never touches the main save.
- **Card motion.** Cards are drawn, played and returned with short animations. Reduced-motion settings turn them off.
- **New art.** A new title screen with a wide version for tablets, new illustrations for the story and the Hall, a new app icon and an Android launch screen.
- **Story.** The dawn page after the ambush names the place, the companion and the enemies; each companion has a reason to join.
- **Clearer text.** Skill, card and combo descriptions are rewritten in plain words; each class has a one-line summary.

<!-- tg skip -->

## [0.6.0] - 2026-12-15

First public release. The game is in Russian.

- **Deck at a glance.** «Подробнее → Колода» shows each card's effect, mana cost and copies next to its picture; during a run the list counts relic upgrades.
- **Class combos.** All 11 classes have a combo that fires once a turn. A turquoise ✦ on a tile shows how to finish it; tap the combo or the task above the board for the rules.
- **Starting decks.** New decks for the Faceless, the Gatekeeper and the Cartographer. The Gravedigger's «Жатва» no longer gives mana and shield when summons die; the Saltmaker's «Соляной круг» gives 3 shield.
- **Gods of the land.** Each god starts with 6 shield; every task done in the fight removes 3. Reach the crown in 6 steps before full awakening for 5 shield at the start of that fight.
- **Small bands.** After the ambush, a band with one companion or none pays 1 less mana for the first card each turn.
- Balance and combos apply to new runs; saved runs and replays from the archive keep the old rules.

<!-- tg skip -->
