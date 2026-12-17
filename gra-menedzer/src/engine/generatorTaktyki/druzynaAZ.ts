// Łatka 1.13 — ASYSTENT AUTO A–Z: JEDNA drużyna meczowa dla każdego trybu gry.
//   • kariera menedżera z AUTO i kariera zawodnika (skład ustala trener AI klubu zawodnika) — index.ts: ustawDruzyneAZ
//     (planAsystenta → zastosujPlan: formacja, XI, ławka, role i zadania, kapitan, SFG, instrukcje pod rywala, plan zmian);
//   • reprezentacja (selekcjoner AI i gracz-selekcjoner z AUTO) — ustawKadreAZ (ten sam przydział zawodnik ↔ miejsce
//     algorytmem węgierskim, reprezentacja.ts, plus role: kapitan, karne, rzuty wolne, rożne).
// Wynik jednego typu (DruzynaAZ) sprawdza jedna kontrola (kontrolaDruzynyAZ): żadnej złej pozycji (bramkarz tylko w bramce),
// role przydzielone zawodnikom z jedenastki, liczba rezerwowych i zmian zgodna z przepisami rozgrywek (PZPN 1.–3. Liga
// i niżej wg regulaminów ZPN — zmiany.ts / meczNaZywo.zasadyZmian; UEFA i mecze reprezentacji — przepis 3 IFAB).
// Liczby przepisów nie są tu liczone od nowa — przychodzą z przepisy.ts (regulyZmianMeczu, rezerwowiWProtokole, bledySkladu).
// Paczka P5 (punkt 22) — dokończenie A–Z: wicekapitanowie, rzuty wolne bezpośrednie i pośrednie (z boku), rożne z lewej
// i z prawej, długie wrzuty z autu, rola taktyczna i zadanie KAŻDEGO zawodnika jedenastki (także w kadrach A i młodzieżowych),
// osobny tryb „własny klub” (ten sam silnik co kariera menedżera). Kontrola sprawdza każdą z tych ról.
import type { StanGry, Zawodnik } from "../types";
import { dostepny, FORMACJE, FORMACJE_SLOTY } from "../mecz";
import { ROLE_POZYCJI, dopasowanieRoli } from "../../data/role";
import { bledySkladu, regulyZmianMeczu, rezerwowiWProtokole, type RegulyZmianMeczu } from "./przepisy";
import { skladKadry, type OsobaKadry } from "./reprezentacja";
import { ZADANIE_ROLI } from "./role";
import { obsadaSfg } from "./sfg";
import { detale, IDX } from "../umiejetnosci";
import type { RodzajMeczu } from "./kontekst";
import type { PlanAsystenta, Zadanie } from "./typy";

