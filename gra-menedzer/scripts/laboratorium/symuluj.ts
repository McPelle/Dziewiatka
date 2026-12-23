// Laboratorium silnika „Dziewiątki” — CLI.
//
//   npx tsx scripts/laboratorium/symuluj.ts --sezony 3 --poziom 1
//   npx tsx scripts/laboratorium/symuluj.ts --sezony 2 --poziom wszystkie --mecze 3000 --na-zywo 200 --json wynik.json
//
// Opcje:
//   --sezony N       pełne sezony kalendarza dziennego (warstwa SEZONY; 0 = pomiń)            [domyślnie 2]
//   --poziom X       1–9 (1 = Ekstraklasa … 9 = Klasa C) albo „wszystkie”                       [wszystkie]
//   --mecze M        mecze ligowe ze zdarzeniami na szczebel (warstwa MECZE; 0 = pomiń)        [2000]
//   --na-zywo K      mecze minuta po minucie na szczebel (warstwa NA ŻYWO; 0 = pomiń)           [150]
//   --puchar P       pary pucharowe na każdą różnicę szczebli (0 = pomiń)                      [3000]
//   --ziarno Z       ziarno generatora losowego (powtarzalność przebiegu)                       [brak]
//   --json [plik]    wynik jako JSON (na stdout albo do pliku)
//   --cicho          bez postępu na stderr
import { writeFileSync } from "node:fs";
import { LIGI_NAZWY } from "../../src/data/kluby";
import { NAZWY_METRYK, NIESPODZIANKI, ROZWOJ_WIEK, wzorce, type KluczMetryki } from "./wzorce";
import { mediana, StatMeczow, warstwaMeczow, warstwaNaZywo, warstwaPucharu, warstwaSezonow, type StatPucharu, type WynikSezonow } from "./silnik";

type Status = "OK" | "ZA_DUŻO" | "ZA_MAŁO" | "—";
interface Wiersz { warstwa: string; metryka: string; klucz: string; gra: number | null; ref: number | null; tol: number | null; status: Status; zrodlo: string; probka: number }
interface RaportPoziomu { poziom: number; nazwa: string; wiersze: Wiersz[]; wyniki: { warstwa: string; najczestsze: { wynik: string; pct: number }[] }[] }

// ——— argumenty ———
const argv = process.argv.slice(2);
const opt = (n: string, d?: string): string | undefined => { const i = argv.indexOf(`--${n}`); if (i < 0) return d; const v = argv[i + 1]; return v && !v.startsWith("--") ? v : "1"; };
const flaga = (n: string) => argv.includes(`--${n}`);
const SEZONY = Number(opt("sezony", "2"));
const POZIOM = opt("poziom", "wszystkie")!;
const MECZE = Number(opt("mecze", "2000"));
const NA_ZYWO = Number(opt("na-zywo", "150"));
const PUCHAR = Number(opt("puchar", "3000"));
const ZIARNO = opt("ziarno");
const JSON_OUT = flaga("json") ? (opt("json") === "1" ? "-" : opt("json")!) : null;
const CICHO = flaga("cicho");
const log = (t: string) => { if (!CICHO) process.stderr.write(t + "\n"); };

if (ZIARNO) { // mulberry32 — cały silnik losuje przez Math.random
  let a = [...ZIARNO].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Silnik pisze sporo komunikatów diagnostycznych — w laboratorium wyciszamy console.log/warn (raport idzie przez stdout.write).
console.log = () => {}; console.warn = () => {};

const poziomy = POZIOM === "wszystkie" ? LIGI_NAZWY.map((_, i) => i + 1) : POZIOM.split(",").map(Number).filter((p) => p >= 1 && p <= LIGI_NAZWY.length);
if (!poziomy.length) { process.stderr.write(`Nieznany poziom „${POZIOM}” — podaj 1–${LIGI_NAZWY.length} albo „wszystkie”.\n`); process.exit(1); }

const sr = (t: number[]) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : NaN);
const zaokr = (x: number, d = 2) => (Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : null);
function ocen(gra: number | null, ref: number | null, tol: number | null): Status {
  if (gra == null || ref == null || tol == null) return "—";
  return gra > ref + tol ? "ZA_DUŻO" : gra < ref - tol ? "ZA_MAŁO" : "OK";
}

