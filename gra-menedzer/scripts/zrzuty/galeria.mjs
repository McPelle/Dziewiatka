// Analiza pikseli (jednolite ekrany, pusta scena 3D), porównanie z poprzednim przebiegiem i galeria HTML.
// Piksele liczy Chromium (canvas) — bez dodatkowych pakietów do PNG.
import fs from "node:fs";
import path from "node:path";

const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dataUri = (p) => "data:image/png;base64," + fs.readFileSync(p).toString("base64");

// ———— w stronie: statystyki jednego zrzutu i różnica dwóch
const ANALIZA = async ({ a, b, rect }) => {
  const wczytaj = (src) => new Promise((ok, zle) => { const i = new Image(); i.onload = () => ok(i); i.onerror = zle; i.src = src; });
  const ia = await wczytaj(a);
  const W = ia.naturalWidth, H = ia.naturalHeight;
  const ca = document.createElement("canvas"); ca.width = W; ca.height = H; const xa = ca.getContext("2d", { willReadFrequently: true }); xa.drawImage(ia, 0, 0);
  const da = xa.getImageData(0, 0, W, H).data;
  // jednolitość: histogram skwantowanych kolorów (co 4. piksel)
  const jedn = (x0, y0, x1, y1) => {
    const h = new Map(); let n = 0;
    for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) { const i = (y * W + x) * 4; const k = (da[i] >> 4) << 8 | (da[i + 1] >> 4) << 4 | (da[i + 2] >> 4); h.set(k, (h.get(k) || 0) + 1); n++; }
    let mx = 0; for (const v of h.values()) mx = Math.max(mx, v);
    return { dominujacy: n ? mx / n : 1, kolorow: h.size };
  };
  const caly = jedn(0, 0, W, H);
  let scena = null;
  if (rect) { const s = W / rect.szer; const x0 = Math.max(0, Math.round(rect.x * s)), y0 = Math.max(0, Math.round(rect.y * s)); const x1 = Math.min(W, Math.round((rect.x + rect.w) * s)), y1 = Math.min(H, Math.round((rect.y + rect.h) * s)); if (x1 - x0 > 20 && y1 - y0 > 20) scena = jedn(x0, y0, x1, y1); }
  let roznica = null, diff = null;
  if (b) {
    const ib = await wczytaj(b);
    if (ib.naturalWidth !== W || ib.naturalHeight !== H) roznica = { procent: 100, rozmiar: `${ib.naturalWidth}×${ib.naturalHeight} → ${W}×${H}` };
    else {
      const cb = document.createElement("canvas"); cb.width = W; cb.height = H; const xb = cb.getContext("2d", { willReadFrequently: true }); xb.drawImage(ib, 0, 0);
      const db = xb.getImageData(0, 0, W, H).data;
      const out = xa.createImageData(W, H); const o = out.data; let zm = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        const g = (da[i] * 0.3 + da[i + 1] * 0.59 + da[i + 2] * 0.11) * 0.35;
        if (d > 24) { zm++; o[i] = 255; o[i + 1] = 40; o[i + 2] = 60; } else { o[i] = o[i + 1] = o[i + 2] = g; }
        o[i + 3] = 255;
      }
      roznica = { procent: +((zm / (W * H)) * 100).toFixed(2) };
      if (zm > 0) { xa.putImageData(out, 0, 0); diff = ca.toDataURL("image/png"); }
    }
  }
  return { caly, scena, roznica, diff };
};

/** Uzupełnia rekordy o analizę pikseli i różnice z katalogiem porównania; zapisuje obrazy różnic. */
export async function analizuj(przegladarka, wy, rekordy, porownaj) {
  const p = await przegladarka.newPage();
  for (const r of rekordy) {
    const plik = path.join(wy, r.plik); if (!fs.existsSync(plik)) continue;
    const stary = porownaj ? path.join(porownaj, r.plik) : null;
    let w;
    try { w = await p.evaluate(ANALIZA, { a: dataUri(plik), b: stary && fs.existsSync(stary) ? dataUri(stary) : null, rect: r.scena3d ? { ...r.scena3d, szer: r.szer } : null }); }
    catch (e) { r.usterki.push({ typ: "analiza", opis: "nie udało się przeanalizować zrzutu: " + e.message }); continue; }
    if (w.caly.dominujacy > 0.93) r.usterki.push({ typ: "jednolity", opis: `ekran prawie jednolity (${Math.round(w.caly.dominujacy * 100)}% jednego koloru) — pusty/niezaładowany?` });
    if (w.scena && (w.scena.dominujacy > 0.85 || w.scena.kolorow < 12)) r.usterki.push({ typ: "pusta_scena", opis: `scena 3D wygląda na pustą (${Math.round(w.scena.dominujacy * 100)}% jednego koloru, ${w.scena.kolorow} kolorów)` });
    r.piksele = { dominujacy: +w.caly.dominujacy.toFixed(3), kolorow: w.caly.kolorow };
    if (porownaj) {
      if (!stary || !fs.existsSync(stary)) r.roznica = { nowy: true };
      else {
        r.roznica = w.roznica;
        if (w.diff) { const dp = r.plik.replace(/\.png$/, ".diff.png"); fs.writeFileSync(path.join(wy, dp), Buffer.from(w.diff.split(",")[1], "base64")); r.roznica.plik = dp; }
      }
    }
  }
  await p.close();
  if (porownaj) {
    const teraz = new Set(rekordy.map((r) => r.plik));
    const stare = fs.existsSync(path.join(porownaj, "raport.json")) ? JSON.parse(fs.readFileSync(path.join(porownaj, "raport.json"), "utf8")).zrzuty ?? [] : [];
    return stare.filter((r) => !teraz.has(r.plik)).map((r) => r.plik);
  }
  return [];
}

