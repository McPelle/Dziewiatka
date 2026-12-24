# Kariera zawodnika — silnik (łatka 2.0.0)

Tryb „kariera zawodnika” w **tym samym świecie** co kariera menedżera: ten sam `StanGry`, ligi, puchary, kalendarz
(`engine/dzien.ts`), sezon (`engine/sezon.ts`), silnik meczu. Różnica: `StanGry.karieraZawodnika` (typ
`StanKarieryZawodnika`) — brak pola = kariera menedżera (stare zapisy działają bez zmian).

Import: `import { … } from "src/engine/karieraZawodnika"` (plik `index.ts`).

## Jak to działa

* `s.mojKlub` = klub zawodnika, więc kalendarz, terminarz i liga juniorów liczą się dla jego drużyny.
* „Menedżer” świata to trener AI klubu (`s.trener`): skład seniorów co kolejkę ustala asystent AUTO
  (`s.taktyka.auto = true`, `generatorTaktyki`). Świat 1:1: zarząd ocenia trenera normalnie, propozycje przedłużenia trener
  przyjmuje (`sezon.ts: przyjmijPropozycjeTrenera`), a zwolnionego zastępuje nowy trener AI (`data/trenerzy.ts: zwolnijTreneraAI`)
  — `dzien.ts: pilnujSwiata`. Kadrę klubu porządkuje jak każdy klub AI (`kadryLimity/ai.ts: porzadkujKadreAI`).
* Akademia: zawodnik jest w `Klub.juniorzy`, gra w lidze juniorów (`ligaJuniorow.ts`) — jedenastka wspólną `xiJun`.
  Od 16 lat trener pierwszego zespołu może go powołać (`powolanieZAkademii`, raz w tygodniu). Na koniec wieku juniora
  (19 l.) przechodzi do seniorów (wymuszone powołanie; przy pełnej kadrze klub robi miejsce jak klub AI, a gdy się nie da —
  `kz.hakTransferu` na 2.0.2). Stałe wieku: `mecz.ts: WIEK_GRY_SENIORA`, `juniorzy.ts: WIEK_MAKS_JUNIORA`.
* Zawodnik gracza jest w `swiat.ts: chronieniZawodnicy` — porządkowanie kadr, rynek, emigracja, licytacje go nie ruszają.
  Strażnik (`straznik.ts`) tylko pilnuje spójności: kopia po każdym dniu, każde odtworzenie trafia do `kz.odtworzenia`
  (testy liczą je jako błąd). Legalne zmiany klubu (2.0.2: transfer, wypożyczenie, powrót, koniec umowy) przechodzą przez
  `rynek.ts` i wspólny moduł `engine/kontrakty` — świat „menedżera” idzie za zawodnikiem (`przejdzDoKlubu`). Koniec kariery tylko z decyzji gracza (2.0.5: zarząd może ją zaproponować — patrz niżej).
* Statystyki: jedno źródło — `statystykiLigowe/odczyt.ts` (`segmentySezonu`, `wierszeKariery`: wszystkie rozgrywki) oraz
  liczniki ligi juniorów (`z.jun`, `z.junKariera`); `statystyki.ts: wierszeSezonu, wierszeKarieryZawodnika`. `kz.mecze` to
  tylko dziennik meczów do raportu dnia (nota, rola). Test zgodności: `scripts/kariera-zawodnika/test_statystyki.ts`.
* Cele seniora = plan rozwoju (IPR) `statystykiLigowe/plan.ts`; akademia — cele ligi juniorów (IPR juniora: 2.0.1).
* Dziennik = `dziennik.ts: zapiszMoment` (klucze „kz|n”); momenty trenera AI i kronika klubu nie trafiają do gracza.

## Kreator → start

