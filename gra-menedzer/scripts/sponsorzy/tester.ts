// Tester generatora sponsorów (src/engine/generatorSponsorow): symulacja kilku sezonów kariery (dalejDzien) dla
// Ekstraklasy, III ligi i klasy B z „graczem-automatem” (szuka partnerów do wolnych slotów, negocjuje, podpisuje
// najlepszą legalną ofertę, czasem organizuje event i wizyty). Sprawdza:
//  • realne widełki kwot wg szczebla (każda wygenerowana oferta), długość umów;
//  • zakazy branżowe: tytoń, mocny alkohol, polityka, bukmacher bez zezwolenia MF — nigdy podpisane; bukmacher/piwo
//    nie na akademii; piwo na nośnikach tylko jako 0,0%;
//  • brak prawdziwych marek (filtr nazwaPodejrzana) w nazwach ofert i umów; sponsor techniczny = marka sprzętu sportowego;
//  • determinizm generatora ofert; zgłoszenie stroju (sponsor nie na koszulce do zatwierdzenia); DNA osób sponsorów;
//  • migrację starego zapisu (bez s.sponsoring i warunków umów).
// Uruchom: npx tsx scripts/sponsorzy/tester.ts [--sezony 2] [--szczeble 1,4,8] [--pokaz]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { nazwaPodejrzana } from "../../src/engine/poprawkiGracza/nazwySponsorow";
import { umowyKlubu } from "../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import {
  migrujSponsoring, negocjuj, podpiszOferte, podsumowanieSponsorow, szukajPartnerow, stanSponsoringu, widelki, szczebelKlubu, dzialanieObslugi, rozstrzygnijSprawe,
  konfliktyOferty, przepisyReklam, ocenaPrawna, NAZWA_SZCZEBLA, satysfakcjaSkladniki,
} from "../../src/engine/generatorSponsorow";
import { generujOferte } from "../../src/engine/generatorSponsorow/oferty";
import { branzaZNazwy } from "../../src/engine/generatorSponsorow/oferty";
import type { OfertaSponsora, SzczebelSponsorski } from "../../src/engine/generatorSponsorow/typy";
import type { SponsorTyp, StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "2"));
const SZCZEBLE = arg("szczeble", "1,4,8").split(",").map(Number);
const POKAZ = argv.includes("--pokaz");
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0; const ost: string[] = [];
const sprawdz = (ok: boolean, t: string) => { if (!ok) { bledy++; log(`  ✘ ${t}`); } else if (POKAZ) log(`  ✔ ${t}`); return ok; };
const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;
const ZAKAZANE = new Set(["tyton", "alkoholMocny", "polityka", "bukmacherNielegalny"]);
const KLUCZOWE: SponsorTyp[] = ["glowny", "techniczny", "rekaw", "plecy", "bandy", "akademia", "napoje", "bukmacher", "przewoznik"];

function kontrolaOferty(s: StanGry, of: OfertaSponsora, sz: SzczebelSponsorski, wid: Map<string, number[]>) {
  const sp = of.sponsor; const u = sp.umowa;
  if (!ZAKAZANE.has(u.branza) && !of.konkurencja && of.runda === 0) {
    const [a, b] = widelki(sz, sp.typ);
    const tol = u.zrodlo === "barter" ? 0 : a;
    sprawdz(sp.wartosc >= Math.min(tol, a) - 1 && sp.wartosc <= b * 1.0001, `oferta ${sp.nazwa} (${sp.typ}, ${NAZWA_SZCZEBLA[sz]}) ${zl(sp.wartosc)} w widełkach ${zl(a)}–${zl(b)}`);
    const k = `${sz}|${sp.typ}`; (wid.get(k) ?? wid.set(k, []).get(k)!).push(sp.wartosc);
  }
  if (u.branza !== "samorzad" && !ZAKAZANE.has(u.branza)) sprawdz(!nazwaPodejrzana(sp.nazwa), `nazwa „${sp.nazwa}” nie przypomina prawdziwej marki`);
  if (sp.typ === "techniczny" || sp.typ === "producent") sprawdz(u.branza === "odziezSportowa", `sponsor techniczny/producent „${sp.nazwa}” jest marką sprzętu sportowego (branża ${u.branza})`);
  if (ZAKAZANE.has(u.branza)) sprawdz(!!of.blokada, `oferta zakazanej branży ${u.branza} jest zablokowana`);
  if (u.branza === "bukmacher") sprawdz(!!u.licencjaMF, `bukmacher ${sp.nazwa} ma zezwolenie MF`);
}

