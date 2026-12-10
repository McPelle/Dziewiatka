// Tester rozbudowy sztabu (#1153): hierarchia, liczebność wg szczebla, wymogi licencyjne PZPN, limity etatów i pułap płac,
// mierzalny wpływ (malejące zwroty), staże, obowiązek zastępstwa, sztaby klubów AI, migracja starego zapisu, brak NaN
// i brak angielskich wtrąceń w tekstach dla gracza.
//   npx tsx scripts/sztab-rozbudowa/tester.ts [probka|wplyw|migracja|sezony|wszystko] [--sezony N] [--ziarna 7,11]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapisZTekstu } from "../../src/ui/zapis";
import { poziomSztabu } from "../../src/engine/sztab";
import {
  BLEDY_SZTABU, DEF, ROLE, efektyPersonelu, limitRoli, nazwaKw, negocjuj, odpowiedzSztabu, personelKlubu, przydzielZadanie, rynekRoli, sportowy,
  stanPersonelu, tytulOsoby, widelki, wymogiPersonelu, wyslijNaStaz, stazeDla, zatrudnij, zwolnij, pulapPlac, przelicz, type CzlonekSztabu, type RolaPersonelu,
} from "../../src/engine/generatorSztabu";
import { nowyCzlonek, kontekstKlubu } from "../../src/engine/generatorSztabu/osoby";
import { GRUPY, grupyKlubu, kadraAkademii, kursTreneraGrupy, mnoznikGrupy, spelnia as spelniaGrupy, wkladTrenera, wplywGrupy, wymaganaGrupy, type TrenerGrupy } from "../../src/engine/generatorSztabu/akademiaKadra";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const tryb = argv.find((a) => !a.startsWith("--") && !/^[\d,]+$/.test(a)) ?? "wszystko";
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(opt("sezony", "2"));
const ZIARNA = opt("ziarna", "7").split(",").map(Number);
const log = (t = "") => process.stdout.write(t + "\n");
console.warn = () => {}; console.log = () => {};
let bledy = 0;
const blad = (t: string) => { bledy++; log(`  ✗ BŁĄD: ${t}`); };

const SZCZEBLE: [number, RegExp | null, string][] = [[1, null, "Ekstraklasa"], [2, null, "I liga"], [3, null, "II liga"], [4, null, "III liga"], [6, null, "okręgówka/V liga"], [8, /klasa B/i, "klasa B"]];
function start(ziarno: number, poz: number, re: RegExp | null, idx = 2): StanGry {
  ustawZiarno(ziarno + poz);
  const s = nowaGra("Tester Sztabu");
  const liga = s.ligi.find((l) => (re ? re.test(l.nazwa) : l.poziom === poz)) ?? s.ligi[Math.min(s.ligi.length - 1, poz - 1)];
  rozpocznijKariere(s, [...liga.kluby].sort()[idx % liga.kluby.length]);
  return s;
}

