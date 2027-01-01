// SK1: hala i plaża — każdy klub i każda kadra ma 3 komplety z pola i 3 bramkarskie; do każdego kompletu z pola jest bramkarski, który się z nim nie zlewa; w meczu bramkarz
// odróżnia się od obu drużyn i od sędziów (jak pkt 71 parytetu dla 11 × 11; przepisy: źródła przy ui/futsalPlaza/strojeFP.ts).   npx tsx scripts/ubior/tester.ts kompletyFP
import { existsSync, readFileSync } from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import { EWC, FEDERACJE_FUTSAL, FEDERACJE_PLAZA, GRUPA_PIASTA_2026, ZGLOSZENIA_UFCL_2026, zgloszeniaEWC, zgloszeniaUFCL } from "../../src/engine/futsalPlaza/europa";
import { KLUBY_FE_2026, KLUBY_FI_2026, KLUBY_FII_2026, KLUBY_FZPN_2026, KLUBY_PE_2026 } from "../../src/engine/futsalPlaza/kluby2026";
import { KANDYDACI_EURO_2030, KOBIETY_ELITARNA_2027, MS_GLOWNA_2028, POZA_UEFA_FUTSAL, POZA_UEFA_PLAZA, U19_GLOWNA_2027, UEFA_FUTSAL } from "../../src/engine/futsalPlaza/reprezentacje";
import type { Klub } from "../../src/engine/types";
import { kity, zlewaSie, zlewaSieBr } from "../../src/ui/strojeDane";
import { STROJE_HALI, STROJE_PLAZY } from "../../src/data/strojeHali";
import { kompletyKadryFP, kompletyKlubuFP, strojeMeczuFP } from "../../src/ui/futsalPlaza/strojeFP";
export async function sprawdzKompletyFP(ok: (w: boolean, opis: string) => void): Promise<string> { // dwa razy: zanim wczytają się dane strojów kadr (barwy flagi) i po wczytaniu
  sprawdz((w, o) => ok(w, `przed wczytaniem danych — ${o}`)); await (await import("../../src/engine/reprezentacjeZagraniczne/stroje")).wczytajStrojeRywali(); return sprawdz(ok); }
