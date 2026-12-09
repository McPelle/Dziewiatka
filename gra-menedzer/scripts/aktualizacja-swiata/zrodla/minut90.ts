// 90minut.pl — publiczne strony (http, ISO-8859-2), robots.txt: brak (404 = bez ograniczeń); odstęp 2 s, pamięć podręczna.
//  • transfery.php?id_sezon=S&runda=R[&poziom=2|3] — przyjścia/odejścia każdego klubu E/I/II ligi; kolor = pewność:
//    zielony (do klubu) / czerwony (z klubu) = pewne, czarny = „przymiarka” (plotka — nigdy nie stosowana automatycznie),
//  • skarb.php?id_klub=K&id_sezon=S — karta klubu: trener(zy) z datami objęcia, prezes, adres, stadion, pojemność, barwy,
//  • liga/1/ligaN.html — tabela ligi (skład ligi w sezonie) + tytuł z nazwą sponsora („PKO Bank Polski Ekstraklasa 2026/2027”),
//  • ligireg.php?poziom=4&id_sezon=S — grupy III ligi; ligireg.php?id_sezon=S&id_okreg=Z — ligi ZPN (drugie źródło IV ligi),
//  • ligireg.php?baraze=1&id_sezon=S — baraże.
import { pobierz } from "../rdzen/siec";
import type { FaktTransferu, FaktTrenera, RodzajRuchu } from "../rdzen/typy";
import { dopasujKlub } from "../rdzen/nazwy";

export const BAZA_90 = "http://www.90minut.pl";
const html = (s: string) => s.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const tekst = (s: string) => html(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function rodzajZCelu(cel: string, klubGry: string): RodzajRuchu {
  const c = cel.toLowerCase();
  if (c === "?" || c === "") return "bez_klubu";
  if (/brak klubu|bez klubu|wolny/.test(c)) return "wolny";
  if (/koniec kariery/.test(c)) return "koniec_kariery";
  if (/^junior|\(j\)$/.test(c)) return "junior";
  if (/kontuzj/.test(c)) return "nieznany";
  const baza = klubGry.toLowerCase().replace(/\s+(ii|iii)\b/, "");
  if (/\bii\b/.test(c) && c.replace(/\s+ii\b/, "").includes(baza.split(" ")[0])) return "rezerwy";
  return "transfer";
}

/** Lista przyjść i odejść ze strony transferów jednego szczebla. */
export async function transfery90(idSezon: number, runda: 1 | 2, poziom: 1 | 2 | 3, klubyGry: string[]): Promise<{ fakty: FaktTransferu[]; blokada?: string; nieznaneKluby: string[]; idKlubow: Record<string, number> }> {
  const url = `${BAZA_90}/transfery.php?id_sezon=${idSezon}&runda=${runda}${poziom > 1 ? `&poziom=${poziom}` : ""}`;
  const r = await pobierz(url);
  if (!r.ok) return { fakty: [], blokada: r.blokada ?? `HTTP ${r.status}`, nieznaneKluby: [], idKlubow: {} };
  const fakty: FaktTransferu[] = [], nieznane: string[] = [], idKlubow: Record<string, number> = {};
  const okno = runda === 1 ? "lato" : "zima";
  // Wiersz klubu: <a href="/skarb.php?id_klub=51…"><img … alt="Cracovia"></a> … <b>Przychodzą:</b> … <b>Odchodzą:</b> …
  const wiersze = r.tekst.split(/<tr valign="top">/).slice(1);
  for (const w of wiersze) {
    const m = w.match(/skarb\.php\?id_klub=(\d+)[^"]*"[^>]*><img[^>]*alt="([^"]+)"/);
    if (!m) continue;
    const nazwa = html(m[2]);
    const klub = dopasujKlub(nazwa, klubyGry);
    if (!klub) { nieznane.push(nazwa); continue; }
    idKlubow[klub] = +m[1];
    for (const [etykieta, typ] of [["Przychodzą:", "przyjscie"], ["Odchodzą:", "odejscie"]] as const) {
      const i = w.indexOf(`<b>${etykieta}</b>`);
      if (i < 0) continue;
      const koniec = typ === "przyjscie" ? w.indexOf("<b>Odchodzą:</b>", i) : -1;
      const seg = w.slice(i, koniec > 0 ? koniec : undefined);
      // pewne: <font color="green|red"><b><a href="/kariera.php?id=N">Imię Nazwisko</a> (P - Klub)</b></font>
      // przymiarki: <a href="/kariera.php?id=N" class="tr_black">Imię Nazwisko</a> (Klub)
      const re = /(<font color="(green|red)"><b>)?<a href="\/kariera\.php\?id=(\d+)"[^>]*class="tr_(green|red|black)"[^>]*>([^<]+)<\/a>\s*\(([^)]*(?:\([^)]*\)[^)]*)*)\)/g;
      for (const x of seg.matchAll(re)) {
        const kolor = x[4];
        const osoba = tekst(x[5]);
        const wnetrze = tekst(x[6]);
        const pm = wnetrze.match(/^([BOPN])\s*-\s*(.*)$/);
        const poz = pm?.[1];
        const inny = (pm ? pm[2] : wnetrze).trim() || "?";
        fakty.push({
          typ, klub, osoba, inny, rodzaj: rodzajZCelu(inny, klub), pewny: kolor !== "black", okno, zrodlo: "90minut", url, poz,
          dane: { idZrodla: x[3] },
        });
      }
    }
  }
  return { fakty, nieznaneKluby: nieznane, idKlubow };
}

