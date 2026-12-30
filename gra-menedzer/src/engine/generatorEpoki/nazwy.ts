// Nazwy w epoce: nowe kluby (UKS-y, akademie, kluby wiejskie i miejskie) realistyczne dla regionu, wymyśleni sponsorzy
// tytularni klubów i lig, handlowe nazwy rozgrywek. Wszystko deterministyczne z Los (ziarno świata + kontekst).
import type { StanGry } from "../types";
import { Los } from "../generatorSwiata/los";
import { wojKlubu } from "../regiony";
import {
  FIRMA_BRANZA_LIGI, FIRMA_KONC, FIRMA_RDZEN, FORMY, PRAWDZIWE_MARKI, RDZENIE_AKADEMII, RDZENIE_OGOLNE, RDZENIE_REGIONU,
  SPONSOR_KRAJ_A, SPONSOR_KRAJ_B, SPONSOR_KRAJ_SUF, UKS_SZKOLNE,
} from "./slowniki";

export type TypNowegoKlubu = "uks" | "akademia" | "wiejski" | "miejski" | "fc";

/** Przełącznik stylu nazw nowych (fikcyjnych) klubów (#1160, decyzja bezpieczna):
 *  • tylkoTradycyjne — nowe kluby wyłącznie z tradycyjnych wzorców: LKS/LZS/GLKS/GKS/KS/MKS (albo bez formy) + przydomek
 *    (Orzeł, Sokół, Iskra, rdzenie regionu) + miejscowość; bez UKS/akademii/FC. false — dawny pełny wachlarz typów.
 *  • sponsorTytularny — wymyślona firma w nazwie fikcyjnego klubu („KS Stanplast Przecza”, „Czarni-Tom-Trans …”,
 *    generatorEpoki/kluby.ts: nazwyKlubow). Wyłączone; włączenie przywraca dawne zachowanie (stare zapisy z taką nazwą
 *    wracają do nazwy bazowej, gdy umowa wygaśnie — pole sponsorzyKlubow zostaje). */
export const STYL_NAZW_NOWYCH = { tylkoTradycyjne: true, sponsorTytularny: false };
const FORMY_TRADYCYJNE = new Set(["LKS", "LZS", "GLKS", "GKS", "KS", "MKS", ""]);

/** Czy nazwa jest wolna: nie ma jej w świecie gry ani w danych innych regionów (realny klub o tej nazwie). */
export function nazwaWolna(s: StanGry, nazwa: string, woj?: string): boolean {
  if (Object.values(s.kluby).some((k) => k.nazwa === nazwa)) return false;
  void woj; return !wojKlubu({ nazwa, miasto: "" }); // realny klub o tej nazwie (w danych gry, dowolny region) — zajęta
}

const duzaMiejscowosc = (s: StanGry, miasto: string) => Object.values(s.kluby).filter((k) => k.miasto === miasto && !k.pozaLiga).length >= 3
  || Object.values(s.kluby).some((k) => k.miasto === miasto && k.poziom <= 4);

/** Skrót klubu (3 litery): forma + rdzeń + miejscowość („LKS Sokół Kamionka” → „LSK”). */
export function skrotKlubu(nazwa: string): string {
  const sl = nazwa.split(/[\s-]+/).filter((w) => w && !/^(im\.|i|w|nad|pod)$/i.test(w));
  const lit = sl.map((w) => (/^[A-ZŁŚŻ]{2,}$/.test(w) ? w[0] : w[0])).join("").toUpperCase();
  return (lit.length >= 3 ? lit.slice(0, 3) : (sl[sl.length - 1] ?? "KLB").slice(0, 3).toUpperCase()).replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g, "X");
}

