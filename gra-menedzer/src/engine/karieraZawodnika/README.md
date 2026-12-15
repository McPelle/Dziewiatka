# Kariera zawodnika — silnik (łatka 2.0.0)

Tryb „kariera zawodnika” w **tym samym świecie** co kariera menedżera: ten sam `StanGry`, ligi, puchary, kalendarz
(`engine/dzien.ts`), sezon (`engine/sezon.ts`), silnik meczu. Różnica: `StanGry.karieraZawodnika` (typ
`StanKarieryZawodnika`) — brak pola = kariera menedżera (stare zapisy działają bez zmian).

Import: `import { … } from "src/engine/karieraZawodnika"` (plik `index.ts`).

## Jak to działa

* `s.mojKlub` = klub zawodnika, więc kalendarz, terminarz i liga juniorów liczą się dla jego drużyny.
* „Menedżer” świata to trener AI klubu (`s.trener`): skład seniorów co kolejkę ustala asystent AUTO
  (`s.taktyka.auto = true`, `generatorTaktyki`). Strażnik świata nie pozwala go zwolnić (`zwolniony`, zarząd, umowa trenera).
* Akademia: zawodnik jest w `Klub.juniorzy`, gra w lidze juniorów (`ligaJuniorow.ts`) — jedenastka wg OVR (`xiJuniorow`).
  Od 16 lat trener pierwszego zespołu może go powołać (`powolanieZAkademii`, raz w tygodniu). Na koniec wieku juniora
  (19 l.) przechodzi do seniorów (wymuszone powołanie albo przeniesienie).
* Strażnik zawodnika (`straznik.ts`): kopia po każdym dniu; moduły świata, które usuwają/przenoszą zawodników
  (akademia, rynek, wyjazdy), nie mogą ruszyć „Mojego zawodnika”. Każde odtworzenie trafia do `kz.odtworzenia`
  (tester liczy je jako błąd). Legalne zmiany klubu (2.0.2: transfer, wypożyczenie, powrót, koniec umowy) przechodzą przez
  `rynek.ts` i wspólny moduł `engine/kontrakty` — świat „menedżera” idzie za zawodnikiem (`przeniesDoKlubu` z zachowaniem umowy).
* Statystyki: własny rejestr meczów (`kz.mecze`, `kz.biezace`, `kz.historia`) z różnicy liczników silnika
  (`statystykiLigowe` — minuty, gole, asysty, kartki; `ocenaMeczu` — nota; liga juniorów — `z.jun`).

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

Zajęcia dodatkowe (trening 1:1 na istniejącym systemie umiejętności — `rozwinGrupe` / `rozwinUmiejetnosc`):

```ts
ustawAktywnosc(s, { rodzaj: "trening1na1", fokus: { grupa: "szy" } | { umiej: "wyk" }, intensywnosc: "lekka" | "normalna" | "mocna" });
ustawAktywnosc(s, { rodzaj: "odpoczynek" }); ustawAktywnosc(s, { rodzaj: "druzyna" });
ustawAktywnoscDnia(s, "2026-09-14", akt | null);      // na konkretny dzień (iso z kalendarzTygodnia)
GRUPY_TRENINGU, INTENSYWNOSC, nazwaFokusu(fokus)      // do list wyboru
```

## Selektory dla ekranów (czyste)

| funkcja | zwraca |
|---|---|
| `profilZawodnika(s)` | dane, pozycja, noga, wzrost/waga, numer, klub/liga/drużyna, OVR, potencjał (przedział + opis), atrybuty, forma, kondycja, morale, umowa, status, wartość rynkowa (serwis fikcyjny), cechy |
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
| `przepisyKariery()` | przepisy z źródłem i znacznikiem `zweryfikowany` |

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

## Punkty zaczepienia na kolejne łatki

* 2.0.1 (szatnia): `decyzjaTrenera` (powody), morale po meczu w `dzien.ts: poMeczu`, rola w drużynie — `kz.ostatniaDecyzja`.
* 2.0.2 (kontrakty/transfery) — zrobione: `rynek.ts` (hak `ustawHakZmianyKlubu`, `rynekPoDniu`: oferty z `s.oferty` → oferty
  dla zawodnika, przegląd rynku, testy, negocjacje, portfel, powrót z wypożyczenia, wolny zawodnik), `kz.umowa` zsynchronizowana
  z kontraktem (`synchronizujUmowe`), zakładka „Kontrakt”. Zostaje: transfer zagraniczny zawodnika kariery (dziś plotka
  i ocena art. 19), umowy akademii (`akademia/umowy.ts`) zamiast równoległej `kz.umowa` dla juniora.
* 2.0.3 (mecz z oczu zawodnika): `dalejDzienZawodnika` — dzień meczowy; mecz obejrzany na żywo (`s.meczLive`) rozlicza silnik,
  rejestr zawodnika liczy go z różnicy liczników tak samo.

## Testy

`npx tsx scripts/kariera-zawodnika/tester.ts [--sezony 2] [--scenariusz 0,2]` — 5 startów (akademia U-17/U-19, amator klasy
A–C; pomorskie, małopolskie, śląskie, lubelskie, wielkopolskie), 2 sezony dzień po dniu, zapis/wczytanie w trakcie i po
każdym sezonie, inwarianty zawodnika, korektor tekstów, selektory co tydzień.
