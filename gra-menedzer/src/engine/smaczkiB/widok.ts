// Smaczki B (2.0.6) — selektor widoku (UI obu trybów). Bez zapisu w stanie (poza leniwym osobaB przy akcjach).
import type { StanGry } from "../types";
import { dataB, klubZ, osobaBOdczyt, pelne } from "./stan";
import { swietaSezonu, PLANY_PRZERWY } from "./kalendarz";
import { SPEC, ofertyTrenerow } from "./trener";
import { kursDostepny, WIEK_KURSU } from "./kursy";
import { NAZWA_FORMY, formaDomyslna, pasek } from "./podatki";
import { kategoriaKadryWoj, rankingWoj, zpnWoj } from "./kadryWoj";
import { orzeczeniaZawodnika } from "./dyscyplina";
import { historiaTestow } from "./testy";
import { miejsceWAutokarze } from "./wyjazdy";
import { popularnoscLokalna } from "./sponsorzy";
import { RYTUALY, MAKS_RYTUALOW, sila } from "./rytualy";
import { grupySzatni } from "./szatnia";
import { OPCJE_PO35, WIEK_PO35, mozeTrenowacDzieci } from "./po35";
import { porownanieOfert } from "./oferty";
import { ZASADY_B } from "./zasady";
import { stanB } from "./stan";

/** Zasady do pokazania graczowi — bez pól z pochodzeniem (te zostają w kodzie i README). */
export const zasadyDoUI = (punkt?: number) => ZASADY_B.filter((z) => punkt == null || z.punkt === punkt).map((z) => ({ kod: z.kod, punkt: z.punkt, tresc: z.tresc, model: z.pewnosc === "model" }));

export function widokZyciaB(s: StanGry, zid: string) {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const o = osobaBOdczyt(s, zid);
  const k = klubZ(s, z);
  const kasa = k ? stanB(s).kasaDruzyny[k.id] : undefined;
  const forma = o?.podatki?.forma ?? formaDomyslna(s, z);
  const brutto = Math.round((z.pensja ?? 0) * 4);
  let oferty: ReturnType<typeof porownanieOfert> | null = null; try { oferty = porownanieOfert(s, zid); } catch { oferty = null; }
  return {
    imie: pelne(z), wiek: z.wiek, data: dataB(s),
    log: o?.log ?? [],
    kalendarz: { swieta: swietaSezonu(s.sezon), przerwa: o?.przerwa, plany: PLANY_PRZERWY },
    oboz: { teraz: o?.oboz, archiwum: o?.obozy ?? [] },
    trener: { aktualny: o?.trener, spec: o?.trener ? SPEC[o.trener.spec].nazwa : undefined, oferty: o?.ofertyTrenera?.length ? o.ofertyTrenera : ofertyTrenerow(s, z), historia: o?.historiaTrenerow ?? [] },
    kurs: { wToku: o?.kurs, dostepny: kursDostepny(s, z), uprawnienia: o?.uprawnienia ?? [], wiekMin: WIEK_KURSU },
    podatki: { forma, nazwaFormy: NAZWA_FORMY[forma], formy: NAZWA_FORMY, symulacja: pasek(z, forma, brutto, { brutto: 0, zus: 0 }), bruttoMies: brutto, stan: o?.podatki },
    kadraWoj: { kat: kategoriaKadryWoj(s, z), zpn: zpnWoj(k?.woj).mian, ranking: (() => { try { return rankingWoj(s, z); } catch { return null; } })(), stan: o?.kadraWoj },
    dyscyplina: { stan: o?.dysc, orzeczenia: orzeczeniaZawodnika(s, zid), kartki: z.kartki ?? 0, pauza: z.zawieszenie ?? 0 },
    testy: historiaTestow(o),
    wyjazdy: { lista: o?.wyjazdy ?? [], miejsce: o?.miejsceAutokar ?? miejsceWAutokarze(s, z) },
    oferty,
    sponsorzy: { umowy: o?.sponsorzy ?? [], oferty: o?.ofertySponsorow ?? [], popularnosc: popularnoscLokalna(s, z) },
    rytualy: { moje: (o?.rytualy ?? []).map((r) => ({ ...r, ...RYTUALY[r.id] })), katalog: Object.entries(RYTUALY).map(([id, r]) => ({ id, ...r })), maks: MAKS_RYTUALOW, sila: o ? Math.round(sila(o) * 10) / 10 : 0 },
    szatnia: { konflikty: o?.konflikty ?? [], grupy: k ? grupySzatni(s, k.id).map((g) => ({ ...g, nazwiska: g.czlonkowie.map((c) => pelne(s.zawodnicy[c] ?? {})), moja: g.czlonkowie.includes(zid) })) : [], kasa: kasa?.saldo ?? 0, wplywy: kasa?.wplywy ?? [] },
    po35: { prog: WIEK_PO35, stan: o?.po35, opcje: OPCJE_PO35, dzieciOk: o ? mozeTrenowacDzieci(o) : false },
    zasady: zasadyDoUI(),
  };
}
export type WidokZyciaB = NonNullable<ReturnType<typeof widokZyciaB>>;