// angielskie wtrącenia w tekstach dla gracza (dopuszczalne: S&C w nazwie kwalifikacji, B2B jako forma umowy; „kitman”
// i „greenkeeper” to zadomowione w polskich klubach nazwy stanowisk)
const ANG = /\b(the|and|coach|staff|scout|manager(?! sportu)|physio|analyst|goalkeeper(?! [AB]\b)|fitness(?!\b)|team(?! manager)|head|data|report|match|player|training)\b/i;
const DOZW = /UEFA Goalkeeper [AB]|Team manager|team manager|instruktor fitness|S&C|Elite Youth|Youth B|UEFA Pro|Grassroots/;
function sprawdzTekst(t: string, gdzie: string) {
  if (/NaN|undefined|\[object/.test(t)) blad(`${gdzie}: zepsuty tekst „${t.slice(0, 120)}”`);
  const bez = t.replace(new RegExp(DOZW.source, "g"), "");
  if (ANG.test(bez)) blad(`${gdzie}: angielskie słowo w „${t.slice(0, 140)}”`);
}
function sprawdzOsobe(c: CzlonekSztabu, gdzie: string) {
  for (const [a, v] of Object.entries(c.atr)) if (!Number.isFinite(v) || v < 1 || v > 20) blad(`${gdzie}: ${c.nazwisko} atrybut ${a}=${v}`);
  if (!Number.isFinite(c.pensja) || c.pensja < 0) blad(`${gdzie}: ${c.nazwisko} pensja ${c.pensja}`);
  if (!Number.isFinite(c.dna)) blad(`${gdzie}: ${c.nazwisko} bez DNA`);
  for (const sm of c.smaczki) sprawdzTekst(sm.opis, `${gdzie} smaczek ${sm.kod}`);
  sprawdzTekst(`${c.imie} ${c.nazwisko} ${nazwaKw(c.rola, c.kw)} ${tytulOsoby(c)}`, gdzie);
}

function probka(ziarno: number) {
  log(`\n════════ PRÓBKA (ziarno ${ziarno}) ════════`);
  for (const [poz, re, et] of SZCZEBLE) {
    const s = start(ziarno, poz, re);
    const k = s.kluby[s.mojKlub];
    const st = stanPersonelu(s);
    const sport = st.osoby.filter(sportowy).length;
    const [mi, ma] = widelki(k.poziom);
    const ef = st.efekty!;
    log(`\n── ${et}: ${k.nazwa} — ${st.osoby.length} osób (sztab sportowy ${sport}, widełki ${mi}–${ma}), płace ${ef.place} zł/tydz. (pułap ${ef.pulap})`);
    const grupy = new Map<string, string[]>();
    const licz = new Map<RolaPersonelu, number>();
    for (const c of st.osoby) {
      const nr = licz.get(c.rola) ?? 0; licz.set(c.rola, nr + 1);
      const ile = st.osoby.filter((o) => o.rola === c.rola).length;
      (grupy.get(DEF[c.rola].grupa) ?? grupy.set(DEF[c.rola].grupa, []).get(DEF[c.rola].grupa)!).push(`${tytulOsoby(c, nr, ile)}: ${c.imie} ${c.nazwisko} (${nazwaKw(c.rola, c.kw)}${c.wolontariusz ? ", społecznie" : ""})`);
      sprawdzOsobe(c, et);
      if (ile > limitRoli(k.poziom, c.rola) && !c.rdzen) blad(`${et}: ${ile} osób w roli ${c.rola} > limit ${limitRoli(k.poziom, c.rola)}`);
    }
    for (const [g, l] of grupy) log(`   [${g}] ${l.join(" · ")}`);
    if (sport < mi - 1 || sport > ma + 2) blad(`${et}: sztab sportowy ${sport} poza widełkami ${mi}–${ma}`);
    log(`   wymogi: ${wymogiPersonelu(k.poziom).filter((w) => w.kat !== "C").map((w) => w.opis).join("; ") || "—"}`);
    log(`   braki licencyjne: ${st.brakiLicencji.join("; ") || "brak"} · wakaty: ${Object.keys(st.wakaty ?? {}).join(", ") || "brak"}`);
    log(`   wpływ: trening +${(ef.trening * 100).toFixed(1)}%, urazy −${(ef.urazy * 100).toFixed(1)}%, regeneracja +${ef.regeneracja} pkt, analiza +${(ef.analiza * 100).toFixed(1)}%, SFG +${(ef.sfg * 100).toFixed(1)}%, raporty ${ef.raporty}/tydz. (${ef.regiony} obszarów), akademia +${(ef.mlodziez * 100).toFixed(1)}%, chemia ${ef.chemia}, morale ${ef.morale}/tydz.`);
    log(`   poziomSztabu: ${(["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "skaut"] as const).map((r) => `${r} ${poziomSztabu(s, r)}`).join(", ")} · premie ${JSON.stringify(st.bonus)}`);
    for (const v of Object.values(ef)) if (typeof v === "number" && !Number.isFinite(v)) blad(`${et}: NaN w efektach`);
    // trenerzy grup młodzieżowych (#1157): każda grupa klubu ma I trenera, licencje wg wymogów, DNA, hak rozwoju
    const kad = kadraAkademii(s, st);
    const gr = grupyKlubu(s, k.id);
    for (const g of gr) if (!kad.some((t) => t.grupa === g && t.funkcja === "trener")) blad(`${et}: grupa ${g} bez I trenera`);
    if (new Set(kad.map((t) => t.dna)).size !== kad.length) blad(`${et}: kadra akademii — powtórzone DNA`);
    for (const t of kad) { if (!t.dna || !Number.isFinite(t.q) || t.q < 1 || t.q > 5) blad(`${et}: trener grupy ${t.id} — zła jakość/DNA`); for (const x of t.smaczki) sprawdzTekst(x, `${et} akademia`); }
    const nieSp = kad.filter((t) => t.funkcja === "trener" && !spelniaGrupy(s, t));
    log(`   akademia: ${gr.join(", ") || "—"} · ${kad.length} trenerów (${kad.filter((t) => t.l2r).length} wspólnych z modułem licencji akademii), bez wymaganej licencji: ${nieSp.map((t) => `${t.grupa} ${t.licencja}<${wymaganaGrupy(s, t.grupa)}`).join(", ") || "—"}`);
    const mn = gr.map((g) => { const w = GRUPY.find((x) => x.kod === g)!.wiek[0]; return `${g} ×${wplywGrupy(s, { wiek: w, poz: "S" } as never).toFixed(3)}`; });
    log(`   rozwój juniorów (mnożnik grupy): ${mn.join(", ")}`);
    spojnoscL2R(s, et);
    for (const g of gr) { const v = wplywGrupy(s, { wiek: GRUPY.find((x) => x.kod === g)!.wiek[0], poz: "S" } as never); if (!(v >= 0.9 && v <= 1.12)) blad(`${et}: mnożnik grupy ${g} = ${v}`); }
    // AI też buduje sztab
    const rywal = s.ligi[k.poziom - 1].kluby.find((x) => x !== k.id)!;
    const ai = personelKlubu(s, rywal);
    log(`   rywal AI ${s.kluby[rywal].nazwa}: ${ai.length} osób (sportowy ${ai.filter(sportowy).length})`);
    for (const c of ai) sprawdzOsobe(c, `${et} AI`);
    // rynek: kandydaci z DNA, różne osoby
    const r = rynekRoli(s, k.poziom <= 2 ? "trenerSfg" : "kierownik");
    if (new Set(r.map((x) => x.dna)).size !== r.length) blad(`${et}: rynek — powtórzone DNA`);
    for (const c of r) sprawdzOsobe(c, `${et} rynek`);
  }
}

/** Etap 2: trenerzy grup z modułu licencji akademii (lista2Reszta) to te same osoby; koordynator = koordynator akademii sztabu. */
function spojnoscL2R(s: StanGry, et: string) {
  const st = stanPersonelu(s);
  const ak = s.lista2Reszta?.akademia?.klubId === s.mojKlub ? s.lista2Reszta.akademia : undefined;
  const k = s.kluby[s.mojKlub];
  const objeta = !k.rezerwaDla && (k.poziom === 1 || (k.juniorPoziom ?? k.poziom) <= 2);
  if (objeta && !ak) { blad(`${et}: klub objęty wymogami, a moduł licencji akademii nie istnieje na starcie`); return; }
  if (!ak) return;
  const kad = st.kadraAkademii ?? [];
  const map: Record<string, string> = { U19: "U19", U17: "U17", U15: "U15", U13: "U13", U10: "U11" };
  for (const t of ak.trenerzy) {
    if (t.rola === "koordynator") {
      const c = st.osoby.find((o) => o.rola === "koordynatorAkademii");
      if (!c || c.id !== t.id || c.dna !== t.dna) blad(`${et}: koordynator szkolenia ${t.nazwisko} ≠ koordynator akademii w sztabie (${c?.nazwisko ?? "brak"})`);
      continue;
    }
    const g = map[t.rola];
    if (!grupyKlubu(s, k.id).includes(g as never)) continue;
    const x = kad.find((y) => y.id === t.id);
    if (!x || x.grupa !== g || x.funkcja !== "trener" || x.licencja !== t.licencja) blad(`${et}: trener ${t.rola} ${t.nazwisko} nie jest I trenerem grupy ${g} w kadrze akademii`);
  }
  const ids = [...st.osoby.map((o) => o.id), ...kad.map((o) => o.id)];
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i && !st.osoby.some((o) => o.rola === "koordynatorAkademii" && o.id === id));
  if (dup.length) blad(`${et}: ta sama osoba dwa razy: ${dup.join(", ")}`);
  log(`   spójność: ${kad.filter((t) => t.l2r).length}/${ak.trenerzy.filter((t) => t.rola !== "koordynator").length} trenerów z modułu licencji, koordynator ${st.osoby.find((o) => o.rola === "koordynatorAkademii")?.nazwisko ?? "—"}`);
}

