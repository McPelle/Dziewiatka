# Naszywki rozgrywek konfederacji spoza UEFA — źródła (#1162 D, 9.12.2026)

Moduł: `src/ui/naszywkiKonfederacji.ts` (rejestr `NASZYWKI_KONFEDERACJI`, `obrazNaszywkiKonfederacji(e)`, `obrazKonfederacji(klucz, rok, konf)`,
`naszywkaKlubowaKonfederacji(klucz)`). Pliki: `assets/naszywki/konf_*.png` (paleta 256 kolorów z alfą, dłuższy bok 512 px, razem ~240 KB).
Przygotowanie: `python3 -I scripts/naszywki/konfederacje_przygotuj.py <katalog_pobranych> assets/naszywki` (inkscape dla SVG).
Tester: `npx tsx scripts/naszywki/tester_konfederacje.ts` (pliki, katalog, edycje, hak obrazEmblematu, kluby).

Źródła trzymamy TYLKO tutaj i w komentarzach kodu — nigdy w UI.

## Zasady pobierania
- Tylko oficjalne strony konfederacji (pliki logo z ich własnych serwerów/CDN), uczciwy User-Agent `Dziewiatka-gra/1.0 (badania naszywek)`,
  odstępy 1,5–2 s, oceaniafootball.com — `Crawl-delay: 30` z robots.txt przestrzegany (zapytania do biblioteki mediów co 31 s).
