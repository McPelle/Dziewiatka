# Luki danych — kluby hali i plaży (G61, sesja 3)

Stan generowany skryptem `scripts/luki-fp/tabela.ts` z danych gry. **P** — prawdziwe (dane ze źródła w plikach danych), **M** — modelowe (wygenerowane przez grę), **—** — brak (w grze pole neutralne albo model do zastąpienia).
Nic nie jest zmyślane: pozycje M i — to lista do uzupełnienia przy kolejnych łatkach (źródła i daty prób — w sekcji „Próby”).

## Futsal Ekstraklasa (16 drużyn)

| Klub | Nazwa | Miasto | Herb | Barwy | Hala / arena | Adres | Skład | Trener |
|---|---|---|---|---|---|---|---|---|
| AZS UŚ Katowice | P | P | P | M (z herbu) | P | P | P* | P* |
| BSF ABJ Bochnia | P | P | P | M (z herbu) | P | P | P* | P* |
| Constract Olsztyn | P | P | P | M (z herbu) | P | P | P* | P* |
| ENEA Red Dragons Pniewy | P | P | P | M (z herbu) | P | P | P* | P* |
| FC Reiter Toruń | P | P | P | M (z herbu) | P | P | P* | P* |
| Futsal Wiara Lecha | P | P | P | M (z herbu) | P | P | P* | P* |
| Futsal Świecie | P | P | P | M (z herbu) | P | P | P* | P* |
| GI Malepszy Leszno | P | P | P | M (z herbu) | P | P | P* | P* |
| Jagiellonia Białystok | P | P | P | M (z herbu) | P | P | P* | P* |
| Jaxan Śląsk Wrocław | P | P | P | M (z herbu) | P | P | P* | P* |
| KKF Motus Kazimierza Wielka | P | P | P | M (z herbu) | P | P | P* | P* |
| Legia Warszawa | P | P | P | M (z herbu) | P | P | P* | P* |
| Piast Gliwice | P | P | P | M (z herbu) | P | P | P* | P* |
| Rekord Bielsko-Biała | P | P | P | M (z herbu) | P | P | P* | P* |
| TEXOM EUROBUS PRZEMYŚL | P | P | P | M (z herbu) | — | — | P* | P* |
| We-Met Futsal Club Gmina Sierakowice | P | P | P | M (z herbu) | P | P | P* | P* |

## I liga futsalu (12 drużyn)

| Klub | Nazwa | Miasto | Herb | Barwy | Hala / arena | Adres | Skład | Trener |
|---|---|---|---|---|---|---|---|---|
| Rykoszet Pabianice | M | M | — | M | — | — | M | — |
| Parkiet Włocławek | M | M | — | M | — | — | M | — |
| Parkiet Wejherowo | M | M | — | M | — | — | M | — |
| Sprint Konin | M | M | — | M | — | — | M | — |
| Sprint Piła | M | M | — | M | — | — | M | — |
| Rykoszet Szczecinek | M | M | — | M | — | — | M | — |
| Odlot Koszalin | M | M | — | M | — | — | M | — |
| Iskra Hala Kalisz | M | M | — | M | — | — | M | — |
| Kometa Giżycko | M | M | — | M | — | — | M | — |
| Odlot Zambrów | M | M | — | M | — | — | M | — |
| Iskra Hala Płock | M | M | — | M | — | — | M | — |
| Bandy Ciechanów | M | M | — | M | — | — | M | — |

## Ekstraklasa piłki plażowej (10 drużyn)

| Klub | Nazwa | Miasto | Herb | Barwy | Hala / arena | Adres | Skład | Trener |
|---|---|---|---|---|---|---|---|---|
| KP Łódź | P | P | — | M | — | — | P* (część — kadra turnieju) | P* |
| BSC Termy Poddębice | P | P | — | M | — | — | M | — |
| Zgoda Chodecz BST | P | P | — | M | — | — | M | — |
| Hemako Sztutowo | P | P | — | M | — | — | M | — |
| BSC Laktoza Łyszkowice | P | P | — | M | — | — | M | — |
| MUKS Włókniarz Pabianice | P | P | — | M | — | — | M | — |
| Mewa Szczecin | M | M | — | M | — | — | M | — |
| Bryza Łódź | M | M | — | M | — | — | M | — |
| Przypływ Kołobrzeg | M | M | — | M | — | — | M | — |
| Mewa Gdynia | M | M | — | M | — | — | M | — |

## Kompletność pól (odsetek prawdziwych)

| Pole | Futsal (28 drużyn) | Plaża (10 drużyn) |
|---|---|---|
| Nazwa | 57% | 60% |
| Miasto | 57% | 60% |
| Herb | 57% | 0% |
| Barwy | 0% | 0% |
| Hala / arena | 54% | 0% |
| Adres | 54% | 0% |
| Skład | 57% | 10% |
| Trener | 57% | 10% |

P* — prawdziwe dane zapisane w plikach danych (src/data/kadryFutsalFE.ts), jeszcze niepodłączone do świata gry (w grze dziś skład z osób świata).

## Kadry reprezentacji (futsal, plaża)

