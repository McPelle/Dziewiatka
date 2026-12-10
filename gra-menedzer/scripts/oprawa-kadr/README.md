# Oprawa TV meczów kadr (skórki turniejów reprezentacji)

Kod gry: `src/ui/transmisja/kadry/`
- `skorki.ts` — rodziny skórek (`RodzinaKadr`: ms26, ms, baraz, elmsUefa, elmsKonf, euro, eleuro, ln, lnf, pna, elpna, copa, pa, elpa,
  gold, elgold, cnl, ofc, towUefa, towPolska, tow, u21, mlodziezUefa, mlodziezFifa, olimp, regionalny, finalissima), rozpoznanie
  z klucza oprawy (`rodzinaKadr`), barwy gospodarza turnieju, odmiany lig CNL, złoty akcent finałów. Każda cecha ma znacznik
  pewności (P — potwierdzone, Z — zgodne z konwencją, DP — do potwierdzenia) — tylko w kodzie, nigdy w UI.
- `dane.ts` — dane meczu kadr: kod FIFA, flaga, barwy, komplety strojów (kontrast gospodarz–gość), plansze składu, hymny
  (kolejność protokołu: goście, potem gospodarze), zapowiedź, seria karnych, występy/gole w kadrze.
- `KadryTV.tsx` — komponenty: belka wyniku (zegar MM:SS, doliczony „+N MIN”, dogrywka, karne), sekwencja przedmeczowa (otwarcie,
  zapowiedź, hymny, składy pół/pełny ekran z (BR)/(K) albo „C” w kółku, rezerwowi, sędziowie), nakładka zdarzeń (gol po powtórce,
  kartka, zmiana z „ZOSTAŁO: N”, VAR, doliczony, tablica sędziego technicznego, stinger powtórki), statystyki przerwy i końca.
  Znak realizatora — wygenerowany (żadnych prawdziwych nadawców).

Haki (jedna linia w każdym, gałąź `czyKadry(o)`): `ui/realizm/OprawaTV.tsx` (BelkaRozgrywek, PlanszaWynikuTV, PrzerywnikPowtorki),
`ui/realizm/oprawaTV/WarstwaOprawyTV.tsx`, `ui/realizm/oprawaTV/SekwencjaPrzedmeczowaTV.tsx`.

## Narzędzia
- `scenariusze.ts` — 29 scenariuszy (każda z 27 rodzin, także el. Pucharu Azji i el. Złotego Pucharu, + warianty gospodarzy), budowane wspólnym `scripts/oprawa-tv/scenariusze.ts`
  (mecz jak „Obejrzyj” w świecie reprezentacji: prawdziwe kadry, selekcjonerzy, stroje, flagi).
- `tester.ts` — `npx tsx scripts/oprawa-kadr/tester.ts [id…] [--szczegoly]`; kod wyjścia 1 przy błędach. Wypisuje tabelę i listę cech DP.
- `podglad.tsx` + `buduj.mjs` — arkusz wszystkich grafik meczu (esbuild + react-native-web, bez builda gry):
  `node scripts/oprawa-kadr/buduj.mjs KAT`, potem wspólne `node scripts/oprawa-tv/zrzuty.mjs --url file://KAT/podglad.html --wyjscie ZRZUTY`
  (pion 390×844 i poziom 844×390, DPR 2) i `python3 -I scripts/oprawa-tv/arkusz.py ZRZUTY` (zestawienie).
  Adres arkusza: `podglad.html#<id>[:poziomo]`.

- `mecz3d.mjs` — prawdziwy mecz kadr w 3D na szybkim buildzie (`bash scripts/studio-grafiki/szybki.sh KAT`): Szybki mecz →
  Reprezentacje → Polska – gość → Graj mecz; seria zrzutów sekwencji przedmeczowej i meczu (pion i poziom, profil iPhone ze studia meczu):
  `node scripts/oprawa-kadr/mecz3d.mjs --strona KAT --wyjscie ZRZUTY [--gosc Japonia]`.

Wszystkie polecenia ciężkie — przez kolejkę `flock $S/ciezkie.lock -c '…'`.
