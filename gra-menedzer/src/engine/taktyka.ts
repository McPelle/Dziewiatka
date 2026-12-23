// TAKTYKA — własne formacje (siatka slotów jak w Football Managerze), instrukcje zespołowe i indywidualne, stałe
// fragmenty, krycie indywidualne, plany na wynik oraz ich wpływ na silnik meczu (mecz.ts i meczNaZywo.ts).
//
// ═══ API WŁASNYCH FORMACJI (dla UI — BoiskoEdytor / src/ui/formacje.ts) ═══
// Siatka FM: BR; obrona DL, S1–S3 (ŚO), DR; wahadłowi WL, WR; defensywni pomocnicy D1–D3 (ŚPD); pomocnicy ML, P1–P3, MR;
// ofensywni OL, O1–O3 (ŚPO), OR; napastnicy N1–N3. Każdy slot ma pozycję szczegółową (`poz`) i współrzędne x,y w % boiska
// (x: 0 = lewa linia, y: 0 = bramka rywala u góry, 100 = nasza bramka).
// Model danych: formacja = 11 id slotów. Zapisane: `s.taktyka.wlasneFormacje: { nazwa, sloty[], robocza? }[]`.
// Aktywne ustawienie = `s.taktyka.formacja` (nazwa: standardowa „4-4-2” albo własna) + `s.taktyka.sklad` w KOLEJNOŚCI SLOTÓW
// (`reczneSloty = true`). Własne formacje są rejestrowane w FORMACJE / FORMACJE_SLOTY jako wpisy NIEWYLICZALNE (AI ich nie losuje).
//   slotyDostepne(): SlotSiatki[]                                — wszystkie sloty siatki (id, poz, x, y, rząd, etykieta)
//   siatkaFormacji(s, formacja): string[]                        — 11 id slotów (standardowa → siatka, własna → zapisane)
//   siatkaAktualna(s): string[]                                  — sloty aktualnego ustawienia (kolejność = s.taktyka.sklad)
//   ustawSlot(s, zawodnikId, slotId): string | null              — przestawia zawodnika na slot (zajęty → zamiana; z ławki → wchodzi
//                                                                   za zawodnika ze slotu); tworzy formację roboczą „Własna 4-2-3-1”
//   zamien(s, idA, idB): string | null                           — zamiana dwóch zawodników (XI↔XI miejscami, XI↔ławka zmiana)
//   zapiszFormacje(s, nazwa): string | null                      — zapisuje bieżące ustawienie jako własną formację „★ nazwa”
//   wczytajFormacje(s, nazwa): string | null                     — ustawia zapisaną (lub standardową) formację, dopasowuje XI
//   usunFormacje(s, nazwa)                                       — usuwa zapisaną formację
//   walidujSiatke(sloty): { ok, bledy[], uwagi[] }               — zasada 10 z pola + bramkarz, bez duplikatów; uwagi (np. 2 obrońców)
//   opisUstawienia(sloty): string                                — np. „4-2-3-1 asymetryczne (wahadłowi)”
//   zarejestrujFormacjeWlasne(s)                                 — rejestracja w silniku (po wczytaniu gry)
// Każda funkcja zwraca `null` przy sukcesie albo komunikat błędu po polsku.
import { FORMACJE, FORMACJE_SLOTY, przydzielSloty } from "./mecz";
import { kontrolaBramkarza } from "./poprawkiGracza/bramkarz";
import { zarejestrujWarianty } from "./generatorTaktyki/formacje"; // warianty formacji asystenta (niewyliczalne — AI ich nie losuje)
import { KAT_POZ, dopasowanieDoSlotu } from "../data/pozycje";
import { detale, IDX, type KluczUm } from "./umiejetnosci";
import { tozsamoscTrenera } from "./karuzelaTrenerska/tozsamosc";
import { wymaganaLicencja, type Licencja } from "./licencje";
import type { Nastawienie, PlanTaktyczny, Pozycja, PozycjaSzczegolowa, StanGry, Taktyka, Zawodnik } from "./types";

// ═══════════════════════ Siatka slotów ═══════════════════════
export interface SlotSiatki { id: string; poz: PozycjaSzczegolowa; x: number; y: number; rzad: number; etykieta: string }
const XC = [31, 50, 69];
const rzad = (r: number, y: number, lewa: [string, PozycjaSzczegolowa, string] | null, srodek: [string, PozycjaSzczegolowa, string], prawa: [string, PozycjaSzczegolowa, string] | null, xl = 10, xp = 90): SlotSiatki[] => [
  ...(lewa ? [{ id: lewa[0], poz: lewa[1], x: xl, y, rzad: r, etykieta: lewa[2] }] : []),
  ...XC.map((x, i) => ({ id: `${srodek[0]}${i + 1}`, poz: srodek[1], x, y, rzad: r, etykieta: srodek[2] })),
  ...(prawa ? [{ id: prawa[0], poz: prawa[1], x: xp, y, rzad: r, etykieta: prawa[2] }] : []),
];
/** Wszystkie sloty siatki FM (rząd 0 = napastnicy … 5 = bramkarz). */
export const SIATKA: SlotSiatki[] = [
  ...rzad(0, 11, null, ["N", "NAP", "NAP"], null),
  ...rzad(1, 27, ["OL", "LS", "LS"], ["O", "OP", "ŚPO"], ["OR", "PS", "PS"]),
  ...rzad(2, 43, ["ML", "LP", "LP"], ["P", "SP", "ŚP"], ["MR", "PP", "PP"]),
  ...rzad(3, 59, ["WL", "LWA", "LWA"], ["D", "DP", "ŚPD"], ["WR", "PWA", "PWA"], 8, 92),
  ...rzad(4, 75, ["DL", "LO", "LO"], ["S", "SO", "ŚO"], ["DR", "PO", "PO"]),
  { id: "BR", poz: "BR", x: 50, y: 91, rzad: 5, etykieta: "BR" },
];
export const SLOT: Record<string, SlotSiatki> = Object.fromEntries(SIATKA.map((s) => [s.id, s]));
export function slotyDostepne(): SlotSiatki[] { return SIATKA; }

const CENTRALNE: Partial<Record<PozycjaSzczegolowa, string>> = { NAP: "N", OP: "O", SP: "P", DP: "D", SO: "S" };
const BOK: Partial<Record<PozycjaSzczegolowa, string>> = { LS: "OL", PS: "OR", LP: "ML", PP: "MR", LWA: "WL", PWA: "WR", LO: "DL", PO: "DR", BR: "BR" };

