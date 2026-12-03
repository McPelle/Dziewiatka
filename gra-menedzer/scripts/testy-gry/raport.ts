// Raport przebiegu testów gry: JSON (pełne dane) + HTML (czytelne podsumowanie z ziarnami do odtworzenia).
import fs from "node:fs";
import path from "node:path";
import type { WynikKariery } from "./kariera";
import type { WynikPrzegladarki } from "./przegladarka";

export interface Przebieg {
  start: string; czasMs: number; opcje: Record<string, unknown>; ziarno: number;
  kariery: WynikKariery[];
  zawieszenia: { kod: string; opis: string; ostatniPuls?: unknown }[];
  przegladarka?: WynikPrzegladarki;
}

const esc = (t: unknown) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const komendaOdtworzenia = (kod: string, sezony: number) => `npx tsx scripts/testy-gry/uruchom.ts --scenariusz "${kod}" --sezony ${sezony}`;

export function zapiszRaport(p: Przebieg, katalog: string): { json: string; html: string } {
  fs.mkdirSync(katalog, { recursive: true });
  const stempel = p.start.replace(/[:.]/g, "-").slice(0, 19);
  const json = path.join(katalog, `raport-${stempel}.json`), html = path.join(katalog, `raport-${stempel}.html`);
  fs.writeFileSync(json, JSON.stringify(p, null, 1));
  fs.writeFileSync(html, budujHtml(p));
  fs.copyFileSync(json, path.join(katalog, "raport-ostatni.json"));
  fs.copyFileSync(html, path.join(katalog, "raport-ostatni.html"));
  return { json, html };
}

