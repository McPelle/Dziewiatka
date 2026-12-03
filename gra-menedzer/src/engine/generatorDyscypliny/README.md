# Generator Wydziału Gier i Dyscypliny

„Zielony stolik” ligi gracza: co kolejkę zamienia żywy stan gry (kartki, pauzy, walkowery, incydenty kibiców,
komunikaty innych modułów) w **komunikaty organów** z realną strukturą: numer komunikatu w sezonie
(„Komunikat nr 7/2026/2027”), data posiedzenia (z kalendarza szczebla), skład orzekający, uchwały numerowane
w roku („Uchwała nr 145/WD/2027”), sentencja, podstawa, pouczenie o odwołaniu.

## Pliki
- `przepisy.ts` — katalog przepisów z polem `zrodlo` i `pewne` (brak źródła = `pewne: false`, oznaczone „PRZYJĘTO”).
- `organy.ts` — organy wg szczebla (Komisja Ligi Ekstraklasy / Komisja Dyscyplinarna PZPN / Wydział Dyscypliny i Wydział Gier
  ZPN lub podokręgu / Komisja Odwoławcza), tabela **16 ZPN** (także województw, których jeszcze nie ma w grze),
  składy orzekające — osoby generowane, DNA z trwałego id (`dyscyplina:<organ>:<kadencja>:<nr>`), objęte `zapewnijDna`.
- `index.ts` — logika: `migawkaDyscypliny` (przed meczami), `tydzienDyscypliny` (po meczach), `zlozOdwolanie`,
  `tekstKomunikatu`, `trenerNaTrybunach`.
- `typy.ts` — stan `StanGry.dyscyplina` (tworzony leniwie; migracja `krok("dyscyplina")` w `ui/zapis.ts`).

## Co jest modelowane
- **Napomnienia** (cała liga gracza, także mecze AI — różnica migawki przed/po kolejce): 4./8. ŻK → 1 mecz, 12./16. → 2
  (RD PZPN art. 58 § 1). Odstępstwa ZPN (art. 58 § 1 zd. 2): Śl. ZPN klasy okręgowa/A(/B) — bez pauz, kary pieniężne.
  Taryfikatory pieniężne (Pomorski ZPN, Śl. ZPN Katowice, DZPN) — tylko w treści komunikatu (silnik meczu już pobiera opłaty za kartki).
- **Wykluczenia wg przewinienia**: druga żółta, DOGSO, poważny faul (2), gwałtowne (3–5), obelżywe słowa, plucie,
  znieważenie sędziego (≥5), naruszenie nietykalności sędziego (≥1 rok). Ciężkie kwalifikacje tylko dla klubu gracza i klubów
  generowanych; realne kluby — neutralne „wykluczenie z gry (czerwona kartka)”.
- **Trener gracza**: napomnienia przy linii (liczone jak zawodnika), wydalenie, zakaz ławki (`trenerNaTrybunach`).
- **Walkowery** (Wydział Gier): nieuprawniony zawodnik (+ kara pieniężna), niestawienie się (taryfa ZZPN lub orientacyjna,
  podwyższona przy recydywie; 3. raz — odjęcie 3 pkt klubowi generowanemu, `pewne: false`), wycofanie drużyny.
- **Protesty klubów AI** (obwiniony — tylko klub generowany): Wydział Gier → ewentualnie Komisja Odwoławcza; uwzględniony
  protest zmienia wynik w `liga.wyniki` → tabela.
- **Odwołania gracza** do Komisji Odwoławczej: 7 dni (do następnej kolejki), opłata wg szczebla, kara wykonywana w toku;
  utrzymana / złagodzona / uchylona (z uzasadnieniem).
- **Kibice**: formalne uchwały do kar z `bezpieczenstwo.ts` (kwoty z komunikatu meczu, bez dublowania), recydywa: 2. mecz
  z incydentami — zamknięta trybuna gospodarzy, 3. — mecz bez publiczności (`s.zakazTrybun`). Bez nazw realnych grup.

## Źródła
Zweryfikowane: RD PZPN (styczeń 2026) art. 58 § 1 i 60 § 1 — rejestr `scripts/zgodnosc/zrodla.ts`. Pozostałe z wyszukiwania
(fragmenty PDF pzpn.pl i stron ZPN — same PDF-y nieosiągalne z serwera): RD PZPN 2023/2025 (znieważenie sędziego ≥5 meczów,
nietykalność ≥1 rok, odwołanie 7 dni, kary zasadnicze dla osób prawnych), taryfikator Pomorskiego ZPN 2025/26 (uchw. 140/Z/2025),
Śl. ZPN (regulamin klasy A 2025/26, tabela opłat Podokręgu Katowice), ZZPN (kary za nieodbycie zawodów 2025/26), DZPN 2025/26.
Wartości bez potwierdzenia mają `pewne: false` — patrz `przepisy.ts`.

## Tester
`npx tsx scripts/dyscyplina/symulacja.ts [sezony=1] [szczeble=5,8] [komunikatow=2] [woj=wszystkie|pomorskie,...]`