/** Sloty siatki formacji (kolejność = FORMACJE_SLOTY, czyli kolejność składu przy ręcznych slotach). */
export function siatkaFormacji(s: StanGry | null, formacja: string): string[] {
  const wl = s?.taktyka.wlasneFormacje?.find((f) => f.nazwa === formacja);
  if (wl && wl.sloty.length === 11) return [...wl.sloty];
  const sloty = FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const ile: Record<string, number> = {};
  sloty.forEach((p) => { const p2 = p === "DN" ? "OP" : p; if (CENTRALNE[p2]) ile[p2] = (ile[p2] ?? 0) + 1; });
  const uzyte = new Set<string>();
  return sloty.map((p) => {
    const p2: PozycjaSzczegolowa = p === "DN" ? "OP" : p;
    if (BOK[p2]) { const id = BOK[p2]!; if (!uzyte.has(id)) { uzyte.add(id); return id; } }
    const pref = CENTRALNE[p2] ?? (KAT_POZ[p2] === "OBR" ? "S" : KAT_POZ[p2] === "NAP" ? "N" : "P");
    const n = ile[p2] ?? 1;
    const kolej = n === 1 ? [2, 1, 3] : n === 2 ? [1, 3, 2] : [1, 2, 3];
    for (const k of kolej) { const id = `${pref}${k}`; if (!uzyte.has(id)) { uzyte.add(id); return id; } }
    const wolny = SIATKA.find((x) => !uzyte.has(x.id) && x.id !== "BR")!.id; uzyte.add(wolny); return wolny;
  });
}
/** Sloty aktualnego ustawienia drużyny gracza. */
export function siatkaAktualna(s: StanGry): string[] { return siatkaFormacji(s, s.taktyka.formacja); }

/** Liczby w rzędach: [obrona+wahadła, ŚPD, pomoc, ofensywni, napastnicy]. */
function rzedy(siatka: string[]): number[] {
  const l = [0, 0, 0, 0, 0];
  for (const id of siatka) {
    const s = SLOT[id]; if (!s || s.id === "BR") continue;
    if (s.rzad === 4 || s.id === "WL" || s.id === "WR") l[0]++;
    else if (s.rzad === 3) l[1]++; else if (s.rzad === 2) l[2]++; else if (s.rzad === 1) l[3]++; else l[4]++;
  }
  return l;
}
/** Nazwa ustawienia z siatki, np. „4-2-3-1”. */
export function nazwaUstawienia(siatka: string[]): string { return rzedy(siatka).filter((x) => x > 0).join("-"); }
const LUSTRO: Record<string, string> = { DL: "DR", DR: "DL", WL: "WR", WR: "WL", ML: "MR", MR: "ML", OL: "OR", OR: "OL", S1: "S3", S3: "S1", D1: "D3", D3: "D1", P1: "P3", P3: "P1", O1: "O3", O3: "O1", N1: "N3", N3: "N1" };
/** Opis ustawienia: „4-2-3-1”, z dopiskiem „asymetryczne” / „z wahadłowymi” / „bez nominalnego napastnika”. */
export function opisUstawienia(siatka: string[]): string {
  const set = new Set(siatka);
  const asym = siatka.some((id) => !set.has(LUSTRO[id] ?? id));
  const dop: string[] = [];
  if (asym) dop.push("asymetryczne");
  if (set.has("WL") || set.has("WR")) dop.push("z wahadłowymi");
  if (!siatka.some((id) => SLOT[id]?.rzad === 0)) dop.push("bez nominalnego napastnika");
  return nazwaUstawienia(siatka) + (dop.length ? ` ${dop.join(", ")}` : "");
}
/** Walidacja: 11 różnych slotów, dokładnie jeden bramkarz (10 z pola + BR). Uwagi = ustawienie legalne, ale ryzykowne. */
export function walidujSiatke(sloty: string[]): { ok: boolean; bledy: string[]; uwagi: string[] } {
  const bledy: string[] = [], uwagi: string[] = [];
  if (sloty.length !== 11) bledy.push(`Ustawienie musi mieć 11 pozycji (jest ${sloty.length}).`);
  if (sloty.some((id) => !SLOT[id])) bledy.push("Nieznany slot w ustawieniu.");
  if (new Set(sloty).size !== sloty.length) bledy.push("Dwóch zawodników na tym samym miejscu.");
  const br = sloty.filter((id) => id === "BR").length;
  if (br !== 1) bledy.push(br ? "Tylko jeden bramkarz." : "Brak bramkarza — 10 zawodników z pola + bramkarz.");
  const r = rzedy(sloty);
  const obr = sloty.filter((id) => SLOT[id]?.rzad === 4).length;
  if (obr < 3 && !(obr === 2 && (sloty.includes("WL") || sloty.includes("WR")))) uwagi.push(`Tylko ${obr} obrońców w linii — bardzo ryzykowne.`);
  if (r[4] === 0 && r[3] === 0) uwagi.push("Brak zawodników ofensywnych — drużyna nie będzie strzelać.");
  const lewa = sloty.some((id) => ["DL", "WL", "ML", "OL"].includes(id)), prawa = sloty.some((id) => ["DR", "WR", "MR", "OR"].includes(id));
  if (!lewa || !prawa) uwagi.push(`Pusta ${!lewa ? "lewa" : "prawa"} flanka — rywal zaatakuje tą stroną.`);
  if (r[4] >= 3 && r[0] <= 3) uwagi.push("Trzech napastników przy czwórce z tyłu — mało asekuracji.");
  return { ok: bledy.length === 0, bledy, uwagi };
}

/** Rejestracja formacji w mapach silnika (wpis niewyliczalny — AI go nie wylosuje). Standardowych nie nadpisuje. */
function zarejestruj(nazwa: string, siatka: string[]) {
  if (Object.keys(FORMACJE).includes(nazwa)) return;
  const poz = siatka.map((id) => SLOT[id]?.poz ?? "SP") as PozycjaSzczegolowa[];
  const licz: Record<Pozycja, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 };
  poz.forEach((p) => { licz[KAT_POZ[p]]++; });
  const def = (obj: object, v: unknown) => Object.defineProperty(obj, nazwa, { value: v, enumerable: false, configurable: true, writable: true });
  def(FORMACJE, licz); def(FORMACJE_SLOTY, poz);
}
export function zarejestrujFormacjeWlasne(s: StanGry): void {
  zarejestrujWarianty();
  for (const f of s.taktyka?.wlasneFormacje ?? []) if (f.sloty?.length === 11) zarejestruj(f.nazwa, f.sloty);
}

/** Bieżące XI w kolejności slotów (puste = null). */
function ukladXI(s: StanGry): { sloty: string[]; ids: (string | null)[] } {
  const t = s.taktyka;
  const sloty = siatkaAktualna(s);
  const ids = przydzielSloty(s, t.sklad, t.formacja, !!t.reczneSloty).map((r) => r.id);
  return { sloty, ids };
}
/** Zastosuj układ (sloty + ids) jako aktualne ustawienie: formacja standardowa, jeśli pasuje, inaczej robocza „Własna …”. */
function zastosuj(s: StanGry, sloty: string[], ids: (string | null)[]) {
  const t = s.taktyka;
  const std = standardowaDla(sloty);
  let nazwa: string;
  let kolejnosc = sloty;
  if (std) { nazwa = std; kolejnosc = siatkaFormacji(null, std); }
  else {
    const zapisana = (t.wlasneFormacje ?? []).find((f) => !f.robocza && [...f.sloty].sort().join() === [...sloty].sort().join());
    if (zapisana) { nazwa = zapisana.nazwa; kolejnosc = zapisana.sloty; }
    else {
      nazwa = `Własna ${nazwaUstawienia(sloty)}`;
      const lista = (t.wlasneFormacje ??= []);
      for (let j = lista.length - 1; j >= 0; j--) if (lista[j].robocza) lista.splice(j, 1);
      lista.push({ nazwa, sloty: [...sloty], robocza: true });
      Object.defineProperty(FORMACJE_SLOTY, nazwa, { value: sloty.map((id) => SLOT[id].poz), enumerable: false, configurable: true, writable: true });
      zarejestruj(nazwa, sloty);
      const licz: Record<Pozycja, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 }; sloty.forEach((id) => { licz[KAT_POZ[SLOT[id].poz]]++; });
      Object.defineProperty(FORMACJE, nazwa, { value: licz, enumerable: false, configurable: true, writable: true });
    }
  }
  const poId = new Map(sloty.map((sl, i) => [sl, ids[i]]));
  const nowe = kolejnosc.map((sl) => poId.get(sl) ?? null);
  t.formacja = nazwa;
  t.auto = false;
  const pelny = nowe.every(Boolean);
  t.sklad = nowe.filter(Boolean) as string[];
  t.reczneSloty = pelny;
  t.plan = { formacja: nazwa, sklad: [...t.sklad], reczneSloty: pelny };
}
export function standardowaDla(siatka: string[]): string | null {
  const klucz = [...siatka].sort().join(",");
  for (const f of Object.keys(FORMACJE)) if ([...siatkaFormacji(null, f)].sort().join(",") === klucz) return f;
  return null;
}

