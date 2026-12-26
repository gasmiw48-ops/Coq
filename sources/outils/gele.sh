#!/bin/bash
# fige l'app dans /tmp/gel (port 8124) et passe des tests dessus en fond : l'atelier reste libre. $1 = secondes max, reste = noms
cd /home/claude; rm -rf /tmp/gel; mkdir -p /tmp/gel; (cd coq && tar cf - --exclude=./.git --exclude=./sources --exclude=./tests .) | tar xf - -C /tmp/gel; m=$1; shift
sed "s#/home/claude/coq#/tmp/gel#g" tests/serveur.js > /tmp/serveur-gel.js; pkill -f serveur-gel.js; (nohup node /tmp/serveur-gel.js 8124 >/dev/null 2>&1 &); sleep 1
for t in "$@"; do sed 's#file:///home/claude/coq/index.html#http://127.0.0.1:8124/#g; s#127.0.0.1:8123#127.0.0.1:8124#g; s#/home/claude/coq#/tmp/gel#g' tests/$t.js > tests/_gel_$t.js; echo "=== $t"; timeout $m node tests/_gel_$t.js 2>&1 | grep -v "ReadPixels\|✓" | cut -c1-300 | tail -8; rm -f tests/_gel_$t.js; done; echo FIN
