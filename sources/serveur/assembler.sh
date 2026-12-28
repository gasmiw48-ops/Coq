#!/bin/bash
# fabrique les fonctions Supabase :
#   coq-table   : moteur.js (les règles, le serveur, le barème de l'XP) à côté de index.ts (l'entrée)
#   coq-comptes : comptes.js à côté de index.ts
cd "$(dirname "$0")"; M=${1:-../coqmoteur.js}; X=${2:-../xp.js}; mkdir -p coq-table coq-comptes
{ echo "// @ts-nocheck — fabriqué par serveur/assembler.sh : ne pas modifier ici"; python3 - "$M" "$X" <<'PY'
import sys,re
s=open(sys.argv[1],encoding='utf8').read(); i=s.index("if(typeof module!=='undefined')"); print(s[:i].rstrip())
# le barème de l'XP : le même texte que dans l'app
l=open(sys.argv[2],encoding='utf8').read().split('\n'); print("/* le barème de l'XP (repris de xp.js) */")
for d in ('var XP={','function xpVictoire(','function xpPlace(','function xpExploits(','function xpPluriel(','function xpLignes(','function xpSomme('):
    k=[a for a,t in enumerate(l) if t.startswith(d)]; assert len(k)==1,(d,k); a=b=k[0]
    while l[b].count('{')+sum(t.count('{') for t in l[a:b])!=l[b].count('}')+sum(t.count('}') for t in l[a:b]): b+=1
    print('\n'.join(l[a:b+1]))
PY
cat serveur-coq.js; echo "export {servirCoq};"; } > coq-table/moteur.js; cp entree.ts coq-table/index.ts
{ echo "// @ts-nocheck — fabriqué par serveur/assembler.sh : ne pas modifier ici"; cat comptes.js; echo "export {servirComptes};"; } > coq-comptes/comptes.js; cp entree-comptes.ts coq-comptes/index.ts; wc -c coq-table/* coq-comptes/*
