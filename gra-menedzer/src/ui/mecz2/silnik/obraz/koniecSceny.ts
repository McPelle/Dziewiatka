// Lista „co zrobić, gdy zamknie się scena”: słuchacze szyny zdarzeń i zegary podpinane przy budowie stadionu. Osobny mały plik, bo używają go też wspólne moduły gry (stadion, hala, arena).
import type * as THREE from "three";

const konce = new WeakMap<THREE.Object3D, (() => void)[]>();
/** `o` — scena albo cokolwiek w niej; `f` — odpięcie. */
export const naKoniecSceny = (o: THREE.Object3D, f: () => void): void => { const l = konce.get(o); if (l) l.push(f); else konce.set(o, [f]); };
/** Zbiory osób trzymane przy meczu (emocje, ubiór): mecz zostaje w grze dla wyniku i statystyk, a przez jedną osobę trzymałby całą zamkniętą scenę (ok. 550 MB). Czyszczone, gdy nie ma już żadnej sceny. */
const zbiory = new Set<{ clear(): void }>();
export const oddajPoMeczu = (z: { clear(): void }): void => { zbiory.add(z); };
/** Kto zszedł z boiska na dobre (zmiana, czerwona kartka) i został zwolniony z karty, znika też z tych zbiorów: do końca meczu trzymały go całego, z siatkami i obrazami (po kilkanaście MB na osobę, przy pięciu zmianach w obu drużynach ponad 100 MB). */
export const zapomnijOsobe = (p: object): void => {
  const czyj = (v: unknown): boolean => v === p || (v as { p?: unknown } | null)?.p === p, z1 = (z: unknown): boolean => { if (z instanceof Map) { for (const [k, v] of z as Map<unknown, unknown>) if (czyj(k) || czyj(v)) z.delete(k); return true; } if (z instanceof Set) { for (const v of z as Set<unknown>) if (czyj(v)) z.delete(v); return true; } return false; };
  for (const z of zbiory) if (!z1(z)) for (const q of Object.values(z)) z1(q); /* zbiór złożony: kilka map jednego meczu (ubiór: postacie, wyjście, komplety) */
  for (const f of ludzieModulow) { try { f(p); } catch { /* reszta zapomina dalej */ } }
};
/** Osoba, której budowa skończyła się już po zamknięciu meczu (zmiennik w krokach, wyjście w trakcie wczytywania składów): sprzątanie jej nie widziało, więc znika z tych zbiorów tutaj. Zostawiona w jednym z nich trzymałaby przez obiekt meczu całą zamkniętą scenę (ok. 400 MB w następnym meczu). */
export const porzuconaOsoba = (p: { g: THREE.Object3D }): void => { zapomnijOsobe(p); p.g.removeFromParent(); p.g.traverse((o) => { (o.userData.zapomnijWlosy as (() => void) | undefined)?.(); }); };
/** Moduł, który pamięta ludzi po swojemu (bez `oddajPoMeczu`), dopisuje tu, jak ich zapomnieć. */
const ludzieModulow: ((p: object) => void)[] = []; export const przyZapomnieniu = (f: (p: object) => void): void => { ludzieModulow.push(f); };
const poWszystkich: (() => void)[] = [];
/** Czyszczenie modułu, gdy nie ma już żadnej sceny (zegar i liczby trwającego meczu). Podpina się raz, przy wczytaniu modułu. */
export const poOstatniejScenie = (f: () => void): void => { poWszystkich.push(f); };
export const wykonajPoOstatniej = (): void => { for (const f of poWszystkich) f(); for (const z of zbiory) z.clear(); zbiory.clear(); for (const f of (globalThis as { __poMeczu?: Set<() => void> }).__poMeczu ?? []) { try { f(); } catch { /* reszta sprząta dalej */ } } }; // __poMeczu: wspólne moduły gry (włosy), które nie znają silnika meczu
/** Wykonuje wszystko, co podpięto do sceny i jej części (woła sprzatanie.ts). */
export function wykonajKoniec(s: THREE.Object3D): void { s.traverse((o) => { for (const f of konce.get(o) ?? []) { try { f(); } catch { /* sprzątanie idzie dalej */ } } konce.delete(o); }); }
