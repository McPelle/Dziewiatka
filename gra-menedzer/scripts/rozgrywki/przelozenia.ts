// [rozgrywki] 2.1.22 (d2, etap 1): tester przełożeń — kariera „Dalej” dzień po dniu przez N sezonów; z listy zaległych meczów
// (s.zalegle) zbiera przełożenia wszystkich lig ścieżki i sprawdza:
//  • każdy zaległy mecz rozegrany w terminie zastępczym (po pierwotnej kolejce) i przed końcem sezonu;
//  • na koniec sezonu każda kolejka każdej ligi ma komplet wyników (tyle co par w terminarzu), tabela: każdy klub 2·(n−1) meczów;
//  • częstość: przełożenia na klub w sezonie wg szczebla i miesiąca (realia: Ekstraklasa ok. 0,1–0,3 na klub, zimą — grudzień, luty–marzec).
//   npx tsx scripts/rozgrywki/przelozenia.ts [--sezony 3] [--sciezka krakow-i] [--ziarno 2026]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien, dzisiaj } = await import("../../src/engine/dzien");
  const N = Number(arg("--sezony", "3"));
  ustawZiarno(Number(arg("--ziarno", "2026")));
  const s = nowaGra("Przełożenia", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === Number(arg("--poziom", "6")) && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const bledy: string[] = []; const wiersze: Record<string, string | number>[] = [];
  const powody: Record<string, number> = {}; const gracza = { ile: 0, dzien: 0 };
  const MIES = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  for (let n = 0; n < N; n++) {
    const sezon = s.sezon; const widziane = new Set<string>(); const naPoziom: Record<number, { ile: number; mies: Record<string, number> }> = {};
    const klucz = (z: { liga: string; kolejka: number; dom: string; gosc: string }) => `${z.liga}|${z.kolejka}|${z.dom}|${z.gosc}`;
    for (let i = 0; i < 800 && !s.koniecSezonu; i++) {
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; }
      const dz = s.okres ? null : dzisiaj(s);
      if (dz?.typ === "zalegly" && dz.zalegly) { const z = dz.zalegly, lg = s.ligi.find((l) => l.nazwa === z.liga)!; const przed = lg.wyniki[z.kolejka]?.length ?? 0;
        dalejDzien(s); gracza.dzien++;
        void przed; if (!(lg.wyniki[z.kolejka] ?? []).some((w) => w.dom === z.dom && w.gosc === z.gosc) || (s.zalegle ?? []).includes(z)) bledy.push(`${sezon}: zaległy mecz gracza (${z.kolejka + 1}.) w dniu ${dz.nazwa} bez wyniku: przed ${przed}, po ${lg.wyniki[z.kolejka]?.length}, wciąż na liście ${(s.zalegle ?? []).includes(z)}, kolejka gry ${s.kolejka}, terminarz ${lg.terminarz.length}, klub gracza ${s.mojKlub} ${z.dom}-${z.gosc} ${z.data}, w lidze ${lg.kluby.includes(z.dom)}/${lg.kluby.includes(z.gosc)}`);
        if (![1, 2, 3].includes(dz.idx)) bledy.push(`${sezon}: zaległy mecz gracza w dniu ${dz.nazwa}`);
        continue; }
      dalejDzien(s);
      for (const z of s.zalegle ?? []) {
        if (z.sezon !== sezon || widziane.has(klucz(z))) continue; widziane.add(klucz(z));
        if (z.dom === s.mojKlub || z.gosc === s.mojKlub) gracza.ile++;
        const lg = s.ligi.find((l) => l.nazwa === z.liga); const p = lg?.poziom ?? 0; const e = (naPoziom[p] ??= { ile: 0, mies: {} });
        const K = await import("../../src/engine/kalendarz");
        const d0 = lg ? K.dateKolejki(s.sezon, lg.terminarz.length, z.kolejka, K.kalendarzSzczebla(lg.nazwa, lg.poziom)) : new Date(z.data);
        e.ile++; const m = MIES[d0.getMonth()]; e.mies[m] = (e.mies[m] ?? 0) + 1;
        { const pw = `${m} ${(/niezdatną do gry \((.*)\)/.exec(z.powod)?.[1] ?? z.powod).slice(0, 60)}`; powody[pw] = (powody[pw] ?? 0) + 1; }
        if (z.data <= `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, "0")}-${String(d0.getDate()).padStart(2, "0")}`) bledy.push(`${sezon}: termin zastępczy ${z.data} nie po kolejce (${z.liga}, ${z.kolejka + 1}.)`);
      }
    }
    if (!s.koniecSezonu) { bledy.push(`sezon ${sezon}: nie doszedł do końca`); break; }
    const zostalo = (s.zalegle ?? []).filter((z) => z.sezon === sezon);
    if (zostalo.length) bledy.push(`sezon ${sezon}: ${zostalo.length} zaległych meczów nierozegranych na koniec sezonu: ` + zostalo.map((z) => `${z.liga} ${z.kolejka + 1}. ${z.dom}-${z.gosc} ${z.data} (kolejka gry ${s.kolejka}, terminarz ${s.ligi.find((l) => l.nazwa === z.liga)?.terminarz.length})`).join("; "));
    for (const l of s.ligi) {
      const brak = l.terminarz.reduce((a, k, r) => a + Math.max(0, k.length - (l.wyniki[r]?.length ?? 0)), 0);
      if (brak) bledy.push(`sezon ${sezon} ${l.nazwa}: ${brak} meczów bez wyniku`);
      const t = tabelaLigi(s, l); const zle = t.filter((w) => w.m !== l.terminarz.reduce((a, k) => a + (k.some(([x, y]) => x === w.klubId || y === w.klubId) ? 1 : 0), 0));
      const pelny = l.terminarz.flat().length === l.kluby.length * (l.kluby.length - 1); // klub wycofany w trakcie sezonu — terminarz przycięty
      if (zle.length && pelny && !l.wyniki.flat().some((w) => (w as { anulowany?: boolean }).anulowany)) bledy.push(`sezon ${sezon} ${l.nazwa}: ${zle.length} klubów z niepełną liczbą meczów w tabeli: ` + zle.map((w) => `${w.klubId}:${w.m}`).join(" ") + ` (wyniki ${l.wyniki.flat().length}, par ${l.terminarz.flat().length}, kluby ${l.kluby.length})`);
    }
    for (const l of s.ligi) { const e = naPoziom[l.poziom]; wiersze.push({ sezon: `${sezon}/${(sezon + 1) % 100}`, poziom: l.poziom, liga: l.nazwa.slice(0, 26), przełożeń: e?.ile ?? 0, "na klub": ((e?.ile ?? 0) * 2 / l.kluby.length).toFixed(2), miesiące: e ? Object.entries(e.mies).map(([m, x]) => `${m}:${x}`).join(" ") : "—" }); }
    if (n < N - 1) nowySezon(s);
  }
  console.table(wiersze);
  console.log(`Mecze klubu gracza przełożone: ${gracza.ile}, rozegrane w dniu zaległego meczu: ${gracza.dzien} (reszta — w tle po zmianie klubu / bez wolnego dnia)`);
  if (process.argv.includes("--powody")) console.log(Object.entries(powody).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${v}× ${k}`).join("\n"));
  if (bledy.length) { console.log(`\n✗ ${bledy.length}:\n  ` + bledy.slice(0, 20).join("\n  ")); process.exit(1); }
  console.log(`\n✓ przełożenia: ${N} sezonów — zaległe mecze rozegrane w terminach zastępczych, kolejki i tabele kompletne`);
}
main();
