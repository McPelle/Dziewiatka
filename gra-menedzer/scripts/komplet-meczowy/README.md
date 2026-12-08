# Komplet meczowy i naszywki bez tła

Jeden skrypt dla całej gry: co każdy zawodnik ma na sobie w każdym meczu (2D i 3D).

## Silnik — `src/engine/kompletMeczowy/`
* `index.ts` — `kompletMeczowy(s, mecz, klubId, {zawodnicy, warunki, stroj, strojBr, nawierzchnia})` → naszywki meczu,
  `sliniak` (Betclic 1./2./3. Liga: TYLKO liga i baraże, wszystkie 6 kompletów; puchar/sparing/UEFA → brak, z powodem),
  nadruki, opaska kapitana, ubiór każdego zawodnika (generatorUbioru + nogi) i opis.
* `getry.ts` — getry zrolowane / do kolana / nad kolano (zrolowane = zwyczaj z DNA, ten sam co model 3D), taśma w kolorze
  getra (IFAB 4.2), nagolenniki (mini/standard/z osłoną kostki), buty w 12 kolorach, korki FG/SG/AG/TF wg murawy i pogody.
* `nadruki.ts` — numery i nazwiska wg szczebla: Ekstraklasa–3. Liga obowiązkowo (PM PZPN 2025/26 art. 6), ligi ZPN coraz
  rzadziej (IX/140 § 11), deterministycznie z (klub, sezon). Rejestr id → nadruki dla scen 3D (`nadrukiZawodnika`).
* Ubiór (rękaw długi/termo, rękawiczki, komin tylko na ławce — zakaz na boisku od 2011) — `src/engine/generatorUbioru`.
* Kolory: `ui/strojeDane.dobierzStroje` (bramkarz ostrzejszy próg; sędzia — najpierw ostry próg jak u bramkarza).

## Naszywki bez tła — `scripts/naszywki-wektor/`
* `wektoryzuj.py [--zasoby]` — wektoryzacja znaku Betclic (białe litery z czerwonego pola) i naszywek 1./2./3. Ligi
  (color-to-alpha → kontury → ścieżki SVG) → `src/data/naszywkiWektor.ts`; `--zasoby` renderuje też `assets/ligi/{1,2,3}liga.png` bez tła.
* `kolory.py` → `src/data/kolorNaszywek.ts` (kolor dominujący każdego emblematu — obwódka haftu, gdy zlewa się z koszulką).
* `tlo_emblematow.py <pliki>` — usuwanie jednolitego tła wskazanych emblematów (flood-fill od krawędzi; tylko jawnie podane pliki).
* Rysowanie: `src/ui/naszywkiWektorowe.ts` (wariant koloru znaku wg kontrastu, `rysujZnakBezTla` — obwódka w kształcie znaku, nigdy prostokąt).

## Testy i podgląd
* `npx tsx scripts/komplet-meczowy/tester.ts [--szybko] [--sezony N] [--szczegoly]` — śliniak liga/puchar/awans-spadek,
  brak teł, ubiór −6…31 °C na trawie i sztucznej, nadruki wg szczebla, kolory (pole, bramkarz, sędzia).
* `node scripts/studio-grafiki/katalog.mjs <nazwa> --s komplet` — naszywki na szachownicy, śliniak 3D na 6 koszulkach,
  ten sam komplet w pucharze, warianty getrów 2D.
