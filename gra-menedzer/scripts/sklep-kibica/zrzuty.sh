#!/bin/bash
# Build strony PRZEZ KOLEJKĘ build.lock (jak bramka) + zrzuty sklepu kibica z przygotowanych zapisów.
# Użycie: bash zrzuty.sh KATALOG_WYJŚCIA ZAPIS1.json [ZAPIS2.json …]   (zapisy: scripts/sklep-kibica/przygotujZapis.ts)
GRA="$(cd "$(dirname "$0")/../.." && pwd)"   # katalog gry wg położenia skryptu (dowolna kopia repo, dowolny katalog startowy)
S=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
WY=${1:-$S/sklep_kibica}; shift
exec 9>$S/build.lock
echo "czekam na kolejkę buildów…" >&2
flock 9
while [ -e $S/wydanie.prio ]; do flock -u 9; sleep 20; flock 9; done
ID=$$; D=$S/sklepk_$ID; PORT=$((20000 + ID % 20000))
cd "$GRA"
rm -rf $D; mkdir -p $D
timeout 1200 npx expo export --platform web --output-dir $D/dist >$D/export.log 2>&1 || { echo "export nieudany"; tail -20 $D/export.log; flock -u 9; exit 1; }
node scripts/build-strona.mjs $D/dist $D/strona | tail -1
rm -rf $D/dist
flock -u 9   # kolejka wolna — zrzuty już na gotowym folderze
i=0; for Z in "$@"; do i=$((i+1)); cp "$Z" $D/strona/zapis_$i.json; done
cd $D/strona && (python3 -m http.server $PORT >/dev/null 2>&1 & echo $! > $D/srv.pid)
sleep 2
cd "$GRA"
r=0; i=0
for Z in "$@"; do i=$((i+1)); P=$(basename "$Z" .json | sed 's/^zapis_//')_
  timeout 900 node scripts/sklep-kibica/zrzuty.mjs --url http://localhost:$PORT/ --zapis zapis_$i.json --prefiks $P --wyjscie $WY || r=1
done
kill $(cat $D/srv.pid) 2>/dev/null
[ -n "$ZOSTAW" ] && echo "strona zostawiona: $D/strona" || rm -rf $D
exit $r
