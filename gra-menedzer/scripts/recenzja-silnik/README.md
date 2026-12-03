# Sondy poprawek silnika z recenzji (skład, licencje, kibice, liczebność grup)

Testery CLI (headless, deterministyczne z ziarna; środowisko z `scripts/testy-gry/srodowisko.ts`):

```bash
cd gra-menedzer
npx tsx scripts/recenzja-silnik/bramkarze.ts          # start kariery w ~90 klubach (wszystkie regiony, klasy A–C i wyżej): XI ma 11 zawodników i bramkarza
npx tsx scripts/recenzja-silnik/licencje.ts           # licencja startowa trenera i braki kryteriów personalnych sztabu wg szczebla
npx tsx scripts/recenzja-silnik/kibice.ts             # relacje o kibicach gości wg szczebla i liczby (garstka w klasie B ≠ „klatka”)
npx tsx scripts/recenzja-silnik/grupy.ts <ścieżka> [sezony] [ziarno]   # liczebność najniższej ligi sezon po sezonie (kto odszedł/przyszedł)
```

Co pilnują:
- **Bramkarz w składzie** (`sezon.ts: rozpocznijKariere`, `zapewnijBramkarza`, `autoSkladAI`; `rezerwy.ts: bramkarzZInnegoZespolu`):
  po wyczyszczeniu nieobecności z przygotowania 1. kolejki asystent układa skład od nowa; gdy w kadrze nie ma dostępnego
  bramkarza — powołanie zmiennika-bramkarza z innego zespołu klubu (IX/140 §4), potem bramkarz z akademii (16+), dopiero na końcu ostrzeżenie.
- **Licencje** (`sezon.ts: rozpocznijKariere`, `sztab.ts: obsadzSztabKlubu`): trener startuje z licencją wymaganą przez szczebel
  (`licencje.ts: wymaganaLicencja` — Ekstraklasa/I liga UEFA Pro, II–III liga UEFA A, IV liga/okręgówka UEFA B, klasy A–C UEFA C,
  wyjątki ZPN); sztab startowy każdego klubu spełnia `wymogiLicencyjne` swojego szczebla.
- **Kibice gości** (`kibice.ts: akcjeKibicow`): bez ogrodzonego sektora (IV liga i niżej, stadion < 1000) albo przy < 40 gościach —
  „kilku kibiców stoi za barierką przy linii”, bez akcji klatki/sektora gości i bez wyjazdów pociągiem/oklejania miasta.
- **Liczebność grup** (`sezon.ts`, po przesunięciach rezerw IX/140 §2): najniższa klasa rośnie najwyżej o 2 drużyny na sezon
  (i nie ponad typową +2 oraz limit ZPN z `liczebnoscGrupZpn.ts`); nadmiar odpada z dołu minionej tabeli.
- **Przydział nadmiaru** (`sezon.ts`, blok „Wydział gier” + `generatorPrzynaleznosci.inneGrupyJednostki`): drużyna usunięta
  z przepełnionej najniższej grupy trafia do innej grupy tej samej klasy w swoim podokręgu (gdy ta ma miejsce: limit ZPN albo 14
  wg danych 2026/27), inaczej nie zostaje dopuszczona; gracz z tej grupy dostaje komunikat „📋 Wydział Gier ZPN: …”.
- **Miejsce stadionu w relacjach kibiców** (`kibice.ts: gdzieStadion`, pole `gdzie` w `akcjeKatalog.Ctx`): z prawdziwego adresu
  klubu — „przy ul. Sportowej”, „przy ul. Reymonta”, a dla adresu „wieś + numer” — „w Ujanowicach” (`wMiejscowosci`).
