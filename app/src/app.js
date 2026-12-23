'use strict';
// The iOS app's shell. The app's own page (www/index.html, written by app/scripts/build.js) holds nothing but this script:
// it restores saved data, then puts the game's page on screen and runs it.
//   - Which game: the copy inside the app (www/game.html, the game's page as it was when the app was built), or a newer copy
//     of the website's page that an earlier launch downloaded. So a push to the website reaches the app without an App Store
//     update. See "live updates" below for when a download is used and when it is thrown away.
//   - TB_PLATFORM = 'ios': analytics events say platform 'ios'; the Sound setting reads "Sound/haptics".
//   - TB_INVITE_BASE: invite links give the web version's address, which a friend can open in any browser.
//   - TB_APP: { shell, page } for the game to read: this shell's number and which copy is running ('bundle' or a download's id).
//   - Storage: the game keeps saves, settings, playbook and its analytics player ID in localStorage, which iOS may clear.
//     Every turkeybowl* key is mirrored into Capacitor Preferences (UserDefaults) as it is written, and copied back into
//     localStorage before the game starts, so Preferences is what lasts. First launch: whatever web storage already holds
//     is carried over into Preferences (never over a value Preferences already has).
//   - Haptics on snap, catch, tackle/sack, interception and touchdown, via the game's TB_BUZZ hook (only with Sound/haptics on).
//     A later game can replace window.TB_BUZZ itself: the plugins are at window.Capacitor.Plugins.
//   - The status bar stays hidden.
//
// Live updates. What can change without the App Store: everything in play/index.html (markup, styles, the game's script).
// What cannot: this file, app.css, the bundled PeerJS, and everything native (icon, name, permissions, sign-in, push).
//   - A download is only fetched in the background and only used from the next start (or when the app comes back to the
//     title screen after a while), never swapped in under a game.
//   - It must be the game's page: one inline script, and a <meta name="tb-shell"> no higher than SHELL below. Raise that
//     number in play/index.html when the game starts to need something only a newer app has; older apps then keep the last
//     page they could run until they are updated from the App Store.
//   - If a downloaded page fails to start (an error while its script runs, or it never finishes), it is marked bad, the app
//     starts again on the copy inside the app, and that download is never tried again. The next push gets a fresh chance.
//   - A new App Store build drops any download made under the old build, then checks the website again.
//   - The admin setting appLive = 0 turns all of this off (the copy inside the app runs) from the launch after it is read.
(function () {
  const SHELL = 1;                                              // what this app can do for the game; see tb-shell above
  const WEB = 'https://jaredmk.github.io/marksman/', PAGE = WEB + 'play/index.html';
  const BUNDLE = window.TB_BUNDLE || 'dev';                     // which game.html this build carries (build.js)
  const K = { tried: 'tbapp.try', bad: 'tbapp.bad', cfg: 'turkeybowl.cfg' };
  const CHECK = { firstMs: 4000, everyMs: 30 * 60e3, timeoutMs: 20000, awayMs: 5 * 60e3 };

  window.TB_PLATFORM = 'ios';
  window.TB_INVITE_BASE = WEB + 'play/';                        // invite links open the web version (the app's own address is capacitor://localhost)
  const P = (window.Capacitor && window.Capacitor.Plugins) || {};
  const { Preferences, Haptics, StatusBar } = P;
  const ours = k => typeof k === 'string' && k.startsWith('turkeybowl');
  const quiet = p => { if (p && p.catch) p.catch(() => {}); };
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };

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

  /* ---------- live updates: the downloaded page is kept in IndexedDB (one record), small flags in localStorage ---------- */
  const DB = {
    open: () => new Promise((ok, no) => { const r = indexedDB.open('tbapp', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); }),
    run: (mode, f) => DB.open().then(db => new Promise((ok, no) => { const tx = db.transaction('kv', mode), q = f(tx.objectStore('kv')); tx.oncomplete = () => { db.close(); ok(q.result); }; tx.onerror = tx.onabort = () => { db.close(); no(tx.error); }; })),
    get: () => DB.run('readonly', s => s.get('page')),
    put: rec => DB.run('readwrite', s => s.put(rec, 'page')),
    del: () => DB.run('readwrite', s => s.delete('page')),
  };
  const idOf = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); };
  const parse = html => new DOMParser().parseFromString(html, 'text/html');
  // the game's page, and one this app can run? Anything else a network can hand back (an error page, a sign-in wall) fails here
  function usable(html) {
    if (typeof html !== 'string' || html.length < 50000) return false;
    const doc = parse(html), m = doc.querySelector('meta[name="tb-shell"]'), need = m ? Number(m.content) : NaN;
    return Number.isInteger(need) && need >= 1 && need <= SHELL && [...doc.scripts].filter(s => !s.src).length === 1 && !!doc.getElementById('app');
  }
  const liveOn = () => { try { const o = JSON.parse(lsGet(K.cfg) || 'null'); return !(o && o.settings && o.settings.appLive === 0); } catch (e) { return true; } };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const bundled = () => fetch('game.html').then(r => { if (!r.ok) throw new Error('no game.html'); return r.text(); });

  let running = 'bundle', waiting = null, lastCheck = 0, hiddenAt = 0;
  // the website's page now: kept if it differs from the copy inside the app (and is not one that already failed here)
  async function check() {
    if (!liveOn() || Date.now() - lastCheck < 60e3) return; lastCheck = Date.now();
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), CHECK.timeoutMs);
      const r = await fetch(PAGE, { cache: 'no-cache', signal: ctl.signal }), html = r.ok ? await r.text() : null; clearTimeout(t);
      if (!usable(html)) return;
      const id = idOf(html);
      if (id === idOf(await bundled())) { waiting = running === 'bundle' ? null : 'bundle'; await DB.del(); return; }     // the website is what the app was built from
      if (id === lsGet(K.bad)) return;
      if (id !== running) { const cur = await DB.get().catch(() => null); if (!cur || cur.id !== id || cur.bundle !== BUNDLE) await DB.put({ id, html, bundle: BUNDLE, at: Date.now() }); waiting = id; }
      else waiting = null;
    } catch (e) {}
  }
  // back on screen: look again now and then; a waiting page is taken at once only from the title screen after some time away
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const away = hiddenAt ? Date.now() - hiddenAt : 0, ui = window.BB && window.BB.ui;
    if (waiting && liveOn() && away >= CHECK.awayMs && ui && ui.phase === 'title') { location.reload(); return; }
    if (Date.now() - lastCheck >= CHECK.everyMs) check();
  });

  /* ---------- putting a page on screen: its styles and markup into this document, then its scripts in order ---------- */
  const abs = s => s.replace(/\b(href|src)="\.\.\//g, `$1="${WEB}`);      // links out of /play/ (Privacy) go to the website, in the browser
  function show(html) {
    const doc = parse(abs(html)), scripts = [...doc.scripts]; scripts.forEach(s => s.remove());
    const vp = doc.querySelector('meta[name="viewport"]'), mine = document.querySelector('meta[name="viewport"]'); if (vp && mine) mine.content = vp.content;
    document.querySelectorAll('[data-tb-page]').forEach(n => n.remove());
    for (const n of doc.head.querySelectorAll('style, link[rel="stylesheet"]')) { const c = document.importNode(n, true); c.setAttribute('data-tb-page', ''); document.head.appendChild(c); }
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'app.css'; css.setAttribute('data-tb-page', ''); document.head.appendChild(css);
    document.body.className = doc.body.className;
    document.body.replaceChildren(...[...doc.body.childNodes].map(n => document.importNode(n, true)));
    let failed = null; const onErr = e => { failed = failed || e.message || 'error'; };
    window.addEventListener('error', onErr);
    for (const s of scripts) {
      const el = document.createElement('script');
      if (s.src) { el.src = /peerjs/i.test(s.src) ? 'vendor/peerjs.min.js' : s.src; el.async = true; }      // PeerJS from inside the app, so live rooms do not wait on a CDN
      else el.textContent = s.textContent;
      document.body.appendChild(el);                             // an inline script runs here, before the next line
    }
    window.removeEventListener('error', onErr);
    return !failed && !!(window.BB && window.BB.ui);
  }

  async function start() {
    let rec = null;
    if (liveOn()) try {
      rec = await withTimeout(DB.get(), 1500);
      if (rec && rec.bundle !== BUNDLE) { rec = null; quiet(DB.del()); lsSet(K.tried, null); }          // downloaded under an older build of the app
      if (rec && lsGet(K.tried) === rec.id) lsSet(K.bad, rec.id);                                        // last time it never finished starting
      if (rec && (lsGet(K.bad) === rec.id || !usable(rec.html))) { rec = null; quiet(DB.del()); }
    } catch (e) { rec = null; }
    lsSet(K.tried, rec ? rec.id : null);
    if (rec) {
      running = rec.id; window.TB_APP = { shell: SHELL, page: rec.id };
      if (show(rec.html)) lsSet(K.tried, null);
      else { lsSet(K.bad, rec.id); lsSet(K.tried, null); location.reload(); return; }                    // start over on the copy inside the app
    } else {
      window.TB_APP = { shell: SHELL, page: 'bundle' };
      show(await bundled());
    }
    setTimeout(check, CHECK.firstMs);
  }

  // then the game (never wait more than 2 s on storage)
  Promise.race([hydrate().catch(() => {}), new Promise(r => setTimeout(r, 2000))]).then(start);
})();
