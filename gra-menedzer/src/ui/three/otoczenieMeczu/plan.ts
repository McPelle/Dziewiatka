// OTOCZENIE MECZU 3D — plan osób i zachowań wokół boiska wg SZCZEBLA (czysty moduł, bez three.js, deterministyczny z ziarna).
// Jedno źródło liczb dla Mecz3D: służby porządkowe (stewardzi / porządkowi), policja, fotoreporterzy, podający piłki (chłopcy,
// system wielu piłek, działacz), rozgrzewka rezerwowych, tablica zmian, ławka i reguły trybun (fala, latarki, wychodzenie, barierka).
// Dane wejściowe z istniejących generatorów: oprawa szczebla (engine/realizmMeczu.oprawaSzczebla: podający, fotoreporterzy,
// trybuny, tablica zmian), plan zabezpieczenia (engine/bezpieczenstwo.planZabezpieczenia: impreza masowa, ochrona, policja).
//
// Realia (tylko w komentarzu — w grze bez źródeł):
//  • impreza masowa = stadion ≥ 1000 miejsc (ustawa o bezpieczeństwie imprez masowych) → licencjonowane służby porządkowe
//    i informacyjne w kamizelkach z napisem, ustawione PRZODEM do widzów; poniżej — porządkowi wyznaczeni przez gospodarza
//    (często działacze i wolontariusze w pomarańczowych kamizelkach), plus „gospodarz zawodów”;
//  • policja w obiekcie i przy sektorze gości tylko na meczach o podwyższonym ryzyku / z kibicami gości; w klasie B — brak;
//  • Ekstraklasa: system wielu piłek (podający przy liniach i za bramkami, stojaki z zapasowymi piłkami), fotoreporterzy
//    w kamizelkach za liniami końcowymi, rozgrzewka rezerwowych w wyznaczonej strefie za linią (z trenerem przygotowania);
//  • klasa B: kilkudziesięciu kibiców przy barierce, rezerwowi w kurtkach na ławce, piłki zza ogrodzenia przynosi działacz
//    albo rezerwowy, zmiany sygnalizuje sędzia (bez tablicy), czasem kierownik z ręczną tabliczką od okręgówki w górę.
import type { Szczebel } from "../../../engine/obsadaSedziowska";
import type { OprawaSzczebla } from "../../../engine/realizmMeczu/typy";
import type { Zabezpieczenie } from "../../../engine/bezpieczenstwo";

export interface WejscieOtoczenia {
  szczebel: Szczebel;
  op?: Pick<OprawaSzczebla, "podajacy" | "fotoreporterzy" | "trybuny" | "tablicaZmian" | "techniczny" | "grafika">;
  widzowie: number; pojemnosc: number;
  plan?: Pick<Zabezpieczenie, "masowa" | "ochroniarze" | "policja" | "radiowozy" | "firma" | "podwyzszoneRyzyko">;
  derby?: boolean; puchar?: boolean; sektorGosci?: number; lekka?: boolean; wieczor?: boolean;
  /** klucz meczu (np. „domId-goscId”) — ziarno drobnych wariantów */
  klucz: string;
}

export type RodzajSluzb = "steward" | "ochrona" | "porzadkowy";
export type KtoPodaje = "chlopcy" | "juniorzy" | "dzialacz" | "brak";
export type MiejsceRozgrzewki = "zaBramka" | "przyLinii" | "przyLawce";

