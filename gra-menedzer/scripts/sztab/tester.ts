// Tester sztabu i personelu klubu (src/engine/generatorSztabu):
//   npx tsx scripts/sztab/tester.ts [probka|sezony|wszystko] [--sezony N] [--ziarno N]
// • probka  — personel klubów Ekstraklasy, III ligi i klasy B (gracz + rywale AI): role, licencje, umowy, smaczki, ławka, wymogi
// • sezony  — kilka sezonów dzień po dniu (dalejDzien) dla Ekstraklasy, III ligi i klasy B z prostym botem (odpowiada na decyzje,
//             zatrudnia braki licencyjne, wysyła na kursy, negocjuje); statystyki zdarzeń i inwarianty (DNA, lustro Klub.sztab,
//             koszty, limit wiadomości, zapis/odczyt)
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapisZTekstu } from "../../src/ui/zapis";
import { poziomSztabu } from "../../src/engine/sztab";
import {
  BLEDY_SZTABU, DEF, nazwaKw, nazwaRoli, negocjuj, obowiazkiTrenera, obsadaLawki, odpowiedzSztabu, personelKlubu, poziomZAtr, przydzielZadanie,
  rynekRoli, stanPersonelu, wymogiPersonelu, wyslijNaKurs, zatrudnij, charakterCzlonka, kursDla, type CzlonekSztabu, type RolaPersonelu,
} from "../../src/engine/generatorSztabu";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const tryb = argv.find((a) => !a.startsWith("--")) ?? "wszystko";
const opt = (n: string, d: number) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? Number(argv[i + 1]) : d; };
const SEZONY = opt("sezony", 2), ZIARNO = opt("ziarno", 7);
const log = (t = "") => process.stdout.write(t + "\n");
console.warn = () => {}; console.log = () => {};
let bledy = 0;
const blad = (t: string) => { bledy++; log(`  ✗ BŁĄD: ${t}`); };

function start(poziomDocelowy: number, nazwa: RegExp | null, idx = 2): StanGry {
  ustawZiarno(ZIARNO + poziomDocelowy);
  const s = nowaGra("Tester Sztabu");
  let liga = s.ligi.find((l) => (nazwa ? nazwa.test(l.nazwa) : l.poziom === poziomDocelowy)) ?? s.ligi[Math.min(s.ligi.length - 1, poziomDocelowy - 1)];
  const id = [...liga.kluby].sort()[idx % liga.kluby.length];
  rozpocznijKariere(s, id);
  return s;
}
const opisOsoby = (s: StanGry, c: CzlonekSztabu, poz: number) => {
  const ch = charakterCzlonka(s, c, poz);
  return `${c.imie} ${c.nazwisko} (${c.wiek} l.${c.kraj ? `, ${c.kraj}` : ""}) — ${nazwaRoli(c.rola, c.plec)}${c.funkcje?.length ? ` + ${c.funkcje.map((f) => nazwaRoli(f).toLowerCase()).join(", ")}` : ""} · ${nazwaKw(c.rola, c.kw)} · ${"★".repeat(poziomZAtr(c.atr))} · ${c.pensja} zł/tydz. (${c.forma}${c.tylkoMecze ? ", tylko mecze" : ""}${c.umowaDo ? `, do ${c.umowaDo + 1}` : ""}) · w klubie od ${c.od} · ur. ${c.urodziny} · {${ch.cechy.join("; ")}}`;
};

