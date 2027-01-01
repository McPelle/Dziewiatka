// Tester stabilności kariery (bez przeglądarki): kilka sezonów Ekstraklasy, III ligi i klasy B na prawdziwym silniku.
//   npx tsx scripts/stabilnosc/tester.ts [--sezony 2] [--ziarno 7]
// Sprawdza to, co decyduje o „wyrzuceniu do ekranu startu” na iPhonie i o powrocie kariery po ponownym uruchomieniu:
//  1. rozmiar zapisu i koszt autozapisu (JSON.stringify) / wczytania (parse + migracje `przygotuj`) w kolejnych miesiącach gry,
//  2. wierność zapisu: stan po wczytaniu = stan przed (sezon, kolejka, dzień, klub, kasa, liczba zawodników),
//  3. logikę wznowienia (src/ui/stabilnosc/wznowienie.ts): powrót na zakładkę, ochrona przed pętlą awarii, autozapis
//     z limitem czekania przy ciągłym „Dalej”, natychmiastowy zapis przy wyjściu w tło.
// Kod wyjścia 0 = OK.
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { zapisZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "2"));
const ZIARNO = Number(arg("ziarno", "7"));
const PROG_KB = 20000; // powyżej ~20 MB tekstu autozapis na iPhonie zaczyna ważyć (kopie w pamięci przy każdym zapisie)
const PROG_ZAPIS_MS = 400, PROG_WCZYT_MS = 4000; // Node ≈ 3–5× szybszy niż iPhone
const problemy: string[] = [];
const uwaga = (t: string) => { problemy.push(t); console.log("  ✗ " + t); };

function odcisk(s: StanGry) {
  const k = s.kluby[s.mojKlub];
  return JSON.stringify({ sezon: s.sezon, kolejka: s.kolejka, dzien: s.dzien ?? 0, ld: s.licznikDni ?? 0, klub: k?.nazwa, kasa: Math.round(k?.kasa ?? 0), kadra: k?.zawodnicy.length, okres: !!s.okres });
}

// ——— 1–2. kariery ———
for (const [poz, re] of [["Ekstraklasa", /Ekstraklasa/], ["III liga", /3\. Liga|III liga/i], ["klasa B", /Klasa B/i]] as const) {
  const sc0 = SCIEZKI[(ZIARNO * 7 + poz.length) % SCIEZKI.length];
  const sonda = nowaGra("Sonda", sc0);
  const idx = sonda.ligi.findIndex((l) => re.test(l.nazwa));
  const s = startKariery({ nr: 0, ziarno: ZIARNO, woj: "", sciezkaId: sc0.id, poziom: idx >= 0 ? idx + 1 : sonda.ligi.length, typ: "istniejacy", tryb: "kariera", klubIdx: ZIARNO % 5 });
  ustawZiarno(ZIARNO + poz.length);
  const k = s.kluby[s.mojKlub];
  console.log(`\n▶ ${poz}: ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa}), ${SEZONY} sez.`);
  let dni = 0, maxKB = 0, maxZap = 0, maxWcz = 0;
  const pomiar = (opis: string) => {
    const t0 = performance.now(); const json = JSON.stringify(s); const t1 = performance.now();
    let w: StanGry | null = null; try { w = zapisZTekstu(json); } catch (e) { uwaga(`${poz} ${opis}: zapis nie wczytuje się (${(e as Error).message})`); }
    const t2 = performance.now();
    const kb = Math.round(json.length / 1024); maxKB = Math.max(maxKB, kb); maxZap = Math.max(maxZap, t1 - t0); maxWcz = Math.max(maxWcz, t2 - t1);
    if (w && odcisk(w) !== odcisk(s)) uwaga(`${poz} ${opis}: stan po wczytaniu różni się: ${odcisk(s)} → ${odcisk(w)}`);
    console.log(`  ${opis.padEnd(22)} ${String(kb).padStart(6)} KB · zapis ${Math.round(t1 - t0)} ms · wczytanie ${Math.round(t2 - t1)} ms`);
  };
  pomiar("start");
  for (let sez = 0; sez < SEZONY; sez++) {
    let i = 0;
    while (!s.koniecSezonu && i < 420) { dalejDzien(s); i++; dni++; if (i % 90 === 0) pomiar(`sezon ${s.sezon}, dzień ${i}`); }
    pomiar(`koniec sezonu ${s.sezon}`);
    if (sez + 1 < SEZONY) { try { nowySezon(s); } catch (e) { uwaga(`${poz}: nowySezon rzucił ${(e as Error).message}`); break; } }
  }
  if (maxKB > PROG_KB) uwaga(`${poz}: zapis ${maxKB} KB > ${PROG_KB} KB`);
  if (maxZap > PROG_ZAPIS_MS) uwaga(`${poz}: JSON.stringify ${Math.round(maxZap)} ms > ${PROG_ZAPIS_MS} ms`);
  if (maxWcz > PROG_WCZYT_MS) uwaga(`${poz}: wczytanie ${Math.round(maxWcz)} ms > ${PROG_WCZYT_MS} ms`);
  console.log(`  dni ${dni}, maks. zapis ${maxKB} KB`);
  przywrocLosowosc();
}

