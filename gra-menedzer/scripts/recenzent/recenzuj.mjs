#!/usr/bin/env node
// RECENZENT AAA — ogląda całą grę jak krytyk gier i układa listę konkretnych poprawek dla innych programów/agentów.
//   node scripts/recenzent/recenzuj.mjs [--buduj] [--strona katalog] [--zrzuty katalog] [--szybko] [--bez-kariery] …
// 1) build strony (folder PWA z podziałem kodu: expo export → scripts/build-strona.mjs) + serwer python3 -m http.server,
// 2) przejście gry w Playwright (scripts/zrzuty/fotografuj.mjs --url …) + dodatkowe kariery w kilku województwach (kariery.mjs),
// 3) metryki obrazu (ostrość, puste miejsca, kontrast, zieleń murawy, FPS scen 3D) i kontrole automatyczne,
// 4) połączenie z ocenami wzrokowymi krytyka (oceny_wzrokowe.json; nieaktualne, gdy obraz się zmienił — dHash),
// 5) raport HTML + JSON z ocenami 1–10 per ekran, porównaniem z poprzednim przebiegiem i listą poprawek (top-20).
import { createRequire } from "node:module";
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { analizuj } from "../zrzuty/galeria.mjs";
import { metryki, hamming } from "./metryki.mjs";
import { kluczEkranu, zrodlo, poprawkaZUsterki, WYKONAWCY } from "./mapa.mjs";
import { fotografujKariery } from "./kariery.mjs";
import { raportHtml } from "./raport.mjs";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }

