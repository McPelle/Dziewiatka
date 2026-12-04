// Obsługa sponsorów: satysfakcja (wyniki, frekwencja, TV, wizerunek, realizacja świadczeń, obsługa partnerów), posty
// w mediach klubu, eventy i wizyty zawodników, loża VIP, miesięczny raport ekwiwalentu reklamowego (stadion, TV/internet,
// media społecznościowe), barter księgowany jako oszczędność, bankructwo sponsora w trakcie sezonu (wierzytelność do syndyka),
// koszulka bez sponsora jako sygnał kryzysu.
import { zapiszWplyw } from "../poprawkiGracza/sponsorzy";
import type { Sponsor, SponsorTyp, StanGry } from "../types";
import { BRANZE } from "./branze";
import { warunkiDomyslne } from "./oferty";
import { CPM, WIDOWNIA_TV, ZASIEG_POSTA, centralny } from "./szczebel";
import { dzienGry, losS, mojKlub, stanSponsoringu, szczebelKlubu, wiad, zaokr, zlS } from "./stan";
import type { WarunkiUmowy } from "./typy";

export const WAGA_TYPU: Record<SponsorTyp, number> = {
  glowny: 1, tytularny: 0.8, techniczny: 0.5, stadionowy: 0.6, producent: 0.3, rekaw: 0.35, plecy: 0.3, spodenki: 0.2, bandy: 0.25, telebim: 0.15, trybuna: 0.2,
  napoje: 0.1, medyczny: 0.08, motoryzacyjny: 0.12, finansowy: 0.2, bukmacher: 0.25, medialny: 0.1, akademia: 0.08, treningowy: 0.1, przewoznik: 0.08,
};

export const aktywniS = (s: StanGry): Sponsor[] => (s.sponsorzy ?? []).filter((x) => x && x.sezonDo >= s.sezon);

/** Każda aktywna umowa ma warunki (leniwie — stare zapisy, sponsorzy startowi i odnowienia z sezon.ts). */
export function zapewnijWarunki(s: StanGry): void {
  for (const sp of aktywniS(s)) if (!sp.umowa) sp.umowa = warunkiDomyslne(s, sp);
}
export const umowaS = (s: StanGry, sp: Sponsor): WarunkiUmowy => (sp.umowa ??= warunkiDomyslne(s, sp));

export function realizacja(s: StanGry, sp: Sponsor) {
  const st = stanSponsoringu(s); const id = umowaS(s, sp).id;
  let r = st.realizacja[id];
  if (!r || r.sezon !== s.sezon) r = st.realizacja[id] = { sezon: s.sezon, posty: 0, eventy: 0, wizyty: 0, mecze: 0, loza: 0 };
  return r;
}

export const zmienSat = (u: WarunkiUmowy, d: number) => { u.satysfakcja = Math.max(0, Math.min(100, Math.round((u.satysfakcja + d) * 10) / 10)); };

/** Koszt miesięczny poziomu obsługi „premium” (dodatkowa osoba / agencja do obsługi partnerów). */
export function kosztObslugi(s: StanGry): number {
  const st = stanSponsoringu(s); if (st.obsluga !== "premium") return 0;
  return { ekstraklasa: 60_000, liga1: 15_000, liga2: 6_000, liga3: 2_000, liga4: 800, liga5: 500, okregowa: 300, klasaA: 100, klasaB: 50 }[szczebelKlubu(s)];
}

