// G61 (sesja 3, 2.1.27) — warstwa danych PRAWDZIWYCH osób Futsal Ekstraklasy 2026/27 (src/data/kadryFutsalFE.ts). Czysta funkcja: nic nie
// zapisuje w stanie gry i nie losuje (Math.random / losFP — brak), więc świat 11 × 11, jego losowania i stare kariery się nie zmieniają.
// Podłączenie do kadr lig (kadryLigiFP), protokołu i sceny 3D — następny krok (plan G61: 2.2.0).
// • Stałe id: „fe26:<drużyna>:<osoba>” (slug bez znaków diakrytycznych) — to samo w każdej karierze (4 kariery 1:1, jedno źródło).
// • Ta sama osoba co w bazie 11 × 11: prawdziwy zawodnik świata (realny) o tym samym imieniu i nazwisku ORAZ tej samej dacie urodzenia →
//   używamy jego id (bez drugiej osoby). Sam imiennik bez zgodnej daty to inna osoba. Stan 25.12.2026: 0 połączeń na 270.
// • Imię = pierwszy wyraz zapisu ze strony, nazwisko = reszta (zapis ze strony bez poprawek). Pozycje hali → kategorie silnika: BR → BR,
//   ROZ → OBR, SKR → POM, PIV → NAP; brak pozycji → POM. Wygląd (DNA) — hasz id; siła — przy podłączeniu (MODEL, źródła nie podają).
// • Juniorzy poniżej 18 lat (prawdziwe osoby) — w danych są, do kadr meczowych trafiają dopiero od 18 lat (zasada gry: bez twarzy juniorów).
import type { StanGry, Zawodnik, Pozycja } from "../types";
import { KADRY_FE, type ZawodnikKadryFE } from "../../data/kadryFutsalFE";

export interface OsobaRealnaFP { id: string; druzyna: string; zrodlo: ZawodnikKadryFE; imie: string; nazwisko: string; poz: Pozycja; dataUr?: string; kraj?: string; dna: number; /** id osoby świata 11 × 11 (ta sama osoba) */ polaczonyZ?: string }

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const bezZnakow = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L");
export const slugFP = (t: string) => bezZnakow(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const klucz = (imie: string, nazwisko: string) => bezZnakow(`${imie} ${nazwisko}`).toLowerCase().replace(/\s+/g, " ").trim();
const POZ: Record<string, Pozycja> = { BR: "BR", ROZ: "OBR", SKR: "POM", PIV: "NAP" };
/** Zapis kraju ze strony → nazwa kraju w grze (data/narodowosci.ts); pozostałe bez zmian. */
const KRAJ_GRY: Record<string, string> = { "Capo Verde": "Republika Zielonego Przylądka" };

/** Wiek w dniu `dzien` (ISO) z daty „RRRR-MM-DD”. */
export function wiekNaDzien(ur: string, dzien: string): number { const [r, m, d] = ur.split("-").map(Number), [R, M, D] = dzien.split("-").map(Number); return R - r - (M < m || (M === m && D < d) ? 1 : 0); }

/** Prawdziwe osoby Futsal Ekstraklasy 2026/27 — deterministycznie, bez zapisu w stanie. `s` tylko do łączenia z bazą 11 × 11. */
export function osobyRealneFE(s?: StanGry): OsobaRealnaFP[] {
  const swiat = new Map<string, Zawodnik[]>();
  if (s) for (const z of Object.values(s.zawodnicy)) if (z.realny && z.dataUr) { const k = klucz(z.imie, z.nazwisko); (swiat.get(k) ?? swiat.set(k, []).get(k)!).push(z); }
  const out: OsobaRealnaFP[] = [];
  for (const K of KADRY_FE) for (const p of K.kadra) {
    const sl = p.nazwa.trim().split(/\s+/); const imie = sl[0], nazwisko = sl.slice(1).join(" ") || sl[0];
    const id = `fe26:${slugFP(K.druzyna)}:${slugFP(p.nazwa)}`; const dataUr = p.ur ? p.ur.split("-").reverse().join(".") : undefined;
    const ten = dataUr ? (swiat.get(klucz(imie, nazwisko)) ?? []).filter((z) => z.dataUr === dataUr) : [];
    out.push({ id, druzyna: K.druzyna, zrodlo: p, imie, nazwisko, poz: POZ[p.poz ?? ""] ?? "POM", ...(dataUr ? { dataUr } : {}), ...(p.kraj ? { kraj: KRAJ_GRY[p.kraj] ?? p.kraj } : {}),
      dna: h32(`dna|${id}`), ...(ten.length === 1 ? { polaczonyZ: ten[0].id } : {}) });
  }
  return out;
}
