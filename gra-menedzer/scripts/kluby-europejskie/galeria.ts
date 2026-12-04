// WIZUALNY PODGLĄD wszystkich klubów pucharowych 2026/27 (232) na jednej stronie — narzędzie do oceny wzrokowej danych:
// oryginalny herb (data/herbyObce, plik PNG — na szachownicy, żeby było widać tło), nazwa i nazwa oficjalna, kraj, stadion
// (pojemność, adres, OSM), trener i sztab, komplety z pola i bramkarskie (sylwetki w prawdziwych barwach i wzorach),
// kompletność kadry (daty, wzrost, waga, numery, kariery) i lista braków. Filtrowanie: tylko z brakami (?braki).
//   npx tsx scripts/kluby-europejskie/galeria.ts [--wyjscie plik.html]   (+ zrzut: node … zrzuty-galerii w README)
import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { ALIASY_DANYCH, klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { KADRY } from "../../src/data/kluby-europejskie/kadry";
import { HISTORIA } from "../../src/data/kluby-europejskie/historia";
import { OTOCZENIE_EURO } from "../../src/data/kluby-europejskie/otoczenie";
import type { KompletEuro } from "../../src/data/kluby-europejskie/typy";

const G = path.resolve(__dirname, "../..");
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(arg("--wyjscie", path.join(process.env.TMPDIR ?? "/tmp", "galeria_klubow_euro.html")));
// klucz herbu → plik PNG (bez ładowania modułu z require — czytamy źródło data/herbyObce.ts)
const pliki = new Map<string, string>();
for (const m of readFileSync(path.join(G, "src/data/herbyObce.ts"), "utf8").matchAll(/"(obcy-[^"]+)": require\("\.\.\/\.\.\/(assets\/[^"]+)"\)/g)) pliki.set(m[1], path.join(G, m[2]));

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const proc = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
function koszulka(c: KompletEuro | undefined, podpis: string) {
  if (!c) return `<div class="kit brak"><svg viewBox="0 0 40 50"><path d="M8 4h24l8 8-6 6v28H6V18l-6-6z" fill="none" stroke="#bbb" stroke-dasharray="2"/></svg><span>${esc(podpis)}<br>brak</span></div>`;
  const k2 = c.kolor2 ?? c.spodenki, id = `w${Math.random().toString(36).slice(2, 8)}`;
  const wz: Record<string, string> = {
    pasy: `<pattern id="${id}" width="8" height="50" patternUnits="userSpaceOnUse"><rect width="4" height="50" fill="${k2}"/></pattern>`,
    pasyPoziome: `<pattern id="${id}" width="40" height="8" patternUnits="userSpaceOnUse"><rect width="40" height="4" fill="${k2}"/></pattern>`,
    kratka: `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${k2}"/><rect x="5" y="5" width="5" height="5" fill="${k2}"/></pattern>`,
  };
  const ksz = "M8 4h24l8 8-6 6v20H6V18l-6-6z";
  const nak = c.wzor && wz[c.wzor] ? `<path d="${ksz}" fill="url(#${id})"/>` : c.wzor === "polowki" ? `<path d="M20 4h12l8 8-6 6v20H20z" fill="${k2}"/>` : c.wzor === "szarfa" ? `<path d="M8 4l26 34h-8L6 12z" fill="${k2}"/>` : c.wzor === "rekawy" ? `<path d="M0 12l8-8v14zM40 12l-8-8v14z" fill="${k2}"/>` : "";
  return `<div class="kit"><svg viewBox="0 0 40 50"><defs>${wz[c.wzor ?? ""] ?? ""}</defs><path d="${ksz}" fill="${c.koszulka}" stroke="#0004"/>${nak}<rect x="8" y="38" width="24" height="7" fill="${c.spodenki}" stroke="#0004"/><rect x="9" y="45" width="6" height="5" fill="${c.getry}"/><rect x="25" y="45" width="6" height="5" fill="${c.getry}"/></svg><span>${esc(podpis)}</span></div>`;
}

