# Łatka 1.11.2 — oryginalne oprawy i piłki meczowe (sezon 2026/27)

Jedno źródło tożsamości rozgrywek (`src/engine/realizmMeczu/oprawaRozgrywek`: `TozsamoscRozgrywek` z polami
`nazwaStadion`, `barwyZrodla`, `zrodloDanych`, `kadra`) zasila belkę TV, plansze, LED, oprawę stadionu
(`src/engine/oprawaStadionu` → `src/ui/three/oprawaStadionu3d.ts`) i piłkę meczu (`src/engine/pilkaRozgrywek`, wejście z meczu
`src/engine/pilki.ts: pilkaDlaMeczu`). Scena 3D, relacja (`realizmMeczu/pogodaLive`), ekran startu (`ui/PodgladPilki`) i
zdjęcie drużyny korzystają z tych samych funkcji — kariera menedżera i kariera zawodnika (także mecze kadr i świata
reprezentacji przez `Mecz3D`) dostają ten sam wynik.

## Oprawa — zasady
* Nośniki (łuk, tablica centralna, baner na kole, postument, owijki, flagi rozgrywek, kubiki) mają **pełną oficjalną nazwę
  z partnerem tytularnym** (PKO BP Ekstraklasa, Betclic 1./2./3. Liga, STS Puchar Polski, STS Superpuchar Polski, nazwy lig
  i pucharów ZPN ze sponsorami z danych gry), **barwy zbadane dla tych rozgrywek** i **oficjalne logo rozgrywek** — te same
  zasoby co belka TV i naszywki (`assets/ligi`, logo edycji kadr); adres obrazu daje `src/ui/logoOprawy.ts`.
* PKO BP Ekstraklasa 2026/27: jubileuszowe logo 100-lecia (`assets/ligi/ekstraklasa_100.png`, ekstraklasa.org) i barwy
  identyfikacji sezonu: królewski błękit `#001fc2`/`#0331e7`, brąz-złoto znaku „100” `#c49a6c`, biel (prezentacja ligi).
* Betclic 1./2./3. Liga, STS PP, Superpuchar, LM/LE/LK — barwy z oryginalnych emblematów (`src/data/paletyLogoLig.ts`).
  Ligi i puchary ZPN — barwy emblematu ligi albo znaku związku. Kadry — barwy z katalogu rozgrywek reprezentacji
  (`src/engine/naszywkiReprezentacji/katalog.ts`).
* Elementy tylko tam, gdzie istnieją w rzeczywistości (opis w `src/engine/oprawaStadionu/index.ts`): IV liga → klasa C
  nie mają nośników rozgrywek (tylko bandy klubu), finały pucharów ZPN — stół z trofeum i baner związku.
* Usunięte wymysły 1.11: napisy bez partnera („1. LIGA”), złote akcenty „trofeum” w PP/ZPN/UEFA, palety organizatorów kadr.
* Ceremonia (`plan.ceremonia`): wyjście → hymn rozgrywek (UEFA od play-off, FIFA, UEFA/Liga Narodów) → hymny narodowe
  (kadry) / hymn państwowy (finał STS PP) → powitanie → zdjęcia (TV) → losowanie. Bez logotypów stacji TV.

## Piłki — producent → nasza marka (tylko w kodzie)
adidas → Strefa · Select → Fjerda · Kipsta → Orkan · Molten → Hayate · Puma → Vigor · Kelme → Remate · Nike → Aero ·
Erima → Haldner · KEEZA → Murawa · Jako → Kadar · Macron → Calvetta. Modele mają nasze nazwy; wzór paneli i barwy wg
oryginału (`src/engine/pilkaRozgrywek/katalog.ts`, źródła w komentarzach). Rozgrywki bez oficjalnej piłki — piłka gospodarza
(marka producenta strojów gospodarza).

## Do weryfikacji — brak źródła (stan na 16.12.2026)
* Betclic 3. Liga — „oficjalne piłki dostarcza PZPN/PLP”, marka i model nieznane → neutralna piłka ligi (Oskarp).
* Betclic 2. Liga — piłka z jednego źródła handlowego (prawdopodobne).
* STS Puchar Polski (każda runda, finał), STS Superpuchar Polski, puchary i superpuchary 16 ZPN — brak oficjalnej piłki
  w źródłach → piłka gospodarza. Hymnu Superpucharu nie znaleziono — brak.
* Piłki IV ligi i niżej: brak źródeł dla ZPN wielkopolskiego, lubelskiego, podkarpackiego, łódzkiego, świętokrzyskiego,
  śląskiego, opolskiego, lubuskiego, podlaskiego (piłka gospodarza); kujawsko-pomorski (dostawca bez modelu) i dolnośląski —
  prawdopodobne; małopolski — prawdopodobne (V liga i IV liga).
* Finał LM 2027 — przeciek przed premierą. EURO 2028 i MŚ 2030 — piłki jeszcze nieznane: ostatnia edycja (EURO 2024,
  MŚ 2026). Eliminacje EURO/MŚ (UEFA) — osobnej piłki nie znaleziono, piłka Ligi Narodów (prawdopodobne).
* Młodzieżowe UEFA (U-21/U-19/U-17 z eliminacjami), MŚ U-20/U-17, turniej olimpijski, OFC — brak źródła → neutralna piłka
  organizatora. CAF (PNA 2027) — zmiana dostawcy tylko w przecieku, wzór nieznany → ostatnia edycja.
* Hymny konfederacji poza UEFA/FIFA — brak źródła, bez hymnu rozgrywek.
* Piłki zimowe (łatka 1.11.3): z badania LM (Pro Winter), LK, LN, MŚ. Pozostałe rozgrywki mają zastępczą zimową wersję gry,
  a luki są opisane w `scripts/latka1113/README.md`. Tam jest też zasada, kiedy sędzia zarządza piłkę zimową.

```bash
npx tsx scripts/latka1112/tester.ts [--szybko]      # katalog rozgrywek × fazy, tożsamość z badania, piłki, parytet trybów
node scripts/latka1112/zrzuty.mjs <wyjście> [--gra=<inne drzewo gry>] [--tylko=ekstraklasa,LM,pilki]   # lekki podgląd
```
