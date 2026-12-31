#!/bin/bash
# BRAMKA PRZED WYDANIEM — jedna komenda: tsc + strażnik + herby transferów + build testowy + test startu w przeglądarce.
#   bash scripts/straznik/bramka.sh [--pelny] [--bez-budowania]
#     --pelny          strażnik ładuje dodatkowo każdy moduł engine/data osobno (wolniej, ~1–2 min)
#     --bez-budowania  pomija build Expo i test w przeglądarce (bramka NIEPEŁNA — nie wydawać!)
# Build: skrypt BRAMKA_STRONA (domyślnie scratchpad/bin/bramka_strona.sh) — expo export + build-strona.mjs (folder PWA
# z podziałem kodu, jak gh-pages) + lokalny serwer + start_ok.js (start gry w przeglądarce bez błędów strony).
# Kod wyjścia: 0 = wszystko OK, 1 = co najmniej jeden krok nie przeszedł.
set -u
cd "$(dirname "$0")/../.." || exit 1
S=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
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
  "$@" >"$LOG/$nazwa.log" 2>&1; local kod=$?
  if [ "$kod" = 0 ]; then
    WYNIKI+=("OK    $nazwa ($(( $(date +%s) - t0 )) s)")
  else
    ZLE=1
    local uw=""; [ "$kod" = 137 ] && uw=" [zabity — brak pamięci (OOM), to nie błąd kodu; uruchom, gdy inne buildy/tsc się skończą]"
    WYNIKI+=("BŁĄD  $nazwa (kod $kod, $(( $(date +%s) - t0 )) s)$uw — log: $LOG/$nazwa.log")
    tail -n 40 "$LOG/$nazwa.log" | sed 's/^/   │ /'
  fi
}

# większy stos: na domyślnym tsc kończył się „Maximum call stack size exceeded” (awaria narzędzia, nie błąd typów)
ulimit -s 65000 2>/dev/null || true
krok tsc timeout 900 node --stack-size=16000 node_modules/typescript/lib/tsc.js --noEmit -p .
krok straznik npx tsx scripts/straznik/sprawdz.ts --cicho $PELNY
# 2.2.0: instrukcje połknięte przez komentarz „//” w środku linii (29.12 znalezione 18 takich miejsc, tsc ich nie widzi)
krok polkniety_kod node scripts/straznik/polknietyKod.cjs "$PWD"
krok shadery_lekkie node scripts/straznik/shaderyLekkie.cjs "$PWD"
sed -n '/^PODSUMOWANIE/p' "$LOG/straznik.log"
# herb przy każdym klubie z transferu / historii (scripts/herby-transferow/tester.ts): dziura albo klub bez danych herbu
# w rejestrze transferów (lista „Przyszli / Odeszli”, start + jeden zasymulowany sezon) zamyka bramkę
krok herby_transferow timeout 900 npx tsx scripts/herby-transferow/tester.ts
sed -n '/^PODSUMOWANIE/p' "$LOG/herby_transferow.log"
# G60 (sesja 7): herby kadr — tylko oryginały z jednego źródła, neutralne pole dla luk (docs/LUKI_HERBY_KADR.md), parytet karier
krok herby_kadr timeout 600 npx tsx scripts/herby-kadr/tester.ts
# oprawa stadionu i „czysty stadion” wszystkich rozgrywek (scripts/latka111/tester.ts, 2.1.26): czerwony od 2.1.19 i 2.1.24 bez
# zauważenia, bo był tylko w regresja/wszystkie.sh — teraz w każdej bramce
krok oprawa_stadionu timeout 1200 npx tsx scripts/latka111/tester.ts
tail -n 1 "$LOG/oprawa_stadionu.log"
if [ "$BUDOWANIE" = 1 ]; then
  if [ -f "$STRONA" ]; then
    krok build_strony_i_start bash "$STRONA"
    # build Expo bywa zabijany przez brak pamięci (wielu agentów buduje naraz) — jedna ponowna próba
    if [ "$ZLE" = 1 ] && [ "${WYNIKI[-1]:0:4}" = "BŁĄD" ] && [ "${BRAMKA_PONOW:-1}" = 1 ]; then
      echo "   (build nie przeszedł — wolna pamięć: $(free -m | awk '/Mem/{print $7}') MB; ponawiam za 60 s)"
      sleep 60; unset 'WYNIKI[-1]'; ZLE=0
      printf '%s\n' "${WYNIKI[@]}" | grep -q '^BŁĄD' && ZLE=1
      krok build_strony_i_start bash "$STRONA"
    fi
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
