// Wybór najlepszego polskiego głosu systemowego dla komentatora (łatka 1.8) — czysty moduł (tester CLI na liście głosów).
// Jakość ocenia się po nazwie, bo Web Speech nie podaje nic więcej: głosy „Natural/Neural/Online/Premium/Enhanced/ulepszona”
// (Edge, Safari z dograną wersją ulepszoną, Chrome z usługami Google) brzmią jak lektor; stare głosy SAPI (Paulina, Adam),
// podstawowa „Zosia” iOS i eSpeak — jak automat telefoniczny. Wynik decyduje o domyślnym trybie: głos tylko na życzenie,
// napisy zawsze (ustawienia.ts).

export interface GlosSystemowy { name: string; lang: string; localService?: boolean; voiceURI?: string; default?: boolean }
export type JakoscGlosu = "dobra" | "srednia" | "slaba";
export interface OcenaGlosu<G extends GlosSystemowy = GlosSystemowy> { glos: G; punkty: number; jakosc: JakoscGlosu; meski: boolean; /** K11: głos rozpoznany jako kobiecy (nazwa) */ kobiecy?: boolean }

const NATURALNY = /natural|neural|online|wavenet|premium|enhanced|ulepszon|siri|journey|studio/i;
const MESKI = /marek|krzysztof|adam|jan\b|piotr|tomasz|pawe[lł]|micha[lł]|jakub|andrzej|zbigniew|grzegorz|darek|male\b|m[eę]ski/i;
// K11: popularne polskie głosy kobiece w przeglądarkach i systemach (Zosia, Paulina, Ewa, Agnieszka, Maja, Zofia…)
const KOBIECY = /zosia|zofia|paulina|ewa\b|agnieszka|maja\b|marta|natalia|ola\b|aleksandra|katarzyna|female|kobiec|-pl-x-.*#female|pl-pl-standard-a|pl-pl-wavenet-a/i;
const KIEPSKI = /espeak|festival|mbrola|pico|flite/i;
const STARY_SAPI = /microsoft (paulina|adam)\b(?!.*(online|natural))/i;

export function ocenGlos<G extends GlosSystemowy>(g: G): OcenaGlosu<G> {
  const n = g.name ?? "";
  let p = 25;
  if (NATURALNY.test(n)) p += 40;
  else if (/google/i.test(n)) p += 12; // Google polski — czytelny, ale płaski
  else if (/pl-pl-x-|polish|polski/i.test(n) && !/microsoft/i.test(n)) p += 10; // Android (silnik Google lokalnie)
  if (STARY_SAPI.test(n)) p -= 15;
  if (KIEPSKI.test(n)) p -= 40;
  const meski = MESKI.test(n);
  if (meski) p += 8; // sprawozdawca — domyślnie męski głos (przy remisie jakości)
  if (g.localService) p += 2; // mniejsze opóźnienie startu wypowiedzi
  const jakosc: JakoscGlosu = p >= 55 ? "dobra" : p >= 33 ? "srednia" : "slaba";
  return { glos: g, punkty: p, jakosc, meski, kobiecy: !meski && KOBIECY.test(n) };
}

/** Polskie głosy z listy, od najlepszego. */
export function rankingGlosow<G extends GlosSystemowy>(lista: readonly G[]): OcenaGlosu<G>[] {
  return lista.filter((g) => (g.lang ?? "").toLowerCase().replace("_", "-").startsWith("pl")).map(ocenGlos).sort((a, b) => b.punkty - a.punkty);
}
/** Najlepszy polski głos z listy (null: brak polskiego — tylko napisy). */
export function wybierzGlos<G extends GlosSystemowy>(lista: readonly G[]): OcenaGlosu<G> | null {
  return rankingGlosow(lista)[0] ?? null;
}
/**
 * Głosy duetu (K1, etap A): sprawozdawca dostaje najlepszy polski głos; ekspert — drugi, o ile jest tej samej jakości
 * (np. dwa głosy „Natural” w Edge), inaczej ten sam głos. Dwie osoby i tak brzmią inaczej: każda ma własny profil mowy
 * (tempo i wysokość z DNA, `parametryWypowiedzi`), więc nawet na telefonie z jednym polskim głosem duet jest rozróżnialny.
 */
export function glosyDuetu<G extends GlosSystemowy>(lista: readonly G[]): [OcenaGlosu<G>, OcenaGlosu<G>] | null {
  const r = rankingGlosow(lista);
  if (!r.length) return null;
  const drugi = r.find((o, i) => i > 0 && o.jakosc === r[0].jakosc && o.glos.name !== r[0].glos.name);
  return [r[0], drugi ?? r[0]];
}

/**
 * K11 (etap A): głos dla konkretnej osoby duetu — najlepszy polski głos urządzenia o płci zgodnej z osobą (komentatorka →
 * głos kobiecy, komentator → męski), o ile jest tej samej jakości co najlepszy; `nr` 1 (druga osoba duetu tej samej płci) —
 * kolejny taki głos, jeśli jest. Gdy urządzenie ma jeden polski głos — ten sam głos, a osoby różni profil mowy (tempo, ton).
 */
export function glosDlaOsoby<G extends GlosSystemowy>(lista: readonly G[], o: { plec?: "M" | "K"; nr?: 0 | 1 }): OcenaGlosu<G> | null {
  const r = rankingGlosow(lista); if (!r.length) return null;
  const najlepsza = r[0].jakosc, rowne = r.filter((x) => x.jakosc === najlepsza);
  const zgodne = rowne.filter((x) => (o.plec === "K" ? x.kobiecy : x.meski));
  const pula = zgodne.length ? zgodne : rowne;
  return pula[o.nr === 1 && pula.length > 1 ? 1 : 0];
}
/** K11: kategorie mówione spokojniej (studio, przepisy, kontekst, analiza) — wolniej i niżej niż relacja akcji. */
export const SPOKOJNE = /^(sStudio|ePrzepis|eDrugaZolta|eVar|k[A-Z]|eTyp|eBohater|eKluczowy|ePrzerwa|eKoniec|eAnaliza|p[A-Z])/;

/** Parametry wypowiedzi: tempo i wysokość z emocji (gol szybciej i wyżej), męski ton dla głosu damskiego tylko lekko niżej.
 *  `mowa` — profil mówiącego z duetu (tempo i ton z DNA osoby; ekspert wolniej i niżej niż sprawozdawca). */
export function parametryWypowiedzi(o: OcenaGlosu | null, emocja: number, tempoUzytkownika = 1, mowa: { tempo: number; ton: number } = { tempo: 1, ton: 1 }, kat?: string): { rate: number; pitch: number } {
  const e = Math.max(0, Math.min(1, emocja)), spok = !!kat && SPOKOJNE.test(kat);
  const rate = (1.04 + e * 0.16) * tempoUzytkownika * mowa.tempo * (spok ? 0.93 : 1); // sprawozdawca mówi żwawo; gol ~1,2×; analiza wolniej
  const pitch = (o?.meski === false && !o?.kobiecy ? 0.94 : 1) * (0.98 + e * 0.12) * mowa.ton * (spok ? 0.97 : 1);
  return { rate: Math.max(0.7, Math.min(1.6, rate)), pitch: Math.max(0.6, Math.min(1.5, pitch)) };
}
