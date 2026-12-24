// Żywy świat wokół klubu: lokalna prasa (artykuł po każdym meczu), media społecznościowe kibiców, realne godziny
// meczów wg szczebla, wyjazdy busem (koszt wg odległości, korki, awarie), dotacje z gminy dla klubów amatorskich.
import { dotacjaCelowaPrzysluguje, umowaDotacji } from "./finanseRealia/dotacje";
import { mediaRegionu } from "./region";
import { dataGry } from "./extranet";
import { godzinaMeczuRealna, type GodzinaMeczu } from "./generatorZywegoSwiata/godziny";
import { kosztBusa as kosztBusaGen, planWyjazdu } from "./generatorZywegoSwiata/podroz";
import { relacjaPoMeczu } from "./generatorZywegoSwiata/prasa";
import { hasz } from "./generatorZywegoSwiata/los";
import type { StanGry, Wynik } from "./types";
import { zKlubem } from "./odmiana";
import { czTer } from "./audyt2026/rodzaj";

export interface Artykul { sezon: number; kolejka: number; gazeta: string; tytul: string; lead: string; ocena: number; gwiazda?: string; /** generator żywego świata: rodzaj, autor (dziennikarz z DNA), akapity */ rodzaj?: "relacja" | "zapowiedz" | "felieton"; autor?: string; tresc?: string[];
  /** 2.1.12: drużyna, której dotyczy tekst (brak = seniorzy klubu). Juniorzy ≠ seniorzy: kariera zawodnika w akademii widzi swoje. */
  druzyna?: "U17" | "U19" }
export interface Wpis { sezon: number; kolejka: number; autor: string; tekst: string; serca: number; druzyna?: "U17" | "U19" }

/** 2.1.12: drużyna „moja” w prasie — seniorzy klubu albo (kariera zawodnika w akademii) jego drużyna juniorów. Jedno źródło
 *  dla PrasaKibice w obu karierach. */
export function druzynaPrasy(s: StanGry): "U17" | "U19" | undefined {
  const d = s.karieraZawodnika?.druzyna; return d === "U17" || d === "U19" ? d : undefined;
}
/** Artykuły i wpisy kibiców o drużynie gracza (seniorzy albo juniorzy zawodnika — bez mieszania). */
export function prasaDruzyny(s: StanGry): Artykul[] { const d = druzynaPrasy(s); return (s.prasa ?? []).filter((a) => a.druzyna === d); }
export function socialDruzyny(s: StanGry): Wpis[] { const d = druzynaPrasy(s); return (s.social ?? []).filter((w) => w.druzyna === d); }

