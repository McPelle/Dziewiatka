#!/usr/bin/env node
// Generator studia grafiki — #69 ETAP 5 (szlif końcowy): ekrany i okna, których etapy 1–4 nie objęły albo objęły częściowo.
// Z wstrzykniętego zapisu kariery (domyślnie scratchpad/przewijanie/zapis.json) przechodzi:
//   • ekran ładowania (pierwsza klatka po starcie), skrzynkę wiadomości na pulpicie (rozwiniętą), konferencję prasową
//     (wstrzykniętą hakiem pomiaru __dz), negocjacje transferu (Transfery → Negocjuj), rozmowę z zawodnikiem (profil →
//     Porozmawiaj), negocjacje kontraktu (profil → Negocjuj kontrakt);
//   • KAŻDY kafel „Więcej” (inline i okna: Stroje, Muzyka, Głosy, Historia transferów, Życie klubu, Sprawy związkowe, Murawa,
//     Sklep kibica, Album kart, Muzeum, Zdjęcia, Mój klub, Kariera trenera, Puchar, Przepisy, Wszystkie ligi, Encyklopedia,
//     Licencje…) — u góry i przewinięty do końca (`*_dol.png`), w Pucharze także zakładki (Europa…), w Wszystkich ligach —
//     pierwsza liga i pierwszy klub (podgląd);
//   • arkusz Finanse (Rachunek wyników: kategorie, wykres kasy, historia) strona po stronie (`--tylko finanse`);
//   • statystyki ligowe (`--tylko statystyki`): pasek terminów, Tabela → Liczby, Skład → Kartki i forma, profil (statystyki,
//     plan rozwoju), Sztab → Raport dyrektora sportowego;
//   • widżety „Klub i otoczenie” pod kaflami (mapa województwa, wydziały, serwis, dni klubu, prasa) — strona po stronie.
// Na każdym ekranie pomiar w stronie: kontrast < WCAG AA, ucięte teksty, cele dotyku < 44 px, EMOJI w elementach sterujących
// (przyciski/zakładki — mają być ikony wektorowe), poziome wyjście poza ekran (przewijanie strony w bok).
// Wynik: <wyjście>/<profil>_<ekran>.png + pomiar.json + pomiar.txt (zestawienie od najgorszych).
//   node scripts/studio-grafiki/generatory/ekranyEtap5.mjs <wyjście> [--katalog <build szybki.sh>] [--profil iphone|android|tablet|oba|wszystkie]
//        [--zapis <zapis.json>] [--tylko "muzeum,puchar"] (fragment nazwy ekranu)
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY || WY.startsWith("--")) { console.error("użycie: ekranyEtap5.mjs <wyjście> [--katalog …]"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const kat = arg("--katalog", path.join(process.env.STUDIO_TMP || path.join(SCR, "studio_grafiki"), "szybki"));
const { kontekstProfilu } = await import("../profile.mjs");
const PR = arg("--profil", "oba");
const wybrane = PR === "oba" ? ["iphone", "android"] : PR === "wszystkie" ? ["iphone", "android", "ipad", "desktop"] : PR.split(",");
const TYLKO = arg("--tylko") ? arg("--tylko").split(",") : null;
const zapis = fs.readFileSync(arg("--zapis", path.join(SCR, "przewijanie", "zapis.json")), "utf8");
const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const q = n.address().port; n.close(() => r(q)); }); });
const serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const nazwaPliku = (t) => t.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32);

