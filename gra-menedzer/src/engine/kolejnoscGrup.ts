// Naturalna kolejność grup lig: „gr. I < gr. II < … < gr. X”, „grupa 2 < grupa 10”, „Poznań 1 < Poznań 2”.
// Bez importów (bezpieczne dla src/data/* i UI). Używaj WSZĘDZIE, gdzie listujesz grupy/ligi (wybór kariery, przegląd lig,
// selektory tabel, mapa): kolejność ścieżek w danych wynika z podziału terytorialnego, a nie z numeru grupy.

const RZ: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };

/** Liczba rzymska → arabska (0, gdy to nie jest liczba rzymska). */
export function rzymskaNaLiczbe(r: string): number {
  const t = r.toUpperCase();
  if (!/^[IVXLC]+$/.test(t)) return 0;
  let v = 0;
  for (let i = 0; i < t.length; i++) { const a = RZ[t[i]], b = RZ[t[i + 1]] ?? 0; v += a < b ? -a : a; }
  return v;
}

const RE_GR = /\bgr(?:upa|\.)?\s*([IVXLC]+|\d+)\b/i;
const RE_KONIEC = /(^|[\s(])([IVX]+|\d+)(\)?)\s*$/; // „(Radom II)”, „Jelenia Góra 3”, „Grupa Wschód 2” — numer na końcu

/** Numer grupy z nazwy ligi („… (gr. VI)”, „…, grupa 3”, „Grupa IV”, „gr.2”, „(Warszawa VII)”) albo null. */
export function numerGrupy(nazwa: string): number | null {
  const m = nazwa.match(RE_GR);
  if (m) return /^\d+$/.test(m[1]) ? +m[1] : rzymskaNaLiczbe(m[1]) || null;
  const k = nazwa.match(RE_KONIEC);
  if (k) return /^\d+$/.test(k[2]) ? +k[2] : rzymskaNaLiczbe(k[2]) || null;
  return null;
}

/** Klucz porównania: nazwa bez numeru grupy (by grupować po podokręgu/szczeblu), potem numer. */
function rdzen(nazwa: string): string {
  const bez = RE_GR.test(nazwa) ? nazwa.replace(/\(?\s*\bgr(?:upa|\.)?\s*([IVXLC]+|\d+)\b\s*\)?/i, " ") : nazwa.replace(RE_KONIEC, "$1$3");
  return bez.replace(/[\s,—–-]+$/g, "").replace(/\(\s*\)/g, "").replace(/\s+/g, " ").trim();
}

/** Porównanie „naturalne” nazw lig/grup: ten sam rdzeń → po numerze grupy; inne → alfabetycznie (z liczbami numerycznie). */
export function porownajGrupy(a: string, b: string): number {
  const ra = rdzen(a), rb = rdzen(b);
  if (ra !== rb) return ra.localeCompare(rb, "pl", { numeric: true });
  const na = numerGrupy(a) ?? 0, nb = numerGrupy(b) ?? 0;
  return na - nb || a.localeCompare(b, "pl", { numeric: true });
}

/** Sortuje listę (kopia) wg nazwy grupy: `sortujGrupy(lista, (x) => x.nazwa)`.
 *  Gdy numery grup są w liście unikalne (numeracja wspólna dla całego związku, np. Wielkopolska: „Piła / klasa B gr. I”,
 *  „Poznań / klasa B gr. III”) — sortuje po samym numerze; inaczej po podokręgu, potem po numerze. */
export function sortujGrupy<T>(lista: readonly T[], nazwa: (x: T) => string): T[] {
  const nr = lista.map((x) => numerGrupy(nazwa(x)));
  const wspolna = nr.length > 1 && nr.every((n) => n != null) && new Set(nr).size === nr.length;
  if (wspolna) return [...lista].sort((a, b) => (numerGrupy(nazwa(a)) ?? 0) - (numerGrupy(nazwa(b)) ?? 0));
  return [...lista].sort((a, b) => porownajGrupy(nazwa(a), nazwa(b)));
}