| Pole | Stan |
|---|---|
| Herb federacji | P dla krajów z plikiem (data/reprezentacje-zagraniczne/herby.ts, G60 sesji 7); inne — neutralne pole |
| Strój kadry | — (mecze kadr hali i plaży nie mają sceny 3D ani widoku stroju) |
| Powołania futsal (prawdziwi zawodnicy) | — (jedyne źródło: Wikipedia pl i en, powołania na dwumecz z Irlandią Północną, XI 2026 — bez drugiego niezależnego źródła; PZPN 403) |
| Trener kadry futsalu | — (Błażej Korczyński wg Wikipedii pl i en — bez drugiego niezależnego źródła; PZPN 403) |
| Powołania plaża (prawdziwi zawodnicy) | P* częściowo — skład meczowy z oficjalnego serwisu BSWW (24.05.2026, EBSL El Puerto de Santa María): 12 nazwisk, imię tylko u bramkarza (F. Mańka), bez klubów — src/data/kadryPolskiFP.ts |
| Trener kadry plażowej | P* — Andrzej Szłapa (BSWW beachsoccer.com/teams/Poland i Wikipedia pl, zgodne) — src/data/kadryPolskiFP.ts |

**Razem:** 304 pól, z czego nie-prawdziwych (M lub —): **214**. Po każdej łatce podać, ile ubyło.

## Próby (źródła, data)

- 25.12.2026 — stan wyjściowy tabeli (bez nowych wyszukiwań; herby klubów sprawdza sesja 7 w G64).
- 25.12.2026 — lista uczestników Ekstraklasy piłki plażowej 2026: Wikipedia (pl, en — liczba drużyn 10, mistrz 2025 KP Łódź) NIE podaje składu sezonu 2026; komunikaty PZPN z listą — pzpn.pl odmawia (403), laczynaspilka.pl odmawia (403); wyszukiwarka bez innych źródeł. Zostaje 6 drużyn z kpzpn.pl (finały MP 2026), 4 modelowe.
- 25.12.2026 — I liga futsalu 2026/27 (grupy, drużyny): terminarze PZPN tylko jako PDF na pzpn.pl (403); serwisy z wyników wyszukiwania dotyczą piłki 11-osobowej. Drużyny I ligi modelowe.
- 25.12.2026 — kadry i trenerzy 16 drużyn Futsal Ekstraklasy z oficjalnego serwisu ligi (270 zawodników; strony oznaczone sezonem 2027/2028, wariantu 2026/27 brak w treści) — src/data/kadryFutsalFE.ts.
- 25.12.2026 — weryfikacja sezonu kadr Futsal Ekstraklasy na 4 drużynach (Piast, Jagiellonia, Legia, Rekord): strony klubów („Sezon 26/27”, „Sezon 2026/27”, „Kadra sezon 2026/2027”, komunikaty Rekordu XII 2026) i protokoły meczów ligi 29.08–03.10.2026 zgodne z kadrami — etykieta 2027/2028 błędna, kadry = 2026/27.
- 25.12.2026 — kadry Polski: futsal — Wikipedia pl i en (trener B. Korczyński, powołania XI 2026), brak drugiego niezależnego źródła (pzpn.pl 403; uefa.com bez sprawdzonego adresu) → luka; plaża — beachsoccer.com (trener A. Szłapa, skład meczu 24.05.2026 bez imion i klubów), Wikipedia pl zgodna co do trenera; skład z klubami w Wikipedii z 2023 (nieaktualny).
- 25.12.2026 — hale i adresy Futsal Ekstraklasy: FC Reiter Toruń — adres SP 28 z listy szkół Miasta Torunia (sp28.torun.pl 503); Jaxan Śląsk Wrocław — hala AWF potwierdzona meczami domowymi jesieni 2026 (strona /hala klubu z UPWr nieaktualna), adres ze strony AWF; TEXOM EUROBUS Przemyśl — strona drużyny w serwisie ligi podaje tylko adres kontaktowy klubu (Czarneckiego 7, nie jako hala), strony meczów domowych 05.09–28.11.2026 bez hali, mosir.przemysl.pl nieosiągalny (DNS) — luka.
- 25.12.2026 — I liga futsalu 2026/27 (druga próba): futsal-polska.pl 403, 90minut.pl 503 (dwa razy), wzpn.pl i slzpn.katowice.pl 403; Wikipedia — brak artykułu 2026/27, jest tylko sezon 2025/26 (spadek z FE: Dreman Opole Komprachcice, Widzew Łódź, Ruch Chorzów; awans: Wiara Lecha, KKF Motus, Jagiellonia); strony klubów w Wikipedii (Ruch, Widzew, Dreman, Team Lębork, Red Devils Chojnice, Futsal Team Brzeg) bez potwierdzenia grupy 2026/27 → drużyny I ligi zostają modelowe (bez dwóch zgodnych źródeł).
- 25.12.2026 — plaża: BSWW Euro Winners Cup 2026 — jedyny polski klub KP Łódź (trener J. Bistuła, 6 zgłoszonych zawodników) → src/data/kadryPlazaPE.ts; 4 brakujące drużyny Ekstraklasy 2026 i areny turniejów — kpzpn.pl bez wpisów o plaży, lodzkizpn.pl i pomorskizpn.pl nieosiągalne (DNS), PZPN 403 → luka.
- 25.12.2026 — punktacja plaży 3/2/1/0 w turniejach BSWW potwierdzona (beachsoccer.com, „Laws of the game”) — poza tabelą klubów.
