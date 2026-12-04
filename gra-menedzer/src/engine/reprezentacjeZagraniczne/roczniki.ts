// Roczniki kadr reprezentacji rywali w KAŻDYM sezonie gry (dynamicznie, od daty gry) — ta sama reguła co kadry PZPN
// (generatorReprezentacji/dane.ts: KADRY[kat].rocznik):
//  • U-X (U-20 … U-15) w sezonie Y/Y+1: urodzeni od 1.01.(Y+1−X) — ME U-19/U-17 (UEFA), MŚ U-20/U-17 (FIFA), turnieje rozwojowe U-16/U-15;
//  • U-21: cykl dwuletni ME U-21 — eliminacje od roku C (nieparzysty) → urodzeni od 1.01.(C−21);
//  • gra w STARSZEJ kategorii jest dozwolona — granica tylko od góry (nikt za stary).
// Dane (kadry.ts) są czyste dla sezonu startowego 2026/27 (scripts/reprezentacje-zagraniczne/mlodziez.py). Przy kolejnych sezonach:
//  1) zawodnik, który przerósł kategorię, przechodzi do najbliższej starszej kategorii kraju (U-15 → U-16 → U-17 → U-18 → U-19 → U-20 →
//     U-21 → A), jeśli ma w niej miejsce i mieści się rocznikiem; inaczej wypada z kadr;
//  2) kadra z mniej niż MIN zawodnikami jest uzupełniana GENEROWANYMI zawodnikami właściwego rocznika — osoby wymyślone (nigdy pełne
//     imię i nazwisko prawdziwej osoby): imię i nazwisko złożone z imion i nazwisk RÓŻNYCH zawodników tej federacji (jak generowani
//     asystenci sędziów UEFA, generatorSedziow/uefa.ts), zapas — pula narodowości gry (data/narodowosci.ts). Trwałe id
//     `repz-gen:kraj:rocznik:n` → ten sam chłopak rok później gra w starszej kategorii, DNA z id (engine/dna.ts).
// W danych zawodnik bez znanej daty, ale z aktualnego powołania kategorii, ma w polu daty sam rok („RRRR” — rocznik kategorii).
import { KADRY } from "../generatorReprezentacji/dane";
import { narodowoscKraju } from "../../data/narodowosci";
import { Los } from "../generatorSwiata/los";
import type { KatZ, WierszZ } from "../../data/reprezentacje-zagraniczne/typy";

export const KOLEJNOSC_KAT: KatZ[] = ["U15", "U16", "U17", "U18", "U19", "U20", "U21", "A"];
/** Najmniejsza liczba zawodników kadry (poniżej — uzupełnienie generowanymi). */
export const MIN_KADRA = 20;
const MAKS = (k: KatZ) => (k === "A" ? 26 : 23);

/** Sezon, dla którego zebrano dane (kadry.ts) — gra startuje w okresie przygotowawczym (czerwiec 2026) sezonu 2026/27. */
export const SEZON_DANYCH = 2026;
/** Rok jesieni sezonu kadr (lipiec–czerwiec: turnieje finałowe czerwca należą do rocznika kończącego się sezonu) dla daty RRRR-MM-DD;
 *  daty sprzed startu gry (czerwiec 2026, okres przygotowawczy) — sezon startowy 2026/27. */
export const sezonZDaty = (dzis: string) => { const r = Number(dzis.slice(0, 4)), m = Number(dzis.slice(5, 7)); return Math.max(SEZON_DANYCH, m >= 7 ? r : r - 1); };
/** Najstarszy dopuszczony rocznik kategorii w sezonie rJ/rJ+1 (A — brak granicy). */
export const najstarszyRocznik = (kat: KatZ, rJ: number): number | null => KADRY[kat].rocznik(rJ);
/** Rocznik zawodnika z pola daty („RRRR-MM-DD” albo sam rok „RRRR”); brak — undefined. */
export const rocznikWiersza = (d: string | undefined): number | undefined => (d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : undefined);
/** Czy rocznik mieści się w kategorii (zawodnik bez daty — tylko w kadrze A). */
export const miesciSie = (kat: KatZ, rok: number | undefined, rJ: number) => { const L = najstarszyRocznik(kat, rJ); return L == null || (rok != null && rok >= L); };

