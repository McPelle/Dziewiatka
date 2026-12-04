// Zrzuty danych silnika (bez budowania aplikacji): boisko z blokami obu drużyn (linia obrony, linia pressingu), linią
// spalonego z pozycji i sekwencją akcji z fizyką zagrań (rodzaj, prędkość, podkręcenie) — tak, jak dostaje je scena 3D.
// Użycie: npx tsx scripts/silnik-symulacja/zrzuty.ts <katalog>   (HTML → PNG przez Playwright/chromium)
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { nowaGra } from "../../src/engine/swiat";
import { krokMinuty, rozpocznijMeczNaZywo, type MeczLive, type PunktAkcji } from "../../src/engine/meczNaZywo";
import { NAZWA_BLOKU } from "../../src/engine/silnikSymulacja";

const WY = process.argv[2] ?? "/tmp/silnik_tryby"; mkdirSync(WY, { recursive: true });
const s = nowaGra("Zrzuty"); s.mojKlub = s.ligi[s.ligi.length - 1].kluby[0];
const W = 840, H = 544, X = (x: number) => 20 + x / 100 * (W - 40), Y = (y: number) => 20 + y / 100 * (H - 40);

function boisko(m: MeczLive, sek: PunktAkcji[], tytul: string): string {
  const nd = s.kluby[m.dom.klubId].nazwa, ng = s.kluby[m.gosc.klubId].nazwa;
  const b = m.blok; let el = "";
  if (b) {
    // dom broni bramki x=0, gość x=100
    const ld = b.dom.linia / 105 * 100, pd = b.dom.pressing / 105 * 100, lg = 100 - b.gosc.linia / 105 * 100, pg = 100 - b.gosc.pressing / 105 * 100;
    el += `<rect x="${X(ld)}" y="${Y(50 - b.dom.szerokosc / 68 * 50)}" width="${X(pd) - X(ld)}" height="${Y(50 + b.dom.szerokosc / 68 * 50) - Y(50 - b.dom.szerokosc / 68 * 50)}" fill="rgba(220,40,40,0.18)" stroke="#e33" stroke-dasharray="6 4"/>`;
    el += `<rect x="${X(pg)}" y="${Y(50 - b.gosc.szerokosc / 68 * 50)}" width="${X(lg) - X(pg)}" height="${Y(50 + b.gosc.szerokosc / 68 * 50) - Y(50 - b.gosc.szerokosc / 68 * 50)}" fill="rgba(40,90,230,0.18)" stroke="#36f" stroke-dasharray="6 4"/>`;
  }
  sek.forEach((p, i) => {
    if (i) { const a = sek[i - 1]; const f = p.fiz; const c = f?.r === "s" ? "#ffd400" : f?.r === "g" ? "#fff" : "#9ef";
      const mx = (X(a.x) + X(p.x)) / 2 + (f?.k ?? 0) * 40, my = (Y(a.y) + Y(p.y)) / 2 - (f?.r === "g" ? 25 : 0);
      el += `<path d="M${X(a.x)},${Y(a.y)} Q${mx},${my} ${X(p.x)},${Y(p.y)}" stroke="${c}" stroke-width="2.5" fill="none" ${f?.r === "z" ? "" : 'stroke-dasharray="7 4"'}/>`;
      if (f) el += `<text x="${mx}" y="${my - 6}" fill="${c}" font-size="12" text-anchor="middle">${{ z: "po ziemi", g: "górą", s: "strzał", gl: "główka", w: "wyrzut" }[f.r]} ${f.v} m/s${f.k ? ` · podkręcenie ${f.k > 0 ? "+" : ""}${f.k}` : ""}</text>`; }
    el += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="6" fill="${p.zdarzenie ? "#ffd400" : "#fff"}"/>`;
    if (p.spal) { el += `<line x1="${X(p.spal.linia)}" y1="20" x2="${X(p.spal.linia)}" y2="${H - 20}" stroke="#29b6f6" stroke-width="3"/><line x1="${X(p.spal.nap)}" y1="20" x2="${X(p.spal.nap)}" y2="${H - 20}" stroke="${p.spal.cm > 0 ? "#ff3b3b" : "#43e97b"}" stroke-width="3"/>`;
      el += `<rect x="${X(p.spal.linia) - 90}" y="26" width="180" height="30" rx="6" fill="rgba(10,20,40,.9)"/><text x="${X(p.spal.linia)}" y="47" fill="${p.spal.cm > 0 ? "#ff6b6b" : "#6cf09c"}" font-size="18" font-weight="bold" text-anchor="middle">${p.spal.cm > 0 ? "SPALONY" : "W GRZE"} ${Math.abs(p.spal.cm)} cm${p.spal.gwizdek ? " · 🚩" : ""}</text>`; }
  });
  const kom = m.komentarz.slice(0, 6).map((c) => `<div>${c.min} ${c.tekst}</div>`).join("");
  return `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0d1726;color:#eee;font-family:sans-serif;width:${W}px">
<div style="padding:8px 14px;font-size:17px;font-weight:bold">${tytul}</div>
<div style="padding:0 14px 6px;font-size:13px">${nd} ${m.gd}:${m.gg} ${ng} · ${m.min}' · ${nd}: <b style="color:#f66">${b ? NAZWA_BLOKU[b.dom.rodzaj] : ""}</b> (linia ${b?.dom.linia} m) · ${ng}: <b style="color:#69f">${b ? NAZWA_BLOKU[b.gosc.rodzaj] : ""}</b> (linia ${b?.gosc.linia} m)</div>
<svg width="${W}" height="${H}"><rect x="0" y="0" width="${W}" height="${H}" fill="#2f7a35"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${20 + i * (W - 40) / 10}" y="20" width="${(W - 40) / 20}" height="${H - 40}" fill="rgba(255,255,255,0.04)"/>`).join("")}
<rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="#fff" stroke-width="2"/><line x1="${W / 2}" y1="20" x2="${W / 2}" y2="${H - 20}" stroke="#fff" stroke-width="2"/><circle cx="${W / 2}" cy="${H / 2}" r="${9.15 / 105 * (W - 40)}" fill="none" stroke="#fff" stroke-width="2"/>
<rect x="20" y="${Y(50 - 40.3 / 68 * 50)}" width="${16.5 / 105 * (W - 40)}" height="${40.3 / 68 * (H - 40)}" fill="none" stroke="#fff" stroke-width="2"/><rect x="${W - 20 - 16.5 / 105 * (W - 40)}" y="${Y(50 - 40.3 / 68 * 50)}" width="${16.5 / 105 * (W - 40)}" height="${40.3 / 68 * (H - 40)}" fill="none" stroke="#fff" stroke-width="2"/>
${el}</svg><div style="padding:8px 14px;font-size:13px;line-height:1.5">${kom}</div></body>`;
}

async function main() {
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: W, height: 760 } });
  const zrob = async (html: string, plik: string) => { writeFileSync(`${WY}/${plik}.html`, html); await pg.setContent(html); await pg.screenshot({ path: `${WY}/${plik}.png`, fullPage: true }); console.log(`${WY}/${plik}.png`); };
  for (const [poz, tag] of [[1, "ekstraklasa"], [4, "3liga"], [8, "bklasa"]] as const) {
    let spal = 0, strz = 0, blok = 0;
    for (const [d, g] of s.ligi[poz - 1].terminarz.flat()) {
      if (d === s.mojKlub || g === s.mojKlub) continue;
      const m = rozpocznijMeczNaZywo(s, d, g);
      while (!m.koniec) {
        krokMinuty(s, m); const sek = m.sekwencja;
        if (spal < 1 && sek.some((p) => p.spal && Math.abs(p.spal.cm) < 60) && m.min > 20) { spal++; await zrob(boisko(m, sek, `Spalony liczony z pozycji — ${tag}`), `spalony_${tag}`); }
        else if (strz < 1 && sek.some((p) => p.zdarzenie === "gol") && sek.length >= 4) { strz++; await zrob(boisko(m, sek, `Gol — tor piłki z fizyką zagrań (rodzaj, prędkość, podkręcenie) — ${tag}`), `gol_fizyka_${tag}`); }
        else if (blok < 1 && m.min >= 80 && m.gd !== m.gg && m.blok && m.blok.dom.rodzaj !== m.blok.gosc.rodzaj) { blok++; await zrob(boisko(m, sek, `Blok drużyn w końcówce (prowadzący cofa się, goniący naciska) — ${tag}`), `blok_${tag}`); }
      }
      if (spal && strz && blok) break;
    }
  }
  await br.close();
}
main();
