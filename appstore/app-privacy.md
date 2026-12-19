# App Privacy answers

In App Store Connect, open the app's App Privacy page. Use this inventory and the build's Xcode privacy report to review the answers.

The app sends gameplay analytics to Supabase under a random install ID. Sign in with Apple is optional and enables play by turns. Supabase stores the Apple sign-in identifier and email or relay address, the chosen username, ratings, friends, blocks, turn-game plans and results, and notification registration when enabled. Signing in associates gameplay analytics with the account. Local saves and playbooks stay on the device.

When a player reports a username, Supabase records the reporter and reported account IDs, the username as it appeared at the time, and the report timestamp. Administrators can review these reports.

| Data type | What the app collects | Purposes | Linked to user |
|---|---|---|---|
| Email Address | Email or relay address returned by Sign in with Apple | App Functionality | Yes |
| User ID | Sign-in and account identifiers, username, and account identifiers and username in moderation reports | App Functionality, Analytics | Yes |
| Device ID | Game-generated install identifier and native push registration token | App Functionality, Analytics | Yes |
| Gameplay Content | Play-by-turns plans, results, and matchmaking | App Functionality | Yes |
| Product Interaction | Game and play events, results, and interaction with the game | Analytics | Yes |

The app uses these data for gameplay, account support, and analytics. It does not use them for tracking under Apple's definition. See the [public privacy policy](https://jaredmk.github.io/marksman/privacy/) and Apple's [App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/).