function budujHtml(p: Przebieg): string {
  const sezony = Number(p.opcje.sezony ?? 1);
  const bl = (w: WynikKariery) => w.problemy.filter((x) => x.waga === "blad").length;
  const os = (w: WynikKariery) => w.problemy.filter((x) => x.waga === "ostrzezenie").length;
  const wszBl = p.kariery.reduce((a, w) => a + bl(w), 0) + p.zawieszenia.length + (p.przegladarka?.bledy.length ?? 0);
  const wszOs = p.kariery.reduce((a, w) => a + os(w), 0);
  // problemy zgrupowane po rodzaju (inwariant / wyjątek) — z przykładami i ziarnami
  const grupy = new Map<string, { waga: string; wpisy: { kod: string; opis: string; gdzie: string; ile: number; stos?: string }[] }>();
  for (const w of p.kariery) for (const x of w.problemy) {
    const g = grupy.get(x.rodzaj) ?? { waga: x.waga, wpisy: [] }; if (x.waga === "blad") g.waga = "blad";
    g.wpisy.push({ kod: w.kod, opis: x.opis, gdzie: `sezon ${x.sezon}, kolejka ${x.kolejka}, dzień ${x.dzien} (licznik ${x.licznikDni})`, ile: x.ile, stos: x.stos });
    grupy.set(x.rodzaj, g);
  }
  const wiersze = p.kariery.map((w) => {
    const sc = w.scenariusz;
    return `<tr class="${bl(w) ? "zle" : os(w) ? "uwaga" : "ok"}"><td>${sc.nr + 1}</td><td>${esc(sc.woj)}</td><td>${esc(w.ligaStart)}</td><td>${esc(w.klub)}${sc.typ === "wlasny" ? " <i>(własny)</i>" : ""}</td><td>${esc(sc.tryb)}</td>
      <td>${w.sezonyRozegrane}/${sezony}${w.przerwana ? ` <b>⛔ ${esc(w.przerwana)}</b>` : ""}</td><td>${w.historia.map((h) => `${esc(h.liga.replace(/^(PKO BP |Betclic )/, ""))}: ${h.miejsce}.${h.wynik === "awans" ? "↑" : h.wynik === "spadek" ? "↓" : h.wynik === "mistrz" ? "🏆" : ""}`).join("<br>")}</td>
      <td>${bl(w)}</td><td>${os(w)}</td><td>${w.czasy.srDniaMs} / ${w.czasy.p95DniaMs} / ${w.czasy.maxDniaMs}</td><td>${w.czasy.nowySezonMs.join(", ")}</td><td>${w.rozmiaryKB.join(" → ")}</td><td>${Math.round(w.czasy.calosc / 1000)} s</td>
      <td><code>${esc(w.kod)}</code></td></tr>`;
  }).join("\n");
  const sekcjeProblemow = [...grupy.entries()].sort((a, b) => (a[1].waga === b[1].waga ? b[1].wpisy.length - a[1].wpisy.length : a[1].waga === "blad" ? -1 : 1)).map(([rodzaj, g]) => `
    <details ${g.waga === "blad" ? "open" : ""}><summary class="${g.waga}">${g.waga === "blad" ? "❌" : "⚠️"} <b>${esc(rodzaj)}</b> — ${g.wpisy.length} różnych zgłoszeń w ${new Set(g.wpisy.map((x) => x.kod)).size} karierach</summary>
    <table><tr><th>opis</th><th>×</th><th>kiedy</th><th>odtworzenie</th></tr>
    ${g.wpisy.slice(0, 60).map((x) => `<tr><td>${esc(x.opis)}${x.stos ? `<pre>${esc(x.stos)}</pre>` : ""}</td><td>${x.ile}</td><td>${esc(x.gdzie)}</td><td><code>${esc(komendaOdtworzenia(x.kod, sezony))}</code></td></tr>`).join("")}
    </table></details>`).join("\n");
  const pokrycie = new Map<string, number>();
  for (const w of p.kariery) for (const [k, v] of Object.entries(w.akcjeBota)) pokrycie.set(k, (pokrycie.get(k) ?? 0) + v);
  const konsola = [...new Set(p.kariery.flatMap((w) => w.konsola))];
  const pg = p.przegladarka;
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Testy gry — ${esc(p.start)}</title>
<style>body{font:14px system-ui,sans-serif;margin:20px;background:#0f1612;color:#e8efe9}h1,h2{color:#ffce47}table{border-collapse:collapse;width:100%;margin:6px 0 16px}td,th{border:1px solid #2c3d33;padding:4px 6px;vertical-align:top;text-align:left}
th{background:#1b2a21}tr.zle td{background:#3a1b1b}tr.uwaga td{background:#33301b}code,pre{font:12px ui-monospace,monospace;white-space:pre-wrap;color:#9fd8b5}summary{cursor:pointer;padding:6px 0;font-size:15px}summary.blad{color:#ff8a8a}summary.ostrzezenie{color:#ffd76a}
.kafle{display:flex;gap:12px;flex-wrap:wrap}.kafel{background:#1b2a21;border-radius:10px;padding:10px 16px;min-width:140px}.kafel b{font-size:24px;display:block}</style></head><body>
<h1>Dziewiątka — testy gry (headless)</h1>
<div class="kafle"><div class="kafel"><b>${p.kariery.length}</b>karier</div><div class="kafel"><b>${p.kariery.reduce((a, w) => a + w.sezonyRozegrane, 0)}</b>sezonów</div>
<div class="kafel"><b>${p.kariery.reduce((a, w) => a + w.dniRozegrane, 0)}</b>dni gry</div><div class="kafel"><b style="color:${wszBl ? "#ff8a8a" : "#7be0a0"}">${wszBl}</b>błędów</div>
<div class="kafel"><b style="color:#ffd76a">${wszOs}</b>ostrzeżeń</div><div class="kafel"><b>${p.zawieszenia.length}</b>zawieszeń</div><div class="kafel"><b>${Math.round(p.czasMs / 1000)} s</b>czas</div></div>
<p>Start: ${esc(p.start)} · ziarno bazowe <code>${p.ziarno}</code> · opcje <code>${esc(JSON.stringify(p.opcje))}</code><br>
Powtórzenie całego przebiegu: <code>npx tsx scripts/testy-gry/uruchom.ts --ziarno ${p.ziarno} --kariery ${p.kariery.length + p.zawieszenia.length} --sezony ${sezony}${p.opcje.szybko ? " --szybko" : ""}</code></p>
<h2>Kariery</h2>
<table><tr><th>#</th><th>województwo</th><th>liga startowa</th><th>klub</th><th>tryb</th><th>sezony</th><th>historia</th><th>błędy</th><th>ostrz.</th><th>dzień ms (śr/p95/max)</th><th>nowySezon ms</th><th>zapis KB</th><th>czas</th><th>scenariusz (--scenariusz)</th></tr>
${wiersze}</table>
${p.zawieszenia.length ? `<h2>Zawieszenia / awarie procesu</h2><table><tr><th>scenariusz</th><th>opis</th><th>ostatni puls</th></tr>${p.zawieszenia.map((z) => `<tr><td><code>${esc(z.kod)}</code><br><code>${esc(komendaOdtworzenia(z.kod, sezony))}</code></td><td>${esc(z.opis)}</td><td><code>${esc(JSON.stringify(z.ostatniPuls ?? null))}</code></td></tr>`).join("")}</table>` : ""}
<h2>Problemy</h2>${sekcjeProblemow || "<p>Brak — wszystkie inwarianty spełnione.</p>"}
${pg ? `<h2>Przeglądarka (Playwright)</h2><p>${esc(pg.url)} · ekranów: ${pg.ekrany.length} · błędów JS: ${pg.bledy.length}</p>
<table><tr><th>ekran</th><th>status</th><th>czas ms</th><th>uwagi</th></tr>${pg.ekrany.map((e) => `<tr class="${e.ok ? "ok" : "zle"}"><td>${esc(e.nazwa)}</td><td>${e.ok ? "OK" : "BŁĄD"}</td><td>${e.ms}</td><td>${esc(e.uwagi ?? "")}${e.zrzut ? ` · <a href="${esc(path.basename(e.zrzut))}" style="color:#9fd8b5">zrzut</a>` : ""}</td></tr>`).join("")}</table>
${pg.bledy.length ? `<table><tr><th>ekran</th><th>błąd JS</th></tr>${pg.bledy.map((b) => `<tr><td>${esc(b.ekran)}</td><td><pre>${esc(b.tekst)}</pre></td></tr>`).join("")}</table>` : ""}` : ""}
<h2>Pokrycie akcji bota</h2><p>${[...pokrycie.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `<code>${esc(k)}</code> ${v}`).join(" · ")}</p>
${konsola.length ? `<h2>Konsola silnika (warn/error)</h2><pre>${esc(konsola.slice(0, 80).join("\n"))}</pre>` : ""}
</body></html>`;
}
