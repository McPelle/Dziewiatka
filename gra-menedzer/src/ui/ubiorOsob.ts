// UBIÓR KAŻDEJ OSOBY SPOZA DRUŻYN (łatka 2.1.12) — jedno źródło dla wszystkich postaci, które nie są zawodnikiem, sędzią ani
// sztabem klubu: służby (steward, ochrona, porządkowy, gospodarz zawodów, policja, ratownik), media (fotoreporter, dziennikarz,
// prowadzący, rzecznik), ludzie przy boisku (podający piłki, działacz, greenkeeper, robotnik), oficjele i goście (prezes, VIP,
// dyrektor rozgrywek, ambasador), kibice z bliska (gniazdowy, ultras-pirotechnik, kibic na murawie) oraz rodzina, agent i skaut.
//
// Zasada gracza „nikt nie może mieć mniej”: każda osoba dostaje KOMPLET od stóp do głów (buty, skarpety, spodnie, góra, wierzchnia
// warstwa wg pogody, nakrycie głowy w mróz / wg roli), kolory i napis zgodne z rolą (kamizelka z napisem, mundur policji), te same
// reguły w każdej rozgrywce (UEFA, kadra, Ekstraklasa … klasa C, juniorzy) i w każdym widoku (mecz, konferencja, losowanie,
// ceremonie, budowa, menu). Różnorodność z identyfikatora osoby (nie ma dwóch takich samych dziennikarzy obok siebie), pogoda jak
// u zawodników i sztabu: ≤ 14°C długi rękaw, ≤ 7°C albo opad — kurtka (kamizelka służb na kurtce), ≤ 2°C albo śnieg — czapka.
// Moduł czysty (bez three.js i react-native) — działa w testerze CLI (scripts/osoby-stadion/tester.ts). Model 3D: three/osoby3d.ts.
import type { RolaOsoby } from "../engine/dna";
import type { RolaRozmowcy } from "../engine/generatorRozmow/typy"; // 2.1.13: każda rola rozmówcy ma swój portret (typ wymusza komplet)

export type RolaOsobyTla =
  | "steward" | "ochrona" | "porzadkowy" | "gospodarz" | "policjant" | "ratownik"
  | "fotoreporter" | "dziennikarz" | "prowadzacy" | "rzecznik"
  | "podajacy" | "dzialacz" | "greenkeeper" | "robotnik"
  | "prezes" | "vip" | "dyrektor" | "ambasador"
  | "kibic" | "gniazdowy" | "pirotechnik"
  | "rodzina" | "agent" | "skaut"
  /** sesja 7 (26.12): operator kamery TV przy boisku (stoi za kamerą na statywie — sprzetRealizacji3d) */
  | "operator"
  /** 2.1.24: dziecko z eskorty przedmeczowej (akademia gospodarzy) — wariant dziecka postaci (osoby3d.postacZUbioru) */
  | "eskorta";

/** Wszystkie role (tester przechodzi 100%). */
export const ROLE_OSOB: RolaOsobyTla[] = ["steward", "ochrona", "porzadkowy", "gospodarz", "policjant", "ratownik", "fotoreporter", "dziennikarz", "prowadzacy", "rzecznik",
  "podajacy", "dzialacz", "greenkeeper", "robotnik", "prezes", "vip", "dyrektor", "ambasador", "kibic", "gniazdowy", "pirotechnik", "rodzina", "agent", "skaut", "eskorta", "operator"];

/** 2.1.24: proporcje dziecka 8–10 lat względem dorosłego modelu — ciało ×0,7, głowa ×0,86 (ok. 1,3 m; głowa dziecka względnie większa). */
export const SKALA_DZIECKA = { cialo: 0.7, glowa: 0.86 } as const;
/** Chłód dla kurtki i czapki eskorty — ta sama reguła co bluzy przedmeczowe (≤ 10 °C albo opad). */
export const ZIMNO_ESKORTY = 10;

/** Rozgrywki / środowisko: te same reguły wszędzie (różnią się tylko napisy akredytacji i liczba osób — plan otoczenia). */
export type GrupaRozgrywek = "uefa" | "kadra" | "centralna" | "regionalna" | "amatorska" | "junior";
export const GRUPY_ROZGRYWEK: GrupaRozgrywek[] = ["uefa", "kadra", "centralna", "regionalna", "amatorska", "junior"];

