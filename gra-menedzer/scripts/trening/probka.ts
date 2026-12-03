// Próbka generatora treningów — do czytania raportów dnia jak trener/kibic i do testów różnorodności.
//   npx tsx scripts/trening/probka.ts                     → po jednym tygodniu treningów na każdym szczeblu (Ekstraklasa → B klasa)
//   npx tsx scripts/trening/probka.ts --poziom 1,9 --tygodnie 3   → wybrane szczeble, kilka tygodni
//   npx tsx scripts/trening/probka.ts --stres 40          → 40 tygodni na szczebel: różnorodność nazw, frekwencja, przeniesienia, urazy
//   npx tsx scripts/trening/probka.ts --determinizm       → ten sam dzień dwa razy z tego samego stanu → identyczny raport
//   --okres      okres przygotowawczy (od powrotu z urlopu)
//   --kolejka N  start od kolejki N (inna pora roku)       --klub K  numer klubu w lidze
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon"; // najpierw sezon (kolejność inicjalizacji modułów)
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien, dzisiaj, planTygodnia } from "../../src/engine/dzien";
import { generujDzien } from "../../src/engine/generatorTreningu/plan";
import { dzienTreningowy } from "../../src/engine/generatorTreningu/rozliczenie";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] ?? "1" : undefined; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const out = (t: string) => process.stdout.write(t + "\n");
let a = 12345; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const NAZWY = ["Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "okręgówka", "A klasa", "B klasa", "C klasa"];
const poziomy = (arg("--poziom") ?? "1,2,3,4,5,6,7,8").split(",").map(Number);
const tygodnie = Number(arg("--tygodnie") ?? "1");
const kolejka0 = Number(arg("--kolejka") ?? "6");
const nrKlubu = Number(arg("--klub") ?? "3");
const stres = arg("--stres") ? Number(arg("--stres")) : 0;

const baza = cisza(() => nowaGra("Jan Kowalski"));
const kopia = (): StanGry => structuredClone(baza);

function stanNa(poziom: number, kolejka: number): StanGry | null {
  const s = kopia();
  const liga = s.ligi[poziom - 1]; if (!liga?.kluby.length) return null;
  cisza(() => { rozpocznijKariere(s, liga.kluby[nrKlubu % liga.kluby.length]); if (!process.argv.includes("--okres")) { s.okres = undefined; } else return; for (let i = 0; i < kolejka; i++) zagrajKolejke(s); s.konferencja = undefined; s.dzien = 0; });
  return s;
}

if (process.argv.includes("--determinizm")) {
  const s = stanNa(8, kolejka0)!;
  const d = planTygodnia(s).find((x) => x.typ === "trening")!;
  s.dzien = d.idx;
  const A = structuredClone(s), B = structuredClone(s);
  const ra = cisza(() => dzienTreningowy(A, d, planTygodnia(A))), rb = cisza(() => dzienTreningowy(B, d, planTygodnia(B)));
  out(ra.join("\n"));
  out(`\nDeterminizm: ${JSON.stringify(ra) === JSON.stringify(rb) ? "OK — identyczny raport" : "RÓŻNICA!"}; stan zawodników ${JSON.stringify(A.zawodnicy) === JSON.stringify(B.zawodnicy) ? "identyczny" : "RÓŻNY"}`);
  process.exit(0);
}

for (const p of poziomy) {
  const s = stanNa(p, kolejka0); if (!s) continue;
  const k = s.kluby[s.mojKlub];
  if (stres) {
    const nazwy = new Set<string>(), rodziny = new Map<string, number>(); let dni = 0, sesji = 0, przen = 0, obecnych = 0, zdrowych = 0, brak = 0, urazy = 0, konf = 0, wyr = 0, gierka = 0;
    const powody = new Map<string, number>();
    cisza(() => {
      for (let t = 0; t < stres; t++) {
        let g = 0;
        while (g++ < 8) {
          if (s.koniecSezonu) break;
          const d = dzisiaj(s);
          if (d.typ === "trening") {
            const plan = generujDzien(s, d, planTygodnia(s));
            if (!plan.sesje.length) brak++;
            else {
              dni++; sesji += plan.sesje.length; if (plan.przeniesienie) przen++;
              obecnych += plan.obecni.length; zdrowych += plan.obecni.length + plan.nieobecni.length;
              for (const n of plan.nieobecni) { const kk = n.powod.replace(/ —.*/, ""); powody.set(kk, (powody.get(kk) ?? 0) + 1); }
              for (const x of plan.sesje) for (const b of x.bloki) { nazwy.add(b.nazwa); rodziny.set(b.rodzina, (rodziny.get(b.rodzina) ?? 0) + 1); if (b.rodzina === "gierka_konc") gierka++; }
            }
          }
          const raport0 = s.raportyDni?.[0];
          const mecz = dalejDzien(s);
          const r = s.raportyDni?.[0];
          if (r && r !== raport0) for (const w of r.wpisy) { if (w.startsWith("🤕 Uraz na treningu")) urazy++; if (w.startsWith("💥")) konf++; if (w.startsWith("⭐")) wyr++; }
          if (mecz && dzisiaj(s).idx === 0) break;
        }
      }
    });
    out(`\n══ ${NAZWY[p - 1]} · ${k.nazwa} (${k.miasto}) · ${stres} tyg.`);
    out(`   dni z zajęciami ${dni}, dni bez zajęć ${brak}, sesji ${sesji}, przeniesień ${przen} (${Math.round(100 * przen / Math.max(1, dni))}%)`);
    out(`   frekwencja ${Math.round(100 * obecnych / Math.max(1, zdrowych))}% · urazy treningowe ${urazy} · konflikty ${konf} · wyróżnienia ${wyr} · gierek na koniec ${gierka}`);
    out(`   unikalnych nazw ćwiczeń: ${nazwy.size} (bloków razem ${[...rodziny.values()].reduce((a, b) => a + b, 0)}) · rodzin użytych: ${rodziny.size}`);
    out(`   najczęstsze powody nieobecności: ${[...powody].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, b]) => `${a} ×${b}`).join(" · ")}`);
    continue;
  }
  out(`\n════════════ ${NAZWY[p - 1]} · ${k.nazwa} (${k.miasto}) · formacja ${s.taktyka.formacja} · treningi/tydz. ${s.treningiTydzien ?? "standard"}`);
  cisza(() => {
    for (let t = 0; t < tygodnie; t++) {
      let g = 0;
      while (g++ < 8) {
        if (s.koniecSezonu) break;
        const d = dzisiaj(s);
        const mecz = dalejDzien(s);
        const r = s.raportyDni?.[0];
        if (r && d.typ !== "mecz") { out(`\n— ${r.data} · ${r.ikona} ${r.tytul}`); for (const w of r.wpisy) out(`  ${w}`); }
        if (mecz && d.typ === "mecz") { out(`\n— ${d.nazwa} · ⚽ mecz`); break; }
      }
    }
  });
}
