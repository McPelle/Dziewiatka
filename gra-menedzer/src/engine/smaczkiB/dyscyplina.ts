// 22 — Kartki, zawieszenia i Komisja Dyscyplinarna z perspektywy zawodnika (2.0.6 B). Rozbudowa, nie kopia:
// ewidencja kartek i progi pauz — szatnia/kartki.ts (RD PZPN 2026, odstępstwa ZPN), orzeczenia organów, komunikaty
// i odwołania — generatorDyscypliny (stanDyscypliny, zlozOdwolanie). Tu: kartoteka zawodnika (ostrzeżenie „jedna żółta
// od pauzy”, pauza, orzeczenie, wezwanie do złożenia wyjaśnień przy cięższych sprawach), kara wewnętrzna drużyny do kasy
// drużyny, wniosek zawodnika o odwołanie (przez klub — ta sama funkcja co u menedżera).
import type { StanGry, Zawodnik } from "../types";
import { potracZPortfela } from "../kontrakty/portfel"; // saldo nigdy poniżej zera (wspólne potrącenie)
import { kartkiZawodnika } from "../szatnia/kartki";
import { stanDyscypliny, zlozOdwolanie } from "../generatorDyscypliny";
import { dodajImpuls } from "../szatnia/nastroj";
import { odm, zl } from "../losuj";
import { cl, dataB, dzienB, logB, pelne, txtB } from "./stan";
import { wplacDoKasy } from "./oboz";
import { tekstB } from "./rozmowy";
import type { OsobaB, SprawaDysc } from "./typy";

const CIEZKIE = /obelż|znieważ|plu|nietykal|gwałtown|niesportow|sędzi/i;
function sprawa(s: StanGry, o: OsobaB, x: Omit<SprawaDysc, "d" | "data">) { o.dysc.sprawy.unshift({ d: dzienB(s), data: txtB(dataB(s)), ...x }); if (o.dysc.sprawy.length > 30) o.dysc.sprawy.length = 30; }
/** Kara wewnętrzna (regulamin drużyny): zawodowcy — część pensji, amatorzy — stała kwota do kasy drużyny. */
export const karaWewnetrzna = (z: Zawodnik, ciezka: boolean) => (z.kontraktTyp === "amator" ? (ciezka ? 100 : 50) : Math.max(100, Math.round((z.pensja ?? 0) * (ciezka ? 0.5 : 0.2) / 10) * 10));

export function dyscyplinaDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const D = o.dysc;
  if (z.klubId === s.mojKlub && (z.kartki ?? 0) > D.zolte) {
    try {
      const k = kartkiZawodnika(s, z.id);
      if (k.zagrozony) { sprawa(s, o, { rodzaj: "ostrzezenie", tekst: k.wpisy.find((w) => w.startsWith("Jedna")) ?? "Jedna żółta od pauzy." }); logB(s, o, 22, "🟨", tekstB(s, "dysc_ostrzezenie", `dO|${z.id}|${s.sezon}|${z.kartki}`, { imie: pelne(z), zolte: `${z.kartki} żółtych` }), 2); dodajImpuls(s, z, 0, 3, 10); }
    } catch { /* zestawienie kartek niedostępne (zawodnik spoza kadry) */ }
  }
  if ((z.zawieszenie ?? 0) > D.pauza && (z.zawieszenie ?? 0) > 0) { sprawa(s, o, { rodzaj: "pauza", tekst: `Pauza: ${odm(z.zawieszenie ?? 0, "mecz", "mecze", "meczów")}.` }); logB(s, o, 22, "⛔", `${pelne(z)} pauzuje (${z.zawieszenie === 1 ? "jeden mecz" : odm(z.zawieszenie ?? 0, "mecz", "mecze", "meczów")}) — ogląda mecz z trybun.`, 2); }
  if ((z.kartki ?? 0) < D.zolte) D.zolte = 0; // nowy sezon: ewidencja wyzerowana
  D.zolte = z.kartki ?? 0; D.pauza = z.zawieszenie ?? 0;
  // orzeczenia organów dyscyplinarnych dotyczące zawodnika
  const orz = (s as { dyscyplina?: unknown }).dyscyplina ? stanDyscypliny(s).orzeczenia.filter((x) => x.osobaId === z.id && x.podmiot === "zawodnik" && !D.orzeczenia.includes(x.id)) : [];
  for (const x of orz.reverse()) {
    D.orzeczenia.unshift(x.id); if (D.orzeczenia.length > 40) D.orzeczenia.length = 40;
    D.czerwone++;
    const ciezka = CIEZKIE.test(x.tresc) || (x.wymiar ?? 0) >= 3;
    sprawa(s, o, { rodzaj: "orzeczenie", tekst: `${x.nrUchwaly}: ${x.tresc}` });
    logB(s, o, 22, "⚖️", tekstB(s, "dysc_orzeczenie", `dOrz|${z.id}|${x.id}`, { imie: pelne(z), tresc: x.tresc }), 3);
    if (ciezka) {
      sprawa(s, o, { rodzaj: "wezwanie", tekst: "Wezwanie do złożenia pisemnych wyjaśnień przed posiedzeniem organu dyscyplinarnego." });
      const kw = karaWewnetrzna(z, true);
      if (z.klubId) wplacDoKasy(s, z.klubId, kw, `kara wewnętrzna: ${pelne(z)}`);
      sprawa(s, o, { rodzaj: "karaWewn", tekst: `Kara wewnętrzna drużyny: ${zl(kw)}.`, kwota: kw });
      potracZPortfela(s, z.id, kw);
      logB(s, o, 22, "💰", tekstB(s, "dysc_karaWewn", `dK|${z.id}|${x.id}`, { kwota: kw, powod: "czerwoną kartkę i osłabienie drużyny" }), 2);
      z.morale = cl(z.morale - 3, 0, 100);
    }
  }
}
/** Zawodnik prosi klub o odwołanie od orzeczenia (kariera zawodnika). Klub składa je tą samą drogą co menedżer. */
export function wniosekOOdwolanie(s: StanGry, zid: string, orzId: string): string {
  const z = s.zawodnicy[zid]; if (z?.klubId !== s.mojKlub) return "Odwołanie składa klub zawodnika.";
  const t = zlozOdwolanie(s, orzId);
  return t;
}
/** Orzeczenia zawodnika z możliwym odwołaniem (UI). */
export function orzeczeniaZawodnika(s: StanGry, zid: string) {
  return (s as { dyscyplina?: unknown }).dyscyplina ? stanDyscypliny(s).orzeczenia.filter((x) => x.osobaId === zid && x.podmiot === "zawodnik").slice(0, 10) : [];
}
