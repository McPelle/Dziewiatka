#!/bin/bash
# WYDANIE ŁATKI — jedna komenda, etapy po kolei; każdy następny wymaga zielonego poprzedniego (dla tego samego commita).
#   bash scripts/wydanie/wydaj.sh buduj                 # czysta budowa: expo export → ../strona → start w przeglądarce
#   bash scripts/wydanie/wydaj.sh testy                 # wszystkie testy: strażnik, bramka ×2, regresja, pelny.sh, grafika
#   bash scripts/wydanie/wydaj.sh publikuj --zgoda-gracza "2.2.0"   # dopiero po zgodzie gracza; numer musi się zgadzać
#   bash scripts/wydanie/wydaj.sh po                    # 3 osobne przebiegi na opublikowanej grze
#   --proba przy „publikuj”: przygotowuje commit gh-pages, ale nic nie wysyła
# Testów nie wolno skracać ani pomijać. Dzienniki i stan: $WYD (domyślnie out/wydanie/<commit>).
set -u
G="$(cd "$(dirname "$0")/../.." && pwd)"; cd "${G:?}" || exit 9
C=$(git rev-parse HEAD); WYD=${WYD:-$G/out/wydanie/${C:0:10}}; mkdir -p "${WYD:?}"; S="$G/../strona"
ETAP=${1:-}; shift || true
blad() { echo "STOP: $*"; exit 1; }
czyste() { [ -z "$(git status --porcelain --untracked-files=no -- . ':!../strona')" ] || blad "są niezapisane zmiany w plikach gry"; }
wymagaj() { [ "$(cat "$WYD/$1.stan" 2>/dev/null)" = ok ] || blad "najpierw zielony etap „$1” dla commita ${C:0:10}"; }
stan() { echo "$2" > "$WYD/$1.stan"; }
# odcisk zbudowanej strony: testowana = publikowana
odcisk() { (cd "$S" && find . -type f -print0 | sort -z | xargs -0 sha1sum | sha1sum | cut -c1-40); }
krok() { local n=$1 t k; shift; [ "${WZNOW:-0}" = 1 ] && [ "$(awk -v n="$n" '$2==n{r=$1} END{print r}' "$WYD/WYNIK.txt" 2>/dev/null)" = OK ] && { echo "OK $n (zielony z tego samego commita)"; return; }; t=$(date +%s); "$@" > "$WYD/$n.log" 2>&1; k=$?; echo "$([ $k = 0 ] && echo OK || echo BŁĄD) $n ($(( $(date +%s)-t )) s)" | tee -a "$WYD/WYNIK.txt"; [ $k = 0 ] || ZLE=1; }
ZLE=0
case "$ETAP" in
buduj)
  czyste; for e in buduj testy publikuj po; do stan $e nie; done; : > "$WYD/WYNIK.txt"
  D="$WYD/dist"
  krok eksport npx expo export --platform web --clear --output-dir "$D"; [ $ZLE = 0 ] || exit 1
  krok strona node scripts/build-strona.mjs "$D" ../strona; [ $ZLE = 0 ] || exit 1
  krok start node scripts/wydanie/start.mjs ../strona; [ $ZLE = 0 ] || exit 1
  odcisk > "$WYD/odcisk"; stan buduj ok; tail -1 "$WYD/start.log";;
