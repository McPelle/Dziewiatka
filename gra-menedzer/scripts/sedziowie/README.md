# Generator sędziów (`src/engine/generatorSedziow/`)

Każdy sędzia ma **unikalny styl z DNA** (surowość, konsekwencja, przepuszczanie gry/korzyść, odporność na presję,
ustawianie się, komunikacja, kondycja) i **formę** (fala w sezonie + dyspozycja dnia). Z tego powstaje **profil meczowy** —
mnożniki silnika o średniej ≈ 1 (kartki, presja gospodarze/goście, rzuty karne, odgwizdywane faule, korzyść).

## Moduły
| plik | co robi |
|---|---|
| `typy.ts` | klasy sędziowskie (III liga, IV liga, okręgówka, A, B), styl, profil, kadra |
| `styl.ts` | styl z DNA, forma, profil meczowy, opis słowny (kompozycyjny) |
| `kadra.ts` | kadra kolegium wojewódzkiego ZPN **per kolegium/podokręg** (`DaneZpn.okregi`) — każde województwo z rejestru, także przyszłe; tworzona leniwie z ziarna kariery |
| `obsada.ts` | deterministyczna obsada (główny, asystenci, techniczny, VAR/AVAR), rotacja, odsunięci przez Kolegium, haki silnika |
| `oceny.ts` | oceny obserwatorów (skala ~7,3–8,8; 8,3 = zgodnie z oczekiwaniami), uwagi, obserwatorzy (byli sędziowie) |
| `cykl.ts` | po meczu: historia obsad, bilans z arbitrem; po sezonie: ranking, testy kondycyjne i egzamin z Przepisów (z poprawką), awanse/spadki, limit miejsc w klasie, koniec kariery, kurs sędziowski |
| `wyglad.ts` | twarz/postura z `profilWygladu(dna, "sedzia")` + ruch arbitra (dystans od akcji, bieg tyłem, sprint, gest korzyści, kartka, gwizdek) |
| `zapowiedz.ts` | zapowiedź obsady (skład, asystenci klubowi, VAR w centrum VAR PZPN, ryczałty), wstęp do relacji na żywo, karta sędziego |
| **studio sędziów (2026/27)** | |
| `realniZpn.ts` | PRAWDZIWI sędziowie kolegiów ZPN z publicznych list (leniwie: `data/sedziowieZpnRealni.ts`) — ZZPN 331, Śl. ZPN 172, Wlkp. ZPN 534, Lubelski 367 (4 komisje), ŁZPN/WS Łódź 208, Podkarpacki (IV liga) 15, MZPN/Podhale 56, Pomorski 105, WMZPN 78, K-PZPN 28 (trzy ostatnie z OBSAD meczów) + obserwatorzy; dopisywani do kadry (też w starych zapisach, `k.realni`) |
| `zasady.ts` | skład obsady wg rozgrywek ZE ŹRÓDŁAMI (`skladObsady`, `rundaPP`) |
| `uefa.ts` | LM/LE/LK: realni sędziowie UEFA 2026/27 (leniwie: `data/sedziowieUefa.ts`), neutralność, zespół z jednej federacji, VAR wg rozgrywek, terminy LM 2026/27, delegacje Polaków (wiadomości) |
| `stroje.ts` | komplety sędziów: UEFA 2025–27 (źródło), KS PZPN i ZPN (model, oznaczone), naszywki — własne emblematy, wybór kontrastowy, dres asystenta klubowego |
| `ryczalty.ts` | ryczałty: zał. 6 (centralne, PP, Superpuchar, VAR/AVAR), zał. 5 (ZPN), Wlkp. ZPN 2026/27; koszt obsady, kto płaci |
| `kary.ts` | kara za publiczną krytykę sędziów (upomnienie / nagana / kara pieniężna — API dla rozmów i konferencji), przerwa w obsadach po słabej ocenie (generowani) |
| `statystyki.ts` | kartki/karne/bilans gospodarzy per sędzia z wyników sezonu |
| `zrodla.ts` | wszystkie adresy źródeł + lista elementów MODELU |
| `src/ui/three/strojSedziego3d.ts` | warstwa 3D strojów (osobny plik): Kit do `StrojeMeczu.sedzia`, parametry `stworzPostac` sędziów i asystentów klubowych |

