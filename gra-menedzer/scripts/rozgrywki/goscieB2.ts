// [rozgrywki] 2.1.22 (B2, łowca błędów): klub z piramidy, który kiedyś powstał jako gość Pucharu Polski (generatorPucharow
// klubDlaDruzyny → goscPP), po spadku poza piramidę nie znika z kadrą (sprzatnijGosci). Przypadek z gry: Beskid Andrychów
// (3. Liga gr. IV) — 23 zawodników skasowanych przy przejściu na 2028.
//   npx tsx scripts/rozgrywki/goscieB2.ts
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const SZ = await import("../../src/engine/sezon");
  const G = await import("../../src/engine/generatorPucharow/silnik");
  let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
  type K = { goscPP?: number };
  ustawZiarno(2026);
  const s = nowaGra("B2", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const moj = Object.values(s.kluby).find((k) => k.poziom === 6 && !k.rezerwaDla && !k.pozaPiramida)!; SZ.rozpocznijKariere(s, moj.id);
  const l4 = s.ligi[3]; const id = l4.kluby.find((k) => k !== s.mojKlub)!; const k = s.kluby[id];
  // 1) gość PP z tego samego sezonu, który gra w lidze (znacznik został z dnia utworzenia)
  (k as typeof k & K).goscPP = s.sezon;
  G.sprzatnijGosci(s, new Set());
  ok((k as typeof k & K).goscPP == null && !!s.kluby[id], "sprzątanie: klub w lidze traci znacznik gościa PP (także utworzony w bieżącym sezonie)");
  // 2) po spadku poza piramidę — w kolejnym sezonie nie jest kasowany
  const kadra = [...k.zawodnicy];
  l4.kluby = l4.kluby.filter((x) => x !== id); k.pozaPiramida = true; s.sezon++;
  G.sprzatnijGosci(s, new Set());
  ok(!!s.kluby[id] && kadra.every((z) => !!s.zawodnicy[z]), `po spadku poza piramidę klub zostaje z kadrą (${kadra.length} zawodników)`);
  s.sezon--; l4.kluby.push(id); k.pozaPiramida = false;
  // 3) przełom sezonu: znacznik zdjęty z klubów lig (zdejmijGosciWLigach w nowySezon)
  const id2 = s.ligi[4].kluby.find((x) => x !== s.mojKlub)!; (s.kluby[id2] as typeof k & K).goscPP = s.sezon;
  SZ.nowySezon(s);
  const k2 = s.kluby[id2] as (typeof k & K) | undefined;
  ok(!!k2 && k2.goscPP == null, "przełom sezonu: klub lig piramidy bez znacznika gościa PP");
  // 4) zwykły gość PP spoza lig (bez historii ligowej) — sprzątany jak dotąd
  const gid = G.klubDlaDruzyny(s, { nazwa: "Testowy Gość B2", miasto: "Gdzieś", woj: "małopolskie", poziom: 8 } as Parameters<typeof G.klubDlaDruzyny>[1]);
  (s.kluby[gid] as typeof k & K).goscPP = s.sezon - 1; const gz = [...s.kluby[gid].zawodnicy];
  G.sprzatnijGosci(s, new Set());
  ok(!s.kluby[gid] && gz.every((z) => !s.zawodnicy[z]), "gość PP spoza lig z poprzedniego sezonu — usunięty z kadrą (jak dotąd)");
  console.log(bledy ? `\n✗ ${bledy}` : "\n✓ B2: kluby piramidy nie są kasowane jako goście PP");
  process.exit(bledy ? 1 : 0);
}
main();
