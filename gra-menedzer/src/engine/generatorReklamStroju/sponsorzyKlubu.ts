// Lista umów sponsorskich klubu do rozmieszczenia: klub gracza — prawdziwe umowy (s.sponsorzy, aktywne w sezonie);
// kluby AI — stałe, wymyślone marki deterministycznie z nazwy klubu (te same co dawniej w ui/sponsorzyStroju.ts).
import { LOKALNI, PRODUCENCI, SPONSORZY_NAZWY } from "../sezon";
import { nazwaSponsoraGen } from "../poprawkiGracza/nazwySponsorow";
import type { Klub, Sponsor, SponsorTyp, StanGry } from "../types";

export type UmowaSponsora = Pick<Sponsor, "nazwa" | "typ" | "wartosc">;
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };

export function umowyKlubu(s: (Pick<StanGry, "mojKlub" | "sezon"> & { sponsorzy?: Sponsor[] }) | null | undefined, klub: Pick<Klub, "id" | "nazwa" | "poziom">): UmowaSponsora[] {
  if (s && klub.id === s.mojKlub) return (s.sponsorzy ?? []).filter((x) => x.sezonDo >= s.sezon && x.umowa?.zgloszenie?.stan !== "oczekuje"); // generatorSponsorow: nowy sponsor na koszulce dopiero po zatwierdzeniu wzoru stroju
  const h = hasz("stroj:" + klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, ""));
  const p = klub.poziom ?? 5;
  const ile = p <= 1 ? 5 : p <= 2 ? 4 : p <= 4 ? 3 : p <= 6 ? 2 : h % 10 < 4 ? 0 : 1;
  const pula = p <= 5 ? SPONSORZY_NAZWY : LOKALNI;
  const lista: UmowaSponsora[] = [];
  const typy: SponsorTyp[] = ["glowny", "rekaw", "plecy", "techniczny", "spodenki", "plecy"];
  const uzyte = new Set<string>(); const gen = (t: SponsorTyp, i: number) => t === "techniczny" ? nazwaSponsoraGen("producent", uzyte, `ai|${klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "")}|tech${i}`) : p <= 5 ? nazwaSponsoraGen(t, uzyte, `ai|${klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "")}|${i}`) : pula[(h + i * 7) % pula.length]; // wyżej: wymyślone marki z generatora (poprawkiGracza); niżej lokalne firmy
  for (let i = 0; i < ile; i++) { const n = gen(typy[i], i); if (!lista.some((x) => x.nazwa === n)) lista.push({ nazwa: n, typ: typy[i], wartosc: 100 - i * 10 }); }
  // kluby AI wyżej: także partnerzy stadionowi (bandy/telebim/program) — wymyślone marki z tej samej puli
  if (p <= 4) for (const [i, t] of (["bandy", "napoje", "medialny"] as SponsorTyp[]).entries()) { const n = gen(t, 31 + i); if (!lista.some((x) => x.nazwa === n)) lista.push({ nazwa: n, typ: t, wartosc: 40 - i * 5 }); }
  if (p <= 8) lista.push({ nazwa: nazwaSponsoraGen("producent", uzyte, `ai|${klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "")}|stroje`), typ: "producent", wartosc: 0 }); void PRODUCENCI; void SPONSORZY_NAZWY;
  return lista;
}
