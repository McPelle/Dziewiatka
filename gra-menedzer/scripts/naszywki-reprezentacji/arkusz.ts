// Arkusz naszywek i logo reprezentacji (HTML → zrzuty Playwright w zrzuty.mjs): wszystkie rozgrywki katalogu (naszywka na kilku
// kolorach koszulek + szachownica przezroczystości) i przykładowe edycje przyszłe (logo z gospodarzami, rokiem i motywem).
// Użycie: npx tsx scripts/naszywki-reprezentacji/arkusz.ts <katalog_wyjścia>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { KATALOG, gospodarzeR, obrazEdycji, rokEdycji, type RozgrywkaR } from "../../src/engine/naszywkiReprezentacji";
import { CYKL } from "../../src/engine/gospodarzeTurniejow/turnieje";
import type { KluczT } from "../../src/engine/gospodarzeTurniejow/typy";

const OUT = process.argv[2] ?? (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/naszywki-reprezentacji";
mkdirSync(OUT, { recursive: true });
const TLA = ["#ffffff", "#c8102e", "#0b1d4f", "#111111", "#f2d000", "#0f7a3a"];
const SZACH = "background-image:repeating-conic-gradient(#9aa3ad 0% 25%,#dfe4e8 0% 50%);background-size:12px 12px";
const css = `body{margin:0;background:#070c14;color:#e8edf3;font:12px Arial,sans-serif}h2{font-size:15px;margin:14px 10px 6px}.s{display:flex;flex-wrap:wrap;gap:6px;padding:0 8px}
.k{width:182px;background:#121a28;border-radius:8px;padding:6px}.k b{display:block;font-size:11px;margin-bottom:4px;min-height:28px}.r{display:flex;gap:3px;flex-wrap:wrap}.r div{width:56px;height:62px;display:flex;align-items:center;justify-content:center;border-radius:4px}.r img{max-width:50px;max-height:56px}
.l{width:182px;background:#121a28;border-radius:8px;padding:6px;text-align:center}.l img{height:150px;max-width:170px}.l div{height:156px;display:flex;align-items:center;justify-content:center;border-radius:6px}`;
const rokDla = (r: RozgrywkaR, d: Date) => (r.cykl ? rokEdycji(r.cykl, d, r.typ === "eliminacje") : undefined);
function karta(r: RozgrywkaR, rok?: number) {
  const o = obrazEdycji({ klucz: r.klucz, rok, gosp: gospodarzeR(r, rok), kat: r.kat[0] })!;
  return `<div class="k"><b>${r.nazwa}${rok ? ` — ${rok}` : ""}</b><div class="r">${[...TLA.map((t) => `<div style="background:${t}"><img src="${o.uri}"></div>`), `<div style="${SZACH}"><img src="${o.uri}"></div>`].join("")}</div></div>`;
}
function logo(r: RozgrywkaR, rok: number, tlo = "#1a2333") {
  const g = gospodarzeR(r, rok), o = obrazEdycji({ klucz: r.klucz, rok, gosp: g, kat: r.kat[0] }, "logo")!;
  return `<div class="l"><div style="background:${tlo}"><img src="${o.uri}"></div><span>${r.etykieta} ${rok}${o.real ? " (prawdziwe)" : ""}<br>${g.join(", ") || "—"}</span></div>`;
}
const teraz = new Date(2026, 11, 8);
const wszystkie = `<h2>Wszystkie naszywki reprezentacji (${KATALOG.length}) — bieżące edycje, na koszulkach i na szachownicy (przezroczystość)</h2><div class="s">${KATALOG.map((r) => karta(r, rokDla(r, teraz))).join("")}</div>`;
writeFileSync(join(OUT, "arkusz_naszywek.html"), `<!doctype html><meta charset="utf-8"><style>${css}</style>${wszystkie}`);
// przyszłe edycje: kolejne lata każdego cyklu z gospodarzami
const przyszle: string[] = [];
for (const r of KATALOG.filter((x) => x.cykl && x.typ === "turniej")) {
  const def = CYKL[r.cykl as KluczT]; if (!def) continue; let n = 0;
  for (let y = 2027; y <= 2060 && n < 3; y++) if (def.rok(y) && (y === 2026 || y > 2030 ? true : n === 0)) { if (gospodarzeR(r, y).length) { przyszle.push(logo(r, y)); n++; } }
}
const ms = KATALOG.find((x) => x.klucz === "fifa:ms")!;
const msy = [2026, 2030, 2034, 2038, 2042, 2046, 2050, 2054, 2058].map((y) => logo(ms, y));
writeFileSync(join(OUT, "arkusz_logo_edycji.html"), `<!doctype html><meta charset="utf-8"><style>${css}</style><h2>Mistrzostwa Świata — edycje 2026 (prawdziwa) → 2058 (generowane: gospodarze, rok, barwy)</h2><div class="s">${msy.join("")}</div><h2>Przyszłe edycje turniejów — logo z gospodarzami</h2><div class="s">${przyszle.join("")}</div>`);
console.log(OUT, KATALOG.length, przyszle.length);
