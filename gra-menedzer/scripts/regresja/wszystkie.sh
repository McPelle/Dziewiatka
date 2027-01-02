#!/bin/bash
# Regresja WSZYSTKICH wydanych wersji (1.0 → bieżąca): uruchamia każdy tester potrzebny do pełnego pokrycia listy nowości
# z src/data/wersja.json, którego NIE uruchamia łańcuch wydania (paczki P2–P13, parytet trybów, łatki 1.13–1.19, …),
# oraz scripts/regresja/tester.ts (małe kontrole wersji bez własnego testera). Mapa pokrycia: scripts/regresja/MAPA.md.
#
#   bash scripts/regresja/wszystkie.sh [-j 3] [-l log] [fragment nazwy …]
#     -j N   ile testerów naraz (domyślnie 3; każdy osobny proces z timeout 1500 s)
#     -l     plik dziennika (domyślnie: wypis na ekran); wiersze „== <tester> EXIT <kod> (<s>s)”
#     WZNOW=1 — dokończ przerwany przebieg z tym samym dziennikiem: testery zielone (plik <log>.zielone) nie idą drugi raz,
#               czerwone i niewykonane idą od początku. Wolno tylko dla tego samego commita (pilnuje tego wydaj.sh).
#     fragment — uruchom tylko testery, których wpis zawiera ten tekst (np. „latka20”)
# Kod wyjścia: 0 = wszystko zielone, 1 = co najmniej jeden tester czerwony (albo przekroczony czas — EXIT 124).
set -u
G="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$G" || exit 9
J=3; LOG=""
while getopts "j:l:" o; do case $o in j) J=$OPTARG;; l) LOG=$OPTARG;; *) exit 2;; esac; done; shift $((OPTIND-1))
TMPR=$(mktemp -d "${TMPDIR:-/tmp}/regresja.XXXXXX"); trap 'rm -rf "$TMPR" /tmp/dziewiatka-testy-gry' EXIT
# Lista: „tester [argumenty]” (ścieżka względem scripts/). Kolejność: od najdłuższych (lepsze rozłożenie przy -j).
LISTA=$(cat <<'L'
kariera-zawodnika/test_starzenie.ts
kariera-zawodnika/test_kadraPrzelom.ts
kibice/wulgarne.ts
kibice/wsparcieZgod.ts
pamiec-kariery/tester.ts
kibice/flagi/test.ts
latka204/tester.ts
mecz3d/laboratorium.ts --mecze 40
mecz3d/obrotPilki.ts
mecz3d/kontrole.ts
jakosc4k/tester.ts
jakosc4k/morfy.test.ts
grafika4k/bialka.mjs
wejscie/tester.ts
wejscie/podglad.mjs --test --stan kariera,brak,obie
obraz3d/pamiec.mjs --scen awatary --profil ultra --ile 40 --test
obraz3d/pamiec.mjs --scen stroje --profil slaby --razy 2 --test
obraz3d/pamiec.mjs --scen naglowek --profil ultra --razy 4 --test
obraz3d/pamiec.mjs --scen druzyna --profil slaby --test
obraz3d/pamiec.mjs --scen miniatury --profil ultra --telefon komputer --test
jakosc4k/astc.test.ts
jakosc4k/ciasneKsztalty.test.ts
jakosc4k/naKarcie.test.ts
jakosc4k/obrazyNaKarcie.test.ts
jakosc4k/wspolneTablice.test.ts
jakosc4k/sluchacze.test.ts
jakosc4k/zamknietyMecz.test.ts
stabilnosc/tester.ts
kibice/halaPlazaBezUltrasow.ts
kluby-uefa/karieryRynku.ts
kluby-uefa/przynaleznosc.ts
latka166/test_unikalnosc_swiata.ts
kariera-zawodnika/test_rozwoj_juniorow.ts
latka201/tester.ts
latka167/tester.ts
sztab-rozbudowa/tester.ts
latka110/tester.ts --sezony 1
latka116/tester.ts
latka206/tester.ts
kalendarz-zawodnika/tester.ts
herby-wyszukiwanie/tester.ts
herby-audyt/tester.ts
inwentarz/tester.ts
latka203/tester.ts
latka205/tester.ts
latka19/tester.ts
umowy-wstepne/tester.ts
klauzule-kontraktow/tester.ts
macierzysty-odszkodowanie/tester.ts
rezerwy/tester.ts
statystyki-r9/tester.ts
przepisy-r9/tester.ts
pozostale-r9/tester.ts --szybko
awanse-spadki/tester.ts
puchary/tester.ts
puchary/tester_miejsc.ts
kolnierze/tester.ts
korki/tester.ts
ubior/tester.ts
ubior/test_kolory_bielizny.ts
asystent-auto/tester.ts
cele-zarzadu/tester.ts
skauting-zlecenia/tester.ts
interfejs/tester.ts
reprezentacje/tester.ts
swiat-reprezentacji/tester.ts
reprezentacje-paczka3/tester.ts
reprezentacje-zagraniczne/tester.ts
reprezentacje-zagraniczne/tester_wieku.ts
naszywki-rozgrywek/tester.ts
naszywki/tester_zagraniczne.ts
naszywki/tester_konfederacje.ts
naszywki-reprezentacji/tester.ts
naszywki-reprezentacji/tester_edycje.ts
horyzont-reprezentacji/tester.ts
gospodarze-turniejow/tester.ts
pilki-edycji/tester.ts
pilki-edycji/eliminacje.ts
pilki-rozgrywek/tester.ts
pilki-rozgrywek/unikalne.ts
futsal-piramida/tester.ts
banery-tv/tester.ts
oprawa-tv/tester.ts
oprawa-kadr/tester.ts
nowy-sezon/tester-sezony-nowe-kluby.ts --woj opolskie,małopolskie --sezony 2
nowy-sezon/tester-odnowa-puli.ts
ekonomia-rownowaga/dziesiecSezonow.ts --sezony 3 --kariery m
ekonomia-rownowaga/dziesiecSezonow.ts --sezony 3 --kariery z
silnik-ruchu/tester.ts
mecz-aaa/tester.ts
dodatkowy-realizm/tester.ts
komentarz3d/tester.ts
komentarz3d/tester-duet.ts
komentarz3d/tester-pula.ts
komentarz3d/tester-zdania.ts
komentarz3d/tester-kontekst.ts
osoby-generowane/test-nowa-gra.ts 48
dzwiek/tester.przestrzen.ts --bez-przegladarki
latka111/tester.ts
latka1111/tester.ts
latka1112/tester.ts
latka1113/tester.ts
latka112/tester.ts
latka115/tester.ts
herb-wlasny/tester.ts
poprawki-zrzutow/tester.ts
kariera-zawodnika/test_wyglad.ts
latka201/test_rozmowy.ts
latka201/test_systemy.ts
latka166/test_bramkarze.ts
latka166/test_lajkry.ts
latka166/test_naszywka_ekstraklasy.ts
latka166/test_starzenie.ts
latka166/test_unikalnosc.ts
lowca-bledow/test_lataka10.ts
lowca-bledow/test_lataka11.ts
lowca-bledow/test_lataka12.ts
lowca-bledow/test_lataka13.ts
lowca-bledow/test_lataka14.ts
lowca-bledow/test_lataka162.ts
lowca-bledow/test_lataka163.ts
przepisy-dlaczego/tester.ts
analiza-przerwy/tester.ts
sterowanie-dotyk/tester.ts
umowy-wstepne/tester.ts
opaska-kapitana/tester.ts
klauzule-kontraktow/tester.ts
wypozyczenia-zagranica/tester.ts
macierzysty-odszkodowanie/tester.ts
mecz3d-otoczenie/tester.ts
pogoda-swiatlo/tester.ts
sprzedaz-z-przymusu/tester.ts
komplet-meczowy/tester.ts
naszywki-meczu/tester.ts
karta-meczu/tester.ts
kalendarz-zmiana-klubu/tester.ts
stadion-baza/tester.ts
okres-przygotowawczy/tester.ts
puchary-europejskie/tester.ts
talenty/tester.ts
taktyka/tester.ts
taktyka-p31/tester.ts
twarze-mecz/tester.ts
kibice-kolory/tester.ts
epoka/test-epoka.ts
rozgrywki/baraze.ts
mecz3d/nicNieGinie.ts
audyt-szkolenia/obozy.ts
audyt-szkolenia/kondycjaAnalityk.ts
audyt-szkolenia/skautingMlodziezy.ts
audyt-szkolenia/licencjeSztabu.ts
audyt-szkolenia/sztabPozaPiramida.ts
latka19/test-prezesi.ts
latka19/test-powrot-klubu.ts
latka19/test-tymczasowi.ts
latka19/test-zycie-ciaglosc.ts
regresja/tester.ts
L
)
if [ $# -gt 0 ]; then F=$(printf '%s\n' "$@" | paste -sd'|'); LISTA=$(echo "$LISTA" | grep -E "$F"); fi
jeden() { # $1 = wpis listy
  local w="$1" t s r o; t=${w%% *}; s=$(date +%s); o="$TMPR/$(echo "$t" | tr '/' '_').out"
  # 20 sezonów dzień po dniu trwa na 4 rdzeniach ok. 45 min — dłuższy limit zamiast skracania testu
  local lim=1500; case "$t" in latka204/tester.ts|rezerwy/tester.ts) lim=3000 ;; *test_starzenie.ts|*test-zycie-ciaglosc.ts|*skautingMlodziezy.ts|*stadion-baza/tester.ts|*twarze-mecz/tester.ts|taktyka/tester.ts|kalendarz-zmiana-klubu/tester.ts|*licencjeSztabu.ts) lim=4500 ;; *test-epoka.ts) lim=14400 ;; esac
  # shellcheck disable=SC2086
  TMPDIR="$TMPR" KZ_TMP="$TMPR" timeout "$lim" npx tsx scripts/$w > "$o" 2>&1; r=$?
  { echo "== $t EXIT $r ($(( $(date +%s)-s ))s)"; [ $r -ne 0 ] && { grep -E '✗|✘|❌' "$o" | head -20; echo ...; tail -25 "$o"; } | sed 's/^/   | /'; } | tee -a "$LOG"
  [ $r -eq 0 ] && echo "$w" >> "$LOG.zielone"
  rm -f "$o"; return 0
}
export -f jeden; export TMPR LOG
export DZ_STARE_ZAPISY="${DZ_STARE_ZAPISY:-/tmp/dz-stare-zapisy}" # stare zapisy leżą poza katalogiem tymczasowym przebiegu
[ -n "$LOG" ] || LOG="$TMPR/dziennik.log"
if [ "${WZNOW:-0}" = 1 ] && [ -s "$LOG.zielone" ]; then
  cp "$LOG" "$LOG.przerwany-$(date +%s)"; ZOST=$(echo "$LISTA" | grep -vxFf "$LOG.zielone" || true)
  grep '^== .* EXIT 0 ' "$LOG.przerwany-"* -h | awk '!w[$0]++' > "$LOG"; echo "== WZNOWIENIE: zielonych $(sort -u "$LOG.zielone" | wc -l), zostało $(echo "$ZOST" | grep -vc '^$')" | tee -a "$LOG"; LISTA=$ZOST
else : > "$LOG"; : > "$LOG.zielone"; fi
T0=$(date +%s)
echo "$LISTA" | grep -v '^$' | tr '\n' '\0' | xargs -0 -P "$J" -I{} bash -c 'jeden "$1"' _ {}
echo "== RAZEM $(echo "$LISTA" | grep -vc '^$') testerów, $(( $(date +%s)-T0 ))s" | tee -a "$LOG"
ZLE=$(grep -c '^== .* EXIT [1-9]' "$LOG")
[ "$ZLE" -eq 0 ] || { echo "Czerwone: $ZLE"; grep '^== .* EXIT [1-9]' "$LOG"; exit 1; }
exit 0
