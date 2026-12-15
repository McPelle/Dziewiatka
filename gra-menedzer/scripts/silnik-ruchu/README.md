# Silnik ruchu meczu 3D — łatka 1.7, część 1: ruch i animacje

Cel: koniec „kartoniady” (sztywne postacie, nienaturalny ruch). Animacje są oryginalne: klipy z generatora ruchu
(`scripts/silnik`), studia ruchu (`scripts/studio-ruchu`, model biomechaniczny + wolny mocap CMU) i warstwy proceduralne
w grze. Bez Mixamo, bez animacji z innych gier.

## Przyczyny sztywności (inwentaryzacja przed 1.7)

| przyczyna | gdzie | skutek |
|---|---|---|
| prędkość do celu liniowa w odległości (`v = min(vmax, 1,6·d)`) | `Mecz3D` | blok przesuwa się z piłką → każdy zawodnik wiecznie „pełznie” 0,2–0,5 m/s, stopy ślizgają się w pozie stania |
| obrót wykładniczy w miejscu (`obrocDo`, 9/s) bez kroków | `Mecz3D` + lokomocja | stojący obraca się za piłką na sztywnych nogach jak tektura |
| tryb ciała (na piłkę / w kierunku biegu) na jednym progu 1 m/s, bieg tyłem jako przełącznik | `Mecz3D`, `lokomocjaGen` | migotanie kierunku ciała, skok klipu tyłem ↔ trucht |
| przyspieszenie stałe, skręt bez limitu dośrodkowego | `Mecz3D` | sprinter skręca w miejscu, start i hamowanie „z gumy” |
| lustro lewonożnych (`scale.x = −1`) włączane w chwili akcji | `animujModel` | wygasający krok przeskakuje na drugą nogę na starcie i końcu strzału/podania |
| dalekie szkielety liczone co 2./3. klatkę wszystkie w TEJ SAMEJ klatce, próg z odległości (nie z wielkości w kadrze) | `klatkaRig` | na telefonie (limit 30 kl./s) kończyny ~10 Hz przy płynnie sunącym ciele; skoki kosztu co 3. klatkę; zbliżenie TV traktowane jak daleki plan |
| IK stóp wyłączone na telefonie (oszczędność ≥ 1) | `stopyIK` | stopy ślizgają się w zbliżeniach na telefonie |
| głowa nie śledzi piłki | — | „martwe” spojrzenie |
| prowadzenie piłki: piłka wahadłem 0,6–1,3 m przed zawodnikiem w rytmie zegara 1,8 Hz | `Mecz3D` | dotknięcia niezgrane z krokami, piłka „na gumce” |

## Co robi 1.7

* **`src/ui/three/ruch3d/sterowanie.ts`** (czysty moduł): strefa martwa z histerezą, dobieg z profilem hamowania `v = √(2ad)`,
  przyspieszenie malejące z prędkością i z bezwładnością sylwetki, ograniczone przyspieszenie dośrodkowe (łuk), obrót ciała
  sprężyną krytycznie tłumioną z limitem prędkości kątowej, tryb ciała z histerezą (bieg tyłem / krok dostawny przodem do piłki).
* **`pilkarzModel.lokomocjaGen`**: ciągłe mieszanie przód / bok / tył z lokalnego kierunku ruchu, kroki w miejscu przy obrocie
  (faza kroku z łuku stóp, krok dostawny w stronę obrotu), lustro lewonożnych z przesunięciem fazy o pół cyklu i zdejmowane po
  wygaśnięciu akcji.
* **`patrzGlowa`**: szyja (40%) i głowa śledzą piłkę z limitami i wygładzeniem; obrót liczony w świecie z kierunku twarzy kości
  głowy (bez założeń o osiach rigu); w akcjach głowę prowadzi klip.
* **LOD szkieletów**: odległość „ekranowa” (zoom obiektywu), fazy pominięć rozłożone na postacie; IK stóp na telefonie dla
  postaci bardzo blisko kamery.
