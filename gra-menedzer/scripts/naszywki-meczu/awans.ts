// Naszywka liczona z BIEŻĄCEJ ligi klubu (nie zapisana na stałe): symulowany sezon kariery (dzień po dniu) i porównanie
// naszywek wszystkich klubów ścieżki przed i po zmianie sezonu. Kluby z awansem/spadkiem muszą mieć naszywkę nowej ligi
// (np. IV liga pomorska → logo Pomorskiego ZPN; po awansie do III ligi → Betclic 3. Ligi; po spadku z III ligi → logo ZPN/ligi),
// a klucz pamięci strojów 3D (stroj3d.kluczStroju) i obraz naszywki (naszywkiObraz) — nowe.
//   npx tsx scripts/naszywki-meczu/awans.ts [--sciezka "Pomorskie"] [--dni 420]
import "../testy-gry/srodowisko";
import "./atrapaRN";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { strojMeczu } from "../../src/ui/naszywkiObraz";
import { kluczStroju } from "../../src/ui/three/stroj3d";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const WZOR = arg("--sciezka") ?? "Pomorskie";
const DNI = Number(arg("--dni") ?? 420);
console.warn = () => {}; const log0 = console.log; console.log = () => {};
let bledy = 0, testy = 0; const ok = (w: boolean, t: string) => { testy++; if (!w) { bledy++; log0("  ✗ " + t); } };

const sc = SCIEZKI.find((x) => x.nazwa.startsWith(WZOR) && x.ligi.length >= 6) ?? SCIEZKI[0];
ustawZiarno(5150);
const s: StanGry = nowaGra("Tester Naszywek", sc);
const iv = s.ligi[4]; rozpocznijKariere(s, iv.kluby[0]);
const migawka = () => {
  const m = new Map<string, { poziom: number; liga: string; id: string; nazwa: string; uri: string; klucz3d: string }>();
  for (const l of s.ligi.slice(2, 7)) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k) continue;
    const sm = strojMeczu(s, null, id, { bezEdycji: true }); const g = sm.naszywki.naszywki.find((n) => n.miejsce === "rekawPrawy");
    m.set(id, { poziom: k.poziom, liga: l.nazwa, id: g?.id ?? "—", nazwa: g?.nazwa ?? "—", uri: sm.projekt.prawy[0]?.uri ?? "", klucz3d: kluczStroju({ baza: "#ffffff", dodatek: "#000000", wzor: "jednolity", naszywki: sm.projekt }) });
  }
  return m;
};
const przed = migawka(), sez0 = s.sezon;
log0(`ścieżka: ${sc.nazwa} · klub gracza: ${s.kluby[s.mojKlub].nazwa} (${iv.nazwa}) · sezon ${sez0}`);
const t0 = performance.now();
for (let d = 0; d < DNI && !s.koniecSezonu; d++) { try { dalejDzien(s); } catch (e) { log0(`  ! dalejDzien: ${(e as Error).message}`); break; } }
const koniec = migawka(); // koniec sezonu, przed przejściem — naszywki jeszcze starej ligi
for (const [id, a] of przed) { const b = koniec.get(id); if (b && b.liga === a.liga) ok(b.id === a.id, `${s.kluby[id]?.nazwa}: naszywka zmieniła się w trakcie sezonu (${a.id} → ${b.id})`); }
if (s.koniecSezonu) nowySezon(s); // jak ekran końca sezonu („Nowy sezon”)
ok(s.sezon > sez0, `sezon nie zmienił się po ${DNI} dniach`);
const po = migawka();
const oczek = (p: number, liga: string) => (p === 3 ? /^l2$/ : p === 4 ? /^l3$/ : p === 2 ? /^l1$/ : new RegExp(`^zpn:${liga.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
let zmian = 0;
for (const [id, a] of przed) {
  const b = po.get(id); if (!b) continue;
  ok(oczek(b.poziom, b.liga).test(b.id), `${s.kluby[id].nazwa}: po zmianie sezonu (${b.liga}) naszywka ${b.id}`);
  if (a.liga !== b.liga) {
    zmian++;
    // ten sam obraz dopuszczalny tylko między ligami ZPN bez własnych logo (logo tego samego związku); id naszywki zawsze inne
    ok(a.id !== b.id && (a.uri !== b.uri || (a.id.startsWith("zpn:") && b.id.startsWith("zpn:"))), `${s.kluby[id].nazwa}: ${a.liga} → ${b.liga}, a naszywka bez zmian (${a.id})`);
    ok(a.klucz3d !== b.klucz3d, `${s.kluby[id].nazwa}: klucz pamięci stroju 3D bez zmian po zmianie ligi`);
    log0(`  ${a.poziom > b.poziom ? "↑ awans " : "↓ spadek"} ${s.kluby[id].nazwa.padEnd(26)} ${a.nazwa}  →  ${b.nazwa}`);
  }
}
ok(zmian > 0, "żaden klub nie zmienił ligi — brak próby awansu/spadku");
log0(`\n${bledy ? "✗" : "✓"} testy: ${testy}, błędy: ${bledy}, klubów ze zmianą ligi: ${zmian} · sezon ${sez0} → ${s.sezon} · ${Math.round((performance.now() - t0) / 1000)} s`);
process.exit(bledy ? 1 : 0);