// ——— pomiar w stronie (najwyższa warstwa: ostatnie okno aria-modal albo cały dokument) ———
function pomiar() {
  const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const rgb = (s) => { const m = s && s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(",").map((x) => parseFloat(x)); return { r, g, b, a }; };
  const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50);
  const warstwa = okna[okna.length - 1] || document.body;
  const widoczny = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && cs.visibility !== "hidden" && +cs.opacity > 0.05; };
  const tlo = (e) => { for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage && cs.backgroundImage !== "none") return null; const c = rgb(cs.backgroundColor); if (c && c.a > 0.85) return c; } return { r: 7, g: 12, b: 20, a: 1 }; };
  const przewijanyX = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.overflowX === "auto" || c.overflowX === "scroll" || c.overflowX === "hidden" || c.overflow === "hidden") return true; } return false; };
  const EMO = /[\p{Extended_Pictographic}]/u;
  const kontrast = [], uciete = [], male = [], emoji = [], wBok = [];
  for (const e of warstwa.querySelectorAll("*")) {
    if (!widoczny(e)) continue;
    const cs = getComputedStyle(e);
    const tekst = [...e.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent));
    if (tekst) {
      const svg = e instanceof SVGElement, obrys = svg && parseFloat(cs.strokeWidth) > 0.5 ? rgb(cs.stroke) : null;
      const c = svg ? rgb(cs.fill) : rgb(cs.color), t = svg ? obrys : tlo(e);
      if (c && t && c.a > 0.5) { const l1 = lum(c.r, c.g, c.b), l2 = lum(t.r, t.g, t.b); const k = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const duzy = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700); if (k < (duzy ? 3 : 4.5)) kontrast.push(`${e.textContent.trim().slice(0, 40)} (${k.toFixed(2)})`); }
      if ((cs.overflow === "hidden" || cs.overflowX === "hidden") && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis" && !cs.webkitLineClamp?.match(/\d/)) uciete.push(e.textContent.trim().slice(0, 40));
      const r = e.getBoundingClientRect(); if ((r.right > innerWidth + 2 || r.left < -2) && !przewijanyX(e)) wBok.push(`${e.textContent.trim().slice(0, 30)} [${Math.round(r.left)}…${Math.round(r.right)}]`);
    }
    const klik = e.getAttribute("role") === "button" || e.getAttribute("role") === "tab" || e.tabIndex === 0 || e.tagName === "BUTTON" || e.tagName === "A";
    if (klik) {
      const r = e.getBoundingClientRect(); const wiersz = r.width >= 100 && r.height >= 36;
      const wolny = () => { const cx = r.left + r.width / 2, cy = r.top + r.height / 2; for (const [dx, dy] of [[-22, 0], [22, 0], [0, -22], [0, 22]]) { const x = document.elementFromPoint(cx + dx, cy + dy); const k = x?.closest('[role="button"],[tabindex="0"],button,a'); if (x && x !== e && !e.contains(x) && k && k !== e) return false; } return true; };
      if (!wiersz && (r.width < 44 || r.height < 44) && (r.width < 32 || r.height < 32 || !wolny())) male.push(`${(e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 30)} ${Math.round(r.width)}×${Math.round(r.height)}`);
      const t = (e.innerText || "").trim(); if (EMO.test(t) && t.length < 60) emoji.push(t.replace(/\s+/g, " ").slice(0, 40));
    }
  }
  const strona = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth + 1;
  const u = (a) => [...new Set(a)];
  return { kontrast: u(kontrast), uciete: u(uciete), male: u(male), emoji: u(emoji), wBok: u(wBok), stronaWBok: strona };
}

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wyniki = {};
for (const prof of wybrane) {
  const ctx = await b.newContext({ ...kontekstProfilu(prof), deviceScaleFactor: 2, locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  await ctx.addInitScript(() => { window.__dzPomiar = true; try { localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_samouczek", "1"); localStorage.setItem("dz_animDnia", "0"); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  const czekaj = (ms) => p.waitForTimeout(ms);
  const ekrany = []; wyniki[prof] = { ekrany, bledy };
  const chce = (n) => !TYLKO || TYLKO.some((t) => n.includes(t));
  const zrzut = async (n, { mierz = true } = {}) => { if (!chce(n)) return; await czekaj(1500);
    for (let i = 0; i < 2; i++) { try { await p.screenshot({ path: path.join(WY, `${prof}_${n}.png`), timeout: 60000 }); break; } catch (e) { console.log("  zrzut nieudany:", n, String(e.message).split("\n")[0]); } }
    if (!mierz) { console.log(prof, n); return; }
    const m = await p.evaluate(pomiar).catch((e) => ({ blad: String(e.message).slice(0, 80) }));
    ekrany.push({ n, ...m });
    console.log(prof, n, m.blad ?? `kontrast ${m.kontrast.length} · ucięte ${m.uciete.length} · małe ${m.male.length} · emoji ${m.emoji.length} · w bok ${m.wBok.length}${m.stronaWBok ? " · STRONA W BOK" : ""}`); };
  const naDol = () => p.evaluate(() => {
    const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50);
    const w = okna[okna.length - 1] || document.getElementById("root");
    const pr = [...w.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1; });
    pr.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth); if (pr[0]) pr[0].scrollTop = pr[0].scrollHeight;
  }).catch(() => {});
  const zrzutDol = async (n) => { if (!chce(n)) return; await naDol(); await czekaj(700); await naDol(); await zrzut(`${n}_dol`); };
  const klik = async (t, { dok = true, ostatni = true, timeout = 12000 } = {}) => { try { await p.evaluate(() => dispatchEvent(new Event("dz-pokaz-pasek"))).catch(() => {}); await czekaj(300); /* chowany dolny pasek (ds/chowanyPasek) */ const l = p.getByText(t, { exact: dok }); const el = ostatni ? l.last() : l.first(); await el.waitFor({ state: "visible", timeout }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 10000 }); await czekaj(900); return true; } catch { console.log("  brak:", t); return false; } };
  const okien = () => p.evaluate(() => [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50).length).catch(() => 0);
  const zamknijOkna = async () => { for (let i = 0; i < 5 && (await okien()) > 0; i++) { await p.keyboard.press("Escape").catch(() => {}); await czekaj(600); } };
  const wsteczBelki = async () => { for (let i = 0; i < 2; i++) { const w = p.getByRole("button", { name: /^Wstecz$/ }).last(); if (await w.isVisible().catch(() => false)) { await w.click().catch(() => {}); await czekaj(700); } } };
  const zamknijNakladki = async () => { for (let i = 0; i < 6; i++) { const n = p.getByText(/^(Pomiń samouczek|Rozumiem|Zaczynamy!|Odmów dalszych odpowiedzi.*)$/).last();
    if (!(await n.isVisible().catch(() => false))) break; await n.click({ timeout: 3000 }).catch(() => {}); await czekaj(700); } };
  const strony = async (n, ile) => { for (let i = 2; i <= ile; i++) {
    const dalej = await p.evaluate(() => { const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = okna[okna.length - 1] || document.getElementById("root");
      const s = [...w.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1; }).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
      if (!s || s.scrollTop + s.clientHeight >= s.scrollHeight - 2) return false; s.scrollTop += s.clientHeight * 0.85; return true; }).catch(() => false);
    if (!dalej) break; await zrzut(`${n}_s${i}`); } };
  const naGore = () => p.evaluate(() => { for (const e of document.querySelectorAll("div")) { const c = getComputedStyle(e); if (c.overflowY === "auto" || c.overflowY === "scroll") e.scrollTop = 0; } }).catch(() => {});

  // ——— ekran ładowania: pierwsza klatka po starcie ———
  await p.goto(`http://127.0.0.1:${port}/`, { timeout: 120000, waitUntil: "commit" });
  await czekaj(350); if (chce("ladowanie")) await p.screenshot({ path: path.join(WY, `${prof}_ladowanie.png`) }).catch(() => {});
  await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {});
  await p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
    r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; }), zapis);
  await p.reload({ timeout: 120000 }); await p.getByText(/^Kontynuuj karierę/).first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2000);
  await klik(/^Kontynuuj karierę/, { dok: false }); await p.getByText(/^Więcej$/).last().waitFor({ timeout: 120000 }).catch(() => {}); await czekaj(3000);
  await zamknijNakladki(); await zamknijOkna(); await zamknijNakladki();

  // ——— pulpit: skrzynka wiadomości (rozwinięta) ———
  await klik("Klub");
  const wiad = p.getByText(/^Pokaż więcej \(/).first();
  if (await wiad.count().catch(() => 0)) { await wiad.scrollIntoViewIfNeeded().catch(() => {}); await wiad.click().catch(() => {}); await czekaj(800); }
  const tw = p.getByText(/^Wiadomości$/).first(); if (await tw.count().catch(() => 0)) { await tw.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut("pulpit_wiadomosci"); }
  // ——— scouting najbliższego rywala (z pulpitu) ———
  if (chce("scouting")) {
    const sc = p.getByText(/Scouting rywala$/).first();
    if (await sc.count().catch(() => 0)) { await sc.scrollIntoViewIfNeeded().catch(() => {}); await sc.click().catch(() => {}); await czekaj(1500); await zrzut("scouting"); await zrzutDol("scouting"); await zamknijOkna(); }
  }
  // ——— konferencja prasowa (wstrzyknięta) ———
  if (chce("konferencja")) {
    await p.evaluate(() => { const d = window.__dz; const s = d?.stan(); if (!s) return;
      s.konferencja = { typ: "przed", media: "prasa", nr: 1, ile: 3, kontekst: "Przed meczem", pytanie: "Jak drużyna czuje się przed sobotnim spotkaniem?", kolejne: [],
        opcje: [{ tekst: "Jesteśmy gotowi, chcemy wygrać.", morale: 1, zarzad: 0, odzew: "Pewność siebie." }, { tekst: "Szanujemy rywala, ale gramy u siebie.", morale: 0, zarzad: 0, odzew: "Spokój." }, { tekst: "Bez komentarza.", morale: 0, zarzad: -1, odzew: "Chłód." }] };
      d.odswiez(); }).catch(() => {});
    await czekaj(3500); await zrzut("konferencja"); await zrzutDol("konferencja");
    await p.evaluate(() => { const d = window.__dz; const s = d?.stan(); if (s) { s.konferencja = undefined; d.odswiez(); } }).catch(() => {}); await czekaj(1200); await zamknijOkna();
  }
  // ——— negocjacje transferu ———
  await zamknijNakladki();
  if (await klik("Transfery")) {
    const n = p.getByText(/^Negocjuj$/).first();
    if (await n.count().catch(() => 0)) { await n.scrollIntoViewIfNeeded().catch(() => {}); await n.click().catch(() => {}); await czekaj(1500); await zrzut("negocjacje_transferu"); await zrzutDol("negocjacje_transferu"); await zamknijOkna(); }
    else console.log("  brak: Negocjuj");
    await naGore();
  }
  // ——— profil zawodnika: rozmowa, negocjacje kontraktu ———
  if (await klik("Skład")) {
    const otworz = async () => { const pz = p.locator('[aria-label^="Profil "]').first(); if (!(await pz.isVisible().catch(() => false))) return false; await pz.scrollIntoViewIfNeeded().catch(() => {}); await pz.click({ timeout: 10000 }).catch(() => {}); await czekaj(1500); return true; };
    if (await otworz()) {
      if (await klik(/Porozmawiaj/, { dok: false, ostatni: false })) { await czekaj(2500); await zrzut("rozmowa"); await zrzutDol("rozmowa"); await zamknijOkna(); }
    }
    if (await otworz()) {
      if (await klik(/Negocjuj kontrakt|Przedłuż/, { dok: false, ostatni: false, timeout: 5000 })) { await czekaj(1500); await zrzut("negocjacje_kontraktu"); await zrzutDol("negocjacje_kontraktu"); }
      await zamknijOkna();
    }
  }
  // ——— statystyki ligowe (pkt 34/35/39/42–45, src/ui/statystykiLigowe): pasek terminów, Tabela → Liczby (3 działy),
  //     Skład → Kartki (liga / PP / UEFA), profil: statystyki + plan rozwoju (wybór celów), Sztab → Personel → Raport ———
  if (chce("statystyki")) {
    await zamknijOkna(); await wsteczBelki();
    if (await klik("Klub")) { const t = p.getByText(/^Nadchodzące terminy$/).first(); if (await t.count().catch(() => 0)) { await t.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut("statystyki_pulpit_terminy"); } else console.log("  brak: Nadchodzące terminy"); }
    if (await klik("Tabela")) {
      if (await klik(/^Liczby$/, { dok: false, ostatni: false })) {
        await naGore(); await zrzut("statystyki_tabela_liczby"); await strony("statystyki_tabela_liczby", 4);
        for (const [d, n] of [[/^Drużyny$/, "druzyny"], [/^Kibice i xG$/, "kibice"]]) { await naGore(); if (await klik(d, { dok: false, ostatni: false, timeout: 5000 })) { await zrzut(`statystyki_tabela_${n}`); await strony(`statystyki_tabela_${n}`, 4); } }
      } else console.log("  brak: zakładka Liczby");
      await naGore();
    }
    if (await klik("Skład")) {
      if (await klik(/Kartki$/, { dok: false, ostatni: false })) { await naGore(); await zrzut("statystyki_sklad_kartki"); await strony("statystyki_sklad_kartki", 3);
        if (await klik(/^Puchar Polski/, { dok: false, ostatni: false, timeout: 4000 })) await zrzut("statystyki_sklad_kartki_pp"); }
      await klik(/Kadra$/, { dok: false, ostatni: false, timeout: 4000 }); await naGore(); await zrzut("statystyki_sklad_forma");
      const pz = p.locator('[aria-label^="Profil "]').first();
      if (await pz.isVisible().catch(() => false)) { await pz.click({ timeout: 10000 }).catch(() => {}); await czekaj(1500);
        const st = p.getByText(/^Statystyki$/).first(); if (await st.count().catch(() => 0)) { await st.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut("statystyki_profil"); }
        const pl = p.getByText(/^Plan rozwoju$/).first(); if (await pl.count().catch(() => 0)) { await pl.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut("statystyki_profil_plan");
          if (await klik(/^Ustal plan$/, { dok: false, ostatni: false, timeout: 4000 })) { await czekaj(800); const n = p.getByText(/^Nowy plan rozwoju$/).first(); await n.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut("statystyki_profil_plan_wybor"); await klik(/^Anuluj$/, { timeout: 3000 }); } }
        await zamknijOkna(); }
    }
    if (await klik("Klub")) { const sz = p.getByText(/^Sztab$/).first(); if (await sz.count().catch(() => 0)) { await sz.scrollIntoViewIfNeeded().catch(() => {}); await sz.click().catch(() => {}); await czekaj(2000);
      if (await klik(/Raport$/, { dok: false, ostatni: true, timeout: 8000 })) { await czekaj(800); const r = p.getByText(/^Raport · runda/i).first(); await r.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut("statystyki_sztab_raport"); await strony("statystyki_sztab_raport", 3); }
      else console.log("  brak: Raport w Sztabie");
      await zamknijOkna(); await wsteczBelki(); } }
  }
  // ——— Więcej: każdy kafel ———
  await klik("Więcej"); await czekaj(1200);
  const kafle = await p.evaluate(() => [...document.querySelectorAll('[role="button"][aria-label]')].map((e) => e.getAttribute("aria-label")).filter((t) => /^[^:]{3,40}: /.test(t)).map((t) => t.split(":")[0]));
  for (const t of [...new Set(kafle)]) {
    const n = `wiecej_${nazwaPliku(t)}`; if (!chce(n)) continue;
    await zamknijNakladki(); await zamknijOkna(); await klik("Więcej"); await czekaj(500); await wsteczBelki(); await naGore();
    const el = p.locator(`[role="button"][aria-label^="${t}:"]`).first();
    try { await el.scrollIntoViewIfNeeded(); await el.click({ timeout: 8000 }); } catch { console.log("  brak kafla:", t); continue; }
    await czekaj(2500); await zrzut(n); await zrzutDol(n);
    if (t === "Puchar") { // ekrany pucharów: europejskie i krajowe (16 × PP ZPN, STS PP, Superpuchar)
      for (const [z, k] of [[/Europejskie puchary$/, "europa"], [/Puchary w całej Polsce$/, "kraj"]]) {
        await naGore(); if (await klik(z, { dok: false, ostatni: false, timeout: 5000 })) { await czekaj(2500); await zrzut(`${n}_${k}`); await zrzutDol(`${n}_${k}`); await zamknijOkna(); await wsteczBelki(); await klik("Więcej"); await czekaj(400);
          const el2 = p.locator(`[role="button"][aria-label^="Puchar:"]`).first(); await el2.click({ timeout: 5000 }).catch(() => {}); await czekaj(1500); } }
    }
    if (t === "Wszystkie ligi") { // liga → klub (podgląd klubu)
      await naGore(); if (await klik("PKO BP Ekstraklasa", { ostatni: true, timeout: 5000 })) { await czekaj(2500); await zrzut(`${n}_liga`); await zrzutDol(`${n}_liga`);
        await naGore(); if (await klik(/^Lech Poznań$|^Legia Warszawa$/, { dok: false, ostatni: true, timeout: 5000 })) { await czekaj(2500); await zrzut(`${n}_klub`); await zrzutDol(`${n}_klub`); } }
    }
    if (t === "Finanse") { // arkusz Finanse: Rachunek wyników (kategorie, wykres kasy, historia sezonów) — strona po stronie
      await naGore(); await klik(/^Pokaż$/, { dok: false, timeout: 4000 }); await naGore(); await strony(n, 8); }
    if (t === "Mój klub") { await naGore(); await strony(n, 7); } // długa karta klubu: stadion, rozbudowa, budowy, bezpieczeństwo, extranet
    await zamknijOkna(); await wsteczBelki();
  }
  // ——— Więcej: widżety „Klub i otoczenie” pod kaflami — strona po stronie ———
  if (chce("otoczenie")) {
    await zamknijOkna(); await klik("Więcej"); await czekaj(800); await wsteczBelki(); await naGore();
    const t = p.getByText(/^Klub i otoczenie$/i).first();
    if (await t.count().catch(() => 0)) {
      await t.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {});
      for (let i = 1; i <= 8; i++) { await zrzut(`otoczenie_${i}`);
        const dalej = await p.evaluate(() => { const s = [...document.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1; }).sort((a, b) => b.clientHeight - a.clientHeight)[0];
          if (!s || s.scrollTop + s.clientHeight >= s.scrollHeight - 2) return false; s.scrollTop += s.clientHeight * 0.85; return true; });
        if (!dalej) break; }
    }
  }
  // ——— puste stany i błąd ekranu (na końcu: psują stan tej kopii kariery) ———
  if (chce("pusty") || chce("blad")) {
    await zamknijOkna(); await wsteczBelki(); await klik("Klub");
    await p.evaluate(() => { const d = window.__dz; const s = d?.stan(); if (s) { s.wiadomosci = []; d.odswiez(); } }).catch(() => {});
    await czekaj(1200); const t = p.getByText(/^Skrzynka pusta$/).first(); if (await t.count().catch(() => 0)) { await t.evaluate((e) => e.scrollIntoView({ block: "center" })).catch(() => {}); await zrzut("pusty_wiadomosci"); }
    // błąd renderu ekranu → lokalna granica błędu (stabilnosc/GranicaBledu)
    await klik("Skład"); await p.evaluate(() => { const d = window.__dz; const s = d?.stan(); if (s) { s.zawodnicy = null; d.odswiez(); } }).catch(() => {});
    await czekaj(2000); await zrzut("blad_ekranu");
  }
  if (bledy.length) console.log(prof, "błędy:", bledy.slice(0, 3).join(" | "));
  await ctx.close();
}
await b.close(); serwer.kill();
fs.writeFileSync(path.join(WY, "pomiar.json"), JSON.stringify(wyniki, null, 1));
const linie = [];
for (const [prof, w] of Object.entries(wyniki)) {
  const sum = { kontrast: 0, uciete: 0, male: 0, emoji: 0, wBok: 0, strona: 0 };
  for (const e of w.ekrany) { if (e.blad) continue; sum.kontrast += e.kontrast.length; sum.uciete += e.uciete.length; sum.male += e.male.length; sum.emoji += e.emoji.length; sum.wBok += e.wBok.length; sum.strona += e.stronaWBok ? 1 : 0; }
  linie.push(`== ${prof}: ${w.ekrany.length} ekranów · kontrast ${sum.kontrast} · ucięte ${sum.uciete} · małe cele ${sum.male} · emoji w sterowaniu ${sum.emoji} · tekst poza ekranem ${sum.wBok} · strona w bok ${sum.strona} · błędy strony ${w.bledy.length}`);
  for (const e of [...w.ekrany].sort((a, b) => ((b.male?.length ?? 0) + (b.emoji?.length ?? 0) + (b.kontrast?.length ?? 0)) - ((a.male?.length ?? 0) + (a.emoji?.length ?? 0) + (a.kontrast?.length ?? 0)))) {
    if (e.blad) { linie.push(`  ${e.n}: błąd pomiaru ${e.blad}`); continue; }
    const r = []; if (e.kontrast.length) r.push(`kontrast: ${e.kontrast.slice(0, 5).join(" | ")}`); if (e.uciete.length) r.push(`ucięte: ${e.uciete.slice(0, 4).join(" | ")}`);
    if (e.male.length) r.push(`małe: ${e.male.slice(0, 8).join(" | ")}`); if (e.emoji.length) r.push(`emoji: ${e.emoji.slice(0, 8).join(" | ")}`); if (e.wBok.length) r.push(`w bok: ${e.wBok.slice(0, 4).join(" | ")}`); if (e.stronaWBok) r.push("STRONA PRZEWIJA SIĘ W BOK");
    if (r.length) linie.push(`  ${e.n}\n    ${r.join("\n    ")}`);
  }
}
fs.writeFileSync(path.join(WY, "pomiar.txt"), linie.join("\n") + "\n");
console.log(linie.filter((l) => l.startsWith("==")).join("\n"));
console.log(`Pomiar: ${path.join(WY, "pomiar.txt")}`);
