// Żywy świat wokół klubu: lokalna prasa (artykuł po każdym meczu), media społecznościowe kibiców, realne godziny
// meczów wg szczebla, wyjazdy busem (koszt wg odległości, korki, awarie), dotacje z gminy dla klubów amatorskich.
import { odlegloscDrogowa } from "../data/miasta";
import { mediaRegionu } from "./region";
import { losInt, szansa, wybierz } from "./losuj";
import type { StanGry, Wynik } from "./types";

export interface Artykul { sezon: number; kolejka: number; gazeta: string; tytul: string; lead: string; ocena: number; gwiazda?: string }
export interface Wpis { sezon: number; kolejka: number; autor: string; tekst: string; serca: number }

const GAZETY = (s: StanGry, poziom: number) => { const m = mediaRegionu(s); return poziom <= 3 ? ["Przegląd Sportowy", "Sport.pl", "Meczyki.pl", "Weszło"] : poziom <= 5 ? [m.gazeta, m.portal, m.tv, m.radio] : [m.gazeta, m.portal, "tygodnik powiatowy", "Facebook: wiadomości z gminy"]; };
const nz = (s: StanGry, id?: string) => { const z = id ? s.zawodnicy[id] : undefined; return z ? `${z.imie} ${z.nazwisko}` : ""; };

/** Godzina rozpoczęcia meczu wg szczebla, dnia i pory roku (realia polskich lig). */
export function godzinaMeczu(s: StanGry, domId: string, kolejka: number, data: Date): { godz: string; wieczor: boolean } {
  const k = s.kluby[domId]; const p = k?.poziom ?? 6;
  let hId = 2166136261; for (let i = 0; i < domId.length; i++) hId = Math.imul(hId ^ domId.charCodeAt(i), 16777619) >>> 0; // SIL-063: FNV-1a ze znaków id (nie tylko długość)
  const h = (hId + kolejka * 7 + s.sezon) % 97;
  const zima = [10, 11, 2, 3].includes(data.getMonth() + 1);
  const niedziela = data.getDay() === 0;
  const opcje: string[] =
    p === 1 ? ["15:00", "17:30", "20:15", "12:30"] :
    p === 2 ? ["12:40", "15:00", "17:30", "20:00"] :
    p === 3 ? ["13:00", "15:00", "17:00", "18:00"] :
    p === 4 ? ["14:00", "15:00", "16:00", "17:00"] :
    p === 5 ? (zima ? ["13:00", "14:00"] : ["15:00", "16:00", "17:00"]) :
    p === 6 ? (zima ? ["13:00", "14:00"] : ["15:00", "16:00", "17:00"]) :
    niedziela ? (zima ? ["11:00", "13:00"] : ["11:00", "13:00", "15:00", "16:00"]) : (zima ? ["13:00", "14:00"] : ["15:00", "16:00", "17:00"]);
  let godz = opcje[h % opcje.length];
  const oswietlenie = k?.oswietlenie ?? p <= 3;
  if (!oswietlenie && Number(godz.slice(0, 2)) >= 17) godz = zima ? "13:00" : "16:00"; // bez masztów — mecz musi skończyć się za dnia
  const zmrok = zima ? 16 : 19;
  return { godz, wieczor: Number(godz.slice(0, 2)) + 1.8 >= zmrok };
}

/** Wyjazd busem na mecz (kluby amatorskie i półzawodowe): koszt, czasem korek lub awaria (zmęczenie przed meczem). */
/** Koszt busa na wyjazd w niższych ligach (tam i z powrotem): zł/km wg szczebla (bus, kierowca, paliwo, autostrada). */
export function kosztBusa(poziom: number, km: number): number {
  const stawka = poziom <= 4 ? 9 : poziom <= 6 ? 6 : 4.5;
  return Math.round(km * 2 * stawka / 10) * 10;
}
export function wyjazdBusem(s: StanGry, domId: string): string | null {
  const moj = s.kluby[s.mojKlub], dom = s.kluby[domId];
  if (!dom || domId === s.mojKlub || moj.poziom <= 2) return null;
  const km = odlegloscDrogowa(moj.miasto, dom.miasto, moj.woj, dom.woj);
  if (!km || km < 5) return null;
  const koszt = kosztBusa(moj.poziom, km);
  moj.kasa -= koszt;
  let tekst = `🚌 Wyjazd do ${dom.miasto} (${km} km): koszt busa ${koszt.toLocaleString("pl")} zł.`;
  if (szansa(km > 120 ? 0.12 : 0.05)) {
    const powod = wybierz(["korek na obwodnicy", "awaria busa — zastępczy przyjechał po godzinie", "objazd przez remont drogi", "zamknięty przejazd kolejowy"]);
    for (const id of s.taktyka.sklad) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(40, z.kondycja - losInt(2, 5)); }
    tekst += ` Po drodze: ${powod} — rozgrzewka w biegu, zawodnicy zmęczeni.`;
  }
  return tekst;
}

