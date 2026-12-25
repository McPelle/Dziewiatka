# Wyjście z tunelu na plaży wg rangi rozgrywek (2.1.27, prośba gracza G44)

Prawdziwa arena plażowa (harness sesji 3 `scripts/futsalPlaza3d/harnessHali.tsx`, `#hala=plaza`, świat „Zrzuty hali 3D”, KP Łódź –
Bryza Białystok, Ekstraklasa piłki nożnej plażowej, 1. kolejka), przedmecz `src/ui/mecz3d/przedmecz/` (dz_przedmecz = 1, stop-klatka
`window.__przedmecz.stop`). Okno 956 × 440 pt przy DPR 1,34 → JPG 1281 × 590. Zrzuty: `node scripts/regresja/zrzuty_sesja3/plaza_tunel/zrob.mjs`.

| Ranga | Rozgrywki (parametr harnessu) | Kadry |
|---|---|---|
| pełny tunel (9 m, płótno, banery przy wylocie) | finał / turniej finałowy MP / kadra (`#faza=final`) | `pelny_{dzien,wieczor}_{tunel,wyjscie,szpaler}.jpg` |
| krótszy tunel (5 m) | Ekstraklasa, I liga plażowa (`#liga=pEkstra`) | `krotszy_{dzien,wieczor}_{tunel,wyjscie,szpaler}.jpg` |
| brama wejściowa (bez korytarza, bez ujęcia „tunel”) | niższe szczeble / turnieje amatorskie (`#poziom=3`) | `brama_{dzien,wieczor}_{wyjscie,szpaler}.jpg` |

Dzień — 15:00, wieczór — 20:30 (`#noc=1`). Tunel: stelaż z rur, płótno w barwach zawodów (paleta oprawy plaży, własne barwy — bez marek),
napis rozgrywek z danych gry nad wylotem, podest nad piaskiem, mata do linii bocznej (piasek nawiany na końcu), jasny wylot w dzień,
świetlówki nocą; wylot w narożnej przerwie między trybuną po stronie kamery TV a trybuną za linią końcową (obrys areny — test sekcji 100).
Kolumna: sędziowie, kapitan, piątka, rezerwowi z protokołu, bramkarz na końcu (z przodu, gdy jest kapitanem); boso (Przepis 4).
Rezerwowi stoją w drugim rzędzie szeregu. Źródła: FIFA Beach Soccer Laws of the Game 2024/25 (Przepis 3 — 5 na boisku, protokół do 12;
Przepis 4 — boso) nie opisują wyjścia drużyn ani tunelu — rangi, wymiary i barwy pasów to MODEL.

Uwaga do kadrów: tablica wyniku (9:3, 36:00) nad sceną to nakładka MostOprawyFP harnessu (pełna relacja meczu), nie część przedmeczu.
Szpaler wygląda tak samo we wszystkich rangach (ta sama arena i drużyny) — różnią się tunel i wyjście.
