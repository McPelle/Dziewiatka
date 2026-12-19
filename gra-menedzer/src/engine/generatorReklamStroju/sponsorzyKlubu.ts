// Lista umów sponsorskich klubu do rozmieszczenia: klub gracza — prawdziwe umowy (s.sponsorzy, aktywne w sezonie);
// kluby AI — stałe, wymyślone marki deterministycznie z nazwy klubu (te same co dawniej w ui/sponsorzyStroju.ts).
import { LOKALNI, PRODUCENCI, SPONSORZY_NAZWY } from "../sezon";
import { markaStrojowZPuli, nazwaSponsoraGen } from "../poprawkiGracza/nazwySponsorow";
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
  // 1.6.3: producent strojów AI — umowa 3–5 sezonów; po jej końcu nowy przetarg (zmiana od nowego sezonu, 1 lipca). Okres obejmujący
  // sezon 2026 zachowuje dawną markę (ciągłość zapisów).
  { // 2.11.1 (zasada 1:1): umowa sprzętowa w KAŻDYM klubie, także klasa B i C (dawniej tylko poziom ≤ 8)
    const kl = klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, ""), dl = 3 + (h % 3), faza = (h >>> 3) % dl, okres = (x: number) => Math.floor((x + faza) / dl);
    const nr = okres(s?.sezon ?? 2026), dalej = hasz(`stroje|przedluz|${kl}|${nr}`) % 100 < 40;
    const nrM = dalej ? nr - 1 : nr;
    // P2: od kolejnego przetargu (po okresie z sezonem 2026) co druga umowa AI z katalogu 100 marek strojów (data/producenciStrojow)
    const zKatalogu = nrM !== okres(2026) && hasz(`stroje|katalog|${kl}|${nrM}`) % 2 === 0 ? markaStrojowZPuli(uzyte, `ai|${kl}|stroje|${nrM}`) : null;
    lista.push({ nazwa: zKatalogu ?? nazwaSponsoraGen("producent", uzyte, nrM === okres(2026) ? `ai|${kl}|stroje` : `ai|${kl}|stroje|${nrM}`), typ: "producent", wartosc: 0 }); } void PRODUCENCI; void SPONSORZY_NAZWY;
  return lista;
}

/** 1.6.3: JEDNO źródło marki odzieży klubu (termo, lajkry, kurtki ławki, przeciwdeszczowe, puchówki, znaczniki, odzież sztabu,
 *  dresy) — producent strojów z aktualnej umowy (klub gracza: s.sponsorzy typu „producent”; AI: umowa okresowa jak wyżej). */
export function producentKlubu(s: Parameters<typeof umowyKlubu>[0], klub: Pick<Klub, "id" | "nazwa" | "poziom"> | null | undefined): string | undefined {
  if (!klub) return undefined;
  return umowyKlubu(s, klub).find((x) => x.typ === "producent")?.nazwa;
}
