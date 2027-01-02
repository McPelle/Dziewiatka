# Ruch strojów i ubrań (od 2.4.0)

Cel: przy każdym ruchu każdej osoby strój i ubranie poruszają się jak prawdziwa tkanina — w 11, futsalu i beach soccerze. Ten dokument: co już się rusza, czego brakuje i jedna wspólna funkcja dla wszystkich. Kod powstaje po wydaniu 2.3.0. Stan spisany z kodu 2.01.2027; nic tu nie było jeszcze mierzone na obrazie.

## Co już jest w kodzie

| Warstwa | Plik | Co robi | Jakość |
|---|---|---|---|
| **Sprężyna stroju** | `silnik/obraz/ruchStroju.ts` (`krokStroju`, `ruchStroju`) | dół koszulki, rękawy i każda nogawka osobno zostają w tyle i dolatują; podjeżdżanie przy uniesionej ręce; łopot od prędkości; mokra tkanina rusza się mniej | **każda, także „Słaby”** |
| Fałdy i falowanie | `pilkarzModel.ts` (`dodajFalowanie`) | geometria fałd, drobne falowanie, tył odstaje w biegu | bez „Słabego” |
| Fałdy w świetle | `strojFaldy4k.ts`, `zasoby/tkaniny.ts` (`uTkRuch`) | fałdy rosną z prędkością | bez „Słabego” |
| Flagi, siatki stadionu | `pogodaSwiatlo/wiatr.ts` | łopot na wietrze | każda |

Sprężyna działa dla wszystkich, którzy przechodzą przez `cialo3d.policzPoze`: zawodnicy, bramkarze, sędziowie, trenerzy, rezerwowi na trawie, medycy. Dla osób w ubraniach cywilnych przesuwa jednak tylko koszulkę modelu, nie kurtkę ani spodnie.

## Zrobione w kodzie 2.4.0 (punkty 1–3, zawodnicy, bramkarze, sędziowie)

- skręt tułowia: fałdy po skosie od biodra do barku wysuniętego w przód, zmieniają stronę z każdym krokiem; zgięcie i siedzenie: poprzeczne fałdy na brzuchu, tył koszulki podjeżdża;
- pion i ciężar: w locie tkanina podlatuje i rozchyla się, przy lądowaniu opada i się buja; w leżeniu zwisa do ziemi, głową w dół zsuwa się do barków; to samo nogawki;
- obrót: dół koszulki zostaje w tyle i przelatuje; każda ręka podciąga swój bok osobno;
- pęd: przód dociśnięty i bez łopotu, plecy lekko nadęte; mokra koszulka przylega i rusza się mniej;
- światło z tych samych fałd, także na „Słabym”; z daleka gaśnie, żeby nie migotało;
- poza meczem (360°, szatnia, prezentacje, ceremonie, treningi): ten sam ruch przez `zawodnik3d.animuj`.

Zostaje: podanie wiatru meczu ze sceny, krój plaży i hali, kurtki i spodnie sztabu, figury stałe, kibice.

## Kto i czego brakuje (stan sprzed 2.4.0)

✔ jest · ◐ częściowo · ✘ brak

| Ruch | Koszulka | Spodenki | Czego brakuje |
|---|---|---|---|
| bieg, sprint | ✔ | ✔ | w sprincie przód nie dociska się do ciała |
| hamowanie, start, zwrot | ✔ | ✔ | koszulka liczy przyspieszenie, nogawki tylko ruch kolana |
| wyskok, lot, lądowanie | ◐ | ✘ | brak ruchu w pionie: tkanina powinna podlecieć i opaść; dziś unosi ją tylko ręka |
| uniesione ręce | ◐ | – | jedna wartość dla obu rąk; bok po stronie uniesionej ręki powinien iść wyżej |
| strzał, podanie | ◐ | ✔ | skręt tułowia jest liczony (`uStrA.w`), ale shader go **nie używa** |
| wślizg, upadek, leżenie, nożyce | ✘ | ✘ | brak ciężaru względem ziemi: tkanina powinna opadać w dół świata, nie w dół ciała |
| pochylenie, przysiad | ✘ | ◐ | zgięcie jest liczone (`uStrR.y`), ale shader go **nie używa** |
| stanie na wietrze | ◐ | ◐ | strój przyjmuje wiatr (`ustawWiatrStroju`, m/s w osiach świata), scena meczu jeszcze go nie podaje |
| mokry, spocony | ◐ | ◐ | mniejszy ruch i docisk do ciała od deszczu i od potu (pot 0,45 deszczu — MODEL) |
| światło | ✘ | ✘ | przesunięcie nie zmienia kierunku światła, więc ruch słabo widać na gładkiej tkaninie |

