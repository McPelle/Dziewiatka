// Tester generatora świata i historii (npx tsx scripts/swiat/test-swiat.ts [opcje])
//   --region <fragment nazwy ścieżki>   (domyślnie: po jednej ścieżce z każdego województwa)
//   --sezony <n>                        ile sezonów rozegrać (domyślnie 1)
//   --kluby <n>                         ile historii klubów wypisać na ścieżkę (domyślnie 3)
//   --wpisy <n>                         ile wpisów kroniki wypisać (domyślnie 25)
//   --cicho                             tylko statystyki i kontrole
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowySezon, rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { aktualizujKronike } from "../../src/engine/dziennik";
import { historiaKlubu, stanSwiata, tekstWpisu, wpisyKlubu } from "../../src/engine/generatorSwiata";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? "" : d; };
const cicho = process.argv.includes("--cicho");
const ileSez = Number(arg("sezony", "1")), ileKlubow = Number(arg("kluby", "3")), ileWpisow = Number(arg("wpisy", "25"));
const filtr = arg("region");

// po jednej ścieżce na województwo (prefiks nazwy przed „—”) — nowe województwa wchodzą automatycznie
const sciezki = filtr ? SCIEZKI.filter((s) => s.nazwa.toLowerCase().includes(filtr.toLowerCase()))
  : [...new Map(SCIEZKI.map((s) => [s.nazwa.split(" — ")[0], s])).values()];

const ZAKAZANE = /\b(Przegląd Sportowy|Sport\.pl|Weszło|Meczyki|Facebook|TVP|Polsat|Canal|Onet|WP\.pl|Interia)\b/i;
const bledy: string[] = [];
let wszystkieNaglowki = 0; const naglowki = new Set<string>();

function sprawdzHistorie(s: StanGry, id: string, pokaz: boolean) {
  const h = historiaKlubu(s, id); if (!h) return;
  const k = s.kluby[id];
  let tekst = JSON.stringify(h, (k, v) => (k === "opisy" || k === "fakty" ? undefined : v));
  for (const kl of Object.values(s.kluby)) tekst = tekst.split(kl.nazwa).join("<klub>").split(kl.stadion).join("<stadion>");
  tekst = tekst.split(h.fakty.stadion).join("<stadion>"); // prawdziwe nazwy klubów z danych gry są dozwolone
  if (ZAKAZANE.test(tekst)) bledy.push(`${k.nazwa}: prawdziwa marka/medium w historii: ${tekst.match(new RegExp(`.{30}${ZAKAZANE.source}.{10}`, "i"))?.[0]}`);
  if (/undefined|NaN|\{[a-z]+\}/.test(tekst)) bledy.push(`${k.nazwa}: niewypełniony klocek: ${tekst.match(/.{40}(undefined|NaN|\{[a-z]+\}).{20}/)?.[0]}`);
  if (h.fakty.zalozony) for (const l of h.legendy) if (l.od < h.fakty.zalozony) bledy.push(`${k.nazwa}: legenda przed założeniem klubu`);
  if (h.fakty.centralny && (h.legendy.length || h.sezony.some((x) => x.zrodlo === "kronika"))) bledy.push(`${k.nazwa}: klub centralny ze zmyśloną historią`);
  for (const x of h.sezony) if (x.zrodlo === "kronika" && /Ekstraklasa|^I liga|^II liga|^III liga/.test(x.liga)) bledy.push(`${k.nazwa}: symulacja wsteczna na szczeblu centralnym`);
  if (!pokaz) return;
  const f = h.fakty;
  console.log(`\n━━━ ${f.nazwa} (${f.ligaOgolna}, ${f.miasto}, ${f.woj ?? "?"}; ${f.typMiejscowosci}, ${f.samorzad}${f.centralny ? ", CENTRALNY" : ""}) ━━━`);
  console.log(h.wstep);
  console.log(`Media: ${h.media.gazeta} · ${h.media.portal} · ${h.media.radio} · ${h.media.kibice}`);
  console.log("Kalendarium:"); for (const x of h.kalendarium) console.log(`  ${x.rok} [${x.zrodlo}] ${x.tekst}`);
  if (h.sezony.length) console.log("Sezony: " + h.sezony.slice(0, 8).map((x) => `${x.sezon} ${x.liga} ${x.miejsce}.${x.wynik !== "utrzymanie" ? " " + x.wynik : ""}${x.zrodlo === "kronika" ? "*" : ""}`).join(" | "));
  for (const l of h.legendy) console.log(`  ★ ${l.osoba.imie}${l.przydomek ? ` „${l.przydomek}”` : ""} ${l.osoba.nazwisko} (${l.poz}, ${l.od}–${l.do}, ${l.mecze} m., ${l.gole} g.) — ${l.tytul}. ${l.opis}`);
  for (const r of h.rekordy) console.log(`  🏅 ${r.etykieta}: ${r.wartosc}${r.kto ? ` — ${r.kto}` : ""} [${r.zrodlo}]`);
  for (const r of h.rywalizacje) console.log(`  ⚔ ${r.nazwa} — ${r.etykieta}${r.km != null ? ` (${r.km} km)` : ""}${r.anegdota ? `. ${r.anegdota}` : ""}`);
  for (const p of h.postacie) console.log(`  👤 ${p.osoba.imie} ${p.osoba.nazwisko} — ${p.potocznie}: ${p.opis}`);
  for (const t of h.tradycje) console.log(`  ${t.ikona} ${t.nazwa}: ${t.opis}`);
}

