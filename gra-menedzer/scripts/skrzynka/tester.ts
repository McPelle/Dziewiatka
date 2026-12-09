// Tester skrzynki wiadomości (audyt r7, poz. 290): przejście sezonu nie może wyrzucić ważnych wiadomości.
//   npx tsx scripts/skrzynka/tester.ts [--poziomy 1,4,9] [--ziarno 2026] [--lista]
// Dla każdego szczebla: sezon samym „Dalej”, potem nowySezon. Liczy wiadomości dodane przy przejściu sezonu (także te
// przycięte po drodze — przechwycone przy dodawaniu), sprawdza, że każda rozpoznana jako ważna jest w skrzynce albo
// w archiwum ważnych i jest przypięta na Pulpicie (przypieteWiadomosci). --lista: wypisz wszystkie z oznaczeniem ważnych.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { LIMIT_WIADOMOSCI, przypieteWiadomosci, waznaWiadomosc } from "../../src/engine/skrzynka";
import type { Wiadomosc } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const poziomy = arg("--poziomy", "1,4,9").split(",").map(Number);
const ziarno = Number(arg("--ziarno", "2026"));
const lista = process.argv.includes("--lista");
console.warn = () => {}; const log = console.log; console.log = () => {};

let bledy = 0;
for (const p of poziomy) {
  ustawZiarno(ziarno);
  const s = nowaGra("Skrzynka", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const liga = s.ligi[p - 1]; const id = [...liga.kluby].sort()[ziarno % liga.kluby.length]; rozpocznijKariere(s, id);
  let d = 0; while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) break; }
  if (!s.koniecSezonu) { log(`✗ poziom ${p}: sezon nie doszedł do końca`); bledy++; continue; }
  // przechwyć każde dodanie wiadomości (unshift na tablicy wiadomości — także przez moduły, które przycinają po staremu)
  const dodane: Wiadomosc[] = [];
  const orig = Array.prototype.unshift;
  Array.prototype.unshift = function (this: unknown[], ...a: unknown[]) {
    for (const x of a) if (x && typeof x === "object" && "tekst" in x && "kolejka" in x && "sezon" in x) dodane.push(x as Wiadomosc);
    return orig.apply(this, a);
  };
  try { nowySezon(s); } finally { Array.prototype.unshift = orig; }
  const wSkrzynce = new Set(s.wiadomosci); const wArch = new Set((s.wiadomosciWazne ?? []).map((w) => w.tekst));
  const wazne = dodane.filter((w) => waznaWiadomosc(w, s));
  const zgubione = wazne.filter((w) => !wSkrzynce.has(w) && !wArch.has(w.tekst));
  const przyp = new Set(przypieteWiadomosci(s, 5).map((w) => w.tekst));
  const widoczne = new Set(s.wiadomosci.slice(0, 5).map((w) => w.tekst));
  const niewidoczne = wazne.filter((w) => !przyp.has(w.tekst) && !widoczne.has(w.tekst));
  const zwykle = s.wiadomosci.filter((w) => !waznaWiadomosc(w, s)).length;
  const ok = !zgubione.length && zwykle <= LIMIT_WIADOMOSCI;
  if (!ok) bledy++;
  log(`${ok ? "✓" : "✗"} poziom ${p} (${s.kluby[s.mojKlub].nazwa}): przejście sezonu dodało ${dodane.length} wiadomości, ważnych ${wazne.length}; w skrzynce ${s.wiadomosci.length} (zwykłych ${zwykle}/${LIMIT_WIADOMOSCI}), archiwum ważnych ${s.wiadomosciWazne?.length ?? 0}; zgubione ważne: ${zgubione.length}; przypięte na Pulpicie: ${przyp.size}${niewidoczne.length ? `, niewidoczne ważne: ${niewidoczne.length}` : ""}`);
  for (const w of zgubione) log(`   ZGUBIONA: ${w.tekst.slice(0, 140)}`);
  if (lista) for (const w of [...dodane].reverse()) log(`   ${waznaWiadomosc(w, s) ? "★" : "·"} ${w.tekst.slice(0, 160)}`);
}
log(bledy ? `BŁĘDY: ${bledy}` : "OK — 0 błędów");
process.exitCode = bledy ? 1 : 0;
