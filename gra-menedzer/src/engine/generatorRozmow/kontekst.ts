// Kontekst rozmowy: konkretne, aktualne fakty z gry (ostatni mecz i własna ocena, gole, kontuzja w dniach,
// miejsce w tabeli, derby, najbliższy rywal, miesiące do końca umowy, kluby zainteresowane, pensja, realia szczebla).
import { jestDerby } from "../derby";
import { dataGry } from "../extranet";
import { haszDna, losDna } from "../dna";
import { tabelaLigi } from "../swiat";
import { dzisiaj } from "../urazy";
import type { StanGry, Wynik, Zawodnik } from "../types";
import { klubP, rozbierzKlub, wMiescie } from "./odmiana";

export type Szczebel = "zawodowy" | "polprof" | "amator";

export interface MeczKontekst {
  rywalId: string; rywal: string; rywalMiasto?: string; rywalKrotko: string; uSiebie: boolean; moje: number; ich: number;
  wynik: "W" | "R" | "P"; derby: string | null;
  /** Dane zawodnika z tego meczu (gdy rozmowa z zawodnikiem). */
  zagral?: boolean; ocena?: number; gole?: number; asysty?: number; czerwona?: boolean; zolta?: boolean;
}
export interface Kontekst {
  sezon: number; kolejka: number; poziom: number; szczebel: Szczebel; liga: string;
  klub: string; klubKrotko: string; miasto: string; wMiescie: string | null;
  pozycja: number; druzyn: number; punkty: number; strefa: "awans" | "gora" | "srodek" | "dol" | "spadek"; seria: number;
  ostatni?: MeczKontekst; nastepny?: { rywalId: string; rywal: string; rywalMiasto?: string; rywalKrotko: string; uSiebie: boolean; derby: string | null; pozycjaRywala: number; dniDo: number };
  miesiac: number; poraRoku: "zima" | "wiosna" | "lato" | "jesien"; dzienTyg: number;
  temp?: number;
  // zawodnik
  z?: {
    rola: "gwiazda" | "podstawa" | "rotacja" | "rezerwowy" | "mlody";
    wXI: boolean; mecze: number; udzial: number; gole: number; asysty: number; ocena?: number; forma: number; morale: number;
    kontuzjaDni: number; urazTyp?: string; kontraktMies: number; pensja: number; amator: boolean;
    zainteresowani: string[]; praca?: string; dojazdKm?: number; kapitan: boolean; kartki: number; zawieszenie: number;
    wiek: number; obietnica?: "minuty" | "kontrakt"; prosiOTransfer: boolean; rodzina?: string;
  };
}

const PRACE = ["na budowie", "w warsztacie samochodowym", "na magazynie w Kauflandzie", "w piekarni na nocki", "jako kierowca busa", "w tartaku", "na produkcji, na trzy zmiany",
  "w hurtowni", "na kasie w markecie", "jako elektryk", "w gospodarstwie u ojca", "na stacji paliw", "w szkole — uczy WF-u", "jako kurier", "przy wykończeniówkach",
  "w gminie, przy drogach", "w ochronie", "w biurze rachunkowym", "na studiach zaocznych i w knajpie na zmywaku", "w serwisie opon", "jako dekarz", "w zakładzie stolarskim"];
const RODZINA = ["mała córka", "syn w drodze", "żona w ciąży", "ślub w czerwcu", "chora mama", "budowa domu", "sesja na uczelni", "kredyt na mieszkanie", "dziewczyna z innego miasta"];

export function wynikDla(w: Wynik, klubId: string): { moje: number; ich: number; uSiebie: boolean; rywalId: string } {
  const uSiebie = w.dom === klubId;
  return { moje: uSiebie ? w.gd : w.gg, ich: uSiebie ? w.gg : w.gd, uSiebie, rywalId: uSiebie ? w.gosc : w.dom };
}

// tabela liczona raz na kolejkę (rozmów i konferencji w tygodniu jest wiele — tabela zmienia się tylko po meczach)
const cacheTabel = new WeakMap<object, { k: string; t: ReturnType<typeof tabelaLigi> }>();
function tabelaZCache(s: StanGry, liga: StanGry["ligi"][number]): ReturnType<typeof tabelaLigi> {
  const klucz = `${s.sezon}:${s.kolejka}:${liga.wyniki.reduce((a, r) => a + (r?.length ?? 0), 0)}`;
  const c = cacheTabel.get(liga);
  if (c && c.k === klucz) return c.t;
  const t = tabelaLigi(s, liga);
  cacheTabel.set(liga, { k: klucz, t });
  return t;
}

