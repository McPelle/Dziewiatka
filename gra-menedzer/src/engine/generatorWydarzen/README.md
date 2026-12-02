# Generator wydarzeń i dramaturgii („reżyser”)

System w stylu „storytellera” z gier symulacyjnych. Codziennie (z `dalejDzien`) patrzy na **żywy stan kariery**
— tabela vs oczekiwania wg renomy, seria, finanse, zaufanie zarządu i kibiców, morale, kadra (liderzy, cudzoziemcy,
młodzi), sponsorzy, prognoza pogody, terminarz — i decyduje, czy i co się wydarzy.

## Jak działa
- **Napięcie** (0–100) rośnie z każdym wydarzeniem (wg `ciezar` szablonu) i zanika ~3,5%/dzień.
  **Nuda** = dni od ostatniego wydarzenia. Dzienna szansa = baza szczebla × f(nuda) × (1 − napięcie)^1,6
  × (okres przygotowawczy ½, dzień meczu 0,4, kryzys 1,25). Maks. 2 decyzje naraz.
- **Szablony** (`szablony/`) mają wagę liczoną ze stanu (0 = warunki niespełnione), obsadę (kto jest bohaterem)
  i etapy. Łańcuch = seria etapów rozłożonych w czasie (`dalej: { etap, zaDni }`) z decyzjami gracza.
- **Pamięć i cooldowny**: per szablon, kategoria, osoba (30 dni), fakty kariery (recydywa imprez, ultimatum
  w sezonie, dług wobec prezesa, ogłoszone „nowe miotły”).
- **Deterministyczny**: ziarno = (klub, sezon, dzień gry, licznik łańcuchów, etap, opcja) → mulberry32.
  (Wyjątek: typ/długość urazu losuje istniejący `urazy.ts`.)
- **Skalowanie**: szczebel zawodowy / półzawodowy / amatorski zmienia kwoty, tytuły działaczy, media
  (opisowo — bez nazw realnych redakcji), miejsca imprez (klub nocny ↔ wesele w remizie), dostępne wydarzenia.

## Wydarzenia
| Kategoria | Szablony |
|---|---|
| szatnia | `konfliktLiderow` (→ przepychanka na treningu, uraz, odsunięcie), `klikaJezykowa`, `imprezaPrzedMeczem` (recydywa) |
| trening | `urazNaTreningu` (prywatny rezonans vs kolejka NFZ — realnie zmienia długość urazu) |
| zarząd | `ultimatumZarzadu` (obietnica punktów → rozliczenie po 3 kolejkach), `protegowanyPrezesa` (sprawdza, czy zawodnik zagrał) |
| finanse | `zaleglePensje` (→ protest drużyny, pożyczka prezesa i jej zwrot), `komornik` (wymyślony wierzyciel; ugoda/zbiórka/samorząd/licytacja) |
| sponsor | `sponsorSieWycofuje` (negocjacje / kara umowna / sąd), `nowySponsor` (wymyślona lokalna firma) |
| prywatne | `sprawaRodzinna`, `pracaNaZmiany` (amatorzy, wraca co kilka tygodni), `slubWDzienMeczu` |
| plotki | `plotkaTransferowa` → realna oferta w `s.oferty` w oknie transferowym |
| kibice | `protestKibicow` (transparent, bez przypisywania realnym grupom), `gestKibicow` |
| pogoda | `odsniezanie` (prognoza śnieg/mróz + naturalna murawa: odśnieżone boisko = mecz się odbywa) |
| świat | `klubWKlopotach` (klub AI w Twojej lidze: kłopoty → walkower → wycofanie przez mechanizm realia5), `rozmowyFuzyjne` |

**Wieści z lig** (`wiesci.ts`, skrzynka wiadomości, raz na kolejkę 0–2 pozycje z lig centralnych i regionu, wg „newsowości”):
zmiana lidera, przesądzony awans/mistrzostwo (bez drużyn rezerw), serie, pogrom kolejki, progi króla strzelców,
zbiorcza karuzela trenerska (co ≥4 kolejki). **Prawdziwe kluby (`k.prawdziwy`) dostają wyłącznie neutralne fakty
sportowe wyliczone ze stanu gry.** Zdarzenia pozaboiskowe (licencja z nadzorem i inspekcja stadionu — tylko do V ligi,
zmiana właściciela, kara punktowa za zaległości) oraz łańcuchy `klubWKlopotach`/`rozmowyFuzyjne` dotyczą wyłącznie
klubów wygenerowanych przez grę. (Kronika klubów na ekranie klubu to osobny moduł `generatorSwiata`.)

**Obserwacje** (reakcje na inne systemy, bez dublowania): „nowa miotła” u najbliższego rywala (karuzela trenerska
z `sezon.ts`), termin zastępczy z datą po przełożeniu meczu (`s.zaleglosc`), rywal po fuzji (`polaczKluby`) w lidze.

## Integracja
- `engine/dzien.ts`: `rezyserDnia(s)` w `dalejDzien`; przewijanie zatrzymuje się na nowej decyzji.
- `ui/DecyzjeRezysera.tsx` → karta „📌 Do decyzji” na `Pulpit.tsx`; skutki trafiają do skrzynki wiadomości,
  ważne momenty do dziennika kariery (`zapiszMoment`). Bez odpowiedzi do terminu — wariant domyślny.
- Stan: `s.rezyser` (tworzony leniwie; migracja `krok("rezyser")` w `ui/zapis.ts`).

## Nowy szablon
Dodaj obiekt `Szablon` w `szablony/*.ts` i zarejestruj w `szablony/index.ts`. Etap zwraca
`{ tekst?, decyzja?, dalej?, koniec?, moment?, pamiec?, cooldown? }`.

## Testy
```
npx tsx scripts/wydarzenia/symulacja.ts [sezony=3] [szczeble=1,4,6,8] [losowo|domyslna] [próbka=12]   # SCIEZKA=0 — region z prawdziwymi klubami
npx tsx scripts/wydarzenia/kryzys.ts [poziom=5] [dni=90]
```
