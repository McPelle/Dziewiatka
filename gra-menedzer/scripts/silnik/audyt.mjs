#!/usr/bin/env node
// BENCHMARK / AUDYT SILNIKA 3D — Playwright (Chromium) + CDP.
//   node scripts/silnik/audyt.mjs [--html plik.html] [--buduj] [--prototyp] [--sekundy 15] [--wyjscie katalog] [--bez-throttle]
// Otwiera kompilację testową (jeden plik html), przechodzi do meczu 3D (kamera TV), mierzy przy normalnym CPU i przy 4× spowolnieniu
// (Emulation.setCPUThrottlingRate): FPS (średnia, 1% low), czasy klatek, wywołania rysowania, trójkąty, pamięć tekstur/geometrii,
// sterta JS, długie zadania; robi zrzuty z kamery TV i sprawdza „kwadratowość”: niskie segmenty siatek, skoki animacji (kości),
// ślizganie stóp na murawie, piłkę w murawie, ustawienia renderera (DPR, AA, anizotropia, cienie), kandydatów do instancjonowania.
// Scena jest dostępna BEZ zmian w kodzie gry: three.js zgłasza Scene/WebGLRenderer przez __THREE_DEVTOOLS__ (wstrzykiwany przed startem).
// Gdy w kompilacji jest podpięty src/ui/three/debugSilnika.ts (window.__silnik) — dodatkowo: wagi mikserów i prototypy obrazu przed/po.
// Wynik: <wyjscie>/raport.json, <wyjscie>/raport.html, <wyjscie>/*.png
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const TU = path.dirname(fileURLToPath(import.meta.url));
const GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const TMP = process.env.SILNIK_TMP || (fs.existsSync((process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad")) ? (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") : path.join(os.tmpdir(), "dziewiatka-silnik"));
const WY = path.resolve(arg("--wyjscie", path.join(TMP, "silnik_raport")));
const SEK = +arg("--sekundy", 15);
fs.mkdirSync(WY, { recursive: true });

function buduj(zrodlo, html) {
  const dist = html.replace(/\.html$/, "_dist");
  console.log("• kompilacja", zrodlo, "→", html, "(expo export, kilka minut)");
  fs.rmSync(dist, { recursive: true, force: true });
  execSync(`npx expo export --platform web --output-dir ${dist}`, { cwd: zrodlo, stdio: "ignore", timeout: 900000 });
  execSync(`node scripts/build-html.mjs ${dist} ${html}`, { cwd: zrodlo, stdio: "ignore" });
}

/** Kopia gry z jedną linią podpięcia debugSilnika (repo nietknięte) — do pomiarów prototypów obrazu przed/po. */
function kopiaZHakiem() {
  const K = path.join(TMP, "silnik_kopia");
  fs.rmSync(K, { recursive: true, force: true }); fs.mkdirSync(K, { recursive: true });
  for (const e of fs.readdirSync(GRA)) {
    if (e === "node_modules" || e === ".expo" || e === "dist") continue;
    fs.cpSync(path.join(GRA, e), path.join(K, e), { recursive: true });
  }
  fs.symlinkSync(path.join(GRA, "node_modules"), path.join(K, "node_modules"));
  const p = path.join(K, "src/ui/three/Mecz3D.tsx"); let s = fs.readFileSync(p, "utf8");
  s = s.replace(/(import \* as THREE from "three";\n)/, `$1import { podlaczSilnik } from "./debugSilnika";\n`);
  s = s.replace(/(\n\s*const ustawJakosc = \(\) => \{)/, `\n    podlaczSilnik({ renderer, scena, kamera: cam, composer });$1`);
  if (!s.includes("podlaczSilnik({")) throw new Error("nie udało się wstawić haka do kopii Mecz3D.tsx");
  fs.writeFileSync(p, s);
  // --model plik.glb: kopia gry z klipami z generatora ruchu (np. silnik_wyjscie/pilkarz_gen_m.glb) — porównanie ruchu w meczu przed/po
  const model = arg("--model");
  if (model) {
    const mp = path.join(K, "src/ui/three/modelPilkarza.ts"); const nag = fs.readFileSync(mp, "utf8").split("\n")[0];
    fs.writeFileSync(mp, nag + '\nexport const PILKARZ_GLB = "' + fs.readFileSync(path.resolve(model)).toString("base64") + '";\n');
  }
  return K;
}

let HTML = path.resolve(arg("--html", path.join(TMP, "test_u.html")));
if (flaga("--prototyp")) { HTML = path.join(TMP, arg("--model") ? "test_silnik_proto_model.html" : "test_silnik_proto.html"); if (!flaga("--bez-budowania") || !fs.existsSync(HTML)) buduj(kopiaZHakiem(), HTML); }
else if (flaga("--buduj")) { HTML = path.join(TMP, "test_silnik.html"); buduj(GRA, HTML); }
if (flaga("--tylko-buduj")) { console.log("• zbudowano", HTML); process.exit(0); }
if (!fs.existsSync(HTML)) { console.error("Brak kompilacji testowej:", HTML, "(użyj --buduj)"); process.exit(1); }

// ———————————————————— kod wstrzykiwany do strony przed startem aplikacji
const INIT = () => {
  window.__silnikAudyt = true;
  const A = (window.__audyt = { renderery: [], sceny: [], dlugie: [], klatki: [], start: performance.now() });
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener("observe", (e) => {
    const d = e.detail;
    if (d && d.isScene) A.sceny.push(new WeakRef(d));
    else if (d && d.info && typeof d.render === "function" && d.domElement) {
      A.renderery.push(new WeakRef(d));
      const r0 = d.render; d.__acc = { c: 0, t: 0, n: 0 };
      d.render = function (s, c) { r0.call(this, s, c); this.__acc.c += this.info.render.calls; this.__acc.t += this.info.render.triangles; this.__acc.n++; };
    }
  });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) A.dlugie.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); } catch { /* brak API */ }
  let ost = 0;
  const raf = (t) => {
    if (ost) {
      const r = A.renderer?.deref(); const acc = r?.__acc;
      A.klatki.push([t, t - ost, acc ? acc.c : 0, acc ? acc.t : 0, acc ? acc.n : 0]);
      if (acc) { acc.c = 0; acc.t = 0; acc.n = 0; }
      if (A.klatki.length > 30000) A.klatki.splice(0, 15000);
    }
    ost = t; requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
};

