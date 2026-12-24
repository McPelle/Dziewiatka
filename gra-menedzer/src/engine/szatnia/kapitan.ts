// Szatnia (2.0.1) — opaska kapitana: głosowanie drużyny (każdy zawodnik głosuje na kandydata wg oceny kapitańskiej z
// engine/kapitanowie i swojej relacji z nim) albo decyzja trenera. Wynik trafia do wspólnej hierarchii (ustawKapitana), więc
// opaska w meczu, profil i ekran składu czytają to samo. Głosowanie zarządza gracz-menedzer (ekran kapitanów) albo trener AI
// klubu (asystent AUTO / kariera zawodnika — na starcie sezonu). Jeden kapitan, wice i 3. kapitan — zawsze różne osoby.
import type { StanGry } from "../types";
import { hierarchiaKapitanow, NAZWA_ROLI, ocenaKapitanska, rankingKapitanski, rolaKapitana, utrwalKapitanow } from "../kapitanowie";
import { imieINazwisko } from "../odmiana";
import { scenkaWyborow } from "../generatorRozmow/szatnia";
import type { WyboryKapitana } from "./typy";
import { relacja, zmienRelacje } from "./relacje";
import { dzienGry, kadraKlubu, los, stanSzatni } from "./stan";

/** Głosowanie drużyny na kapitana (deterministyczne: ziarno = klub, sezon, dzień). Ustawia hierarchię [kapitan, wice, 3.]. */
export function wyboryKapitana(s: StanGry, klubId: string, ktoZarzadzil: "trener" | "gracz" = "trener"): WyboryKapitana {
  const kadra = kadraKlubu(s, klubId);
  const kandydaci = rankingKapitanski(s, klubId).slice(0, 6);
  const glosy = new Map<string, number>(kandydaci.map((id) => [id, 0]));
  const oc = new Map(kandydaci.map((id) => [id, ocenaKapitanska(s, s.zawodnicy[id], klubId).wynik]));
  const r = los("wybory", klubId, s.sezon, dzienGry(s));
  for (const v of kadra) {
    let naj: string | null = null, max = -Infinity;
    for (const c of kandydaci) {
      if (c === v.id) continue;
      const w = (oc.get(c) ?? 0) + relacja(s, v.id, c) * 0.25 + (r() - 0.5) * 8;
      if (w > max) { max = w; naj = c; }
    }
    if (naj) { glosy.set(naj, (glosy.get(naj) ?? 0) + 1); zmienRelacje(s, v.id, naj, 1); }
  }
  const lista = [...glosy.entries()].map(([id, g]) => ({ id, glosy: g })).sort((a, b) => b.glosy - a.glosy || (oc.get(b.id) ?? 0) - (oc.get(a.id) ?? 0) || a.id.localeCompare(b.id));
  const hier = lista.slice(0, 3).map((x) => x.id);
  (s.kapitanowie ??= {})[klubId] = hier;
  if (klubId === s.mojKlub) s.kapitan = hier[0] ?? null;
  const wynik: WyboryKapitana = { sezon: s.sezon, licznik: dzienGry(s), glosy: lista, hierarchia: [...utrwalKapitanow(s, klubId)], ktoZarzadzil }; // kopia: zapis nie dzieli tablicy z s.kapitanowie (po wczytaniu byłyby to dwie różne — sesja 2)
  if (klubId === s.mojKlub) { try { wynik.przemowa = scenkaWyborow(s, klubId, lista).map((l) => l.tekst); } catch { /* bez scenki */ } }
  stanSzatni(s).wybory[klubId] = wynik;
  if (ktoZarzadzil === "gracz") stanSzatni(s).kapitanRecznie[klubId] = s.sezon;
  return wynik;
}

/** Gracz-menedzer sam wybrał kapitanów (ekran kapitanów) — trener AI/asystent nie zarządza w tym sezonie głosowania. */
export function oznaczRecznyWyborKapitana(s: StanGry, klubId: string) { stanSzatni(s).kapitanRecznie[klubId] = s.sezon; }

/** Start sezonu: gdy drużynę prowadzi trener AI / asystent AUTO (a gracz nie ustalił kapitanów ręcznie) — głosowanie w szatni. */
export function kapitanNaSezon(s: StanGry): WyboryKapitana | null {
  const kid = s.mojKlub; if (!kid || !s.kluby[kid]) return null;
  if (!s.taktyka.auto) return null;
  if ((s.szatnia?.kapitanRecznie[kid] ?? -1) >= s.sezon - 1 && !s.karieraZawodnika) return null;
  const w = s.szatnia?.wybory[kid];
  if (w && w.sezon === s.sezon) return null;
  return wyboryKapitana(s, kid, "trener");
}

export interface StatusKapitanski { rola: number; nazwa: string | null; hierarchia: { id: string; nazwisko: string; rola: string }[]; ocena: number; miejsceWRankingu: number; powody: string[]; glosy: number | null; wybory: WyboryKapitana | null }

/** Status kapitański zawodnika (selektor). */
export function statusKapitanski(s: StanGry, zid: string): StatusKapitanski {
  const z = s.zawodnicy[zid]; const kid = z?.klubId ?? s.mojKlub;
  const h = hierarchiaKapitanow(s, kid); const rola = rolaKapitana(s, kid, zid);
  const oc = ocenaKapitanska(s, z, kid);
  const w = s.szatnia?.wybory[kid] ?? null;
  return {
    rola, nazwa: rola >= 0 ? NAZWA_ROLI[rola] : null,
    hierarchia: h.map((id, i) => ({ id, nazwisko: imieINazwisko(s.zawodnicy[id]), rola: NAZWA_ROLI[i] })),
    ocena: Math.round(oc.wynik), miejsceWRankingu: rankingKapitanski(s, kid).indexOf(zid) + 1, powody: oc.powody,
    glosy: w ? (w.glosy.find((g) => g.id === zid)?.glosy ?? 0) : null, wybory: w,
  };
}
