# Ubiór 2.4.0 — koszulki okolicznościowe ze źródłem (do zrobienia 1:1)

Prawdziwy klub nosi edycję tylko wtedy, gdy ma ona źródło (`src/engine/generatorBrandinguLig/edycje.ts`, `prawdziwyStroj`). Odczyt źródeł 31.12.2026.

| klub | edycja | wygląd wg źródła | źródło |
|---|---|---|---|
| Górnik Zabrze | barbórkowa 2026/27, mecz z Wisłą Płock 27.11 | czarna, złoty kołnierz polo i mankiety, dawny herb ZKS | footyheadlines.com/1583536015 |
| Lech Poznań | 1956 (70. rocznica Czerwca), czwarty komplet 2026/27 | do obejrzenia | footyheadlines.com/6819276711 |
| Raków Częstochowa | 105 lat („Ave Racovia”) 2026/27 | do obejrzenia | footyheadlines.com/4024082289 |
| Legia Warszawa | 110 lat: trzeci i wyjazdowy komplet 2026/27 | do obejrzenia | footyheadlines.com/0401811471, footyheadlines.com/4948647200 |
| Wisła Kraków | derby z Wieczystą 20.02.2026 (jeden mecz, przed początkiem gry) | bordowa, złote zdobienia, 1906 | wislakrakow.com, 19.02.2026 |

Stan w kodzie (2.01.2027, `src/data/strojeOkolicznosciowe.ts`, test `scripts/stroje-okazje/tester.ts`): Górnik barbórkowy i Cracovia papieski (17.10, mecz z Legią; footyheadlines.com/7631417529) zakładane tylko w meczu ligowym u siebie w swoim terminie, nigdy jako zwykły trzeci. Lech 1956 (ciemny granat z kremem) noszony w Superpucharze 16.07.2026 (lechpoznan.pl, wiadomość 47811) — przed początkiem gry. Raków „Ave Racovia” (ciemna zieleń w prążki, czarny kołnierz, tarcza z „R”) i Wisła Kraków 120 lat (bordo, złoto, biel): nie znaleziono meczu, w którym zespół je nosił — LUKA. Legia 110 lat: zwykły wyjazdowy i trzeci komplet, są w danych.

Luki barw: pięć klubów plaży i ok. 85 klubów niższych lig futsalu (`BARWY_HALI_I_PLAZY` w `src/data/barwy.ts`) — barwy z nazwy, MODEL.
