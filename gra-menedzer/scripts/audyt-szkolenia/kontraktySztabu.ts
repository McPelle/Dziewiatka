// Audyt KONTRAKTÓW SZTABU (sesja 5, 2.1.20): umowy i przedłużenia sztabu przez N sezonów — klub gracza (bierny) i kluby AI.
//   npx tsx scripts/audyt-szkolenia/kontraktySztabu.ts [--sezony 10] [--ziarno 2026] [--poziom 2]
// Kontrole (✓/✗):
//  S1 po przełomie sezonu nikt nie pracuje na wygasłej umowie (Klub.sztab: kontraktDo < sezon; personel: umowaDo < sezon).
//  S2 kluby AI: etaty sztabu nie pustoszeją (przedłużenia i rotacje) — średnio ≥ 90% obsady ze startu.
//  S3 pensje > 0, wiek pracownika etatowego < 64 (emerytura), personel < 75.
//  S4 klub gracza bierny: dyrektor sportowy przedłuża/rotuje (reguła AI) — etaty ≥ 90% obsady ze startu; z --sam (gracz
//     prowadzi kadry sam) wygasłe etaty zostają wakatami dla gracza (dawne zachowanie).
//  S5 spójność: etat z Klub.sztab ma lustro w personelu (rdzen) z tą samą datą końca umowy i pensją.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { personelOdczyt } from "../../src/engine/generatorSztabu/stan";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("--sezony", "10")), ZIARNO = Number(arg("--ziarno", "2026")), POZIOM = Number(arg("--poziom", "2"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };

ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt kontraktów sztabu", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga = s.ligi[POZIOM - 1]; rozpocznijKariere(s, [...liga.kluby].sort()[ZIARNO % liga.kluby.length]);
const SAM = process.argv.includes("--sam"); if (SAM) s.kadrySam = true; // --sam: gracz prowadzi kadry sam (bez dyrektora sportowego)
const etatyAI = () => { let n = 0; for (const k of Object.values(s.kluby)) if (k.id !== s.mojKlub && k.sztab) n += Object.values(k.sztab).filter(Boolean).length; return n; };
const ai0 = etatyAI(), moj0 = Object.values(s.kluby[s.mojKlub].sztab ?? {}).filter(Boolean).length, per0 = personelOdczyt(s)?.osoby.length ?? 0;
const zleS1: string[] = [], zleS3: string[] = [], zleS5: string[] = []; const przebieg: string[] = []; let aiMin = 1;
for (let sez = 0; sez < SEZONY; sez++) {
  let d = 0;
  while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
  nowySezon(s);
  for (const k of Object.values(s.kluby)) for (const [rola, p] of Object.entries(k.sztab ?? {})) {
    if (!p) continue;
    if (p.kontraktTyp !== "amator" && p.kontraktDo != null && p.kontraktDo < s.sezon) zleS1.push(`${k.nazwa}/${rola} do ${p.kontraktDo}`);
    if (!(p.pensja > 0)) zleS3.push(`${k.nazwa}/${rola} pensja ${p.pensja}`);
    if ((p.wiek ?? 0) >= 64) zleS3.push(`${k.nazwa}/${rola} ${p.wiek} l.`);
  }
  const st = personelOdczyt(s);
  for (const c of st?.osoby ?? []) {
    if (c.umowaDo != null && c.umowaDo < s.sezon) zleS1.push(`personel ${c.rola} do ${c.umowaDo}`);
    if (c.wiek >= 75) zleS3.push(`personel ${c.rola} ${c.wiek} l.`);
    if (c.rdzen) { const p = s.kluby[s.mojKlub].sztab?.[c.rdzen];
      if (!p) zleS5.push(`s${s.sezon} ${c.rola}: brak etatu ${c.rdzen}`);
      else if (p.kontraktDo !== c.umowaDo || p.pensja !== c.pensja) zleS5.push(`s${s.sezon} ${c.rola}: umowa ${p.kontraktDo}/${c.umowaDo}, pensja ${p.pensja}/${c.pensja}`); }
  }
  const ai = etatyAI(); aiMin = Math.min(aiMin, ai / Math.max(1, ai0));
  przebieg.push(`s${s.sezon}: etaty gracza ${Object.values(s.kluby[s.mojKlub].sztab ?? {}).filter(Boolean).length}/${moj0}, personel ${st?.osoby.length ?? 0}/${per0}, AI ${Math.round((100 * ai) / ai0)}%`);
}
log("  " + przebieg.join(" | "));
ok("S1 brak pracy na wygasłej umowie", !zleS1.length, zleS1.length ? `${zleS1.length}: ${zleS1.slice(0, 4).join(", ")}` : `${SEZONY} przełomów sezonu`);
ok("S2 kluby AI: obsada etatów trzyma się (≥ 90%)", aiMin >= 0.9, `minimum ${Math.round(aiMin * 100)}% obsady ze startu`);
ok("S3 pensje i wiek", !zleS3.length, zleS3.length ? `${zleS3.length}: ${zleS3.slice(0, 4).join(", ")}` : "pensje > 0, etaty < 64 l., personel < 75 l.");
const koniec = Object.values(s.kluby[s.mojKlub].sztab ?? {}).filter(Boolean).length;
ok(SAM ? "S4 gracz prowadzi kadry sam: wakaty zostają dla gracza" : "S4 klub gracza bierny: dyrektor sportowy utrzymuje etaty (≥ 90%)", SAM ? koniec < moj0 : koniec >= Math.ceil(moj0 * 0.9), `${moj0} → ${koniec} etatów, personel ${per0} → ${personelOdczyt(s)?.osoby.length ?? 0} (wakatów bez decyzji gracza: ${Math.max(0, moj0 - koniec)})`);
ok("S5 lustro etatu w personelu (umowa, pensja)", !zleS5.length, zleS5.length ? `${zleS5.length}: ${zleS5.slice(0, 4).join("; ")}` : "zgodne co sezon");
log(wyn.every(Boolean) ? "OK — audyt kontraktów sztabu" : `BŁĘDY: ${wyn.filter((x) => !x).length}`);