/** Tryby gry, w których AUTO ustawia drużynę: kariera menedżera, kariera zawodnika (trener AI), własny klub, kadry (A i młodzieżowe). */
export type TrybAZ = "menedzer" | "zawodnik" | "wlasny" | "kadra";
/** Role meczowe: opaska (kapitan i wicekapitanowie) i stałe fragmenty (wykonawcy z jedenastki, bez bramkarza przy SFG). */
export interface RoleAZ {
  kapitan: string | null;
  /** wicekapitanowie (kolejność przejmowania opaski) — z jedenastki albo z ławki, nigdy kapitan */ wice: string[];
  karne: string[];
  /** rzuty wolne bezpośrednie (strzał) */ wolne: string | null;
  /** rzuty wolne pośrednie / z boku (dośrodkowanie) */ wolneDosr: string | null;
  /** rożne: [z lewej, z prawej] */ rozne: [string | null, string | null];
  /** długie wrzuty z autu */ wrzut: string | null;
}
export interface MiejsceAZ {
  id: string; /** miejsce w ustawieniu (pozycja slotu: BR, SO, LP… albo linia w kadrze) */ slot: string; /** pozycja zawodnika */ poz: string;
  /** rola taktyczna (kod z data/role.ts) */ rola: string; /** zadanie w roli */ zadanie: Zadanie;
}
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
  const zap = zapasoweKarne(s, xiIds);
  const karne = (plan.sfg?.karne ?? []).map((id) => pole(id)).filter((x): x is string => !!x);
  const wolne = pole(plan.sfg?.wolneStrzal) ?? pole(plan.sfg?.wolneDosr) ?? zap[0] ?? null;
  const role: RoleAZ = {
    kapitan, wice: wicekapitanowie(plan.kapitanowie, kapitan, [...xiIds, ...plan.lawka], xiIds, s),
    karne: karne.length ? karne : zap, wolne, wolneDosr: pole(plan.sfg?.wolneDosr) ?? wolne,
    rozne: [pole(plan.sfg?.rozneLewa), pole(plan.sfg?.rozneP)], wrzut: pole(plan.sfg?.wrzutAutu) ?? wrzucajacy(s, plan.xi.map((m) => ({ id: m.id, slot: m.slot }))),
  };
  if (!role.rozne[0] && !role.rozne[1]) role.rozne = [zap[1] ?? zap[0] ?? null, zap[0] ?? null];
  else role.rozne = [role.rozne[0] ?? role.rozne[1], role.rozne[1] ?? role.rozne[0]];
  const nast: Record<string, string> = { autobus: "autobus", obronne: "obronne", zrownowazone: "zrównoważone", ofensywne: "ofensywne" };
  return {
    tryb, rodzaj, klubId: s.mojKlub, formacja: plan.formacja,
    xi: plan.xi.map((m) => ({ id: m.id, slot: m.slot, poz: s.zawodnicy[m.id]?.poz ?? "?", rola: m.rola, zadanie: m.zadanie })), lawka: [...plan.lawka], role,
    zmiany: regulyZmianMeczu(s, rodzaj, towarzyski), rezerwowi: rezerwowiWProtokole(s, rodzaj),
    podRywala: [`Nastawienie: ${nast[plan.nastawienie] ?? plan.nastawienie}.`, ...plan.instrukcjeRywal.map((x) => x.tekst)],
    zdolnych, odprawa: plan.raport.slice(0, 6),
  };
}

/** Wicekapitanowie: kolejni w hierarchii obecni w meczu (XI albo ławka), potem — gdy hierarchii brak — najbardziej
 *  doświadczeni z jedenastki (wiek, mecze w klubie). Najwyżej dwóch, nigdy kapitan. */
function wicekapitanowie(hier: string[], kapitan: string | null, wMeczu: string[], xi: string[], s: StanGry): string[] {
  const out = hier.filter((id) => id !== kapitan && wMeczu.includes(id)).slice(0, 2);
  if (out.length < 2) for (const id of [...xi].filter((id) => id !== kapitan && !out.includes(id)).sort((a, b) => (s.zawodnicy[b]?.wiek ?? 0) - (s.zawodnicy[a]?.wiek ?? 0) || a.localeCompare(b))) { if (out.length >= 2) break; out.push(id); }
  return out;
}

/** Długie wrzuty z autu: ten, kto rzuca najdalej (siła ramion: siła, równowaga, dośrodkowanie) — zwykle boczny obrońca;
 *  bez wyraźnie mocnego rzutu wrzuca boczny obrońca strony piłki (wpisany tu ten z lepszym rzutem). Nigdy bramkarz. */
function wrzucajacy(s: StanGry, xi: { id: string; slot: string }[]): string | null {
  const kand = xi.map((m) => ({ m, z: s.zawodnicy[m.id] })).filter((x) => x.z && x.z.poz !== "BR");
  const rzut = (z: Zawodnik) => { const a = detale(z); return a[IDX.sila] * 0.6 + a[IDX.rown] * 0.2 + a[IDX.dosr] * 0.2; };
  const boczni = kand.filter((x) => ["LO", "PO", "LWA", "PWA", "OBR"].includes(x.m.slot));
  const pula = boczni.length ? boczni : kand;
  return [...pula].sort((a, b) => rzut(b.z) - rzut(a.z) || a.m.id.localeCompare(b.m.id))[0]?.m.id ?? null;
}

/** Wykonawcy SFG awaryjnie (brak obsady w planie): najlepsi z pola — napastnicy i pomocnicy przed obrońcami. */
function zapasoweKarne(s: StanGry, ids: string[]): string[] {
  const w: Record<string, number> = { NAP: 3, POM: 2, OBR: 1 };
  return ids.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR").sort((a, b) => (w[b.poz] ?? 0) - (w[a.poz] ?? 0) || b.umiej - a.umiej || a.id.localeCompare(b.id)).slice(0, 3).map((z) => z.id);
}

