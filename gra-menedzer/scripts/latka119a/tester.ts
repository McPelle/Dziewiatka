// Tester łatki 1.19, część A „Aplikacja / PWA” (lista zaległości: punkty 33, 34, 35, 36, 38).
//  A. (34) Service worker po aktualizacji: kod sw.js (scripts/paczka/serviceWorker.mjs) uruchomiony w atrapie przeglądarki
//     (caches, clients, fetch). Aktywacja nowej wersji wstrzymuje zapytania strony — mierzymy, jak długo przy ~1500 plikach
//     w pamięci (każda operacja na pamięci = 1 ms): dawniej porządki w dz-pliki w „activate” (sekundy martwych przycisków
//     po „Uruchom ponownie”), teraz w tle (PORZADKI) — aktywacja krótka. Do tego: stare wersje rdzenia znikają przy aktywacji
//     (przeładowanie dostaje NOWY index.html), porządki usuwają tylko zbędne pliki, strona wysyła PORZADKI po starcie.
//  B. (36) Kalendarz: przewijanie na kolejne lata (‹ › o miesiąc, « » o rok, bez granicy) i wpisy w kolejnych latach
//     (planowe kolejki sezonów +1…+3, święta) — kariera menedżera i zawodnika (ta sama funkcja zdarzeniaKalendarza).
//  C. (33) Ikona Androida z aluminiową ramką: pliki warstw (rozmiar, przezroczystość, strefa bezpieczna), app.json, manifest PWA.
//  D. (35) Start aplikacji: leniwe ekrany i odroczona praca przy starcie (statycznie: App.tsx).
//  E. (38) Testery „przepisy r9b” i „trener-kariera” w repozytorium (scripts/), z jasnym komunikatem o brakującym module.
//   npx tsx scripts/latka119a/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika } from "../../src/engine/karieraZawodnika";
import { zdarzeniaKalendarza, przesunMiesiac, kluczKalendarza } from "../../src/ui/kalendarzZdarzenia";

const GRA = path.resolve(__dirname, "../..");
let bledy = 0;
const ok = (w: unknown, t: string) => { if (w) console.log(`  ✓ ${t}`); else { bledy++; console.log(`  ✗ ${t}`); } };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");

