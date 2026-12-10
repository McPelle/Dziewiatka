// Odnowa puli nowych klubów (łatka 1.6): miejscowość klubu wycofanego od LAT_DO_ODNOWY sezonów wraca do puli —
// kluby w 16 województwach nigdy się nie kończą, a każdy nowy klub nadal powstaje w prawdziwej miejscowości.
//   npx tsx scripts/nowy-sezon/tester-odnowa-puli.ts
async function main() {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { wolneMiejscowosci, LAT_DO_ODNOWY } = await import("../../src/engine/generatorNowychKlubow");
  const { wojLigi } = await import("../../src/engine/regiony");
  let ok = 0, zle = 0; const T = (n: string, w: boolean, sz = "") => { if (w) ok++; else { zle++; console.log(`✗ ${n}${sz ? " — " + sz : ""}`); } };
  const sc = SCIEZKI as unknown as { id: string; ligi: unknown[] }[];
  const widziane = new Set<string>();
  for (const sciezka of sc) {
    const l = sciezka.ligi[sciezka.ligi.length - 1] as string | { nazwa: string };
    const woj = (wojLigi as (n: string) => string[] | undefined)(typeof l === "string" ? l : l.nazwa)?.[0];
    if (!woj || widziane.has(woj)) continue;
    const s = nowaGra("Tester odnowy puli", sciezka as never);
    const ost = s.ligi.length - 1;
    const wolne = wolneMiejscowosci(s, ost);
    if (!wolne.length) continue;
    widziane.add(woj);
    const e = wolne[0];
    const id = "__test_odnowa";
    s.kluby[id] = { id, nazwa: `Test ${e.m}`, miasto: e.m, woj, adresUrzedowy: { miejscowosc: e.m, kod: e.kod, woj, osmBoisko: e.boisko.osm } } as never;
    T(`${woj}: działający klub zajmuje ${e.m}`, !wolneMiejscowosci(s, ost).some((x) => x.m === e.m));
    (s.kluby[id] as { wycofany?: unknown }).wycofany = { sezon: s.sezon - (LAT_DO_ODNOWY - 1), powrot: s.sezon + 1 };
    T(`${woj}: świeżo wycofany (${LAT_DO_ODNOWY - 1} sez.) nadal zajmuje ${e.m}`, !wolneMiejscowosci(s, ost).some((x) => x.m === e.m));
    (s.kluby[id] as { wycofany?: unknown }).wycofany = { sezon: s.sezon - LAT_DO_ODNOWY, powrot: s.sezon - 1 };
    T(`${woj}: po ${LAT_DO_ODNOWY} sezonach ${e.m} wraca do puli`, wolneMiejscowosci(s, ost).some((x) => x.m === e.m));
    T(`${woj}: wszystkie wolne miejscowości są z prawdziwej puli`, wolneMiejscowosci(s, ost).every((x) => !!x.boisko?.osm && !!x.kod));
  }
  console.log(`województwa z pulą sprawdzone: ${widziane.size} (${[...widziane].join(", ")})`);
  console.log(`\nOdnowa puli nowych klubów: ${ok} OK, ${zle} BŁĘDÓW`);
  process.exit(zle || widziane.size < 16 ? 1 : 0);
}
main();
