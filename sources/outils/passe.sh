#!/bin/bash
# passe d'anciens tests en http, avec la nouvelle 3D ; $1 = secondes max, reste = noms
cd /home/claude; m=$1; shift
for t in "$@"; do sed 's#file:///home/claude/coq/index.html#http://127.0.0.1:8123/#g' tests/$t.js > tests/_http_$t.js; echo "=== $t"; timeout $m node tests/_http_$t.js 2>&1 | grep -v "ReadPixels\|✓" | cut -c1-300 | tail -8; rm -f tests/_http_$t.js; done
