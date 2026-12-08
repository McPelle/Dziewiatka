# Generator awansów i spadków 2026/27

Przepisy **każdej ligi gry** — od PKO BP Ekstraklasy po najniższą klasę w każdym z 16 województw i podokręgów:
awanse, spadki (także spadki zależne), baraże (ścieżka etapów), liczebność grup, kolejność przy równej liczbie punktów,
rezerwy, wycofanie, walkower, kary punktowe, licencje i uzupełnianie lig, nagrody ligowe — z cytatem źródła.

Puchary (wojewódzkie, podokręgów, STS Puchar Polski, Superpuchar) — osobny generator innego agenta; tu ich nie ma.
Do której GRUPY trafia klub po awansie/spadku — `src/engine/generatorPrzynaleznosci/` (API `docelowaLiga`); ten generator
mówi, ILE i KTO awansuje/spada/gra baraże (silnik: `sezon.ts` → `nowySezon`, `strefyTabeli`).

## Pliki

| plik | co |
|---|---|
| `index.ts` | `przepisyLigi(s, poziom)`, `przepisyNaSciezce(nazwyLig, sciezka, poziom, rozmiar)`, `opisZasadLigi`, `szczebelLigi` |
| `zrodla.ts` | dokumenty PZPN (VI/78, VI/85, IX/140, XII/183, Regulamin Ekstraklasy, System licencyjny 2026/27), regulaminy 16 ZPN (`ZRODLA_ZPN`), grupy 3. Ligi (`GRUPY_III_LIGI`, `grupaIIILigi`) |
| `wydarzenia.ts` | wydarzenia w trakcie sezonu: walkowery (losowe w klasach A–C, z własnej winy), skreślenie po 3 walkowerach z własnej winy (anulowanie wyników przed półmetkiem / walkowery dla rywali po nim, kara finansowa), dziennik baraży (`zapiszBaraz`, `dziennikBarazy` — dogrywka/karne), `poKolejceLigi` (hak w sezon.ts po zapisie kolejki), `medaleLigi`, `terminyBarazy` |
| `tekst.ts` | `naturalnie()` — tekst dla gracza bez numerów uchwał, artykułów, URL-i i „źródeł”; `dopLigi()` — dopełniacz nazwy ligi |
| `prognoza.ts` | `prognozaGranic(s, tabele)` — prognoza spadków zależnych i dodatkowych awansów KAŻDEJ granicy ścieżki przy obecnym układzie tabel (ta sama arytmetyka co `sezon.ts → nowySezonWlasciwy`; baraże: utrzymuje się liga wyższa / wygrywa rywal z innej grupy); używa jej `strefyTabeli` (strefy w tabeli, „Przy obecnym układzie tabel” w ZasadyLigi); `SLAD_GRANIC` — ślad bilansu granic z silnika dla testera |
| `awanseSpozaStrefy.ts` | awanse spoza regulaminowej strefy tabeli zgodne z regulaminem: rezerwy wyżej w tabeli bez prawa awansu (prawo awansu i baraży przechodzi na kolejne drużyny) i uzupełnienie wolnych miejsc po spadkach zależnych; `rozliczAwanseSpozaStrefy` (hak w `sezon.ts → nowySezonWlasciwy`, przed `SLAD_GRANIC`) wysyła wyjaśnienie graczowi grającemu w jednej z lig granicy; rejestr `AWANSE_SPOZA_STREFY` (tylko w pamięci) czyta kontrola testów gry `awanse-spadki`. Test regresji: `npx tsx scripts/awanse-spoza-strefy/tester.ts` |
| `liczebnosc.ts` | `LICZEBNOSC_STALA` (grupy nie „pływają” ±1–2 co sezon), `liczebnoscRegulaminowa` — używane w `sezon.ts` i `generatorEpoki/ligi.ts` |

Reguły liczbowe granic IV liga → najniższa klasa są w `engine/regulyZpn.ts` (10 województw „ręcznych”) i `data/wojewodztwaGen.ts`
(`REGULY_GEN`, z `scripts/wojewodztwa/konfig/*.json`). Nowe województwo dostaje opis automatycznie — wystarczy dopisać jego
regulamin do `ZRODLA_ZPN` (tester zgłosi brak).

## Zasady (skrót)

- **Ekstraklasa** (18): 16.–18. spadają, bez baraży (Regulamin Ekstraklasy art. 7.1); kryteria art. 5.2 (z kartkami i Fair Play).
- **1. Liga / 2. Liga** (18): 1.–2. awans, 3.–6. baraże (3–6 u 3., 4–5 u 4., finał u wyżej sklasyfikowanego); 1. Liga 16.–18. spada;
  2. Liga 15.–18. spada, 13.–14. dwumecz z wicemistrzami 3. Ligi (VI/78 art. 11).