/** Rola taktyczna zawodnika w kadrze: zawodnik z gry — rola jego kategorii pozycji o najlepszym dopasowaniu (jak w klubie);
 *  osoba spoza gry (np. wirtualny junior kadry U-15/U-17) — rola podstawowa linii. W linii ataku jednej formacji ten sam
 *  kod nie powtarza się (dwóch „lisów pola karnego” nie gra obok siebie) — wtedy druga najlepsza rola. */
function rolaKadry(s: StanGry, id: string, poz: string, zajete: Map<string, number>): { rola: string; zadanie: Zadanie } {
  const lista = ROLE_POZYCJI[poz as keyof typeof ROLE_POZYCJI] ?? ROLE_POZYCJI.POM;
  const z = s.zawodnicy[id];
  const ranking = z && z.poz === poz ? [...lista].sort((a, b) => dopasowanieRoli(z, b) - dopasowanieRoli(z, a) || a.kod.localeCompare(b.kod)) : lista;
  const limit = poz === "BR" ? 1 : poz === "OBR" ? 2 : 1;
  const r = ranking.find((x) => (zajete.get(x.kod) ?? 0) < limit) ?? ranking[0];
  zajete.set(r.kod, (zajete.get(r.kod) ?? 0) + 1);
  return { rola: r.kod, zadanie: ZADANIE_ROLI[r.kod] ?? "wsparcie" };
}

/** Reprezentacja (kadra A i młodzieżowe U-15…U-21, Polska i rywale): XI, ławka, role taktyczne, kapitan z wicekapitanami
 *  i wszystkie stałe fragmenty z powołanych — selekcjoner AI i gracz-selekcjoner z AUTO (ten sam moduł). */
