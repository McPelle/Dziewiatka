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
