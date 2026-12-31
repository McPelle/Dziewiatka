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

/** G25: sponsor zapisany w OFICJALNEJ nazwie drużyny (listy klubów Futsal Ekstraklasy i Ekstraklasy plażowej — kluby2026.ts; ENEA: futsalpniewy.pl, Hemako: en.wikipedia „Hemako Sztutowo”) — prawdziwa nazwa
 *  jako główny sponsor na piersi, samym napisem. Tylko człony, które są nazwą firmy; kto nie ma sponsora w nazwie, gra z markami gry. Że to on jest na piersi — MODEL (umowy nie są publiczne). */
const SPONSOR_W_NAZWIE: [RegExp, string][] = [[/^ENEA /, "ENEA"], [/^TEXOM /, "TEXOM"], [/^Jaxan /, "Jaxan"], [/^We-Met /, "We-Met"], [/^GI Malepszy /, "GI Malepszy"], [/^FC Reiter /, "Reiter"], [/ ABJ /, "ABJ"], [/^Constract /, "Constract"], [/ Hemako /, "Hemako"], [/ Currenda /, "Currenda"]];
export const sponsorZNazwyFP = (nazwa: string): string | null => SPONSOR_W_NAZWIE.find(([r]) => r.test(nazwa))?.[1] ?? null;
/** Lista umów z prawdziwym sponsorem z nazwy na miejscu tego, który jest na piersi (kwota i liczba umów bez zmian). */
function zSponsoremZNazwy(lista: UmowaSponsora[], piers: string | undefined, nazwa: string): UmowaSponsora[] {
  const sp = sponsorZNazwyFP(nazwa); return sp && piers ? lista.map((x) => (x.nazwa === piers && x.typ !== "producent" ? { ...x, nazwa: sp } : x)) : lista;
}
/** Umowy sponsorskie i sprzętowe drużyny `nazwa` ligi `L` — wspólny kod klubów AI. */
export function umowyDruzynyFP(s: StanGry, L: LigaFP, nazwa: string): { producent?: string; sponsorzy: UmowaSponsora[] } {
  const i = L.druzyny.findIndex((d) => d.nazwa === nazwa);
  const u = umowyKlubu(s, { id: `fp:${L.key}:${i}`, nazwa, poziom: szczebelFinansowyFP(L) });
  return { producent: u.find((x) => x.typ === "producent")?.nazwa, sponsorzy: zSponsoremZNazwy(u, rozmieszczenieFP(s, L, u).piers, nazwa).filter((x) => x.typ !== "producent") };
}

/** Indywidualna umowa butów zawodnika — ta sama co w piłce 11-osobowej (ta sama osoba). */
export function umowaButowFP(s: StanGry, zid: string): UmowaButowOsoby | null {
  const z = s.zawodnicy[zid]; if (!z) return null;
  return umowaButowOsoby({ id: zid, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: z.klubId ? s.kluby[z.klubId]?.poziom : undefined });
}

/** Reklamy na stroju drużyny hali / plaży — wspólne rozmieszczenie 11 × 11 (rozmiescUmowy + zasadyReklam ligi: miejsca, rozmiary,
 *  producent na piersi). Rozgrywki: liga drużyny na jej szczeblu finansowym (MODEL — PZPN nie wydaje osobnych zasad reklam dla hali i plaży). */
export function reklamyStrojuFP(s: StanGry, L: LigaFP, nazwa: string) {
  const i = L.druzyny.findIndex((d) => d.nazwa === nazwa); const lista = umowyKlubu(s, { id: `fp:${L.key}:${i}`, nazwa, poziom: szczebelFinansowyFP(L) }), r = rozmieszczenieFP(s, L, lista), sp = sponsorZNazwyFP(nazwa);
  return sp && r.piers ? { ...r, piers: sp } : r;
}
function rozmieszczenieFP(s: StanGry, L: LigaFP, lista: UmowaSponsora[]) {
  const poziom = szczebelFinansowyFP(L); return rozmiescUmowy(lista, zasadyReklam({ rodzaj: "liga", nazwa: L.nazwa, poziom, nazwaLigi: L.nazwa, organizator: "PZPN", sezon: s.sezon }), { poziom }).naKoszulce;
}

/** Naszywki rozgrywek drużyny hali / plaży — wspólny kod 11 × 11 (generatorNaszywek.naszywkiDlaRozgrywek): liga bez naszywki w zasobach gry →
 *  „logo ligi albo związku” (ZPN / PZPN — ten sam znak co w niższych ligach 11 × 11). Poziom ≥ 5: szczeble 1–4 to naszywki lig
 *  11-osobowych (Ekstraklasa, Betclic 1.–3. Liga), których hala i plaża nie noszą. */
export function naszywkiFP(s: StanGry, L: LigaFP, nazwa: string) {
  const i = L.druzyny.findIndex((d) => d.nazwa === nazwa);
  // nazwaLigi — wewnętrzny klucz ligi hali (nie nazwa handlowa: „Futsal Ekstraklasa” dopasowałaby logo Ekstraklasy 11 × 11); liga regionalna
  // (woj) → znak wojewódzkiego ZPN, centralna → znak PZPN (organizator rozgrywek w Polsce) — naszywkiObraz.obrazNaszywki
  const r = naszywkiDlaRozgrywek(s as never, { rodzaj: "liga", nazwa: L.nazwa, poziom: 4 + Math.max(1, L.poziom ?? 1), nazwaLigi: `${L.dysc}:${L.key}`, organizator: "PZPN", sezon: s.sezon }, `fp:${L.key}:${i}`);
  const woj = (L as { woj?: string }).woj;
  if (woj) for (const n of r.naszywki) if (n.emblemat.typ === "liga") n.emblemat = { ...n.emblemat, woj };
  return r;
}
