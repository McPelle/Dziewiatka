// Tester limitów kadr i cennika transferów (src/engine/kadryLimity, src/engine/rynekTransferowy/wycena.ts).
// Symulacja kilku sezonów z klubem gracza w Ekstraklasie, III lidze i klasie B (świat AI na wszystkich szczeblach):
//   • kadry na każdym szczeblu: min / mediana / max, ilu ponad limit, Ekstraklasa — lista A/B, zawodnicy spoza listy,
//     drogi pozbywania się nadmiaru przez AI (wypożyczenie, rezerwy, sprzedaż, rozwiązanie umowy),
//   • kwoty: transfery definitywne wg szczebla KUPUJĄCEGO (mediana, 90. centyl, maks.), ekwiwalenty, „porozumienia”,
//     udział wolnych transferów, klauzule odstępnego (ilu ma, mediana), cena wywoławcza AI dla gracza,
//   • blokada gracza: próba podpisania zawodnika ponad limit (musi być odmowa), wycofanie ze zgłoszenia, wpisy
//     „📝 Zgłoszenie:” w niedostępnych,
//   • niezmienniki: po zamknięciu okna żaden klub AI ponad limit, brak duplikatów, kwoty w normach szczebla.
//   npx tsx scripts/kadry-ceny/tester.ts [--sezony 2] [--poziomy 1,4,9] [--ziarno 7] [--sciezka krakow-i] [--gadatliwy]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon, cenaWywolawcza, kup, oknoOtwarte } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wpisyTransferow, type WpisTransferu } from "../../src/engine/rejestrTransferow";
import { szczebelPoziomu, NAZWA_SZCZEBLA } from "../../src/engine/obsadaSedziowska";
import { listaZgloszen, przepisyKadry, blokadaZgloszenia, przelaczZgloszenie, PREFIKS_ZGLOSZENIA, STAT_KADR, PRZYKLADY_KADR, zerujStatKadr } from "../../src/engine/kadryLimity";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SEZONY = +arg("--sezony", "2"), POZIOMY = arg("--poziomy", "1,4,9").split(",").map(Number), ZIARNO = +arg("--ziarno", "7");
const GADA = process.argv.includes("--gadatliwy");
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };

