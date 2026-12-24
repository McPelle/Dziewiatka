// Plan dnia treningowego: rytm tygodnia wg szczebla (Ekstraklasa — dwie sesje, siłownia, wideo; B klasa — dwa treningi
// wieczorem po pracy), mikrocykl względem meczu (MD+2 … MD-1), pogoda i stan boiska (zalane → sztuczne / orlik / sala),
// sztab (trener bramkarzy, przygotowania fizycznego, analityk), frekwencja i fokus tygodnia. Wszystko z ziarna dnia.
import { PREFIKS_ZGLOSZENIA } from "../kadryLimity/zgloszenie"; // P7: zgłoszenie ≠ nieobecność na treningu
import type { Dzien } from "../dzien";
import { kluczDnia } from "../planDnia";
import { treningiMoje } from "../sezon";
import { poziomSztabu } from "../sztab";
import { etapUrazu } from "../urazy";
import { um } from "../umiejetnosci";
import { dopKlubu } from "../odmiana";
import type { Intensywnosc, Klub, StanGry, Trening, Zawodnik } from "../types";
import { RODZINA, pasujace, zbudujBlok, type Gdzie, type KtxCw, type Rodzina, type Tag } from "./cwiczenia";
import { obecnosc } from "./frekwencja";
import { czy, losZ, wazone, wez, type Los } from "./los";
import { ciemnoO, miejsca, pogodaDnia, stanBoiska } from "./pogodaDnia";
import type { Blok, DzienTreningu, Miejsce, Nieobecnosc, PogodaDnia, Sesja, Spoznienie, StanBoiska, Szczebel, TypSesji } from "./typy";
import { etykietaMd, jednostkaDnia, SZABLON, type WyborDnia } from "./metodyka";
import { stanTreninguOdczyt } from "./stan";
import { KATALOG } from "./katalogUm";

export const szczebelPoziomu = (poziom: number): Szczebel => (poziom <= 3 ? "pro" : poziom <= 5 ? "polpro" : "amator");

/** Godzina głównych zajęć wg szczebla (zawodowcy rano, amatorzy po pracy). */
function godzinaGlowna(poziom: number, data: Date, r: Los): number {
  const lato = data.getMonth() >= 4 && data.getMonth() <= 7;
  if (poziom <= 2) return wez(r, [10.5, 10.5, 11]);
  if (poziom === 3) return wez(r, [10, 10.5, 11]);
  if (poziom === 4) return wez(r, [16, 16.5, 17]);
  if (poziom === 5) return wez(r, [17.5, 18]);
  if (poziom === 6) return lato ? 18.5 : 18;
  if (poziom === 7) return lato ? 19 : 18.5;
  return lato ? 19 : wez(r, [18.5, 19]);
}
const fmtGodz = (h: number) => `${Math.floor(h)}:${h % 1 ? "30" : "00"}`;
const pora = (h: number): Sesja["pora"] => (h < 12 ? "rano" : h < 14 ? "poludnie" : h < 17.5 ? "popoludnie" : "wieczor");

// ——————————————————— TYDZIEŃ ———————————————————
export interface SlotTyg { idx: number; data: Date; md: number | null; mdPo: number | null; boisko: number; silownia: boolean; wideo: "rywal" | "mecz" | null; odnowa: boolean; waga: number; udzial: number }

/** Dni meczowe tygodnia (liga + puchar) i odległości dnia od meczów. */
function odlegloscOdMeczu(tydzien: Dzien[], idx: number): { md: number | null; mdPo: number | null } {
  const mecze = tydzien.filter((d) => d.typ === "mecz" || d.typ === "zalegly" || d.typ === "puchar").map((d) => d.idx); // 2.1.22: zaległy mecz ligowy w środku tygodnia
  const przed = mecze.filter((m) => m > idx), po = mecze.filter((m) => m < idx);
  const ligowy = tydzien.find((d) => d.typ === "mecz")?.idx ?? 5;
  return { md: przed.length ? Math.min(...przed) - idx : null, mdPo: po.length ? idx - Math.max(...po) : idx + 7 - ligowy };
}