```ts
const s = swiatDlaKreatora("pomorskie-gdansk");            // ciężkie (~1 s), raz po wyborze ścieżki
sciezkiStartowe();                                          // [{ id, nazwa, woj }] — lista województw/podokręgów
klubyStartowe(s, "akademiaU17" | "akademiaU19" | "amator"); // [{ klubId, nazwa, miasto, poziom, liga, akademia 1–5, typy }]
propozycjeTwarzy(s, 6, ziarno);                             // unikalne DNA twarzy (wolne w świecie) → awatar/3D z DNA
walidujKreator(s, dane);                                    // string[] błędów po polsku (pusta = OK)
stworzKariereZawodnika(s, dane);                            // mutuje i zwraca s (rzuca Error przy błędach)
```

`DaneKreatora`: `imie, nazwisko, dataUr ("DD.MM.RRRR"), pozS, noga, wzrost (150–205), cechy?, dna?, start, klubId, numer?`.
`cechy`: punkty −10…+10 na grupę (`br obr czy pod dry str szy fiz`), suma ≤ `PULA_CECH` (10) — obniżasz jedno, żeby podnieść
inne. Wiek startu (`WIEK_STARTU`, na 1 lipca): U-17 14–16, U-19 17–18, amator 16–23. Akademie: kluby województwa do klasy A
włącznie; amator: kluby klas A–C ścieżki. Potencjał jest ukryty (profil pokazuje przedział).

## Dzień po dniu

```ts
const r: RaportDnia = dalejDzienZawodnika(s);   // jeden dzień; przełom sezonu (nowySezon) też tędy — r.typ === "nowySezon"
const { raporty, mecz } = doNastepnegoMeczu(s); // „szybki mecz”: przewija do najbliższego meczu drużyny i go rozgrywa
```

`RaportDnia`: `data, typ, tytul, wpisy[], trening?, mecz?: MeczZawodnika, mecze?: MeczZawodnika[], decyzja?: DecyzjaTrenera`.
`mecze` jest tylko wtedy, gdy jednego dnia drużyna zagrała dwa mecze (runda pucharu podokręgowego rozegrana w ramach kolejki
ligowej) — każdy ma własny wpis w rejestrze, a `mecz` to ten z większym udziałem zawodnika (minuty z protokołu zdarzeń).
`MeczZawodnika`: `rozgrywki, rywal, dom, wynik, rezultat, rola (XI | zLawki | lawka | pozaKadra | niedostepny), minuty, gole,
asysty, kartki, nota (1–10 | null), opisNoty`.

Zajęcia dodatkowe = wspólny plan indywidualny generatora treningów (`generatorTreningu/indywidualne.ts:
ustawPlanIndywidualny, indywidualneDnia`, limit sztabu `limitPlanow`, losowość `los.ts: losZ`, ryzyko urazu
`trening.ts: kontuzjaTreningowa`):

```ts
ustawAktywnosc(s, { rodzaj: "trening1na1", fokus: { grupa: "szy" } | { umiej: "wyk" }, intensywnosc: "lekka" | "normalna" | "mocna" });
ustawAktywnosc(s, { rodzaj: "odpoczynek" }); ustawAktywnosc(s, { rodzaj: "druzyna" });
ustawAktywnoscDnia(s, "2026-09-14", akt | null);      // na konkretny dzień (iso z kalendarzTygodnia)
GRUPY_TRENINGU, INTENSYWNOSC, nazwaFokusu(fokus)      // do list wyboru
```

## Selektory dla ekranów (czyste)

