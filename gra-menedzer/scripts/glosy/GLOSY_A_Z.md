# Głosy A–Z — spis mówiących miejsc (generowany: `npx tsx scripts/glosy/spisGlosow.ts scripts/glosy/GLOSY_A_Z.md`)

## Systemy rozmów → ekrany → głos

| System | Co | Ekrany mówiące | Ekrany nieme (bez głosu) |
|---|---|---|---|
| szatnia | Szatnia: prośby do trenera, gesty, głosowanie na kapitana | ui/szatnia/ProsbaDoMenedzera.tsx<br>ui/zawodnik/SzatniaZawodnika.tsx | — |
| rozmowa1na1 | Rozmowy 1:1 (zawodnik, sztab, prezes, agent, lekarz) | — | — |
| rozmowaProsta | Szybka rozmowa z zawodnikiem (pochwała, krytyka, obietnica) | ui/Rozmowa.tsx | — |
| konferencja | Konferencje prasowe przed i po meczu | ui/Konferencja.tsx<br>ui/rozglos/Wywiad3D.tsx | — |
| odprawa | Odprawa asystenta (taktyka przed meczem) | — | — |
| przemowaPrzed | Szatnia przed meczem: rozmowy przy przebieraniu i mowa trenera | ui/PrzedMeczem.tsx | — |
| przerwa | Mowa w przerwie meczu | — | — |
| zarzad | Zarząd i prezes: kwartalne spotkania, budżet | — | — |
| negocjacje | Negocjacje kontraktów i transferów | — | — |
| sponsor | Negocjacje ze sponsorami i sponsor sprzętowy zawodnika | — | — |
| sztab | Rozmowy ze sztabem | — | — |
| media | Media i wywiady | ui/Konferencja.tsx<br>ui/rozglos/Wywiad3D.tsx | — |
| kibice | Kibice | — | — |
| agent | Agent zawodnika | — | — |
| testy | Testy zawodników | — | ui/SkautPanel.tsx<br>ui/Transfery.tsx |
| prezentacja | Prezentacja nowego zawodnika | ui/Prezentacja.tsx | — |
| gieldaPlotek | Giełda plotek transferowych | — | — |
| izbaPzpn | Spory w Izbie PZPN | — | — |
| kadra | Kadra: powołania, lista rezerwowa, decyzja klubu | — | — |
| meczZawodnika | Mecz z oczu zawodnika: podpowiedzi z ławki, okrzyki kolegów, wywiad przy linii | — | — |
| koniecKariery | Koniec kariery: rozmowa z zarządem, pożegnanie z kibicami, ceremonia, życie po karierze | — | — |
| smaczki | Smaczki: szkoła, dieta i sen, fizjo, rodzina i agent, plebiscyty, rekordy, Galeria Sław, kontrole, życie prywatne, praca, dojazdy, pieniądze, lokalne media, festyny | — | — |
| zyciePilkarza | Życie piłkarza: obozy, trener personalny, kursy, święta, podatki, kadra ZPN, dyscyplina, testy, wyjazdy, oferty, boisko, sponsorzy lokalni, rytuały, szatnia, po 35 | — | — |
| halaPlaza | Futsal i piłka plażowa: zgoda klubu, mecze, turnieje, powołania do kadr | — | — |

## Wywołania mow() (rola głosu)

| Plik | Rola |
|---|---|
| ui/CeremoniaPucharu3D.tsx | `"spiker"` |
| ui/Konferencja.tsx | `"dziennikarz"` |
| ui/Konferencja.tsx | `"trener"` |
| ui/MeczNaZywo.tsx | `"trener"` |
| ui/MeczNaZywo.tsx | `"komentator"` |
| ui/MeczNaZywo.tsx | `"spiker"` |
| ui/MeczNaZywo.tsx | `"kibice"` |
| ui/MeczNaZywo.tsx | `świetna robota. Tak trzymać!"` |
| ui/PodsumowanieSezonu.tsx | `"komentator"` |
| ui/PrzedMeczem.tsx | `q.id === "trener" ? "trener" : "zawodnik"` |
| ui/PrzedMeczem.tsx | `"trener"` |
| ui/Rozmowa.tsx | `"trener"` |
| ui/Rozmowa.tsx | `ROLA_GLOSU_ROZMOWCY[r.rola] ?? "zawodnik"` |
| ui/TreningNaZywo.tsx | `"trener"` |
| ui/komentarz3d/glosKomentatora.ts | `"komentator"` |
| ui/rozglos/Wywiad3D.tsx | `"dziennikarz"` |
| ui/rozglos/Wywiad3D.tsx | `"zawodnik"` |
| ui/szatnia/Rozmowa3DScena.tsx | `kto` |
| ui/szatnia/RozmowaWidok.tsx | `ROLA_GLOSU_LINII[l.kto]` |
| ui/three/Mecz3D.tsx | `"spiker"` |
| ui/three/Trofea3D.tsx | `"spiker"` |
| ui/three/glos.ts | `rola: Rola` |

## Barwa roli rozmówcy (generator rozmów → rola głosu)

| Rozmówca | Głos |
|---|---|
| zawodnik | zawodnik |
| asystent | sztab |
| bramkarzy | sztab |
| fizjo | sztab |
| kondycja | sztab |
| skaut | sztab |
| analityk | sztab |
| lekarz | sztab |
| kierownik | sztab |
| prezes | prezes |
| agent | sztab |
| dziennikarz | dziennikarz |
| kibic | kibic |
| sedzia | sedzia |
| rywalTrener | trener |

## Sprawdzone (import modułu rozmów bez kwestii albo głos w rodzicu)

- ui/KapitanowieWybor.tsx — wyniki głosowania na kapitana (dane, bez kwestii)
- ui/szatnia/PanelSzatni.tsx — dane szatni; kwestie prośby mówi ProsbaDoMenedzera (RozmowaWidok → Odsłuchaj)
- ui/BudzetZarzadu.tsx — liczby budżetu sezonu (bez kwestii prezesa)
- ui/three/Prezentacja3D.tsx — animacja ust i wzroku — głos mówi rodzic ui/Prezentacja.tsx

## Do zrobienia (nieme miejsca z kwestiami)

- ui/SkautPanel.tsx — raport z testów zawodnika (kwestie skauta i trenera testów) — tekst
- ui/Transfery.tsx — raport z testów zawodnika na liście transferów — tekst

## Systemy bez własnego ekranu (kwestie trafiają do skrzynki/dziennika — czytane jako wiadomości)

rozmowa1na1, odprawa, przerwa, negocjacje, sponsor, sztab, kibice, agent, gieldaPlotek, izbaPzpn, kadra, meczZawodnika, koniecKariery, smaczki, zyciePilkarza, halaPlaza

## Role głosu bez użycia: tlumacz
