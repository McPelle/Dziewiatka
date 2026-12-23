# Porównanie klatek (zrzut gry ↔ wzorzec „Gry B”, przed ↔ po)

Liczbowa ocena wyglądu meczu 3D: nasz zrzut porównany z klatką wzorca albo dwa nasze zrzuty (zapadka jakości).
Python 3 + **Pillow** + **numpy** (obie biblioteki darmowe, licencje HPND/BSD). Metryki są napisane w skrypcie
(bez scikit-image).

**Klatek wzorca nie ma w repo i nie wolno ich tu dodawać.** Narzędzie czyta je z katalogu podanego w
`--katalog-wzorca DIR` albo w zmiennej `DZIEWIATKA_WZORZEC`. Pliki nazywają się `N1.jpg` … `N14.jpg`.
Każdy plik to arkusz 3×4 kafli (480×220, w lewym górnym rogu znacznik czasu). Kafel wybiera się jako `N:K`
(K = 1…12, liczone wierszami). Górne 24 px kafla, czyli pasek ze znacznikiem czasu, są odcinane
(`arkusz.obetnij_gore_kafla_px`).

## Uruchomienie

```bash
cd gra-menedzer/scripts/porownanie-klatek
export DZIEWIATKA_WZORZEC=/ścieżka/do/wzorca/m

# 1) nasz zrzut ↔ kafel 2 arkusza N1
python3 porownaj.py zrzut.png --wzorzec 1:2

# tylko murawa: wycinek naszego zrzutu i wycinek kafla (x,y,w,h w px albo ułamkach 0..1)
python3 porownaj.py zrzut.png --wzorzec 1:2 --wycinek 0.2,0.55,0.6,0.4 --wycinek-wzorca 0.2,0,0.45,0.6

# 2) przed ↔ po (zapadka): bez wzorca liczy się kierunek metryki, z wzorcem „lepiej” = bliżej wzorca
python3 porownaj.py --przed stary.png --po nowy.png
python3 porownaj.py --przed stary.png --po nowy.png --wzorzec 1:2 --json wynik.json

# kalibracja: tabela metryk dla kafli wzorca i dowolnych zrzutów, ze średnią i rozrzutem
python3 kalibruj.py --kafle 1:2,1:3,1:4,7:3 zrzuty/*.png
```

Cięższe serie (dziesiątki zrzutów) uruchamiaj pod `flock <scratchpad>/ciezkie.lock nice -n 19 …`.
Pojedyncze porównanie trwa poniżej 1 s.

Na stdout trafia JSON: metryki obu obrazów, różnice, `werdykty`, lista `gorzej` i `kod_wyjscia`. Na stderr idzie
jedna czytelna linia (przy `--cicho` zamiast JSON-a, na stdout):

```
[wzorzec N1:2] 07_zGory.png SSIM=0.372= | jasn-79.3! odch-5.5= p95-85.4! nas+23.9! H+19.2! … | GORZEJ: jasnosc_srednia,…
```

Liczba przy skrócie to różnica (nasz − wzorzec albo po − przed). Znak na końcu to werdykt:
`+` lepiej, `=` tak samo, `!` gorzej, `~` zmiana (bez wzorca i bez kierunku, nie powoduje błędu).

**Kod wyjścia:** 0 = nic gorzej, 1 = co najmniej jedna metryka „gorzej”, 2 = błąd wywołania lub brak pliku.

## Co znaczą liczby

| metryka (skrót) | jak liczona | kierunek |
|---|---|---|
| `ssim` (SSIM) | SSIM na luminancji, okno Gaussa σ=1,5. Oba obrazy wspólnie kadrowane do proporcji odniesienia i skalowane do szerokości 480 px (`--dopasowanie rozciagnij` zamiast kadrowania). Między różnymi grami to tylko podobieństwo układu kadru | progi `ssim_wzorzec` |
| `jasnosc_srednia/odchylenie/p5/p50/p95` (jasn, odch, p5, p95) | histogram luminancji 0..255 | bliżej wzorca |
| `nasycenie` (nas), `wartosc_hsv` (V) | średnie S i V z HSV, w % | bliżej |
| `odcien` (H) | kołowa średnia odcienia ważona nasyceniem, w stopniach (murawa wzorca ≈ 95°, czyli żółtawa zieleń) | bliżej |
| `balans_czerwony/niebieski` (R-Y, B-Y) | średnie R−Y i B−Y (0..255). Ujemne B-Y oznacza cieplej, mniej niebieskiego | bliżej |
| `ostrosc` (ostr) | wariancja Laplasjanu na obrazie we wspólnym rozmiarze. Tolerancja względna, w % | bliżej |
| `schodkowatosc` (schodki) | aliasing na najmocniejszych 4% krawędzi, liczony w **natywnej** rozdzielczości: średnia z „skoku” (część rozpiętości jasności w profilu ±2 px przypadająca na jeden piksel) i niespójności kierunku gradientu w oknie 5×5; 0 = gładko, 100 = same schodki | mniej = lepiej |
| `kontrast_lokalny` (kontr) | średnie odchylenie jasności w oknie 9×9. Tolerancja względna, w % | bliżej |