/** Malejące zwroty i mierzalność: dokładamy kolejnych fizjoterapeutów/skautów i patrzymy na premie. */
function wplyw(ziarno: number) {
  log(`\n════════ WPŁYW I MALEJĄCE ZWROTY (ziarno ${ziarno}) ════════`);
  const s = start(ziarno, 1, null);
  const st = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const ctx = kontekstKlubu(k);
  for (const rola of ["fizjo2", "skaut", "kondycja2", "asystent2"] as RolaPersonelu[]) {
    st.osoby = st.osoby.filter((o) => o.rola !== rola); przelicz(s, st);
    const wyn: number[] = [];
    const klucz = rola === "fizjo2" ? "fizjo" : rola === "skaut" ? "skaut" : rola === "kondycja2" ? "kondycja" : "asystent";
    wyn.push(st.bonus[klucz as "fizjo"] ?? 0);
    for (let i = 0; i < 4; i++) { st.osoby.push(nowyCzlonek(s, ctx, rola, `test:${rola}:${i}`, { jakosc: 3, forma: "kontrakt" })); przelicz(s, st); wyn.push(st.bonus[klucz as "fizjo"] ?? 0); }
    const przyr = wyn.slice(1).map((v, i) => +(v - wyn[i]).toFixed(2));
    log(`   ${rola}: premia ${wyn.join(" → ")} (przyrosty ${przyr.join(", ")}) · raporty ${st.efekty!.raporty}`);
    if (przyr[0] <= 0 && wyn[0] < (klucz === "skaut" || klucz === "fizjo" ? 2 : 1.25)) blad(`${rola}: pierwsza osoba nic nie daje`);
    if (przyr[3] > przyr[0]) blad(`${rola}: brak malejących zwrotów`);
  }
  // staż: nieobecność i premia
  const as = st.osoby.find((o) => o.rola === "asystent2" || o.rola === "analityk")!;
  const of = stazeDla(s, as)[0];
  k.kasa += 100000;
  const atr0 = { ...as.atr };
  const e = wyslijNaStaz(s, as.id, of.gdzie); if (e) blad(`staż: ${e}`);
  for (let i = 0; i < of.dni + 1; i++) dalejDzien(s);
  const po = stanPersonelu(s).osoby.find((o) => o.id === as.id);
  if (po && !Object.keys(atr0).some((a) => (po.atr[a] ?? 0) > atr0[a])) blad("staż nie poprawił atrybutu");
  log(`   staż ${as.nazwisko}: ${of.gdzie} (${of.dni} dni, ${of.koszt} zł) — ${po?.staze ?? 0} odbytych`);
  // pułap płac i limity
  const k2 = s.kluby[s.mojKlub];
  const r = rynekRoli(s, "asystent2");
  let odm = 0;
  for (const kand of r) { const w = zatrudnij(s, kand, { pensja: Math.max(kand.oczekiwania, 100), lata: 2 }); if (w) { odm++; log(`   zatrudnienie odrzucone: ${w}`); sprawdzTekst(w, "odmowa etatu"); break; } }
  if (!odm) blad("limit II asystentów nie zadziałał");
  log(`   pułap płac ${pulapPlac(s)} zł/tydz., kasa ${Math.round(k2.kasa)}`);
  // akademia: krzywa I trenera i kolejni asystenci — malejące zwroty, kurs (czas, koszt, rok praktyki), na kilku szczeblach
  const kr = [1, 2, 3, 4, 5].map(wkladTrenera); const dk = kr.slice(1).map((v, i) => v - kr[i]);
  log(`   akademia: wkład I trenera q1–5 ${kr.map((v) => `+${(v * 100).toFixed(1)}%`).join(" ")} (przyrosty ${dk.map((v) => (v * 100).toFixed(1)).join(", ")})`);
  if (dk.some((v, i) => i && v >= dk[i - 1])) blad("akademia: brak malejących zwrotów jakości I trenera");
  const baza: TrenerGrupy = { id: "x", imie: "A", nazwisko: "B", plec: "M", dna: 1, wiek: 40, grupa: "U17", funkcja: "trener", licencja: "UEFA A", q: 3, od: s.sezon, pensja: 0, forma: "etat", smaczki: [] };
  const mm = [0, 1, 2, 3].map((n) => mnoznikGrupy(s, [baza, ...Array.from({ length: n }, (_, i) => ({ ...baza, id: `a${i}`, funkcja: "asystent" as const, q: 3 }))]));
  const da = mm.slice(1).map((v, i) => v - mm[i]);
  log(`   akademia: asystenci 0–3 ×${mm.map((v) => v.toFixed(3)).join(" → ×")}`);
  if (da.some((v, i) => i && v >= da[i - 1]) || da[0] <= 0) blad("akademia: asystenci bez malejących zwrotów");
  for (const [poz, re, et] of [SZCZEBLE[0], SZCZEBLE[3], SZCZEBLE[5]]) {
    const s2 = start(ziarno, poz, re); const st2 = stanPersonelu(s2); const kk = s2.kluby[s2.mojKlub];
    const kad = st2.kadraAkademii ?? [];
    const sr = kad.length ? grupyKlubu(s2, kk.id).map((g) => wplywGrupy(s2, { wiek: GRUPY.find((x) => x.kod === g)!.wiek[0], poz: "S" } as never)) : [];
    log(`   ${et}: ${kad.length} trenerów grup od startu, średni mnożnik ×${(sr.reduce((a, b) => a + b, 0) / Math.max(1, sr.length)).toFixed(3)}`);
    if (!kad.length && grupyKlubu(s2, kk.id).length) blad(`${et}: kadra akademii nie powstała na starcie kariery`);
    const t = kad.find((x) => !x.l2r && !x.kurs);
    if (t) {
      kk.kasa += 100000; const k0 = kk.kasa; const lic0 = t.licencja; t.licOd = s2.sezon;
      const e1 = kursTreneraGrupy(s2, t.id);
      const wymRok = ["Grassroots C"].includes(lic0) ? null : e1;
      if (lic0 !== "Grassroots C" && lic0 !== "UEFA Elite Youth A" && !wymRok) blad(`${et}: kurs bez roku praktyki`);
      t.licOd = s2.sezon - 2; t.kurs = undefined;
      const e2 = kursTreneraGrupy(s2, t.id);
      if (e2 && lic0 !== "UEFA Elite Youth A") blad(`${et}: kurs odrzucony: ${e2}`);
      if (t.kurs) {
        const dni = t.kurs.dni; const q0 = t.q;
        for (let i = 0; i < dni + 1; i++) dalejDzien(s2);
        const po = stanPersonelu(s2).kadraAkademii?.find((x) => x.id === t.id);
        log(`   ${et}: kurs ${lic0} → ${t.kurs?.licencja ?? po?.licencja} (${dni} dni, ${Math.round(k0 - kk.kasa)} zł z dniami gry) — po kursie ${po?.licencja}, q ${q0}→${po?.q}`);
        if (po && po.licencja === lic0) blad(`${et}: kurs nie podniósł licencji`);
      }
    }
  }
}

