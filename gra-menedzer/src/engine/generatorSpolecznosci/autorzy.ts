// Autorzy wpisów: kibice, mieszkańcy, kibice rywali, profile oficjalne. Każda osoba powstaje deterministycznie z klucza
// (klub + numer w puli), ma unikalne DNA (engine/dna.ts — przez generator osób świata), osobowość z generatora rozmów
// (temperament, rejestr, lekka gwara regionu) i własny styl pisania. Pula jest nieograniczona: pierwsze ~30 osób to
// „stali bywalcy” (piszą często), dalej długi ogon przypadkowych kibiców.
import { haszDna } from "../dna";
import { osobowoscOsoby, gwaraRegionu } from "../generatorRozmow/osobowosc";
import { rozbierzKlub } from "../generatorRozmow/odmiana";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import { ZDROBNIENIA } from "../generatorSwiata/slowniki";
import type { Klub, StanGry } from "../types";
import type { Archetyp, Autor, StylPisania } from "./typy";
import { przyNowejGrze } from "../resetModulow";

export const STALI = 30;
export const PLATFORMA = "Kibicownik";

const bezPl = (t: string) => t.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L");
const slug = (t: string) => bezPl(t).replace(/[^A-Za-z0-9]+/g, "");
const kap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Krótka nazwa klubu do nicków i hashtagów („Tęcza”, „GKS”). */
export function rdzenKlubu(k: Klub): string { return rozbierzKlub(k.nazwa, k.miasto).rdzen; }

/** Archetypy w puli zależą od szczebla: w B-klasie więcej mieszkańców i bufetu, w Ekstraklasie — statystyków i memiarzy. */
function wagiArchetypow(poziom: number): [Archetyp, number][] {
  const nisko = poziom >= 6;
  return [
    ["optymista", 14], ["malkontent", 13], ["statystyk", nisko ? 3 : 9], ["weteran", nisko ? 12 : 8], ["memiarz", nisko ? 4 : 10],
    ["taktyk", nisko ? 4 : 9], ["lokalny", nisko ? 16 : 3], ["rodzina", nisko ? 7 : 2], ["groundhopper", nisko ? 3 : 2],
    ["bufet", nisko ? 4 : 0], ["mlody", 11], ["insider", 3],
  ];
}

const AWATARY: Record<Archetyp, string[]> = {
  optymista: ["😄", "💪", "🙌", "⚽"], malkontent: ["😒", "🙄", "😤", "🧐"], statystyk: ["📊", "📈", "🧮", "🤓"], weteran: ["👴", "🧓", "🎩", "📻"],
  memiarz: ["🤡", "😂", "🐸", "🦆"], taktyk: ["📋", "♟", "🧠", "🖊"], lokalny: ["🏡", "🚜", "🌳", "🐓"], rodzina: ["👪", "👵", "🧡", "🍰"],
  rywal: ["😈", "🙃", "🤨", "👀"], groundhopper: ["🗺", "🎒", "🚆", "📸"], bufet: ["☕", "🌭", "🥐", "🍲"], mlody: ["🔥", "😎", "🎮", "⚡"],
  insider: ["🕵", "🐦", "🤫", "👂"], admin: ["🛡", "📌", "📣", "🔧"],
};

const PRZYM = ["Wierny", "Stary", "Młody", "Zielony", "Cichy", "Głośny", "Wieczny", "Szczery", "Nocny", "Zmarznięty", "Kanapowy", "Spokojny"];
const RZECZ = ["Kibic", "Sektor", "Bębniarz", "Skrzydłowy", "Libero", "Termos", "Szalik", "Gwizdek", "Trybuna", "Rogal", "Słupek", "Karny"];
/** Części miejscowości w dopełniaczu („Irek z Zarzecza”). */
const DZIELNICE = ["Osiedla", "Górki", "Kolonii", "Zarzecza", "Podlesia", "Centrum", "Starej Wsi", "Zatorza", "Nowych Domów", "Działek", "Zagórza", "Błoni"];

