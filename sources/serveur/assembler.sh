#!/bin/bash
# fabrique la fonction Supabase « coq-table » : moteur.js (les règles et le serveur) à côté de index.ts (l'entrée)
cd "$(dirname "$0")"; M=${1:-../coqmoteur.js}; mkdir -p coq-table
{ echo "// @ts-nocheck — fabriqué par serveur/assembler.sh : ne pas modifier ici"; python3 - "$M" <<'PY'
import sys
s=open(sys.argv[1],encoding='utf8').read(); i=s.index("if(typeof module!=='undefined')"); print(s[:i].rstrip())
PY
cat serveur-coq.js; echo "export {servirCoq};"; } > coq-table/moteur.js; cp entree.ts coq-table/index.ts; wc -c coq-table/*
