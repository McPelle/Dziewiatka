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

export function skladyMeczu(s: StanGry, m: MeczLive): SkladOdgrywacza[] {
  const out: SkladOdgrywacza[] = [];
  for (const [sd, z] of [[0, m.dom], [1, m.gosc]] as const) {
    const sloty = przydzielSloty(s, z.naBoisku, z.formacja);
    for (const { slot, id } of sloty) {
      if (!id) continue;
      const zaw = s.zawodnicy[id]; if (!zaw) continue;
      const d = detale(zaw), b = budowaZawodnika(zaw);
      out.push({ id, sd, slot, bramkarz: slot === "BR", profil: profilZAtrybutow((k) => d[IDX[k as KluczUm]], b) });
    }
  }
  return out;
}

/** Klucz minuty (ziarno odgrywacza) — mecz, połowa, minuta (jak plan minuty w dotychczasowym 3D). */
export const kluczMinuty = (m: MeczLive) => `${m.dom.klubId}|${m.gosc.klubId}|${m.polowa}|${m.min}`;

/** Jedna minuta silnika + wejście dla odgrywacza (przyrost statystyk między migawkami). */
export function nastepnaMinuta(s: StanGry, m: MeczLive, widziani: ReadonlySet<string> = new Set()): { wejscie: WejscieMinuty; koniec: boolean; przed: MigawkaStatystyk } {
  const przed = migawka(m), nk = m.kartki.length, pD = m.staty.posD, pN = m.staty.posN;
  const klucz = kluczMinuty(m);
  krokMinuty(s, m);
  const po = migawka(m);
  const zmiana = widziani.size > 0 && [...m.dom.naBoisku, ...m.gosc.naBoisku].some((id) => !widziani.has(id));
  const nowi = zmiana ? skladyMeczu(s, m).filter((z) => !widziani.has(z.id)) : [];
  const strona = (klubId: string) => (klubId === m.dom.klubId ? "dom" as const : "gosc" as const);
  const wejscie: WejscieMinuty = {
    sek: m.sekwencjaKonca && m.sekwencjaKonca.sek.length ? m.sekwencjaKonca.sek : m.sekwencja, klucz,
    delta: roznica(przed, po), kartki: m.kartki.slice(nk).map((k) => ({ id: k.id, sd: strona(k.klubId), typ: k.typ, opis: k.opis })),
    nowi: nowi.length ? nowi : undefined, blok: m.blok, pos: m.staty.posN > pN ? (m.staty.posD - pD) / (m.staty.posN - pN) : undefined, naBoisku: new Set([...m.dom.naBoisku, ...m.gosc.naBoisku]),
  };
  return { wejscie, koniec: m.koniec, przed };
}

/** Ids, które odgrywacz już zna (na boisku i zeszli) — do wykrycia wchodzących z ławki. */
export const znani = (o: Odgrywacz) => new Set([...o.ciala.keys(), ...o.zeszli.map((c) => c.id)]);

export function odgrywaczMeczu(s: StanGry, m: MeczLive, o: Partial<OpcjeOdgrywacza> = {}) {
  return new Odgrywacz({ sklady: skladyMeczu(s, m), ziarno: o.ziarno ?? kluczMinuty(m), tryb: o.tryb ?? "skrot", pogoda: o.pogoda, efektywny: o.efektywny });
}
