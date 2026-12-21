<div align="center">

<img src="docs/logo.png" width="96" alt="Godfall" />

# Godfall

### A tactical card game in the lands of dead gods

[Website](https://bigdevwhale.github.io/stillcraft/apps/godfall/) · [Download APK](https://github.com/bigdevwhale/godfall/releases/latest/download/Godfall.apk) · [Русский](README.ru.md) · [Changelog](CHANGELOG.md)

</div>

When the gods died, the sun stopped rising. Now at every dawn the Golden Judge strikes one name from the book of the living. Today your band walks out to meet him.

The game is in Russian. No ads, no purchases, no internet.

<p align="center">
<img src="docs/screenshots/0-heroes.png" width="160" alt="Choosing a hero">
<img src="docs/screenshots/1-confession.png" width="160" alt="A confession">
<img src="docs/screenshots/2-ambush.png" width="160" alt="The ambush">
<img src="docs/screenshots/3-map.png" width="160" alt="The map of a land">
<img src="docs/screenshots/4-hall.png" width="160" alt="The Hall of Memory">
</p>

## How it plays

- **The Book of Names.** Choose «Книга имён» for a solo card campaign with six swappable heroes, 40 chapters, 60 story encounters across the branches and 20 main endings. Open «Карта пути» to visit the merchant, train your hero or find three secret bosses. Build a deck from 111 cards, choose one of nine schools and collect alternate illustrations. Surviving creatures become veterans. Nine legends can change the epilogue.
- **Chronicle of the Frontier.** Choose «Хроника рубежа» for a 32-chapter campaign on a 9×6 board. Lead six heroes through four acts, escort a cart, hold altars, hunt a courier and face seven bosses including three hidden encounters. Build a deck with 36 new tactical cards and three legends. Three difficulty levels, optional challenges and endless defense are available in 2D and 3D.
- **Beyond the second volume.** Talk to companions at «У костра». Choices change the effects of reward cards on this path. If you accept help after a defeat, win the rematch to clear your debt. After chapter 40, «Испытания» opens three challenge routes with different combat rules.
- **Card battles.** Tap or drag a creature to any of three positions in the lower row. Use «Применить» for spells, artifacts, traps and curses. Tap an unopposed ally to protect your hero, or tap the enemy portrait to inspect their deck. The first three cards each turn trigger one of 15 combinations.
- **Eleven heroes.** Raise a fighter from an old grave, pull an ally out of the line of fire or leave a shadow that strikes with you. Every class has its own deck, a combo that fires once a turn, a prologue, two epilogues and a defeat of its own.
- **Read the enemy.** Foes show what they will do. A gold arrow shows how much life a target keeps after your blow, a red minus shows what your band will lose. Change places and see who lives through the next turn.
- **Three lands of six.** Free a prisoner, hold an altar, break a ritual or last out a siege. Each land has its own rule and its own god; on the throne the Judge takes one of three forms.
- **The road.** Build the deck, find relics, listen to companions. By the underground river you can trade someone else's memory for power, and the one who trusted you will find out.
- **Numbers:** 92 cards, 42 relics, 12 road stories, a daily challenge, a Hall of Memory with 193 encyclopedia entries and an archive of finished stories.
- **Two views.** A 3D arena or a flat top-down board, portrait or landscape.

## Build

The game is plain HTML, CSS and JavaScript: open `index.html` in a browser, or run `node build.cjs Godfall.html` for a single offline file. `node test.cjs` checks cards, oaths, the forecast and 132 bot runs; the Playwright checks are listed in [README.ru.md](README.ru.md).

The Android app (`android/`, package `game.godfall.android`) wraps the game in a WebView with saves in Room. Build it with Android SDK 36 and JDK 21: `.\gradlew.bat :app:assembleDebug`. Pushing a `v*` tag builds a signed APK in GitHub Actions and publishes a release with the notes from `CHANGELOG.md`.

## License

MIT. Fonts: Alegreya, Cormorant Garamond, PT Sans and Spectral (SIL OFL, `assets/*.txt`). Pictures were made with the help of a neural network; prompts are in `release/ART-0.4.0.md`.
