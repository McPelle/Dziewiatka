// Kod service workera gry (sw.js) — wydzielony z scripts/build-strona.mjs (łatka 1.19), żeby dało się go testować bez budowania
// gry: scripts/latka119a/tester.ts uruchamia go w atrapie przeglądarki (caches, clients, fetch) i mierzy aktywację.
// 1.19 (zgłoszenie: „przycisk działa dopiero po chwili po aktualizacji”): aktywacja nowej wersji NIE przegląda już pamięci
// plików (ok. 4000 herbów i obrazów, jedno usunięcie po drugim). Przeglądarka wstrzymuje WSZYSTKIE zapytania strony (także
// przeładowanie i części JS ekranów otwieranych przyciskami), dopóki trwa „activate” — na iPhonie to kilka sekund martwych
// przycisków zaraz po „Uruchom ponownie”. Teraz: activate = usunięcie starych wersji rdzenia + clients.claim(); porządki
// w dz-pliki idą później, w tle (komunikat DOCIAGNIJ, gdy gra już działa), partiami, bez blokowania zapytań.
/** @param {{ wersja: string, rdzen: string[], start: string[], czesci: string[], zasoby: string[], paczki: [string, string[]][] }} o */
export function kodServiceWorkera({ wersja, rdzen, start, czesci, zasoby, paczki }) {
  return `// Service worker gry „Dziewiątka" — wersja ${wersja} (scripts/paczka/serviceWorker.mjs, opis: scripts/paczka/README.md)
const WERSJA = "dz-rdzen-${wersja}", TRWALE = "dz-pliki"; // TRWALE: pliki z hashem w nazwie — niezmienne, zostają między wersjami
const RDZEN = ${JSON.stringify(rdzen.filter((p) => !/\/(sw\.js|_headers|\.nojekyll)$/.test(p)))};
const START = ${JSON.stringify(start)}; // skrypty startowe tej wersji — pobierane PIERWSZE
const CZESCI = ${JSON.stringify(czesci)};
const ZASOBY = ${JSON.stringify(zasoby)};
const PACZKI = ${JSON.stringify(paczki)}; // [paczka, [pliki w środku]] — patrz scripts/build-strona.mjs, krok 6
const bezw = (p) => new URL(p, self.registration.scope).href;
async function zapewnij(c, lista, rownolegle, stop) {
  const brak = []; for (const p of lista) if (!(await c.match(bezw(p)))) brak.push(p);
  let i = 0, bledy = 0;
  let wstrzymaj = false; // GitHub Pages ogranicza liczbę zapytań — przy 429 przerywamy dociąganie (dokończy się przy kolejnym starcie)
  async function watek() { while (i < brak.length && !wstrzymaj && !(stop && stop())) { const p = brak[i++]; if (await c.match(bezw(p))) continue; /* 1.6.4: mogła je w międzyczasie zapisać strona */ try { const r = await fetch(bezw(p)); if (r.ok) await c.put(bezw(p), r); else { bledy++; if (r.status === 429) { wstrzymaj = true; break; } } } catch (e) { bledy++; if (stop) return; throw e; } if (stop) await new Promise((ok) => setTimeout(ok, 250)); } }
  await Promise.all(Array.from({ length: rownolegle }, watek));
  return bledy;
}
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    // 1.6.4: atomowo — stara wersja działa (jej pamięć nietknięta), dopóki ta nie ma WSZYSTKIEGO; błąd = instalacja od nowa później.
    // Gdy strona właśnie pobiera skrypty startowe (znacznik dz-stan), czekamy (maks. 150 s), żeby nie dzielić łącza 3G na dwa.
    await (await caches.open(WERSJA)).addAll(RDZEN);
    const st = await caches.open("dz-stan");
    for (let n = 0; n < 60; n++) { const m = await st.match(bezw("./__laduje")); if (!m || Date.now() - +(await m.text()) > 15000) break; await new Promise((ok) => setTimeout(ok, 2500)); }
    const c = await caches.open(TRWALE);
    if (await zapewnij(c, START, 1)) throw new Error("nie pobrano skryptów startowych");
    if (await zapewnij(c, CZESCI, 3)) throw new Error("nie pobrano wszystkich części gry");
  })());
});
// 1.19: aktywacja krótka — w tym czasie przeglądarka wstrzymuje każde zapytanie strony (przeładowanie po „Uruchom ponownie”,
// części JS ekranów pod przyciskami). Tylko usunięcie starych wersji rdzenia (kilka całych pamięci naraz — inaczej stary
// index.html mógłby wygrać w caches.match) i przejęcie kart; porządki w dz-pliki (tysiące wpisów) — później, w tle (PORZADKI).
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const stare = (await caches.keys()).filter((k) => k !== WERSJA && k !== TRWALE && k !== "dz-stan" && !/glosy|skaner/.test(k)); // stare wersje (także dawne „dziewiatka-*”; 1.6.4: bez pamięci głosów)
    await Promise.all(stare.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
// 1.19: praca w tle (porządki, rozpakowywanie paczek offline) ustępuje grze — gdy strona właśnie o coś prosi (dotknięty przycisk
// otwiera ekran: część JS, herby, portrety), tło czeka, aż przez SPOKOJ_MS nie będzie nowych zapytań (najdłużej 10 s).
const SPOKOJ_MS = 700; let ostatnieZapytanie = 0;
async function spokoj() { const t0 = Date.now(); while (Date.now() - ostatnieZapytanie < SPOKOJ_MS && Date.now() - t0 < 10000) await new Promise((ok) => setTimeout(ok, 150)); }
// Pliki nieużywane przez tę wersję — partiami po 100, z przerwą, żeby zapytania gry (obrazy, części JS) nie czekały w kolejce.
let porzadkowanie = null;
async function porzadki() {
  const znane = new Set([...CZESCI, ...ZASOBY].map(bezw)); const c = await caches.open(TRWALE);
  const zbedne = (await c.keys()).filter((r) => !znane.has(r.url.split(/[?#]/)[0]) && !znane.has(r.url));
  for (let i = 0; i < zbedne.length; i += 100) { await spokoj(); await Promise.all(zbedne.slice(i, i + 100).map((r) => c.delete(r))); await new Promise((ok) => setTimeout(ok, 30)); }
  return zbedne.length;
}
// Paczki: jedna zapytanie na ok. 2 MB zasobów, po jednej, z przerwą 250 ms; przy 429 lub braku sieci przerwa do następnego startu.
async function dociagnijPaczki(c) {
  for (const [paczka, lista] of PACZKI) {
    await spokoj();
    const brak = []; for (const p of lista) if (!(await c.match(bezw(p)))) brak.push(p);
    if (!brak.length) continue;
    let r; try { r = await fetch(bezw(paczka)); } catch { return; }
    if (r.status === 429) return;
    if (!r.ok) { await zapewnij(c, brak, 1, () => false); continue; } // brak paczki (np. stary serwer) — pojedynczo
    const b = await r.arrayBuffer(), v = new DataView(b);
    if (new TextDecoder().decode(new Uint8Array(b, 0, 4)) !== "DZP1") continue;
    const n = v.getUint32(4, true), spis = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), baza = 8 + n, chce = new Set(brak); let k = 0;
    for (const [p, off, dl, typ] of spis) if (chce.has(p)) { if (++k % 40 === 0) await spokoj(); await c.put(bezw(p), new Response(b.slice(baza + off, baza + off + dl), { headers: { "Content-Type": typ, "Content-Length": String(dl) } })); }
    await new Promise((ok) => setTimeout(ok, 250));
  }
}
// Plik → paczka, w której leży (portrety puli, herby): przy nieudanym pobraniu pojedynczego pliku rozpakowujemy jego paczkę.
const W_PACZCE = new Map(); for (const [paczka, lista] of PACZKI) for (const p of lista) W_PACZCE.set(bezw(p), paczka);
const rozpakowania = new Map();
function rozpakuj(paczka) {
  if (rozpakowania.has(paczka)) return rozpakowania.get(paczka);
  const w = (async () => {
    const r = await fetch(bezw(paczka)); if (!r.ok) throw new Error("paczka " + r.status);
    const b = await r.arrayBuffer(), v = new DataView(b);
    if (new TextDecoder().decode(new Uint8Array(b, 0, 4)) !== "DZP1") throw new Error("paczka: zły format");
    const n = v.getUint32(4, true), spis = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), baza = 8 + n, c = await caches.open(TRWALE);
    for (const [p, off, dl, typ] of spis) await c.put(bezw(p), new Response(b.slice(baza + off, baza + off + dl), { headers: { "Content-Type": typ, "Content-Length": String(dl) } }));
  })();
  rozpakowania.set(paczka, w); w.catch(() => setTimeout(() => rozpakowania.delete(paczka), 15000)); // nieudana — znów za 15 s
  return w;
}
let dociaganie = null;
self.addEventListener("message", (e) => {
  if (e.data === "AKTUALIZUJ") self.skipWaiting();
  if (e.data === "PORZADKI" && !porzadkowanie) { porzadkowanie = porzadki().catch(() => 0).then(() => { porzadkowanie = null; }); e.waitUntil(porzadkowanie); }
  if (e.data === "DOCIAGNIJ" && !dociaganie) { // herby i obrazy na tryb offline — po 3 naraz, w tle; przerwane dokończy się przy następnym starcie
    dociaganie = caches.open(TRWALE).then((c) => dociagnijPaczki(c)).catch(() => {}).then(() => { dociaganie = null; });
    e.waitUntil(dociaganie);
  }
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  ostatnieZapytanie = Date.now();
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") {
    // 1.6.4: ATOMOWA ZMIANA WERSJI. index.html z sieci (świeży) tylko wtedy, gdy WSZYSTKIE jego skrypty startowe są już w pamięci;
    // inaczej zapamiętana, kompletna wersja (gra startuje od razu, także na 3G), a nowa instaluje się w tle — pasek „Nowa wersja”.
    // Bez zapamiętanej wersji (pierwsze uruchomienie, po naprawie) — sieć, ładowanie z postępem w index.html.
    e.respondWith((async () => {
      const zap = (await caches.match(bezw("./index.html"), { ignoreSearch: true })) || (await caches.match(bezw("./")));
      const zSieci = (async () => { const res = await fetch(r); if (!res.ok) throw new Error(String(res.status)); if (!zap) return res;
        const html = await res.clone().text(), skr = [...new Set([...html.matchAll(/\\.\\/_expo\\/static\\/js\\/web\\/[^"'\\s]+\\.js/g)].map((m) => m[0]))];
        for (const s of skr) if (!(await caches.match(bezw(s), { ignoreSearch: true }))) return zap;
        return res; })();
      if (!zap) return zSieci.catch(() => Response.error());
      return Promise.race([zSieci, new Promise((ok) => setTimeout(() => ok(zap), 3500))]).catch(() => zap);
    })());
    return;
  }
  const zPaczki = () => (W_PACZCE.has(r.url.split(/[?#]/)[0]) ? rozpakuj(W_PACZCE.get(r.url.split(/[?#]/)[0])).then(() => caches.match(r, { ignoreSearch: true })) : Promise.resolve(undefined));
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((c) => c || fetch(r).then((res) => {
    const p = new URL(r.url).pathname, s = new URL(self.registration.scope).pathname;
    if (res.ok && p.startsWith(s) && /^(_expo|assets)\\//.test(p.slice(s.length))) { const kopia = res.clone(); caches.open(TRWALE).then((ca) => ca.put(r.url, kopia)); }
    // 429 (GitHub Pages przy wielu małych plikach) albo inny błąd: obraz z paczki zasobów (jedno zapytanie) zamiast pustego miejsca
    if (!res.ok) return zPaczki().then((x) => x || res, () => res);
    return res;
  }, (blad) => zPaczki().then((x) => x || Promise.reject(blad)))));
});
`;
}