/** Przestawia zawodnika na slot siatki. Zawodnik z XI: przesuwa się (zajęty slot → zamiana). Z ławki: wchodzi za zawodnika
 *  ze slotu (pusty slot przy pełnej XI — błąd). Bramkarza nie można zostawić bez bramki. */
export function ustawSlot(s: StanGry, zawodnikId: string, slotId: string, awaryjnie = false): string | null {
  if (!SLOT[slotId]) return "Nieznana pozycja na boisku.";
  const kadra = s.kluby[s.mojKlub]?.zawodnicy ?? [];
  if (!kadra.includes(zawodnikId) && !(s.powolaniKlubowi ?? []).includes(zawodnikId)) return "Zawodnik spoza kadry.";
  const { sloty, ids } = ukladXI(s);
  const i = ids.indexOf(zawodnikId);
  const j = sloty.indexOf(slotId);
  if (i >= 0) {
    if (j >= 0) { [ids[i], ids[j]] = [ids[j], ids[i]]; }
    else {
      if (sloty[i] === "BR") return "Bramka nie może zostać pusta — najpierw wstaw innego bramkarza.";
      if (slotId === "BR") return "W ustawieniu jest już miejsce bramkarza.";
      sloty[i] = slotId;
    }
  } else {
    if (j >= 0) ids[j] = zawodnikId;
    else {
      if (slotId === "BR") return "W ustawieniu jest już miejsce bramkarza.";
      const wolny = ids.findIndex((x, k) => !x && sloty[k] !== "BR");
      if (wolny < 0) return "Jedenastka jest pełna — przeciągnij zawodnika na zajęte miejsce (zmiana) albo zdejmij kogoś.";
      sloty[wolny] = slotId; ids[wolny] = zawodnikId;
    }
  }
  const w = walidujSiatke(sloty); if (!w.ok) return w.bledy[0];
  { const b = kontrolaBramkarza(s, sloty, ids, awaryjnie); if (b) return b; } // poprawkiGracza: BR tylko w bramce, zawodnik z pola w bramce tylko świadomie
  zastosuj(s, sloty, ids);
  return null;
}
/** Zamiana dwóch zawodników: obaj w XI — miejscami; jeden na ławce — wchodzi za drugiego. */
export function zamien(s: StanGry, a: string, b: string): string | null {
  const { sloty, ids } = ukladXI(s);
  const i = ids.indexOf(a), j = ids.indexOf(b);
  if (i < 0 && j < 0) return "Żaden z zawodników nie gra w jedenastce.";
  if (i >= 0 && j >= 0) [ids[i], ids[j]] = [ids[j], ids[i]];
  else if (i >= 0) ids[i] = b; else ids[j] = a;
  { const blad = kontrolaBramkarza(s, sloty, ids); if (blad) return blad; } // poprawkiGracza: zasada bramkarza
  zastosuj(s, sloty, ids);
  return null;
}
/** Zapisuje bieżące ustawienie jako własną formację (nazwa w zapisie: „★ nazwa”). Maks. 12 zapisanych. */
export function zapiszFormacje(s: StanGry, nazwa: string): string | null {
  const t = s.taktyka;
  const n = nazwa.trim().slice(0, 24); if (!n) return "Podaj nazwę formacji.";
  const sloty = siatkaAktualna(s);
  const w = walidujSiatke(sloty); if (!w.ok) return w.bledy[0];
  const klucz = `★ ${n}`;
  const lista = (t.wlasneFormacje ??= []).filter((f) => f.nazwa !== klucz && !f.robocza);
  if (lista.length >= 12) return "Masz już 12 zapisanych formacji — usuń którąś.";
  lista.push({ nazwa: klucz, sloty: [...sloty] });
  t.wlasneFormacje = lista;
  zarejestruj(klucz, sloty);
  Object.defineProperty(FORMACJE_SLOTY, klucz, { value: sloty.map((id) => SLOT[id].poz), enumerable: false, configurable: true, writable: true });
  // znajomość ustawienia przechodzi na nową nazwę (to samo rozstawienie)
  const kl = s.kluby[s.mojKlub]; if (kl) { kl.znajomoscFormacji ??= {}; kl.znajomoscFormacji[klucz] = Math.max(kl.znajomoscFormacji[klucz] ?? 0, kl.znajomoscFormacji[t.formacja] ?? 0); }
  t.formacja = klucz;
  if (t.plan) t.plan.formacja = klucz;
  return null;
}
/** Ustawia zapisaną własną albo standardową formację; obecna XI zostaje dopasowana do nowych slotów (najlepsze dopasowanie). */
export function wczytajFormacje(s: StanGry, nazwa: string): string | null {
  const t = s.taktyka;
  if (!FORMACJE[nazwa]) { zarejestrujFormacjeWlasne(s); if (!FORMACJE[nazwa]) return "Nie ma takiej formacji."; }
  const xi = [...t.sklad];
  t.formacja = nazwa;
  const pr = przydzielSloty(s, xi, nazwa, false);
  t.sklad = pr.map((r) => r.id).filter(Boolean) as string[];
  t.reczneSloty = t.sklad.length === 11;
  t.auto = false;
  t.plan = { formacja: nazwa, sklad: [...t.sklad], reczneSloty: t.reczneSloty };
  return null;
}
export function usunFormacje(s: StanGry, nazwa: string): void {
  s.taktyka.wlasneFormacje = (s.taktyka.wlasneFormacje ?? []).filter((f) => f.nazwa !== nazwa);
  if (s.taktyka.formacja === nazwa) wczytajFormacje(s, "4-4-2");
}