function kariera(poziom: number) {
  ustawZiarno(1000 + poziom);
  const s = nowaGra("Tester");
  const liga = s.ligi[Math.min(poziom, s.ligi.length) - 1];
  rozpocznijKariere(s, liga.kluby[3]);
  const k = s.kluby[s.mojKlub];
  log(`\n=== ${k.nazwa} — ${liga.nazwa} (poziom ${k.poziom}) ===`);
  const wid = new Map<string, number[]>();
  const widziane = new Set<string>();
  let podpisane = 0, negocjacje = 0, zgloszenia = 0;
  const sezonStart = s.sezon;
  let dzien = 0;
  while (s.sezon < sezonStart + SEZONY && dzien++ < 400 * SEZONY) {
    if (s.koniecSezonu) { nowySezon(s); continue; }
    dalejDzien(s);
    if (s.zwolniony) { log("  (zwolniony — koniec)"); break; }
    const st = stanSponsoringu(s); const sz = szczebelKlubu(s);
    for (const of of st.oferty) if (!widziane.has(of.id)) { widziane.add(of.id); kontrolaOferty(s, of, sz, wid); }
    if (dzien % 7 === 3) {
      // gracz-automat: wolne kluczowe sloty
      for (const typ of KLUCZOWE) {
        if ((s.sponsorzy ?? []).some((x) => x.typ === typ && x.sezonDo >= s.sezon)) continue;
        const r = szukajPartnerow(s, typ);
        for (const of of r.oferty) if (!widziane.has(of.id)) { widziane.add(of.id); kontrolaOferty(s, of, sz, wid); }
        const leg = r.oferty.filter((o) => !o.blokada && (o.status === "otwarta" || o.status === "kontra") && !konfliktyOferty(s, o).length).sort((a, b) => b.sponsor.wartosc + (b.sponsor.umowa.barter?.wartoscRoczna ?? 0) - a.sponsor.wartosc - (a.sponsor.umowa.barter?.wartoscRoczna ?? 0));
        const best = leg[0]; if (!best) continue;
        if (best.sponsor.wartosc > 0) { negocjuj(s, best.id, { rodzaj: "kwota", o: 0.1 }); negocjacje++; }
        if (best.status === "wycofana") continue;
        const err = podpiszOferte(s, best.id);
        if (!err) { podpisane++; if (best.sponsor.umowa.zgloszenie?.stan === "oczekuje") { zgloszenia++; sprawdz(!umowyKlubu(s, k).some((x) => x.nazwa === best.sponsor.nazwa), `sponsor w trakcie zgłoszenia (${best.sponsor.nazwa}) nie jest na koszulce`); } }
      }
      if (dzien % 28 === 3) dzialanieObslugi(s, "event");
      const gl = s.sponsorzy.find((x) => x.typ === "glowny"); if (gl && dzien % 56 === 3) dzialanieObslugi(s, "wizyta", gl.nazwa);
      // decyzje: część ręcznie (losowo wg dnia), reszta domyślnie po terminie
      for (const x of st.sprawy) if (!x.rozstrzygnieta && dzien % 2 === 0) rozstrzygnijSprawe(s, x.id, x.opcje[dzien % x.opcje.length].id);
    }
    // kontrola umów
    for (const sp of s.sponsorzy ?? []) {
      const u = sp.umowa; if (!u || sp.sezonDo < s.sezon) continue;
      const key = `${sp.nazwa}|${sp.typ}`; if (widziane.has(key)) continue; widziane.add(key);
      sprawdz(!ZAKAZANE.has(u.branza), `umowa ${sp.nazwa}: branża dozwolona (${u.branza})`);
      sprawdz(!ocenaPrawna(u.branza, { typ: sp.typ, licencjaMF: u.licencjaMF }).zakaz, `umowa ${sp.nazwa} (${sp.typ}) zgodna z prawem reklamy`);
      if (sp.typ === "techniczny") sprawdz(branzaZNazwy(sp.nazwa, "techniczny") === "odziezSportowa" || u.branza === "odziezSportowa", `sponsor techniczny ${sp.nazwa} to marka sprzętu`);
    }
  }
  const st = stanSponsoringu(s); const p = podsumowanieSponsorow(s);
  log(`  sezon ${s.sezon}, kasa ${zl(k.kasa)} · aktywne umowy ${s.sponsorzy.filter((x) => x.sezonDo >= s.sezon).length} · gotówka ${zl(p.gotowka)}/sez. · barter+sprzęt ${zl(p.barter)} · satysfakcja śr. ${p.sat}`);
  log(`  oferty: ${widziane.size} · podpisane ${podpisane} · negocjacje ${negocjacje} · zgłoszenia strojów ${zgloszenia} · historia ${st.historia.length} · raporty ${st.raporty.length} · wierzytelności ${st.wierzytelnosci.length}`);
  const kody = new Map<string, number>(); for (const x of st.sprawy) kody.set(x.kod, (kody.get(x.kod) ?? 0) + 1);
  log(`  sprawy: ${[...kody].map(([a, b]) => `${a}×${b}`).join(", ") || "—"}`);
  for (const [kk, v] of wid) { const so = [...v].sort((a, b) => a - b); log(`  widełki ${kk}: n=${v.length}, min ${zl(so[0])}, med ${zl(so[Math.floor(so.length / 2)])}, max ${zl(so[so.length - 1])}`); }
  if (st.raporty[0]) { const r = st.raporty[0]; log(`  raport ${r.klucz}: ` + r.pozycje.slice(0, 4).map((x) => `${x.nazwa} ekw. ${zl(x.ekwiwalent)} vs ${zl(x.kwota)}/mies.`).join("; ")); }
  for (const h of st.historia.slice(0, 4)) log(`  historia: ${h.nazwa} (${h.typ}) ${h.od}–${h.do}: ${h.powod}`);
  for (const t of st.dziennik.slice(0, 6)) log(`  › ${t.tekst.slice(0, 170)}`);
  for (const sp of s.sponsorzy.filter((x) => x.sezonDo >= s.sezon).slice(0, 3)) { const c = satysfakcjaSkladniki(s, sp); log(`  satysfakcja ${sp.nazwa}: ${Math.round(sp.umowa?.satysfakcja ?? 0)} → cel ${c.cel} (${c.skladniki.map(([a, b]) => `${a} ${b > 0 ? "+" : ""}${b}`).join(", ")})`); }
  // DNA
  const dna = st.osoby.map((o) => o.dna); sprawdz(new Set(dna).size === dna.length && dna.every((x) => typeof x === "number"), `osoby sponsorów (${dna.length}) mają unikalne DNA`);
  ost.push(`${liga.nazwa}: ${podpisane} umów, sat ${p.sat}`);
  return s;
}

