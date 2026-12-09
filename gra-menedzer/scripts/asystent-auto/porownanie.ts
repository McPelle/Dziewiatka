// Porównanie asystenta AUTO ze starym automatem (autoSklad w stałej formacji) na wielu ziarnach — statystyka i diagnoza:
//   npx tsx scripts/asystent-auto/porownanie.ts [--ziarna 1,2,...|--n 12] [--ligi E,III,B] [--json plik]
// Dla każdego ziarna i ligi: pełny sezon samym „Dalej” dwa razy (AUTO / stary automat), ten sam klub i świat.
// Wynik: średnie pkt/mecz, różnica w parach ± błąd standardowy (t-Student), a dla AUTO diagnoza przed każdym meczem
// ligowym: siła składu AUTO (silaSkladu: atak+obrona, z formacją i dopasowaniem slotów) vs „cień” starego automatu
// w tym samym stanie gry, rozkład nastawień i formacji, liczba zmian formacji, kondycja XI, wynik wg nastawienia.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { writeFileSync } from "node:fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { autoSklad, silaSkladu, sluchaczeMeczu } from "../../src/engine/mecz";
import type { StanGry } from "../../src/engine/types";
import { najblizszyRywal, przewidywanaXI } from "../../src/engine/generatorTaktyki/rywal";
import { ocenaModelem, silaRywala, type RywalModelu } from "../../src/engine/generatorTaktyki/modelMeczu";

const argv = process.argv.slice(2); const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const N = Number(opt("n", "12"));
const ZIARNA = opt("ziarna", Array.from({ length: N }, (_, i) => 1000 + i * 37).join(",")).split(",").map(Number);
const LIGI = opt("ligi", "E,III,B").split(",");
console.warn = () => {};

const malo = SCIEZKI.find((x) => x.id.includes("krak") || x.ligi.length >= 9) ?? SCIEZKI[0];
const PRZYPADKI: Record<string, [string, string | undefined, (s: StanGry) => number]> = {
  E: ["Ekstraklasa", undefined, () => 1],
  III: ["III liga", malo.id, () => 4],
  B: ["klasa B", malo.id, (s) => s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa)) + 1 || s.ligi.length],
};
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);
const sd = (x: number[]) => { const m = sr(x); return x.length > 1 ? Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1)) : 0; };
const sila = (s: StanGry, xi: string[], f: string, reczne: boolean) => { const w = silaSkladu(s, xi, f, reczne); return w.atak + w.obrona; };

type Diag = { mecze: number; mA: number[]; mB: number[]; mC: number[]; mD: number[]; mE: number[]; dSila: number[]; nast: Record<string, { m: number; pkt: number }>; form: Record<string, number>; zmianyForm: number; kond: number[] };
function sezon(sciezkaId: string | undefined, poziom: (s: StanGry) => number, ziarno: number, tryb: "nowy" | "stary") {
  ustawZiarno(ziarno);
  const sc = sciezkaId ? SCIEZKI.find((x) => x.id === sciezkaId)! : SCIEZKI[SCIEZKI.length - 1];
  const s = nowaGra("Porównanie asystenta", sc);
  const lg = s.ligi[poziom(s) - 1]; const klubId = [...lg.kluby].sort()[Math.floor(lg.kluby.length / 2)];
  rozpocznijKariere(s, klubId);
  const formStart = s.taktyka.formacja;
  if (tryb === "nowy") { s.taktyka.auto = true; s.taktyka.asystent = { zakres: "wszystko", tryb: "auto" }; }
  else { s.taktyka.auto = false; s.taktyka.plan = undefined; s.taktyka.sklad = []; }
  const d: Diag = { mecze: 0, mA: [], mB: [], mC: [], mD: [], mE: [], dSila: [], nast: {}, form: {}, zmianyForm: 0, kond: [] };
  let kolOst = s.kolejka, kl = "", formOst = "", nastMeczu = "";
  const obs = (m: { dom: string; gosc: string; gd: number; gg: number; puchar?: boolean }) => {
    if (m.puchar || (m.dom !== s.mojKlub && m.gosc !== s.mojKlub)) return;
    const [my, oni] = m.dom === s.mojKlub ? [m.gd, m.gg] : [m.gg, m.gd];
    const n = (d.nast[nastMeczu || s.taktyka.nastawienie] ??= { m: 0, pkt: 0 }); n.m++; n.pkt += my > oni ? 3 : my === oni ? 1 : 0;
  };
  sluchaczeMeczu.push(obs);
  try {
    let dni = 0;
    while (!s.koniecSezonu && dni++ < 520) {
      dalejDzien(s);
      if (tryb === "stary") { if (s.kolejka !== kolOst) { kolOst = s.kolejka; s.taktyka.sklad = []; s.taktyka.plan = undefined; s.taktyka.auto = false; } continue; }
      const k2 = s.taktyka.asystent?.klucz; if (!k2 || k2 === kl) continue; kl = k2;
      if (s.taktyka.sklad.length !== 11) continue;
      d.mecze++; nastMeczu = s.taktyka.nastawienie;
      const cien = autoSklad(s, s.mojKlub, formStart);
      d.dSila.push(sila(s, s.taktyka.sklad, s.taktyka.formacja, !!s.taktyka.reczneSloty) - sila(s, cien, formStart, true));
      d.form[s.taktyka.formacja] = (d.form[s.taktyka.formacja] ?? 0) + 1;
      if (formOst && formOst !== s.taktyka.formacja) d.zmianyForm++; formOst = s.taktyka.formacja;
      const nr = najblizszyRywal(s);
      if (nr && s.kluby[nr.klubId]) {
        const px = przewidywanaXI(s, nr.klubId); const r: RywalModelu = { ...nr, xi: px.xi, formacja: px.formacja }; const sR = silaRywala(s, r);
        const t = s.taktyka;
        d.mA.push(ocenaModelem(s, { sklad: t.sklad, formacja: t.formacja, nastawienie: t.nastawienie, t }, r, sR).pkt);   // AUTO całość
        d.mB.push(ocenaModelem(s, { sklad: t.sklad, formacja: t.formacja, nastawienie: t.nastawienie }, r, sR).pkt);      // AUTO bez instrukcji
        d.mC.push(ocenaModelem(s, { sklad: t.sklad, formacja: t.formacja, nastawienie: "zrownowazone" }, r, sR).pkt);     // AUTO XI+formacja
        d.mE.push(ocenaModelem(s, { sklad: autoSklad(s, s.mojKlub, t.formacja), formacja: t.formacja, nastawienie: t.nastawienie, t }, r, sR).pkt); // XI starego automatu w planie AUTO
        d.mD.push(ocenaModelem(s, { sklad: cien, formacja: formStart, nastawienie: "zrownowazone" }, r, sR).pkt);          // stary automat
      }
      d.kond.push(sr(s.taktyka.sklad.map((id) => s.zawodnicy[id].kondycja)) - sr(cien.map((id) => s.zawodnicy[id].kondycja)));
    }
  } finally { sluchaczeMeczu.splice(sluchaczeMeczu.indexOf(obs), 1); }
  const lgM = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const w = tabelaLigi(s, lgM).find((x) => x.klubId === s.mojKlub);
  return { ppm: w ? w.pkt / Math.max(1, w.m) : 0, d };
}

