// Audyt 2026 — przegląd ekranów UI na telefonie (390×844): wstrzyknięty zapis z silnika (wybrany szczebel), wszystkie
// zakładki i pozycje „Więcej”, a na każdym ekranie kontrola DOM:
//   • tekst wystający poza ekran (prawa krawędź > szerokość okna),
//   • tekst ucięty (scrollWidth > clientWidth przy overflow:hidden — „…”),
//   • „undefined/NaN/[object” w treści, puste listy, błędy konsoli/pageerror.
// Użycie: npx tsx scripts/audyt-2026/ui.ts <katalog_strony> <katalog_wyjścia> [sciezkaId:poziom,...] [--dni N]
//   katalog_strony — gotowa strona (np. ../strona z wydania albo wynik scripts/build-strona.mjs)
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function playwright(): any { const req = createRequire(__filename); try { return req("playwright"); } catch { return req(path.join(execSync("npm root -g").toString().trim(), "playwright")); } }
function serwuj(katalog: string): Promise<{ url: string; zamknij: () => void }> {
  const typy: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".ttf": "font/ttf", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".webmanifest": "application/manifest+json" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url ?? "/").split("?")[0]); if (p === "/") p = "/index.html";
    let f = path.join(katalog, p); if (!f.startsWith(katalog) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(katalog, "index.html");
    res.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => { const a = srv.address() as { port: number }; ok({ url: `http://127.0.0.1:${a.port}/`, zamknij: () => srv.close() }); }));
}

async function zapis(sciezkaId: string, poziom: number, dni: number, ziarno: number): Promise<string> {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  ustawZiarno(ziarno);
  const log = console.log; console.log = () => {}; console.warn = () => {};
  const sc = SCIEZKI.find((x) => x.id === sciezkaId) ?? SCIEZKI[0];
  const s = nowaGra("Jan Audytor", sc);
  const lg = s.ligi[Math.min(poziom, s.ligi.length) - 1];
  rozpocznijKariere(s, lg.kluby[ziarno % lg.kluby.length]);
  for (let i = 0; i < dni && !s.koniecSezonu; i++) dalejDzien(s);
  s.samouczekZrobiony = true;
  console.log = log; przywrocLosowosc();
  return JSON.stringify(s);
}

