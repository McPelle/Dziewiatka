// Stan testowy zdjęcia drużyny: nowa gra (prawdziwy świat), klub gracza z pełnym sztabem → JSON z minimum danych dla podglądu 3D.
//   npx tsx scripts/zdjecie-druzyny/stan.ts [plik.json] [poziom] [indeks-klubu]
import fs from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { kadrZdjecia } from "../../src/engine/zdjeciaDruzyny";
import { zapewnijDna } from "../../src/engine/dna";
import type { Pracownik, StanGry } from "../../src/engine/types";

const plik = process.argv[2] ?? "/tmp/zdjecie_stan.json";
const s: StanGry = nowaGra("Andrzej Mazur");
const poziom = Number(process.argv[3] ?? 2), liga = s.ligi[Math.min(s.ligi.length, poziom) - 1];
rozpocznijKariere(s, [...liga.kluby].sort()[Number(process.argv[4] ?? 0) % liga.kluby.length]);
const kl = s.kluby[s.mojKlub];
// pełny sztab (klub gracza zwykle startuje bez specjalistów) — do sprawdzenia rozróżnialnych strojów sztabu
const os = (imie: string, nazwisko: string, rola: Pracownik["rola"], wiek: number): Pracownik => ({ id: `sztab-${nazwisko}`, imie, nazwisko, rola, wiek } as Pracownik);
kl.sztab = { asystent: os("Marek", "Zieliński", "asystent", 44), bramkarzy: os("Tomasz", "Kłos", "bramkarzy", 51), kondycja: os("Paweł", "Kruk", "kondycja", 36), fizjo: os("Anna", "Wójcik", "fizjo", 33) } as StanGry["kluby"][string]["sztab"];
try { (zapewnijDna as (s: StanGry) => void)(s); } catch { /* starsze API */ }
const z = kadrZdjecia(s)!;
const zawodnicy: StanGry["zawodnicy"] = {};
for (const o of z.zawodnicy) zawodnicy[o.id] = s.zawodnicy[o.id];
const wyj = { stan: { sezon: s.sezon, kolejka: s.kolejka, mojKlub: s.mojKlub, trener: s.trener, trenerDna: s.trenerDna, trenerWzrost: s.trenerWzrost, trenerWaga: s.trenerWaga, kapitan: s.kapitan, sponsorzy: s.sponsorzy, kluby: { [kl.id]: kl }, zawodnicy, ligi: s.ligi.filter((l) => l.kluby.includes(kl.id)) }, zdjecie: z };
fs.writeFileSync(plik, JSON.stringify(wyj));
console.log(plik, kl.nazwa, "zawodników:", z.zawodnicy.length, "sztab:", z.sztab.map((p) => p.rola).join(", "));