function wierszeMeczow(st: StatMeczow, warstwa: string, poziom: number, zdarz: boolean, live: boolean): Wiersz[] {
  const W = wzorce(poziom);
  const m = Math.max(1, st.mecze);
  const wart: Partial<Record<KluczMetryki, number>> = {
    goleNaMecz: st.gole / m, wygraneGospPct: 100 * st.dom / m, remisyPct: 100 * st.remis / m, wygraneGosciPct: 100 * st.gosc / m,
    zeroZeroPct: 100 * st.zero / m, mecze5PlusPct: 100 * st.piecPlus / m,
  };
  if (zdarz) {
    const z = Math.max(1, st.meczeZeZdarz);
    const gm = st.minuty.reduce((a, b) => a + b, 0), pp = st.prowadzacyPrzerwa.reduce((a, b) => a + b, 0);
    if (gm) { wart.golePierwsze15Pct = 100 * st.minuty[0] / gm; wart.goleOstatnie15Pct = 100 * st.minuty[5] / gm; }
    if (pp) { wart.prowadzacyWygrywaPct = 100 * st.prowadzacyPrzerwa[0] / pp; wart.prowadzacyPrzegrywaPct = 100 * st.prowadzacyPrzerwa[2] / pp; }
    const zm = st.zolteMecz, mu = zm.reduce((a, b) => a + b, 0) / Math.max(1, zm.length);
    if (zm.length > 1 && mu > 0) wart.zolteDyspersja = zm.reduce((a, b) => a + (b - mu) ** 2, 0) / (zm.length - 1) / mu;
    wart.zolteNaMecz = st.zolte / z; wart.czerwoneNaMecz = st.czerwone / z; wart.goleZKarnychNaMecz = st.goleKarne / z;
    if (live) wart.karneNaMecz = st.karne / Math.max(1, st.meczeKarne);
  }
  return (Object.keys(wart) as KluczMetryki[]).map((k) => {
    const w = W[k]; const g = zaokr(wart[k]!);
    return { warstwa, metryka: NAZWY_METRYK[k], klucz: k, gra: g, ref: w?.wartosc ?? null, tol: w?.tol ?? null, status: ocen(g, w?.wartosc ?? null, w?.tol ?? null), zrodlo: w?.zrodlo ?? "", probka: st.mecze };
  });
}