// ——— 3. wznowienie i autozapis (atrapa przeglądarki) ———
async function testWznowienia() {
  console.log("\n▶ Wznowienie kariery i autozapis");
  const mag = new Map<string, string>();
  const sluch: Record<string, (() => void)[]> = {};
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = { localStorage: { getItem: (k: string) => mag.get(k) ?? null, setItem: (k: string, v: string) => void mag.set(k, v), removeItem: (k: string) => void mag.delete(k) }, addEventListener: (n: string, f: () => void) => (sluch[n] ??= []).push(f) };
  g.document = { visibilityState: "visible", addEventListener: (n: string, f: () => void) => (sluch[n] ??= []).push(f) };
  const w = await import("../../src/ui/stabilnosc/wznowienie");
  const ok = (war: boolean, t: string) => { if (war) console.log("  ✓ " + t); else uwaga("wznowienie: " + t); };
  ok(w.wznowienieNaStarcie() === null, "bez kariery start pokazuje menu");
  w.zapamietajKariere("tabela");
  const r1 = w.wznowienieNaStarcie(); ok(r1?.zakladka === "tabela", "po ubiciu karty wraca do kariery na zakładkę Tabela");
  const r2 = w.wznowienieNaStarcie(); ok(!!r2, "druga próba wznowienia (np. ponowne ubicie) nadal wznawia");
  const r3 = w.wznowienieNaStarcie(); ok(!r2?.lekko && r3?.zakladka === "pulpit" && r3.lekko === true, "trzecie ubicie z rzędu → ta sama kariera, sam pulpit bez ostatniego okna");
  ok(w.wznowienieNaStarcie()?.lekko === true && w.wznowienieNaStarcie() === null, "piąte ubicie z rzędu w ciągu 15 s → menu (bez pętli awarii)");
  w.zapamietajKariere("sklad"); w.zapomnijKariere(); ok(w.wznowienieNaStarcie() === null, "świadome wyjście do menu → następny start w menu");
  // autozapis: ciągłe klikanie co 1 s nie odkłada zapisu w nieskończoność
  let zapisy = 0; const t0 = Date.now();
  await new Promise<void>((koniec) => {
    let n = 0; const iv = setInterval(() => { w.planujAutozapis(() => { zapisy++; }); if (++n >= 11) { clearInterval(iv); setTimeout(koniec, 1700); } }, 1000);
  });
  ok(zapisy >= 2, `ciągłe „Dalej” co 1 s przez ${Math.round((Date.now() - t0) / 1000)} s → ${zapisy} autozapisy (limit czekania 8 s)`);
  w.podepnijZapisPrzyWyjsciu(() => undefined);
  let wTle = 0; w.planujAutozapis(() => { wTle++; });
  (g.document as { visibilityState: string }).visibilityState = "hidden"; for (const f of sluch.visibilitychange ?? []) f();
  ok(wTle === 1, "przejście aplikacji w tło → natychmiastowy zapis");
  let anul = 0; w.planujAutozapis(() => { anul++; }); w.anulujAutozapis(); await new Promise((r) => setTimeout(r, 1700));
  ok(anul === 0, "„Nowa kariera” porzuca oczekujący autozapis starej kariery");
  const przed = (g.window as { __dzPrzedPrzeladowaniem?: () => Promise<unknown> }).__dzPrzedPrzeladowaniem;
  ok(typeof przed === "function", "hak zapisu przed przeładowaniem po aktualizacji (index.html) podpięty");
}

testWznowienia().then(() => {
  console.log(problemy.length ? `\nPROBLEMY (${problemy.length}):\n - ${problemy.join("\n - ")}` : "\nOK — stabilność zapisu i wznowienia");
  process.exit(problemy.length ? 1 : 0);
}).catch((e) => { console.error(e); process.exit(1); });
