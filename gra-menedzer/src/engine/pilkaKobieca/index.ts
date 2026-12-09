// Piłka kobieca i dziewcząt w tle (audyt r9, pkt 28) — lekko: decyzja zarządu o sekcji kobiecej (reżyser wydarzeń),
// sezon sekcji generowany z ziarna (terminarz, wyniki, tabela — BEZ zapisu wyników), awanse/spadki między szczeblami,
// dziewczęta w naborze akademii, reprezentacja Polski kobiet w oknach FIFA (ranking z generatorSwiataReprezentacji).
//
// Piramida kobiet (PZPN/ZPN): Ekstraliga → 1. liga → 2. liga (grupy) → 3. liga (wojewódzka, ZPN) → niżej ligi okręgowe
// w części województw. Młodsze roczniki dziewcząt grają w drużynach mieszanych z chłopcami, starsze — w ligach młodziczek,
// trampkarek i juniorek (wojewódzkich i centralnej). Zawodniczki są generowane (bez prawdziwych osób), rywalki — kluby regionu
// z danych gry albo generowane uczniowskie kluby sportowe (UKS, AZS…).
import type { StanGry } from "../types";
import { Los } from "../generatorSwiata/los";
import { zpnGracza } from "../zpn";
import { wojKlubu } from "../regiony";

export interface SekcjaKobieca { od: number; poziom: number; historia: { sezon: number; poziom: number; miejsce: number }[]; dziewczeta?: number }
export interface StanKobiecy { sekcja?: SekcjaKobieca; dziewczeta?: { sezon: number; ile: number }; ost?: string; sezon?: number }

export const NAZWY_POZIOMOW = ["Ekstraliga kobiet", "1. liga kobiet", "2. liga kobiet", "3. liga kobiet", "4. liga kobiet"];
/** Roczny koszt sekcji wg szczebla (zł; stroje, sędziowie, wyjazdy, trenerka, ewentualne stypendia). */
export const KOSZT_SEZONU = [900000, 260000, 90000, 30000, 15000];
const ROZMIAR = [12, 12, 10, 10, 8];

export function stanKobiecy(s: StanGry): StanKobiecy { return (s.pilkaKobieca ??= {}); }

/** Pełna nazwa ligi sekcji (2. liga — grupa wg regionu; 3./4. liga — województwo). */
export function nazwaLigiKobiet(s: StanGry, poziom: number): string {
  const z = zpnGracza(s); const woj = wojKlubu(s.kluby[s.mojKlub] ?? { nazwa: "", miasto: "" }) ?? "";
  if (poziom === 3) return `2. liga kobiet, gr. ${["pomorskie", "zachodniopomorskie", "kujawsko-pomorskie", "warmińsko-mazurskie", "podlaskie"].includes(woj) ? "północna" : ["wielkopolskie", "lubuskie", "dolnośląskie", "opolskie", "łódzkie"].includes(woj) ? "zachodnia" : ["mazowieckie", "lubelskie", "świętokrzyskie"].includes(woj) ? "wschodnia" : "południowa"}`;
  if (poziom >= 4) return `${NAZWY_POZIOMOW[poziom - 1]} (${(z.przymiotnik ?? woj).toLowerCase()})`;
  return NAZWY_POZIOMOW[poziom - 1];
}

const PRZEDR = ["UKS", "AZS", "KKS", "MUKS", "LKS", "KS", "UKKS", "KKP"];
const RDZEN = ["Jedynka", "Orlik", "Sparta", "Olimpia", "Victoria", "Iskra", "Akademia", "Gol", "Polonia", "Sokół", "Gryf", "Błyskawica", "Huragan", "Dwójka", "Tęcza", "Zryw"];
/** Rywalki w lidze sekcji: kluby regionu z danych gry (ich sekcje kobiece) albo generowane kluby kobiece — stałe na sezon. */
export function rywalkiSekcji(s: StanGry, sezon = s.sezon): string[] {
  const sk = stanKobiecy(s).sekcja; if (!sk) return [];
  const n = ROZMIAR[sk.poziom - 1] - 1;
  const los = new Los("kobiety-ligi", s.mojKlub, sezon, sk.poziom);
  const moj = s.kluby[s.mojKlub]; const woj = moj ? wojKlubu(moj) : undefined;
  const region = Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && !k.rezerwaDla && !k.pozaPiramida && (sk.poziom <= 2 ? k.poziom <= 4 : wojKlubu(k) === woj) && (sk.poziom <= 2 ? k.renoma > 0.35 : true));
  const z = los.kilka(region, Math.ceil(n * 0.6)).map((k) => k.nazwa);
  const miasta = [...new Set(Object.values(s.kluby).filter((k) => sk.poziom <= 2 || wojKlubu(k) === woj).map((k) => k.miasto))];
  while (z.length < n) { const m = los.z(miasta.length ? miasta : ["Warszawa"]); const nm = `${los.z(PRZEDR)} ${los.z(RDZEN)} ${m}`; if (!z.includes(nm)) z.push(nm); }
  return z;
}

