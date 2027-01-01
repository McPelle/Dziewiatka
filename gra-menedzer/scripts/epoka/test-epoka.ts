// Tester generatora epoki (historia alternatywna świata): długa gra w CLI, wszystkie województwa.
//   npx tsx scripts/epoka/test-epoka.ts                      — po jednej ścieżce z każdego województwa, 30 sezonów, 4 procesy
//   npx tsx scripts/epoka/test-epoka.ts --sezony 10 --region "Słupsk"
//   npx tsx scripts/epoka/test-epoka.ts --rownolegle 1 --cicho
//   npx tsx scripts/epoka/test-epoka.ts --raport scripts/epoka/raport-30-sezonow.md   (zapis raportu markdown)
// Kontrole: stabilność (liczba klubów w piramidzie, liczebność lig, kadry, brak duplikatów), brak prawdziwych marek
// i dziur w tekstach, determinizm tekstów, zapis/wczytanie (nazwy handlowe lig), unikalność nazw klubów.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SCIEZKI } from "../../src/data/sciezki";
import { nazwaLigi, NAZWY_EPOKI } from "../../src/data/nazwyLigOficjalne";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { raportEpoki, strazEpoki, tekstEpoki, zapewnijEpoke } from "../../src/engine/generatorEpoki";
import { PRAWDZIWE_MARKI } from "../../src/engine/generatorEpoki/slowniki";
import { stanSwiata } from "../../src/engine/generatorSwiata/stan";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? "" : d; };
const cicho = process.argv.includes("--cicho");
const ileSez = Number(arg("sezony", "30"));
const filtr = arg("region"), jsonOut = arg("json"), raportPlik = arg("raport");
const rown = Number(arg("rownolegle", "4"));
const sciezki = filtr ? SCIEZKI.filter((s) => s.nazwa.toLowerCase().includes(filtr.toLowerCase()) || s.id === filtr)
  : [...new Map(SCIEZKI.map((s) => [s.nazwa.split(" — ")[0], s])).values()];

interface Wynik {
  sciezka: string; sezony: number; czas: number; bledy: string[]; ostrzezenia: string[];
  start: { kluby: number; wPir: number; rozmiary: number[]; zawodnicy: number };
  koniec: { kluby: number; wPir: number; rozmiary: number[]; zawodnicy: number };
  wiersze: string[]; suma: Record<string, number>; przyklady: Record<string, string[]>; galeria: string[]; rekordy: string[]; ligi: string[]; kronika: string[];
}

const ZAKAZANE_MEDIA = /\b(Przegląd Sportowy|Sport\.pl|Weszło|Meczyki|Facebook|TVP|Polsat|Canal\+|Onet|Interia)\b/;