| Osoba | „Słaby” | „Średni” | „4K” | Brakuje |
|---|---|---|---|---|
| Zawodnicy, bramkarze (11, hala) | ◐ | ◐ | ◐ | tabela wyżej |
| Plaża | ◐ | ◐ | ◐ | ten sam ruch co na trawie; powinien być luźniejszy i mocniej zależny od wiatru |
| Hala | ◐ | ◐ | ◐ | bez wiatru (poprawnie); krótsze, szybsze ruchy |
| Sędziowie | ◐ | ◐ | ◐ | jak zawodnicy |
| Trenerzy, sztab, medycy | ✘ | ✘ | ✘ | kurtki, bluzy, marynarki, spodnie (`odziez4k.ts`) bez ruchu |
| Rezerwowi na trawie | ◐ | ◐ | ◐ | znacznik (kamizelka) do sprawdzenia |
| Ławki i obsada hali (`pieczone.ts`) | ✘ | ✘ | ✘ | figury stałe; wystarczy lekki ruch w shaderze |
| Porządkowi, policja, fotoreporterzy, podający | ✘ | ✘ | ✘ | jak wyżej |
| Kibice z bliska i na trybunach | ✘ | ✘ | ✘ | szaliki, kurtki; ruch z fazą osoby, bez liczenia w procesorze |
| Widoki poza meczem (360°, ceremonie, szatnia, trening) | ✘ | ◐ | ◐ | nikt nie woła `krokStroju`; zostaje falowanie |

## Wspólna funkcja (projekt)

Rozwijamy `ruchStroju.ts`, nie powstaje drugi mechanizm. Dotychczasowe wywołania działają bez zmian.

```ts
/** Jeden zestaw na osobę. Wszystkie jej materiały czytają te same wartości. */
interface RuchOsoby {
  a; n; r;            // jak dziś: odchylenie i skręt; nogawki L/P; ręce, zgięcie, faza, łopot
  c: Vector4;         // kierunek „w dół” w układzie ciała (x, y, z), prędkość pionowa tkaniny
  w: Vector4;         // pęd powietrza w układzie ciała (x, z) = wiatr − prędkość osoby; mokro 0..1; ręka L − P
}
/** Krój: gdzie tkanina jest luźna i jak ciężka. Stała tabela, bez danych na osobę. */
type Kroj = "koszulka" | "koszulkaPlaza" | "spodenki" | "lod" | "kurtka" | "bluza" | "marynarka" | "spodnie" | "znacznik" | "szalik";

ruchStroju(material, kroj, ruch);            // raz, przy budowie materiału
krokStroju(postac, { wiatr, dyscyplina });   // raz na klatkę; osoby z kośćmi
ruchTlumu(material, kroj, { czas, wiatr });  // figury upieczone i kibice: sama faza osoby w shaderze, zero pracy na osobę
```

Kto co bierze: **Stroje** — funkcja, tabela krojów, zawodnicy, bramkarze, sędziowie. **Grafika** — `ruchStroju` w `odziez4k.ts` (kurtki, bluzy, marynarki, spodnie) i na figurach upieczonych. **Kibice** — `ruchTlumu` na kibicach i szalikach. **Silnik** — podanie wiatru meczu i dyscypliny do `krokStroju`.

Zasady dla wszystkich:
- przesunięcie tylko na zewnątrz ciała albo wzdłuż niego (jak dziś: odjęta część skierowana w ciało), pod opaską, paskiem i gumą zero;
- numer, herb i wzór liczą się z położenia spoczynkowego, więc zostają na tkaninie;
- oba brzegi szwu dostają to samo przesunięcie (ta sama pozycja i ten sam kierunek), inaczej szew się rozchodzi;
- bez nowych obrazów i siatek; tylko 2 wektory więcej na osobę;
- kierunek światła poprawiany z tego samego przesunięcia; na „Słabym” w wersji skróconej;
- przy cięciu kamery i powtórce sprężyna zaczyna od zera (dziś: skok powyżej 13 m/s).

## Kolejność po wydaniu 2.3.0

1. Użyć tego, co już jest liczone: skręt tułowia i zgięcie. Dodać światło.
2. Ciężar i pion: wyskok, lądowanie, wślizg, leżenie, nożyce.
3. Wiatr, docisk z przodu w sprincie, przyleganie mokrej tkaniny; osobno lewa i prawa ręka.
4. Kroje plaży i hali.
5. Przekazanie Grafice i Kibicom, potem widoki poza meczem.

Każdy krok: film z bliska i z kamery TV przed/po, test „żaden punkt nie wchodzi w ciało”, czas klatki i pamięć na „Słabym”.

## Wzorce i luki

- Luźna tkanina przesuwa się względem ciała średnio do ok. 3,6 cm, a przy szybszych ruchach więcej (artykuł „Sensors” 2020, par.nsf.gov/servlets/purl/10285188; model ruchu tkaniny arxiv.org/pdf/2209.11579). Odczytane z opisu wyszukiwarki, treści jeszcze nie sprawdzono. Dzisiejsze granice w kodzie: koszulka 4,5–5 cm, nogawka 3,5 cm — ten sam rząd wielkości.
- Ruch ubrania mierzono na biegnącym manekinie (Uniwersytet Minnesoty, experts.umn.edu) — też tylko z opisu.
- Nagranie meczu 4K, 30 kl./s, domena publiczna (dvidshub.net/video/962113, obejrzane klatka po klatce 2.01.2027): przy biegu fałdy na klatce idą po skosie od biodra do barku wysuniętego w przód, co ok. 4–5 cm, i odwracają się w ok. 0,3 s razem z krokiem; dół luźnego znacznika unosi się po stronie cofniętej ręki. Odczyt na oko, nie pomiar.
- LUKA: nie znaleziono pomiaru opóźnienia i częstości bujania dołu koszulki piłkarskiej ani przylegania mokrego stroju (szukane 2.01.2027). Do czasu źródła sprężyna zostaje MODELEM, dobieranym do nagrań meczowych oglądanych klatka po klatce przed krokiem 1.
