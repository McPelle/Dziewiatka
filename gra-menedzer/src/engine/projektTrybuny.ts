// Projekt trybuny przy rozbudowie stadionu: lokalizacja, konstrukcja, zadaszenie, krzesełka (rodzaj, kolory, wzór,
// napis z nazwy klubu), sektor. Wpływa na koszt, czas budowy, frekwencję, przychody i wymogi licencyjne
// (PZPN — Podręcznik Licencyjny: od I ligi wyłącznie miejsca siedzące, indywidualne, numerowane; zadaszenie części trybun).
import type { StanGry } from "./types";

export type Strona = "polnocna" | "poludniowa" | "wschodnia" | "zachodnia" | "naroznik";
export type Konstrukcja = "wal" | "stalowa" | "modulowa" | "zelbetowa";
export type Zadaszenie = "brak" | "czesciowe" | "pelne";
export type Krzeselka = "brak" | "bez_oparcia" | "z_oparciem" | "skladane" | "premium";
export type Wzor = "jednolity" | "pasy" | "szachownica" | "napis" | "skrot" | "rok" | "herb";
export type Sektor = "ogolny" | "rodzinny" | "kibice" | "goscie" | "vip";

export interface ProjektTrybuny {
  strona: Strona; konstrukcja: Konstrukcja; zadaszenie: Zadaszenie; krzeselka: Krzeselka;
  kolor1: string; kolor2: string; wzor: Wzor; napis?: string; sektor: Sektor; nazwa?: string;
  /** położenie na działce (m od środka boiska, obrót w stopniach) — wybrane palcem na planie 2D / w 3D (engine/ukladTrybun.ts); stare zapisy: brak */
  poz?: { x: number; z: number; rot: number };
}
export interface Trybuna extends ProjektTrybuny { miejsca: number; sezon: number }

export const NAZWY = {
  strona: { polnocna: "Północna", poludniowa: "Południowa", wschodnia: "Wschodnia", zachodnia: "Zachodnia (główna)", naroznik: "Narożnik" } as Record<Strona, string>,
  konstrukcja: { wal: "Wał ziemny z ławkami", stalowa: "Stalowa (prefabrykowana)", modulowa: "Modułowa (rozbieralna)", zelbetowa: "Żelbetowa" } as Record<Konstrukcja, string>,
  zadaszenie: { brak: "Bez zadaszenia", czesciowe: "Daszek nad częścią", pelne: "Pełne zadaszenie" } as Record<Zadaszenie, string>,
  krzeselka: { brak: "Miejsca stojące / ławki", bez_oparcia: "Krzesełka bez oparcia", z_oparciem: "Krzesełka z oparciem", skladane: "Krzesełka składane", premium: "Fotele premium (VIP)" } as Record<Krzeselka, string>,
  wzor: { jednolity: "Jednolity kolor", pasy: "Pasy w barwach", szachownica: "Szachownica", napis: "Napis — nazwa klubu", skrot: "Skrót klubu", rok: "Rok założenia", herb: "Mozaika herbu" } as Record<Wzor, string>,
  sektor: { ogolny: "Ogólny", rodzinny: "Rodzinny", kibice: "Sektor kibiców gospodarzy (młyn)", goscie: "Sektor gości", vip: "Loża / VIP" } as Record<Sektor, string>,
};
export const KOLORY: [string, string][] = [["#c8102e", "czerwony"], ["#ffffff", "biały"], ["#0a3d91", "granatowy"], ["#1e88e5", "niebieski"], ["#14833b", "zielony"], ["#f5c400", "żółty"], ["#111111", "czarny"], ["#7a1f2b", "bordowy"], ["#ff7a00", "pomarańczowy"], ["#7f8c8d", "szary"], ["#6a1b9a", "fioletowy"], ["#00a5a8", "turkusowy"]];