/** Artykuł w gazecie i wpisy kibiców po meczu Twojej drużyny. */
export function poMeczu(s: StanGry, w: Wynik, derby: string | null) {
  const moj = s.kluby[s.mojKlub]; const dom = w.dom === s.mojKlub;
  const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  const rywal = s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "rywal";
  const roz = my - oni;
  const strzelcy = (w.zdarzenia ?? []).filter((z) => z.typ === "gol" && z.klubId === s.mojKlub).map((z) => z.zawodnikId);
  const gwiazda = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.ocenaMeczu).sort((a, b) => (b.ocenaMeczu ?? 0) - (a.ocenaMeczu ?? 0))[0];
  const pozno = (w.zdarzenia ?? []).some((z) => z.typ === "gol" && z.min >= 85);
  const tytul =
    roz >= 3 ? wybierz([`Pogrom! ${moj.nazwa} rozbija ${rywal}`, `Koncert ${moj.nazwa}`, `${my}:${oni}! Kanonada w meczu z ${rywal}`]) :
    roz > 0 ? (pozno ? wybierz(["Dramat w doliczonym czasie!", `Zwycięski gol w końcówce — ${moj.nazwa} wygrywa`]) : wybierz([`${moj.nazwa} lepszy od ${rywal}`, "Trzy punkty zostają w klubie", `Ważna wygrana ${moj.nazwa}`])) :
    roz === 0 ? wybierz(["Podział punktów", `Remis z ${rywal}`, "Ani to wygrana, ani porażka"]) :
    roz <= -3 ? wybierz([`Blamaż! ${moj.nazwa} rozbity`, "Czarny dzień", `${oni} goli straconych — co się dzieje?`]) :
    wybierz([`Porażka z ${rywal}`, "Zabrakło niewiele", `${moj.nazwa} bez punktów`]);
  const lead = `${derby ? `${derby}! ` : ""}${dom ? "Na własnym stadionie" : "Na wyjeździe"} ${moj.nazwa} ${roz > 0 ? "pokonał" : roz < 0 ? "przegrał z" : "zremisował z"} ${rywal} ${my}:${oni}.` +
    (strzelcy.length ? ` Bramki: ${[...new Set(strzelcy)].map((id) => s.zawodnicy[id]?.nazwisko).join(", ")}.` : "") +
    (gwiazda ? ` Najlepszy na boisku: ${nz(s, gwiazda.id)} (nota ${gwiazda.ocenaMeczu?.toFixed(1)}).` : "");
  const art: Artykul = { sezon: s.sezon, kolejka: s.kolejka, gazeta: wybierz(GAZETY(s, moj.poziom)), tytul, lead, ocena: Math.max(1, Math.min(10, Math.round(6 + roz * 1.2 + (Math.random() - 0.5) * 2))), gwiazda: gwiazda?.id };
  s.prasa = [art, ...(s.prasa ?? [])].slice(0, 40);
  // archiwum meczów klubu (bilans z rywalami, rekordy)
  (s.archiwumMeczow ??= []).push({ sezon: s.sezon, kolejka: s.kolejka, rywal: rywal, dom, my, oni, strzelcy: strzelcy.map((id) => s.zawodnicy[id]?.nazwisko ?? "") });
  if (s.archiwumMeczow.length > 600) s.archiwumMeczow = s.archiwumMeczow.slice(-600);
  // kibice w sieci
  const NICKI = ["Kibol_od_zawsze", "Ultras1922", "Pani Krysia", "TrenerZKanapy", "BiałoNiebiescy", "Stary_Kibic", "Sektor_C", "Młody_Gniewny", "TatoNaTrybunach", "Ekspert_z_osiedla", "Gosia_kibicuje", "Pan Zdzisław"];
  const posty = roz > 0
    ? [`Brawo chłopaki!!! ${my}:${oni} 💪`, `${gwiazda ? gwiazda.nazwisko + " — klasa sama w sobie" : "Cała drużyna na 10"} 🔥`, "Trener wie, co robi. W końcu!", `Na następny mecz zabieram całą rodzinę ⚽`, roz >= 3 ? "To był koncert, a nie mecz 🎶" : "Męczyli się, ale są 3 punkty"]
    : roz === 0 ? ["Remis… bez szału.", "Gdzie były zmiany?!", "Punkt to punkt, szanujemy.", "Sędzia znowu przeciwko nam 🙄"]
    : ["Trener out!!!", "Wstyd. Po prostu wstyd.", "Kto ustawiał ten skład?!", roz <= -3 ? "Takiego wstydu dawno nie było 😡" : "Szkoda, było blisko.", "Czas na zmiany w klubie."];
  const wpisy: Wpis[] = Array.from({ length: losInt(2, 4) }, () => ({ sezon: s.sezon, kolejka: s.kolejka, autor: wybierz(NICKI), tekst: wybierz(posty), serca: losInt(2, roz > 0 ? 180 : 60) }));
  s.social = [...wpisy, ...(s.social ?? [])].slice(0, 60);
}