export function zbudujKontekst(s: StanGry, z?: Zawodnik): Kontekst {
  const k = s.kluby[s.mojKlub];
  const poziom = k?.poziom ?? 6;
  const liga = s.ligi[poziom - 1];
  let tab: ReturnType<typeof tabelaLigi> = [];
  try { tab = liga ? tabelaZCache(s, liga) : []; } catch { tab = []; }
  const poz = Math.max(1, tab.findIndex((w) => w.klubId === s.mojKlub) + 1);
  const n = Math.max(1, tab.length || liga?.kluby.length || 16);
  const pkt = tab.find((w) => w.klubId === s.mojKlub)?.pkt ?? 0;
  const strefa = s.kolejka < 3 ? "srodek" : poz <= Math.max(1, Math.round(n * 0.12)) ? "awans" : poz <= n * 0.3 ? "gora" : poz > n - Math.max(2, Math.round(n * 0.15)) ? "spadek" : poz > n * 0.65 ? "dol" : "srodek";
  let d = new Date(2026, 8, 1);
  try { d = dataGry(s); } catch { /* */ }
  const miesiac = d.getMonth() + 1;
  const kx: Kontekst = {
    sezon: s.sezon, kolejka: s.kolejka, poziom, szczebel: poziom <= 3 ? "zawodowy" : poziom <= 5 ? "polprof" : "amator", liga: liga?.nazwa ?? "liga",
    klub: k?.nazwa ?? "klub", klubKrotko: k ? rozbierzKlub(k.nazwa, k.miasto).rdzen : "klub", miasto: k?.miasto ?? "", wMiescie: k ? wMiescie(k.miasto) : null,
    pozycja: poz, druzyn: n, punkty: pkt, strefa, seria: k?.seria ?? 0,
    miesiac, poraRoku: miesiac <= 2 || miesiac === 12 ? "zima" : miesiac <= 5 ? "wiosna" : miesiac <= 8 ? "lato" : "jesien", dzienTyg: s.dzien ?? 0,
    temp: s.prognoza?.temp,
  };
  // ostatni mecz ligowy
  const ost = liga?.wyniki.slice(0, s.kolejka).reverse().flat().find((w) => w && (w.dom === s.mojKlub || w.gosc === s.mojKlub) && !w.anulowany);
  if (ost) {
    const x = wynikDla(ost, s.mojKlub); const r = s.kluby[x.rywalId];
    if (r) {
      kx.ostatni = { rywalId: x.rywalId, rywal: r.nazwa, rywalMiasto: r.miasto, rywalKrotko: rozbierzKlub(r.nazwa, r.miasto).rdzen, uSiebie: x.uSiebie, moje: x.moje, ich: x.ich, wynik: x.moje > x.ich ? "W" : x.moje < x.ich ? "P" : "R", derby: safeDerby(s, ost.dom, ost.gosc) };
      if (z) {
        const oc = (ost.oceny ?? s.ostatnieOceny ?? []).find((o) => o.id === z.id);
        const zd = (ost.zdarzenia ?? []).filter((e) => e.zawodnikId === z.id);
        kx.ostatni.zagral = !!oc || zd.some((e) => e.typ === "zmiana");
        kx.ostatni.ocena = oc?.ocena ?? undefined;
        kx.ostatni.gole = zd.filter((e) => e.typ === "gol" || e.typ === "karny").length;
        kx.ostatni.czerwona = zd.some((e) => e.typ === "czerwona");
        kx.ostatni.zolta = zd.some((e) => e.typ === "zolta");
      }
    }
  }
  // najbliższy mecz
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (para) {
    const rid = para[0] === s.mojKlub ? para[1] : para[0]; const r = s.kluby[rid];
    if (r) kx.nastepny = { rywalId: rid, rywal: r.nazwa, rywalMiasto: r.miasto, rywalKrotko: rozbierzKlub(r.nazwa, r.miasto).rdzen, uSiebie: para[0] === s.mojKlub, derby: safeDerby(s, para[0], para[1]), pozycjaRywala: tab.findIndex((w) => w.klubId === rid) + 1, dniDo: Math.max(0, 5 - (s.dzien ?? 0)) };
  }
  if (z) kx.z = kontekstZawodnika(s, z, kx);
  return kx;
}
function safeDzis(s: StanGry): number { try { return dzisiaj(s); } catch { return 0; } }
function safeDerby(s: StanGry, a: string, b: string): string | null { try { return jestDerby(s, a, b); } catch { return null; } }