// ═══════════════════════ Kształt formacji (wpływ rozstawienia na grę — wszystkie drużyny) ═══════════════════════
export interface Ksztalt { srodek: number; szer: number; nap: number; stoperzy: number; wahadla: number; dp: number }
export function ksztalt(formacja: string): Ksztalt {
  const p = FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const c = (f: (x: PozycjaSzczegolowa) => boolean) => p.filter(f).length;
  return {
    srodek: c((x) => x === "DP" || x === "SP" || x === "OP"),
    szer: c((x) => ["LO", "PO", "LWA", "PWA", "LP", "PP", "LS", "PS"].includes(x)),
    nap: c((x) => x === "NAP" || x === "DN"),
    stoperzy: c((x) => x === "SO"),
    wahadla: c((x) => x === "LWA" || x === "PWA"),
    dp: c((x) => x === "DP"),
  };
}
/** Starcie rozstawień: przewaga w środku (posiadanie, kreowanie), trójka stoperów (obrona), szerokość (dośrodkowania).
 *  Zwraca mnożniki ataku A i „przecieku” (ataku rywala B) dla drużyny A. Małe (±5%) — kształt to niuans, nie loteria. */
export function starcieKsztaltow(a: string, b: string): { atak: number; przeciek: number; posiadanie: number; glowki: number } {
  const A = ksztalt(a), B = ksztalt(b);
  const dc = Math.max(-2, Math.min(2, A.srodek - B.srodek));
  const atak = 1 + dc * 0.012 + (A.nap - B.stoperzy >= 1 ? 0.01 : 0) - (B.stoperzy >= 3 ? 0.012 : 0);
  const przeciek = 1 - (A.stoperzy >= 3 ? 0.015 : 0) + (A.stoperzy <= 1 ? 0.03 : 0) - (A.dp >= 2 ? 0.01 : 0) + (A.szer <= 2 ? 0.015 : 0);
  return { atak, przeciek, posiadanie: dc * 3, glowki: 1 + (A.szer - B.szer) * 0.05 };
}
/** Klucz znajomości ustawienia (zgranie taktyczne): standardowa — nazwa; własna — rozstawienie („~4-2-3-1”). */
export function kluczZnajomosci(s: StanGry, formacja: string): string {
  if (Object.keys(FORMACJE).includes(formacja)) return formacja;
  const wl = s.taktyka.wlasneFormacje?.find((f) => f.nazwa === formacja);
  return wl ? `~${nazwaUstawienia(wl.sloty)}` : formacja;
}
/** Zgranie taktyczne z aktualną formacją 0–100% (mecze + treningi „Zgranie zespołu”). */
export function zgranieTaktyczne(s: StanGry, formacja = s.taktyka.formacja, klubId = s.mojKlub): number {
  const n = s.kluby[klubId]?.znajomoscFormacji?.[klubId === s.mojKlub ? kluczZnajomosci(s, formacja) : formacja] ?? 0;
  return Math.min(100, Math.round(n / 10 * 100));
}

// ═══════════════════════ Możliwości trenera i sztabu (realia niższych lig) ═══════════════════════
/** Poziom opcji taktycznych: 1 — podstawowe (licencja C bez wsparcia sztabu: klasy A/B/C), 2 — rozszerzone (UEFA B lub
 *  asystent 3+), 3 — pełne (UEFA A/Pro albo B + analityk). Im niżej, tym mniej narzędzi — jak w realnej piłce amatorskiej. */
export function poziomOpcji(s: StanGry, klubId = s.mojKlub): 1 | 2 | 3 {
  const lic = licencjaTrenera(s, klubId);
  const sz = s.kluby[klubId]?.sztab;
  const as = sz?.asystent?.poziom ?? 0, an = sz?.analityk?.poziom ?? 0;
  let p = lic === "PRO" || lic === "A" ? 3 : lic === "B" ? 2 : 1;
  if (p === 1 && as >= 3) p = 2;
  if (p === 2 && (an >= 2 || as >= 4)) p = 3;
  return p as 1 | 2 | 3;
}
/** Jakie opcje wymagają jakiego poziomu (UI pokazuje kłódkę i powód). */
export const WYMAGANY_POZIOM: Record<string, 1 | 2 | 3> = {
  pulapka: 2, liniaPressingu: 2, przejscie: 2, poStracie: 2, ksztaltZPilka: 2, ksztaltBezPilki: 3, wznowienie: 2, sfg: 2, instrukcjeZaw: 2, plany: 2, kryjNaj: 3,
};
export function dostepnaOpcja(s: StanGry, opcja: keyof typeof WYMAGANY_POZIOM): boolean { return poziomOpcji(s) >= WYMAGANY_POZIOM[opcja]; }
export const POWOD_BLOKADY: Record<1 | 2 | 3, string> = {
  1: "", 2: "Wymaga licencji UEFA B albo asystenta trenera (poziom 3+).", 3: "Wymaga licencji UEFA A/Pro albo UEFA B z analitykiem (poziom 2+).",
};

const sr = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 50);
const atr = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];
const srA = (zs: Zawodnik[], ks: KluczUm[]) => sr(zs.map((z) => sr(ks.map((k) => atr(z, k)))));

/** Jakość wykonania założeń taktycznych 0,3–1: licencja i sztab + inteligencja boiskowa piłkarzy (praca zespołowa,
 *  decyzje, koncentracja) + zgranie z ustawieniem. W klasie B nawet dobry pomysł wykonuje się „mniej więcej”. */
export function jakoscWykonania(s: StanGry, xi: Zawodnik[], formacja = s.taktyka.formacja, klubId = s.mojKlub): number {
  const lic = ({ C: 0.55, B: 0.66, A: 0.76, PRO: 0.84 } as const)[licencjaTrenera(s, klubId)];
  const sz = s.kluby[klubId]?.sztab;
  const szt = Math.min(0.1, (sz?.asystent?.poziom ?? 0) * 0.02 + (sz?.analityk?.poziom ?? 0) * 0.015);
  const ment = xi.length ? (srA(xi, ["zesp", "dec", "konc"]) - 50) / 160 : 0;
  const zg = (zgranieTaktyczne(s, formacja, klubId) - 60) / 600;
  return Math.max(0.3, Math.min(1, lic + szt + ment + zg));
}

