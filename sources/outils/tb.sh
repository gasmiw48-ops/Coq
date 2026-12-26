#!/bin/bash
# scénarios de la table en nouvelle 3D ; $1 préfixe, $2 L, $3 H, reste : noms
cd /home/claude; p=$1 W=$2 H=$3; shift 3
for t in "$@"; do echo "=== $t"; timeout 420 node tests/n3tb.js $W $H $p$t $t aube 4 2>&1 | cut -c1-420 | tail -22; done
