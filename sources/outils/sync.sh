#!/bin/bash
# range tout le code de l'atelier dans le dépôt (code, tests, images de l'accueil)
cd /home/claude && for f in *.js *.css decor.html assembler.py themes.py; do cp "$f" coq/sources/; done
cp championnat.html coq/index.html; cp accueil/*.webp coq/accueil/
rsync -a --exclude='*.log' tests/ coq/tests/ 2>/dev/null || cp -r tests/. coq/tests/; rm -f coq/tests/*.log
