// GENERATOR SIATEK BRAMKOWYCH (czysta logika, bez three.js) — wzór oczek, kolor, grubość linki i sposób napięcia siatki
// na stadionie klubu. Deterministycznie z DNA obiektu (nazwa klubu) i szczebla; klub gracza może wybrać własny komplet
// (ekran Murawa → Koszenie → „Siatki bramkowe”), wtedy wybór ma pierwszeństwo.
// Realia (przepisy gry IFAB, Reguła 1 „Pole gry”, pkt 9–14; Podręcznik licencyjny PZPN; UEFA Stadium Infrastructure Regulations):
//   • siatka może być przymocowana do bramki i podłoża za bramką, ale nie może przeszkadzać bramkarzowi (Reguła 1.9),
//   • na bramkach, siatkach i w obszarze ograniczonym siatką nie wolno umieszczać reklam ani logo — także klubu (1.13–1.14),
//     więc kolor siatki w barwach klubu jest dozwolony, herb na siatce już nie,
//   • reklamy stojące co najmniej tak daleko od linii bramkowej, jak głęboka jest siatka, i ≥ 1 m od siatki (1.13),
//   • stadiony z licencją (Ekstraklasa, UEFA) muszą mieć zapasowe bramki z siatkami na wypadek złamania (UEFA SIR art. 8),
//   • w niższych ligach siatki z cienkiej żyłki, wiązane do haków w słupkach, często napięte na szpilkach wbitych w trawę.
// Źródła: theifab.com/laws/latest/the-field-of-play (Law 1), Podręcznik Licencyjny PZPN dla klubów Ekstraklasy 2025/26,
// UEFA Stadium Infrastructure Regulations 2018 (art. 8 „spare goals”).

/** Wzór oczek. */
export type WzorOczek = "kwadrat" | "romb" | "heks" | "gruba";
/** Kolor siatki. */
export type KolorSiatki = "biala" | "barwy" | "dwukolorowa" | "czerwonoBiala" | "czarna" | "szara";
/** Sposób napięcia (kształt siatki za bramką). */
export type NapiecieSiatki = "box" | "trapez" | "chmurka" | "szpilki";

export interface SiatkaSpec {
  wzor: WzorOczek; kolor: KolorSiatki;
  /** kolory RGB „r,g,b” — główny i (pasy) drugi */ rgb: string; rgb2?: string;
  /** grubość linki w mm (2–6) */ lina: number;
  /** oczko w cm (10–14; gruba: 12–15) */ oczko: number;
  napiecie: NapiecieSiatki;
  /** głębokość u góry i u dołu (m) — box 2/2, trapez 0,8/2, chmurka 1,2/2,4 (worek), szpilki 0,5/1,6 */ glebGora: number; glebDol: number;
  /** wysięgniki z tyłu (rury), na których wisi siatka */ wysiegniki: "brak" | "rury" | "stelaz";
  /** zapasowa bramka z siatką na obiekcie (wymóg UEFA / licencji) */ zapasowa: boolean;
  /** siatka sprana/szara po sezonach — tylko kosmetyka 3D */ sprana: number;
  zrodlo: "wybor" | "dna";
}

export interface WyborSiatki { wzor: WzorOczek; kolor: KolorSiatki; napiecie: NapiecieSiatki; lina?: number; kupiono?: { sezon: number; koszt: number } }

export const NAZWA_WZORU: Record<WzorOczek, string> = { kwadrat: "kwadratowe oczka", romb: "rombowe oczka", heks: "heksagonalna (plaster miodu)", gruba: "gruba linka, duże oczka" };
export const NAZWA_KOLORU: Record<KolorSiatki, string> = { biala: "biała", barwy: "w barwach klubu", dwukolorowa: "dwukolorowa w barwach klubu", czerwonoBiala: "biało-czerwona", czarna: "czarna", szara: "szara (sprana)" };
export const NAZWA_NAPIECIA: Record<NapiecieSiatki, string> = { box: "box (prostopadłościan na stelażu)", trapez: "trapez (pochyła, na tylnych wysięgnikach)", chmurka: "„chmurka” (luźny worek z tyłu)", szpilki: "na szpilkach w trawie" };
export const OPIS_NAPIECIA: Record<NapiecieSiatki, string> = {
  box: "Siatka rozpięta na stalowym stelażu 2 m za linią — piłka zostaje w środku, siatka prawie się nie rusza. Typowa w Ekstraklasie i pucharach.",
  trapez: "Klasyka polskich boisk: u góry płytko, przy ziemi 2 m, z tyłu dwa wygięte wysięgniki. Siatka faluje po strzale.",
  chmurka: "Luźny, głęboki worek — po golu siatka „wybucha” i długo się kołysze. Ulubiona przez fotografów.",
  szpilki: "Bez stelaża: siatka zawiązana na hakach słupków i przybita szpilkami do trawy. Tak wygląda większość boisk w klasach A–C.",
};