// ———————————————————— funkcje uruchamiane w stronie
const WYBIERZ = () => {
  const A = window.__audyt;
  const sceny = A.sceny.map((w) => w.deref()).filter(Boolean);
  let best = null, bn = -1;
  for (const s of sceny) { let n = 0; s.traverse((o) => { if (o.isSkinnedMesh) n++; }); if (n > bn) { bn = n; best = s; } }
  const rend = A.renderery.map((w) => w.deref()).filter((r) => r && r.domElement?.isConnected);
  const r = rend.sort((a, b) => b.domElement.width * b.domElement.height - a.domElement.width * a.domElement.height)[0];
  A.scena = best ? new WeakRef(best) : null; A.renderer = r ? new WeakRef(r) : null;
  return { scen: sceny.length, skinned: bn, renderer: !!r, silnik: !!window.__silnik };
};

const POMIAR = (od) => {
  const A = window.__audyt; const k = A.klatki.filter((x) => x[0] >= od);
  const dt = k.map((x) => x[1]).sort((a, b) => a - b);
  const sr = dt.reduce((a, b) => a + b, 0) / Math.max(1, dt.length);
  const p = (q) => dt[Math.min(dt.length - 1, Math.floor(q * dt.length))] || 0;
  const n1 = Math.max(1, Math.floor(dt.length * 0.01)); const low1 = dt.slice(-n1).reduce((a, b) => a + b, 0) / n1;
  const zR = k.filter((x) => x[4] > 0);
  const avg = (i) => zR.reduce((a, x) => a + x[i], 0) / Math.max(1, zR.length);
  const dl = A.dlugie.filter((x) => x[0] >= od);
  const r = A.renderer?.deref();
  return {
    klatek: dt.length, fps_sr: +(1000 / sr).toFixed(1), fps_1proc_low: +(1000 / low1).toFixed(1), klatka_p50_ms: +p(0.5).toFixed(1), klatka_p95_ms: +p(0.95).toFixed(1), klatka_p99_ms: +p(0.99).toFixed(1),
    wywolania_na_klatke: Math.round(avg(2)), trojkaty_na_klatke: Math.round(avg(3)), renderow_na_klatke: +avg(4).toFixed(1),
    dlugie_zadania: dl.length, dlugie_zadania_ms: Math.round(dl.reduce((a, x) => a + x[1], 0)),
    pamiec_gpu: r ? { tekstury: r.info.memory.textures, geometrie: r.info.memory.geometries, programy: r.info.programs?.length ?? null } : null,
    sterta_js_mb: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
  };
};

