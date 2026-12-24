#!/usr/bin/env node
// BRAMKA WYDAJNOŚCI przed łatką — cała gra na 3 profilach (komputer, iPhone, słaby Android) na buildzie PRODUKCYJNYM.
//   node scripts/wydajnosc/bramka.mjs [--buduj] [--strona KATALOG] [--profile desktop,iphone,android[,iphone-webkit]]
//                                     [--zapisz-baze] [--baza PLIK] [--prog 15] [--dni 30] [--sekundy 8] [--bez-sezonu]
// Kolejka: całość uruchamiaj przez flock $S/ciezkie.lock (przeglądarka + tsx), build (--buduj) sam staje w build.lock.
//   --buduj        scripts/wydajnosc/buduj.sh: expo export w osobnym worktree (migawka drzewa roboczego) → $S/wydajnosc/strona
//   --zapisz-baze  zapisuje wynik jako wartości bazowe ($S/wydajnosc/baza.json); bez tej flagi porównuje z bazą
// Mierzy: rozmiary paczek JS i zasobów (surowe, gzip, brotli), start zimny/ciepły, przejścia ekranów, FPS i czas wątku menu 3D,
// stadionu 3D, konferencji 3D i meczu 3D, stertę JS i szacunek pamięci GPU, czas dnia (przeglądarka, CPU spowolnione) oraz sezonu
// (headless, scripts/testy-gry/kariera.ts), rozmiar zapisu. Kod wyjścia 3 = regresja > progu (domyślnie 15%) względem bazy.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mierzProfil, PROFILE3 } from "./przegladarka3.mjs";

const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.WYDAJNOSC_TMP || (fs.existsSync(SCR) ? SCR : path.join(os.tmpdir(), "dziewiatka-wydajnosc"));
const WY = path.join(TMP, "wydajnosc"); fs.mkdirSync(WY, { recursive: true });
const BAZA = path.resolve(arg("--baza", path.join(WY, "baza.json")));
const PROG = +arg("--prog", 15);
const PROF = arg("--profile", "desktop,iphone,android").split(",");
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

if (flaga("--buduj")) execFileSync("bash", [path.join(TU, "buduj.sh")], { stdio: "inherit" });
const STRONA = path.resolve(arg("--strona", path.join(WY, "strona")));
if (!fs.existsSync(path.join(STRONA, "index.html"))) { console.error(`brak buildu ${STRONA} — użyj --buduj albo --strona`); process.exit(2); }

// ——————————————————— metryki: klucz → [opis, jednostka, kierunek (-1: mniej = lepiej), minimalna różnica bezwzględna]
const M = {
  paczka_start_kb: ["paczka startowa JS (surowa)", "KB", -1, 50], paczka_start_gz_kb: ["paczka startowa JS (gzip)", "KB", -1, 20], paczka_start_br_kb: ["paczka startowa JS (brotli)", "KB", -1, 15],
  js_razem_kb: ["cały JS (wszystkie części)", "KB", -1, 200], js_najwieksza_kb: ["największa część JS", "KB", -1, 100], zasoby_mb: ["zasoby (assets/, 3d/, ikony)", "MB", -1, 2], strona_mb: ["cała strona", "MB", -1, 3],
  start_zimny_ms: ["start zimny → menu", "ms", -1, 400], start_cieply_ms: ["start ciepły → menu", "ms", -1, 300], fcp_ms: ["pierwsze malowanie (FCP)", "ms", -1, 300], pobrane_do_menu_kb: ["pobrane do menu", "KB", -1, 100],
  nowa_kariera_ms: ["nowa kariera (kroki kreatora)", "ms", -1, 400], przejscie_max_ms: ["najwolniejsze przejście kreatora", "ms", -1, 300], zakladka_sr_ms: ["zakładka — średnio", "ms", -1, 30], zakladka_max_ms: ["zakładka — max", "ms", -1, 60],
  sterta_menu_mb: ["sterta JS w menu", "MB", -1, 5], sterta_kariera_mb: ["sterta JS po starcie kariery", "MB", -1, 5], sterta_dni_mb: ["sterta JS po dniach", "MB", -1, 6], sterta_mecz_mb: ["sterta JS w meczu 3D", "MB", -1, 8],
  okres_przygotowawczy_ms: ["okres przygotowawczy (przeglądarka)", "ms", -1, 500], dzien_sr_ms: ["dzień gry — średnio (przeglądarka)", "ms", -1, 20], dzien_max_ms: ["dzień gry — max (przeglądarka)", "ms", -1, 80],
  zapis_kb: ["rozmiar zapisu (po dniach)", "KB", -1, 100], autozapis_ms: ["autozapis", "ms", -1, 50],
  sezon_symulacja_s: ["symulacja sezonu (headless node)", "s", -1, 5], sezon_dzien_sr_ms: ["dzień — średnio (headless node)", "ms", -1, 4], nowy_sezon_ms: ["nowy sezon (headless node)", "ms", -1, 100], zapis_po_sezonie_kb: ["zapis po sezonie", "KB", -1, 100],
};
for (const [k, o] of [["menu3d", "menu 3D"], ["stadion3d", "stadion 3D"], ["konferencja3d", "konferencja 3D"], ["mecz3d", "mecz 3D"]]) {
  M[`${k}_fps`] = [`${o} — kl./s (zmierzone, SwiftShader)`, "fps", +1, 3];
  M[`${k}_fps_szac`] = [`${o} — kl./s szac. (limit wątku JS)`, "fps", +1, 3];
  M[`${k}_watek_ms`] = [`${o} — wątek JS na klatkę`, "ms", -1, 3];
  M[`${k}_ms_p95`] = [`${o} — czas klatki p95`, "ms", -1, 15];
  M[`${k}_wywolania`] = [`${o} — wywołania rysowania / klatkę`, "", -1, 20];
  M[`${k}_gpu_mb`] = [`${o} — pamięć GPU (szacunek)`, "MB", -1, 10];
  M[`${k}_rss_gpu_mb`] = [`${o} — RSS procesu GPU`, "MB", -1, 40];
}

