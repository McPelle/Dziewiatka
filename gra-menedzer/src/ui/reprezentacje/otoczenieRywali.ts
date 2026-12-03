// Rejestruje prawdziwe otoczenie OSM stadionów kadr rywali (src/data/reprezentacje-zagraniczne/otoczenie.ts, © autorzy OSM, ODbL)
// jako źródło dla sceny meczu (ui/three/otoczenieZagraniczne). Nazwy: kraj (stadion kadry A), „kraj U21”…, nazwa stadionu.
// Importowany leniwie razem ze sceną 3D (ui/leniwe/trojwymiar.tsx); dane w osobnym kawałku.
import { dodajZrodloOtoczenia } from "../three/otoczenieZagraniczne";

dodajZrodloOtoczenia(() => import("../../data/reprezentacje-zagraniczne/otoczenie").then((m) =>
  Object.entries(m.OTOCZENIE_Z).map(([id, dane]) => ({ nazwy: [id, ...(m.NAZWY_OTOCZENIA_Z[id] ?? [])], dane }))));
