# Komplet meczowy i naszywki bez tła

Jeden skrypt dla całej gry: co każdy zawodnik ma na sobie w każdym meczu (2D i 3D).

## Silnik — `src/engine/kompletMeczowy/`
* `index.ts` — `kompletMeczowy(s, mecz, klubId, {zawodnicy, warunki, stroj, strojBr, nawierzchnia})` → naszywki meczu,
  `sliniak` (Betclic 1./2./3. Liga: TYLKO liga i baraże, wszystkie 6 kompletów; puchar/sparing/UEFA → brak, z powodem),
  nadruki, opaska kapitana, ubiór każdego zawodnika (generatorUbioru + nogi) i opis.
* `getry.ts` — getry zrolowane / do kolana / nad kolano (zrolowane = zwyczaj z DNA, ten sam co model 3D), taśma w kolorze
  getra (IFAB 4.2), ochraniacze (`ochraniacze.ts`), buty w 12 kolorach, korki FG/SG/AG/TF wg murawy i pogody.
* P20 — opaski na ochraniacze: `markaOpasek` (marka gry z rejestru `generatorKorkow/marki`, waga udziału, stała z DNA),
  `kolorOpaskiGetra` (Przepis 4: kolor części getra pod opaską/taśmą — góra pod kolanem, dół nad kostką), `uchybieniaPrzepisu4`
  (kontrola). Rysunek: `ui/ubior3d.ts` (GLSL) i port TSL `ui/three/renderer/portyPostaci.ts` — nadruk, rzep z tyłu, równe zwoje taśmy.
* `ochraniacze.ts` — ochraniacze goleni każdego zawodnika w każdym wieku: model (wsuwany, z opaską, z rękawem
  kompresyjnym, z rzepem, z osłoną kostki), rozmiar XXS–XL wg wzrostu, wysokość płytki w normie rozmiaru, kolor/nadruk,
  klasa (zawodowy/klubowy/tani/stary — niższe ligi i dzieci starsze, tańsze). Nawyk deterministyczny z (id, DNA).
  `kontrolaOchraniaczy.ts` — przedmeczowa kontrola sprzętu (sędzia/kierownik): ochraniacz wystaje spod opuszczonego
  getra, zapomniane ochraniacze (zawodnik idzie po zapasowe), stare/pęknięte, za duże u dzieci. Tylko smaczek, bez kar.
* Źródła ochraniaczy (tylko tutaj, nie w UI):
  * IFAB Laws of the Game 2025/26, Prawo 4.1 (obowiązkowe wyposażenie: koszulka, spodenki, getry, ochraniacze goleni,
    obuwie), 4.2 (ochraniacze z odpowiedniego materiału, zapewniające rozsądną ochronę i zakryte getrami; taśma/materiał
    na getrach w kolorze getra), 4.6 (sędzia sprawdza wyposażenie; zawodnik z brakującym elementem usuwany do uzupełnienia,
    wraca za zgodą sędziego w przerwie gry).
  * PZPN — Unifikacja rozgrywek dzieci i młodzieży (tabele kategorii Skrzat, Żak, Orlik, Młodzik, Trampkarz, Junior młodszy,
    Junior: „ochraniacze obowiązkowe” w każdej kategorii; ŚlZPN 2025, MZPN Kraków 2023/24); Przepisy gry PZPN (tłum. IFAB).
  * UEFA Equipment Regulations (2024) art. 42 — getry i taśma jednolitego koloru.
  * FA Laws of the Game 2026/27, Law 4 (wersja angielska, ta sama treść co IFAB).
  * Tabele rozmiarów producentów (adidas: XS 120–140, S 140–160, M 160–175, L 175–185, XL 185–195 cm wzrostu;
    Nike — tabele regionalne XS–XL wg wzrostu) — `NORMA_ROZMIARU` i `rozmiarDlaWzrostu`.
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
* `npx tsx scripts/lowca-bledow/test_lataka14.ts` — m.in. ochraniacze: każdy zawodnik (wiek 6–40, szczeble 1–10,
  pole i bramkarze) ma ochraniacze w normie rozmiaru, kontrola sprzętu bez źródeł w tekstach.