/** Galeria HTML: siatka zrzutów z usterkami, filtrami i podglądem różnic. */
export function galeria(wy, raport) {
  const { zrzuty, zniknely = [], porownaj, start, czas, html, nawigacja = [] } = raport;
  const typy = {};
  for (const r of zrzuty) for (const u of r.usterki) typy[u.typ] = (typy[u.typ] || 0) + 1;
  const grupy = [...new Set(zrzuty.map((r) => r.rozmiar))];
  const karta = (r) => {
    const roz = r.roznica ? (r.roznica.nowy ? `<span class="rz nowy">nowy</span>` : `<span class="rz ${r.roznica.procent > 1 ? "duza" : r.roznica.procent > 0 ? "mala" : "zero"}">Δ ${r.roznica.procent}%</span>`) : "";
    const ust = r.usterki.map((u) => `<li class="u-${u.typ}"><b>${esc(u.typ)}</b> ${esc(u.opis)}${u.tekst ? ` — <i>${esc(u.tekst)}</i>` : ""}</li>`).join("");
    const kons = (r.konsola ?? []).map((t) => `<li class="u-konsola"><b>konsola</b> ${esc(t)}</li>`).join("");
    return `<figure data-typy="${esc([...new Set(r.usterki.map((u) => u.typ)), ...(r.konsola?.length ? ["konsola"] : [])].join(" "))}" data-roz="${r.roznica && !r.roznica.nowy ? r.roznica.procent : -1}">
<a href="${esc(r.plik)}" target="_blank"><img loading="lazy" src="${esc(r.plik)}"></a>
${r.roznica?.plik ? `<a class="diff" href="${esc(r.roznica.plik)}" target="_blank">różnica ›</a>` : ""}
<figcaption><b>${esc(r.nazwa)}</b> ${roz}<br><small>${esc(r.opis ?? "")}</small><ul>${ust}${kons}</ul></figcaption></figure>`;
  };
  const s = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Dziewiątka — zrzuty kontrolne</title>
<style>body{background:#0b1220;color:#dfe7f2;font:14px system-ui,sans-serif;margin:16px}h1{margin:0 0 4px}h2{margin:26px 0 8px;border-bottom:1px solid #2a3a55}
.siatka{display:flex;flex-wrap:wrap;gap:14px}figure{margin:0;width:260px;background:#121c2e;border:1px solid #24344f;border-radius:10px;padding:8px}
figure img{width:100%;border-radius:6px;display:block}figcaption{margin-top:6px}ul{padding-left:16px;margin:4px 0;font-size:12px}
li{margin:2px 0}.u-konsola,.u-pusta_scena,.u-jednolity,.u-pusty_obraz{color:#ff8a8a}.u-obciety{color:#ffd27a}.u-nachodzace,.u-poza_ekranem,.u-poziomy_scroll{color:#ffb070}.u-biale_tlo,.u-kontrast{color:#c9a7ff}.u-nawigacja{color:#ff6b6b}
.rz{font-size:11px;padding:1px 6px;border-radius:8px}.zero{background:#1d3b2a}.mala{background:#4a3d14}.duza{background:#5a1f25}.nowy{background:#1f3d5a}
.diff{font-size:12px;color:#7fc4ff}.filtry button{background:#1b2a44;color:#dfe7f2;border:1px solid #33496d;border-radius:8px;margin:2px;padding:4px 9px;cursor:pointer}.filtry button.akt{background:#ffce47;color:#111}</style></head><body>
<h1>Dziewiątka — zrzuty do kontroli wizualnej</h1>
<div>${esc(start)} · ${zrzuty.length} zrzutów · ${Math.round(czas / 60)} min · kompilacja: ${esc(html)}${porownaj ? ` · porównanie z: ${esc(porownaj)}` : ""}</div>
<div class="filtry">Filtr: <button class="akt" data-f="">wszystkie</button>${Object.entries(typy).map(([t, n]) => `<button data-f="${esc(t)}">${esc(t)} (${n})</button>`).join("")}<button data-f="konsola">konsola (${zrzuty.filter((r) => r.konsola?.length).length})</button>${porownaj ? `<button data-f="__zmiana">zmienione &gt;0,5%</button>` : ""}</div>
${nawigacja.length ? `<details open><summary style="color:#ff6b6b">Problemy nawigacji: ${nawigacja.length}</summary><ul>${nawigacja.map((n) => `<li class="u-nawigacja">[${esc(n.rozmiar)}] ${esc(n.krok)}: ${esc(n.blad)}</li>`).join("")}</ul></details>` : ""}
${zniknely.length ? `<p style="color:#ff8a8a">Brak w tym przebiegu (były w poprzednim): ${zniknely.map(esc).join(", ")}</p>` : ""}
${grupy.map((g) => `<h2>${esc(g)}</h2><div class="siatka">${zrzuty.filter((r) => r.rozmiar === g).map(karta).join("\n")}</div>`).join("\n")}
<script>document.querySelectorAll(".filtry button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".filtry button").forEach(x=>x.classList.toggle("akt",x===b));const f=b.dataset.f;
document.querySelectorAll("figure").forEach(el=>{el.style.display=!f||(f==="__zmiana"?+el.dataset.roz>0.5:el.dataset.typy.split(" ").includes(f))?"":"none"})})</script></body></html>`;
  fs.writeFileSync(path.join(wy, "index.html"), s);
}
