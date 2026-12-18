// Make an offline copy of the game with the Quick Play prototype enabled.
const fs = require('node:fs');
const path = require('node:path');

const source = path.join(__dirname, '../../play/index.html');
const target = process.argv[2];
if (!target) {
  console.error('Usage: node mockups/quick-play/build.js <output.html>');
  process.exit(1);
}
if (!/\.html$/i.test(target)) throw new Error('The output filename must end with .html.');
if (path.resolve(target) === source) throw new Error('Choose a separate output file.');

const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
const html = fs.readFileSync(source, 'utf8')
  .replace('<html lang="en">', '<html lang="en" data-quick-preview>')
  .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${policy}">`)
  .replace(/^<link rel="manifest"[^>]*>\r?\n/m, '')
  .replace(/^<script src="https:\/\/unpkg\.com\/peerjs[^\n]*<\/script>\r?\n/m, '')
  .replace('<title>Turkey Bowl</title>', "<title>Turkey Bowl '94 – Quick Play Preview</title>");

if (!html.includes('data-quick-preview>') || html.includes('<script src=')) {
  throw new Error('Could not make a self-contained preview from play/index.html.');
}

fs.writeFileSync(target, html);
console.log(path.resolve(target));