function probka() {
  log("════════ PRÓBKA PERSONELU ════════");
  for (const [poz, re, et] of [[1, null, "Ekstraklasa"], [4, null, "III liga"], [8, /klasa B/i, "klasa B"]] as [number, RegExp | null, string][]) {
    const s = start(poz, re);
    const k = s.kluby[s.mojKlub];
    const st = stanPersonelu(s);
    log(`\n── ${et}: ${k.nazwa} (${s.ligi[k.poziom - 1].nazwa}) — ${st.osoby.length} osób, koszt personelu poza etatami ${st.kosztKolejki} zł/tydz.`);
    for (const c of st.osoby) {
      log(`   • ${opisOsoby(s, c, k.poziom)}`);
      for (const sm of c.smaczki) log(`       ✦ ${sm.opis}`);
      if (c.byly) log(`       ⚽ były ${c.byly.pozycja === "BR" ? "bramkarz" : "zawodnik"} klubu ${c.byly.od}–${c.byly.do}, ${c.byly.mecze} meczów${c.byly.legenda ? " (legenda z kroniki)" : ""}`);
    }
    const ob = obowiazkiTrenera(k.poziom, new Set(st.osoby.flatMap((o) => [o.rola, ...(o.funkcje ?? [])])));
    if (ob.length) log(`   Trener sam: ${ob.join("; ")}`);
    const l = obsadaLawki(s);
    log(`   Ławka (${l.regulamin}): ${l.miejsca.map((m) => `${m.trener ? "trener" : `${m.osoba!.nazwisko} (${m.rola})`}${m.strefa !== "lawka" ? ` [${m.strefa}]` : ""}`).join(", ")}`);
    log(`   Wymogi personelu: ${wymogiPersonelu(k.poziom).map((w) => `${w.opis} [${w.kat}]`).join("; ")}`);
    log(`   Braki licencyjne: ${st.brakiLicencji.join("; ") || "brak"}`);
    log(`   Premie etatów: ${JSON.stringify(st.bonus)} · poziomSztabu: ${(["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "skaut"] as const).map((r) => `${r} ${poziomSztabu(s, r)}`).join(", ")}`);
    // rywal AI
    const rywal = s.ligi[k.poziom - 1].kluby.find((x) => x !== k.id)!;
    const pa = personelKlubu(s, rywal), pb = personelKlubu(JSON.parse(JSON.stringify(s)), rywal);
    log(`   Rywal AI ${s.kluby[rywal].nazwa}: ${pa.length} osób — ${pa.slice(0, 6).map((c) => `${c.nazwisko} (${nazwaRoli(c.rola).toLowerCase()})`).join(", ")}…`);
    if (JSON.stringify(pa.map((c) => [c.id, c.imie, c.nazwisko, c.atr])) !== JSON.stringify(pb.map((c) => [c.id, c.imie, c.nazwisko, c.atr]))) blad("personel AI niedeterministyczny");
    // rynek i negocjacje
    const rola: RolaPersonelu = k.poziom <= 2 ? "dietetyk" : "kitman";
    const r = rynekRoli(s, rola);
    log(`   Rynek (${nazwaRoli(rola).toLowerCase()}): ${r.map((x) => `${x.nazwisko} ${"★".repeat(poziomZAtr(x.atr))} chce ${x.oczekiwania} zł — ${x.skad}`).join(" | ")}`);
    const n1 = negocjuj(s, r[0], { pensja: Math.round(r[0].oczekiwania * 0.6), lata: 2 }), n2 = negocjuj(s, r[0], { pensja: r[0].oczekiwania, lata: 2 });
    log(`   Negocjacje: 60% → ${n1.wynik} („${n1.tekst}”); 100% → ${n2.wynik}`);
    if (r[0].oczekiwania > 0 && n2.wynik !== "przyjmuje" && r[0].minLata <= 2) blad("kandydat odrzuca 100% oczekiwań");
  }
}

