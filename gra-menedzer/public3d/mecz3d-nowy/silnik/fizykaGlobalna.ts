// Fizyka naszego rdzenia (src/ui/mecz3d/rdzen) pod nazwą, której szuka mecz.js — ten sam kod co w scenie, bez kopii fizyka.js.
import { celuj, kopia, krokPilki, nowaPilka, predkosc, symuluj } from "../../../src/ui/mecz3d/rdzen/pilka";
import { kolizje, krokCiala, noweCialo, obrocKu, profilZAtrybutow, wyskok } from "../../../src/ui/mecz3d/rdzen/ciala";
import { nawierzchnia } from "../../../src/ui/mecz3d/rdzen/stale";

(globalThis as unknown as { Fizyka: unknown }).Fizyka = { celuj, kopia, krokPilki, nowaPilka, predkosc, symuluj, kolizje, krokCiala, noweCialo, obrocKu, profilZAtrybutow, wyskok, nawierzchnia };
