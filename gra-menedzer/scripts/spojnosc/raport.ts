// Raport HTML weryfikatora spójności: podsumowanie, potem lista problemów per województwo (z filtrem wagi i rodzaju).
import type { Problem, Waga } from "./wspolne";

interface Wynik {
  data: string; filtr: string | null; napraw: boolean; swiatow: number; czasSwiatMs: number;
  kontrole: Record<string, string>; podsumowanie: Record<string, number>;
  wojewodztwa: { woj: string; nowe: boolean; problemy: Problem[] }[];
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const KOLOR: Record<Waga, string> = { "błąd": "#c0392b", "ostrzeżenie": "#b9770e", "info": "#5d6d7e" };

export function raportHtml(w: Wynik): string {
  const wagi: Waga[] = ["błąd", "ostrzeżenie", "info"];
  const kody = Object.keys(w.kontrole);
  const tabela = `<table class="sum"><tr><th>Województwo</th>${wagi.map((x) => `<th>${x}</th>`).join("")}${kody.map((k) => `<th title="${esc(w.kontrole[k])}" class="v">${esc(k)}</th>`).join("")}</tr>${w.wojewodztwa.map((v) => {
    const ile = (f: (p: Problem) => boolean) => v.problemy.filter(f).length;
    return `<tr><td><a href="#${encodeURIComponent(v.woj)}">${esc(v.woj)}</a>${v.nowe ? " <small>(generator)</small>" : ""}</td>${wagi.map((x) => `<td class="n" style="color:${KOLOR[x]}">${ile((p) => p.waga === x) || ""}</td>`).join("")}${kody.map((k) => { const n = ile((p) => p.kod === k && p.waga !== "info"); return `<td class="n">${n || ""}</td>`; }).join("")}</tr>`;
  }).join("")}</table>`;
  const sekcje = w.wojewodztwa.map((v) => `<section id="${encodeURIComponent(v.woj)}"><h2>${esc(v.woj)}${v.nowe ? ' <span class="gen">z generatora — tylko raport, poprawki w scripts/wojewodztwa</span>' : ""}</h2>
<ul>${v.problemy.map((p) => `<li data-waga="${p.waga}" data-kod="${p.kod}"><b style="color:${KOLOR[p.waga]}">${p.waga}</b> <code>${esc(p.kod)}</code> ${esc(p.opis)}${p.naprawa ? `<div class="napr">${p.naprawiono ? "✔ naprawiono" : "↻ do naprawy (--napraw)"}: ${esc(p.naprawa)}</div>` : ""}</li>`).join("")}</ul></section>`).join("\n");
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Spójność danych — Dziewiątka</title>
<style>body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#1c2833;max-width:1400px}h1{margin:0 0 4px}table.sum{border-collapse:collapse;font-size:12px;margin:12px 0}
th,td{border:1px solid #d5d8dc;padding:3px 6px}th.v{writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;font-weight:500}td.n{text-align:right}
li{margin:3px 0}code{background:#f2f3f4;padding:0 4px;border-radius:3px;font-size:12px}.napr{color:#1e8449;font-size:12px;margin-left:16px}.gen{font-size:13px;color:#7d3c98;font-weight:400}
#filtr{position:sticky;top:0;background:#fff;padding:6px 0;border-bottom:1px solid #eee}</style></head><body>
<h1>Spójność danych gry</h1><div>${esc(w.data)} · ${w.filtr ? `województwo: ${esc(w.filtr)} · ` : ""}światy nowaGra: ${w.swiatow} (${(w.czasSwiatMs / 1000).toFixed(0)} s)${w.napraw ? " · tryb --napraw" : ""} · ${wagi.map((x) => `<b style="color:${KOLOR[x]}">${x}: ${w.podsumowanie[x] ?? 0}</b>`).join(" · ")}</div>
<div id="filtr">Pokaż: ${wagi.map((x) => `<label><input type="checkbox" class="fw" value="${x}" ${x !== "info" ? "checked" : ""}> ${x}</label>`).join(" ")}
 · rodzaj: <select id="fk"><option value="">wszystkie</option>${kody.map((k) => `<option value="${k}">${esc(k)} — ${esc(w.kontrole[k])}</option>`).join("")}</select></div>
${tabela}
${sekcje}
<script>
function f(){const w=[...document.querySelectorAll('.fw:checked')].map(x=>x.value),k=document.getElementById('fk').value;
document.querySelectorAll('li[data-waga]').forEach(li=>{li.style.display=(w.includes(li.dataset.waga)&&(!k||li.dataset.kod===k))?'':'none'})}
document.querySelectorAll('.fw,#fk').forEach(e=>e.addEventListener('change',f));f();
</script></body></html>`;
}