function wierszeSezonow(ws: WynikSezonow, poziom: number): Wiersz[] {
  const P = ws.poziomy[poziom]; if (!P) return [];
  const W = wzorce(poziom);
  const out = wierszeMeczow(P.mecze, "sezony", poziom, false, false);
  const ks = Math.max(1, P.klubSezony);
  // Dni kadry liczone codziennie przez cały rok gry (z okresem przygotowawczym) — % to średnia niedostępność.
  const wart: Partial<Record<KluczMetryki, number>> = {
    urazyNaKlubSezon: P.urazy / ks,
    dniUrazuNaKlubSezon: P.dniUrazow / ks,
    niedostepniUrazPct: 100 * P.dniNiedost / Math.max(1, P.dniKadry),
    przyjsciaNaKlubSezon: P.przyjscia / ks,
    mistrzPktNaMecz: sr(P.mistrz), pierwszySpadkowyPktNaMecz: sr(P.spadek), ostatniPktNaMecz: sr(P.ostatni),
    seriaZwyciestwMaks: sr(P.serie), widzowieSrednio: sr(P.widzowie), pensjaMiesMediana: mediana(P.pensjeMies), kwotaTransferuMediana: mediana(P.kwoty),
    ovrSredniaDryf: P.ovrKoniec.length ? P.ovrKoniec[P.ovrKoniec.length - 1] - P.ovrStart[0] : NaN,
  };
  for (const k of Object.keys(wart) as KluczMetryki[]) {
    const w = W[k]; const g = zaokr(wart[k]!);
    out.push({ warstwa: "sezony", metryka: NAZWY_METRYK[k], klucz: k, gra: g, ref: w?.wartosc ?? null, tol: w?.tol ?? null, status: ocen(g, w?.wartosc ?? null, w?.tol ?? null), zrodlo: w?.zrodlo ?? "", probka: k.startsWith("mistrz") || k.startsWith("ostatni") || k.startsWith("pierwszy") ? P.mistrz.length : P.klubSezony });
  }
  out.push({ warstwa: "sezony", metryka: "Zmiana OVR/rok — zawodnicy szczebla", klucz: "rozwojSzczebla", gra: zaokr(P.rozwojSuma / Math.max(1, P.rozwojN)), ref: null, tol: null, status: "—", zrodlo: "informacyjnie", probka: P.rozwojN });
  out.push({ warstwa: "sezony", metryka: "Kadra klubu (start → koniec)", klucz: "kadra", gra: zaokr(P.kadraKoniec[P.kadraKoniec.length - 1] ?? NaN, 1), ref: zaokr(P.kadraStart[0], 1), tol: null, status: "—", zrodlo: "informacyjnie", probka: P.klubSezony });
  { const B = P.bilans, sr1 = (b: { n: number; suma: number }) => (b.n ? (b.suma / b.n).toFixed(1) : "—"), ns = Math.max(1, ws.sezony);
    out.push({ warstwa: "sezony", metryka: "Przepływy kadr / sezon (diagnoza dryfu)", klucz: "bilans", gra: null, ref: null, tol: null, status: "—", probka: B.start.n,
      zrodlo: `śr. OVR ${sr1(B.start)}→${sr1(B.koniec)}; zostali ${Math.round(B.zostali.n / ns)} (Δ${(B.zostaliDelta / Math.max(1, B.zostali.n)).toFixed(2)}); odeszli ${Math.round(B.odeszli.n / ns)} (${sr1(B.odeszli)}); z góry ${Math.round(B.zGory.n / ns)} (${sr1(B.zGory)}; w tym ze spadkowiczami ${Math.round(B.zGoryKlub.n / ns)}); z dołu ${Math.round(B.zDolu.n / ns)} (${sr1(B.zDolu)}); nowi ${Math.round(B.nowi.n / ns)} (${sr1(B.nowi)})` }); }
  out.push({ warstwa: "sezony", metryka: "OVR ligi po kolejnych sezonach", klucz: "ovrSeria", gra: null, ref: null, tol: null, status: "—", zrodlo: [P.ovrStart[0], ...P.ovrKoniec].map((x) => x.toFixed(1)).join(" → "), probka: P.ovrKoniec.length });
  out.push({ warstwa: "sezony", metryka: `Średni OVR ligi (start → koniec)`, klucz: "ovrSrednia", gra: zaokr(P.ovrKoniec[P.ovrKoniec.length - 1] ?? NaN, 1), ref: zaokr(P.ovrStart[0], 1), tol: null, status: "—", zrodlo: "informacyjnie", probka: P.klubSezony });
  return out;
}