export interface WpisKadry { w: WierszZ; zKat?: KatZ; generowany?: boolean; id?: string }

const bez = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
/** tożsamość zawodnika: nazwisko + pełna data (ta sama osoba z różnych źródeł bywa z innym zapisem imienia); bez dnia — z imieniem */
const klucz = (w: WierszZ) => (/^\d{4}-\d{2}-\d{2}$/.test(w[4]) ? `${bez(w[3])}|${w[4]}` : `${bez(w[2]).split(" ")[0]}|${bez(w[3])}|${w[4] || ""}`);
const POZ_CEL: Record<string, number> = { BR: 3, OBR: 7, POM: 6, NAP: 4 };
const POZ_KOLEJ = ["BR", "OBR", "POM", "NAP", "OBR", "POM", "NAP", "OBR", "POM", "BR", "OBR", "POM", "NAP", "OBR", "POM", "OBR", "POM", "NAP", "BR", "OBR"] as const;

/** Pula imion i nazwisk federacji (prawdziwi zawodnicy wszystkich kategorii) + zbiór pełnych nazw (do wykluczenia). */
function pulaNazw(kraj: string, kd: Partial<Record<KatZ, WierszZ[]>>) {
  const imiona: string[] = [], nazwiska: string[] = [], pelne = new Set<string>();
  for (const ws of Object.values(kd)) for (const w of ws ?? []) {
    pelne.add(bez(`${w[2]} ${w[3]}`));
    if (w[2] && w[3] && !/\s/.test(w[3]) && w[3].length > 2) { imiona.push(w[2].split(" ")[0]); nazwiska.push(w[3]); }
  }
  const n = narodowoscKraju(kraj);
  if (imiona.length < 8 && n?.imiona.length) { imiona.push(...n.imiona); nazwiska.push(...n.nazwiska); }
  return { imiona: [...new Set(imiona)].sort(), nazwiska: [...new Set(nazwiska)].sort(), pelne };
}