* **Prowadzenie piłki**: dotknięcie w fazie wymachu nogi wiodącej (lewonożni lewą), toczenie z oporem murawy, siła dotknięcia
  z prędkości i długości kroku, „smycz” bezpieczeństwa.

## Testy

```bash
npx tsx scripts/silnik-ruchu/tester.ts                       # fizyka sterowania (strefa martwa, dobieg, łuk, obrót, bieg tyłem)
bash scripts/studio-grafiki/szybki.sh <build>                # szybki build strony
node scripts/studio-meczu/plynnosc.mjs --strona <build> --profile iphone,android   # FPS, czas klatki, koszt szkieletów (rigi_ms)
node scripts/studio-meczu/klatki.mjs --strona <build> --wyjscie <kat> --kamery zawodnik,blisko --wideo   # klatki/wideo 30 kl./s
node scripts/studio-meczu/ruch.mjs --strona <build>          # skoki / szarpnięcia pozycji postaci
```

## Wspólny moduł (kariera menedżera i kariera zawodnika, 2.0.x)

Silnik ruchu nie zakłada menedżerskiej kamery ani sterowania. `src/ui/three/ruch3d/sledzenie.ts`: `ustawSledzonego(id)`
(kamera „Kamera zawodnika” trzyma się wybranego, jego szkielet ma pełną jakość animacji bez względu na odległość),
`stanZawodnika(id)` (pozycja, prędkość, kąt ciała, ω, tryb ciała — pod kamerę z oczu zawodnika w 2.0.3) oraz
`sterowanieZewnetrzne(id, cel)` (cel ruchu od gracza zamiast z symulacji; fizyka biegu i animacje te same).

## Status (wstrzymane 2026-12-15 — przed 1.7 idą łatki 2.0.x kariery zawodnika)

Zrobione (gałąź `claude/latka17-silnik3d`, etapy 1–4):
- pomiar kosztu szkieletów (`rigi_ms/rigi_n/rigi_pominiete`) i klatki w czasie wirtualnym (`scripts/studio-meczu/klatki.mjs`, `animacja.mjs`);
- `src/ui/three/ruch3d/sterowanie.ts` — przyspieszenie/hamowanie z profilem dojazdu, obrót sprężyną krytycznie tłumioną, histereza, hamowanie pod klipem akcji;
- mieszanie lokomocji wg prędkości i kierunku (przód/tyłem/bokiem, obrót w miejscu), głowa na piłkę ze skanowaniem, IK stóp z bliska, LOD szkieletów z rozłożeniem pomijania, poprawka lustra lewonożnych;
- prowadzenie piłki zsynchronizowane z fazą kroku;
- `src/ui/three/ruch3d/sledzenie.ts` — API śledzenia/sterowania wybranym zawodnikiem (pod 2.0.3).
- wyniki: szarpnięcia obrotu 2,29% → 0,13%, pełzanie 0,29% → 0,16%; iPhone (CPU 4×, SwiftShader) p95 463 → 374 ms, szkielety 4,97 → 3,86 ms/klatkę.

Zostaje do wznowienia 1.7:
- pomiar Android przed/po do powtórki na nieobciążonej maszynie; klatki „po” z rozgrywką do `zrzuty_17/po` (ostatni przebieg złapał pauzę przy rozpoczęciu);
- warstwy akcji (góra/dół ciała), root motion wślizgu i upadku, cieszynka w ruchu;
- lustrzane klipy zamiast `scale.x = -1`, dopasowanie ruchu (motion matching) przez `dopasowanieRuchu`;
- lepsza metryka poślizgu stóp (obecna zawyżona w biegu);
- znane, niezwiązane z 1.7: 2 porażki testera mecz-aaa („kamera operatora płynniejsza niż dawny lerp”) były już przed zmianami.
