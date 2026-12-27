#!/bin/bash
# range tout le code de l'atelier dans le dépôt (code, tests, images de l'accueil, sculptures Blender)
cd /home/claude && for f in *.js *.css decor.html assembler.py themes.py; do cp "$f" coq/sources/; done
mkdir -p coq/sources/serveur && cp -r serveur/. coq/sources/serveur/
cp championnat.html coq/index.html; cp accueil/*.webp coq/accueil/
mkdir -p coq/sources/refonte3d/polices; cp refonte3d/*.py refonte3d/*.js refonte3d/*.mjs coq/sources/refonte3d/; cp refonte3d/polices/titre.ttf coq/sources/refonte3d/polices/
rsync -a --exclude='*.log' tests/ coq/tests/ 2>/dev/null || cp -r tests/. coq/tests/; rm -f coq/tests/*.log coq/tests/_gel_* coq/tests/_http_*
