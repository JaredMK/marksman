# Signing, archiving and uploading Turkey Bowl '94 (individual developer account)

Bundle ID: `com.jaredkrosser.turkeybowl94` (set in app/capacitor.config.json and the Xcode target; change both if you want another).

## 0. Bring the app up to date (every release)

    cd ~/Documents/marksman/app
    npm install            # first time only
    npm run sync           # copies /play/ into the app as its built-in game + npx cap sync ios
    npm run open           # opens ios/App/App.xcodeproj in Xcode

## 1. One-time: register the app

1. https://developer.apple.com/account > Certificates, IDs & Profiles > Identifiers > **+** > App IDs > App.
   Description "Turkey Bowl 94", Bundle ID **Explicit** `com.jaredkrosser.turkeybowl94`. No capabilities needed. Register.
2. https://appstoreconnect.apple.com > Apps > **+** > New App: iOS, name **Turkey Bowl '94**, language English (U.S.),
   bundle ID from the list, SKU `turkeybowl94`, User Access: Full Access.

## 2. One-time: signing in Xcode

1. Xcode > Settings > Accounts > **+** > Apple ID: sign in with the Apple ID on your developer membership. Your team should list as your name with role "Account Holder". If you only see "(Personal Team)", the paid membership isn't on this Apple ID, and you won't be able to upload.
2. In the project navigator click **App** (blue icon) > target **App** > **Signing & Capabilities**:
   - Tick **Automatically manage signing**.
   - Team: your individual team (your name).
   - Bundle Identifier: `com.jaredkrosser.turkeybowl94`. Xcode creates the certificate and profiles itself.
3. **General** tab, check: Display Name `Turkey Bowl '94`, Version `1.0`, Build `1`, Minimum Deployments iOS 16.0,
   iPhone only, Orientation Portrait only (all already set).

## 3. Archive

1. Scheme selector at the top: **App**; destination: **Any iOS Device (arm64)**.
2. Product > **Archive**. When it finishes the Organizer window opens on the new archive.
   - If the archive fails with "resource fork, Finder information, or similar detritus not allowed": iCloud Drive is
     syncing ~/Documents. Xcode's default DerivedData (~/Library/Developer/Xcode/DerivedData) avoids it; don't point
     DerivedData into Documents.

## 4. Upload

1. Organizer > select the archive > **Distribute App** > **App Store Connect** > **Upload** (Distribute).
2. Leave the defaults (upload symbols on, automatic signing) > Upload. Export compliance is answered already
   (ITSAppUsesNonExemptEncryption = NO), so the build won't ask.
3. Wait for the "processing complete" email (5-30 min). The build then appears under App Store Connect > your app > TestFlight.

## 5. TestFlight (recommended before review)

TestFlight > Internal Testing > **+** group > add yourself > add the build. Install the TestFlight app on your iPhone
and test there: haptics only work on a real device.

## 6. Submit for review

App Store Connect > your app > iOS App 1.0:
1. Paste the listing from appstore/listing.md; upload the screenshots from appstore/screenshots/ into the **6.9" Display** slot.
2. App Information: categories, Age Rating (appstore/age-rating.md), and Privacy Policy URL.
3. App Privacy: answers in appstore/app-privacy.md, then Publish.
4. Build: **+** > pick the uploaded build.
5. App Review Information: no sign-in required. Notes: "Online play: tap Play a Friend > Host on one device and
   Join with the code on another (or at https://jaredmk.github.io/marksman/play/). Everything else works offline."
6. **Add for Review** > **Submit**.

## Notifications

Debug builds (Run from Xcode) register with Apple's test push server, Release builds (Archive, TestFlight, App Store) with
the real one: `APS_ENVIRONMENT` in the Xcode build settings feeds App/App.entitlements. The server sends to the real one
unless the Supabase secret `APNS_HOST` says otherwise, so test alerts on a TestFlight build, not a build run from Xcode.
The app asks for permission when a signed-in player taps "Turn alerts on" in Your games. A tapped alert opens Your games.

## Next releases

Most changes need no release. The app carries the game as it was when the app was built, and after each start it looks at
https://jaredmk.github.io/marksman/play/ for a newer one. A push to main (the website) reaches installed apps on their
next start, or when the app comes back to the title screen after five minutes away. How it decides: app/src/app.js.

- **No App Store update:** anything in play/index.html (rules, screens, text, art, sound, fixes) and every admin setting.
- **App Store update:** the icon, name, launch screen, permissions, Sign in with Apple, push, haptics the phone does not
  already offer the game, a new PeerJS, and anything in app/src or app/ios.
- **Off switch:** admin > Settings > Rarely changed > "iPhone app follows the website". Off means every app runs only the
  game it was built with, from the launch after it reads the setting.
- **A broken push:** an app that cannot start the new page goes back to its built-in game and skips that page. Push a fix.
- **When the game needs a newer app:** raise `<meta name="tb-shell">` in play/index.html and SHELL in app/src/app.js
  together, and ship that app. Older apps keep the last page they could run.
- **Apple's rule:** downloaded web code may fix and tune the app that was reviewed. It may not turn it into a different
  app or add something review would have refused (guideline 2.5.2; Developer Program License Agreement 3.3.1(B)).
  Ship big new features, anything paid, and anything that changes the privacy answers through the App Store too.
- `node tools/tests/app-live.js` checks all of this in a browser. It has not yet run on a real iPhone.

For an App Store release: bump Version (e.g. 1.1) or at least Build (2, 3, ...) in General, run `npm run sync`, then steps 3-4.
