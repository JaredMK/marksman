'use strict';
// The iOS app's web files, into app/www (Capacitor's webDir), from the game at /play/:
//   index.html  the game's page, with PeerJS from vendor/ instead of unpkg, app.css linked, and app.js in place of the game's script
//   game.js     the game script with a public privacy link (app.js loads it after storage hydration)
//   app.js, app.css, vendor/peerjs.min.js
// Game assets are bundled locally. The privacy link opens in the system browser.
//   node scripts/build.js        (npm run sync: this, then `npx cap sync ios`)
const fs = require('node:fs');
const path = require('node:path');
const APP = path.join(__dirname, '..'), ROOT = path.join(APP, '..'), OUT = path.join(APP, 'www');

let html = fs.readFileSync(path.join(ROOT, 'play', 'index.html'), 'utf8');
const PEER = /<script src="https:\/\/unpkg\.com\/peerjs@[^"]+"[^>]*><\/script>/;
if (!PEER.test(html)) throw new Error('PeerJS <script> tag not found in play/index.html');
html = html.replace(PEER, '<script src="vendor/peerjs.min.js" async></script>');

const open = '<script>\n', start = html.indexOf(open), end = html.lastIndexOf('</script>');
if (start < 0 || end < start || html.indexOf(open, start + 1) >= 0) throw new Error('expected exactly one inline <script> in play/index.html');
const game = html.slice(start + open.length, end)
  .replaceAll('href="../privacy/"', 'href="https://jaredmk.github.io/marksman/privacy/"');
html = html.slice(0, start) + '<script src="app.js"></script>' + html.slice(end + '</script>'.length);
html = html.replace('</head>', '<link rel="stylesheet" href="app.css">\n</head>').replace(/<title>[^<]*<\/title>/, "<title>Turkey Bowl '94</title>");

const ext = html.match(/<(script|link|img)[^>]+(src|href)="https?:[^"]*"/);
if (ext) throw new Error('page still loads from the network: ' + ext[0]);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'vendor'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, 'game.js'), game);
for (const f of ['app.js', 'app.css']) fs.copyFileSync(path.join(APP, 'src', f), path.join(OUT, f));
fs.copyFileSync(require.resolve('peerjs/dist/peerjs.min.js', { paths: [APP] }), path.join(OUT, 'vendor', 'peerjs.min.js'));
console.log(`www/ built: index.html ${html.length} B, game.js ${game.length} B`);