// Normy kwot transferów krajowych (zł) wg szczebla kupującego — realia polskich lig (README). Mediana liczona tylko z PŁATNYCH
// transferów (wolne, ekwiwalenty i „porozumienia” osobno) — w III lidze płaci się zwykle 10–50 tys. zł, w IV lidze kilka tysięcy.
const NORMY: Record<string, { medMax: number; max: number }> = {
  ekstraklasa: { medMax: 2_000_000, max: 8_000_000 }, "1liga": { medMax: 400_000, max: 1_500_000 }, "2liga": { medMax: 80_000, max: 300_000 },
  "3liga": { medMax: 40_000, max: 80_000 }, "4liga": { medMax: 12_000, max: 25_000 }, "5liga": { medMax: 3_000, max: 8_000 },
  okregowa: { medMax: 2_000, max: 5_000 }, A: { medMax: 1_500, max: 3_000 }, B: { medMax: 1_000, max: 2_000 }, C: { medMax: 800, max: 1_500 },
};
const zl = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(2).replace(".", ",")} mln` : n >= 1e4 ? `${Math.round(n / 1000)} tys.` : `${Math.round(n)}`;
const kw = (a: number[], q: number) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };

interface Migawka { etykieta: string; wiersze: string[]; ponad: string[]; male: string[]; pozaListy: string[] }
function migawka(s: StanGry, etykieta: string, zCenami = true): Migawka {
  const wiersze: string[] = []; const ponad: string[] = []; const maleKadry: string[] = []; const pozaListy: string[] = [];
  for (const l of s.ligi) {
    const kl = l.kluby.map((id) => s.kluby[id]).filter((k) => k && !k.pozaLiga);
    if (!kl.length) continue;
    const p = przepisyKadry(s, l.poziom);
    const n = kl.map((k) => k.zawodnicy.length);
    let poza = 0, A: number[] = [], B: number[] = [];
    for (const k of kl) {
      const over = k.zawodnicy.length > p.limit;
      const w = p.listaA ? listaZgloszen(s, k.id) : null;
      if (w) { A.push(w.A.length); B.push(w.B.length); poza += w.poza.length; }
      if (k.zawodnicy.length < p.minimum && k.id !== s.mojKlub && !k.rezerwaDla) maleKadry.push(`${k.nazwa} (${NAZWA_SZCZEBLA[szczebelPoziomu(s, l.poziom)]}): ${k.zawodnicy.length}${w ? ` (A ${w.A.length}, B ${w.B.length})` : ""}`);
      if (!over && w && w.poza.length && k.id !== s.mojKlub) pozaListy.push(`${k.nazwa}: ${k.zawodnicy.length}/${p.limit}, poza listą ${w.poza.length} (${w.poza.map((x) => x.powod).join("; ").slice(0, 120)})`);
      else if (over && k.id !== s.mojKlub) ponad.push(`${k.nazwa} (${NAZWA_SZCZEBLA[szczebelPoziomu(s, l.poziom)]}): ${k.zawodnicy.length}/${p.limit}${w?.poza.length ? `, poza listą ${w.poza.length}` : ""}`);
    }
    const ws = kl.flatMap((k) => k.zawodnicy.map((id) => s.zawodnicy[id])).filter(Boolean) as Zawodnik[];
    const kl2 = ws.filter((z) => z.klauzula);
    const ceny = !zCenami ? [] : ws.filter((z) => z.kontraktTyp !== "amator").map((z) => cenaWywolawcza(s, z.id)).filter((x) => x > 0);
    wiersze.push(`${String(l.poziom).padStart(2)} ${l.nazwa.slice(0, 26).padEnd(26)} kadra ${Math.min(...n)}/${kw(n, 0.5)}/${Math.max(...n)} (limit ${p.limit}, cel AI ${p.celAI})`
      + (A.length ? ` · lista A ${Math.min(...A)}–${Math.max(...A)}, B ${Math.min(...B)}–${Math.max(...B)}, poza ${poza}` : "")
      + ` · klauzule ${kl2.length}/${ws.length}${kl2.length ? ` (med. ${zl(kw(kl2.map((z) => z.klauzula!), 0.5))})` : ""}`
      + (ceny.length ? ` · cena wywoławcza med. ${zl(kw(ceny, 0.5))}, maks. ${zl(Math.max(...ceny))}` : zCenami ? " · bez kwot (amatorzy)" : ""));
  }
  return { etykieta, wiersze, ponad, male: maleKadry, pozaListy };
}

interface Wynik { poziom: number; klub: string; migawki: Migawka[]; bledy: string[]; uwagi: string[]; kwoty: string[]; smaczki: string[]; drogi: string; gracz: string[] }

function symuluj(poziom: number): Wynik {
  ustawZiarno(ZIARNO * 1000 + poziom);
  cisza();
  const sc = SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i")) ?? SCIEZKI[0];
  const s = nowaGra("Jan Tester", sc);
  const lg = s.ligi[Math.min(poziom, s.ligi.length) - 1];
  const przed = migawka(s, "świat przed startem kariery (dane realne, przed porządkami AI)", false);
  zerujStatKadr();
  rozpocznijKariere(s, lg.kluby[ZIARNO % lg.kluby.length]);
  const w: Wynik = { poziom, klub: s.kluby[s.mojKlub].nazwa, migawki: [przed, migawka(s, "po porządkach AI na starcie")], bledy: [], uwagi: [], kwoty: [], smaczki: [], drogi: "", gracz: [] };
  const w0 = wpisyTransferow(s).length;
  // szczebel kupującego i sprzedającego W CHWILI transferu (awanse/spadki zmieniają poziom klubu)
  const poziomy: { kup?: number; spr?: number }[] = [];
  const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
  let wN = w0;
  const zbierz = (przed?: Map<string, number>) => { const wp = wpisyTransferow(s); const pz = (n?: string) => { const k = n ? poNazwie.get(n) : undefined; return k && !k.pozaLiga ? (przed?.get(k.nazwa) ?? k.poziom) : undefined; };
    for (; wN < wp.length; wN++) { const x = wp[wN]; poziomy.push({ kup: pz(x.do), spr: pz(x.od) }); } };
  let bylOtw = oknoOtwarte(s);
  for (let d = 0; d < SEZONY * 380; d++) {
    if (s.koniecSezonu) { zbierz(); const przed = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k.poziom])); nowySezon(s); zbierz(przed); // wykupy / rozliczenia po sezonie — szczebel z kończącego się sezonu
      w.migawki.push(migawka(s, `nowy sezon ${s.sezon}/${(s.sezon + 1) % 100} (po powrotach z wypożyczeń)`)); }
    dalejDzien(s); zbierz();
    const otw = oknoOtwarte(s);
    if (bylOtw && !otw) {
      const m = migawka(s, `sezon ${s.sezon}: zamknięcie okna (dzień ${s.licznikDni})`);
      w.migawki.push(m);
      for (const x of m.ponad.slice(0, 6)) w.bledy.push(`po zamknięciu okna ponad limit: ${x}`);
      // zawodnik niezgłoszony (poza listą A/B) to nie naruszenie przepisów — klub go po prostu nie zgłasza (np. wypożyczony,
      // którego klub macierzysty nie przyjmie z powrotem); limit kadry gry — tak
      for (const x of m.pozaListy.slice(0, 4)) w.uwagi.push(`po zamknięciu okna niezgłoszony: ${x}`);
      for (const x of m.male.slice(0, 6)) w.uwagi.push(`po zamknięciu okna kadra poniżej minimum: ${x}`);
    }
    bylOtw = otw;
    // blokada gracza: raz w sezonie, przy pełnej kadrze — próba dopisania wolnego zawodnika
    if (d % 60 === 30) {
      const k = s.kluby[s.mojKlub]; const p = przepisyKadry(s, k.poziom);
      const wolny = s.wolni.map((id) => s.zawodnicy[id]).find((z) => z && !z.klubId);
      if (wolny) {
        const pelna = k.zawodnicy.length >= p.limit;
        const bl = blokadaZgloszenia(s, k.id, wolny);
        if (pelna && !bl) w.bledy.push(`kadra gracza pełna (${k.zawodnicy.length}/${p.limit}), a blokada nie zadziałała`);
        if (pelna) { const r = kup(s, wolny.id); if (!r) w.bledy.push("kup() przepuścił zawodnika ponad limit"); else if (w.gracz.length < 3) w.gracz.push(`kadra ${k.zawodnicy.length}/${p.limit} — próba podpisania ${wolny.imie} ${wolny.nazwisko}: „${r}”`); }
      }
      // gracz za duża kadra → wpisy „poza listą” w niedostępnych
      const lz = listaZgloszen(s, s.mojKlub);
      const bez = lz.poza.filter((x) => !(s.niedostepni[x.id] ?? "").startsWith(PREFIKS_ZGLOSZENIA) && !s.niedostepni[x.id]);
      if (bez.length && s.kolejka > 0) w.bledy.push(`${bez.length} zawodników gracza poza listą bez wpisu w niedostępnych`);
    }
  }
  // wycofanie ze zgłoszenia (UI) — przełącznik w obie strony
  { const k = s.kluby[s.mojKlub]; const z = k.zawodnicy[k.zawodnicy.length - 1];
    if (z) { const a = przelaczZgloszenie(s, z); const b = przelaczZgloszenie(s, z); w.gracz.push(`wycofanie: „${a}” → przywrócenie: „${b}”`); if (!/wycofany/.test(a)) w.bledy.push("przelaczZgloszenie nie wycofał zawodnika"); } }
  // kwoty z rejestru (tylko symulowane sezony)
  zbierz();
  const wp = wpisyTransferow(s).slice(w0);
  const grupy = new Map<string, { kupno: number[]; ekw: number[]; zgoda: number[]; klauz: number[]; wolne: number; wszystkie: number; zagr: number[] }>();
  for (let i = 0; i < wp.length; i++) {
    const x = wp[i]; const pk = poziomy[i] ?? {};
    const kup = pk.kup !== undefined ? { poziom: pk.kup } : undefined; const spr = pk.spr !== undefined ? { poziom: pk.spr } : undefined;
    if (!["kupno", "ekwiwalent", "zgoda", "wolny", "klauzula", "transfer"].includes(x.t)) continue;
    if (!kup) { if (spr && (x.t === "kupno" || x.t === "klauzula") && x.k) { const g0 = grupaDla(grupy, szczebelPoziomu(s, spr.poziom)); g0.zagr.push(x.k); } continue; }
    const g = grupaDla(grupy, szczebelPoziomu(s, kup.poziom));
    g.wszystkie++;
    if (x.t === "kupno" && x.k) g.kupno.push(x.k);
    else if (x.t === "klauzula" && x.k) g.klauz.push(x.k);
    else if (x.t === "ekwiwalent" && x.k) g.ekw.push(x.k);
    else if (x.t === "zgoda" && x.k) g.zgoda.push(x.k);
    else g.wolne++;
  }
  for (const sz of Object.keys(NORMY)) {
    const g = grupy.get(sz); if (!g) continue;
    const n = NORMY[sz];
    const med = kw(g.kupno, 0.5), maks = g.kupno.length ? Math.max(...g.kupno) : 0;
    w.kwoty.push(`${NAZWA_SZCZEBLA[sz as keyof typeof NAZWA_SZCZEBLA].padEnd(16)} przyjść ${String(g.wszystkie).padStart(4)} · wolnych ${Math.round(g.wolne / Math.max(1, g.wszystkie) * 100)}% · kupno ${g.kupno.length}${g.kupno.length ? ` (med. ${zl(med)}, 90% ${zl(kw(g.kupno, 0.9))}, maks. ${zl(maks)})` : ""}`
      + (g.ekw.length ? ` · ekwiwalent ${g.ekw.length} (med. ${zl(kw(g.ekw, 0.5))})` : "") + (g.zgoda.length ? ` · porozumienie ${g.zgoda.length} (med. ${zl(kw(g.zgoda, 0.5))})` : "")
      + (g.klauz.length ? ` · wykup klauzuli ${g.klauz.length} (maks. ${zl(Math.max(...g.klauz))})` : "")
      + (g.zagr.length ? ` · sprzedaż za granicę ${g.zagr.length} (maks. ${zl(Math.max(...g.zagr))})` : ""));
    if (g.kupno.length >= 3 && med > n.medMax) w.bledy.push(`${sz}: mediana kupna ${zl(med)} > norma ${zl(n.medMax)}`);
    if (maks > n.max) w.uwagi.push(`${sz}: najwyższy transfer krajowy ${zl(maks)} > norma ${zl(n.max)}`);
  }
  const top = wp.filter((x, i) => (x.t === "kupno" || x.t === "klauzula") && x.k && poziomy[i]?.kup !== undefined).sort((a, b) => b.k! - a.k!).slice(0, GADA ? 15 : 6);
  for (const x of top) w.kwoty.push(`  ↳ ${x.n} (${x.w} l., OVR ${Math.floor(x.u)}): ${x.od} → ${x.do} — ${zl(x.k!)} zł`);
  w.drogi = `AI pozbyło się nadmiaru: wypożyczenia ${STAT_KADR.wypozyczenie}, do rezerw ${STAT_KADR.rezerwy}, sprzedaże ${STAT_KADR.sprzedaz} (razem ${zl(STAT_KADR.kwotySprzedazy)} zł), rozwiązania umów ${STAT_KADR.rozwiazanie}, skrócone wypożyczenia ${STAT_KADR.powrot}; dobrani wolni do za wąskich kadr ${STAT_KADR.dobrani}, wychowankowie z akademii ${STAT_KADR.wychowankowie}; przeglądów ${STAT_KADR.przeglady}`;
  w.smaczki = [...PRZYKLADY_KADR.slice(-(GADA ? 12 : 5)), ...s.wiadomosci.map((x) => x.tekst).filter((t) => /odsunięt|wypożycza .*ogrywa|odchudza|za porozumieniem stron|Lista zgłoszeń|limit/.test(t)).slice(0, GADA ? 20 : 5)];
  glos();
  return w;
}
function grupaDla(m: Map<string, { kupno: number[]; ekw: number[]; zgoda: number[]; klauz: number[]; wolne: number; wszystkie: number; zagr: number[] }>, sz: string) {
  let g = m.get(sz); if (!g) { g = { kupno: [], ekw: [], zgoda: [], klauz: [], wolne: 0, wszystkie: 0, zagr: [] }; m.set(sz, g); } return g;
}
void (0 as unknown as WpisTransferu);

let bledow = 0;
for (const p of POZIOMY) {
  const t0 = performance.now();
  const w = symuluj(p);
  bledow += w.bledy.length;
  log(`\n══ klub gracza: poziom ${w.poziom} — ${w.klub} (${SEZONY} sez., ${Math.round((performance.now() - t0) / 1000)} s) ══`);
  for (const m of w.migawki.filter((_, i, a) => GADA || i < 2 || i === a.length - 1 || /nowy sezon/.test(a[i].etykieta))) { log(`  ▸ ${m.etykieta}`); for (const r of m.wiersze) log(`    ${r}`); }
  log(`  ▸ ${w.drogi}`);
  log("  ▸ kwoty wg szczebla kupującego (symulowane sezony):"); for (const r of w.kwoty) log(`    ${r}`);
  log("  ▸ gracz:"); for (const r of w.gracz) log(`    ${r}`);
  log("  ▸ z wiadomości:"); for (const r of w.smaczki) log(`    ${r}`);
  for (const u of w.uwagi) log(`  ⚠ ${u}`);
  log(w.bledy.length ? `  ✗ BŁĘDY (${w.bledy.length}):\n    ${w.bledy.slice(0, 30).join("\n    ")}` : "  ✓ kadry w limitach po każdym oknie, kwoty w normach, blokada gracza działa");
}
log(`\n@@WYNIK bledy=${bledow}`);
process.exit(bledow ? 1 : 0);