interface Stat { [k: string]: number }
function sezony() {
  log(`\n════════ SYMULACJA ${SEZONY} SEZONÓW (bot) ════════`);
  for (const [poz, re, et] of [[1, null, "Ekstraklasa"], [4, null, "III liga"], [8, /klasa B/i, "klasa B"]] as [number, RegExp | null, string][]) {
    let s = start(poz, re, 5);
    const stat: Stat = {};
    const inc = (k: string, n = 1) => { stat[k] = (stat[k] ?? 0) + n; };
    const t0 = Date.now();
    const dzienniki = new Set<string>();
    const tyg = new Map<number, number>();
    for (let sez = 0; sez < SEZONY; sez++) {
      let dni = 0;
      while (!s.koniecSezonu && !s.zwolniony && dni++ < 420) {
        const st = stanPersonelu(s);
        // bot: decyzje — losowo (deterministycznie), czasem bez odpowiedzi (domyślna)
        for (const d of [...st.decyzje]) { inc(`decyzja:${d.kod}`); if ((dni + d.id.length) % 3 !== 0) odpowiedzSztabu(s, d.id, d.opcje[(dni + d.id.length) % d.opcje.length].kod); }
        // bot: co 30 dni — braki licencyjne z rynku, kurs dla asystenta, zadania
        if (dni % 30 === 1) {
          const k = s.kluby[s.mojKlub];
          for (const w of wymogiPersonelu(k.poziom)) {
            if (w.kat === "C" || st.osoby.some((o) => (o.rola === w.rola || (w.zamienniki ?? []).includes(o.rola)) && o.kw >= w.minKw)) continue;
            const kand = rynekRoli(s, w.rola).find((x) => x.kw >= w.minKw);
            if (!kand) continue;
            const n = negocjuj(s, kand, { pensja: kand.oczekiwania, lata: 2 });
            if (n.wynik !== "odmowa" && !zatrudnij(s, kand, { pensja: n.pensja, lata: Math.max(2, kand.minLata) })) inc("zatrudnienia");
          }
          const as = st.osoby.find((o) => o.rola === "asystent" && !o.kurs && kursDla(s, o));
          if (as && k.kasa > 200000 && !wyslijNaKurs(s, as.id)) inc("kursy");
          for (const c of st.osoby) if (!c.zadanie && DEF[c.rola].zadania.length) przydzielZadanie(s, c.id, DEF[c.rola].zadania[(c.id.length + dni) % DEF[c.rola].zadania.length].kod);
        }
        const przed = s.wiadomosci.length;
        dalejDzien(s);
        const nowe = s.wiadomosci.length - przed;
        const st2 = s.personel!;
        for (const w of st2.dziennik) { const kl = `${w.dzien}|${w.tekst}`; if (!dzienniki.has(kl)) { dzienniki.add(kl); const t = w.tekst; inc(/🎂/.test(t) ? "urodziny" : /📋 Odprawa/.test(t) ? "odprawa" : /🎯/.test(t) ? "typer" : /🧽/.test(t) ? "gąbka" : /🎓|📝/.test(t) ? "egzamin" : /📚/.test(t) ? "zjazd" : /🩺|⚠️|🚑/.test(t) ? "lekarz" : /📞|🤝|👋/.test(t) ? "kadry" : /💢|☕|⚖️/.test(t) ? "spór/kara" : /📑/.test(t) ? "kontrola" : /🪪/.test(t) ? "doszkalanie" : "inne"); const tg = Math.floor(w.dzien / 7); tyg.set(tg, (tyg.get(tg) ?? 0) + 1); } }
        if (nowe < 0) blad("ubyło wiadomości?");
      }
      // inwarianty na koniec sezonu
      const k = s.kluby[s.mojKlub]; const st = stanPersonelu(s);
      for (const [r, p] of Object.entries(k.sztab ?? {})) if (p && !st.osoby.some((o) => o.rdzen === r && o.id === p.id)) blad(`lustro: etat ${r} (${p.nazwisko}) bez osoby w personelu`);
      for (const o of st.osoby) { if (o.rdzen && k.sztab?.[o.rdzen]?.id !== o.id) blad(`lustro: ${o.nazwisko} (${o.rdzen}) nie ma etatu`); if (!Number.isFinite(o.pensja) || o.pensja < 0) blad(`pensja ${o.nazwisko}: ${o.pensja}`); }
      const ids = st.osoby.map((o) => o.id); if (new Set(ids).size !== ids.length) blad("zduplikowane id w personelu");
      const dna = new Map<number, string>();
      for (const z of Object.values(s.zawodnicy)) if (z?.dna != null) dna.set(z.dna, z.id);
      for (const o of st.osoby) { const inny = dna.get(o.dna); if (inny && inny !== o.id) blad(`kolizja DNA: ${o.nazwisko} ↔ ${inny}`); dna.set(o.dna, o.id); }
      // zapis i odczyt
      const s2 = zapisZTekstu(JSON.stringify(s));
      if (!s2 || s2.personel?.osoby.length !== st.osoby.length) blad("zapis/odczyt gubi personel");
      log(`\n── ${et}: ${k.nazwa} — sezon ${s.sezon}: ${st.osoby.length} osób, koszt ${st.kosztKolejki} zł/tydz., premie ${JSON.stringify(st.bonus)}, braki: ${st.brakiLicencji.length}`);
      const typer = Object.entries(st.typer).sort((a, b) => b[1].pkt - a[1].pkt)[0];
      if (typer) log(`   lider typera: ${st.osoby.find((o) => o.id === typer[0])?.nazwisko ?? "?"} ${typer[1].pkt} pkt`);
      log(`   ostatnie wpisy: ${st.dziennik.slice(0, 4).map((w) => w.tekst.slice(0, 140)).join("\n                   ")}`);
      if (s.koniecSezonu) { nowySezon(s); s = s; }
      else break;
    }
    const maxTyg = Math.max(0, ...tyg.values());
    log(`   statystyki: ${Object.entries(stat).sort().map(([k, v]) => `${k} ${v}`).join(", ")} · maks. wpisów sztabu/tydz. ${maxTyg} · czas ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    if (!stat.odprawa && poz <= 4) blad(`${et}: brak odpraw przedmeczowych`);
    if (!stat.urodziny) blad(`${et}: brak urodzin w sztabie przez ${SEZONY} sez.`);
  }
}

if (tryb === "probka" || tryb === "wszystko") probka();
if (tryb === "sezony" || tryb === "wszystko") sezony();
if (BLEDY_SZTABU.length) { for (const b of BLEDY_SZTABU.slice(0, 5)) blad(`wyjątek w dzienSztabu: ${b}`); }
log(`\n${bledy ? `✗ ${bledy} błędów` : "✓ bez błędów"}`);
process.exit(bledy ? 1 : 0);