function symuluj(scNazwa: string): Wynik {
  const sc = SCIEZKI.find((x) => x.nazwa === scNazwa)!;
  const t0 = Date.now();
  const s: StanGry = nowaGra("Tester", sc);
  const dol = s.ligi[s.ligi.length - 1];
  rozpocznijKariere(s, dol.kluby[1] ?? dol.kluby[0]);
  zapewnijEpoke(s);
  const bledy: string[] = [], ostrzezenia: string[] = [];
  const wPir = () => s.ligi.reduce((a, l) => a + l.kluby.length, 0);
  const start = { kluby: Object.keys(s.kluby).length, wPir: wPir(), rozmiary: s.ligi.map((l) => l.kluby.length), zawodnicy: Object.keys(s.zawodnicy).length };
  const wiersze: string[] = [];
  const ligiHist: string[] = [];
  for (let i = 0; i < ileSez; i++) {
    let g = 0;
    while (!s.koniecSezonu && g++ < 80) { s.zarzad = 100; s.zwolniony = false; zagrajKolejke(s); }
    s.zwolniony = false; s.zarzad = 100; s.trenerKontraktDo = s.sezon + 3;
    const prz = s.sezon;
    try { nowySezon(s); } catch (err) { bledy.push(`sezon ${prz}: wyjątek ${(err as Error).message}`); break; }
    s.zwolniony = false;
    if (s.sezon !== prz + 1) { bledy.push(`sezon ${prz}: nie przeszedł do kolejnego`); break; }
    const { e } = raportEpoki(s);
    const st = e.stat[e.stat.length - 1];
    if (!st || st.s !== prz) { bledy.push(`sezon ${prz}: brak statystyk epoki (przejście epoki nie zadziałało)`); continue; }
    const z = Object.entries(st.zmiany).filter(([, n]) => n).map(([r, n]) => `${r} ${n}`).join(", ");
    wiersze.push(`| ${prz}/${String((prz + 1) % 100).padStart(2, "0")} | ${st.wPiramidzie} | ${st.rozmiary.join("·")} | ${st.zawodnicy} | ${st.sredniWiek} | ${st.u21}% | ${st.wychowankowie}% | ${st.emerytury} | ${st.debiuty} | ${z} |`);
    if (st.zmiany.korekta) bledy.push(`${prz}: strażnik musiał poprawić ligi (${st.zmiany.korekta}×)`); // naprawa w grze = błąd w awansach i spadkach
    const sz = strazEpoki(s);
    for (const o of sz.ostrzezenia) ostrzezenia.push(`${prz}: ${o}`);
    for (const k of sz.korekty) bledy.push(`${prz}: korekta strażnika po przejściu: ${k}`);
    if (i % 5 === 4 || i === ileSez - 1) ligiHist.push(`${s.sezon}: ${s.ligi.map((l) => nazwaLigi(l.nazwa)).join(" | ")}`);
    // kontrole kadr: każdy klub piramidy ma pełną kadrę (klub prowadzony przez testera — tylko ostrzeżenie: nikt nim nie zarządza, a gra nie dobiera graczowi zawodników sama)
    for (const l of s.ligi) for (const id of l.kluby) { const k = s.kluby[id]; const n = k.zawodnicy.filter((x) => s.zawodnicy[x]).length; if (n < 14) (k.rezerwaDla || n >= 11 || id === s.mojKlub ? ostrzezenia : bledy).push(`${prz}: ${k.nazwa} ma tylko ${n} zawodników${k.rezerwaDla ? " (rezerwy — powołania z I zespołu)" : ""}`); }
    // unikalność nazw klubów w świecie
    const nazwy = new Map<string, number>(); for (const k of Object.values(s.kluby)) nazwy.set(k.nazwa, (nazwy.get(k.nazwa) ?? 0) + 1);
    for (const [n, c] of nazwy) if (c > 1 && s.ligi.some((l) => l.kluby.some((id) => s.kluby[id].nazwa === n))) bledy.push(`${prz}: zdublowana nazwa klubu w piramidzie: ${n}`);
  }
  const { e, suma } = raportEpoki(s);
  // teksty epoki: marki, dziury, determinizm
  const wpisy = stanSwiata(s).wpisy.filter((w) => w.t === "epoka");
  const kronika: string[] = [];
  const kopia = JSON.parse(JSON.stringify(s)) as StanGry;
  for (const w of wpisy) {
    const t = tekstEpoki(s, w); const t2 = tekstEpoki(kopia, JSON.parse(JSON.stringify(w)));
    const cal = `${t.naglowek} ${t.lead}`;
    if (JSON.stringify(t) !== JSON.stringify(t2)) bledy.push(`tekst niedeterministyczny: ${t.naglowek}`);
    if (/undefined|NaN|\[object|\$\{/.test(cal)) bledy.push(`dziura w tekście: ${cal}`);
    if (PRAWDZIWE_MARKI.test(cal.replace(/Fair Play (?=\p{Lu})|PKO BP|Betclic|KEEZA|Keeza|TEXOM|Unisport|R-GOL\.com|Decathlon|JAKO|InterHall|Superscore|Eurokan|Eurotech|Majer|Instal Max|MAGIC SPORT|Football World/gu, ""))) bledy.push(`prawdziwa marka w tekście: ${cal}`); // „Fair Play Kutno”, „Fair Play Złotów”: prawdziwe kluby, nie operator Play
    if (ZAKAZANE_MEDIA.test(cal.replace(/KTS Weszł\S+/g, "KTS"))) bledy.push(`prawdziwe medium: ${cal}`);
    kronika.push(`[${t.kiedy}] ${t.ikona} ${t.naglowek} — ${t.lead} (${t.medium})`);
  }
  for (const z of e.zmiany) if ((z.r === "sponsorLigi" || z.r === "sponsorKlubu") && PRAWDZIWE_MARKI.test(z.t.split("→")[1] ?? "")) bledy.push(`prawdziwa marka jako nowy sponsor: ${z.t}`);
  // zapis / wczytanie: nazwy handlowe lig odtwarzają się z zapisu
  const przed = JSON.stringify(NAZWY_EPOKI);
  const wczytany = JSON.parse(JSON.stringify(s)) as StanGry;
  zapewnijEpoke(wczytany);
  if (JSON.stringify(NAZWY_EPOKI) !== przed) bledy.push("zapis/wczytanie: nazwy handlowe lig nie odtworzyły się identycznie");
  // stabilność
  const koniec = { kluby: Object.keys(s.kluby).length, wPir: wPir(), rozmiary: s.ligi.map((l) => l.kluby.length), zawodnicy: Object.keys(s.zawodnicy).length };
  // reforma ZPN z nowym szczeblem (Podkarpacie: V liga od 2027/28) — wzorcem są rozmiary po reformie (s.rozmiaryStart), dalej ta sama tolerancja
  const wzor = s.ligi.length > start.rozmiary.length && s.rozmiaryStart?.length === s.ligi.length ? { wPir: s.rozmiaryStart.reduce((a, b) => a + b, 0), rozmiary: s.rozmiaryStart } : start;
  if (s.ligi.length !== wzor.rozmiary.length) bledy.push(`liczba szczebli: ${wzor.rozmiary.length} → ${s.ligi.length}`);
  if (Math.abs(koniec.wPir - wzor.wPir) > Math.max(6, wzor.wPir * 0.06)) bledy.push(`liczba klubów w piramidzie rozjechała się: ${wzor.wPir} → ${koniec.wPir}`);
  s.ligi.forEach((l, i) => { const a = wzor.rozmiary[i], b = koniec.rozmiary[i]; if (i < 5 ? a !== b : Math.abs(a - b) > 4) bledy.push(`${l.nazwa}: liczebność ${a} → ${b}`); });
  if (koniec.zawodnicy > start.zawodnicy * 1.6) bledy.push(`liczba zawodników puchnie: ${start.zawodnicy} → ${koniec.zawodnicy}`);
  const przyklady: Record<string, string[]> = {};
  for (const z of e.zmiany) { (przyklady[z.r] ??= []); if (przyklady[z.r].length < 8) przyklady[z.r].push(`${z.s}: ${z.t}`); }
  return {
    sciezka: sc.nazwa, sezony: e.stat.length, czas: Math.round((Date.now() - t0) / 1000), bledy, ostrzezenia, start, koniec, wiersze,
    suma: suma as Record<string, number>, przyklady,
    galeria: e.galeria.slice(-12).map((g) => `${g.s}: ${g.typ === "trener" ? "🧢" : g.typ === "snajper" ? "⚽" : "⭐"} ${g.kto} (${g.klub}) — ${g.opis}`),
    rekordy: Object.values(e.rekordy).map((r) => `${r.etykieta}: ${r.wartosc} — ${r.kto} [${r.sezon}]`),
    ligi: ligiHist, kronika: kronika.slice(-25),
  };
}

function opis(w: Wynik): string {
  const L: string[] = [];
  L.push(`\n## ${w.sciezka}\n`);
  L.push(`${w.sezony} sezonów, ${w.czas} s. Kluby w piramidzie: ${w.start.wPir} → ${w.koniec.wPir}; kluby w świecie: ${w.start.kluby} → ${w.koniec.kluby}; zawodnicy: ${w.start.zawodnicy} → ${w.koniec.zawodnicy}.`);
  L.push(`Liczebność lig: ${w.start.rozmiary.join("·")} → ${w.koniec.rozmiary.join("·")}\n`);
  L.push(`Zmiany łącznie: ${Object.entries(w.suma).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${n}`).join(", ")}\n`);
  if (!cicho) {
    L.push("| sezon | w piramidzie | liczebność lig | zawodnicy | śr. wiek | U21 | wychow. | ubyło | debiuty | zmiany |");
    L.push("|---|---|---|---|---|---|---|---|---|---|");
    L.push(...w.wiersze);
    L.push("\n**Nazwy rozgrywek (co 5 sezonów):**"); for (const x of w.ligi) L.push(`- ${x}`);
    L.push("\n**Przykłady zmian:**");
    for (const [r, l] of Object.entries(w.przyklady)) L.push(`- *${r}*: ${l.join(" · ")}`);
    L.push("\n**Galeria Sław epoki (ostatnie):**"); for (const x of w.galeria) L.push(`- ${x}`);
    L.push("\n**Rekordy epoki:**"); for (const x of w.rekordy) L.push(`- ${x}`);
    L.push("\n**Kronika (ostatnie wpisy epoki):**"); for (const x of w.kronika) L.push(`- ${x}`);
  }
  if (w.ostrzezenia.length) L.push(`\nOstrzeżenia strażnika (${w.ostrzezenia.length}): ${w.ostrzezenia.slice(0, 6).join("; ")}`);
  L.push(w.bledy.length ? `\n❌ BŁĘDY (${w.bledy.length}):\n${w.bledy.slice(0, 15).map((b) => `- ${b}`).join("\n")}` : "\n✅ Kontrole: OK");
  return L.join("\n");
}

async function main() {
  // tryb dziecka: jedna ścieżka → JSON
  if (jsonOut) { const w = symuluj(sciezki[0].nazwa); writeFileSync(jsonOut, JSON.stringify(w)); for (const b of w.bledy) console.log(`❌ ${b}`); if (w.bledy.length) process.exitCode = 1; return; } // błąd jednej ścieżki = czerwony kod wyjścia
  const t0 = Date.now();
  let wyniki: Wynik[] = [];
  if (rown <= 1 || sciezki.length === 1) wyniki = sciezki.map((sc) => { const w = symuluj(sc.nazwa); console.log(opis(w)); return w; });
  else {
    const kat = mkdtempSync(join(tmpdir(), "epoka-"));
    const kolejka = sciezki.map((sc, i) => ({ sc, plik: join(kat, `${i}.json`) }));
    const biegnij = async () => {
      for (let x = kolejka.shift(); x; x = kolejka.shift()) {
        const { sc, plik } = x;
        await new Promise<void>((ok) => {
          const p = spawn(process.execPath, [...process.execArgv, process.argv[1], "--region", sc.id, "--sezony", String(ileSez), "--json", plik], { stdio: ["ignore", "ignore", "inherit"] });
          p.on("exit", () => ok());
        });
        try { const w = JSON.parse(readFileSync(plik, "utf8")) as Wynik; wyniki.push(w); console.log(opis(w)); }
        catch { wyniki.push({ sciezka: sc.nazwa, bledy: ["proces testu nie zwrócił wyniku (wyjątek / brak pamięci)"] } as Wynik); console.log(`\n## ${sc.nazwa}\n❌ proces nie zwrócił wyniku`); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(rown, sciezki.length) }, biegnij));
    wyniki = sciezki.map((sc) => wyniki.find((w) => w.sciezka === sc.nazwa)!).filter(Boolean);
  }
  const suma: Record<string, number> = {};
  for (const w of wyniki) for (const [r, n] of Object.entries(w.suma ?? {})) suma[r] = (suma[r] ?? 0) + n;
  const bledy = wyniki.reduce((a, w) => a + (w.bledy?.length ?? 0), 0);
  const pods = [
    `\n# Podsumowanie: ${wyniki.length} ścieżek × ${ileSez} sezonów (${Math.round((Date.now() - t0) / 1000)} s)\n`,
    "| województwo / ścieżka | piramida start→koniec | świat start→koniec | zawodnicy | nowe kluby | upadki | reaktyw. | fuzje | nazwy (spons./zmiany) | sponsorzy lig | stadiony (nowe/rozb.) | karuzela trenerów | legendy | błędy |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...wyniki.map((w) => { const z = w.suma ?? {}; return `| ${w.sciezka} | ${w.start?.wPir}→${w.koniec?.wPir} | ${w.start?.kluby}→${w.koniec?.kluby} | ${w.start?.zawodnicy}→${w.koniec?.zawodnicy} | ${z.nowyKlub ?? 0} | ${z.upadek ?? 0} | ${z.reaktywacja ?? 0} | ${z.fuzja ?? 0} | ${(z.sponsorKlubu ?? 0)}/${(z.zmianaNazwy ?? 0) + (z.koniecSponsoraKlubu ?? 0)} | ${z.sponsorLigi ?? 0} | ${z.stadionNowy ?? 0}/${z.stadionRozbudowa ?? 0} | ${z.trenerAwans ?? 0} | ${z.legenda ?? 0} | ${w.bledy?.length ?? "?"} |`; }),
    `\nŁącznie: ${Object.entries(suma).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${n}`).join(", ")}`,
    bledy ? `\n❌ Błędów: ${bledy}` : "\n✅ Wszystkie kontrole: OK",
  ].join("\n");
  console.log(pods);
  if (raportPlik) writeFileSync(raportPlik, `# Raport generatora epoki — ${ileSez} sezonów, wszystkie województwa\n\nWygenerowano: npx tsx scripts/epoka/test-epoka.ts --sezony ${ileSez}\n${pods}\n${wyniki.map(opis).join("\n")}\n`);
  if (bledy) process.exitCode = 1;
}
void main();
