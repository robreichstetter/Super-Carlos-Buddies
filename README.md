# Super Carlos Buddies — Android build

The whole game is `app/src/main/assets/index.html`. It runs in a full-screen Android WebView.
Saves, settings and the top score are kept on the device.

## Option A: build the APK on GitHub (nothing to install)
1. Create a new GitHub repository and upload everything in this folder, including the hidden `.github` folder.
2. Open the repository's **Actions** tab. The **Build APK** workflow runs on every push. You can also start it by hand with **Run workflow**.
3. When the run finishes, download the **SuperCarlosBuddies-apk** artifact. It's a zip with `app-release.apk` inside.

## Option B: build in Android Studio
1. Choose File > Open and pick this folder. Let Gradle sync. If Studio asks about the Gradle wrapper, let it use the
   version in `gradle/wrapper/gradle-wrapper.properties` (8.7).
2. Choose Build > Build App Bundle(s) / APK(s) > Build APK(s).
3. The APK is written to `app/build/outputs/apk/`.

## Installing (sideloading)
- **Phone or tablet:** copy the APK to the device and open it. Allow "Install unknown apps" when asked.
- **Android TV / Google TV / Fire TV:** use "Send Files to TV" or the Downloader app, or run `adb install app-release.apk`.
  The game appears in the TV launcher.
- The release build is signed with the debug key, which is fine for sideloading.
  To publish on the Play Store you need your own signing key.

## Controls
- **Phones and tablets:** on-screen D-pad, A, B, START and SELECT. Turn them on or off with the PAD button in the
  top-right corner, or in CONTROLLER SETUP > ON-SCREEN TOUCH CONTROLS (AUTO / ON / OFF).
- **TV boxes:** start without on-screen controls. Use a Bluetooth gamepad, and remap buttons in CONTROLLER SETUP.
  The remote's BACK button pauses the game.
- **EXIT GAME** (title screen or pause menu) closes the app.

## Changing the game
Edit the files in `web-src/`, then join them in order:
`00_head.html`, then all the `.js` files sorted by name, then `99_tail.html`. Save the result as `app/src/main/assets/index.html`.

## In-game updates (CHECK FOR UPDATES on the title screen)
- Every GitHub build also copies the APK to `super-carlos-buddies.apk` in the repository's top folder and writes `version.json` there.
  The game downloads from
  https://raw.githubusercontent.com/robreichstetter/Super-Carlos-Buddies/main/super-carlos-buddies.apk
- For that to work, the repository must be **public** and its branch must be called **main**.
- Every build is signed with the same key (`app/scb-release.keystore`), so a new version installs over the old one.
  Keep that file. If it's lost, players have to uninstall before they can update.
- Copies installed from builds made **before** this signing key was added have to be uninstalled once.