function stylZ(los: Los, wiek: number, archetyp: Archetyp, temperament: number): StylPisania {
  const mlody = wiek < 30, stary = wiek >= 60;
  return {
    bezOgonkow: los.szansa(mlody ? 0.32 : stary ? 0.08 : 0.14),
    caps: stary && los.szansa(archetyp === "weteran" ? 0.3 : 0.15),
    emoji: Math.min(1, (mlody ? 0.65 : stary ? 0.25 : 0.4) * los.f() * 1.6 + (archetyp === "memiarz" ? 0.3 : 0)),
    wykrzykniki: Math.min(1, temperament * 0.8 + los.f() * 0.3),
    male: mlody && los.szansa(0.3),
  };
}

/** Nick zależny od wieku, archetypu, klubu i miejsca (dużo wzorców × słowniki = praktycznie nieskończona pula). */
function nickZ(los: Los, o: { imie: string; nazwisko: string; plec: "M" | "K"; wiek: number }, a: Archetyp, k: Klub, lokalnaGrupa: boolean): string {
  const R = slug(rdzenKlubu(k)), M = slug(k.miasto), rok = 2025 - o.wiek, r2 = String(rok % 100).padStart(2, "0");
  const zdr = ZDROBNIENIA[o.imie]?.[0] ?? o.imie;
  const pelne = `${o.imie} ${o.nazwisko}`;
  if (lokalnaGrupa && (o.wiek >= 35 || los.szansa(0.5)) && a !== "memiarz") return pelne; // w grupach mieszkańców piszą pod nazwiskiem
  switch (a) {
    case "bufet": return los.z([`${o.plec === "K" ? "Pani" : "Pan"} ${zdr} z bufetu`, pelne, `Bufet ${k.miasto}`]);
    case "statystyk": return los.z([`xG_${M}`, `Tabelki${R}`, `${R}_w_liczbach`, `Statystyk${r2}`, `${slug(o.imie)}Liczy`]);
    case "memiarz": return los.z([`Memy${R}`, `Śmieszne${R}`.normalize(), `${R}Memiarnia`, `Pan_od_memów_${M}`, `${slug(zdr)}_robi_memy`]).replace(/Ś/g, "S");
    case "taktyk": return los.z([`Trener_z_kanapy`, `Taktyk_${M}`, `${slug(o.imie)}_od_ustawienia`, `TrenerZTrybuny${r2}`, `Analityk${R}`]);
    case "groundhopper": return los.z([`Hopper_${los.int(120, 640)}_stadionow`, `Boiska_Polski_${slug(o.imie)}`, `GroundTrip${r2}`, `${slug(o.imie)}_jezdzi_po_boiskach`]);
    case "insider": return los.z([`Wróbelek_${M}`, `Ktoś_z_szatni`, `Szeptacz${R}`, `Ucho_przy_ścianie`]).replace(/[ó]/g, "o").replace(/ś/g, "s");
    case "rodzina": return o.plec === "K" ? los.z(o.wiek >= 58 ? [`Babcia ${zdr}`, pelne, `Ciocia ${zdr}`] : [`Ciocia ${zdr}`, pelne, `Mama_${slug(zdr)}`]) : los.z(o.wiek >= 58 ? [`Dziadek ${zdr}`, pelne] : [`Tata_${slug(zdr)}`, `Wujek ${zdr}`, pelne]);
    case "weteran": return los.z([pelne, `${slug(o.imie)}${rok}`, `Kibic_od_${rok + 15}`, `Stary${R}`, `${slug(zdr)}_z_${slug(los.z(DZIELNICE))}`]);
    case "lokalny": return los.z([pelne, pelne, `${slug(zdr)}_${M}`, `${o.imie} z ${los.z(DZIELNICE)}`]);
    case "mlody": return los.z([`${slug(zdr).toLowerCase()}_${r2}`, `${R.toLowerCase()}_${los.int(2, 99)}`, `${slug(los.z(PRZYM))}${slug(los.z(RZECZ))}${los.int(1, 99)}`, `mlody_z_${M.toLowerCase()}`, `${slug(o.nazwisko).toLowerCase()}${r2}`]);
    default: return los.z([`${slug(o.imie)}${rok}`, `${slug(zdr)}${R}`, `Kibic${R}${r2}`, `${slug(los.z(PRZYM))}${slug(los.z(RZECZ))}`, `${R}_${slug(o.imie)}`, pelne, `${slug(o.imie)}_${M}`]);
  }
}

