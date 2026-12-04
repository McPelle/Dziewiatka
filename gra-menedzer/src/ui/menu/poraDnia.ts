// Pora dnia i okazje sezonowe dla menu głównego (biuro trenera 3D, ekran ładowania) — czyste funkcje bez three.js.
// Pora dnia: z ZEGARA URZĄDZENIA i prawdziwego wschodu/zachodu słońca w mieście klubu (algorytm NOAA z generatora
// żywego świata — slonceMiasta), więc w grudniu o 16:00 za oknem biura jest już zmierzch, a w czerwcu jeszcze jasno.
// Okazje: polskie zwyczaje w kalendarzu (Adwent z wieńcem i liczbą zapalonych świec, Mikołajki 6 XII, choinka od
// Mikołajek do Trzech Króli, Wigilia i opłatek, Sylwester/Nowy Rok z fajerwerkami, Tłusty Czwartek, Niedziela Palmowa
// i Wielkanoc, Dzień Flagi 2 V, 3 Maja, Dzień Dziecka 1 VI, Święto Niepodległości 11 XI) — daty ruchome liczone
// algorytmem (wielkanoc() z generatora żywego świata), nic z listy na sztywno na konkretny rok.
import { slonceMiasta, wielkanoc } from "../../engine/generatorZywegoSwiata/pora";

export type KodPoryDnia = "noc" | "swit" | "ranek" | "dzien" | "zachod" | "zmierzch";
export interface PoraDnia {
  kod: KodPoryDnia;
  nazwa: string;
  /** niebo za oknem: góra i dół gradientu */
  niebo: [string, string];
  /** światło z okna */
  swiatlo: { kolor: string; sila: number };
  /** światło otoczenia (półkula) */
  otoczenie: number;
  /** lampy w pokoju i reflektory stadionu za oknem */
  lampy: boolean;
  /** wysokość słońca −1 (głęboka noc) … 1 (południe) */
  slonce: number;
  gwiazdy: boolean;
  /** minuty od północy: wschód i zachód w mieście klubu */
  wschod: number; zachod: number;
}

const NIEBO: Record<KodPoryDnia, [string, string]> = {
  noc: ["#050b1e", "#13204a"], swit: ["#2c3e74", "#f2a07b"], ranek: ["#6fa6de", "#f6dcb0"],
  dzien: ["#4f95e0", "#bfe0fb"], zachod: ["#3d4f8f", "#ff8c4a"], zmierzch: ["#141d44", "#7a4a6e"],
};
const NAZWA: Record<KodPoryDnia, string> = { noc: "noc", swit: "świt", ranek: "ranek", dzien: "dzień", zachod: "zachód słońca", zmierzch: "zmierzch" };

/** Pora dnia w chwili `teraz` (zegar urządzenia) dla miasta klubu (brak miasta → środek Polski). */
export function poraDnia(teraz: Date, miasto?: string, woj?: string): PoraDnia {
  const sl = slonceMiasta(teraz, miasto, woj);
  const m = teraz.getHours() * 60 + teraz.getMinutes();
  const poludnie = (sl.wschod + sl.zachod) / 2;
  let kod: KodPoryDnia;
  if (m < sl.wschod - 40 || m > sl.zmrok + 20) kod = "noc";
  else if (m < sl.wschod + 25) kod = "swit";
  else if (m < sl.wschod + 120) kod = "ranek";
  else if (m < sl.zachod - 60) kod = "dzien";
  else if (m < sl.zachod + 10) kod = "zachod";
  else kod = "zmierzch";
  // wysokość słońca: kosinus wokół południa słonecznego, 0 na wschodzie/zachodzie
  const pol = (sl.zachod - sl.wschod) / 2 || 1;
  const slonce = Math.max(-1, Math.min(1, Math.cos(((m - poludnie) / pol) * (Math.PI / 2))));
  const sw: Record<KodPoryDnia, { kolor: string; sila: number; ot: number }> = {
    noc: { kolor: "#7a8cff", sila: 0.25, ot: 0.55 }, swit: { kolor: "#ffb48a", sila: 0.7, ot: 0.75 }, ranek: { kolor: "#ffe6c0", sila: 1.15, ot: 0.95 },
    dzien: { kolor: "#fff6e0", sila: 1.4, ot: 1.05 }, zachod: { kolor: "#ff9a55", sila: 1.0, ot: 0.85 }, zmierzch: { kolor: "#9a7cc8", sila: 0.45, ot: 0.65 },
  };
  const w = sw[kod];
  return { kod, nazwa: NAZWA[kod], niebo: NIEBO[kod], swiatlo: { kolor: w.kolor, sila: w.sila }, otoczenie: w.ot, lampy: kod === "noc" || kod === "zmierzch" || kod === "swit", slonce, gwiazdy: kod === "noc", wschod: sl.wschod, zachod: sl.zachod };
}