// ───────────────────────── A. service worker ─────────────────────────
const OP_MS = 1, PLIKOW = 1500;
const spij = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
type Wpis = { url: string; body: string };
class Pamiec {
  m = new Map<string, Wpis>();
  async match(r: string | { url: string }, o?: { ignoreSearch?: boolean }) { await spij(0); const u = typeof r === "string" ? r : r.url; return this.m.get(u) ?? (o?.ignoreSearch ? this.m.get(u.split("?")[0]) : undefined); }
  async put(u: string | { url: string }, r: unknown) { await spij(OP_MS); const url = typeof u === "string" ? u : u.url; this.m.set(url, { url, body: String((r as { body?: string })?.body ?? r) }); }
  async delete(r: string | { url: string }) { await spij(OP_MS); return this.m.delete(typeof r === "string" ? r : r.url); }
  async keys() { await spij(OP_MS); return [...this.m.keys()].map((url) => ({ url })); }
  async addAll(l: string[]) { for (const p of l) await this.put(new URL(p, ZAKRES).href, { body: "nowy:" + p }); }
}
const ZAKRES = "https://gra.test/";
function przegladarka() {
  const pam = new Map<string, Pamiec>();
  const caches = {
    async open(n: string) { await spij(0); if (!pam.has(n)) pam.set(n, new Pamiec()); return pam.get(n)!; },
    async keys() { await spij(0); return [...pam.keys()]; },
    async delete(n: string) { await spij(OP_MS); return pam.delete(n); },
    async match(r: string | { url: string }, o?: { ignoreSearch?: boolean }) { for (const c of pam.values()) { const x = await c.match(r, o); if (x) return x; } return undefined; },
  };
  const sluch = new Map<string, ((e: unknown) => void)[]>();
  const self = { registration: { scope: ZAKRES }, clients: { claim: async () => { self.przejete = true; } }, skipWaiting() { /* */ }, przejete: false,
    addEventListener(t: string, f: (e: unknown) => void) { sluch.set(t, [...(sluch.get(t) ?? []), f]); } };
  const wyslij = async (t: string, dane: Record<string, unknown> = {}) => { const ps: Promise<unknown>[] = []; for (const f of sluch.get(t) ?? []) f({ ...dane, waitUntil: (p: Promise<unknown>) => ps.push(p), respondWith: (p: Promise<unknown>) => ps.push(p) }); await Promise.all(ps); return ps; };
  return { pam, caches, self, wyslij };
}
async function scenariusz(kod: string) {
  const P = przegladarka();
  const fetch = async (u: string | { url: string }) => ({ ok: true, status: 200, url: typeof u === "string" ? u : u.url, body: "siec", clone() { return this; }, text: async () => "" });
  // stan po STAREJ wersji: rdzeń dz-rdzen-stara (index.html starej wersji) + dz-pliki z PLIKOW wpisami, z czego 1/3 zbędna
  const stary = await P.caches.open("dz-rdzen-stara"); stary.m.set(ZAKRES + "index.html", { url: ZAKRES + "index.html", body: "stary-index" });
  const pl = await P.caches.open("dz-pliki"); const czesci: string[] = [], zasoby: string[] = [];
  for (let i = 0; i < PLIKOW; i++) { const p = i % 3 === 0 ? `./assets/stare/${i}.webp` : i % 3 === 1 ? `./assets/herby/${i}.webp` : `./_expo/static/js/web/c${i}.js`; pl.m.set(new URL(p, ZAKRES).href, { url: new URL(p, ZAKRES).href, body: "x" }); if (i % 3 === 1) zasoby.push(p); if (i % 3 === 2) czesci.push(p); }
  const { kodServiceWorkera } = await import(pathToFileURL(path.join(GRA, "scripts/paczka/serviceWorker.mjs")).href);
  let src: string = kodServiceWorkera({ wersja: "nowa", rdzen: ["./", "./index.html"], start: czesci.slice(0, 2), czesci, zasoby, paczki: [] });
  if (kod) src = src.replace(/self\.addEventListener\("activate"[\s\S]*?\n\}\);\n/, kod);
  new Function("self", "caches", "fetch", "location", "Response", "URL", "TextDecoder", src)(P.self, P.caches, fetch, { origin: "https://gra.test" }, class { body: unknown; constructor(b: unknown) { this.body = b; } }, URL, TextDecoder);
  // instalacja nowej wersji (przed paskiem „Nowa wersja”) — wszystko już w pamięci, więc bez sieci
  await (await P.caches.open("dz-rdzen-nowa")).addAll(["./", "./index.html"]);
  const t0 = performance.now(); await P.wyslij("activate"); const aktywacja = performance.now() - t0;
  const index = await P.caches.match(ZAKRES + "index.html", { ignoreSearch: true });
  const zbedneZostaly = [...pl.m.keys()].filter((u) => u.includes("/stare/")).length;
  let poPorzadkach = -1, porzadkiMs = 0;
  let wTrakcieGry = -1;
  if (!kod) {
    // gracz dotyka przycisków (zapytania strony co 100 ms przez 1 s) — porządki w tle mają poczekać
    const graj = (async () => { for (let i = 0; i < 10; i++) { void P.wyslij("fetch", { request: { method: "GET", url: ZAKRES + "assets/herby/1.webp", mode: "no-cors" } }); await spij(100); } wTrakcieGry = [...pl.m.keys()].filter((u) => u.includes("/stare/")).length; })();
    const t1 = performance.now(); await P.wyslij("message", { data: "PORZADKI" }); porzadkiMs = performance.now() - t1; await graj;
    poPorzadkach = [...pl.m.keys()].filter((u) => u.includes("/stare/")).length;
  }
  return { wTrakcieGry, aktywacja, index: (index as Wpis | undefined)?.body, przejete: P.self.przejete, zbedneZostaly, poPorzadkach, porzadkiMs, rdzenie: [...P.pam.keys()], plikow: pl.m.size, potrzebne: czesci.length + zasoby.length };
}
// aktywacja sprzed 1.19 (porządki dz-pliki wewnątrz „activate”) — do porównania przed/po
const AKTYWACJA_PRZED = `self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== WERSJA && k !== TRWALE && k !== "dz-stan" && !/glosy/.test(k)) await caches.delete(k);
    const znane = new Set([...CZESCI, ...ZASOBY].map(bezw)); const c = await caches.open(TRWALE);
    for (const r of await c.keys()) if (!znane.has(r.url)) await c.delete(r);
    await self.clients.claim();
  })());
});
`;