## Realia i zasady (źródła: `zrodla.ts`)
Skład obsady (`zasady.ts`; Konwencja Sędziowska PZPN — tekst jedn. IV/2025, zał. 5 i 6; komunikat obsady Ekstraklasy 14/2026/27;
Postanowienia PZPN do Przepisów Gry 2026/27 art. 6 pkt 10):

| rozgrywki | obsada | kto |
|---|---|---|
| PKO BP Ekstraklasa | sędzia, AS1, AS2, techniczny, VAR, AVAR (VAR/AVAR w centrum VAR PZPN) | KS PZPN (listy 2026/27) |
| I liga | sędzia, 2 AS, techniczny, VAR, AVAR | KS PZPN |
| II liga | sędzia, 2 AS, techniczny | KS PZPN |
| III liga | sędzia (TopAmator C, spoza ZPN drużyn), 2 AS (III liga ZPN), bez technicznego | KS PZPN + KS WZPN |
| IV, V liga, okręgówka | sędzia + 2 AS | KS ZPN |
| klasy A, B, C | sędzia + 2 AS związkowych albo KLUBOWYCH (seniorzy bez 2 asystentów — niedozwoleni) | KS ZPN / podokręgu |
| STS PP — runda wstępna | sędzia + 2 AS | KS PZPN |
| STS PP od I rundy (1/32), Superpuchar Polski | sędzia, 2 AS, techniczny, VAR, AVAR | KS PZPN |
| PP ZPN / podokręgów, superpuchary regionalne | sędzia + 2 AS (A/B/C — możliwi klubowi) | KS ZPN |
| LM/LE/LK | sędzia, 2 AS, 4. sędzia, VAR i AVAR (LM i LE — od eliminacji; LK — od play-off), zespół z jednej federacji, neutralny | UEFA |

* Przydział CAŁEJ kolejki (`przydzialKolejki`) — wszystkie ligi świata gry od Ekstraklasy w dół; nikt nie ma dwóch meczów tego
  samego dnia (0 pt, 1 sob, 2 nd, 3 pn — wspólna skala, bo osoby z list KS bywają też na listach ZPN); szczebel centralny i III liga —
  sędzia główny spoza ZPN obu drużyn. Brak wolnych asystentów w A/B/C → asystenci klubowi (realna praktyka).
* Realni (listy KS PZPN i listy kolegiów ZPN): styl neutralny, bez błędów, słabych ocen, spadków, kar i końca kariery.
  ZPN bez publicznych list w grze (DOL, KP, LUB, MAZ, OPO, POD, POM, ŚW, WM — sprawdzone 3.12.2026: listy niepublikowane albo tylko nazwiska w obsadach (K-P ZPN); ŁZPN poza WS Łódź, MZPN poza Podhalem) — osoby GENEROWANE z DNA,
  wizytówka mówi „osoba generowana — kolegium nie publikuje listy”. Wiek i staż realnych ZPN — model (listy go nie podają).
* UEFA: kategorie z okólnika 34/2026 (291 sędziów); asystenci — z zespołów MŚ 2026, polscy — „asystent FIFA” z list KS, VAR —
  MŚ 2026 / polscy „VAR FIFA”; pozostali asystenci — generowani (DNA, typowe nazwiska kraju, „gen.”). Przydział kategorii do faz — model.
* Stroje: UEFA (4 kolory, czarne spodenki, getry w kolorze koszulki z czarnym V, okrągły dekolt, trójkątne wstawki) — źródło;
  kolory kompletów KS PZPN/ZPN 2026/27 NIE są publikowane — paleta modelowa (`potwierdzony: false`). Bez logotypów producentów i sponsorów.
* Ryczałty: kwoty z zał. 6/5 i Wlkp. ZPN 2026/27; kto płaci w ZPN — model (gospodarz).
* Kary za krytykę: rodzaje kar ze źródła (odpowiedź PZPN dla RPO 2023), kwoty — model.
* Ok. 4–7% sędziów to kobiety. Liczby awansów/spadków (~12% grupy), limity miejsc — **model gry**; awans tylko na wakat
  (klasa wypełniona prawdziwymi z listy nie przyjmuje generowanych).

## Kalibracja
Mnożniki mają średnią 1 liczoną po puli, z której losowano sędziego (także przy 6 sędziach III ligi).
W szybkiej symulacji na szczeblu centralnym działa współczynnik zgodności wstecznej (średnia dawnej tendencji z hasza
nazwiska w tej puli, na której skalibrowano `kalibracja.ts`), więc średnia kartek ligi się nie zmienia.