// ——— przebieg ———
const t0 = Date.now();
const raport: { parametry: Record<string, unknown>; poziomy: RaportPoziomu[]; rozwoj: Wiersz[]; puchar: Wiersz[]; czasS: number } = {
  parametry: { sezony: SEZONY, poziomy, mecze: MECZE, naZywo: NA_ZYWO, puchar: PUCHAR, ziarno: ZIARNO ?? null }, poziomy: [], rozwoj: [], puchar: [], czasS: 0,
};
let ws: WynikSezonow | null = null;
if (SEZONY > 0) { log(`▶ Warstwa SEZONY: ${SEZONY} sezon(y) kalendarza dziennego…`); ws = warstwaSezonow(SEZONY, log); }
for (const p of poziomy) {
  const rp: RaportPoziomu = { poziom: p, nazwa: LIGI_NAZWY[p - 1], wiersze: [], wyniki: [] };
  if (ws) { rp.wiersze.push(...wierszeSezonow(ws, p)); rp.wyniki.push({ warstwa: "sezony", najczestsze: ws.poziomy[p]?.mecze.najczestsze() ?? [] }); }
  if (MECZE > 0) {
    log(`▶ ${LIGI_NAZWY[p - 1]}: ${MECZE} meczów (zagrajMecz)…`);
    const st = warstwaMeczow(p, MECZE);
    rp.wiersze.push(...wierszeMeczow(st, "mecze", p, true, false));
    const W = wzorce(p); const ks = st.mecze * 2;
    // urazy meczowe na klub w sezonie: na mecz drużyny × liczba meczów w sezonie (2 × (n−1) kolejek przy n drużynach ≈ 30)
    const urNaMecz = st.urazy / Math.max(1, ks);
    rp.wiersze.push({ warstwa: "mecze", metryka: "Urazy meczowe na drużynę / mecz", klucz: "urazyNaMeczDruzyny", gra: zaokr(urNaMecz, 3), ref: null, tol: null, status: "—", zrodlo: W.urazyNaKlubSezon ? "informacyjnie" : "", probka: st.mecze });
    rp.wiersze.push({ warstwa: "mecze", metryka: "Średnia długość urazu meczowego (dni)", klucz: "dniNaUraz", gra: zaokr(st.dniUrazow / Math.max(1, st.urazy), 1), ref: null, tol: null, status: "—", zrodlo: "informacyjnie", probka: st.urazy });
    rp.wyniki.push({ warstwa: "mecze", najczestsze: st.najczestsze() });
  }
  if (NA_ZYWO > 0) {
    log(`▶ ${LIGI_NAZWY[p - 1]}: ${NA_ZYWO} meczów na żywo (minuta po minucie)…`);
    const st = warstwaNaZywo(p, NA_ZYWO);
    rp.wiersze.push(...wierszeMeczow(st, "na żywo", p, true, true));
    rp.wiersze.push({ warstwa: "na żywo", metryka: "Urazy meczowe na drużynę / mecz", klucz: "urazyNaMeczDruzyny", gra: zaokr(st.urazy / Math.max(1, st.mecze * 2), 3), ref: null, tol: null, status: "—", zrodlo: "informacyjnie", probka: st.mecze });
    rp.wyniki.push({ warstwa: "na żywo", najczestsze: st.najczestsze() });
  }
  raport.poziomy.push(rp);
}
if (ws) {
  for (const r of ROZWOJ_WIEK) {
    let suma = 0, n = 0; for (const [w, a] of r.br ? ws.rozwojBR : ws.rozwoj) if (w >= r.od && w <= r.do) { suma += a.suma; n += a.n; }
    const g = n ? zaokr(suma / n) : null;
    raport.rozwoj.push({ warstwa: "sezony", metryka: `Zmiana OVR/rok, ${r.br ? "bramkarze" : "z pola"}, wiek ${r.od}–${r.do}`, klucz: `rozwoj${r.od}`, gra: g, ref: r.wartosc, tol: r.tol, status: ocen(g, r.wartosc, r.tol), zrodlo: "[D]", probka: n });
  }
}
const wierszePucharu = (lista: StatPucharu[], warstwa: string) => NIESPODZIANKI.map((N) => {
  const a = lista.filter((x) => x.roznica >= N.min && x.roznica <= N.max);
  const m = a.reduce((x, y) => x + y.mecze, 0), w = a.reduce((x, y) => x + y.niespodzianki, 0);
  const g = m ? zaokr(100 * w / m, 1) : null;
  return { warstwa, metryka: `Niespodzianki w pucharze, różnica ${N.roznica} kl. %`, klucz: `puchar${N.roznica}`, gra: g, ref: N.wartosc, tol: N.tol, status: ocen(g, N.wartosc, N.tol), zrodlo: "[SZ]", probka: m } as Wiersz;
});
if (PUCHAR > 0) { log(`▶ Puchar: ${PUCHAR} par na różnicę szczebli…`); raport.puchar.push(...wierszePucharu(warstwaPucharu(PUCHAR), "puchar AI")); }
if (ws?.puchar.length) raport.puchar.push(...wierszePucharu(ws.puchar, "puchar ścieżki"));
raport.czasS = Math.round((Date.now() - t0) / 100) / 10;