/** Typ nowego klubu wg miejscowości i epoki (akademie częściej w miastach i w późniejszych latach). */
export function typNowegoKlubu(los: Los, s: StanGry, miasto: string, sezon: number): TypNowegoKlubu {
  const duza = duzaMiejscowosc(s, miasto);
  const pozno = Math.min(1, Math.max(0, (sezon - 2026) / 20)); // z czasem więcej akademii (realny trend)
  return los.wazone<TypNowegoKlubu>(["uks", "akademia", "wiejski", "miejski", "fc"], (t) =>
    t === "uks" ? 3 : t === "akademia" ? (duza ? 3 : 0.7) * (1 + pozno) : t === "wiejski" ? (duza ? 0.6 : 5) : t === "miejski" ? (duza ? 3 : 1) : duza ? 0.6 * (1 + pozno) : 0.1);
}

function rdzenRegionu(los: Los, woj?: string): string {
  const reg = woj ? RDZENIE_REGIONU[woj] : undefined;
  return reg && los.szansa(0.38) ? los.z(reg) : los.z(RDZENIE_OGOLNE);
}

/** Nazwa nowego klubu (unikalna w świecie). `n` — licznik prób (inna nazwa przy kolizji). */
export function nazwaNowegoKlubu(s: StanGry, ziarno: number, miasto: string, woj: string | undefined, sezon: number, n = 0): { nazwa: string; typ: TypNowegoKlubu; rdzen?: string } {
  for (let p = 0; p < 30; p++) {
    const los = new Los(ziarno, "nowyKlub", miasto, sezon, n, p);
    const typ0 = typNowegoKlubu(los, s, miasto, sezon);
    const typ: TypNowegoKlubu = STYL_NAZW_NOWYCH.tylkoTradycyjne && (typ0 === "uks" || typ0 === "akademia" || typ0 === "fc") ? (duzaMiejscowosc(s, miasto) ? "miejski" : "wiejski") : typ0;
    let nazwa = "", rdzen: string | undefined;
    if (typ === "uks") {
      const v = los.f();
      if (v < 0.35) { rdzen = rdzenRegionu(los, woj); nazwa = `UKS ${rdzen} ${miasto}`; }
      else if (v < 0.55 && duzaMiejscowosc(s, miasto)) nazwa = `UKS ${los.z(UKS_SZKOLNE)} ${miasto}`;
      else if (v < 0.75) nazwa = `UKS Orlik ${miasto}`;
      else nazwa = `UKS ${miasto}`;
    } else if (typ === "akademia") {
      const v = los.f();
      if (v < 0.4) nazwa = `Akademia Piłkarska ${miasto}`;
      else if (v < 0.8) { rdzen = los.z(RDZENIE_AKADEMII.filter((x) => x !== "Akademia" && x !== "Football Academy")); nazwa = `AP ${rdzen} ${miasto}`; }
      else nazwa = `${miasto} Football Academy`;
    } else if (typ === "fc") {
      nazwa = los.szansa(0.6) ? `FC ${miasto}` : `${miasto} FC`;
    } else {
      const formy = FORMY.filter((f) => f.gdzie === "*" || f.gdzie === (typ === "wiejski" ? "w" : "m")).filter((f) => f.f !== "UKS" && f.f !== "AP" && f.f !== "FC" && (!STYL_NAZW_NOWYCH.tylkoTradycyjne || FORMY_TRADYCYJNE.has(f.f)));
      const forma = los.wazone(formy, (f) => f.waga).f;
      rdzen = rdzenRegionu(los, woj);
      nazwa = los.szansa(0.12) && forma ? `${forma} ${miasto}` : `${forma ? forma + " " : ""}${rdzen} ${miasto}`;
    }
    nazwa = nazwa.replace(/\s+/g, " ").trim();
    if (rdzen && miasto.toLowerCase().split(/[\s-]+/).includes(rdzen.toLowerCase())) continue; // nie „Stobrawa Stobrawa”
    if (nazwaWolna(s, nazwa, woj)) return { nazwa, typ, rdzen };
  }
  return { nazwa: `KS ${miasto} ${sezon % 100}`, typ: "miejski" };
}

const czysta = (t: string) => !PRAWDZIWE_MARKI.test(t);