export interface PlanOtoczenia {
  szczebel: Szczebel;
  /** grupa szczebla: centralna (ESA–II liga), regionalna (III–okręgówka), amatorska (A–C) */
  grupa: "centralna" | "regionalna" | "amatorska";
  sluzby: { ile: number; rodzaj: RodzajSluzb; napis: string; napisKolor: string; kolory: [string, string]; /** pary rozmawiające przy płocie */ pary: boolean; /** gospodarz zawodów (osoba w garniturze / kurtce z identyfikatorem) */ gospodarz: boolean };
  policja: { ile: number; tarcze: boolean; radiowozy: number };
  /** 2.1.12: zabezpieczenie medyczne imprezy masowej — ratownicy w czerwonych kurtkach z napisem przy narożnikach boiska */
  ratownicy: number;
  /** 2.1.18: strażacy PSP przy narożniku (impreza masowa: sprzęt gaśniczy — art. 6 ust. 1 pkt 7 UBIM; siły wg opinii komendanta PSP — art. 25) */
  strazacy: number;
  /** 2.1.18: policja konna (tylko impreza podwyższonego ryzyka z policją w planie — siły wg opinii komendanta Policji, art. 25 i 28 UBIM) */
  konni: number;
  foto: { naBramke: number; amator: boolean; napis: string };
  podajacy: { ile: number; kto: KtoPodaje; /** stojaki z zapasowymi piłkami (system wielu piłek) */ stojaki: number; skala: number };
  rozgrzewka: { ile: number; odMin: number; miejsce: MiejsceRozgrzewki; /** trener przygotowania prowadzi rozgrzewkę */ trener: boolean };
  tablicaZmian: "elektroniczna" | "reczna" | "brak";
  lawka: { /** rezerwowi we własnych kurtkach (bez klubowych parek) */ kurtkiWlasne: boolean; /** próg temperatury (°C), poniżej którego siedzą w kurtkach */ progKurtki: number };
  trybuny: {
    fala: { mozliwa: boolean; /** szansa startu fali na sekundę spokojnej gry przy prowadzeniu gospodarzy ≥ 2 */ szansa: number };
    latarki: { mozliwe: boolean };
    /** wychodzenie przy wysokiej porażce gospodarzy: od straty, od minuty, maks. ułamek widzów, który wyjdzie przed końcem */
    wychodzenie: { odStraty: number; odMin: number; maks: number };
    /** kibice stojący przy barierce (boiska bez trybun) */
    barierka: number;
    /** głośność reakcji (0..1) — garstka przy barierce reaguje słabiej niż pełny stadion */
    sila: number;
  };
}