const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
export const losSiatki = (ziarno: string) => { let h = fnv(ziarno) || 1; return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };

const GLEB: Record<NapiecieSiatki, [number, number]> = { box: [2, 2], trapez: [0.8, 2], chmurka: [1.2, 2.4], szpilki: [0.5, 1.6] };

/** hex „#rrggbb” → „r,g,b” */
export const rgbZHex = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()); if (!m) return "255,255,255"; const v = parseInt(m[1], 16); return `${(v >> 16) & 255},${(v >> 8) & 255},${v & 255}`; };
const jasnosc = (rgb: string) => { const [r, g, b] = rgb.split(",").map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };

/** Co wolno zamówić na danym szczeblu (sprzęt i stelaże kosztują, w klasie B nikt nie stawia boxu). */
export function dostepneSiatki(poziom: number): { wzory: WzorOczek[]; kolory: KolorSiatki[]; napiecia: NapiecieSiatki[] } {
  const wzory: WzorOczek[] = poziom <= 4 ? ["kwadrat", "heks", "romb", "gruba"] : poziom <= 6 ? ["kwadrat", "romb", "heks"] : ["kwadrat", "romb"];
  const kolory: KolorSiatki[] = poziom <= 6 ? ["biala", "barwy", "dwukolorowa", "czerwonoBiala", "czarna"] : ["biala", "barwy", "czerwonoBiala"];
  const napiecia: NapiecieSiatki[] = poziom <= 3 ? ["box", "trapez", "chmurka"] : poziom <= 6 ? ["trapez", "box", "chmurka", "szpilki"] : ["szpilki", "trapez"];
  return { wzory, kolory, napiecia };
}

/** Koszt kompletu (2 siatki + stelaże, jeśli potrzebne) w zł — orientacyjne ceny polskich hurtowni sprzętu sportowego. */
export function kosztSiatki(w: Pick<WyborSiatki, "wzor" | "kolor" | "napiecie" | "lina">, poziom: number): number {
  const lina = w.lina ?? 4;
  const baza = (w.wzor === "heks" ? 1400 : w.wzor === "gruba" ? 1200 : 700) * (lina / 4);
  const kolor = w.kolor === "biala" ? 1 : w.kolor === "szara" ? 0.9 : 1.25;
  const stelaz = w.napiecie === "box" ? 7800 : w.napiecie === "chmurka" ? 2600 : w.napiecie === "trapez" ? 1900 : 0;
  const zapas = poziom <= 2 ? 2 : 1; // Ekstraklasa i I liga: komplet zapasowy (wymóg licencji/UEFA)
  return Math.round(((baza * kolor * 2 + stelaz) * zapas) / 50) * 50;
}

function rgbKoloru(k: KolorSiatki, barwy: [string, string]): [string, string | undefined] {
  const k1 = rgbZHex(barwy[0]), k2 = rgbZHex(barwy[1]);
  switch (k) {
    case "biala": return ["250,250,248", undefined];
    case "szara": return ["188,190,186", undefined];
    case "czarna": return ["28,30,32", undefined];
    case "czerwonoBiala": return ["250,250,248", "214,30,45"];
    case "barwy": return [jasnosc(k1) > 0.9 ? k2 : k1, undefined]; // biała „w barwach” = drugi kolor
    case "dwukolorowa": return [k1, k2];
  }
}

