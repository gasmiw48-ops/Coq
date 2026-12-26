cd /home/claude && python3 assembler.py >/dev/null && cp championnat.html coq/index.html && node -e "
const s=require('fs').readFileSync('/home/claude/championnat.html','utf8');const m=s.match(/<script>([\s\S]*)<\/script>/);try{new Function(m[1]);console.log('syntaxe ok',s.length)}catch(e){console.log('ERREUR',e.message)}"
