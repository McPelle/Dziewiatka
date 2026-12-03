#!/bin/bash
# BRAMKA PRZED WYDANIEM — jedna komenda: tsc + strażnik + build testowy + test startu w przeglądarce.
#   bash scripts/straznik/bramka.sh [--pelny] [--bez-budowania]
#     --pelny          strażnik ładuje dodatkowo każdy moduł engine/data osobno (wolniej, ~1–2 min)
#     --bez-budowania  pomija build Expo i test w przeglądarce (bramka NIEPEŁNA — nie wydawać!)
# Zmienne (opcjonalne): BRAMKA_BUDUJ (skrypt budujący test_u.html), BRAMKA_START (start_ok.js), BRAMKA_HTML (plik HTML testu).
# Kod wyjścia: 0 = wszystko OK, 1 = co najmniej jeden krok nie przeszedł.
set -u
cd "$(dirname "$0")/../.." || exit 1
S=/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad
BUDUJ="${BRAMKA_BUDUJ:-$S/bin/buduj_u.sh}"
START="${BRAMKA_START:-$S/bin/start_ok.js}"
HTML="${BRAMKA_HTML:-$S/test_u.html}"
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
  if [ -x "$BUDUJ" ] || [ -f "$BUDUJ" ]; then
    krok build bash "$BUDUJ"
    if [ -f "$HTML" ] && [ -f "$START" ]; then
      krok start_przegladarka node "$START" "file://$HTML"
      cat "$LOG/start_przegladarka.log" 2>/dev/null | tail -n 1
    else
      ZLE=1; WYNIKI+=("BŁĄD  start_przegladarka — brak $HTML lub $START")
    fi
  else
    ZLE=1; WYNIKI+=("BŁĄD  build — brak skryptu $BUDUJ (ustaw BRAMKA_BUDUJ)")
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
