#!/usr/bin/env node
// TEST PAMIĘCI KONFERENCJI / ROZMOWY 3D — kilka konferencji pomeczowych z rzędu (montaż → pytania i odpowiedzi → odmontowanie),
// jak w karierze po kolejnych meczach. Po każdej: odśmiecanie (CDP) i pomiar:
//   sterta JS i węzły DOM (CDP Performance.getMetrics), RSS procesu karty i GPU (/proc),
//   żywe obiekty WebGL (tekstury, bufory, programy, framebuffery, renderbuffery) w kontekstach, które nie zostały utracone,
//   konteksty WebGL (strażnik window.__dzWebgl), workery, AudioContext, adresy blob: (createObjectURL bez revokeObjectURL).
// Do tego symulacja iOS: utrata kontekstu WebGL w trakcie pierwszej konferencji (loseContext → restoreContext) — scena ma się odbudować.
// Wzrost między pierwszą a ostatnią konferencją = wyciek.
//   node scripts/konferencja-restart/pamiec.mjs [--cykle 6] [--scena konferencja|rozmowa|obie] [--lekka 1|0] [--profil iphone|android] [--bez-budowy]
// Wynik: <scratchpad>/konferencja-restart/pamiec_<profil>_<lekka>.json + tabela na ekranie. Kod 1 = wyciek.
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const CYKLE = +arg("--cykle", "6"), SCENA = arg("--scena", "obie"), LEKKA = arg("--lekka", "1"), PR = arg("--profil", "iphone");
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const BUD = katalogRoboczy("konferencja-restart/bud"), WY = katalogRoboczy("konferencja-restart");
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const LOCK = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/build.lock";

