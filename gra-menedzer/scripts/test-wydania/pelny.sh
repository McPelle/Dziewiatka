#!/bin/bash
# PROTOKÓŁ TESTU WYDANIA — wydajemy dopiero po pozytywnym teście, a po wydaniu testujemy opublikowaną grę.
#
#   bash scripts/test-wydania/pelny.sh                       # przed wydaniem: silnik + zbudowana strona ../strona
#   bash scripts/test-wydania/pelny.sh --strona <katalog>    # inny katalog builda (expo export + scripts/build-strona.mjs)
#   bash scripts/test-wydania/pelny.sh --po-wydaniu [URL]    # po wydaniu: https://mcpelle.github.io/Dziewiatka/ (czeka na nową wersję)
#   opcje: --wyjscie <katalog>  --bez-grafiki (pomija bramkę studia grafiki)  --tylko-e2e  --profile iphone,android
#          TEST_WYDANIA_MNOZNIK=2 — dłuższe limity kroków, gdy maszynę dławią inne zadania
#          --scisle (bramka grafiki, która nie zmieściła się w czasie, = błąd; domyślnie ostrzeżenie)
#
# Przed wydaniem (faza 1 równolegle, faza 2 po kolei):
#   1) npx tsc --noEmit · strażnik (scripts/straznik/sprawdz.ts) · scripts/testy-gry/uruchom.ts --szybko · fuzzer audytu 2026 (kariera botem) · scripts/sztab/determinizm.ts
#   2) scripts/studio-grafiki/bramka.sh (na tej samej stronie) · Playwright e2e (scripts/test-wydania/e2e.mjs): start, nowa kariera,
#      ~2 tygodnie gry z meczem, autozapis → przeładowanie → Kontynuuj, ekrany Klub / Stadion 3D / Terminarz / Kadra / Taktyka /
#      Transfery / Tabela / Reprezentacje, błędy konsoli; profile iPhone (pełny) i Android Pixel 7 (krótszy).
# Kod wyjścia: 0 = wszystko zielone, 1 = co najmniej jeden test czerwony, 2 = zły argument / brak builda. Raport: <wyjście>/raport.txt
set -u
GRA="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$GRA"
SCR=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
BAZA="$( [ -d $SCR ] && echo $SCR/test_wydania || echo ${TMPDIR:-/tmp}/dziewiatka-test-wydania )"
STRONA="$GRA/../strona"; PO=""; URL_PUB="https://mcpelle.github.io/Dziewiatka/"; WYJ=""; GRAF=1; TYLKO_E2E=0; PROFILE="iphone,android"; SCISLE=0
while [ $# -gt 0 ]; do case "$1" in
  --strona) STRONA="$2"; shift 2;;
  --po-wydaniu) PO=1; if [ $# -gt 1 ] && [[ "$2" == http* ]]; then URL_PUB="$2"; shift; fi; shift;;
  --wyjscie) WYJ="$2"; shift 2;;
  --bez-grafiki) GRAF=0; shift;;
  --tylko-e2e) TYLKO_E2E=1; shift;;
  --scisle) SCISLE=1; shift;;
  --profile) PROFILE="$2"; shift 2;;
  -h|--pomoc) sed -n 2,16p "$0"; exit 0;;
  *) echo "nieznana opcja: $1"; exit 2;;
esac; done
WYJ="${WYJ:-$BAZA/$(date +%Y%m%d-%H%M%S)$([ -n "$PO" ] && echo -po)}"; mkdir -p "$WYJ"
T0=$(date +%s)
MN=${TEST_WYDANIA_MNOZNIK:-1}  # mnożnik limitów czasu (maszyna przeciążona innymi zadaniami: np. 2)
OBC0=$(cut -d" " -f1 /proc/loadavg)
ZIARNO=$(( $(date +%j) * 7 + 11 ))   # stałe w obrębie dnia (powtarzalne), inne każdego dnia (szersze pokrycie)
declare -A KOD OPIS
czas() { echo $(( $(date +%s) - T0 )); }
log() { echo "[$(czas) s] $*"; }

