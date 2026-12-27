#!/bin/bash
# Remonte l'atelier du Coq dans une session neuve :  bash <dépôt>/sources/outils/remonter.sh
# Tout le code et les tests travaillent dans /home/claude (chemins écrits en dur).
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"; A="${ATELIER:-/home/claude}"
mkdir -p "$A/tests" "$A/polices" "$A/sh" "$A/livrables" "$A/accueil"
cp "$R"/sources/*.js "$R"/sources/*.css "$R"/sources/*.html "$R"/sources/*.py "$A/"
cp -r "$R/sources/enligne3d" "$R/sources/logo" "$R/sources/serveur" "$A/"; cp -r "$R/tests/." "$A/tests/"; cp "$R"/accueil/*.webp "$A/accueil/"
[ "$R" = "$A/coq" ] || ln -sfn "$R" "$A/coq"
# les sculptures Blender, et les fichiers 3D du jeu (sans l'empreinte dans le nom)
mkdir -p "$A/refonte3d/jeu" "$A/refonte3d/cartes" "$A/refonte3d/sorties"; cp -r "$R/sources/refonte3d/." "$A/refonte3d/"
for f in "$R"/3d/*; do n="$(basename "$f")"; b="${n%.*}"; cp "$f" "$A/refonte3d/jeu/${b%.*}.${n##*.}"; done
for f in b.sh sync.sh passe.sh tb.sh; do cp "$R/sources/outils/$f" /tmp/ 2>/dev/null || true; done; chmod +x /tmp/*.sh
( cd "$A/polices" && [ -f package.json ] || npm init -y >/dev/null; cd "$A/polices" && npm i --silent @fontsource-variable/bricolage-grotesque@6 @fontsource/atkinson-hyperlegible@6 )
[ "$A" = /home/claude ] || sed -i "s#/home/claude/#$A/#g" "$A/assembler.py"
cd "$A" && python3 assembler.py >/dev/null && cmp championnat.html "$R/index.html" && echo "Atelier prêt : la page reconstruite est identique à celle du dépôt."
