#!/usr/bin/env node
// node narzedzia/przebieg.mjs --kat=folder [--hash=minuty=3&para=…] [--okno=932x430] [--limit=900] — cały mecz na prawdziwym ekranie gry, od przedmeczu do ekranu po meczu, ze zrzutem każdej planszy i scenki
// (kroki 1–44 z docs/PLAN_MECZ3D.md). Między zdarzeniami gra idzie szybko; gdy dzieje się coś nowego (gol, kartka, zmiana, róg, przerwa…), zwalnia i zapisuje kilka klatek. Na końcu lista: chwila, etap, napisy na ekranie.
import fs from "node:fs"; import path from "node:path"; import { otworz, UA } from "./przegladarka.mjs";
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, [w, h] = arg("okno", "932x430").split("x").map(Number), KAT = arg("kat", "/tmp/przebieg"), LIM = Number(arg("limit", "900")) * 1000, t0 = Date.now(); fs.rmSync(KAT, { recursive: true, force: true }); fs.mkdirSync(KAT, { recursive: true });
const g = await otworz({ ua: UA.iphone, hash: arg("hash", "minuty=3&para=Legia Warszawa|Jagiellonia Białystok"), okno: { width: w, height: h } }), p = g.p; let nr = 0; const lista = [];
const stan = () => p.evaluate(() => { const o = window.__boisko, m = o?.o?.m, G = o?.g, P = o?.przerwy, txt = [...document.querySelectorAll("div,span")].filter((e) => !e.children.length && e.offsetParent !== null && e.textContent.trim()).map((e) => e.textContent.trim()).filter((x, i, L) => L.indexOf(x) === i).slice(0, 60).join(" · "); return { jest: !!o, t: +(o?.t ?? 0).toFixed(1), min: m?.min ?? 0, wynik: m ? `${m.gd}:${m.gg}` : "", etap: !o ? "przed" : m.koniec ? "koniec" : G.faza, typ: G?.nast?.typ ?? G?.wzn?.typ ?? "", uj: P?.ujecia?.length ?? 0, zm: P?.zmiana ? 1 : 0, kartki: (m?.kartki?.length ?? 0), pol: m?.polowa ?? 0, txt }; }).catch(() => ({ etap: "?", txt: "" }));
const zrzut = async (co) => { const s = await stan(); await p.screenshot({ path: path.join(KAT, `${String(nr).padStart(3, "0")}.jpg`), type: "jpeg", quality: 80, timeout: 60000 }).catch(() => undefined); lista.push({ nr: nr++, s: Math.round((Date.now() - t0) / 1000), co, min: s.min, wynik: s.wynik, etap: `${s.etap}${s.typ ? "/" + s.typ : ""}`, txt: s.txt.slice(0, 260) }); };
const tempo = (k) => p.evaluate((k) => { window.__czasNaKlatke = k; }, k), klik = async (nazwy) => { for (const n of nazwy) { const l = p.getByText(n, { exact: false }); if (await l.count().catch(() => 0)) { await l.first().click({ timeout: 1500, force: true }).catch(() => undefined); return n; } } return ""; };
const kilka = async (co, ile, odst, k = 0.12) => { await tempo(k); for (let i = 0; i < ile; i++) { await zrzut(`${co} ${i + 1}/${ile}`); await p.waitForTimeout(odst); } await tempo(0.5); };
try {
  await tempo(0.12); await p.getByText("Zasymuluj przedmecz", { exact: false }).first().waitFor({ timeout: 90000 }); await zrzut("ekran przed meczem"); await klik(["Zasymuluj przedmecz"]); await p.waitForTimeout(1500); await zrzut("po przedmeczu");
  for (let i = 0; i < 120 && !(await p.evaluate(() => !!window.__boisko && !document.querySelector('[data-testid="kurtyna-meczu"]'))); i++) { const l = p.locator('[data-testid="start-meczu"]'); if (await l.count()) await l.first().click({ timeout: 1500, force: true }).catch(() => undefined); await p.waitForTimeout(1000); if (i % 5 === 1) await zrzut("wejście na stadion"); }
  { const ILE = Number(arg("przedmecz", "4")); await tempo(1); for (let i = 0; i < 90; i++) { const s = await stan(); if (s.jest && s.t > 0.3) break; if (i < ILE) await zrzut("przedmecz: tunel, szpaler, plansze"); else await p.mouse.click(w / 2, h / 2).catch(() => undefined); await p.waitForTimeout(i < ILE ? 2600 : 900); } } // po kilku kadrach „dotknij, aby pominąć”: całą ceremonię nagrywa osobny przebieg (--przedmecz=60)
  await kilka("pierwszy gwizdek", 3, 1200); const byly = {}; let ost = { gole: "0:0", kartki: 0, zm: 0, uj: 0, pol: 1 }, koniec = false;
  while (Date.now() - t0 < LIM && !koniec) {
    const s = await stan(); const nowe = (n, ile = 1) => (byly[n] = (byly[n] ?? 0) + 1) <= ile;
    if (s.etap === "koniec") { koniec = true; await kilka("koniec meczu", 7, 2600); break; }
    if (s.wynik !== ost.gole) { ost.gole = s.wynik; if (nowe("gol", 2)) await kilka("gol", 9, 2300); }
    else if (s.kartki > ost.kartki) { ost.kartki = s.kartki; if (nowe("kartka")) await kilka("kartka", 4, 1200); }
    else if (s.zm && !ost.zm) { if (nowe("zmiana")) await kilka("zmiana", 5, 1300); }
    else if (s.pol !== ost.pol || (s.min >= 45 && s.pol === 1 && s.etap === "koniec")) { ost.pol = s.pol; await kilka("druga połowa", 2, 1200); }
    else if (/PRZERWA|Wznów/.test(s.txt) && nowe("przerwa")) { await kilka("przerwa", 5, 2000); }
    else if (s.etap === "wznowienie" && s.typ && nowe(`sfg-${s.typ}`)) await kilka(`stały fragment: ${s.typ}`, 3, 900);
    else if (s.uj && !ost.uj && nowe("scenka", 6)) await kilka("scenka", 3, 1000);
    ost.zm = s.zm; ost.uj = s.uj; await klik(["Wznów grę", "Druga połowa"]); await p.waitForTimeout(250);
  }
  if (koniec) { await p.waitForTimeout(3000); await zrzut("po meczu"); await klik(["Analiza", "Dalej"]); await p.waitForTimeout(1500); await zrzut("po meczu: dalej"); }
} catch (e) { console.log("BŁĄD", String(e).slice(0, 200)); }
fs.writeFileSync(path.join(KAT, "lista.txt"), lista.map((q) => `${String(q.nr).padStart(3, "0")} · ${q.s} s · ${q.min}' ${q.wynik} · ${q.etap} · ${q.co} · ${q.txt}`).join("\n")); console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s · zrzutów ${nr} · błędy strony: ${g.bledy.length} ${g.bledy.slice(0, 2).join(" | ").slice(0, 300)}`); await g.zamknij();