/** 2.1.12: relacja i wpisy kibiców po meczu drużyny juniorów (liga/puchar juniorów) — spójne z wynikiem tego meczu. */
export function poMeczuJuniorow(s: StanGry, m: { druzyna: "U17" | "U19"; kolejka: number; rozgrywki: string; rywal: string; dom: boolean; wynik: string; gole?: number; zawodnik?: string }) {
  const moj = s.kluby[s.mojKlub]; if (!moj) return;
  const [my, oni] = m.wynik.split(":").map(Number); if (!Number.isFinite(my) || !Number.isFinite(oni)) return;
  const kat = m.druzyna === "U17" ? "U-17" : "U-19";
  const druz = `${moj.nazwa} ${kat}`;
  const para = m.dom ? `${druz} – ${m.rywal} ${my}:${oni}` : `${m.rywal} – ${druz} ${oni}:${my}`;
  const roz = my - oni;
  const tytul = roz >= 3 ? `Pewna wygrana juniorów ${moj.nazwa}: ${my}:${oni} ${zKlubem(m.rywal)}`
    : roz > 0 ? `Juniorzy ${moj.nazwa} wygrywają ${zKlubem(m.rywal)} ${my}:${oni}`
    : roz === 0 ? `Remis juniorów ${moj.nazwa} ${zKlubem(m.rywal)} ${my}:${oni}`
    : roz <= -3 ? `Wysoka porażka juniorów ${moj.nazwa}: ${my}:${oni} ${zKlubem(m.rywal)}`
    : `Juniorzy ${moj.nazwa} przegrywają ${zKlubem(m.rywal)} ${my}:${oni}`;
  const gol = m.gole && m.zawodnik ? ` Gola${m.gole > 1 ? "e" : ""} dla ${moj.nazwa} ${m.gole > 1 ? "strzelał" : "strzelił"} m.in. ${m.zawodnik}.` : "";
  const art: Artykul = { sezon: s.sezon, kolejka: m.kolejka - 1, gazeta: "serwis młodzieżowy", rodzaj: "relacja", druzyna: m.druzyna, tytul,
    lead: `${m.rozgrywki}, ${m.kolejka}. kolejka: ${para}.${gol}`, ocena: Math.max(1, Math.min(10, 6 + roz)) };
  s.prasa = [art, ...(s.prasa ?? [])].slice(0, 40);
  const h = hasz(`jun:${s.sezon}:${m.kolejka}:${m.druzyna}`);
  const AUT = ["rodzic_z_trybun", "akademia_fan", "trener_naborow", "kibic_od_juniora", "mlodziez_gora"];
  const txt = roz > 0 ? ["Brawo chłopaki, tak trzymać! 👏", `${my}:${oni} — rośnie nam pokolenie.`, "Fajnie było popatrzeć, dobra gra w środku pola."]
    : roz === 0 ? ["Remis, ale walczyli do końca.", `${my}:${oni} — trochę zabrakło pod bramką.`, "Punkt zawsze się liczy."]
    : ["Głowy do góry, to dopiero początek sezonu.", `${my}:${oni}… trzeba wyciągnąć wnioski.`, "Szkoda, ale widać, że jest potencjał."];
  const wpisy: Wpis[] = [0, 1].map((i) => ({ sezon: s.sezon, kolejka: m.kolejka - 1, autor: AUT[(h + i * 3) % AUT.length], tekst: txt[(h + i) % txt.length], serca: 3 + ((h >> (i + 2)) % 40), druzyna: m.druzyna }));
  s.social = [...wpisy, ...(s.social ?? [])].slice(0, 60);
}


/** Godzina rozpoczęcia meczu wg szczebla, dnia, miesiąca (godzina urzędowa ZPN) i oświetlenia — generatorZywegoSwiata/godziny. */
export function godzinaMeczu(s: StanGry, domId: string, kolejka: number, data: Date): GodzinaMeczu {
  return godzinaMeczuRealna(s, domId, kolejka, data);
}

/** Koszt busa na wyjazd w niższych ligach (tam i z powrotem): zł/km wg szczebla (bus, kierowca, paliwo, autostrada). */
export const kosztBusa = kosztBusaGen;
/** Wyjazd na mecz (II liga i niżej): środek transportu, zbiórka, koszt, przygody po drodze — zmęczenie PRZED meczem
 *  (wołane przed zagrajMecz). Deterministyczne (generatorZywegoSwiata/podroz). */
export function wyjazdBusem(s: StanGry, domId: string): string | null {
  const moj = s.kluby[s.mojKlub];
  if (!moj || !s.kluby[domId] || domId === s.mojKlub || moj.poziom <= 2) return null;
  let godz = "15:00"; try { godz = godzinaMeczu(s, domId, s.kolejka, dataGry(s)).godz; } catch { /* domyślna */ }
  const w = planWyjazdu(s, domId, godz); if (!w || w.km < 5) return null;
  moj.kasa -= w.koszt;
  if (w.zmeczenie) for (const id of s.taktyka.sklad) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(40, z.kondycja - w.zmeczenie); }
  return w.tekst;
}

