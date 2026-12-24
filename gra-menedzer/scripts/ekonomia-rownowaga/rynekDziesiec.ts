// Sesja 6 (2.1.20): rynek AI przez N sezonów (domyślnie 10) — liczba ruchów na szczebel i rodzaj, kwoty kupna (mediana, p90, max),
// wypożyczenia, klauzule, wolni zawodnicy (bez klubu) na koniec sezonu. Szczebel = szczebel klubu przyjmującego na koniec sezonu.
//   npx tsx scripts/ekonomia-rownowaga/rynekDziesiec.ts [--sezony 10] [--ziarno 2026] [--sciezka krakow-i]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { wpisyTransferow } = await import("../../src/engine/rejestrTransferow");
  const N = Number(arg("--sezony", "10")), ziarno = Number(arg("--ziarno", "2026"));
  ustawZiarno(ziarno);
  const s = nowaGra("Rynek", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const f = (x: number) => (x >= 1e6 ? `${(x / 1e6).toFixed(2)} mln` : `${Math.round(x / 1000)} tys.`);
  for (let n = 0; n < N; n++) {
    for (let d = 0; d < 600 && !s.koniecSezonu; d++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; } dalejDzien(s); }
    const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
    const w = wpisyTransferow(s).filter((x) => x.s === s.sezon);
    const wolni = Object.values(s.zawodnicy).filter((z) => !z.klubId && !(z as { emerytura?: boolean }).emerytura && (z.wiek ?? 0) < 36).length;
    console.log(`— sezon ${s.sezon}: ruchów ${w.length} · wolni (bez klubu, < 36 lat) ${wolni}`);
    for (const p of [1, 2, 3, 4]) {
      const ws = w.filter((x) => x.do && poNazwie.get(x.do)?.poziom === p && !poNazwie.get(x.do)?.rezerwaDla);
      const kluby = Object.values(s.kluby).filter((k) => k.poziom === p && !k.rezerwaDla && !k.pozaPiramida).length || 1;
      const typ = (t: string) => ws.filter((x) => x.t === t).length;
      const kw = ws.filter((x) => (x.t === "kupno" || x.t === "klauzula" || x.t === "transfer") && (x.k ?? 0) > 0).map((x) => x.k!).sort((a, b) => a - b);
      const zagr = w.filter((x) => x.od && poNazwie.get(x.od)?.poziom === p && !x.do).length;
      const zagranica = w.filter((x) => x.od && poNazwie.get(x.od)?.poziom === p && x.do && !poNazwie.has(x.do) && (x.k ?? 0) > 0); // sprzedaż do klubu spoza gry (generatorRynku/zagranica)
      const zgS = zagranica.reduce((a, x) => a + (x.k ?? 0), 0);
      console.log(`   szczebel ${p}: przyjścia ${ws.length} (${(ws.length / kluby).toFixed(1)}/klub) · kupno ${typ("kupno") + typ("transfer")} · wolny ${typ("wolny") + typ("bosman") + typ("umowaWstepna")} · wypoż. ${typ("wypozyczenie")} · klauzula ${typ("klauzula")} · kwoty: mediana ${kw.length ? f(kw[Math.floor(kw.length / 2)]) : "—"} p90 ${kw.length ? f(kw[Math.floor(kw.length * 0.9)]) : "—"} max ${kw.length ? f(kw[kw.length - 1]) : "—"} suma ${f(kw.reduce((a, b) => a + b, 0))} zł · odejścia bez klubu ${zagr} · za granicę ${zagranica.length} za ${f(zgS)} zł`);
    }
    if (s.koniecSezonu) nowySezon(s); else break;
  }
}
main();