const INSPEKCJA = () => {
  const A = window.__audyt; const sc = A.scena?.deref(); const r = A.renderer?.deref();
  if (!sc) return { blad: "brak sceny meczu" };
  const geos = new Map(), mats = new Set(), texs = new Map(); let mesze = 0, skinned = 0, inst = 0, lod = 0, trojSceny = 0;
  const niskie = {}; const grupy = new Map(); const postacie = []; const kibice = []; const triSk = new Map(); let skinnedN = 0; const szkielety = []; const swiatla = [];
  const tri = (g) => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;
  sc.traverse((o) => {
    if (o.isLOD) lod++;
    if (o.isLight) swiatla.push({ typ: o.type, cien: !!o.castShadow, mapa: o.shadow?.mapSize ? [o.shadow.mapSize.x, o.shadow.mapSize.y] : null });
    if (!o.isMesh) return;
    mesze++; if (o.isSkinnedMesh) skinned++; if (o.isInstancedMesh) inst++;
    const g = o.geometry; geos.set(g.uuid, g); const n = tri(g) * (o.isInstancedMesh ? o.count : 1); trojSceny += n;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) { if (!m) continue; mats.add(m.uuid); for (const k of Object.keys(m)) { const t = m[k]; if (t && t.isTexture) texs.set(t.uuid, t); } }
    if (o.isSkinnedMesh && o.skeleton) { skinnedN++; szkielety.push(o.skeleton); }
    if (o.isSkinnedMesh && o.skeleton) triSk.set(o.skeleton.bones[0], (triSk.get(o.skeleton.bones[0]) || 0) + tri(g));
    // niska liczba segmentów (widoczna „kanciastość”): kule < 16 południków, walce < 12 przy promieniu > 10 cm (z uwzględnieniem skali)
    const P = g.parameters; if (P) {
      const sk = o.matrixWorld.getMaxScaleOnAxis();
      let zly = null;
      if (g.type === "SphereGeometry" && P.widthSegments < 16 && P.radius * sk > 0.08) zly = `kula r=${(P.radius * sk).toFixed(2)} seg=${P.widthSegments}×${P.heightSegments}`;
      if (g.type === "CylinderGeometry" && P.radialSegments < 12 && Math.max(P.radiusTop, P.radiusBottom) * sk > 0.1) zly = `walec r=${(Math.max(P.radiusTop, P.radiusBottom) * sk).toFixed(2)} seg=${P.radialSegments}`;
      if ((g.type === "CircleGeometry" || g.type === "RingGeometry") && (P.segments ?? P.thetaSegments) < 16 && (P.radius ?? P.outerRadius) * sk > 0.2) zly = `${g.type} r=${((P.radius ?? P.outerRadius) * sk).toFixed(2)} seg=${P.segments ?? P.thetaSegments}`;
      if (g.type === "TorusGeometry" && P.radialSegments < 8) zly = `torus seg=${P.radialSegments}/${P.tubularSegments}`;
      if (zly) niskie[zly] = (niskie[zly] || 0) + (o.isInstancedMesh ? o.count : 1);
    }
    if (!o.isSkinnedMesh && !o.isInstancedMesh && o.visible) { const kl = g.uuid + "|" + ms.map((m) => m?.uuid).join(","); const x = grupy.get(kl) || { n: 0, nazwa: o.name || g.type, tri: tri(g) }; x.n++; grupy.set(kl, x); }
  });
  for (const n of triSk.values()) (n > 3000 ? postacie : kibice).push(Math.round(n));
  let pamTex = 0; const duze = [];
  for (const t of texs.values()) {
    const im = t.image; const w = im?.width || im?.data?.width || 0, h = im?.height || im?.data?.height || 0;
    const b = w * h * 4 * (t.generateMipmaps !== false ? 1.33 : 1); pamTex += b;
    if (w * h >= 1024 * 1024) duze.push({ nazwa: t.name || "", w, h, aniz: t.anisotropy, minFilter: t.minFilter });
  }
  let pamGeo = 0; for (const g of geos.values()) for (const a of Object.values(g.attributes)) pamGeo += a.array?.byteLength || 0;
  const kandydaci = [...grupy.values()].filter((x) => x.n >= 8).sort((a, b) => b.n - a.n).slice(0, 12).map((x) => ({ nazwa: x.nazwa, kopii: x.n, trojkatow: x.tri, oszczedzone_wywolania: x.n - 1 }));
  const ctx = r?.getContext(); const atr = ctx?.getContextAttributes?.();
  return {
    obiekty: { siatek: mesze, skinned, instancjonowanych: inst, lod, geometrii: geos.size, materialow: mats.size, tekstur: texs.size, trojkatow_w_scenie: Math.round(trojSceny) },
    postacie: { liczba: postacie.length, trojkaty_min: Math.min(...postacie), trojkaty_max: Math.max(...postacie), inne_skinned: kibice.length, inne_trojkaty: kibice[0] ?? null, siatek_na_postac: +(skinnedN / Math.max(1, postacie.length + kibice.length)).toFixed(1), szkieletow: new Set(szkielety).size },
    pamiec_szac_mb: { tekstury: +(pamTex / 1048576).toFixed(1), geometrie: +(pamGeo / 1048576).toFixed(1) }, duze_tekstury: duze.slice(0, 10),
    niskie_segmenty: niskie, kandydaci_instancjonowania: kandydaci, swiatla,
    renderer: r ? { dpr_ekranu: devicePixelRatio, pixelRatio: r.getPixelRatio(), antialias: atr?.antialias, toneMapping: r.toneMapping, ekspozycja: r.toneMappingExposure, cienie: r.shadowMap.enabled, typCieni: r.shadowMap.type, maxAniz: r.capabilities.getMaxAnisotropy(), rozdzielczosc: [r.domElement.width, r.domElement.height] } : null,
  };
};