// ═══════════════════════ Instrukcje indywidualne ═══════════════════════
export interface DefInstrukcji { kod: string; nazwa: string; opis: string; dla: Pozycja[] }
export const INSTRUKCJE_ZAW: DefInstrukcji[] = [
  { kod: "dystans", nazwa: "Strzelaj z dystansu", opis: "Częściej uderza zza pola karnego — opłaca się przy dobrych strzałach z dystansu.", dla: ["POM", "NAP", "OBR"] },
  { kod: "dosrodkowuj", nazwa: "Częściej dośrodkowuj", opis: "Wrzutki w pole karne — pod wysokich napastników.", dla: ["OBR", "POM", "NAP"] },
  { kod: "doSrodka", nazwa: "Schodź do środka", opis: "Skrzydłowy/boczny ścina do środka na lepszą nogę.", dla: ["POM", "NAP", "OBR"] },
  { kod: "zostanZTylu", nazwa: "Zostań z tyłu", opis: "Nie podłącza się do ataku — asekuracja.", dla: ["OBR", "POM"] },
  { kod: "podlaczaj", nazwa: "Podłączaj się do ataku", opis: "Wysokie wejścia (zakładki) — kosztem asekuracji i sił.", dla: ["OBR", "POM"] },
  { kod: "pressBR", nazwa: "Pressuj obrońców i bramkarza", opis: "Pierwsza linia pressingu — męczy się szybciej.", dla: ["NAP", "POM"] },
  { kod: "drybluj", nazwa: "Częściej drybluj", opis: "Bierze grę na siebie, idzie jeden na jeden.", dla: ["POM", "NAP", "OBR"] },
  { kod: "bezpiecznie", nazwa: "Graj bezpiecznie", opis: "Proste podania, mniej strat — mniej kreatywności.", dla: ["BR", "OBR", "POM", "NAP"] },
  { kod: "wbiegaj", nazwa: "Wbiegaj w pole karne", opis: "Spóźnione wejścia na drugą piłkę i dośrodkowania.", dla: ["POM", "NAP"] },
];
const insZ = (s: StanGry, id: string) => s.taktyka.instrukcjeZaw?.[id] ?? [];
/** Mnożnik wagi strzelca (silnik) z instrukcji indywidualnych zawodnika klubu gracza. */
export function wagaStrzelcaInstr(s: StanGry, z: Zawodnik): number {
  if (z.klubId !== s.mojKlub) return 1;
  const ins = insZ(s, z.id); if (!ins.length) return 1;
  let w = 1;
  if (ins.includes("dystans")) w *= 0.85 + atr(z, "dyst") / 160;
  if (ins.includes("wbiegaj")) w *= 1.25;
  if (ins.includes("doSrodka")) w *= 1.15;
  if (ins.includes("zostanZTylu")) w *= 0.6;
  if (ins.includes("podlaczaj")) w *= 1.2;
  return w;
}
/** Wkład instrukcji indywidualnych (atak/obrona — dodatki do siły jak role). Efekt zależy od umiejętności, nie tylko od chęci. */
export function bonusInstrukcji(s: StanGry, linia: string[]): { atak: number; obrona: number } {
  let atak = 0, obrona = 0;
  if (!s.taktyka.instrukcjeZaw) return { atak, obrona };
  for (const id of linia) {
    const ins = insZ(s, id); if (!ins.length) continue;
    const z = s.zawodnicy[id]; if (!z) continue;
    const rel = (k: KluczUm) => Math.max(-1, Math.min(1, (atr(z, k) - z.umiej) / 15));
    for (const k of ins) {
      if (k === "dystans") atak += 0.18 * rel("dyst");
      else if (k === "dosrodkowuj") atak += 0.15 * rel("dosr");
      else if (k === "doSrodka") atak += 0.1 * (rel("dryb") + rel("dyst")) / 2 + 0.03;
      else if (k === "zostanZTylu") { atak -= 0.15; obrona += 0.2; }
      else if (k === "podlaczaj") { atak += 0.12 + 0.08 * rel("wytrz"); obrona -= 0.16; }
      else if (k === "pressBR") { atak += 0.06 + 0.08 * rel("prac"); obrona += 0.04; }
      else if (k === "drybluj") atak += 0.16 * rel("dryb") - 0.02;
      else if (k === "bezpiecznie") { atak -= 0.06; obrona += 0.06; }
      else if (k === "wbiegaj") atak += 0.1 * rel("bezP") + 0.03;
    }
  }
  const J = Math.min(1, poziomOpcji(s) >= 2 ? 1 : 0.5);
  return { atak: atak * J, obrona: obrona * J };
}

// ═══════════════════════ Instrukcje zespołowe → efekt w meczu ═══════════════════════
export interface EfektTaktyki {
  atak: number;      // mnożnik własnych oczekiwanych goli
  przeciek: number;  // mnożnik oczekiwanych goli RYWALA (obrona/ryzyko)
  tempo: number;     // mnożnik tempa meczu (obie drużyny)
  zmeczenie: number; // mnożnik spadku kondycji
  kartki: number;    // mnożnik kartek
  posiadanie: number; // punkty procentowe posiadania (+/−)
  spaloneRywala: number; // dodatkowe spalone rywala na mecz
  glowki: number;    // mnożnik udziału goli głową/po dośrodkowaniach
  dystans: number;   // mnożnik strzałów z dystansu
  kontra: number;    // mnożnik groźnych kontr
  opis: string[];    // krótkie wyjaśnienia (UI: „co daje Twoja taktyka”)
}
/** Licencja trenera klubu: gracz — własna; klub AI — wymagana na szczeblu (PZPN, licencje.wymaganaLicencja). */
export function licencjaTrenera(s: StanGry, klubId: string): Licencja {
  if (klubId === s.mojKlub) return (s.trenerLicencja ?? "C") as Licencja;
  const k = s.kluby[klubId]; return k ? wymaganaLicencja(k.poziom) : "C";
}
/** Instrukcje zespołowe trenera AI z jego tożsamości (styl, pressing, linia) — JEDNA definicja dla silnika (efektTaktyki,
 *  oba silniki) i kształtu 3D (sesja 6: taktykaZespolu/mecz3d.taktykaKlubu — to samo przypisanie). */
export function taktykaKlubuAI(s: StanGry, klubId: string): Partial<Taktyka> {
  try {
    const t = tozsamoscTrenera(s, klubId);
    const pressing = t.pressing === "wysoki" ? "wysoki" : t.pressing === "niski" ? "niski" : "sredni";
    const liniaObrony = t.linia === "wysoka" ? "wysoka" : t.linia === "niska" ? "niska" : "normalna";
    const styl = t.styl as string;
    return {
      pressing, liniaObrony,
      liniaPressingu: styl === "pressing" ? "wysoka" : pressing === "niski" ? "niska" : "srednia",
      rozegranie: styl === "posiadanie" ? "krotkie" : styl === "dlugie" ? "dlugie" : styl === "kontra" || styl === "bezposredni" ? "bezposrednie" : "mieszane",
      kanal: styl === "skrzydla" ? "skrzydla" : styl === "posiadanie" ? "srodek" : "mieszany",
      kontry: styl === "kontra", szerokosc: styl === "skrzydla" ? "szeroka" : "normalna", tempo: styl === "pressing" || styl === "bezposredni" ? "szybkie" : "normalne",
      pulapka: liniaObrony === "wysoka",
    } as Partial<Taktyka>;
  } catch { return {}; }
}
const TAKTYKA_NEUTRALNA: Partial<Taktyka> = {};
export const NEUTRALNY: EfektTaktyki = { atak: 1, przeciek: 1, tempo: 1, zmeczenie: 1, kartki: 1, posiadanie: 0, spaloneRywala: 0, glowki: 1, dystans: 1, kontra: 1, opis: [] };

/** Efekt instrukcji zespołowych drużyny gracza (AI gra na ustawieniach neutralnych — kalibracja ligi bez zmian).
 *  Każda instrukcja ma zysk i koszt; zysk rośnie z dopasowaniem zawodników (np. wysoka linia + szybcy stoperzy)
 *  i z jakością wykonania (licencja, sztab, inteligencja piłkarzy, zgranie). `t` — taktyka (domyślnie s.taktyka). */
