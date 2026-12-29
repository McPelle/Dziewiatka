// Most silnik ↔ nowy mecz 3D: z MeczLive + StanGry składa wejście odgrywacza (składy z profilem ciała, minuta: sekwencja,
// przyrost statystyk, kartki, blok). Ten sam most w scenie (MeczGrany3D) i w laboratorium (scripts/mecz3d) — jeden organizm.
import { przydzielSloty } from "../../engine/mecz";
import { krokMinuty, type MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { detale, IDX, type KluczUm } from "../../engine/umiejetnosci";
import { budowaZawodnika } from "../../engine/budowaGra";
import { migawka, roznica, type MigawkaStatystyk } from "../three/mechanika/plan";
import { profilZAtrybutow } from "./rdzen/ciala";
import { Odgrywacz, type OpcjeOdgrywacza, type SkladOdgrywacza, type WejscieMinuty } from "./rdzen/odgrywacz";
import { decyzjeTicku, type MigawkaSwiata } from "../../engine/aiZawodnika3d";
import { aiSedziowDlaRdzenia, kontekstMinuty, type MigawkaSedziow } from "../../engine/aiSedziow3d";
import { planZespolu } from "../../engine/taktykaZespolu/plan";
import { rozegranieRoznego } from "../../engine/taktykaZespolu/sfg";
import { planCieszynkiGola } from "./cieszynkaGola";
import { charakterBramkarza } from "../three/realizm3d/stylGry";

export function skladyMeczu(s: StanGry, m: MeczLive): SkladOdgrywacza[] {
  const out: SkladOdgrywacza[] = [];
  for (const [sd, z] of [[0, m.dom], [1, m.gosc]] as const) {
    const sloty = przydzielSloty(s, z.naBoisku, z.formacja);
    for (const { slot, id } of sloty) {
      if (!id) continue;
      const zaw = s.zawodnicy[id]; if (!zaw) continue;
      const d = detale(zaw), b = budowaZawodnika(zaw);
      out.push({ id, sd, slot, bramkarz: slot === "BR", profil: profilZAtrybutow((k) => d[IDX[k as KluczUm]], b, zaw.atrybuty) });
    }
  }
  return out;
}

/** Klucz minuty (ziarno odgrywacza) — mecz, połowa, minuta (jak plan minuty w dotychczasowym 3D). */
export const kluczMinuty = (m: MeczLive) => `${m.dom.klubId}|${m.gosc.klubId}|${m.polowa}|${m.min}`;

/** Jedna minuta silnika + wejście dla odgrywacza (przyrost statystyk między migawkami). */
/** Stan przed krokiem silnika (do policzenia przyrostów minuty). */
export interface PrzedMinuta { przed: MigawkaStatystyk; nk: number; pD: number; pN: number; klucz: string }
export function przedMinuta(m: MeczLive): PrzedMinuta { return { przed: migawka(m), nk: m.kartki.length, pD: m.staty.posD, pN: m.staty.posN, klucz: kluczMinuty(m) }; }
/** Wejście odgrywacza po kroku silnika (krokMinuty wywołał ktoś: ten most albo ekran meczu na żywo). */
export function wejscieMinuty(s: StanGry, m: MeczLive, p: PrzedMinuta, widziani: ReadonlySet<string> = new Set()): WejscieMinuty {
  const po = migawka(m);
  const zmiana = widziani.size > 0 && [...m.dom.naBoisku, ...m.gosc.naBoisku].some((id) => !widziani.has(id));
  const nowi = zmiana ? skladyMeczu(s, m).filter((z) => !widziani.has(z.id)) : [];
  const strona = (klubId: string) => (klubId === m.dom.klubId ? "dom" as const : "gosc" as const);
  return {
    sek: m.sekwencjaKonca && m.sekwencjaKonca.sek.length ? m.sekwencjaKonca.sek : m.sekwencja, klucz: p.klucz,
    delta: roznica(p.przed, po), kartki: m.kartki.slice(p.nk).map((k) => ({ id: k.id, sd: strona(k.klubId), typ: k.typ, opis: k.opis })),
    nowi: nowi.length ? nowi : undefined, blok: m.blok, pos: m.staty.posN > p.pN ? (m.staty.posD - p.pD) / (m.staty.posN - p.pN) : undefined, posMeczu: m.staty.posN > 0 ? m.staty.posD / m.staty.posN : undefined, naBoisku: new Set([...m.dom.naBoisku, ...m.gosc.naBoisku]),
  };
}
export function nastepnaMinuta(s: StanGry, m: MeczLive, widziani: ReadonlySet<string> = new Set()): { wejscie: WejscieMinuty; koniec: boolean; przed: MigawkaStatystyk } {
  const p = przedMinuta(m);
  krokMinuty(s, m);
  return { wejscie: wejscieMinuty(s, m, p, widziani), koniec: m.koniec, przed: p.przed };
}

/** Ids, które odgrywacz już zna (na boisku i zeszli) — do wykrycia wchodzących z ławki. */
export const znani = (o: Odgrywacz) => new Set([...o.ciala.keys(), ...o.zeszli.map((c) => c.id)]);

/** AI zawodnika sesji 6 (engine/aiZawodnika3d) podpięte do rdzenia: migawka rdzenia uzupełniona o dane drużyn i minuty z MeczLive. */
export function aiSesji6(s: StanGry, m: MeczLive, graczSd?: 0 | 1) {
  const wyjscieBr = new Map<string, number>(); // raz na bramkarza (umiejętności nie zmieniają się w meczu)
  return (mig: MigawkaSwiata) => {
    const dr = [m.dom, m.gosc] as const;
    mig.min = m.min; mig.polowa = m.polowa; mig.ziarno = `${kluczMinuty(m)}`;
    mig.druzyny.forEach((d, i) => { d.klubId = dr[i].klubId; d.formacja = dr[i].formacja; d.nastawienie = dr[i].nastawienie;
      for (const z of d.zawodnicy) { const k = s.zawodnicy[z.id]?.kondycja; if (typeof k === "number") z.kondycja = Math.min(z.kondycja, k);
        if (z.bramkarz) { let w = wyjscieBr.get(z.id); if (w === undefined) { try { w = charakterBramkarza(s.zawodnicy[z.id]).wyjscie; } catch { w = 9; } wyjscieBr.set(z.id, w); } z.wyjscieBr = w; } } }); // 2.2.0: charakter bramkarza
    if (graczSd !== undefined) mig.graczSd = graczSd;
    // rożny: decyzja krótko / dośrodkowanie zapada w rdzeniu przy planie minuty (opcja rozegranieRoznego) i jest już w mig.przepis.krotko
    return decyzjeTicku(s, mig);
  };
}

/** AI zespołu sędziowskiego sesji 6 (engine/aiSedziow3d) dla rdzenia: kontekst minuty (VAR, korzyść, zmiany, doliczony)
 *  z MeczLive; ławki w scenie po stronie z = +34 m (stadion3d) — w układzie rdzenia +1 w 1. połowie, −1 po zmianie stron. */
export function aiSedziow(s: StanGry, m: MeczLive) {
  const ai = { 1: aiSedziowDlaRdzenia(s, m, { stronaLawek: 1 }), [-1]: aiSedziowDlaRdzenia(s, m, { stronaLawek: -1 }) } as Record<number, ReturnType<typeof aiSedziowDlaRdzenia>>;
  let klucz = "", kont: ReturnType<typeof kontekstMinuty> & Pick<MigawkaSedziow, "bramkarzZPilka" | "opoznienie"> = {}, przepNa = (m.przepisy ?? []).length;
  return (mr: MigawkaSedziow & { t0?: number }) => {
    const k = `${m.min}:${m.polowa}`; if (k !== klucz) { klucz = k; try { kont = kontekstMinuty(s, m, mr.t0 ?? mr.t); } catch { kont = {}; }
      // odliczanie sędziego z silnika w tej minucie (Przepis 15.2 / 16.2: 5 s przy wrzucie / rzucie od bramki; Przepis 12: 8 s
      // bramkarza) → migawka sędziów (G6-18, klip sedziaOdliczanie); m.przepisy dopisuje meczNaZywo przy odliczaniu
      const nowe = (m.przepisy ?? []).slice(przepNa); przepNa = (m.przepisy ?? []).length; const t0 = (mr.t0 ?? mr.t) + 1;
      for (const p of nowe) {
        if (p.zawodnikId) kont = { ...kont, bramkarzZPilka: { od: t0, sd: m.dom.naBoisku.includes(p.zawodnikId) ? 0 : 1 } };
        else if (/odlicz/i.test(p.opis ?? "")) kont = { ...kont, opoznienie: { od: t0, rodzaj: /wrzut/i.test(p.opis ?? "") ? "wrzut" : "odBramki" } };
      } }
    return ai[m.polowa === 2 || m.polowa === 4 ? -1 : 1]({ ...mr, ...kont });
  };
}

export function odgrywaczMeczu(s: StanGry, m: MeczLive, o: Partial<OpcjeOdgrywacza> & { aiSesji6?: boolean; graczSd?: 0 | 1; sedziowie?: boolean } = {}) {
  return new Odgrywacz({ sklady: skladyMeczu(s, m), ziarno: o.ziarno ?? kluczMinuty(m), tryb: o.tryb ?? "skrot", pogoda: o.pogoda, efektywny: o.efektywny, ai: o.ai ?? ((o.aiSesji6 ?? true) ? aiSesji6(s, m, o.graczSd) : undefined), // AI zawodnika sesji 6 domyślnie (laboratorium 200 meczów w normie); AI rdzenia — podkład i zapas
    aiSedziow: o.aiSedziow ?? (o.sedziowie ? aiSedziow(s, m) : undefined), rozegranieRoznego: o.rozegranieRoznego ?? rozegranieRoznegoMeczu(s, m),
    // 2.2.0: cieszynka wybrana przez zawodnika i sytuacja meczu; liczone z klucza zagrania (minuta silnika + numer zdarzenia) i listy goli do
    // tej minuty, bez żywego stanu — odtwarzanie z migawki i powtórki bez różnic
    cieszynka: o.cieszynka ?? ((kto: string, klucz: string) => { try { return planCieszynkiGola(s, m, kto, klucz); } catch { return 0; } }),
    ...(o.dyscyplina ? { dyscyplina: o.dyscyplina } : {}), ...(o.podloze ? { podloze: o.podloze } : {}) });
}

/** Rożny krótko wg planu SFG wykonawców (taktykaZespolu/sfg.rozegranieRoznego, G6-30) — deterministycznie z klucza zagrania. */
export function rozegranieRoznegoMeczu(s: StanGry, m: MeczLive) {
  return (sd: 0 | 1, klucz: string): boolean => {
    try { const dr = [m.dom, m.gosc] as const, my = dr[sd], on = dr[1 - sd]; const zz = (ids: string[]) => ids.map((id) => s.zawodnicy[id]).filter(Boolean);
      return rozegranieRoznego(planZespolu(s, my.klubId, zz(my.naBoisku), zz(on.naBoisku)).sfg, klucz) === "krotko"; } catch { return false; }
  };
}
