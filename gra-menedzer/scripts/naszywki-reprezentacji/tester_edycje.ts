// Tester przyszłych edycji turniejów (#1162 E): gospodarze z generatora (ziarno kariery) → logo, naszywka na rękaw, maskotki,
// hasło, obrońca tytułu. Użycie:
//   npx tsx scripts/naszywki-reprezentacji/tester_edycje.ts                       # 12 karier × lata 2027–2070, wszystkie cykle
//   npx tsx scripts/naszywki-reprezentacji/tester_edycje.ts --ziaren 40 --probka   # więcej karier + wypis przykładów
//   npx tsx scripts/naszywki-reprezentacji/tester_edycje.ts --ziaren 3 --do 2210  # długi horyzont (kariera bez końca)
//   npx tsx scripts/naszywki-reprezentacji/tester_edycje.ts --arkusz <katalog>     # arkusz HTML (logo, rękaw, maskotki) do zrzutów
// Sprawdza: determinizm (ta sama edycja → ten sam SVG bajt w bajt, ta sama maskotka i hasło), unikalność logo i naszywek w cyklu,
// imiona maskotek (unikalne w cyklu, bez prawdziwych maskotek i niepożądanych cząstek), hasła (bez prawdziwych haseł, różne od
// poprzedniej edycji), prawdziwe edycje bez generowanej tożsamości, rękaw tylko dla turnieju finałowego, Puchar Arabski (Katar
// 2025–2033, potem członkowie UAFA), obrońca tytułu z archiwum, poprawność SVG (domknięte znaczniki, bez NaN/undefined).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { maMaskotke, KATALOG, obrazEdycji, pelnaEdycjaCyklu, HASLA_PRAWDZIWE, type PelnaEdycja } from "../../src/engine/naszywkiReprezentacji";
import { CYKL, UAFA } from "../../src/engine/gospodarzeTurniejow/turnieje";
import { decyzja, nowyCtx } from "../../src/engine/gospodarzeTurniejow/generator";
import type { KluczT } from "../../src/engine/gospodarzeTurniejow/typy";
import { nazwaKraju } from "../../src/engine/generatorSwiataReprezentacji/kraje";

const argv = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const ZIAREN = Number(opt("ziaren", "12")), OD = 2027, DO = Number(opt("do", "2070"));
const bledy: string[] = []; const uwagi: string[] = [];
const ok = (w: boolean, t: string) => { if (!w && bledy.length < 300) bledy.push(t); return w; };
const CYKLE_K = [...new Set(KATALOG.filter((r) => r.cykl && (r.typ === "turniej" || r.typ === "finaly")).map((r) => r.cykl!))].filter((k) => CYKL[k as KluczT]);
const svgOk = (s: string) => s.startsWith("<svg") && s.endsWith("</svg>") && !/NaN|undefined|Infinity/.test(s) && (s.match(/<text\b/g) ?? []).length === (s.match(/<\/text>/g) ?? []).length;
let nEdycji = 0, nGen = 0, kolizjeNaszywek = 0;
const probka: string[] = [];

