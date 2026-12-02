// Copies the game to /beta/ so the beta site runs the same build: node tools/sync-beta.js
// The only difference is a noindex tag. The game decides its rules profile ('live' or 'beta') from the page's path.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'play', 'index.html'), 'utf8');
if (!/name="robots"/.test(html)) html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">');
fs.mkdirSync(path.join(root, 'beta'), { recursive: true }); fs.writeFileSync(path.join(root, 'beta', 'index.html'), html);
console.log('beta/index.html written, ' + html.length + ' bytes');
