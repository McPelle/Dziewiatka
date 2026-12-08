// PLAN REKLAM NA STADIONIE (czysta logika, bez three.js) — które umowy sponsorskie klubu widać na obiekcie i na jakich
// nośnikach: naming rights (napis na dachu/elewacji + pylon), nazwa trybuny, bandy (LED / statyczne / banery na płocie),
// maty „3D” za bramkami, ścianka do wywiadów, belka telebimu, rękaw tunelu, oparcia wiat ławek rezerwowych.
// Rozmieszczenie umów bierze z generatorReklamStroju (rozmiescUmowy: miejsca stadionu wg typu umowy i zasad rozgrywek),
// więc reklama znika ze stadionu razem z wygaśnięciem umowy (umowyKlubu: tylko sezonDo ≥ sezon) i pojawia się po podpisie.
// Zasady (komentarze, nie UI):
//   • przepisy gry IFAB, Reguła 1.13: reklama stojąca ≥ 1 m od linii bocznej, od linii bramkowej co najmniej na głębokość
//     siatki i ≥ 1 m od siatki; żadnych reklam na bramkach, siatkach, chorągiewkach i w polu gry (maty kładzie się za linią),
//   • UEFA (faza ligowa i dalej): stadion „czysty” — klubowe bandy, ścianki i tunel zasłonięte, nośniki partnerów UEFA,
//   • STS Puchar Polski od 1/4 finału: wszystkie powierzchnie reklamowe w dyspozycji PZPN,
//   • Ekstraklasa / Betclic 1.–3. Liga: część czasu na bandach LED i tablica centralna 6 × 1 m dla sponsorów ligi.
import type { Klub, SponsorTyp, StanGry } from "../types";
import { reklamyStroju, type Ekspozycja } from "../generatorReklamStroju";
import type { MeczOpis } from "../generatorNaszywek/typy";

export type RodzajNosnika = "dach" | "elewacja" | "pylon" | "trybuna" | "mata" | "scianka" | "telebim" | "tunel" | "lawka";
export interface NosnikReklamy { rodzaj: RodzajNosnika; /** napis/marka (wariant prawny, np. 0,0%) */ sponsor: string; /** ścianka: kilka marek */ sponsorzy?: string[]; typ?: SponsorTyp }
export type RodzajBand = "LED" | "statyczne" | "banery" | "brak";
export interface PlanReklamStadionu {
  nosniki: NosnikReklamy[];
  bandy: { rodzaj: RodzajBand; /** marki z umów klubu na bandach (kolejność: najcenniejsze najpierw) */ lista: string[] };
  /** stadion „czysty” (UEFA, PP od 1/4) — opis dla UI */ czysty?: string;
  /** czas bandy LED / tablica dla ligi */ ledLigi?: string;
  zasady: string[];
  /** umowy podpisane, ale jeszcze bez nośnika (np. zgłoszenie wzoru, brak trybuny) */ bezNosnika: string[];
}

/** Rodzaj band wg szczebla i obiektów (telebim = system LED). */
export function rodzajBand(klub: Pick<Klub, "poziom" | "obiekty">): RodzajBand {
  if (klub.poziom <= 3 || (klub.obiekty?.telebim ?? 0) > 0) return "LED";
  if (klub.poziom <= 6) return "statyczne";
  return "banery";
}

const ZASADY_STALE = [
  "Bandy stoją co najmniej 1 m od linii bocznej, a za bramką dalej niż sięga siatka i co najmniej 1 m od niej.",
  "Na bramkach, siatkach i chorągiewkach nie wolno umieszczać żadnych reklam ani herbów.",
  "Maty reklamowe kładzie się na trawie za linią bramkową — z kamery głównej wyglądają jak stojące bandy.",
];

/** Plan reklam stadionu `klub` na mecz `mecz` (null = mecz ligowy / zwykły dzień). Dla klubu gracza — jego umowy;
 *  dla klubów AI — wymyślone marki z generatora (umowyKlubu). */
