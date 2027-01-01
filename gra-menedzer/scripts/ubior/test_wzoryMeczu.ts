// SK1: wzór z danych = wzór na koszulce w meczu, w trzech dyscyplinach (kluby Europy i Polski, kadry, hala, plaża), także w nowym meczu 3D. Droga jak na boisku: dane → dobór strojów meczu →
// komplet ławki (maluje pierwszy) i zawodnika → projektZOpcji. Dotąd sceny brały uproszczony `wzor` i obręcze, szarfa, połówki, szachownica i prążki wychodziły gładkie.   npx tsx scripts/ubior/tester.ts wzoryMeczu
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { REPREZENTACJE } from "../../src/data/reprezentacje-zagraniczne/kraje";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { kompletDoGry } from "../../src/engine/klubyEuropejskieRealne";
import { zarejestrujStrojeEuro } from "../../src/engine/klubyEuropejskieRealne/gosc";
import { kompletyZ } from "../../src/engine/reprezentacjeZagraniczne";
import { strojeRywalaZ, wczytajStrojeRywali } from "../../src/engine/reprezentacjeZagraniczne/stroje";
import { strojeMeczuFP } from "../../src/ui/futsalPlaza/strojeFP";
import { dobierzStroje, kity, pelnyWzor, type Kit } from "../../src/ui/strojeDane";
import { projektZOpcji } from "../../src/ui/three/wzorStroju";
import type { Klub } from "../../src/engine/types";

/** Wzór, który dostaje malarz tekstury: zawodnik (MeczGrany3D → ubiorPostaci) i ławka (ludzie.kompletRezerwowego). */
const naBoisku = (k: Kit) => projektZOpcji({ baza: k.baza, dodatek: k.dodatek, wzor: pelnyWzor(k), spodenki: k.spodenki ?? k.dodatek, getry: k.getry ?? k.baza }).wzor;
let kompletRezerwowego: (typeof import("../../src/ui/three/otoczenieNowejSceny/ludzie"))["kompletRezerwowego"];
const naLawce = (k: Kit) => { const x = kompletRezerwowego({ dom: { pole: k, br: k }, gosc: { pole: k, br: k } } as never, "dom", false, k as never) as { wzor?: string; wzorSvg?: string }; return x.wzorSvg ?? x.wzor ?? "jednolity"; };
/** Prawdziwe stroje hali i plaży (src/data/strojeHali.ts) — gdy gałąź je ma; bez nich kluby dostają dobór 11 × 11. */
type SpisHali = Record<string, { pole: readonly (readonly [string, string, string, string, string?])[] }>;
const spisHali = async (): Promise<[SpisHali, SpisHali]> => { const plik = "../../src/data/strojeHali"; try { const m = await import(plik) as { STROJE_HALI: SpisHali; STROJE_PLAZY: SpisHali }; return [m.STROJE_HALI, m.STROJE_PLAZY]; } catch { return [{}, {}]; } };