/** Siatka na stadionie klubu: wybór gracza (jeśli jest) albo z DNA obiektu i szczebla. */
export function siatkaKlubu(klub: { nazwa: string; poziom: number }, barwy: [string, string], wybor?: WyborSiatki | null): SiatkaSpec {
  const p = klub.poziom, r = losSiatki("siatka-gen:" + klub.nazwa);
  let wzor: WzorOczek, kolor: KolorSiatki, napiecie: NapiecieSiatki, lina: number;
  if (wybor) { ({ wzor, kolor, napiecie } = wybor); lina = wybor.lina ?? (p <= 2 ? 5 : p <= 5 ? 4 : 3); }
  else {
    const a = r(), b = r(), c = r();
    if (p <= 2) { // Ekstraklasa / I liga: heks albo kwadrat z grubej linki, box lub trapez, często w barwach klubu
      wzor = a < 0.5 ? "heks" : a < 0.82 ? "kwadrat" : a < 0.92 ? "gruba" : "romb";
      kolor = b < 0.55 ? "biala" : b < 0.8 ? "barwy" : b < 0.93 ? "dwukolorowa" : "czarna";
      napiecie = c < 0.5 ? "box" : c < 0.85 ? "trapez" : "chmurka"; lina = wzor === "gruba" ? 6 : 5;
    } else if (p <= 4) {
      wzor = a < 0.55 ? "kwadrat" : a < 0.75 ? "heks" : a < 0.9 ? "romb" : "gruba";
      kolor = b < 0.7 ? "biala" : b < 0.85 ? "barwy" : b < 0.95 ? "czerwonoBiala" : "dwukolorowa";
      napiecie = c < 0.65 ? "trapez" : c < 0.85 ? "box" : "chmurka"; lina = 4;
    } else if (p <= 6) {
      wzor = a < 0.7 ? "kwadrat" : a < 0.92 ? "romb" : "heks";
      kolor = b < 0.78 ? "biala" : b < 0.9 ? "barwy" : "czerwonoBiala";
      napiecie = c < 0.55 ? "trapez" : c < 0.85 ? "szpilki" : "chmurka"; lina = 3;
    } else { // klasy A–C: biała (często sprana, szara) siatka z żyłki, na szpilkach
      wzor = a < 0.75 ? "kwadrat" : "romb";
      kolor = b < 0.6 ? "biala" : b < 0.85 ? "szara" : b < 0.95 ? "barwy" : "czerwonoBiala";
      napiecie = c < 0.75 ? "szpilki" : "trapez"; lina = 2.5;
    }
  }
  const [rgb, rgb2] = rgbKoloru(kolor, barwy);
  const [glebGora, glebDol] = GLEB[napiecie];
  return {
    wzor, kolor, rgb, rgb2, lina, oczko: wzor === "gruba" ? 14 : wzor === "heks" ? 12 : 10, napiecie, glebGora, glebDol,
    wysiegniki: napiecie === "box" ? "stelaz" : napiecie === "szpilki" ? "brak" : "rury",
    zapasowa: p <= 2, sprana: wybor ? 0 : p >= 7 ? 0.35 + r() * 0.4 : p >= 5 ? r() * 0.3 : 0, zrodlo: wybor ? "wybor" : "dna",
  };
}

/** Uwagi przepisowe do wybranego kompletu (pokazywane graczowi). */
export function uwagiSiatki(sp: SiatkaSpec, poziom: number): string[] {
  const u: string[] = [];
  if (sp.wzor === "gruba" && poziom >= 5) u.push("Gruba linka na małym boisku: dzieci z akademii będą się w niej plątać przy zbieraniu piłek.");
  if (sp.napiecie === "box") u.push("Stelaż boxu stoi 2 m za linią bramkową — bandy i maty reklamowe muszą stać dalej niż siatka i co najmniej 1 m od niej.");
  if (sp.napiecie === "chmurka") u.push("Luźna siatka wygląda świetnie po golu, ale po deszczu nasiąka i ciąży — greenkeeper podciąga ją przed meczem.");
  if (sp.napiecie === "szpilki") u.push("Siatka przybita szpilkami: przed meczem sędzia sprawdza, czy nie ma dziur, przez które piłka wyleci „bokiem”.");
  if (sp.kolor !== "biala" && sp.kolor !== "szara") u.push("Kolor siatki może być dowolny, ale na siatce nie wolno umieścić herbu ani reklamy — przepisy gry tego zabraniają.");
  if (poziom <= 2) u.push("Licencja: na obiekcie musi być zapasowa bramka z siatką — gotowa do wymiany w kilka minut.");
  return u;
}
