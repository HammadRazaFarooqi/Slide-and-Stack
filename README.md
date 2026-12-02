# Slide & Stack

**Slide a Row. Make Room.** An Android-first, offline 8×8 block puzzle. Version 1.0.0. Developed by Agile Byte Solutions.

![Slide & Stack feature graphic](store/feature.png)

## Play in Expo Go

Use Node 24 and npm. From the project directory, run:

```sh
npm ci
npx expo start
```

Open an Android Expo Go client compatible with SDK 58 and scan the QR code. Keep the computer and phone on the same network for the initial development bundle. In Expo Go, the reserved menu footer stays empty and Retry is always available. The game rules, saves, audio and tutorial run locally.

The Windows postinstall script quotes npm’s generated launcher paths when the checkout has an ampersand in its name. A direct launcher is also available with `node node_modules/expo/bin/cli start`.

## Play

- Drag a piece to an open space, or select it and tap the cell for its bounding box’s top-left corner. Use all three fixed-orientation pieces to draw the next hand.
- Score one point per tile. Complete rows and columns clear together. Each line gives 10 points, each additional line in the move gives another 10, and consecutive clearing moves give 5 points per previous move in the streak.
- Clear three lines to charge a slide. Tap **Slide Ready** and choose a row arrow to shift every occupied tile one cell toward an empty edge. Unused charge caps at one. A slide can score and start charging the next slide.
- A run ends after all available placements and potential rescue slides have been checked. Retry starts another run. Continue restores the board, hand, score and generator. The guided tutorial uses a separate practice board.

## Implementation

`src/game.ts` implements immutable moves, simultaneous clears, charge and rescue simulation. Its shape catalogue lists every orientation as a bitmap. The draw weights, in catalogue order, are single 3, dominoes 5 each, three-cell straight pieces 4 each, square 4, three-cell corners 3 each, T and zigzag orientations 2 each, four-cell lines 2 each, and large square 1. The starter pool ends after the corner shapes. Subsequent batches draw from the full catalogue and replace one newly drawn piece with a fitting choice when necessary. The 32-bit generator state and monotonic piece ID counter are part of every save.

`src/save.ts` validates versioned profile and run records independently and queues snapshot writes. The UI persists a move before waiting for its visual feedback. The tray and board share cell geometry with the drag target. The renderer uses bundled acrylic tile sprites and Reanimated transforms. Sound cues share one effects player. Music is independently controlled and pauses in the background.

## Checks

```sh
npm test
npm run test:ui
npm run typecheck
npm run lint
npm run format
npx expo install --check
npx expo export --platform android --output-dir dist
```

The export exercises Metro and Hermes without compiling an Android application. See [verification](QA.md) for observed results and remaining device checks.

## Native test ads and future builds

The Android application ID is `com.agilebytesolutions.slideandstack`, with versionCode 1. `app.config.js` reads the display version from `package.json` and configures the splash, adaptive icon and Google sample app ID. `src/ads.tsx` checks the Expo environment and native module before loading the SDK. Its only requests use the library’s Google sample banner and rewarded IDs. Startup and offline play have no ad dependency.

For **later native verification**, install the Android SDK and JDK required by Expo SDK 58, connect an Android device and run `npx expo run:android` from this checkout. This generates the native project and installs a local debug build. Verify the menu’s test banner, earned reward, dismissal, no-fill and background transitions on the device. After generating the Android project, a separately authorized release build can use the Android Gradle wrapper’s `assembleRelease` or `bundleRelease` tasks with privately configured signing.

Before any future live rollout, register the actual application in AdMob, obtain app-specific placements, implement the applicable consent flow before initialization, review regional privacy choices, configure audience and child-directed treatment as applicable, and complete the Play Console ads declaration, Data safety form and privacy policy for the shipped SDK and settings. Production migration requires an explicit configuration change and updated tests. [Integration documentation](https://docs.page/invertase/react-native-google-mobile-ads) · [AdMob test ads](https://developers.google.com/admob/android/test-ads)

## Original assets

Run `npm run assets` to regenerate the tile sprites, mark, adaptive foreground, launcher/store icon, feature graphic, six synthesized effects, and music loop. The source is `scripts/assets.mjs`. The artwork and audio were generated for this project. The feature graphic uses a system sans-serif font. Store metadata and deterministic screenshot capture instructions are in [store/listing.md](store/listing.md).
