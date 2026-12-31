// SR1.3: nowi juniorzy bez powtórek. Prawdziwy generator gry: nowa kariera, potem kolejne nabory do akademii; każdy junior ma własne DNA i twarz, której nie ma nikt inny.
//   npx tsx scripts/grafika4k/juniorzy.ts [ile juniorów]      WYNIK OK / BŁĄD
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki)
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { naborUlicy, juniorzyNowySezon } from "../../src/engine/juniorzy";
import { dnaOsoby } from "../../src/engine/dna";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { doPorownania, roznica, type Osoba } from "./podobienstwo";
import type { StanGry, Zawodnik } from "../../src/engine/types";

ustawZiarno(20261230); const log = console.log; console.log = () => {}; console.warn = () => {};
const ILE = +(process.argv[2] ?? 1500), s: StanGry = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[0]);
const zebrani = new Map<string, Zawodnik>(), dodaj = (id: string) => { const z = s.zawodnicy[id]; if (z && !zebrani.has(id)) zebrani.set(id, z); };
for (const k of Object.values(s.kluby)) for (const id of k.juniorzy ?? []) dodaj(id); const naStarcie = zebrani.size, moj = s.kluby[s.mojKlub];
let sezony = 0; for (let t = 0; t < 400 && zebrani.size < ILE; t++) { moj.juniorzy = []; try { juniorzyNowySezon(s); } catch { /* nabór roczny */ } for (let q = 0; q < 46; q++) naborUlicy(s); for (const id of moj.juniorzy ?? []) dodaj(id); s.sezon++; sezony++; }
const L = [...zebrani.values()], dna = new Map<number, string>(); let te = 0; for (const z of L) { const d = z.dna ?? dnaOsoby("zawodnik", z.id); if (dna.has(d)) te++; dna.set(d, z.id); }
const O: Osoba[] = L.map((z) => doPorownania(`${z.imie} ${z.nazwisko} ${z.wiek} l.`, parametryTwarzy({ seed: z.imie + z.nazwisko, dna: z.dna ?? dnaOsoby("zawodnik", z.id), wiek: z.wiek, kraj: z.kraj, rola: "junior" })));
let naj = 9, kto = ""; const bl: number[] = []; for (let i = 0; i < O.length; i++) { let m = 9; for (let j = 0; j < O.length; j++) if (i !== j) { const d = roznica(O[i], O[j]); if (d < m) m = d; if (d < naj) { naj = d; kto = `${O[i].id} – ${O[j].id}`; } } bl.push(m); } bl.sort((a, b) => a - b);
const im = new Set(L.map((z) => `${z.imie} ${z.nazwisko}`)).size;
log(`juniorów ${L.length} (na starcie kariery ${naStarcie}, potem ${sezony} sezonów naborów), różnych imion i nazwisk ${im}, powtórzone DNA: ${te}`);
log(`najbliższa para: ${naj.toFixed(3)} (${kto}); mediana najbliższego podobieństwa ${bl[bl.length >> 1].toFixed(3)} (0 — bliźniaki, ok. 1 — zupełnie inne osoby)`);
const zle = te > 0 || naj < 0.2; log(zle ? "WYNIK: BŁĄD" : "WYNIK: OK"); process.exit(zle ? 1 : 0);