function kontekstZawodnika(s: StanGry, z: Zawodnik, kx: Kontekst): NonNullable<Kontekst["z"]> {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const kadra = (k?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const idx = kadra.findIndex((x) => x.id === z.id);
  const wXI = s.taktyka?.sklad?.includes(z.id) ?? false;
  const rola = z.wiek <= 20 && idx > 4 ? "mlody" : idx >= 0 && idx < 3 ? "gwiazda" : wXI ? "podstawa" : idx < kadra.length * 0.6 ? "rotacja" : "rezerwowy";
  const r = losDna(haszDna("kx:" + z.id));
  const amator = z.kontraktTyp === "amator" || kx.poziom >= 6;
  // kluby zainteresowane: wyżej w piramidzie, deterministycznie dla zawodnika i sezonu (zmienia się co sezon)
  const zaint: string[] = [];
  const wyrozniaSie = idx >= 0 && idx < 3 && z.umiej >= (kadra[0]?.umiej ?? 0) - 4;
  if (wyrozniaSie || (z.wystawiony ?? 0) > 0) {
    const r2 = losDna(haszDna(`zaint:${z.id}:${s.sezon}:${Math.floor(s.kolejka / 6)}`));
    const wyzej = s.ligi.filter((l) => l.poziom < kx.poziom && l.poziom >= kx.poziom - 2).flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub);
    for (let i = 0; i < 2 && wyzej.length; i++) { const id = wyzej[Math.floor(r2() * wyzej.length)]; const nz = s.kluby[id]?.nazwa; if (nz && !zaint.includes(nz)) zaint.push(nz); }
  }
  const kontrMies = Math.max(0, (z.kontraktDo - s.sezon) * 12 + (6 - ((kx.miesiac + 5) % 12)));
  return {
    rola, wXI, mecze: z.mecze, udzial: s.kolejka > 0 ? Math.min(1, z.mecze / s.kolejka) : wXI ? 1 : 0.3, gole: z.gole, asysty: z.asysty, ocena: z.ocenaMeczu, forma: z.forma, morale: z.morale,
    kontuzjaDni: z.kontuzja > 0 || z.uraz ? (z.uraz ? Math.max(z.kontuzja > 0 ? 1 : 0, z.uraz.do - safeDzis(s)) : z.kontuzja * 7) : 0, urazTyp: z.uraz?.typ,
    kontraktMies: kontrMies, pensja: z.pensja, amator, zainteresowani: zaint,
    praca: amator ? PRACE[Math.floor(r() * PRACE.length)] : undefined, dojazdKm: amator ? 5 + Math.floor(r() * 45) : undefined,
    kapitan: s.kapitan === z.id, kartki: z.kartki, zawieszenie: z.zawieszenie, wiek: z.wiek, obietnica: z.obietnica?.typ, prosiOTransfer: z.prosiOTransfer,
    rodzina: r() < 0.45 && z.wiek >= 22 ? RODZINA[Math.floor(r() * RODZINA.length)] : undefined,
  };
}

/** Sloty gramatyki z faktów kontekstu (odmienione nazwy). Brak faktu → null (szablon odpada). */
export function slotyKontekstu(kx: Kontekst): Record<string, string | number | null | undefined> {
  const o = kx.ostatni, n = kx.nastepny;
  const k = (nazwa: string | undefined, p: "M" | "D" | "C" | "B" | "N" | "Ms", miasto?: string) => (nazwa ? klubP(nazwa, miasto, p, true) : null);
  const ko = (p: "D" | "B" | "N") => (o ? k(o.rywal, p, o.rywalMiasto) : null), kn = (p: "D" | "B" | "N" | "C") => (n ? k(n.rywal, p, n.rywalMiasto) : null);
  return {
    klub: kx.klubKrotko, ostRywalPelny: o?.rywal, nastRywalPelny: n?.rywal, klubD: k(kx.klub, "D", kx.miasto), klubN: k(kx.klub, "N", kx.miasto), miasto: kx.miasto, wMiescie: kx.wMiescie, liga: kx.liga,
    pozycja: kx.pozycja, druzyn: kx.druzyn, punkty: kx.punkty,
    ostRywal: o?.rywalKrotko, ostRywalD: ko("D"), ostRywalN: ko("N"), ostRywalB: ko("B"),
    ostWynik: o ? `${o.moje}:${o.ich}` : null, ostWynikIch: o ? `${o.ich}:${o.moje}` : null,
    ostOcena: o?.ocena != null ? o.ocena.toFixed(1).replace(".", ",") : null,
    nastRywal: n?.rywalKrotko, nastRywalD: kn("D"), nastRywalN: kn("N"), nastRywalB: kn("B"), nastRywalC: kn("C"),
    nastPozycja: n && n.pozycjaRywala > 0 ? n.pozycjaRywala : null, derbyNazwa: n?.derby ?? null,
    dniDoMeczu: n ? n.dniDo : null,
  };
}