async function czescA() {
  console.log("\nA. (34) Service worker po aktualizacji — aktywacja nie blokuje przycisków");
  const przed = await scenariusz(AKTYWACJA_PRZED), po = await scenariusz("");
  console.log(`  aktywacja przy ${PLIKOW} plikach w pamięci (1 ms / operacja): przed ${przed.aktywacja.toFixed(0)} ms, po ${po.aktywacja.toFixed(0)} ms (porządki w tle, po zapytaniach gry: ${po.porzadkiMs.toFixed(0)} ms)`);
  ok(przed.aktywacja > 300, "model odtwarza błąd: dawna aktywacja trwa setki ms (każde zapytanie strony czeka)");
  ok(po.aktywacja < 60, `nowa aktywacja krótka (< 60 ms): ${po.aktywacja.toFixed(0)} ms`);
  ok(po.aktywacja * 8 < przed.aktywacja, "aktywacja co najmniej 8× krótsza niż przed poprawką");
  ok(po.przejete, "nowa wersja przejmuje kartę (clients.claim)");
  ok(!po.rdzenie.includes("dz-rdzen-stara"), "stara wersja rdzenia usunięta już przy aktywacji");
  ok(po.index === "nowy:./index.html", `przeładowanie dostaje NOWY index.html (${po.index})`);
  ok(po.zbedneZostaly > 0 && po.poPorzadkach === 0, `porządki w tle (PORZADKI) usuwają zbędne pliki: ${po.zbedneZostaly} → ${po.poPorzadkach}`);
  ok(po.wTrakcieGry === po.zbedneZostaly, `porządki ustępują grze: w trakcie zapytań strony nic nie usunięto (${po.zbedneZostaly - po.wTrakcieGry} usuniętych)`);
  ok(/await spokoj\(\)/.test(czytaj("scripts/paczka/serviceWorker.mjs").split("async function dociagnijPaczki")[1] ?? ""), "rozpakowywanie paczek offline też ustępuje grze (spokoj)");
  ok(po.plikow === po.potrzebne, `potrzebne pliki zostają (${po.plikow}/${po.potrzebne})`);
  // punkt 44: index.html i sw.js składa scripts/paczka/wydanie.mjs (szablon strony: scripts/paczka/indexHtml.mjs)
  const bs = czytaj("scripts/build-strona.mjs") + czytaj("scripts/paczka/wydanie.mjs") + czytaj("scripts/paczka/indexHtml.mjs");
  ok(/kodServiceWorkera\(/.test(bs) && /from "\.\/(paczka\/)?serviceWorker\.mjs"/.test(bs) && /from "\.\/paczka\/wydanie\.mjs"/.test(bs), "build-strona.mjs buduje sw.js z serviceWorker.mjs (ten sam kod, który tu testujemy)");
  ok(/postMessage\("PORZADKI"\)/.test(bs) && /setTimeout\(porzadki, 20000\)/.test(bs), "strona wysyła PORZADKI po starcie gry (także na wolnym łączu)");
  const sw = czytaj("scripts/paczka/serviceWorker.mjs"); const akt = sw.slice(sw.indexOf('addEventListener("activate"'), sw.indexOf("let porzadkowanie"));
  ok(!/c\.keys\(\)|\.delete\(r\)/.test(akt), "w „activate” nie ma przeglądania pamięci plików");
}

// ───────────────────────── B. kalendarz ─────────────────────────
function czescB() {
  console.log("\nB. (36) Kalendarz — przewijanie na kolejne lata");
  const d0 = new Date(2026, 6, 1);
  ok(kluczKalendarza(przesunMiesiac(d0, 12)) === "2027-6-1" && kluczKalendarza(przesunMiesiac(d0, 60)) === "2031-6-1", "« » przesuwa o rok, bez granicy (+5 lat)");
  ok(kluczKalendarza(przesunMiesiac(new Date(2026, 11, 1), 1)) === "2027-0-1" && kluczKalendarza(przesunMiesiac(new Date(2027, 0, 1), -1)) === "2026-11-1", "‹ › przechodzi przez przełom roku");
  ok(kluczKalendarza(przesunMiesiac(new Date(2026, 0, 31), 1)) === "2026-1-1", "zawsze 1. dzień miesiąca (bez przeskoku 31 → marzec)");
  const K = { zielony: "g", czerwony: "r", akcent: "a", szary: "s" };
  const sprawdz = (nazwa: string, s: Parameters<typeof zdarzeniaKalendarza>[0], dzis: Date) => {
    const m = cisza(() => zdarzeniaKalendarza(s, dzis, K));
    const lata = new Map<number, { mecze: number; plan: number; swieta: number }>();
    for (const [k, w] of m) { const r = +k.split("-")[0]; const x = lata.get(r) ?? { mecze: 0, plan: 0, swieta: 0 }; for (const e of w) { if (e.mecz) x.mecze++; if (e.ikona === "⚽") x.plan++; if (e.ikona === "🎌") x.swieta++; } lata.set(r, x); }
    const S = s.sezon;
    console.log(`  ${nazwa}: ` + [...lata.entries()].sort((a, b) => a[0] - b[0]).map(([r, x]) => `${r}: mecze ${x.mecze}, planowe ${x.plan}, święta ${x.swieta}`).join(" · "));
    ok((lata.get(S)?.mecze ?? 0) + (lata.get(S + 1)?.mecze ?? 0) > 0, `${nazwa}: mecze bieżącego sezonu`);
    for (const r of [S + 1, S + 2, S + 3]) ok((lata.get(r)?.plan ?? 0) > 0, `${nazwa}: rok ${r} — planowe kolejki kolejnego sezonu`);
    for (const r of [S + 1, S + 2, S + 3, S + 4]) ok((lata.get(r)?.swieta ?? 0) > 0, `${nazwa}: rok ${r} — święta`);
  };
  ustawZiarno(1191); const s = cisza(() => nowaGra("Trener Kalendarza", SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0]));
  const liga = s.ligi[Math.min(4, s.ligi.length - 1)]; cisza(() => rozpocznijKariere(s, liga.kluby[0]));
  sprawdz("menedżer", s, new Date(s.sezon, 6, 1));
  ustawZiarno(1192); let z = cisza(() => swiatDlaKreatora("krakow-i"));
  const kl = klubyStartowe(z, "amator");
  z = cisza(() => stworzKariereZawodnika(z, { imie: "Jan", nazwisko: "Kalendarzowy", dataUr: `11.05.${z.sezon - 18}`, pozS: "SO", noga: "prawa", wzrost: 180, start: "amator", klubId: kl[kl.length - 1].klubId, numer: 8 } as never));
  sprawdz("zawodnik", z, new Date(z.sezon, 6, 1));
  const km = czytaj("src/ui/KalendarzMiesiac.tsx");
  ok(/zmien\(-12\)/.test(km) && /zmien\(12\)/.test(km) && /przesunMiesiac\(mies, d\)/.test(km), "KalendarzMiesiac: przyciski « » (rok) i ‹ › (miesiąc) przez przesunMiesiac");
}