/** Kluby krajowe federacji (z kadr) — dla generowanych juniorów (akademie klubów kraju). */
function klubyKraju(kd: Partial<Record<KatZ, WierszZ[]>>, kod: string | undefined): string[] {
  const out = new Map<string, number>();
  for (const k of ["U21", "U20", "U19", "U18", "U17", "U16", "U15", "A"] as KatZ[]) for (const w of kd[k] ?? []) if (w[5] && (!kod || w[6] === kod)) out.set(w[5], (out.get(w[5]) ?? 0) + 1);
  return [...out.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map((x) => x[0]).slice(0, 12);
}

/** Generowany zawodnik federacji (osoba wymyślona): ten sam (kraj, rocznik, n) → zawsze ta sama osoba. */
export function generowanyZawodnik(kraj: string, kod: string | undefined, rocznik: number, n: number, pula: ReturnType<typeof pulaNazw>, kluby: string[]): { id: string; w: WierszZ } {
  const id = `repz-gen:${kraj}:${rocznik}:${n}`;
  const los = new Los("repz-gen", kraj, rocznik, n);
  let imie = "", nazwisko = "";
  for (let p = 0; p < 30 && pula.imiona.length && pula.nazwiska.length; p++) {
    const a = los.z(pula.imiona), b = los.z(pula.nazwiska);
    if (!pula.pelne.has(bez(`${a} ${b}`))) { imie = a; nazwisko = b; break; }
  }
  if (!nazwisko) { imie = "—"; nazwisko = `Zawodnik ${n + 1}`; }
  const poz = POZ_KOLEJ[n % POZ_KOLEJ.length];
  const data = `${rocznik}-${String(los.int(1, 12)).padStart(2, "0")}-${String(los.int(1, 28)).padStart(2, "0")}`;
  const klub = kluby.length ? kluby[los.int(0, kluby.length - 1)] : "";
  return { id, w: [0, poz, imie, nazwisko, data, klub, klub ? kod ?? "" : "", 0, 0, 0, 0, 0] };
}

/** Kadry kraju w sezonie rJ: bez nikogo za starego, z awansami przerośniętych i uzupełnieniem generowanymi.
 *  `istniejace` — kategorie kraju (kraje.ts: r.kategorie). Wynik deterministyczny. */
export function kadrySezonu(kraj: string, kod: string | undefined, kd: Partial<Record<KatZ, WierszZ[]>>, istniejace: KatZ[], rJ: number): Partial<Record<KatZ, WpisKadry[]>> {
  const kat = KOLEJNOSC_KAT.filter((k) => istniejace.includes(k));
  const out: Partial<Record<KatZ, WpisKadry[]>> = {};
  const zajete = new Set<string>();
  for (const k of kat) { out[k] = []; }
  const przerosli: { k: KatZ; w: WierszZ }[] = [];
  for (const k of kat) for (const w of kd[k] ?? []) {
    if (!w[3] || (zajete.has(klucz(w)) && out[k]!.some((x) => klucz(x.w) === klucz(w)))) continue; // bez nazwiska / dubel w źródle
    if (miesciSie(k, rocznikWiersza(w[4]), rJ)) { out[k]!.push({ w }); zajete.add(klucz(w)); } else if (rocznikWiersza(w[4]) != null) przerosli.push({ k, w });
  }
  for (const { k, w } of przerosli) {
    if (zajete.has(klucz(w))) continue;
    const rok = rocznikWiersza(w[4]);
    for (const k2 of kat.slice(kat.indexOf(k) + 1)) {
      if (!miesciSie(k2, rok, rJ) || out[k2]!.length >= MAKS(k2)) continue;
      if (k2 === "A" && (rok == null || rJ - rok > 23)) break; // do kadry A tylko ci, którzy właśnie przerośli U-21 (stare listy — wypadają)
      out[k2]!.push({ w: [w[0], w[1], w[2], w[3], w[4], w[5], w[6], w[7], w[8], -1, -1, 0], zKat: k }); zajete.add(klucz(w)); break;
    }
  }
  const pula = pulaNazw(kraj, kd); const kluby = klubyKraju(kd, kod);
  for (const k of kat) {
    const lista = out[k]!;
    if (lista.length >= MIN_KADRA || (k === "A" && lista.length >= 18)) continue;
    const L = najstarszyRocznik(k, rJ);
    const ile: Record<string, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 };
    for (const x of lista) if (x.w[1]) ile[x.w[1]]++;
    // rocznik generowanych: najstarszy kategorii (U-21: trzy roczniki cyklu; A: 23–31 lat)
    const roczniki = k === "A" ? [rJ - 23, rJ - 25, rJ - 27, rJ - 29, rJ - 24, rJ - 26] : k === "U21" ? [L!, L! + 1, L! + 2] : [L!];
    for (let proby = 0; lista.length < MIN_KADRA && proby < 400; proby++) {
      const rocznik = roczniki[proby % roczniki.length]; const nn = Math.floor(proby / roczniki.length);
      const g = generowanyZawodnik(kraj, kod, rocznik, nn, pula, kluby);
      const poz = g.w[1];
      const brak = Object.keys(POZ_CEL).some((p) => ile[p] < Math.round((POZ_CEL[p] * MIN_KADRA) / 20));
      if (brak && ile[poz] >= Math.round((POZ_CEL[poz] * MIN_KADRA) / 20)) continue;
      if (zajete.has(klucz(g.w))) continue;
      lista.push({ w: g.w, generowany: true, id: g.id }); zajete.add(klucz(g.w)); ile[poz]++;
    }
  }
  return out;
}
