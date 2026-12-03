// Raport HTML recenzji: podsumowanie, top-20 poprawek, pełna lista poprawek (filtr po wykonawcy) i karty ekranów
// z miniaturami (oba rozmiary), oceną 1–10, kryteriami, zmianą względem poprzedniego przebiegu i FPS.
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const kolor = (o) => o >= 8 ? "#3fb950" : o >= 6.5 ? "#d29922" : o >= 5 ? "#f0883e" : "#f85149";
const PRIO = { 1: "krytyczny", 2: "ważny", 3: "drobny" };
const KRYT = [["czytelnosc", "czytelność"], ["spojnosc", "spójność stylu"], ["grafika", "jakość grafiki"], ["realizm", "realizm"], ["bledy", "brak błędów"], ["plynnosc", "płynność"]];

export function raportHtml(w, { zrzutyRel }) {
  const P = w.podsumowanie;
  const wyk = [...new Set(w.poprawki.map((p) => p.wykonawca))].sort();
  const wierszPoprawki = (p) => `<tr data-wyk="${esc(p.wykonawca)}" class="p${p.priorytet}">
    <td>${p.nr}</td><td><span class="prio p${p.priorytet}">P${p.priorytet} ${PRIO[p.priorytet]}</span></td>
    <td>${p.ekrany.slice(0, 4).map((e) => `<a href="#${esc(e)}">${esc(e)}</a>`).join("<br>")}${p.ekrany.length > 4 ? `<br><i>+${p.ekrany.length - 4}</i>` : ""}</td>
    <td>${esc(p.problem)}${p.propozycja ? `<div class="prop">→ ${esc(p.propozycja)}</div>` : ""}<div class="zr">${esc(p.zrodlo)}${p.wystapienia > 1 ? ` · ${p.wystapienia}×` : ""}</div></td>
    <td><code>${p.pliki.map(esc).join("<br>")}</code></td><td>${esc(p.wykonawca)}</td></tr>`;
  const tabela = (lista) => `<table><tr><th>#</th><th>priorytet</th><th>ekran</th><th>problem</th><th>plik</th><th>kto</th></tr>${lista.map(wierszPoprawki).join("")}</table>`;
  const karta = (e) => {
    const zm = e.zmiana == null ? "" : e.zmiana > 0 ? `<span class="up">▲ ${e.zmiana}</span>` : e.zmiana < 0 ? `<span class="down">▼ ${-e.zmiana}</span>` : `<span class="eq">= </span>`;
    const kr = e.kryteria ? `<div class="kryt">${KRYT.filter(([k]) => e.kryteria[k] != null).map(([k, n]) => `<div><span>${n}</span><b style="width:${e.kryteria[k] * 10}%;background:${kolor(e.kryteria[k])}"></b><em>${e.kryteria[k]}</em></div>`).join("")}</div>` : "";
    const zrz = e.zrzuty.map((z) => `<a href="${esc(zrzutyRel + "/" + z.plik)}" target="_blank" title="${esc(z.opis)}"><img loading="lazy" src="${esc(z.miniatura)}"><small>${esc(z.rozmiar)}${z.fps != null ? ` · ${z.fps} kl./s` : ""}${z.usterki.length ? ` · ⚠${z.usterki.length}` : ""}${z.roznica?.procent > 0.5 ? ` · Δ${z.roznica.procent}%` : ""}</small></a>`).join("");
    const auto = [...new Set(e.zrzuty.flatMap((z) => z.ocenaAuto?.powody ?? []))];
    return `<section class="ekran" id="${esc(e.klucz)}" data-wyk="${esc(e.wykonawca)}">
      <header><div class="ocena" style="background:${kolor(e.ocena)}">${e.ocena}</div><div><h3>${esc(e.nazwaEkranu)} <code>${esc(e.klucz)}</code> ${zm}</h3>
      <div class="meta">${esc(e.opis)} · ocena: ${esc(e.zrodloOceny)} · auto ${e.ocenaAuto}${e.poprzednia ? ` · poprzednio ${e.poprzednia.ocena}` : ""}${e.fps != null ? ` · FPS ${e.fps}${e.poprzednia?.fps ? ` (było ${e.poprzednia.fps})` : ""}` : ""}${e.nieaktualna ? ` · <b class="down">obraz zmienił się od oceny wzrokowej (${e.zmianaObrazu} b)</b>` : ""}</div>
      <div class="meta"><code>${e.pliki.map(esc).join(", ")}</code> → ${esc(e.wykonawca)}</div></div></header>
      ${kr}${e.uwagi ? `<p class="uwagi">${esc(e.uwagi)}</p>` : ""}${auto.length ? `<p class="auto">automat: ${esc(auto.join("; "))}</p>` : ""}
      <div class="zrzuty">${zrz}</div></section>`;
  };
  const ekrany = [...w.ekrany].sort((a, b) => a.ocena - b.ocena);
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Recenzja AAA — Dziewiątka ${esc(w.start)}</title><style>
body{font:14px/1.45 system-ui,sans-serif;background:#0d1117;color:#e6edf3;margin:0;padding:18px 22px}
h1{margin:0 0 4px}h2{margin:26px 0 10px;border-bottom:1px solid #30363d;padding-bottom:4px}a{color:#58a6ff}
.sum{display:flex;gap:12px;flex-wrap:wrap;margin:12px 0}.sum div{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:10px 14px}.sum b{font-size:22px;display:block}
table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #21262d;padding:6px 8px;vertical-align:top;text-align:left}th{color:#8b949e;font-weight:600}
code{font-size:11.5px;color:#a5d6ff}.prio{border-radius:6px;padding:1px 6px;font-size:12px;white-space:nowrap}.prio.p1{background:#da3633}.prio.p2{background:#9e6a03}.prio.p3{background:#30363d}
.prop{color:#7ee787;font-size:12.5px}.zr{color:#8b949e;font-size:11.5px}
.ekran{background:#161b22;border:1px solid #30363d;border-radius:12px;padding:12px 14px;margin:12px 0}
.ekran header{display:flex;gap:12px;align-items:flex-start}.ocena{min-width:46px;height:46px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:19px;color:#0d1117}
h3{margin:0;font-size:16px}.meta{color:#8b949e;font-size:12.5px}.uwagi{margin:8px 0;white-space:pre-wrap}.auto{color:#8b949e;font-size:12px;margin:4px 0}
.kryt{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 16px;margin:8px 0}.kryt div{display:flex;align-items:center;gap:6px;font-size:12px}.kryt span{width:96px;color:#8b949e}.kryt b{height:7px;border-radius:4px;display:inline-block}.kryt em{font-style:normal}
.zrzuty{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.zrzuty a{display:flex;flex-direction:column;text-decoration:none;color:#8b949e;font-size:11px}.zrzuty img{width:150px;border-radius:6px;border:1px solid #30363d}
.up{color:#3fb950}.down{color:#f85149}.eq{color:#8b949e}select{background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px}
</style></head><body>
<h1>Recenzja AAA — Dziewiątka</h1><div class="meta">przebieg ${esc(w.start)} · ${esc(w.url)} · ${w.czas} s${w.poprzedni ? ` · porównanie z <code>${esc(w.poprzedni)}</code>` : ""}</div>
<div class="sum"><div><b style="color:${kolor(P.srednia)}">${P.srednia}</b>średnia ocena${P.poprzedniaSrednia != null ? ` (było ${P.poprzedniaSrednia})` : ""}</div>
<div><b>${P.ekranow}</b>ekranów / ${P.zrzutow} zrzutów</div><div><b>${P.ocenWzrokowych}</b>ocen wzrokowych</div><div><b>${P.poprawek}</b>poprawek</div><div><b>${P.fpsSredni3D}</b>kl./s 3D (SwiftShader)</div></div>
<h2>Top-20 poprawek</h2>${tabela(w.top20)}
<h2>Wszystkie poprawki <select id="fw"><option value="">wszyscy wykonawcy</option>${wyk.map((x) => `<option>${esc(x)}</option>`).join("")}</select></h2>
<div id="wsz">${tabela(w.poprawki)}</div>
<h2>Ekrany (od najsłabszych)</h2>${ekrany.map(karta).join("")}
${w.nawigacja.length ? `<h2>Problemy nawigacji</h2><ul>${w.nawigacja.map((n) => `<li>[${esc(n.rozmiar)}] ${esc(n.krok)}: ${esc(n.blad)}</li>`).join("")}</ul>` : ""}
<script>document.getElementById("fw").onchange=(e)=>{const v=e.target.value;document.querySelectorAll("#wsz tr[data-wyk]").forEach(t=>t.style.display=!v||t.dataset.wyk===v?"":"none")}</script>
</body></html>`;
}
