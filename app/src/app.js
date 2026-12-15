'use strict';
// The iOS app's shell around the game (app/scripts/build.js puts this where the game's own script was, and loads the game after it).
//   - TB_PLATFORM = 'ios': analytics events say platform 'ios'; the Sound setting reads "Sound/haptics".
//   - TB_INVITE_BASE: "Copy invite link" gives the web version's address, which a friend can open in any browser.
//   - Storage: the game keeps saves, settings, playbook and its analytics player ID in localStorage, which iOS may clear.
//     Every turkeybowl* key is mirrored into Capacitor Preferences (UserDefaults) as it is written, and copied back into
//     localStorage before the game starts, so Preferences is what lasts. First launch: whatever web storage already holds
//     is carried over into Preferences (never over a value Preferences already has).
//   - Haptics on snap, catch, tackle/sack, interception and touchdown, via the game's TB_BUZZ hook (only with Sound/haptics on).
//   - The status bar stays hidden.
(function () {
  window.TB_PLATFORM = 'ios';
  window.TB_INVITE_BASE = 'https://jaredmk.github.io/marksman/play/';   // invite links open the web version (the app's own address is capacitor://localhost)
  const P = (window.Capacitor && window.Capacitor.Plugins) || {};
  const { Preferences, Haptics, StatusBar } = P;
  const ours = k => typeof k === 'string' && k.startsWith('turkeybowl');
  const quiet = p => { if (p && p.catch) p.catch(() => {}); };

  // no pinch zoom (WKWebView's gesture events), no callouts or selection (app.css)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));

  // haptics
  const BUZZ = { snap: ['impact', 'LIGHT'], catch: ['impact', 'MEDIUM'], tackle: ['impact', 'HEAVY'], sack: ['impact', 'HEAVY'], int: ['notification', 'WARNING'], td: ['notification', 'SUCCESS'] };
  window.TB_BUZZ = n => {
    const b = BUZZ[n]; if (!b || !Haptics) return;
    quiet(b[0] === 'impact' ? Haptics.impact({ style: b[1] }) : Haptics.notification({ type: b[1] }));
  };

  // status bar: hidden throughout (the title card's own VHS overlay, PLAY > and SP, sits where it would be). Info.plist hides it at launch.
  if (StatusBar) quiet(StatusBar.hide({ animation: 'NONE' }));

  // storage: write-through to Preferences
  const S = Storage.prototype, setItem = S.setItem, removeItem = S.removeItem;
  if (Preferences) {
    S.setItem = function (k, v) { if (this === window.localStorage && ours(k)) quiet(Preferences.set({ key: k, value: String(v) })); return setItem.call(this, k, v); };
    S.removeItem = function (k) { if (this === window.localStorage && ours(k)) quiet(Preferences.remove({ key: k })); return removeItem.call(this, k); };
  }
  async function hydrate() {
    if (!Preferences) return;
    const FLAG = 'app.migrated';
    if (!(await Preferences.get({ key: FLAG })).value) {
      const keys = []; for (let i = 0; i < localStorage.length; i++) if (ours(localStorage.key(i))) keys.push(localStorage.key(i));
      for (const k of keys) if ((await Preferences.get({ key: k })).value == null) await Preferences.set({ key: k, value: localStorage.getItem(k) });
      await Preferences.set({ key: FLAG, value: String(Date.now()) });
    }
    const { keys } = await Preferences.keys();
    for (const k of keys) if (ours(k)) { const { value } = await Preferences.get({ key: k }); if (value != null) try { setItem.call(localStorage, k, value); } catch (e) {} }
  }

  // then the game (never wait more than 2 s on storage)
  const start = () => { const s = document.createElement('script'); s.src = 'game.js'; document.body.appendChild(s); };
  Promise.race([hydrate().catch(() => {}), new Promise(r => setTimeout(r, 2000))]).then(start);
})();