export interface WarunkiOsoby {
  /** temperatura odczuwalna °C (wnętrza: 21) */ temp?: number;
  opad?: "deszcz" | "snieg" | null;
  /** wewnątrz budynku (konferencja, losowanie, gala) — bez kurtek i czapek */ wnetrze?: boolean;
  grupa?: GrupaRozgrywek;
  /** barwy klubu, z którym osoba jest związana (kibic, podający, rzecznik) */ barwy?: [string, string];
  /** kolor kamizelki z planu otoczenia (stewardzi naprzemiennie dwa odcienie) */ kamizelka?: string;
  /** policjant w sekcji konnej — kask bez tarczy */ konny?: boolean;
  /** policja: oddział z tarczami (derby, podwyższone ryzyko) — kask zamiast czapki */ tarcze?: boolean;
  /** fotoreporter amator (telefon, bez kamizelki MEDIA) */ amator?: boolean;
  /** EM1: gość honorowy — krój z szafy `STROJE_VIP` (numer), każdy w rzędzie inny */ strojVip?: number;
  /** 2.1.26 [stroje] (G10): producent strojów klubu, w którego odzieży osoba chodzi (podający — komplet treningowy, eskorta — akademia) */ marka?: string;
}

export type NakrycieGlowy = "zimowa" | "z daszkiem" | "kask" | "czapkaPolicyjna" | "kominiarka" | "kaskBudowlany" | null;
export type WarstwaUbioru = "buty" | "skarpety" | "spodnie" | "gora" | "wierzchnia" | "kamizelka" | "nakrycie" | "szalik";

/** EM1: ubrania gości honorowych (business casual: źródła w three/suknia3d.ts). `gora`, `koszula`, `krawat`, `spodnie`; `dol` — suknia albo dół płaszcza */
export interface StrojVip { gora: "marynarka" | "koszula" | "sweter"; c1: string; koszula: string; krawat?: string; spodnie: string; dol?: "suknia" | "plaszcz"; kob?: boolean }
export const STROJE_VIP: StrojVip[] = [
  { gora: "marynarka", c1: "#1c2233", koszula: "#eef1f4", krawat: "#7a1f2b", spodnie: "#1c2233" }, { gora: "marynarka", c1: "#8a2f3c", koszula: "#f4efe6", spodnie: "#1b1d22", kob: true }, { gora: "marynarka", c1: "#5b6470", koszula: "#cfe0f2", spodnie: "#2a2d33" },
  { gora: "sweter", c1: "#1f4a46", koszula: "#1f4a46", spodnie: "#2a2426", dol: "suknia", kob: true }, { gora: "marynarka", c1: "#7b6a52", koszula: "#f4f4f4", spodnie: "#33373f" }, { gora: "marynarka", c1: "#b59a78", koszula: "#2a2d33", spodnie: "#22252b", dol: "plaszcz", kob: true },
  { gora: "koszula", c1: "#dfe8f3", koszula: "#dfe8f3", spodnie: "#22283a" }, { gora: "marynarka", c1: "#23262d", koszula: "#e3d3e8", krawat: "#3a3d45", spodnie: "#23262d" }, { gora: "sweter", c1: "#2b2f55", koszula: "#2b2f55", spodnie: "#201d22", dol: "suknia", kob: true },
  { gora: "marynarka", c1: "#30343c", koszula: "#eef1f4", spodnie: "#30343c", dol: "plaszcz" }, { gora: "koszula", c1: "#f2ece2", koszula: "#f2ece2", spodnie: "#3a342e" }, { gora: "marynarka", c1: "#e2ddd2", koszula: "#39424f", spodnie: "#23262d", kob: true } ];
