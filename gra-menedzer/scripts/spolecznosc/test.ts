// Tester generatora mediów społecznościowych (npx tsx scripts/spolecznosc/test.ts [opcje])
//   --region <fragment nazwy ścieżki>   (domyślnie: po jednej ścieżce z każdego województwa)
//   --kolejek <n>                       ile kolejek rozegrać przed wydrukiem kanału (domyślnie 6)
//   --poziom <góra|dół|n>               klub gracza: z najwyższej ligi ścieżki, z najniższej (domyślnie oba) albo z ligi n
//   --wpisy <n>                         ile wpisów kanału wydrukować na karierę (domyślnie 14)
//   --cicho                             tylko kontrole i statystyki
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { aktualizujKronike } from "../../src/engine/dziennik";
import { autorKibic, bezpieczny, kanalKlubu, profilKlubu, profileZawodnikow, stanSpolecznosci, type Post } from "../../src/engine/generatorSpolecznosci";
import { stanSwiata } from "../../src/engine/generatorSwiata";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? "" : d; };
const cicho = process.argv.includes("--cicho");
const ileKol = Number(arg("kolejek", "6")), ileWpisow = Number(arg("wpisy", "14")), poz = arg("poziom", "oba")!;
const filtr = arg("region");
const sciezki = filtr ? SCIEZKI.filter((s) => s.nazwa.toLowerCase().includes(filtr.toLowerCase())) : [...new Map(SCIEZKI.map((s) => [s.nazwa.split(" — ")[0], s])).values()];

const REALNE = /\b(Przegląd Sportowy|Sport\.pl|Weszło|Meczyki|Facebook|Twitter|Instagram|TikTok|YouTube|TVP|Polsat|Canal\+?|Onet|WP\.pl|Interia|X\.com)\b/i;
const WULG = /\b(kurw|chuj|pierdol|jeba|spierdal|skurw)/i;
const bledy: string[] = [];
const wszystkie: string[] = []; const komentarzy = new Map<string, number>();
let postow = 0, nastrojeKibicow: number[] = [];

function tekstyPostu(p: Post): string[] {
  return [p.tekst, p.udostepniono ?? "", p.mem ? `${p.mem.scena} ${p.mem.gora} ${p.mem.dol}` : "", ...p.komentarze.flatMap((k) => [k.tekst, ...(k.odpowiedzi ?? []).map((o) => o.tekst)]), ...(p.noty ?? []).map((n) => n.komentarz), ...p.hashtagi, p.autor.nick, ...p.komentarze.map((k) => k.autor.nick)];
}

function druk(p: Post) {
  const zn = p.autor.oficjalny ? (p.autor.weryfikowany ? " ✔" : " ·oficjalny") : "";
  console.log(`\n┌ [${p.typ}] ${p.autor.awatar} ${p.autor.nick}${zn} (${p.autor.podpis}) · ${p.miejsce} · kol. ${p.kolejka + 1} · ${p.kiedy}`);
  for (const l of p.tekst.split("\n")) console.log(`│ ${l}`);
  if (p.udostepniono) console.log(`│ ↪ ${p.udostepniono}`);
  if (p.mem) console.log(`│ 🖼 [${p.mem.scena}] — u góry: „${p.mem.gora}” / na dole: ${p.mem.dol}`);
  if (p.noty) console.log(`│ ${p.noty.map((n) => `${n.nazwisko} ${String(n.nota).replace(".", ",")} (${n.komentarz})`).join(" | ")}`);
  if (p.ankieta) console.log(`│ 📊 ${p.ankieta.pytanie} ${p.ankieta.opcje.map((o) => `${o.tekst} ${o.proc}%`).join(" · ")} (${p.ankieta.glosy} głosów)`);
  if (p.hashtagi.length) console.log(`│ ${p.hashtagi.join(" ")}`);
  console.log(`│ ❤ ${p.polubienia} · ↻ ${p.udostepnienia} · nastrój ${p.wplyw.nastroj.toFixed(2)}`);
  for (const k of p.komentarze.slice(0, 6)) {
    console.log(`│  💬 ${k.autor.awatar} ${k.autor.nick} [${k.autor.archetyp}, ${k.autor.wiek} l.${k.autor.os.gwara ? ", " + k.autor.os.gwara : ""}] (${k.ton}): ${k.tekst}  ❤${k.polubienia}`);
    for (const o of k.odpowiedzi ?? []) console.log(`│     ↳ ${o.autor.nick} [${o.autor.archetyp}]: ${o.tekst}`);
  }
  console.log("└");
}

