// Tester sklepu kibica (src/engine/sklepKibica): symulacja 3 sezonów na każdym szczeblu (szybka — dzień po dniu wprost
// na module sklepu, z syntetycznymi meczami, transferem gwiazdy, awansem), porównanie przychodów z realnymi rzędami
// wielkości, kontrola zakazów (pirotechnika, alkohol, polityka), migracja starego sklepu, determinizm; opcjonalnie
// prawdziwa kariera na silniku gry (--kariera: dalejDzien przez cały sezon).
// Uruchom: npx tsx scripts/sklep-kibica/tester.ts [--szczeble 1,2,3,4,5,6,8] [--sezony 3] [--kariera 4] [--pokaz 1]
//
// Rzędy wielkości (szacunki z raportów finansowych i wypowiedzi klubów — tylko do kalibracji, nie trafiają do UI):
//  • Ekstraklasa: duże kluby kilkanaście–dwadzieścia kilka mln zł rocznie ze sprzedaży pamiątek, średnie 2–6 mln, małe ~1 mln;
//  • I liga: kilkaset tys. – ok. 2 mln zł; II liga: ~50–600 tys. zł; III liga: ~15–150 tys. zł;
//  • IV liga i okręgówka: kilka–kilkadziesiąt tys. zł (stolik, szaliki, kalendarz, cegiełki); klasa A/B: setki – kilka tys. zł.
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien, dataBiezaca } from "../../src/engine/dzien";
import {
  dzienSklepuKibica, meczSklepuKibica, poDerbach, stanSklepuKibica, statystykiSklepu, listaProduktow, szalikAutorski, nowyProdukt, uruchomOnline,
  uruchomKampanie, konkursNaSzalik, maskotka, zarejestrujZnak, podrobkiZglos, KATALOG, nazwaProduktu, migrujSklepKibica, NAZWY_KATEGORII,
} from "../../src/engine/sklepKibica";
import { sredniaFrekwencja, nrDniaD } from "../../src/engine/sklepKibica/rdzen";
import { zakazanyProdukt, kontrolaNapisu } from "../../src/engine/sklepKibica/zasady";
import type { StanGry, Zawodnik } from "../../src/engine/types";

console.warn = () => {};
const argv = process.argv.slice(2);
const arg = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SZCZEBLE = (arg("szczeble", "1,2,3,4,5,6,8") ?? "").split(",").map(Number);
const SEZONY = Number(arg("sezony", "3"));
const POKAZ = Number(arg("pokaz", "0"));
const KARIERA = arg("kariera");
const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
let bledy = 0;
const sprawdz = (ok: boolean, t: string) => { console.log(`${ok ? "  ✔" : "  ✘"} ${t}`); if (!ok) bledy++; };

/** Realne pasma przychodu ze sprzedaży (zł/sezon) wg szczebla — dla klubu średniego. */
const PASMA: Record<number, [number, number]> = { 1: [1_000_000, 16_000_000], 2: [150_000, 2_000_000], 3: [40_000, 600_000], 4: [12_000, 160_000], 5: [4_000, 50_000], 6: [1_500, 22_000], 7: [500, 10_000], 8: [300, 8_000], 9: [200, 5_000] };

