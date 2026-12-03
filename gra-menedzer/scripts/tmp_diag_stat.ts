import { nowaGra } from "../src/engine/swiat";
import { SCIEZKI } from "../src/data/sciezki";
import { dalejDzien } from "../src/engine/dzien";
import { rozpocznijKariere } from "../src/engine/sezon";
import { ustawAutoBadania } from "../src/engine/extranet";
const s = nowaGra("Tester", SCIEZKI[0]);
// stan na starcie
let st0 = 0; for (const z of Object.values(s.zawodnicy)) if (z.gole || z.mecze) st0++;
console.log("start: zawodnicy z niezerowymi statami", st0);
rozpocznijKariere(s, s.ligi[3].kluby[0]);
let dni = 0; const t = Date.now();
while (!s.koniecSezonu && !s.zwolniony && dni++ < 700) { ustawAutoBadania(s, true); dalejDzien(s); }
console.log("dni", dni, (Date.now()-t)/1000, "s, kolejka", s.kolejka);
for (const l of s.ligi) {
  const gk = new Map<string, number>(); const mk = new Map<string, number>();
  for (const r of l.wyniki) for (const w of r ?? []) { if (!w || w.anulowany) continue; gk.set(w.dom, (gk.get(w.dom) ?? 0) + w.gd); gk.set(w.gosc, (gk.get(w.gosc) ?? 0) + w.gg); mk.set(w.dom, (mk.get(w.dom)??0)+1); mk.set(w.gosc,(mk.get(w.gosc)??0)+1); }
  let zero = 0, ponadM = 0, roznKl = 0, sumaZ = 0, sumaD = 0, wiecejMeczy = 0, ckBezM = 0; const prz: string[] = [];
  for (const kid of l.kluby) {
    const k = s.kluby[kid]; let g = 0;
    for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (!z) continue; g += z.gole;
      if (z.gole > 0 && z.mecze === 0) { zero++; if (prz.length < 3) prz.push(`${z.imie} ${z.nazwisko} ${z.poz} g${z.gole} m${z.mecze} wiek${z.wiek} wyp:${!!z.wypozyczenie}`); }
      if (z.gole > z.mecze * 2 && z.mecze > 0) { ponadM++; if (prz.length < 6) prz.push(`${z.imie} ${z.nazwisko} ${z.poz} g${z.gole} m${z.mecze}`); }
      if (z.mecze > (mk.get(kid) ?? 0) + 0) wiecejMeczy++;
      if (z.czysteKonta > z.mecze) ckBezM++;
    }
    sumaZ += g; sumaD += gk.get(kid) ?? 0; if (Math.abs(g - (gk.get(kid) ?? 0)) > 3) roznKl++;
  }
  console.log(`${l.nazwa}: kluby ${l.kluby.length} gole drużyn ${sumaD} gole zaw. ${sumaZ} | g>0&m=0: ${zero}, g>2m: ${ponadM}, m>mecze druż.: ${wiecejMeczy}, ck>m: ${ckBezM}, kluby z różnicą>3: ${roznKl}`);
  for (const p of prz) console.log("   ", p);
}
import { nowySezon } from "../src/engine/sezon";
nowySezon(s);
{ let n = 0, zle = 0; const prz: string[] = [];
  for (const z of Object.values(s.zawodnicy)) for (const w of z.kariera ?? []) for (const x of w.sez ?? []) if (x[0] === 2026) { n++;
    if ((x[2] > 0 && x[1] === 0) || x[2] > x[1] * 1.5) { zle++; if (prz.length < 10) prz.push(`${z.imie} ${z.nazwisko} ${z.poz} ${w.klub} sez ${JSON.stringify(x)} etap m${w.mecze} g${w.gole} rez ${JSON.stringify(w.rez)} wyp ${!!w.wypozyczenie} cz ${!!w.czesciowe}`); } }
  console.log("sez 2026 wpisy", n, "zle", zle); prz.forEach((p) => console.log("  ", p)); }
{ let zle = 0; const prz: string[] = [];
  for (const z of Object.values(s.zawodnicy)) for (const w of z.kariera ?? []) if (w.od >= 2026 && w.gole > Math.max(2, w.mecze * 1.5)) { zle++; if (prz.length < 10) prz.push(`${z.imie} ${z.nazwisko} ${z.poz} ${JSON.stringify(w)}`); }
  console.log("etapy 2026+ gole>1.5m", zle); prz.forEach((p) => console.log("  ", p)); }