export interface UbiorOsoby {
  rola: RolaOsobyTla; rolaDna: RolaOsoby;
  /** góra (koszulka / kamizelka na wierzchu); `dodatek` — rękawy i kołnierz (kurtka pod kamizelką, koszula pod marynarką) */
  koszulka: string; dodatek: string; wzor: "jednolity" | "rekaw";
  spodnie: string; buty: string; skarpety: string;
  dlugiRekaw: boolean; kurtka: boolean;
  napis?: string; napisKolor?: string;
  /** sesja 7 (26.12): numer identyfikacyjny na kamizelce służb imprezy masowej (steward, ochrona) — pod napisem na plecach i na
   *  piersi (ustawa o bezpieczeństwie imprez masowych, art. 20: członek służby porządkowej/informacyjnej nosi identyfikator
   *  z numerem); ten sam numer tej samej osoby (z id) */ numerKamizelki?: string;
  /** 2.1.13: garnitur (marynarka, koszula, spodnie w kolorze marynarki) — agent, prezes, VIP, część mediów */ garnitur?: boolean; /** EM1: krój gościa honorowego */ krojVip?: StrojVip;
  czapka: NakrycieGlowy; kolorCzapki: string; szalik: boolean;
  /** 2.1.26 [stroje] (G10): znak producenta strojów klubu na piersi (odzież klubowa: podający, eskorta); brak — odzież cywilna */ marka?: string;
  /** barwy na czapce i szaliku (kibic, podający) */ barwyKlubu?: [string, string];
  /** skala postaci (podający-dzieci 0,78–0,88), 1 — dorosły */ skala: number;
  /** wiek orientacyjny (dziecko < 18 — bez prawdziwej twarzy) */ dziecko: boolean;
  /** warstwy od stóp do głów (kompletność — tester) */ warstwy: WarstwaUbioru[];
  akcesoria: ("aparat" | "telefon" | "megafon" | "raca" | "pilka" | "notes" | "mikrofon" | "radio" | "tarcza" | "torba" | "identyfikator")[];
  opis: string;
}

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const wyb = <T,>(l: readonly T[], id: string, cecha: string) => l[h32(`${id}:${cecha}`) % l.length];
export const jasnoscHex = (hex: string) => { const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0; return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
const napisNa = (k: string) => (jasnoscHex(k) > 0.55 ? "#111111" : "#f4f4f4");
const ciemniej = (hex: string, f: number) => { const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0; const c = (s: number) => Math.round(((n >> s) & 255) * f).toString(16).padStart(2, "0"); return `#${c(16)}${c(8)}${c(0)}`; };

// ——— palety cywilne (różnorodność z id osoby) ———
const KURTKI = ["#17181b", "#1e2a44", "#3b3e44", "#4a5236", "#5b1e27", "#8b7a5c", "#2d3a2e", "#454a55", "#2c3e57", "#6b4a2e", "#3a2f4a", "#555a61"];
const KOSZULE = ["#e9ecef", "#cfe0f2", "#f2e8d8", "#d9d4c7", "#b8c4d6", "#f4f4f4", "#e3d3e8", "#d6e6d2"];
const SWETRY = ["#2b2f36", "#3d4a5c", "#5a4a3a", "#4b5320", "#6b2f3a", "#24344d", "#7a6a55", "#3e3e46", "#5c6670", "#2f4f4f"];
const TSHIRTY = ["#b33a3a", "#2f6db5", "#3c8a4e", "#e2c044", "#d9d4c7", "#6d4c8c", "#e07b39", "#5fa3c7", "#c56a8f", "#7d8f3a", "#e8e6e1", "#16171a", "#8a8d91", "#24324f"];
const SPODNIE = ["#2d3b55", "#1f2a3d", "#3a4660", "#16171a", "#3b3e44", "#5a5d63", "#8b7a5c", "#4a3f35"];
const BUTY = ["#16181c", "#3a2a1e", "#5a4632", "#2b2f36", "#e8e6e1", "#4a4f57"];
const BUTY_ELEG = ["#16181c", "#2a1d14", "#3a2a1e"];
const GARNITURY = ["#1c2233", "#22283a", "#2a2d33", "#1b1f2a", "#33373f", "#2f3542", "#3a3d45"];
const KRAWATY = ["#7a1f2b", "#1d3d7a", "#3a3d45", "#5b4a2a", "#2f5f4f", "#6a2c5a"];

/** Kolory służb (kamizelki odblaskowe z napisem przodem i na plecach — ustawa o bezpieczeństwie imprez masowych). */
export const KAMIZELKI: Record<"steward" | "ochrona" | "porzadkowy", { kolory: [string, string]; napis: string }> = {
  steward: { kolory: ["#e8ff1a", "#ff8a00"], napis: "STEWARD" },
  ochrona: { kolory: ["#ffd400", "#ff8a00"], napis: "OCHRONA" },
  porzadkowy: { kolory: ["#ff7a00", "#ff8f1f"], napis: "PORZĄDKOWY" },
};
/** Granat munduru policji (umundurowanie ćwiczebne / bojowe) i napis POLICJA. */
export const MUNDUR_POLICJI = { kolor: "#14264a", spodnie: "#14264a", buty: "#0d0d0d", napis: "POLICJA", napisKolor: "#f2f2f2", kask: "#0f1c38", czapka: "#14264a" };

const ROLA_DNA: Record<RolaOsobyTla, RolaOsoby> = {
  steward: "steward", ochrona: "steward", porzadkowy: "steward", gospodarz: "sztab", policjant: "policjant", ratownik: "inna",
  fotoreporter: "dziennikarz", dziennikarz: "dziennikarz", prowadzacy: "dziennikarz", rzecznik: "sztab",
  podajacy: "junior", dzialacz: "sztab", greenkeeper: "inna", robotnik: "inna",
  prezes: "prezes", vip: "prezes", dyrektor: "prezes", ambasador: "inna",
  kibic: "kibic", gniazdowy: "kibic", pirotechnik: "kibic", rodzina: "inna", agent: "inna", skaut: "inna", eskorta: "junior", operator: "dziennikarz",
};

/** Napis kamizelki fotoreportera wg rozgrywek (UEFA/kadra: PHOTO — akredytacja międzynarodowa). */
/** ten sam odcień co barwa klubu (kamizelka mediów nie może wyglądać jak koszulka gospodarzy); szare i białe barwy się nie liczą */
const bliskoBarwy = (a: string, b: string): boolean => { const o = (h: string) => { const [r, g, q] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, q), d = M - Math.min(r, g, q); return d < 0.15 ? null : (((M === r ? (g - q) / d : M === g ? (q - r) / d + 2 : (r - g) / d + 4) * 60) + 360) % 360; }, x = o(a), y = o(b); if (x === null || y === null) return false; const d = Math.abs(x - y); return Math.min(d, 360 - d) < 40; };
const napisFoto = (g: GrupaRozgrywek) => (g === "uefa" || g === "kadra" ? "PHOTO" : "FOTO"); // plastron fotoreportera: krajowe rozgrywki FOTO, UEFA/kadra PHOTO

