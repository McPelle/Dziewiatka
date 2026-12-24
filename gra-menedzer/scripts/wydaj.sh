#!/bin/bash
# użycie: wydaj.sh "opis commita"
set -e
exec 9>${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}/build.lock; flock 9  # kolejka buildów (jak bramka_strona.sh)
cd /home/user/Dziewiatka/gra-menedzer
pgrep -f "stadiony/buduj.py" >/dev/null || python3 scripts/stadiony/buduj.py --brakujace --max-minut 15 || true  # stadiony i otoczenie nowych klubów z OSM (przyrostowo; błąd sieci nie blokuje wydania)
python3 scripts/ikony/ikony.py || true  # ikony aplikacji z aktualnego logo (zmiana logo = nowa ikona u wszystkich)
npx tsc --noEmit
npx tsx scripts/herby-transferow/tester.ts > /tmp/herby_transferow_wydanie.log 2>&1 || { echo "BRAMKA: klub bez herbu na liście transferów (scripts/herby-transferow/tester.ts, log /tmp/herby_transferow_wydanie.log) — wydanie przerwane"; exit 1; }
rm -rf dist && timeout 580 npx expo export --platform web >/dev/null 2>&1
node scripts/build-strona.mjs dist ../strona | tail -1
S=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
(cd ../strona && python3 -m http.server 8766 >/dev/null 2>&1 & echo $! > $S/srv2.pid); sleep 2
if ! node $S/bin/start_ok.js http://localhost:8766/; then kill $(cat $S/srv2.pid); echo "BRAMKA: gra nie startuje — wydanie przerwane"; exit 1; fi
kill $(cat $S/srv2.pid) 2>/dev/null || true
# gra w jednym pliku (tryb awaryjny, działa z file:// i offline): części leniwe wklejone jako funkcje (scripts/paczka/README.md)
python3 ${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}/bin/herby_webp.py dist/assets  # herby jako WebP w data URI (strona ma własne .webp z build-strona)
node scripts/build-html.mjs dist ../index.html | tail -1
rm -rf dist
cd /home/user/Dziewiatka
git add -A gra-menedzer/src gra-menedzer/assets gra-menedzer/scripts strona index.html
git -c user.name="McPelle" -c user.email="McPelle@users.noreply.github.com" commit -qm "$1

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01GmL7GS7TS8eFAZMidCvEmR"
timeout 300 git -c push.negotiate=true push -q
cd ${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}/ghp
git rm -rq . && cp -r /home/user/Dziewiatka/strona/. . && git add -A
git -c user.name="McPelle" -c user.email="McPelle@users.noreply.github.com" commit -qm "Wydanie: $1

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01GmL7GS7TS8eFAZMidCvEmR"
timeout 300 git push -q origin gh-pages
grep -o '__WERSJA = "[^"]*"' /home/user/Dziewiatka/strona/index.html
