# App Privacy answers (App Store Connect > App Privacy)

What the app sends. Gameplay analytics go to Supabase under a random install ID the game makes on first launch. Sign in with Apple is optional and only needed to play by turns. For a signed-in player Supabase stores the Apple sign-in identifier and the email or relay address Apple returns, the chosen username and colours, rating, friends, blocks, username reports, the plans and results of games by turns, and the notification token if alerts are turned on. Signing in links that device's analytics to the account. Saves, settings and the playbook stay on the device. This matches app/ios/App/App/PrivacyInfo.xcprivacy and https://jaredmk.github.io/marksman/privacy/.

**Do you or your third-party partners collect data from this app?** Yes

Select these five data types, and nothing else:

| Category | Data type | What it is here | Purposes | Linked to the user | Tracking |
|---|---|---|---|---|---|
| Contact Info | Email Address | The address or relay address Sign in with Apple returns | App Functionality | Yes | No |
| Identifiers | User ID | Account ID and username (also in username reports) | App Functionality, Analytics | Yes | No |
| Identifiers | Device ID | The game's random install ID and the notification token (not the IDFA) | App Functionality, Analytics | Yes | No |
| User Content | Gameplay Content | Plans, results and matchmaking in games by turns | App Functionality | Yes | No |
| Usage Data | Product Interaction | Games started and finished, plays called | Analytics | Yes | No |

Result on the product page: "Data Linked to You: Contact Info, Identifiers, User Content, Usage Data". No "Data Used to Track You".

Notes
- Live rooms: PeerJS signaling/STUN/TURN servers pass connection data in real time only and keep nothing for us, so Apple does not count it as collection.
- The remote settings fetch (game rules from Supabase) sends nothing about the player.
- No App Tracking Transparency prompt is needed (no tracking, no ads).
- Apple's definitions: https://developer.apple.com/app-store/app-privacy-details/
