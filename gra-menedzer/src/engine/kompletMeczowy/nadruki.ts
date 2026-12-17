import { przyNowejGrze } from "../resetModulow";
// Komplet meczowy — numery i nazwiska na koszulkach wg szczebla rozgrywek (realia polskiej piłki).
//
//  • Ekstraklasa — numery stałe 1–99 i nazwiska obowiązkowe (regulamin strojów Ekstraklasy S.A.).
//  • Betclic 1./2./3. Liga — Podręcznik marketingowy PZPN 2025/26 art. 6: numery 1–99 przypisane na cały sezon (ust. 8–9),
//    numer na plecach 25–35 cm (ust. 10), na prawej nogawce 10–12 cm (ust. 11), nazwisko OBOWIĄZKOWE nad numerem, wielkimi
//    literami 5,5–7,5 cm, w kolorze numeru (ust. 13–16); dopuszczalne imię albo pseudonim.
//  • Ligi ZPN (IV liga → klasa C) — Uchwała PZPN IX/140 § 11: zawodnicy MUSZĄ mieć ponumerowane koszulki zgodnie z protokołem,
//    stałe numery tylko ZALECANE; nazwisk nikt nie wymaga. W praktyce: IV liga — większość klubów z nazwiskami i stałymi
//    numerami, okręgówka — część, klasy A/B/C — zwykle same numery 1–18 z kompletu (koszulki „po kolei”, numer z protokołu).
// Wybór dla klubu deterministyczny z (klub, sezon) — zmienia się dopiero z nowym kompletem (awans = nowe koszulki z nazwiskami).
export type ZasadaNumerow = "stale" | "meczowe";
export interface NadrukiDruzyny {
  nazwiska: boolean; numery: ZasadaNumerow; /** zakres numerów */ zakres: [number, number];
  /** numer na spodenkach */ numerSpodenki: boolean; opis: string; pewnosc: "V" | "gra"; zrodlo: string;
}
const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const u = (t: string) => (h32(t) % 10000) / 10000;

/** Szczebel „praktyczny” z poziomu i nazwy ligi (poziomy ZPN różnią się między województwami). */
export function szczebelNadrukow(poziom: number, nazwaLigi?: string): "ekstraklasa" | "centralna" | "iv" | "v" | "okregowa" | "a" | "b" {
  const n = (nazwaLigi ?? "").toLowerCase();
  if (poziom <= 1) return "ekstraklasa";
  if (poziom <= 4) return "centralna";
  if (/klasa\s*[bc]\b|\bb[- ]klasa|\bc[- ]klasa/.test(n)) return "b";
  if (/klasa\s*a\b|\ba[- ]klasa/.test(n)) return "a";
  if (/okręgow|okregow/.test(n)) return "okregowa";
  if (/\bv liga|5\. liga/.test(n)) return "v";
  if (poziom === 5) return "iv";
  return poziom === 6 ? "okregowa" : poziom === 7 ? "a" : "b";
}

/** Nadruki drużyny w sezonie (klub, rozgrywki ligowe klubu). Puchar/sparing — te same koszulki co w lidze. */
export function nadrukiDruzyny(klubId: string, sezon: number, poziom: number, nazwaLigi?: string): NadrukiDruzyny {
  const sz = szczebelNadrukow(poziom, nazwaLigi);
  if (sz === "ekstraklasa" || sz === "centralna")
    return { nazwiska: true, numery: "stale", zakres: [1, 99], numerSpodenki: true, pewnosc: "V", zrodlo: "pmBetclic2526",
      opis: sz === "ekstraklasa" ? "numery stałe 1–99 i nazwiska nad numerem (obowiązek)" : "numery przypisane na cały sezon (1–99), nazwisko nad numerem obowiązkowe, numer na prawej nogawce" };
  // ligi ZPN: prawdopodobieństwo nazwisk i stałych numerów maleje ze szczeblem (stałe dla klubu i sezonu)
  const P: Record<typeof sz, [number, number]> = { iv: [0.7, 0.85], v: [0.45, 0.65], okregowa: [0.3, 0.55], a: [0.1, 0.3], b: [0.03, 0.15] } as Record<typeof sz, [number, number]>;
  const [pN, pS] = P[sz];
  const nazwiska = u(`nadruki:${klubId}:${sezon}:n`) < pN, stale = nazwiska || u(`nadruki:${klubId}:${sezon}:s`) < pS;
  const numerSpodenki = sz === "iv" || u(`nadruki:${klubId}:${sezon}:sp`) < 0.4;
  const opis = `${stale ? "stałe numery" : "numery 1–18 z kompletu wg protokołu"}${nazwiska ? ", nazwiska na plecach" : ", bez nazwisk"}${numerSpodenki ? "" : ", spodenki bez numeru"} — w lidze ZPN nazwiska nie są wymagane (obowiązkowe tylko ponumerowane koszulki zgodnie z protokołem)`;
  return { nazwiska, numery: stale ? "stale" : "meczowe", zakres: stale ? [1, 99] : [1, 18], numerSpodenki, pewnosc: "gra", zrodlo: "ix140", opis };
}