const ids = new Set(Object.keys(SZCZEGOLY));
const kluby = klubyEuropejskie().filter((k) => ids.has(k.id) || ids.has(ALIASY_DANYCH[k.id] ?? ""));
const sumy = { herb: 0, osm: 0, adresSt: 0, sztab: 0, trzeci: 0, br: 0, sezon: 0 };
const karty = kluby.map((k) => {
  const id = ids.has(k.id) ? k.id : ALIASY_DANYCH[k.id]; const s = SZCZEGOLY[id]; const kad = KADRY[id] ?? [];
  const herb = k.herb && pliki.get(k.herb);
  const n = kad.length, dat = kad.filter((r) => r[2]).length, wz = kad.filter((r) => r[7]).length, wg = kad.filter((r) => r[8]).length, nr = kad.filter((r) => r[6]).length;
  const kar = kad.filter((r) => (HISTORIA[`${id}|${r[1]}|${r[2]}`]?.h.length ?? 0) > 0).length;
  const st = k.stroje; const osm = id in OTOCZENIE_EURO;
  const braki: string[] = [];
  if (!herb) braki.push("herb"); else sumy.herb++;
  if (!osm) braki.push("OSM stadionu"); else sumy.osm++;
  if (!s?.adresStadionu) braki.push("adres stadionu"); else sumy.adresSt++;
  if (!s?.sztab?.length) braki.push("sztab"); else sumy.sztab++;
  if (!st?.trzeci) braki.push("3. komplet"); else sumy.trzeci++;
  if (!st?.bramkarz?.length) braki.push("stroje BR"); else sumy.br++;
  if (st?.sezon === "2026/27") sumy.sezon++; else braki.push(`stroje sezonu ${st?.sezon ?? "?"}`);
  const etapy = (s?.udzial ?? []).map((u) => `${u.puchar} ${u.etap}`).join(", ");
  return `<div class="karta${braki.length ? " zbraki" : ""}" data-kraj="${k.kraj}">
  <div class="gora"><div class="herb">${herb ? `<img src="file://${esc(herb)}">` : "<b>brak herbu</b>"}</div>
  <div><h3>${esc(k.nazwa)}</h3><div class="m">${esc(k.kraj)} · ${esc(k.miasto)} · zał. ${esc(k.zalozony)} · ${esc(etapy)}</div>
  <div class="m">${esc(s?.nazwaOficjalna ?? s?.pelnaNazwa ?? "")}</div></div></div>
  <div class="m"><b>Stadion:</b> ${esc(k.stadion)} (${esc(k.pojemnosc?.toLocaleString("pl-PL"))}) ${osm ? "· OSM ✓" : "· <i>bez OSM</i>"}<br>${esc(s?.adresStadionu ?? "")}</div>
  <div class="m"><b>Trener:</b> ${esc([k.trener?.imie, k.trener?.nazwisko].join(" "))} ${k.trener?.kraj ? "(" + esc(k.trener.kraj) + ")" : ""} · <b>sztab</b> ${s?.sztab?.length ?? 0} · <b>prezes</b> ${esc([k.prezes?.imie, k.prezes?.nazwisko].join(" "))}</div>
  <div class="kity">${koszulka(st?.domowy, "dom")}${koszulka(st?.wyjazdowy, "wyj")}${koszulka(st?.trzeci, "3.")}${(st?.bramkarz ?? []).map((c, i) => koszulka(c, "BR" + (i + 1))).join("") || koszulka(undefined, "BR")}<span class="m">${esc(st?.sezon ?? "")}</span></div>
  <div class="m"><b>Kadra</b> ${n}: daty ${proc(dat, n)}% · wzrost ${proc(wz, n)}% · waga ${proc(wg, n)}% · numery ${proc(nr, n)}% · kariery ${proc(kar, n)}%</div>
  ${braki.length ? `<div class="braki">braki: ${braki.join(", ")}</div>` : `<div class="ok">komplet</div>`}</div>`;
});
const N = kluby.length;
writeFileSync(WY, `<!doctype html><meta charset="utf-8"><title>Kluby pucharowe 2026/27 — podgląd</title><style>
body{font:13px system-ui;background:#f3f4f6;margin:12px}h1{font-size:18px}.siatka{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:10px}
.karta{background:#fff;border-radius:10px;padding:10px;box-shadow:0 1px 3px #0002}.gora{display:flex;gap:10px;align-items:center}h3{margin:0;font-size:15px}
.herb{width:64px;height:64px;flex:none;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0/12px 12px;border-radius:6px}
.herb img{max-width:60px;max-height:60px}.m{color:#444;margin-top:4px}.kity{display:flex;gap:6px;align-items:flex-end;margin-top:6px}.kit{text-align:center;font-size:10px}.kit svg{width:34px;height:42px}
.braki{margin-top:6px;color:#b45309}.ok{margin-top:6px;color:#15803d}body.tylkobraki .karta:not(.zbraki){display:none}</style>
<h1>Kluby pucharowe 2026/27 — ${N} klubów</h1>
<p>herb ${sumy.herb}/${N} · OSM ${sumy.osm}/${N} · adres stadionu ${sumy.adresSt}/${N} · sztab ${sumy.sztab}/${N} · 3. komplet ${sumy.trzeci}/${N} · stroje BR ${sumy.br}/${N} · stroje 2026/27 ${sumy.sezon}/${N}
 · <label><input type="checkbox" onchange="document.body.classList.toggle('tylkobraki',this.checked)"> tylko z brakami</label></p>
<div class="siatka">${karty.join("\n")}</div>`);
console.log(`galeria: ${WY}`);
console.log(`herb ${sumy.herb}/${N} · OSM ${sumy.osm}/${N} · adres stadionu ${sumy.adresSt}/${N} · sztab ${sumy.sztab}/${N} · 3. komplet ${sumy.trzeci}/${N} · stroje BR ${sumy.br}/${N} · stroje 2026/27 ${sumy.sezon}/${N}`);
