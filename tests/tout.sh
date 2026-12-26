#!/bin/bash
# repasse tous les tests sur la version à mettre en ligne : bash tout.sh sortie test1 test2 …
S=$1; shift; : > $S
for t in "$@"; do set -- $t; d=$(date +%s); timeout 280 node "$1.js" "${@:2}" > /tmp/t-$$.txt 2>&1; c=$?; n=$(( $(date +%s)-d ))
 k=$(grep -c "✗\|ECHEC\|ÉCHEC" /tmp/t-$$.txt); o=$(grep -c "✓" /tmp/t-$$.txt); e=$(grep -v "agent-proxy\|supabase.co\|jsdelivr\|cloudflare\|If a host\|Allowed\|Use the Read\|^$" /tmp/t-$$.txt | tail -1 | cut -c1-110)
 echo "$t | code $c | ${n}s | ok $o | ratés $k | $e" >> $S; [ "$k" != 0 -o "$c" != 0 ] && grep "✗\|ECHEC\|ÉCHEC\|Error" /tmp/t-$$.txt | cut -c1-260 | head -6 | sed 's/^/      /' >> $S; done; echo FINI >> $S