export function planReklamStadionu(s: Pick<StanGry, "ligi" | "kluby" | "sezon" | "mojKlub"> & { sponsorzy?: StanGry["sponsorzy"] } | null, klub: Klub, mecz: MeczOpis = null): PlanReklamStadionu {
  const pusty: PlanReklamStadionu = { nosniki: [], bandy: { rodzaj: rodzajBand(klub), lista: [] }, zasady: ZASADY_STALE, bezNosnika: [] };
  if (!s || !s.kluby?.[klub.id]) return pusty;
  let eksp: Ekspozycja[] = [], czysty: string | undefined, ledLigi: string | undefined;
  try { const r = reklamyStroju(s, mecz, klub.id); eksp = r.ekspozycja; czysty = r.zasady.stadion.czysty; ledLigi = r.zasady.stadion.ledLigi; } catch { return pusty; }
  const gdzie = (e: Ekspozycja) => [e.miejsce, ...e.dodatkowe];
  const nosniki: NosnikReklamy[] = [], bandy: string[] = [], bez: string[] = [];
  const naming = eksp.find((e) => gdzie(e).includes("naming") && e.typ === "stadionowy");
  if (naming) { nosniki.push({ rodzaj: klub.pojemnosc >= 3000 ? "dach" : "elewacja", sponsor: naming.napis, typ: naming.typ }); if (klub.poziom <= 5 || klub.pojemnosc >= 3000) nosniki.push({ rodzaj: "pylon", sponsor: naming.napis, typ: naming.typ }); } // niżej: sama tablica z nazwą obiektu na budynku
  for (const e of eksp.filter((x) => gdzie(x).includes("trybuna")).slice(0, 1)) nosniki.push({ rodzaj: "trybuna", sponsor: e.napis, typ: e.typ });
  const tablica = eksp.find((e) => gdzie(e).includes("tablica")); if (tablica) nosniki.push({ rodzaj: "telebim", sponsor: tablica.napis, typ: tablica.typ });
  const glowny = eksp.find((e) => e.typ === "glowny"); if (glowny && klub.poziom <= 3 && !czysty) nosniki.push({ rodzaj: "mata", sponsor: glowny.napis, typ: glowny.typ });
  const scianka = eksp.filter((e) => gdzie(e).includes("scianka")).map((e) => e.napis);
  if (scianka.length) nosniki.push({ rodzaj: "scianka", sponsor: scianka[0], sponsorzy: scianka.slice(0, 6) });
  for (const e of eksp.filter((x) => gdzie(x).includes("tunel")).slice(0, 1)) nosniki.push({ rodzaj: "tunel", sponsor: e.napis, typ: e.typ });
  for (const e of eksp.filter((x) => gdzie(x).includes("lawki")).slice(0, 2)) nosniki.push({ rodzaj: "lawka", sponsor: e.napis, typ: e.typ });
  for (const e of eksp) if (gdzie(e).includes("bandyLED") || gdzie(e).includes("banery")) bandy.push(e.napis);
  for (const e of eksp) if (!e.naStroju && e.miejsce === "program") bez.push(e.napis);
  const zasady = [...ZASADY_STALE];
  if (czysty) zasady.unshift(`Stadion „czysty”: ${czysty}.`);
  if (ledLigi) zasady.push(`Liga: ${ledLigi}.`);
  return { nosniki: czysty ? [] : nosniki, bandy: { rodzaj: czysty ? "brak" : rodzajBand(klub), lista: czysty ? [] : [...new Set(bandy)] }, czysty, ledLigi, zasady, bezNosnika: bez };
}

/** Opis do UI: gdzie na stadionie widać daną markę. */
export const NAZWA_NOSNIKA: Record<RodzajNosnika, string> = {
  dach: "napis z nazwą stadionu na dachu trybuny", elewacja: "nazwa obiektu na elewacji", pylon: "pylon przy wejściu", trybuna: "nazwa trybuny",
  mata: "maty 3D za bramkami", scianka: "ścianka do wywiadów", telebim: "belka nad telebimem", tunel: "rękaw tunelu", lawka: "wiaty ławek rezerwowych",
};
