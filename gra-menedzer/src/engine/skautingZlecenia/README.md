# skautingZlecenia — zlecenia skautingowe (#1157 B, #1158)

Rozszerza istniejący skauting (`engine/skauting.ts`, `poprawkiGracza/siecSkautow.ts`), bez duplikatu.

- `gwiazdki.ts` — ocena 0,5–5 gwiazdek (co pół) obecnych umiejętności i potencjału, zawsze względem NASZEJ kadry
  (3★ = najsłabszy podstawowy na pozycji, 4★ = nasz najlepszy, 5★ = wyraźnie lepszy) i ligi; liczona TYLKO z przedziałów
  raportu (mgła wiedzy) → widełki gwiazdek, pewność 5–98%, rekomendacja w 5 stopniach
  („wyraźne wzmocnienie” / „wzmocnienie” / „poziom składu” / „rezerwa” / „nie dla nas”).
- `obserwacja.ts` — zlecenie obserwacji konkretnego zawodnika: wybór skauta (personel, sieć, etat, w ostateczności trener),
  czas wg zasięgu (województwo / Polska / zagranica), liczby meczów (pilnie = 1 mecz) i jakości skauta; raport =
  `sporzadzRaport` + dodatek `RaportSkauta.zl` (dopasowanie do naszej formacji i roli AUTO z generatorTaktyki, charakter
  z generatorRozmow/osobowosc, koszty: kwota/klauzula/wypożyczenie/pensja/agent/ekwiwalent, ryzyka: FIFA RSTP art. 19,
  okno, kadra, spoza UE, urazy, smaczki). Tydzień: cynki z niższych lig i zawyżone „raporty” agentów (fałszywe tropy).
- `filtry.ts` — kryteria zleceń wyszukiwania dopięte do `FiltrSkauta`: status (wolny, do wypożyczenia, do kwoty X,
  z klauzulą), konkretny kraj, minimalne dopasowanie do taktyki. `skauting.ts` woła je bez cyklu importów (haki).

Stan: `s.personel.obserwacje` (zlecenia), `s.raportySkauta[id].zl` (dodatek), krótka lista = `s.obserwowani`.
Tick: `generatorSztabu/zycieRozbudowa.dzienRozbudowy`. UI: `ui/Gwiazdki.tsx`, `ui/SkautPanel.tsx`, `ui/ProfilZawodnika.tsx`.
Tester: `npx tsx scripts/skauting-zlecenia/tester.ts [--ziarna 7,11] [--dni 90]`.
