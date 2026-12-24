# Signing, archiving, and uploading Turkey Bowl '94

The Capacitor and Xcode bundle ID is `com.jarheadlabs.turkeybowl94`.

## Build the current game

Use Node 22 or newer and Xcode 26 or newer (Apple has refused uploads built with anything older since April 28, 2026). From the checkout with the release commits:

```sh
cd app
npm ci
npm run sync
npm run open
```

Run `npm run sync` again after updating the game. In Xcode, confirm the display name, version and build number, iPhone-only portrait settings, and iOS deployment target.

## Configure signing for distribution

In [Apple Developer](https://developer.apple.com/account/), confirm that the explicit App ID for the bundle has **Sign in with Apple** and **Push Notifications** enabled. Choose the corresponding team and use automatic signing for the App target. The App Store Connect record must use that same bundle ID.

The Debug target requests the development APNs entitlement for Xcode development profiles. The Release target requests production APNs for distribution profiles. Xcode signs the app with the entitlements from its provisioning profile. Verify the signed export before testing distribution push. [Apple’s APS Environment Entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/aps-environment)

```sh
codesign -d --entitlements :- /path/to/App.app
```

For TestFlight and App Store builds, expect `aps-environment` to be `production` and `com.apple.developer.applesignin` to include `Default`. The corresponding backend must send production tokens to `api.push.apple.com`, with this app’s bundle ID as its APNs topic. Development testing uses `api.sandbox.push.apple.com`. Confirm the environment before testing delivery.

## Archive and test

1. In Xcode, select **App** and **Any iOS Device (arm64)**, then use **Product > Archive** with Release selected for the scheme’s Archive action.
2. When ready to use App Store Connect, open the archive in Organizer and distribute to TestFlight for internal testing.
3. On a real iPhone, check solo and Pass & play offline, save and resume, sound and haptics, and the Privacy link. Copy both room and friend invite links and open them on another device.
4. With two approved test accounts, sign in with Apple, send a challenge, grant alerts from **Your games**, and complete a game. Use the TestFlight build for this: the server sends to Apple's production service, and a build run from Xcode registers with the sandbox one. Tap one alert with the app open and one after it has been closed. Check that a denied permission produces guidance and that previously granted alerts work after relaunch.

## Prepare the submission

1. Review [listing.md](listing.md), [age-rating.md](age-rating.md), and [app-privacy.md](app-privacy.md) against the archive being submitted.
2. Screenshots: five at 1320 x 2868 in the **6.9" Display** slot is all an iPhone-only app needs. Capture them from the build being submitted; a screenshot may only show what that build has (guideline 2.3.3).
3. Paste the review notes below into App Review Information > Notes. Sign-in required: No.
4. Verify the release build is selected and review all submission details before sending it to App Review.

## Review notes

> Quick play, Turkey Bowl and Pass & play need no account and work offline. Play human > Challenge a friend or Find random opponent uses Sign in with Apple (the only sign-in) for games played by turns, up to 24 hours a turn. To see one: sign in, choose a username, tap Find random opponent. A test account of ours waits in that queue during review and answers turns within a few hours. A player's name can be reported or the player blocked from Your games and Friends. Account deletion: Play human > Your games > Profile > Delete account. Live rooms: Play human > Create game on one device, Join game with the code on another.

While the app is in review, keep a second account in the random queue (it leaves the queue after 48 hours, so join again each day) and answer its turns.

Before submitting, confirm three settings that the code cannot show:
- Supabase > Authentication > Apple: the client IDs include `com.jarheadlabs.turkeybowl94` (the app's sign-in tokens carry the bundle ID) as well as the web Services ID.
- Supabase function secrets: `APNS_TOPIC` is `com.jarheadlabs.turkeybowl94`, and `APNS_HOST` is not set.
- The migration `supabase/migrations/20261224_username_reports.sql` is applied (Report name needs it).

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

For an App Store release: bump Version (e.g. 1.1) or at least Build (2, 3, ...) in General, run `npm run sync`, then archive and upload as above.
