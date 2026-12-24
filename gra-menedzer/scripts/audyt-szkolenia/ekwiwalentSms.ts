// Audyt: ekwiwalent za wyszkolenie (uchwała Zarządu PZPN nr V/88, t.j. 29.04.2021 — ta sama treść w zał. 2A K-PZPN 2026/27)
// oraz szkoła mistrzostwa sportowego (rozporządzenie MEN z 27.03.2017, t.j. Dz.U. 2026 poz. 1534; Prawo oświatowe art. 137).
//   npx tsx scripts/audyt-szkolenia/ekwiwalentSms.ts [--ziarno 2026]
// Tabela zgodności i źródła: src/engine/ekwiwalentSms.README.md. Kontrole (✓/✗):
//  K1 tabela kwot rocznych (zał. 2A pkt 4): 3 kategorie wiekowe × 5 kategorii klubu (z gwiazdką V kat.).
//  K2 wiek: L od roku 12. do 21. urodzin; amortyzacja 22 l. 75%, 23 l. 50%, 24+ 0%; < 12 l. 0.
//  K3 wiele klubów szkolących: ekwiwalent tylko OSTATNIEMU klubowi i tylko za okres szkolenia w nim (art. 2 ust. 1 i 3), niepełny rok.
//  K4 V kat. → V kat. = 0 (art. 2 ust. 2a); klub V kat. pozyskujący z IV kat. lub wyższej — ×0,5.
//  K5 zespół rezerw (klub związany z klubem wyższej kategorii, art. 2 ust. 4) płaci wg mnożnika klubu głównego.
//  K6 po upływie 12 miesięcy od wygaśnięcia umowy — bez ekwiwalentu (art. 2 ust. 2d).
//  K7 jedna ścieżka: poza sezon.ts nikt nie liczy E = L × W × M sam (gracz i AI przez ekwiwalentKlubu).
//  S1 nabór do SMS wg prób sprawności (art. 137): najsłabszy w próbach nie trafia do SMS, każdy uczeń SMS zdał próby.
//  S2 efekt SMS na rozwój: składnik „szkoła mistrzostwa sportowego” w mnożniku akademii (MODEL +0,04).
//  S3 internat ucznia SMS spoza miejsca zamieszkania z mocy § 15 (bez polityki internatu klubu) i bez kosztu dla klubu.
//  S4 SMS tylko przy współpracy klubu ze szkołą (polityka.sms) — § 7 ust. 1 i 4 (umowa organu prowadzącego z klubem).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { ekwiwalentKlubu, ekwiwalentPZPN, rozpocznijKariere } from "../../src/engine/sezon";
import { ekwiwalentZaWyszkolenie } from "../../src/engine/transfery";
import { stanAkademii } from "../../src/engine/akademia";
import { rodzinaJuniora, szkolaJuniora, wynikProbSms, zdalProbySms } from "../../src/engine/akademia/zawodnik";
import { skladnikiRozwoju } from "../../src/engine/akademia/rozwoj";
import { miesiacFinansow } from "../../src/engine/akademia/finanse";
import { ksiega } from "../../src/engine/akademia/stan";
import type { Klub, StanGry, Zawodnik } from "../../src/engine/types";
import * as fs from "fs";
import * as path from "path";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const ZIARNO = Number(arg("--ziarno", "2026"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const E = ekwiwalentPZPN;

// ——— K1: tabela kwot rocznych (jeden pełny rok szkolenia w wieku w: wiekOd = w) ———
{
  // [nazwa kategorii, poziom w grze, nazwa ligi nabywcy, liga odstępującego, oczekiwane 12–14 / 15–18 / 19–21]
  const T: [string, number, string, string | undefined, number[]][] = [
    ["I Ekstraklasa ×6", 1, "Ekstraklasa", undefined, [3000, 12000, 18000]],
    ["II I liga ×3", 2, "Betclic 1. Liga", undefined, [1500, 6000, 9000]],
    ["II II liga ×3", 3, "Betclic 2. Liga", undefined, [1500, 6000, 9000]],
    ["III III liga ×1", 4, "Betclic 3. Liga", undefined, [500, 2000, 3000]],
    ["IV IV liga ×0,5", 5, "IV liga małopolska", undefined, [250, 1000, 1500]],
    ["IV klasa okręgowa ×0,5", 6, "Klasa okręgowa", undefined, [250, 1000, 1500]],
    ["V* klasa A od IV kat. ×0,5", 7, "Klasa A", "Klasa okręgowa", [250, 1000, 1500]],
    ["V klasa A od V kat. ×0", 7, "Klasa A", "Klasa B", [0, 0, 0]],
  ];
  const zle: string[] = [];
  for (const [n, p, l, o, oczek] of T) [13, 16, 20].forEach((w, i) => {
    const x = E(w, p, l, o, w); const e = Math.round(oczek[i] / 100) * 100; // gra zaokrągla do 100 zł (250 → 300)
    if (x !== e) zle.push(`${n}, ${w} l.: gra ${x}, zał. 2A ${oczek[i]}`);
  });
  ok("K1 tabela kwot rocznych (zał. 2A pkt 4)", !zle.length, zle.length ? zle.join("; ") : `${T.length * 3} komórek zgodnych (zaokrąglenie gry do 100 zł: 250 → 300)`);
}

// ——— K2: wiek i amortyzacja ———
{
  const p21 = 3 * 500 + 4 * 2000 + 3 * 3000; // 18 500 zł bazowo
  const P: [string, number, number][] = [
    ["11 l. → Ekstraklasa", E(11, 1, "Ekstraklasa"), 0],
    ["12 l. → Ekstraklasa", E(12, 1, "Ekstraklasa"), 3000],
    ["21 l. → Ekstraklasa", E(21, 1, "Ekstraklasa"), p21 * 6],
    ["22 l. → Ekstraklasa (75%)", E(22, 1, "Ekstraklasa"), p21 * 6 * 0.75],
    ["23 l. → I liga (50%)", E(23, 2, "Betclic 1. Liga"), p21 * 3 * 0.5],
    ["24 l. → Ekstraklasa (0%)", E(24, 1, "Ekstraklasa"), 0],
    ["25 l. → Ekstraklasa", E(25, 1, "Ekstraklasa"), 0],
  ];
  const zle = P.filter(([, x, e]) => x !== Math.round(e / 100) * 100).map(([n, x, e]) => `${n}: gra ${x}, V/88 ${e}`);
  ok("K2 wiek 12–21, amortyzacja 22/23/24", !zle.length, zle.length ? zle.join("; ") : `${P.length} przypadków (21 l. → Ekstraklasa ${E(21, 1, "Ekstraklasa")} zł)`);
}

// ——— K3: wiele klubów szkolących ———
{
  // zawodnik: klub A (12–15 l.), klub B (od 16 l.); przechodzi w wieku 20 lat do Ekstraklasy → płaci się TYLKO klubowi B
  const tylkoB = (3 * 2000 + 2 * 3000) * 6; // 16, 17, 18 l. → 3 × 2000; 19, 20 l. → 2 × 3000; × 6
  const xB = E(20, 1, "Ekstraklasa", undefined, 16);
  const pelny = E(20, 1, "Ekstraklasa");
  const polRoku = E(15, 4, "Betclic 3. Liga", undefined, 15.5); // dołączył w połowie roku 15. urodzin: 0,5 × 2000 × 1
  const zle: string[] = [];
  if (xB !== tylkoB) zle.push(`klub B (16–20 l.): gra ${xB}, V/88 ${tylkoB}`);
  if (!(pelny > xB)) zle.push(`pełne szkolenie od 12 l. (${pelny}) nie większe niż od 16 l. (${xB})`);
  if (polRoku !== 1000) zle.push(`niepełny rok (L = 0,5): gra ${polRoku}, V/88 1000`);
  ok("K3 wiele klubów: tylko ostatni klub, tylko jego okres (art. 2 ust. 1, 3)", !zle.length, zle.length ? zle.join("; ") : `klub B ${xB} zł (cały okres 12–20 l. byłby ${pelny} zł); L = 0,5 roku → ${polRoku} zł`);
}

// ——— K4: klasy V kategorii ———
{
  const zle: string[] = [];
  for (const [nab, odst] of [["Klasa A", "Klasa B"], ["Klasa B", "Klasa A"], ["Klasa C", "Klasa B"]]) if (E(19, 8, nab, odst) !== 0) zle.push(`${odst} → ${nab} ≠ 0`);
  for (const odst of ["Klasa okręgowa", "IV liga śląska", "Betclic 3. Liga"]) { const x = E(19, 8, "Klasa A", odst), e = Math.round((3 * 500 + 4 * 2000 + 3000) * 0.5 / 100) * 100; if (x !== e) zle.push(`${odst} → klasa A: ${x} ≠ ${e}`); }
  ok("K4 V kat. → V kat. = 0; V kat. z IV+ ×0,5 (art. 1 ust. 5, art. 2 ust. 2a)", !zle.length, zle.length ? zle.join("; ") : "3 przejścia V→V = 0, 3 przejścia IV+→V ×0,5");
}

// ——— K5 / K6 na małym stanie (kluby i ligi) ———
{
  const ligi = [{ nazwa: "Ekstraklasa", poziom: 1 }, { nazwa: "Betclic 1. Liga", poziom: 2 }, { nazwa: "Betclic 2. Liga", poziom: 3 }, { nazwa: "Betclic 3. Liga", poziom: 4 }];
  const kl = (id: string, nazwa: string, poziom: number, rezerwaDla?: string) => ({ id, nazwa, poziom, rezerwaDla, kasa: 0, zawodnicy: [] } as unknown as Klub);
  const s = { sezon: 2026, mojKlub: "M", ligi, kluby: { G: kl("G", "Fikcja Główna", 1), R: kl("R", "Fikcja Główna II", 4, "G"), M: kl("M", "Moja Drużyna", 4), S: kl("S", "Szkółka Zielona", 4) } } as unknown as StanGry;
  const z = { id: "z1", wiek: 19, klubId: "S", kariera: [{ klub: "Szkółka Zielona", od: 2019, do: null, mecze: 0, gole: 0 }] } as unknown as Zawodnik;
  const rez = ekwiwalentKlubu(s, z, s.kluby.R), glowny = ekwiwalentKlubu(s, z, s.kluby.G), zwykly = ekwiwalentKlubu(s, z, s.kluby.M);
  ok("K5 rezerwy klubu wyższej kategorii płacą jego mnożnik (art. 2 ust. 4)", rez === glowny && rez > zwykly, `rezerwy Ekstraklasy w III lidze ${rez} zł = klub główny ${glowny} zł (zwykły klub III ligi ${zwykly} zł)`);
  // K6: wolny zawodnik — umowa w klubie odstępującym skończyła się w sezonie 2025 (≤ 12 mies.) albo 2023 (> 12 mies.)
  const wolny = (doS: number) => ({ id: "z2", wiek: 19, kariera: [{ klub: "Szkółka Zielona", od: 2019, do: doS, mecze: 0, gole: 0 }] } as unknown as Zawodnik);
  const swiezy = ekwiwalentZaWyszkolenie(s, wolny(2025)).kwota, stary = ekwiwalentZaWyszkolenie(s, wolny(2023)).kwota;
  ok("K6 po upływie 12 miesięcy bez ekwiwalentu (art. 2 ust. 2d)", swiezy > 0 && stary === 0, `odszedł w sezonie 2025 → ${swiezy} zł; w 2023 (ponad 12 mies.) → ${stary} zł`);
}

// ——— K7: jedna ścieżka ———
{
  const KAT = path.join(__dirname, "../../src/engine");
  const pliki: string[] = []; const chodz = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) chodz(p); else if (/\.tsx?$/.test(f)) pliki.push(p); } }; chodz(KAT);
  const obcy = pliki.filter((p) => !p.endsWith(path.join("engine", "sezon.ts")) && /ekwiwalentPZPN\(/.test(fs.readFileSync(p, "utf8").replace(/\/\/.*$/gm, "")));
  const wlasneM = pliki.filter((p) => /\b(500|2000|2_000)\b[^\n]*\b(2000|2_000|3000|3_000)\b[^\n]*ekwiwal/i.test(fs.readFileSync(p, "utf8")) && !p.endsWith("sezon.ts"));
  ok("K7 jedna ścieżka (gracz i AI przez ekwiwalentKlubu w sezon.ts)", !obcy.length && !wlasneM.length, obcy.length || wlasneM.length ? `wzór poza sezon.ts: ${[...obcy, ...wlasneM].map((p) => path.relative(KAT, p)).join(", ")}` : `${pliki.length} plików silnika — tylko sezon.ts liczy E = L × W × M`);
}