if (!process.argv.includes("--bez-budowy")) {
  const P = "scripts/studio-grafiki/podglad";
  const esb = [path.join(GRA, "node_modules/.bin/esbuild"), "scripts/konferencja-restart/podglad.tsx", "--bundle", "--format=iife", `--outfile=${BUD}/podglad.js`, "--asset-names=a/[name]-[hash]",
    `--alias:react-native=./${P}/react-native.ts`, `--alias:expo-status-bar=./${P}/expo-status-bar.tsx`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
    "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.mp3=file", "--loader:.ogg=file", "--loader:.glb=file", "--loader:.ttf=file",
    "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
    "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error", "--minify"];
  // kolejka buildów (build.lock) — maszyna ma mało pamięci
  execFileSync("flock", [LOCK, ...esb], { cwd: GRA, stdio: "inherit" });
  fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="podglad.js"></script></body></html>`);
  log("zbudowano podgląd", BUD);
}

/** Skrypt startowy: liczniki żywych obiektów WebGL na kontekst + workery, AudioContext, blob: URL. */
function liczniki(lekka) {
  try { localStorage.setItem("dz_lekka", lekka); localStorage.setItem("dz_glos", "0"); } catch { /* */ }
  const ctxs = []; const L = (window.__kr_licz = { workery: 0, workeryZamk: 0, audio: 0, audioZamk: 0, bloby: 0, blobyZw: 0 });
  const PARY = [["createTexture", "deleteTexture", "tekstury"], ["createBuffer", "deleteBuffer", "bufory"], ["createProgram", "deleteProgram", "programy"], ["createFramebuffer", "deleteFramebuffer", "fbo"], ["createRenderbuffer", "deleteRenderbuffer", "rbo"], ["createVertexArray", "deleteVertexArray", "vao"]];
  const stan = new WeakMap();
  const st = (g) => { let s = stan.get(g); if (!s) { s = { tekstury: 0, bufory: 0, programy: 0, fbo: 0, rbo: 0, vao: 0 }; stan.set(g, s); ctxs.push(new WeakRef(g)); } return s; };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue; const P = C.prototype;
    for (const [c, d, k] of PARY) {
      if (!P[c]) continue; const oc = P[c], od = P[d];
      P[c] = function (...a) { const r = oc.apply(this, a); if (r) st(this)[k]++; return r; };
      P[d] = function (o, ...a) { if (o) st(this)[k]--; return od.call(this, o, ...a); };
    }
  }
  window.__kr_gl = () => { const w = { konteksty: 0, utracone: 0, tekstury: 0, bufory: 0, programy: 0, fbo: 0, rbo: 0, vao: 0 }; for (const r of ctxs) { const g = r.deref(); if (!g) continue; if (g.isContextLost()) { w.utracone++; continue; } w.konteksty++; const s = stan.get(g); for (const k in s) w[k] += s[k]; } return w; };
  if (window.Worker) { const W0 = window.Worker; window.Worker = class extends W0 { constructor(...a) { super(...a); L.workery++; } terminate() { L.workeryZamk++; return super.terminate(); } }; }
  for (const n of ["AudioContext", "webkitAudioContext"]) { const A0 = window[n]; if (!A0) continue; window[n] = class extends A0 { constructor(...a) { super(...a); L.audio++; } close() { L.audioZamk++; return super.close(); } }; }
  const cu = URL.createObjectURL, ru = URL.revokeObjectURL; URL.createObjectURL = function (o) { L.bloby++; return cu.call(URL, o); }; URL.revokeObjectURL = function (u) { L.blobyZw++; return ru.call(URL, u); };
}

const { chromium } = playwright();
const pr = PROFILE[PR];
const PROFIL_DIR = path.join(WY, "profil-" + process.pid);
const srv = await serwer(BUD);
const ctx = await chromium.launchPersistentContext(PROFIL_DIR, { args: ARGUMENTY_GL, ...pr.kontekst, locale: "pl-PL" });
const p = ctx.pages()[0] ?? await ctx.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
await p.addInitScript(liczniki, LEKKA);
const cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable");

const rssMB = () => {
  const w = { karta: 0, gpu: 0 };
  try {
    const proc = new Map();
    for (const pid of fs.readdirSync("/proc")) { if (!/^\d+$/.test(pid)) continue; try { const s = fs.readFileSync(`/proc/${pid}/stat`, "utf8"); proc.set(+pid, { ppid: +s.slice(s.lastIndexOf(")") + 2).split(" ")[1], cmd: fs.readFileSync(`/proc/${pid}/cmdline`, "utf8") }); } catch { /* */ } }
    const nasze = new Set([...proc].filter(([, v]) => v.cmd.includes(PROFIL_DIR)).map(([k]) => k));
    for (let zm = true; zm;) { zm = false; for (const [k, v] of proc) if (!nasze.has(k) && nasze.has(v.ppid)) { nasze.add(k); zm = true; } }
    for (const pid of nasze) { const cmd = proc.get(pid).cmd; const typ = /--type=renderer/.test(cmd) ? "karta" : /--type=gpu-process/.test(cmd) ? "gpu" : null; if (!typ) continue; const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, "utf8")); if (m) w[typ] = Math.max(w[typ], Math.round(+m[1] / 1024)); }
  } catch { /* */ }
  return w;
};
const pomiar = async (opis) => {
  for (let i = 0; i < 2; i++) { await cdp.send("HeapProfiler.collectGarbage").catch(() => {}); await p.waitForTimeout(300); }
  const m = await cdp.send("Performance.getMetrics"); const g = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0;
  const s = await p.evaluate(() => ({ gl: window.__kr_gl(), l: window.__kr_licz, w: window.__dzWebgl?.diag, plotna: document.querySelectorAll("canvas").length, skrzynka: window.__dzSkrzynka?.probka() }));
  const r = rssMB();
  const w = { opis, heapMB: +(g("JSHeapUsedSize") / 1048576).toFixed(1), wezly: g("Nodes"), rssKarta: r.karta, rssGpu: r.gpu, ...s.gl, zyweWebgl: s.w?.zywe, utworzoneWebgl: s.w?.utworzone, workery: s.l.workery - s.l.workeryZamk, audio: s.l.audio - s.l.audioZamk, bloby: s.l.bloby - s.l.blobyZw, plotna: s.plotna, ekran: s.skrzynka?.ekran ?? null };
  log(`${opis.padEnd(26)} sterta ${String(w.heapMB).padStart(6)} MB · węzły ${String(w.wezly).padStart(5)} · RSS karta ${w.rssKarta} / GPU ${w.rssGpu} MB · GL: ${w.konteksty} kont. (${w.utracone} utr.), tekstury ${w.tekstury}, bufory ${w.bufory}, programy ${w.programy}, FBO ${w.fbo} · strażnik ${w.zyweWebgl}/${w.utworzoneWebgl} · workery ${w.workery}, audio ${w.audio}, blob ${w.bloby}`);
  return w;
};

await p.goto(srv.url, { timeout: 120000 });
await p.waitForFunction(() => !!window.__kr, null, { timeout: 60000 });
const wyniki = { profil: PR, lekka: LEKKA, cykle: CYKLE, pomiary: [] };
wyniki.pomiary.push(await pomiar("start"));
const PYT = ["Trenerze, czy po dzisiejszej porażce posada nie jest zagrożona?", "Dlaczego kapitan zszedł w przerwie?", "Co z sędzią w 70. minucie?", "Jak ocenia pan zmienników?"];
const POZ = [1, 3, 5, 7, 9];
for (let c = 0; c < CYKLE; c++) {
  for (const sc of SCENA === "obie" ? ["konferencja", "rozmowa"] : [SCENA]) {
    const poz = POZ[c % POZ.length];
    await p.evaluate(([s, z]) => window.__kr.pokaz(s, z), [sc, poz]);
    await p.waitForFunction(() => !!document.querySelector("canvas"), null, { timeout: 60000 }).catch(() => bledy.push("brak płótna"));
    await p.waitForTimeout(c === 0 ? 8000 : 2500); // pierwsza: modele z Blendera
    for (let i = 0; i < (sc === "konferencja" ? 4 : 2); i++) {
      await p.evaluate(([t, k]) => window.__kr.pytanie(t, k), [PYT[i], `dz:${i}`]); await p.waitForTimeout(1200);
      await p.evaluate((r) => window.__kr.odpowiedz("Pracujemy dalej, w sobotę pokażemy charakter.", r, r === 0), i % 2 ? 3 : -3); await p.waitForTimeout(1200);
    }
    if (c === 0 || c === CYKLE - 1) wyniki.pomiary.push(await pomiar(`${sc} ${c + 1} (otwarta)`));
    if (c === 0 && sc === "konferencja") {
      // symulacja iOS: system odbiera kontekst WebGL w trakcie konferencji (WEBGL_lose_context), potem go oddaje
      const przed = await p.evaluate(() => window.__dzWebgl?.diag.utworzone ?? 0);
      await p.evaluate(() => { const c = document.querySelector("canvas"); const g = c && (c.getContext("webgl2") || c.getContext("webgl")); window.__kr_ext = g && g.getExtension("WEBGL_lose_context"); window.__kr_ext?.loseContext(); });
      await p.waitForTimeout(1000); await p.evaluate(() => window.__kr_ext?.restoreContext()); await p.waitForTimeout(4000);
      const po = await p.evaluate(() => ({ utw: window.__dzWebgl?.diag.utworzone ?? 0, gl: window.__kr_gl(), plotna: document.querySelectorAll("canvas").length }));
      const odbud = po.utw > przed && po.gl.konteksty === 1 && po.plotna === 1;
      wyniki.utrataKontekstu = { przed, ...po, odbudowana: odbud };
      log(odbud ? "✓ utrata kontekstu WebGL w trakcie konferencji → scena odbudowana (1 płótno, 1 żywy kontekst)" : `✗ utrata kontekstu: ${JSON.stringify(po)}`);
    }
    await p.evaluate(() => window.__kr.ukryj()); await p.waitForTimeout(1500);
    wyniki.pomiary.push(await pomiar(`${sc} ${c + 1} (zamknięta)`));
  }
}
// strażnik zwalnia porzucone płótna po 20 s — pomiar po tym czasie
await p.waitForTimeout(24000); wyniki.pomiary.push(await pomiar("po 24 s spokoju"));
wyniki.bledy = bledy;
const zam = wyniki.pomiary.filter((x) => /zamknięta/.test(x.opis));
const pierwsza = zam[SCENA === "obie" ? 1 : 0], ostatnia = zam[zam.length - 1], koniec = wyniki.pomiary[wyniki.pomiary.length - 1];
const problemy = [];
if (koniec.konteksty > 0) problemy.push(`po zamknięciu scen żyje ${koniec.konteksty} kontekstów WebGL`);
if (ostatnia.tekstury > pierwsza.tekstury + 2 || ostatnia.bufory > pierwsza.bufory + 4) problemy.push(`obiekty WebGL rosną: tekstury ${pierwsza.tekstury}→${ostatnia.tekstury}, bufory ${pierwsza.bufory}→${ostatnia.bufory}`);
if (ostatnia.heapMB > pierwsza.heapMB + 6) problemy.push(`sterta JS rośnie: ${pierwsza.heapMB} → ${ostatnia.heapMB} MB`);
if (ostatnia.workery > 0 || ostatnia.audio > 1 || ostatnia.bloby > pierwsza.bloby) problemy.push(`otwarte: workery ${ostatnia.workery}, audio ${ostatnia.audio}, blob ${ostatnia.bloby}`);
if (wyniki.utrataKontekstu && !wyniki.utrataKontekstu.odbudowana) problemy.push("scena konferencji nie odbudowała się po utracie kontekstu WebGL");
wyniki.problemy = problemy;
const plik = path.join(WY, `pamiec_${PR}_lekka${LEKKA}.json`); fs.writeFileSync(plik, JSON.stringify(wyniki, null, 1));
log(problemy.length ? "✗ " + problemy.join("; ") : "✓ bez wycieków między konferencjami", "·", plik, bledy.length ? `· błędy strony: ${bledy.slice(0, 3).join(" | ")}` : "");
await ctx.close(); srv.zamknij(); fs.rmSync(PROFIL_DIR, { recursive: true, force: true });
process.exit(problemy.length ? 1 : 0);