// ——————————————————— 1) rozmiary paczek i zasobów
function rozmiary(kat) {
  const html = fs.readFileSync(path.join(kat, "index.html"), "utf8");
  const start = [...html.matchAll(/<script[^>]+src="\.?\/?([^"]+\.js)"/g)].map((m) => m[1]).filter((f) => fs.existsSync(path.join(kat, f)));
  const JSK = path.join(kat, "_expo/static/js/web");
  const czesci = fs.existsSync(JSK) ? fs.readdirSync(JSK).filter((f) => f.endsWith(".js")).map((f) => ({ f, b: fs.statSync(path.join(JSK, f)).size })) : [];
  const du = (d) => { let s = 0; if (!fs.existsSync(d)) return 0; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); s += e.isDirectory() ? du(p) : fs.statSync(p).size; } return s; };
  let sb = 0, gz = 0, br = 0;
  for (const f of start) { const b = fs.readFileSync(path.join(kat, f)); sb += b.length; gz += zlib.gzipSync(b, { level: 9 }).length; br += zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }).length; }
  const kb = (b) => Math.round(b / 1024), mb = (b) => Math.round((b / 1048576) * 10) / 10;
  const top = [...czesci].sort((a, b) => b.b - a.b).slice(0, 8).map((x) => [x.f, kb(x.b)]);
  const podk = Object.fromEntries(fs.readdirSync(kat, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => [e.name, mb(du(path.join(kat, e.name)))]));
  const assets = path.join(kat, "assets"); const podA = fs.existsSync(assets) ? Object.fromEntries(fs.readdirSync(assets, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => [e.name, mb(du(path.join(assets, e.name)))])) : {};
  const wynik = { paczka_start_kb: kb(sb), paczka_start_gz_kb: kb(gz), paczka_start_br_kb: kb(br), js_razem_kb: kb(czesci.reduce((a, x) => a + x.b, 0)), js_najwieksza_kb: top[0]?.[1] ?? 0,
    zasoby_mb: mb(du(assets) + du(path.join(kat, "3d")) + du(path.join(kat, "ikony"))), strona_mb: mb(du(kat)) };
  return { wynik, szczegoly: { pliki_startowe: start, czesci: czesci.length, najwieksze_czesci_kb: top, katalogi_mb: podk, assets_mb: podA } };
}

