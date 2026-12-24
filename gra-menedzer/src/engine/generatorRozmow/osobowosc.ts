// Osobowość rozmówcy — stała dla osoby, liczona deterministycznie z DNA (engine/dna.ts) i prawdziwych danych:
// wiek, OVR na tle kadry, rola w zespole, kontrakt, cechy, narodowość (cudzoziemiec mówi prostszą polszczyzną albo
// przez tłumacza), szczebel ligi (rejestr języka) i region (lekkie akcenty gwarowe).
import { dnaOsoby, haszDna, losDna, plecZImienia, profilWygladu } from "../dna";
import { polski as polskiZawodnika } from "../jezyki";
import { zpnGracza } from "../zpn";
import { bezImiennika } from "../osobyGenerowane/bariera";
import { IMIONA, NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../data/nazwy";
import type { Pracownik, StanGry, Zawodnik } from "../types";
import { osobaSwiata } from "../ludzieSwiata/odczyt"; // łatka 1.6.7: trwały prezes klubu
import { PREZESI_KLUBOW } from "../../data/prezesiKlubow";
import type { Gwara, Osobowosc, Rejestr, RolaRozmowcy, Rozmowca } from "./typy";
import { charakterZawodnika, OSOBOWOSC_CHARAKTERU } from "../tozsamosc/rdzen"; // 2.1.10: charakter z kreatora / DNA — ton rozmów i konferencji

const cl = (v: number) => Math.max(0, Math.min(1, v));
const PODHALE = /^(Nowy Targ|Zakopane|Rabka|Czarny Dunajec|Szaflary|Jabłonka|Bukowina|Poronin|Biały Dunajec|Szczawnica|Toporzysko|Maniowy|Ludźmierz|Raba Wyżna)/;

/** Gwara regionu klubu (tylko lekkie akcenty). */
export function gwaraRegionu(s: StanGry, miasto?: string): Gwara {
  const m = miasto ?? s.kluby[s.mojKlub]?.miasto ?? "";
  if (/^Warszawa/.test(m)) return "warszawa";
  if (/^Poznań/.test(m)) return "poznan";
  if (PODHALE.test(m)) return "podhale";
  let kod = "";
  try { kod = zpnGracza(s).kod; } catch { kod = ""; }
  if (/Katowice|Zabrze|Gliwice|Chorzów|Bytom|Tychy|Rybnik|Ruda|Sosnowiec|Jastrzęb/.test(m)) return "slask";
  if (kod === "SLA") return "slask";
  if (kod === "MZPN") return "malopolska";
  if (kod === "POM") return "pomorze";
  if (kod === "POD") return "podlasie";
  return null;
}

const WTRACENIA: Record<Rejestr, string[]> = {
  prosty: ["no", "dobra", "znaczy", "no wie pan", "kurde", "w sumie"],
  potoczny: ["no", "wie pan", "kurczę", "w sumie", "generalnie", "serio", "na bank", "szczerze", "jakby", "nie oszukujmy się", "powiem tak", "słuchaj"],
  standard: ["szczerze mówiąc", "powiem tak", "prawdę mówiąc", "w gruncie rzeczy", "nie ukrywam", "mówiąc wprost", "jeśli mam być szczery"],
  elokwentny: ["notabene", "jeśli wolno mi zauważyć", "summa summarum", "rzecz jasna", "nie da się ukryć", "w moim odczuciu", "uczciwie mówiąc"],
};
const ZWROTY = ["trenerze", "trenerze", "trenerze", "panie trenerze", "trener", "szefie", "coach"];

function bazaOsobowosci(dna: number): Omit<Osobowosc, "rejestr" | "gwara" | "gwaraSila" | "polski" | "wtracenia" | "zwrot"> & { r: () => number } {
  const r = losDna((dna ^ 0x9e3779b9) >>> 0);
  const g = () => (r() + r() + r()) / 3;
  const w = profilWygladu(dna);
  return {
    r,
    temperament: cl(g() * 0.75 + w.mimika.intensywnosc * 0.25 - 0.08 + w.ruch.nerwowosc * 0.15),
    ambicja: g(), lojalnosc: g(), ego: g(), profesjonalizm: g(),
    humor: cl(g() * 0.7 + (w.mimika.neutralna + 0.6) / 1.2 * 0.3),
    gadatliwosc: cl(g() * 0.8 + w.mimika.intensywnosc * 0.15),
  };
}

function rejestrZ(r: () => number, poziomLigi: number, wiek: number, bonus = 0): Rejestr {
  const x = r() + bonus + (poziomLigi <= 3 ? 0.15 : poziomLigi >= 7 ? -0.2 : 0) + (wiek >= 30 ? 0.05 : wiek <= 21 ? -0.08 : 0);
  return x < 0.18 ? "prosty" : x < 0.62 ? "potoczny" : x < 0.92 ? "standard" : "elokwentny";
}

function wtraceniaZ(r: () => number, rej: Rejestr): string[] {
  const p = WTRACENIA[rej]; const a = p[Math.floor(r() * p.length)]; let b = p[Math.floor(r() * p.length)]; if (b === a) b = p[(p.indexOf(a) + 3) % p.length];
  return [a, b];
}

/** Osobowość zawodnika: DNA + realne atrybuty. */
export function osobowoscZawodnika(s: StanGry, z: Zawodnik): Osobowosc {
  const dna = z.dna ?? dnaOsoby("zawodnik", z.id);
  const b = bazaOsobowosci(dna);
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const poz = k?.poziom ?? 7;
  const kadra = (k?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
  const sr = kadra.length ? kadra.reduce((a, x) => a + x.umiej, 0) / kadra.length : z.umiej;
  const wzgl = (z.umiej - sr) / 12; // gwiazda kadry: +, rezerwowy: −
  const c = z.cechy ?? [];
  const lataWKlubie = (z.kariera ?? []).filter((w) => w.do == null).map((w) => s.sezon - w.od)[0] ?? 0;
  const os: Osobowosc = {
    temperament: cl(b.temperament + (c.includes("nerwowy") ? 0.25 : 0) + (c.includes("niespokojny") ? 0.12 : 0) - (c.includes("profesjonalista") ? 0.1 : 0) + (z.wiek <= 21 ? 0.05 : 0)),
    ambicja: cl(b.ambicja + (z.potencjal - z.umiej) / 40 + (z.wiek <= 23 ? 0.1 : z.wiek >= 32 ? -0.12 : 0) + (c.includes("talent") ? 0.15 : 0)),
    lojalnosc: cl(b.lojalnosc + (c.includes("lojalny") ? 0.3 : 0) - (c.includes("niespokojny") ? 0.2 : 0) + (z.wychowanek && k && z.wychowanek === k.nazwa ? 0.2 : 0) + Math.min(0.15, lataWKlubie * 0.03)),
    ego: cl(b.ego + wzgl * 0.35 + (c.includes("snajper") ? 0.08 : 0) + (z.reprezentant ? 0.1 : 0) - (z.wiek >= 33 ? 0.05 : 0)),
    profesjonalizm: cl(b.profesjonalizm + (c.includes("profesjonalista") ? 0.3 : 0) + (poz <= 2 ? 0.12 : poz >= 7 ? -0.1 : 0) + (z.wiek >= 28 ? 0.05 : 0)),
    humor: b.humor,
    gadatliwosc: cl(b.gadatliwosc + (c.includes("lider") ? 0.1 : 0)),
    rejestr: "potoczny", gwara: null, gwaraSila: 0, polski: polskiZawodnika(z), wtracenia: [], zwrot: "trenerze",
  };
  { const d = OSOBOWOSC_CHARAKTERU[charakterZawodnika(z)];
    os.temperament = cl(os.temperament + d.temperament); os.ego = cl(os.ego + d.ego); os.gadatliwosc = cl(os.gadatliwosc + d.gadatliwosc); os.profesjonalizm = cl(os.profesjonalizm + d.profesjonalizm); os.humor = cl(os.humor + d.humor); }
  const obcy = !!z.kraj && z.kraj !== "Polska";
  os.rejestr = obcy ? "prosty" : rejestrZ(b.r, poz, z.wiek, os.profesjonalizm * 0.15 - 0.07);
  os.gwara = obcy ? null : (z.wychowanek || b.r() < 0.55) ? gwaraRegionu(s, k?.miasto) : null;
  os.gwaraSila = os.gwara ? cl(b.r() * 0.7 + (poz >= 6 ? 0.25 : 0) + (z.wiek >= 30 ? 0.1 : 0)) : 0;
  os.wtracenia = wtraceniaZ(b.r, os.rejestr);
  os.zwrot = obcy ? (b.r() < 0.6 ? "trener" : "coach") : ZWROTY[Math.floor(b.r() * ZWROTY.length)];
  if (os.zwrot === "coach" && !obcy && z.wiek > 25) os.zwrot = "trenerze";
  return os;
}

/** Osobowość dowolnej osoby bez statystyk piłkarskich (sztab, prezes, dziennikarz, agent, kibic, sędzia). */
export function osobowoscOsoby(s: StanGry, rola: RolaRozmowcy, dna: number, o: { wiek?: number; kraj?: string; polski?: number; poziom?: number } = {}): Osobowosc {
  const b = bazaOsobowosci(dna);
  const poz = o.poziom ?? s.kluby[s.mojKlub]?.poziom ?? 6;
  const wiek = o.wiek ?? 45;
  const obcy = !!o.kraj && o.kraj !== "Polska";
  const prof = rola === "lekarz" || rola === "analityk" ? 0.25 : rola === "prezes" ? 0.1 : rola === "kibic" ? -0.25 : 0;
  const os: Osobowosc = {
    temperament: cl(b.temperament + (rola === "kibic" ? 0.15 : rola === "lekarz" ? -0.15 : 0)),
    ambicja: b.ambicja, lojalnosc: cl(b.lojalnosc + (rola === "kierownik" ? 0.25 : 0)), ego: cl(b.ego + (rola === "prezes" || rola === "agent" ? 0.2 : 0)),
    profesjonalizm: cl(b.profesjonalizm + prof), humor: cl(b.humor + (rola === "kierownik" ? 0.15 : 0)), gadatliwosc: cl(b.gadatliwosc + (rola === "dziennikarz" || rola === "agent" ? 0.15 : 0)),
    rejestr: "standard", gwara: null, gwaraSila: 0, polski: obcy ? (o.polski ?? 30) : 100, wtracenia: [], zwrot: "trenerze",
  };
  const bonus = rola === "lekarz" || rola === "analityk" || rola === "dziennikarz" ? 0.3 : rola === "prezes" ? 0.15 : rola === "kibic" || rola === "kierownik" ? -0.2 : 0;
  os.rejestr = obcy ? "prosty" : rejestrZ(b.r, poz, wiek, bonus);
  os.gwara = obcy ? null : b.r() < (rola === "kierownik" || rola === "kibic" ? 0.85 : 0.5) ? gwaraRegionu(s) : null;
  os.gwaraSila = os.gwara ? cl(b.r() * 0.6 + (poz >= 6 ? 0.2 : 0) + (rola === "kierownik" || rola === "kibic" ? 0.2 : 0)) : 0;
  os.wtracenia = wtraceniaZ(b.r, os.rejestr);
  os.zwrot = rola === "prezes" ? (b.r() < 0.5 ? "panie trenerze" : "trenerze") : rola === "kierownik" || rola === "asystent" ? (b.r() < 0.5 ? "szefie" : "trenerze") : rola === "dziennikarz" ? "panie trenerze" : "trenerze";
  return os;
}

// ——— budowanie rozmówców ———
export function rozmowcaZawodnik(s: StanGry, z: Zawodnik): Rozmowca {
  return { klucz: "z:" + z.id, rola: "zawodnik", imie: z.imie, nazwisko: z.nazwisko, plec: "M", wiek: z.wiek, kraj: z.kraj, dna: z.dna ?? dnaOsoby("zawodnik", z.id), os: osobowoscZawodnika(s, z), z };
}
export function rozmowcaPracownik(s: StanGry, rola: RolaRozmowcy, p: Pracownik): Rozmowca {
  const dna = p.dna ?? dnaOsoby("sztab", p.id ?? `${p.imie}|${p.nazwisko}`);
  return { klucz: "p:" + (p.id ?? `${p.imie}|${p.nazwisko}`), rola, imie: p.imie, nazwisko: p.nazwisko, plec: plecZImienia(p.imie), wiek: p.wiek ?? 45, kraj: p.kraj, dna, os: osobowoscOsoby(s, rola, dna, { wiek: p.wiek, kraj: p.kraj, polski: p.polski }), p };
}

const IMIONA_M = ["Andrzej", "Krzysztof", "Tomasz", "Marek", "Grzegorz", "Piotr", "Zbigniew", "Janusz", "Ryszard", "Wiesław", "Mirosław", "Dariusz", "Jacek", "Robert", "Sławomir", "Waldemar", "Leszek", "Bogdan", "Henryk", "Stanisław", "Rafał", "Adam", "Michał", "Paweł", "Łukasz", "Bartosz", "Kamil", "Mateusz", "Szymon", "Wojciech"];
const IMIONA_K = ["Anna", "Katarzyna", "Magdalena", "Agnieszka", "Monika", "Joanna", "Ewa", "Karolina", "Justyna", "Marta", "Aleksandra", "Natalia", "Paulina", "Beata", "Dorota", "Weronika"];
const NAZW_M = ["Nowak", "Wójcik", "Kowalczyk", "Woźniak", "Mazur", "Krawczyk", "Kaczmarek", "Zając", "Król", "Wieczorek", "Jabłoński", "Wróbel", "Dudek", "Adamczyk", "Pawlak", "Sikora", "Baran", "Szczepański", "Michalski", "Grabowski", "Pietrzak", "Kubiak", "Duda", "Lis", "Mróz", "Czarnecki", "Sobczak", "Kołodziej", "Wilk", "Bielecki", "Ostrowski", "Głowacki", "Banaś", "Rogalski", "Sowa", "Kurek", "Stępień", "Domański", "Żak", "Cieślak"];
const NAZW_K = (n: string) => n.replace(/ski$/, "ska").replace(/cki$/, "cka");

/** Osoba wygenerowana z klucza (prezes, lekarz, kierownik, kibic, dziennikarz, agent) — zawsze ta sama dla klucza. */
export function osobaZKlucza(klucz: string, kobietaSzansa = 0.2): { imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number } {
  const dna = haszDna(klucz);
  const r = losDna(dna);
  const k = r() < kobietaSzansa;
  const nazw = NAZW_M[Math.floor(r() * NAZW_M.length)];
  const IM = k ? IMIONA_K : IMIONA_M;
  const imie0 = IM[Math.floor(r() * IM.length)], nazw0 = k ? NAZW_K(nazw) : nazw;
  const wiek = 28 + Math.floor(r() * 36);
  // imiennik prawdziwej osoby → inne imię/nazwisko z osobnego strumienia (ten sam klucz = zawsze ta sama osoba)
  const r2 = losDna(haszDna(klucz + "#imiennik"));
  const { imie, nazwisko } = bezImiennika(imie0, nazw0, () => IM[Math.floor(r2() * IM.length)],
    () => { const n = NAZW_M[Math.floor(r2() * NAZW_M.length)]; return k ? NAZW_K(n) : n; });
  return { imie, nazwisko, plec: k ? "K" : "M", wiek, dna };
}
// Sesja 7: szeroka pula imion i nazwisk dla osób, które muszą być unikalne w całym świecie (ludzie świata: tysiące osób
// przy wszystkich klubach). Wąska pula osobaZKlucza (~1800 par) zostaje bez zmian — z niej żyją klucze rozmów w starych zapisach.
// Imiona żeńskie: popularne imiona w Polsce (rejestr PESEL, dane.gov.pl — wykaz imion), nazwiska z list gry (także regionalne).
const IMIONA_K_SZER = [...IMIONA_K, "Małgorzata", "Barbara", "Krystyna", "Elżbieta", "Teresa", "Danuta", "Zofia", "Grażyna", "Iwona", "Renata", "Urszula", "Halina", "Jolanta", "Bożena", "Alicja", "Izabela", "Sylwia", "Patrycja", "Kinga", "Emilia", "Julia", "Zuzanna", "Dominika", "Wiktoria", "Martyna", "Ewelina", "Edyta", "Marzena", "Hanna", "Maria", "Lidia", "Wanda"];
const IMIONA_M_SZER = [...new Set([...IMIONA_M, ...IMIONA])];
export const NAZW_SZER = [...new Set([...NAZW_M, ...NAZWISKA, ...NAZWISKA_SLASKIE, ...NAZWISKA_GORALSKIE, ...NAZWISKA_KASZUBSKIE, ...NAZWISKA_PODLASKIE, ...NAZWISKA_MAZURSKIE])];
/** Imię i nazwisko z szerokiej puli (deterministycznie z klucza, płeć zadana; bez imienników prawdziwych osób). */
export function imieZSzerokiejPuli(klucz: string, plec: "M" | "K"): { imie: string; nazwisko: string } {
  const r = losDna(haszDna(`${klucz}#szer`)), k = plec === "K", IM = k ? IMIONA_K_SZER : IMIONA_M_SZER;
  const n = () => { const x = NAZW_SZER[Math.floor(r() * NAZW_SZER.length)]; return k ? NAZW_K(x) : x; };
  return bezImiennika(IM[Math.floor(r() * IM.length)], n(), () => IM[Math.floor(r() * IM.length)], n);
}
/**
 * Sesja 7 (2.1.22): prawdziwy prezes klubu (data/prezesiKlubow — potwierdzony na pobranej stronie klubu) — tylko w grach z
 * znacznikiem s.prezesiRealni (nowe gry). Zmienia wyłącznie imię, nazwisko i płeć (gdy źródło ją podaje); DNA, wiek i charakter
 * zostają z klucza „prezes:<klubId>” — decyzje zarządu i zwolnienia liczone z DNA bez zmian. Drużyny rezerw (rezerwyKlubu): pominięte
 * (ta sama osoba co w pierwszej drużynie — jedna osoba nie może mieć dwóch tożsamości w rejestrze świata).
 */
export function prezesRealny(s: StanGry | undefined, klubId: string): { imie: string; nazwisko: string; plec?: "M" | "K" } | null {
  if (!s?.prezesiRealni) return null;
  const k = s.kluby?.[klubId]; const p = k ? PREZESI_KLUBOW[k.nazwa] : undefined;
  return p && !p.rezerwyKlubu ? p : null;
}
/** Prezes klubu: osoba z klucza „prezes:<klubId>”, w nowych grach z prawdziwym imieniem i nazwiskiem (prezesRealny). */
export function prezesZKlucza(s: StanGry | undefined, klubId: string): ReturnType<typeof osobaZKlucza> & { realny?: true } {
  const o = osobaZKlucza(`prezes:${klubId}`, 0.12), r = prezesRealny(s, klubId);
  return r ? { ...o, imie: r.imie, nazwisko: r.nazwisko, plec: r.plec ?? o.plec, realny: true } : o;
}
/** Imiona prawdziwych prezesów tego świata (zarezerwowane: osoby generowane ich nie dostają). */
export function imionaPrezesowRealnych(s: StanGry): Set<string> {
  const w = new Set<string>(); if (!s.prezesiRealni) return w;
  for (const id in s.kluby) { const r = prezesRealny(s, id); if (r) w.add(`${r.imie} ${r.nazwisko}`); }
  return w;
}
export function rozmowcaWirtualny(s: StanGry, rola: RolaRozmowcy, klucz: string, opis?: string, kobietaSzansa = 0.2): Rozmowca {
  const o = rola === "prezes" && !!s?.kluby?.[klucz] ? prezesZKlucza(s, klucz) : osobaZKlucza(`${rola}:${klucz}`, kobietaSzansa);
  if (rola === "prezes") o.wiek = Math.max(o.wiek, 42);
  return { klucz: `${rola}:${klucz}`, rola, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna, os: osobowoscOsoby(s, rola, o.dna, { wiek: o.wiek }), opis };
}

/** Prezes klubu gracza (stała osoba dla klubu). */
export const rozmowcaPrezes = (s: StanGry): Rozmowca => {
  const opis = s.kluby[s.mojKlub]?.poziom >= 6 ? "prezes stowarzyszenia" : "prezes zarządu";
  // łatka 1.6.7: prezes to trwała osoba świata (engine/ludzieSwiata) — starzeje się, po odejściu przychodzi następca
  const p = osobaSwiata(s, s.mojKlub, "prezes");
  if (p) return { klucz: p.klucz, rola: "prezes", imie: p.imie, nazwisko: p.nazwisko, plec: p.plec, wiek: p.wiek, dna: p.dna, os: osobowoscOsoby(s, "prezes", p.dna, { wiek: p.wiek }), opis };
  return rozmowcaWirtualny(s, "prezes", s.mojKlub, opis, 0.12);
};
/** Lekarz klubowy (na niższych szczeblach — „pani doktor z przychodni”, która pomaga klubowi). */
export const rozmowcaLekarz = (s: StanGry) => rozmowcaWirtualny(s, "lekarz", s.mojKlub, "lekarz klubowy", 0.45);
/** Kierownik drużyny (sprzęt, autokar, papiery). */
export const rozmowcaKierownik = (s: StanGry) => rozmowcaWirtualny(s, "kierownik", s.mojKlub, "kierownik drużyny", 0.1);
/** Agent zawodnika (z danych zawodnika albo wygenerowany). */
export function rozmowcaAgent(s: StanGry, z: Zawodnik): Rozmowca {
  if (z.agent) {
    const [imie, ...n] = z.agent.split(" ");
    const dna = haszDna("agent:" + z.agent), wiek = 30 + (dna % 35); // wiek z DNA agenta (wcześniej każdy agent miał 40 lat)
    return { klucz: "agent:" + z.agent, rola: "agent", imie, nazwisko: n.join(" ") || imie, plec: plecZImienia(imie), wiek, dna, os: osobowoscOsoby(s, "agent", dna, { wiek }), opis: `agent: ${z.imie} ${z.nazwisko}` };
  }
  return rozmowcaWirtualny(s, "agent", z.id, `agent: ${z.imie} ${z.nazwisko}`, 0.15);
}
