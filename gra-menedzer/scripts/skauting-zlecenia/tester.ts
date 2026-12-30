// Tester zleceń skautingowych (#1157 B, #1158): obserwacja konkretnego zawodnika (czas wg odległości/meczów/skauta,
// raport z gwiazdkami 0,5–5 co pół, rekomendacją, dopasowaniem, kosztami, ryzykami, charakterem), mgła wiedzy
// (lepszy skaut i więcej obserwacji = węższe przedziały i wyższa pewność), zlecenia wyszukiwania (wolni, wypożyczenia,
// do kwoty, klauzula, kraj, dopasowanie do taktyki), cynki i „raporty” agentów, zapis/odczyt, brak NaN i angielszczyzny.
//   npx tsx scripts/skauting-zlecenia/tester.ts [--ziarna 7,11] [--dni 120]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapisZTekstu } from "../../src/ui/zapis";
import { sporzadzRaport, wyslijMisje, FILTR_DOMYSLNY } from "../../src/engine/skauting";
import { stanPersonelu } from "../../src/engine/generatorSztabu";
import { REKOMENDACJE, ocenaGwiazdek, planObserwacji, raportObserwacji, zlecObserwacje, dopasowanieTaktyczne, pasujeZlecenie, dostepnyNaWypozyczenie } from "../../src/engine/skautingZlecenia";
import type { RaportSkauta, StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const ZIARNA = opt("ziarna", "7").split(",").map(Number);
const DNI = Number(opt("dni", "90"));
const log = (t = "") => process.stdout.write(t + "\n");
console.warn = () => {}; console.log = () => {};
let bledy = 0;
const blad = (t: string) => { bledy++; log(`  ✗ BŁĄD: ${t}`); };
const ANG = /\b(the|and|scout|report|player|match|training|fit|rating|stars?)\b/i;
const tekst = (t: string, g: string) => { if (/NaN|undefined|\[object/.test(t)) blad(`${g}: zepsuty tekst „${t.slice(0, 120)}”`); if (ANG.test(t)) blad(`${g}: angielskie słowo „${t.slice(0, 120)}”`); };
const polowki = (x: number) => x >= 0.5 && x <= 5 && Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;

function sprawdzRaport(s: StanGry, r: RaportSkauta, g: string) {
  const o = ocenaGwiazdek(s, r);
  for (const v of [o.teraz, o.terazMin, o.terazMax, o.potencjal, o.potMin, o.potMax]) if (!polowki(v)) blad(`${g}: gwiazdki poza skalą ${v}`);
  if (o.terazMin > o.teraz || o.teraz > o.terazMax) blad(`${g}: środek poza widełkami gwiazdek`);
  if (!REKOMENDACJE.includes(o.rekomendacja)) blad(`${g}: rekomendacja ${o.rekomendacja}`);
  if (!(o.pewnosc >= 5 && o.pewnosc <= 98)) blad(`${g}: pewność ${o.pewnosc}`);
  if (r.zl) {
    for (const t of [...r.zl.charakter, ...r.zl.ryzyka, ...r.zl.smaczki, r.zl.dopasowanie?.rola ?? "", r.zl.dopasowanie?.slot ?? ""]) tekst(t, g);
    for (const v of Object.values(r.zl.koszty)) if (v != null && !Number.isFinite(v)) blad(`${g}: koszt NaN`);
  }
  return o;
}

for (const ziarno of ZIARNA) for (const poz of [1, 3, 6]) {
  ustawZiarno(ziarno + poz);
  const s = nowaGra("Tester Skautów");
  const liga = s.ligi.find((l) => l.poziom === poz)!;
  rozpocznijKariere(s, [...liga.kluby].sort()[1]);
  const st = stanPersonelu(s);
  const moj = s.kluby[s.mojKlub]; moj.kasa += 2_000_000;
  log(`\n── ziarno ${ziarno}, ${liga.nazwa}: ${moj.nazwa} (skautów w personelu: ${st.osoby.filter((o) => o.rola === "skaut").length})`);
  // 1) mgła wiedzy: słaby vs dobry skaut, 1 vs 4 obserwacje — szerokość przedziału i pewność
  const cel = s.ligi[Math.max(0, poz - 1)].kluby.filter((id) => id !== moj.id).map((id) => s.kluby[id]).flatMap((k) => k.zawodnicy).map((id) => s.zawodnicy[id]).sort((a, b) => b.umiej - a.umiej)[3];
  const sz = (lvl: number, obs: number) => { let w = 0, p = 0; for (let i = 0; i < 30; i++) { const r = sporzadzRaport(s, cel, lvl, 0, obs); w += r.ovrMax - r.ovrMin; p += ocenaGwiazdek(s, r).pewnosc; } return [w / 30, p / 30]; };
  const [w1, p1] = sz(1, 1), [w5, p5] = sz(5, 4);
  log(`   mgła: skaut 1/obs 1 → przedział ${w1.toFixed(1)}, pewność ${p1.toFixed(0)} · skaut 5/obs 4 → ${w5.toFixed(1)}, ${p5.toFixed(0)}`);
  if (!(w5 < w1 && p5 > p1)) blad("lepszy skaut i więcej obserwacji nie zawężają raportu");
  // 2) gwiazdki względem NASZEJ kadry: ten sam zawodnik oceniany z perspektywy klubu z ekstraklasy i z klasy niżej
  const g = sprawdzRaport(s, sporzadzRaport(s, cel, 5, 0, 5), "gwiazdki");
  log(`   ${cel.imie} ${cel.nazwisko} (OVR ${cel.umiej.toFixed(0)}): ${g.teraz}★ teraz, ${g.potencjal}★ potencjał — „${g.rekomendacja}”, ${g.odniesienie}`);
  // 3) zlecenie obserwacji: czas wg zasięgu, raport po czasie, wiadomość
  const plany = ["zwykly", "pilny"].map((p) => planObserwacji(s, cel.id, p as "zwykly")!);
  log(`   plan: zwykły ${plany[0].dni} dni/${plany[0].mecze} mecze/${plany[0].koszt} zł (${plany[0].skaut.nazwa}, ${plany[0].zasieg}) · pilny ${plany[1].dni} dni/${plany[1].mecze} mecz`);
  if (plany[1].dni > plany[0].dni) blad("pilna obserwacja dłuższa od zwykłej");
  const e = zlecObserwacje(s, cel.id); if (e) blad(`zlecenie odrzucone: ${e}`);
  if (!zlecObserwacje(s, cel.id)) blad("podwójne zlecenie tego samego zawodnika przeszło");
  const dzienDo = st.obserwacje?.[0]?.dzienDo ?? 0;
  for (let i = 0; i < 40 && (st.obserwacje?.length ?? 0) > 0; i++) dalejDzien(s);
  const r = s.raportySkauta?.[cel.id];
  if (!r?.zl) blad("po obserwacji brak raportu z dodatkiem"); else {
    const o = sprawdzRaport(s, r, "raport obserwacji");
    log(`   raport (dzień ${s.licznikDni}/${dzienDo}): ${o.teraz}★/${o.potencjal}★ (${o.terazMin}–${o.terazMax}), pewność ${o.pewnosc}%, „${o.rekomendacja}”`);
    log(`     dopasowanie: ${r.zl.dopasowanie ? `${r.zl.dopasowanie.slot}, ${r.zl.dopasowanie.rola}, ${r.zl.dopasowanie.proc}%${r.zl.dopasowanie.vsObecny ? ` (zamiast ${r.zl.dopasowanie.vsObecny})` : ""}` : "—"}`);
    log(`     charakter: ${r.zl.charakter.join("; ")}`);
    log(`     koszty: kwota ${r.zl.koszty.kwota}, pensja ${r.zl.koszty.pensja}, agent ${r.zl.koszty.agent}${r.zl.koszty.ekwiwalent ? `, ekwiwalent ${r.zl.koszty.ekwiwalent}` : ""} · ryzyka: ${r.zl.ryzyka.join(" | ") || "—"}`);
    log(`     smaczki: ${r.zl.smaczki.join(" | ")}`);
  }
  // 4) zlecenia wyszukiwania: status i dopasowanie
  const wszyscy = Object.values(s.zawodnicy).filter((z) => z.klubId && z.klubId !== moj.id).slice(0, 4000);
  const wyp = wszyscy.filter((z) => dostepnyNaWypozyczenie(s, z)).length;
  const fx = { ...FILTR_DOMYSLNY, cel: "kluby" as const, wiekOd: 16, wiekDo: 35 };
  const nWyp = wszyscy.filter((z) => pasujeZlecenie(s, z, { ...fx, status: "wypozyczenie" })).length;
  const nKl = wszyscy.filter((z) => pasujeZlecenie(s, z, { ...fx, status: "klauzula" })).length;
  const nDop = wszyscy.slice(0, 600).filter((z) => pasujeZlecenie(s, z, { ...fx, minDopasowanie: 80 })).length;
  log(`   wyszukiwanie: do wypożyczenia ${nWyp}/${wszyscy.length} (spr. ${wyp}), z klauzulą ${nKl}, dopasowanie ≥80%: ${nDop}/600`);
  if (nWyp !== wyp) blad("filtr wypożyczeń niespójny");
  const d = dopasowanieTaktyczne(s, cel); if (d && !(d.proc >= 5 && d.proc <= 99)) blad(`dopasowanie ${d.proc}`);
  const em = wyslijMisje(s, "Polska", { ...fx, status: "wypozyczenie", wiekDo: 23 }); if (em) log(`   misja wypożyczeń: ${em}`);
  // 5) kilka tygodni gry: cynki, agenci, raporty misji z dodatkiem
  for (let i = 0; i < DNI; i++) dalejDzien(s);
  const rs = Object.values(s.raportySkauta ?? {});
  const zr: Record<string, number> = {};
  for (const x of rs) { zr[x.zl?.zrodlo ?? "stary"] = (zr[x.zl?.zrodlo ?? "stary"] ?? 0) + 1; sprawdzRaport(s, x, `raport ${x.zl?.zrodlo ?? "stary"}`); }
  log(`   po ${DNI} dniach: ${rs.length} raportów — ${Object.entries(zr).map(([a, b]) => `${a} ${b}`).join(", ")}`);
  // 6) zapis/odczyt
  st.obserwacje = [];
  // zawodnik, który po tych dniach nadal gra w innym klubie (w świecie gry część osób odchodzi — odmowa zlecenia jest wtedy poprawna)
  const doZapisu = wszyscy.slice(7).find((z) => s.zawodnicy[z.id]?.klubId && s.zawodnicy[z.id].klubId !== s.mojKlub)!;
  const odm = zlecObserwacje(s, doZapisu.id); if (odm) blad(`zlecenie przed zapisem odrzucone: ${odm}`);
  const s2 = zapisZTekstu(JSON.stringify(s));
  if (!s2?.personel?.obserwacje?.length) blad("zapis gubi zlecenia obserwacji");
  if (Object.keys(s2?.raportySkauta ?? {}).length !== rs.length) blad("zapis gubi raporty");
  void raportObserwacji;
}
log(`\n${bledy ? `✗ ${bledy} błędów` : "✓ bez błędów"}`);
process.exit(bledy ? 1 : 0);