/** Rytm tygodnia: które dni kalendarza mają zajęcia, ile sesji, gdzie siłownia i wideo; udział dni w tygodniowym rozwoju. */
export function rytmTygodnia(s: StanGry, tydzien: Dzien[], dzisLive?: string): SlotTyg[] {
  const k = s.kluby[s.mojKlub];
  const freq = treningiMoje(s);
  const sz = szczebelPoziomu(k.poziom);
  const kandydaci = tydzien.filter((d) => d.typ === "trening" && (!d.akt || d.akt.rodzaj === "trening"));
  if (!kandydaci.length) return [];
  const obowiazkowe = new Set(kandydaci.filter((d) => d.akt?.rodzaj === "trening" || (dzisLive && kluczDnia(d.data) === dzisLive)).map((d) => d.idx));
  const pozaDniami = (freq >= 5 ? 1 : 0) + (freq >= 4 ? 1 : 0); // poniedziałkowa regeneracja i rozruch MD-1 (dni bez slotu treningowego)
  let n = Math.max(1, freq - pozaDniami);
  const sloty: SlotTyg[] = kandydaci.map((d) => ({ idx: d.idx, data: d.data, ...odlegloscOdMeczu(tydzien, d.idx), boisko: 0, silownia: false, wideo: null, odnowa: false, waga: 0, udzial: 0 }));
  // wybór dni: obowiązkowe, potem maksymalny odstęp (2 z 3 → pierwszy i ostatni)
  const wybrane = new Set<number>(obowiazkowe);
  if (n >= sloty.length) sloty.forEach((x) => wybrane.add(x.idx));
  else {
    const kolej = n === 1 ? [sloty[Math.floor(sloty.length / 2)]] : [sloty[0], sloty[sloty.length - 1], ...sloty.slice(1, -1)];
    for (const x of kolej) { if (wybrane.size >= Math.max(n, obowiazkowe.size)) break; wybrane.add(x.idx); }
  }
  for (const x of sloty) if (wybrane.has(x.idx)) x.boisko = 1;
  // dodatkowe sesje (zawodowcy): druga sesja w dniu najdalszym od meczu
  let extra = n - wybrane.size;
  const doPodwojenia = sloty.filter((x) => x.boisko && (x.md ?? 9) >= 3 && (x.mdPo ?? 9) >= 2).sort((a, b) => (b.md ?? 9) - (a.md ?? 9));
  for (const x of doPodwojenia) { if (extra <= 0) break; x.boisko = 2; extra--; }
  // siłownia: zawodowcy — jedna z dwóch sesji w dniu siły; III–IV liga — blok siłowy po treningu (w planie dnia)
  const dzienSily = sloty.filter((x) => x.boisko >= 2 && (x.mdPo ?? 9) >= 3).sort((a, b) => (b.md ?? 9) - (a.md ?? 9))[0];
  if (dzienSily && sz === "pro") dzienSily.silownia = true;
  // wideo: zawodowcy (i kluby z analitykiem) — rywal na MD-2 / najbliżej meczu ≥2, po meczu w pierwszym dniu
  const analityk = poziomSztabu(s, "analityk") > 0;
  if (sz === "pro" || analityk || k.poziom <= 4) {
    const naRywala = sloty.filter((x) => x.boisko && (x.md ?? 0) >= 2).sort((a, b) => (a.md ?? 9) - (b.md ?? 9))[0];
    if (naRywala) naRywala.wideo = "rywal";
    const po = sloty.filter((x) => x.boisko && x !== naRywala && (x.mdPo ?? 9) <= 3).sort((a, b) => (a.mdPo ?? 9) - (b.mdPo ?? 9))[0];
    if (po && sz === "pro" && k.poziom <= 2) po.wideo = "mecz";
  }
  for (const x of sloty) if (x.boisko && sz === "pro" && (x.mdPo ?? 9) <= 2) x.odnowa = true;
  for (const x of sloty) x.waga = x.boisko - (x.silownia ? 0.4 : 0);
  const suma = sloty.reduce((a, x) => a + x.waga, 0) || 1;
  for (const x of sloty) x.udzial = x.waga / suma;
  return sloty;
}

/** Rytm okresu przygotowawczego: zawodowcy 9–11 jednostek w tygodniu (dwa treningi dziennie), III–IV liga 4–5, amatorzy 2–3. */
function slotPrzygotowan(s: StanGry, d: Dzien): SlotTyg {
  const k = s.kluby[s.mojKlub]; const sz = szczebelPoziomu(k.poziom); const i = d.idx; const freq = treningiMoje(s);
  const boisko = sz === "pro" ? (i <= 4 ? (i % 2 === 0 ? 2 : 1) : i === 5 ? 1 : 0)
    : sz === "polpro" ? ([0, 1, 3, 4].includes(i) || (freq >= 5 && i === 5) ? 1 : 0)
      : ((freq >= 3 ? [1, 3, 5] : [1, 3]).includes(i) ? 1 : 0);
  return { idx: i, data: d.data, md: null, mdPo: null, boisko, silownia: sz === "pro" && (i === 0 || i === 3) && boisko >= 2, wideo: null, odnowa: false, waga: boisko, udzial: 0 };
}

