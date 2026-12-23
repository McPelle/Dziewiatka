// Przekroje trybun wybranych stadionów (dach, poziomy, rzędy) + wynik widocznoscNieba i dawnej krzywej → JSON dla Blendera.
// Użycie: npx tsx scripts/generatory/lightmapyTrybun/przekroje.ts WYJ.json "Lech Poznań" "Legia Warszawa" …
import "../../testy-gry/srodowisko";
import * as fs from "fs";
import * as THREE from "three";
import { pojemnoscKlubu } from "../../../src/data/pojemnosci";
import { ksztaltStadionu } from "../../../src/data/ksztaltyStadionow";
import { ksztaltOgolny, ksztaltZDachami } from "../../../src/ui/three/ksztaltTrybun";
import { zbudujTrybuny } from "../../../src/ui/three/trybuny3d";
import type { Klub } from "../../../src/engine/types";
(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
const [wyj, ...nazwy] = process.argv.slice(2);
const wynik: Record<string, unknown[]> = {};
for (const nazwa of nazwy) {
  const poj = pojemnoscKlubu(nazwa) ?? 15000;
  const klub = { nazwa, miasto: "", poziom: 1, pojemnosc: poj, obiekty: {} } as unknown as Klub;
  const ks = ksztaltZDachami(ksztaltStadionu(nazwa) ?? ksztaltOgolny(klub, "#ffffff", "#000000"), klub);
  const hak: unknown[] = []; (globalThis as { __przekrojeTrybun?: unknown[] }).__przekrojeTrybun = hak;
  zbudujTrybuny(ks, poj, new THREE.MeshBasicMaterial(), { lekka: false, snieg: false, kol1: "#fff", kol2: "#000", y0: 1.2 }, 1);
  wynik[nazwa] = hak; console.log(nazwa, "przekrojów:", hak.length);
}
fs.writeFileSync(wyj, JSON.stringify(wynik));