/** Artykuł w gazecie i wpisy kibiców po meczu Twojej drużyny. */
/** Haki po meczu gracza rejestrowane przez moduły (np. generatorSpolecznosci) — bez importu tutaj, żeby nie tworzyć cyklu. */
export const hakiPoMeczu: ((s: StanGry, w: Wynik) => string | null)[] = [];
export function poMeczu(s: StanGry, w: Wynik, derby: string | null) {
  const moj = s.kluby[s.mojKlub]; const dom = w.dom === s.mojKlub;
  const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  const rywal = s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "rywal";
  const roz = my - oni;
  const strzelcy = (w.zdarzenia ?? []).filter((z) => z.typ === "gol" && z.klubId === s.mojKlub).map((z) => z.zawodnikId);
  const gwiazda = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.ocenaMeczu).sort((a, b) => (b.ocenaMeczu ?? 0) - (a.ocenaMeczu ?? 0))[0];
  let art: Artykul;
  try { art = relacjaPoMeczu(s, w, derby); } catch {
    art = { sezon: s.sezon, kolejka: s.kolejka, gazeta: "redakcja lokalna", tytul: roz > 0 ? `${moj.nazwa} ${czTer(moj.nazwa, "wygrywa", "wygrywają")} ${zKlubem(rywal)}` : roz < 0 ? `Porażka ${zKlubem(rywal)}` : `Remis ${zKlubem(rywal)}`, lead: `${moj.nazwa} – ${rywal} ${my}:${oni}.`, ocena: Math.max(1, Math.min(10, 6 + roz)), gwiazda: gwiazda?.id };
  }
  // IV liga – okręgówka: co druga relacja w mediach regionalnych województwa (nazwy wymyślone — engine/region.ts)
  if (moj.poziom >= 4 && moj.poziom <= 6 && hasz(`media:${s.sezon}:${s.kolejka}`) % 2 === 0) { const m = mediaRegionu(s); art.gazeta = hasz(`media2:${s.kolejka}`) % 2 ? m.gazeta : m.portal; art.autor = undefined; }
  s.prasa = [art, ...(s.prasa ?? [])].slice(0, 40);
  // archiwum meczów klubu (bilans z rywalami, rekordy)
  (s.archiwumMeczow ??= []).push({ sezon: s.sezon, kolejka: s.kolejka, rywal: rywal, dom, my, oni, strzelcy: strzelcy.map((id) => s.zawodnicy[id]?.nazwisko ?? "") });
  if (s.archiwumMeczow.length > 600) s.archiwumMeczow = s.archiwumMeczow.slice(-600);
  // kibice w sieci — generator mediów społecznościowych (engine/generatorSpolecznosci): wpisy do s.social + lekki wpływ
  for (const hak of hakiPoMeczu) { try { const info = hak(s, w); if (info) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: info }); } catch { /* sieć milczy */ } }
}

/** Dotacja z gminy na start sezonu (kluby amatorskie żyją z gminy) — zależy od szczebla, wyników i zaufania kibiców. */
export function dotacjaGminy(s: StanGry) {
  const k = s.kluby[s.mojKlub]; if (!k || k.poziom <= 3) return;
  // SIL-089: jedna dotacja z gminy na sezon — klub gminny/miejski dostaje dotację podmiotową (ocena sezonu w sezon.ts),
  // a gdy gmina jest już „głównym sponsorem” (umowa dotacyjna), nie ma drugiego wniosku konkursowego.
  if (k.wlasciciel === "samorzad") return;
  if (!dotacjaCelowaPrzysluguje(k)) return; // 2.1.19 P91: spółka działająca dla zysku nie dostaje dotacji celowej (ustawa o sporcie, art. 28 ust. 1)
  if ((s.sponsorzy ?? []).some((sp) => /^(Dotacja —|Budżet Gminy)/.test(sp.nazwa))) return;
  const baza = [0, 0, 0, 120000, 70000, 40000, 25000, 15000, 10000][Math.min(8, k.poziom - 1)];
  const kibice = (s.zaufanieKibicow ?? 60) / 60;
  const kwota = Math.round(baza * (0.7 + Math.random() * 0.5) * Math.min(1.3, Math.max(0.6, kibice)) / 500) * 500;
  k.kasa += kwota;
  { const d = umowaDotacji(s, k); if (d) d.kwota += kwota; } // 2.1.19 P91: dotacja z konkursu rozliczana jak każda dotacja celowa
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