Pola pomocnicze (`schodkowatosc_skok`, `schodkowatosc_niespojnosc`) są w JSON-ie, ale nie dostają werdyktu.

## Kalibracja (23.12.2026)

**Syntetyczny test schodków** (białe linie i okręgi na zieleni, 480×270): bez wygładzania wynik 58,0;
supersampling 2× daje 34,6, a 4× daje 26,8. Miara rozróżnia więc wygładzanie.

**Kafle rozgrywki wzorca** (N1:2,3,4,6,7,8,9 i N7:3,4,5,6,11; cały kafel z HUD-em):

| | jasn | odch | p5 | p95 | nas | V | H | R-Y | B-Y | ostr | schodki | kontr |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| średnia | 116,6 | 19,9 | 84,0 | 134,9 | 67,1 | 57,0 | 94,8 | −27,7 | −67,7 | 813 | 43,5 | 8,6 |
| rozrzut | 1,9 | 2,5 | 10,1 | 1,2 | 1,0 | 0,7 | 1,9 | 3,2 | 2,8 | 175 | 2,3 | 1,0 |

**Nasze zrzuty kamer** (`mecz3d_otoczenie/po/b`: tv, ławka, za bramką, trybuna, sektor gości, barierka,
z góry; 740×462): średnio jasn 76, odch 44, nas 61, H 112°, B-Y −22, ostr 2029, schodki 45,5, kontr 15,4.
Wniosek: nasza murawa jest wyraźnie ciemniejsza (o 50–80 jasności), bardziej niebiesko-zielona
(H o +15…+35°, B-Y o +35…+45) i przy kamerach z otoczeniem bardziej kontrastowa. To realna różnica, którą
widać też gołym okiem. Wycinek samej murawy (`07_zGory` ↔ N1:2) daje werdykt „gorzej” w jasności, nasyceniu,
odcieniu i balansie niebieskim.

**Szum przed/po:** kolejne klatki tej samej sceny (`k_fala_0…5`) różnią się o ≤0,3 jasności, ≤0,5 schodków
i ≤1,4° odcienia; ostrość waha się o ±50 (ok. 5%). Kontrola „wzorzec ↔ wzorzec” (N1:3 ↔ N7:3) daje OK
we wszystkich metrykach.

**Progi** (`progi.json`): `tolerancja_wzorzec` to ok. 3–5× rozrzut między podobnymi kaflami wzorca
(jasn ±10, H ±8°, nas ±6, schodki +4, ostr ±60%, kontr ±35%). `tolerancja_zmiana` to ok. 3× szum kolejnych
klatek (jasn ±1,5, schodki ±2, ostr ±15%, kontr ±5%). SSIM względem wzorca: < 0,15 daje „gorzej”,
≥ 0,6 daje „lepiej”. SSIM przed/po ≥ 0,97 oznacza „tak samo” (inaczej „zmiana”, bez błędu).

## Ograniczenia

- Wzorzec to klatki z filmu: kompresja JPEG, skalowanie i nałożony HUD. Metryki ostrości i schodków na
  wzorcu są przez to zawyżone albo zaszumione. Najpewniejsze porównania to wycinki bez HUD-u (murawa, postać).
- `schodkowatosc` zależy od rozdzielczości i treści (więcej poziomych i pionowych linii daje inny wynik).
  Przed/po porównuj tylko zrzuty tej samej kamery i sceny w tym samym rozmiarze i DPR, najlepiej
  deterministyczne (stały seed i moment meczu). Inaczej różnice w treści przeważą nad zmianą jakości.
- SSIM między naszą grą a Grą B mierzy tylko zgodność układu kadru, nie jakość.
- Kolor liczony jest w sRGB bez korekcji gamma i bez percepcyjnego ΔE. Wystarcza to do trendów, ale nie do
  dokładnej kolorymetrii.
