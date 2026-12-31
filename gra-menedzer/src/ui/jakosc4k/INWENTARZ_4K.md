# INWENTARZ 4K — każdy element graficzny gry

Wymóg gracza (22.12.2026): **wszystko w 4K, od A do Z, 1:1** — każdy element ma źródło 4096 px (albo wektor); profile niższe
(wysoki/średni 2048, słaby 1024) to wyłącznie automatyczne zmniejszenie dla słabszych telefonów. Najwyższy profil nazywa się **4K**.

**Elementy ze źródłem 4K: 9/50** (stan po łatce 2.1.18). Dane: `inwentarz.ts`; test: `scripts/jakosc4k/tester.ts`
(element ze statusem 4K musi mieć potwierdzenie w kodzie — `zrodlo4k()` / `ZRODLO_4K`).

| Grupa | Element | Plik | Źródło dziś (profil 4K) | Cel | Status | Łatka |
|---|---|---|---|---|---|---|
| Stroje | Koszulka, spodenki, numery i nazwiska na plecach, herb, sponsorzy — atlas meczu | `src/ui/jakosc4k/pamiecKarty.ts` | 4096×4096 (telefon 3072) | 4096 | ✅ 4K | 2.1.18 |
| Stroje | Rękawy (naszywki ligi/UEFA, sponsor rękawa, żałoba) — atlas meczu | `src/ui/jakosc4k/pamiecKarty.ts` | 4096×2048 (telefon 2048) | 4096 | ✅ 4K | 2.1.18 |
| Stroje | Strój na postaci: 360°, kreator, portret, karta | `src/ui/three/stroj3d.ts` | 4096×4096 (rękawy 4096×2048) | 4096 | ✅ 4K | 2.1.18 |
| Stroje | Opaska kapitana / klubowa / żałobna (bryła 3D) | `src/ui/three/wyglad3d2110.ts` | 4096×512 + wypukłości 4096×512 | 4096 | ✅ 4K | 2.1.18 |
| Stroje | Zdjęcie drużyny (tło i komplety) | `src/ui/zdjecie/scena3d.ts` | 4096 | 4096 | ✅ 4K | 2.1.18 |
| Stroje | Tkanina: splot dzianiny koszulki, spodenek, getrów (normal + ORM) | `src/ui/three/zasoby/tkaniny.ts` | kafel 256 ×32 powtórzeń (gęstość 8192 na UV) | 4096 | częściowo | 2.1.19 |
| Stroje | Fałdy tkaniny (mapa normalnych w ruchu) | `src/ui/three/zasoby/tkaniny.ts` | 128 | 4096 | do zrobienia | 2.1.19 |
| Stroje | Zabrudzenia, błoto, przemoczenie (maska) | `src/ui/three/zasoby/tkaninyDane.ts` | 256 | 4096 | do zrobienia | 2.1.19 |
| Stroje | Nadruk sponsora na piersi (folia) | `src/ui/three/zasoby/tkaniny.ts` | 512×128 | 4096 | do zrobienia | 2.1.19 |
| Stroje | Getry, skarpety, taśmy, frotki, bandaże (pierścienie) | `src/ui/three/opaski3d.ts` | kolor z projektu + rysunek proceduralny | 4096 | do zrobienia | 2.1.19 |
| Stroje | Buty (model GLB) | `src/ui/three/pilkarzModel.ts` | do zmierzenia (tekstury GLB) | 4096 | do zrobienia | 2.1.19 |
| Stroje | Rękawice bramkarza | `src/ui/three/pilkarzModel.ts` | do zmierzenia | 4096 | do zrobienia | 2.1.19 |
| Stroje | Kołnierze 3D | `src/ui/three/kolnierz3d.ts` | geometria + kolor projektu | 4096 | do zrobienia | 2.1.19 |
| Stroje | Bielizna, termo, lajkry (marka) | `src/ui/three/bielizna3d.ts` | 256 | 4096 | do zrobienia | 2.1.19 |
| Boisko | Piłka meczowa | `src/ui/three/pilkaTekstura.ts` | 4096×2048 | 4096 | ✅ 4K | 2.1.18 |
| Boisko | Murawa (pasy, linie, zużycie, śnieg) | `src/ui/three/stadion3d.ts` | 4096×2656 | 4096 | ✅ 4K | 2.1.18 |
| Boisko | Murawa PBR (szczegół źdźbeł, linie w shaderze) | `src/ui/three/zasoby/murawa.ts` | kafle z danych + linie wektorowo w shaderze | 4096 | częściowo | 2.1.19 (KTX2 4096) |
| Boisko | Bramki i siatki | `src/ui/three/siatkaReakcja.ts` | geometria | 4096 | do zrobienia | 2.1.20 |
| Boisko | Chorągiewki rożne i asystentów | `src/ui/three/Mecz3D.tsx` | 32 | 4096 | do zrobienia | 2.1.20 |
| Stadion | Banery i reklamy sponsorów, telebim (logo) | `src/ui/three/sponsorzyStadionu3d.ts` | dłuższy bok 4096 | 4096 | ✅ 4K | 2.1.18 |
| Stadion | Trybuny, krzesełka, dach, konstrukcja | `src/ui/three/stadion3d.ts` | kolor + małe kafle | 4096 | do zrobienia | 2.1.20 |
| Stadion | Oświetlenie, maszty, LED na bandach | `src/ui/three/detaleStadionu.ts` | 32–512 | 4096 | do zrobienia | 2.1.20 |
| Stadion | Tablica wyników / zegar | `src/ui/three/Mecz3D.tsx` | 256 | 4096 | do zrobienia | 2.1.20 |
| Stadion | Oprawy, flagi i transparenty kibiców | `src/ui/three/oprawaStadionu3d.ts` | 64–1024 | 4096 | do zrobienia | 2.1.20 |
| Ludzie | Kibice (tłum, instancje) | `src/ui/three/stadion3d.ts` | kolory instancji | 4096 | do zrobienia | 2.1.21 |
| Ludzie | Twarz: skóra, pory, oczy, zęby (nowy model — PLAN_POSTAC_4K.md, etap E2) | `src/ui/three/twarz3d.ts` | 1024 (portret), w meczu jedna skóra 1024 | 4096 | do zrobienia | 2.1.20 |
| Ludzie | Włosy i zarost (karty włosów, zarost warstwowy, brwi — etap E3) | `src/ui/three/wlosy/tekstura.ts` | atlas kart (do zmierzenia) | 4096 | do zrobienia | 2.1.21 |
| Ludzie | Ciało: skóra, mięśnie, proporcje z DNA (nowa siatka L0–L3 — etap E1/E2) | `src/ui/three/skoraJednolita.ts` | 1024 (jedna skóra), siatka ~12 tys. trójkątów | 4096 | do zrobienia | 2.1.19 |
| Ludzie | Dłonie (palce, paznokcie w L0 — etap E6) | `src/ui/three/pilkarzModel.ts` | wspólna skóra 1024 | 4096 | do zrobienia | 2.1.24 |
| Ludzie | Inne osoby: sędziowie, sztab, kibice (nowa postać, impostory tłumu — etap E6) | `src/ui/three/pilkarzModel.ts` | 1024 / tłum: atlas impostorów (do zmierzenia) | 4096 | do zrobienia | 2.1.24 |
| Ludzie | Sędziowie (napis roli, emblemat) | `src/ui/three/pilkarzModel.ts` | 96–256 | 4096 | do zrobienia | 2.1.21 |
| Ludzie | Sztab i odzież niemeczowa (herb, nazwa klubu) | `src/ui/three/pilkarzModel.ts` | 128 / 512×64 | 4096 | do zrobienia | 2.1.21 |
| Ludzie | Ubiór cywilny (tkaniny) | `src/ui/three/zasoby/tkaninyCywilne.ts` | kafle (do zmierzenia) | 4096 | do zrobienia | 2.1.21 |
| Herby i flagi | Herb 3D (kalka) | `src/ui/three/herb3d.ts` | 4096 | 4096 | ✅ 4K | 2.1.18 |
| Herby i flagi | Herb 3D — mapa normalnych | `src/ui/three/herb3d.ts` | 2048 | 4096 | częściowo | 2.1.19 |
| Herby i flagi | Flagi narodowe / proporczyki | `src/ui/three/Mecz3D.tsx` | do zmierzenia | 4096 | do zrobienia | 2.1.20 |
| Menu i kariera | Biuro trenera 3D (menu) | `src/ui/menu/BiuroTrenera3D.tsx` | 256–640 | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Teren menu 3D | `src/ui/menu/teren3d.ts` | 64–n | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Konferencja prasowa 3D | `src/ui/three/Konferencja3D.tsx` | 1024 | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Rozmowy 3D | `src/ui/three/Rozmowa3D.tsx` | 256–512 | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Prezentacja zawodnika 3D | `src/ui/three/Prezentacja3D.tsx` | 128 | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Szatnia 3D | `src/ui/three/Szatnia3D.tsx` | 64–128 | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Baza treningowa / ośrodek 3D | `src/ui/three/osrodek/scenaOsrodka.ts` | 64–512 | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Mini-miasto 3D | `src/ui/three/miniMiasto/scena3d.ts` | 1024 | 4096 | do zrobienia | 2.1.22 |
| Menu i kariera | Losowanie UEFA 3D | `src/ui/three/LosowanieUefa3D.tsx` | 128–1024 | 4096 | do zrobienia | 2.1.22 |
| Trofea | Trofea 3D (gablota) | `src/ui/three/Trofea3D.tsx` | 256 | 4096 | do zrobienia | 2.1.22 |
| Trofea | Ceremonia mistrzostwa 3D | `src/ui/three/CeremoniaMistrzostwa3D.tsx` | 512–1024 | 4096 | do zrobienia | 2.1.22 |
| TV i pogoda | Grafika TV (pasek wyniku, plansze) | `src/ui/three/Mecz3D.tsx` | 384–1024 | 4096 | do zrobienia | 2.1.20 |
| TV i pogoda | Niebo, pogoda, pora roku | `src/ui/three/pogodaSwiatlo/sezon3d.ts` | 128 | 4096 | do zrobienia | 2.1.20 |
| TV i pogoda | Otoczenie stadionu (OSM, teren, budynki) | `src/ui/three/otoczenieOsm3d.ts` | 128–256 | 4096 | do zrobienia | 2.1.20 |

„Do zmierzenia” — tekstura z pliku modelu (GLB) albo atlasu, której rozmiaru nie zmierzono jeszcze w grze; pomiar w łatce z kolumny „Łatka”.
