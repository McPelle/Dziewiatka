#!/bin/bash
# Automat testów – jedna komenda, bez udziału modelu. Wynik: tabela w out/sprawdz/WYNIK.txt
#   bash scripts/sprawdz.sh              wszystko: tsc + strażnik + wszystkie testery
#   bash scripts/sprawdz.sh mecz kadry   tylko testery z folderów o nazwach zawierających te słowa (praca bieżąca, nie przed wydaniem)
cd "$(dirname "$0")/.." || exit 1
O=out/sprawdz; rm -rf "$PWD/$O"; mkdir -p "$O"
jeden() { n=$1; shift; s=$SECONDS; if timeout "${LIMIT_S:-1800}" "$@" > "out/sprawdz/$n.log" 2>&1; then w=przeszlo; else w="NIE($?)"; fi; printf '%s\t%s\t%ss\n' "$w" "$n" $((SECONDS-s)) >> out/sprawdz/wyniki.tsv; }
export -f jeden
jeden tsc npx tsc --noEmit
for f in scripts/straznik/*.ts; do jeden "straznik-$(basename "$f" .ts)" npx tsx "$f"; done
ls scripts/*/tester*.ts | { if [ $# -gt 0 ]; then grep -E "scripts/[^/]*($(IFS='|'; echo "$*"))"; else cat; fi; } \
  | xargs -P "${WATKI:-2}" -I{} bash -c 'jeden "$(basename $(dirname {}))-$(basename {} .ts)" npx tsx {}'
{ echo "Razem: $(wc -l < $O/wyniki.tsv), nie przeszło: $(grep -c '^NIE' $O/wyniki.tsv)"; grep '^NIE' $O/wyniki.tsv; } | tee $O/WYNIK.txt
! grep -q '^NIE' $O/wyniki.tsv
