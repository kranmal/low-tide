# Low Tide

A one-screen solitaire with a tide, for Android, iPhone and the browser. Clear seven columns of cards by playing one higher or one lower, while the water rises and locks the columns you leave too long.

![The game's icon: an ace half under water](lowtide_app/res/mipmap-xxxhdpi/back.png)

Version 1.0. Built for and tested on one phone, a Pixel 9a. "Low Tide" is a working title, and nobody has checked that the name is free to use.

## How to play

- Tap a column if its end card is one higher or lower than yours. Suits don't matter, and ace sits next to king.
- Swap your card with the one in your pocket at any time.
- When you're stuck, turn a card from the pile. Every third turn floods a column, and the buoy shows which one is next.
- Play two or more cards before you turn, and the tide waits.
- Empty a column to drain the fullest flooded one.

The full rules, and how they were tested, are in [lowtide/RULES.md](lowtide/RULES.md).

## What is in it

- **Daily deal** with a day streak, chosen by the date on your device.
- **Free play** on Calm, Normal and Storm, each with its own saved game and results.
- Every deal given out has a known win, found and replayed by a computer player.
- Undo, as far back as the last turned card.
- The harbour, water and cards are drawn in WebGL 2, and all sound is made in code with no samples.
- The Android app has no ads and no internet permission.

## Layout

| Folder | What |
|---|---|
| `lowtide/` | The game. `rules.js` holds the rules with no page code; `look.js` draws; `sound.js` makes the sound; `game.js` joins them |
| `lowtide_app/` | The Android app: a small Java shell that shows the same files |
| `lowtide_ios/` | The iPhone app: a small Swift shell that shows the same files |
| `lowtide_test/` | Computer players, rule checks and phone checks |

## Playing in a browser

Open `lowtide/index.html` in a browser with WebGL 2. This version loads its fonts from Google Fonts.

## Building the app

You need Android 13 (API 33) or newer on the phone, and Windows for the script as written. It calls the Android tools directly, without Gradle, and expects them in `%USERPROFILE%\android-tools`:

- `jdk\<version>`, a JDK 17
- `sdk` with `platforms`, `build-tools` and `platform-tools`

It also needs the usual debug keystore at `%USERPROFILE%\.android\debug.keystore`. For the intended lettering, see [lowtide_app/fonts](lowtide_app/fonts/README.md).

```powershell
.\lowtide_app\build.ps1            # builds %USERPROFILE%\lt-build\lowtide.apk
.\lowtide_app\build.ps1 -Install   # and installs it on a connected phone
```

The script empties `%USERPROFILE%\lt-build` on every build. The app is signed with your local debug key, so it is for your own phone and not for a store.

### iPhone

You need a Mac with Xcode 16 or newer, and an iPhone with iOS 17 or newer. Put your Apple team in `lowtide_ios/team.xcconfig`, which git ignores:

```
DEVELOPMENT_TEAM = ABCDE12345
```

Then open `lowtide_ios/LowTide.xcodeproj`, pick your phone and press Run. The build copies the game from `lowtide/`, so there is nothing to keep in step. It uses the same optional [fonts](lowtide_app/fonts/README.md), and without them the iPhone's own condensed ones.

## Tests

These need Node:

```powershell
node lowtide_test\rules_test.js                                  # each rule, and replayed wins
node lowtide_test\deals.js 300 lowtide_test\levels.json 5000     # computer players on fresh deals
```

`phone_check.ps1` measures speed on a connected, unlocked phone (Node 22 or newer).

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE.md). You may use, change and share this for any noncommercial purpose. If you pass it on, include the licence and the notice in [NOTICE](NOTICE). Commercial use is not covered.

The licence covers what is in this repository. The fonts are not included and have their own licence.