function podpisZ(los: Los, a: Archetyp, wiek: number, k: Klub, plec: "M" | "K"): string {
  const od = Math.max(1950, 2025 - wiek + los.int(6, 16));
  const sektor = los.z(["A", "B", "C", "D", "przy ławce", "pod zegarem", "na łuku", "na górce"]);
  const p = (m: string, z: string) => (plec === "K" ? z : m);
  switch (a) {
    case "statystyk": return los.z(["liczę wszystko", "tabelki, xG i wykresy", `prowadzę statystyki ${k.nazwa} od ${od}`]);
    case "weteran": return los.z([`na meczach od ${od}`, `${p("pamiętam", "pamiętam")} jeszcze stare boisko`, `kibic od ${od}`]);
    case "memiarz": return los.z(["memy, nie mecze", "robię obrazki, czasem oglądam", "humor sportowy"]);
    case "taktyk": return los.z([`trener z kanapy, licencja „Pilot”`, "rozrysowuję ustawienia", "analizy po każdym meczu"]);
    case "groundhopper": return los.z([`zaliczonych boisk: ${los.int(140, 700)}`, "jeżdżę po boiskach całej Polski", "kolekcjonuję stadiony"]);
    case "bufet": return los.z(["kawa, ciasto, kiełbasa — w każdy meczowy weekend", "bufet przy boisku", "drożdżówki na każdy mecz"]);
    case "rodzina": return los.z(["kibicuję rodzinnie", "mama/ciocia piłkarzy, trzymam kciuki", "z rodziną na każdym meczu"]);
    case "lokalny": return los.z([`mieszkaniec ${k.miasto}`, `${p("sąsiad", "sąsiadka")} boiska`, "tu się urodziłem, tu kibicuję".replace("urodziłem", p("urodziłem", "urodziłam"))]);
    case "insider": return los.z(["wiem, ale nie powiem", "słyszę różne rzeczy", "plotki sprawdzone w 60%"]);
    case "mlody": return los.z([`sektor ${sektor}`, "doping 90 minut", `rocznik ${2025 - wiek}`]);
    case "malkontent": return los.z(["mówię, jak jest", "krytyk konstruktywny", `sektor ${sektor}`]);
    default: return los.z([`kibic od ${od}`, `sektor ${sektor}`, `${k.miasto} na zawsze`]);
  }
}