/** Migracja: stary zapis (personel w wersji 1, bez nowych ról) → wersja 2 bez utraty osób. */
function migracja(ziarno: number) {
  log(`\n════════ MIGRACJA STAREGO ZAPISU (ziarno ${ziarno}) ════════`);
  for (const [poz, re, et] of SZCZEBLE.slice(0, 4)) {
    const s = start(ziarno, poz, re);
    const st = stanPersonelu(s);
    const nowe = new Set(ROLE.slice(ROLE.findIndex((r) => r.rola === "asystentBramkarzy")).map((r) => r.rola));
    // symulacja zapisu sprzed rozbudowy
    st.osoby = st.osoby.filter((o) => !nowe.has(o.rola));
    delete st.wersja; delete st.efekty; delete st.wakaty;
    const ids = st.osoby.map((o) => o.id);
    const tekst = JSON.stringify(s);
    const s2 = zapisZTekstu(tekst);
    if (!s2) { blad(`${et}: zapis się nie wczytał`); continue; }
    const st2 = stanPersonelu(s2);
    const zgub = ids.filter((id) => !st2.osoby.some((o) => o.id === id));
    if (zgub.length) blad(`${et}: migracja zgubiła ${zgub.length} osób`);
    if (st2.wersja !== 2) blad(`${et}: wersja obsady ${st2.wersja}`);
    log(`   ${et}: ${ids.length} → ${st2.osoby.length} osób (nowe: ${st2.osoby.filter((o) => nowe.has(o.rola)).map((o) => o.rola).join(", ") || "brak"})`);
    // hotseat: drugi odczyt deterministyczny
    // etap 2: zapis bez kadry akademii (sprzed 1.7) — po wczytaniu trenerzy grup są od razu i zgodni z modułem licencji
    const s4 = JSON.parse(tekst) as StanGry; delete s4.personel!.kadraAkademii;
    const s5 = zapisZTekstu(JSON.stringify(s4));
    if (s5) { const st5 = stanPersonelu(s5); if (!st5.kadraAkademii?.length && grupyKlubu(s5, s5.mojKlub).length) blad(`${et}: migracja nie odtworzyła kadry akademii`); spojnoscL2R(s5, `${et} (migracja)`); }
    const s3 = zapisZTekstu(tekst)!; const st3 = stanPersonelu(s3);
    if (JSON.stringify(st3.osoby.map((o) => o.id)) !== JSON.stringify(st2.osoby.map((o) => o.id))) blad(`${et}: migracja niedeterministyczna`);
  }
}