// ───────────────────────── C. ikona Androida ─────────────────────────
function pngInfo(p: string) { const b = fs.readFileSync(path.join(GRA, p)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), typ: b[25], rozm: b.length }; }
function czescC() {
  console.log("\nC. (33) Ikona Androida z aluminiową ramką");
  const app = JSON.parse(czytaj("app.json")).expo.android.adaptiveIcon;
  for (const k of ["foregroundImage", "backgroundImage", "monochromeImage"]) ok(app[k] && fs.existsSync(path.join(GRA, app[k])), `app.json adaptiveIcon.${k} → ${app[k]}`);
  const fg = pngInfo("assets/android-icon-foreground.png"), bg = pngInfo("assets/android-icon-background.png"), mo = pngInfo("assets/android-icon-monochrome.png"), pwa = pngInfo("assets/ikona/ikona9-android-512.png");
  ok(fg.w === 1024 && fg.h === 1024 && fg.typ === 6, `pierwszy plan 1024×1024 z przezroczystością (${fg.w}×${fg.h}, typ ${fg.typ})`);
  ok(bg.w === 1024 && bg.h === 1024, `tło 1024×1024 (${bg.w}×${bg.h})`);
  ok(mo.typ === 6, "monochrom z kanałem alfa");
  ok(pwa.w === 512 && pwa.h === 512, "ikona „maskable” PWA 512×512");
  ok(fg.rozm > 100_000, `pierwszy plan nie jest pusty (${Math.round(fg.rozm / 1024)} kB — dawniej przezroczysty kwadrat)`);
  ok(/ramkaAndroid\.py/.test(czytaj("scripts/studio-grafiki/generatory/logoGry/README.md")), "README generatora: przepis ramki (Blender) i składania");
  const bs = czytaj("scripts/build-strona.mjs");
  ok(/ikona9-android-512\.png[\s\S]{0,200}maskable/.test(bs), "manifest PWA: ikona z ramką jako „maskable”");
  const kod = czytaj("scripts/studio-grafiki/generatory/logoGry/ikonaAndroid.py") + czytaj("scripts/studio-grafiki/generatory/logoGry/ramkaAndroid.py");
  ok(!/https?:\/\//.test(kod), "generator bez pobierania cudzych grafik (brak adresów URL)");
}

// ───────────────────────── D. start ─────────────────────────
function czescD() {
  console.log("\nD. (35) Start aplikacji — mniej pracy przed menu");
  const app = czytaj("App.tsx");
  const statyczne = [...app.matchAll(/^import \{[^}]*\} from "\.\/src\/ui\/(\w+)";/gm)].map((m) => m[1]);
  // 2.1.22 (d): okna menu wciągały silnik gry do paczki startowej (0,7 s przed menu na słabym Androidzie) — teraz osobno,
  // wczytywane w tle zaraz po silniku (OKNA_MENU), więc przycisk menu nadal zwykle nie czeka na kod (parytet-trybow sekcja 265)
  for (const ekran of ["NowaGra", "WczytajGre", "Wyzwania"]) ok(!statyczne.includes(ekran) && app.includes(`const ${ekran} = leniwy<PropsEkranu<typeof ${ekran}T>>(poSilniku(() => import("./src/ui/${ekran}")`) && /const OKNA_MENU = \[NowaGra, WczytajGre, Wyzwania\];/.test(app) && /for \(const o of OKNA_MENU\)/.test(app),
    `okno menu ${ekran} poza paczką startową, wczytywane w tle zaraz po silniku (przycisk menu bez czekania na kod)`);
  for (const ekran of ["Pulpit", "Sklad", "Tabela", "Terminarz", "Transfery"])
    ok(!statyczne.includes(ekran) && app.includes(`leniwy<PropsEkranu<typeof ${ekran}T>>(() => import("./src/ui/${ekran}")`), `ekran ${ekran} ładowany leniwie (nie w paczce startowej)`);
  ok(/EKRANY_W_TLE/.test(app) && /e\.wczytaj\(\)/.test(app) && /if \(ekran !== "gra"\) return;\n\s+let stop = false;/.test(app), "zakładki kariery dociągane w tle dopiero po wejściu do gry (w menu wątek wolny dla dotyku)");
  const g = execFileSync("node", ["scripts/paczka/graf.mjs", "--top", "1"], { cwd: GRA, encoding: "utf8" }); const mb = +(g.match(/startowej: \d+ plików, ([\d.]+) MB/)?.[1] ?? 99);
  console.log(`  źródła w paczce startowej: ${mb} MB (przed 1.19: 26,44 MB)`);
  ok(mb < 21, "paczka startowa mniejsza o ponad 5 MB źródeł (graf importów)");
  ok(/__dzStart/.test(app) || /__dzStart/.test(czytaj("scripts/build-strona.mjs")), "znaczniki czasu startu (window.__dzStart) do pomiaru");
}