function kariera(sc: (typeof SCIEZKI)[number], ktora: "gora" | "dol" | number) {
  const s: StanGry = nowaGra("Tester", sc);
  const liga = typeof ktora === "number" ? s.ligi[ktora - 1] : ktora === "gora" ? s.ligi[Math.min(s.ligi.length - 1, 3)] : s.ligi[s.ligi.length - 1];
  if (!liga) return;
  rozpocznijKariere(s, liga.kluby[2] ?? liga.kluby[0]);
  aktualizujKronike(s);
  const zaufStart = s.zaufanieKibicow ?? 0;
  let kanalPop = new Set<string>(); let powtKol = 0, liczKol = 0;
  for (let i = 0; i < ileKol && !s.koniecSezonu; i++) {
    zagrajKolejke(s);
    const k = kanalKlubu(s, { kolejek: 1 });
    const teraz = new Set(k.flatMap((p) => p.komentarze.map((x) => x.tekst)));
    powtKol += [...teraz].filter((x) => kanalPop.has(x)).length; liczKol += teraz.size; kanalPop = new Set([...kanalPop, ...teraz]);
  }
  const kl = s.kluby[s.mojKlub];
  // determinizm
  const a = JSON.stringify(kanalKlubu(JSON.parse(JSON.stringify(s))));
  const b = JSON.stringify(kanalKlubu(JSON.parse(JSON.stringify(s))));
  if (a !== b) bledy.push(`${sc.nazwa}: kanał niedeterministyczny`);
  const kanal = kanalKlubu(s);
  postow += kanal.length;
  for (const p of kanal) {
    for (const t of tekstyPostu(p)) {
      if (REALNE.test(t)) bledy.push(`prawdziwa marka: ${t}`);
      if (WULG.test(t)) bledy.push(`niezamaskowany wulgaryzm: ${t}`);
      if (/undefined|NaN|null|\{[a-zA-Z]+\}|#[a-z]+#|\[object/.test(t)) bledy.push(`dziura w tekście: ${t}`);
      if (!bezpieczny(t) && !p.autor.oficjalny) bledy.push(`niebezpieczna treść: ${t}`);
    }
    wszystkie.push(p.tekst);
    for (const k of p.komentarze) komentarzy.set(k.tekst, (komentarzy.get(k.tekst) ?? 0) + 1);
  }
  // DNA autorów: unikalne dla różnych osób (pula 4000 kibiców klubu)
  const dna = new Map<number, string>(); let kol = 0;
  for (let n = 0; n < 4000; n++) { const au = autorKibic(s, stanSwiata(s).ziarno, kl, n); const x = dna.get(au.dna); if (x && x !== au.klucz) kol++; dna.set(au.dna, au.klucz); }
  if (kol) bledy.push(`${sc.nazwa}: duplikaty DNA autorów: ${kol}`);
  const pk = profilKlubu(s);
  nastrojeKibicow.push(stanSpolecznosci(s).nastroj);
  console.log(`\n████ ${sc.nazwa} — ${kl.nazwa} (${s.ligi[kl.poziom - 1]?.nazwa}, ${kl.miasto}) — wpisów ${kanal.length}, komentarze powtórzone między kolejkami: ${powtKol}/${liczKol}`);
  console.log(`Profil: ${pk.handle} · ${pk.obserwujacy.toLocaleString("pl")} obserwujących · nastrój ${pk.nastroj} (${pk.opisNastroju}) · ${pk.bio}${pk.grupaLokalna ? ` · lokalnie: ${pk.grupaLokalna}` : ""}`);
  console.log(`Zaufanie kibiców: ${zaufStart} → ${s.zaufanieKibicow}; historia nastrojów: ${stanSpolecznosci(s).hist.join(", ")}`);
  if (cicho) return;
  console.log("Profile zawodników: " + profileZawodnikow(s).slice(0, 4).map((z) => `${z.nazwa} ${z.handle} (${z.obserwujacy})${z.weryfikowany ? " ✔" : ""}`).join(" | "));
  for (const p of kanal.slice(0, ileWpisow)) druk(p);
  console.log("\nStare „Kibice w sieci” (s.social): " + (s.social ?? []).slice(0, 4).map((w) => `@${w.autor}: ${w.tekst}`).join(" / "));
}

const t0 = Date.now();
for (const sc of sciezki) {
  if (poz === "oba") { kariera(sc, "dol"); kariera(sc, "gora"); }
  else kariera(sc, poz === "góra" || poz === "gora" ? "gora" : poz === "dół" || poz === "dol" ? "dol" : Number(poz));
}
const powt = [...komentarzy.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]);
const sumK = [...komentarzy.values()].reduce((a, b) => a + b, 0);
console.log(`\nWpisów: ${postow}, komentarzy: ${sumK}, różnych komentarzy: ${komentarzy.size} (${((komentarzy.size / Math.max(1, sumK)) * 100).toFixed(1)}%). Czas: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const [x, c] of powt.slice(0, 10)) console.log(`  ${c}× ${x}`);
console.log(`Nastroje w sieci na koniec: ${nastrojeKibicow.join(", ")}`);
console.log(bledy.length ? `BŁĘDY (${bledy.length}):\n  ${[...new Set(bledy)].slice(0, 40).join("\n  ")}` : "Kontrole: OK");