```bash
cd gra-menedzer
npx tsx scripts/sedziowie/tester.ts                    # STUDIO: cały sezon w 16 województwach (każdy mecz, konflikty dni, neutralność, determinizm, PP, UEFA, stroje, ryczałty)
npx tsx scripts/sedziowie/tester.ts --region Śląskie --kolejki 3 --pokaz 8
npx tsx scripts/sedziowie/test.ts [--ziarno N]         # kontrole + przykłady (2 województwa szczegółowo, 3 sezony); świat z ziarna — powtarzalny
python3 -I scripts/sedziowie/zrodla/buduj_dane.py      # odbudowa data/sedziowieUefa.ts i data/sedziowieZpnRealni.ts z zrodla/surowe/
npx tsx scripts/sedziowie/test.ts --region Pomorskie --pokaz 1 --sezony 5
npx tsx scripts/sedziowie/kalibracja.ts --mecze 3000 --na-zywo 300   # przed/po (ustawGeneratorSedziow(false) = stary model)
```

## Haki (gdzie podpięte)
* `engine/mecz.ts` — `zagrajMecz` (mecz gracza): `sedziaDoSymulacji` (obsada + tendencja, presja stron w `kartkaMn`, karne w `listaGoli`);
  `meczZeScenariusza`: obsada z `sedziaNaZywo` (ta sama co na żywo).
