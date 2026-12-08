// Tester odporności generatora taktyki: zepsute / nietypowe stany świata (zawodnicy-duchy w kadrach, brak pozycji,
// puste i małe kadry, rywal spoza ligi / z pucharu / nieistniejący, zły terminarz, dziwna taktyka). Asystent nie może
// rzucić wyjątku ani zalogować ostrzeżenia z łapacza — ma zwrócić plan (albo null w haku → stary autoSklad).
//   npx tsx scripts/taktyka/odpornosc.ts [--ziarno 5]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { asystentTaktyki, bledySkladu, planAsystenta } from "../../src/engine/generatorTaktyki";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: number) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) : d; };
const ZIARNO = arg("--ziarno", 5);
const bledy: string[] = []; let przypadki = 0;
const ostrzezenia: string[] = [];
const warn = console.warn; console.warn = (...a: unknown[]) => { if (String(a[0]).includes("generatorTaktyki")) ostrzezenia.push(String(a[1] instanceof Error ? a[1].stack : a[1])); else warn(...a); };

function sprawdz(nazwa: string, s: StanGry, o: Parameters<typeof planAsystenta>[1] = {}) {
  przypadki++;
  const n0 = ostrzezenia.length;
  try {
    const p = planAsystenta(s, o);
    bledySkladu(s, s.mojKlub, p.xi.map((m) => m.id), p.lawka);
    if (p.raport.some((r) => /undefined|NaN/.test(r))) bledy.push(`${nazwa}: undefined/NaN w raporcie`);
  } catch (e) { bledy.push(`${nazwa}: planAsystenta — ${(e as Error).stack?.split("\n").slice(0, 4).join(" | ")}`); }
  try { s.taktyka.auto = true; asystentTaktyki(s); } catch (e) { bledy.push(`${nazwa}: asystentTaktyki — ${(e as Error).message}`); }
  if (ostrzezenia.length > n0) bledy.push(`${nazwa}: wyjątek złapany w haku — ${ostrzezenia.slice(n0).join(" || ").split("\n").slice(0, 4).join(" | ")}`);
}

