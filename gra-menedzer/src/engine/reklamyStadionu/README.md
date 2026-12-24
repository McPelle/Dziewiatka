# Reklamy na stadionie i bandy LED (sesja 7, #75)

| plik | co robi |
|---|---|
| `index.ts` | plan nośników reklam stadionu (umowy sponsorów klubu z `generatorReklamStroju`) |
| `bandyTV.ts` | bandy w transmisji wg szczebla i rozgrywek: LED / statyczne / banery, lista marek i plansz, stadion „czysty” |
| `ledTresc.ts` | treść systemu LED w meczu: rotacja z czasami ekspozycji, treść przy golu |

## Mechanika gry (nie fakt o świecie)
- **Rotacja LED.** Marka z droższą umową w systemie sponsorów gry świeci dłużej. Czas to 5 s × √(wartość / średnia), w granicach 4–12 s. Plansze ligi i klubu mają 5 s.
- **Gol.** Na stadionie klubu po golu gospodarzy pojawia się „GOL! NAZWISKO” w barwach klubu strzelca. Gol gości nie pojawia się na LED gospodarzy. Przy samobóju jest sam „GOL!”. Na stadionie „czystym” napis jest w barwach rozgrywek dla obu drużyn.
- **Marki.** Na bandach są wyłącznie wymyślone marki gry. Nie ma prawdziwych logo ani nazw sponsorów tytularnych rozgrywek: na bandzie stoi sama nazwa rozgrywek.

## KROK 0: przepisy (organ i źródło)
- **„Clean stadium” w Lidze Mistrzów.** Organ: UEFA. Źródło: *Regulations of the UEFA Champions League 2026/27* (cykl 2024–27).
  - Art. 73.01: od rundy play-off gospodarz zapewnia „clean stadium” najpóźniej rano dwa dni przed meczem. W strefie wyłączności handlowej nie może być żadnej reklamy poza zatwierdzoną przez UEFA.
  - Art. 73.03: dotyczy to także nazwy sponsora stadionu (naming rights).
  - Eliminacje (rundy 1–3) nie są objęte, bo art. 73 obejmuje „UEFA Champions League and play-off matches”.
  - PDF (okólnik RFEF): https://rfef.es/sites/default/files/uefa_ucl_2627.pdf, rozdział XIII.
  - W grze: `generatorReklamStroju/zasady.ts`, LM od `playoff`.
- **System LED w Lidze Mistrzów.** Organ: UEFA. Źródło: ten sam regulamin LM 2026/27.
  - Art. 74.01: system LED w każdym meczu LM i play-off.
  - Art. 74.03: gdy klub nie ma własnego systemu, dostarcza go UEFA.
  - Art. 74.04: jeden ciągły system o długości co najmniej 246 m i wysokości 90 cm, z zamkniętymi narożnikami. Bandy w grze mają wysokość 0,9 m.
- **„Clean stadium” w Lidze Europy.** Organ: UEFA. Źródło: *Regulations of the UEFA Europa League 2026/27*.
  - Art. 72.01 („Commercial exclusive zone requirements – UEFA Europa League”): mecze Ligi Europy wymagają „clean stadium”. Art. 73.07 przypisuje obowiązki operatora LED „as of the league phase”.
  - Art. 73.04: LED o wysokości co najmniej 80 cm, na linii bocznej i liniach bramkowych.
  - https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27/Article-72-Commercial-exclusive-zone-requirements-UEFA-Europa-League-Online
  - W grze: od fazy ligowej. Czy runda play-off LE jest objęta, z tekstu nie wynika jednoznacznie. To luka w raporcie sesji 7.
- **Liga Konferencji** (odczyt 23.12.2026, wersja obowiązująca od 29.07.2026). Regulamin LK 2026/27, art. 70.01: prawa komercyjne meczów eliminacji i rundy play-off należą do związków i klubów („qualifying rights”) — https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-70-Commercial-rights-qualifying-phase-and-play-offs-Online . Art. 72.01: „clean stadium” w meczach LK (strefa wyłączności komercyjnej UEFA) — https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-72-Commercial-exclusive-zone-requirements-UEFA-Conference-League-Online . W grze: play-off LK — nośniki klubu (w tym naming obiektu), od fazy ligowej — czysty stadion (jak LE). Luka zamknięta.
- **STS Puchar Polski od 1/4 finału i Superpuchar.** Organ: PZPN. Źródła w `generatorNaszywek/zrodla.ts` (`pp1213`, `regPP2627`): od 1/4 finału powierzchnie reklamowe stadionu są udostępniane PZPN.
