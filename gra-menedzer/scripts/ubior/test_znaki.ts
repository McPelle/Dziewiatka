// BL4: znak producenta, sponsor, numer i naszywki bez tła czytelne na każdym wzorze koszulki — komplety wszystkich klubów i kadr gry, a dodatkowo te same barwy
// na każdym wzorze.   npx tsx scripts/ubior/tester.ts znaki
import { nowaGra } from "../../src/engine/swiat";
import { kontrast } from "../../src/engine/generatorNaszywek/rekawy";
import { kolorNadruku } from "../../src/ui/logoSponsora";
import { kity } from "../../src/ui/strojeDane";
import { drugaBarwa, kolorNapisow, obwodkaNaWzorze, znakNaWzorze, type WzorProjektu } from "../../src/ui/three/wzorStroju";
import { wzorZPolem } from "../../src/ui/three/numerPlecow";
import { kompletyKadryFP } from "../../src/ui/futsalPlaza/strojeFP";
import { FEDERACJE_FUTSAL, FEDERACJE_PLAZA } from "../../src/engine/futsalPlaza/europa";
const WZORY: WzorProjektu[] = ["jednolity", "pasy", "rekaw", "poziome", "szarfa", "polowki", "szachownica", "prazki", "gradient", "tonalny"];
export function sprawdzZnaki(ok: (w: boolean, opis: string) => void): string {
  const s = nowaGra("Znaki"), komplety = [...Object.values(s.kluby).map((k) => ({ n: k.nazwa, k: kity(k) })), ...[...new Set([...FEDERACJE_FUTSAL, ...FEDERACJE_PLAZA])].flatMap((n) => { const k = kompletyKadryFP(n); return k ? [{ n, k }] : []; })];
  const byly = new Set<string>(), zle: string[] = []; let ile = 0;
  for (const { n, k } of komplety) for (const x of [...k.pole, ...k.bramkarz]) for (const wzor of WZORY) { const kl = `${x.baza}|${x.dodatek}|${wzor}`; if (byly.has(kl)) continue; byly.add(kl); ile++;
    const p = { baza: x.baza, dodatek: x.dodatek, wzor }, d = drugaBarwa(p), z = znakNaWzorze(p), tlaZ = z.pole ? [z.pole] : [x.baza, ...(d ? [d] : [])]; // tło bezpośrednio pod znakiem
    for (const t of tlaZ) if (kontrast(z.kolor, t) < 2.5) zle.push(`${n} ${kl}: znak producenta ${z.kolor} na ${t}`);
    if (d && kontrast(kolorNapisow(p), d) < 2.5 && !wzorZPolem(wzor)) zle.push(`${n} ${kl}: numer i sponsor bez jednolitego pola`);
    for (const t of [kolorNadruku(x.baza), kolorNapisow(p)]) if (kontrast(t, x.baza) < 2.5) zle.push(`${n} ${kl}: nadruk ${t} na ${x.baza}`);
    for (const nas of ["#ffffff", "#141414", "#d4213d", "#c9a227"]) { const o = obwodkaNaWzorze(nas, x.baza, d); for (const t of [x.baza, ...(d ? [d] : [])]) if (kontrast(nas, t) < 2 && (!o || kontrast(o, nas) < 1.9)) zle.push(`${n} ${kl}: naszywka ${nas} bez konturu na ${t}`); } }
  ok(ile > 3000 && !zle.length, `znaki na wzorach: ${zle.length} nieczytelnych z ${ile} (${zle.slice(0, 6).join("; ")})`);
  return `ZNAKI NA WZORACH: ${komplety.length} drużyn, ${ile} zestawów barw i wzoru`;
}
