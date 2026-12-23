# App Privacy answers (App Store Connect > App Privacy)

What the app actually sends: anonymous gameplay events to Supabase (game started/ended, each play called and its result, settings in force, screen size, platform 'ios') under a random player ID that the app creates on first launch. No name, email, account, location, contacts, ad ID or IDFA. Saves, settings and the playbook stay on the device. This matches app/ios/App/App/PrivacyInfo.xcprivacy and https://jaredmk.github.io/marksman/privacy/.

**Do you or your third-party partners collect data from this app?** Yes

Select these data types, and nothing else:

| Category | Data type | Why |
|---|---|---|
| Usage Data | Product Interaction | the plays called, games started and finished |
| Identifiers | Device ID | the random per-install player ID (not the IDFA or the device's own identifiers) |

For **each** of the two:

| Question | Answer |
|---|---|
| Purposes | Analytics (only) |
| Is this data linked to the user's identity? | No (no account, name or email; the ID is random and made on the device) |
| Do you or your third-party partners use this data for tracking? | No |

Result on the product page: "Data Not Linked to You: Identifiers, Usage Data". No "Data Used to Track You".

Notes
- Do not select Gameplay Content: saves and the playbook never leave the device.
- Online play: PeerJS signaling/STUN/TURN servers pass connection data in real time only and keep nothing for you, so Apple does not count it as collection.
- The Remote config fetch (game rules from Supabase) sends nothing about the player.
- No App Tracking Transparency prompt is needed (no tracking).
