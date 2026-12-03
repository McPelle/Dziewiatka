# Generator pucharów 2026/27

Wszystkie rozgrywki pucharowe w Polsce w jednym, deterministycznym (z ziarna kariery) modelu sezonu:

**podokręgi / strefy / delegatury → 16 × Puchar Polski na szczeblu ZPN → STS Puchar Polski (PZPN) → STS Superpuchar Polski**
(+ Superpuchar Dolnego Śląska — jedyny regionalny Superpuchar znaleziony w źródłach).

Droga klubu gracza dalej jest rozgrywana przez silnik gry (`engine/puchar.ts`, mecze jak ligowe — szybka symulacja albo na żywo/3D);
generator ustala mu skład i rundę wejścia wg regulaminu, terminy rund (realne daty) i losowanie, a resztę kraju symuluje sam.
Ligi spoza świata gry (inne województwa) są brane z danych ścieżek (`data/sciezki.ts`) — tylko nazwy, poziomy i podokręgi.

## API (dla innych generatorów)

```ts
import { zdobywcaPP, finalistaPP } from "../generatorPucharow"; // lub "./generatorPucharow/kraj"
zdobywcaPP(s, sezon)   // Druzyna | undefined — zdobywca STS Pucharu Polski sezonu (2025 → Górnik Zabrze; 2026+ — z gry/symulacji)
finalistaPP(s, sezon)  // Druzyna | undefined — finalista (2025 → Raków Częstochowa)
```

`Druzyna` ma `nazwa`, `id` (gdy klub jest w `s.kluby`), `poziom`, `klasa` (`E`/`1L`/`2L`/`III`…). **Miejsce w pucharach UEFA
dla zdobywcy wylicza generator pucharów europejskich** (`engine/generatorPucharowEuropejskich`) — tu tylko kto wygrał.
Po finale (2 maja) zwycięzca jest też w `s.pucharyKraju[rokJesieni].sts` i — gdy klub gracza nie grał na szczeblu
centralnym — w `s.puchar.zdobywcaGlowny` (z tego korzysta `sezon.ts`: Superpuchar i `kwalifikacjaEuropejska`).

Pozostałe: `sezonPucharow(s, sezon)` (cały sezon kraju z nakładką kariery), `zapisKraju(s)`, `uczestnicyStsPP(s, sezon)`,
`oknaSts(sezon)`, `dataSuperpucharu(sezon)`, `finalZpn(kod, sezon)`, `wszystkieZrodla()`.

## Pliki