export function domyslnyProjekt(s: StanGry): ProjektTrybuny {
  const k = s.kluby[s.mojKlub]; const [b1, b2] = k.barwyWlasne ?? ["#c8102e", "#ffffff"];
  return { strona: "wschodnia", konstrukcja: k.poziom <= 3 ? "zelbetowa" : k.poziom <= 5 ? "stalowa" : "modulowa", zadaszenie: k.poziom <= 2 ? "pelne" : "brak", krzeselka: k.poziom <= 6 ? "z_oparciem" : "bez_oparcia", kolor1: b1, kolor2: b2, wzor: "pasy", sektor: "ogolny" };
}

/** Mnożniki kosztu i czasu, wpływ na frekwencję/przychody — z opisem dla gracza. */
export function wplywProjektu(p: ProjektTrybuny): { koszt: number; dni: number; frek: number; przychod: number; renoma: number; uwagi: string[] } {
  const k = { wal: 0.45, stalowa: 0.85, modulowa: 0.7, zelbetowa: 1.35 }[p.konstrukcja];
  const d = { wal: 0.6, stalowa: 0.85, modulowa: 0.55, zelbetowa: 1.4 }[p.konstrukcja];
  const z = { brak: 1, czesciowe: 1.18, pelne: 1.45 }[p.zadaszenie];
  const kr = { brak: 0.85, bez_oparcia: 1, z_oparciem: 1.08, skladane: 1.15, premium: 1.6 }[p.krzeselka];
  const w = p.wzor === "jednolity" ? 1 : p.wzor === "herb" ? 1.06 : 1.03;
  const sek = p.sektor === "vip" ? 1.3 : p.sektor === "rodzinny" ? 1.04 : 1;
  const uwagi: string[] = [];
  if (p.konstrukcja === "modulowa") uwagi.push("Modułowa — szybka i tania, można ją rozebrać, ale mniej prestiżowa.");
  if (p.konstrukcja === "wal") uwagi.push("Wał z ławkami — tylko niższe ligi; nie spełnia wymogów licencyjnych szczebla centralnego.");
  if (p.krzeselka === "brak") uwagi.push("Miejsca stojące — od I ligi niedozwolone (PZPN: indywidualne, numerowane miejsca siedzące).");
  if (p.zadaszenie !== "brak") uwagi.push("Zadaszenie — wyższa frekwencja jesienią i zimą (deszcz, śnieg).");
  if (p.sektor === "rodzinny") uwagi.push("Sektor rodzinny — więcej dzieci i kobiet na trybunach, zarząd i sponsorzy zadowoleni.");
  if (p.sektor === "kibice") uwagi.push("Młyn za bramką — lepsza atmosfera i doping (atut własnego boiska).");
  if (p.sektor === "goscie") uwagi.push("Wydzielony sektor gości z osobnym wejściem — wymóg przy meczach podwyższonego ryzyka.");
  if (p.sektor === "vip") uwagi.push("Loże VIP — droższe bilety i pakiety dla sponsorów.");
  if (p.wzor === "napis" || p.wzor === "skrot" || p.wzor === "rok" || p.wzor === "herb") uwagi.push("Wzór z krzesełek układa się w napis/herb — kibice uwielbiają, świetne zdjęcia z drona.");
  return {
    koszt: k * z * kr * w * sek, dni: d * (p.zadaszenie === "pelne" ? 1.25 : p.zadaszenie === "czesciowe" ? 1.1 : 1),
    frek: (p.zadaszenie === "pelne" ? 0.05 : p.zadaszenie === "czesciowe" ? 0.025 : 0) + (p.sektor === "rodzinny" ? 0.02 : 0) + (p.krzeselka === "premium" || p.krzeselka === "skladane" ? 0.01 : 0),
    przychod: p.sektor === "vip" ? 0.06 : p.krzeselka === "premium" ? 0.03 : 0,
    renoma: p.konstrukcja === "zelbetowa" ? 0.008 : p.konstrukcja === "wal" ? 0 : 0.004,
    uwagi,
  };
}

