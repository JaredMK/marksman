#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
game_script=$(mktemp)
trap 'rm -f "$game_script"' EXIT HUP INT TERM

awk '/<script>/{f=1;next}/<\/script>/{if(f)exit}f' play/index.html > "$game_script"
node --check < "$game_script"
node --check play/sw.js
node --check beta/sw.js
sed '/<meta name="robots" content="noindex">/d' beta/index.html | diff -u play/index.html -
node analysis/fingerprint.js --check
node tools/tests/gameplay-rules.js
node tools/tests/online-list.js
node tools/tests/first-to-one.js
node tools/tests/save-and-analytics.js
node tools/tests/tutorial.js
node tools/tests/monkey.js