export function efektTaktyki(s: StanGry, klubId: string, xi: Zawodnik[], opcje: { prowadzimy?: boolean; koncowka?: boolean; t?: Taktyka; formacja?: string } = {}): EfektTaktyki {
  if (!xi.length) return { ...NEUTRALNY, opis: [] };
  // 2.1.24 (jeden mechanizm): klub AI gra instrukcjami ze swojej tożsamości trenera (taktykaKlubuAI) — te same wzory co gracz,
  // licencja wg szczebla (licencje.wymaganaLicencja), sztab i zgranie z danych klubu. Dawniej AI = neutralny efekt.
  const gracz = klubId === s.mojKlub;
  const t: Taktyka = opcje.t ?? (gracz ? s.taktyka : { ...TAKTYKA_NEUTRALNA, ...taktykaKlubuAI(s, klubId), formacja: opcje.formacja ?? s.taktyka.formacja } as Taktyka);
  const J = jakoscWykonania(s, xi, opcje.formacja ?? t.formacja, klubId);
  const P = poziomOpcji(s, klubId);
  const ovr = sr(xi.map((z) => z.umiej));
  const rel = (zs: Zawodnik[], ks: KluczUm[]) => (zs.length ? Math.max(-1, Math.min(1, (srA(zs, ks) - ovr) / 15)) : 0);
  const obr = xi.filter((z) => z.poz === "OBR"), pom = xi.filter((z) => z.poz === "POM"), nap = xi.filter((z) => z.poz === "NAP");
  const br = xi.filter((z) => z.poz === "BR");
  const e: EfektTaktyki = { ...NEUTRALNY, opis: [] };
  const roleBR = br[0] && gracz ? s.taktyka.role?.[br[0].id] : undefined;
  const libero = roleBR === "rozgrywajacy" || roleBR === "libero_br" ? Math.max(0, 0.5 + rel(br, ["nogi", "przed", "przysp"]) / 2) : 0;
  // linia obrony
  const lin = t.liniaObrony ?? "normalna";
  if (lin === "wysoka") {
    const szybcy = rel(obr, ["szyb", "przysp"]);
    e.atak *= 1 + 0.03 * J; e.przeciek *= 1 + 0.05 * (1 - J * 0.6) - 0.03 * szybcy - 0.02 * libero; e.posiadanie += 3;
    e.opis.push(szybcy > 0.2 ? "Wysoka linia: szybcy obrońcy asekurują przestrzeń za plecami." : "Wysoka linia przy wolnych obrońcach — groźne prostopadłe piłki rywala.");
  } else if (lin === "niska") { e.atak *= 0.97; e.przeciek *= 1 - 0.05 * J; e.posiadanie -= 4; e.dystans *= 1.15; e.opis.push("Niska linia: blok przed polem karnym, rywal częściej uderza z dystansu."); }
  // pułapka ofsajdowa
  if (t.pulapka && P >= 2) {
    const f = rel(obr, ["konc", "ust", "przew"]);
    e.przeciek *= 1 - 0.04 * J * (1 + f) + 0.07 * (1 - J) ** 2; e.spaloneRywala += 1.5 + 1.5 * J;
    e.opis.push(J >= 0.7 && f > -0.2 ? "Pułapka ofsajdowa działa — zgrana linia wychodzi razem." : "Pułapka ofsajdowa ryzykowna: linia nie wychodzi równo (koncentracja / zgranie).");
  }
  // pressing — intensywność i linia
  const pr = t.pressing ?? "sredni";
  const wytrz = sr(xi.map((z) => atr(z, "wytrz")));
  if (pr === "wysoki") {
    const f = rel(xi, ["prac", "wytrz", "agr"]);
    e.atak *= 1 + 0.05 * (0.5 + 0.5 * f) * J; e.przeciek *= 1.02 + 0.04 * (1 - J); e.zmeczenie *= 1.18 * (1.1 - wytrz / 500); e.posiadanie += 3; e.kartki *= 1.12;
    e.opis.push(f > 0 ? "Intensywny pressing: pracowici zawodnicy odbierają wysoko." : "Intensywny pressing ponad siły tej drużyny — szybciej opadnie z sił.");
  } else if (pr === "niski") { e.atak *= 0.96; e.przeciek *= 0.95; e.zmeczenie *= 0.92; e.posiadanie -= 3; }
  if (P >= 2) {
    const lp = t.liniaPressingu ?? "srednia";
    if (lp === "wysoka") { e.atak *= 1 + 0.025 * J; e.przeciek *= 1.025; e.zmeczenie *= 1.05; }
    else if (lp === "niska") { e.atak *= 0.98; e.przeciek *= 0.97; e.kontra *= 1.1; }
  }
  // szerokość
  const sz = t.szerokosc ?? "normalna";
  if (sz === "szeroka") { e.atak *= 1.02; e.przeciek *= 1.02; e.glowki *= 1.15; } else if (sz === "waska") { e.atak *= 0.99; e.przeciek *= 0.98; e.glowki *= 0.85; }
  // tempo
  const tp = t.tempo ?? "normalne";
  if (tp === "szybkie") { e.tempo *= 1.08; e.zmeczenie *= 1.12; e.atak *= 1 + 0.03 * rel([...pom, ...nap], ["dec", "tech", "przyj"]); }
  else if (tp === "wolne") { e.tempo *= 0.93; e.zmeczenie *= 0.92; e.posiadanie += 3; }
  // styl rozegrania
  const rz = t.rozegranie ?? ({ posiadanie: "krotkie", dlugie: "dlugie", kontra: "bezposrednie" } as Record<string, Taktyka["rozegranie"]>)[t.stylAtaku ?? ""] ?? "mieszane";
  if (rz === "krotkie") {
    const f = rel(xi.filter((z) => z.poz !== "BR"), ["podK", "przyj", "tech", "opan"]);
    e.posiadanie += 6; e.atak *= 1 + 0.035 * f * J + 0.01; e.przeciek *= 0.985 + (f < -0.3 ? 0.03 : 0);
    e.opis.push(f >= 0 ? "Krótkie podania: technika zespołu pozwala utrzymać piłkę." : "Krótkie podania przy słabej technice — straty na własnej połowie.");
  } else if (rz === "dlugie") { e.posiadanie -= 5; e.atak *= 1 + 0.03 * rel(nap, ["glow", "sila", "skocz"]); e.glowki *= 1.2; }
  else if (rz === "bezposrednie") { e.posiadanie -= 7; e.tempo *= 1.03; e.atak *= 1 + 0.035 * rel([...nap, ...pom], ["przysp", "szyb", "bezP"]); e.przeciek *= 1.01; }
  // kanał ataku
  const kn = t.kanal ?? (t.stylAtaku === "skrzydla" ? "skrzydla" : "mieszany");
  if (kn === "skrzydla") { e.glowki *= 1.3; e.atak *= 1 + 0.03 * (rel(xi, ["dosr"]) + rel(nap, ["glow", "skocz"])) / 2; }
  else if (kn === "srodek") { e.glowki *= 0.8; e.atak *= 1 + 0.03 * rel(pom, ["wizja", "podK", "dryb", "kreat"]); }
  // kontry i przejście
  if (t.kontry || t.stylAtaku === "kontra") { e.atak *= 1 + 0.035 * rel([...nap, ...pom], ["przysp", "szyb"]) + 0.01; e.posiadanie -= 4; e.przeciek *= 0.98; e.kontra *= 1.3; }
  if (P >= 2) {
    const pj = t.przejscie ?? "mieszane";
    if (pj === "kontra") { e.atak *= 1.02; e.przeciek *= 1.02; e.kontra *= 1.2; } else if (pj === "utrzymanie") { e.posiadanie += 3; e.atak *= 0.99; e.przeciek *= 0.985; }
    // P29: przejście po stracie — kontrpressing (pracowitość, przyspieszenie, agresja) albo powrót za linię piłki (koncentracja)
    const ps = t.poStracie ?? "mieszane";
    if (ps === "kontrpressing") { const f = rel([...pom, ...nap], ["prac", "przysp", "agr"]); e.atak *= 1 + 0.025 * J * (0.6 + 0.4 * f); e.przeciek *= 1 + 0.035 * (1 - J) - 0.015 * f * J; e.zmeczenie *= 1.08 * (1.1 - wytrz / 500); e.posiadanie += 2; e.kartki *= 1.06;
      e.opis.push(f > 0 ? "Kontrpressing: piłka odbierana w kilka sekund po stracie." : "Kontrpressing ponad możliwości — rywal przechodzi pierwszą linię i ma miejsce."); }
    else if (ps === "powrot") { const f = rel([...obr, ...pom], ["konc", "ust", "prac"]); e.atak *= 0.98; e.przeciek *= 1 - 0.03 * J * (0.6 + 0.4 * f); e.kontra *= 0.95; e.posiadanie -= 2; e.zmeczenie *= 0.97; }
    // P29: kształt z piłką (na bazie formacji)
    const kz = t.ksztaltZPilka ?? "formacja";
    if (kz === "boczni_wysoko") { const f = rel(obr, ["przysp", "dosr", "wytrz"]); e.atak *= 1 + 0.03 * J * (0.5 + 0.5 * f); e.przeciek *= 1.03 - 0.01 * f; e.glowki *= 1.08; e.zmeczenie *= 1.04;
      e.opis.push(f > 0 ? "Z piłką 2-3-5: boczni obrońcy wysoko dają przewagę na skrzydłach." : "Boczni obrońcy wysoko bez szybkości — za ich plecami zostaje miejsce."); }
    else if (kz === "trojka_z_tylu") { const f = rel([...obr, ...pom], ["podK", "przyj", "opan"]); e.atak *= 1 + 0.02 * J * f + 0.005; e.przeciek *= 0.985; e.posiadanie += 3; }
    // wznowienie bramkarza
    const wz = t.wznowienie ?? "mieszane";
    if (wz === "krotko") { e.posiadanie += 2; e.przeciek *= 1 + 0.03 * Math.max(0, -rel(br, ["nogi", "opan"]) - rel(obr, ["podK", "przyj"]) / 2); }
    else if (wz === "dlugo") { e.posiadanie -= 2; e.glowki *= 1.05; }
    else if (wz === "szybko") { e.atak *= 1 + 0.02 * rel(br, ["wyrz", "dec"]); e.kontra *= 1.1; }
  }
  // P29: kształt bez piłki (na bazie formacji) — zmiana ustawienia między fazami wymaga zgrania (jakość wykonania)
  if (P >= 3) {
    const kb = t.ksztaltBezPilki ?? "formacja";
    if (kb === "kompaktowy") { const f = rel([...pom, ...nap], ["prac", "wytrz"]); e.atak *= 0.98; e.przeciek *= 1 - 0.035 * J * (0.6 + 0.4 * f); e.kontra *= 1.05; e.posiadanie -= 2; e.zmeczenie *= 1.03;
      e.opis.push("Bez piłki blok 4-5-1: skrzydłowi wracają do linii pomocy."); }
    else if (kb === "piatka") { e.atak *= 0.97; e.przeciek *= 1 - 0.04 * J; e.glowki *= 0.95; e.posiadanie -= 3; e.dystans *= 1.1; }
    else if (kb === "wysoki") { const f = rel(nap, ["prac", "przysp"]); e.atak *= 1 + 0.025 * J + 0.01 * f; e.przeciek *= 1.035 - 0.01 * J; e.kontra *= 1.1; }
  }
  // krycie (ogólne)
  if (t.krycie === "za_czlowiekiem") { e.przeciek *= 1 - 0.025 * rel(obr, ["kryc", "konc"]) + 0.01; e.kartki *= 1.06; }
  // gra na czas (tylko gdy prowadzimy w końcówce)
  if ((t.graNaCzas || opcje.prowadzimy) && opcje.prowadzimy && opcje.koncowka) { e.tempo *= 0.86; e.kartki *= 1.3; e.atak *= 0.9; e.przeciek *= 0.93; }
  // wpływ ograniczony jakością wykonania (amatorzy wykonują „mniej więcej”)
  const ogr = (x: number) => 1 + (x - 1) * (0.55 + 0.45 * J);
  e.atak = Math.max(0.85, Math.min(1.15, ogr(e.atak)));
  e.przeciek = Math.max(0.85, Math.min(1.2, ogr(e.przeciek)));
  e.posiadanie = Math.max(-15, Math.min(15, e.posiadanie));
  return e;
}

