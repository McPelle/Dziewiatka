// 27 — Lokalni sponsorzy osobiści (2.0.6 B): piekarnia, warsztat, siłownia, restauracja, sklep sportowy, gabinet
// fizjoterapii, myjnia, kwiaciarnia — firmy fikcyjne (nazwy z nazwisk właścicieli generowanych). Umowy barterowe
// i drobne kwoty, obowiązki (zdjęcie, wizyta, naklejka, autografy), naruszenia (2 → koniec), kolizja z branżą sponsora
// klubu (zgoda klubu). Skutki: portfel, kondycja i regeneracja (fizjoterapia, siłownia), morale. Uzupełnia rozgłos 2.0.4
// (marki ogólnopolskie i sprzętowe) — tu sponsorzy z najbliższej okolicy, częstsi w niższych ligach.
import type { StanGry, Zawodnik } from "../types";
import { NAZWISKA, IMIONA } from "../../data/nazwy";
import { imiennikRealnej } from "../osobyGenerowane/bariera";
import { zl } from "../losuj";
import { rozwinUmiejetnosc } from "../umiejetnosci";
import { cl, dataB, decydujeGracz, dzienB, klubZ, logB, losB, nowyIdB, osobaB, pelne } from "./stan";
import { tekstB } from "./rozmowy";
import type { BranzaLokalna, OsobaB, UmowaLokalna } from "./typy";

export const BRANZE: Record<BranzaLokalna, { nazwa: (n: string, m: string) => string; barter: string[]; wartosc: number }> = {
  piekarnia: { nazwa: (n) => `Piekarnia ${n}`, barter: ["pieczywo i drożdżówki dla całej rodziny", "chleb na zakwasie co rano"], wartosc: 150 },
  warsztat: { nazwa: (n) => `Warsztat Samochodowy ${n}`, barter: ["przegląd i wymiana opon co sezon", "naprawy auta bez kosztów robocizny"], wartosc: 250 },
  silownia: { nazwa: (n, m) => `Siłownia „Żelazo” ${m}`.trim(), barter: ["darmowy karnet i strefa regeneracji", "karnet z sauną i jacuzzi"], wartosc: 200 },
  restauracja: { nazwa: (n) => `Bistro ${n}`, barter: ["obiady po treningach", "kolacja dla dwojga raz w tygodniu"], wartosc: 300 },
  sklepSportowy: { nazwa: (n, m) => `Sport-Sklep ${n} ${m}`.trim(), barter: ["sprzęt treningowy i odzież", "rabat na korki i ochraniacze"], wartosc: 180 },
  fizjoterapia: { nazwa: (n) => `Gabinet Fizjoterapii ${n}`, barter: ["dwa zabiegi w miesiącu", "masaż i terapia manualna po meczach"], wartosc: 320 },
  myjnia: { nazwa: (n) => `Myjnia ${n}`, barter: ["mycie auta co tydzień", "kosmetyka auta raz w miesiącu"], wartosc: 90 },
  kwiaciarnia: { nazwa: (n) => `Kwiaciarnia ${n}`, barter: ["kwiaty na każdą okazję dla rodziny", "bukiety na rocznice i urodziny"], wartosc: 80 },
};
const OBOWIAZKI = ["zdjęcie z logo firmy w mediach społecznościowych raz w miesiącu", "wizytę w lokalu i autografy dla klientów", "naklejkę z logo na aucie", "koszulkę z logo na rozgrzewce przed treningiem", "udział w lokalnym festynie firmy"];

/** Popularność lokalna (0–100): rozgłos 2.0.4, gdy jest; inaczej z szczebla (w niższych ligach zawodnik to lokalna gwiazda). */
export function popularnoscLokalna(s: StanGry, z: Zawodnik): number {
  const pop = (s as StanGry & { rozglos?: { osoby: Record<string, { pop: number }> } }).rozglos?.osoby[z.id]?.pop;
  const p = klubZ(s, z)?.poziom ?? 9;
  return cl(Math.round((pop ?? 20 + (10 - p) * 3) + (p >= 4 && p <= 7 ? 15 : 0) + (z.goleKariera ?? 0) * 0.05), 0, 100);
}

