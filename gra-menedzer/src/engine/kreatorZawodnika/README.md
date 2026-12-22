# Kreator zawodnika — audyt i API 3D (sesja 6, obszar B, 22.12)

Kreator zawodnika ma już (łatki 2.1.10–2.1.14) wszystkie pozycje z listy obszaru B — dane i UI w kreatorze kariery zawodnika
(`ui/zawodnik/KreatorZawodnika.tsx`: kroki Osobowość, Twarz, Wygląd) i w „Stwórz zawodnika” menedżera (`ui/EdytorZawodnika.tsx`) —
ten sam edytor tożsamości (`ui/zawodnik/EdytorTozsamosci.tsx`) i ten sam edytor wyglądu (`ui/zawodnik/EdytorWygladu.tsx`).
Sesja 6 nie robi drugiej wersji: dokłada jedno zapytanie dla sceny 3D (`api3d.ts: profil3dZawodnika`, `cieszynkaNaGol`) i strażnika
parytetu (189).

| pozycja z listy B | dane / działanie | UI (oba kreatory) | dla 3D | źródło faktów |
|---|---|---|---|---|
| cel kariery | `tozsamosc` CELE (5 celów × 4 etapy, nagrody) | Osobowość | — | model gry (README `engine/tozsamosc`) |
| pochodzenie | miasto/województwo z klubów świata, klub młodzieżowy | Osobowość | — | dane gry (miasta klubów) |
| ścieżka startu | akademia / późny talent / powrót z zagranicy | Osobowość | — | model gry |
| agent i rodzina | `WPLYW_AGENTA`, `WPLYW_RODZINY` (rynek, „Życie”) | Osobowość | — | model gry |
| charakter | lider / cichy / porywczy / showman (kartki, kapitan, rozmowy) | Osobowość | `profil3d.charakter` | model gry |
| rytuały | 9 rytuałów, opanowanie +1/+2, tunel, raport dnia | Osobowość | `rytual.gest3d`, `ostatniZTunelu` | model gry |
| styl gry | 7 stylów, `wplywStylu` w obu silnikach | Osobowość | `profil3d.styl` | model gry |
| cieszynki | 10 opisów, wybór 1–4 + ulubiona | Osobowość | `cieszynki[].id3d`, `cieszynkaNaGol` (animacje — sesja 4/5) | własne opisy |
| porównanie przed/po | przełącznik „⇆ Przed / po” nad podglądem | Wygląd | — | — |
| poza portretu | `kartaPoza` (spokojna, uśmiech, zadziorna, skupiona), `kartaTlo` | Wygląd → Karta | `wyglad.kartaPoza` | — |
| korki | podeszwa FG/SG/AG/TF/MG/IC wg nawierzchni (`generatorKorkow/podeszwa`), cholewka z kołnierzem / bez, kolorystyka | Wygląd → Sprzęt | `wyglad.podeszwa/cholewka`, `sprzet.korkiKolor` | kategorie podeszew producentów (README `generatorKorkow`) |
| rękawice (krój) | płaski / negatyw / rolowany, kolor | Wygląd → Sprzęt | `wyglad.rekawiceKroj`, `sprzet.rekawiceKolor` | terminologia producentów: flat, negative, roll finger (Reusch „Glove Technologies”, przewodniki Unisport, The One Glove) — **brak kroju hybrydowego** (propozycja dla sesji 5) |
| taśmy | tejpy: nadgarstki / palce / łydka / udo, bandaż, frotki | Wygląd → Sprzęt / Detale | `sprzet.tejpy`, `sprzet.bandaz` | IFAB Przepis 4 (taśma na getrach w kolorze getrów — `generatorUbioru: kolorBielizny().tasma`) |
| tatuaże | miejsce, wielkość, motyw (+ przedramiona) | Wygląd → Detale | `wyglad.tatuaz*` | IFAB Przepis 4 nie zabrania |
| fryzura meczowa | opaska / gumka / kok / warkoczyki | Wygląd → Detale | `wyglad.fryzuraMecz` | — |
| biżuteria | „zdejmowana na mecz”, kontrola sprzętu przed meczem | Wygląd → Detale | — | IFAB Przepis 4 (biżuteria zakazana; zaklejanie taśmą niedozwolone) |

## Do sprawdzenia przez innych (zgłoszone)
* Sesja 5: czy model 3D w meczu nie pokazuje kolczyka z „Detale” (`ui/three/twarzParametry.ts` — kolczyk z wyglądu) — Przepis 4.
* Sesja 4/5: animacje cieszynek (`id3d`) i gesty rytuałów (`gest3d`) w scenie — API gotowe (`profil3dZawodnika`).
* Sesja 5: krój rękawic „hybryda” (negatyw + rolowane palce) — istnieje u producentów; dodamy do kreatora, gdy model go narysuje.
