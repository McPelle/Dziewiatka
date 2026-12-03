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
| `zapowiedz.ts` | zapowiedź obsady, wstęp do relacji na żywo, karta sędziego |

## Realia i zasady
* Ekstraklasa / I / II liga i Puchar Polski (szczebel centralny) — **realni** sędziowie z list KS PZPN (`data/sedziowieKs.ts`).
  Ich styl jest fikcyjny, neutralny i ściśnięty do środka skali; gra **nie przypisuje im błędów, kontrowersji, słabej formy,
  uległości presji** — ocena obserwatora to neutralne 8,2–8,5 bez uwag („dokument wewnętrzny”), skarga klubu nie może być uznana,
  protest o „błąd techniczny sędziego” dotyczy tylko sędziów generowanych.
* III liga — sędziowie III ligi z kolegium województwa (generowani), asystenci z listy III ligi, techniczny.
* IV/V liga, okręgówka — trójka sędziowska; klasy A/B/C — kolegium podokręgu gracza, często tylko sędzia główny
  (asystenci społeczni z klubów — `obsadaSedziowska.ts`, model: A 20%, B 60%, C 85%).
* Neutralność: sędzia nie z kolegium o nazwie miejscowości klubu; ten sam arbiter prowadzi Twoją drużynę najwyżej co 4 kolejki.
* Ok. 4–7% sędziów to kobiety (żeńskie formy nazwisk). Nazwiska regionalne (generatorSwiata/osoby).
* Liczby awansów/spadków (~12% grupy), limity miejsc i odsetek obserwowanych meczów to **model gry**, nie regulamin.

## Kalibracja
Mnożniki mają średnią 1 liczoną po puli, z której losowano sędziego (także przy 6 sędziach III ligi).
W szybkiej symulacji na szczeblu centralnym działa współczynnik zgodności wstecznej (średnia dawnej tendencji z hasza
nazwiska w tej puli, na której skalibrowano `kalibracja.ts`), więc średnia kartek ligi się nie zmienia.

```bash
cd gra-menedzer
npx tsx scripts/sedziowie/test.ts                      # kontrole + przykłady (2 województwa szczegółowo, 3 sezony)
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
