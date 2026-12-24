// Zrzuty z PRAWDZIWEJ gry (Playwright, WebGL przez SwiftShader): portret zawodnika przed i po transferze, na wypożyczeniu,
// jako wolny agent, junior akademii i trener — sprawdzenie, że portret 2D/3D pokazuje barwy AKTUALNEGO klubu.
//   node scripts/awatar-transfer/zrzuty.mjs --html <gra.html> --wyjscie <katalog>
// Przebieg: nowa kariera (Lech Poznań) → profil zawodnika P → zmiana stanu w zapisie (IndexedDB „dziewiatka”/kv) →
// przeładowanie → „Kontynuuj” → ten sam zawodnik w nowym miejscu. Każdy etap: pełny ekran + wycinek portretu.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const HTML = arg("--html"); const WY = arg("--wyjscie", path.join(process.cwd(), "zrzuty-awatar"));
if (!HTML) { console.error("Podaj --html <plik gry>"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const log = (...a) => console.log(...a);
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const kontekst = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pl-PL", timezoneId: "Europe/Warsaw" });
const p = await kontekst.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.dismiss());

async function klik(tekst, { dokladnie = false, limit = 10000, ostatni = false } = {}) {
  const loc = typeof tekst === "string" ? p.getByText(tekst, { exact: dokladnie }) : tekst;
  const el = ostatni ? loc.last() : loc.first();
  try { await el.waitFor({ state: "visible", timeout: limit }); await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(1200); return true; }
  catch { try { const bb = await el.boundingBox(); if (bb) { await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await czekaj(1200); return true; } } catch { /* */ } }
  log("  ⚠ brak:", typeof tekst === "string" ? tekst : "lokator"); return false;
}
const widac = async (t) => { try { return await p.getByText(t).first().isVisible(); } catch { return false; } };
const okna = () => p.evaluate(() => [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 10).length).catch(() => 0);
async function zamknijOkna() { for (let i = 0; i < 4 && (await okna()) > 0; i++) { await p.keyboard.press("Escape"); await czekaj(800); } }

/** Odczyt-zmiana-zapis stanu gry w IndexedDB. `kod` — ciało funkcji (s) => … wykonywane w stronie. */
async function stan(kod, dane = null) {
  return p.evaluate(async ([kod, dane]) => {
    const db = await new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
    const t = await new Promise((ok) => { const r = db.transaction("kv").objectStore("kv").get("menedzer-zapis-1"); r.onsuccess = () => { const v = r.result; /* G2-F: gzip (ui/zapisGzip.ts) */ (v && v.f === "gz1" ? new Response(new Blob([v.b]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : Promise.resolve(v)).then(ok, () => ok(null)); }; r.onerror = () => ok(null); });
    if (!t) { db.close(); return { brak: true }; }
    const s = JSON.parse(t);
    const wynik = new Function("s", "dane", kod)(s, dane);
    await new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(JSON.stringify(s), "menedzer-zapis-1"); tx.oncomplete = ok; tx.onerror = ok; });
    db.close(); return wynik;
  }, [kod, dane]);
}
async function przeladuj() {
  await p.reload({ timeout: 180000 }); await czekaj(3000);
  await klik("Kontynuuj", { limit: 90000 }); await czekaj(6000);
  if (await widac("Pomiń samouczek")) await klik("Pomiń samouczek");
  await zamknijOkna();
}

/** Zrzut: pełny ekran + wycinek największego okrągłego portretu na wierzchnim oknie (albo na ekranie). */
async function zrzut(nazwa, opis) {
  await czekaj(12000); // portret 3D renderuje się w tle (kolejka twarz3d) — najpierw pula, potem 3D
  await p.screenshot({ path: path.join(WY, `${nazwa}.png`) });
  const r = await p.evaluate(() => {
    const okno = [...document.querySelectorAll('[aria-modal="true"]')].pop() ?? document.body;
    const kand = [...okno.querySelectorAll("div")].filter((e) => { const cs = getComputedStyle(e); const bb = e.getBoundingClientRect(); return parseFloat(cs.borderTopLeftRadius) >= bb.width / 2 - 1 && bb.width >= 40 && bb.width <= 140 && Math.abs(bb.width - bb.height) < 2 && bb.top >= 0 && bb.top < innerHeight && e.querySelector("img, svg"); });
    const e = kand.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
    if (!e) return null; const bb = e.getBoundingClientRect(); return { x: bb.left, y: bb.top, w: bb.width, h: bb.height };
  }).catch(() => null);
  if (r) await p.screenshot({ path: path.join(WY, `${nazwa}_portret.png`), clip: { x: Math.max(0, r.x - 6), y: Math.max(0, r.y - 6), width: r.w + 12, height: r.h + 12 } });
  log(`  📸 ${nazwa}${r ? " (+ portret)" : ""} — ${opis}`);
  return !!r;
}
async function profilZ(nazwisko) {
  const el = p.getByText(new RegExp(nazwisko)).first();
  try { await el.waitFor({ state: "visible", timeout: 10000 }); } catch { log("  ⚠ nie widać:", nazwisko); return false; }
  await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click().catch(async () => { const bb = await el.boundingBox(); if (bb) await p.mouse.click(bb.x + 10, bb.y + bb.height / 2); });
  await czekaj(2500); return (await okna()) > 0;
}

// ——— start: nowa kariera Lechem
await p.goto("file://" + HTML, { timeout: 180000 }); await czekaj(3000);
await p.evaluate(async () => { localStorage.clear(); try { for (const d of (await indexedDB.databases?.()) ?? []) indexedDB.deleteDatabase(d.name); } catch { /* */ } localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); });
await p.reload({ timeout: 180000 }); await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 }).catch(() => {}); await czekaj(2500);
await klik("Nowa kariera"); await klik("PKO BP Ekstraklasa");
{ const w = p.locator("div", { hasText: "Lech Poznań" }).filter({ hasText: "Wybierz ›" }).last(); if (!(await klik(w.getByText("Wybierz ›")))) await klik("Wybierz ›"); }
await czekaj(8000);
if (await widac("Pomiń samouczek")) await klik("Pomiń samouczek");
await klik("Skład", { dokladnie: true }); await czekaj(2000); await klik("Klub", { dokladnie: true }); await czekaj(3000); // zmiana zakładek → zapis