- **3. Liga** (4×18, gr. 1 ŁÓD/MAZ/POD/W-M, gr. 2 K-P/POM/ZACH/WLKP, gr. 3 LUBUS/DOL/OPO/ŚL, gr. 4 ŚW/MAŁ/LUBEL/PODK): mistrz awansuje,
  wicemistrzowie — I etap (2 mecze, losowanie), II etap dwumecz z 13./14. 2. Ligi; 15.–18. spadają + spadki zależne (art. 11 III–IV).
- **IV liga → 3. Liga**: mistrz awansuje, wicemistrzowie 4 województw grupy grają półfinały i finał (VI/85); licencja na 3. Ligę
  w procesie nadzwyczajnym (System licencyjny 2026/27 pkt 3.6) — w grze także dla klubu gracza z IV ligi.
- **Niżej**: wg regulaminów ZPN/podokręgów (`regulyZpn.ts`) — awans bezpośredni, baraże (mecz/dwumecz/turniej, z drużyną ligi wyższej),
  minimum spadków; baraże warunkowe grup równoległych (`barazUtrzymania`, np. OZPN: 13. drużyny obu grup okręgówki grają dwumecz
  o utrzymanie tylko przy nieparzystej łącznej liczbie spadkowiczów); kaskada spadków zależnych (nadwyżka spadkowiczów ponad minimum + 2
  trafia do grup równoległych, nie spycha górnej połowy tabeli); rezerwy zawsze klasę niżej niż I zespół (IX/140 § 2 ust. 7–8 — także w najniższej
  klasie: rezerwy schodzą poza symulację), wycofanie (§ 19), uzupełnianie (XII/183).

## Tester

```bash
cd gra-menedzer
npx tsx scripts/przepisy-rozgrywek/tester.ts <katalog> [--sezony 3] [--woj lodzkie,lubelskie] [--sciezek N] [--szybko] [--bez-symulacji]
```

Opisuje wszystkie ligi wszystkich ścieżek 16 województw (brak reguły/źródła = błąd), sprawdza przypisanie województw do grup
3. Ligi i symuluje sezony silnikiem na sztucznych tabelach (kolejność po renomie / odwrócona / losowa): stała liczebność KAŻDEJ
ligi, brak duplikatów, kluby w swoim województwie, poziom klubu = szczebel ligi, rezerwy niżej niż I zespół, bezpośrednie awanse
i minimum spadków wg regulaminu. Wynik: `przepisy.md` (tabela 16 województw × szczeble z zasadami i źródłami) i `wynik.json`.

UI (bez źródeł — opis naturalny, źródła tylko w `zrodla.ts`, komentarzach i raportach testera): `src/ui/ZasadyLigi.tsx` pod tabelą ligi
(`Tabela.tsx`) — awans/spadek, ścieżka baraży, dziennik baraży (dogrywka/karne), kryteria, licencja, nagrody; terminy i wyniki baraży
w kalendarzu (`KalendarzMiesiac.tsx`); po rozegraniu wszystkich kolejek karta „Dekoracja po sezonie” (`src/ui/CeremoniaMistrza.tsx`)
ze sceną 3D `src/ui/three/CeremoniaMistrzostwa3D.tsx`: drużyna w strojach ze Studia strojów 3D (z sponsorami), działacz związku
zawiesza medale (wstążki w barwach klubu), kapitan unosi puchar (poza „trzymaSzal”), reszta cieszy się klipami Studia ruchu, konfetti,
sztuczne ognie i flesze; bez WebGL — sama lista medali.

Tester regulaminów ZPN (strefy tabeli ↔ przejścia sezonów ↔ opis, prognoza ↔ silnik): `npx tsx scripts/regulaminy-zpn/tester.ts` — README w `scripts/regulaminy-zpn/`.

Kontrola tekstów UI: `npx tsx scripts/przepisy-rozgrywek/tekst-ui.ts` (każdy tekst `przepisyLigi` bez znaczników źródeł; wynik 0).

Weryfikacja: VI/85 art. 5–6 (baraże wicemistrzów IV lig) przeczytana w sprawozdaniu z posiedzenia Zarządu PZPN VI/2024;
Regulamin Rozgrywek OZPN 2026/27 (uchwała 14/2026) przeczytany — § 21 ust. 5–8 (dwumecz 13. drużyn okręgówek przy nieparzystej
liczbie spadkowiczów; przy większej liczbie spadków grają 12.), § 22 (zmiany 6/6/7/powrotne), § 58 (bramki → dogrywka → karne);
Regulamin ŚZPN 2026/27 przeczytany — § 7–9, § 20 zgodne z silnikiem (wpisy w scripts/zgodnosc/zrodla.ts); walkowery/wycofania zgodne z VI/78 art. 12 i regulaminami ZPN (np. ZZPN 2025/26 § 15 — 3 mecze z własnej winy, reguła 50%).