/** Docelowa satysfakcja sponsora i jej składniki (do UI). */
export function celSatysfakcji(s: StanGry, sp: Sponsor): { cel: number; skladniki: [string, number][] } {
  const k = mojKlub(s)!; const st = stanSponsoringu(s); const u = umowaS(s, sp); const sz = szczebelKlubu(s);
  const n = s.ligi?.[k.poziom - 1]?.kluby.length ?? 16;
  const sk: [string, number][] = [];
  const msc = st.flagi.miejsce; if (msc) sk.push(["miejsce w tabeli", Math.round(((n - msc) / Math.max(1, n - 1) - 0.5) * 20)]);
  sk.push(["forma", Math.round(Math.max(-10, Math.min(10, (st.flagi.forma ?? 0) * 2)))]);
  const frek = st.frekwencja.mecze ? st.frekwencja.suma / st.frekwencja.mecze : 0;
  if (frek && k.pojemnosc) sk.push(["frekwencja", Math.round((frek / k.pojemnosc - 0.5) * 16)]);
  sk.push(["nastroje kibiców", Math.max(-8, Math.round(((s.zaufanieKibicow ?? 60) - 60) / 6))]);
  if (centralny(sz)) sk.push(["transmisje TV", sz === "ekstraklasa" ? 6 : 3]);
  const r = realizacja(s, sp);
  const miesiac = Math.max(1, Math.min(10, Math.round((st.flagi.miesiacSezonu ?? 1))));
  if (u.wymogi.socialMies > 0) sk.push(["posty w mediach klubu", Math.round(Math.max(-10, Math.min(6, (r.posty / (u.wymogi.socialMies * miesiac) - 1) * 15)))]);
  if (u.wymogi.lozaVip > 0 && !(k.obiekty?.loze ?? 0)) sk.push(["brak loży VIP", -8]);
  if (st.obsluga === "premium") sk.push(["obsługa premium", 6]); else if (st.obsluga === "minimalna") sk.push(["obsługa minimalna", -7]);
  if ((st.flagi.skandal ?? 0) > 0) sk.push(["afery wokół klubu", -Math.round(st.flagi.skandal)]);
  if (sp.patron || u.zrodlo === "bylyZawodnik") sk.push(["sentyment do klubu", 8]);
  const lata = s.sezon - u.odSezonu; if (lata >= 3) sk.push(["lata współpracy", Math.min(6, lata)]);
  if (BRANZE[u.branza]?.kod === "samorzad") sk.push(["urząd (dotacja)", 5]);
  const roi = st.flagi[`roi:${u.id}`]; if (roi != null) sk.push(["ekwiwalent reklamowy", Math.round(Math.max(-6, Math.min(6, (roi - 1) * 5)))]);
  const cel = Math.max(5, Math.min(98, 58 + sk.reduce((a, x) => a + x[1], 0)));
  return { cel, skladniki: sk };
}

/** Tygodniowy krok obsługi: satysfakcja dąży do celu, posty (wg poziomu obsługi), wyciszanie afer. */
export function tydzienObslugi(s: StanGry): void {
  const st = stanSponsoringu(s);
  for (const sp of aktywniS(s)) {
    const u = umowaS(s, sp);
    const { cel } = celSatysfakcji(s, sp);
    zmienSat(u, (cel - u.satysfakcja) * 0.15);
    // posty w mediach klubu — tygodniowo ¼ miesięcznego wymogu (wg obsługi)
    const r = realizacja(s, sp); const mn = st.obsluga === "premium" ? 1.2 : st.obsluga === "standard" ? 0.95 : 0.4;
    const los = losS(s, "posty", sp.nazwa, dzienGry(s));
    r.posty += Math.floor(u.wymogi.socialMies * mn / 4 + los.f());
  }
  if ((st.flagi.skandal ?? 0) > 0) st.flagi.skandal = Math.max(0, st.flagi.skandal - 1.5);
  st.flagi.forma = (st.flagi.forma ?? 0) * 0.85;
}

