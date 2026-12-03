// Relacje kibicowskie zebrane w całym kraju (scripts/kibice: karty ekip stadionowioprawcy.net, sekcje „Kibice”
// pl.wikipedia) — zastosowanie do danych gry. Dane w relacjeKibicowSiec.ts (plik generowany), źródła i daty odczytu
// w scripts/kibice/zrodla.json. Bez importów modułów gry (tylko dane) — brak cykli.
// Kolejność ważności: aktualna relacja z sieci (stan 2026) > dane ręczne/generatora województw; relacja oznaczona jako
// „była” (zerwana zgoda, wygasła kosa) usuwa z gry parę tego samego typu i trafia do RELACJE_BYLE (opis w UI i na meczu).
// Rezerwy dziedziczą relacje pierwszej drużyny (REZERWY_SIECI: rezerwa → pierwsza drużyna, z list klubów gry).
import { RELACJE_SIECI, RELACJE_ZAGRANICZNE, DERBY_SIECI, REZERWY_SIECI, ALIASY_SIECI, type RelacjaSieci } from "./relacjeKibicowSiec";

export { RELACJE_SIECI, RELACJE_ZAGRANICZNE, DERBY_SIECI, type RelacjaSieci };
type Typ = "zgoda" | "uklad" | "kosa";
const para = (a: string, b: string) => (a < b ? a + "\n" + b : b + "\n" + a);
const bezDopisku = (x: string) => x.replace(/\s*\(.*?\)\s*$/, "").trim();
const ETYKIETA: Record<Typ, string> = { zgoda: "Zgoda", uklad: "Układ", kosa: "Kosa" };

/** Byłe relacje (zerwane zgody, wygasłe układy/kosy) — tylko do opisu; nie działają jak aktualne. */
export const RELACJE_BYLE: RelacjaSieci[] = RELACJE_SIECI.filter((r) => r.stan === "byla");
const AKTUALNE = RELACJE_SIECI.filter((r) => r.stan === "aktualna");

function nazwaRelacji(r: RelacjaSieci): string {
  return r.nazwa ?? `${ETYKIETA[r.typ]} ${r.a} – ${r.b}${r.od ? ` [od ${r.od}]` : ""}`;
}

/** Nazwy klubów w danych relacji → nazwy w grze („KKS Kalisz” → „KKS 1925 Kalisz”); pary z klubem zagranicznym
 * (przeniesione do RELACJE_ZAGRANICZNE) usunięte z listy par. Dla DERBY / PRZYJAZNIE / RELACJE_KIBICOW. */
export function stosujNazwy<T extends { a: string; b: string }>(lista: T[]): void {
  for (let i = lista.length - 1; i >= 0; i--) {
    const x = lista[i], a = ALIASY_SIECI[x.a] ?? x.a, b = ALIASY_SIECI[x.b] ?? x.b;
    if (a === "" || b === "" || a === b) { lista.splice(i, 1); continue; }
    if (a !== x.a || b !== x.b) lista[i] = { ...x, a, b };
  }
}

/** Relacje gry (RELACJE_KIBICOW): byłe usunięte, typy z sieci nadpisują stare, nowe dopisane, rezerwy dziedziczą. */
export function stosujRelacje<T extends { a: string; b: string; typ: Typ; nazwa?: string }>(lista: T[]): void {
  stosujNazwy(lista);
  const akt = new Map(AKTUALNE.map((r) => [para(r.a, r.b), r] as const));
  const byle = new Set(RELACJE_BYLE.filter((r) => !akt.has(para(r.a, r.b))).map((r) => para(r.a, r.b) + "\n" + r.typ));
  const juz = new Set<string>();
  const widziane = new Set<string>(); // duplikaty par z różnych plików danych — zostaje pierwszy wpis
  for (let i = 0; i < lista.length; i++) { const k = para(lista[i].a, lista[i].b) + "\n" + lista[i].typ; if (widziane.has(k)) lista.splice(i--, 1); else widziane.add(k); }
  for (let i = lista.length - 1; i >= 0; i--) {
    const x = lista[i], k = para(x.a, x.b);
    if (byle.has(k + "\n" + x.typ) || (byle.has(k + "\nzgoda") && x.typ === "uklad")) { lista.splice(i, 1); continue; }
    const r = akt.get(k);
    if (r && r.typ !== x.typ) lista[i] = { ...x, typ: r.typ, nazwa: nazwaRelacji(r) };
    juz.add(k);
  }
  for (const r of AKTUALNE) if (!juz.has(para(r.a, r.b))) { juz.add(para(r.a, r.b)); lista.push({ a: r.a, b: r.b, typ: r.typ, nazwa: nazwaRelacji(r) } as T); }
  // rezerwy: „Legia II Warszawa” ma relacje „Legia Warszawa” (z drugą stroną i z jej rezerwami)
  const rez: Record<string, string[]> = {};
  for (const [r, p] of Object.entries(REZERWY_SIECI)) (rez[p] ??= []).push(r);
  const n = lista.length;
  for (let i = 0; i < n; i++) {
    const x = lista[i];
    const ra = [x.a, ...(rez[x.a] ?? [])], rb = [x.b, ...(rez[x.b] ?? [])];
    if (ra.length === 1 && rb.length === 1) continue;
    for (const a of ra) for (const b of rb) {
      const k = para(a, b);
      if (a === b || juz.has(k)) continue;
      juz.add(k); lista.push({ ...x, a, b });
    }
  }
}

