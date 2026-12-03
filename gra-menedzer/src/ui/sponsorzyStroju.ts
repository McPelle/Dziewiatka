// Rozmieszczenie sponsorów na stroju meczowym (czysty TypeScript — bez three.js).
// Zasada (jak w polskiej piłce): przód klatki — sponsor główny (strategiczny); kolejne miejsca: rękaw, plecy nad numerem,
// plecy pod numerem, spodenki, tył karku. Sponsor, który wykupił konkretne miejsce (typ „rekaw”, „plecy”, „spodenki”),
// dostaje je w pierwszej kolejności; pozostałe miejsca zajmują kluczowi partnerzy wg wartości umowy (najpierw kluczowi:
// techniczny, stadionowy, potem partnerzy branżowi). Gdy wszyscy się nie mieszczą — wypadają najmniej wartościowi.
// Producent strojów to osobne logo (pierś, naprzeciw herbu), nie zajmuje miejsca sponsora.
// Klub gracza — z prawdziwych umów (s.sponsorzy); kluby AI — deterministycznie z nazwy klubu (fikcyjne marki z gry).
import type { Klub, Sponsor, SponsorTyp, StanGry } from "../engine/types";
import { LOKALNI, PRODUCENCI, SPONSORZY_NAZWY } from "../engine/sezon";

export type MiejsceSponsora = "piers" | "rekaw" | "plecyGora" | "plecyDol" | "spodenki" | "kark";
export const MIEJSCA_SPONSOROW: MiejsceSponsora[] = ["piers", "rekaw", "plecyGora", "plecyDol", "spodenki", "kark"];
export type SponsorzyStroju = Partial<Record<MiejsceSponsora, string>> & { producent?: string };

const NA_STROJ: SponsorTyp[] = ["glowny", "techniczny", "stadionowy", "rekaw", "plecy", "spodenki", "napoje", "medyczny", "motoryzacyjny", "finansowy", "bukmacher", "medialny", "akademia"];
const KLUCZOWI = new Set<SponsorTyp>(["glowny", "techniczny", "stadionowy"]);

/** Rozmieszcza listę umów na miejscach stroju. */
export function rozmiescSponsorow(lista: Pick<Sponsor, "nazwa" | "typ" | "wartosc">[]): SponsorzyStroju {
  const w: SponsorzyStroju = {};
  const producent = lista.find((x) => x.typ === "producent"); if (producent) w.producent = producent.nazwa;
  const kandydaci = lista.filter((x) => NA_STROJ.includes(x.typ));
  const uzyte = new Set<string>();
  const daj = (m: MiejsceSponsora, sp?: Pick<Sponsor, "nazwa">) => { if (sp && !w[m] && !uzyte.has(sp.nazwa)) { w[m] = sp.nazwa; uzyte.add(sp.nazwa); } };
  // 1. przód: sponsor główny, a bez niego — najcenniejszy kluczowy partner
  const glowny = kandydaci.find((x) => x.typ === "glowny") ?? [...kandydaci].sort((a, b) => b.wartosc - a.wartosc)[0];
  daj("piers", glowny);
  // 2. miejsca wykupione wprost
  daj("rekaw", kandydaci.find((x) => x.typ === "rekaw"));
  const plecy = kandydaci.filter((x) => x.typ === "plecy").sort((a, b) => b.wartosc - a.wartosc);
  daj("plecyGora", plecy[0]); daj("plecyDol", plecy[1]);
  daj("spodenki", kandydaci.find((x) => x.typ === "spodenki"));
  // 3. reszta: kluczowi partnerzy, potem branżowi — wg wartości umowy
  const reszta = kandydaci.filter((x) => !uzyte.has(x.nazwa)).sort((a, b) => (KLUCZOWI.has(b.typ) ? 1 : 0) - (KLUCZOWI.has(a.typ) ? 1 : 0) || b.wartosc - a.wartosc);
  for (const m of MIEJSCA_SPONSOROW) if (!w[m]) daj(m, reszta.find((x) => !uzyte.has(x.nazwa)));
  return w;
}

const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
/** Sponsorzy na stroju klubu: klub gracza — umowy; kluby AI — stałe fikcyjne marki z nazwy (niższe ligi: mniej sponsorów). */
export function sponsorzyStroju(s: Pick<StanGry, "mojKlub" | "sezon"> & { sponsorzy?: Sponsor[] } | null | undefined, klub: Pick<Klub, "id" | "nazwa" | "poziom">): SponsorzyStroju {
  if (s && klub.id === s.mojKlub) return rozmiescSponsorow((s.sponsorzy ?? []).filter((x) => x.sezonDo >= s.sezon));
  const h = hasz("stroj:" + klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, ""));
  const p = klub.poziom ?? 5;
  const ile = p <= 1 ? 5 : p <= 2 ? 4 : p <= 4 ? 3 : p <= 6 ? 2 : h % 10 < 4 ? 0 : 1;
  const pula = p <= 5 ? SPONSORZY_NAZWY : LOKALNI; // nazwy z gry (fikcyjne firmy z ofert sponsorskich)
  const lista: Pick<Sponsor, "nazwa" | "typ" | "wartosc">[] = [];
  const typy: SponsorTyp[] = ["glowny", "rekaw", "plecy", "techniczny", "spodenki", "plecy"];
  for (let i = 0; i < ile; i++) { const n = pula[(h + i * 7) % pula.length]; if (!lista.some((x) => x.nazwa === n)) lista.push({ nazwa: n, typ: typy[i], wartosc: 100 - i * 10 }); }
  if (p <= 8) lista.push({ nazwa: PRODUCENCI[(h >>> 5) % PRODUCENCI.length], typ: "producent", wartosc: 0 });
  return rozmiescSponsorow(lista);
}

/** Klucz listy sponsorów (do pamięci podręcznej obrazów strojów: zmiana sponsorów = nowy obraz). */
export function kluczSponsorow(sp: SponsorzyStroju | undefined): string {
  if (!sp) return "";
  return [...MIEJSCA_SPONSOROW, "producent" as const].map((m) => sp[m] ?? "").join("~");
}
