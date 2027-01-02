// Koniec sceny meczu: nic poza nią nie może jej trzymać. Jedna scena to 22 postacie, sztab, trybuny i stan gry — ok. 100 MB buforów i 25 MB obiektów — a karta telefonu żyje przez wiele meczów.
// Trzy rodzaje uchwytów: słuchacze szyny zdarzeń (koniecSceny.ts), kolejki ludzi do zbudowania i okienka do prób (window.__…), które wskazują tylko bieżącą scenę i znikają razem z nią.
import type * as THREE from "three";
import { poLudziach, zObiektu } from "./dobudowa";
import { wykonajKoniec, wykonajPoOstatniej } from "./koniecSceny";
import { zamykanie } from "./naKarcie";
import { zywi } from "./pieczone";

const zyje = new Set<THREE.Object3D>();
/** wskazują scenę, silnik albo ich części; w grze nikt ich nie czyta po meczu */ const OKIENKA = ["__scena", "__scenaTestu", "__rdzenFP", "__boisko", "__boiskoStare", "__ludzie3d", "__pieczone", "__przedmecz", "__otoczenieNowejSceny", "__kibiceZBliska", "__pilkaMeczu", "__opaskaPamiec"];
/** wspólne moduły gry trzymają w trakcie meczu mniejsze pamięci podręczne (twarz3d: karty włosów) */ const mecz = (tak: boolean): void => { (globalThis as { __mecz3dTrwa?: boolean }).__mecz3dTrwa = tak; };
export const scenaRusza = (s: THREE.Object3D): void => { zyje.add(s); mecz(true); };
/** Zamyka scenę: odpina słuchaczy, `oddaj` zwalnia kartę graficzną, potem znikają uchwyty. Powtórka akcji ma własną scenę nad meczem: dopóki mecz pod nią żyje, znikają tylko jej własne uchwyty. */
export function scenaZamknieta(s: THREE.Object3D, silnik: unknown, oddaj: () => void): void {
  zyje.delete(s); const W = globalThis as unknown as Record<string, unknown>, jej = (n: string) => { const q = W[n] as { scena?: unknown } | undefined; return q === s || (!!silnik && q === silnik) || q?.scena === s; };
  if (silnik) (silnik as { maPostac?: unknown }).maPostac = undefined; /* silnik zostaje przy meczu (wynik, statystyki), scena — nie */
  wykonajKoniec(s); const czesci = [...s.children]; if (!zyje.size) zamykanie.zacznij(); zamykanie.trwa = !zyje.size; oddaj(); if (!zyje.size) for (const o of czesci) o.traverse((x) => { (x.userData.zapomnijWlosy as (() => void) | undefined)?.(); }); /* funkcje wieszane na włosach pamiętają całą osobę, a materiał włosów przeżywa mecz */
  for (const n of OKIENKA) if (W[n] !== undefined && (!zyje.size || jej(n))) W[n] = undefined;
  if (!zyje.size || zywi.scena === s) { zywi.rysuje = null; zywi.scena = null; } if (!zyje.size) { mecz(false); poLudziach.length = 0; zObiektu.length = 0; wykonajPoOstatniej(); }
  for (const o of czesci) if (o.parent === s) o.parent = null; s.children = []; s.userData = {}; if (zamykanie.trwa) zamykanie.koniec(); // zapomniany uchwyt do jednej części nie trzyma całej sceny
}
