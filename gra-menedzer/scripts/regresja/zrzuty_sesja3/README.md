# Zrzuty kontrolne sesji 3 (hala i plaża 3D) — do przeglądu D16

Etap 22e1d090 (nawierzchnie 4K, oznaczenia wg Przepisu 1, bramki wg producentów). 1600 × 734, Chromium (SwiftShader, WebGL),
scena `zbudujObiektFP` bez trybun i budynku (następny etap), światło testowe (niebo + słońce ~30°), nie oświetlenie meczu.

| Plik | Ujęcie |
|---|---|
| hala_przy_bramce.jpg | hala 40 × 20 m, bramka 3 × 2 m (profil 80 × 80, pasy 200 mm, przeciwwagi), pole karne |
| hala_z_gory.jpg | całe boisko: łuki rożne, kreski 8 × 40 cm, znaczniki 10 m, strefy zmian |
| hala_parkiet_zblizenie.jpg | parkiet z bliska (deski 129 mm × 3,7 m z dwóch rzędów klepek) |
| hala_naroznik.jpg | narożnik: łuk r 25 cm, kreska rożna poza boiskiem |
| plaza_przy_bramce.jpg | bramka 5,5 × 2,2 m (owal 120 × 100, żółta, siatka 120 mm), taśma 10 cm |
| plaza_z_gory.jpg | boisko 36 × 27 m: bez linii środkowej i pola karnego — 10 chorągiewek, znaczniki |
| plaza_naroznik.jpg | piasek z bliska: górki, dołki, zmarszczki, taśma na nierównościach |

## Przedmecz nowej sceny 3D (2.1.25): tunel, wyjście, szpaler

Sekwencja przedmeczowa `src/ui/mecz3d/przedmecz/` w prawdziwym `MeczGrany3D` (harness sesji 4: `scripts/mecz3d/harness.tsx`,
świat „Zrzuty 3D”, Lech Poznań – Cracovia, PKO BP Ekstraklasa, 1. kolejka, Enea Stadion). Na hali: ścieżka hali harnessu
(`#hala=futsal`, obiekt testowy bez trybun). Okno iPhone Pro Max poziomo (956 × 440 pt) przy DPR 1,34, czyli 1281 × 590 JPG.
Chromium z SwiftShader (WebGL). Stop-klatka przez `window.__przedmecz.stop` (z `localStorage dz_przedmecz=1`) w ustalonej
części ujęcia: tunel 55%, wyjście 60%, szpaler 45%.

    node scripts/regresja/zrzuty_sesja3/zrob.mjs [--wyj katalog] [--tylko dzien,noc,hala] [--dodatkowe]

`--dodatkowe` zapisuje też przejście, oba składy i losowanie stron (tych plików nie ma w repo).

| Plik | Ujęcie |
|---|---|
| dzien_tunel.jpg / noc_tunel.jpg | za plecami kolumn w korytarzu tunelu: sędziowie przy wylocie, kapitanowie i drużyny, dzieci z eskorty przy zawodnikach |
| dzien_wyjscie.jpg / noc_wyjscie.jpg | nisko z boku wylotu: drużyny z dziećmi wychodzą na płytę, belka z herbami i nazwami („PKO BP EKSTRAKLASA · 1. KOLEJKA”) |
| dzien_szpaler.jpg / noc_szpaler.jpg | przejazd kamery wzdłuż szeregu: bramkarz, kapitan Lecha z dzieckiem, czterech sędziów, goście |
| hala_tunel.jpg | hala: krótki korytarz za drzwiami w narożniku (bez eskorty) |
| hala_wyjscie.jpg | hala: wyjście piątek przez drzwi |
| hala_szpaler.jpg | hala: szereg obu piątek, przejazd kamery |

Dzień to 15:00 w słońcu (`#pogoda=slonce&godz=15:00`), noc to 20:30 przy reflektorach (`#noc=1&godz=20:30`). Tunel jest
zamkniętym korytarzem, więc w dzień i w nocy wygląda tak samo.