const MIES: Record<string, string> = { stycznia: "01", lutego: "02", marca: "03", kwietnia: "04", maja: "05", czerwca: "06", lipca: "07", sierpnia: "08", września: "09", października: "10", listopada: "11", grudnia: "12" };
const data90 = (s: string) => { const m = s.match(/(\d{1,2}) (\p{L}+) (\d{4})/u); return m && MIES[m[2]] ? `${m[3]}-${MIES[m[2]]}-${m[1].padStart(2, "0")}` : undefined; };

export interface KartaKlubu90 { trenerzy: FaktTrenera[]; prezes?: string; adres?: string; pojemnosc?: number; barwy?: string; zalozenie?: string; url: string; blokada?: string }

/** Karta klubu: trenerzy sezonu z datami objęcia (ostatni = obecny), prezes, adres, pojemność, barwy, data założenia. */
export async function kartaKlubu90(idKlub: number, idSezon: number, klubGry: string): Promise<KartaKlubu90> {
  const url = `${BAZA_90}/skarb.php?id_klub=${idKlub}&id_sezon=${idSezon}`;
  const r = await pobierz(url);
  if (!r.ok) return { trenerzy: [], url, blokada: r.blokada ?? `HTTP ${r.status}` };
  const t = tekst(r.tekst.replace(/<br\s*\/?>/gi, "\n"));
  const pole = (n: string) => t.match(new RegExp(`${n}:\\s*(.*?)(?=\\s(?:Trener|Prezes|Stadion|Adres|telefon|WWW|Barwy|Data założenia|UZUPEŁNIJ|Sukcesy)\\b|$)`))?.[1]?.trim();
  const trenerzy: FaktTrenera[] = [];
  const tr = pole("Trener");
  if (tr) for (const x of tr.split(/,\s*(?=\p{Lu})/u)) {
    const m = x.match(/^(.*?)\s+([A-Z]{3}(?:\/[A-Z]{3})?)?\s*\(od ([^)]+)\)/);
    if (m && !/wakat/i.test(m[1])) trenerzy.push({ klub: klubGry, trener: m[1].trim(), kraj: m[2], od: data90(m[3]), zrodlo: "90minut", url, rola: "trener" });
  }
  const prezesy = pole("Prezes")?.split(/,\s*(?=\p{Lu}|wakat)/u) ?? [];
  const ostPrezes = prezesy[prezesy.length - 1]?.replace(/\s*\(od.*$/, "").replace(/\s+[A-Z]{3}(\/[A-Z]{3})?$/, "").trim();
  const poj = t.match(/pojemność - ([\d ]+) miejsc/)?.[1]?.replace(/\s/g, "");
  return { trenerzy, prezes: ostPrezes && !/wakat/i.test(ostPrezes) ? ostPrezes : undefined, adres: pole("Adres"), pojemnosc: poj ? +poj : undefined, barwy: pole("Barwy"), zalozenie: pole("Data założenia"), url };
}

export interface Liga90 { id: number; tytul: string; druzyny: { nazwa: string; idKlub: number }[]; url: string; blokada?: string }