for (let zi = 0; zi < ZIAREN; zi++) {
  const ctx = nowyCtx(`tester-e15-${zi}`);
  for (const k of CYKLE_K) {
    const imiona = new Map<string, number>(); const logo = new Map<string, number>(); const nasz = new Map<string, number>();
    let poprzHaslo = ""; const hasla = new Map<string, number>();
    for (let rok = OD; rok <= DO; rok++) {
      const d = decyzja(ctx, k as KluczT, rok); if (!d || !d.kraje.length) continue;
      const p = pelnaEdycjaCyklu(undefined, k, rok, d.kraje) as PelnaEdycja; if (!ok(!!p, `${k} ${rok}: brak edycji`)) continue;
      nEdycji++;
      const p2 = pelnaEdycjaCyklu(undefined, k, rok, [...d.kraje])!;
      ok(p.logo?.svg === p2.logo?.svg && p.naszywka?.svg === p2.naszywka?.svg && p.toz.haslo.en === p2.toz.haslo.en && p.maskotki.map((m) => m.imie).join() === p2.maskotki.map((m) => m.imie).join(), `${k} ${rok}: niedeterministyczne`);
      ok(!!p.logo && svgOk(p.logo.svg), `${k} ${rok}: zły SVG logo`);
      ok(!!p.naszywka && svgOk(p.naszywka.svg), `${k} ${rok}: zły SVG naszywki`);
      for (const m of p.maskotki) ok(svgOk(m.obraz.svg), `${k} ${rok}: zły SVG maskotki ${m.imie}`);
      if (!p.generowana) continue;
      nGen++;
      ok(p.maskotki.length === (!maMaskotke(p.wpis, rok) ? 0 : p.maskotki[0]?.prawdziwa ? p.maskotki.length : d.kraje.length === 2 ? 2 : 1), `${k} ${rok}: liczba maskotek ${p.maskotki.length} przy ${d.kraje.length} gospodarzach`);
      for (const m of p.maskotki) {
        ok(/^[A-ZŁŻ][a-ząćęłńóśźżãí]{3,13}$/.test(m.imie), `${k} ${rok}: imię maskotki „${m.imie}”`);
        const kol = imiona.get(m.imie); ok(kol == null || p.wpis.org === "CONCACAF", `${k}: maskotka ${m.imie} powtórzona (${kol} i ${rok})`); imiona.set(m.imie, rok);
      }
      ok(!HASLA_PRAWDZIWE.some((h) => p.toz.haslo.en.toLowerCase().split(". ")[0] === h.toLowerCase()), `${k} ${rok}: prawdziwe hasło ${p.toz.haslo.en}`);
      ok(p.toz.haslo.en !== poprzHaslo, `${k} ${rok}: hasło jak w poprzedniej edycji (${poprzHaslo})`); poprzHaslo = p.toz.haslo.en;
      const hs = hasla.get(p.toz.haslo.en); ok(hs == null, `${k}: hasło ${rok} „${p.toz.haslo.en}” jak w ${hs}`); hasla.set(p.toz.haslo.en, rok);
      const lg = logo.get(p.logo!.svg); ok(lg == null, `${k}: logo ${rok} identyczne z ${lg}`); logo.set(p.logo!.svg, rok);
      const ns = nasz.get(p.naszywka!.svg); if (ns != null) { kolizjeNaszywek++; ok(false, `${k}: naszywka ${rok} identyczna z ${ns}`); } nasz.set(p.naszywka!.svg, rok);
      if (zi === 0 && probka.filter((x) => x.startsWith(`${k} `)).length < 2)
        probka.push(`${k} ${rok}: ${d.kraje.map(nazwaKraju).join(", ")} · „${p.toz.haslo.en}” (${p.toz.haslo.pl}) · ${p.maskotki.map((m) => `${m.imie} (${m.gatunek})`).join(" i ")} · wzór ${p.toz.wzor}/${p.toz.wariant}`);
    }
  }
}
// prawdziwa edycja MŚ 2026 — bez generowanej tożsamości
{ const p = pelnaEdycjaCyklu(undefined, "ms", 2026, ["USA", "CAN", "MEX"])!; ok(!p.generowana, "MŚ 2026 oznaczone jako generowane"); }
// rękaw: eliminacje bez tożsamości gospodarza (odznaka eliminacji), turniej z nią
{
  const el = KATALOG.find((r) => r.klucz === "uefa:eq")!, eu = KATALOG.find((r) => r.klucz === "uefa:euro")!;
  const a = obrazEdycji({ klucz: el.klucz, rok: 2040, gosp: ["NOR", "SWE"] }, "naszywka", el)!, b = obrazEdycji({ klucz: el.klucz, rok: 2040, gosp: ["FRA"] }, "naszywka", el)!;
  ok(a.svg === b.svg, "eliminacje EURO: naszywka zależy od gospodarzy (powinna być odznaka eliminacji)");
  const c = obrazEdycji({ klucz: eu.klucz, rok: 2040, gosp: ["NOR", "SWE"] }, "naszywka", eu)!, e = obrazEdycji({ klucz: eu.klucz, rok: 2040, gosp: ["FRA"] }, "naszywka", eu)!;
  ok(c.svg !== e.svg, "EURO: naszywka turnieju nie zależy od gospodarzy");
}
// Puchar Arabski: Katar 2025, 2029, 2033; potem członkowie UAFA, bez Kataru w 2037
for (let zi = 0; zi < ZIAREN; zi++) {
  const ctx = nowyCtx(`arab-${zi}`);
  for (const r of [2025, 2029, 2033]) ok(decyzja(ctx, "arab", r)?.kraje.join() === "QAT", `Puchar Arabski ${r}: nie Katar`);
  for (let r = 2037; r <= 2069; r += 4) { const d = decyzja(ctx, "arab", r); ok(!!d && d.kraje.length === 1 && UAFA.includes(d.kraje[0]), `Puchar Arabski ${r}: ${d?.kraje.join()}`); if (r === 2037) ok(d?.kraje[0] !== "QAT", "Puchar Arabski 2037: znów Katar"); }
}
// obrońca tytułu z archiwum
{
  const s = { swiatReprezentacji: { archiwum: [{ rok: 2026, nazwa: "Mistrzostwa Świata", mistrz: "ESP" }, { rok: 2022, nazwa: "Mistrzostwa Świata", mistrz: "ARG" }, { rok: 2028, nazwa: "Mistrzostwa Europy", mistrz: "POL" }] } } as never;
  ok(pelnaEdycjaCyklu(s, "ms", 2030, ["ESP", "POR", "MAR"])?.toz.obronca === "ESP", "MŚ 2030: obrońca ≠ Hiszpania");
  ok(pelnaEdycjaCyklu(s, "euro", 2032, ["ITA", "TUR"])?.toz.obronca === "POL", "EURO 2032: obrońca ≠ Polska");
}

