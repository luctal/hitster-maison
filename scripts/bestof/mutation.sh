#!/usr/bin/env bash
# Mutation de contrôle pour scripts/bestof (config vitest dédiée). Usage : mutation.sh <expr sed> "<description>"
cd "$(dirname "$0")/../.." || exit 2
F=scripts/bestof/calcul.mjs; E="$1"; D="$2"
cp "$F" "$F.orig"; sed -i -E "$E" "$F"
if cmp -s "$F" "$F.orig"; then mv "$F.orig" "$F"; echo "MUTATION SANS EFFET : $D"; exit 2; fi
S=$(npx vitest run --config scripts/bestof/vitest.config.mjs 2>&1); C=$?
mv "$F.orig" "$F"
if [ $C -ne 0 ]; then echo "MORD | $D | $(echo "$S" | grep -E '^ +Tests ' | head -1)"; else echo "NE MORD PAS | $D"; exit 1; fi