/** Próbkowanie ruchu co klatkę: skoki obrotów kości, ślizganie stóp na murawie, przenikanie stóp i piłki przez murawę. */
const PROBKUJ = (ms) => new Promise((ok) => {
  const A = window.__audyt; const sc = A.scena?.deref(); if (!sc) return ok({ blad: "brak sceny" });
  const postacie = []; let pilka = null;
  const triSk = new Map(); // trójkąty na szkielet (postać = kilka siatek na jednym szkielecie)
  sc.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) triSk.set(o.skeleton.bones[0], (triSk.get(o.skeleton.bones[0]) || 0) + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3); });
  sc.traverse((o) => {
    if (o.isSkinnedMesh && o.skeleton && triSk.get(o.skeleton.bones[0]) > 3000 && !postacie.some((p) => p.sk === o.skeleton.bones[0])) { // zawodnicy/sędziowie (kibice ~200 trójkątów — osobno)
      const b = (n) => o.skeleton.bones.find((x) => x.name === n);
      const kosci = ["pelvis", "spine_01", "spine_03", "thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "head"].map(b).filter(Boolean);
      if (b("foot_l")) postacie.push({ sk: o.skeleton.bones[0], m: o, kosci, fl: b("foot_l"), fr: b("foot_r"), bl: b("ball_l"), br: b("ball_r"), pel: b("pelvis"), q: new Map(), slad: { l: [], r: [] } });
    }
    const P = o.geometry?.parameters;
    if (o.isMesh && o.geometry?.type === "SphereGeometry" && P && P.radius >= 0.15 && P.radius <= 0.25 && P.widthSegments >= 24) pilka = o;
  });
  const V = (o) => { const e = o.matrixWorld.elements; return [e[12], e[13], e[14]]; };
  const wynik = { postaci: postacie.length, probek_kosci: 0, skoki_kosci: 0, najgorsze: {}, predk_katowe: [], pilka: pilka ? { min_nad_murawa_cm: 99, klatek_w_murawie: 0 } : null, stopa_pod_murawa: 0 };
  const t0 = performance.now(); let tp = t0;
  // ślizg liczony tylko między próbkami, w których mikser faktycznie przeliczył pozę (dalecy zawodnicy: co 2.–3. klatkę —
  // inaczej „ślizgiem” byłoby przesunięcie korzenia przy zamrożonej pozie, to osobny problem: patrz kosci_zamrozone)
  const krok = (t) => {
    const dt = (t - tp) / 1000; tp = t;
    for (const p of postacie) {
      if (!p.m.visible) continue;
      for (const k of p.kosci) {
        const q = k.quaternion; const s = p.q.get(k);
        if (s) {
          const d = Math.min(1, Math.abs(s.x * q.x + s.y * q.y + s.z * q.z + s.w * q.w)); const kat = (2 * Math.acos(d) * 180) / Math.PI;
          if (kat > 0.01) { // kość się zmieniła (dalecy zawodnicy liczeni co 2.–3. klatkę — liczymy na czas od ostatniej zmiany)
            const czas = (t - s.t) / 1000; const w = kat / Math.max(czas, 1 / 120);
            wynik.probek_kosci++; if (wynik.predk_katowe.length < 40000) wynik.predk_katowe.push(w);
            if (kat > 30 && w > 1500) { /* >30° i >1500°/s: przy kilku FPS duży kąt między próbkami bywa poprawny */ wynik.skoki_kosci++; wynik.najgorsze[k.name] = (wynik.najgorsze[k.name] || 0) + 1; }
            p.q.set(k, { x: q.x, y: q.y, z: q.z, w: q.w, t });
          }
        } else p.q.set(k, { x: q.x, y: q.y, z: q.z, w: q.w, t });
      }
      const sk = p.m.matrixWorld.getMaxScaleOnAxis() || 1;
      for (const [st, f, b] of [["l", p.fl, p.bl], ["r", p.fr, p.br]]) {
        const pf = V(f), pb = b ? V(b) : pf; const pel = V(p.pel);
        const qc = (st === "l" ? p.fl : p.fr).parent.quaternion; const sig = qc.x + 3 * qc.y + 7 * qc.z + 11 * qc.w;
        let prevOk = null; for (let j = p.slad[st].length - 1; j >= 0 && j > p.slad[st].length - 4; j--) if (p.slad[st][j]) { prevOk = p.slad[st][j]; break; }
        if (prevOk && prevOk[7] === sig) { wynik.kosci_zamrozone = (wynik.kosci_zamrozone || 0) + 1; p.slad[st].push(null); }
        else p.slad[st].push([t, pf[0], pf[1], pf[2], pb[1], pel[0], pel[2], sig]);
        if (pb[1] < -0.02 * sk) wynik.stopa_pod_murawa++;
      }
    }
    if (pilka) { const y = V(pilka)[1]; const R = pilka.geometry.parameters.radius * pilka.matrixWorld.getMaxScaleOnAxis(); const h = (y - R) * 100; wynik.pilka.min_nad_murawa_cm = Math.min(wynik.pilka.min_nad_murawa_cm, +h.toFixed(1)); if (h < -1) wynik.pilka.klatek_w_murawie++; }
    if (t - t0 < ms) requestAnimationFrame(krok); else zakoncz();
  };
  const zakoncz = () => {
    // ślizg: stopa w kontakcie (≤ 2,5 cm nad własnym minimum w oknie) w dwóch kolejnych próbkach — prędkość pozioma w świecie
    const slizgi = []; let kontaktow = 0;
    for (const p of postacie) for (const st of ["l", "r"]) {
      const s = p.slad[st]; const ok = s.filter(Boolean); if (ok.length < 10) continue;
      const min = Math.min(...ok.map((x) => x[2]));
      let a = null;
      for (let i = 0; i < s.length; i++) {
        const b = s[i]; if (!b) continue; if (!a) { a = b; continue; } const dt = (b[0] - a[0]) / 1000; if (dt <= 0) continue;
        if (a[2] - min < 0.025 && b[2] - min < 0.025) {
          const v = Math.hypot(b[1] - a[1], b[3] - a[3]) / dt; const vc = Math.hypot(b[5] - a[5], b[6] - a[6]) / dt;
          if (vc > 0.2 || v > 0.05) { slizgi.push([v, vc]); kontaktow++; }
        }
        a = b;
      }
    }
    const vs = slizgi.map((x) => x[0]).sort((a, b) => a - b); const q = (x) => +(vs[Math.floor(x * (vs.length - 1))] || 0).toFixed(2);
    const pk = wynik.predk_katowe.sort((a, b) => a - b); const qk = (x) => Math.round(pk[Math.floor(x * (pk.length - 1))] || 0);
    delete wynik.predk_katowe;
    wynik.kosci_predk_st_s = { p50: qk(0.5), p99: qk(0.99), max: qk(1) };
    wynik.stopy = { probek_kontaktu: kontaktow, slizg_ms_p50: q(0.5), slizg_ms_p90: q(0.9), udzial_slizgu_pow_0_3ms: +(vs.filter((v) => v > 0.3).length / Math.max(1, vs.length)).toFixed(2),
      predk_ciala_przy_kontakcie_p50: +((slizgi.map((x) => x[1]).sort((a, b) => a - b)[Math.floor(slizgi.length / 2)]) || 0).toFixed(2) };
    wynik.miksery = window.__silnik?.miksery?.() ?? null;
    ok(wynik);
  };
  requestAnimationFrame(krok);
});