/** Wymyślona lokalna firma (sponsor klubu z niższych lig): „Agromex”, „Bud-Pol”, „Termo-Instal”… */
export function firmaLokalna(los: Los): string {
  for (let p = 0; p < 12; p++) {
    const r = los.z(FIRMA_RDZEN), k = los.z(FIRMA_KONC);
    const t = k.startsWith("-") ? `${r}${k}` : `${r}${k}`;
    const nazwa = t.charAt(0).toUpperCase() + t.slice(1);
    if (czysta(nazwa) && !/(.)\1\1/.test(nazwa)) return nazwa;
  }
  return "Agro-Serwis";
}

/** Wymyślony sponsor tytularny ligi wojewódzkiej/okręgowej (lokalny bank, firma, hurtownia). */
export function sponsorLigiRegionalnej(los: Los, miasto?: string): string {
  const v = los.f();
  if (v < 0.22 && miasto) return `Bank Spółdzielczy ${miasto}`;
  const f = firmaLokalna(los);
  if (v < 0.45) return `${f} ${los.z(FIRMA_BRANZA_LIGI.filter((b) => b !== "Bank Spółdzielczy"))}`;
  return f.length <= 7 && !f.includes("-") && los.szansa(0.4) ? f.toUpperCase() : f;
}

/** Wymyślony sponsor ogólnopolski (ligi centralne). */
export function sponsorKrajowy(los: Los): string {
  for (let p = 0; p < 12; p++) {
    const marka = `${los.z(SPONSOR_KRAJ_A)}${los.z(SPONSOR_KRAJ_SUF)}`;
    const t = los.szansa(0.55) ? `${marka} ${los.z(SPONSOR_KRAJ_B)}` : marka;
    if (czysta(t)) return t;
  }
  return "Nadwiślan";
}

// ——— Nazwy handlowe lig ———
/** Tokeny sponsorów w oficjalnych nazwach rozgrywek z danych (2026/27) — usuwane, gdy umowa wygasa. */
const SPONSOR_W_NAZWIE = /\s*(PKO BP|Betclic|TEXOM|Unisport|KEEZA|Keeza|MAGIC SPORT|R-GOL\.com|Decathlon|Eurokan|Eurotech|Football World|Instal Max|JAKO|InterHall|Majer|Superscore|Koleje Dolnośląskie|Bank Spółdzielczy w Leśnicy|Bank Spółdzielczy Bielsk Podlaski|RWS Investment Group|Macron|MetaLaser|REDBOX|PROTON)\s*/g;

/** Oficjalna nazwa bez sponsora tytularnego („KEEZA Klasa A, Grupa 3” → „Klasa A, Grupa 3”). */
export function bezSponsora(oficjalna: string): string {
  let t = oficjalna.replace(SPONSOR_W_NAZWIE, " ");
  t = t.replace(/"\s*"/g, "").replace(/"\s*(Grupa \d+)\s*"/g, "$1").replace(/\s+–\s*$/, "").replace(/^\s*–\s*/, "").replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").trim();
  t = t.replace(/^4\. Liga$/, "IV liga lubelska").replace(/^IV Liga$/i, "IV liga").replace(/^IV liga$/, oficjalna.includes("Bielsk") ? "IV liga podlaska" : t);
  return t || oficjalna;
}

/** Nazwa handlowa ligi z nowym (wymyślonym) sponsorem: „Gdańsk: Klasa A Grupa 1” → „Gdańsk: Agromex Klasa A Grupa 1”. */
export function nazwaZeSponsorem(baza: string, sponsor: string | null): string {
  if (!sponsor) return baza;
  const i = baza.indexOf(": ");
  return i >= 0 ? `${baza.slice(0, i + 2)}${sponsor} ${baza.slice(i + 2)}` : `${sponsor} ${baza}`;
}

/** Czy nazwa klubu zawiera słowo-rdzeń (do barw, przydomków). */
export function rdzenZNazwy(nazwa: string): string | undefined {
  const sl = nazwa.split(/\s+/);
  const znane = new Set([...RDZENIE_OGOLNE, ...Object.values(RDZENIE_REGIONU).flat()]);
  return sl.find((w) => znane.has(w));
}
