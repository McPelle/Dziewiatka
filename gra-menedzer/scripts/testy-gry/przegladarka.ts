// Tryb przeglądarkowy: Playwright (Chromium) przechodzi główne ekrany webowej wersji gry i zbiera błędy JS
// (pageerror, console.error, nieudane żądania). Źródło gry (w kolejności): --url, --dist (katalog `npx expo export
// --platform web`), --html (jednoplikowy build, np. ../index.html), a bez nich — świeży build do katalogu tymczasowego.
// Scenariusz: menu → Nowa kariera → wybór ligi i klubu → zakładki (Klub, Skład, Tabela, Mecze, Transfery, Więcej, pozycje
// menu „Więcej”) → kilkanaście dni „Dalej” z meczem → potem wstrzyknięty zapis z silnika (inna liga, środek sezonu) → zakładki.
import { createRequire } from "node:module";
import { execSync, spawnSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ustawZiarno, przywrocLosowosc } from "./srodowisko";

export interface WynikPrzegladarki { url: string; ekrany: { nazwa: string; ok: boolean; ms: number; uwagi?: string; zrzut?: string }[]; bledy: { ekran: string; tekst: string }[] }
interface Op { url?: string; dist?: string; html?: string; wyjscie: string; ziarno: number; z3d?: boolean; zapis?: string /* gotowy zapis (JSON) zamiast zapisu z silnika — np. nowy klub #1160 */ }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function playwright(): any { // Playwright jest globalny (npm -g), nie w zależnościach projektu
  const req = createRequire(__filename);
  try { return req("playwright"); } catch { /* brak lokalnie — globalny */ }
  const root = execSync("npm root -g").toString().trim();
  return req(path.join(root, "playwright"));
}

/** Prosty serwer statyczny (SPA: nieznane ścieżki → index.html). */
function serwuj(katalog: string, plikGlowny = "index.html"): Promise<{ url: string; zamknij: () => void }> {
  const typy: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".ttf": "font/ttf", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ico": "image/x-icon", ".svg": "image/svg+xml" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (p === "/") p = "/" + plikGlowny;
    let f = path.join(katalog, p);
    if (!f.startsWith(katalog) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(katalog, plikGlowny);
    res.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => { const a = srv.address() as { port: number }; ok({ url: `http://127.0.0.1:${a.port}/`, zamknij: () => srv.close() }); }));
}

/** Zapis kariery z silnika (środek sezonu, najniższa klasa ostatniego województwa) — do wstrzyknięcia w IndexedDB. */
async function zapisZSilnika(ziarno: number): Promise<string> {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  ustawZiarno(ziarno);
  const sc = SCIEZKI[ziarno % SCIEZKI.length];
  const s = nowaGra("Tester Przeglądarki", sc);
  const lg = s.ligi[s.ligi.length - 1];
  rozpocznijKariere(s, lg.kluby[ziarno % lg.kluby.length]);
  for (let i = 0; i < 90 && !s.koniecSezonu; i++) dalejDzien(s);
  przywrocLosowosc();
  return JSON.stringify(s);
}

