# Paczka P8 (pkt 42) — twarze prawdziwych osób na podobieństwo

W grze **nie ma prawdziwych zdjęć**. Zdjęcia na wolnych licencjach (Wikimedia Commons, katalog zbieracza poza repozytorium)
są tylko **wzorem**: z każdego skaner twarzy gry (ten sam silnik co w kreatorach — `ui/skaner/detektor.ts` → punkty twarzy,
`engine/skanerTwarzy.skanujTwarz` + `ui/skaner/adapter.opcjeSkanu`) liczy parametry edytora wyglądu. Do gry trafiają tylko
liczby: `src/data/twarzeRealne.ts` (2 znaki na pole, ok. 94 znaki na osobę).

## Uruchomienie (także po dociągnięciu zdjęć)

```bash
cd gra-menedzer
npx tsx scripts/paczka-p8/twarze.ts            # skanuje tylko nowe/zmienione zdjęcia, przebudowuje dane, atrybucje i luki
npx tsx scripts/paczka-p8/tester.ts            # testy paczki
npx tsx scripts/paczka-p8/porownaj.ts id1,id2 [--poprzednie stare.json] [--kolaz] [--wyjscie dir]  # wzór | gra | poprzednia → scratchpad
```

Narzędzie czyta aktualny `katalog.json` i `stan/pobrane.json` (osoby już pobrane, których zbieracz nie dopisał do katalogu, są
uzupełniane tą samą regułą). Wyniki skanów (same liczby) są w `scratchpad/p8_cache/skany.json` — nie łączy się z siecią.
Opcje: `--katalog <dir>`, `--od-nowa`, `--tylko id1,id2`, `--bez-detekcji`, `--sprawdz` (porównanie danych w repozytorium z wynikiem).

## Dopasowanie osoby

- klucz = imię i nazwisko jak w danych gry (`normNazwy`), tylko osoby oznaczone w grze jako realne (`z.realny`, `trenerReal`);
- data urodzenia z katalogu musi zgadzać się z danymi gry; imiennicy (różne daty), imiennik-junior, imiennik sędziego → pominięci;
- juniorzy (< 18 lat na 1.07.2026) i zawodnicy bez daty urodzenia → pominięci (twarz generowana);
- zdjęcia przypisane w katalogu tylko po etykiecie (bez daty urodzenia) — tylko trenerzy pierwszych drużyn; asystenci/sztab → pominięci;
- sędziowie PZPN: klucz = DNA sędziego szczebla centralnego (`dnaOsoby("sedzia", "Imię Nazwisko|centralny")`), pole `twarzZdjecieId`
  w obsadzie (`generatorSedziow/obsada.osobaRealna`) = `wzor:<dna>`.
- P15: polski sędzia z list KS PZPN w pucharach UEFA (`generatorSedziow/uefa.ts`) ma to samo DNA co w obsadzie krajowej — ta sama twarz z wzoru.
- Pominięci → `docs/LUKI_P8.txt` (sekcja generowana).

## Runda 3 skanera: korekta zdjęć prawdziwych

Skaner był strojony na renderach naszej głowy. Na zdjęciach z boiska (światło, odblaski, perspektywa) jego klasyfikatory
fryzury i zarostu oraz balans bieli działały słabo (przegląd ręczny 161 zdjęć: „kręcone włosy” u 88% osób, karnacja ±1,4).
`korekta.ts` bierze te same cechy obrazu, które liczy skaner, i modele douczone na przeglądzie (`kalibruj.ts` →
`kalibracja-zdjec.json`, same wagi; etykiety przeglądu zostają poza repozytorium):
karnacja (regresja: kolor skóry przed/po korekcie światła, policzki bez odblasków, skóra względem białek oczu — biały punkt
niezależny od ekspozycji, brwi/włosy + rozkład karnacji kraju z `engine/karnacja`; CV MAE ≈ 0,8 wobec 1,4 samego skanera),
kolor włosów (regresja), zarost (sieć skanera `uczSiec` na ciemnieniu wargi/brody/żuchwy/policzków; trafność ≈ 58%),
kształt (runda 4: morfy skanera + tusza i rysy pochodzenia dopasowywane ze zdjęcia, skala z kalibracji na renderach
`kalibruj-ksztalt.ts`, środek = średni odczyt na wszystkich zdjęciach-wzorach, bez ściągania ku średniej). **Fryzura**: długości
ze zdjęć z boiska nie odczytujemy wiarygodnie — najczęstszy styl (`fryzuraWzoru`), nie DNA. Głowa obrócona (ujęcie ¾, do ok. 60°): tylko kolory i zarost,
kształt z DNA, tusza neutralna (szczupły sportowiec). Zdjęcia czarno-białe: bez kolorów.

Kalibracja proporcji (bez zdjęć, rendery głowy gry): `npx tsx scripts/paczka-p8/kalibruj-ksztalt.ts 120`.
Ponowne uczenie po rozszerzeniu przeglądu: `npx tsx scripts/paczka-p8/kalibruj.ts <etykiety.json>`, potem
`npx tsx scripts/paczka-p8/twarze.ts --bez-detekcji`. Zmiana cech pomiaru w `twarze.ts` → podbij `WERSJA_POTOKU` (pełny skan).

## Podpięcie w grze

`ui/three/twarzParametry.parametryTwarzy` → `twarzWzoru(o)` (jedno źródło prawdy dla portretu 2D/3D, karty, konferencji, scen 3D
i meczu). Wzór działa jak wartości z edytora wyglądu (baza), starzenie, stres i ślady kariery dalej z DNA i historii osoby.
Kolejność: dane tekstowe (`data/cechyRealnych`, ręcznie sprawdzone: karnacja, kolor/długość włosów, fryzura, łysienie, zarost, oczy) > wzór ze zdjęcia > DNA — pole wzoru, które podają dane tekstowe, odpada; okulary i tatuaże zawsze z danych tekstowych; pełność twarzy (tusza) z wzoru, a waga i chudość — z BMI, gdy dane je podają.
