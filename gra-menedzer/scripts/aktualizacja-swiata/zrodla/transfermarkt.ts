// Transfermarkt (transfermarkt.pl) — robots.txt zabrania tylko nazwanym botom, ogólnemu klientowi pozwala; ALE serwis
// stoi za AWS WAF, który okresowo odpowiada 405 + „Human Verification”. Takiej odpowiedzi NIE obchodzimy: host jest
// pomijany do końca przebiegu, a to, co zdążyło przyjść, zostaje w pamięci podręcznej (kolejny dzień dociąga resztę).
//  • /<liga>/transfers/wettbewerb/<KOD>/plus/?saison_id=R&s_w=s|w — przyjścia i odejścia wszystkich klubów ligi
//    z kwotą/rodzajem („Wypożyczenie”, „Koniec wypożyczenia” + data, „Bez odstępnego”, „-”),
//  • /<klub>/kader/verein/<ID>/saison_id/R/plus/1 — kadra z numerami (parser wspólny: scripts/dane/kadry-tm-parsuj.py).
import { execFileSync } from "child_process";
import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { pobierz } from "../rdzen/siec";
import { KORZEN_REPO, WYJ } from "../rdzen/sciezki";
import { dopasujKlub } from "../rdzen/nazwy";
import type { FaktKadry, FaktTransferu, FaktTrenera, RodzajRuchu, ZawodnikKadry } from "../rdzen/typy";