| funkcja | zwraca |
|---|---|
| `profilZawodnika(s)` | dane, pozycja, noga, wzrost/waga, numer, klub/liga/drużyna, OVR, potencjał (przedział + opis), atrybuty, forma, kondycja, morale, umowa, status, szacunek rynkowy, cechy |
| `naglowek(s)` | jedna linijka do nagłówka |
| `decyzjaTrenera(s)` | `status` (XI / lawka / pozaKadra / kontuzja / zawieszenie / zaMlody / niedostepny), pozycja, miejsce w hierarchii, powody |
| `statystykiSezonu(s)`, `statystykiKariery(s)` | `{ wiersze: StatySezonu[], suma }` (mecze, XI, minuty, gole, asysty, kartki, średnia not) |
| `ostatnieMecze(s, n)`, `najblizszeMecze(s, n)` | mecze zawodnika / terminarz drużyny |
| `kalendarzTygodnia(s)` | dni tygodnia (typ dnia, zajęcia zawodnika, dziś) — w okresie przygotowawczym pusta lista |
| `postepCelow(s)` | cele osobiste sezonu z postępem |
| `porownanieZRowiesnikami(s)` | miejsce i percentyl OVR wśród rówieśników tej samej kategorii pozycji |
| `wygladZawodnika(s)` | DNA, profil wyglądu (`dna.ts`), starzenie twarzy i ciała wg wieku (`generatorStarzenia`) |
| `dziennikZawodnika(s, n)` | feed najważniejszych wydarzeń |
| `wolneNumery(s)`; akcja `wybierzNumer(s, n)` | numer na koszulce (seniorzy — wolne w kadrze; akademia — dowolny) |
| `przepisyKariery()` | przepisy ze źródłem (dla testów); UI pokazuje treść przez `bezZrodel` |

## UI: zakładka „Świat” (`ui/zawodnik/SwiatZawodnika.tsx`)

Ekrany hubu „Więcej” menedżera (ligi, kalendarz, puchary, reprezentacje, przepisy, sprawy związkowe, wydział gier, klub,
akademia, stroje, zdjęcia, karty, serwis, encyklopedia, licencje) dostają kopię stanu (`kopiaDoOdczytu`) — tylko do odczytu.
Muzyka, grafika i „Zapisz jako…” działają naprawdę. `Tabela` też dostaje kopię (profile i kluby otwierane z tabeli).

## Zapis (src/ui/zapis.ts)

Osobne klucze: autozapis `zawodnik-zapis-1` (+ kopia), sloty `zawodnik-slot-<id>`, indeks `zawodnik-sloty`,
meta menu `dz_meta_kz`. `zapisz(s)` i `zapiszSlot(s)` same rozpoznają tryb (po `s.karieraZawodnika`) — zapis zawodnika nie
nadpisze kariery menedżera. Wczytanie: `wczytajKarieraZawodnika()`, `listaZapisowZawodnika()`, `wczytajSlotZawodnika(id)`,
`usunSlotZawodnika(id)`, `usunZapisZawodnika()`, `metaMenuZawodnika()`. Migracja przy wczytaniu: `migrujKarieraZawodnika`.
Import pliku (`zapisZTekstu`) zwraca stan dowolnego trybu — UI kieruje go wg `czyKarieraZawodnika(s)`.

## Przepisy (`przepisy.ts`)

Zweryfikowane w przepisach o statusie zawodników (wzór PZPN, wersja Śl. ZPN nr 34/24/Z z 23.04.2024): status amatora (§ 6),
deklaracja gry amatora (§ 8), kontrakt małoletniego od 15 lat do 3 lat i kontrakt do 5 lat (§ 7 ust. 2, § 9), zgoda rodziców
przed 18. r.ż. (§ 10). **Niezweryfikowane** (reguły gry): „umowa szkoleniowa” akademii (w przepisach o statusie brak takiej
kategorii), roczniki U-17/U-19 na 2026/27, gra w seniorach od 16 lat, zespoły juniorskie od klasy A.

## Koniec kariery (2.0.5, `koniec.ts` → wspólny `engine/koniecKariery`)

* `ocenaKoncaZawodnika(s)` = `koniecKariery/decyzja.ts: ocenaKonca` z tymi samymi argumentami co dla zawodnika AI
  w `sezon.ts: nowySezon` (wiek względem szczebla i pozycji, kontuzje, forma, oferty, rodzina z DNA).
* `dzien.ts: przelomSezonu` zapisuje szczebel sezonu (`kz.poziomy` — staż do kursów PZPN), liczy ocenę po `nowySezon`
  i woła `weteranPoSezonie(s, ocena)`: gdy wypada „koniec”, zarząd składa propozycję (`kz.propozycjaKonca`, tekst
  z generatora rozmów) — gracz przyjmuje albo gra dalej. Postać gracza nigdy nie kończy kariery automatycznie.
