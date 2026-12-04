# Akademia klubu — tester

Moduł gry: `src/engine/akademia/` (silnik) i `src/ui/Akademia.tsx` + `src/ui/akademia/` (ekran).

```bash
cd gra-menedzer
npx tsx scripts/akademia/tester.ts --sezony=3     # ok. 4–5 min; Ekstraklasa, III liga, klasa B
```

Tester (deterministyczne ziarno) zaczyna trzy kariery, wypisuje stan akademii (certyfikat PZPN, drużyny dziecięce,
finanse, legenda, efekt daty urodzenia, karty dwóch juniorów: wiek biologiczny, testy motoryczne, szkoła, rodzina,
ścieżka rozwoju, składniki rozwoju), podejmuje decyzje gracza (umowa szkoleniowa, pierwszy kontrakt, korekta RAE w klasie B),
symuluje sezony (`dalejDzien` → `nowySezon`) i po każdym wypisuje kronikę i księgę akademii.

Sprawdza: NaN w kasie/księdze, agentów bez zawodnika lub DNA, osoby bez DNA, niedokończone napisy („undefined”, „NaN”,
„[object”), determinizm karty juniora (dwa wywołania = ten sam wynik). Kod wyjścia 0 i „Błędy: 0” = OK.

## Co jest w module (skrót)

| Plik | Zawartość |
|---|---|
| `typy.ts` | `StanAkademii` (zapis: polityka, umowy, agenci, legenda, księga, kronika, puchary kadr) |
| `realia.ts` | poziomy certyfikacji PZPN (Grassroots / Elite brąz–srebro–złoto), wymagania, grupy Pucharu Deyny/Górskiego, składki, stypendia, urazy wzrostowe |
| `stan.ts` | leniwe tworzenie stanu, kronika, migracja starych zapisów |
| `zawodnik.ts` | kwartał urodzenia (RAE), wiek biologiczny (PHV), testy motoryczne (centyle wobec rocznika), szkoła (SMS, oceny, matura), rodzina, ścieżka rozwoju, karta wychowanka |
| `certyfikacja.ts` | drużyny dziecięce G–D, ocena wymagań, dotacja (stawka × drużyny, wkład własny 10%), wniosek i ocena roczna |
| `finanse.ts` | rozbicie pozycji „młodzież” budżetu klubu, składki rodziców, dotacja gminy, przepływy miesięczne |
| `umowy.ts` | umowa szkoleniowa, pierwszy kontrakt (≤3 lata do 18 r.ż.), rozmowa z rodzicami, agenci, odejścia (ekwiwalent PZPN / rekompensata FIFA) |
| `rozwoj.ts` | mnożnik rozwoju (certyfikat, legenda, SMS, szkoła, rodzice, dojazdy, urazy wzrostowe) + hak dla sztabu |
| `tydzien.ts` | rytm tygodnia: finanse, agenci, urazy, szkoła, rodzice, kadry wojewódzkie (Deyna/Górski), wizyty monitorujące, granty |
| `rok.ts` | przełom sezonu: mistrzostwa juniorów, odejścia, ocena certyfikatu, obóz, zdjęcie roczników, złoty rocznik, legenda, wizyty wychowanków |
