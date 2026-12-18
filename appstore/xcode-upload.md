# Signing, archiving, and uploading Turkey Bowl '94

The Capacitor and Xcode bundle ID is `com.jarheadlabs.turkeybowl94`.

## Build the current game

Use Node 22 or newer. From the checkout with the release commits:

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
4. With two approved test accounts, sign in with Apple, send a challenge, grant alerts from **Your games**, and complete a game. Tap one alert with the app open and one after it has been closed. Check that a denied permission produces guidance and that previously granted alerts work after relaunch.

## Prepare the submission

1. Review [listing.md](listing.md), [age-rating.md](age-rating.md), and [app-privacy.md](app-privacy.md) against the archive being submitted.
2. The five reference images in `screenshots/` are 1320 × 2868 RGB captures from an iPhone 16 Pro Max simulator running the integrated build at `b0d0da0` with network access disabled. Check them against the submission build and recapture any screens that changed. [Apple’s screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
3. In the review notes, explain that Quick play, Turkey Bowl, and Pass & play are available without a sign-in. Include how to reach live rooms and the Apple sign-in flow for play by turns.
4. Verify the release build is selected and review all submission details before sending it to App Review.