export async function sprawdzWzoryMeczu(ok: (w: boolean, opis: string) => void): Promise<string> {
  await import("../naszywki-meczu/atrapaRN"); // moduły UI ławki sięgają po react-native
  const g = globalThis as { document?: unknown }, atrapa = g.document; delete g.document; // inne testy zostawiają atrapę przeglądarki bez getElementById — moduły UI mają się wczytać jak w Node
  try { ({ kompletRezerwowego } = await import("../../src/ui/three/otoczenieNowejSceny/ludzie")); } finally { if (atrapa !== undefined) g.document = atrapa; }
  const zle: string[] = [], n = { pole: 0, hala: 0, plaza: 0, kadry: 0 }, wzory = new Set<string>();
  const porownaj = (kto: string, maByc: string, k: Kit, gr: keyof typeof n): void => { n[gr]++; wzory.add(maByc); if (naBoisku(k) !== maByc || naLawce(k) !== maByc) zle.push(`${kto}: dane ${maByc}, boisko ${naBoisku(k)}, ławka ${naLawce(k)}`); };
  // 11 × 11: kluby Europy — ten sam dobór co w meczu (gospodarz w domowym)
  const E = klubyEuropejskie().filter((k) => k.stroje?.domowy && !STROJE_KLUBOW[k.nazwa]); for (const k of E) zarejestrujStrojeEuro(k.nazwa, k.stroje);
  E.forEach((k, i) => { const st = dobierzStroje({ id: "a", nazwa: k.nazwa } as Klub, { id: "b", nazwa: E[(i + 1) % E.length].nazwa } as Klub, "dom"), d = ([k.stroje!.domowy, k.stroje!.wyjazdowy, k.stroje!.trzeci]).filter(Boolean).find((x) => x!.koszulka === st.dom.pole.baza && (x!.kolor2 ?? st.dom.pole.dodatek) === st.dom.pole.dodatek); if (d) porownaj(k.nazwa, kompletDoGry(d, "").wzor, st.dom.pole, "pole"); });
  // polskie kluby: każdy komplet z pola ze słownika
  for (const [nazwa, L] of Object.entries(STROJE_KLUBOW)) { if (E.some((k) => k.nazwa === nazwa)) continue; for (const k of kity({ nazwa }).pole) { const te = L.filter((x) => x.baza === k.baza && x.dodatek === k.dodatek && k.prawdziwy), d = te.find((x) => x.wzor === k.wzor) ?? te[0]; /* dwa komplety w tych samych barwach: gładki i w pasy */ if (d) porownaj(nazwa, pelnyWzor(d as { wzor: string; wzorSvg?: string }), k, "pole"); } }
  // kadry: komplety świata → słownik strojów gry jak w swiat3d.ts (prosty wzór w `wzor`, reszta w `wzorSvg`)
  for (const [kraj, r] of Object.entries(REPREZENTACJE)) for (const x of kompletyZ(r, "A").slice(0, 3)) { const prosty = ["jednolity", "pasy", "rekaw"].includes(x.wzor); porownaj(kraj, x.wzor, { baza: x.baza, dodatek: x.dodatek, nazwa: x.nazwa, wzor: prosty ? x.wzor : "jednolity", ...(prosty ? {} : { wzorSvg: x.wzor }), spodenki: x.spodenki, getry: x.getry } as Kit, "kadry"); }
  // hala i plaża: mecz każdej pary sąsiednich klubów ze spisu i każdej pary sąsiednich kadr
  const [SH, SP] = await spisHali(); await wczytajStrojeRywali();
  for (const [S, dysc] of [[SH, "futsal"], [SP, "plaza"]] as const) { const N = Object.keys(S), gr = dysc === "futsal" ? "hala" : "plaza"; N.forEach((a, i) => { const b = N[(i + 1) % N.length], st = strojeMeczuFP([a, b], dysc === "futsal" ? "Futsal Ekstraklasa" : "Ekstraklasa piłki plażowej", 1, dysc); if (!st) return void zle.push(`${a}–${b}: brak strojów meczu`);
    for (const [kto, k] of [[a, st.dom.pole], [b, st.gosc.pole]] as const) { const d = S[kto].pole.find((x) => x[0] === k.baza && x[1] === k.dodatek); if (d) porownaj(`${kto} (${dysc})`, d[4] ?? "jednolity", k, gr); } });
    const C = Object.keys(REPREZENTACJE).filter((n) => strojeRywalaZ(n, "A")); C.forEach((a, i) => { const b = C[(i + 1) % C.length], st = strojeMeczuFP([a, b], "mecz międzypaństwowy", 1, dysc); if (!st) return void zle.push(`${a}–${b}: brak strojów meczu`);
      for (const [kto, k] of [[a, st.dom.pole], [b, st.gosc.pole]] as const) { const r = strojeRywalaZ(kto, "A")!, d = [r.dom, r.wyj, r.trzeci].find((x) => x && x.baza === k.baza && (x.dodatek ?? x.spodenki) === k.dodatek && x.spodenki === k.spodenki); if (d) porownaj(`${kto} (${dysc})`, d.wzor ?? "jednolity", k, gr); } }); }
  ok(!zle.length, `wzór z danych nie dochodzi na koszulkę: ${zle.length} (${zle.slice(0, 6).join("; ")})`);
  ok(n.pole > 600 && n.kadry > 600 && n.hala > 200 && n.plaza > 200 && ["poziome", "szarfa", "polowki", "szachownica", "pasy", "rekaw", ...E.map((k) => kompletDoGry(k.stroje!.domowy!, "").wzor as string)].every((w) => wzory.has(w)), `za mało sprawdzonych strojów albo wzorów: ${JSON.stringify(n)}, ${[...wzory].join(", ")}`);
  // sceny: kod boiska, ławki, szatni i starego meczu podaje pełny wzór; nowy mecz (src/ui/mecz2 — kopie z narzędzia wloz-do-gry) — gdy jest w repozytorium
  const UI = path.resolve(__dirname, "../../src/ui"), N2 = path.join(UI, "mecz2/ekrany/ui"), W = [["mecz3d/MeczGrany3D.tsx", /pelnyWzor\(kit\)/g, 2], ["mecz3d/ubiorPostaci.ts", /kit\.wzorSvg \?\? k\.kit\.wzor/g, 1], ["three/otoczenieNowejSceny/ludzie.ts", /wzorSvg: \(kz as/g, 1]] as const;
  // słabszy telefon nie ma malowanego projektu: wzór liczy shader koszulki (wzorWShaderze.ts) — każdy wzór z danych ma tam swój numer i swoją gałąź, a scena podaje pełny wzór
  const { kodWzoru, WZOR_STROJU_GLSL } = await import("../../src/ui/three/wzorWShaderze"), bezKodu = [...wzory].filter((w) => w !== "jednolity" && !kodWzoru(w)), kody = new Set([...wzory].map(kodWzoru));
  ok(!bezKodu.length && kody.size >= 7 && (WZOR_STROJU_GLSL.match(/if \(w </g) ?? []).length === 8 && /if \(w > 10\.5\)/.test(WZOR_STROJU_GLSL) && /wzor: pelnyWzor\(kit\) as/.test(readFileSync(path.join(UI, "mecz3d/MeczGrany3D.tsx"), "utf8")), `wzór bez malowania w shaderze (słaby telefon pokaże gładką koszulkę): ${bezKodu.join(", ")}`);
  // brzegi pasów i rękawów wygładza piksel (bez ząbków w zbliżeniu): materiał i jego odmiana z daleka biorą wspólne funkcje, bez twardego progu
  const MP = readFileSync(path.join(UI, "three/pilkarzModel.ts"), "utf8"); ok((MP.match(/pasyPionowe\(v/g) ?? []).length === 2 && (MP.match(/polaRekawow\(/g) ?? []).length === 2 && !/fract\(v\w+\.x \/ 0\.112/.test(MP) && (WZOR_STROJU_GLSL.match(/fwidth\(/g) ?? []).length >= 5 && !/step\(0\.0, x\)|mod\(floor/.test(WZOR_STROJU_GLSL), "wzór koszulki na słabszym telefonie ma twarde (ząbkowane) brzegi barw");
  const brak = [UI, N2].flatMap((kat) => W.filter(([f]) => existsSync(path.join(kat, f))).filter(([f, re, ile]) => (readFileSync(path.join(kat, f), "utf8").match(re) ?? []).length < ile).map(([f]) => path.relative(UI, path.join(kat, f))));
  ok(!brak.length, `scena meczu bierze uproszczony wzór koszulki: ${brak.join(", ")}${brak.some((f) => f.startsWith("mecz2")) ? " — uruchom public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs" : ""}`);
  return `WZORY W MECZU: 11 × 11 ${n.pole}, kadry ${n.kadry}, hala ${n.hala}, plaża ${n.plaza}; wzorów ${wzory.size}; nowy mecz: ${existsSync(N2) ? "sprawdzony" : "brak w tej gałęzi"}`;
}
