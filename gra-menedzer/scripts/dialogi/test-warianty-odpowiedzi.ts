// Sesja 7 (2.1.23): opcje odpowiedzi trenera na konferencjach w wariantach „[a|b|c]” (engine/konferencje.ts) — ten sam sens,
// inne sformułowanie. Sprawdza: brak składni wariantów na ekranie, rozmaitość, kategoria nagłówka i unik jak dla oryginału.
//   npx tsx scripts/dialogi/test-warianty-odpowiedzi.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { join as sciezkaGry } from "node:path";
const GRA = sciezkaGry(__dirname, "../..");   // katalog gry wg położenia skryptu — działa z dowolnego katalogu startowego
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { ubierzKonferencje, pierwszyWariant, WARIANTY_RE, type PytanieKonfG } from "../../src/engine/generatorRozmow/konferencja";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const log = console.log; const cicho = <T>(f: () => T): T => { console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = log; } };
// wszystkie opcje z wariantami prosto z pliku (jak je widzi silnik)
const src = readFileSync(sciezkaGry(GRA, "src/engine/konferencje.ts"), "utf8");
const opcje = [...src.matchAll(/\{ tekst: "(\[[^"]*\|[^"]*\])", morale: (-?\d+), zarzad: (-?\d+)(?:, kibice: (-?\d+))?(?:, motywacja: (-?[\d.]+))?/g)]
  .map((m) => ({ tekst: m[1], morale: +m[2], zarzad: +m[3], ...(m[4] ? { kibice: +m[4] } : {}), ...(m[5] ? { motywacja: +m[5] } : {}), odzew: "x" }));
ok(opcje.length >= 40 && opcje.every((o) => WARIANTY_RE.test(o.tekst)), `opcje z wariantami w engine/konferencje.ts: ${opcje.length}`);
ustawZiarno(4242);
const s = cicho(() => { const x = nowaGra("Trener Testowy", SCIEZKI.find((y) => y.id === "krakow-i")!) as StanGry; rozpocznijKariere(x, x.ligi[0].kluby[0]); return x; });
const widziane = new Map<string, Set<string>>(); let skladnia = 0, rozneUnik = 0;
for (let i = 0; i < 60; i++) {
  s.kolejka = i; // inne ziarno konferencji
  const pyt: PytanieKonfG[] = [{ kontekst: "Test", pytanie: "Pytanie?", opcje: opcje.map((o) => ({ ...o })) }];
  const ref: PytanieKonfG[] = [{ kontekst: "Test", pytanie: "Pytanie?", opcje: opcje.map((o) => ({ ...o, tekst: pierwszyWariant(o.tekst) })) }];
  const [p] = cicho(() => ubierzKonferencje(s, "po", pyt)); const [r] = cicho(() => ubierzKonferencje(s, "po", ref));
  p.opcje.forEach((o, j) => {
    if (/[[\]|#{}]/.test(o.tekst) || /[[\]|#{}]/.test(o.naglowek ?? "")) skladnia++;
    (widziane.get(opcje[j].tekst) ?? widziane.set(opcje[j].tekst, new Set()).get(opcje[j].tekst)!).add(o.tekst.replace(/^[^:?,]*[:?,]\s*/, "").replace(/ (I tyle|Tyle ode mnie|Na tym się skupiamy|To wszystko)\.$/, "").toLowerCase().slice(0, 40));
    if (!!o.unik !== !!r.opcje[j].unik) rozneUnik++;
  });
}
const malo = [...widziane].filter(([, v]) => v.size < 2);
ok(skladnia === 0, `60 konferencji × ${opcje.length} opcji: składnia wariantów na ekranie / w nagłówkach: ${skladnia}`);
ok(malo.length === 0, `każda opcja pada w co najmniej 2 sformułowaniach (za mało: ${malo.length}${malo.length ? " — " + malo.slice(0, 3).map(([k]) => pierwszyWariant(k)).join("; ") : ""})`);
ok(rozneUnik === 0, `unik (dopytania dziennikarzy) jak dla oryginalnego zdania: rozbieżności ${rozneUnik}`);
console.log(bl ? `BŁĘDY: ${bl}` : "OK — warianty odpowiedzi trenera"); if (bl) process.exitCode = 1;