// ——————————————————— DZIEŃ ———————————————————
function faza(md: number | null, mdPo: number | null, sz: Szczebel, nrSesji: number, ileSesjiTyg: number): { opis: string; tagi: Tag[] } {
  if (sz === "amator" && ileSesjiTyg <= 3) {
    if (md != null && md <= 1) return { opis: "ostatni trening przed meczem — rozruch i stałe fragmenty", tagi: ["lekki", "sfg"] };
    if (nrSesji === 0 && ileSesjiTyg >= 2) return { opis: "pierwszy trening w tygodniu — kondycja i gra", tagi: ["wytrz", "sila"] };
    if (md != null && md <= 3) return { opis: "trening przed meczem — taktyka, stałe fragmenty, gierka", tagi: ["takt", "sfg", "szybk"] };
    return { opis: "środek tygodnia — technika i gra", tagi: ["tech", "wytrz"] };
  }
  if (md === 1) return { opis: "MD-1 · rozruch przedmeczowy", tagi: ["lekki", "sfg"] };
  if (mdPo != null && mdPo <= 1) return { opis: "MD+1 · regeneracja po meczu", tagi: ["regen", "lekki"] };
  if (md === 2) return { opis: "MD-2 · szybkość, taktyka i stałe fragmenty", tagi: ["szybk", "sfg", "takt"] };
  if (md === 3) return { opis: "MD-3 · wytrzymałość i duże gry", tagi: ["wytrz", "takt"] };
  if (md === 4) return { opis: "MD-4 · siła i pojedynki (małe gry)", tagi: ["sila"] };
  if (mdPo != null && mdPo <= 2) return { opis: `MD+2 · trening uzupełniający${sz === "pro" ? " (rezerwowi) i odnowa (grający)" : ""}`, tagi: ["tech", "regen", "sila"] };
  if (md != null && md >= 5) return { opis: `MD-${md} · technika i obciążenia ogólne`, tagi: ["tech", "sila", "wytrz"] };
  return { opis: "tydzień bez meczu — mocniejsze obciążenia", tagi: ["wytrz", "sila", "tech"] };
}

/** Decyzja, gdzie odbędą się zajęcia boiskowe (stan boiska, pogoda, ciemność, szczebel). */
function wybierzMiejsce(k: Klub, sz: Szczebel, data: Date, godz: number, pog: PogodaDnia, b: StanBoiska, r: Los): { m: Miejsce; gdzie: Gdzie; przen?: string } {
  const M = miejsca(k, sz);
  const ciemno = ciemnoO(data, godz);
  const zima = data.getMonth() >= 10 || data.getMonth() <= 2;
  const nieGrywalne = b.kod === "zalany" || b.kod === "zasniezony" || b.kod === "zmrozony";
  if (sz === "pro") {
    if (nieGrywalne || (b.kod === "grzaski" && czy(r, 0.5))) {
      if (k.poziom <= 2 && zima && (pog.kod === "snieg" || pog.kod === "mroz")) return { m: M.hala, gdzie: "trawa", przen: `${b.opis} — zajęcia w hali pneumatycznej` };
      return { m: M.sztuczne, gdzie: "trawa", przen: `${b.opis} — przenosimy się na sztuczne boisko, żeby oszczędzać murawę` };
    }
    return { m: M.glowne, gdzie: "trawa" };
  }
  const maSwiatla = sz === "polpro" || k.murawa === "sztuczna" || (k.poziom === 6 && losZ("swiatla", k.id)() < 0.5);
  if (pog.kod === "mroz" && pog.temp <= -9) return { m: M.sala, gdzie: "sala", przen: `mróz (${pog.temp}°C) — zajęcia w sali` };
  if (nieGrywalne) {
    if (sz === "polpro") return { m: M.sztuczne, gdzie: "trawa", przen: `${b.opis} — trening na sztucznym boisku` };
    if (b.kod === "zasniezony" && pog.opad > 6) return { m: M.sala, gdzie: "sala", przen: `${b.opis} — orlik też zasypany, trening w sali` };
    return { m: M.orlik, gdzie: "orlik", przen: `${b.opis} — trening na orliku` };
  }
  if (b.kod === "grzaski" && sz === "polpro" && czy(r, 0.4)) return { m: M.sztuczne, gdzie: "trawa", przen: `${b.opis} — gospodarz obiektu nie zgodził się na trening na płycie przed meczem` };
  if (ciemno && !maSwiatla) return { m: M.orlik, gdzie: "orlik", przen: "boisko bez oświetlenia — po zmroku trening na orliku" };
  if (sz === "amator" && b.kod === "grzaski" && czy(r, 0.5)) return { m: M.orlik, gdzie: "orlik", przen: `${b.opis} — gospodarz prosi, żeby nie niszczyć płyty przed meczem; trening na orliku` };
  return { m: M.glowne, gdzie: M.glowne.kod === "stadion" && M.glowne.nawierzchnia === "sztuczna" ? "orlik" : "trawa" };
}