// ——— SMS na prawdziwym świecie ———
ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt SMS", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga = s.ligi[2]; rozpocznijKariere(s, [...liga.kluby].sort()[ZIARNO % liga.kluby.length]);
const k = s.kluby[s.mojKlub]; const st = stanAkademii(s)!;
st.polityka.sms = true; st.polityka.internat = false;
const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
{
  const pos = [...jun].sort((a, b) => wynikProbSms(a) - wynikProbSms(b));
  const najslabszy = pos[0], wSms = jun.filter((z) => szkolaJuniora(s, z, st).typ === "sms");
  const bezProb = wSms.filter((z) => !zdalProbySms(s, z, k));
  ok("S1 nabór do SMS wg prób sprawności (art. 137 Prawa oświatowego)", jun.length >= 3 && !zdalProbySms(s, najslabszy, k) && szkolaJuniora(s, najslabszy, st).typ !== "sms" && !bezProb.length,
    `${jun.length} juniorów ${k.nazwa}, w SMS ${wSms.length}; najsłabszy w próbach (${wynikProbSms(najslabszy).toFixed(1)}) — ${szkolaJuniora(s, najslabszy, st).typ}; uczniowie SMS bez zdanych prób: ${bezProb.length}`);
  const zSms = wSms[0];
  const sk = zSms ? skladnikiRozwoju(s, zSms, st, 10).find((x) => /mistrzostwa sportowego/.test(x.nazwa)) : undefined;
  ok("S2 SMS w rozwoju juniora (MODEL +0,04)", !!sk && sk.wplyw > 0, sk ? `${zSms!.imie} ${zSms!.nazwisko}: „${sk.nazwa}” ${sk.wplyw > 0 ? "+" : ""}${sk.wplyw}` : "brak ucznia SMS ze składnikiem rozwoju");
  // S3: każdy uczeń SMS ≥ 35 km od domu mieszka w internacie mimo wyłączonej polityki internatu; klub nie płaci.
  // Gwarantowany przypadek: uczeń SMS „z daleka” (miejscowość rodzinna przestawiona na odległe miasto).
  if (zSms && rodzinaJuniora(s, zSms, st).km < 35) for (const m of ["Gdańsk", "Szczecin", "Białystok", "Poznań", "Wrocław", "Warszawa", "Lublin", "Rzeszów"]) {
    const stare = zSms.tal; zSms.tal = { ...(zSms.tal ?? {}), m } as typeof zSms.tal;
    if (rodzinaJuniora(s, zSms, st).km >= 35 && szkolaJuniora(s, zSms, st).typ === "sms") break; zSms.tal = stare;
  }
  const daleko = wSms.filter((z) => rodzinaJuniora(s, z, st).km >= 35), bezInternatu = daleko.filter((z) => !rodzinaJuniora(s, z, st).internat);
  const nieSmsDaleko = jun.filter((z) => szkolaJuniora(s, z, st).typ !== "sms" && rodzinaJuniora(s, z, st).km >= 35 && rodzinaJuniora(s, z, st).internat);
  const przed = ksiega(st, s.sezon).internat; miesiacFinansow(s, st); const koszt = ksiega(st, s.sezon).internat - przed;
  ok("S3 internat ucznia SMS z § 15 (szkoła, nie klub)", daleko.length > 0 && !bezInternatu.length && !nieSmsDaleko.length && koszt === 0,
    `uczniowie SMS ≥ 35 km: ${daleko.length} (bez internatu: ${bezInternatu.length}); spoza SMS w internacie bez polityki klubu: ${nieSmsDaleko.length}; koszt internatu dla klubu ${koszt} zł`);
  st.polityka.sms = false;
  const poWylaczeniu = jun.filter((z) => szkolaJuniora(s, z, st).typ === "sms").length;
  ok("S4 SMS tylko przy współpracy klubu ze szkołą (§ 7 ust. 1 i 4)", poWylaczeniu === 0, `po wyłączeniu współpracy uczniów SMS: ${poWylaczeniu}`);
}

const zle = wyn.filter((x) => !x).length;
log(`\n${wyn.length - zle}/${wyn.length} ✓${zle ? ` — ${zle} ✗` : ""}`);
process.exit(zle ? 1 : 0);