/** Miesięczny krok: raport ekwiwalentu, barter, koszt obsługi, bankructwa, koszulka bez sponsora. */
export function miesiacObslugi(s: StanGry, klucz: string): void {
  const st = stanSponsoringu(s); const k = mojKlub(s)!; const sz = szczebelKlubu(s);
  st.flagi.miesiacSezonu = (st.flagi.miesiacSezonu ?? 0) + 1;
  // — raport ekwiwalentu reklamowego —
  const widzowie = st.flagi[`fm:${klucz}`] ?? 0; const meczeTv = st.flagi[`tv:${klucz}`] ?? 0;
  const pozycje: import("./typy").RaportMiesiaca["pozycje"] = [];
  for (const sp of aktywniS(s)) {
    const u = umowaS(s, sp); const r = realizacja(s, sp); const w = WAGA_TYPU[sp.typ] ?? 0.1;
    const tv = meczeTv * WIDOWNIA_TV[sz] * (centralny(sz) ? 1 : 0.6);
    const posty = Math.max(0, r.posty - (st.flagi[`p:${u.id}`] ?? 0)); st.flagi[`p:${u.id}`] = r.posty;
    const social = posty * ZASIEG_POSTA[sz];
    const ekw = Math.round(widzowie * w * CPM.stadion / 1000 * 3 + tv * w * CPM.tv / 1000 * 15 + social * CPM.social / 1000);
    const kwotaM = (sp.wartosc + (u.barter?.wartoscRoczna ?? 0)) / 10;
    if (widzowie + meczeTv > 0) st.flagi[`roi:${u.id}`] = kwotaM > 0 ? Math.round(ekw / kwotaM * 100) / 100 : 2; // przerwa zimowa nie psuje oceny
    pozycje.push({ nazwa: sp.nazwa, typ: sp.typ, ekwiwalent: ekw, kwota: Math.round(kwotaM), widzowieStadion: widzowie, widzowieTv: Math.round(tv), zasiegSocial: social, satysfakcja: Math.round(u.satysfakcja) });
  }
  if (pozycje.length) { st.raporty.unshift({ klucz, sezon: s.sezon, pozycje }); if (st.raporty.length > 24) st.raporty.length = 24; }
  // — barter: świadczenia rzeczowe (ok. 1/10 rocznej wartości na miesiąc rozgrywek) —
  let barter = 0; const opisy: string[] = [];
  for (const sp of aktywniS(s)) {
    const u = umowaS(s, sp); if (!u.barter || u.wstrzymanyBarter) continue;
    const m = Math.round(u.barter.wartoscRoczna / 10); if (m <= 0) continue;
    barter += m; opisy.push(`${sp.nazwa} (${u.barter.opis})`);
    zapiszWplyw(s, `${sp.nazwa} — barter`, m, "barter");
  }
  if (barter > 0) { k.kasa += barter; if (st.flagi.barterMsg !== s.sezon) { st.flagi.barterMsg = s.sezon; wiad(s, `🤝 Świadczenia barterowe sponsorów (ok. ${zlS(barter)}/mies. oszczędności): ${opisy.slice(0, 3).join("; ")}.`); } }
  // — koszt obsługi premium —
  const ko = kosztObslugi(s); if (ko > 0) k.kasa -= ko;
  // — bankructwo sponsora —
  for (const sp of aktywniS(s)) {
    const u = umowaS(s, sp); const b = BRANZE[u.branza]; if (!b || u.branza === "samorzad") continue;
    const p = 0.0028 * b.ryzykoBankructwa * { mikro: 2, mala: 1.5, srednia: 1, duza: 0.4 }[u.wielkosc];
    if (!losS(s, "upadlosc", sp.nazwa, klucz).szansa(p)) continue;
    const wplacono = sp.wplaconoNr === s.sezon ? sp.wplaconoSezon ?? 0 : 0;
    const dlug = Math.max(0, Math.round(sp.wartosc - wplacono));
    s.sponsorzy = s.sponsorzy.filter((x) => x !== sp);
    st.historia.unshift({ nazwa: sp.nazwa, typ: sp.typ, branza: u.branza, od: u.odSezonu, do: s.sezon, wartosc: sp.wartosc, powod: "upadłość sponsora", satysfakcja: Math.round(u.satysfakcja) });
    if (dlug > 0) st.wierzytelnosci.push({ nazwa: sp.nazwa, kwota: dlug, sezon: s.sezon });
    s.zarzad = Math.max(0, (s.zarzad ?? 50) - (sp.typ === "glowny" ? 4 : 1));
    wiad(s, `💥 ${u.firma ?? sp.nazwa} ogłasza upadłość — umowa (${sp.typ === "glowny" ? "sponsor główny" : "partner"}) przestaje działać.${dlug > 0 ? ` Klub zgłasza wierzytelność ${zlS(dlug)} do syndyka (odzyskamy może kilkanaście procent).` : ""}${sp.typ === "glowny" ? " Na koszulce zostaje puste miejsce." : ""}`);
  }
  // — koszulka bez sponsora głównego —
  const glowny = aktywniS(s).find((x) => x.typ === "glowny" && x.umowa?.zgloszenie?.stan !== "oczekuje");
  if (!glowny && sz !== "klasaB" && !s.okres) {
    st.flagi.bezSponsora = (st.flagi.bezSponsora ?? 0) + 1;
    if (st.flagi.bezSponsora === 1 || st.flagi.bezSponsora % 3 === 0) {
      s.zarzad = Math.max(0, (s.zarzad ?? 50) - 1);
      wiad(s, `👕 Drużyna gra w koszulkach bez sponsora na piersi — w mediach i wśród kibiców to sygnał kryzysu. ${centralny(sz) ? "Agencje pytają o „okazyjną cenę”." : "Ktoś w mieście musi się znaleźć."}`);
    }
  } else st.flagi.bezSponsora = 0;
}