/** Listy zgód/kos w GRUPY_KIBICOW (tylko istniejące wpisy klubów): byłe usunięte, aktualne z sieci dopisane/przeniesione. */
export function stosujGrupy(rec: Record<string, { zgody?: string[]; kosy?: string[] }>): void {
  const akt = new Map(AKTUALNE.map((r) => [para(r.a, r.b), r] as const));
  const wyrzuc = (g: { zgody?: string[]; kosy?: string[] }, pole: "zgody" | "kosy", inny: string) => {
    if (g[pole]) g[pole] = g[pole]!.filter((x) => bezDopisku(x) !== inny);
  };
  for (const g of Object.values(rec)) for (const pole of ["zgody", "kosy"] as const) if (g[pole]) {
    const l = g[pole]!.map((x) => { const y = ALIASY_SIECI[bezDopisku(x)]; return y === undefined ? x : y; }).filter((x) => x !== "");
    g[pole] = [...new Set(l)];
  }
  for (const r of RELACJE_BYLE) {
    if (akt.has(para(r.a, r.b))) continue;
    const pole = r.typ === "kosa" ? "kosy" : "zgody";
    if (rec[r.a]) wyrzuc(rec[r.a], pole, r.b);
    if (rec[r.b]) wyrzuc(rec[r.b], pole, r.a);
  }
  for (const r of AKTUALNE) for (const [x, y] of [[r.a, r.b], [r.b, r.a]] as const) {
    const g = rec[x]; if (!g) continue;
    const pole = r.typ === "kosa" ? "kosy" : "zgody", inne = pole === "kosy" ? "zgody" : "kosy";
    wyrzuc(g, inne, y);
    const l = (g[pole] ??= []);
    if (!l.some((z) => bezDopisku(z) === y)) l.push(y);
  }
  symetriaGrup(rec);
}

/** Symetria list zgód/kos w GRUPY_KIBICOW: A ma B ⇒ B (jeśli ma wpis) ma A na tej samej liście — chyba że B ma A
 * na liście przeciwnej (sprzeczność zostaje do kontroli w scripts/kibice/sprawdz.ts). Wpis pod nazwą spoza gry
 * („KKS Kalisz”) dokłada się do wpisu pod nazwą gry (ALIASY_SIECI). */
function symetriaGrup(rec: Record<string, { zgody?: string[]; kosy?: string[] }>): void {
  for (const [n, y] of Object.entries(ALIASY_SIECI)) if (y && rec[n] && rec[y] && n !== y) for (const pole of ["zgody", "kosy"] as const)
    for (const x of rec[n][pole] ?? []) if (!(rec[y][pole] ??= []).includes(x)) rec[y][pole]!.push(x);
  for (const [n, g] of Object.entries(rec)) for (const pole of ["zgody", "kosy"] as const) for (const x0 of g[pole] ?? []) {
    const x = bezDopisku(x0), gb = rec[x];
    if (!gb || x === n) continue;
    const inne = pole === "kosy" ? "zgody" : "kosy";
    if ([...(gb.zgody ?? []), ...(gb.kosy ?? [])].some((z) => bezDopisku(z) === n) || (gb[inne] ?? []).some((z) => bezDopisku(z) === n)) continue;
    (gb[pole] ??= []).push(n);
  }
}

/** Przyjaźnie z derby.ts: para, która wg sieci jest dziś kosą albo byłą zgodą, przestaje być meczem przyjaźni. */
export function stosujPrzyjaznie<T extends { a: string; b: string }>(lista: T[]): void {
  stosujNazwy(lista);
  const akt = new Map(AKTUALNE.map((r) => [para(r.a, r.b), r] as const));
  const byla = new Set(RELACJE_BYLE.filter((r) => r.typ !== "kosa").map((r) => para(r.a, r.b)));
  for (let i = lista.length - 1; i >= 0; i--) {
    const k = para(lista[i].a, lista[i].b), r = akt.get(k);
    if (r ? r.typ === "kosa" : byla.has(k)) lista.splice(i, 1);
  }
}

/** Patronaty kibicowskie (AFILIACJE): klub, którego zgoda z patronem jest wg sieci była albo dziś jest kosą, traci patronat. */
export function stosujAfiliacje(rec: Record<string, string>): void {
  const akt = new Map(AKTUALNE.map((r) => [para(r.a, r.b), r] as const));
  const byla = new Set(RELACJE_BYLE.filter((r) => r.typ !== "kosa" && !r.niepotwierdzona).map((r) => para(r.a, r.b)));
  for (const [k, p] of Object.entries(rec)) { const r = akt.get(para(k, p)); if (r ? r.typ === "kosa" : byla.has(para(k, p))) delete rec[k]; }
}

/** Była relacja pary (dla opisu meczu), jeśli brak aktualnej. */
export function bylaRelacja(a: string, b: string): RelacjaSieci | undefined {
  const k = para(REZERWY_SIECI[a] ?? a, REZERWY_SIECI[b] ?? b);
  if (AKTUALNE.some((r) => para(r.a, r.b) === k)) return undefined;
  return RELACJE_BYLE.find((r) => para(r.a, r.b) === k);
}
/** Pierwsza drużyna dla rezerw (z list gry) — do opisów relacji. */
export const pierwszaDruzynaKibicow = (n: string): string => REZERWY_SIECI[n] ?? n;
