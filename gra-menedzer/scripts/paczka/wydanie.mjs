// Składanie wersji gry (łatka „punkt 44”): index.html + sw.js + wersja-gry.json z listy plików folderu strony.
// Jedno źródło dla scripts/build-strona.mjs (krok 7) i testów aktualizacji (scripts/latka-aktualizacja/, które budują
// sztuczne wydania w pamięci i podmieniają wersję na serwerze) — testy sprawdzają dokładnie to, co wychodzi w wydaniu.
import { createHash } from "node:crypto";
import { kodServiceWorkera } from "./serviceWorker.mjs";
import { kodIndexHtml } from "./indexHtml.mjs";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** „Co nowego” na ekran aktualizacji: pierwsze 3 punkty z src/data/wersja.json (tylko gdy to ta sama wersja), skrócone. */
export function coNowegoDla(numer) {
  try {
    const w = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../src/data/wersja.json"), "utf8"));
    if (String(w.numer) !== String(numer)) return [];
    return (w.coNowego || []).slice(0, 3).map((t) => { t = String(t).trim(); return t.length > 140 ? t.slice(0, 137).replace(/\s+\S*$/, "") + "…" : t; });
  } catch { return []; }
}

const sha = (b, n = 16) => createHash("sha1").update(b).digest("hex").slice(0, n);
const JS_URL = "_expo/static/js/web/";

/**
 * @param {{ pliki: string[], czytaj: (p: string) => Buffer, rozmiar: (p: string) => number, startowe: string[], leniwe: string[],
 *   paczki: [string, string[]][], hash: string, numer: string, wIk: string, ikonaStartu: string, pasek?: string, aktualizacja?: string, coNowego?: string[] }} o
 *   pliki — ścieżki „./…” wszystkich plików folderu (z index.html, bez sw.js / wersja-gry.json); startowe/leniwe — nazwy plików JS.
 */
export function zlozWersje({ pliki, czytaj, rozmiar, startowe, leniwe, paczki, hash, numer, wIk, ikonaStartu, pasek, aktualizacja, coNowego = coNowegoDla(numer) }) {
  const zHashem = (p) => p.startsWith("./" + JS_URL) || p.startsWith("./assets/");
  const RDZEN = ["./", ...pliki.filter((p) => !zHashem(p) && !p.startsWith("./glosy/") && !p.startsWith("./skaner/") && !/\/(sw\.js|_headers|\.nojekyll|wersja-gry\.json)$/.test(p))]; // index.html, manifest, ikony, modele 3D (1.6.4: bez głosów — pobierane leniwie przez ui/glosy do własnej pamięci)
  const CZESCI = [...startowe, ...leniwe].map((f) => "./" + JS_URL + f); // cały kod gry (także 3D) — offline od razu
  const ZASOBY = pliki.filter((p) => p.startsWith("./assets/") && !p.startsWith("./assets/paczki/")); // herby, logotypy, obrazy wyjęte z JS — w tle
  // wersja zależy też od TREŚCI rdzenia (index.html, manifest, ikony, modele 3D) — każda zmiana = nowa wersja, a plik rdzenia
  // o niezmienionym skrócie service worker kopiuje z poprzedniej wersji zamiast pobierać. index.html ma wpisaną wersję, więc
  // jego skrót liczymy z szablonu z miejscem na wersję.
  const MIEJSCE = "__WERSJA_SW_MIEJSCE__";
  const skrypty = startowe.map((f) => ["./" + JS_URL + f, rozmiar("./" + JS_URL + f)]);
  const szablon = kodIndexHtml({ wIk, ikonaStartu, skrypty, hash, numer, wersjaSw: MIEJSCE, ...(pasek ? { pasek } : {}), ...(aktualizacja ? { aktualizacja } : {}) });
  const skrotIndex = sha(szablon);
  const jestIndex = (p) => p === "./" || p === "./index.html";
  const skroty = RDZEN.map((p) => (jestIndex(p) ? skrotIndex : sha(czytaj(p))));
  const wersja = sha(pliki.join("|") + hash + "|" + skroty.join("|"), 12);
  const html = szablon.split(MIEJSCE).join(wersja);
  const rdzen = RDZEN.map((p, i) => [p, jestIndex(p) ? Buffer.byteLength(html) : rozmiar(p), skroty[i]]);
  const rozmiary = Object.fromEntries(CZESCI.map((p) => [p, rozmiar(p)]));
  const sw = kodServiceWorkera({ wersja, numer, rdzen, start: startowe.map((f) => "./" + JS_URL + f), czesci: CZESCI, zasoby: ZASOBY, paczki, rozmiary });
  // mały plik do sprawdzania wersji przy starcie gry (pobierany z cache: "no-store" i ?t=): numer dla gracza, wersja (= ID service
  // workera) i ile waży cała wersja (rdzeń + kod gry; aktualizacja pobiera tylko brakujące pliki — ile, liczy service worker)
  const bajty = rdzen.reduce((a, x) => a + x[1], 0) + CZESCI.reduce((a, p) => a + rozmiary[p], 0);
  // + „Co nowego” (2–3 punkty) — ekran aktualizacji pokazuje je w trakcie pobierania
  const json = JSON.stringify({ numer, wersja, bajty, mb: +(bajty / 1048576).toFixed(1), ...(coNowego && coNowego.length ? { coNowego: coNowego.slice(0, 3) } : {}) }) + "\n";
  return { wersja, html, sw, json, rdzen, czesci: CZESCI, zasoby: ZASOBY };
}