function pozycjeWykonawcow(zs: Zawodnik[]): string[] {
  return [...zs].filter((z) => z.poz !== "BR").sort((a, b) => (um(b, "rozne") + um(b, "wolne")) - (um(a, "rozne") + um(a, "wolne"))).slice(0, 3).map((z) => z.nazwisko);
}

/** Nazwa najbliższego rywala ligowego (dopełniacz). */
function rywal(s: StanGry): string | undefined {
  const liga = s.ligi[s.kluby[s.mojKlub].poziom - 1];
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!para) return undefined;
  const id = para[0] === s.mojKlub ? para[1] : para[0];
  const n = s.kluby[id]?.nazwa;
  return n ? dopKlubu(n) : undefined;
}

/** Wybór rodziny z wagami: zgodność z fazą mikrocyklu i fokusem tygodnia, bez powtórek w sesji. */
function wybierzRodzine(p: KtxCw, tagi: Tag[], fokus: Trening, uzyte: Set<string>, filtr: (r: Rodzina) => boolean, wagaFokus = 3, pref: string[] = []): Rodzina | null {
  const pula = pasujace(p, (r) => !uzyte.has(r.id) && filtr(r));
  if (!pula.length) return null;
  const rod = wazone(p.r, pula, (r) => (r.tagi.some((t) => tagi.includes(t)) ? 2.5 : 0.35) * (r.fokus.includes(fokus) ? wagaFokus : 1) * (pref.includes(r.id) ? 5 : 1));
  uzyte.add(rod.id);
  return rod;
}

/** Bloki jednej sesji boiskowej. */
function sesjaBoiskowa(p: KtxCw, tagi: Tag[], fokus: Trening, sz: Szczebel, dlugosc: number, glowna: boolean, pref: string[] = []): Blok[] {
  const uzyte = new Set<string>();
  const bloki: Blok[] = [];
  const lekki = tagi.includes("lekki") || tagi.includes("regen");
  const zimno = p.pogoda.temp <= 3;
  // 1) rozgrzewka (dłuższa w zimnie)
  const rozg = wybierzRodzine(p, tagi, fokus, uzyte, (r) => r.kat === "rozgrzewka", 1.5, pref);
  if (rozg) bloki.push(zbudujBlok(rozg, p, zimno ? 1.25 : 1));
  // 2) część główna — blok fazy mikrocyklu
  const katFazy = (r: Rodzina) => !["rozgrzewka", "wyciszenie", "bramkarze", "silownia", "odnowa", "wideo", "prewencja"].includes(r.kat) && r.id !== "gierka_konc";
  const naFaze = wybierzRodzine(p, tagi, fokus, uzyte, (r) => katFazy(r) && (r.tagi.some((t) => tagi.includes(t)) || pref.includes(r.id)), 1.4, pref);
  if (naFaze) bloki.push(zbudujBlok(naFaze, p, lekki ? 0.8 : 1));
  // 3) blok fokusu tygodnia
  const naFokus = wybierzRodzine(p, tagi, fokus, uzyte, (r) => katFazy(r) && (r.fokus.includes(fokus) || !lekki), 4, pref);
  if (naFokus && (glowna || !lekki)) bloki.push(zbudujBlok(naFokus, p, lekki ? 0.7 : 1));
  // 4) trzeci blok u zawodowców w długiej sesji / SFG przed meczem
  if ((sz !== "amator" && dlugosc >= 85 && !lekki) || tagi.includes("sfg")) {
    const b3 = wybierzRodzine(p, tagi, fokus, uzyte, (r) => katFazy(r) && (tagi.includes("sfg") ? r.kat === "sfg" : true), 2, pref);
    if (b3) bloki.push(zbudujBlok(b3, p, 0.9));
  }
  // 5) bramkarze — osobno (z trenerem bramkarzy) albo z asystentem
  if (p.br > 0 && !tagi.includes("regen")) {
    // trening bramkarzy: osobne jednostki (refleks, przedpole, gra nogami, 1 na 1) — rotacja wg dnia i fazy mikrocyklu
    const brRod = pasujace(p, (r) => r.kat === "bramkarze");
    const rodBr = brRod.length ? wazone(p.r, brRod, (r) => (r.id === "br_interwencje" ? 1.6 : 1) * (r.tagi.some((t) => tagi.includes(t)) ? 1.5 : 0.6) * (pref.includes(r.id) ? 3 : 1)) : RODZINA.br_interwencje;
    bloki.push(zbudujBlok(rodBr, p, lekki ? 0.7 : 1, "bramkarze"));
  }
  // 6) koniec: amatorzy kochają gierkę; zawodowcy wyciszenie
  if ((sz === "amator" || (sz === "polpro" && czy(p.r, 0.5))) && p.n >= 6 && !uzyte.has("male_gry") && !uzyte.has("duze_gry") && !uzyte.has("futsal") && p.gdzie !== "sala") bloki.push(zbudujBlok(RODZINA.gierka_konc, p));
  else if (p.gdzie === "sala" && !uzyte.has("futsal") && p.n >= 6) bloki.push(zbudujBlok(RODZINA.futsal, p, 0.8));
  bloki.push(zbudujBlok(RODZINA.wyciszenie, p));
  // dopasowanie długości (bez bloku bramkarzy — równoległy)
  const suma = () => bloki.filter((b) => b.grupa !== "bramkarze").reduce((a, b) => a + b.min, 0);
  let it = 0;
  while (suma() > dlugosc + 5 && it++ < 20) { const b = bloki.filter((x) => x.grupa !== "bramkarze" && x.kat !== "rozgrzewka" && x.kat !== "wyciszenie").sort((a, c) => c.min - a.min)[0]; if (!b || b.min <= 8) break; b.min -= 5; }
  const rosnace = bloki.filter((x) => x.grupa !== "bramkarze" && x.kat !== "rozgrzewka" && x.kat !== "wyciszenie");
  let ri = 0;
  while (suma() < dlugosc - 10 && it++ < 40 && rosnace.length) { const b = rosnace[ri++ % rosnace.length]; const lim = Math.min(30, (RODZINA[b.rodzina]?.min[1] ?? 20) * 1.5); if (b.min < lim) b.min += 5; else if (rosnace.every((x) => x.min >= Math.min(30, (RODZINA[x.rodzina]?.min[1] ?? 20) * 1.5))) break; }
  return bloki;
}

