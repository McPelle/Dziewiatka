#!/usr/bin/env bash
# Pkt 47 (sesja 2): bramka polszczyzny szablonów — zrzut tekstów ze 120 dni gry + LanguageTool LOKALNIE (bez usług zewnętrznych).
# LanguageTool (LGPL): https://languagetool.org/download/ — rozpakuj i podaj katalog:  scripts/jezyk/bramka.sh <katalog LanguageTool-X.Y>
set -euo pipefail
LT="${1:?katalog LanguageTool}"; KAT="$(cd "$(dirname "$0")/../.." && pwd)"; TMP="$(mktemp -d)"
java -cp "$LT/languagetool-server.jar" org.languagetool.server.HTTPServer --port 8081 > "$TMP/lt.log" 2>&1 & PID=$!
trap 'kill $PID 2>/dev/null; rm -rf "$TMP"' EXIT
for i in $(seq 1 60); do curl -s -o /dev/null "http://localhost:8081/v2/languages" && break; sleep 1; done
cd "$KAT" && npx tsx scripts/jezyk/zrzutDialogow.ts "$TMP/dialogi.json" 120 47 && node scripts/jezyk/sprawdzDialogi.mjs "$TMP/dialogi.json" "" 8081