/** Działania klubu wobec sponsorów (UI): event, wizyta zawodników, post specjalny. Zwraca komunikat. */
export function dzialanieObslugi(s: StanGry, rodzaj: "event" | "wizyta" | "post", nazwa?: string): string {
  const k = mojKlub(s); if (!k) return "Brak klubu.";
  const sz = szczebelKlubu(s); const st = stanSponsoringu(s);
  const lista = aktywniS(s);
  const sp = nazwa ? lista.find((x) => x.nazwa === nazwa) : undefined;
  const dzien = dzienGry(s);
  if (rodzaj === "event") {
    if ((st.flagi.ostatniEvent ?? -99) > dzien - 14) return "Ostatni event był niedawno — partnerzy też mają kalendarze (co najmniej 2 tygodnie przerwy).";
    const koszt = { ekstraklasa: 40_000, liga1: 12_000, liga2: 5_000, liga3: 2_000, liga4: 800, liga5: 500, okregowa: 400, klasaA: 200, klasaB: 100 }[sz];
    if (k.kasa < koszt) return `Event kosztuje ${zlS(koszt)} — brakuje pieniędzy.`;
    k.kasa -= koszt; st.flagi.ostatniEvent = dzien;
    for (const x of lista) { realizacja(s, x).eventy++; zmienSat(umowaS(s, x), ["glowny", "tytularny", "techniczny", "stadionowy"].includes(x.typ) ? 6 : 3); }
    const co = losS(s, "event", dzien).z(sz === "klasaB" || sz === "klasaA" ? ["grill dla sponsorów po meczu", "turniej oldbojów z partnerami klubu", "festyn z loterią fantową"] : sz === "okregowa" || sz === "liga4" || sz === "liga5" ? ["spotkanie partnerów w klubowej świetlicy", "mecz sponsorzy kontra działacze", "wieczór partnerów z drużyną"] : ["śniadanie biznesowe w loży", "gala partnerów z drużyną", "klub biznesu z prezentacją pakietów na kolejny sezon"]);
    wiad(s, `🥂 Event sponsorski: ${co} (${zlS(koszt)}). Partnerzy zadowoleni.`);
    return `Zorganizowano: ${co}.`;
  }
  if (rodzaj === "wizyta") {
    if (!sp) return "Wybierz sponsora.";
    const r = realizacja(s, sp); const u = umowaS(s, sp);
    if ((st.flagi[`wiz:${u.id}`] ?? -99) > dzien - 21) return "Zawodnicy byli u tego sponsora niedawno.";
    st.flagi[`wiz:${u.id}`] = dzien; r.wizyty++; zmienSat(u, 9);
    const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
    for (const z of kadra.slice(0, 3)) z.morale = Math.max(0, z.morale - 1);
    const co = u.branza === "samorzad" ? losS(s, "wizyta", sp.nazwa, dzien).z(["spotkanie z wójtem i radnymi", "zajęcia z dziećmi w szkole gminnej", "udział w gminnym festynie"]) : losS(s, "wizyta", sp.nazwa, dzien).z(["autografy dla pracowników", "zdjęcia do kampanii reklamowej", "spotkanie z dziećmi pracowników", "sesja do kalendarza firmy", "otwarcie nowego oddziału"]);
    wiad(s, `📸 Trzech zawodników odwiedziło ${sp.nazwa}: ${co}. Sponsor zachwycony, w szatni lekki pomruk („znowu po treningu?”).`);
    return `Wizyta u ${sp.nazwa}: ${co}.`;
  }
  if (!sp) return "Wybierz sponsora.";
  const r = realizacja(s, sp); r.posty += 2; zmienSat(umowaS(s, sp), 2);
  return `Post z partnerem ${sp.nazwa} w mediach klubu (zasięg ok. ${Math.round(ZASIEG_POSTA[sz] * 2).toLocaleString("pl-PL")}).`;
}

/** Rozliczenie świadczeń na koniec sezonu (niezrealizowane eventy/wizyty = niższa satysfakcja). Zwraca listę braków. */
export function rozliczSwiadczenia(s: StanGry): string[] {
  const out: string[] = [];
  for (const sp of aktywniS(s)) {
    const u = umowaS(s, sp); const r = realizacja(s, sp);
    const brakE = Math.max(0, u.wymogi.eventySezon - r.eventy), brakW = Math.max(0, u.wymogi.wizytySezon - r.wizyty);
    if (brakE + brakW > 0) { zmienSat(u, -(brakE * 5 + brakW * 6)); out.push(`${sp.nazwa}: brak ${brakE ? `${brakE} event.` : ""}${brakE && brakW ? " i " : ""}${brakW ? `${brakW} wizyt zawodników` : ""}`); }
  }
  return out;
}

/** Odzysk wierzytelności od upadłych sponsorów (raz, w kolejnym sezonie). */
export function odzyskWierzytelnosci(s: StanGry): void {
  const st = stanSponsoringu(s); const k = mojKlub(s); if (!k) return;
  for (const w of st.wierzytelnosci) {
    if (w.odzysk != null || w.sezon >= s.sezon) continue;
    const p = 0.08 + losS(s, "syndyk", w.nazwa).f() * 0.25;
    w.odzysk = zaokr(w.kwota * p); k.kasa += w.odzysk;
    wiad(s, `⚖️ Syndyk masy upadłości ${w.nazwa} wypłacił klubowi ${zlS(w.odzysk)} z ${zlS(w.kwota)} wierzytelności (${Math.round(p * 100)}%).`);
  }
  st.wierzytelnosci = st.wierzytelnosci.filter((w) => w.sezon >= s.sezon - 3);
}