const CENTR: Szczebel[] = ["ekstraklasa", "1liga", "2liga"];
const AMAT: Szczebel[] = ["A", "B", "C"];
const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Plan otoczenia meczu (deterministyczny: ten sam mecz i warunki — ten sam plan). */
export function planOtoczeniaMeczu(w: WejscieOtoczenia): PlanOtoczenia {
  const sz = w.szczebel, h = h32("otoczenie:" + w.klucz), widz = Math.max(0, w.widzowie);
  const grupa: PlanOtoczenia["grupa"] = CENTR.includes(sz) ? "centralna" : AMAT.includes(sz) ? "amatorska" : "regionalna";
  const masowa = w.plan?.masowa ?? (w.pojemnosc >= 1000 && widz > 0);
  const lekka = !!w.lekka;

  // ——— służby porządkowe: liczba widoczna przy boisku (reszta w sektorach, przy bramach) ———
  let ileS = 0;
  if (widz > 0) {
    if (masowa) ileS = clamp(Math.round(Math.sqrt(w.plan?.ochroniarze ?? widz / 30) * 2.6), grupa === "centralna" ? 14 : 6, lekka ? 12 : grupa === "centralna" ? 30 : 16);
    else ileS = clamp(1 + Math.round(widz / 120), 2, grupa === "amatorska" ? 3 : 5);
  }
  const rodzaj: RodzajSluzb = masowa ? (grupa === "centralna" || w.plan?.firma === "standard" || w.plan?.firma === "premium" ? "steward" : "ochrona") : "porzadkowy";
  const sluzby: PlanOtoczenia["sluzby"] = {
    ile: ileS & ~1 || ileS, rodzaj,
    napis: rodzaj === "steward" ? "STEWARD" : rodzaj === "ochrona" ? "OCHRONA" : "PORZĄDKOWY",
    napisKolor: "#111111",
    kolory: rodzaj === "porzadkowy" ? ["#ff7a00", "#ff8f1f"] : rodzaj === "ochrona" ? ["#ffd400", "#ff8a00"] : ["#e8ff1a", "#ff8a00"],
    pary: ileS >= 4, gospodarz: widz > 0,
  };
  // ——— policja: tylko przy imprezie masowej z kibicami gości / ryzykiem; amatorzy — co najwyżej patrol przy derbach ———
  let ileP = 0;
  if (widz > 0) {
    if (grupa === "amatorska") ileP = w.derby && widz >= 150 ? 2 : 0;
    else ileP = clamp(Math.round((w.plan?.policja ?? (w.derby ? 60 : widz > 1500 && (w.sektorGosci ?? 0) > 0 ? 8 : 0)) / 5), 0, lekka ? 8 : 18);
  }
  const policja = { ile: ileP, tarcze: !!w.derby && grupa !== "amatorska", radiowozy: ileP ? clamp(Math.round(ileP / 4), 1, 4) : 0 };
  const ratownicy = widz > 0 && masowa ? (lekka ? 2 : grupa === "centralna" ? 4 : 2) : 0;
  // 2.1.18: straż pożarna i policja konna — wyłącznie tam, gdzie wynikają z ustawy (impreza masowa / podwyższone ryzyko); poza tym brak
  const ryzykoP = !!w.plan?.podwyzszoneRyzyko || !!w.derby;
  const strazacy = widz > 0 && masowa ? (ryzykoP && !lekka ? 4 : 2) : 0;
  const konni = widz > 0 && grupa !== "amatorska" && ileP > 0 && ryzykoP ? (lekka ? 2 : 4) : 0;

  // ——— fotoreporterzy (łącznie za obiema bramkami z oprawy szczebla) ———
  const nFoto = widz <= 0 ? 0 : w.op ? w.op.fotoreporterzy : grupa === "centralna" ? 8 : grupa === "regionalna" ? 2 : h % 3 === 0 ? 1 : 0;
  const naBramke = clamp(Math.ceil(nFoto / 2), 0, lekka ? 2 : 4);
  const foto = { naBramke, amator: grupa === "amatorska" || (nFoto <= 1 && grupa !== "centralna"), napis: grupa === "amatorska" ? "" : "MEDIA" };

  // ——— podający piłki ———
  const nPod = w.op ? w.op.podajacy : grupa === "centralna" ? 8 : grupa === "regionalna" ? 2 : 0;
  const podajacy: PlanOtoczenia["podajacy"] = widz <= 0 && grupa !== "amatorska" ? { ile: 0, kto: "brak", stojaki: 0, skala: 0.78 }
    : nPod >= 4 ? { ile: Math.min(lekka ? 4 : 6, nPod), kto: "chlopcy", stojaki: nPod >= 8 ? (lekka ? 4 : 8) : 0, skala: 0.78 }
    : nPod > 0 ? { ile: nPod, kto: "juniorzy", stojaki: 0, skala: 0.88 }
    : { ile: 1 + (h % 2), kto: "dzialacz", stojaki: 0, skala: 1 };

  // ——— rozgrzewka rezerwowych ———
  const rozgrzewka: PlanOtoczenia["rozgrzewka"] = grupa === "centralna"
    ? { ile: sz === "ekstraklasa" ? 3 : 2, odMin: 46 + (h % 6), miejsce: sz === "ekstraklasa" ? "zaBramka" : "przyLinii", trener: true }
    : grupa === "regionalna" ? { ile: 2, odMin: 52 + (h % 8), miejsce: "przyLinii", trener: sz === "3liga" }
    : { ile: 1, odMin: 58 + (h % 10), miejsce: "przyLawce", trener: false };

  const tablicaZmian = w.op?.tablicaZmian ?? (w.op?.techniczny ? "elektroniczna" : grupa === "amatorska" ? "brak" : "reczna");
  const lawka = { kurtkiWlasne: false /* 2.11.1: zasada 1:1 — zawsze odzież klubowa */, progKurtki: grupa === "amatorska" ? 16 : grupa === "regionalna" ? 12 : 10 };

  // ——— trybuny ———
  const rodzajT = w.op?.trybuny.rodzaj ?? (w.pojemnosc >= 8000 ? "stadion" : w.pojemnosc >= 1000 ? "trybuna_glowna" : w.pojemnosc >= 200 ? "lawki" : "brak");
  const fala = { mozliwa: widz >= 4000 && (rodzajT === "stadion" || (rodzajT === "trybuna_glowna" && widz >= 6000)), szansa: widz >= 15000 ? 0.004 : 0.002 };
  const latarki = { mozliwe: !!w.wieczor && widz >= 3000 && grupa !== "amatorska" && (rodzajT === "stadion" || rodzajT === "trybuna_glowna") };
  const wychodzenie = grupa === "centralna" ? { odStraty: 3, odMin: 68, maks: 0.5 } : grupa === "regionalna" ? { odStraty: 3, odMin: 72, maks: 0.35 } : { odStraty: 4, odMin: 75, maks: 0.2 };
  const barierka = widz <= 0 ? 0 : rodzajT === "brak" || rodzajT === "lawki" ? clamp(Math.round(widz * (rodzajT === "brak" ? 0.8 : 0.35)), 6, 60) : 0;
  const sila = clamp(0.25 + Math.log10(Math.max(10, widz)) / 5, 0.35, 1);

  return { szczebel: sz, grupa, sluzby, policja, ratownicy, strazacy, konni, foto, podajacy, rozgrzewka, tablicaZmian, lawka, trybuny: { fala, latarki, wychodzenie, barierka, sila } };
}