// ───────────────────────── E. testery r9b / trener-kariera ─────────────────────────
function czescE() {
  console.log("\nE. (38) Testery „przepisy r9b” i „trener-kariera” w repozytorium");
  for (const p of ["scripts/przepisy-r9b/tester.ts", "scripts/przepisy-r9b/README.md", "scripts/trener-kariera/tester.ts", "scripts/trener-kariera/szybki.ts", "scripts/trener-kariera/zapis.ts", "scripts/trener-kariera/zrzuty.mjs", "scripts/trener-kariera/README.md"])
    ok(fs.existsSync(path.join(GRA, p)), p);
  for (const [p, mod] of [["scripts/przepisy-r9b/tester.ts", "przepisyKadrowe"], ["scripts/trener-kariera/tester.ts", "karuzelaTrenerska"]] as const) {
    const jest = fs.existsSync(path.join(GRA, "src/engine", mod));
    // po punkcie 43 moduły są w repozytorium: wtedy tester ma działać normalnie (blokada „LUKA” zdjęta); bez modułu — jasny komunikat
    ok(jest ? !/LUKA: brak modułu/.test(czytaj(p)) || /existsSync/.test(czytaj(p)) : /LUKA: brak modułu/.test(czytaj(p)), `${p}: ${jest ? "moduł " + mod + " jest — tester uruchamia go wprost" : "jasny komunikat, gdy brak modułu " + mod}`);
    console.log(`  ${jest ? "✓" : "⚠"} moduł src/engine/${mod}/ ${jest ? "jest" : "NIE MA go w gałęzi (luka — był tylko lokalnie)"}`);
  }
}

(async () => {
  await czescA(); czescB(); czescC(); czescD(); czescE();
  console.log(bledy ? `\n✗ BŁĘDY: ${bledy}` : "\n✓ Łatka 1.19 A: wszystko OK");
  process.exit(bledy ? 1 : 0);
})();