/** Czy projekt spełnia wymogi licencyjne szczebla klubu. */
export function bladLicencyjny(s: StanGry, p: ProjektTrybuny): string | null {
  const poz = s.kluby[s.mojKlub]?.poziom ?? 9;
  if (poz <= 2 && (p.krzeselka === "brak" || p.konstrukcja === "wal")) return "Na szczeblu Ekstraklasy i I ligi licencja PZPN wymaga indywidualnych, numerowanych miejsc siedzących — wał ani miejsca stojące nie przejdą.";
  if (poz <= 3 && p.konstrukcja === "wal") return "Na szczeblu centralnym wał ziemny nie spełnia kryteriów infrastrukturalnych licencji.";
  return null;
}

/** Tekst wzoru na krzesełkach (do podglądu). */
export function napisWzoru(s: StanGry, p: ProjektTrybuny): string {
  const k = s.kluby[s.mojKlub];
  if (p.wzor === "napis") return (p.napis || k.nazwa).toUpperCase();
  if (p.wzor === "skrot") return (p.napis || k.skrot.replace(/\d+$/, "")).toUpperCase();
  if (p.wzor === "rok") return String(k.zalozony ?? "");
  return "";
}

// ——— Standard wykonania obiektów wokół stadionu ———
export type Standard = "ekonomiczny" | "standard" | "premium";
export const STANDARD_MN: Record<Standard, { koszt: number; dni: number; renoma: number }> = { ekonomiczny: { koszt: 0.7, dni: 0.8, renoma: 0 }, standard: { koszt: 1, dni: 1, renoma: 0.002 }, premium: { koszt: 1.55, dni: 1.25, renoma: 0.006 } };
/** Opis wariantów dla danego obiektu (konkretne elementy wykonania). */
export const OPIS_STANDARDU: Partial<Record<string, Record<Standard, string>>> = {
  parking: { ekonomiczny: "nawierzchnia z tłucznia, bez oświetlenia", standard: "asfalt, oświetlenie, oznakowane miejsca", premium: "kostka, oświetlenie LED, osobny parking dla autokarów gości i miejsca dla osób z niepełnosprawnościami" },
  gastronomia: { ekonomiczny: "grill i namiot", standard: "kontenery gastronomiczne z zadaszeniem", premium: "murowane punkty z bufetem i strefą kibica" },
  sklep: { ekonomiczny: "stoisko w kontenerze", standard: "sklep przy kasach", premium: "fan shop z przymierzalnią i sprzedażą online" },
  toalety: { ekonomiczny: "toalety przenośne", standard: "kontenerowe sanitariaty", premium: "murowane sanitariaty w każdym sektorze" },
  kasy: { ekonomiczny: "budka biletowa", standard: "kasy z bramkami obrotowymi", premium: "bramki z czytnikami kart i e-biletów" },
  strefaKibica: { ekonomiczny: "plac z ławkami", standard: "namiot z telebimem", premium: "strefa z animacjami dla dzieci i sceną" },
  loze: { ekonomiczny: "wydzielony sektor z poduszkami", standard: "loża z cateringiem", premium: "przeszklone skyboxy z klimatyzacją" },
  telebim: { ekonomiczny: "tablica wyników", standard: "telebim LED", premium: "telebim + bandy LED wokół boiska" },
  zadaszenie: { ekonomiczny: "daszek nad ławkami", standard: "zadaszenie trybuny głównej", premium: "zadaszenie wszystkich trybun z oświetleniem" },
  muzeum: { ekonomiczny: "gablota z pucharami", standard: "sala pamięci klubu", premium: "interaktywne muzeum z oprowadzaniem" },
  hotel: { ekonomiczny: "pokoje w budynku klubowym", standard: "hotel przy stadionie", premium: "hotel z centrum odnowy" },
  baza: { ekonomiczny: "boisko trawiaste bez oświetlenia", standard: "boisko ze sztuczną nawierzchnią i oświetleniem", premium: "kompleks: 2 boiska, podgrzewana płyta, siłownia" },
};