const _pula = new Map<string, Autor>();
przyNowejGrze(() => _pula.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (autorzy kibiców)
/** Autor nr `n` z puli kibiców klubu (stały dla kariery: klucz = ziarno świata + klub + n). */
export function autorKibic(s: StanGry, ziarno: number, k: Klub, n: number, wymus?: Archetyp, lokalnaGrupa = false): Autor {
  const klucz = `spol:${ziarno}:${k.id}:${n}${wymus ? ":" + wymus : ""}${lokalnaGrupa ? ":L" : ""}`;
  // sesja 2: pamięć z kluczem ze wszystkich wejść (szczebel → archetyp i osobowość, miasto/województwo → osoba i gwara); ziarno
  // autora bez zmian (klucz) — dawniej autor policzony przed awansem zostawał w pamięci, a po wczytaniu liczył się od nowa
  const kPam = `${klucz}|${k.poziom}|${k.miasto}|${k.woj ?? ""}`;
  const c = _pula.get(kPam); if (c) return c;
  const los = new Los(klucz);
  const archetyp: Archetyp = wymus ?? los.wazone(wagiArchetypow(k.poziom), (x) => x[1])[0];
  const wiekBaza = archetyp === "mlody" || archetyp === "memiarz" ? [15, 28] : archetyp === "weteran" ? [58, 84] : archetyp === "bufet" || archetyp === "rodzina" ? [38, 75] : [20, 70];
  const wiek = los.int(wiekBaza[0], wiekBaza[1]);
  const kobieta = los.szansa(archetyp === "bufet" ? 0.8 : archetyp === "rodzina" ? 0.65 : archetyp === "lokalny" ? 0.45 : archetyp === "weteran" ? 0.08 : 0.2);
  const o = nowaOsoba(los, klucz, { rokUr: 2025 - wiek, plec: kobieta ? "K" : "M", woj: k.woj, miasto: k.miasto });
  const os = osobowoscOsoby(s, "kibic", o.dna, { wiek, poziom: k.poziom });
  os.gwara = gwaraRegionu(s, k.miasto) ?? null; // gwara z miejsca klubu, któremu kibicuje
  os.gwaraSila = os.gwara ? Math.min(1, os.gwaraSila + (archetyp === "lokalny" || archetyp === "weteran" ? 0.2 : 0)) : 0;
  if (archetyp === "malkontent") os.temperament = Math.min(1, os.temperament + 0.2);
  const a: Autor = {
    klucz, nick: nickZ(los, { ...o, wiek }, archetyp, k, lokalnaGrupa), podpis: podpisZ(los, archetyp, wiek, k, o.plec), imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek, dna: o.dna,
    archetyp, os, styl: stylZ(los, wiek, archetyp, os.temperament), awatar: los.z(AWATARY[archetyp]), klubId: k.id,
  };
  if (_pula.size > 5000) _pula.clear();
  _pula.set(kPam, a);
  return a;
}

/** Wybór autora do wpisu: często stali bywalcy, czasem ktoś z długiego ogona; preferencja archetypów. */
export function wybierzAutora(s: StanGry, ziarno: number, k: Klub, los: Los, pref: Partial<Record<Archetyp, number>> = {}, unikaj: Set<string> = new Set(), lokalnaGrupa = false): Autor {
  let best: Autor | null = null, bw = -1;
  for (let i = 0; i < 9; i++) {
    const n = los.szansa(0.62) ? los.int(0, STALI - 1) : STALI + los.int(0, 99999);
    const a = autorKibic(s, ziarno, k, n, undefined, lokalnaGrupa);
    if (unikaj.has(a.klucz)) continue;
    const w = (pref[a.archetyp] ?? 1) * (0.5 + los.f());
    if (w > bw) { bw = w; best = a; }
  }
  return best ?? autorKibic(s, ziarno, k, STALI + los.int(100000, 999999), undefined, lokalnaGrupa);
}

/** Kibic rywala (łagodne docinki — bez obrażania). */
export function autorRywala(s: StanGry, ziarno: number, rywal: Klub, los: Los): Autor {
  const a0 = autorKibic(s, ziarno, rywal, STALI + los.int(0, 99999), "rywal");
  const a = { ...a0, os: { ...a0.os, gwara: null, gwaraSila: 0 } }; // gwara regionu gracza nie pasuje do kibica z innego miasta
  return a.nick.includes(slug(rdzenKlubu(rywal))) ? a : { ...a, nick: los.z([`${slug(rdzenKlubu(rywal))}_fan`, `${slug(rdzenKlubu(rywal))}${2025 - a.wiek}`, `Gość_z_${slug(rywal.miasto)}`.replace("ś", "s"), `${slug(a.imie)}_${slug(rdzenKlubu(rywal))}`]) };
}

/** Profil oficjalny klubu jako autor. */
export function autorKlub(s: StanGry, k: Klub): Autor {
  const dna = haszDna(`spol:klub:${k.id}`);
  const os = osobowoscOsoby(s, "kierownik", dna, { poziom: k.poziom });
  return {
    klucz: `klub:${k.id}`, nick: k.nazwa, podpis: k.poziom <= 4 ? "oficjalny profil klubu" : "profil klubu (prowadzi kierownik drużyny)", imie: k.nazwa, nazwisko: "", plec: "M", wiek: 40, dna,
    archetyp: "admin", os, styl: { bezOgonkow: false, caps: false, emoji: k.poziom <= 3 ? 0.4 : 0.6, wykrzykniki: 0.4, male: false }, awatar: "🛡", oficjalny: true, weryfikowany: k.poziom <= 3, klubId: k.id,
  };
}

/** Admin lokalnej grupy mieszkańców. */
export function autorAdmin(s: StanGry, ziarno: number, k: Klub): Autor {
  const a = autorKibic(s, ziarno, k, 0, "admin", true);
  return { ...a, podpis: "administrator grupy", awatar: "📌" };
}

/** Nazwa konta w serwisie Kibicownik — JEDYNE miejsce, które dodaje „@” (zawsze dokładnie jeden: slug usuwa znaki spoza
 *  liter i cyfr, także „@” z wejścia). Nie doklejać drugiego „@” w miejscu użycia (2.0.6: „@@patrykropela” w nagłówku). */
export const handle = (t: string) => "@" + slug(t).toLowerCase().slice(0, 24);
export { slug, bezPl, kap };