const obcSesji = (bl: Blok[]) => bl.filter((b) => b.grupa !== "bramkarze").reduce((a, b) => a + b.min * b.rpe, 0) / 100;

export interface OpcjeDnia { wymus?: boolean; live?: string; przygotowania?: boolean; oboz?: string }

/** Generuje plan dnia treningowego Twojej drużyny (bez zmiany stanu gry). */
export function generujDzien(s: StanGry, d: Dzien, tydzien: Dzien[], o: OpcjeDnia = {}): DzienTreningu {
  const k = s.kluby[s.mojKlub];
  const sz = szczebelPoziomu(k.poziom);
  const klucz = kluczDnia(d.data);
  const r = losZ("trening", s.mojKlub, s.sezon, klucz);
  const sloty = rytmTygodnia(s, tydzien, o.live);
  let slot = o.przygotowania ? slotPrzygotowan(s, d) : sloty.find((x) => x.idx === d.idx);
  const ileSesjiTyg = sloty.reduce((a, x) => a + x.boisko, 0);
  const nrSesji = sloty.filter((x) => x.boisko && x.idx < d.idx).length;
  const fokus: Trening = (d.akt?.rodzaj === "trening" && d.akt.fokus) || s.trening;
  const intens: Intensywnosc = (d.akt?.rodzaj === "trening" && d.akt.intens) || s.treningIntensywnosc || "normalny";
  const { md, mdPo } = slot ?? odlegloscOdMeczu(tydzien, d.idx);
  let f: { opis: string; tagi: Tag[] } = o.przygotowania
    ? { opis: o.oboz ? `obóz przygotowawczy (${o.oboz}) — dwa treningi dziennie` : sz === "amator" ? "okres przygotowawczy — kondycja, siła i gierki" : `okres przygotowawczy — ${d.data.getDate() % 2 ? "wytrzymałość i duże gry" : "siła, szybkość i małe gry"}`, tagi: (d.data.getDate() % 2 ? ["wytrz", "takt"] : ["sila", "szybk"]) as Tag[] }
    : faza(md, mdPo, sz, nrSesji, ileSesjiTyg);
  // plan tygodnia trenera (szablon / własne jednostki dni / mezocykl) — engine/generatorTreningu/metodyka.ts
  const wyb: WyborDnia | null = o.przygotowania ? null : jednostkaDnia(s, d, tydzien, md, mdPo, sz, nrSesji, ileSesjiTyg);
  const stT = stanTreninguOdczyt(s);
  if (wyb && wyb.j.kod !== "auto" && wyb.j.kod !== "wolne") f = { opis: `${etykietaMd(md, mdPo)} · ${wyb.j.nazwa.toLowerCase()} (${wyb.zrodlo === "plan" ? "Twój plan" : wyb.zrodlo === "auto" ? `auto-plan asystenta: ${SZABLON[wyb.szablon].nazwa.toLowerCase()}` : SZABLON[wyb.szablon].nazwa.toLowerCase()})${wyb.mezo ? ` · mezocykl: ${wyb.mezo}` : ""}`, tagi: wyb.j.tagi.length ? wyb.j.tagi : f.tagi };
  else if (wyb?.mezo) f = { ...f, opis: `${f.opis} · mezocykl: ${wyb.mezo}` };
  const pref = [...(wyb?.j.pref ?? []), ...(stT?.prewencja ? ["fifa11"] : []), ...(stT?.fokusUm ? KATALOG[stT.fokusUm].rodziny : [])];
  const objetosc = wyb ? Math.max(0.5, wyb.objetosc || 1) : 1;
  const godz = godzinaGlowna(k.poziom, d.data, r);
  const wieczor = godz >= 17;
  const pog = pogodaDnia(k.miasto, d.data, k.woj, wieczor);
  const boisko = stanBoiska(k, d.data, pog);
  const uwagi: string[] = [];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const rehabilitacja: string[] = [];
  for (const z of kadra) if (z.kontuzja > 0) {
    const e = etapUrazu(s, z);
    rehabilitacja.push(e ? `${z.nazwisko} (${z.uraz!.typ}) — ${e.etap === "leczenie" ? "leczenie i zabiegi u fizjoterapeuty" : e.etap === "trening indywidualny" ? "trening indywidualny obok grupy" : "już ćwiczy z drużyną, bez kontaktu"}${e.dni > 0 ? `, wraca za ok. ${e.dni} ${e.dni === 1 ? "dzień" : "dni"}` : ""}` : `${z.nazwisko} — uraz (${z.kontuzja} kol.)`);
  }
  const baza: DzienTreningu = { klucz, szczebel: sz, md, mdPo, jednostka: wyb?.j.kod, faza: f.opis, pogoda: pog, boisko, ciemno: false, fokus, intens, sesje: [], obecni: [], nieobecni: [], spoznieni: [], rehabilitacja, sredniaObecnosc: 1, udzial: slot?.udzial ?? 0, uwagi };
  if (wyb?.j.kod === "wolne" && !o.wymus && !o.live) {
    baza.brakZajec = sz === "amator" ? "Trener dał wolne — dziś bez treningu." : "Dzień wolny wg planu trenera — zawodnicy odpoczywają (indywidualnie tylko rozruch i rozciąganie).";
    return baza;
  }
  if ((!slot || !slot.boisko) && !o.wymus) {
    const nast = sloty.find((x) => x.boisko && x.idx > d.idx);
    const DNI = ["poniedziałek", "wtorek", "środę", "czwartek", "piątek", "sobotę", "niedzielę"];
    baza.brakZajec = sz === "amator"
      ? `Dziś bez zajęć — zawodnicy w pracy i na uczelniach.${nast ? ` Następny trening: ${DNI[nast.idx]}, ${fmtGodz(godz)}.` : ""}`
      : `Dzień bez zajęć drużynowych${nast ? ` — następny trening: ${DNI[nast.idx]}` : ""}. Indywidualne ćwiczenia wg planu od trenera przygotowania fizycznego.`;
    return baza;
  }
  if (!slot) slot = { idx: d.idx, data: d.data, md, mdPo, boisko: 1, silownia: false, wideo: null, odnowa: false, waga: 1, udzial: 1 / 3 };
  if (!slot.boisko) slot = { ...slot, boisko: 1, udzial: Math.max(slot.udzial, 1 / 3) };
  baza.udzial = slot.udzial;
  // —— frekwencja (amatorzy: po pracy; zawodowcy: prawie komplet) ——
  const zdrowi = kadra.filter((z) => z.kontuzja === 0);
  let sumaP = 0;
  const obecni: Zawodnik[] = [], nieobecni: Nieobecnosc[] = [], spoznieni: Spoznienie[] = [];
  for (const z of zdrowi) {
    // poza listą zgłoszeń (przepisy ligi) zawodnik nie gra w meczach, ale trenuje z drużyną (audyt P7)
    if (s.niedostepni?.[z.id] && !s.niedostepni[z.id].startsWith(PREFIKS_ZGLOSZENIA)) { nieobecni.push({ id: z.id, powod: s.niedostepni[z.id] }); sumaP += 0.5; continue; }
    const w = obecnosc(s, z, d.data, klucz, sz, pog, wieczor);
    sumaP += w.p;
    if (w.jest) { obecni.push(z); if (w.spoznienie) spoznieni.push({ id: z.id, ...w.spoznienie }); }
    else nieobecni.push({ id: z.id, powod: w.powod ?? "sprawy osobiste" });
  }
  baza.sredniaObecnosc = zdrowi.length ? Math.max(0.3, sumaP / zdrowi.length) : 1;
  baza.obecni = obecni.map((z) => z.id); baza.nieobecni = nieobecni; baza.spoznieni = spoznieni;
  const br = obecni.filter((z) => z.poz === "BR").length, n = obecni.length - br;
  // —— miejsce ——
  const miejsceGl = wybierzMiejsce(k, sz, d.data, godz, pog, boisko, r);
  let godzGl = godz;
  if (pog.kod === "upal" && sz === "pro") { godzGl = 9; uwagi.push(`Upał (${pog.temp}°C) — zajęcia przesunięte na 9:00, przerwy na picie co kwadrans.`); }
  else if (pog.kod === "upal") uwagi.push(`Upał (${pog.temp}°C) — przerwy na picie, część ćwiczeń w cieniu.`);
  baza.ciemno = ciemnoO(d.data, godzGl);
  if (miejsceGl.przen) baza.przeniesienie = miejsceGl.przen;
  const M = miejsca(k, sz);
  const ktx = (gdzie: Gdzie, m: Miejsce, rr: Los): KtxCw => ({
    r: rr, n, br, miejsce: m, gdzie, pogoda: pog, formacja: s.taktyka?.formacja ?? "4-4-2", rywal: o.przygotowania ? undefined : rywal(s), szczebel: sz,
    trenerBr: poziomSztabu(s, "bramkarzy") > 0, kondycyjny: poziomSztabu(s, "kondycja") > 0, analityk: poziomSztabu(s, "analityk") > 0, md, wykonawcy: pozycjeWykonawcow(obecni),
  });
  const sesje: Sesja[] = [];
  const dodaj = (typ: TypSesji, h: number, m: Miejsce, bloki: Blok[], waga: number, ryzyko: number) => {
    const min = bloki.filter((b) => b.grupa !== "bramkarze").reduce((a, b) => a + b.min, 0);
    sesje.push({ pora: pora(h), godz: fmtGodz(h), typ, miejsce: m, bloki, min, obc: obcSesji(bloki), udzial: waga, ryzyko });
  };
  const dl = (glowna: boolean) => Math.round((f.tagi.includes("lekki") ? (sz === "amator" ? 75 : 60) : sz === "pro" ? (glowna ? 90 : 70) : sz === "polpro" ? 90 : 90) * objetosc);
  // wideo przed zajęciami (zawodowcy: sala odpraw; III–IV liga: szatnia)
  const wideo = slot.wideo ?? (wyb?.j.kod === "rywal" ? "rywal" : null);
  if (wideo) {
    const rod = RODZINA[wideo === "rywal" ? "wideo_rywal" : "wideo_mecz"];
    const bl = [zbudujBlok(rod, ktx("wideo", M.wideo, losZ(klucz, "wideo")), sz === "pro" ? 1 : 0.7)];
    dodaj("wideo", godzGl - (sz === "pro" ? 1 : 0.5), M.wideo, bl, 0, 0);
  }
  // trening mentalny: jednostka „mentalny” albo współpraca z psychologiem sportowym (raz w tygodniu, MD-3/MD-4)
  if (wyb?.j.kod === "mentalny" || (stT?.psycholog && (md === 3 || (md == null && d.idx === 2)))) {
    const bl = [zbudujBlok(RODZINA.trening_mentalny, ktx("wideo", M.wideo, losZ(klucz, "mental")), sz === "pro" ? 1 : 0.8)];
    dodaj("wideo", godzGl - (wideo ? 1.5 : 0.75) - (sz === "pro" ? 0.5 : 0), M.wideo, bl, 0, 0);
  }
  if (slot.boisko >= 2 && slot.silownia) {
    // dzień siły: rano siłownia (+ prewencja), po południu boisko — małe gry
    const pS = ktx("silownia", M.silownia, losZ(klucz, "silownia"));
    dodaj("silownia", godzGl - 0.5, M.silownia, [zbudujBlok(RODZINA.prewencja, pS), zbudujBlok(RODZINA.silownia, pS)], 0.4, 0.35);
    dodaj("boisko", 16, miejsceGl.m, sesjaBoiskowa(ktx(miejsceGl.gdzie, miejsceGl.m, losZ(klucz, "b2")), f.tagi, fokus, sz, dl(true), true, pref), 1, 1);
  } else if (slot.boisko >= 2) {
    // dwie sesje boiskowe: rano technika/taktyka, po południu gra
    dodaj("boisko", godzGl, miejsceGl.m, sesjaBoiskowa(ktx(miejsceGl.gdzie, miejsceGl.m, losZ(klucz, "b1")), ["tech", "takt"], fokus, sz, Math.round(70 * objetosc), false, pref), 1, 0.8);
    dodaj("boisko", 16, miejsceGl.m, sesjaBoiskowa(ktx(miejsceGl.gdzie, miejsceGl.m, losZ(klucz, "b2")), f.tagi, fokus, sz, dl(true), true, pref), 1, 1);
  } else {
    const bl = sesjaBoiskowa(ktx(miejsceGl.gdzie, miejsceGl.m, losZ(klucz, "b1")), f.tagi, fokus, sz, dl(true), true, pref);
    // III–IV liga: dzień siły — blok siłowy po zajęciach
    if (sz === "polpro" && (md ?? 0) >= 4 && poziomSztabu(s, "kondycja") > 0) bl.splice(bl.length - 1, 0, zbudujBlok(RODZINA.prewencja, ktx("sala", M.silownia, losZ(klucz, "prew")), 0.8));
    dodaj(miejsceGl.gdzie === "sala" ? "sala" : "boisko", godzGl, miejsceGl.m, bl, 1, 1);
  }
  if (slot.odnowa) {
    const pO = ktx("odnowa", M.odnowa, losZ(klucz, "odnowa"));
    dodaj("odnowa", godzGl + 2, M.odnowa, [{ ...zbudujBlok(RODZINA.odnowa, pO), grupa: "grajacy" }], 0, 0.05);
    uwagi.push("Grający w ostatnim meczu: odnowa zamiast pełnych zajęć boiskowych; rezerwowi — trening uzupełniający z gierką.");
  }
  // udział sesji w dniu
  const sW = sesje.reduce((a, x) => a + x.udzial, 0) || 1;
  for (const x of sesje) x.udzial /= sW;
  baza.sesje = sesje.sort((a, b) => a.godz.localeCompare(b.godz, "pl", { numeric: true }));
  if (n + br < 8 && sz === "amator") uwagi.push(`Tylko ${n + br} na treningu — zamiast gry na całe boisko zajęcia w małych grupach.`);
  return baza;
}