export async function testPrzegladarki(op: Op): Promise<WynikPrzegladarki> {
  let url = op.url; let serwer: { url: string; zamknij: () => void } | undefined;
  if (!url) {
    let katalog = op.dist, glowny = "index.html";
    if (!katalog && op.html) { katalog = path.dirname(path.resolve(op.html)); glowny = path.basename(op.html); }
    if (!katalog) {
      // jak wydanie (gra ładowana w częściach): expo export → scripts/build-strona.mjs → folder strony
      const dist = path.join(os.tmpdir(), "dziewiatka-testy-gry-dist"); katalog = path.join(os.tmpdir(), "dziewiatka-testy-gry-strona");
      const repo = path.join(__dirname, "..", "..");
      console.log(`   budowanie strony (expo export + build-strona) → ${katalog} …`);
      fs.rmSync(dist, { recursive: true, force: true }); fs.rmSync(katalog, { recursive: true, force: true });
      const r = spawnSync("npx", ["expo", "export", "--platform", "web", "--output-dir", dist], { cwd: repo, stdio: "inherit", env: { ...process.env, CI: "1" } });
      const r2 = r.status === 0 ? spawnSync("node", ["scripts/build-strona.mjs", dist, katalog], { cwd: repo, stdio: "inherit" }) : r;
      if (r2.status !== 0) return { url: "(build nieudany)", ekrany: [{ nazwa: "build strony", ok: false, ms: 0, uwagi: `kod ${r2.status}` }], bledy: [{ ekran: "build", tekst: "expo export / build-strona zakończone błędem" }] };
    }
    serwer = await serwuj(path.resolve(katalog), glowny); url = serwer.url;
  }
  const wynik: WynikPrzegladarki = { url, ekrany: [], bledy: [] };
  const { chromium } = playwright();
  const przegl = await chromium.launch({ headless: true, args: ["--disable-dev-shm-usage"] });
  let ekran = "start";
  const zrzuty = path.join(op.wyjscie, "zrzuty"); fs.mkdirSync(zrzuty, { recursive: true });
  try {
    const kontekst = await przegl.newContext({ viewport: { width: 414, height: 860 }, deviceScaleFactor: 1, locale: "pl-PL", serviceWorkers: "block" }); // sw.js strony po instalacji przeładowuje kartę — test klikałby w znikające ekrany
    // Grafika 3D (WebGL na programowym SwiftShader) w headless potrafi zabić kartę (Page crashed) i zasłania przyciski —
    // domyślnie wyłączona przełącznikiem gry `dz_3d=0` (UI 2D jest tym, co testujemy); `--z-3d` zostawia 3D włączone.
    if (!op.z3d) await kontekst.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch { /* */ } });
    const strona = await kontekst.newPage();
    strona.on("pageerror", (e: Error) => wynik.bledy.push({ ekran, tekst: `${e.message}\n${(e.stack ?? "").split("\n").slice(1, 6).join("\n")}` }));
    strona.on("console", (m: { type(): string; text(): string }) => { if (m.type() === "error" && !/favicon|Failed to load resource.*(mp3|ogg|woff)/i.test(m.text())) wynik.bledy.push({ ekran, tekst: `console.error: ${m.text().slice(0, 600)}` }); });
    strona.on("crash", () => wynik.bledy.push({ ekran, tekst: "Karta przeglądarki uległa awarii (Page crashed) — brak pamięci albo błąd WebGL/3D" }));
    strona.on("dialog", (d: { accept(): Promise<void> }) => d.accept().catch(() => {}));
    const krok = async (nazwa: string, f: () => Promise<string | void>) => {
      ekran = nazwa; const t = Date.now(); const bledyPrzed = wynik.bledy.length;
      try {
        const uw = await f();
        await strona.waitForTimeout(250);
        const zrzut = path.join(zrzuty, `${String(wynik.ekrany.length + 1).padStart(2, "0")}-${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40)}.png`);
        await strona.screenshot({ path: zrzut }).catch(() => {});
        wynik.ekrany.push({ nazwa, ok: wynik.bledy.length === bledyPrzed, ms: Date.now() - t, uwagi: uw || undefined, zrzut });
      } catch (e) {
        // zrzut także przy porażce + ostatnie linie logu Playwrighta (np. „<div> intercepts pointer events” — co zasłania przycisk)
        const zrzut = path.join(zrzuty, `${String(wynik.ekrany.length + 1).padStart(2, "0")}-BLAD-${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40)}.png`);
        await strona.screenshot({ path: zrzut }).catch(() => {});
        const linie = (e as Error).message.split("\n").map((x) => x.replace(/\x1b\[[0-9;]*m/g, "").trim()).filter(Boolean);
        const powod = linie.filter((x) => /intercepts|not stable|not visible|not enabled|detached|outside/.test(x)).slice(-1)[0];
        wynik.ekrany.push({ nazwa, ok: false, ms: Date.now() - t, uwagi: (linie[0] + (powod ? ` — ${powod}` : "")).slice(0, 400), zrzut });
      }
    };
    // nakładki (samouczek, prezentacje, komunikaty) przykrywają ekran — zamykamy je przed kliknięciem
    const zamknijNakladki = async () => {
      for (let i = 0; i < 4; i++) {
        const konf = strona.getByText(/^Odmów dalszych odpowiedzi/).first(); // oczekująca konferencja prasowa
        if (await konf.isVisible().catch(() => false)) { await konf.click({ timeout: 2000 }).catch(() => {}); await strona.waitForTimeout(400); continue; }
        const n = strona.getByText(/^(Pomiń samouczek|Zamknij|Rozumiem|OK|✕)$/).last();
        if (!(await n.isVisible().catch(() => false))) return;
        await n.click({ timeout: 2000 }).catch(() => {}); await strona.waitForTimeout(300);
      }
    };
    const kliknijTekst = async (re: RegExp | string, timeout = 8000) => { await zamknijNakladki(); const l = strona.getByText(re).first(); await l.waitFor({ state: "visible", timeout }); await l.click({ timeout }); await strona.waitForTimeout(300); };
    // zakładka dolnego paska — ostatnie wystąpienie tekstu (ten sam napis bywa nagłówkiem sekcji, np. „Klub” w Centrum klubu)
    const zakladka = async (z: string) => {
      await zamknijNakladki(); const l = strona.getByText(new RegExp(`^${z}$`)).last(); await l.waitFor({ state: "visible", timeout: 8000 });
      try { await l.click({ timeout: 5000 }); } catch { await strona.waitForTimeout(800); await zamknijNakladki(); await l.click({ timeout: 8000 }); }
      await strona.waitForTimeout(400);
    };
    const zakladki = async (prefiks: string) => {
      for (const z of ["Skład", "Tabela", "Mecze", "Transfery", "Więcej", "Klub"]) await krok(`${prefiks}: ${z}`, async () => { await zakladka(z); });
    };

    // ——— 1. Menu i nowa kariera przez UI ———
    await krok("menu główne", async () => { await strona.goto(url!, { waitUntil: "load", timeout: 120000 }); await strona.getByText("Nowa kariera").first().waitFor({ timeout: 60000 }); });
    await krok("nowa kariera — wybór", async () => { await kliknijTekst("Nowa kariera"); });
    await krok("lista klubów", async () => { await kliknijTekst(/Ekstraklasa/); await strona.waitForTimeout(800); const w = strona.getByText("Wybierz ›"); await w.first().waitFor({ timeout: 30000 }); return `${await w.count()} klubów`; });
    await krok("start kariery", async () => { await strona.getByText("Wybierz ›").nth(3).click(); await strona.getByText(/^Skład$/).first().waitFor({ timeout: 60000 }); });
    await zakladki("kariera UI");
    await krok("Więcej — pozycje menu", async () => {
      await zakladka("Więcej");
      const pozycje = (await strona.locator('div[tabindex="0"]').allInnerTexts() as string[]).map((t: string) => t.split("\n").find((x: string) => x.trim().length > 2)?.trim() ?? "").filter((t: string) => t && !/^(Klub|Skład|Tabela|Mecze|Transfery|Więcej|Menu|Nowa|‹ Menu)$/.test(t) && !/zapis/i.test(t)).slice(0, 14);
      const odwiedzone: string[] = [];
      for (const p of pozycje) {
        ekran = `Więcej › ${p}`;
        try {
          await strona.getByText(p, { exact: true }).first().click({ timeout: 3000 }); await strona.waitForTimeout(600);
          odwiedzone.push(p);
          await strona.keyboard.press("Escape").catch(() => {});
          const zamknij = strona.getByText(/^(✕|Zamknij|‹ Wstecz|Wróć)$/).first();
          if (await zamknij.isVisible().catch(() => false)) await zamknij.click({ timeout: 2000 }).catch(() => {});
          await zakladka("Więcej").catch(() => {});
        } catch { /* pozycja niedostępna — dalej */ }
      }
      return `odwiedzone: ${odwiedzone.join(", ")}`;
    });
    await krok("kalendarz — 40 × Dalej (okres przygotowawczy → mecz)", async () => {
      await zakladka("Klub");
      let mecze = 0, klikniec = 0;
      for (let i = 0; i < 40; i++) {
        await zamknijNakladki();
        const b = strona.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›|🏆 Rozegraj mecz pucharowy ›)/).first();
        if (!(await b.isVisible().catch(() => false))) { await strona.keyboard.press("Escape").catch(() => {}); await zakladka("Klub").catch(() => {}); continue; }
        const t = await b.innerText(); if (/Rozegraj/.test(t)) mecze++;
        // nakładka (np. konferencja prasowa) mogła wjechać w trakcie — zamykamy i próbujemy dalej
        try { await b.click({ timeout: 5000 }); } catch { await strona.waitForTimeout(800); await zamknijNakladki(); continue; }
        klikniec++; await strona.waitForTimeout(500);
      }
      return `dni: ${klikniec}, meczów: ${mecze}`;
    });
    await zakladki("po meczach");

    // ——— 2. Zapis z silnika wstrzyknięty do IndexedDB → „Kontynuuj karierę” ———
    const zapis = op.zapis ? fs.readFileSync(op.zapis, "utf8") : await zapisZSilnika(op.ziarno);
    await krok("wstrzyknięty zapis (IndexedDB)", async () => {
      await strona.evaluate(async (t: string) => {
        await new Promise<void>((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
          r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; });
        localStorage.removeItem("dz_meta");
      }, zapis);
      await strona.reload({ waitUntil: "load" });
      await kliknijTekst("Kontynuuj karierę", 60000);
      await strona.getByText(/^Skład$/).first().waitFor({ timeout: 60000 });
      return `${Math.round(zapis.length / 1024)} KB`;
    });
    await zakladki("wczytany zapis");
    await krok("wczytany zapis — 7 × Dalej", async () => {
      for (let i = 0; i < 7; i++) { await zamknijNakladki(); const b = strona.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›)/).first(); if (!(await b.isVisible().catch(() => false))) break; try { await b.click({ timeout: 5000 }); } catch { await strona.waitForTimeout(800); await zamknijNakladki(); } await strona.waitForTimeout(500); }
    });
    await kontekst.close();
  } finally {
    await przegl.close();
    serwer?.zamknij();
  }
  return wynik;
}