const stany: StanGry[] = [];
for (const p of SZCZEBLE) stany.push(kariera(p));

// determinizm
{
  const s = stany[0];
  const a = generujOferte(s, "rekaw", "det|1"), licz = stanSponsoringu(s).licznik;
  const b = generujOferte(s, "rekaw", "det|1");
  sprawdz(a.sponsor.nazwa === b.sponsor.nazwa && a.sponsor.wartosc === b.sponsor.wartosc && a.sponsor.umowa.branza === b.sponsor.umowa.branza, `determinizm oferty (${a.sponsor.nazwa}, ${zl(a.sponsor.wartosc)})`);
  void licz;
}
// zakazane branże zawsze zablokowane
{
  const s = stany[stany.length - 1];
  for (const br of ["tyton", "alkoholMocny", "polityka", "bukmacherNielegalny"] as const) { const of = generujOferte(s, "glowny", `zak|${br}`, { branza: br }); sprawdz(!!of.blokada, `zakaz: ${br} → „${of.blokada}”`); }
  sprawdz(!!ocenaPrawna("bukmacher", { typ: "akademia", licencjaMF: "x" }).zakaz, "bukmacher nie na akademii");
  sprawdz(!!ocenaPrawna("piwo", { typ: "akademia" }).zakaz, "piwo nie na akademii");
  const pr = przepisyReklam(s); sprawdz(pr.prawo.length >= 4 && !!pr.uefa.opis, "przepisy reklam dla UI");
}
// migracja starego zapisu
{
  const s = JSON.parse(JSON.stringify(stany[0])) as StanGry;
  delete s.sponsoring; for (const sp of s.sponsorzy) { delete sp.umowa; }
  s.sponsorzy.push({ nazwa: "Pub pod Kasztanem", wartosc: 1000, typ: "techniczny", sezonDo: s.sezon + 1 });
  migrujSponsoring(s);
  sprawdz(!!s.sponsoring && s.sponsorzy.filter((x) => x.sezonDo >= s.sezon).every((x) => !!x.umowa), "migracja: stan i warunki umów");
  sprawdz(!s.sponsorzy.some((x) => x.nazwa === "Pub pod Kasztanem"), `migracja: lokalna firma jako sponsor techniczny → marka sprzętu (${s.sponsorzy.find((x) => x.typ === "techniczny")?.nazwa})`);
  dalejDzien(s); sprawdz(true, "migracja: dzień gry po migracji bez błędu");
}
log(`\n${ost.join(" · ")}`);
log(bledy ? `\n✘ BŁĘDY: ${bledy}` : "\n✔ Wszystkie kontrole OK");
process.exit(bledy ? 1 : 0);
