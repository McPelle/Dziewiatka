#!/usr/bin/env node
// Trwała sesja przeglądarki do strojenia obrazu bez ponownego wczytywania sceny (wczytanie i shadery to ok. 2 min na rysowaniu programowym).
//   HARNESS=po node scripts/grafika4k/sesja.mjs --port 7801 --scena dzien [--okno 1280x720] [--studio] &
//   curl -s localhost:7801/js --data 'return window.__rdzen.narz.pomiar'      — kod w stronie (async), wynik JSON
//   curl -s 'localhost:7801/zrzut?plik=/tmp/a.jpg&ujecie=tv&klatki=3'          — ujęcie z ujecia.mjs albo bieżąca kamera
//     &lekko=2 — tylko dwóch zawodników najbliżej celu i murawa (szybkie zbliżenia, bez stadionu)
//   curl -s localhost:7801/shadery                                              — programy z błędem GLSL (nazwa, treść błędu, wiersz)
//   curl -s 'localhost:7801/hdr?plik=/tmp/a'                                    — bufor HDR (a.hdr + a.json)
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
import { SCENY } from "./ujecia.mjs"; import { serwer } from "./zrzuty.mjs";
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const H = path.join(process.env.TMPDIR || "/tmp", process.env.HARNESS || "grafika4k-harness"), nS = arg("--scena", "dzien"), sc = SCENY[nS] ?? { hash: "" }, [w, h] = arg("--okno", "1280x720").split("x").map(Number);
const srv = await serwer(H), pw = playwright(), b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), p = await c.newPage(), widziane = new Set(), dziennik = []; { const ps = dziennik.push.bind(dziennik); dziennik.push = (t) => (widziane.has(t) ? 0 : (widziane.add(t), ps(t))); } // każdy komunikat raz
p.on("pageerror", (e) => dziennik.push("wyjątek: " + (e.stack ?? String(e)).slice(0, 600))); p.on("console", (m) => { if (/error|warning/.test(m.type()) && !/404|Failed to load|GPU stall/.test(m.text())) dziennik.push(m.type() + ": " + m.text().slice(0, 1500)); });
await p.addInitScript((st) => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_fps", "0"); if (/szczebel=4/.test(location.hash)) localStorage.setItem("dz_profil", "ultra"); if (st) localStorage.setItem("dz_studio", JSON.stringify(st)); /* rysowanie programowe wykrywa się jako „słaby” — ujęcia poziomu wysokiego z profilem 4K */ window.__klatka = 1 / 24;
  const P = WebGL2RenderingContext.prototype, st1 = P.uniform1fv; let n = 0; // pusta tablica uniformu: nazwa i materiał zamiast samego ostrzeżenia
  P.uniform1fv = function (l, v) { if (v != null && v.length) return st1.call(this, l, v); if (n++ < 3) { const pr = this.getParameter(this.CURRENT_PROGRAM), t = []; for (let i = 0; i < this.getProgramParameter(pr, this.ACTIVE_UNIFORMS); i++) { const u = this.getActiveUniform(pr, i); if (/\[0\]$/.test(u.name) && u.type === this.FLOAT) t.push(u.name); } console.warn("pusta tablica uniformu: " + t.join() + " | " + new Error().stack.split("\n").slice(2, 8).map((x) => x.trim().split(" (")[0]).join(" < ")); } };
}, sc.studio ?? null);
const poklatkach = (n) => p.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const otworz = async (hash) => { gotowa = false; await p.goto(srv.url + "#" + hash); await p.waitForFunction(() => !!(window.__rdzen || window.__studio4k), null, { timeout: 600000 }); if (!process.argv.includes("--studio")) { await poklatkach(+arg("--klatki", "20")); await p.evaluate(() => { window.__klatka = 0; }); } gotowa = true; };
let gotowa = false;
http.createServer(async (q, r) => {
  const u = new URL(q.url, "http://x"), ok = (o, kod = 200) => { r.writeHead(kod, { "content-type": "application/json" }); r.end(JSON.stringify(o) + "\n"); };
  try {
    if (u.pathname === "/stan") return ok({ gotowa, dziennik: dziennik.splice(0) });
    if (u.pathname === "/koniec") { ok("koniec"); await b.close(); srv.zamknij(); process.exit(0); }
    let kod = ""; for await (const x of q) kod += x;
    if (u.pathname === "/otworz") { void otworz(kod || sc.hash + (arg("--hash", ""))).catch((e) => dziennik.push(String(e))); return ok("wczytuję"); }
    if (u.pathname === "/js") return ok({ w: await p.evaluate((k) => new (Object.getPrototypeOf(async function () {}).constructor)(k)(), kod), dziennik: dziennik.splice(0) });
    if (u.pathname === "/shadery") return ok({ zle: await p.evaluate(() => { const L = window.__rdzen.narz.lancuch ?? window.__rdzen.narz.kompozytor, R = L.renderer, gl = R.getContext(), W = []; for (const q of R.info.programs) if (!gl.getProgramParameter(q.program, gl.LINK_STATUS)) for (const x of gl.getAttachedShaders(q.program)) { const l = gl.getShaderInfoLog(x); if (l) { const z = gl.getShaderSource(x).split("\n"); W.push({ n: q.name, l: l.slice(0, 400), kod: [...new Set([...l.matchAll(/0:(\d+)/g)].map((m) => +m[1]))].slice(0, 3).map((k) => z[k - 1]?.trim().slice(0, 200)) }); } } return W; }) }); // programy, które się nie zbudowały
    if (u.pathname === "/zrzut" || u.pathname === "/hdr") {
      const uj = u.searchParams.get("ujecie"), { UJECIA } = await import("./ujecia.mjs?" + fs.statSync(new URL("./ujecia.mjs", import.meta.url)).mtimeMs); if (uj && UJECIA[uj]) await p.evaluate((k) => { window.__rdzen.narz.kamera = new Function("r", "return (" + k + ")(r)")(window.__rdzen) ?? null; }, UJECIA[uj].kamera.toString());
      const lekko = u.searchParams.get("lekko"); /* lekko=1: tylko bohater ujęcia i murawa (stadion, kibice i inni schowani) — szybkie zbliżenia */ await p.evaluate((wl) => { const r = window.__rdzen, W = (window.__schowane ??= []); for (const x of W.splice(0)) x.visible = true; if (!wl) return; const k = r.narz.kamera, c = k?.cel ?? [0, 1, 0]; let sc = null; r.narz.postacie.forEach((q) => { sc ??= q.g.parent; }); const d = (g) => Math.hypot(g.position.x - c[0], g.position.z - c[2]); const og = [...r.narz.postacie.values()].map((q) => q.g).sort((a, b) => d(a) - d(b)); for (const g of og.slice(+wl)) if (g.visible) { g.visible = false; W.push(g); }
      for (const x of sc.children) { if (!x.visible || x.isLight || og.includes(x)) continue; let mur = false; x.traverse((q) => { if (q.name === "zdzbla4k" || q.material?.userData?.murawa || q.isLight) mur = true; }); if (!mur) { x.visible = false; W.push(x); } else if (x.children.length > 3) for (const q of x.children) { let m2 = false; q.traverse((z) => { if (z.name === "zdzbla4k" || z.material?.userData?.murawa || z.isLight) m2 = true; }); if (!m2 && q.visible) { q.visible = false; W.push(q); } } } }, lekko);
      await poklatkach(+(u.searchParams.get("klatki") ?? 3)); const plik = u.searchParams.get("plik");
      if (u.pathname === "/zrzut") { if (uj) await p.evaluate((h) => { for (const e of document.querySelectorAll("[data-testid]")) if (/tabelka|minimapa|galka|przyciski|znacznik/.test(e.getAttribute("data-testid"))) e.style.visibility = h ? "" : "hidden"; }, !!UJECIA[uj]?.hud); await p.screenshot({ path: plik, type: plik.endsWith("png") ? "png" : "jpeg", ...(plik.endsWith("png") ? {} : { quality: 88 }), timeout: 120000 }); return ok({ plik, dziennik: dziennik.splice(0) }); }
      const o = await p.evaluate(() => { const L = window.__rdzen?.narz.lancuch ?? window.__studio4k?.lancuch; const { w, h, d } = L.odczytHDR(), z = new Uint8Array(d.buffer); let s = ""; for (let i = 0; i < z.length; i += 32768) s += String.fromCharCode.apply(null, z.subarray(i, i + 32768)); return { w, h, d: btoa(s), eksp: L.korekta.uniforms.uEksp.value }; });
      fs.writeFileSync(plik + ".hdr", Buffer.from(o.d, "base64")); fs.writeFileSync(plik + ".json", JSON.stringify({ w: o.w, h: o.h, eksp: o.eksp })); return ok({ plik, w: o.w, h: o.h, eksp: o.eksp });
    }
    ok("?", 404);
  } catch (e) { ok({ blad: String(e).slice(0, 1500), dziennik: dziennik.splice(0) }, 500); }
}).listen(+arg("--port", "7801"), "127.0.0.1", () => console.log("sesja", nS, "port", arg("--port", "7801")));
await otworz(sc.hash + arg("--hash", "")).catch((e) => dziennik.push(String(e)));
