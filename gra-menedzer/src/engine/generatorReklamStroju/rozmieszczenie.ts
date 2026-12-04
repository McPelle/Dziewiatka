// Rozmieszczenie WSZYSTKICH sponsorów klubu (np. 17 umów) na meczu: TOP sponsorzy na koszulkę wg ważności umowy i miejsc
// dozwolonych w rozgrywkach TEGO meczu, reszta → stadion (naming, nazwa trybuny, bandy LED, banery, ścianka konferencyjna,
// tablica wyników, tunel, tablice przy ławkach) i program meczowy. Sponsor, który traci koszulkę w danym meczu (UEFA, PP),
// dostaje zastępczą ekspozycję i trafia na listę „utraconych” (klauzula umowy — wycena.ts).
import type { Klub, SponsorTyp, StanGry } from "../types";
import { konfliktySponsorow, type KonfliktBranzowy } from "../generatorBrandinguLig/konflikty";
import { rozgrywkiMeczu } from "../generatorNaszywek/rozgrywki";
import type { MeczOpis, Rozgrywki } from "../generatorNaszywek/typy";
import { umowyKlubu, type UmowaSponsora } from "./sponsorzyKlubu";
import { MIEJSCA_STROJU, prawoReklamy, zasadyReklam, type MiejsceEkspozycji, type MiejsceStadionu, type MiejsceStroju, type ZasadyReklam } from "./zasady";
import { WAGA_EKSPOZYCJI } from "./wycena";

export interface Ekspozycja { nazwa: string; /** nazwa na nośniku (np. wariant 0,0%) */ napis: string; typ: SponsorTyp; wartosc: number; miejsce: MiejsceEkspozycji; dodatkowe: MiejsceStadionu[]; naStroju: boolean; powod: string; waga: number }
export type SponsorzyNaStroju = Partial<Record<MiejsceStroju, string>> & { producent?: string };

export interface ReklamyStroju {
  rozgrywki: Rozgrywki;
  zasady: ZasadyReklam;
  /** gotowe do malujProjekt (wzorStroju): miejsce → napis sponsora */ naKoszulce: SponsorzyNaStroju;
  /** każda umowa klubu z miejscem ekspozycji */ ekspozycja: Ekspozycja[];
  /** umowy, które w wersji ligowej są na koszulce, a w TYM meczu nie (UEFA/PP) — klauzula */ utraceni: Ekspozycja[];
  /** umowy niedozwolone prawem (tytoń, mocny alkohol) */ zablokowani: { nazwa: string; powod: string }[];
  konflikty: KonfliktBranzowy[];
}

/** Preferowane miejsce na koszulce wg typu umowy (sponsor kupił konkretne miejsce). */
const MIEJSCE_TYPU: Partial<Record<SponsorTyp, MiejsceStroju[]>> = { glowny: ["piers"], rekaw: ["rekaw"], plecy: ["plecyGora", "plecyDol"], spodenki: ["spodenki"] };
const KLUCZOWI = new Set<SponsorTyp>(["glowny", "techniczny", "stadionowy"]);
const NA_STROJ = new Set<SponsorTyp>(["glowny", "techniczny", "stadionowy", "rekaw", "plecy", "spodenki", "napoje", "medyczny", "motoryzacyjny", "finansowy", "bukmacher", "medialny", "akademia"]);
/** Miejsca na stadionie wg typu umowy (pierwsze = główne). */
const STADION_TYPU: Record<SponsorTyp, MiejsceStadionu[]> = {
  glowny: ["bandyLED", "scianka", "tablica"], techniczny: ["bandyLED", "scianka"], stadionowy: ["naming", "bandyLED"], producent: ["program"],
  rekaw: ["bandyLED", "banery"], plecy: ["bandyLED", "banery"], spodenki: ["banery", "lawki"],
  bandy: ["bandyLED", "banery"], telebim: ["tablica", "bandyLED"], trybuna: ["trybuna", "banery"],
  napoje: ["lawki", "banery"], medyczny: ["tunel", "lawki"], motoryzacyjny: ["banery", "bandyLED"], finansowy: ["bandyLED", "scianka"],
  bukmacher: ["bandyLED", "banery"], medialny: ["scianka", "tablica"], akademia: ["tunel", "program"],
  tytularny: ["bandyLED", "scianka"], treningowy: ["scianka", "program"], przewoznik: ["banery", "program"], // generatorSponsorow (poza strojem meczowym)
};