/** Skład ligi (tabela) i jej tytuł (z nazwą sponsora tytularnego). */
export async function liga90(idLigi: number): Promise<Liga90> {
  const url = `${BAZA_90}/liga/1/liga${idLigi}.html`;
  const r = await pobierz(url, { ttlGodz: 48 });
  if (!r.ok) return { id: idLigi, tytul: "", druzyny: [], url, blokada: r.blokada ?? `HTTP ${r.status}` };
  const tytul = tekst(r.tekst.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
  const druzyny: Liga90["druzyny"] = [];
  const widziane = new Set<number>();
  for (const m of r.tekst.matchAll(/skarb\.php\?id_klub=(\d+)&id_sezon=\d+" class="main">([^<]+)</g)) {
    if (widziane.has(+m[1])) continue;
    widziane.add(+m[1]); druzyny.push({ nazwa: html(m[2]).trim(), idKlub: +m[1] });
  }
  return { id: idLigi, tytul, druzyny, url };
}

/** Identyfikatory lig sezonu z menu strony głównej / dowolnej strony sezonu (tytuły „Ekstraklasa 2027/2028 - …”). */
export async function ligiSezonu90(sezonPelny: string, idSezon: number): Promise<{ szczebel: string; id: number; tytul: string }[]> {
  const out: { szczebel: string; id: number; tytul: string }[] = [];
  for (const url of [`${BAZA_90}/`, `${BAZA_90}/ligireg.php?poziom=4&id_sezon=${idSezon}`]) {
    const r = await pobierz(url, { ttlGodz: 24 });
    if (!r.ok) continue;
    for (const m of r.tekst.matchAll(/href="\/liga\/1\/liga(\d+)\.html"[^>]*title="([^"]+)"/g)) {
      const tyt = html(m[2]);
      if (!tyt.includes(sezonPelny)) continue;
      const sz = /^Ekstraklasa/.test(tyt) ? "E" : /^I liga/.test(tyt) ? "1L" : /^II liga/.test(tyt) ? "2L" : /^III Liga .*grupa (\w+)/.test(tyt) ? "3L-" + tyt.match(/grupa (\w+)/)![1] : "";
      if (sz && !out.some((o) => o.id === +m[1])) out.push({ szczebel: sz, id: +m[1], tytul: tyt });
    }
    for (const m of r.tekst.matchAll(/href="\/liga\/1\/liga(\d+)\.html" class="main">(I|II|III|IV)</g))
      if (!out.some((o) => o.id === +m[1])) out.push({ szczebel: "3L-" + m[2], id: +m[1], tytul: `III liga gr. ${m[2]}` });
  }
  return out;
}

/** Ligi okręgowe jednego ZPN w sezonie (drugie źródło IV ligi i niżej): [{id, tytul}]. */
export async function ligiZpn90(idSezon: number, idOkreg: number): Promise<{ id: number; tytul: string }[]> {
  const r = await pobierz(`${BAZA_90}/ligireg.php?id_sezon=${idSezon}&id_okreg=${idOkreg}`, { ttlGodz: 48 });
  if (!r.ok) return [];
  const out: { id: number; tytul: string }[] = [];
  for (const m of r.tekst.matchAll(/href="\/liga\/1\/liga(\d+)\.html"[^>]*>([^<]+)</g)) if (!out.some((o) => o.id === +m[1])) out.push({ id: +m[1], tytul: tekst(m[2]) });
  return out;
}

/** Baraże sezonu: lista par i zwycięzców (do raportu — wyjaśnia awanse/spadki). */
export async function baraze90(idSezon: number): Promise<{ wiersze: string[]; url: string; blokada?: string }> {
  const url = `${BAZA_90}/ligireg.php?baraze=1&id_sezon=${idSezon}`;
  const r = await pobierz(url, { ttlGodz: 48 });
  if (!r.ok) return { wiersze: [], url, blokada: r.blokada };
  const t = r.tekst.replace(/<script[\s\S]*?<\/script>/g, "");
  const i = t.indexOf("class=\"main\" align=\"center\" width=\"628\"");
  const wiersze = tekst(t.slice(i > 0 ? i : 0).replace(/<tr[^>]*>/g, "\n§")).split("§").map((x) => x.trim()).filter((x) => /\d+-\d+|baraż/i.test(x) && x.length < 200);
  return { wiersze: wiersze.slice(0, 80), url };
}

/** Okręgi (ZPN) 90minut: id_okreg 1–16 → województwo (z nazwy grupy IV ligi na stronie okręgu, np. „grupa: opolska”). */
export async function okregi90(idSezon: number): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (let id = 1; id <= 16; id++) {
    const l = await ligiZpn90(idSezon, id);
    const iv = l.find((x) => /^IV liga/.test(x.tytul))?.tytul.match(/grupa:\s*([\p{L}-]+)/u)?.[1];
    if (!iv) continue;
    const woj = iv.toLowerCase().replace(/cka$/, "ckie").replace(/ska$/, "skie").replace(/zka$/, "zkie");
    out[woj] ??= id;
  }
  return out;
}

/** Szczebel ligi 90minut z tytułu („Klasa A 2026/2027, grupa: Opole I” → „A”). */
export function szczebel90(tytul: string): string | null {
  if (/^Ekstraklasa/i.test(tytul)) return "E";
  if (/^I liga/i.test(tytul)) return "1L";
  if (/^II liga/i.test(tytul)) return "2L";
  if (/^III liga/i.test(tytul)) return "3L";
  if (/^IV liga/i.test(tytul)) return "IV";
  if (/^V liga/i.test(tytul)) return "V";
  if (/okręgow/i.test(tytul)) return "OKR";
  const m = tytul.match(/^Klasa ([ABC])\b/);
  return m ? m[1] : null;
}

/** Nazwa ligi do NAZWY_OFICJALNE z tytułu 90minut (bez sezonu): „PKO Bank Polski Ekstraklasa 2027/2028” → „PKO Bank Polski Ekstraklasa”. */
export function ligaNazwa90(tytul: string, _wewn: string): string {
  const grupa = tytul.match(/,?\s*(gr\.|grupa:?)\s*([IV]+)\b/i)?.[2];
  const baza = tytul.replace(/,?\s*(gr\.|grupa:?)\s*[IV]+\b.*$/i, "").replace(/\s*\d{4}\/\d{4}.*$/, "").replace(/\s+-\s+.*$/, "").trim();
  return grupa ? `${baza}, gr. ${grupa}` : baza;
}