* `zakonczKariereZawodnika(s, powod)`: ceremonia (`koniecKariery/ceremonia.ts` — szpaler, mecz pożegnalny, numer, trybuna),
  podsumowanie (`podsumowanie.ts`), zawodnik schodzi z kadry (świat gra dalej), `s.poKarierze` z kopią osoby.
* Po karierze: `dalejDzienPoKarierze(s)` — ten sam `dalejDzien`/`nowySezon` + postęp kursów, egzaminów i pracy.
  Ścieżka trenera kończy się `przejdzDoKarieryMenedzera(s, klubId)` — ta sama osoba w karierze menedżera.
* UI: `ui/zawodnik/PoKarierze.tsx` (`DecyzjaOKoncu`, `PoKarierze`), zakładka „Po karierze” i pasek „Dalej”.
* Zapis: `migracja.ts` — stary zapis zakończonej kariery (2.0.0) dostaje podsumowanie i ścieżki.

## Punkty zaczepienia na kolejne łatki

* 2.0.1 (szatnia): `decyzjaTrenera` (powody), morale po meczu w `dzien.ts: poMeczu`, rola w drużynie — `kz.ostatniaDecyzja`.
* 2.0.2 (kontrakty/transfery) — zrobione: `rynek.ts` (hak `ustawHakZmianyKlubu`, `rynekPoDniu`: oferty z `s.oferty` → oferty
  dla zawodnika, przegląd rynku, testy, negocjacje, portfel, powrót z wypożyczenia, wolny zawodnik), `kz.umowa` zsynchronizowana
  z kontraktem (`synchronizujUmowe`), zakładka „Kontrakt”. Zostaje: transfer zagraniczny zawodnika kariery (dziś plotka
  i ocena art. 19), umowy akademii (`akademia/umowy.ts`) zamiast równoległej `kz.umowa` dla juniora.
* 2.0.3 (mecz z oczu zawodnika) — zrobione: `mecz.ts` (`meczNaZywoDnia`, `startMeczuZawodnika`, `oczyZawodnika`,
  `zakonczMeczZawodnika`). Bez własnej logiki meczu: ten sam `MeczLive` (`meczNaZywo.ts`), decyzje w kluczowych momentach
  rozlicza `meczNaZywo` (akcja następnej minuty) regułami `silnikSymulacja/decyzje.ts` — te same funkcje dla „👁 Śledź
  zawodnika” menedżera. Wynik: `s.meczLive` / `s.meczLivePuchar` → `dalejDzienZawodnika` → protokół (`meczZeScenariusza`)
  → `statystykiLigowe`; raport dnia liczy notę, gole i minuty z protokołu (jedno źródło), `zakonczMeczZawodnika` dokłada
  tylko podsumowanie decyzji (`MeczZawodnika.zOczu`) i rozmowy po meczu (`RaportDnia.wywiad/media/fizjo` z generatora rozmów).

* 2.0.4 (kadra, media i sponsorzy) — zrobione we wspólnym module `engine/rozglos/` (hak w `dalejDzien`); tu tylko
  `odbierzNoweRozglosu` w `dzien.ts` (raport dnia + dziennik) i dni zgrupowania w `selektory.ts: kalendarzTygodnia`.
  Zakładki „Kadra”, „Media”, „Sponsor” — panele `ui/rozglos/PanelRozglosu.tsx` (te same w profilu menedżera).

## Mecz z oczu zawodnika (2.0.3)

* Dzień meczu ligi lub pucharu (seniorzy, zawodnik w XI albo na ławce — `meczNaZywo.lawkaMeczu`, ta sama ławka co start
  meczu): przycisk „👁 Zagraj mecz” otwiera `ui/MeczNaZywo.tsx` z `zawodnikId` (bez taktyki i zmian menedżera; odprawę robi trener AI).
* Kluczowe momenty (`meczNaZywo.sledzOczu`): piłka trafia do zawodnika albo jest blisko (atak / obrona), rzut karny w meczu
  i seria karnych. Opcje i szanse: `decyzje.zbudujMoment` / `szansaDecyzji` (atrybuty szczegółowe, forma, kondycja, pewność
  siebie, presja chwili, rywal, bramkarz). Gracz wybiera (`wybierzDecyzje`) albo decyduje AI (`wyborAI` — dogrywanie, brak wyboru).