const TU = path.dirname(fileURLToPath(import.meta.url));
const GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.RECENZJA_TMP || (fs.existsSync(SCR) ? SCR : path.join(os.tmpdir(), "dziewiatka"));
const BAZA = path.resolve(arg("--baza", path.join(TMP, "recenzja")));
const znacznik = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
const WY = path.resolve(arg("--wyjscie", path.join(BAZA, "przebieg-" + znacznik)));
const OCENY = path.resolve(arg("--oceny", path.join(TU, "oceny_wzrokowe.json")));
const ROZMIARY = arg("--rozmiary", "390x844,430x932");
const T0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s]`, ...a);
fs.mkdirSync(WY, { recursive: true });

// ———————————————————————————— 1) strona + serwer
let STRONA = arg("--strona") ? path.resolve(arg("--strona")) : path.join(BAZA, "build", "strona");
if (flaga("--buduj") || (!arg("--zrzuty") && !fs.existsSync(path.join(STRONA, "index.html")))) {
  const dist = path.join(BAZA, "build", "dist"); STRONA = path.join(BAZA, "build", "strona");
  fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(path.dirname(dist), { recursive: true });
  log("• expo export (kilka minut) →", dist);
  execSync(`npx expo export --platform web --output-dir ${dist}`, { cwd: GRA, stdio: "ignore", timeout: 1200000 });
  log("• build-strona →", STRONA);
  execSync(`node scripts/build-strona.mjs ${dist} ${STRONA}`, { cwd: GRA, stdio: "ignore" });
}
const wolnyPort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });

let serwer = null, URL_GRY = arg("--url");
async function uruchomSerwer() {
  if (URL_GRY) return;
  const port = +(arg("--port") || await wolnyPort());
  serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: STRONA, stdio: "ignore" });
  URL_GRY = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 40; i++) { try { const r = await fetch(URL_GRY); if (r.ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 250)); }
  log("• serwer", URL_GRY, "←", STRONA);
}
process.on("exit", () => serwer?.kill());

// ———————————————————————————— 2) zrzuty
let ZRZUTY = arg("--zrzuty") ? path.resolve(arg("--zrzuty")) : path.join(WY, "zrzuty");
const poprzedni = (() => { try { return fs.realpathSync(path.join(BAZA, "ostatni")); } catch { return null; } })();
if (!arg("--zrzuty")) {
  await uruchomSerwer();
  const opcje = ["scripts/zrzuty/fotografuj.mjs", "--url", URL_GRY, "--wyjscie", ZRZUTY, "--rozmiary", ROZMIARY];
  for (const o of ["--tylko", "--scenariusze", "--wiecej", "--dpr"]) if (arg(o)) opcje.push(o, arg(o));
  if (flaga("--szybko")) opcje.push("--szybko");
  if (poprzedni && fs.existsSync(path.join(poprzedni, "zrzuty"))) opcje.push("--porownaj", path.join(poprzedni, "zrzuty"));
  log("• generator zrzutów:", "node", opcje.join(" "));
  await new Promise((ok) => { const p = spawn("node", opcje, { cwd: GRA, stdio: "inherit" }); p.on("exit", ok); });
}
const raportZrzutow = JSON.parse(fs.readFileSync(path.join(ZRZUTY, "raport.json"), "utf8"));
let rekordy = raportZrzutow.zrzuty; let nawigacja = [...(raportZrzutow.nawigacja ?? [])];
// --dolacz katalog[,katalog…]: dołącza zrzuty z innych przebiegów generatora (np. powtórzona sekcja --tylko mecz3d);
// ich pliki są kopiowane do katalogu zrzutów, a rekordy tych samych sekcji i rozmiarów zastępują dotychczasowe
for (const kat of (arg("--dolacz") ?? "").split(",").filter(Boolean).map((k) => path.resolve(k))) {
  const r = JSON.parse(fs.readFileSync(path.join(kat, "raport.json"), "utf8"));
  const sekcje = new Set(r.zrzuty.map((z) => z.sekcja + "|" + z.rozmiar));
  rekordy = rekordy.filter((z) => !sekcje.has(z.sekcja + "|" + z.rozmiar));
  nawigacja = nawigacja.filter((n) => !sekcje.has(n.krok.split("/")[0] + "|" + n.rozmiar));
  for (const z of r.zrzuty) { fs.mkdirSync(path.dirname(path.join(ZRZUTY, z.plik)), { recursive: true }); fs.copyFileSync(path.join(kat, z.plik), path.join(ZRZUTY, z.plik)); }
  rekordy.push(...r.zrzuty); nawigacja.push(...(r.nawigacja ?? [])); log(`• dołączono ${r.zrzuty.length} zrzutów z ${kat}`);
}

if (!flaga("--bez-kariery") && !(arg("--zrzuty") && fs.existsSync(path.join(ZRZUTY, "kariery.json")))) {
  await uruchomSerwer();
  log("• dodatkowe kariery (województwa / szczeble)");
  const k = await fotografujKariery(chromium, { url: URL_GRY, wy: ZRZUTY, rozmiary: arg("--kariery-rozmiary", ROZMIARY.split(",")[0]).split(",").map((t) => t.split("x").map(Number)), dpr: +arg("--dpr", 2), tylko: arg("--kariery")?.split(","), log });
  const b = await chromium.launch(); await analizuj(b, ZRZUTY, k.rekordy, null); await b.close();
  fs.writeFileSync(path.join(ZRZUTY, "kariery.json"), JSON.stringify(k, null, 1));
}
if (fs.existsSync(path.join(ZRZUTY, "kariery.json"))) { const k = JSON.parse(fs.readFileSync(path.join(ZRZUTY, "kariery.json"), "utf8")); rekordy = rekordy.concat(k.rekordy); nawigacja.push(...k.nawigacja); }
serwer?.kill();

// ———————————————————————————— 3) metryki obrazu + miniatury
log(`• metryki ${rekordy.length} zrzutów`);
fs.mkdirSync(path.join(WY, "miniatury"), { recursive: true });
{
  const b = await chromium.launch(); const p = await b.newPage();
  for (const r of rekordy) {
    const plik = path.join(ZRZUTY, r.plik); if (!fs.existsSync(plik)) continue;
    try {
      const m = await metryki(p, plik, { rect: r.scena3d, szer: r.szer, minSzer: 400 });
      const min = "miniatury/" + r.plik.replace(/\//g, "_").replace(/\.png$/, ".jpg");
      fs.writeFileSync(path.join(WY, min), Buffer.from(m.miniatura.split(",")[1], "base64"));
      delete m.miniatura; r.metryki = m; r.miniatura = min;
    } catch (e) { r.metryki = null; }
  }
  await b.close();
}

// ———————————————————————————— 4) oceny: automatyczna + wzrokowa
const KARY = { obciety: 0.25, poza_ekranem: 0.6, poziomy_scroll: 0.6, nachodzace: 0.8, pusty_obraz: 1.2, biale_tlo: 0.6, kontrast: 0.4, jednolity: 3, pusta_scena: 4, analiza: 0 };
function ocenaAuto(r) {
  let o = 9; const powody = [];
  const suma = {}; for (const u of r.usterki ?? []) suma[u.typ] = (suma[u.typ] || 0) + (KARY[u.typ] ?? 0.3) * (u.n || 1);
  for (const [t, v] of Object.entries(suma)) { const k = Math.min(v, t === "obciety" ? 1.5 : 4); o -= k; powody.push(`${t} −${k.toFixed(1)}`); }
  if (r.konsola?.length) { o -= 1; powody.push("błędy konsoli −1"); }
  const m = r.metryki;
  if (m) {
    if (r.scena3d && m.ostrosc < 2.2) { o -= 1; powody.push(`rozmyta scena (ostrość ${m.ostrosc}) −1`); }
    if (!r.scena3d && m.puste > 0.8) { o -= 1; powody.push(`dużo pustego miejsca (${Math.round(m.puste * 100)}%) −1`); }
    if (m.kontrast < 18) { o -= 0.7; powody.push(`niski kontrast obrazu (${m.kontrast}) −0.7`); }
  }
  return { ocena: Math.max(1, Math.min(10, +o.toFixed(1))), powody };
}

const oceny = fs.existsSync(OCENY) ? JSON.parse(fs.readFileSync(OCENY, "utf8")) : { ekrany: {} };
const ekrany = new Map();
for (const r of rekordy) {
  const k = kluczEkranu(r); const a = ocenaAuto(r); r.ocenaAuto = a;
  if (!ekrany.has(k)) ekrany.set(k, { klucz: k, ...zrodlo(k), zrzuty: [], opis: r.opis.replace(/ \(ekran \d+\)$/, "") });
  ekrany.get(k).zrzuty.push(r);
}

const PROG_UI = 10, PROG_3D = 22; // dHash: ile bitów różnicy uznajemy za „inny obraz” (3D jest żywe — wyższy próg)
for (const e of ekrany.values()) {
  const auto = e.zrzuty.map((r) => r.ocenaAuto.ocena);
  e.ocenaAuto = +(auto.reduce((s, x) => s + x, 0) / auto.length).toFixed(1);
  const fps = e.zrzuty.map((r) => r.fps).filter((x) => x != null);
  e.fps = fps.length ? +(fps.reduce((s, x) => s + x, 0) / fps.length).toFixed(1) : null;
  const w = oceny.ekrany?.[e.klucz];
  if (w) {
    e.wzrokowa = w;
    // aktualność: czy obraz zmienił się od chwili oceny
    let maxRoz = 0, por = 0;
    for (const r of e.zrzuty) { const h = w.dhash?.[path.basename(r.plik)] ?? w.dhash?.[r.plik]; if (h && r.metryki) { por++; maxRoz = Math.max(maxRoz, hamming(h, r.metryki.dhash)); } }
    e.zmianaObrazu = por ? maxRoz : null;
    e.nieaktualna = por > 0 && maxRoz > (e.zrzuty.some((r) => r.scena3d) ? PROG_3D : PROG_UI);
  }
  e.ocena = e.wzrokowa && !e.nieaktualna ? e.wzrokowa.ocena : e.wzrokowa ? +((e.wzrokowa.ocena + e.ocenaAuto) / 2).toFixed(1) : e.ocenaAuto;
  e.zrodloOceny = e.wzrokowa ? (e.nieaktualna ? "wzrokowa (nieaktualna) + auto" : "wzrokowa") : "automatyczna";
}

// ———————————————————————————— 5) poprawki
const poprawki = [];
const dodaj = (p) => {
  const klucz = p.grupa ?? `${p.wykonawca}|${p.problem.replace(/\d+/g, "#").slice(0, 90)}`;
  const st = poprawki.find((x) => x._k === klucz);
  if (st) {
    for (const ek of p.ekrany) if (!st.ekrany.includes(ek)) st.ekrany.push(ek);
    st.priorytet = Math.min(st.priorytet, p.priorytet); st.wystapienia++;
    if (p.przyklad && !st.przyklady.includes(p.przyklad)) st.przyklady.push(p.przyklad);
    return;
  }
  const { grupa, przyklad, ...reszta } = p;
  poprawki.push({ _k: klucz, wystapienia: 1, przyklady: przyklad ? [przyklad] : [], ...reszta });
};
for (const e of ekrany.values()) {
  for (const p of e.wzrokowa?.poprawki ?? []) dodaj({ zrodlo: "wzrokowa", ekrany: [e.klucz], pliki: p.pliki ?? e.pliki, wykonawca: p.wykonawca ?? e.wykonawca, priorytet: p.priorytet ?? 2, problem: p.problem, propozycja: p.propozycja ?? "", status: p.status ?? "otwarta" });
  if (e.nieaktualna) dodaj({ zrodlo: "recenzent", ekrany: [e.klucz], pliki: e.pliki, wykonawca: "recenzent (ponowna ocena wzrokowa)", priorytet: 3, problem: `Ekran zmienił się od oceny wzrokowej (dHash ${e.zmianaObrazu} bitów) — obejrzeć ponownie`, propozycja: "uzupełnić oceny_wzrokowe.json" });
  for (const r of e.zrzuty) {
    for (const u of r.usterki ?? []) { if (u.typ === "analiza") continue; const p = poprawkaZUsterki(e.klucz, u); dodaj({ zrodlo: "automatyczna", ekrany: [e.klucz], propozycja: "", ...p }); }
    const maHttp = (r.konsola ?? []).some((c) => c.startsWith("HTTP "));
    for (const c of (r.konsola ?? []).filter((c) => !(maHttp && /^Failed to load resource/.test(c)))) dodaj({ zrodlo: "automatyczna", ekrany: [e.klucz], pliki: e.pliki, wykonawca: e.wykonawca, priorytet: 2, problem: (c.startsWith("HTTP ") ? "Brakujący plik (" : "Błąd konsoli: ") + c.slice(0, 160) + (c.startsWith("HTTP ") ? ")" : ""), propozycja: "" });
  }
}
for (const n of nawigacja) dodaj({ zrodlo: "nawigacja", ekrany: [n.krok], pliki: ["scripts/zrzuty/fotografuj.mjs", "scripts/recenzent/kariery.mjs"], wykonawca: "recenzent / generator zrzutów (albo ekran zmienił etykiety)", priorytet: 3, problem: `[${n.rozmiar}] ${n.blad}`, propozycja: "" });

// płynność: porównanie FPS scen 3D z poprzednim przebiegiem
const poprz = poprzedni && fs.existsSync(path.join(poprzedni, "recenzja.json")) ? JSON.parse(fs.readFileSync(path.join(poprzedni, "recenzja.json"), "utf8")) : null;
const poprzEkrany = new Map((poprz?.ekrany ?? []).map((e) => [e.klucz, e]));
for (const e of ekrany.values()) {
  const s = poprzEkrany.get(e.klucz);
  e.poprzednia = s ? { ocena: s.ocena, ocenaAuto: s.ocenaAuto, fps: s.fps } : null;
  e.zmiana = s ? +(e.ocena - s.ocena).toFixed(1) : null;
  if (s?.fps && e.fps && e.fps < s.fps * 0.75) dodaj({ zrodlo: "automatyczna", ekrany: [e.klucz], pliki: e.pliki, wykonawca: WYKONAWCY.wydajnosc, priorytet: 2, problem: `Spadek płynności: ${s.fps} → ${e.fps} kl./s (SwiftShader, względnie)`, propozycja: "sprawdzić ostatnie zmiany sceny 3D (cienie, tłum, cząsteczki)" });
}
const fps3d = [...ekrany.values()].filter((e) => e.fps != null);
const fpsSr = fps3d.length ? fps3d.reduce((s, e) => s + e.fps, 0) / fps3d.length : 0;
for (const e of fps3d) if (e.fps < fpsSr * 0.6) dodaj({ zrodlo: "automatyczna", ekrany: [e.klucz], pliki: e.pliki, wykonawca: WYKONAWCY.wydajnosc, priorytet: 2, problem: `Scena wyraźnie wolniejsza od średniej 3D: ${e.fps} vs ${fpsSr.toFixed(1)} kl./s`, propozycja: "" });

const ileEkranow = (p) => p.ekrany.length;
const ranking = (p) => p.priorytet * 100 - Math.min(ileEkranow(p), 20) * 3 - (p.zrodlo === "wzrokowa" ? 25 : 0) + (p.zrodlo === "nawigacja" || p.wykonawca.startsWith("recenzent") ? 60 : 0);
poprawki.sort((a, b) => ranking(a) - ranking(b));
poprawki.forEach((p, i) => {
  p.nr = i + 1; delete p._k;
  if (p.przyklady.length) p.problem += `: ${p.przyklady.length}×, np. ${p.przyklady.slice(0, 3).map((t) => `„${t}”`).join(", ")}`;
});

// ———————————————————————————— 6) zapis: JSON, HTML, do_oceny, historia
const lista = [...ekrany.values()].map((e) => ({
  klucz: e.klucz, nazwaEkranu: e.nazwaEkranu, opis: e.opis, pliki: e.pliki, wykonawca: e.wykonawca,
  ocena: e.ocena, ocenaAuto: e.ocenaAuto, zrodloOceny: e.zrodloOceny, kryteria: e.wzrokowa?.kryteria ?? null, uwagi: e.wzrokowa?.uwagi ?? "",
  nieaktualna: !!e.nieaktualna, zmianaObrazu: e.zmianaObrazu ?? null, fps: e.fps, poprzednia: e.poprzednia, zmiana: e.zmiana,
  zrzuty: e.zrzuty.map((r) => ({ plik: r.plik, rozmiar: r.rozmiar, opis: r.opis, miniatura: r.miniatura, metryki: r.metryki, fps: r.fps ?? null, ocenaAuto: r.ocenaAuto, usterki: (r.usterki ?? []).map((u) => ({ typ: u.typ, opis: u.opis })), konsola: r.konsola ?? [], roznica: r.roznica ?? null })),
}));
const srednia = lista.length ? +(lista.reduce((s, e) => s + e.ocena, 0) / lista.length).toFixed(2) : 0;
const wynik = {
  start: znacznik, czas: Math.round((Date.now() - T0) / 1000), url: URL_GRY ?? raportZrzutow.html, zrzutyKatalog: ZRZUTY, poprzedni,
  podsumowanie: { ekranow: lista.length, zrzutow: rekordy.length, srednia, poprzedniaSrednia: poprz?.podsumowanie?.srednia ?? null, ocenWzrokowych: lista.filter((e) => e.zrodloOceny === "wzrokowa").length, poprawek: poprawki.length, fpsSredni3D: +fpsSr.toFixed(1) },
  ekrany: lista, poprawki, top20: poprawki.slice(0, 20), nawigacja,
};
fs.writeFileSync(path.join(WY, "recenzja.json"), JSON.stringify(wynik, null, 1));
fs.writeFileSync(path.join(WY, "raport.html"), raportHtml(wynik, { zrzutyRel: path.relative(WY, ZRZUTY) }));
// lista ekranów do obejrzenia (brak oceny wzrokowej albo nieaktualna) — dla krytyka
const doOceny = lista.filter((e) => e.zrodloOceny !== "wzrokowa").map((e) => ({ klucz: e.klucz, opis: e.opis, powod: e.nieaktualna ? "obraz zmieniony" : "brak oceny", zrzuty: e.zrzuty.map((z) => path.join(ZRZUTY, z.plik)), dhash: Object.fromEntries(e.zrzuty.map((z) => [path.basename(z.plik), z.metryki?.dhash])) }));
fs.writeFileSync(path.join(WY, "do_oceny.json"), JSON.stringify(doOceny, null, 1));
// arkusze kontaktowe dla krytyka: po 8 zrzutów (pełna wysokość, podpisane kluczem ekranu) — szybki przegląd wzrokowy
if (!flaga("--bez-arkuszy")) {
  const ark = path.join(WY, "arkusze"); fs.mkdirSync(ark, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1680, height: 900 } });
  const wszystkie = lista.flatMap((e) => e.zrzuty.map((z) => ({ ...z, klucz: e.klucz })));
  const N = 5;
  for (let i = 0; i < wszystkie.length; i += N) {
    const cz = wszystkie.slice(i, i + N);
    const html = `<body style="margin:0;background:#111;color:#eee;font:13px system-ui;"><div id="r" style="display:flex;gap:6px;padding:6px;align-items:flex-start">${cz.map((z) => `<div style="width:324px"><div style="height:34px;overflow:hidden"><b>${String(i + cz.indexOf(z) + 1)}</b> ${z.klucz}<br><span style="color:#999">${z.rozmiar} ${path.basename(z.plik).slice(0, 3)}</span></div><img style="width:324px" src="data:image/jpeg;base64,${fs.readFileSync(path.join(WY, z.miniatura)).toString("base64")}"></div>`).join("")}</div></body>`;
    await p.setContent(html); await p.waitForTimeout(150);
    const h = await p.evaluate(() => document.getElementById("r").getBoundingClientRect().height); await p.setViewportSize({ width: 1680, height: Math.ceil(h) + 4 });
    await p.screenshot({ path: path.join(ark, `arkusz_${String(i / N + 1).padStart(2, "0")}.png`) });
  }
  await b.close(); log(`• arkusze kontaktowe → ${ark}`);
}
// --zapisz-hashe: uzupełnia dhash w ocenach wzrokowych bez skrótu (po dopisaniu nowych ocen z obejrzanych zrzutów)
if (flaga("--zapisz-hashe")) {
  let n = 0;
  for (const e of ekrany.values()) { const w = oceny.ekrany?.[e.klucz]; if (w && (!w.dhash || flaga("--nadpisz-hashe"))) { w.dhash = Object.fromEntries(e.zrzuty.filter((r) => r.metryki).map((r) => [path.basename(r.plik), r.metryki.dhash])); n++; } }
  fs.writeFileSync(OCENY, JSON.stringify(oceny, null, 1) + "\n"); log(`• zapisano skróty obrazów dla ${n} ocen → ${OCENY}`);
}
const hist = path.join(BAZA, "historia.json");
const h = fs.existsSync(hist) ? JSON.parse(fs.readFileSync(hist, "utf8")) : [];
h.push({ start: znacznik, katalog: WY, ...wynik.podsumowanie }); fs.writeFileSync(hist, JSON.stringify(h, null, 1));
fs.rmSync(path.join(BAZA, "ostatni"), { force: true }); try { fs.symlinkSync(WY, path.join(BAZA, "ostatni")); } catch { /* */ }
fs.copyFileSync(path.join(WY, "recenzja.json"), path.join(BAZA, "recenzja.json"));
fs.writeFileSync(path.join(BAZA, "raport.html"), `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${path.relative(BAZA, path.join(WY, "raport.html"))}"><a href="${path.relative(BAZA, path.join(WY, "raport.html"))}">raport</a>`);

console.log(`\n✔ Recenzja: ${lista.length} ekranów, ${rekordy.length} zrzutów, średnia ${srednia}${poprz ? ` (poprzednio ${poprz.podsumowanie.srednia})` : ""}`);
console.log(`  raport: ${path.join(WY, "raport.html")}\n  JSON:   ${path.join(WY, "recenzja.json")}\n  do obejrzenia: ${doOceny.length} ekranów → ${path.join(WY, "do_oceny.json")}`);
console.log("  TOP-20 poprawek:");
for (const p of wynik.top20) console.log(`   ${String(p.nr).padStart(2)}. [P${p.priorytet}] ${p.problem.slice(0, 110)}  → ${p.wykonawca} (${p.pliki[0]}; ekrany: ${p.ekrany.slice(0, 3).join(", ")}${p.ekrany.length > 3 ? "…" : ""})`);
