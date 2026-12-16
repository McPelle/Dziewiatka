// Łatka 1.13 — ASYSTENT AUTO A–Z: JEDNA drużyna meczowa dla każdego trybu gry.
//   • kariera menedżera z AUTO i kariera zawodnika (skład ustala trener AI klubu zawodnika) — index.ts: ustawDruzyneAZ
//     (planAsystenta → zastosujPlan: formacja, XI, ławka, role i zadania, kapitan, SFG, instrukcje pod rywala, plan zmian);
//   • reprezentacja (selekcjoner AI i gracz-selekcjoner z AUTO) — ustawKadreAZ (ten sam przydział zawodnik ↔ miejsce
//     algorytmem węgierskim, reprezentacja.ts, plus role: kapitan, karne, rzuty wolne, rożne).
// Wynik jednego typu (DruzynaAZ) sprawdza jedna kontrola (kontrolaDruzynyAZ): żadnej złej pozycji (bramkarz tylko w bramce),
// role przydzielone zawodnikom z jedenastki, liczba rezerwowych i zmian zgodna z przepisami rozgrywek (PZPN 1.–3. Liga
// i niżej wg regulaminów ZPN — zmiany.ts / meczNaZywo.zasadyZmian; UEFA i mecze reprezentacji — przepis 3 IFAB).
// Liczby przepisów nie są tu liczone od nowa — przychodzą z przepisy.ts (regulyZmianMeczu, rezerwowiWProtokole, bledySkladu).
import type { StanGry } from "../types";
import { dostepny, FORMACJE, FORMACJE_SLOTY } from "../mecz";
import { bledySkladu, regulyZmianMeczu, rezerwowiWProtokole, type RegulyZmianMeczu } from "./przepisy";
import { skladKadry, type OsobaKadry } from "./reprezentacja";
import type { RodzajMeczu } from "./kontekst";
import type { PlanAsystenta } from "./typy";

export type TrybAZ = "menedzer" | "zawodnik" | "kadra";
/** Role meczowe: opaska i stałe fragmenty (wykonawcy z jedenastki, bez bramkarza przy SFG). */
export interface RoleAZ { kapitan: string | null; karne: string[]; wolne: string | null; rozne: [string | null, string | null] }
export interface MiejsceAZ { id: string; /** miejsce w ustawieniu (pozycja slotu: BR, SO, LP… albo linia w kadrze) */ slot: string; /** pozycja zawodnika */ poz: string }
export interface DruzynaAZ {
  tryb: TrybAZ; rodzaj: RodzajMeczu; klubId?: string; formacja: string;
  xi: MiejsceAZ[]; lawka: string[]; role: RoleAZ;
  /** przepisy meczu: zmiany i okienka, liczba rezerwowych w protokole */ zmiany: RegulyZmianMeczu; rezerwowi: number;
  /** taktyka do rywala (nastawienie, instrukcje pod rywala) — zdania po polsku */ podRywala: string[];
  /** ile zawodników było zdolnych do gry (amatorzy: czasem mniej niż 11) */ zdolnych: number;
  odprawa: string[];
}

const jestBR = (slot: string) => slot === "BR";