function sprawdz(ok: (w: boolean, opis: string) => void): string {
  const s = nowaGra("KompletyFP"), kluby = new Set<string>(), kadry = new Set<string>(), dod = (x: unknown): void => { if (typeof x === "string") kadry.add(x.replace(/\*$/, "")); else if (Array.isArray(x)) x.forEach(dod); };
  for (const l of [KLUBY_FE_2026, KLUBY_PE_2026, ...[KLUBY_FI_2026, KLUBY_FII_2026, KLUBY_FZPN_2026].flatMap((o) => Object.values(o))]) for (const k of l) kluby.add(k.nazwa);
  for (const kod of ["fEkstra", "fI", "pEkstra", "pI"]) for (const rok of [s.sezon, s.sezon + 1]) for (const d of ligaFP(s, kod, rok, undefined)?.druzyny ?? []) kluby.add(d.nazwa);
  for (const g of GRUPA_PIASTA_2026) kluby.add(g.nazwa); for (const g of ZGLOSZENIA_UFCL_2026 as { nazwa?: string }[]) if (g.nazwa) kluby.add(g.nazwa); for (const d of [...zgloszeniaUFCL(s, s.sezon), ...zgloszeniaEWC(s, s.sezon)]) kluby.add(d.nazwa); void EWC;
  [FEDERACJE_FUTSAL, FEDERACJE_PLAZA, UEFA_FUTSAL, KANDYDACI_EURO_2030, KOBIETY_ELITARNA_2027, MS_GLOWNA_2028, U19_GLOWNA_2027, POZA_UEFA_FUTSAL, POZA_UEFA_PLAZA, "Polska"].forEach(dod);
  const zle: Record<string, string[]> = { kluby: [], kadry: [] }, zrodlo = { prawdziwe: 0, wlasne: 0 };
  const spr = (gr: "kluby" | "kadry", n: string, k: ReturnType<typeof kity> | null) => { if (!k) return void zle[gr].push(`${n}: brak kompletów`); if (k.pole.length !== 3 || k.bramkarz.length !== 3) zle[gr].push(`${n}: ${k.pole.length} + ${k.bramkarz.length}`);
    for (const p of k.pole) if (!k.bramkarz.some((b) => !zlewaSieBr(b, p))) zle[gr].push(`${n}: ${p.nazwa} ${p.baza} bez kontrastującego bramkarskiego`); for (const b of k.bramkarz) if (k.pole.some((p) => p.baza === b.baza && p.dodatek === b.dodatek && p.wzor === b.wzor)) zle[gr].push(`${n}: bramkarski ${b.baza} jak strój z pola`);
    if (gr === "kluby") for (const x of [...k.pole, ...k.bramkarz]) zrodlo[x.prawdziwy ? "prawdziwe" : "wlasne"]++; };
  for (const n of kluby) { for (const d of ["futsal", "plaza"] as const) spr("kluby", n, kompletyKlubuFP(n, d)); spr("kluby", n, kity({ nazwa: n } as Klub)); } for (const n of kadry) spr("kadry", n, kompletyKadryFP(n));
  let par = 0; const mecz = (a: string, b: string, l: string, dysc: "futsal" | "plaza") => { par++; const st = strojeMeczuFP([a, b], l, 1, dysc), z = (o: string) => (zle.mecze ??= []).push(`${a}–${b}: ${o}`); if (!st) return z("brak strojów");
    for (const g of [st.dom.br, st.gosc.br]) { for (const p of [st.dom.pole, st.gosc.pole]) if (zlewaSieBr(g, p)) z(`bramkarz ${g.baza} przy ${p.baza}`); if (zlewaSie(st.sedzia, g)) z(`sędzia ${st.sedzia.baza} przy bramkarzu ${g.baza}`); } if (zlewaSie(st.dom.pole, st.gosc.pole)) z("drużyny"); for (const p of [st.dom.pole, st.gosc.pole]) if (zlewaSie(st.sedzia, p)) z(`sędzia ${st.sedzia.baza} przy ${p.baza}`); };
  zle.mecze = []; for (const [L, l] of [[[...kluby], "Futsal Ekstraklasa"], [[...kadry], "Mistrzostwa świata"]] as const) L.forEach((a, i) => { for (const d of [1, 4, 9]) { const b = L[(i + d) % L.length]; if (a !== b) for (const dy of ["futsal", "plaza"] as const) mecz(a, b, l, dy); } });
  // SK1: każdy klub Futsal Ekstraklasy gra na hali w stroju ze zdjęć ligi (pierwszy komplet), a na plaży i w piłce 11-osobowej te stroje się nie pojawiają
  const bezHali = KLUBY_FE_2026.filter((k) => { const w = STROJE_HALI[k.nazwa], h = kompletyKlubuFP(k.nazwa, "futsal"); return !w?.pole.length || h.pole[0].baza !== w.pole[0][0] || h.pole.filter((x) => x.prawdziwy).length < w.pole.length || w.bramkarz.some(([b], i) => h.bramkarz[i]?.baza !== b) || JSON.stringify(kompletyKlubuFP(k.nazwa, "plaza")) !== JSON.stringify(kity({ nazwa: k.nazwa } as Klub)); }).map((k) => k.nazwa);
  const obce = [...Object.keys(STROJE_HALI).filter((n) => ![...KLUBY_FE_2026, ...[KLUBY_FI_2026, KLUBY_FII_2026].flatMap((o) => Object.values(o).flat())].some((k) => k.nazwa === n) || kompletyKlubuFP(n, "futsal").pole[0].baza !== STROJE_HALI[n].pole[0][0]), ...Object.keys(STROJE_PLAZY).filter((n) => !KLUBY_PE_2026.some((k) => k.nazwa === n) || kompletyKlubuFP(n, "plaza").pole[0].baza !== STROJE_PLAZY[n].pole[0][0])]; ok(!obce.length, `stroje hali i plaży bez klubu w lidze: ${obce.join(", ")}`);
  ok(strojeMeczuFP(["BSC Termy Poddębice", "Zgoda Chodecz BST"], "Ekstraklasa piłki plażowej", 1, "plaza")?.gosc.pole.baza === STROJE_PLAZY["Zgoda Chodecz BST"].pole[0][0], "gość na plaży gra w prawdziwym stroju, gdy nie zlewa się z gospodarzem");
  { // SK1: herb na koszulce — obie Ekstraklasy komplet z plików; pozostałe kluby hali i plaży mają herb albo są na liście luk (bez herbu na stroju, nic nie zmyślamy)
    const H = readFileSync(new URL("../../src/data/herbyFutsal.ts", import.meta.url), "utf8"), luki = readFileSync(new URL("../../docs/LUKI_HALA_PLAZA.md", import.meta.url), "utf8");
    const plik = new Map([...H.matchAll(/^ {2}"([^"]+)": require\("([^"]+)"\)/gm)].map((m) => [m[1], m[2]])), wKodzie = (n: string) => H.includes(`"${n}"`), bez = [...KLUBY_FE_2026, ...KLUBY_PE_2026].filter((k) => !plik.has(k.nazwa) || !existsSync(new URL(`../../src/data/${plik.get(k.nazwa)}`, import.meta.url))).map((k) => k.nazwa);
    const reszta = [KLUBY_FI_2026, KLUBY_FII_2026, KLUBY_FZPN_2026].flatMap((o) => Object.values(o).flat()).map((k) => k.nazwa), zgubione = reszta.filter((n) => { const w = luki.split("\n").find((x) => x.startsWith(`| ${n} |`))?.split("|")[4]?.trim(); return w !== (wKodzie(n) ? "P" : "—"); });
    ok(!bez.length, `Ekstraklasa futsalu i plażowa — kluby bez herbu na koszulce: ${bez.join(", ")}`); ok(reszta.length > 50 && !zgubione.length, `herby niższych lig hali niezgodne z listą luk: ${zgubione.slice(0, 8).join(", ")}`);
    ok(/herb: herbDruzyny\(s, mecz\.nazwy\[sd\]\)/.test(readFileSync(new URL("../../src/ui/futsalPlaza/Mecz3DFP.tsx", import.meta.url), "utf8")), "herb drużyny trafia na koszulkę w meczu hali i plaży"); }
  ok(!bezHali.length, `Futsal Ekstraklasa bez stroju ze źródła: ${bezHali.join(", ")}`);
  ok(kluby.size > 150 && !zle.kluby.length, `kluby hali i plaży 3 + 3: ${zle.kluby.length} złych z ${kluby.size} (${zle.kluby.slice(0, 6).join("; ")})`);
  ok(kadry.size > 45 && !zle.kadry.length, `kadry hali i plaży 3 + 3: ${zle.kadry.length} złych z ${kadry.size} (${zle.kadry.slice(0, 6).join("; ")})`);
  ok(par > 600 && !zle.mecze.length, `mecze hali i plaży: ${zle.mecze.length} kolizji w ${par} parach (${zle.mecze.slice(0, 6).join("; ")})`);
  return `KOMPLETY 3 + 3 (HALA I PLAŻA): ${kluby.size} klubów, ${kadry.size} kadr, ${par} par; komplety klubów: ${zrodlo.prawdziwe} ze źródłem, ${zrodlo.wlasne} z barw klubu`;
}
