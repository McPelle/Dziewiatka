// Tester generatora Wydziału Gier i Dyscypliny: dla każdego województwa w grze (jedna ścieżka na województwo) rozgrywa
// sezony na wybranych szczeblach, liczy orzeczenia wg rodzaju, drukuje przykładowe komunikaty i wiadomości gracza,
// sprawdza determinizm (ta sama kopia stanu → te same uchwały) i nazwy organów dla wszystkich 16 ZPN.
// Uruchom: npx tsx scripts/dyscyplina/symulacja.ts [sezony=1] [szczeble=5,8] [komunikatow=2] [woj=wszystkie|pomorskie,...]
import { SCIEZKI } from "../../src/data/sciezki"; // najpierw dane ścieżek (kolejność importu — cykl swiat ↔ sciezki)
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke, nowySezon } from "../../src/engine/sezon";
import { migawkaDyscypliny, organyLigi, stanDyscypliny, tekstKomunikatu, tydzienDyscypliny, zlozOdwolanie, ZPN16, zwiazekGracza } from "../../src/engine/generatorDyscypliny";
import type { StanGry } from "../../src/engine/types";

const [, , sez = "1", szcz = "5,8", kom = "2", wojArg = "wszystkie"] = process.argv;
const SEZONY = Number(sez), KOM = Number(kom);

// ——— 1. Organy dla 16 województw (także tych, których jeszcze nie ma w grze) ———
console.log("══════ Organy 16 ZPN (IV liga / klasa A) ══════");
for (const z of ZPN16) {
  const fake = { sciezka: `${z.woj[0].toUpperCase()}${z.woj.slice(1)} — Testowo I`, mojKlub: "x", kluby: { x: { woj: z.woj, poziom: 5 } }, ligi: [], sezon: 2026 } as unknown as StanGry;
  const a = organyLigi(fake, 5, "IV liga test"), b = organyLigi(fake, 8, "Klasa A test");
  console.log(`${z.woj.padEnd(20)} ${zwiazekGracza(fake).mian.padEnd(24)} | ${a.nazwa} → ${a.odwolawczy} | ${b.nazwa}`);
}

// ——— 2. Symulacja regionów w grze ———
const poWoj = new Map<string, number>();
SCIEZKI.forEach((sc, i) => { const w = sc.nazwa.split(" — ")[0]; if (!poWoj.has(w)) poWoj.set(w, i); });
const wybrane = wojArg === "wszystkie" ? [...poWoj.entries()] : [...poWoj.entries()].filter(([w]) => wojArg.split(",").some((x) => w.toLowerCase().startsWith(x.toLowerCase())));
const sumy: Record<string, number> = {};
const wiadomosci: string[] = [];
let bledy = 0;
for (const [woj, idx] of wybrane) {
  for (const poz of szcz.split(",").map(Number)) {
    const s: StanGry = nowaGra("Tester", SCIEZKI[idx]);
    const p = Math.min(poz, s.ligi.length);
    rozpocznijKariere(s, s.ligi[p - 1].kluby[3]);
    const n0 = s.wiadomosci.length;
    try {
      for (let n = 0; n < SEZONY && !s.zwolniony; n++) {
        while (!s.koniecSezonu && !s.zwolniony) {
          zagrajKolejke(s);
          // gracz odwołuje się od każdej uchwały, od której może (sprawdzamy ścieżkę Komisji Odwoławczej)
          for (const o of stanDyscypliny(s).orzeczenia) if (o.odwolanie?.status === "mozliwe") zlozOdwolanie(s, o.id);
        }
        if (!s.zwolniony && n < SEZONY - 1) nowySezon(s);
      }
    } catch (e) { bledy++; console.log("BŁĄD", woj, poz, e); continue; }
    const D = stanDyscypliny(s);
    const rodz: Record<string, number> = {};
    for (const o of D.orzeczenia) {
      const k = o.organ === "KO" ? "KO:odwołanie" : o.organ === "WG" ? (/protest/.test(o.tresc) ? "WG:protest" : "WG:walkower") : o.podmiot === "zawodnik" ? (/napomnienie/.test(o.tresc) ? "zawodnik:ŻK" : "zawodnik:CzK") : o.podmiot;
      rodz[k] = (rodz[k] ?? 0) + 1; sumy[k] = (sumy[k] ?? 0) + 1;
    }
    const liga = s.ligi[s.kluby[s.mojKlub].poziom - 1];
    console.log(`\n══════ ${woj} · ${liga.nazwa} (poz. ${liga.poziom}) — ${s.kluby[s.mojKlub].nazwa} · ${zwiazekGracza(s).mian} ══════`);
    console.log(`orzeczeń: ${D.orzeczenia.length}, komunikatów: ${D.komunikaty.length} · ${Object.entries(rodz).map(([k, v]) => `${k}=${v}`).join(" ")} · trener: ŻK ${D.trener.zolte}, zakaz ${D.trener.zakaz}`);
    const moje = D.komunikaty.filter((k) => k.orzeczenia.some((id) => D.orzeczenia.find((o) => o.id === id)?.moje));
    for (const k of [...moje.slice(0, KOM), ...D.komunikaty.filter((x) => !moje.includes(x)).slice(0, 1)]) console.log("\n" + tekstKomunikatu(s, k).split("\n").map((l) => "  │ " + l).join("\n"));
    wiadomosci.push(...s.wiadomosci.slice(0, s.wiadomosci.length - n0).map((w) => w.tekst).filter((t) => /^(📜|⚖️ (Komisja|Wydział)|📋 (Wydział|Komisja)|📨 .*protest|🟨 (Sędzia|Żółta)|🟥 Sędzia|🪑)/.test(t)).slice(0, 6));

    // determinizm: ta sama kopia stanu przed kolejką → te same uchwały
    const a = JSON.parse(JSON.stringify(s)) as StanGry, b = JSON.parse(JSON.stringify(s)) as StanGry;
    for (const x of [a, b]) { x.koniecSezonu = false; const D2 = stanDyscypliny(x); D2.ostatnio = undefined; migawkaDyscypliny(x); }
    const ta = tydzienDyscypliny(a, a.kolejka - 1).join("|") + JSON.stringify(stanDyscypliny(a).komunikaty[0] ?? null);
    const tb = tydzienDyscypliny(b, b.kolejka - 1).join("|") + JSON.stringify(stanDyscypliny(b).komunikaty[0] ?? null);
    if (ta !== tb) { bledy++; console.log("❌ brak determinizmu"); }
  }
}
console.log("\n══════ Wiadomości gracza (próbka) ══════");
for (const w of wiadomosci.slice(0, 40)) console.log("  • " + w);
console.log(`\nSuma: ${Object.entries(sumy).map(([k, v]) => `${k}=${v}`).join(" ")} · błędy: ${bledy}`);
