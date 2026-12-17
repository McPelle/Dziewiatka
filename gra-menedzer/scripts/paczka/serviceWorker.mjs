// Kod service workera gry (sw.js) — wydzielony z scripts/build-strona.mjs (łatka 1.19), żeby dało się go testować bez budowania
// gry: scripts/latka119a/tester.ts uruchamia go w atrapie przeglądarki (caches, clients, fetch) i mierzy aktywację.
// 1.19 (zgłoszenie: „przycisk działa dopiero po chwili po aktualizacji”): aktywacja nowej wersji NIE przegląda już pamięci
// plików (ok. 4000 herbów i obrazów, jedno usunięcie po drugim). Przeglądarka wstrzymuje WSZYSTKIE zapytania strony (także
// przeładowanie i części JS ekranów otwieranych przyciskami), dopóki trwa „activate” — na iPhonie to kilka sekund martwych
// przycisków zaraz po „Uruchom ponownie”. Teraz: activate = usunięcie starych wersji rdzenia + clients.claim(); porządki
// w dz-pliki idą później, w tle (komunikat DOCIAGNIJ, gdy gra już działa), partiami, bez blokowania zapytań.
// Łatka „punkt 44” (zgłoszenie: „po nocy z kilkunastoma łatkami gra aktualizuje się poprawka po poprawce, ciągle »Uruchom
// ponownie«”): aktualizacja jednym zamachem — opis całości w scripts/paczka/README.md („Aktualizacja jednym kliknięciem”).
//  • instalacja liczy BRAKUJĄCE bajty (rozmiary plików wpisane w sw.js) i raportuje postęp stronie (postMessage „dz-postep”);
//  • rdzeń (index.html, manifest, ikony, modele 3D) pobierany ZAWSZE świeży (?v=<wersja>, cache: "no-store") — dawniej addAll
//    mógł zapisać w nowej wersji stary index.html z pamięci HTTP przeglądarki (GitHub Pages: max-age=600);
//    plik rdzenia o tym samym skrócie co w innej wersji (także przerwanej instalacji) jest kopiowany z pamięci, nie z sieci;
//  • PRZERWIJ (strona wie o nowszej wersji): instalacja pośredniej wersji kończy się od razu, pobrane pliki zostają (dz-pliki),
//    kolejna instalacja (najnowsza) zaczyna od miejsca, w którym tamta przerwała;
//  • nawigacja = index.html TEJ wersji z jej pamięci (bez wyścigu 3,5 s z siecią): o nowej wersji decyduje strona
//    (wersja-gry.json, scripts/paczka/aktualizacja.js), więc strona i service worker zawsze są tej samej wersji.
/** @param {{ wersja: string, numer?: string, rdzen: (string | [string, number, string])[], start: string[], czesci: string[], zasoby: string[], paczki: [string, string[]][], rozmiary?: Record<string, number> }} o */
export function kodServiceWorkera({ wersja, numer = "", rdzen, start, czesci, zasoby, paczki, rozmiary = {} }) {
  const R = rdzen.map((x) => (Array.isArray(x) ? x : [x, 0, ""])).filter(([p]) => !/\/(sw\.js|_headers|\.nojekyll|wersja-gry\.json)$/.test(p));
  const ROZ = {}; for (const p of czesci) ROZ[p] = rozmiary[p] || 0;
  return `// Service worker gry „Dziewiątka" — wersja ${wersja} (scripts/paczka/serviceWorker.mjs, opis: scripts/paczka/README.md)
const WERSJA = "dz-rdzen-${wersja}", TRWALE = "dz-pliki"; // TRWALE: pliki z hashem w nazwie — niezmienne, zostają między wersjami
const ID = ${JSON.stringify(wersja)}, NUMER = ${JSON.stringify(String(numer))}; // ID = jak „wersja” w wersja-gry.json; NUMER — dla gracza
const RDZEN = ${JSON.stringify(R)}; // [ścieżka, bajty, skrót treści]
const START = ${JSON.stringify(start)}; // skrypty startowe tej wersji — pobierane PIERWSZE
const CZESCI = ${JSON.stringify(czesci)};
const ROZMIARY = ${JSON.stringify(ROZ)}; // bajty części — do paska postępu aktualizacji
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
// ——— instalacja z postępem (łatka „punkt 44”) ———
const postep = { bajty: 0, razem: 0, stan: "czeka" }; // stan: czeka | pobieranie | gotowa | blad | przerwana
let instalacjaTrwa = false, przerwij = false; const wLocie = new Set();
let ostatniKom = 0;
async function oglos(wymus) { // postęp do wszystkich kart gry (także tych pod kontrolą starej wersji)
  const t = Date.now(); if (!wymus && t - ostatniKom < 200) return; ostatniKom = t;
  const kom = { typ: "dz-postep", wersja: ID, numer: NUMER, bajty: Math.min(postep.bajty, postep.razem), razem: postep.razem, stan: postep.stan };
  try { for (const k of await self.clients.matchAll({ includeUncontrolled: true, type: "window" })) k.postMessage(kom); } catch (e) { /* */ }
}
const SKROT = "X-Dz-Skrot";
async function zSkrotem(c, p, h) { const m = await c.match(bezw(p)); return m && m.headers.get(SKROT) === h ? m : null; }
async function zInnejWersji(p, h) { // ten sam plik rdzenia w innej wersji (poprzedniej albo przerwanej instalacji)
  for (const k of await caches.keys()) if (k !== WERSJA && k.startsWith("dz-rdzen-")) { const m = await zSkrotem(await caches.open(k), p, h); if (m) return m; }
  return null;
}
// Jeden plik z siecią: licznik bajtów (wkład pliku do postępu nigdy nie maleje — ponowna próba liczy się od miejsca, w którym
// przerwała poprzednia), zapis do pamięci dopiero CAŁEGO pliku. Wynik: 0 = OK, kod HTTP albo -1 = brak sieci.
const wklad = new Map();
async function pobierzPlik(p, url, cel, klucz, naglowki, init) {
  const k = typeof AbortController !== "undefined" ? new AbortController() : null; if (k) wLocie.add(k);
  let mam = 0; const dodaj = (n) => { mam += n; const w = wklad.get(p) || 0; if (mam > w) { postep.bajty += mam - w; wklad.set(p, mam); } };
  try {
    const r = await fetch(url, Object.assign({ signal: k ? k.signal : undefined }, init || {}));
    if (!r.ok) return r.status;
    let tresc;
    if (r.body && r.body.getReader) {
      const rd = r.body.getReader(), kaw = [];
      for (;;) { const x = await rd.read(); if (x.done) break; kaw.push(x.value); dodaj(x.value.length); oglos(); if (przerwij) throw new Error("przerwana"); }
      tresc = new Blob(kaw, { type: r.headers.get("Content-Type") || "" });
    } else { tresc = await r.blob(); dodaj(tresc.size); }
    const h = new Headers(r.headers); for (const n in naglowki || {}) h.set(n, naglowki[n]);
    h.set("Content-Length", String(tresc.size)); // treść już rozpakowana (gzip serwera) — długość z dysku
    await cel.put(klucz, new Response(tresc, { status: 200, headers: h }));
    return 0;
  } catch (e) { if (przerwij) throw new Error("przerwana"); return -1; }
  finally { if (k) wLocie.delete(k); }
}
async function instaluj() {
  instalacjaTrwa = true; przerwij = false; wklad.clear(); postep.bajty = 0; postep.razem = 0; postep.stan = "czeka";
  const rc = await caches.open(WERSJA), c = await caches.open(TRWALE);
  // 1) co trzeba pobrać: rdzeń o innym skrócie niż w pamięci + części JS, których nie ma w dz-pliki (pośrednie wersje pomijane —
  //    liczy się tylko to, czego brakuje do TEJ wersji)
  const brakR = [];
  for (const [p, b, h] of RDZEN) {
    if (h && (await zSkrotem(rc, p, h))) continue;
    const z = h ? await zInnejWersji(p, h) : null;
    if (z) { await rc.put(bezw(p), z); continue; }
    brakR.push([p, b, h]);
  }
  const brakC = []; for (const p of CZESCI) if (!(await c.match(bezw(p)))) brakC.push(p);
  const startowe = new Set(START);
  postep.razem = brakR.reduce((a, x) => a + (x[1] || 0), 0) + brakC.reduce((a, p) => a + (ROZMIARY[p] || 0), 0);
  postep.stan = "pobieranie"; await oglos(true);
  const proba = async (f) => { let w = await f(); if (w === -1 && !przerwij) { await new Promise((ok) => setTimeout(ok, 1500)); w = await f(); } if (przerwij) throw new Error("przerwana"); return w; };
  // 2) rdzeń: zawsze świeży z serwera (?v= omija pamięć HTTP i CDN; no-store — nie zapisuje go też przeglądarka)
  for (const [p, , h] of brakR) {
    const u = bezw(p), w = await proba(() => pobierzPlik(p, u + (u.includes("?") ? "&" : "?") + "v=" + ID, rc, u, h ? { [SKROT]: h } : {}, { cache: "no-store" }));
    if (w) throw new Error("rdzeń: " + p + " (" + w + ")");
  }
  // 3) gdy strona właśnie pobiera skrypty startowe (znacznik dz-stan), czekamy (maks. 150 s), żeby nie dzielić łącza 3G na dwa
  const st = await caches.open("dz-stan");
  for (let n = 0; n < 60 && !przerwij; n++) { const m = await st.match(bezw("./__laduje")); if (!m || Date.now() - +(await m.text()) > 15000) break; await new Promise((ok) => setTimeout(ok, 2500)); }
  // 4) części JS: najpierw startowe (po jednej), potem reszta po 3 naraz; pliki z hashem — zostają w dz-pliki także po przerwaniu
  const kolejka = [...brakC.filter((p) => startowe.has(p)), ...brakC.filter((p) => !startowe.has(p))];
  let i = 0, bledy = 0, stop429 = false;
  async function watek() {
    while (i < kolejka.length && !stop429) {
      const p = kolejka[i++]; if (await c.match(bezw(p))) { const w = wklad.get(p) || 0; postep.bajty += Math.max(0, (ROZMIARY[p] || 0) - w); wklad.set(p, ROZMIARY[p] || 0); continue; } // mogła je w międzyczasie zapisać strona
      const w = await proba(() => pobierzPlik(p, bezw(p), c, bezw(p)));
      if (w) { bledy++; if (w === 429) stop429 = true; } // GitHub Pages ogranicza liczbę zapytań — dokończy się przy kolejnej próbie
      else { const d = ROZMIARY[p] || 0, x = wklad.get(p) || 0; if (d > x) { postep.bajty += d - x; wklad.set(p, d); } } // rozmiar z budowania (100% = 100%)
    }
  }
  try { await Promise.all([watek(), watek(), watek()]); }
  catch (e) { postep.stan = przerwij ? "przerwana" : "blad"; await oglos(true); throw e; }
  if (bledy) { postep.stan = "blad"; await oglos(true); throw new Error("nie pobrano wszystkich części gry (" + bledy + ")"); }
  postep.bajty = postep.razem; postep.stan = "gotowa"; await oglos(true);
}
self.addEventListener("install", (e) => {
  // 1.6.4: atomowo — stara wersja działa (jej pamięć nietknięta), dopóki ta nie ma WSZYSTKIEGO; błąd = instalacja od nowa później
  // (pobrane pliki zostają — wznowienie od miejsca przerwania).
  e.waitUntil(instaluj().catch((b) => { if (postep.stan === "pobieranie" || postep.stan === "czeka") { postep.stan = przerwij ? "przerwana" : "blad"; oglos(true); } throw b; }).finally(() => { instalacjaTrwa = false; }));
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
  const d = e.data && typeof e.data === "object" ? e.data : {};
  // strona pyta, jaką wersję niesie ten worker (oczekujący / instalujący się) i ile już pobrał
  if (d.typ === "WERSJA" && e.ports && e.ports[0]) e.ports[0].postMessage({ wersja: ID, numer: NUMER, postep: Object.assign({}, postep) });
  // jest nowsza wersja niż ta, która się instaluje — przerwij od razu (pobrane pliki zostają), zaraz zainstaluje się najnowsza
  if (d.typ === "PRZERWIJ" && instalacjaTrwa && d.wersja !== ID) { przerwij = true; for (const k of wLocie) { try { k.abort(); } catch (x) { /* */ } } }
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
  if (/\\/wersja-gry\\.json$/.test(new URL(r.url).pathname)) return; // sprawdzanie wersji — zawsze sieć, nigdy pamięć
  if (r.mode === "navigate") {
    // Łatka „punkt 44”: index.html TEJ wersji z jej pamięci (strona i service worker zawsze w tej samej wersji). Dawniej: wyścig
    // 3,5 s z siecią i zapamiętana wersja, gdy skrypty nowej nie były w pamięci — gra startowała w starej wersji, a nowa
    // instalowała się w tle (pasek „Uruchom ponownie” po każdej łatce). Teraz o nowej wersji decyduje strona przy starcie
    // (wersja-gry.json → pobieranie z postępem → automatyczne przejście). Bez zapamiętanej wersji (pierwsze uruchomienie,
    // po naprawie) — sieć, ładowanie z postępem w index.html.
    e.respondWith((async () => {
      const rc = await caches.open(WERSJA);
      const zap = (await rc.match(bezw("./index.html"))) || (await rc.match(bezw("./")));
      if (zap) return zap;
      try { return await fetch(r); } catch (b) { return (await caches.match(bezw("./index.html"), { ignoreSearch: true })) || Response.error(); }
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