const P = await stan(`const lech = Object.values(s.kluby).find((k) => k.id === s.mojKlub); const legia = Object.values(s.kluby).find((k) => k.nazwa === "Legia Warszawa");
  const z = lech.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z.poz !== "BR").sort((a, b) => b.umiej - a.umiej)[0];
  return { id: z.id, nazwisko: z.nazwisko, imie: z.imie, lech: lech.id, legia: legia.id, junior: (lech.juniorzy || []).map((id) => s.zawodnicy[id]).filter(Boolean).map((j) => ({ nazwa: j.imie + " " + j.nazwisko, krotko: (j.imie ? j.imie[0] + ". " : "") + j.nazwisko, wiek: j.wiek }))[0] || null };`);
if (!P || P.brak) { log("✖ brak zapisu gry w IndexedDB"); await b.close(); process.exit(1); }
log(`Zawodnik: ${P.imie} ${P.nazwisko} (Lech → Legia → wypożyczenie do Lecha → wolny)`);

// ① przed transferem — Lech
await klik("Skład", { dokladnie: true }); await czekaj(1500);
if (await profilZ(P.nazwisko)) await zrzut("01_przed_transferem_lech", "profil w barwach Lecha"); await zamknijOkna();

// trener (pulpit) i junior (akademia) — przy okazji
await klik("Klub", { dokladnie: true }); await czekaj(1500); await zrzut("05_trener_pulpit", "trener w stroju sztabu Lecha");
await klik("Więcej", { dokladnie: true }); if (await klik("Akademia", { dokladnie: true })) {
  log("  junior akademii:", JSON.stringify(P.junior));
  await klik("U-19", { dokladnie: true }); await czekaj(1500);
  await zrzut("06a_akademia_u19_lista", "akademia U-19 — lista juniorów (portrety w stroju akademii)");
  if (P.junior && (await profilZ(P.junior.nazwa.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) || await profilZ(P.junior.krotko.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))) await zrzut("06_junior_akademii", "profil juniora w stroju akademii");
  await zamknijOkna(); }

// ② kupno przez Legię
await stan(`const z = s.zawodnicy[dane.id]; const a = s.kluby[dane.lech], b = s.kluby[dane.legia];
  a.zawodnicy = a.zawodnicy.filter((x) => x !== z.id); s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null;
  z.klubId = b.id; b.zawodnicy.push(z.id); z.umiej = 99; z.potencjal = 99;
  const o = z.kariera[z.kariera.length - 1]; if (o && o.do === null) o.do = s.sezon; z.kariera.push({ klub: b.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 });`, P);
await przeladuj();
await klik("Transfery", { dokladnie: true }); await klik("Z klubów", { dokladnie: true }); await czekaj(2000);
if (await profilZ(P.nazwisko)) await zrzut("02_po_transferze_legia", "profil po sprzedaży do Legii — barwy Legii"); else await zrzut("02_lista_z_klubow", "lista Z klubów"); await zamknijOkna();

// ③ wypożyczenie z Legii do Lecha
await stan(`const z = s.zawodnicy[dane.id]; const a = s.kluby[dane.lech], b = s.kluby[dane.legia];
  b.zawodnicy = b.zawodnicy.filter((x) => x !== z.id); z.klubId = a.id; a.zawodnicy.push(z.id); z.macierzysty = b.id; z.wypozyczenieDo = s.sezon;
  const o = z.kariera[z.kariera.length - 1]; if (o && o.do === null) o.do = s.sezon; z.kariera.push({ klub: a.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0, wypozyczenie: true });`, P);
await przeladuj();
await klik("Skład", { dokladnie: true }); await czekaj(1500);
if (await profilZ(P.nazwisko)) { await zrzut("03_wypozyczony_do_lecha", "wypożyczony z Legii — barwy Lecha (klub wypożyczający)");
  await p.getByText("Historia kariery").first().evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await czekaj(6000); await p.screenshot({ path: path.join(WY, "03b_historia_klubow.png") }); log("  📸 03b_historia_klubow — herby i koszulki w historii"); }
await zamknijOkna();

// ④ wolny agent
await stan(`const z = s.zawodnicy[dane.id]; const a = s.kluby[dane.lech];
  a.zawodnicy = a.zawodnicy.filter((x) => x !== z.id); s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null;
  z.klubId = null; z.macierzysty = undefined; z.wypozyczenieDo = undefined; s.wolni = [...(s.wolni || []), z.id]; z.wiek = Math.min(z.wiek, 30);
  const o = z.kariera[z.kariera.length - 1]; if (o && o.do === null) o.do = s.sezon;`, P);
await przeladuj();
await klik("Transfery", { dokladnie: true }); await klik("Bez klubu", { dokladnie: true }); await czekaj(2000);
if (await profilZ(P.nazwisko)) await zrzut("04_wolny_agent", "wolny agent — neutralny strój treningowy"); else await zrzut("04_lista_bez_klubu", "lista Bez klubu");
await zamknijOkna();

fs.writeFileSync(path.join(WY, "bledy_strony.json"), JSON.stringify(bledy.slice(0, 20), null, 1));
log(`Błędy strony: ${bledy.length}`); log(`Zrzuty: ${WY}`);
await b.close();