export const BAZA_TM = "https://www.transfermarkt.pl";
const html = (s: string) => s.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ");
const tekst = (s: string) => html(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** Krótkie pozycje Transfermarkt (kolumna „Poz”) → pozS gry (jak scripts/dane/kadry-tm-parsuj.py). */
const POZ_KROTKA: Record<string, string> = { BRK: "BR", ŚOB: "SO", LOB: "LO", POB: "PO", DPM: "DP", ŚPM: "SP", OPM: "OP", LPM: "LP", PPM: "PP", LNP: "LS", PNP: "PS", ŚNP: "NAP", CNP: "NAP", NAP: "NAP", OBR: "SO", POM: "SP" };

function rodzajTM(kwota: string, inny: string): RodzajRuchu {
  const k = kwota.toLowerCase(), i = inny.toLowerCase();
  if (/koniec wypożyczenia/.test(k)) return "powrot";
  if (/wypożyczenie/.test(k)) return "wypozyczenie";
  if (/bez klubu|brak klubu/.test(i)) return "wolny";
  if (/koniec kariery|zakończ/.test(i)) return "koniec_kariery";
  if (/\bii\b|u19|u21|u23|młodzież|juniorzy|rezerwy/.test(i)) return "rezerwy";
  return "transfer";
}

export interface KlubTM { nazwa: string; id: number; slug: string }

/** Sezon faktycznie pokazany przez stronę (wybrana opcja „saison_id”). TM dla sezonu jeszcze nieistniejącego
 *  po cichu pokazuje bieżący — wtedy dane NIE dotyczą żądanego sezonu i nie wolno ich użyć. */
function innySezonTM(tekst: string, rok: number): string | undefined {
  // 1) tytuł strony „… 26/27 | Transfermarkt”, 2) wybrana opcja listy sezonów
  const t = tekst.match(/<title>[^<]*?\b(\d{2})\/(\d{2})\s*\|/);
  const m = t ? [t[0], String(2000 + +t[1])] : tekst.match(/<option\s+selected="selected"\s+value="(\d{4})">/);
  return m && +m[1] !== rok ? `strona pokazuje sezon ${m[1]}/${String(+m[1] + 1).slice(2)} zamiast ${rok}/${String(rok + 1).slice(2)} — sezon jeszcze nieopublikowany` : undefined;
}

/** Przyjścia/odejścia ligi w oknie (lato: s_w=s, zima: s_w=w). */
export async function transferyTM(kodLigi: string, slugLigi: string, rokSezonu: number, okno: "lato" | "zima", klubyGry: string[]): Promise<{ fakty: FaktTransferu[]; kluby: KlubTM[]; blokada?: string; brak?: string; nieznaneKluby: string[] }> {
  const url = `${BAZA_TM}/${slugLigi}/transfers/wettbewerb/${kodLigi}/plus/?saison_id=${rokSezonu}&s_w=${okno === "lato" ? "s" : "w"}`;
  const r = await pobierz(url);
  if (!r.ok) return { fakty: [], kluby: [], blokada: r.blokada ?? `HTTP ${r.status}`, nieznaneKluby: [] };
  const inny = innySezonTM(r.tekst, rokSezonu);
  if (inny) return { fakty: [], kluby: [], nieznaneKluby: [], brak: inny };
  const fakty: FaktTransferu[] = [], kluby: KlubTM[] = [], nieznane: string[] = [];
  const boksy = r.tekst.split(/<h2 class="content-box-headline content-box-headline--inverted content-box-headline--logo"/).slice(1);
  for (const b of boksy) {
    const m = b.match(/<a title="([^"]+)" href="\/([^/]+)\/transfers\/verein\/(\d+)/);
    if (!m) continue;
    const nazwaTM = html(m[1]);
    const klub = dopasujKlub(nazwaTM, klubyGry);
    kluby.push({ nazwa: klub ?? nazwaTM, id: +m[3], slug: m[2] });
    if (!klub) { nieznane.push(nazwaTM); continue; }
    const tabele = b.split(/<div class="responsive-table">/).slice(1, 3);
    tabele.forEach((tab, idx) => {
      const naglowek = tab.match(/<th class="spieler-transfer-cell">([^<]*)<\/th>/)?.[1] ?? "";
      const typ = /Odej/i.test(naglowek) ? "odejscie" : idx === 0 ? "przyjscie" : "odejscie";
      const cialo = tab.slice(tab.indexOf("<tbody>"), tab.indexOf("</tbody>"));
      for (const w of cialo.split(/<tr>/).slice(1)) {
        const os = w.match(/<a title="([^"]+)" href="\/[^/]+\/profil\/spieler\/(\d+)"/);
        if (!os) continue;
        const wiek = Number(w.match(/alter-transfer-cell">(\d+)</)?.[1]) || undefined;
        const kraj = w.match(/nat-transfer-cell"><img[^>]*title="([^"]+)"/)?.[1];
        const pozK = w.match(/kurzpos-transfer-cell zentriert">([^<]+)</)?.[1]?.trim() ?? "";
        const wart = w.match(/mw-transfer-cell">([^<]*)</)?.[1]?.trim() ?? "";
        const inny = html(w.match(/verein-flagge-transfer-cell">[\s\S]*?<a title="([^"]+)"/)?.[1] ?? tekst(w.match(/verein-flagge-transfer-cell">([\s\S]*?)<\/td>/)?.[1] ?? "?"));
        const krajKlubu = w.match(/verein-flagge-transfer-cell">\s*<img[^>]*title="([^"]+)"/)?.[1];
        const kw = w.match(/<td class="rechts "><a href="\/jumplist\/transfers[^"]*">([\s\S]*?)<\/a><\/td>/)?.[1] ?? "";
        const kwota = tekst(kw.replace(/<br\s*\/?>/g, " | "));
        const dataKonca = kwota.match(/\|\s*(\d{1,2} \S+ \d{4})/)?.[1];
        fakty.push({
          typ, klub, osoba: html(os[1]), inny: inny || "?", rodzaj: rodzajTM(kwota, inny), pewny: true, okno, zrodlo: "transfermarkt", url,
          poz: POZ_KROTKA[pozK], dane: { wiek, kraj, wartosc: wartoscTM(wart), pozS: POZ_KROTKA[pozK], kwota: kwota.split("|")[0].trim(), dataKoncaWyp: dataKonca, idZrodla: os[2], krajKlubu },
        });
      }
    });
  }
  return { fakty, kluby, nieznaneKluby: nieznane };
}

export function wartoscTM(s: string): number | undefined {
  const m = s.replace("€", "").trim().match(/([\d,]+)\s*(mln|tys)/);
  return m ? Math.round(parseFloat(m[1].replace(",", ".")) * (m[2] === "mln" ? 1e6 : 1e3)) : undefined;
}

/** Kadra klubu z numerami — parsowana istniejącym parserem `scripts/dane/kadry-tm-parsuj.py` (bez dublowania kodu). */
export async function kadraTM(k: KlubTM, rokSezonu: number): Promise<{ kadra?: FaktKadry; blokada?: string }> {
  const url = `${BAZA_TM}/${k.slug}/kader/verein/${k.id}/saison_id/${rokSezonu}/plus/1`;
  const r = await pobierz(url);
  if (!r.ok) return { blokada: r.blokada ?? `HTTP ${r.status}` };
  const kat = join(WYJ(), "robocze", "tm_kadry", String(k.id));
  mkdirSync(kat, { recursive: true });
  writeFileSync(join(kat, `${k.id}.html`), r.tekst);
  const wyj = join(kat, "kadra.json");
  try {
    execFileSync("python3", ["-I", join(KORZEN_REPO, "scripts/dane/kadry-tm-parsuj.py"), kat, wyj], { stdio: "pipe" });
  } catch (e) { return { blokada: `parser kadr: ${(e as Error).message.slice(0, 120)}` }; }
  const surowe = (JSON.parse(readFileSync(wyj, "utf8")) as Record<string, { pelne: string; numer: number | null; pozS: string | null; ur: string | null; kraje: string[]; wzrost: number | null; noga: string | null; kontraktDo: string | null; wartosc: number | null; tm: number }[]>)[String(k.id)] ?? [];
  const zawodnicy: ZawodnikKadry[] = surowe.map((z) => ({
    pelne: z.pelne, numer: z.numer ?? undefined, pozS: z.pozS === "DN" ? "NAP" : z.pozS ?? undefined, ur: z.ur ?? undefined, kraje: z.kraje, wzrost: z.wzrost ?? undefined,
    noga: z.noga ?? undefined, kontraktDo: z.kontraktDo ?? undefined, wartosc: z.wartosc ?? undefined, idZrodla: String(z.tm),
  }));
  return { kadra: { klub: k.nazwa, zawodnicy, zrodlo: "transfermarkt", url } };
}

const ROLE_TM: [RegExp, FaktTrenera["rola"]][] = [
  [/^Trener$|^Pierwszy trener|^Trener tymczasowy/i, "trener"], [/Asystent trenera|Drugi trener/i, "asystent"], [/Trener bramkarzy/i, "trener bramkarzy"],
  [/przygotowania|motoryczn|Trener fitness/i, "trener przygotowania"], [/Analityk|Analiz/i, "analityk"], [/Kierownik drużyny/i, "kierownik"],
  [/Lekarz/i, "lekarz"], [/Fizjoterapeuta/i, "fizjoterapeuta"], [/^Prezes$/i, "prezes"],
];

/** Sztab i władze klubu (strona „Pracownicy”): trener, asystenci, trenerzy bramkarzy/przygotowania, analityk, kierownik, lekarz, fizjoterapeuta, prezes. */
export async function sztabTM(k: KlubTM): Promise<{ sztab: FaktTrenera[]; blokada?: string }> {
  const url = `${BAZA_TM}/${k.slug}/mitarbeiter/verein/${k.id}`;
  const r = await pobierz(url);
  if (!r.ok) return { sztab: [], blokada: r.blokada ?? `HTTP ${r.status}` };
  const sztab: FaktTrenera[] = [];
  for (const m of r.tekst.matchAll(/profil\/trainer\/\d+"[^>]*>([^<]+)<\/a>[\s\S]{0,600}?<td[^>]*>([^<]{2,60})<\/td>/g)) {
    const funkcja = m[2].replace(/\s+/g, " ").trim();
    const rola = ROLE_TM.find(([re]) => re.test(funkcja))?.[1];
    if (rola && !sztab.some((s) => s.trener === html(m[1]).trim() && s.rola === rola)) sztab.push({ klub: k.nazwa, trener: html(m[1]).trim(), rola, zrodlo: "transfermarkt", url });
  }
  return { sztab };
}

/** Skład ligi w sezonie (strona startowa rozgrywek: tabela klubów) — drugie źródło awansów/spadków E–II liga. */
export async function klubyLigiTM(kodLigi: string, slugLigi: string, rokSezonu: number): Promise<{ kluby: KlubTM[]; url: string; blokada?: string; brak?: string }> {
  const url = `${BAZA_TM}/${slugLigi}/startseite/wettbewerb/${kodLigi}/plus/?saison_id=${rokSezonu}`;
  const r = await pobierz(url, { ttlGodz: 48 });
  if (!r.ok) return { kluby: [], url, blokada: r.blokada ?? `HTTP ${r.status}` };
  const inny = innySezonTM(r.tekst, rokSezonu);
  if (inny) return { kluby: [], url, brak: inny };
  const kluby: KlubTM[] = [];
  const i = r.tekst.indexOf('class="items"');
  const tab = r.tekst.slice(i, r.tekst.indexOf("</table>", i));
  for (const m of tab.matchAll(/<td class="hauptlink no-border-links"><a title="([^"]+)" href="\/([^/]+)\/startseite\/verein\/(\d+)/g))
    if (!kluby.some((k) => k.id === +m[3])) kluby.push({ nazwa: html(m[1]), id: +m[3], slug: m[2] });
  return { kluby, url };
}
