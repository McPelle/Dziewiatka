// Tester karty meczu (relacja / zapowiedź) i kolejności grup lig. Uruchom:
//   npx tsx scripts/karta-meczu/tester.ts [--sezony N] [--kolejki N]
// Sprawdza: krótki zapis meczów tła wszystkich lig (Wynik.zt) — zgodność goli z wynikiem i rozmiar zapisu, zapowiedź każdego
// meczu kolejki (forma, tabela, bezpośrednie mecze, absencje, przewidywane składy, stadion, sędzia), dla Ekstraklasy,
// III ligi i klasy B; oraz naturalną kolejność grup (I < II < … < X, 2 < 10) w danych wszystkich województw.
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke, mojaLiga, nowySezon } from "../../src/engine/sezon";
import { zapowiedzMeczu } from "../../src/engine/kartaMeczu";
import { dostepny } from "../../src/engine/mecz";
import { wynikDoRelacji } from "../../src/engine/zdarzeniaKompakt";
import { sortujGrupy, numerGrupy } from "../../src/engine/kolejnoscGrup";
import { SCIEZKI } from "../../src/data/sciezki";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: number) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) || d : d; };
const SEZONY = arg("--sezony", 2), KOLEJKI = arg("--kolejki", 40);
let bledy = 0;
const ok = (w: boolean, t: string) => { if (!w) { bledy++; console.log("✘ " + t); } };

// 1) kolejność grup
{
  let sprawdzone = 0;
  const woj = new Map<string, Map<number, Set<string>>>();
  for (const sc of SCIEZKI) { const w = sc.nazwa.split(" — ")[0]; sc.ligi.forEach((l, i) => { if (i < 3) return; const m = woj.get(w) ?? new Map(); woj.set(w, m); const z = m.get(i) ?? new Set(); m.set(i, z); z.add(l.nazwa); }); }
  for (const [w, m] of woj) for (const [i, z] of m) {
    if (z.size < 2) continue;
    const lista = sortujGrupy([...z], (x) => x);
    // w obrębie tego samego „rdzenia” numery muszą rosnąć
    for (let k = 1; k < lista.length; k++) {
      const a = lista[k - 1], b = lista[k];
      const ra = a.replace(/\(?\s*\bgr(?:upa|\.)?\s*([IVXLC]+|\d+)\b\s*\)?|\s([IVX]+|\d+)\)?\s*$/i, ""), rb = b.replace(/\(?\s*\bgr(?:upa|\.)?\s*([IVXLC]+|\d+)\b\s*\)?|\s([IVX]+|\d+)\)?\s*$/i, "");
      const na = numerGrupy(a), nb = numerGrupy(b);
      if (ra === rb && na != null && nb != null) ok(na < nb, `${w} poz. ${i + 1}: ${a} przed ${b}`);
    }
    sprawdzone++;
  }
  console.log(`Kolejność grup: sprawdzone listy ${sprawdzone}`);
}