/** Drużyna z planu asystenta klubu (index.ts: ustawDruzyneAZ). */
export function druzynaZPlanu(s: StanGry, plan: PlanAsystenta, tryb: TrybAZ, rodzaj: RodzajMeczu, zdolnych: number, towarzyski = false): DruzynaAZ {
  const xiIds = plan.xi.map((m) => m.id);
  const wXI = (id?: string | null) => (id && xiIds.includes(id) ? id : null);
  const pole = (id?: string | null) => (wXI(id) && s.zawodnicy[id!]?.poz !== "BR" ? id! : null);
  const kapitan = wXI(plan.opaska) ?? plan.kapitanowie.map((id) => wXI(id)).find(Boolean) ?? null;
  const karne = (plan.sfg?.karne ?? []).map((id) => pole(id)).filter((x): x is string => !!x);
  const role: RoleAZ = { kapitan, karne: karne.length ? karne : zapasoweKarne(s, xiIds), wolne: pole(plan.sfg?.wolneStrzal) ?? pole(plan.sfg?.wolneDosr) ?? zapasoweKarne(s, xiIds)[0] ?? null, rozne: [pole(plan.sfg?.rozneLewa), pole(plan.sfg?.rozneP)] };
  if (!role.rozne[0] && !role.rozne[1]) { const z = zapasoweKarne(s, xiIds); role.rozne = [z[1] ?? z[0] ?? null, z[0] ?? null]; }
  const nast: Record<string, string> = { autobus: "autobus", obronne: "obronne", zrownowazone: "zrównoważone", ofensywne: "ofensywne" };
  return {
    tryb, rodzaj, klubId: s.mojKlub, formacja: plan.formacja,
    xi: plan.xi.map((m) => ({ id: m.id, slot: m.slot, poz: s.zawodnicy[m.id]?.poz ?? "?" })), lawka: [...plan.lawka], role,
    zmiany: regulyZmianMeczu(s, rodzaj, towarzyski), rezerwowi: rezerwowiWProtokole(s, rodzaj),
    podRywala: [`Nastawienie: ${nast[plan.nastawienie] ?? plan.nastawienie}.`, ...plan.instrukcjeRywal.map((x) => x.tekst)],
    zdolnych, odprawa: plan.raport.slice(0, 6),
  };
}

/** Wykonawcy SFG awaryjnie (brak obsady w planie): najlepsi z pola — napastnicy i pomocnicy przed obrońcami. */
function zapasoweKarne(s: StanGry, ids: string[]): string[] {
  const w: Record<string, number> = { NAP: 3, POM: 2, OBR: 1 };
  return ids.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR").sort((a, b) => (w[b.poz] ?? 0) - (w[a.poz] ?? 0) || b.umiej - a.umiej || a.id.localeCompare(b.id)).slice(0, 3).map((z) => z.id);
}

/** Reprezentacja: XI, ławka i role z powołanych (selekcjoner AI i gracz-selekcjoner z AUTO — ten sam moduł). */
export function ustawKadreAZ(s: StanGry, ludzie: OsobaKadry[], towarzyski: boolean, kadra = "Polska"): DruzynaAZ | null {
  const sk = skladKadry(s, ludzie, towarzyski); if (!sk) return null;
  const lic = FORMACJE[sk.formacja];
  const linie = (["BR", "OBR", "POM", "NAP"] as const).flatMap((p) => Array(lic?.[p] ?? 0).fill(p) as string[]);
  const os = new Map(ludzie.map((o) => [o.id, o]));
  const xi: MiejsceAZ[] = sk.xi.map((id, i) => ({ id, slot: linie[i] ?? "POM", poz: os.get(id)?.poz ?? "?" }));
  const czapki = (id: string) => (s.zawodnicy[id]?.kadry ?? []).reduce((a, w) => a + (w.mecze ?? 0), 0);
  const kapitan = [...sk.xi].sort((a, b) => czapki(b) - czapki(a) || (os.get(b)?.umiej ?? 0) - (os.get(a)?.umiej ?? 0) || a.localeCompare(b))[0] ?? null;
  const W: Record<string, number> = { NAP: 3, POM: 2, OBR: 1, BR: -9 };
  const sfg = sk.xi.map((id) => os.get(id)!).filter((o) => o && o.poz !== "BR").sort((a, b) => W[b.poz] - W[a.poz] || b.umiej + b.forma * 0.4 - (a.umiej + a.forma * 0.4) || a.id.localeCompare(b.id));
  const pom = sfg.filter((o) => o.poz === "POM"); const doSfg = pom.length >= 2 ? pom : sfg;
  return {
    tryb: "kadra", rodzaj: "reprezentacja", formacja: sk.formacja, xi, lawka: [...sk.lawka],
    role: { kapitan, karne: sfg.slice(0, 3).map((o) => o.id), wolne: doSfg[0]?.id ?? null, rozne: [doSfg[1]?.id ?? doSfg[0]?.id ?? null, doSfg[0]?.id ?? null] },
    zmiany: regulyZmianMeczu(s, "reprezentacja", towarzyski), rezerwowi: rezerwowiWProtokole(s, "reprezentacja", towarzyski),
    podRywala: [`${kadra}: ustawienie ${sk.formacja} dobrane do powołanych.`], zdolnych: ludzie.length, odprawa: sk.zdania,
  };
}

