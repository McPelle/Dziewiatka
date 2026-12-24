// Audyt AKADEMII (sesja 5, 2.1.20): juniorzy klubu gracza przez N sezonów + ekwiwalent za wyszkolenie (PZPN V/88).
//   npx tsx scripts/audyt-szkolenia/akademia.ts [--sezony 3] [--ziarno 2026] [--poziom 4]
// Kontrole (✓/✗):
//  E1 przyrost: co sezon dochodzą nowi juniorzy (nabór), skład ≤ LIMIT_JUNIOROW.
//  E2 kategorie PZPN: junior starszy A (U-19) ≤ 19 lat, junior młodszy B (U-17) ≤ 17 — nikt w akademii ponad WIEK_MAKS_JUNIORA.
//  E3 zwolnieni i absolwenci, którzy nie zostali w klubie, ZNIKAJĄ: brak w s.zawodnicy i w żadnej liście klubu.
//  E5 bierny gracz: dyrektor akademii utrzymuje minimum U-17 i U-19 (minimumGrupyJuniorow — model gry).
//  E4 ekwiwalent V/88 (t.j. 2021): E = Σ W(wiek) × M(kategoria nabywcy) × redukcja(22: 75%, 23: 50%, 24+: 0).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { ekwiwalentPZPN, nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { LIMIT_JUNIOROW, WIEK_MAKS_JUNIORA, eligibleJun, minimumGrupyJuniorow, zwolnijJuniora } from "../../src/engine/juniorzy";
import { stanAkademii } from "../../src/engine/akademia";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("--sezony", "3")), ZIARNO = Number(arg("--ziarno", "2026")), POZIOM = Number(arg("--poziom", "4"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };

// ——— E4: ekwiwalent (przykłady liczone ręcznie z tabeli V/88) ———
{
  const W = (w: number) => (w <= 14 ? 500 : w <= 18 ? 2000 : 3000);
  const suma = (wiek: number) => { let x = 0; for (let w = 12; w <= Math.min(21, wiek); w++) x += W(w); return x; };
  const przyp: [number, number, string, number][] = [
    [21, 1, "Ekstraklasa", suma(21) * 6], [18, 2, "Betclic 1. Liga", suma(18) * 3], [19, 4, "Betclic 3. Liga", suma(19) * 1],
    [22, 1, "Ekstraklasa", suma(21) * 6 * 0.75], [23, 3, "Betclic 2. Liga", suma(21) * 3 * 0.5], [24, 1, "Ekstraklasa", 0], [16, 9, "Klasa A", 0],
  ];
  const zle = przyp.filter(([w, p, l, e]) => ekwiwalentPZPN(w, p, l) !== Math.round(e / 100) * 100)
    .map(([w, p, l, e]) => `${w} l. → ${l}: gra ${ekwiwalentPZPN(w, p, l)}, V/88 ${e}`);
  ok("E4 ekwiwalent za wyszkolenie (V/88)", !zle.length, zle.length ? zle.join("; ") : `${przyp.length} przypadków zgodnych (np. 21 l. → Ekstraklasa ${ekwiwalentPZPN(21, 1, "Ekstraklasa")} zł)`);
}

ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt akademii", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga = s.ligi[POZIOM - 1]; rozpocznijKariere(s, [...liga.kluby].sort()[ZIARNO % liga.kluby.length]);
const wszystkieListy = (id: string) => Object.values(s.kluby).some((k) => k.zawodnicy.includes(id) || (k.juniorzy ?? []).includes(id));

let przyrostOk = true, limitOk = true, minOk = true, minOpis = "", wiekZle: string[] = [], znikZle: string[] = []; const opisy: string[] = [];
for (let sez = 0; sez < SEZONY; sez++) {
  if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
  const k = () => s.kluby[s.mojKlub];
  const przed = new Set(k().juniorzy ?? []);
  // zwolnienie jednego juniora przez gracza — musi zniknąć ze świata
  const doZw = [...przed].find((id) => s.zawodnicy[id]);
  if (doZw) { zwolnijJuniora(s, doZw); if (s.zawodnicy[doZw] || wszystkieListy(doZw)) znikZle.push(`zwolniony ${doZw}`); przed.delete(doZw); }
  let d = 0;
  while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
  nowySezon(s);
  const po = k().juniorzy ?? [];
  const nowi = po.filter((id) => !przed.has(id)).length, odeszli = [...przed].filter((id) => !po.includes(id));
  for (const id of odeszli) { const z = s.zawodnicy[id]; if (z && !wszystkieListy(id) && !z.klubId) znikZle.push(`odszedł ${id} wisi w świecie`); }
  for (const id of po) { const z = s.zawodnicy[id]; if (!z) { znikZle.push(`martwy wpis ${id} w k.juniorzy`); continue; }
    if (z.wiek > WIEK_MAKS_JUNIORA) wiekZle.push(`${id} ${z.wiek} l.`);
    if (!eligibleJun(z, "U19")) wiekZle.push(`${id} poza U-19`); }
  const mn = minimumGrupyJuniorow(stanAkademii(s)?.cert.poziom), u19t = po.filter((id) => (s.zawodnicy[id]?.wiek ?? 0) >= 18).length, u17t = po.length - u19t;
  if ((u17t < mn || u19t < mn) && po.length < LIMIT_JUNIOROW) { minOk = false; minOpis += ` s${s.sezon}: U-17 ${u17t}, U-19 ${u19t} < ${mn};`; }
  if (nowi <= 0) przyrostOk = false; if (po.length > LIMIT_JUNIOROW) limitOk = false;
  const u17 = po.filter((id) => s.zawodnicy[id] && eligibleJun(s.zawodnicy[id], "U17")).length;
  opisy.push(`s${s.sezon}: ${po.length} juniorów (U-17 ${u17}, U-19 ${po.length - u17}), nowi ${nowi}, odeszli ${odeszli.length}`);
}
log("  " + opisy.join(" | "));
ok("E1 przyrost juniorów co sezon, skład ≤ limit", przyrostOk && limitOk, `${opisy.join("; ")}; limit ${LIMIT_JUNIOROW}`);
ok("E5 dyrektor akademii: minimum U-17 i U-19 (bierny gracz)", minOk, minOpis || `obie grupy ≥ minimum po każdym przełomie sezonu`);
ok("E2 kategorie PZPN (A U-19, B U-17), wiek ≤ " + WIEK_MAKS_JUNIORA, !wiekZle.length, wiekZle.length ? wiekZle.slice(0, 5).join(", ") : "wszyscy juniorzy w wieku kategorii");
ok("E3 zwolnieni i odchodzący znikają", !znikZle.length, znikZle.length ? znikZle.slice(0, 5).join(", ") : "zwolniony usunięty ze świata, odchodzący absolwenci bez wiszących wpisów");
log(wyn.every(Boolean) ? "OK — audyt akademii" : `BŁĘDY: ${wyn.filter((x) => !x).length}`);