// ——— rejestr zawodników → nadruki (sceny 3D, które znają tylko id zawodnika: generatorUbioru → ui/ubior3d) ———
const REJESTR = new Map<string, NadrukiDruzyny>();
przyNowejGrze(() => REJESTR.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (nadruki wg id zawodnika)
/** Rejestruje nadruki dla składu drużyny (wołane przy budowie stroju meczu — ui/naszywkiObraz.strojMeczu). */
export function rejestrujNadruki(ids: readonly string[] | undefined, n: NadrukiDruzyny) {
  if (!ids) return;
  if (REJESTR.size > 4000) REJESTR.clear(); // pamięć ograniczona: kilka składów naraz wystarcza
  for (const id of ids) REJESTR.set(id, n);
}
/** Nadruki zawodnika (z ostatnio zbudowanego stroju jego drużyny) albo undefined. */
export function nadrukiZawodnika(id: string): NadrukiDruzyny | undefined { return REJESTR.get(id); }

/** Numery dla kadry meczowej bez stałej numeracji z danych (reprezentacje rywali): numer z powołania, jeśli jest 1–99 i
 *  jeszcze wolny; reszta — bramkarze 1, 12, 23 (zwyczaj turniejów UEFA/FIFA: nr 1 dla bramkarza), pozostali najniższe wolne.
 *  Wynik bez powtórzeń (dawniej „nr ?? kolejność” dawało dublety, np. kolejność 7 i nr 7 z powołania). Numer 1 nigdy u zawodnika z pola. */
export function numeryKadry(lista: readonly { nr?: number; poz?: string }[]): number[] {
  const zajete = new Set<number>(); const out: (number | undefined)[] = lista.map((z) => {
    const n = z.nr;
    // P2 (audyt nadruków N08): numer 1 tylko dla bramkarza — „1” z danych powołania u zawodnika z pola (np. kadry U21 Austrii,
    // U19 Czarnogóry) dostaje numer wolny jak pozostali, a „1” czeka na bramkarza
    if (n === 1 && z.poz != null && z.poz !== "BR") return undefined;
    if (n != null && Number.isInteger(n) && n >= 1 && n <= 99 && !zajete.has(n)) { zajete.add(n); return n; } return undefined;
  });
  const wolnyBez1 = (pref: number[]) => { for (const p of pref) if (!zajete.has(p)) { zajete.add(p); return p; } for (let n = 2; n <= 99; n++) if (!zajete.has(n)) { zajete.add(n); return n; } return 99; };
  const wolny = (pref: number[]) => { for (const p of pref) if (!zajete.has(p)) { zajete.add(p); return p; } for (let n = 1; n <= 99; n++) if (!zajete.has(n)) { zajete.add(n); return n; } return 99; };
  lista.forEach((z, i) => { if (out[i] == null && z.poz === "BR") out[i] = wolny([1, 12, 23, 13, 22, 30]); });
  lista.forEach((z, i) => { if (out[i] == null && z.poz !== "BR") out[i] = wolnyBez1([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20, 21, 24, 25, 26]); });
  return out as number[];
}

/** Numery na koszulkach w meczu (łatka 1.15 — mecz 3D, podgląd składu): numery STAŁE → numer zawodnika z kadry (bez dubli —
 *  numeryKadry); numery MECZOWE (ligi ZPN bez stałej numeracji, uchwała PZPN IX/140 § 11: koszulki ponumerowane zgodnie
 *  z protokołem) → komplet 1–18 wg protokołu: bramkarz pierwszej jedenastki 1, pozostali z jedenastki 2–11 w kolejności
 *  protokołu, rezerwowi od 12 (rezerwowy bramkarz — pierwszy wolny od 12, zwyczajowo 12). Zwraca mapę id → numer. */
export function numeryMeczowe(n: Pick<NadrukiDruzyny, "numery" | "zakres"> | undefined, start: readonly string[], lawka: readonly string[], kadra: (id: string) => { numer?: number; poz?: string } | undefined): Map<string, number> {
  const out = new Map<string, number>();
  const ids = [...start, ...lawka.filter((x) => !start.includes(x))];
  if (!n || n.numery === "stale") {
    const nr = numeryKadry(ids.map((id) => { const z = kadra(id); return { nr: z?.numer, poz: z?.poz }; }));
    ids.forEach((id, i) => out.set(id, nr[i]));
    return out;
  }
  const brS = start.find((id) => kadra(id)?.poz === "BR");
  if (brS) out.set(brS, 1);
  let nr = 2;
  for (const id of start) if (id !== brS) out.set(id, Math.min(n.zakres[1], nr++));
  nr = Math.max(12, nr);
  for (const id of lawka) if (!out.has(id)) out.set(id, nr <= n.zakres[1] ? nr++ : n.zakres[1]);
  return out;
}

/** Czy zawodnik nosi śliniak (przód pod kołnierzykiem) w tych rozgrywkach (łatka 1.15 — mecz 3D per zawodnik).
 *  STS Puchar Polski i Superpuchar: logo rozgrywek ze znakiem sponsora-bukmachera — nie u niepełnoletnich (generatorNaszywek,
 *  ustawa o grach hazardowych). Betclic 1.–3. Liga 2026/27: podręcznik nie zawiera zakazu dla niepełnoletnich (w 2025/26 był). */
export function sliniakUZawodnika(rodzaj: string, wiek: number | undefined): boolean {
  if ((rodzaj === "pucharPolski" || rodzaj === "superpuchar") && (wiek ?? 99) < 18) return false;
  return true;
}