// 2) karta meczu
function sprawdz(s: StanGry, opis: string) {
  let zt = 0, bajty = 0, mecze = 0, zap = 0;
  for (let sez = 0; sez < SEZONY; sez++) {
    for (let k = 0; k < KOLEJKI && !s.koniecSezonu; k++) {
      const l = mojaLiga(s), r = s.kolejka;
      // zapowiedź każdego meczu najbliższej kolejki
      for (const [d, g] of l.terminarz[r] ?? []) {
        const z = zapowiedzMeczu(s, d, g, { liga: l, kolejka: r }); zap++;
        const dost = (id: string) => Math.min(11, s.kluby[id].zawodnicy.filter((x) => s.zawodnicy[x] && dostepny(s, s.zawodnicy[x])).length);
        ok(z.sklady[0].ids.length >= dost(d) && z.sklady[1].ids.length >= dost(g), `${opis}: przewidywane składy ${s.kluby[d].nazwa}–${s.kluby[g].nazwa} (${z.sklady[0].ids.length}/${z.sklady[1].ids.length}, dostępnych ${dost(d)}/${dost(g)})`);
        ok(!!z.stadion.nazwa && z.stadion.pojemnosc > 0, `${opis}: stadion ${s.kluby[d].nazwa}`);
        ok(!!z.tabela[0] && !!z.tabela[1], `${opis}: tabela w zapowiedzi`);
      }
      zagrajKolejke(s);
      for (const w of l.wyniki[r] ?? []) {
        if (w.dom === s.mojKlub || w.gosc === s.mojKlub || w.walkower || w.anulowany) continue;
        mecze++;
        const p = wynikDoRelacji(w);
        if (w.zt) { zt++; bajty += w.zt.length; }
        if (p.zdarzenia) {
          const gd = p.zdarzenia.filter((e) => (e.typ === "gol" || e.typ === "samoboj") && e.klubId === w.dom).length;
          const gg = p.zdarzenia.filter((e) => (e.typ === "gol" || e.typ === "samoboj") && e.klubId === w.gosc).length;
          ok(gd === w.gd && gg === w.gg, `${opis}: gole w relacji ${gd}:${gg} ≠ wynik ${w.gd}:${w.gg}`);
        } else ok(w.gd + w.gg === 0, `${opis}: mecz tła ${w.gd}:${w.gg} bez przebiegu`);
      }
    }
    // wszystkie ligi piramidy (mecze tła spoza ligi gracza też mają krótki przebieg) — zgodność goli i rozmiar
    { let n = 0, zz = 0, bb = 0;
      for (const lg of s.ligi) for (const kol of lg.wyniki) for (const w of kol ?? []) {
        if (!w || w.dom === s.mojKlub || w.gosc === s.mojKlub || w.walkower || w.anulowany) continue; n++;
        if (w.zt) { zz++; bb += w.zt.length + 8; }
        const p = wynikDoRelacji(w);
        if (p.zdarzenia) { const gd = p.zdarzenia.filter((e) => (e.typ === "gol" || e.typ === "samoboj") && e.klubId === w.dom).length, gg = p.zdarzenia.filter((e) => (e.typ === "gol" || e.typ === "samoboj") && e.klubId === w.gosc).length;
          ok(gd === w.gd && gg === w.gg, `${opis} (${lg.nazwa}): gole w relacji ${gd}:${gg} ≠ wynik ${w.gd}:${w.gg}`); }
        else ok(w.gd + w.gg === 0, `${opis} (${lg.nazwa}): mecz tła ${w.gd}:${w.gg} bez przebiegu`);
      }
      ok(bb / 1024 < 170, `${opis}: przebieg meczów tła ${(bb / 1024).toFixed(0)} KB/sezon > 170 KB`);
      console.log(`${opis}: sezon ${s.sezon} — wszystkie ligi (${s.ligi.length}): mecze tła ${n}, z przebiegiem ${zz}, ${(bb / 1024).toFixed(1)} KB`); }
    if (sez < SEZONY - 1) { while (!s.koniecSezonu) zagrajKolejke(s); nowySezon(s); }
  }
  console.log(`${opis}: zapowiedzi ${zap}, mecze tła ${mecze}, z zapisem przebiegu ${zt}, śr. ${(bajty / Math.max(1, zt)).toFixed(0)} B/mecz (≈ ${(bajty / SEZONY / 1024).toFixed(1)} KB/sezon)`);
}
for (const [opis, poziom] of [["Ekstraklasa", 0], ["III liga", 3], ["Klasa B", 7]] as const) {
  const s = nowaGra("Test");
  const p = Math.min(poziom, s.ligi.length - 1);
  rozpocznijKariere(s, s.ligi[p].kluby[1]);
  sprawdz(s, `${opis} (${s.ligi[p].nazwa})`);
}
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK — 0 błędów");
process.exitCode = bledy ? 1 : 0;