function przygotuj(poziom: number): StanGry {
  const s: StanGry = nowaGra("Tester");
  const lg = s.ligi[poziom - 1];
  rozpocznijKariere(s, lg.kluby[Math.min(lg.kluby.length - 1, Number(arg("klub", "9")))]);
  s.okres = undefined;
  return s;
}
function symuluj(poziom: number, gotowy?: StanGry) {
  const s: StanGry = gotowy ?? przygotuj(poziom);
  const lg = s.ligi[poziom - 1];
  const k = s.kluby[s.mojKlub];
  console.log(`\n══════ ${lg.nazwa} — ${k.nazwa} (${k.miasto}), pojemność ${k.pojemnosc}, renoma ${k.renoma.toFixed(2)}, śr. frekwencja ~${Math.round(sredniaFrekwencja(s))} ══════`);
  const kasa0 = k.kasa;
  const sezon0 = s.sezon;
  // syntetyczny kalendarz: 1 lipca → 3 sezony; mecze w soboty sierpień–listopad i marzec–maj (co drugi u siebie)
  let d = new Date(s.sezon, 6, 1);
  let sobota = 0;
  const wiadomosci0 = s.wiadomosci.length;
  const inny = Object.values(s.zawodnicy).filter((z) => z.klubId && z.klubId !== k.id && z.umiej > 0).sort((a, b) => b.umiej - a.umiej)[poziom * 3];
  for (let dzien = 0; dzien < 365 * SEZONY; dzien++) {
    const m = d.getMonth() + 1;
    if (m === 7 && d.getDate() === 1 && dzien > 0) {
      // koniec sezonu: historia (w 2. sezonie awans), nowy sezon
      s.historia.push({ sezon: s.sezon, liga: lg.nazwa, miejsce: s.sezon === sezon0 ? 1 : 8, wynik: s.sezon === sezon0 ? (poziom === 1 ? "mistrz" : "awans") : "utrzymanie" });
      s.sezon++; s.kolejka = 0;
    }
    if (d.getDay() === 6 && (m >= 8 && m <= 11 || m >= 3 && m <= 5)) {
      sobota++;
      const my = (sobota * 7 + poziom) % 4, oni = (sobota * 3) % 3;
      (s.archiwumMeczow ??= []).push({ sezon: s.sezon, kolejka: s.kolejka, rywal: "Rywal", dom: sobota % 2 === 0, my, oni, strzelcy: [] });
      if (sobota % 2 === 0) {
        const derby = sobota % 15 === 0;
        meczSklepuKibica(s, Math.round(sredniaFrekwencja(s) * (0.7 + ((sobota * 37) % 60) / 100) * (derby ? 1.4 : 1)), derby);
        if (derby && my > oni) poDerbach(s, true);
      }
      s.kolejka++;
    }
    // transfer gwiazdy w drugim sezonie (wrzesień) i odejście w trzecim (styczeń)
    if (inny && s.sezon === sezon0 + 1 && m === 9 && d.getDate() === 1) {
      inny.klubId = k.id; k.zawodnicy.push(inny.id); inny.reprezentant = true; inny.umiej = Math.max(inny.umiej, 95);
    }
    if (inny && s.sezon === sezon0 + 2 && m === 1 && d.getDate() === 20) {
      inny.klubId = null as unknown as string; k.zawodnicy = k.zawodnicy.filter((x) => x !== inny.id);
    }
    dzienSklepuKibica(s, d);
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  }
  const st = stanSklepuKibica(s);
  const sezony = Object.entries(st.sezony).sort(([a], [b]) => Number(a) - Number(b));
  for (const [sez, v] of sezony) {
    const zysk = v.przychod - v.koszt - v.stale - v.podatek;
    const kat = Object.entries(v.kategorie).sort((a, b) => (b[1]?.przychod ?? 0) - (a[1]?.przychod ?? 0)).slice(0, 4).map(([kk, x]) => `${NAZWY_KATEGORII[kk as keyof typeof NAZWY_KATEGORII].nazwa} ${zl(x!.przychod)}`).join(", ");
    const kan = Object.entries(v.kanaly).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).map(([kk, x]) => `${kk} ${Math.round((x ?? 0) / Math.max(1, v.przychod) * 100)}%`).join(" ");
    const naz = Object.values(v.nazwiska).sort((a, b) => b.szt - a.szt).slice(0, 3).map((x) => `${x.n} ${x.szt}`).join(", ");
    console.log(`  sezon ${sez}: sprzedaż ${zl(v.przychod)} (${v.szt} szt.), towar ${zl(v.koszt)}, stałe ${zl(v.stale)}, podatek ${zl(v.podatek)} → ${zysk >= 0 ? "zysk" : "strata"} ${zl(zysk)}; charytatywnie ${zl(v.charytatywnie)}; braki ${v.wyprzedane}`);
    console.log(`     kategorie: ${kat}`);
    console.log(`     kanały: ${kan}${naz ? ` | nazwiska: ${naz}` : ""}`);
  }
  const pierwszy = sezony[0]?.[1];
  const [lo, hi] = PASMA[poziom] ?? [0, Infinity];
  if (pierwszy) sprawdz(pierwszy.przychod >= lo && pierwszy.przychod <= hi, `przychód 1. sezonu ${zl(pierwszy.przychod)} w realnym paśmie ${zl(lo)}–${zl(hi)}`);
  const stat = statystykiSklepu(s);
  console.log(`  baza kibiców ${stat.baza}, nastrój ${stat.nastroj}, pozycji w ofercie ${stat.aktywnych}, magazyn ${zl(stat.wartoscMagazynu)}, umowa: ${stat.producent?.nazwa} (${stat.producent?.rodzaj})`);
  console.log(`  kasa: ${zl(kasa0)} → ${zl(k.kasa)} (sklep: ${zl(Object.values(st.sezony).reduce((a, v) => a + v.przychod - v.koszt - v.stale - v.podatek, 0))})`);
  sprawdz(Object.values(st.sezony).every((v) => Number.isFinite(v.przychod) && Number.isFinite(v.koszt)), "brak NaN w statystykach");
  sprawdz(listaProduktow(s).every((p) => !zakazanyProdukt(p.nazwa)), "żaden produkt nie łamie zakazów (pirotechnika, alkohol, broń)");
  const dyn = Object.values(st.dynamiczne).map((p) => p.nazwa);
  if (dyn.length) console.log(`  edycje i nowości: ${dyn.join(" · ")}`);
  const nowe = s.wiadomosci.slice(0, Math.max(0, s.wiadomosci.length - wiadomosci0)).map((w) => w.tekst).filter((t) => /Sklep|sklep|koszul|szalik|🛍|📦|🔥|🏷|⭐|🧣|❤️|🕵️|🎪|🚫|🪑|🇵🇱|🧸/.test(t));
  if (POKAZ) for (const t of nowe.slice(0, 14)) console.log(`   › ${t}`);
  if (POKAZ) for (const p of listaProduktow(s).filter((x) => x.aktywny || x.szt > 0).sort((a, b) => b.przychod - a.przychod).slice(0, 14)) console.log(`   • ${p.nazwa}: ${p.cena} zł${p.przecena ? ` (−${Math.round(p.przecena * 100)}%)` : ""}, koszt ${p.koszt}, sprzedano ${p.szt} (${zl(p.przychod)}), stan ${p.stan}`);
  return s;
}