/** Krótki opis dnia bez zajęć treningowych (regeneracja po meczu, odprawa i rozruch MD-1) — do raportu dnia. */
export function opisDniaBezTreningu(s: StanGry, d: Dzien, tydzien: Dzien[]): string[] {
  const k = s.kluby[s.mojKlub];
  const sz = szczebelPoziomu(k.poziom);
  const r = losZ("dzienbez", s.mojKlub, kluczDnia(d.data));
  const pog = pogodaDnia(k.miasto, d.data, k.woj, sz !== "pro");
  const { md } = odlegloscOdMeczu(tydzien, d.idx);
  const pogT = `${pog.ikona} ${pog.nazwa}, ${pog.temp}°C`;
  if (d.typ === "regeneracja") {
    if (sz === "pro") return [`🧊 MD+2 · regeneracja (${pogT}): grający — ${wez(r, ["basen, sauna i masaże", "rower stacjonarny, rolowanie, krioterapia", "rozruch w wodzie i rozciąganie"])}; rezerwowi — trening uzupełniający z gierką. Lekarz i fizjoterapeuci robią przegląd po meczu.`];
    if (sz === "polpro") return [`🧊 Regeneracja (${pogT}): ${wez(r, ["basen miejski dla chętnych", "lekki rozruch i rozciąganie", "wolne od zajęć, przegląd u fizjoterapeuty"])} — część zawodników w pracy.`];
    return [`🧊 Dzień po meczu — zawodnicy w pracy. ${wez(r, ["Kierownik zbiera informacje, kto co czuje po niedzieli.", "Kontuzjowani dzwonią do znajomego fizjoterapeuty.", "Na grupie drużyny trwa jeszcze dyskusja o meczu."])}`];
  }
  if (d.typ === "odprawa" && md === 1) {
    if (sz === "amator") return [`📋 Dzień przed meczem — ${wez(r, ["trener rozesłał skład na grupie drużyny", "zbiórka jutro godzinę przed meczem", "kierownik przypomina o badaniach i kartach zawodnika"])}.`];
    return [`📋 MD-1 · rozruch przedmeczowy (${pogT}): aktywacja, dziadek, krótkie przyspieszenia, stałe fragmenty bez obrony; odprawa taktyczna${sz === "pro" ? " i wideo ze stałych fragmentów rywala" : ""}.`];
  }
  return [];
}