# uruchom <nazwa> <limit_s> <polecenie…> — w tle, log do $WYJ/<nazwa>.log, kod do $WYJ/<nazwa>.kod
uruchom() { local n="$1" lim=$(( $2 * MN )); shift 2; ( timeout --kill-after=20 "$lim" "$@" > "$WYJ/$n.log" 2>&1; echo $? > "$WYJ/$n.kod" ) & }
zbierz() { # zbierz <nazwa> <opis gdy ok> — czyta kod i dopisuje skrót
  local n="$1" k; k=$(cat "$WYJ/$n.kod" 2>/dev/null || echo 99); KOD[$n]=$k
  if [ "$k" = 124 ] || [ "$k" = 137 ]; then OPIS[$n]="PRZEKROCZONY LIMIT CZASU"; fi
  if [ "$k" != 0 ] && [ -z "${OPIS[$n]:-}" ]; then OPIS[$n]="$(grep -m1 -E 'ERROR|Error:|error TS|✗|■ Gotowe' "$WYJ/$n.log" 2>/dev/null | cut -c1-220)"; fi
}

if [ -n "$PO" ]; then
  # ——— PO WYDANIU: czekamy, aż GitHub Pages poda nową wersję, i testujemy opublikowaną grę ———
  LOK=$(grep -o '__WERSJA = "[^"]*"' "$STRONA/index.html" 2>/dev/null | head -1)
  log "po wydaniu: $URL_PUB (wersja lokalna: ${LOK:-nieznana})"
  PUB=""
  for i in $(seq 1 24); do
    PUB=$(curl -fsSL --max-time 30 "${URL_PUB}?t=$(date +%s)" 2>/dev/null | grep -o '__WERSJA = "[^"]*"' | head -1)
    [ -z "$LOK" ] || [ "$PUB" = "$LOK" ] && break
    log "opublikowana: ${PUB:-brak odpowiedzi} — czekam na $LOK (próba $i/24)"; sleep 15
  done
  if [ -n "$LOK" ] && [ "$PUB" != "$LOK" ]; then KOD[wersja]=1; OPIS[wersja]="opublikowana ${PUB:-?} ≠ zbudowana $LOK (Pages nie odświeżył się w 6 min)"; else KOD[wersja]=0; OPIS[wersja]="${PUB:-?}"; fi
  # numer wersji dla gracza: opublikowany znacznik __WERSJA_NUMER (build-strona z src/data/wersja.json) = wersja.json w repo
  NUM_LOK=$(node -e 'try{console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).numer)}catch{}' "$GRA/src/data/wersja.json")
  NUM_PUB=$(curl -fsSL --max-time 30 "${URL_PUB}?t=$(date +%s)" 2>/dev/null | grep -o '__WERSJA_NUMER = "[^"]*"' | head -1 | cut -d'"' -f2)
  if [ -z "$NUM_LOK" ]; then KOD[numer]=0; OPIS[numer]="brak src/data/wersja.json — pominięto"
  elif [ "$NUM_PUB" = "$NUM_LOK" ]; then KOD[numer]=0; OPIS[numer]="Wersja $NUM_PUB na stronie = wersja.json"
  else KOD[numer]=1; OPIS[numer]="na stronie Wersja ${NUM_PUB:-?} ≠ wersja.json $NUM_LOK"; fi
  # zasoby PWA muszą odpowiadać 200
  ZAS=""; for z in manifest.webmanifest sw.js ikona-180.png; do c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$URL_PUB$z"); [ "$c" = 200 ] || ZAS="$ZAS $z=$c"; done
  if [ -n "$ZAS" ]; then KOD[pwa]=1; OPIS[pwa]="zasoby PWA:$ZAS"; else KOD[pwa]=0; OPIS[pwa]="manifest, sw.js, ikona: 200"; fi
  uruchom e2e 840 node scripts/test-wydania/e2e.mjs --url "$URL_PUB" --wyjscie "$WYJ/e2e" --profile "$PROFILE" --limit-min $(( 13 * MN ))
  wait; zbierz e2e