// kontrola DOM wykonywana w przeglądarce
const KONTROLA = () => {
  const W = window.innerWidth; const out: { typ: string; tekst: string; x?: number }[] = [];
  const els = Array.from(document.querySelectorAll("div[dir=auto], span")) as HTMLElement[];
  for (const e of els) {
    if (!e.offsetParent && getComputedStyle(e).position !== "fixed") continue;
    const t = (e.innerText || "").trim(); if (!t || e.children.length > 3) continue;
    const r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
    // ukryte przez przewijany kontener (poziome karuzele) — pomijamy, liczy się widoczny ekran
    let p: HTMLElement | null = e.parentElement; let wPrzewijanym = false;
    while (p) { const cs = getComputedStyle(p); if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && p.scrollWidth > p.clientWidth) { wPrzewijanym = true; break; } p = p.parentElement; }
    if (!wPrzewijanym && r.right > W + 2 && r.left < W) out.push({ typ: "poza-ekranem", tekst: t.slice(0, 80), x: Math.round(r.right) });
    const cs = getComputedStyle(e);
    if ((cs.overflow === "hidden" || cs.textOverflow === "ellipsis") && e.scrollWidth > e.clientWidth + 2 && e.children.length === 0) out.push({ typ: "ucięty", tekst: t.slice(0, 80) });
    if (/\bundefined\b|\bNaN\b|\[object |Infinity/.test(t) && e.children.length === 0) out.push({ typ: "dziura", tekst: t.slice(0, 120) });
  }
  const seen = new Set<string>(); return out.filter((o) => { const k = o.typ + o.tekst; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 60);
};

async function main() {
  const [katalog, wyj, konf = "krakow-i:1,opolskie-b5:6,mazowieckie-ciechanow:9", ...reszta] = process.argv.slice(2);
  const dni = Number(reszta[reszta.indexOf("--dni") + 1]) || 60;
  // Profile urządzeń (wspolne_zasady → Platformy): iPhone 390×844 (Chromium z UA Safari iOS — WebKit niedostępny w kontenerze)
  // i Android Pixel 7 412×915. `--profil iphone|android` (domyślnie iphone).
  const PROFILE = {
    iphone: { w: 390, h: 844, dsf: 3, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1" },
    android: { w: 412, h: 915, dsf: 2.625, ua: "Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36" },
  } as const;
  const nazwaProfilu = (reszta.includes("--profil") ? reszta[reszta.indexOf("--profil") + 1] : "iphone") as keyof typeof PROFILE;
  const P = PROFILE[nazwaProfilu] ?? PROFILE.iphone;
  fs.mkdirSync(wyj, { recursive: true });
  const srv = await serwuj(path.resolve(katalog));
  const { chromium } = playwright();
  const przegl = await chromium.launch({ headless: true, args: ["--disable-dev-shm-usage"] });
  const raport: Record<string, unknown>[] = [];
  try {
    for (const [i, para] of konf.split(",").entries()) {
      const [sid, poz] = para.split(":");
      const tekstZapisu = await zapis(sid, Number(poz), dni, 777 + i * 31);
      const ctx = await przegl.newContext({ viewport: { width: P.w, height: P.h }, deviceScaleFactor: 1, userAgent: P.ua, locale: "pl-PL", serviceWorkers: "block", isMobile: true, hasTouch: true });
      await ctx.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch { /* */ } });
      const st = await ctx.newPage();
      let ekran = "start"; const bledy: { ekran: string; tekst: string }[] = [];
      st.on("pageerror", (e: Error) => bledy.push({ ekran, tekst: e.message.slice(0, 300) }));
      st.on("console", (m: { type(): string; text(): string }) => { if (m.type() === "error" && !/favicon|Failed to load resource/i.test(m.text())) bledy.push({ ekran, tekst: m.text().slice(0, 300) }); });
      await st.goto(srv.url, { waitUntil: "load", timeout: 120000 });
      await st.getByText("Nowa kariera").first().waitFor({ timeout: 90000 });
      await st.evaluate(async (t: string) => {
        await new Promise<void>((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
          r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; });
        localStorage.removeItem("dz_meta");
      }, tekstZapisu);
      await st.reload({ waitUntil: "load" });
      await st.getByText("Kontynuuj karierę").first().click({ timeout: 60000 });
      await st.getByText(/^Skład$/).first().waitFor({ timeout: 60000 });
      const zamknij = async () => { for (let k = 0; k < 4; k++) { const n = st.getByText(/^(Pomiń samouczek|Zamknij|Rozumiem|OK|✕|Odmów dalszych odpowiedzi.*)$/).last(); if (!(await n.isVisible().catch(() => false))) return; await n.click({ timeout: 2000 }).catch(() => {}); await st.waitForTimeout(300); } };
      const zrob = async (nazwa: string) => {
        ekran = nazwa; await st.waitForTimeout(700);
        const plik = path.join(wyj, `${i}-${String(raport.length).padStart(3, "0")}-${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 50)}.png`);
        await st.screenshot({ path: plik, fullPage: false }).catch(() => {});
        const k = await st.evaluate(KONTROLA).catch(() => []);
        raport.push({ konf: para, profil: nazwaProfilu, ekran: nazwa, plik, problemy: k });
      };
      const TABY = ["Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej"];
      // dolny pasek: 6 zakładek na całą szerokość — klik w środek pola (napis bywa też nagłówkiem sekcji)
      const zakladka = async (z: string) => { await zamknij(); const i2 = TABY.indexOf(z); await st.mouse.click(Math.round((i2 + 0.5) * (P.w / 6)), P.h - 32); await st.waitForTimeout(600); };
      const wczytaj = async () => { await st.reload({ waitUntil: "load" }); await st.getByText("Kontynuuj karierę").first().click({ timeout: 60000 }); await st.getByText(/^Skład$/).first().waitFor({ timeout: 60000 }); };
      const naWiecej = async () => {
        for (let k = 0; k < 3; k++) {
          await st.keyboard.press("Escape").catch(() => {});
          const w = st.getByText(/^(✕|Zamknij|‹ Wstecz|Wróć|‹|‹ Więcej|Gotowe)$/).last(); if (await w.isVisible().catch(() => false)) await w.click({ timeout: 2000 }).catch(() => {});
          await zakladka("Więcej");
          if (await st.getByText("Centrum klubu").first().isVisible().catch(() => false)) return;
          await st.mouse.click(Math.round(P.w / 2), 12); await st.waitForTimeout(400);
        }
        await wczytaj(); await zakladka("Więcej");
      };
      for (const z of TABY) { try { await zakladka(z); await zrob(z); } catch (e) { raport.push({ konf: para, ekran: z, blad: (e as Error).message.split("\n")[0] }); } }
      // pozycje Więcej (kafelki Centrum klubu — do sekcji ustawień)
      try {
        await naWiecej();
        const wszystkie = [...new Set((await st.locator('div[tabindex="0"]').allInnerTexts() as string[]).map((t) => t.split("\n").map((x) => x.trim()).find((x) => x.length > 2) ?? ""))];
        const kon = wszystkie.findIndex((t) => /OSIĄGNIĘCIA/.test(t));
        const pozycje = (kon > 0 ? wszystkie.slice(0, kon) : wszystkie).filter((t) => t && !/^(Klub|Skład|Tabela|Mecze|Transfery|Więcej|‹.*)$/.test(t) && !/zapis|Menu|Wyjdź|Usuń|Nowa|Zapisz/i.test(t)).slice(0, 40);
        for (const p of pozycje) {
          try {
            await naWiecej();
            const el = st.getByText(p, { exact: true }).first(); await el.scrollIntoViewIfNeeded({ timeout: 3000 }); await el.click({ timeout: 4000 });
            await zrob(`Więcej › ${p}`);
            await st.mouse.wheel(0, 1500); await zrob(`Więcej › ${p} (dół)`);
          } catch (e) { raport.push({ konf: para, ekran: `Więcej › ${p}`, blad: (e as Error).message.split("\n")[0] }); }
        }
      } catch (e) { raport.push({ konf: para, ekran: "Więcej (lista)", blad: (e as Error).message.split("\n")[0] }); }
      raport.push({ konf: para, ekran: "BŁĘDY KONSOLI", bledy });
      await ctx.close();
    }
  } finally { await przegl.close(); srv.zamknij(); }
  fs.writeFileSync(path.join(wyj, "raport.json"), JSON.stringify(raport, null, 1));
  let n = 0; for (const r of raport) { const p = (r.problemy as unknown[] | undefined)?.length ?? 0; n += p; }
  console.log(`ekranów: ${raport.length}, problemów DOM: ${n}, raport: ${path.join(wyj, "raport.json")}`);
}
main().catch((e) => { console.error(e); process.exit(2); });
