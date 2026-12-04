// Tester generatora żywego świata (src/engine/generatorZywegoSwiata):
//   npx tsx scripts/zywy-swiat/tester.ts [--kolejek N] [--region fragment] [--cicho]
// Sprawdza: słońce i święta (wartości kontrolne), godziny meczów (zakres, oświetlenie, godzina urzędowa), wyjazdy
// (koszt, zbiórka, zmęczenie), życie amatorów, prasę (relacje, zapowiedź, felieton), „Co dziś ważne”;
// determinizm, brak „undefined/NaN”, brak nazw prawdziwych mediów i wulgaryzmów. Drukuje próbki do czytania.
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { dateKolejki, kalendarzSzczebla } from "../../src/engine/kalendarz";
import {
  coDzisWaznePodsumowanie, felietonTygodnia, godzinaMeczuRealna, godzinaUrzedowa, planWyjazdu, poraRoku, slonce, sprawyZawodnika, swietaRoku, wielkanoc, zapowiedzMeczu,
} from "../../src/engine/generatorZywegoSwiata";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? "" : d; };
const cicho = process.argv.includes("--cicho");
const ileKol = Number(arg("kolejek", "8"));
const filtr = arg("region");
const log = console.log; console.warn = () => {}; console.log = () => {};
const bledy: string[] = [];
const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
const REALNE = /\b(Przegląd Sportowy|Sport\.pl|Weszło|Meczyki|Facebook|Twitter|Instagram|TikTok|YouTube|TVP|Polsat|Canal\+?|Onet|WP\.pl|Interia|Gazeta Wyborcza|Fakt|Super Express|RMF|Radio ZET|Eleven|Viaplay)\b/i;
const WULG = /\b(kurw|chuj|pierdol|jeba|spierdal|skurw)/i;
const ZLE = /undefined|NaN|null|\[object|\{[A-Z_]+\}/;
const sprawdzTekst = (t0: string, gdzie: string) => { const t = t0.replace(/KTS Weszło/g, "KTS"); ok(!ZLE.test(t), `${gdzie}: techniczny śmieć w tekście: ${t}`); ok(!REALNE.test(t), `${gdzie}: prawdziwe medium: ${t}`); ok(!WULG.test(t), `${gdzie}: wulgaryzm: ${t}`); };
const mm = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

// ——— 1. Słońce i święta: wartości kontrolne (Kraków 50,06 N 19,94 E) ———
{
  const lato = slonce(new Date(2026, 5, 21), 50.06, 19.94), zima = slonce(new Date(2026, 11, 21), 50.06, 19.94);
  ok(Math.abs(lato.wschod - (4 * 60 + 32)) <= 6 && Math.abs(lato.zachod - (20 * 60 + 58)) <= 6, `Kraków 21.06: wschód/zachód ${lato.wschod}/${lato.zachod}`);
  ok(Math.abs(zima.wschod - (7 * 60 + 33)) <= 6 && Math.abs(zima.zachod - (15 * 60 + 41)) <= 6, `Kraków 21.12: wschód/zachód ${zima.wschod}/${zima.zachod}`);
  const w26 = wielkanoc(2026), w27 = wielkanoc(2027);
  ok(w26.getMonth() === 3 && w26.getDate() === 5, `Wielkanoc 2026 = 5.04 (jest ${w26.toDateString()})`);
  ok(w27.getMonth() === 2 && w27.getDate() === 28, `Wielkanoc 2027 = 28.03 (jest ${w27.toDateString()})`);
  const bc = swietaRoku(2027).find((x) => x.nazwa === "Boże Ciało")!; ok(bc.data.getMonth() === 4 && bc.data.getDate() === 27, `Boże Ciało 2027 = 27.05 (jest ${bc.data.toDateString()})`);
  ok(godzinaUrzedowa(new Date(2026, 7, 15)) === "17:00" && godzinaUrzedowa(new Date(2026, 10, 8)) === "13:00", "godzina urzędowa sierpień/listopad");
  if (!cicho) {
    log("=== Pora roku (Rzeszów) — po jednym dniu z każdego miesiąca ===");
    for (let m = 0; m < 12; m++) { const p = poraRoku(new Date(2026, m, 15), "Rzeszów"); sprawdzTekst(p.opis, "pora"); log(`  ${String(m + 1).padStart(2)}. ${p.ikona} ${p.nazwa.padEnd(13)} wschód ${p.wschod} zachód ${p.zachod} (dzień ${p.dlugoscDnia}) — ${p.opis}`); }
  }
}

// ——— 2. Kariery: po jednej ścieżce z województwa, klub z góry i z dołu ścieżki ———
const sciezki = filtr ? SCIEZKI.filter((x) => x.nazwa.toLowerCase().includes(filtr.toLowerCase())) : [...new Map(SCIEZKI.map((x) => [x.nazwa.split(" — ")[0], x])).values()];
let godzin = 0, bezSwiatelPoZmroku = 0, wyjazdow = 0, artykulow = 0, sprawZycia = 0;
const rozklad = new Map<string, Map<string, number>>();
const probki: string[] = [];
for (const sc of sciezki) {
  for (const ktora of ["gora", "dol"] as const) {
    const s: StanGry = nowaGra("Tester", sc);
    const liga = ktora === "gora" ? s.ligi[Math.min(s.ligi.length - 1, 3)] : s.ligi[s.ligi.length - 1];
    if (!liga) continue;
    rozpocznijKariere(s, liga.kluby[2] ?? liga.kluby[0]);
    const moj = s.kluby[s.mojKlub];
    // godziny: cały terminarz ligi klubu
    const n = liga.terminarz.length, kal = kalendarzSzczebla(liga.nazwa, liga.poziom);
    for (let kol = 0; kol < n; kol++) for (const [a] of liga.terminarz[kol]) {
      if (!a) continue;
      const d = dateKolejki(s.sezon, n, kol, kal);
      const g = godzinaMeczuRealna(s, a, kol, d), g2 = godzinaMeczuRealna(s, a, kol, d);
      ok(g.godz === g2.godz, `${liga.nazwa}: godzina niedeterministyczna`);
      ok(mm(g.godz) >= 11 * 60 && mm(g.godz) <= 20 * 60 + 30, `${liga.nazwa}: godzina poza zakresem ${g.godz}`);
      const k = s.kluby[a]; const sw = k?.oswietlenie ?? k.poziom <= 3;
      if (!sw && mm(g.godz) + 115 > mm(g.zachod) + 15) bezSwiatelPoZmroku++;
      sprawdzTekst(g.opis, "godzina");
      godzin++;
      const kl = `${liga.poziom}. ${liga.nazwa.replace(/ gr\..*| — .*/, "").slice(0, 34)}`; const mies = `${d.getMonth() + 1}`.padStart(2, "0");
      const r = rozklad.get(kl) ?? new Map(); r.set(`${mies}:${g.godz}`, (r.get(`${mies}:${g.godz}`) ?? 0) + 1); rozklad.set(kl, r);
    }
    // życie amatorów (czyste funkcje)
    for (const id of moj.zawodnicy) { const z = s.zawodnicy[id]; for (const x of sprawyZawodnika(s, z, n)) { sprawZycia++; sprawdzTekst(x.powod + " " + x.zapowiedz, "życie"); ok(x.od >= 0 && x.do < n && x.od <= x.do, `sprawa poza sezonem ${x.od}-${x.do}/${n}`); } }
    // kolejki
    const msgs: string[] = [];
    for (let i = 0; i < ileKol && !s.koniecSezonu; i++) {
      const w0 = s.wiadomosci.length; void w0;
      const lgM = s.ligi[moj.poziom - 1];
      const para = lgM?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
      if (para && para[0] !== s.mojKlub) {
        const w = planWyjazdu(s, para[0], "15:00"), w2 = planWyjazdu(s, para[0], "15:00");
        if (w) { wyjazdow++; ok(JSON.stringify(w) === JSON.stringify(w2), "wyjazd niedeterministyczny"); ok(w.koszt >= 0 && w.zmeczenie >= 0 && w.zmeczenie <= 8, `wyjazd: koszt/zmęczenie ${w.koszt}/${w.zmeczenie}`); sprawdzTekst(w.tekst, "wyjazd"); if (probki.length < 400) msgs.push(w.tekst); }
      }
      const zap = zapowiedzMeczu(s, { godz: "15:00" }); if (zap) { sprawdzTekst([zap.tytul, zap.lead, ...(zap.tresc ?? [])].join(" "), "zapowiedź"); if (i === 1) msgs.push(`ZAPOWIEDŹ [${zap.gazeta}${zap.autor ? `, ${zap.autor}` : ""}] ${zap.tytul} — ${zap.lead} ${(zap.tresc ?? []).join(" ")}`); }
      const sk = s.kolejka; zagrajKolejke(s);
      for (const m of s.wiadomosci.slice(0, 25)) if (/^(✈️|💍|👶|🧱|📚|🏠|🧳|🚌)/.test(m.tekst) && m.kolejka >= sk - 1) msgs.push(m.tekst);
      const a = s.prasa?.[0];
      if (a && a.kolejka === sk) { artykulow++; sprawdzTekst([a.gazeta, a.tytul, a.lead, ...(a.tresc ?? [])].join(" "), "relacja"); msgs.push(`RELACJA [${a.gazeta}${a.autor ? `, ${a.autor}` : ""}] ${a.tytul} — ${a.lead} ${(a.tresc ?? []).join(" ")}`); }
    }
    const f = felietonTygodnia(s); if (f) { sprawdzTekst(f.tytul + " " + f.lead, "felieton"); msgs.push(`FELIETON [${f.gazeta}] ${f.tytul} — ${f.lead}`); }
    const dz = coDzisWaznePodsumowanie(s); if (dz) { for (const w of dz.wpisy) sprawdzTekst(w.tekst, "co dziś"); msgs.push(`CO DZIŚ: ${dz.naglowek} | ${dz.pora.opis} | ${dz.wpisy.map((w) => `${w.ikona} ${w.tekst}`).join(" | ")}`); }
    probki.push(`\n##### ${sc.nazwa} — ${liga.nazwa} — ${moj.nazwa} (${moj.miasto})`, ...[...new Set(msgs)].slice(0, 14).map((x) => "  " + x));
  }
}
if (!cicho) {
  log("\n=== Rozkład godzin meczów (miesiąc:godzina × liczba) ===");
  for (const [l, r] of [...rozklad].sort()) log(`  ${l}: ${[...r].sort().slice(0, 40).map(([k, v]) => `${k}×${v}`).join(" ")}`);
  log("\n=== Próbki ===");
  for (const p of probki) log(p);
}
log(`\nGodzin: ${godzin} (bez świateł po zmroku: ${bezSwiatelPoZmroku}), wyjazdów: ${wyjazdow}, relacji: ${artykulow}, spraw życia amatorów: ${sprawZycia}`);
ok(bezSwiatelPoZmroku === 0, `mecze bez oświetlenia kończące się po zmroku: ${bezSwiatelPoZmroku}`);
ok(artykulow > 0, "brak relacji prasowych");
if (bledy.length) { log(`\n❌ Błędy (${bledy.length}):`); for (const b of [...new Set(bledy)].slice(0, 40)) log("  " + b); process.exit(1); }
log("\n✅ Generator żywego świata: wszystkie kontrole przeszły.");
