// 2.1.20 (sesja 3) — kontrakty strojowe i sponsorzy drużyn hali i plaży ze WSPÓLNEGO kodu piłki 11-osobowej (poziom „podstawowy”):
// • umowy drużyny: generatorReklamStroju/sponsorzyKlubu.umowyKlubu — ta sama funkcja co kluby AI (sponsorzy wg szczebla, producent strojów
//   z przetargiem co 3–5 sezonów, katalog 100 marek, marki własne gry); producent = jedno źródło marki odzieży (termo, kurtki, dresy, znaczniki);
// • umowa butów zawodnika: kompletMeczowy/getry.umowaButowOsoby — ta sama osoba ma tę samą markę w 11 × 11, w hali i na plaży (buty, skarpety,
//   frotki, opaska na włosy).
// MODEL GRY (README): szczebel finansowy drużyny hali / plaży = szczebel jej ligi + 3 (Futsal Ekstraklasa i Ekstraklasa plażowa ≈ III liga
// w budżecie — brak publicznych danych o umowach sponsorskich lig halowych i plażowych).
import type { StanGry } from "../types";
import type { LigaFP } from "./typy";
import { umowyKlubu, type UmowaSponsora } from "../generatorReklamStroju/sponsorzyKlubu";
import { umowaButowOsoby, type UmowaButowOsoby } from "../kompletMeczowy/getry";
import { rozmiescUmowy } from "../generatorReklamStroju/rozmieszczenie";
import { zasadyReklam } from "../generatorReklamStroju/zasady";
import { naszywkiDlaRozgrywek } from "../generatorNaszywek/naszywki";

/** Szczebel finansowy (skala 1–9 piłki 11-osobowej) drużyny ligi hali / plaży — MODEL. */
/** 2.1.20: plaża — rozgrywki amatorskie (turnieje sezonowe) → szczebel liga + 5 (Ekstraklasa plażowa ≈ IV liga ZPN w budżecie), futsal — liga + 3. */
export const szczebelFinansowyFP = (L: Pick<LigaFP, "poziom"> & { dysc?: string }) => Math.min(9, Math.max(1, (L.poziom ?? 3) + (L.dysc === "plaza" ? 5 : 3)));

/** Umowy sponsorskie i sprzętowe drużyny `nazwa` ligi `L` — wspólny kod klubów AI. */
export function umowyDruzynyFP(s: StanGry, L: LigaFP, nazwa: string): { producent?: string; sponsorzy: UmowaSponsora[] } {
  const i = L.druzyny.findIndex((d) => d.nazwa === nazwa);
  const u = umowyKlubu(s, { id: `fp:${L.key}:${i}`, nazwa, poziom: szczebelFinansowyFP(L) });
  return { producent: u.find((x) => x.typ === "producent")?.nazwa, sponsorzy: u.filter((x) => x.typ !== "producent") };
}

/** Indywidualna umowa butów zawodnika — ta sama co w piłce 11-osobowej (ta sama osoba). */
export function umowaButowFP(s: StanGry, zid: string): UmowaButowOsoby | null {
  const z = s.zawodnicy[zid]; if (!z) return null;
  return umowaButowOsoby({ id: zid, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: z.klubId ? s.kluby[z.klubId]?.poziom : undefined });
}

/** Reklamy na stroju drużyny hali / plaży — wspólne rozmieszczenie 11 × 11 (rozmiescUmowy + zasadyReklam ligi: miejsca, rozmiary,
 *  producent na piersi). Rozgrywki: liga drużyny na jej szczeblu finansowym (MODEL — PZPN nie wydaje osobnych zasad reklam dla hali i plaży). */
export function reklamyStrojuFP(s: StanGry, L: LigaFP, nazwa: string) {
  const i = L.druzyny.findIndex((d) => d.nazwa === nazwa); const poziom = szczebelFinansowyFP(L);
  const lista = umowyKlubu(s, { id: `fp:${L.key}:${i}`, nazwa, poziom });
  return rozmiescUmowy(lista, zasadyReklam({ rodzaj: "liga", nazwa: L.nazwa, poziom, nazwaLigi: L.nazwa, organizator: "PZPN", sezon: s.sezon }), { poziom }).naKoszulce;
}

/** Naszywki rozgrywek drużyny hali / plaży — wspólny kod 11 × 11 (generatorNaszywek.naszywkiDlaRozgrywek): liga bez naszywki w zasobach gry →
 *  „logo ligi albo związku” (ZPN / PZPN — ten sam znak co w niższych ligach 11 × 11). Poziom ≥ 5: szczeble 1–4 to naszywki lig
 *  11-osobowych (Ekstraklasa, Betclic 1.–3. Liga), których hala i plaża nie noszą. */
export function naszywkiFP(s: StanGry, L: LigaFP, nazwa: string) {
  const i = L.druzyny.findIndex((d) => d.nazwa === nazwa);
  // nazwaLigi — wewnętrzny klucz ligi hali (nie nazwa handlowa: „Futsal Ekstraklasa” dopasowałaby logo Ekstraklasy 11 × 11); liga regionalna
  // (woj) → znak wojewódzkiego ZPN, centralna → znak PZPN (organizator rozgrywek w Polsce) — naszywkiObraz.obrazNaszywki
  const r = naszywkiDlaRozgrywek(s as never, { rodzaj: /towarzysk|sparing/i.test(L.nazwa) ? "sparing" : "liga", nazwa: L.nazwa, poziom: 4 + Math.max(1, L.poziom ?? 1), nazwaLigi: `${L.dysc}:${L.key}`, organizator: "PZPN", sezon: s.sezon }, `fp:${L.key}:${i}`);
  const woj = (L as { woj?: string }).woj;
  if (woj) for (const n of r.naszywki) if (n.emblemat.typ === "liga") n.emblemat = { ...n.emblemat, woj };
  return r;
}