/** Miejsce podającego piłki nr i (boisko dl × szer, środek w 0,0; x wzdłuż). Zwraca [x, z, ry]. */
export function miejscePodajacego(p: PlanOtoczenia, i: number, dl: number, szer: number): [number, number, number] {
  let x: number, z: number;
  if (p.podajacy.kto === "dzialacz") { // działacz za bramką gospodarzy / przy ogrodzeniu za drugą bramką
    x = (i % 2 ? 1 : -1) * (dl / 2 + 4.2); z = (i % 2 ? 6 : -5);
  } else if (i < 4) { x = (i % 2 ? 1 : -1) * (dl / 2 + 3.2); z = (i < 2 ? -1 : 1) * (szer / 2 - 6); }
  else { x = (i % 2 ? 1 : -1) * 26; z = -szer / 2 - 2.6; }
  return [x, z, Math.atan2(-x, -z)];
}

/** Cel truchtu rozgrzewającego się nr j (0..) drużyny sd w czasie t. Zwraca [x, z]. */
export function celRozgrzewki(p: PlanOtoczenia, sd: "dom" | "gosc", j: number, t: number, dl: number, szer: number): [number, number] {
  const sx = sd === "dom" ? -1 : 1;
  if (p.rozgrzewka.miejsce === "zaBramka") { // strefa za linią końcową, z boku bramki (od strony ławki) — trucht w poprzek
    return [sx * (dl / 2 + 3.4 + (j % 2) * 0.9), szer / 2 - 8 - (Math.sin(t * 0.25 + j * 1.3) * 0.5 + 0.5) * 12];
  }
  if (p.rozgrzewka.miejsce === "przyLawce") return [sx * (dl / 2 - 22 + Math.sin(t * 0.18 + j) * 4), szer / 2 + 2.4];
  return [sx * (dl / 2 - 9 + Math.sin(t * 0.22 + j * 1.3) * 6), szer / 2 + 2.3 + (j % 2) * 0.8];
}