const sila = (s: StanGry, nazwa: string, sezon: number, poziom: number) => { const l = new Los("kobiety-sila", nazwa, sezon); return 50 + (5 - poziom) * 8 + l.int(-14, 14); };
function silaSekcji(s: StanGry): number {
  const sk = stanKobiecy(s).sekcja!; const k = s.kluby[s.mojKlub];
  const staz = Math.min(5, s.sezon - sk.od);
  return 46 + (5 - sk.poziom) * 7 + staz * 2 + (k?.renoma ?? 0.3) * 10 + (k?.akademia ?? 1) * 1.5;
}
function gole(l: Los, a: number, b: number): [number, number] {
  const p = (x: number) => { let k = 0; const L = Math.exp(-Math.max(0.2, x)); let q = 1; do { k++; q *= l.f(); } while (q > L && k < 12); return k - 1; };
  const d = (a - b) / 18; return [p(1.45 + d), p(1.45 - d)];
}

export interface MeczKobiet { kolejka: number; data: string; dom: string; gosc: string; gd: number; gg: number }
/** Daty kolejek sekcji: niedziele od połowy sierpnia (jesień) i od połowy marca (wiosna). */
function datyKolejek(sezon: number, n: number): Date[] {
  const polowa = n / 2; const out: Date[] = [];
  const nd = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() + ((7 - x.getDay()) % 7)); return x; };
  const j = nd(new Date(sezon, 7, 16, 12)), w = nd(new Date(sezon + 1, 2, 15, 12));
  for (let i = 0; i < n; i++) { const b = i < polowa ? j : w; const d = new Date(b); d.setDate(d.getDate() + 7 * (i < polowa ? i : i - polowa)); out.push(d); }
  return out;
}
/** Cały sezon sekcji (deterministycznie): mecze sekcji gracza + tabela całej ligi do dnia `dzis`. */
export function sezonSekcji(s: StanGry, dzis: Date, sezon = s.sezon): { mecze: MeczKobiet[]; tabela: { nazwa: string; m: number; pkt: number; bz: number; bs: number }[]; liga: string } | null {
  const sk = stanKobiecy(s).sekcja; if (!sk || sk.od > sezon) return null;
  const moja = s.kluby[s.mojKlub]?.nazwa ?? "Nasza drużyna";
  const druz = [moja, ...rywalkiSekcji(s, sezon)];
  const n = druz.length; const rund = (n - 1) * 2; const daty = datyKolejek(sezon, rund);
  const T = new Map(druz.map((d) => [d, { nazwa: d, m: 0, pkt: 0, bz: 0, bs: 0 }]));
  const mecze: MeczKobiet[] = [];
  const kol = druz.slice(1); // algorytm kołowy (Berger)
  for (let r = 0; r < rund; r++) {
    if (daty[r] > dzis) break;
    const rr = r % (n - 1); const lista = [druz[0], ...kol.slice(rr), ...kol.slice(0, rr)];
    for (let i = 0; i < n / 2; i++) {
      let a = lista[i], b = lista[n - 1 - i]; if ((r >= n - 1) !== ((i === 0 ? rr : i) % 2 === 1)) [a, b] = [b, a]; // gospodarz na zmianę, rewanże odwrócone
      const l = new Los("kobiety-mecz", s.mojKlub, sezon, r, a, b);
      const sa = a === moja ? silaSekcji(s) : sila(s, a, sezon, sk.poziom), sb = b === moja ? silaSekcji(s) : sila(s, b, sezon, sk.poziom);
      const [gd, gg] = gole(l, sa + 3, sb);
      const A = T.get(a)!, B = T.get(b)!; A.m++; B.m++; A.bz += gd; A.bs += gg; B.bz += gg; B.bs += gd;
      if (gd > gg) A.pkt += 3; else if (gd < gg) B.pkt += 3; else { A.pkt++; B.pkt++; }
      if (a === moja || b === moja) mecze.push({ kolejka: r + 1, data: daty[r].toISOString().slice(0, 10), dom: a, gosc: b, gd, gg });
    }
  }
  const tabela = [...T.values()].sort((x, y) => y.pkt - x.pkt || (y.bz - y.bs) - (x.bz - x.bs) || y.bz - x.bz || x.nazwa.localeCompare(y.nazwa, "pl"));
  return { mecze, tabela, liga: nazwaLigiKobiet(s, sk.poziom) };
}

/** Założenie sekcji (decyzja zarządu w reżyserze). Start w najniższej lidze kobiet województwa. */
export function zalozSekcje(s: StanGry, poziom = 4): void {
  const st = stanKobiecy(s); if (st.sekcja) return;
  st.sekcja = { od: s.sezon + (s.kolejka > 2 ? 1 : 0), poziom, historia: [] };
}