// arkusz do zrzutów
const ark = opt("arkusz");
if (ark) {
  mkdirSync(ark, { recursive: true });
  const ctx = nowyCtx("arkusz-e15");
  const karty: string[] = [];
  const WYBOR: [string, number[]][] = [["ms", [2026, 2038, 2042, 2046, 2050]], ["euro", [2036, 2040, 2044]], ["copa", [2032, 2036]], ["pna", [2031, 2033]], ["pa", [2032, 2036]], ["gc", [2027, 2031]], ["ofc", [2028, 2032]], ["meu21", [2031, 2033]], ["meu19", [2031]], ["msu20", [2031]], ["msk", [2039]], ["euk", [2033]], ["arab", [2037, 2041]], ["io", [2036]]];
  const SZACH = "background-image:repeating-conic-gradient(#9aa3ad 0% 25%,#dfe4e8 0% 50%);background-size:12px 12px";
  for (const [k, lata] of WYBOR) for (const rok of lata) {
    const d = decyzja(ctx, k as KluczT, rok); if (!d) continue;
    const p = pelnaEdycjaCyklu(undefined, k, rok, d.kraje); if (!p) continue;
    karty.push(`<div class="k" style="border-top:5px solid ${p.toz.akcent}"><b>${p.wpis.etykieta} ${rok}</b><i>${d.kraje.map(nazwaKraju).join(" · ")}</i>
      <div class="r"><div class="l" style="background:${p.toz.tlo}"><img src="${p.logo!.uri}" style="height:130px"></div>
      <div class="n"><div style="background:#ffffff"><img src="${p.naszywka!.uri}"></div><div style="background:#c8102e"><img src="${p.naszywka!.uri}"></div><div style="background:#0b1d4f"><img src="${p.naszywka!.uri}"></div><div style="${SZACH}"><img src="${p.naszywka!.uri}"></div></div></div>
      ${p.generowana ? `<div class="m">${p.maskotki.map((m) => `<span><img src="${m.obraz.uri}" style="height:84px"><br>${m.imie}<br><small>${m.gatunek}</small></span>`).join("")}</div><p>„${p.toz.haslo.en}”<br><small>${p.toz.haslo.pl} · wzór ${p.toz.wzor}, wariant ${p.toz.wariant} · GENEROWANE</small></p>` : `<p><small>prawdziwa edycja</small></p>`}</div>`);
  }
  const css = `body{margin:0;background:#070c14;color:#e8edf3;font:12px Arial,sans-serif}.s{display:flex;flex-wrap:wrap;gap:8px;padding:8px}.k{width:300px;background:#121a28;border-radius:8px;padding:8px}.k b{font-size:13px;display:block}.k i{font-size:11px;color:#9fb0c4}
.r{display:flex;gap:6px;margin-top:6px}.l{width:150px;height:160px;display:flex;align-items:center;justify-content:center;border-radius:6px}.l img{max-width:140px}.n{display:grid;grid-template-columns:1fr 1fr;gap:4px}.n div{width:64px;height:76px;display:flex;align-items:center;justify-content:center;border-radius:4px}.n img{max-width:56px;max-height:68px}
.m{display:flex;gap:10px;justify-content:center;margin-top:6px;text-align:center}.m span{background:#1d2738;border-radius:6px;padding:4px 8px}p{text-align:center;margin:6px 0 0}`;
  writeFileSync(join(ark, "arkusz_edycje_E15.html"), `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="s">${karty.join("")}</div>`);
  console.log("arkusz:", join(ark, "arkusz_edycje_E15.html"), karty.length, "edycji");
}

console.log(`Edycje: ${nEdycji} (wygenerowana tożsamość: ${nGen}), kariery: ${ZIAREN}, cykle: ${CYKLE_K.length}; naszywki powtórzone w cyklu: ${kolizjeNaszywek}`);
if (argv.includes("--probka")) for (const x of probka) console.log("  " + x);
for (const u of uwagi) console.log("UWAGA:", u);
if (bledy.length) { console.log(`BŁĘDY (${bledy.length}):`); for (const b of bledy.slice(0, 60)) console.log("  " + b); process.exit(1); }
console.log("OK — 0 błędów");