// ———————————————————— przebieg
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"] });
  const p = await b.newPage({ viewport: { width: +arg("--szer", 420), height: 860 }, deviceScaleFactor: +arg("--dpr", 2) }); // jak telefon
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); }); p.on("dialog", (d) => d.dismiss());
  await p.addInitScript(INIT);
  console.log("• otwieram", HTML);
  await p.goto("file://" + HTML); await p.waitForTimeout(9000);
  await p.evaluate(() => localStorage.setItem("dz_lekka", "0"));
  // przy meczu 3D wątek główny jest zajęty renderem — Playwright czeka na „stabilny” element dłużej niż 6 s (to nie błąd gry)
  const klik = async (t, ex, lim = 6000) => { const loc = ex ? p.getByText(t, { exact: true }).last() : p.getByText(t).first(); try { await loc.waitFor({ state: "visible", timeout: lim }); await loc.click({ timeout: lim }); await p.waitForTimeout(1500); return true; } catch { console.log("  brak przycisku:", t); return false; } };
  await klik("Nowa kariera"); await klik("Śląskie", true); await klik("Klasa C", true); await p.waitForTimeout(500);
  await klik("Racibórz"); await klik("Wybierz ›"); await p.waitForTimeout(6000); await klik("Pomiń samouczek");
  await klik("Do startu rozgrywek"); await klik("Do meczu");
  for (let i = 0; i < 40; i++) { if (await p.getByText("Na żywo").count()) break; await klik("Dalej ›"); }
  await klik("Na żywo"); await klik("Zasymuluj przedmecz", false, 30000); await p.waitForTimeout(3000);
  await klik("Rozpocznij mecz", false, 40000); await p.waitForTimeout(3000);
  // pominięcie prezentacji przedmeczowej: klik w płótno (jak w testach m3d), potem czekamy na grę
  for (let i = 0; i < 3; i++) { const c = await p.$("canvas"); const bb = c && await c.boundingBox(); if (bb) await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(1500); }
  await p.waitForTimeout(+arg("--rozbieg", 30) * 1000);
  await klik("TV", false, 20000); await klik("1×", false, 20000); await p.waitForTimeout(3000);
  const wyb = await p.evaluate(WYBIERZ); console.log("• scena:", JSON.stringify(wyb));
  const cdp = await p.context().newCDPSession(p); await cdp.send("Performance.enable");
  const zrzut = async (n) => { const c = await p.$("canvas"); const f = path.join(WY, n + ".png"); if (c) await c.screenshot({ path: f }); else await p.screenshot({ path: f }); return n + ".png"; };
  const raport = { data: new Date().toISOString(), html: HTML, sekundy: SEK, scena: wyb, faz: {}, zrzuty: [], bledy: [] };
  raport.inspekcja = await p.evaluate(INSPEKCJA);
  for (const rate of flaga("--bez-throttle") ? [1] : [1, 4]) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate }); await p.waitForTimeout(2500);
    await p.evaluate(() => window.__silnik?.reset?.());
    const od = await p.evaluate(() => performance.now());
    const probki = p.evaluate(PROBKUJ, Math.min(SEK, 10) * 1000);
    for (let i = 0; i < 3; i++) { await p.waitForTimeout((SEK * 1000) / 3); if (rate === 1) raport.zrzuty.push(await zrzut(`tv_${i}`)); }
    const pom = await p.evaluate(POMIAR, od); const ruch = await probki;
    const met = (await cdp.send("Performance.getMetrics")).metrics; const M = (n) => met.find((x) => x.name === n)?.value;
    pom.sterta_cdp_mb = +((M("JSHeapUsedSize") || 0) / 1048576).toFixed(1); pom.wezlow_dom = M("Nodes");
    raport.faz[`cpu_${rate}x`] = { ...pom, ruch };
    console.log(`• CPU ${rate}×:`, JSON.stringify(pom));
  }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  // prototypy obrazu (tylko z podpiętym debugSilnika): przed/po w tej samej sesji
  if (await p.evaluate(() => typeof window.__silnik?.jakosc === "function")) {
    const WARIANTY = [
      ["bazowy", { ton: "aces", kontakt: false, cienieDalekie: 0, ssao: false }],
      ["agx_kontakt", { ton: "agx", kontakt: true, cienieDalekie: 0, ssao: false }],
      ["agx_kontakt_cienie45", { ton: "agx", kontakt: true, cienieDalekie: 45, ssao: false }],
      ["neutral_kontakt_cienie45", { ton: "neutral", kontakt: true, cienieDalekie: 45, ssao: false }],
      ["agx_kontakt_cienie45_gtao", { ton: "agx", kontakt: true, cienieDalekie: 45, ssao: true }],
      ["bazowy_kontrola", { ton: "aces", kontakt: false, cienieDalekie: 0, ssao: false }],
    ];
    raport.prototypy = {};
    // Pomiar w ZAMROŻONEJ klatce: wszystkie warianty renderowane w jednym zadaniu JS (pętla gry stoi, kamera i postacie te same),
    // każdy K razy z wymuszeniem synchronizacji GPU (readPixels) — różnice to wyłącznie koszt wariantu.
    const STALA = (warianty) => {
      const S = window.__silnik, u = S.uchwyt(); const r = u.renderer, comp = u.composer; const gl = r.getContext(); const px = new Uint8Array(4);
      const wyn = {}; const r0 = r.render; let acc = { c: 0, t: 0, cs: 0 };
      r.render = function (sc, c) { const sh0 = this.info.render.calls; r0.call(this, sc, c); acc.c += this.info.render.calls; acc.t += this.info.render.triangles; void sh0; };
      for (const [n, o] of warianty) {
        S.jakosc(o); const czasy = [];
        for (let i = 0; i < 6; i++) { acc = { c: 0, t: 0 }; const t0 = performance.now(); comp.render(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); czasy.push(performance.now() - t0); }
        czasy.sort((a, b) => a - b);
        // cienie: ile postaci rzuca cień z mapy (przebieg cieni = dodatkowe wywołanie na każdą)
        let rzuca = 0; u.scena.traverse((x) => { if (x.isSkinnedMesh && x.castShadow) rzuca++; });
        wyn[n] = { ms_mediana: +czasy[2].toFixed(1), ms_min: +czasy[0].toFixed(1), wywolania: acc.c, trojkaty: acc.t, siatek_z_cieniem: rzuca, obraz: r.domElement.toDataURL("image/png") };
      }
      r.render = r0; return wyn;
    };
    const stala = await p.evaluate(STALA, WARIANTY);
    for (const [n, x] of Object.entries(stala)) {
      fs.writeFileSync(path.join(WY, "stala_" + n + ".png"), Buffer.from(x.obraz.split(",")[1], "base64")); delete x.obraz; x.zrzut = "stala_" + n + ".png";
      raport.prototypy[n] = { opcje: Object.fromEntries(WARIANTY)[n], ...x };
      console.log("• prototyp (zamrożona klatka)", n, JSON.stringify(x));
    }
    // dodatkowo krótki pomiar „na żywo” (płynność w ruchu; zależy też od tego, co widzi kamera)
    for (const [n, o] of [WARIANTY[0], WARIANTY[2]]) {
      await p.evaluate((o) => window.__silnik.jakosc(o), o); await p.waitForTimeout(2000);
      const od = await p.evaluate(() => performance.now()); await p.waitForTimeout(7000);
      const pom = await p.evaluate(POMIAR, od); raport.prototypy[n].na_zywo = { fps_sr: pom.fps_sr, fps_1proc_low: pom.fps_1proc_low, wywolania: pom.wywolania_na_klatke };
    }
    await p.evaluate(() => window.__silnik.jakosc({ ton: "aces", kontakt: false, cienieDalekie: 0, ssao: false }));
  }
  raport.problemy = ocen(raport);
  raport.bledy = bledy.slice(0, 20);
  fs.writeFileSync(path.join(WY, "raport.json"), JSON.stringify(raport, null, 1));
  fs.writeFileSync(path.join(WY, "raport.html"), html(raport));
  console.log("• raport:", path.join(WY, "raport.html"));
  for (const x of raport.problemy) console.log("  !", x);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