* `engine/meczNaZywo.ts` — blok „faule i kartki”: `sedziaNaZywo` (kartki ×profil, faule, komentarz korzyści), wstęp o sędzim (1'),
  rzut karny ×`karne`.
* `engine/wydzialGier.ts` — ocena obserwatora z `ocenaObserwatora`; brak „błędu technicznego” u realnych.
* `engine/pzpnCykl.ts` — `sedziowiePoKolejce`; `engine/sezon.ts` `nowySezon` — `rozliczSezonSedziow`.
* `engine/dna.ts` `zapewnijDna` — obejmuje `kadraSedziow`; `ui/zapis.ts` — krok migracji „sedziowie”.
* `ui/three/Mecz3D.tsx` — DNA sędziów z `sedziaNaZywo(s, m).obsada` (podpięte przez agenta 3D/spójności).
* `engine/europa.ts` — `sedziaIntl(r, etap, rywal, klucz)` → `obsadaUefa` (fallback: dawna `obsadaMiedzynarodowa`).
* `engine/generatorSedziow/cykl.ts` `sedziowiePoKolejce` — wiadomości o delegacjach polskich sędziów UEFA (`wiadomosciDelegacji`),
  przerwa w obsadach po słabej ocenie (`przerwaPoOcenie`).
* `ui/MeczNaZywo.tsx` — `stroje = zKompletemSedziow(dobierzStroje(...), liga, poziom, puchar?.nazwa)` → komplet sędziów z rozgrywek
  (Mecz3D bierze `stroje.sedzia` — kolor koszulki działa od razu).

### Haki podpięte 3.12 (Mecz3D, konferencje, smaczki)
* `ui/three/Mecz3D.tsx` (blok sędziów): kolory z `parametrySedziego3d(kompletSedziow, dlugi)`, asystenci klubowi z przydziału
  kolejki (`obsSedz.spoleczni`) w dresie klubu (`parametryKlubowegoAsystenta3d`), techniczny widoczny tylko, gdy jest w obsadzie;
  VAR/AVAR — centrum VAR PZPN (przy stadionie tylko monitor OFR).
* `engine/sezon.ts` `odpowiedzKonferencja` — `ostroscKrytyki(kontekst, tekst)` (kary.ts) → `karaZaKrytyke` (idempotentne per kolejka).
* `cykl.ts` → `smaczki.ts`: ocena obserwatora po Twoim meczu (realni: „dokument wewnętrzny”; prawdziwy obserwator z listy nie jest
  podpisywany pod fikcyjną ocenę), Extranet kolegium — sędzia kolejki (generowani, ocena ≥ 8,5), klasyfikacja po rundzie +
  nabór na zimowy kurs, debiut po awansie / po kursie, mecz pożegnalny przed granicą wieku, komunikat egzaminów (test FIFA
  6×40 m + 40×75/25 m, Przepisy Gry). Granice wieku: Konwencja Sędziowska § 41 (uchwała VII/94): III liga 45, klasy ZPN — wg uchwał ZPN (`wiek.ts`);
  osiągnięcie granicy = koniec kariery po sezonie. Debiuty w Ekstraklasie realnych sędziów — z archiwum (patrz Etap 3); generowani z III ligi odchodzą na listę szczebla centralnego.

### Etap 3 (3.12): obsady → realni, limity wieku, obserwator anonimowy, studio ruchu
* **ZPN bez publicznych list** — sędziowie z obsad meczów (tylko osoby, które prowadziły mecz jako główni; klasa = najwyższa
  obsada): `zrodla/pobierz_obsady_kp.py` (XLS kpzpn.pl) + `zrodla/imiona_kp.py` (imię tylko z publicznego źródła, w kontekście
  sędziowskim, bez osób z list KS PZPN), `zrodla/pobierz_obsady_wm.py` (xlsx/pdf wmzpn.pl, jesień 2025/26 — „Imię Nazwisko
  (miejscowość)”), `zrodla/pobierz_obsady_pom.py` (PDF pomorski-zpn.pl: nazwiska + imię z listy licencji 2022/23, tylko
  jednoznaczne; przy imiennikach wymagany inicjał), `zrodla/pobierz_90minut.py` (sędziowie III ligi z protokołów + debiuty
  w Ekstraklasie), `zrodla/sedziowie_z_wpisow.py` (WordPress REST dowolnego ZPN). `buduj_dane.py` składa wszystko
  (`WERSJA_REALNYCH` = „2026/27-3” — stare zapisy dostają nowych realnych przy najbliższym `kadraSedziow`).
* **Limity wieku** — `wiek.ts` (`limitWieku(o, zpn)`): III liga 45 (Konwencja § 41); ZPN wg uchwał/zasad zarządów KS
  (Wlkp. IV liga 42, okręgowa 50, A 52, B 60, asystent IV ligi 47; WMZPN 45/48/55/55; DZPN IV liga bez limitu, asystent 47;
  K-PZPN i MZPN — bez limitu; pozostałe — model 50). `null` = bez limitu. Używane w `kadra.ts` (wiek nowych) i `cykl.ts`
  (koniec kariery), `smaczki.ts` (mecz pożegnalny). Źródła tylko w komentarzach.
* **Obserwator** — ocena nigdy nie jest podpisana prawdziwym nazwiskiem („obserwator kolegium X”). Do skrzynki trafia tylko ocena
  skrajna (≤ 7,8 albo ≥ 8,6) lub z meczu z kontrowersją (karny, czerwona, VAR); każda ocena zostaje w historii
  (`MeczSedziego`: `mecz`, `etykieta`, `uwagi`, `obserwator`, `var`) i jest widoczna w relacji meczu (`kartaObserwatora(s, w)`
  w `ui/Terminarz.tsx`).
* **Studio ruchu** — nowe klipy sędziów w `scripts/studio-ruchu/ruch/pozy_sedzia.py` (pośredni, rożny, od bramki, VAR
  słuchawka/ekran, asystent: spalony/wrzut/zmiana/karny, rozgrzewka: krążenia, skłony ze skrętem, wymachy). `src/ui/three/sedziowie3d.ts`:
  `gestStudia(p, klip)` (gdy klipu nie ma w paczce — zwraca false i działa stary gest IK), `planRozgrzewki`/`stanRozgrzewki`/
  `zespolRozgrzewki` — rozgrzewka trójki sędziów przed meczem w `Cwiczenia3D` (prop `sedziowieMeczu`, podany z `PrzedMeczem`).
  Klipy spakowane (3.12): przebieg główny Studia + 14 nowych klipów sędziów scalone w jeden GLB, `studio.mjs pakuj` → 197 klipów
  (183 dotychczasowe bit w bit bez zmian).
* **Debiuty w Ekstraklasie** — `data/sedziowieDebiuty.ts` (z `buduj_dane.py` ← `zrodla/pobierz_90minut.py debiuty`, 28 sędziów KS PZPN):
  wizytówka „w Ekstraklasie od 2008/09” / „debiutant w Ekstraklasie” (`stazEkstraklasy`), we wstępie meczu Ekstraklasy co trzeci raz
  „Debiut w Ekstraklasie: gospodarz – gość (wynik), data”.

### Haki DO ZROBIENIA
* Transmisja/komentarz: nazwiska są w `Wynik.sedzia` i `sedziaNaZywo(s,m).obsada`; `opisStatystyk(statystykiSedziow(s).find(...))`
  daje zdanie o kartkach na mecz.