// ——— wyjście ———
if (JSON_OUT) {
  const tekst = JSON.stringify(raport, null, 2);
  if (JSON_OUT === "-") process.stdout.write(tekst + "\n"); else { writeFileSync(JSON_OUT, tekst); log(`Zapisano ${JSON_OUT}`); }
} else {
  const out: string[] = [];
  const kol = (t: string, n: number) => (t.length > n ? t.slice(0, n) : t.padEnd(n));
  const fmt = (x: number | null) => (x == null ? "—" : String(x));
  const tabela = (wiersze: Wiersz[]) => {
    out.push(`  ${kol("warstwa", 15)}${kol("metryka", 46)}${kol("gra", 10)}${kol("ref.", 14)}${kol("status", 9)}${kol("próbka", 8)}źródło`);
    for (const w of wiersze) out.push(`  ${kol(w.warstwa, 15)}${kol(w.metryka, 46)}${kol(fmt(w.gra), 10)}${kol(w.ref == null ? "—" : `${w.ref}${w.tol != null ? ` ±${zaokr(w.tol)}` : ""}`, 14)}${kol(w.status, 9)}${kol(String(w.probka), 8)}${w.zrodlo}`);
  };
  out.push(`LABORATORIUM SILNIKA — sezony: ${SEZONY}, mecze/szczebel: ${MECZE}, na żywo/szczebel: ${NA_ZYWO}${ZIARNO ? `, ziarno: ${ZIARNO}` : ""} (${raport.czasS} s)`);
  for (const rp of raport.poziomy) {
    out.push("", `══ ${rp.poziom}. ${rp.nazwa} ══`);
    tabela(rp.wiersze);
    for (const w of rp.wyniki) if (w.najczestsze.length) out.push(`  najczęstsze wyniki (${w.warstwa}): ${w.najczestsze.map((x) => `${x.wynik} ${x.pct}%`).join(", ")}`);
  }
  if (raport.rozwoj.length) { out.push("", "══ Rozwój zawodników wg wieku (wszystkie szczeble) ══"); tabela(raport.rozwoj); }
  if (raport.puchar.length) { out.push("", "══ Puchary: wygrane drużyny niższej klasy ══"); tabela(raport.puchar); }
  const wsz = [...raport.poziomy.flatMap((p) => p.wiersze), ...raport.rozwoj, ...raport.puchar].filter((w) => w.status !== "—");
  out.push("", `Podsumowanie: OK ${wsz.filter((w) => w.status === "OK").length} / ZA_DUŻO ${wsz.filter((w) => w.status === "ZA_DUŻO").length} / ZA_MAŁO ${wsz.filter((w) => w.status === "ZA_MAŁO").length}`);
  out.push("Źródła: [E] Ekstraklasa 2018–2025 (ekstraklasa.org/90minut.pl), [EK] Ekstraklasa 2025/26 — kartki (ekstraklasa.org, statystyki drużynowe), [U] UEFA Elite Club Injury Study, [TM] Transfermarkt, [D] krzywe wieku (Dendir 2016), [SZ] szacunek, [P] pochodna Poissona — szczegóły w README.md.");
  process.stdout.write(out.join("\n") + "\n");
}
