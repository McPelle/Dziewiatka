# magazyn (2.1.22, sesja 2)

Magazyn gry w przeglądarce (iPhone Safari / PWA, Android Chrome): trwałość, miejsce, wykrycie wyczyszczenia pamięci offline,
strumieniowe pobieranie zasobów meczu/stadionu z postępem, podpowiedź instalacji na iPhonie. Uzupełnia service worker
(`scripts/paczka/serviceWorker.mjs`: rdzeń wersji, trwała pamięć `dz-pliki`, paczki, `DOCIAGNIJ`) — ta sama pamięć.

## Źródła (KROK 0)

* **Storage Standard (WHATWG):** `navigator.storage.persist()`, `persisted()`, `estimate()` — trwały magazyn i limit miejsca.
* **WebKit, „Updates to Storage Policy” (2023):** Safari 17 — limit ok. 60% dysku dla przeglądarki, obsługa `persist()`;
  aplikacje z ekranu początkowego mają osobny magazyn; dane bez trwałości mogą zostać usunięte po 7 dniach bez interakcji (ITP).
* **Apple — Dodawanie strony do ekranu początkowego** (Safari: Udostępnij › Do ekranu początkowego) — treść podpowiedzi.
* **MDN — Cache API, Service Worker API** — pamięć plików i komunikaty do service workera.

## API

* `strazMagazynu()` — start gry (App.tsx): pamięć `dz-pliki` zniknęła, choć była → `DOCIAGNIJ` do service workera (ciche
  ponowne pobranie; pojedyncze pliki i tak dociąga fetch service workera). Zapisy (IndexedDB) są osobno.
* `poprosOTrwalosc()` — przy pierwszym geście (App.tsx); odmowa nie blokuje gry.
* `stanMagazynu()` — trwałość, użyte / limit / wolne MB.
* `pobierzZasoby(adresy, onPostep)` — dla scen 3D (sesja 4 decyduje CO pobrać wg profilu urządzenia, moduł — JAK i GDZIE);
  `PasekPobierania` — UI postępu.
* `PodpowiedzInstalacji` — menu główne, tylko iOS w Safari (poza ekranem początkowym), raz zamknięta nie wraca.

## Planer prac w bezczynności — `planer.ts` (2.1.22, sesja 2)

Jedno miejsce na ciężką pracę wątku głównego (rendery portretów, strojów i obrazów 3D, rozgrzewka shaderów, porządki).

```ts
import { zaplanuj, wBezczynnosci, PILNE, ZWYKLE, ZALEGLE, stanPlanera } from "../magazyn/planer";
const { wynik, anuluj } = zaplanuj(() => renderuj(), { priorytet: PILNE, ciezka: true, klucz: "portret:123", naEkranie: () => widoczny });
```

- `priorytet`: `PILNE` (ktoś patrzy na zastępnik), `ZWYKLE` (domyślny), `ZALEGLE` (na zapas). W obrębie priorytetu liczy się kolejność dodania.
- `ciezka` (domyślnie true): najwyżej jedna ciężka praca na slot bezczynności i nigdy dwie naraz, także asynchroniczne.
  Lekkie prace (`ciezka: false`) są dobierane, dopóki w slocie zostają ≥ 2 ms.
- `naEkranie`: w trybie słabego profilu (lekka grafika `dz_lekka`, iPhone/iPad, ≤ 4 rdzenie, ≤ 3 GB pamięci) praca czeka, dopóki
  wynik nie jest widoczny. Zaległe czekają, dopóki jest coś pilniejszego.
- `klucz`: druga prośba o to samo dostaje tę samą obietnicę, a wyższy priorytet ją podbija. `anuluj()` kończy obietnicę wynikiem `undefined`.
- `limitMs`: najdłuższe czekanie na bezczynność (timeout `requestIdleCallback`). Domyślnie 300 / 1500 / 5000 ms według priorytetu.
- Safari bez `requestIdleCallback`: klatka animacji + 34 ms przerwy, a slot ma własny termin 12 ms.
  Karta w tle (`document.hidden`) wstrzymuje planer. Ciężka praca, która nie kończy się w 8 s, przestaje blokować kolejkę.
- `KolejkaBezczynnosci` (ui/obraz3d/kolejka.ts: stroje, obrazy przedmiotów i postaci) deleguje do planera.
- Diagnostyka: `window.__dzPlaner` / `stanPlanera()`. Testy: `parytet-trybow (236)`.

Źródła (zachowanie przeglądarek): W3C „Cooperative Scheduling of Background Tasks” (requestIdleCallback, IdleDeadline,
limit 50 ms na slot), WebKit — brak requestIdleCallback w Safari na iOS (stąd zapas klatka + przerwa), HTML Living Standard
(Page Visibility, `visibilityState`).