/** Reguły oceny: konkretne problemy z progami. */
function ocen(r) {
  const P = []; const f1 = r.faz.cpu_1x, f4 = r.faz.cpu_4x, I = r.inspekcja;
  if (f1 && f1.fps_1proc_low < 30) P.push(`1% low ${f1.fps_1proc_low} FPS przy normalnym CPU (<30) — przycięcia klatek`);
  if (f4 && f4.fps_sr < 30) P.push(`przy 4× wolniejszym CPU średnio ${f4.fps_sr} FPS — ograniczenie po stronie CPU (mikser/logika), nie GPU`);
  if (f1 && f1.wywolania_na_klatke > 300) P.push(`${f1.wywolania_na_klatke} wywołań rysowania na klatkę (cel < 300 na telefonach)`);
  if (f1 && f1.dlugie_zadania > 0) P.push(`${f1.dlugie_zadania} długich zadań (>50 ms) w ${r.sekundy} s (łącznie ${f1.dlugie_zadania_ms} ms)`);
  if (I?.renderer && I.renderer.pixelRatio < Math.min(2, I.renderer.dpr_ekranu)) P.push(`pixelRatio ${I.renderer.pixelRatio} < DPR ekranu ${I.renderer.dpr_ekranu} — obraz miękki/„kwadratowy”`);
  if (I?.postacie && I.postacie.trojkaty_min < 3000) P.push(`postać z ${I.postacie.trojkaty_min} trójkątami — kanciasta sylwetka`);
  if (I?.postacie && I.postacie.szkieletow > I.postacie.liczba * 1.5) P.push(`${I.postacie.szkieletow} obiektów Skeleton na ${I.postacie.liczba} postaci (${I.postacie.siatek_na_postac} siatek/postać) — macierze kości liczone wielokrotnie; wspólny szkielet części postaci`);
  for (const [k, n] of Object.entries(I?.niskie_segmenty || {})) P.push(`niska liczba segmentów: ${k} ×${n}`);
  for (const k of I?.kandydaci_instancjonowania || []) if (k.kopii >= 20) P.push(`instancjonowanie: „${k.nazwa}” ×${k.kopii} osobnych siatek (−${k.oszczedzone_wywolania} wywołań)`);
  for (const t of I?.duze_tekstury || []) if (t.aniz <= 1) P.push(`tekstura ${t.w}×${t.h} „${t.nazwa}” bez filtrowania anizotropowego (rozmyta pod ostrym kątem kamery TV)`);
  const ru = f1?.ruch;
  if (ru?.stopy && ru.stopy.slizg_ms_p50 > 0.15) P.push(`ślizganie stóp: mediana ${ru.stopy.slizg_ms_p50} m/s, p90 ${ru.stopy.slizg_ms_p90} m/s w kontakcie z murawą (udział >0,3 m/s: ${Math.round(ru.stopy.udzial_slizgu_pow_0_3ms * 100)}%)`);
  if (ru?.skoki_kosci > 0) P.push(`${ru.skoki_kosci} skoków kości >30° między próbkami (najczęściej: ${Object.entries(ru.najgorsze).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0] + "×" + x[1]).join(", ")})`);
  if (ru?.pilka?.klatek_w_murawie > 0) P.push(`piłka w murawie przez ${ru.pilka.klatek_w_murawie} klatek (min ${ru.pilka.min_nad_murawa_cm} cm)`);
  if (ru?.stopa_pod_murawa > 0) P.push(`stopa pod murawą w ${ru.stopa_pod_murawa} próbkach`);
  if (ru?.miksery?.skokow > 0) P.push(`mikser: ${ru.miksery.skokow} skoków wagi akcji >0,35 w jednej klatce (bez przenikania)`);
  return P;
}