const wynik: Record<string, unknown> = {};
let gorsza = false;
for (const L of LIGI) {
  const [nazwa, sc, p] = PRZYPADKI[L];
  const pary: { z: number; nowy: number; stary: number }[] = []; const diag: Diag[] = [];
  for (const z of ZIARNA) {
    const a = sezon(sc, p, z, "nowy"), b = sezon(sc, p, z, "stary");
    pary.push({ z, nowy: a.ppm, stary: b.ppm }); diag.push(a.d);
    console.log(`${nazwa} ziarno ${z}: AUTO ${a.ppm.toFixed(2)} · stary ${b.ppm.toFixed(2)} · Δsiła XI ${sr(a.d.dSila).toFixed(2)} · zmiany formacji ${a.d.zmianyForm} · Δkondycja ${sr(a.d.kond).toFixed(1)}`);
  }
  const roz = pary.map((x) => x.nowy - x.stary); const m = sr(roz), se = sd(roz) / Math.sqrt(roz.length);
  const ds = diag.flatMap((x) => x.dSila);
  const nast: Record<string, string> = {}; for (const x of diag) for (const [k, v] of Object.entries(x.nast)) { const a = (nast[k] ??= "0/0").split("/").map(Number); nast[k] = `${a[0] + v.m}/${a[1] + v.pkt}`; }
  const form: Record<string, number> = {}; for (const x of diag) for (const [k, v] of Object.entries(x.form)) form[k] = (form[k] ?? 0) + v;
  console.log(`\n== ${nazwa}: AUTO ${sr(pary.map((x) => x.nowy)).toFixed(3)} vs stary ${sr(pary.map((x) => x.stary)).toFixed(3)} pkt/mecz · różnica ${m >= 0 ? "+" : ""}${m.toFixed(3)} ± ${se.toFixed(3)} (t=${(se ? m / se : 0).toFixed(2)}, n=${roz.length})`);
  console.log(`   model silnika (oczek. pkt/mecz): AUTO całość ${sr(diag.flatMap((x) => x.mA)).toFixed(3)} · bez instrukcji ${sr(diag.flatMap((x) => x.mB)).toFixed(3)} · XI+formacja (zrówn.) ${sr(diag.flatMap((x) => x.mC)).toFixed(3)} · stary automat ${sr(diag.flatMap((x) => x.mD)).toFixed(3)} · plan AUTO z XI starego automatu ${sr(diag.flatMap((x) => x.mE)).toFixed(3)}`);
  console.log(`   Δsiła XI AUTO − cień: śr. ${sr(ds).toFixed(2)}, mecze ze słabszym XI (< −1): ${ds.filter((x) => x < -1).length}/${ds.length}`);
  console.log(`   nastawienia (mecze/pkt): ${Object.entries(nast).map(([k, v]) => { const [a, b] = v.split("/").map(Number); return `${k} ${a} (${(b / Math.max(1, a)).toFixed(2)} pkt/m)`; }).join(", ")}`);
  console.log(`   formacje: ${Object.entries(form).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")} · zmian formacji/sezon ${sr(diag.map((x) => x.zmianyForm)).toFixed(1)}\n`);
  wynik[L] = { pary, srednia: m, se, dSila: sr(ds), nast, form };
  if (m + 2 * se < 0) gorsza = true; // statystycznie gorsza (≈95%)
}
const pj = opt("json", ""); if (pj) writeFileSync(pj, JSON.stringify(wynik, null, 1));
console.log(gorsza ? "✗ AUTO statystycznie gorsze od starego automatu w co najmniej jednej lidze" : "✓ AUTO statystycznie nie gorsze od starego automatu w żadnej lidze");
process.exit(gorsza ? 1 : 0);