// ——— 1. symulacje szczebli ———
console.log("=== 1. SYMULACJA SEZONÓW (szybka, dzień po dniu) ===");
const t0 = Date.now();
let gra: StanGry | null = null;
for (const p of SZCZEBLE) { const s = symuluj(p); if (p === 1) gra = s; }
console.log(`(czas: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// ——— 2. zasady i decyzje ———
console.log("\n=== 2. ZASADY I DECYZJE ===");
sprawdz(!!zakazanyProdukt("Raca kolekcjonerska w barwach"), "raca odrzucona");
sprawdz(!!zakazanyProdukt("Kufel piwa z herbem"), "alkohol odrzucony");
sprawdz(!!kontrolaNapisu("J***ć rywala"), "wulgaryzm na szaliku odrzucony");
sprawdz(!kontrolaNapisu("Zawsze wierni"), "hasło klubowe dopuszczone");
sprawdz(KATALOG.every((p) => !zakazanyProdukt(p.nazwa)), `katalog (${KATALOG.length} szablonów) bez zakazanych produktów`);
if (gra) {
  const s = gra;
  console.log(`  szalik autorski z wulgaryzmem: ${szalikAutorski(s, { kolor1: "#ffffff", kolor2: "#d4001a", wzor: "pasy", napis: "kurwa mać" }) ?? "PRZYJĘTY (błąd)"}`);
  sprawdz(szalikAutorski(s, { kolor1: "#ffffff", kolor2: "#d4001a", wzor: "pasy", napis: "Duma miasta" }) === null, "szalik autorski z hasłem klubowym przyjęty");
  console.log(`  nowy produkt „Petardy kibica”: ${nowyProdukt(s, "Petardy kibica", "gadzety")}`);
  sprawdz(nowyProdukt(s, "Zakładka do książki", "gadzety") === null, "nowy produkt (zakładka) dodany");
  console.log(`  online: ${uruchomOnline(s) ?? "uruchomiony"} · Mikołajki: ${uruchomKampanie(s, "mikolajki") ?? "ok"} · konkurs: ${konkursNaSzalik(s) ?? "ogłoszony"} · maskotka: ${maskotka(s) ?? "jest"} · znak: ${zarejestrujZnak(s) ?? "zarejestrowany"} · podróbki: ${podrobkiZglos(s)}`);
  const top = listaProduktow(s).filter((p) => p.aktywny).slice(0, 12);
  for (const p of top) console.log(`   ${NAZWY_KATEGORII[p.sz.kat].ikona} ${p.nazwa}: ${p.cena} zł (ref ${p.cenaRef}, koszt ${p.koszt}) stan ${p.stan}${p.wDrodze ? ` +${p.wDrodze}` : ""}, sprzedano ${p.szt}`);
}

// ——— 3. migracja starego sklepu ———
console.log("\n=== 3. MIGRACJA STAREGO ZAPISU ===");
{
  const s = nowaGra("Migracja");
  rozpocznijKariere(s, s.ligi[4].kluby[2]);
  s.sklepKlubowy = { otwarty: true, szalik: { kolor1: "#00aa00", kolor2: "#ffffff", wzor: "pasy", napis: "ZIELONI", cena: 30 }, koszulka: { baza: "#00aa00", dodatek: "#ffffff", wzor: "jednolity", cena: 90 },
    sezony: { [String(s.sezon - 1)]: { szaliki: 40, koszulki: 12, przychod: 2280, koszty: 900, zawodnicy: {} } } };
  delete s.sklepKibica;
  migrujSklepKibica(s);
  const st = stanSklepuKibica(s);
  sprawdz(!!st.dynamiczne["szal-autorski"], "szalik autorski przeniesiony jako produkt");
  sprawdz(st.sezony[String(s.sezon - 1)]?.przychod === 2280, "statystyki starego sezonu przeniesione");
}

// ——— 4. determinizm ———
console.log("\n=== 4. DETERMINIZM ===");
{
  const baza = przygotuj(5);
  const kopia = JSON.stringify(baza);
  const a = symulujCicho(5, JSON.parse(kopia)), b = symulujCicho(5, JSON.parse(kopia));
  sprawdz(a === b, `ta sama kariera = ta sama sprzedaż (${zl(a)} vs ${zl(b)})`);
}
function symulujCicho(poziom: number, s0: StanGry): number {
  const log = console.log; console.log = () => {};
  try { const s = symuluj(poziom, s0); return Object.values(stanSklepuKibica(s).sezony).reduce((x, v) => x + v.przychod, 0); } finally { console.log = log; }
}

// ——— 5. prawdziwa kariera (opcjonalnie) ———
if (KARIERA) {
  console.log(`\n=== 5. KARIERA NA SILNIKU GRY (szczebel ${KARIERA}, jeden sezon) ===`);
  const s = nowaGra("Kariera");
  rozpocznijKariere(s, s.ligi[Number(KARIERA) - 1].kluby[3]);
  const t1 = Date.now();
  const start = s.sezon;
  let g = 0;
  while (s.sezon === start && !s.koniecSezonu && g++ < 420) dalejDzien(s);
  const st = stanSklepuKibica(s);
  const v = st.sezony[String(start)];
  console.log(`  dni: ${g}, czas ${((Date.now() - t1) / 1000).toFixed(0)} s, data ${dataBiezaca(s).toISOString().slice(0, 10)}, dzień sklepu ${st.dzien} (${nrDniaD(dataBiezaca(s))})`);
  if (v) console.log(`  sprzedaż ${zl(v.przychod)} (${v.szt} szt.), stoisko ${zl(v.kanaly.stoisko ?? 0)}, stałe ${zl(v.stale)}`);
  sprawdz(!!v && v.przychod > 0, "sklep sprzedaje w prawdziwej karierze (hak dzien.ts + sezon.ts)");
  sprawdz(!!v && (v.kanaly.stoisko ?? 0) > 0, "stoisko w dniu meczu u siebie działa");
  for (const t of s.wiadomosci.map((w) => w.tekst).filter((t) => /sklep|Sklep/.test(t)).slice(0, 6)) console.log(`   › ${t}`);
  void ({} as Zawodnik);
}

console.log(`\n${bledy ? `✘ Błędy: ${bledy}` : "✔ Wszystko w porządku"}`);
process.exit(bledy ? 1 : 0);
void nazwaProduktu;