// ——— okazje sezonowe ———
export interface Okazje {
  /** wieniec adwentowy: liczba zapalonych świec (0 = brak wieńca) */
  adwent: number;
  mikolajki: boolean;
  choinka: boolean;
  wigilia: boolean;
  fajerwerki: boolean;
  tlustyCzwartek: boolean;
  wielkanoc: boolean;
  palemka: boolean;
  dzienDziecka: boolean;
  flaga: boolean;
  /** śnieg za oknem (zima, dzień z ziarna daty — nie codziennie) */
  snieg: boolean;
  /** jesienne liście za oknem */
  liscie: boolean;
  /** krótki napis okolicznościowy do menu (bez emoji) */
  napis?: string;
}

const dzien = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const roznicaDni = (a: Date, b: Date) => Math.round((dzien(a).getTime() - dzien(b).getTime()) / 86400000);
/** Pierwsza niedziela Adwentu: czwarta niedziela przed Bożym Narodzeniem (27 XI – 3 XII). */
export function poczatekAdwentu(rok: number): Date {
  const d3 = new Date(rok, 11, 3);
  return new Date(rok, 11, 3 - d3.getDay()); // niedziela w dniach 27 XI – 3 XII
}
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Okazje w danym dniu (data urządzenia albo data gry). */
export function okazjeDnia(d: Date): Okazje {
  const r = d.getFullYear(), m = d.getMonth() + 1, dz = d.getDate();
  const adw = poczatekAdwentu(r);
  const odAdw = roznicaDni(d, adw);
  const adwent = (m === 11 || (m === 12 && dz <= 23)) && odAdw >= 0 ? Math.min(4, Math.floor(odAdw / 7) + 1) : 0;
  const w = wielkanoc(r);
  const odW = roznicaDni(d, w);
  const tlusty = odW === -52; // czwartek przed Środą Popielcową (Popielec = Wielkanoc − 46)
  const ok: Okazje = {
    adwent,
    mikolajki: m === 12 && dz === 6,
    choinka: (m === 12 && dz >= 6) || (m === 1 && dz <= 6),
    wigilia: m === 12 && dz >= 24 && dz <= 26,
    fajerwerki: (m === 12 && dz === 31) || (m === 1 && dz === 1),
    tlustyCzwartek: tlusty,
    wielkanoc: odW >= -1 && odW <= 1,
    palemka: odW >= -7 && odW <= -2,
    dzienDziecka: m === 6 && dz === 1,
    flaga: (m === 5 && dz >= 1 && dz <= 3) || (m === 11 && dz === 11),
    snieg: (m === 12 || m <= 2) && hash(`${r}-${m}-${dz}`) % 100 < 45,
    liscie: m === 10 || (m === 11 && dz <= 20),
  };
  ok.napis = ok.mikolajki ? "Mikołajki — w klubie prezenty dla najmłodszych z akademii"
    : ok.wigilia ? "Wesołych Świąt! Opłatek z drużyną za Tobą, liga czeka na wiosnę"
    : ok.fajerwerki ? (m === 1 ? "Szczęśliwego Nowego Roku — czas planów na rundę wiosenną" : "Sylwester — jutro nowy rok i nowe cele")
    : ok.adwent ? `Adwent — ${["", "pierwsza", "druga", "trzecia", "czwarta"][adwent]} świeca na wieńcu, przerwa zimowa tuż-tuż`
    : ok.choinka ? "Okres świąteczny — zimowy obóz i sparingi już w planach"
    : ok.tlustyCzwartek ? "Tłusty Czwartek — dietetyk przymyka oko na pączki"
    : ok.wielkanoc ? "Wesołych Świąt Wielkanocnych!"
    : ok.palemka ? "Wielki Tydzień — w niższych ligach kolejka bywa przesuwana"
    : ok.dzienDziecka ? "Dzień Dziecka — turniej żaków i autografy na stadionie"
    : m === 11 && dz === 11 ? "Narodowe Święto Niepodległości — biało-czerwone oprawy na trybunach"
    : m === 5 && dz === 2 ? "Dzień Flagi Rzeczypospolitej Polskiej"
    : m === 5 && dz === 3 ? "Święto Konstytucji 3 Maja — majówka z kolejką ligową"
    : undefined;
  return ok;
}

/** Krótki opis pory i okazji (tester, podpis sceny). */
export function opisSceny(teraz: Date, miasto?: string, woj?: string): string {
  const p = poraDnia(teraz, miasto, woj), o = okazjeDnia(teraz);
  const hh = (x: number) => `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(Math.round(x % 60)).padStart(2, "0")}`;
  const dek = [o.adwent && `wieniec (${o.adwent} św.)`, o.choinka && "choinka", o.mikolajki && "czapka Mikołaja i prezenty", o.wigilia && "opłatek", o.fajerwerki && "fajerwerki", o.tlustyCzwartek && "pączki", o.palemka && "palemka", o.wielkanoc && "pisanki", o.dzienDziecka && "balony", o.flaga && "flaga", o.snieg && "śnieg", o.liscie && "liście"].filter(Boolean);
  return `${p.nazwa} (wschód ${hh(p.wschod)}, zachód ${hh(p.zachod)})${dek.length ? ` · ${dek.join(", ")}` : ""}${o.napis ? ` · „${o.napis}”` : ""}`;
}