// ═══════════════════════ Stałe fragmenty (udział rodzajów goli) ═══════════════════════
export interface UdzialyGoli { karny: number; wolny: number; rozny: number; zGry: number; pKarny: number; razem: number }
const BAZA = { karny: 0.09, wolny: 0.045, rozny: 0.1, zGry: 0.765 };
/** Rodzaje goli drużyny A (atak) przeciw B: wykonawcy (rzuty karne, wolne, rożne), główki, mur, krycie przy rożnych,
 *  bramkarz rywala. `razem` = mnożnik oczekiwanych goli (≈1 dla przeciętnych; specjalista od wolnych → wyraźnie więcej). */
export function udzialyGoli(s: StanGry, A: { klubId: string; xi: Zawodnik[] }, B: { klubId: string; xi: Zawodnik[] }, wyk: { karne?: Zawodnik; wolne?: Zawodnik; rozne?: Zawodnik }, glowkiMn = 1): UdzialyGoli {
  const poziom = sr([...A.xi, ...B.xi].map((z) => z.umiej));
  const gk = B.xi.find((z) => z.poz === "BR");
  const gkV = (ks: KluczUm[]) => (gk ? sr(ks.map((k) => atr(gk, k))) : poziom - 15);
  const tA = A.klubId === s.mojKlub ? s.taktyka : undefined, tB = B.klubId === s.mojKlub ? s.taktyka : undefined;
  // karne: wykonawca (karne, opanowanie, presja) vs bramkarz (refleks, sam na sam); faule w polu karnym (drybling vs odbiór, agresja)
  const k = wyk.karne;
  const pKarny = k ? Math.max(0.55, Math.min(0.92, 0.76 + (atr(k, "karne") * 0.6 + atr(k, "opan") * 0.25 + atr(k, "presja") * 0.15 - gkV(["ref", "jeden"])) / 220)) : 0.7;
  const faule = 1 + (srA(A.xi.filter((z) => z.poz !== "BR" && z.poz !== "OBR"), ["dryb", "przysp"]) - srA(B.xi.filter((z) => z.poz === "OBR"), ["odb", "ust"])) / 150 + (srA(B.xi, ["agr"]) - 48) / 250;
  const karny = BAZA.karny * Math.max(0.6, Math.min(1.5, faule)) * pKarny / 0.76;
  // wolne: wykonawca bezpośrednich vs bramkarz i mur
  const w = wyk.wolne;
  const mur = tB?.sfg?.mur === "duzy" ? 0.85 : tB?.sfg?.mur === "maly" ? 1.15 : 1;
  const wolneStyl = tA?.sfg?.wolne === "strzal" ? 1.15 : tA?.sfg?.wolne === "dosrodkowanie" ? 0.75 : 1;
  const fk = w ? Math.max(0.35, Math.min(2.4, 1 + (atr(w, "wolne") * 0.8 + atr(w, "dyst") * 0.2 - poziom) / 16 - (gkV(["ref", "przed"]) - poziom) / 60)) : 0.6;
  const wolny = BAZA.wolny * fk * mur * wolneStyl;
  // rożne: główki (gra głową + skoczność; najlepsza trójka) vs obrona rywala, wykonawca, wariant, krycie
  const top3 = (zs: Zawodnik[]) => { const v = zs.filter((z) => z.poz !== "BR").map((z) => atr(z, "glow") * 0.6 + atr(z, "skocz") * 0.4).sort((a, b) => b - a).slice(0, 3); return sr(v); };
  const powA = top3(A.xi), powB = top3(B.xi) * 0.8 + gkV(["przed", "chwyt"]) * 0.2;
  const r = wyk.rozne;
  let cor = 1 + (powA - powB) / 25 + (r ? (atr(r, "rozne") - poziom) / 40 : 0);
  const wariant = tA?.sfg?.rozne ?? "mieszane";
  if (wariant === "bliski") cor += (r ? (atr(r, "rozne") - poziom) / 60 : 0) + (srA(A.xi.filter((z) => z.poz !== "BR"), ["przysp", "zwin"]) - poziom) / 80;
  else if (wariant === "daleki") cor += (powA - powB) / 40;
  else if (wariant === "krotko") cor *= 0.8;
  const krycie = tB?.sfg?.obronaRoznych ?? "mieszane";
  if (krycie === "strefowe") cor *= 1 - (top3(B.xi) - poziom) / 200 - 0.02;
  else if (krycie === "indywidualne") cor *= 1 - (srA(B.xi.filter((z) => z.poz === "OBR"), ["kryc", "konc"]) - poziom) / 150 + 0.02;
  const rozny = BAZA.rozny * Math.max(0.45, Math.min(1.9, cor)) * Math.max(0.7, Math.min(1.4, glowkiMn));
  const zGry = BAZA.zGry;
  return { karny, wolny, rozny, zGry, pKarny, razem: karny + wolny + rozny + zGry };
}