function dostepneStadionu(z: ZasadyReklam, k?: Partial<Pick<Klub, "obiekty" | "pojemnosc" | "poziom">>): Set<MiejsceStadionu> {
  const m = new Set<MiejsceStadionu>(["program", "naming"]);
  if (z.stadion.czysty) return new Set(["program"]); // stadion „czysty” — klubowe nośniki zasłonięte, zostaje program meczowy
  if (z.stadion.bandy) { m.add("banery"); m.add("lawki"); m.add("tunel"); if ((k?.obiekty?.telebim ?? 0) > 0 || (k?.poziom ?? 9) <= 3) m.add("bandyLED"); }
  if ((k?.obiekty?.telebim ?? 0) > 0 || (k?.poziom ?? 9) <= 4) m.add("tablica");
  if ((k?.pojemnosc ?? 0) >= 1000) m.add("trybuna");
  if (z.stadion.scianka && (k?.poziom ?? 9) <= 6) m.add("scianka");
  return m;
}

/** Rozmieszcza listę umów wg zasad rozgrywek. */
export function rozmiescUmowy(lista: UmowaSponsora[], z: ZasadyReklam, klub?: Partial<Pick<Klub, "obiekty" | "pojemnosc" | "poziom">>): Omit<ReklamyStroju, "rozgrywki" | "zasady" | "utraceni" | "konflikty"> {
  const naKoszulce: SponsorzyNaStroju = {}; const eksp: Ekspozycja[] = []; const zablokowani: { nazwa: string; powod: string }[] = [];
  const prod = lista.find((x) => x.typ === "producent"); if (prod) naKoszulce.producent = prod.nazwa;
  const wolne = new Set<MiejsceStroju>(z.miejsca);
  const uzyte = new Set<string>();
  const legalne = lista.filter((x) => { const pr = prawoReklamy(x.nazwa); if (!pr.dozwolona) { zablokowani.push({ nazwa: x.nazwa, powod: pr.powod! }); return false; } return true; });
  const napis = (x: UmowaSponsora) => prawoReklamy(x.nazwa).wariant ?? x.nazwa;
  let przod = 0, tyl = 0;
  const przodM = new Set<MiejsceStroju>(["piers"]), tylM = new Set<MiejsceStroju>(["plecyGora", "plecyDol", "kark"]);
  const daj = (m: MiejsceStroju, x?: UmowaSponsora, powod = "") => {
    if (!x || !wolne.has(m) || uzyte.has(x.nazwa) || x.typ === "producent" || !NA_STROJ.has(x.typ)) return false;
    if (przodM.has(m) && przod >= z.maxPrzod) return false; if (tylM.has(m) && tyl >= z.maxTyl) return false;
    wolne.delete(m); uzyte.add(x.nazwa); naKoszulce[m] = napis(x); if (przodM.has(m)) przod++; if (tylM.has(m)) tyl++;
    eksp.push({ nazwa: x.nazwa, napis: napis(x), typ: x.typ, wartosc: x.wartosc, miejsce: m, dodatkowe: [], naStroju: true, powod, waga: WAGA_EKSPOZYCJI[m] });
    return true;
  };
  const kandydaci = legalne.filter((x) => NA_STROJ.has(x.typ));
  // 1. pierś: sponsor główny, a bez niego — najcenniejszy kluczowy partner
  daj("piers", kandydaci.find((x) => x.typ === "glowny") ?? [...kandydaci].sort((a, b) => b.wartosc - a.wartosc)[0], "sponsor główny — najcenniejsza umowa");
  // 2. miejsca wykupione wprost
  for (const x of [...kandydaci].sort((a, b) => b.wartosc - a.wartosc)) for (const m of MIEJSCE_TYPU[x.typ] ?? []) if (daj(m, x, "miejsce wykupione w umowie")) break;
  // 3. reszta miejsc: kluczowi, potem branżowi — wg wartości umowy (UEFA: rękaw tylko sponsor z koszulki krajowej — kandydaci są nimi)
  const reszta = kandydaci.filter((x) => !uzyte.has(x.nazwa)).sort((a, b) => (KLUCZOWI.has(b.typ) ? 1 : 0) - (KLUCZOWI.has(a.typ) ? 1 : 0) || b.wartosc - a.wartosc);
  for (const m of MIEJSCA_STROJU) if (wolne.has(m)) { const x = reszta.find((y) => !uzyte.has(y.nazwa)); if (x) daj(m, x, "wolne miejsce — wg wartości umowy"); }
  // 4. stadion i program — wszyscy pozostali (i dodatkowe nośniki sponsorów z koszulki)
  const dost = dostepneStadionu(z, klub);
  const zajete = new Map<MiejsceStadionu, number>();
  const POJ: Record<MiejsceStadionu, number> = { naming: 1, trybuna: 4, bandyLED: 12, banery: 10, scianka: 6, tablica: 2, tunel: 2, lawki: 2, program: 99 };
  for (const x of [...legalne].filter((y) => y.typ !== "producent").sort((a, b) => b.wartosc - a.wartosc)) {
    const pref = STADION_TYPU[x.typ].filter((m) => dost.has(m) && (zajete.get(m) ?? 0) < POJ[m] && (m !== "naming" || x.typ === "stadionowy") && (m !== "trybuna" || x.typ === "trybuna"));
    const e = eksp.find((y) => y.nazwa === x.nazwa);
    if (e) { e.dodatkowe = [...pref.slice(0, 1), "program"]; for (const m of e.dodatkowe) zajete.set(m, (zajete.get(m) ?? 0) + 1); continue; }
    const m = pref[0] ?? "program"; zajete.set(m, (zajete.get(m) ?? 0) + 1);
    eksp.push({ nazwa: x.nazwa, napis: napis(x), typ: x.typ, wartosc: x.wartosc, miejsce: m, dodatkowe: m === "program" ? [] : ["program"], naStroju: false, powod: NA_STROJ.has(x.typ) ? "brak wolnego miejsca na stroju w tych rozgrywkach" : "umowa stadionowa", waga: WAGA_EKSPOZYCJI[m] });
  }
  return { naKoszulce, ekspozycja: eksp, zablokowani };
}