| plik | co | ładowanie |
|---|---|---|
| `zrodla.ts` | wszystkie źródła (URL + opis + pewność): regulamin PZPN VI/79, terminarz, wyniki I rundy 2026/27, Superpuchar, TV, regulaminy 16 ZPN | statyczne |
| `terminy.ts` | okna rund STS PP (terminarz PZPN), finały PP ZPN, środy etapu I/II bez okien FIFA, kolejki ↔ daty | statyczne |
| `typy.ts` | `Druzyna`, `MeczPuch`, `RundaPuch`, `Rozgrywki`, `SezonPucharow` | — |
| `model.ts` | drużyny województwa (świat gry + ścieżki), niezrzeszeni, zgłoszenia, gospodarz, model meczu (Poisson, dogrywka, karne, walkowery, frekwencja); strzelcy z symulacji ze składami (`goleZeSkladu`: jedenastka + 3 zmiennicy od 60', wykonawca karnych, samobóje; osobny strumień losowy — wynik niezależny od zmian kadr) | statyczne |
| `wojewodzki.ts` | PP ZPN: warstwy klas, podokręgi z kwotami, etap wojewódzki, dogrywki wg regulaminu, finał (teren neutralny DOL/MAZ/WLKP) | statyczne |
| `centralny.ts` | STS PP: skład 70 drużyn, schemat rundy wstępnej, koszyki I rundy, 5 klubów UEFA od 1/16, finał PGE Narodowy, transmisje | statyczne |
| `kraj.ts` | sezon kraju, nakładka kariery, Superpuchar, zapis zwycięzców (`s.pucharyKraju`), API | statyczne |
| `silnik.ts` | most z `engine/puchar.ts`: runda wejścia, kluby-goście (z DNA), losowanie wg regulaminu, zwycięzcy podokręgów, harmonogram rund | statyczne |
| `kadry.ts` | kadry wszystkich drużyn w pucharach (klub świata gry → jego zawodnicy, w III lidze i niżej tylko osoby generowane; prawdziwy roster `ROSTERY_PELNE` WYŁĄCZNIE dla Ekstraklasy, 1. i 2. ligi; inaczej 18 osób z DNA, regionalne nazwiska, rotacja ¼ kadry na sezon), `dostawcaKadr` — rejestr występów jednych rozgrywek (regulamin pkt 3: drużyny jednego klubu), król strzelców | statyczne (liczone na żądanie) |
| `losowanie.ts` | `losujPary` (schemat, koszyk I/II, jeden koszyk, gospodarz niższa klasa, wolny los) — wspólne dla symulacji kraju i silnika gry; `losujRundeSilnika` — CAŁA runda losowana przez silnik w chwili losowania (`s.puchar.losowanie`) | statyczne |
| `stadionFinalu.ts` | obiekt neutralny meczu dla 3D: PGE Narodowy (pseudo-klub, kształt w `data/ksztaltyStadionow.ts`) albo stadion zastępczy przy przeniesieniu | lekki (Mecz3D) |
| `oprawa.ts` | oprawa meczu: godzina (TV wieczorem pod światłami / bez świateł przed zmrokiem), przeniesienie na większy obiekt z licencją (pkt 13.5–13.6), nadkomplet; `oprawaMeczuGracza` → MeczNaZywo/transmisja/3D | statyczne |
| `smaczki.ts` | Kopciuszek, niespodzianki, pogromcy faworytów, rekordy frekwencji (`s.pucharyRekordy`), premie rund, pary losowania na żywo | statyczne |
| `dzien.ts` | krok dzienny (`engine/dzien.ts`): wiadomości (rundy, niespodzianki, finały), zapis zdobywców | statyczne |
| `archiwum.ts` | finały PP od 1926, Superpuchar od 1983 (encyklopedia), zdobywcy PP ZPN 2021–2025 (archiwum 90minut) + sezony z gry | **tylko `import()`** |
| `index.ts` | lekkie API (bez archiwum) | — |

UI: `src/ui/PucharyKraju.tsx` (leniwy kawałek, otwierany z ekranu Puchar — „Puchary w całej Polsce”): nasza droga + statystyki
pucharowe zawodników, drabinka STS PP, 16 × PP ZPN (podokręgi do wyboru), Superpuchary, terminarz, archiwum, regulaminy z cytatem
(bez źródeł i adresów w UI — źródła tylko w `zrodla.ts`), nagrody. Logo: `LogoLigi` (oryginalne znaki PP, Superpucharu, ZPN i WPP WMZPN — te same co w lidze).

Koszt: cała symulacja kraju ~0,3–0,4 s przy pierwszym wywołaniu (pamięć podręczna); w grze tylko w dni rozstrzygnięć.

## STS Puchar Polski 2026/27 (uchwała PZPN VI/79)

- 70 drużyn: 16 zdobywców PP ZPN 2025/26 + po 18 z Ekstraklasy, 1. i 2. ligi **sezonu 2025/26** (beniaminek 2. ligi nie gra —
  klub gracza dostaje wiadomość „bez prawa startu”; drużyny rezerw są dopuszczone, pkt 3).
- Runda wstępna (4–6.08.2026): 2. liga + 15.–18. 1. ligi, schemat par 15**–18*, 16**–17*, 17**–16*, 18**–15*, 1*–14* … 7*–8*.
- I runda (1–3.09): 11 zwycięzców + 16 zdobywców ZPN + 1. liga 1.–14. + Ekstraklasa bez 5 klubów UEFA (27 meczów);
  koszyki — zdobywcy ZPN (koszyk I) losują rywali z koszyka II i zawsze są gospodarzami.
- 1/16 (27–29.10): 27 + Lech, Górnik, Jagiellonia, Raków, GKS Katowice; 1/8 1–3.12.2026; 1/4 2–4.03; 1/2 6–8.04.2027;
  **finał 2.05.2027, PGE Narodowy** (gospodarz formalny — zwycięzca pierwszej pary półfinałowej).
- Gospodarz — drużyna niższej klasy (bieżący sezon), równe — pierwsza wylosowana. Remis — dogrywka 2×15, karne. 5 zmian (+1 w dogrywce).
- Kartki: 2. żółta — 1 mecz, 4. — 2, każda kolejna parzysta — 2; żółte zerowane po ćwierćfinale; żółte z etapu ZPN anulowane,
  kary za czerwone przechodzą. Wycofanie — zakaz na 2 edycje.
- Nagrody PZPN (netto): I runda 15 tys., 1/16 45 tys., 1/8 90 tys., 1/4 190 tys., 1/2 380 tys., finalista 1 mln, zdobywca 5 mln zł
  (+ puchar i 40 medali); zdobywca PP ZPN 50 tys., finalista PP ZPN 25 tys. Wypłaty dla klubu gracza — istniejący `nagrody.ts`
  (generator niczego nie dopłaca → brak dryfu ekonomii).
- Transmisje: źródło — TVP + PZPN+ (`zrodla.ts`), w grze wymyślone: „Kanał Stadion” (TV) i „Związkowa platforma wideo”;
  runda wstępna — streamy klubowe; I runda i 1/16 — 9 meczów w TV; od 1/8 wszystkie.

## 16 × Puchar Polski na szczeblu ZPN (model 2026/27)

| ZPN | rozgrywki | etap I | etap wojewódzki | remis | finał | źródło |
|---|---|---|---|---|---|---|
| Dolnośląski | JAXAN Dolnośląski PP | strefy (4): NZ, C, B, A, okręgowa | IV + III liga → półfinały, finał | zawsze karne | 26.05, teren neutralny | dzpn.pl (finał 2025/26, Superpuchar DŚ) |
| Kujawsko-Pomorski | PP K-PZPN | rundy podokręgowe: B, A, okręgowa | + IV, III liga, 1/8 → finał | etap I karne, etap woj. dogrywka + karne | 9.06 | kpzpn.pl/wp-content/uploads/2026/06/Rozgrywki-o-Puchar-Polski.pdf |
| Lubelski | PP Lubelskiego ZPN | 10 powiatów LZPN + 3 Oddziały: NZ/B/A/okręgowa, + IV, + III liga | półfinał, finał | karne; dogrywka od finałów stref | 2.06 | lzpn.pl … REGULAMIN-ROZGRYWEK-O-PUCHAR-POLSKI-2026-2027.pdf |
| Lubuski | STS PP Lubuskiego ZPN | runda wstępna i I: NZ, B, A | + okręgowa, IV, III; 1/8 → finał | etap I karne, etap woj. dogrywka + karne | 26.05 | lubuskizpn.pl … Regulamin-Pucharu-Polski-LZPN-Edycja-2026-27.pdf |
| Łódzki | PP ŁZPN | okręgi Łódź, Piotrków, Sieradz, Skierniewice (NZ/B, A, okręgowa) | IV + III; 1/4 → finał | karne, finał z dogrywką | 2.06 | storage.sbmsvc.com/lodzki-zpn/… RR_ŁZPN_2627 |
| Małopolski | Superscore Małopolski PP | 7 podokręgów: NZ/B, A, okręgowa, V liga | + IV, III; 1/8 → finał | karne, finał z dogrywką | 2.06 | mzpnkrakow.pl Reg_PP_2024_25.pdf (regulamin 2026/27 nieodnaleziony — przyjęto ostatni dostępny) |
| Mazowiecki | DONGFENG Mazowiecki PP | Okręgowy PP: Warszawa + delegatury (Ciechanów-Ostrołęka, Płock, Radom, Siedlce); IV liga od V rundy | III liga + 5 zwycięzców; 1/8 → finał | zawsze karne | 2.06, neutralny | mzpn.pl Regulamin-Rozgrywek (aneks 12.08.2026) |
| Opolski | PP OZPN | etap terytorialny (4): B, A | III, IV, okręgowa od 1/32 → finał | etap I karne, etap woj. dogrywka + karne | 2.06 | pilkaopolska.pl (uchw. 73/NK/2025) |
| Podkarpacki | Wojewódzki PP Podkarpackiego ZPN | podokręgi Jarosław, Krosno, Rzeszów-Dębica, Stalowa Wola | IV + III; półfinał, finał | etap I karne, potem dogrywka | 2.06 | podkarpackizpn.pl Regulamin-Rozgrywek 2026-2027 s. 79–81 |
| Podlaski | Wojewódzki PP Podlaskiego ZPN | rundy wstępne (jedna drabinka): NZ/B, A, okręgowa | + IV, III; 1/8 → finał | dogrywka + karne | 26.05 | podlaskizpn.org Regulamin PP 2026-2027 |
| Pomorski | PP Pomorskiego ZPN | etap terytorialny: NZ/B, A, okręgowa + V | + IV, + III; 1/8 → finał | dogrywka + karne | 2.06 | storage.sbmsvc.com/pomorski-zpn/… Regulamin PP |
| Śląski | Poltent PP Śl. ZPN | 12 podokręgów: NZ/C, B, A, okręgowa, V liga | + IV, III; I runda etapu woj., 1/4 → finał | zawsze karne | 2.06 | slzpn.pl REGULAMIN-Puchar-Polski-2026_2027.pdf (uchw. 46/26/Z) |
| Świętokrzyski | PP ŚZPN | rundy I–IV (drabinka wojewódzka) | 1/8 → finał | karne, finał z dogrywką | 2.06 | szpnkielce.pl Regulamin PP ŚZPN 2026-2027 (skan, OCR) |
| Warmińsko-Mazurski | Wojewódzki PP WMZPN | grupy terytorialne: NZ, B, A, okręgowa, IV | + III; 1/16 → finał | karne, od 1/8 dogrywka | 2.06 | wmzpn.pl/?p=36841 (pełnego PDF 2026/27 nie znaleziono) |
| Wielkopolski | PP WZPN | 5 stref (poznańska, kaliska, konińska, leszczyńska, pilska): NZ/C/B, A, okręgowa, V liga | + IV, III od 1/16 → finał | karne, finał z dogrywką | 9.06, neutralny | wielkopolskizpn.pl regulamin PP 2026/27 |
| Zachodniopomorski | PP ZZPN | rundy terytorialne: B, A, okręgowa | + IV, III; 1/8 → finał | karne, finał z dogrywką | 2.06 | zzpn.pl REGULAMIN_ROZGRYWEK_O_PUCHAR_POLSKI_2026__2027_v1.pdf |

Pełne adresy: `zrodla.ts` (`ZRODLA_PP_ZPN`) i `engine/ppZpn.ts` (`PP_ZPN[kod].zrodlo` — cytaty paragrafów).
Klasy obowiązkowe/dobrowolne (zgłoszenia), drużyny niezrzeszone, liczba zmian i kwoty podokręgów — `engine/ppZpn.ts`.
Finały PP ZPN przesunięte na środę; finały w terminach finałów 2025/26 danego ZPN.

## Superpuchar

- **STS Superpuchar Polski**: 16.07.2026 Lech Poznań 3:1 Górnik Zabrze (prawdziwy wynik); kolejne — mecz rozgrywa silnik gry
  (`sezon.ts`: mistrz vs zdobywca PP, przy dublecie finalista, remis → od razu karne, stadion mistrza; bez premii PZPN — patera).
  Z udziałem klubu gracza — **na żywo** w swoim terminie (`engine/superpucharNaZywo.ts`: `s.superpucharMecz`, przycisk
  `ui/PrzyciskSuperpucharu.tsx` w PanelOkresu/PanelDnia, MeczNaZywo bez dogrywki; po terminie — rozstrzyga silnik).
- **Superpuchar Dolnego Śląska**: 25.07.2026 Barycz Sułów (mistrz IV ligi) — zdobywca DPP; kolejne — symulacja (koniec lipca).
- Inne ZPN: regionalnego Superpucharu nie znaleziono — ponowny przegląd 03.12.2026 dla 15 ZPN (`zrodla.ts` →
  `SUPERPUCHARY_SPRAWDZONE`: wyszukiwarki stron związków, wyszukiwarka internetowa, `scripts/audyt-wojewodztw/sprawdzone.ts`).
  Fałszywe tropy: „Dwa superpuchary…” na slzpn.pl to futsal; „Superpuchar Podlaskiej Ligi Piłkarskiej” — liga amatorska, nie ZPN.
  malopolskizpn.pl (Cloudflare) i lodzkizpn.pl (pusta odpowiedź) — sprawdzone pośrednio. Gra go nie wymyśla.

## Integracja z grą

- `engine/puchar.ts`: `startCentralny` → `rundaWejscia` (skład wg regulaminu; 99 = brak prawa startu), `kandydaciCentralni`
  (uczestnicy z gośćmi: zdobywcy ZPN i drużyny spoza świata gry z kadrą i DNA, sprzątani w kolejnym sezonie), `ulozPary`
  (schemat rundy wstępnej, koszyki I rundy), gospodarz wg schematu/koszyka, `harmonogramWgDat` (rundy w tygodniach realnych
  terminów; omija tydzień meczu europejskiego klubu gracza), `awansZInnychOkregow` (zwycięzcy innych podokręgów), nazwa
  „I runda STS Pucharu Polski” (dawniej 1/32), statystyki pucharowe zawodników (`p.statystyki`: mecze, gole, kartki).
- `engine/dzien.ts`: `pucharyKrajuDzien(s, data)` — raz dziennie (tanio; ciężko tylko w dniu rozstrzygnięcia).
- `ui/PucharEkran.tsx`: przycisk „Puchary w całej Polsce” → leniwy `ui/PucharyKraju.tsx`.
- Mecz gracza na żywo: `meczPucharuGracza(s).oprawa` (generator włączony) → `MeczNaZywo`: godzina i światła (`warunki`),
  frekwencja (komplet / przeniesiony obiekt), komentarz startowy (stacja, premia za rundę, oświetlenie, stadion), logo PP i stacja
  w nagłówku, `startTransmisji(..., { stacja })` → `generatorTransmisji/media.ts ekipaMeczu` (wymuszona stacja rundy: STS PP
  wstępna — stream klubowy; I runda / 1/16 — „Kanał Stadion” albo „Związkowa platforma wideo”; od 1/8 — TV; finał ZPN — pasmo
  regionalne). `m.puchar.transmisja/obiekt` idą z `MeczLive` do Mecz3D bez zmian w `ui/three`. Naszywki (`generatorNaszywek`
  → `rozgrywkiMeczu`: pucharPolski / pucharZPN / ćwierćfinał+) i komplet sędziów (`zKompletemSedziow`, puchar „polski”/„woj”)
  rozpoznają rundę po nazwie „STS Puchar Polski — <runda>”.
- Smaczki w wiadomościach (`dzien.ts`): strzelcy finału i niespodzianki, król strzelców edycji, seria niespodzianek (≥ 3),
  Kopciuszek rundy, pogromcy faworytów, rekordy frekwencji gospodarzy z III ligi i niżej, przeniesione mecze, mecze w dzień.
- UI (`PucharyKraju`): mecz po dotknięciu → strzelcy; godzina/💡/komplet; premia PZPN przy rundzie; Kopciuszek i niespodzianki;
  pogromcy; król strzelców; 🎱 losowanie na żywo następnej rundy (pary odsłaniane co 0,65 s; para klubu gracza z silnika
  `p.najblizszy`, inaczej „rywal z koszyka w tygodniu meczu”); archiwum: rekordy frekwencji.
- Losowanie: silnik gry losuje CAŁĄ rundę (koszyki wg regulaminu) w chwili losowania na żywo (`losowanieNaZywo`) albo w dniu
  meczu; z niej para klubu gracza i pozostałe mecze rundy silnika.
- Kadry i osoby: zawodnicy kadr generowanych mają DNA i dają się utrwalić w świecie gry (`silnik.ts zawodnikZKadry`,
  `klubDlaDruzyny`) — profil, skauting, transfer (strzelcy i król strzelców w UI są klikalni).
- Belka stacji w 3D: `generatorTransmisji/media.ts grafikaStacji` → nakładka na obraz 3D w MeczNaZywo.
- Finał STS PP: Mecz3D buduje PGE Narodowy (`stadionFinalu.ts`); po finale (i po Superpucharze) — „🏆 Ceremonia wręczenia
  trofeum (3D)” (`ui/CeremoniaPucharu3D.tsx`, leniwie przez `ui/leniwe/ceremonia.tsx`): podest, 40 medali dla finalisty i
  zdobywcy (pkt 14), kapitan wznosi puchar, konfetti, fajerwerki; pozy po nazwach (studio ruchu podmienia klipy).
- Pucharowy Kopciuszek (`smaczki.ts pucharowyKopciuszek`): drużyna III ligi i niżej, która zaszła najdalej — karta w drabince
  i wiadomości od 1/8; premie i 40 medali w wiadomości o finale.
- Stare zapisy: brak `s.pucharyKraju` / `pucharyKursor` — liczone od nowa (bez zalewu zaległych wiadomości).

## Tester

```
npx tsx scripts/puchary/tester.ts             # 3 ścieżki × 2 sezony
npx tsx scripts/puchary/tester.ts --kariera   # + po 1 sezonie kariery (1. liga i V liga) — silnik gry
npx tsx scripts/puchary/tester.ts --pokaz     # wypisz drabinki i wiadomości
```

Sprawdza: 16/16 PP ZPN ze zdobywcą (finał maj–czerwiec, środy, bez okien FIFA, każda drużyna raz w rundzie), 16 zdobywców
→ I runda STS PP kolejnego sezonu (zawsze u siebie), rundy 11/27/16/8/4/2/1 i 70 drużyn, okna wt–czw z terminarza PZPN,
finał 2 maja na PGE Narodowym, brak kolizji z dniami kolejek Ekstraklasy/1./2. ligi, Superpuchar, determinizm, API
`zdobywcaPP`/`finalistaPP`, źródła z URL; strzelcy = gole w każdym meczu (minuty w czasie gry), kadry z DNA, oprawa (godzina
każdego meczu, światła tylko u gospodarzy z oświetleniem, przeniesienia bez dubli obiektu), premie rund, Kopciuszek ≥ III liga,
pary losowania, przegląd Superpucharów 16/16 ZPN, godziny (listopad bez świateł, TV pod światłami, finał 16:00); w karierze —
zapis 16 zdobywców i zdobywcy STS PP, wiadomości, oprawa meczów gracza (`meczPucharuGracza().oprawa`).

## Ograniczenia

- MZPN: regulamin 2026/27 nieodnaleziony (model wg 2024/25 + komunikatów); WMZPN: tylko komunikat (bez pełnego PDF).
- Osobnych pucharów dla drużyn rezerw ZPN nie znaleziono — rezerwy grają w PP ZPN na równi z innymi; zasady kilku drużyn
  jednego klubu wg regulaminu PZPN pkt 3 (`dostawcaKadr`). W meczach na żywo klubu gracza składu nie blokuje się względem
  jego rezerw (rezerwy klubu gracza grają w symulacji bez imiennych składów).
- Przydział rund pucharu do tygodni gracza zależy od kalendarza jego ligi (zimowa przerwa niższych lig → runda w najbliższym tygodniu).
