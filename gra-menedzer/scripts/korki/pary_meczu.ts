// Pary butów z jednego meczu (prawdziwy świat gry: dwie kadry meczowe) jako dane dla arkusza 3D (scripts/grafika4k/buty.ts --pary):
// npx tsx scripts/korki/pary_meczu.ts <plik.json> [nr ścieżki=0] [szczebel=1] — 12 par korków i 12 halówek, po trzy z każdego wariantu (skarpeta / niskie × sznurówki / bez), wszyscy z tych samych dwóch kadr.
import fs from "node:fs";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { butyNaMecz, cechyPary, halowkiZRejestru, opisSpodu, przydzielParySwiata, rejestrujKlubSprzetu, sprzetZRejestru, ustawCzasSprzetu, wariantButa, wzorButa3d, type Podeszwa, type SprzetButow } from "../../src/engine/generatorKorkow";
import type { Klub, StanGry } from "../../src/engine/types";

const [plik, nr = "0", szcz = "1"] = process.argv.slice(2), l0 = console.log; ustawZiarno(4646); console.log = () => {}; const s = nowaGra("Pary", SCIEZKI[+nr]) as StanGry; console.log = l0;
ustawCzasSprzetu(s.sezon, new Date(s.sezon, 7, 15)); przydzielParySwiata(s as never);
const kl = (Object.values(s.kluby) as Klub[]).filter((k) => k.poziom === +szcz && (k.zawodnicy?.length ?? 0) >= 18).slice(0, 2), kadra = kl.flatMap((k) => { rejestrujKlubSprzetu(s as never, k.id); return k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 20); });
const osoba = (z: (typeof kadra)[number]) => ({ id: z.id, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR" });
const POD: Podeszwa[] = ["FG", "SG", "AG", "MG"], wybierz = (hala: boolean) => {
  const P = kadra.map((z) => ({ z, b: hala ? halowkiZRejestru(osoba(z)) : sprzetZRejestru(osoba(z)) })), W = (b: SprzetButow) => { const w = wariantButa(b); return (w.skarpeta ? 0 : 2) + (w.sznurowki ? 0 : 1); }, out: typeof P = [];
  for (let k = 0; k < 4; k++) out.push(...P.filter((p) => W(p.b) === k && p.b.zuzycie.poziom < 0.6).filter((p, i, t) => t.findIndex((q) => q.b.marka.id === p.b.marka.id) === i || i > 5).slice(0, 3));
  for (const p of P) if (out.length < 12 && !out.includes(p)) out.push(p); return out.slice(0, 12).sort((a, b) => W(a.b) - W(b.b));
};
const wpis = (hala: boolean) => wybierz(hala).map(({ z, b }, i) => { const pod: Podeszwa = hala ? "IC" : b.szafka.includes(POD[i % 3]) ? POD[i % 3] : butyNaMecz(b, { nawierzchnia: "naturalna" }).podeszwa; return { tytul: `${b.model} · ${wariantButa(b).opis}`, opis: `${b.kolorystyka.nazwa} · ${pod} · ${opisSpodu(b, pod)}`, kto: z.numer ?? i + 1, buty: b.kolorystyka.baza, butyAkcent: b.kolorystyka.akcent, korki: pod, butyWzor: wzorButa3d(b) }; });
const roznica = (hala: boolean) => { const C = kadra.map((z) => ({ m: (hala ? halowkiZRejestru : sprzetZRejestru)(osoba(z)) })); let min = 10, dub = 0; const W = new Set<string>(); for (const { m } of C) { if (W.has(m.odciskWizualny)) dub++; W.add(m.odciskWizualny); } for (let i = 0; i < C.length; i++) for (let j = 0; j < i; j++) if (C[i].m.marka.id === C[j].m.marka.id) { const a = cechyPary(C[i].m, hala), b = cechyPary(C[j].m, hala); min = Math.min(min, a.filter((x, k) => x !== b[k]).length); } return { par: C.length, podobnych: dub, najmniejszaRoznicaWMarce: min }; };
fs.writeFileSync(plik, JSON.stringify({ mecz: kl.map((k) => k.nazwa).join(" – "), korki: wpis(false), hala: wpis(true) })); l0(kl.map((k) => k.nazwa).join(" – "), "korki", JSON.stringify(roznica(false)), "halówki", JSON.stringify(roznica(true)));
