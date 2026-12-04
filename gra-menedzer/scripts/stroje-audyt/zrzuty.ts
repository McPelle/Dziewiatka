// Zrzuty ekranu „Stroje” (Więcej → Stroje) dla wybranych klubów — telefon 390×844, deviceScaleFactor 2, WebGL włączony.
// npx tsx scripts/stroje-audyt/zrzuty.ts --strona <katalog strony (build-strona)> --wyjscie <katalog> [--kluby "A;B;C"] [--sponsor "Strugakor Agro"]
// Kariera tworzona silnikiem (klub gracza = wskazany klub, ścieżka jego województwa), zapis wstrzyknięty do IndexedDB,
// „Kontynuuj karierę” → Więcej → Stroje. Zrzuty: <klub>-gora.png (podgląd 360° i chipy), <klub>-caly.png (cała strona).
import "../testy-gry/srodowisko";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { sciezkaDlaKlubu } from "../../src/engine/regiony";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const STRONA = path.resolve(arg("--strona") ?? "");
const WYJ = path.resolve(arg("--wyjscie") ?? "zrzuty-stroje");
const KLUBY = (arg("--kluby") ?? "Sparta Katowice;Lech Poznań;Stal Mielec;Wieczysta Kraków;Prokocim Kraków").split(";").map((x) => x.trim()).filter(Boolean);
const SPONSOR = arg("--sponsor");
// --rozgrywki "Liga;Puchar Polski;Liga Mistrzów" — zrzut po wybraniu każdego chipu rozgrywek (naszywki wg regulaminu), z kadrem „Rękaw”
const ROZGRYWKI = (arg("--rozgrywki") ?? "").split(";").map((x) => x.trim()).filter(Boolean);
fs.mkdirSync(WYJ, { recursive: true });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function playwright(): any { const req = createRequire(__filename); try { return req("playwright"); } catch { /* globalny */ } return req(path.join(execSync("npm root -g").toString().trim(), "playwright")); }

function serwuj(katalog: string): Promise<{ url: string; zamknij: () => void }> {
  const typy: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".wasm": "application/wasm" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url ?? "/").split("?")[0]); if (p === "/") p = "/index.html";
    let f = path.join(katalog, p); if (!f.startsWith(katalog) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(katalog, "index.html");
    res.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => { const a = srv.address() as { port: number }; ok({ url: `http://127.0.0.1:${a.port}/`, zamknij: () => srv.close() }); }));
}

function zapisDla(nazwa: string): string | null {
  ustawZiarno(4242);
  for (const sc of SCIEZKI) {
    const i = sc.ligi.findIndex((l) => l.kluby.some((k) => k.nazwa === nazwa)); if (i < 0) continue;
    const k0 = sc.ligi[i].kluby.find((k) => k.nazwa === nazwa)!;
    const sc2 = sciezkaDlaKlubu(k0, i) ?? sc;
    const s = nowaGra("Tester Strojów", sc2);
    const id = Object.values(s.kluby).find((x) => x.nazwa === nazwa)?.id; if (!id) continue;
    rozpocznijKariere(s, id);
    if (SPONSOR) { const g = s.sponsorzy?.find((x) => x.typ === "glowny"); if (g) g.nazwa = SPONSOR; }
    przywrocLosowosc();
    return JSON.stringify(s);
  }
  przywrocLosowosc(); return null;
}

(async () => {
  const srv = await serwuj(STRONA);
  const { chromium } = playwright();
  const przegl = await chromium.launch({ headless: true, args: ["--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const bledy: string[] = [];
  try {
    for (const nazwa of KLUBY) {
      const zapis = zapisDla(nazwa); if (!zapis) { console.log(`✗ ${nazwa}: brak klubu`); continue; }
      const kont = await przegl.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pl-PL", serviceWorkers: "block" });
      const st = await kont.newPage();
      st.on("pageerror", (e: Error) => bledy.push(`${nazwa}: ${e.message}`));
      const plik = nazwa.replace(/[^\p{L}\p{N}]+/gu, "_");
      try {
        await st.goto(srv.url, { waitUntil: "load", timeout: 120000 });
        await st.getByText("Nowa kariera").first().waitFor({ timeout: 90000 });
        await st.evaluate(async (t: string) => {
          await new Promise<void>((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
            r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; });
          localStorage.removeItem("dz_meta");
        }, zapis);
        await st.reload({ waitUntil: "load" });
        await st.getByText("Kontynuuj karierę").first().click({ timeout: 90000 });
        await st.getByText(/^Skład$/).first().waitFor({ timeout: 90000 });
        const zamknij = async () => { for (let i = 0; i < 5; i++) { const n = st.getByText(/^(Pomiń samouczek|Zamknij|Rozumiem|OK|✕)$/).last(); if (!(await n.isVisible().catch(() => false))) return; await n.click({ timeout: 2000 }).catch(() => {}); await st.waitForTimeout(300); } };
        await zamknij();
        await st.getByText(/^Więcej$/).last().click({ timeout: 10000 }); await st.waitForTimeout(800); await zamknij();
        await st.getByText("Stroje", { exact: true }).first().click({ timeout: 10000 });
        await st.waitForTimeout(9000); // render 3D (SwiftShader) i miniatur
        await st.screenshot({ path: path.join(WYJ, `${plik}-gora.png`) });
        for (const r of ROZGRYWKI) {
          const wsz = st.getByRole("button", { name: r, exact: true });
          if (process.env.ZRZUTY_DEBUG) console.log(`  [${r}] przyciski: ${await wsz.count()}, widoczne: ${(await Promise.all(Array.from({ length: await wsz.count() }, (_, i) => wsz.nth(i).isVisible()))).join(",")}`);
          const chip = wsz.first();
          if (!(await chip.isVisible().catch(() => false))) { console.log(`  · ${nazwa}: brak rozgrywek „${r}”`); continue; }
          await chip.click({ timeout: 60000, force: true }); await st.waitForTimeout(2500);
          const rk = st.getByRole("button", { name: "Rękaw", exact: true }).first();
          if (await rk.isVisible().catch(() => false)) { await rk.click({ timeout: 60000, force: true }).catch(() => {}); }
          await st.getByText("Strój 360°", { exact: true }).first().evaluate((e: Element) => e.scrollIntoView({ block: "start" })).catch(() => {});
          await st.waitForTimeout(6000);
          await st.screenshot({ timeout: 120000, path: path.join(WYJ, `${plik}-${r.replace(/[^\p{L}\p{N}]+/gu, "_")}.png`) });
          const pr = st.getByRole("button", { name: "Przód", exact: true }).first(); if (await pr.isVisible().catch(() => false)) await pr.click({ timeout: 60000, force: true }).catch(() => {});
        }
        // cała zawartość przewijana: zrzuty kolejnych ekranów
        for (let i = 1; i <= (ROZGRYWKI.length ? 0 : 4); i++) {
          await st.mouse.move(195, 600); await st.mouse.wheel(0, 700); await st.waitForTimeout(3500);
          await st.screenshot({ path: path.join(WYJ, `${plik}-${i}.png`) });
        }
        console.log(`✓ ${nazwa}`);
      } catch (e) { console.log(`✗ ${nazwa}: ${(e as Error).message.split("\n")[0]}`); await st.screenshot({ path: path.join(WYJ, `${plik}-BLAD.png`) }).catch(() => {}); }
      await kont.close();
    }
  } finally { await przegl.close(); srv.zamknij(); }
  if (bledy.length) console.log("błędy strony:\n" + bledy.slice(0, 10).join("\n"));
})();