function sezony(ziarno: number) {
  log(`\n════════ ${SEZONY} SEZONY (ziarno ${ziarno}) ════════`);
  for (const [poz, re, et] of [SZCZEBLE[0], SZCZEBLE[3], SZCZEBLE[5]]) {
    let s = start(ziarno, poz, re, 5);
    const stat: Record<string, number> = {};
    const inc = (k: string) => { stat[k] = (stat[k] ?? 0) + 1; };
    const widziane = new Set<string>();
    const t0 = Date.now();
    for (let sez = 0; sez < SEZONY; sez++) {
      let dni = 0;
      while (!s.koniecSezonu && !s.zwolniony && dni++ < 420) {
        const st = stanPersonelu(s);
        for (const d of [...st.decyzje]) { inc(`decyzja:${d.kod}`); if ((dni + d.id.length) % 3 !== 0) odpowiedzSztabu(s, d.id, d.opcje[(dni + d.id.length) % d.opcje.length].kod); }
        if (dni % 45 === 2) {
          for (const c of st.osoby) if (!c.zadanie && DEF[c.rola].zadania.length) przydzielZadanie(s, c.id, DEF[c.rola].zadania[(c.id.length + dni) % DEF[c.rola].zadania.length].kod);
          const kk = s.kluby[s.mojKlub];
          for (const w of wymogiPersonelu(kk.poziom)) {
            if (w.kat === "C" || !st.wakaty?.[w.rola]) continue;
            const kand = rynekRoli(s, w.rola).find((x) => x.kw >= w.minKw); if (!kand) continue;
            const n = negocjuj(s, kand, { pensja: kand.oczekiwania, lata: 2 });
            if (n.wynik !== "odmowa" && !zatrudnij(s, kand, { pensja: n.pensja, lata: 2 })) inc("zatrudnienia");
          }
          // od czasu do czasu zwolnienie (odprawa, wakat)
          if (dni % 90 === 2) { const c = st.osoby.find((o) => !o.rdzen && o.rola !== "greenkeeper" && o.pensja > 0); if (c && !zwolnij(s, c.id)) inc("zwolnienia"); }
        }
        dalejDzien(s);
        for (const w of s.personel!.dziennik) { const kl = `${w.dzien}|${w.tekst}`; if (widziane.has(kl)) continue; widziane.add(kl); sprawdzTekst(w.tekst, `${et} dziennik`);
          inc(/czerwoną kartkę/.test(w.tekst) ? "kartkaTrenera" : /z trybuny/.test(w.tekst) ? "asystentNaLawce" : /pensji|podwyżk/.test(w.tekst) ? "podwyzka" : /akademii.*sztab|sztabu pierwszej/.test(w.tekst) ? "awansAkademia" : /egzamin — licencja/.test(w.tekst) ? "kursAkademii" : /reprezentacji/.test(w.tekst) ? "goscReprezentant" : /ankieta/.test(w.tekst) ? "ankieta" : /Komisja/.test(w.tekst) ? "komisja" : /Wakat/.test(w.tekst) ? "wakat" : /staż|wrócił|wróciła/.test(w.tekst) ? "staz" : /Nieporozumienie/.test(w.tekst) ? "nieporozumienie" : "inne"); }
      }
      const st = stanPersonelu(s); const k = s.kluby[s.mojKlub];
      for (const c of st.osoby) sprawdzOsobe(c, `${et} sezon ${s.sezon}`);
      const kad = kadraAkademii(s, st);
      for (const g of grupyKlubu(s, k.id)) if (!kad.some((t) => t.grupa === g && t.funkcja === "trener")) blad(`${et}: po sezonie grupa ${g} bez I trenera`);
      spojnoscL2R(s, `${et} sezon ${s.sezon}`);
      // gracz wysyła na kurs jednego trenera akademii na sezon
      const kand = kad.find((t) => !t.l2r && !t.kurs && t.licencja !== "UEFA Elite Youth A");
      if (kand) { const e = kursTreneraGrupy(s, kand.id); inc(e ? "kursOdmowa" : "kursStart"); }
      const ef = efektyPersonelu(s, st);
      for (const v of Object.values(ef)) if (typeof v === "number" && !Number.isFinite(v)) blad(`${et}: NaN w efektach po sezonie`);
      if (!Number.isFinite(k.kasa)) blad(`${et}: kasa NaN`);
      const s2 = zapisZTekstu(JSON.stringify(s)); if (!s2 || s2.personel?.osoby.length !== st.osoby.length) blad(`${et}: zapis/odczyt gubi personel`);
      log(`── ${et} sezon ${s.sezon}: ${st.osoby.length} osób (sport ${ef.sportowy}), płace ${ef.place}/${ef.pulap}, chemia ${ef.chemia}, nadzór ${st.nadzor ? "TAK" : "nie"}, kasa ${Math.round(k.kasa).toLocaleString("pl")} zł`);
      if (s.koniecSezonu) nowySezon(s); else break;
    }
    log(`   zdarzenia: ${Object.entries(stat).sort().map(([a, b]) => `${a} ${b}`).join(", ")} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
}

for (const z of ZIARNA) {
  if (tryb === "probka" || tryb === "wszystko") probka(z);
  if (tryb === "wplyw" || tryb === "wszystko") wplyw(z);
  if (tryb === "migracja" || tryb === "wszystko") migracja(z);
  if (tryb === "sezony" || tryb === "wszystko") sezony(z);
}
for (const b of BLEDY_SZTABU.slice(0, 5)) blad(`wyjątek w dzienSztabu: ${b}`);
log(`\n${bledy ? `✗ ${bledy} błędów` : "✓ bez błędów"}`);
process.exit(bledy ? 1 : 0);