export function ustawKadreAZ(s: StanGry, ludzie: OsobaKadry[], towarzyski: boolean, kadra = "Polska"): DruzynaAZ | null {
  const sk = skladKadry(s, ludzie, towarzyski); if (!sk) return null;
  const lic = FORMACJE[sk.formacja];
  const linie = (["BR", "OBR", "POM", "NAP"] as const).flatMap((p) => Array(lic?.[p] ?? 0).fill(p) as string[]);
  const os = new Map(ludzie.map((o) => [o.id, o]));
  const zajete = new Map<string, number>();
  const xi: MiejsceAZ[] = sk.xi.map((id, i) => { const poz = os.get(id)?.poz ?? "?"; const slot = linie[i] ?? "POM"; return { id, slot, poz, ...rolaKadry(s, id, poz === "?" ? slot : poz, zajete) }; });
  // opaska: najwięcej meczów w kadrach (doświadczenie reprezentacyjne), potem umiejętności; wicekapitanowie — kolejni
  const czapki = (id: string) => (s.zawodnicy[id]?.kadry ?? []).reduce((a, w) => a + (w.mecze ?? 0), 0);
  const ranking = (ids: string[]) => [...ids].sort((a, b) => czapki(b) - czapki(a) || (os.get(b)?.umiej ?? 0) - (os.get(a)?.umiej ?? 0) || a.localeCompare(b));
  const kapitan = ranking(sk.xi)[0] ?? null;
  const wice = ranking([...sk.xi, ...sk.lawka].filter((id) => id !== kapitan)).slice(0, 2);
  // stałe fragmenty: gdy cała jedenastka to zawodnicy gry — ta sama obsada SFG co w klubie (sfg.ts, umiejętności szczegółowe);
  // inaczej (osoby spoza gry) — wg linii i siły: napastnicy i pomocnicy przed obrońcami, bez bramkarza
  const xiZ = sk.xi.map((id) => s.zawodnicy[id]);
  let role: RoleAZ;
  if (xiZ.every((z) => !!z)) {
    const o = obsadaSfg(s, xiZ as Zawodnik[], [], undefined, 1);
    const pole = sk.xi.filter((id) => os.get(id)?.poz !== "BR");
    const wPolu = (id?: string) => (id && pole.includes(id) ? id : null);
    const karne = o.karne.filter((id) => pole.includes(id));
    const wolne = wPolu(o.wolneStrzal) ?? pole[0] ?? null;
    role = { kapitan, wice, karne: karne.length ? karne : pole.slice(0, 3), wolne, wolneDosr: wPolu(o.wolneDosr) ?? wolne,
      rozne: [wPolu(o.rozneLewa) ?? wolne, wPolu(o.rozneP) ?? wolne], wrzut: wPolu(o.wrzutAutu) ?? wrzucajacy(s, xi) };
  } else {
    const W: Record<string, number> = { NAP: 3, POM: 2, OBR: 1, BR: -9 };
    const sfg = sk.xi.map((id) => os.get(id)!).filter((o) => o && o.poz !== "BR").sort((a, b) => W[b.poz] - W[a.poz] || b.umiej + b.forma * 0.4 - (a.umiej + a.forma * 0.4) || a.id.localeCompare(b.id));
    const pom = sfg.filter((o) => o.poz === "POM"); const doSfg = pom.length >= 2 ? pom : sfg;
    const obr = sfg.filter((o) => o.poz === "OBR").sort((a, b) => b.umiej - a.umiej || a.id.localeCompare(b.id));
    role = { kapitan, wice, karne: sfg.slice(0, 3).map((o) => o.id), wolne: doSfg[0]?.id ?? null, wolneDosr: doSfg[1]?.id ?? doSfg[0]?.id ?? null,
      rozne: [doSfg[1]?.id ?? doSfg[0]?.id ?? null, doSfg[0]?.id ?? null], wrzut: obr[0]?.id ?? sfg[sfg.length - 1]?.id ?? null };
  }
  return {
    tryb: "kadra", rodzaj: "reprezentacja", formacja: sk.formacja, xi, lawka: [...sk.lawka], role,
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
  // P5 (punkt 22): rożne z obu stron obsadzone, wolne pośrednie, długie wrzuty, wicekapitanowie, rola i zadanie każdego
  if (!d.role.rozne[0] || !d.role.rozne[1]) b.push("rożne: brak wykonawcy z jednej strony");
  if (!pole(d.role.wolneDosr)) b.push("rzuty wolne pośrednie: brak wykonawcy z pola w XI");
  if (!pole(d.role.wrzut)) b.push("długie wrzuty z autu: brak wykonawcy z pola w XI");
  const wMeczu = [...ids, ...d.lawka];
  if (d.role.wice.some((id) => id === d.role.kapitan || !wMeczu.includes(id))) b.push("wicekapitan: kapitan albo spoza protokołu");
  if (new Set(d.role.wice).size !== d.role.wice.length) b.push("wicekapitan: powtórzony");
  if (ids.length >= 3 && d.role.wice.length < Math.min(2, wMeczu.length - 1)) b.push(`wicekapitanowie: ${d.role.wice.length} (oczekiwano 2)`);
  const wszystkieRole = new Set(Object.values(ROLE_POZYCJI).flat().map((r) => r.kod));
  const roleBR = new Set(ROLE_POZYCJI.BR.map((r) => r.kod));
  for (const m of d.xi) {
    if (!m.rola || !m.zadanie) { b.push(`brak roli/zadania (${m.id})`); continue; }
    if (!wszystkieRole.has(m.rola)) b.push(`nieznana rola ${m.rola}`);
    if (jestBR(m.slot) && m.poz === "BR" && !roleBR.has(m.rola)) b.push(`bramkarz z rolą z pola (${m.rola})`);
    if (!jestBR(m.slot) && roleBR.has(m.rola) && !ROLE_POZYCJI.OBR.some((r) => r.kod === m.rola) && !ROLE_POZYCJI.POM.some((r) => r.kod === m.rola) && !ROLE_POZYCJI.NAP.some((r) => r.kod === m.rola)) b.push(`zawodnik z pola z rolą bramkarza (${m.rola})`);
  }
  // przepisy krajowe (młodzieżowiec, spoza UE, niedostępni w protokole) — ta sama kontrola co tester asystenta
  if (d.klubId && d.tryb !== "kadra") b.push(...bledySkladu(s, d.klubId, ids, d.lawka, d.rodzaj));
  if (!FORMACJE_SLOTY[d.formacja] && !FORMACJE[d.formacja]) b.push(`nieznana formacja ${d.formacja}`);
  return b;
}