export function nowaOfertaLokalna(s: StanGry, z: Zawodnik): UmowaLokalna {
  const r = losB(s, "sponsorLok", z.id, dzienB(s)); const k = klubZ(s, z);
  const branza = r.wybierz(Object.keys(BRANZE) as BranzaLokalna[]); const B = BRANZE[branza];
  let imieW = r.wybierz(IMIONA); const nazw = r.wybierz(NAZWISKA);
  for (let p = 0; p < 20 && imiennikRealnej(imieW, nazw); p++) imieW = r.wybierz(IMIONA); // nie imiennik prawdziwej osoby
  const wlasciciel = `${imieW} ${nazw}`;
  const p = k?.poziom ?? 9;
  const kolizja = r.szansa(0.12) ? "branża sponsora klubu — potrzebna zgoda zarządu" : undefined;
  return { id: nowyIdB(s, "sl"), firma: B.nazwa(nazw, k?.miasto ?? ""), branza, wlasciciel, miesiecznie: p <= 4 ? r.int(2, 8) * 100 : r.int(0, 4) * 50, barter: r.wybierz(B.barter), obowiazek: r.wybierz(OBOWIAZKI), od: s.sezon, do: s.sezon + 1, wpisy: 0, naruszenia: 0, zablokowana: kolizja };
}
export function przyjmijLokalnego(s: StanGry, zid: string, id: string): string {
  const o = osobaB(s, zid); const of = o.ofertySponsorow.find((x) => x.id === id); if (!of) return "Oferta wygasła.";
  o.ofertySponsorow = o.ofertySponsorow.filter((x) => x.id !== id);
  if (of.zablokowana && losB(s, "zgodaSp", zid, id).szansa(0.5)) return `${of.firma}: zarząd klubu nie zgadza się (${of.zablokowana}).`;
  if (o.sponsorzy.length >= 3) return "Masz już trzech lokalnych sponsorów — więcej nie da się pogodzić z obowiązkami.";
  of.zablokowana = undefined; o.sponsorzy.push(of);
  logB(s, o, 27, "🤝", `Umowa z firmą ${of.firma}: ${of.barter}${of.miesiecznie ? ` i ${zl(of.miesiecznie)} miesięcznie` : ""} — w zamian ${of.obowiazek}.`, 2);
  return `Podpisano: ${of.firma}.`;
}
export function odrzucLokalnego(s: StanGry, zid: string, id: string): string { const o = osobaB(s, zid); o.ofertySponsorow = o.ofertySponsorow.filter((x) => x.id !== id); return "Oferta odrzucona."; }
/** Gracz wykonuje obowiązek (zdjęcie, wizyta) — liczy się na bieżący miesiąc. */
export function wykonajObowiazek(s: StanGry, zid: string, id: string): string {
  const z = s.zawodnicy[zid]; const o = osobaB(s, zid); const u = o.sponsorzy.find((x) => x.id === id); if (!u) return "Brak umowy.";
  u.wpisy++; logB(s, o, 27, "📸", tekstB(s, "sponsor_wpis", `spW|${zid}|${id}|${u.wpisy}`, { firma: u.firma, imie: pelne(z) }));
  return `Obowiązek wykonany: ${u.obowiazek}.`;
}

export function sponsorzyLokalniDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const d = dataB(s); const gracz = decydujeGracz(s, z.id);
  // oferty: co 4 tygodnie sprawdzenie (szansa z popularności lokalnej), najwyżej 2 oczekujące
  if (d.getDate() === 15 && z.klubId && z.wiek >= 16) {
    const r = losB(s, "ofSp", z.id, `${d.getFullYear()}-${d.getMonth()}`);
    const pop = popularnoscLokalna(s, z);
    if (o.ofertySponsorow.length < 2 && o.sponsorzy.length < 3 && r.szansa(cl(pop / 220, 0.02, 0.35))) {
      const of = nowaOfertaLokalna(s, z);
      o.ofertySponsorow.push(of);
      logB(s, o, 27, "🏪", tekstB(s, "sponsor_oferta", `spO|${z.id}|${of.id}`, { wlasciciel: of.wlasciciel, firma: of.firma, barter: of.barter, obowiazek: of.obowiazek }), gracz ? 2 : 1);
      if (!gracz) { if (r.szansa(0.7)) przyjmijLokalnego(s, z.id, of.id); else odrzucLokalnego(s, z.id, of.id); }
    }
  }
  // ostatni dzień miesiąca: rozliczenie — wpłata, barter, obowiązki
  const jutro = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  if (jutro.getDate() !== 1) return;
  for (const u of [...o.sponsorzy]) {
    if (!gracz && losB(s, "obowAI", z.id, u.id, d.getMonth()).szansa(0.88)) u.wpisy++;
    const pf = s.kontrakty?.portfele?.[z.id];
    if (u.wpisy > 0) {
      if (pf) pf.saldo += u.miesiecznie + Math.round(BRANZE[u.branza].wartosc * 0.5);
      if (u.branza === "fizjoterapia") z.kondycja = cl(z.kondycja + 2, 0, 100);
      if (u.branza === "silownia") rozwinUmiejetnosc(z, "sila", 0.04);
      if (u.branza === "restauracja" || u.branza === "kwiaciarnia") z.morale = cl(z.morale + 1, 0, 100);
    } else {
      u.naruszenia++;
      logB(s, o, 27, "📵", `${u.firma}: brak obiecanego (${u.obowiazek}) — właściciel dzwoni z pretensjami.`, 2);
      if (u.naruszenia >= 2) { o.sponsorzy = o.sponsorzy.filter((x) => x !== u); logB(s, o, 27, "✂️", `${u.firma} kończy współpracę.`, 2); continue; }
    }
    u.wpisy = 0;
    if (u.do < s.sezon) { o.sponsorzy = o.sponsorzy.filter((x) => x !== u); logB(s, o, 27, "🏁", `Umowa z firmą ${u.firma} wygasła.`); }
  }
}
