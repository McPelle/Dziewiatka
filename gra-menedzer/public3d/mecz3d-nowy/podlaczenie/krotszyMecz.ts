// KRÓTSZY MECZ W HALI (Przepis 7.1: rozgrywki młodzieży mogą grać krócej). Młodzieżowe mistrzostwa Polski grają 2 × 10 albo 2 × 12 minut — długości są w engine/futsalPlaza/kategorieMMP (MMP_ZASADY.minuty).
// Gole, strzały, faule i kartki z zapisu zostają te same, tylko mieszczą się w mniejszej liczbie minut: jedna minuta sceny to kilka kolejnych minut relacji. Wynik i statystyki ligi się nie zmieniają.
import type { MinutaFPWejscie, HalaSceny } from "../../../src/ui/mecz3d/mostFP";
type Min = MinutaFPWejscie & Record<string, unknown>; type Zrodlo = HalaSceny["zrodlo"] & { okresMin?: number; podglad?: (min: number) => Min };
const suma = (L: Min[], f: (m: Min) => readonly [number, number]): [number, number] => L.reduce<[number, number]>((a, m) => [a[0] + f(m)[0], a[1] + f(m)[1]], [0, 0]);
/** Kilka kolejnych minut relacji jako jedna. Stany (faule połowy, kto na boisku, lotny) są z ostatniej, zdarzenia ze wszystkich. */
export function zlacz(L: Min[], okres: number): Min {
  const o = L[L.length - 1], lista = (k: string): object => { const v = L.flatMap((m) => (m[k] as unknown[] | undefined) ?? []); return v.length ? { [k]: v } : {}; }, technika = Object.assign({}, ...L.map((m) => m.technika ?? {})) as Record<string, unknown>;
  return { ...o, okres, sek: L.flatMap((m) => [...m.sek]), delta: { strz: suma(L, (m) => m.delta.strz), faule: suma(L, (m) => m.delta.faule), gole: suma(L, (m) => m.delta.gole) }, kartki: L.flatMap((m) => [...m.kartki]), ...lista("rzuty10m"), ...lista("timeouty"), ...lista("czterySekundy"), ...(Object.keys(technika).length ? { technika } : {}) } as unknown as Min;
}
/** Źródło sceny skrócone do `minut` minut (dwie połowy); bez liczby albo przy pełnym meczu — bez zmian. */
export function krotszyMecz(h: HalaSceny, minut?: number): HalaSceny {
  const z = h.zrodlo as Zrodlo, D = z.dlugosc; if (!minut || minut >= D || z.dyscyplina !== "futsal") return h; const od = (i: number): number => Math.round((i * D) / minut), polowa = minut / 2;
  const daj = (f: (min: number) => Min) => (i: number): Min => zlacz(Array.from({ length: Math.max(1, od(i + 1) - od(i)) }, (_, j) => f(Math.min(D - 1, od(i) + j))), i < polowa ? 1 : 2);
  return { ...h, zrodlo: { ...z, dlugosc: minut, okresMin: polowa, minuta: daj((m) => z.minuta(m) as Min), ...(z.podglad ? { podglad: daj((m) => z.podglad!(m)) } : {}) } as HalaSceny["zrodlo"] };
}
