// Lista „co zrobić, gdy zamknie się scena”: słuchacze szyny zdarzeń i zegary podpinane przy budowie stadionu. Osobny mały plik, bo używają go też wspólne moduły gry (stadion, hala, arena).
import type * as THREE from "three";

const konce = new WeakMap<THREE.Object3D, (() => void)[]>();
/** `o` — scena albo cokolwiek w niej; `f` — odpięcie. */
export const naKoniecSceny = (o: THREE.Object3D, f: () => void): void => { const l = konce.get(o); if (l) l.push(f); else konce.set(o, [f]); };
const poWszystkich: (() => void)[] = [];
/** Czyszczenie modułu, gdy nie ma już żadnej sceny (zegar i liczby trwającego meczu). Podpina się raz, przy wczytaniu modułu. */
export const poOstatniejScenie = (f: () => void): void => { poWszystkich.push(f); };
export const wykonajPoOstatniej = (): void => { for (const f of poWszystkich) f(); };
/** Wykonuje wszystko, co podpięto do sceny i jej części (woła sprzatanie.ts). */
export function wykonajKoniec(s: THREE.Object3D): void { s.traverse((o) => { for (const f of konce.get(o) ?? []) { try { f(); } catch { /* sprzątanie idzie dalej */ } } konce.delete(o); }); }
