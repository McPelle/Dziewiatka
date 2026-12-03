// Dodatkowe kariery do recenzji: kilka województw i szczebli (generator zrzutów fotografuje tylko Lecha w Ekstraklasie).
// Dla każdej: wybór ligi → pierwszy klub → pulpit, skład, tabela, terminarz, profil zawodnika, mapa województwa.
// Zapisuje zrzuty w tym samym formacie co scripts/zrzuty/fotografuj.mjs (rekordy + kontrole), sekcja „kariery_<id>”.
import fs from "node:fs";
import path from "node:path";
import { KONTROLE } from "../zrzuty/kontrole.mjs";

const wolnaPamiec = () => { try { return +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync("/proc/meminfo", "utf8"))[1]) / 1024; } catch { return Infinity; } };

export const KARIERY = [
  { id: "1liga", opis: "Betclic 1. Liga", kroki: [/^Betclic 1\. Liga$/] },
  { id: "lodzkie_iv", opis: "Łódzkie — IV liga", kroki: ["Łódzkie", "IV liga"] },
  { id: "malopolskie_okregowa", opis: "Małopolskie — klasa okręgowa", kroki: ["Małopolskie", "Klasa okręgowa"] },
  { id: "pomorskie_a", opis: "Pomorskie — klasa A", kroki: ["Pomorskie", "Klasa A"] },
  { id: "podkarpackie_b", opis: "Podkarpackie — klasa B", kroki: ["Podkarpackie", "Klasa B"] },
];

export async function fotografujKariery(chromium, { url, wy, rozmiary, dpr = 2, tylko = null, log = console.log }) {
  const rekordy = [], nawigacja = [];
  for (const [szer, wys] of rozmiary) {
    const rozmiar = `${szer}x${wys}`; fs.mkdirSync(path.join(wy, rozmiar), { recursive: true });
    let nr = 500; // numeracja za zrzutami generatora — stałe nazwy plików między przebiegami
    for (const k of KARIERY) {
      if (tylko && !tylko.includes(k.id)) { nr += 20; continue; }
      const sekcja = "kariery_" + k.id; const nrStart = nr; nr += 20;
      for (let proba = 1; proba <= 6; proba++) {
      let nrK = nrStart; const r0 = rekordy.length, n0 = nawigacja.length;
      for (let t = 0; t < 240 && wolnaPamiec() < 3000; t++) await new Promise((r) => setTimeout(r, 5000));
      const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
      const ctx = await b.newContext({ viewport: { width: szer, height: wys }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
      const p = await ctx.newPage(); let konsola = [];
      p.on("console", (m) => { if (m.type() === "error") konsola.push(m.text().replace(/\s+/g, " ").slice(0, 240)); });
      p.on("pageerror", (e) => konsola.push("pageerror: " + String(e.message).slice(0, 240)));
      p.on("response", (r) => { if (r.status() >= 400) konsola.push(`HTTP ${r.status()}: ${r.url().replace(/^https?:\/\/[^/]+/, "")}`.slice(0, 240)); });
      p.on("dialog", (d) => d.accept().catch(() => {}));
      let padla = false; p.on("crash", () => { padla = true; });
      const zrzut = async (nazwa, opis) => {
        await p.waitForTimeout(600);
        const plik = `${rozmiar}/${String(++nrK).padStart(3, "0")}_${sekcja}_${nazwa}.png`;
        let kon = { usterki: [] }; try { kon = await p.evaluate(KONTROLE, { max: 40 }); } catch { /* */ }
        await p.screenshot({ path: path.join(wy, plik), timeout: 60000 }).catch(() => {});
        rekordy.push({ plik, nazwa: `${sekcja} / ${nazwa}`, sekcja, opis: `${k.opis} — ${opis}`, rozmiar, szer, usterki: kon.usterki, konsola: [...new Set(konsola)].slice(0, 8), scena3d: null });
        konsola = []; log(`  📸 ${plik}`);
      };
      const klik = async (t, { ostatni = false, limit = 10000 } = {}) => {
        const loc = typeof t === "string" ? p.getByText(t, { exact: true }) : t instanceof RegExp ? p.getByText(t) : t;
        const el = ostatni ? loc.last() : loc.first();
        try { await el.waitFor({ state: "visible", timeout: limit }); await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await el.click({ timeout: 5000 }); await p.waitForTimeout(1500); return true; }
        catch { nawigacja.push({ rozmiar, krok: sekcja, blad: `brak przycisku „${String(t)}”` }); log("  ⚠ brak:", String(t)); return false; }
      };
      const zamknij = async () => { await p.keyboard.press("Escape"); await p.waitForTimeout(900); };
      log(`▶ ${sekcja} @ ${rozmiar}`);
      try {
        await p.goto(url, { timeout: 180000 });
        await p.evaluate(() => { localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0"); });
        await p.reload({ timeout: 180000 });
        await p.getByText("Nowa kariera").first().waitFor({ state: "visible", timeout: 90000 });
        await p.waitForTimeout(2000);
        await klik("Nowa kariera");
        for (const krok of k.kroki) if (!(await klik(krok))) throw new Error("nawigacja: " + krok);
        // ekran grup (kilka grup na szczeblu) → pierwsza grupa
        if (!(await p.getByText("Wybierz ›").first().isVisible().catch(() => false))) {
          const g = p.locator('[role="button"], [tabindex="0"]').filter({ hasText: "›" }).filter({ hasNotText: "Wstecz" });
          await klik(g.first());
        }
        await zrzut("wybor_klubu", "wybór klubu");
        await klik(p.getByText("Wybierz ›"));
        await p.waitForTimeout(7000);
        if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
        await zrzut("klub", "pulpit klubu");
        await klik("Skład"); await zrzut("sklad_kadra", "skład — kadra");
        // profil pierwszego zawodnika (wiersz z plakietką pozycji)
        const cel = await p.evaluate(() => { const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].find((e) => { const t = e.innerText || ""; const r = e.getBoundingClientRect(); return r.top > 120 && r.height > 30 && r.height < 120 && /\b(BR|ŚO|LO|PO|ŚP|N|LS|PS)\b/.test(t); }); if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: r.top + r.height / 2 }; });
        if (cel) { await p.mouse.click(cel.x, cel.y); await p.waitForTimeout(2500); await zrzut("profil_zawodnika", "profil zawodnika"); await zamknij(); }
        await klik("Tabela"); await zrzut("tabela", "tabela");
        await klik("Mecze"); await zrzut("terminarz", "terminarz");
        await klik("Więcej");
        const mapa = p.getByText("Mapa").first();
        try { await mapa.waitFor({ state: "attached", timeout: 5000 }); await mapa.evaluate((e) => e.scrollIntoView({ block: "start" })); await p.waitForTimeout(1500); await zrzut("mapa", "mapa województwa"); } catch { /* */ }
      } catch (e) { nawigacja.push({ rozmiar, krok: sekcja, blad: "wyjątek: " + e.message.split("\n")[0].slice(0, 160) }); await zrzut("awaria", "stan po błędzie").catch(() => {}); }
      await b.close().catch(() => {});
      if (!padla) break;
      rekordy.splice(r0); nawigacja.splice(n0); log(`  ↻ awaria karty — ponawiam ${sekcja} (próba ${proba + 1})`);
      if (proba === 6) nawigacja.push({ rozmiar, krok: sekcja, blad: "awaria przeglądarki — 6 prób nieudanych" });
      }
    }
  }
  return { rekordy, nawigacja };
}