function html(r) {
  const tab = (o) => "<table>" + Object.entries(o || {}).map(([k, v]) => `<tr><th>${k}</th><td>${typeof v === "object" ? `<pre>${JSON.stringify(v, null, 1)}</pre>` : v}</td></tr>`).join("") + "</table>";
  const proto = r.prototypy ? `<h2>Prototypy obrazu (przed/po, ta sama sesja)</h2><table><tr><th>wariant (ta sama zamrożona klatka)</th><th>ms/klatkę (mediana z 6)</th><th>wywołania</th><th>trójkąty</th><th>postaci z cieniem</th><th>na żywo</th><th>zrzut</th></tr>${Object.entries(r.prototypy).map(([n, x]) => `<tr><td>${n}</td><td>${x.ms_mediana}</td><td>${x.wywolania}</td><td>${x.trojkaty}</td><td>${x.siatek_z_cieniem}</td><td>${x.na_zywo ? JSON.stringify(x.na_zywo) : ""}</td><td><img src="${x.zrzut}" width="320"></td></tr>`).join("")}</table>` : "<p>Prototypy obrazu: niedostępne (kompilacja bez debugSilnika — uruchom z <code>--prototyp</code>).</p>";
  return `<!doctype html><meta charset="utf-8"><title>Audyt silnika 3D</title><style>body{font:14px system-ui;margin:24px;max-width:1300px}table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #ccc;padding:4px 8px;vertical-align:top;text-align:left}pre{margin:0;font-size:12px}li{margin:3px 0}.z img{width:31%;margin:4px}</style>
<h1>Audyt silnika 3D — ${r.data}</h1><p>${r.html}</p><h2>Problemy</h2><ol>${r.problemy.map((x) => `<li>${x}</li>`).join("")}</ol>
<h2>Wydajność</h2>${Object.entries(r.faz).map(([n, f]) => `<h3>${n}</h3>${tab({ ...f, ruch: undefined })}<h4>ruch</h4>${tab(f.ruch)}`).join("")}
${proto}<h2>Inspekcja sceny</h2>${tab(r.inspekcja)}<h2>Kamera TV</h2><div class="z">${r.zrzuty.map((z) => `<img src="${z}">`).join("")}</div><h2>Błędy konsoli</h2><pre>${r.bledy.join("\n")}</pre>`;
}