* Nota na żywo `notaNaZywo` (= `m.oceny`, ta sama liczba trafia do protokołu), minuty `minutyNaZywo` (= `statystykiLigowe`
  `minutyDruzyny`), kondycja z silnika. Ławka: „⏱ Ostatnie 15 min” (`wejscieZLawki` — szybka symulacja do wejścia).
* Głosy: `generatorRozmow/meczZawodnika` (podpowiedzi z ławki, okrzyki kolegów — `m.oczy.glosy`), po meczu wywiad przy
  linii, wywiad dla mediów i fizjo. Zapis w trakcie meczu: `m.oczy` jest w zapisie meczu na żywo (wznowienie bez różnic).
* Kondycja: na boisku zawodnik zaczyna od świeżości przedmeczowej (`MeczLive.kondStart`), spada z silnika kondycji
  `meczNaZywo` (wytrzymałość, intensywność, pressing; przerwa w szatni +2/+3). Trening 1:1 (`trening.ts`) dopisuje swoje
  obciążenie do wspólnego rejestru mikrocyklu (`rownowaga.dopiszZmeczenieTreningu`), który sztab odrabia przed meczem
  (`dzien.ts` → `odnowaPrzedMeczem`, MD-1 ligi i pucharu) — jak zajęcia drużyny; mocny 1:1 zostawia połowę obciążenia.
* Test: `scripts/latka203/tester.ts` (decyzje a atrybuty, karne, spójność z protokołem i statystykami, determinizm, zapis
  w trakcie, kondycja na żywo, teksty, parytet) i sekcja 10 `scripts/parytet-trybow/tester.ts`.

## Testy

`npx tsx scripts/kariera-zawodnika/tester.ts [--sezony 2] [--scenariusz 0,2]` — 5 startów (akademia U-17/U-19, amator klasy
A–C; pomorskie, małopolskie, śląskie, lubelskie, wielkopolskie), 2 sezony dzień po dniu, zapis/wczytanie w trakcie i po
każdym sezonie, inwarianty zawodnika, korektor tekstów, selektory co tydzień.
`test_statystyki.ts` — liczby z `statystykiLigowe` vs dziennik meczów; `test_starzenie.ts --start amator --sezony 27` —
starzenie 23→50 l. bez przymusowej emerytury i bez odtworzeń; `scripts/parytet-trybow/tester.ts` — jeden silnik w obu trybach.
`scripts/latka205/tester.ts` — koniec kariery (rozkład wieku wg szczebla, oba tryby, ceremonia, ścieżki, przejście w trenera).

## „Mój tydzień” (P113, 2.1.18) — `tydzien.ts`

KROK 0 — źródła: brak nowych przepisów; moduł nie wprowadza mechaniki, tylko opisuje to, co silnik już policzył
(dziennik meczów `kz.mecze`, raport tygodnia generatora treningów klubu `generatorTreningu/tydzien.ts`, rekord obciążeń
`st.obc` — ACWR, wellness, sen — oraz migawka OVR/umiejętności na początku tygodnia, jak w raporcie asystenta menedżera).

* `dalejDzienZawodnika`: pierwszy dzień nowego tygodnia (poniedziałek) zamyka licznik `kz.tydz` → `kz.raportyTyg` (max 8),
  `RaportDnia.tydzien` i linijka „📋 Mój tydzień …” na początku raportu dnia. Licznik dnia: `dopiszDzien` (zajęcia z drużyną,
  1:1 z fokusem i przyrostem, odpoczynek, nowy uraz).
* Mecz symulowany („Dalej”) i grany na żywo przechodzą przez `dalejDzienZawodnika` i ten sam `kz.mecze` → identyczny raport
  (parytet 90). Stare zapisy bez pól: raport od następnego pełnego tygodnia.
* UI: `ui/zawodnik/MojTydzien.tsx` (Profil, przewijanie poprzednich tygodni).