testy) # „testy --wznow” kończy przerwany przebieg tego samego commita i tej samej strony; zielonych kroków nie powtarza
  [ "${1:-}" = --wznow ] && export WZNOW=1
  czyste; wymagaj buduj; [ "$(odcisk)" = "$(cat "$WYD/odcisk")" ] || blad "strona zmieniła się po budowie"; stan testy nie
  krok straznik npx tsx scripts/straznik/sprawdz.ts --cicho --pelny; [ $ZLE = 0 ] || exit 1   # strażnik pierwszy
  # testy silnika równolegle; testy w przeglądarce potem po kolei (razem dławią się i dają fałszywe błędy)
  krok bramka1 bash scripts/straznik/bramka.sh --bez-budowania & krok regresja bash scripts/regresja/wszystkie.sh -j 2 -l "$WYD/regresja_pelna.log" & wait
  krok asystent npx tsx scripts/asystent-auto/tester.ts
  krok kontekst npx tsx scripts/komentarz3d/tester-kontekst.ts
  krok bramka2 bash scripts/straznik/bramka.sh --bez-budowania
  krok pelny bash scripts/test-wydania/pelny.sh --strona "$S" --bez-grafiki --wyjscie "$WYD/pelny"
  krok grafika bash scripts/studio-grafiki/bramka.sh "wyd-${C:0:8}" --katalog "$S"
  # kroki w tle nie zmieniają ZLE — o wyniku decyduje plik (ostatni wynik każdego kroku)
  OST=$(tac "$WYD/WYNIK.txt" | awk '!w[$2]++'); N=$(grep -cE '^(OK|BŁĄD) (straznik|bramka1|regresja|asystent|kontekst|bramka2|pelny|grafika) ' <<<"$OST"); Z=$(grep -c '^BŁĄD' <<<"$OST")
  echo "$OST"; [ "$N" = 8 ] && [ "$Z" = 0 ] || blad "testy: $N/8 wykonanych, czerwonych $Z — nie wydawać"; stan testy ok; echo "WSZYSTKO ZIELONE — można pytać gracza o zgodę";;
publikuj)
  czyste; wymagaj buduj; wymagaj testy; [ "$(odcisk)" = "$(cat "$WYD/odcisk")" ] || blad "strona zmieniła się po testach"
  ZG=""; PR=0; while [ $# -gt 0 ]; do case "$1" in --zgoda-gracza) ZG=${2:-}; shift 2;; --proba) PR=1; shift;; *) blad "nieznana opcja $1";; esac; done
  NR=$(node -p 'require("./src/data/wersja.json").numer'); [ "$(node -p 'require("../strona/wersja-gry.json").numer')" = "$NR" ] || blad "numer strony ≠ wersja.json"
  [ $PR = 1 ] || [ "$ZG" = "$NR" ] || blad "brak zgody gracza na $NR"
  git fetch -q origin gh-pages || blad "fetch"; O=$(git rev-parse FETCH_HEAD)
  [ "$(git show "$O:wersja-gry.json" | node -p 'JSON.parse(require("fs").readFileSync(0)).numer')" != "$NR" ] || blad "$NR jest już opublikowana"
  # osobny indeks: katalog roboczy i indeks repo zostają nietknięte
  GD=$(git rev-parse --absolute-git-dir); D=$(cd "$S" && export GIT_INDEX_FILE="$WYD/indeks-$(date +%s)" && git --git-dir="$GD" --work-tree=. add -A -f . && git --git-dir="$GD" write-tree) || blad "indeks"
  git cat-file -e "$D:index.html" && git cat-file -e "$D:wersja-gry.json" || blad "drzewo bez index.html"
  K=$(printf 'Wydanie: %s\n\n%s\n' "$NR" "${STOPKA:-}" | git commit-tree "$D" -p "$O"); echo "$K" > "$WYD/gh-pages.commit"
  echo "gh-pages ${O:0:8} → ${K:0:8}: $(git diff --shortstat "$O" "$K")"
  [ $PR = 1 ] && { echo "PRÓBA — nic nie wysłano"; exit 0; }
  git push origin "$K:refs/heads/gh-pages" || blad "push"; stan publikuj ok;;
po)
  wymagaj publikuj; for i in 1 2 3; do krok "po$i" bash scripts/test-wydania/pelny.sh --po-wydaniu --strona "$S" --wyjscie "$WYD/po$i"; done
  [ $ZLE = 0 ] || blad "po wydaniu: czerwony przebieg — sprawdzić od razu"; stan po ok; echo "WYDANIE POTWIERDZONE 3×";;
*) sed -n 2,9p "$0"; exit 2;;
esac