/** Twarda kontrola drużyny A–Z (tester i strażnik): pusta lista = drużyna poprawna. `pula` — zdolni do gry (kadra). */
export function kontrolaDruzynyAZ(s: StanGry, d: DruzynaAZ, pula?: { id: string; poz: string }[]): string[] {
  const b: string[] = [];
  const ids = d.xi.map((m) => m.id);
  const zdolni = pula ?? (d.klubId ? (s.kluby[d.klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && (ids.includes(z.id) || dostepny(s, z))).map((z) => ({ id: z.id, poz: z.poz })) : []);
  if (ids.length !== Math.min(11, d.zdolnych)) b.push(`XI: ${ids.length} zawodników (zdolnych ${d.zdolnych})`);
  if (new Set(ids).size !== ids.length) b.push("duplikat w XI");
  if (ids.some((id) => d.lawka.includes(id))) b.push("zawodnik w XI i na ławce");
  if (d.lawka.length > d.rezerwowi) b.push(`ławka ${d.lawka.length} > ${d.rezerwowi} (przepisy)`);
  if (d.zmiany.rezerwowi !== d.rezerwowi) b.push(`rezerwowi w przepisach ${d.zmiany.rezerwowi} ≠ ${d.rezerwowi}`);
  // pozycje: bramkarz tylko w bramce; w bramce bramkarz (gdy jest zdolny)
  const slotBR = d.xi.filter((m) => jestBR(m.slot));
  if (slotBR.length > 1) b.push("więcej niż jedno miejsce bramkarza");
  const brWBramce = slotBR.filter((m) => m.poz === "BR").length;
  const brZdolny = d.xi.some((m) => m.poz === "BR") || d.lawka.some((id) => (s.zawodnicy[id]?.poz ?? pula?.find((o) => o.id === id)?.poz) === "BR");
  if (brZdolny && slotBR.length && !brWBramce) b.push("w bramce nie stoi bramkarz");
  const zPola = zdolni.filter((o) => o.poz !== "BR" && !ids.includes(o.id)).length;
  for (const m of d.xi) if (m.poz === "BR" && !jestBR(m.slot) && (d.tryb === "kadra" || zPola > 0)) b.push(`bramkarz w polu (${m.slot})`);
  if (d.xi.some((m) => jestBR(m.slot) && m.poz !== "BR" && m.poz !== "?" && brZdolny && d.xi.some((x) => x.poz === "BR"))) b.push("zawodnik z pola w bramce, bramkarz w polu");
  // role
  const pole = (id: string | null) => !!id && ids.includes(id) && d.xi.find((m) => m.id === id)!.poz !== "BR";
  if (!d.role.kapitan || !ids.includes(d.role.kapitan)) b.push("kapitan spoza XI / brak opaski");
  if (!d.role.karne.length || !d.role.karne.every(pole)) b.push("karne: brak wykonawcy z pola w XI");
  if (!pole(d.role.wolne)) b.push("rzuty wolne: brak wykonawcy z pola w XI");
  if (!d.role.rozne.some(pole) || d.role.rozne.some((x) => x && !pole(x))) b.push("rożne: wykonawca spoza XI albo bramkarz");
  // przepisy krajowe (młodzieżowiec, spoza UE, niedostępni w protokole) — ta sama kontrola co tester asystenta
  if (d.klubId && d.tryb !== "kadra") b.push(...bledySkladu(s, d.klubId, ids, d.lawka, d.rodzaj));
  if (!FORMACJE_SLOTY[d.formacja] && !FORMACJE[d.formacja]) b.push(`nieznana formacja ${d.formacja}`);
  return b;
}