type StanReklam = Pick<StanGry, "ligi" | "kluby" | "sezon" | "mojKlub"> & { sponsorzy?: StanGry["sponsorzy"] };

/** API: reklamy na stroju klubu `klubId` w meczu `mecz` (MeczLive / nazwa rozgrywek / opis) + ekspozycja wszystkich umów. */
export function reklamyStroju(s: StanReklam, mecz: MeczOpis, klubId: string): ReklamyStroju {
  const r = rozgrywkiMeczu(s, mecz, klubId);
  return reklamyDlaRozgrywek(s, r, klubId);
}

export function reklamyDlaRozgrywek(s: StanReklam, r: Rozgrywki, klubId: string): ReklamyStroju {
  const k = s.kluby[klubId];
  const lista = k ? umowyKlubu(s, k) : [];
  const z = zasadyReklam(r);
  const wynik = rozmiescUmowy(lista, z, k);
  // utraceni: na koszulce w wersji ligowej, w tym meczu — nie
  let utraceni: Ekspozycja[] = [];
  if (r.rodzaj !== "liga" && r.rodzaj !== "baraz") {
    const lig = rozmiescUmowy(lista, zasadyReklam({ ...r, rodzaj: "liga", cwiercfinalPlus: false, fazaUefa: undefined }), k);
    const tu = new Set(wynik.ekspozycja.filter((e) => e.naStroju).map((e) => e.nazwa));
    utraceni = lig.ekspozycja.filter((e) => e.naStroju && !tu.has(e.nazwa));
  }
  return { rozgrywki: r, zasady: z, ...wynik, utraceni, konflikty: konfliktySponsorow(r, lista) };
}

export { umowyKlubu };
