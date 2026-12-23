'use strict';
// The iOS app's web files, into app/www (Capacitor's webDir):
//   index.html  the app's own page: nothing but app.js, which puts the game on screen (see app/src/app.js)
//   game.html   the game's page, play/index.html, unchanged: what the app runs until it has downloaded a newer one from the website
//   app.js, app.css, vendor/peerjs.min.js
// Nothing on the first screen is loaded from the network, so the app works offline from its first start.
//   node scripts/build.js        (npm run sync: this, then `npx cap sync ios`)
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const APP = path.join(__dirname, '..'), ROOT = path.join(APP, '..');

// What app.js needs from the game's page to run it. tools/tests/app-live.js runs the same check on every change to the game.
function checkPage(html) {
  if (!/https:\/\/unpkg\.com\/peerjs@/.test(html) || !html.includes("window.TB_APP ? 'vendor/peerjs.min.js'")) throw new Error('play/index.html does not load the PeerJS inside the app');
  if (html.split('<script>\n').length !== 2) throw new Error('expected exactly one inline <script> in play/index.html');
  if (!/<meta name="tb-shell" content="\d+">/.test(html)) throw new Error('play/index.html has no <meta name="tb-shell">');
  const other = html.match(/<(script|link|img)[^>]+(src|href)="https?:(?![^"]*peerjs)[^"]*"/);
  if (other) throw new Error('the page loads from the network, which will not work offline: ' + other[0]);
}

function build({ out = path.join(APP, 'www'), page = path.join(ROOT, 'play', 'index.html'), peer } = {}) {
  const html = fs.readFileSync(page, 'utf8'); checkPage(html);
  const viewport = (html.match(/<meta name="viewport"[^>]*>/) || ['<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">'])[0];
  const id = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12);
  const shell = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${viewport}
<title>Turkey Bowl '94</title>
<style>html,body{height:100%;margin:0;background:#0c0705}</style>
</head>
<body>
<script>window.TB_BUNDLE = '${id}';</script>
<script src="app.js"></script>
</body>
</html>
`;
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), shell);
  fs.writeFileSync(path.join(out, 'game.html'), html);
  for (const f of ['app.js', 'app.css']) fs.copyFileSync(path.join(APP, 'src', f), path.join(out, f));
  fs.copyFileSync(peer || require.resolve('peerjs/dist/peerjs.min.js', { paths: [APP] }), path.join(out, 'vendor', 'peerjs.min.js'));
  return { id, bytes: html.length };
}

if (require.main === module) { const r = build(); console.log(`www/ built: game.html ${r.bytes} B, build ${r.id}`); }
module.exports = { build, checkPage };
