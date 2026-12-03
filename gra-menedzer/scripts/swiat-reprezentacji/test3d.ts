// Test adaptera „Obejrzyj” (świat 3D reprezentacji), sędziów FIFA i pogody poza Polską.
//   npx tsx scripts/swiat-reprezentacji/test3d.ts
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { przygotujMeczSwiata3D } from "../../src/ui/reprezentacje/swiat3d";
import { obsadaFifa, opisObsadyFifa, sedziowieFifa } from "../../src/engine/generatorSwiataReprezentacji/sedziowie";
import { pogodaSwiata, opisPogodySwiata } from "../../src/engine/generatorSwiataReprezentacji/pogodaSwiata";
import { PO_KODZIE, type Edycja, type MeczS } from "../../src/engine/generatorSwiataReprezentacji";
import { STROJE_KLUBOW } from "../../src/data/stroje";
console.warn = () => {};
const bl: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bl.push(t); };
(async () => {
  const s = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[3]);
  const e = { id: "test", nazwa: "Test", skrot: "T", kat: "A", konf: "CONMEBOL", mecze: [], grupy: [] } as unknown as Edycja;
  for (const [a, b, kat] of [["ESP", "ARG", "A"], ["POL", "GER", "A"], ["BRA", "COL", "U20"]] as const) {
    const m = { d: "2027-03-26", a, b, f: "Grupa A" } as MeczS;
    const x = await przygotujMeczSwiata3D(s, e, m, kat, "2026-12-03");
    if (typeof x === "string") { console.log(a, b, kat, "→", x); continue; }
    const [w, d, g] = x; const kd = w.kluby[d], kg = w.kluby[g];
    ok(kd.nazwa === PO_KODZIE[a].n && kg.nazwa === PO_KODZIE[b].n, `nazwy ${kd.nazwa} ${kg.nazwa}`);
    const zs = kd.zawodnicy.map((id) => w.zawodnicy[id]);
    ok(zs.every((z) => z.dna != null && z.id.startsWith("swiat3d:repz:")), "id/DNA zawodników");
    ok(!!STROJE_KLUBOW[kd.nazwa]?.length, `stroje ${kd.nazwa}`);
    const sr = (ids: string[]) => Math.round(ids.map((i) => w.zawodnicy[i].umiej).reduce((p, c) => p + c, 0) / ids.length);
    console.log(`${kd.nazwa} (${kd.zawodnicy.length}, śr. ${sr(kd.zawodnicy)}) — ${kg.nazwa} (${kg.zawodnicy.length}, śr. ${sr(kg.zawodnicy)}); stadion ${kd.stadion}; np. ${zs.slice(0, 3).map((z) => `${z.imie} ${z.nazwisko} #${z.numer}`).join(", ")}`);
    const ml = rozpocznijMeczNaZywo(w, d, g);
    for (let i = 0; i < 400 && !ml.koniec; i++) krokMinuty(w, ml);
    console.log(`  symulacja: ${ml.gd}:${ml.gg}${ml.koniec ? "" : " (niezakończony)"}`);
  }
  const L = sedziowieFifa(); ok(new Set(L.map((x) => x.id)).size === L.length, "unikalne id sędziów");
  for (const [konf, a, b] of [["CAF", "SEN", "NGA"], ["AFC", "JPN", "KOR"], ["CONCACAF", "MEX", "USA"], ["FIFA", "BRA", "FRA"], ["OFC", "NZL", "FIJ"], ["CONMEBOL", "ARG", "BRA"], ["UEFA", "POL", "ESP"]]) {
    const o = obsadaFifa({ konf, a, b, klucz: `${konf}${a}${b}`, var: true });
    ok(!!o && ![a, b].includes(o.glowny.kraj) && !o.asystenci.some((x) => [a, b].includes(x.kraj)) && ![a, b].includes(o.czwarty.kraj), `obsada ${konf} ${a}-${b}`);
    if (o && konf !== "FIFA") ok(o.glowny.konf === konf, `konfederacja sędziego ${konf}`);
    if (o && konf === "FIFA") ok(o.glowny.konf !== PO_KODZIE[a].konf && o.glowny.konf !== PO_KODZIE[b].konf, "MŚ: sędzia z innej konfederacji");
    console.log(konf, a, b, "→", o ? opisObsadyFifa(o) : "brak");
  }
  for (const [lat, data, kraj, miasto] of [[-16.5, "2027-03-26", "BOL", "La Paz"], [24.7, "2027-06-20", "KSA", "Riyadh"], [52.2, "2027-01-15", "GER", "Berlin"], [-34.6, "2027-07-10", "ARG", "Buenos Aires"], [0.3, "2027-04-20", "UGA", "Kampala"], [64.1, "2027-11-15", "ISL", "Reykjavík"]] as const) {
    const p = pogodaSwiata({ lat, data, kraj, miasto, klucz: `${kraj}${data}` }); console.log(miasto, data, opisPogodySwiata(p));
  }
  const p1 = pogodaSwiata({ lat: 24.7, data: "2027-07-20", kraj: "KSA", klucz: "x" }), p2 = pogodaSwiata({ lat: 60, data: "2027-01-20", kraj: "NOR", klucz: "x" });
  ok(p1.temp > p2.temp + 25, "lato na pustyni cieplejsze niż zima w Skandynawii");
  ok(pogodaSwiata({ lat: -16.5, data: "2027-03-26", kraj: "BOL", miasto: "La Paz", klucz: "a" }).temp < pogodaSwiata({ lat: -16.5, data: "2027-03-26", kraj: "BOL", miasto: "Santa Cruz", klucz: "a" }).temp - 15, "wysokość obniża temperaturę");
  console.log(bl.length ? `BŁĘDY:\n${bl.join("\n")}` : "OK — brak błędów"); process.exit(bl.length ? 1 : 0);
})();
