// Łowca błędów B3 (2.1.23): kluby AI poniżej MIN_POLAKOW (8 zawodników z polskim obywatelstwem w zespole — uchwała PZPN VIII/124
// § 35 ust. 8, mecz.ts) przez N sezonów, na szczebel: w trakcie sezonu (dzień z największą liczbą takich klubów) i na koniec sezonu,
// plus najmniejsza liczba Polaków w klubie AI. Kluby AI = polskie (bez `kraj` lub „Polska”), w rozgrywkach (bez pozaLiga /
// pozaPiramida / wycofany), bez klubu gracza; zespoły rezerw liczone osobno („w każdym zespole”).
//   npx tsx scripts/ekonomia-rownowaga/polacyDziesiec.ts [--sezony 10] [--ziarno 2026]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { ilePolakow, MIN_POLAKOW } = await import("../../src/engine/mecz");
  const N = Number(arg("--sezony", "10"));
  ustawZiarno(Number(arg("--ziarno", "2026"))); const s = nowaGra("Polacy", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const poziomy = [...new Set(s.ligi.map((l) => l.poziom))].sort((a, b) => a - b);
  const kluby = () => Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && !k.pozaLiga && !k.pozaPiramida && !k.wycofany
    && (!(k as { kraj?: string }).kraj || (k as { kraj?: string }).kraj === "Polska") && k.zawodnicy.length > 0);
  const pomiar = () => { const m = new Map<number, { pod: number; ile: number; min: number; nazwy: string[] }>();
    for (const k of kluby()) { const n = ilePolakow(s, k.id); const x = m.get(k.poziom) ?? { pod: 0, ile: 0, min: 99, nazwy: [] }; x.ile++; x.min = Math.min(x.min, n); if (n < MIN_POLAKOW) { x.pod++; if (x.nazwy.length < 3) x.nazwy.push(`${k.nazwa} ${n}`); } m.set(k.poziom, x); }
    return m; };
  const suma = { maks: 0, koniec: 0 };
  { const p0 = pomiar(); console.log(`start: ${poziomy.map((p) => `${p}:${p0.get(p)?.pod ?? 0}/${p0.get(p)?.ile ?? 0}`).join(" ")} (klubów AI < ${MIN_POLAKOW} Polaków / klubów)`); }
  for (let n = 0; n < N; n++) {
    const maks = new Map<number, number>(); const minP = new Map<number, number>();
    const zbierz = () => { for (const [p, x] of pomiar()) { maks.set(p, Math.max(maks.get(p) ?? 0, x.pod)); minP.set(p, Math.min(minP.get(p) ?? 99, x.min)); } };
    for (let d = 0; d < 600 && !s.koniecSezonu; d++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; } dalejDzien(s); if (d % 3 === 0) zbierz(); }
    zbierz(); const kon = pomiar(); const sez = s.sezon;
    const sm = [...maks.values()].reduce((a, b) => a + b, 0), sk = [...kon.values()].reduce((a, x) => a + x.pod, 0); suma.maks += sm; suma.koniec += sk;
    console.log(`sezon ${sez}: w trakcie (maks.) ${sm}, koniec ${sk} — ${poziomy.map((p) => `${p}:${maks.get(p) ?? 0}/${kon.get(p)?.pod ?? 0}/${kon.get(p)?.ile ?? 0} min ${minP.get(p) ?? "-"}`).join(" · ")}${sk ? ` | np. ${[...kon.values()].flatMap((x) => x.nazwy).slice(0, 4).join(", ")}` : ""}`);
    if (s.koniecSezonu) nowySezon(s);
  }
  console.log(`RAZEM ${N} sezonów: suma maksimów w trakcie ${suma.maks}, suma na koniec ${suma.koniec} (format poziomu: maks w trakcie / koniec / klubów, min Polaków)`);
}
main();