const t0 = Date.now();
for (const sc of sciezki) {
  const s = nowaGra("Tester", sc);
  const dol = s.ligi[s.ligi.length - 1];
  rozpocznijKariere(s, dol.kluby[1] ?? dol.kluby[0]);
  aktualizujKronike(s);
  // determinizm: ta sama historia po ponownym wygenerowaniu
  const przed = JSON.stringify(historiaKlubu(JSON.parse(JSON.stringify(s)), s.mojKlub));
  if (przed !== JSON.stringify(historiaKlubu(JSON.parse(JSON.stringify(s)), s.mojKlub))) bledy.push(`${sc.nazwa}: historia niedeterministyczna`);
  for (let se = 0; se < ileSez && !s.zwolniony; se++) {
    while (!s.koniecSezonu && !s.zwolniony) zagrajKolejke(s);
    if (!s.zwolniony) nowySezon(s);
  }
  const st = stanSwiata(s);
  const wGrze = new Set<string>();
  for (const w of st.wpisy) {
    const tx = tekstWpisu(s, w);
    if (wGrze.has(tx.naglowek)) bledy.push(`${sc.nazwa}: powtórzony nagłówek w jednej karierze: ${tx.naglowek}`);
    wGrze.add(tx.naglowek);
    wszystkieNaglowki++; naglowki.add(tx.naglowek);
    let cal = tx.naglowek + " " + tx.lead + " " + tx.medium;
    for (const kl of Object.values(s.kluby)) cal = cal.split(kl.nazwa).join("<klub>");
    if (ZAKAZANE.test(cal)) bledy.push(`wpis: prawdziwa marka: ${cal}`);
    if (/undefined|NaN|\[object/.test(cal)) bledy.push(`wpis z dziurą: ${cal}`);
  }
  const rozmiar = JSON.stringify(st).length;
  console.log(`\n████ ${sc.nazwa}: ${Object.keys(s.kluby).length} klubów, wpisów kroniki ${st.wpisy.length} (Twój klub: ${wpisyKlubu(s, s.mojKlub).length}), stan kroniki ${(rozmiar / 1024).toFixed(0)} kB`);
  const ids = [s.mojKlub, ...s.ligi.map((l) => l.kluby[0])];
  for (const id of Object.keys(s.kluby)) sprawdzHistorie(s, id, false);
  if (!cicho) {
    for (const id of ids.slice(0, ileKlubow)) sprawdzHistorie(s, id, true);
    console.log(`\n— Kronika Twojego klubu (${s.kluby[s.mojKlub].nazwa}) —`);
    for (const w of wpisyKlubu(s, s.mojKlub).slice(0, ileWpisow)) { const tx = tekstWpisu(s, w); console.log(`${tx.ikona} [${tx.kiedy}] ${tx.medium}: ${tx.naglowek}\n     ${tx.lead}`); }
    console.log(`\n— Kronika świata (inne kluby, próbka) —`);
    for (const w of st.wpisy.filter((x) => x.k !== s.mojKlub).slice(-12)) { const tx = tekstWpisu(s, w); console.log(`${tx.ikona} ${tx.medium}: ${tx.naglowek}`); }
  }
}
console.log(`\nNagłówki (wszystkie kariery razem): ${wszystkieNaglowki}, różnych ${naglowki.size} (${((naglowki.size / Math.max(1, wszystkieNaglowki)) * 100).toFixed(1)}%). Czas: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(bledy.length ? `BŁĘDY (${bledy.length}):\n  ${[...new Set(bledy)].slice(0, 40).join("\n  ")}` : "Kontrole: OK");
