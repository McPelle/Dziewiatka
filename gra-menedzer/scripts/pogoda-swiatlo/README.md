# Studio pogody i światła (`src/ui/three/pogodaSwiatlo/`)

Realistyczne światło i aura w meczu 3D (`Mecz3D.tsx`) i w tle menu (`Stadion3DMenu.tsx`) — **z daty GRY** (nigdy z zegara
telefonu w meczu), godziny meczu, **szerokości i długości geograficznej miasta klubu** (z `engine/generatorPogody` →
`lokalizacja`) i **pogody dnia z generatora pogody** (ta sama aura co w prognozie, relacji i wyniku). Deterministycznie z
**DNA dnia meczu** = hasz(ziarno pogody świata, nr dnia, obiekt): chmury, kierunek wiatru, porywy, rozkład kropli i zasp.

```bash
cd gra-menedzer
npx tsx scripts/pogoda-swiatlo/tester.ts               # plan sceny dla terminów sezonu i różnych miast + kontrola reguł
npx tsx scripts/pogoda-swiatlo/tester.ts --klub Sandecja
node scripts/pogoda-swiatlo/zrzuty.mjs --strona <build strony> [--scenariusze a,b] [--warianty po,przed]
```

Zrzuty: iPhone (UA, dotyk, 390×844, deviceScaleFactor 1), „Szybki mecz” z `localStorage.dz_studio`
(`data`, `godz`, `jakosc`, `pogodaSwiatlo: { murawa?, oswietlenie?, wylacz? }`) i `dz_zrzuty_warunki` (pogoda, pora).
Wariant `przed` = to samo z wyłączonym studiem — porównanie kosztu klatki (ms, wywołania, trójkąty).

## Moduły

| plik | rola |
|---|---|
| `plan.ts` | `planPogodySwiatla(...)` / `planMeczu(s, klub, data, godz, o)` — czysta logika: słońce (`tv/slonce.ts`, z lat/lon miasta), pora, zachmurzenie, opad (rodzaj, natężenie), wiatr (km/h, porywy, kierunek w układzie sceny), mgła (także jesienna radiacyjna w dolinach/kotlinach z `data/geografiaPogody.ts`), murawa (`profilBoiska`/`stanBoiska`: mokro, kałuże, szron, śnieg, odśnieżona), jupitery (tylko obiekt z masztami: `klub.oswietlenie ?? poziom ≤ 3`), ekspozycja, profil jakości |
| `niebo.ts` | kopuła nieba (1 wywołanie, rysowana na dalekiej płaszczyźnie po bryłach): gradient z wysokości słońca, proceduralne chmury fbm (pokrycie = zachmurzenie, dryf z wiatrem, srebrne brzegi, ciemne podstawy przy opadzie), tarcza i poświata słońca, gwiazdy przy pogodnej nocy, łuna miasta i jupiterów na chmurach |
| `opady.ts` | deszcz (smugi wzdłuż prędkości, pochylone wiatrem, jaśniejsze pod jupiterami), rozbryzgi na murawie wokół kadru, śnieg (płatki z wirowaniem) — wszystko w shaderach, prostopadłościan jedzie z kamerą |
| `wiatr.ts` | flagi kibiców (łańcuchowo dokłada fale do shadera flag z `Mecz3D`) i siatki bramek (wybrzuszenie wg składowej wiatru) w rytmie porywów |
| `index.ts` | `studioPogodySwiatla(...)` (mecz) i `swiatloMenu(...)` (tło menu) |

Słońce, cienie i jupitery w miejscu masztów liczy dalej `tv/oswietlenieTV.ts` — dostaje z planu `lat/lon`, `zachm`
(miękkie, słabe cienie przy zachmurzeniu) i `cienMaks` (telefon: mapa cieni ≤ 1024).

## Reguły

* **Śnieg tylko zimą wg daty gry**: grudzień–luty (≤ 2,5°C), listopad i marzec tylko przy mrozie; poza tym opad = deszcz.
* **Jupitery tylko z masztami**: klasa B / brak `oswietlenie` → spoty wygaszone, mecz przy dziennym świetle (najwyżej szarówka).
  Z masztami: włączone po zmroku, przy słońcu < 9° albo < 22° przy ciężkich chmurach/mgle.
* Mgła jesienna w dolinach/kotlinach (Nowy Sącz, Tarnów, Bydgoszcz, Toruń…): gęstsza, niski płat przy ziemi.
* Murawa: stan z generatora boisk (`mokra`, `kałuże`, `błotnista`…) + natężenie opadu; odśnieżona płyta (podgrzewana /
  sztuczna / ciężki sprzęt) — śnieg tylko wokół i zaspy przy liniach.

## Profile jakości

| profil | krople | płatki | rozbryzgi | oktawy chmur | mapa cieni | zaspy |
|---|---|---|---|---|---|---|
| komputer | 7000 | 9000 | 700 | 5 | 2048 | 64 |
| telefon | 1800 | 4000 | 160 | 3 | 1024 | 32 |
| lekki | 1200 | 1800 | 0 | 2 | 1024 | 16 |

Auto-jakość meczu (0–3) dodatkowo przerzedza opady (×0,65 / ×0,4), wyłącza rozbryzgi < 2 i płaty mgły doliny < 1.