for (const [i, sc] of [SCIEZKI[0], SCIEZKI[Math.floor(SCIEZKI.length / 2)], SCIEZKI[SCIEZKI.length - 1]].entries()) {
  ustawZiarno(ZIARNO * 100 + i);
  const swiezy = () => {
    const s = nowaGra("Odporność", sc);
    const liga = s.ligi[Math.min(s.ligi.length - 1, i * 3)];
    rozpocznijKariere(s, liga.kluby[0]);
    s.taktyka = { ...s.taktyka, auto: true, asystent: { zakres: "wszystko" } };
    return s;
  };
  const s0 = swiezy();
  const moj = () => s0.kluby[s0.mojKlub];
  const tag = (t: string) => `${sc.id}: ${t}`;
  sprawdz(tag("zwykły stan"), s0);
  // rywal spoza ligi, z pucharu, nieistniejący, z pustą kadrą, z duchami
  const obcy = Object.keys(s0.kluby).filter((id) => s0.kluby[id].poziom !== moj().poziom);
  for (const id of obcy.slice(0, 5)) sprawdz(tag(`rywal z innego szczebla (${s0.kluby[id].nazwa}, puchar)`), s0, { rywalId: id, uSiebie: false, puchar: true });
  sprawdz(tag("rywal nieistniejący"), s0, { rywalId: "nie-ma-takiego", uSiebie: true });
  const ryw = Object.keys(s0.kluby).find((id) => id !== s0.mojKlub)!;
  const kopiaR = [...s0.kluby[ryw].zawodnicy];
  s0.kluby[ryw].zawodnicy = [...kopiaR, "duch-1", "duch-2"]; sprawdz(tag("rywal z duchami w kadrze"), s0, { rywalId: ryw });
  s0.kluby[ryw].zawodnicy = ["duch-1"]; sprawdz(tag("rywal z samymi duchami"), s0, { rywalId: ryw });
  s0.kluby[ryw].zawodnicy = []; sprawdz(tag("rywal bez kadry"), s0, { rywalId: ryw });
  s0.kluby[ryw].zawodnicy = kopiaR.slice(0, 4); sprawdz(tag("rywal z 4 zawodnikami"), s0, { rywalId: ryw });
  s0.kluby[ryw].zawodnicy = kopiaR;
  // własna kadra: duchy, brak pozycji, małe i puste kadry
  const kopia = [...moj().zawodnicy];
  moj().zawodnicy = [...kopia, "duch-a", "duch-b"]; s0.taktyka.sklad = ["duch-a", ...kopia.slice(0, 10)]; s0.taktyka.lawka = ["duch-b"];
  sprawdz(tag("duchy w kadrze i składzie"), s0);
  moj().zawodnicy = kopia;
  for (const ile of [0, 1, 5, 8, 11, 12]) { moj().zawodnicy = kopia.slice(0, ile); s0.taktyka.sklad = []; sprawdz(tag(`kadra ${ile} zawodników`), s0); }
  moj().zawodnicy = kopia;
  // bez bramkarza
  const br = kopia.filter((id) => s0.zawodnicy[id]?.poz === "BR"); moj().zawodnicy = kopia.filter((id) => !br.includes(id)); sprawdz(tag("bez bramkarzy"), s0); moj().zawodnicy = kopia;
  // dziwne pola zawodnika
  const z = s0.zawodnicy[kopia[3]]; const zap = { pozS: z.pozS, noga: z.noga, wzrost: z.wzrost, cechy: z.cechy };
  (z as { pozS?: unknown }).pozS = undefined; (z as { noga?: unknown }).noga = undefined; (z as { wzrost?: unknown }).wzrost = undefined; (z as { cechy?: unknown }).cechy = undefined;
  sprawdz(tag("zawodnik bez pozS/nogi/wzrostu/cech"), s0); Object.assign(z, zap);
  // wszyscy kontuzjowani
  const kontuzje = kopia.map((id) => s0.zawodnicy[id]?.kontuzja ?? 0);
  kopia.forEach((id) => { if (s0.zawodnicy[id]) s0.zawodnicy[id].kontuzja = 5; }); sprawdz(tag("wszyscy kontuzjowani"), s0);
  kopia.forEach((id, j) => { if (s0.zawodnicy[id]) s0.zawodnicy[id].kontuzja = kontuzje[j]; });
  // taktyka i terminarz
  s0.taktyka.formacja = "nie-ma-takiej"; s0.taktyka.sklad = ["x", "y"]; sprawdz(tag("nieznana formacja i śmieci w składzie"), s0);
  s0.taktyka.formacja = "4-4-2"; s0.taktyka.sklad = [];
  const kol = s0.kolejka; s0.kolejka = 999; sprawdz(tag("kolejka poza terminarzem"), s0); s0.kolejka = -1; sprawdz(tag("kolejka ujemna"), s0); s0.kolejka = kol;
  const lg = s0.ligi.find((l) => l.kluby.includes(s0.mojKlub)); if (lg) { const t = lg.terminarz; lg.terminarz = []; sprawdz(tag("pusty terminarz"), s0); (lg as { terminarz?: unknown }).terminarz = undefined; sprawdz(tag("brak terminarza"), s0); lg.terminarz = t; }
  const pu = s0.puchar; (s0 as { puchar?: unknown }).puchar = { najblizszy: { dom: s0.mojKlub, gosc: "nie-ma" } }; sprawdz(tag("puchar z nieistniejącym rywalem"), s0); s0.puchar = pu;
  const kap = s0.kapitanowie; (s0 as { kapitanowie?: unknown }).kapitanowie = undefined; s0.kapitan = "duch"; sprawdz(tag("kapitan-duch"), s0); s0.kapitanowie = kap;
}

console.warn = warn;
console.log(`Odporność generatora taktyki: ${przypadki} przypadków`);
if (bledy.length) { console.log(`✗ ${bledy.length} błędów:`); for (const b of bledy) console.log("  " + b); process.exit(1); }
console.log("✓ 0 błędów — asystent nie rzuca wyjątków");