- Wikimedia Commons (API) odpowiedziało **429** — nie obchodzono limitu, nie ponawiano w pętli. Znaki rozgrywek konfederacji i tak nie są na
  Commons na wolnej licencji (na en.wikipedia — „fair use”), więc źródłem są serwery konfederacji. Znaki są znakami towarowymi organizatorów;
  gra używa ich tak jak wcześniej logotypów PZPN/UEFA (#1161) — bez zmian w rysunku (tylko kadrowanie, skala, pole naszywki).
- Lockup sponsora tytularnego CAF („CAF | TotalEnergies”) odcięty — w naszywce jest sam sygnet rozgrywek (zasada gry: bez prawdziwych marek
  komercyjnych poza sponsorami rozgrywek PZPN). Plik Copa América 2024, Concacaf, AFC, OFC — bez sponsorów.

## Źródła (identyfikatory jak w `zrodla` rejestru)
| id | dokument / plik | co potwierdza |
|---|---|---|
| CM1 | CONMEBOL Libertadores 2026 — *Manual de Clubes*, wersja zaktualizowana VI 2026 (cdn.conmebol.com/wp-content/uploads/2025/12/CL-2026-Manual-de-Clubes-ESP-Jun.pdf), rozdz. 5.8.4 „Parches” (s. 225–226) i s. 53 (Recopa) | parche del torneo **na środku prawego rękawa**, pole wolne od reklam **7×7 cm**, łatę dostarcza CONMEBOL; *parche de Campeón vigente* (Libertadores i Sudamericana) **na piersi, centralnie**, zakaz w innych rozgrywkach bez zgody; *parche de cantidad de títulos* **na środku lewego rękawa**; zakaz innych łat (hołd, rocznica) bez zgody; kary: faza 1–3 i grupowa ≥5 000 USD (powtórka ≥8 000), 1/8–1/2 ≥8 000 (≥10 000), finał ≥15 000 USD; Recopa — mistrzowie obu pucharów z łatą mistrza na piersi. Rysunek łaty turnieju w manualu: czarne koło z białą obwódką i trofeum. |
| CM2 | conmebollibertadores.com — `gol-cdn.conmebol.com/sites/default/files/favicons/libertadores/favicon.svg` (wektor) | znak trofeum Libertadores → `konf_libertadores.png` (na czarnym kole z białą obwódką jak w CM1) |
| CM3 | conmebol.com — `cdn.conmebol.com/wp-content/uploads/2021/10/logo_conmebol_libertadores.png`; El Gráfico „Guía rápida: las claves del Reglamento de la CONMEBOL Libertadores 2026” | ten sam znak (kontrola zgodności); streszczenie: łata turnieju prawy rękaw, tytuły lewy, mistrz pierś |
| CM4 | conmebol.com (strona główna) — `cdn.conmebol.com/wp-content/uploads/2022/05/SUDAMERICANA-3.png`, `…/2023/11/CopaAmerica2024_PRINCIPAL_RGB_Full-color_FondoOscuron.png` | znak trofeum Sudamericany (`konf_sudamericana.png`, granatowe koło — układ jak Libertadores, wspólny rozdział o łatach Libertadores/Sudamericany w CM1), logo Copa América 2024 (`konf_copa_america_2024.png`) |
| CM5 | CONMEBOL Copa América 2024 — *Reglamento de marketing y medios* (cdn.conmebol.com/wp-content/uploads/2024/06/…_ESP.pdf), definicje i art. 14.9 | „Parche de campeón de la CONMEBOL Copa América” — tylko koszulka 1. i 2., tylko zwycięzca, zasady okresu noszenia; logo turnieju = łata edycji |
| CC1 | Concacaf Champions Cup 2026 — Reglamento (concacaf.com/media/mouphckx/26-ccc-regs-spa.pdf), art. 16.7 | oficjalne łaty rękawa dostarcza Concacaf — **prawy rękaw**; na lewym może być inna kampania Concacaf; obrońca tytułu — **złota łata „Champions” na środku przodu** |
| CC2 | concacaf.com (strona główna) — `images.concacaf.com/…/logos/champions-cup/CCC_Icon_Secondary_Color_RGB…svg`, `…/gold-cup/gold-cup-icon…svg`, `…/nations-league/NEW BRAND/CNLF-Icon-v2.png`, `…/concacaf-qualifiers/Concacaf_Qualifiers_Logo_RGB-01…svg` | znaki: Champions Cup, Gold Cup, Liga Narodów (nowa marka), Concacaf Qualifiers „Road to 2026” |
| CC3 | Concacaf W Champions Cup 2025/26 — Regulations (concacaf.com/media/iglc1eqf/25-26-cwcc-regs-eng.pdf), art. 16.2.2 i 16.7 | wyłączne pole **9×9 cm** na prawym rękawie tylko dla łaty rozgrywek; ten sam zapis 16.7 |
| CF1 | cafonline.com (strona główna) — `/media/rjmnzfps/logo-caf-champions-league-black-potrait.png`, `/media/pu3bhdfo/logo-confederation-cup-black-potrait.png`, `/media/oocp3uao/afcon2026_logo_land_color-black.png` (treść: PNA 2027 KE-TZ-UG) | sygnety Ligi Mistrzów CAF, Pucharu Konfederacji CAF, emblemat PNA 2027 |
| CF2 | CAF Champions League Regulations (cafonline.com/media/5lcnnvja/caf-cl-regulations.pdf) | stroje wg *CAF Kit Regulations*; „Sleeve Patch Areas”; w Superpucharze CAF rękawy dla partnerów CAF |
| CF3 | classicfootballshirts.co.uk — „2017-21 CAF Champions League player issue patch” (źródło wtórne) | łata LM CAF noszona na prawym rękawie, 104×80 mm |
| AF1 | AFC Equipment Regulations (Edition 2025, upd. 17.06) (assets.the-afc.com/downloads/miscellaneous-regulations/…2025…pdf), art. 8.1, 8.2, 12.7.2 | „AFC Event Badge” obowiązkowy; drużyny narodowe: **prawy rękaw — odznaka rozgrywek, lewy — inna oficjalna odznaka (kampania)**; obrońca — *AFC Champions Badge* na przodzie na wysokości piersi |
| AF2 | the-afc.com — `assets.the-afc.com/AFC_Competition_Logos/ACL_Elite/20252026/acle_horizontal_white_text.png`, `…/AFC_Asian_Cup/2027/AFC_AC2027_Logo_Rendered_Horizontal-1_DarkGreen…png`, `www.the-afc.com/img/competition-logos/horizontal-2/white/afc-asian-cup.svg` (treść: „ASIAN QUALIFIERS”) | znaki ACL Elite, Pucharu Azji 2027 (Arabia Saudyjska), marki AFC Asian Qualifiers (eliminacje MŚ i Pucharu Azji) |
| AF3 | relacja o strojach ACL Elite 2026/27 (źródło wtórne, wyszukiwarka) | „official AFC Champions League Elite tournament sleeve patch on the right arm” |
| OF1 | OFC Men's Champions League 2024 — Regulations (oceaniafootball.com/cms/wp-content/uploads/2024/02/MCL24-Regulations-EN.pdf), art. 25.13 | OFC może wymagać logo OFC/FIFA **na prawym rękawie, między szwem barku a łokciem**; tymczasowe łaty dostarcza OFC |
| OF2 | oceaniafootball.com — biblioteka mediów: `cms/wp-content/uploads/2026/01/OFC-Mens-Champions-League-1-03.png` | znak „OFC Men's Champions League” (biały napis → pole naszywki w morskim błękicie OFC) |

## Naszywki (plik → rozgrywki → klucz katalogu gry)
| plik | rozgrywki | w grze? | klucz katalogu (engine/naszywkiReprezentacji) | rok | źródła |
|---|---|---|---|---|---|
| konf_libertadores.png | CONMEBOL Libertadores | nie (dane gotowe) | — (`klub:conmebol:libertadores`) | każdy | CM1, CM2, CM3 |
| konf_sudamericana.png | CONMEBOL Sudamericana | nie | — (`klub:conmebol:sudamericana`) | każdy | CM1, CM4 |
| konf_copa_america_2024.png | Copa América 2024 | tak (świat reprezentacji) | `conmebol:copa` | tylko 2024 | CM4, CM5 |
| konf_concacaf_champions_cup.png | Concacaf Champions Cup | nie | — (`klub:concacaf:championsCup`) | każdy | CC1, CC2, CC3 |
| konf_gold_cup.png | Złoty Puchar CONCACAF | tak | `concacaf:gc` | każdy (znak marki) | CC1, CC2 |
| konf_concacaf_nations_league.png | Liga Narodów CONCACAF | tak | `concacaf:cnl` | każdy | CC1, CC2 |
| konf_concacaf_qualifiers_2026.png | Eliminacje MŚ 2026 — Concacaf Qualifiers | tak | `fifa:elMs` + konf CONCACAF | tylko cykl 2026 | CC1, CC2 |
| konf_caf_champions_league.png | Liga Mistrzów CAF | nie | — (`klub:caf:ligaMistrzow`) | każdy | CF1, CF2, CF3 |
| konf_caf_confederation_cup.png | Puchar Konfederacji CAF (dodatkowo) | nie | — (`klub:caf:pucharKonfederacji`) | każdy | CF1, CF2, CF3 |
| konf_afcon_2027.png | Puchar Narodów Afryki 2027 | tak | `caf:pna` | tylko 2027 | CF1, CF2 |
| konf_afc_champions_league_elite.png | AFC Champions League Elite | nie | — (`klub:afc:ligaMistrzowElite`) | każdy | AF1, AF2, AF3 |
| konf_afc_asian_cup_2027.png | Puchar Azji 2027 | tak | `afc:pa` | tylko 2027 | AF1, AF2 |
| konf_afc_asian_qualifiers.png | AFC Asian Qualifiers (el. MŚ i Pucharu Azji) | tak | `afc:elPa`, `fifa:elMs` + konf AFC | każdy | AF1, AF2 |
| konf_ofc_champions_league.png | OFC Men's Champions League | nie | — (`klub:ofc:ligaMistrzow`) | każdy | OF1, OF2 |

## Brak (nie dało się pobrać / nie ma pewnego oryginału) — obraz zostaje z generatora naszywek reprezentacji
- **Puchar Narodów Oceanii (OFC Nations Cup)** — brak pliku w bibliotece mediów oceaniafootball.com (zapytania „nations cup”, „champions league”, z Crawl-delay), Commons 429.
- **Eliminacje MŚ — strefa CONMEBOL** — w regulaminach CONMEBOL nie znaleziono osobnej łaty eliminacji; na koszulkach eliminacji obowiązuje porządek FIFA (część C #1162, `fifa:elMs`).
- **Eliminacje MŚ — strefy CAF i OFC; eliminacje PNA; eliminacje Złotego Pucharu** — brak osobnego oficjalnego znaku w materiałach konfederacji (CAF: logo edycji PNA bez wersji „Qualifiers”).
- **Łaty mistrza** (Libertadores *Campeón vigente*, Concacaf złota „Champions”, AFC Champions Badge, Copa América *Campeón*) i **łata liczby tytułów** CONMEBOL — opisane w regulaminach (CM1, CC1, AF1, CM5), ale plików nie publikuje się (dostarcza je organizator klubom); w manualu CONMEBOL są tylko schematyczne rysunki. `obrazNaszywkiKonfederacji` zwraca null dla wariantu obrońcy — rysunek generatora.
- **Edycje przyszłe** (Copa América 2028, PNA 2029, Puchar Azji 2031, Concacaf Qualifiers 2030) — loga nieogłoszone; generator edycji (część E #1162).
- **Rozgrywki klubowe konfederacji** — gra ich nie rozgrywa (brak w src/engine i src/data); dane gotowe w rejestrze (`wGrze: false`).
