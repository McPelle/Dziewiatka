#!/bin/bash
# BRAMKA PRZED WYDANIEM — jedna komenda: tsc + strażnik + build testowy + test startu w przeglądarce.
#   bash scripts/straznik/bramka.sh [--pelny] [--bez-budowania]
#     --pelny          strażnik ładuje dodatkowo każdy moduł engine/data osobno (wolniej, ~1–2 min)
#     --bez-budowania  pomija build Expo i test w przeglądarce (bramka NIEPEŁNA — nie wydawać!)
# Build: skrypt BRAMKA_STRONA (domyślnie scratchpad/bin/bramka_strona.sh) — expo export + build-strona.mjs (folder PWA
# z podziałem kodu, jak gh-pages) + lokalny serwer + start_ok.js (start gry w przeglądarce bez błędów strony).
# Kod wyjścia: 0 = wszystko OK, 1 = co najmniej jeden krok nie przeszedł.
set -u
cd "$(dirname "$0")/../.." || exit 1
S=/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad
STRONA="${BRAMKA_STRONA:-$S/bin/bramka_strona.sh}"
PELNY=""; BUDOWANIE=1
for a in "$@"; do
  case "$a" in
    --pelny) PELNY="--pelny" ;;
    --bez-budowania) BUDOWANIE=0 ;;
    *) echo "nieznana opcja: $a"; exit 2 ;;
  esac
done

LOG=$(mktemp -d /tmp/bramka-XXXXXX)
WYNIKI=()
ZLE=0
krok() { # krok "nazwa" komenda...
  local nazwa="$1"; shift
  local t0=$(date +%s)
  echo "── $nazwa …"
  if "$@" >"$LOG/$nazwa.log" 2>&1; then
    WYNIKI+=("OK    $nazwa ($(( $(date +%s) - t0 )) s)")
  else
    ZLE=1
    WYNIKI+=("BŁĄD  $nazwa ($(( $(date +%s) - t0 )) s) — log: $LOG/$nazwa.log")
    tail -n 40 "$LOG/$nazwa.log" | sed 's/^/   │ /'
  fi
}

krok tsc timeout 900 npx tsc --noEmit -p .
krok straznik npx tsx scripts/straznik/sprawdz.ts --cicho $PELNY
sed -n '/^PODSUMOWANIE/p' "$LOG/straznik.log"
if [ "$BUDOWANIE" = 1 ]; then
  if [ -f "$STRONA" ]; then
    krok build_strony_i_start bash "$STRONA"
    tail -n 1 "$LOG/build_strony_i_start.log" 2>/dev/null
  else
    ZLE=1; WYNIKI+=("BŁĄD  build — brak skryptu $STRONA (ustaw BRAMKA_STRONA)")
  fi
else
  WYNIKI+=("POMINIĘTO build + start w przeglądarce (--bez-budowania) — bramka NIEPEŁNA")
fi

echo
echo "════ BRAMKA PRZED WYDANIEM ════"
for w in "${WYNIKI[@]}"; do echo "  $w"; done
if [ "$ZLE" = 0 ]; then
  [ "$BUDOWANIE" = 1 ] && echo "  ⇒ OTWARTA: można wydawać" || echo "  ⇒ OK, ale NIEPEŁNA (bez buildu) — nie wydawać na tej podstawie"
  exit 0
fi
echo "  ⇒ ZAMKNIĘTA: popraw błędy przed wydaniem (logi: $LOG)"
exit 1
