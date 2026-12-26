#!/bin/bash
# Remonte l'atelier du Coq dans une session neuve :  bash <dépôt>/sources/outils/remonter.sh
# Tout le code et les tests travaillent dans /home/claude (chemins écrits en dur).
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"; A="${ATELIER:-/home/claude}"
mkdir -p "$A/tests" "$A/polices" "$A/sh" "$A/livrables" "$A/accueil"
cp "$R"/sources/*.js "$R"/sources/*.css "$R"/sources/*.html "$R"/sources/*.py "$A/"
cp -r "$R/sources/enligne3d" "$R/sources/logo" "$A/"; cp -r "$R/tests/." "$A/tests/"; cp "$R"/accueil/*.webp "$A/accueil/"
[ "$R" = "$A/coq" ] || ln -sfn "$R" "$A/coq"
cp "$R/sources/outils/b.sh" "$R/sources/outils/sync.sh" /tmp/ 2>/dev/null || true; chmod +x /tmp/b.sh /tmp/sync.sh
( cd "$A/polices" && [ -f package.json ] || npm init -y >/dev/null; cd "$A/polices" && npm i --silent @fontsource-variable/bricolage-grotesque@6 @fontsource/atkinson-hyperlegible@6 )
[ "$A" = /home/claude ] || sed -i "s#/home/claude/#$A/#g" "$A/assembler.py"
cd "$A" && python3 assembler.py >/dev/null && cmp championnat.html "$R/index.html" && echo "Atelier prêt : la page reconstruite est identique à celle du dépôt."