// ═══════════════════════ Krycie indywidualne najgroźniejszego rywala ═══════════════════════
export function najgrozniejszy(xi: Zawodnik[]): Zawodnik | undefined {
  return xi.filter((z) => z.poz === "NAP" || z.poz === "POM").sort((a, b) => (atr(b, "wyk") * 0.4 + atr(b, "dryb") * 0.2 + b.umiej * 0.4) - (atr(a, "wyk") * 0.4 + atr(a, "dryb") * 0.2 + a.umiej * 0.4))[0];
}
/** Krycie indywidualne: kryjący (wskazany albo najlepszy w kryciu z obrony/DP) vs cel. Zwraca: mnożnik ataku rywala,
 *  mnożnik wagi strzeleckiej celu, mnożnik własnego ataku (kryjący mniej daje do przodu). */
export function kryjNajEfekt(s: StanGry, mojXi: Zawodnik[], rywalXi: Zawodnik[]): { cel?: Zawodnik; kryjacy?: Zawodnik; rywalAtak: number; celWaga: number; mojAtak: number } {
  const k = s.taktyka.kryjNaj;
  if (!k?.aktywne || poziomOpcji(s) < 3) return { rywalAtak: 1, celWaga: 1, mojAtak: 1 };
  const cel = najgrozniejszy(rywalXi); if (!cel) return { rywalAtak: 1, celWaga: 1, mojAtak: 1 };
  const kryjacy = mojXi.find((z) => z.id === k.kryjacy) ?? mojXi.filter((z) => z.poz === "OBR" || z.poz === "POM").sort((a, b) => (atr(b, "kryc") + atr(b, "konc") + atr(b, "przysp")) - (atr(a, "kryc") + atr(a, "konc") + atr(a, "przysp")))[0];
  if (!kryjacy) return { rywalAtak: 1, celWaga: 1, mojAtak: 1 };
  const f = Math.max(-1, Math.min(1, ((atr(kryjacy, "kryc") + atr(kryjacy, "konc") + atr(kryjacy, "przysp")) / 3 - (atr(cel, "dryb") + atr(cel, "bezP") + atr(cel, "przysp")) / 3) / 20));
  return { cel, kryjacy, rywalAtak: 1 - 0.035 * (1 + f), celWaga: 0.6 - 0.15 * f, mojAtak: 0.985 };
}

// ═══════════════════════ Plany na wynik ═══════════════════════
/** Plan, który powinien działać przy danym wyniku i minucie (różnica z perspektywy drużyny gracza). */
export function planNaWynik(s: StanGry, roznica: number, min: number): PlanTaktyczny | undefined {
  if (poziomOpcji(s) < 2) return undefined;
  const p = roznica > 0 ? s.taktyka.plany?.prowadzimy : roznica < 0 ? s.taktyka.plany?.przegrywamy : undefined;
  if (!p || min < (p.odMinuty ?? 60)) return undefined;
  return p;
}
export const NAST_MN: Record<Nastawienie, { swoje: number; rywala: number }> = {
  autobus: { swoje: 0.62, rywala: 0.6 }, obronne: { swoje: 0.82, rywala: 0.8 }, zrownowazone: { swoje: 1, rywala: 1 }, ofensywne: { swoje: 1.18, rywala: 1.15 },
};

// ═══════════════════════ Migracja ═══════════════════════
/** Stare zapisy: nowe instrukcje z dawnego „stylu ataku”, rejestracja własnych formacji. */
export function migrujTaktyke(s: StanGry): void {
  const t = s.taktyka; if (!t) return;
  if (t.stylAtaku && t.rozegranie === undefined && t.kanal === undefined) {
    if (t.stylAtaku === "posiadanie") t.rozegranie = "krotkie";
    else if (t.stylAtaku === "dlugie") t.rozegranie = "dlugie";
    else if (t.stylAtaku === "kontra") { t.rozegranie = "bezposrednie"; t.kontry = true; }
    else if (t.stylAtaku === "skrzydla") t.kanal = "skrzydla";
  }
  zarejestrujFormacjeWlasne(s);
  if (!FORMACJE[t.formacja]) { t.formacja = "4-4-2"; t.reczneSloty = false; }
}

/** Dopasowanie zawodnika do slotu siatki (UI: kolor obwódki). */
export function dopasowanieDoSlotuSiatki(z: Zawodnik, slotId: string): number { const sl = SLOT[slotId]; return sl ? dopasowanieDoSlotu(z, sl.poz) : 0; }