/** Dotacja z gminy na start sezonu (kluby amatorskie żyją z gminy) — zależy od szczebla, wyników i zaufania kibiców. */
export function dotacjaGminy(s: StanGry) {
  const k = s.kluby[s.mojKlub]; if (!k || k.poziom <= 3) return;
  // SIL-089: jedna dotacja z gminy na sezon — klub gminny/miejski dostaje dotację podmiotową (ocena sezonu w sezon.ts),
  // a gdy gmina jest już „głównym sponsorem” (umowa dotacyjna), nie ma drugiego wniosku konkursowego.
  if (k.wlasciciel === "samorzad") return;
  if ((s.sponsorzy ?? []).some((sp) => /^(Dotacja —|Budżet Gminy)/.test(sp.nazwa))) return;
  const baza = [0, 0, 0, 120000, 70000, 40000, 25000, 15000, 10000][Math.min(8, k.poziom - 1)];
  const kibice = (s.zaufanieKibicow ?? 60) / 60;
  const kwota = Math.round(baza * (0.7 + Math.random() * 0.5) * Math.min(1.3, Math.max(0.6, kibice)) / 500) * 500;
  k.kasa += kwota;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🏛 Rada Gminy przyznała klubowi dotację na sezon: ${kwota.toLocaleString("pl")} zł (wniosek na upowszechnianie sportu). Ocena wniosku zależy od działalności klubu i zaangażowania kibiców.` });
}

export interface MeczArchiwum { sezon: number; kolejka: number; rywal: string; dom: boolean; my: number; oni: number; strzelcy: string[] }
/** Bilans meczów z rywalem (wszystkie sezony w karierze). */
export function bilansZRywalem(s: StanGry, rywal: string) {
  const m = (s.archiwumMeczow ?? []).filter((x) => x.rywal === rywal);
  return { mecze: m.length, w: m.filter((x) => x.my > x.oni).length, r: m.filter((x) => x.my === x.oni).length, p: m.filter((x) => x.my < x.oni).length, ostatni: m[m.length - 1] };
}
/** Rekordy klubu w Twojej karierze. */
export function rekordyKlubu(s: StanGry) {
  const a = s.archiwumMeczow ?? [];
  const naj = (f: (x: MeczArchiwum) => number) => a.reduce<MeczArchiwum | undefined>((b, x) => (!b || f(x) > f(b) ? x : b), undefined);
  let seria = 0, maxSeria = 0, bez = 0, maxBez = 0;
  for (const x of a) { if (x.my > x.oni) { seria++; maxSeria = Math.max(maxSeria, seria); } else seria = 0; if (x.my >= x.oni) { bez++; maxBez = Math.max(maxBez, bez); } else bez = 0; }
  const strzelcy = new Map<string, number>(); for (const x of a) for (const n of x.strzelcy) if (n) strzelcy.set(n, (strzelcy.get(n) ?? 0) + 1);
  const krol = [...strzelcy].sort((x, y) => y[1] - x[1])[0];
  return { mecze: a.length, najwyzszaWygrana: a.some((x) => x.my > x.oni) ? naj((x) => x.my - x.oni) : undefined, najwyzszaPorazka: a.some((x) => x.my < x.oni) ? naj((x) => x.oni - x.my) : undefined, maxSeria, maxBez, krol };
}