else
  # ——— PRZED WYDANIEM ———
  [ -f "$STRONA/index.html" ] || { echo "Brak zbudowanej strony: $STRONA/index.html (zbuduj: npx expo export --platform web && node scripts/build-strona.mjs dist ../strona)"; exit 2; }
  STRONA="$(cd "$STRONA" && pwd)"
  log "przed wydaniem — strona: $STRONA ($(grep -o '__WERSJA = "[^"]*"' "$STRONA/index.html" | head -1)), ziarno $ZIARNO, wyniki: $WYJ"
  if [ $TYLKO_E2E = 0 ]; then
    # faza 1 — silnik (CPU): równolegle, z limitami czasu
    uruchom tsc 420 env NODE_OPTIONS=--max-old-space-size=3500 npx tsc --noEmit -p .
    uruchom testy_gry 600 npx tsx scripts/testy-gry/uruchom.ts --szybko --ziarno "$ZIARNO" --rownolegle 2 --wyjscie "$WYJ/testy-gry"
    uruchom fuzzer 540 npx tsx scripts/audyt-2026/fuzzer.ts "$ZIARNO" krakow-i 4 istniejacy 1 150
    uruchom determinizm 480 npx tsx scripts/sztab/determinizm.ts --dni 30 --ziarno "$ZIARNO"
    uruchom straznik 420 npx tsx scripts/straznik/sprawdz.ts
    log "faza 1: tsc, strażnik, testy gry (--szybko), fuzzer, determinizm…"
    wait
    for n in tsc testy_gry fuzzer determinizm straznik; do zbierz $n; done
    OPIS[straznik]="$(grep -m1 "PODSUMOWANIE" "$WYJ/straznik.log" | cut -c1-160)$([ "${KOD[straznik]}" != 0 ] && grep -m2 "BŁĄD" "$WYJ/straznik.log" | cut -c1-200 | tr "\n" " ")"
    # fuzzer: wyjątki silnika i „dziury” w tekstach (undefined/NaN) = błąd; reszta (odmiana, realia) — ostrzeżenia
    if [ "${KOD[fuzzer]}" = 0 ]; then
      F=$(grep -o '@@WYNIK.*' "$WYJ/fuzzer.log" | node -e '
        let t="";process.stdin.on("data",d=>t+=d).on("end",()=>{ if(!t){console.log("1|brak @@WYNIK");return;}
          const w=JSON.parse(t.slice(7)); const dz=w.teksty.filter(x=>/^dziura/.test(x.k)); const inne=w.teksty.length-dz.length;
          const zle=w.wyjatki.length+dz.length;
          console.log(`${zle?1:0}|${w.klub}, ${w.dni} dni: wyjątków ${w.wyjatki.length}, dziur ${dz.length}, uwag tekstowych ${inne}, spójność ${w.spojnosc.length}${zle?" — "+[...w.wyjatki,...dz.map(x=>x.przyklad)].slice(0,2).join(" | ").slice(0,300):""}`);});')
      KOD[fuzzer]=${F%%|*}; OPIS[fuzzer]=${F#*|}
    fi
    [ "${KOD[tsc]}" = 0 ] && OPIS[tsc]="czysty" || OPIS[tsc]="${OPIS[tsc]:-$(grep -c 'error TS' "$WYJ/tsc.log") błędów: $(grep -m1 'error TS' "$WYJ/tsc.log" | cut -c1-200)}"
    OPIS[testy_gry]="${OPIS[testy_gry]:-$(grep -m1 '■ Gotowe' "$WYJ/testy_gry.log" | cut -c1-200)}"
    OPIS[determinizm]="${OPIS[determinizm]:-$(grep -m1 -E "✓|✗" "$WYJ/determinizm.log" | cut -c1-200)}"
  fi
  # faza 2 — przeglądarka, po kolei (4 rdzenie: równoległe Playwright + 3D wzajemnie się dławią i zabijają kartę):
  # najpierw e2e (najważniejsze), potem bramka grafiki w czasie, który został do 15 min (min. 4 min)
  uruchom e2e 600 node scripts/test-wydania/e2e.mjs --katalog "$STRONA" --wyjscie "$WYJ/e2e" --profile "$PROFILE" --limit-min $(( 9 * MN ))
  log "faza 2a: Playwright e2e…"; wait; zbierz e2e
  if [ $GRAF = 1 ] && [ $TYLKO_E2E = 0 ]; then
    LIM=$(( 870 * MN - $(czas) )); [ $LIM -lt 240 ] && LIM=240
    STUDIO_TMP="$WYJ/grafika" MN=1 uruchom grafika $LIM bash scripts/studio-grafiki/bramka.sh bramka --katalog "$STRONA"
    log "faza 2b: bramka grafiki (limit $LIM s)…"; wait; zbierz grafika
    if [ "${KOD[grafika]}" = 124 ] || [ "${KOD[grafika]}" = 137 ]; then
      # brak czasu to nie wada gry — ostrzeżenie (z --scisle: błąd); bramkę można dokończyć osobno
      if [ $SCISLE = 1 ]; then OPIS[grafika]="nie zmieściła się w $LIM s"; else KOD[grafika]=0; OPIS[grafika]="⚠ niedokończona w $LIM s — uruchom osobno: bash scripts/studio-grafiki/bramka.sh bramka --katalog $STRONA"; fi
    fi
    OPIS[grafika]="${OPIS[grafika]:-$(grep -m1 'Raport zbiorczy' "$WYJ/grafika.log")}"
  fi
fi
[ -n "${KOD[e2e]:-}" ] && OPIS[e2e]="${OPIS[e2e]:-$(grep -m1 '^E2E' "$WYJ/e2e.log" | cut -c1-200)}"

# ——— raport ———
{
  echo "TEST WYDANIA $([ -n "$PO" ] && echo "PO WYDANIU ($URL_PUB)" || echo "PRZED WYDANIEM ($STRONA)") — $(date '+%d.%m.%Y %H:%M'), $(czas) s, obciążenie maszyny $OBC0 → $(cut -d" " -f1 /proc/loadavg) ($(nproc) rdzenie)"
  ZLE=0
  for n in wersja numer pwa tsc straznik testy_gry fuzzer determinizm grafika e2e; do
    [ -n "${KOD[$n]:-}" ] || continue
    if [ "${KOD[$n]}" = 0 ]; then echo "  ✔ $n — ${OPIS[$n]:-ok}"; else ZLE=1; echo "  ✘ $n (kod ${KOD[$n]}) — ${OPIS[$n]:-zob. $WYJ/$n.log}"; fi
  done
  if [ -f "$WYJ/e2e.log" ] && [ "${KOD[e2e]:-0}" != 0 ]; then grep -E '^\s+(✘|⚠)' "$WYJ/e2e.log" | head -12; fi
  [ $(czas) -gt 900 ] && echo "  ⚠ test trwał dłużej niż 15 min ($(czas) s) — przy obciążeniu > 2× liczby rdzeni limity przekraczają się same; uruchom ponownie na spokojnej maszynie albo z TEST_WYDANIA_MNOZNIK=2"
  echo "WYNIK: $([ $ZLE = 0 ] && echo "ZIELONY — można wydawać" || echo "CZERWONY — NIE wydawać") · logi: $WYJ"
} | tee "$WYJ/raport.txt"
grep -q "WYNIK: ZIELONY" "$WYJ/raport.txt"