/**
 * Ubiór osoby (deterministyczny z id, roli i warunków). Ta sama osoba w tych samych warunkach — ten sam ubiór w każdym widoku.
 */
export function ubiorOsoby(rola: RolaOsobyTla, osobaId: string, w: WarunkiOsoby = {}): UbiorOsoby {
  const id = `${rola}|${osobaId}`;
  const temp = w.wnetrze ? 21 : w.temp ?? 12, opad = w.wnetrze ? null : w.opad ?? null, grupa = w.grupa ?? "centralna";
  const dlugi = temp <= 14 || !!opad;
  const kurtka = !w.wnetrze && (temp <= 7 || !!opad);
  const zimowa = !w.wnetrze && (temp <= 2 || opad === "snieg");
  const barwy = w.barwy;
  const kurtkaCywila = wyb(KURTKI, id, "kurtka");
  const u: UbiorOsoby = {
    rola, rolaDna: ROLA_DNA[rola], koszulka: wyb(TSHIRTY, id, "tshirt"), dodatek: wyb(TSHIRTY, id, "tshirt2"), wzor: "jednolity",
    spodnie: wyb(SPODNIE, id, "spodnie"), buty: wyb(BUTY, id, "buty"), skarpety: wyb(["#1b1b1b", "#3b3e44", "#f4f4f4", "#24344d"], id, "skarpety"),
    dlugiRekaw: dlugi, kurtka, czapka: zimowa ? "zimowa" : null, kolorCzapki: wyb(["#17181b", "#24344d", "#3b3e44", "#5b1e27", "#4a5236"], id, "czapka"), szalik: zimowa && h32(id + ":szal") % 3 === 0,
    skala: 1, dziecko: false, warstwy: [], akcesoria: [], opis: "",
  };
  // cywil w chłodzie: kurtka na wierzchu (rękawy w kolorze kurtki)
  const cywilnaKurtka = () => { if (u.kurtka) { u.koszulka = kurtkaCywila; u.dodatek = kurtkaCywila; } else if (u.dlugiRekaw) { u.koszulka = wyb(SWETRY, id, "sweter"); u.dodatek = u.koszulka; } };
  const garnitur = (kolor = wyb(GARNITURY, id, "garnitur")) => {
    u.garnitur = true; u.koszulka = kolor; u.dodatek = wyb(KOSZULE, id, "koszula"); u.spodnie = kolor; u.buty = wyb(BUTY_ELEG, id, "butyE"); u.skarpety = "#16181c"; u.dlugiRekaw = true;
    if (u.kurtka) u.koszulka = u.dodatek = wyb(["#1b1f2a", "#2a2d33", "#3a2f28", "#22283a"], id, "plaszcz"); // płaszcz na garniturze
  };
  const kamizelkaSluzb = (r: "steward" | "ochrona" | "porzadkowy") => {
    const k = KAMIZELKI[r];
    u.koszulka = w.kamizelka ?? k.kolory[h32(id) % 2]; u.napis = k.napis; u.napisKolor = "#111111";
    if (r !== "porzadkowy") u.numerKamizelki = String(1 + (h32(id + ":nrKamizelki") % 480)); // impreza masowa: numer służby
    u.spodnie = "#1b1b1b"; u.buty = "#16181c"; u.skarpety = "#1b1b1b"; u.kolorCzapki = "#1b1b1b";
    // kamizelka na kurtce / bluzie: rękawy ciemne (wzór „rękaw”), latem — na koszulce z krótkim rękawem
    if (u.dlugiRekaw) { u.wzor = "rekaw"; u.dodatek = u.kurtka ? "#1b1f27" : "#2b2f36"; } else u.dodatek = u.koszulka;
    /* JL1: steward nosi kamizelkę na własnym ubraniu (kluby dają znacznik, nie mundur) — rękawy i spodnie każdy swoje, stonowane; ochrona zostaje w jednolitym czarnym stroju. Kolory i udziały: MODEL */
    if (r !== "ochrona") { u.dodatek = u.kurtka ? wyb(["#1b1f27", "#24344d", "#33383f", "#3a2f28", "#2f3b30", "#1b1f27"], id, "kurtkaSluzb") : u.dlugiRekaw ? wyb(["#2b2f36", "#24344d", "#4a4f57", "#5b1e27", "#3f4a3a", "#1d2026"], id, "bluzaSluzb") : wyb(["#1b1b1b", "#24344d", "#e9e9e6", "#3b3e44", "#5b1e27", "#8d9096"], id, "koszulkaSluzb"); u.spodnie = wyb(["#1b1b1b", "#22283a", "#2f3a52", "#3b3e44", "#4a4336", "#1b1b1b"], id, "spodnieSluzb"); }
    u.akcesoria.push("radio", "identyfikator");
  };
  switch (rola) {
    case "steward": case "ochrona": case "porzadkowy": kamizelkaSluzb(rola); break;
    case "gospodarz": garnitur(); u.akcesoria.push("identyfikator", "radio"); break;
    case "policjant": {
      const m = MUNDUR_POLICJI;
      u.koszulka = m.kolor; u.dodatek = m.kolor; u.spodnie = m.spodnie; u.buty = m.buty; u.skarpety = "#0d0d0d"; u.napis = m.napis; u.napisKolor = m.napisKolor;
      u.dlugiRekaw = temp <= 18 || !!w.tarcze || !!opad; u.czapka = w.tarcze || w.konny ? "kask" : "czapkaPolicyjna"; u.kolorCzapki = w.tarcze || w.konny ? m.kask : m.czapka; u.szalik = false;
      if (w.tarcze && !w.konny) u.akcesoria.push("tarcza"); u.akcesoria.push("radio"); break;
    }
    case "ratownik": u.koszulka = "#c62828"; u.dodatek = u.dlugiRekaw ? "#b71c1c" : "#c62828"; u.wzor = u.dlugiRekaw ? "rekaw" : "jednolity"; u.spodnie = "#b71c1c"; u.buty = "#16181c"; u.skarpety = "#1b1b1b";
      u.napis = "RATOWNIK"; u.napisKolor = "#f4f4f4"; u.kolorCzapki = "#b71c1c"; u.szalik = false; u.akcesoria.push("torba", "radio"); break;
    case "fotoreporter":
      cywilnaKurtka(); if (!u.kurtka && !u.dlugiRekaw) u.koszulka = wyb(SWETRY, id, "foto");
      u.spodnie = wyb(["#22252b", "#2d3b55", "#3b3e44", "#4a3f35"], id, "spF"); u.buty = wyb(["#16181c", "#3a2a1e", "#2b2f36"], id, "butyF");
      if (!w.amator && grupa !== "amatorska" && grupa !== "junior") { u.napis = napisFoto(grupa); u.napisKolor = "#ffd400"; u.wzor = "rekaw"; u.dodatek = u.koszulka; u.koszulka = grupa === "uefa" || grupa === "kadra" ? "#4a4f57" : ["#1f56a8", "#2e8b57", "#8e3a86"].find((k) => !barwy?.some((b) => /^#[0-9a-f]{6}$/i.test(b) && bliskoBarwy(k, b))) ?? "#6b7280"; u.numerKamizelki = String(1 + (h32(id + ":nrFoto") % 60)); } // WZÓR: kamizelkę FOTO wydaje klub i trzeba ją mieć stale na sobie (lechpoznan.pl „Wytyczne dla fotoreporterów”, stalmielec.com „Regulamin medialny”); numer i kolor inny niż barwy gospodarzy: MODEL // kamizelka MEDIA/PHOTO na ubraniu; kolor inny niż u służb (MODEL)
      u.akcesoria.push(w.amator || grupa === "amatorska" || grupa === "junior" ? "telefon" : "aparat"); break;
    case "dziennikarz": case "prowadzacy": case "rzecznik":
      if (rola === "prowadzacy" || h32(id + ":styl") % 3 === 0) garnitur();
      else { u.koszulka = wyb(SWETRY, id, "marynarka"); u.dodatek = wyb(KOSZULE, id, "koszula"); u.dlugiRekaw = true; u.wzor = "jednolity"; if (u.kurtka) u.koszulka = kurtkaCywila; }
      if (rola === "rzecznik" && barwy) u.dodatek = barwy[0]; // krawat / polo w barwie klubu
      u.akcesoria.push(rola === "dziennikarz" ? "mikrofon" : "notes", "identyfikator"); break;
    case "prezes": case "vip": case "dyrektor": case "ambasador": garnitur(); if (w.strojVip !== undefined && !kurtka) { const k = STROJE_VIP[w.strojVip % STROJE_VIP.length]; u.krojVip = k; if (k.kob) u.rolaDna = "kibic"; /* twarz i fryzura kobiety z jej DNA */ u.koszulka = k.c1; u.dodatek = k.koszula; u.spodnie = k.spodnie; break; } u.dodatek = rola === "ambasador" ? wyb(KOSZULE, id, "koszula") : wyb(KRAWATY, id, "krawat"); u.szalik = zimowa && !!barwy; break;
    case "podajacy": { // podający piłki: komplet treningowy klubu (bluza i spodnie dresowe w chłodzie, koszulka i spodenki latem) + znacznik
      const [k1, k2] = barwy ?? ["#2050c0", "#f2f2f2"];
      u.koszulka = k1; u.dodatek = k2; u.wzor = "rekaw"; u.spodnie = jasnoscHex(k1) > 0.6 ? "#1d2536" : ciemniej(k1, 0.55); u.buty = wyb(["#16181c", "#f4f4f4", "#1d2536"], id, "butyP"); u.skarpety = u.spodnie;
      u.skala = 0.8; u.dziecko = true; u.barwyKlubu = [k1, k2]; u.kolorCzapki = k1; u.szalik = false; u.akcesoria.push("pilka"); if (w.marka) u.marka = w.marka; break;
    }
    case "dzialacz": cywilnaKurtka(); if (!u.kurtka && barwy) { u.koszulka = barwy[0]; u.dodatek = barwy[1]; u.dlugiRekaw = true; } u.akcesoria.push("pilka"); break;
    case "greenkeeper": u.koszulka = "#d8f23a"; u.dodatek = u.dlugiRekaw ? "#2f5d34" : "#d8f23a"; u.wzor = u.dlugiRekaw ? "rekaw" : "jednolity"; u.spodnie = "#2f5d34"; u.buty = "#2a1d14"; u.skarpety = "#1b1b1b";
      u.czapka = zimowa ? "zimowa" : "z daszkiem"; u.kolorCzapki = "#1d3d7a"; u.napis = "OBIEKT"; u.napisKolor = "#111111"; break;
    case "robotnik": u.koszulka = "#ff6a00"; u.dodatek = u.dlugiRekaw ? "#2d3a55" : "#ff6a00"; u.wzor = u.dlugiRekaw ? "rekaw" : "jednolity"; u.spodnie = "#2d3a55"; u.buty = "#3a2a1e"; u.skarpety = "#3b3e44";
      u.czapka = "kaskBudowlany"; u.kolorCzapki = wyb(["#ffe14d", "#f4f4f4", "#ff6a00", "#1e88e5"], id, "kask"); u.napis = "BUDOWA"; u.napisKolor = "#111111"; u.szalik = false; break;
    case "kibic": case "gniazdowy": {
      const [k1, k2] = barwy ?? [wyb(TSHIRTY, id, "k1"), wyb(SWETRY, id, "k2")];
      u.barwyKlubu = [k1, k2]; u.koszulka = h32(id + ":kosz") % 4 === 3 ? k2 : k1; u.dodatek = u.koszulka === k1 ? k2 : k1; u.wzor = "jednolity";
      if (u.kurtka) { u.koszulka = h32(id + ":kurt") % 3 === 0 ? ciemniej(k1, 0.72) : kurtkaCywila; u.dodatek = u.koszulka; }
      u.szalik = zimowa || rola === "gniazdowy" || h32(id + ":szal") % 3 === 0; u.kolorCzapki = k1;
      u.spodnie = wyb(["#2d3b55", "#1f2a3d", "#16171a", "#3b3e44"], id, "jeans"); u.buty = wyb(["#e8e6e1", "#16181c", "#2b2f36", "#f4f4f4"], id, "sneaker");
      if (rola === "gniazdowy") u.akcesoria.push("megafon"); break;
    }
    case "pirotechnik": u.koszulka = "#0d0d0f"; u.dodatek = "#0d0d0f"; u.spodnie = "#0d0d0f"; u.buty = "#0d0d0f"; u.skarpety = "#0d0d0f"; u.dlugiRekaw = true; u.czapka = "kominiarka"; u.kolorCzapki = "#121214"; u.szalik = false; u.akcesoria.push("raca"); break;
    case "eskorta": { // 2.1.24 [postac]: dziecko z eskorty (8–10 lat) w komplecie akademii gospodarzy; zimą (ta sama reguła co bluzy
      // przedmeczowe zawodników: ≤ 10 °C albo opad) kurtka w barwach akademii z długim rękawem i czapka zimowa (osoby3d — nalozWierzch, czapkaZimowa3d)
      const [k1, k2] = barwy ?? ["#2050c0", "#f2f2f2"], zimno = !w.wnetrze && (temp <= ZIMNO_ESKORTY || !!opad);
      u.koszulka = k1; u.dodatek = k2; u.wzor = "rekaw"; u.spodnie = k2; u.buty = wyb(["#16181c", "#f4f4f4"], id, "butyE"); u.skarpety = k1;
      u.dlugiRekaw = zimno || (!w.wnetrze && temp <= 14); /* jak wszyscy przy boisku: od 14 °C w dół długi rękaw */ u.kurtka = zimno; u.czapka = zimno ? "zimowa" : null; u.kolorCzapki = k1; u.szalik = false;
      u.skala = SKALA_DZIECKA.cialo; u.dziecko = true; u.barwyKlubu = [k1, k2]; if (w.marka) u.marka = w.marka; break;
    }
    case "operator": // operator kamery: ciemne, praktyczne ubranie (bez kamizelki — nie świeci w kadrze), radio / interkom realizacji
      cywilnaKurtka(); u.koszulka = u.kurtka ? wyb(["#1b1f27", "#22252b", "#2b2f36"], id, "kurtkaO") : wyb(["#16181c", "#22252b", "#2d3b55"], id, "bluzaO"); u.dodatek = u.koszulka;
      u.spodnie = wyb(["#16181c", "#22252b", "#3b3e44"], id, "spO"); u.buty = wyb(["#16181c", "#2b2f36"], id, "butyO"); u.akcesoria.push("radio"); break;
    case "rodzina": case "agent": case "skaut":
      if (rola === "agent") garnitur(); else { cywilnaKurtka(); if (rola === "skaut") u.akcesoria.push("notes"); }
      break;
  }
  // warstwy od stóp do głów (kompletność)
  u.warstwy = ["buty", "skarpety", "spodnie", "gora"];
  if (u.kurtka) u.warstwy.push("wierzchnia");
  if (u.napis && rola !== "policjant") u.warstwy.push("kamizelka");
  if (u.czapka) u.warstwy.push("nakrycie");
  if (u.szalik) u.warstwy.push("szalik");
  u.opis = `${rola}${u.napis ? ` (${u.napis})` : ""}${u.kurtka ? ", kurtka" : u.dlugiRekaw ? ", długi rękaw" : ", krótki rękaw"}${u.czapka ? `, ${u.czapka}` : ""}${u.szalik ? ", szalik" : ""}`;
  return u;
}

/** Opcje modelu (stworzPostac, model cywila) z ubioru osoby: komplet od butów po napis. */
export function opcjePostaciOsoby(u: UbiorOsoby): { rola: RolaOsoby; koszulka: string; dodatek: string; wzor: "jednolity" | "rekaw"; spodenki: string; getry: string; buty: string; skarpety: string; dlugiRekaw: boolean; napis?: string; napisKolor?: string; napisNr?: string; cywil: true; korki: null } {
  return { rola: u.rolaDna, koszulka: u.koszulka, dodatek: u.dodatek, wzor: u.wzor, spodenki: u.spodnie, getry: u.spodnie, buty: u.buty, skarpety: u.skarpety, dlugiRekaw: u.dlugiRekaw,
    ...(u.napis ? { napis: u.napis, napisKolor: u.napisKolor ?? napisNa(u.koszulka), ...(u.numerKamizelki ? { napisNr: u.numerKamizelki } : {}) } : {}), cywil: true, korki: null };
}

/** Grupa rozgrywek z poziomu ligi (1–3 centralna, 4–6 regionalna, 7+ amatorska) i kontekstu meczu. */
export function grupaRozgrywek(poziom: number | undefined, o: { uefa?: boolean; kadra?: boolean; junior?: boolean } = {}): GrupaRozgrywek {
  if (o.kadra) return "kadra"; if (o.uefa) return "uefa"; if (o.junior) return "junior";
  const p = poziom ?? 1; return p <= 3 ? "centralna" : p <= 6 ? "regionalna" : "amatorska";
}

/** Rola na portrecie (Twarz: RolaOsoby) → rola ubioru; zawodnik / bramkarz / junior — strój drużyny (null). */
const ROLA_PORTRETU: Partial<Record<RolaOsoby, RolaOsobyTla>> = { prezes: "prezes", dziennikarz: "dziennikarz", kibic: "kibic", steward: "steward", policjant: "policjant", inna: "rodzina", sztab: "dzialacz", trener: "dzialacz", sedzia: "dyrektor" };
/** Portret osoby spoza drużyny bez stroju klubu: kolor góry (koszula, marynarka, kamizelka, mundur) i kołnierza wg roli.
 *  `ubior` (2.1.13) — rola ubioru podana wprost (agent: garnitur, skaut: kurtka z notesem, rodzina…), gdy rola twarzy jej nie wyznacza. */
export function portretOsoby(rola: RolaOsoby | undefined, seed: string, ubior?: RolaOsobyTla): { jersey: string; dodatek: string; wzor: "jednolity" | "rekaw"; rola: RolaOsobyTla; garnitur: boolean } | null {
  const r = ubior ?? (rola ? ROLA_PORTRETU[rola] : undefined); if (!r) return null;
  const u = ubiorOsoby(r, seed, { wnetrze: true });
  return { jersey: u.koszulka, dodatek: u.dodatek, wzor: u.wzor, rola: r, garnitur: !!u.garnitur };
}

/** 2.1.13: JEDNO mapowanie roli rozmówcy na portret — twarz (rola DNA) i ubiór roli. „sztabKlubu” / „prezesKlubu” — odzież sztabu
 *  i garnitur prezesa klubu (strojSztabu, ten sam co na ławce i w gabinecie), „druzyna” — strój drużyny (zawodnik), pozostałe —
 *  ubiór osoby z tego modułu (agent w garniturze, skaut w kurtce z notesem, dziennikarz z mikrofonem, kibic w barwach…). */
export const PORTRET_ROZMOWCY: Record<RolaRozmowcy, { twarz: RolaOsoby; ubior: RolaOsobyTla | "sztabKlubu" | "prezesKlubu" | "druzyna" }> = {
  zawodnik: { twarz: "zawodnik", ubior: "druzyna" },
  asystent: { twarz: "sztab", ubior: "sztabKlubu" }, bramkarzy: { twarz: "sztab", ubior: "sztabKlubu" }, fizjo: { twarz: "sztab", ubior: "sztabKlubu" },
  kondycja: { twarz: "sztab", ubior: "sztabKlubu" }, analityk: { twarz: "sztab", ubior: "sztabKlubu" }, lekarz: { twarz: "sztab", ubior: "sztabKlubu" }, kierownik: { twarz: "sztab", ubior: "sztabKlubu" },
  skaut: { twarz: "inna", ubior: "skaut" }, prezes: { twarz: "prezes", ubior: "prezesKlubu" }, agent: { twarz: "inna", ubior: "agent" },
  dziennikarz: { twarz: "dziennikarz", ubior: "dziennikarz" }, kibic: { twarz: "kibic", ubior: "kibic" }, sedzia: { twarz: "sedzia", ubior: "dyrektor" }, rywalTrener: { twarz: "trener", ubior: "dzialacz" },
};
