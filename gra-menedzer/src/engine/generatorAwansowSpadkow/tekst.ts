// generatorAwansowSpadkow — tekst dla gracza: zasady opisane naturalnie, BEZ źródeł (polecenie użytkownika: w grze nie pokazujemy
// numerów uchwał, artykułów, paragrafów, URL-i ani dopisków „źródło”). Źródła zostają w danych (`PrzepisyLigi.zrodla`) dla
// testerów i raportów (scripts/przepisy-rozgrywek, scripts/zgodnosc).

const ZNACZNIK = /(VI\/\d|IX\/\d|XII\/\d|III\/45|V\/65|XI\/\d|\bart\.|§|\bust\.|\bpkt\b|uchw|zał\.|załącznik|[Rr]egulamin\b|[Ss]ystem licencyjny|Aneks|ESA|https?:)/;
/** Nawias z cytatem przepisu: „(VI/78 art. 11 III ust. 4)”, „(§ 19)”, „(zał. 7 pkt 6–7)”, „(regulamin ZPN)”. */
const NAWIAS = /\s*\((?:[^()]|\([^()]*\))*\)/g;

/** Usuwa przypisy do przepisów z tekstu widocznego w grze; zostawia treść zasady. */
export function naturalnie(t: string): string {
  let x = t.replace(NAWIAS, (m) => (ZNACZNIK.test(m) ? "" : m));
  x = x
    .replace(/\s*Regulamin:\s*/g, " ")
    .replace(/\s*[—–-]\s*(?:wg|według)\s+(?:regulaminu|uchwały)[^.;]*?(?=[.;]|$)/gi, "")
    .replace(/\s*(?:wg|według)\s+(?:PZPN\s+)?(?:VI|IX|XII|III|V|XI)\/\d+[^.;,)]*/g, "")
    .replace(/,?\s*(?:PZPN\s+)?(?:VI\/78|VI\/85|IX\/140|XII\/183|III\/45|V\/65)(?:\s*(?:art\.|§)\s*[0-9IVX.\s–,-]*(?:ust\.\s*[0-9–,\s-]*)?)?/g, "")
    .replace(/\s*(?:art\.|§)\s*\d+[0-9IVX.\s–,-]*(?:ust\.\s*[0-9–,\s-]*)?(?:pkt\s*\d+[a-z]?)?/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .replace(/([.;])\s*\1/g, "$1")
    .trim();
  return x;
}

/** Dopełniacz nazwy ligi do zdań typu „awans do …”: „Klasa A — dolnośląska (Wrocław 1)” → „klasy A — dolnośląskiej (Wrocław 1)”,
 *  „IV liga śląska” → „IV ligi śląskiej”, „Betclic 3. Liga, gr. I” → „3. Ligi, gr. I”, „PKO BP Ekstraklasa” → „Ekstraklasy”. */
export function dopLigi(nazwa: string): string {
  const przym = (w: string) => (/[kg]a$/.test(w) ? w.slice(0, -1) + "iej" : /a$/.test(w) ? w.slice(0, -1) + "ej" : w);
  let x = nazwa.replace(/^(PKO BP |Betclic )/, "");
  x = x.replace(/^Ekstraklasa/, "Ekstraklasy")
    .replace(/^(\d\.) Liga/, "$1 Ligi")
    .replace(/^([IV]+) liga/, "$1 ligi")
    .replace(/^Klasa okręgowa/, "klasy okręgowej")
    .replace(/^Klasa ([ABC])\b/, "klasy $1");
  // pierwszy przymiotnik regionu (po głowie nazwy i ew. sponsorze tytularnym, przed nawiasem; „grupa” to nie przymiotnik — Audyt 2026): „— dolnośląska”, „śląska”, „zachodniopomorska — grupa IV”
  return x.replace(/^((?:klasy okręgowej|klasy [ABC]|[IV]+ ligi)(?: —)? (?:[A-ZŁŚŻ0-9]{2,} )?)(?!grupa\b)([a-ząćęłńóśźż-]+a)\b/, (_m, a: string, b: string) => a + przym(b));
}
