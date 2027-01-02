# Turner's Row

**Carve, paint and sell wooden pieces in your own 3D woodturning shop.** [Download for Windows, Android or web](https://github.com/Arshit-Tripathi/Woodturning-3d-game/releases/latest)

![A customer ordering in Turner's Row](screenshots/shop.png)

A 3D woodturning shop game for the browser. Open `index.html` in Chrome, Edge, Firefox or Safari. There is nothing to install, and it works offline.

## How it plays

1. Customers line up and name a shape, a material and a price. Accept, decline or ask for more. You must take the last order, or restart the line.
2. At the lathe: carve to the white line, smooth (too much sanding wears the shape away), paint, stencil, and varnish or polish. Cut right through and the short end falls off.
3. The customer pays by score. You can also keep a piece for auction, which costs the material but no reputation.
4. Each day has four lines. Every customer in a line pays more than anyone in the line before, from pine up to gold and plutonium. Each order you deliver in one sitting also raises what later customers pay; reloading or starting a new game brings prices back to normal.
5. The auction and supplies are open at any time from the buttons at the top. Between lines you can also make your own pieces.
6. Small tips appear as you meet each feature. The full list is in Settings, under How to play.

Work at your own pace: a score of 60 earns the full price, 75 adds tips, and 97 earns a masterpiece bonus. Scores of 90 or more in a row build a perfect streak that raises your pay by up to 50%. Some blanks hide a knot, a crack or a gem.

Radioactive metals fill your radiation badge while you work. At 100% the piece loses 15 points.

Controls: mouse or touch. At the lathe the tool stays where you left it: hold and drag anywhere, and it moves as far as you drag (up is towards the piece). The spray can is different: it waits at the bottom and sprays wherever you press. You can also use the arrow keys to move and Space to press. Progress saves in the browser.

## Downloads

Download the newest version from [Releases](https://github.com/Arshit-Tripathi/Woodturning-3d-game/releases/latest):

- `TurnersRow-Windows.zip`: extract it, then open `Turner's Row.exe`. F11 is full screen.
- `TurnersRow.apk`: open it on an Android phone (Android 7 or newer) to install. Install updates over the old version to keep your progress.
- `TurnersRow-Web.zip`: the browser version, ready to upload to itch.io, CrazyGames or any web host.

To publish an update, raise `versionCode` and `versionName` in `packaging/android/AndroidManifest.xml`, push, then open Actions, choose "Build and release" and press Run workflow. GitHub builds all three files and signs the APK with keys held in encrypted repository secrets. The keys are not in this repository.

## Files

- `js/data.js`: shapes, woods, prices, orders and the save file
- `js/audio.js`: all sound effects and music, generated in code
- `js/models.js`: workpiece, wood shader and people
- `js/shop.js`: the shop and the auction room
- `js/craft.js`: carving, finishing and scoring
- `js/items.js`: pictures of everything on sale
- `js/main.js`: game flow, camera, input and menus

Uses three.js r160 (MIT) and the Bricolage Grotesque font (OFL). Licences are in `lib` and `fonts`.
