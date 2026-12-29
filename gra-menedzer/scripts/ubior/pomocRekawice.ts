// Para rękawic z rejestru gry do testów i podglądów 3D (te same pola, które dostaje postać w meczu).
import { rekawiceZRejestru } from "../../src/engine/generatorKorkow";
export function rekawiceAkcesoria(dna: number) { const r = rekawiceZRejestru({ id: `pr${dna}`, dna, wiek: 27, poziom: 1, kraj: "POL", bramkarz: true }, { sezon: 2026 }); return { rekawiczki: r.kolor, rekawiceMarka: r.marka.nazwa, rekawiceBr: { akcent: r.akcent, dlon: r.dlon, kroj: r.kroj, detale: r.detale, napis: "KOWALSKI" } }; }