// ——————————————————— 2) symulacja sezonu headless (prawdziwy silnik + bot, scripts/testy-gry/kariera.ts)
function sezon() {
  const kod = arg("--scenariusz", "20261203:slaskie-b-bytom:4:istniejacy:kariera:0");
  log("• sezon headless", kod);
  const r = spawnSync("npx", ["tsx", "scripts/testy-gry/kariera.ts", kod, JSON.stringify({ sezony: 1, szybko: true })], { cwd: GRA, encoding: "utf8", timeout: 3600000, maxBuffer: 1 << 28, env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=3500" } });
  const l = (r.stdout || "").split("\n").find((x) => x.startsWith("@@") && x.includes('"wynik"'));
  if (!l) { log("  błąd przebiegu headless", (r.stderr || "").slice(-300)); return { wynik: {}, szczegoly: { blad: (r.stderr || "").slice(-600) } }; }
  const w = JSON.parse(l.slice(2)).wynik;
  const wynik = { sezon_symulacja_s: Math.round(w.czasy.calosc / 100) / 10, sezon_dzien_sr_ms: w.czasy.srDniaMs, nowy_sezon_ms: w.czasy.nowySezonMs[0] ?? null, zapis_po_sezonie_kb: w.rozmiaryKB[0] ?? null };
  log(`  sezon ${wynik.sezon_symulacja_s} s (${w.dniRozegrane} dni, śr. ${w.czasy.srDniaMs} ms, max ${w.czasy.maxDniaMs} ms — ${w.czasy.maxDzien}), zapis ${wynik.zapis_po_sezonie_kb} KB`);
  return { wynik, szczegoly: { klub: w.klub, liga: w.ligaStart, dni: w.dniRozegrane, max_dnia_ms: w.czasy.maxDniaMs, max_dzien: w.czasy.maxDzien, przerwana: w.przerwana ?? null } };
}

async function serwer(kat) {
  const http = await import("node:http");
  const TYPY = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".css": "text/css", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".ttf": "font/ttf", ".onnx": "application/octet-stream" };
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent((req.url || "/").split("?")[0]); if (u.endsWith("/")) u += "index.html";
    if (/\/sw\.js$/.test(u)) { res.writeHead(404); return res.end(); } // bez service workera (w tle pobierałby całą grę)
    const f = path.join(kat, path.normalize(u).replace(/^(\.\.[/\\])+/, ""));
    if (!f.startsWith(kat) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    // kompresja jak na hostingu (GitHub Pages / Netlify: gzip dla tekstu) — rozmiar transferu i czas startu realne
    const tekst = /\.(js|html|json|css|svg|webmanifest)$/.test(f);
    const h = { "content-type": TYPY[path.extname(f)] || "application/octet-stream", "cache-control": /index\.html$/.test(f) ? "no-cache" : "max-age=31536000" };
    if (tekst && /gzip/.test(req.headers["accept-encoding"] || "")) { h["content-encoding"] = "gzip"; res.writeHead(200, h); return fs.createReadStream(f).pipe(zlib.createGzip({ level: 6 })).pipe(res); }
    res.writeHead(200, h); fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  return { srv, url: `http://127.0.0.1:${srv.address().port}/` };
}

function porownaj(teraz, baza) {
  const alarmy = [], wiersze = [];
  const grupy = [["wspolne", teraz.wspolne, baza?.wspolne], ...Object.keys(teraz.profile).map((p) => [p, teraz.profile[p].wyniki, baza?.profile?.[p]?.wyniki])];
  for (const [g, b, a] of grupy) for (const [k, v] of Object.entries(b ?? {})) {
    const d = M[k]; if (!d || v == null) continue; const [opis, j, kier, minAbs] = d; const was = a?.[k];
    let zm = null, zle = false;
    if (was != null && was !== 0) { zm = ((v - was) / Math.abs(was)) * 100; zle = kier < 0 ? zm > PROG && v - was >= minAbs : -zm > PROG && was - v >= minAbs; }
    if (zle) alarmy.push(`[${g}] ${opis}: ${was} → ${v} ${j} (${zm > 0 ? "+" : ""}${zm.toFixed(0)}%)`);
    wiersze.push(`${zle ? "!!" : "  "} ${g.padEnd(9)} ${opis.padEnd(52)} ${String(was ?? "—").padStart(8)} → ${String(v).padStart(8)} ${j.padEnd(4)} ${zm == null ? "" : (zm > 0 ? "+" : "") + zm.toFixed(0) + "%"}`);
  }
  return { alarmy, wiersze };
}

// ——————————————————— cele gracza (9.12): słaby Android ≥ 30 kl./s w meczu, start < 6 s
function cele(t) {
  const a = t.profile.android?.wyniki ?? {};
  return [
    { cel: "słaby Android: mecz 3D ≥ 30 kl./s (limit wątku JS)", wartosc: a.mecz3d_fps_szac, ok: a.mecz3d_fps_szac != null && a.mecz3d_fps_szac >= 30 },
    { cel: "słaby Android: wątek JS meczu ≤ 33,3 ms/kl.", wartosc: a.mecz3d_watek_ms, ok: a.mecz3d_watek_ms != null && a.mecz3d_watek_ms <= 33.3 },
    { cel: "słaby Android: start ciepły < 6 s", wartosc: a.start_cieply_ms, ok: a.start_cieply_ms != null && a.start_cieply_ms < 6000 },
    { cel: "słaby Android: start zimny („4G”) < 6 s", wartosc: a.start_zimny_ms, ok: a.start_zimny_ms != null && a.start_zimny_ms < 6000 },
  ];
}

(async () => {
  const t0 = Date.now();
  const teraz = { data: new Date().toISOString(), strona: STRONA, meta: fs.existsSync(STRONA + ".meta") ? JSON.parse(fs.readFileSync(STRONA + ".meta", "utf8")) : null, obciazenie: os.loadavg().map((x) => +x.toFixed(1)), wspolne: {}, szczegoly: {}, profile: {} };
  log("• rozmiary paczek");
  const R = rozmiary(STRONA); Object.assign(teraz.wspolne, R.wynik); teraz.szczegoly.paczki = R.szczegoly;
  log("  ", JSON.stringify(R.wynik));
  if (!flaga("--bez-sezonu")) { const S = sezon(); Object.assign(teraz.wspolne, S.wynik); teraz.szczegoly.sezon = S.szczegoly; }
  const S = await serwer(STRONA);
  try {
    for (const n of PROF) {
      if (!PROFILE3[n]) { log("pomijam nieznany profil", n); continue; }
      try { teraz.profile[n] = await mierzProfil(n, S.url, { katalog: WY, dni: +arg("--dni", 30), sekundy: +arg("--sekundy", 8), log }); }
      catch (e) { log(`  ✗ profil ${n}:`, String(e.message || e).split("\n")[0]); teraz.profile[n] = { profil: n, bledy: [String(e.message || e).slice(0, 300)], wyniki: {} }; }
    }
  } finally { S.srv.close(); }
  teraz.cele = cele(teraz);
  teraz.czas_s = Math.round((Date.now() - t0) / 1000);
  fs.writeFileSync(path.join(WY, "ostatni.json"), JSON.stringify(teraz, null, 1));
  fs.appendFileSync(path.join(WY, "historia.jsonl"), JSON.stringify(teraz) + "\n");
  const baza = fs.existsSync(BAZA) ? JSON.parse(fs.readFileSync(BAZA, "utf8")) : null;
  const { alarmy, wiersze } = porownaj(teraz, flaga("--zapisz-baze") ? null : baza);
  console.log(`\n—— wyniki${baza && !flaga("--zapisz-baze") ? ` (baza z ${baza.data})` : ""} ——`); for (const w of wiersze) console.log(w);
  console.log("\n—— cele ——"); for (const c of teraz.cele) console.log(`  ${c.ok ? "✓" : "✗"} ${c.cel}: ${c.wartosc ?? "—"}`);
  for (const [n, p] of Object.entries(teraz.profile)) if (p.bledy?.length) console.log(`\nbłędy (${n}): ${p.bledy.slice(0, 4).join(" | ")}`);
  if (teraz.obciazenie[0] > os.cpus().length * 1.5) console.log(`\nUWAGA: obciążenie maszyny ${teraz.obciazenie[0]} przy ${os.cpus().length} rdzeniach — czasy mogą być zawyżone (powtórz pomiar).`);
  if (flaga("--zapisz-baze")) { fs.writeFileSync(BAZA, JSON.stringify(teraz, null, 1)); console.log(`\nzapisano bazę: ${BAZA}`); return; }
  if (!baza) { console.log(`\nbrak bazy ${BAZA} — uruchom z --zapisz-baze`); return; }
  if (alarmy.length) { console.log(`\nALARM — regresja > ${PROG}% względem bazy:`); for (const a of alarmy) console.log("  ! " + a); process.exit(3); }
  console.log(`\nBRAMKA OK — bez regresji > ${PROG}% względem bazy.`);
})().catch((e) => { console.error(e); process.exit(1); });
