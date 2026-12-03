// Audyt kompletności województw (tylko odczyt danych gry).
// npx tsx scripts/audyt-wojewodztw/macierz.ts [katalog_wyjścia] [etykieta]
// Dla każdego województwa i każdej ligi/grupy (IV liga → klasa C) liczy pokrycie: kluby vs źródło, oficjalna nazwa ligi,
// herb oryginalny (plik w assets/herby) vs generowany, rok założenia, stadion, pojemność, barwy (prawdziwe / z herbu /
// generowane), stroje zawodników i bramkarzy, rezerwy, położenie (współrzędne, kształt i otoczenie OSM), kibice
// (grupy, fankluby, flagi, zgody/kosy, przyśpiewki, derby) oraz dane województwa (puchar ZPN, regulaminy, podokręgi
// na mapie, nagrody ZPN, sędziowie, media, kalendarz). Wynik: macierz-<etykieta>.json + .html + braki-<etykieta>.txt.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki } from "../../src/engine/regiony";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { BARWY_KLUBOW } from "../../src/data/barwy";
import { ZALOZENIE_KLUBOW } from "../../src/data/zalozenie";
import { POJEMNOSC_KLUBOW } from "../../src/data/pojemnosci";
import { STROJE_KLUBOW, BARWY_Z_HERBU } from "../../src/data/stroje";
import { STROJE_BRAMKARZY } from "../../src/data/strojeBramkarzy";
import { PRZYDOMKI } from "../../src/data/przydomki";
import { GRUPY_KIBICOW } from "../../src/data/grupyKibicow";
import { RELACJE_KIBICOW } from "../../src/data/relacjeKibicow";
import { PRZYSPIEWKI } from "../../src/data/przyspiewki";
import { DERBY, PRZYJAZNIE } from "../../src/data/derby";
import { KSZTALTY_OSM, OBIEKTY_OSM } from "../../src/data/stadionyOsm";
import { OTOCZENIE_OSM } from "../../src/data/otoczenieOsm";
import { wspolrzedneMiasta } from "../../src/data/miasta";
import { NAZWY_OFICJALNE } from "../../src/data/nazwyLigOficjalne";
import { ZPN, type DaneZpn } from "../../src/engine/zpn";
import { MEDIA_REGIONU } from "../../src/engine/region";
import { PP_ZPN } from "../../src/engine/ppZpn";
import { typLigi } from "../../src/engine/regulyZpn";
import { NAGRODY_ZPN } from "../../src/data/nagrodyZpn";
import { SPRAWDZONE } from "./sprawdzone";
import { REGULY_GEN, KAL_GEN, ZMIANY_GEN, ZMIANY_PUCHAR_GEN, GWARA_GEN, BRANZE_GEN } from "../../src/data/wojewodztwaGen";
import { KS_PZPN } from "../../src/data/sedziowieKs";

const KORZEN = join(__dirname, "../..");
const WYJ = process.argv[2] ?? join(KORZEN, "scripts/audyt-wojewodztw/wynik");
const ETYKIETA = process.argv[3] ?? "teraz";
mkdirSync(WYJ, { recursive: true });
const proc = (a: number, b: number) => b ? Math.round((100 * a) / b) : 0;
const czytaj = (p: string) => readFileSync(join(KORZEN, p), "utf8");

// ——— Herby: klucz → plik (herby.ts, herbyGen.ts i herbyOryginaly.ts parsowane tekstowo — require() PNG nie działa w Node) ———
// herbyOryginaly.ts: herby `or-*` z publicznych źródeł (scripts/oryginaly) — w grze dołączane do HERBY (Object.assign w herby.ts).
const PLIK_HERBU: Record<string, string> = {};
for (const f of ["src/data/herby.ts", "src/data/herbyGen.ts", "src/data/herbyOryginaly.ts"])
  for (const m of czytaj(f).matchAll(/"([^"]+)":\s*require\("([^"]+)"\)/g)) PLIK_HERBU[m[1]] = join(KORZEN, "src/data", m[2]);
const herbIstnieje = (klucz?: string) => !!klucz && !!PLIK_HERBU[klucz] && existsSync(PLIK_HERBU[klucz]);
const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/; // jak ui/Herb.tsx
const pierwsza = (n: string) => REZERWA.test(n) ? n.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim() : null;
/** Jak kluczHerbu() z ui/Herb.tsx: rezerwy → herb 1. drużyny, pole `herb`, mapa po nazwie. */
function herbKlubu(nazwa: string, herb?: string): "oryginalny" | "generowany" {
  const p = pierwsza(nazwa);
  if (p && herbIstnieje(HERB_PO_NAZWIE[p])) return "oryginalny";
  if (herbIstnieje(herb)) return "oryginalny";
  return herbIstnieje(HERB_PO_NAZWIE[nazwa]) ? "oryginalny" : "generowany";
}
/** Wyszukiwanie w słowniku po nazwie, a dla rezerw po nazwie pierwszej drużyny (tak robi gra dla barw, herbu, strojów). */
const pobierz = <T,>(slow: Record<string, T>, n: string): T | undefined => slow[n] ?? (pierwsza(n) ? slow[pierwsza(n)!] : undefined);
const bezRez = (n: string) => n.replace(/\s+(II|III|IV|2)\b/g, "").replace(/\s+/g, " ").trim(); // jak barwyKlubu()

// ——— Liczba drużyn wg źródła: komentarz „(16) — URL” nad `export const X: KlubDane[]` w plikach województw ———
const ZRODLO_LIGI: Record<string, number> = {}; // nazwa ligi → liczba drużyn wg komentarza
const PLIKI_WOJ = ["malopolska", "pomorskie", "zachodniopomorskie", "kujawsko-pomorskie", "warminsko-mazurskie", "podlaskie", "lubuskie", "opolskie", "dolnoslaskie", "slaskie", "swietokrzyskie", "podkarpackie", "mazowieckie", "lodzkie", "iii-liga-gr1", "iii-liga-gr3"];
for (const p of PLIKI_WOJ) {
  const f = join(KORZEN, "src/data", p + ".ts");
  if (!existsSync(f)) continue;
  const t = readFileSync(f, "utf8");
  const ile: Record<string, number> = {};
  const linie = t.split("\n");
  linie.forEach((l, i) => {
    const m = l.match(/^export const (\w+)(?::\s*KlubDane\[\])?\s*=\s*\[/);
    if (!m) return;
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      const c = linie[j].match(/^\s*\/\/.*?\((\d+)\)/);
      if (c) { ile[m[1]] = +c[1]; break; }
      if (!linie[j].trim().startsWith("//")) break;
    }
  });
  for (const m of t.matchAll(/nazwa:\s*"([^"]+)",\s*kluby:\s*(\w+)/g)) if (ile[m[2]] != null) ZRODLO_LIGI[m[1]] = ile[m[2]];
}

// ——— Kibice: indeksy ———
const relacje = (n: string, typ: string[]) => RELACJE_KIBICOW.filter((r) => typ.includes(r.typ) && (r.a === n || r.b === n)).length;
// Wzmianki w listach zgód/kos INNYCH klubów (grupyKibicow) — relacja jest wtedy znana grze z drugiej strony.
const WZMIANKI = new Set<string>();
for (const g of Object.values(GRUPY_KIBICOW)) for (const x of [...(g.zgody ?? []), ...(g.kosy ?? [])]) WZMIANKI.add(x.replace(/\s*\(.*?\)\s*$/, "").trim());
const derbyKlubu = (n: string) => DERBY.filter((d) => d.a === n || d.b === n).length + PRZYJAZNIE.filter((d) => d.a === n || d.b === n).length;

// ——— Zbiór lig (unikalne nazwy) ———
const SZCZEBEL = ["Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "V liga/okręgowa", "Klasa A/okręgowa", "Klasa B/A", "Klasa C/B"];
interface Liga { nazwa: string; woj: string; poziom: number; kluby: { nazwa: string; miasto: string; herb?: string; stadion?: string; adres?: string }[] }
const ligi = new Map<string, Liga>();
for (const sc of SCIEZKI) {
  const woj = wojSciezki(sc.nazwa);
  if (!woj) continue;
  sc.ligi.forEach((l, i) => {
    if (i < 3 || ligi.has(l.nazwa)) return; // Ekstraklasa–II liga: centralne, poza audytem województw
    ligi.set(l.nazwa, { nazwa: l.nazwa, woj: i === 3 ? "III liga (centralna)" : woj, poziom: i + 1, kluby: l.kluby ?? [] });
  });
}

// ——— Metryki klubu ———
type Pole = "herbOryg" | "zalozenie" | "stadion" | "adres" | "pojemnosc" | "barwyReal" | "barwyHerb" | "stroje" | "strojeBR" | "przydomek" | "wspolrzedne" | "ksztaltOsm" | "otoczenieOsm" | "grupy" | "fanklub" | "flagi" | "zgody" | "kosy" | "przyspiewki" | "derby" | "relacjeWsz";
const POLA: [Pole, string][] = [
  ["herbOryg", "herb oryginalny"], ["zalozenie", "rok założenia"], ["stadion", "stadion"], ["adres", "adres"], ["pojemnosc", "pojemność"],
  ["barwyReal", "barwy prawdziwe"], ["barwyHerb", "barwy z herbu"], ["stroje", "stroje (komplety)"], ["strojeBR", "stroje bramkarza"],
  ["przydomek", "przydomek"], ["wspolrzedne", "współrzędne"], ["ksztaltOsm", "obiekt OSM"], ["otoczenieOsm", "otoczenie OSM"],
  ["grupy", "grupy kibiców"], ["fanklub", "fankluby"], ["flagi", "flagi"], ["zgody", "zgody/układy"], ["kosy", "kosy"], ["przyspiewki", "przyśpiewki"], ["derby", "derby/przyjaźnie"], ["relacjeWsz", "relacje kibiców (dowolne źródło)"],
];
const STADION_OGOLNY = /^(Stadion( Miejski| Gminny| MOSiR| OSiR)?|Boisko( Gminne| Sportowe| Szkolne| przy Szkole Podstawowej)?)$/i;
function metryki(k: Liga["kluby"][number], woj: string): Record<Pole, boolean> & { stadionOgolny: boolean; rezerwa: boolean } {
  const n = k.nazwa, b = bezRez(n);
  const g = pobierz(GRUPY_KIBICOW, n);
  return {
    herbOryg: herbKlubu(n, k.herb) === "oryginalny",
    zalozenie: ZALOZENIE_KLUBOW[n] != null || ZALOZENIE_KLUBOW[pierwsza(n) ?? ""] != null,
    stadion: !!k.stadion,
    stadionOgolny: !!k.stadion && STADION_OGOLNY.test(k.stadion.trim()),
    adres: !!k.adres,
    pojemnosc: POJEMNOSC_KLUBOW[n] != null,
    barwyReal: !!(BARWY_KLUBOW[n] ?? BARWY_KLUBOW[b]),
    barwyHerb: !(BARWY_KLUBOW[n] ?? BARWY_KLUBOW[b]) && !!(BARWY_Z_HERBU[n] ?? BARWY_Z_HERBU[b]),
    stroje: !!pobierz(STROJE_KLUBOW, n),
    strojeBR: !!pobierz(STROJE_BRAMKARZY, n),
    przydomek: !!pobierz(PRZYDOMKI, n),
    wspolrzedne: !!wspolrzedneMiasta(k.miasto, woj),
    ksztaltOsm: !!(KSZTALTY_OSM[n] || OBIEKTY_OSM[n]),
    otoczenieOsm: !!OTOCZENIE_OSM[n],
    grupy: !!g && !!(g.ultras?.length || g.chuligani?.length || g.trybuna?.length),
    fanklub: !!g?.fanklub?.length,
    flagi: !!g?.flagi?.length,
    zgody: relacje(n, ["zgoda", "uklad"]) > 0 || !!g?.zgody?.length,
    kosy: relacje(n, ["kosa"]) > 0 || !!g?.kosy?.length,
    przyspiewki: !!pobierz(PRZYSPIEWKI, n),
    derby: derbyKlubu(n) > 0,
    relacjeWsz: relacje(n, ["zgoda", "uklad", "kosa"]) > 0 || !!g?.zgody?.length || !!g?.kosy?.length || WZMIANKI.has(n) || PRZYJAZNIE.some((d) => d.a === n || d.b === n),
    rezerwa: !!pierwsza(n),
  };
}

// ——— Wiersze lig ———
interface WierszLigi { woj: string; liga: string; oficjalna: string | null; poziom: number; kluby: number; zrodlo: number | null; rezerwy: number; stadionOgolny: number; pokrycie: Record<Pole, number>; brakiKlubow: Record<Pole, string[]> }
const wiersze: WierszLigi[] = [];
const klubyWoj = new Map<string, Map<string, { klub: Liga["kluby"][number]; m: ReturnType<typeof metryki>; poziom: number; liga: string }>>();
for (const l of ligi.values()) {
  const pokrycie = Object.fromEntries(POLA.map(([p]) => [p, 0])) as Record<Pole, number>;
  const brakiKlubow = Object.fromEntries(POLA.map(([p]) => [p, [] as string[]])) as Record<Pole, string[]>;
  let rezerwy = 0, ogolny = 0;
  const wojKlubu = l.woj.startsWith("III") ? undefined : l.woj;
  for (const k of l.kluby) {
    const m = metryki(k, wojKlubu ?? "");
    for (const [p] of POLA) { if (m[p]) pokrycie[p]++; else brakiKlubow[p].push(k.nazwa); }
    if (m.rezerwa) rezerwy++;
    if (m.stadionOgolny) ogolny++;
    if (!klubyWoj.has(l.woj)) klubyWoj.set(l.woj, new Map());
    const mapa = klubyWoj.get(l.woj)!;
    if (!mapa.has(k.nazwa)) mapa.set(k.nazwa, { klub: k, m, poziom: l.poziom, liga: l.nazwa });
  }
  const of = NAZWY_OFICJALNE[l.nazwa];
  wiersze.push({ woj: l.woj, liga: l.nazwa, oficjalna: of && of !== l.nazwa ? of : null, poziom: l.poziom, kluby: l.kluby.length, zrodlo: ZRODLO_LIGI[l.nazwa] ?? null, rezerwy, stadionOgolny: ogolny, pokrycie, brakiKlubow });
}
wiersze.sort((a, b) => a.woj.localeCompare(b.woj, "pl") || a.poziom - b.poziom || a.liga.localeCompare(b.liga, "pl"));

// ——— Dane województwa (ZPN) ———
const PODOKREGI_MAPY: Record<string, { n: string }[]> = (() => {
  const m = czytaj("src/ui/zasoby/mapaPolski.ts").match(/export const PODOKREGI: [^=]*= (\{.*\});/);
  return m ? JSON.parse(m[1]) : {};
})();
const REGULY_KLUCZE = new Set<string>([...czytaj("src/engine/regulyZpn.ts").matchAll(/"([A-Z]+:[A-Z]+>[A-Z]+)"\s*:/g)].map((m) => m[1]).concat(Object.keys(REGULY_GEN)));
// Tylko kalendarze regionalne (wpisy przed domyślnymi kalendarzami szczebli — od „ekstraklasa” w dół); domyślne „iv liga”,
// „klasa a”… pasowały wcześniej do każdej ligi i zawyżały wynik.
const KAL_RE = [...(czytaj("src/engine/kalendarz.ts").split(/\{ re: \/ekstraklasa\//)[0]).matchAll(/re:\s*\/(.+?)\/([a-z]*),\s*k:/g)].map((m) => new RegExp(m[1], m[2])).concat(KAL_GEN.map((k) => k.re));
const SEDZ_TXT = czytaj("src/data/sedziowie.ts");
const realniSedziowieWoj = (zpn: DaneZpn) => {
  // Sędziowie szczebla centralnego z listy KS PZPN przypisani do tego ZPN (w grze prowadzą mecze Ekstraklasy–II ligi).
  const wszyscy = Object.values(KS_PZPN).flatMap((r) => Object.values(r).flat());
  const zn = new Set(wszyscy.filter((x) => x.zpn === zpn.mian).map((x) => x.imie + " " + x.nazwisko));
  return zn.size;
};
interface WierszWoj { woj: string; kod: string; ligi: number; kluby: number; zrodlo: number; okregi: number; podokregiMapa: number; reguly: string[]; pp: string | null; ppZrodlo: string | null; nagrodyStatus: string | null; nagrodyLigi: number; pucharWoj: boolean; pucharyPodokregow: number; plebiscyty: number; media: string | null; kalendarz: string; sedziowieKsZpn: number; sedziowieRegionu: string; nazwyOficjalne: string; pokrycie: Record<Pole, number>; rezerwy: number; stadionOgolny: number }
const wojWiersze: WierszWoj[] = [];
for (const [woj, mapa] of klubyWoj) {
  if (woj.startsWith("III")) continue;
  const zpn = Object.values(ZPN).find((z) => z.woj === woj);
  const kod = zpn?.kod ?? "?";
  const nag = Object.values(NAGRODY_ZPN).find((x) => x.kod === kod || x.woj === woj);
  const pp = PP_ZPN[kod] as { zrodlo?: string } | undefined;
  const lw = wiersze.filter((w) => w.woj === woj);
  const pokrycie = Object.fromEntries(POLA.map(([p]) => [p, 0])) as Record<Pole, number>;
  let rez = 0, ogolny = 0;
  for (const { m } of mapa.values()) { for (const [p] of POLA) if (m[p]) pokrycie[p]++; if (m.rezerwa) rez++; if (m.stadionOgolny) ogolny++; }
  const kalendarz = `${lw.filter((w) => KAL_RE.some((r) => r.test(w.liga))).length}/${lw.length}`;
  wojWiersze.push({
    woj, kod, ligi: lw.length, kluby: mapa.size, zrodlo: lw.reduce((s, w) => s + (w.zrodlo ?? w.kluby), 0),
    okregi: zpn?.okregi.length ?? 0, podokregiMapa: PODOKREGI_MAPY[woj]?.length ?? 0,
    reguly: ["IV>V", "IV>OKR", "V>OKR", "OKR>A", "A>B", "B>C"].filter((g) => REGULY_KLUCZE.has(`${kod}:${g}`)),
    pp: pp ? "tak" : null, ppZrodlo: pp?.zrodlo ?? null,
    nagrodyStatus: nag?.status ?? null, nagrodyLigi: nag?.ligi.length ?? 0, pucharWoj: !!nag?.pucharWoj, pucharyPodokregow: nag?.podokregi?.length ?? 0, plebiscyty: nag?.plebiscyty?.length ?? 0,
    media: MEDIA_REGIONU[kod] ? Object.values(MEDIA_REGIONU[kod]).join(" / ") : null,
    kalendarz,
    sedziowieKsZpn: zpn ? realniSedziowieWoj(zpn) : 0,
    sedziowieRegionu: /GENEROWANI/.test(SEDZ_TXT) ? `generowani (kolegia: ${zpn?.okregi.join(", ") ?? "-"})` : "?",
    nazwyOficjalne: `${lw.filter((w) => w.oficjalna).length}/${lw.length}`,
    pokrycie, rezerwy: rez, stadionOgolny: ogolny,
  });
}
wojWiersze.sort((a, b) => a.woj.localeCompare(b.woj, "pl"));

// ——— Zawodnicy/trenerzy/juniorzy (realność wg szczebla — z kodu) ———
const TREN_TXT = czytaj("src/data/trenerzy.ts");
const realia = {
  trenerzy: /REALNI, AKTUALNI trenerzy tylko od Ekstraklasy do II ligi/.test(TREN_TXT) ? "realni tylko poziom 1–3; III liga–klasa C generowani (wszystkie województwa)" : "?",
  zawodnicy: "realne składy tylko poziom 1–3 (scripts/test-realne-sklady.ts); niższe ligi generowane z DNA",
  juniorzy: "generowani dla każdego klubu (engine/juniorzy.ts, ligaJuniorow.ts) — bez realnych lig juniorskich ZPN",
  sedziowie: "IV liga → klasa B: generowani, przydzieleni do kolegiów/okręgów ZPN; realni tylko szczebel centralny (sedziowieKs.ts)",
};

// ——— Lista braków (największe najpierw) ———
const WAGA: Partial<Record<Pole, number>> = { herbOryg: 3, zalozenie: 2, stadion: 2, pojemnosc: 2, barwyReal: 2, stroje: 1, strojeBR: 0.5, wspolrzedne: 3, otoczenieOsm: 1, adres: 1 };
const braki: { woj: string; liga: string; pole: string; brak: number; z: number; waga: number }[] = [];
for (const w of wiersze) for (const [p, opis] of POLA) {
  const brak = w.kluby - w.pokrycie[p];
  if (brak > 0 && WAGA[p]) braki.push({ woj: w.woj, liga: w.liga, pole: opis, brak, z: w.kluby, waga: brak * WAGA[p]! });
}
braki.sort((a, b) => b.waga - a.waga);
const brakiWoj: { woj: string; pole: string; brak: number; z: number }[] = [];
for (const w of wojWiersze) for (const [p, opis] of POLA) if (WAGA[p]) brakiWoj.push({ woj: w.woj, pole: opis, brak: w.kluby - w.pokrycie[p], z: w.kluby });
brakiWoj.sort((a, b) => b.brak - a.brak);

// ——— Stadiony (priorytet): prawdziwa nazwa stadionu i pojemność ze źródła, per województwo i liga ———
// „Ze źródła” = stadion wpisany w danych (plik województwa / regionalne-adresy / krajowe-adresy); brak = gra generuje
// nazwę. „Nazwa własna” = bez nazw ogólnych („Stadion Miejski”, „Boisko Gminne”). Pojemność = POJEMNOSC_KLUBOW
// (wszystkie sekcje słownika mają źródło: stadiony.net / Wikipedia / 90minut / regiowyniki / OSM); brak = szacowana.
const stadionyLig = wiersze.map((w) => ({ woj: w.woj, liga: w.liga, poziom: w.poziom, kluby: w.kluby, stadion: w.pokrycie.stadion, nazwaWlasna: w.pokrycie.stadion - w.stadionOgolny, pojemnosc: w.pokrycie.pojemnosc,
  oba: w.kluby - new Set([...w.brakiKlubow.stadion, ...w.brakiKlubow.pojemnosc]).size, brakStadionu: w.brakiKlubow.stadion, brakPojemnosci: w.brakiKlubow.pojemnosc }));
const stadionyWoj = wojWiersze.map((w) => { const l = stadionyLig.filter((x) => x.woj === w.woj); const m = klubyWoj.get(w.woj)!;
  let oba = 0; for (const { m: mm } of m.values()) if (mm.stadion && mm.pojemnosc) oba++;
  return { woj: w.woj, kluby: w.kluby, stadion: w.pokrycie.stadion, nazwaWlasna: w.pokrycie.stadion - w.stadionOgolny, pojemnosc: w.pokrycie.pojemnosc, oba, ligi: l.length }; });

// ——— PARYTET MECHANIZMÓW (16 województw): czy każde województwo ma to samo ———
const WOJ16 = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"];
const ZM_TXT = czytaj("src/engine/zmiany.ts"), REAL_TXT = czytaj("src/engine/realia.ts"), REG_TXT = czytaj("src/engine/region.ts");
const blokTxt = (t: string, od: string) => { const i = t.indexOf(od); return i < 0 ? "" : t.slice(i, t.indexOf("\n};", i)); };
const maKlucz = (blok: string, kod: string) => new RegExp(`\\n\\s+${kod}: `).test(blok);
const TAB_ZM = blokTxt(ZM_TXT, "const TAB"), TAB_PZM = blokTxt(ZM_TXT, "const PUCHAR_ZPN"), TAB_GW = blokTxt(REAL_TXT, "const GWARA"), TAB_BR = blokTxt(REG_TXT, "BRANZE_REGIONU");
type Mech = Record<string, string | number | boolean | null>;
const parytet: { woj: string; kod: string; wGrze: boolean; m: Mech }[] = [];
for (const woj of WOJ16) {
  const zpn = Object.values(ZPN).find((z) => z.woj === woj) as (DaneZpn & { rundyWojewodzkie?: string[]; barazDwumecz?: boolean }) | undefined;
  const kod = zpn?.kod ?? "";
  const ww = wojWiersze.find((x) => x.woj === woj);
  const sw = stadionyWoj.find((x) => x.woj === woj);
  const nag = Object.values(NAGRODY_ZPN).find((x) => x.woj === woj);
  const pp = (kod && PP_ZPN[kod]) as (Record<string, unknown> & { rundyII?: string[]; etapI?: string; zrodlo?: string }) | undefined;
  const lw = wiersze.filter((w) => w.woj === woj);
  const typy = new Set(lw.map((w) => typLigi(w.liga) ?? "?")); // jak silnik (engine/regulyZpn.ts)
  const kolej = ["IV", "V", "OKR", "A", "B", "C"].filter((t) => typy.has(t));
  const granice = kolej.slice(0, -1).map((g, i) => `${g}>${kolej[i + 1]}`);
  const reg = granice.filter((g) => REGULY_KLUCZE.has(`${kod}:${g}`));
  const kl = ww ? klubyWoj.get(woj)! : null;
  const ileKib = kl ? [...kl.values()].filter((x) => x.m.relacjeWsz).length : 0;
  const ileGr = kl ? [...kl.values()].filter((x) => x.m.grupy).length : 0;
  parytet.push({ woj, kod, wGrze: !!ww, m: {
    "ścieżki/ligi w grze": ww ? `${ww.ligi} lig, ${ww.kluby} klubów` : null,
    "PP ZPN: regulamin": pp ? `etap I: ${pp.etapI ?? "?"}; etap II: ${(pp.rundyII ?? zpn?.rundyWojewodzkie ?? []).join(" → ") || "?"}` : null,
    "PP ZPN: źródło": pp?.zrodlo ?? null,
    "PP ZPN: dogrywka": zpn?.dogrywkaPuchar ?? null,
    "PP ZPN: zmiany": kod && (maKlucz(TAB_PZM, kod) || kod in ZMIANY_PUCHAR_GEN) ? "tak" : null,
    "puchar woj. (trofeum/nagroda)": nag?.pucharWoj ? nag.pucharWoj.nazwa : null,
    "puchary podokręgów": nag?.podokregi?.length || null,
    "superpuchar ZPN": nag?.superpuchar ? nag.superpuchar.nazwa : null,
    "nagrody lig ZPN": nag ? `${nag.status}, ${nag.ligi.length} lig` : null,
    "plebiscyty": nag?.plebiscyty?.length || null,
    "reguły awans/spadek": granice.length ? `${reg.length}/${granice.length}${reg.length < granice.length ? " (brak: " + granice.filter((g) => !reg.includes(g)).join(", ") + ")" : ""}` : null,
    "baraże": reg.length ? czytaj("src/engine/regulyZpn.ts").split("\n").filter((l) => new RegExp(`"${kod}:`).test(l) && /B\(|baraz/.test(l)).length + Object.entries(REGULY_GEN).filter(([k, v]) => k.startsWith(kod + ":") && v.domyslna.baraz).length : null,
    "spadki zależne od wyższych lig": ww ? "tak (mechanizm wspólny: sezon.ts — spadek = max(spadekMin, wymiana) + kaskada spadków PZPN)" : null,
    "młodzieżowcy": zpn ? Object.entries(zpn.mlodziezowcy).map(([k, v]) => `${k}:${v}`).join(" ") : null,
    "limit spoza UE": zpn ? Object.entries(zpn.spozaUE).map(([k, v]) => `${k}:${v}`).join(" ") : null,
    "zmiany w lidze (regulamin)": kod && (maKlucz(TAB_ZM, kod) || kod in ZMIANY_GEN) ? "tak" : null,
    "licencje trenerskie/klubowe": "wspólne (PZPN: licencje.ts, licencjaKlubu.ts)",
    "kalendarz szczebli": ww ? ww.kalendarz : null,
    "media regionalne": kod && MEDIA_REGIONU[kod] ? Object.values(MEDIA_REGIONU[kod]).join(" / ") : null,
    "branże sponsorów": kod && (maKlucz(TAB_BR, kod) || kod in BRANZE_GEN) ? "tak" : null,
    "gwara kibiców": kod && (maKlucz(TAB_GW, kod) || kod in GWARA_GEN) ? "tak" : null,
    "nazwy oficjalne lig": ww ? ww.nazwyOficjalne : null,
    "podokręgi/kolegia ZPN": zpn?.okregi.length || null,
    "podokręgi na mapie": ww ? (PODOKREGI_MAPY[woj]?.length ?? 0) : null,
    "sędziowie IV–B": ww ? "generowani (wspólny mechanizm, kolegia ZPN)" : null,
    "sędziowie centralni z ZPN (KS PZPN)": zpn ? realniSedziowieWoj(zpn) : null,
    "kibice: kluby z relacjami": kl ? `${proc(ileKib, kl.size)}%` : null,
    "kibice: kluby z grupami": kl ? `${proc(ileGr, kl.size)}%` : null,
    "herby oryginalne": ww ? `${proc(ww.pokrycie.herbOryg, ww.kluby)}%` : null,
    "stadion ze źródła": sw ? `${proc(sw.stadion, sw.kluby)}%` : null,
    "stadion z nazwą własną": sw ? `${proc(sw.nazwaWlasna, sw.kluby)}%` : null,
    "pojemność ze źródła": sw ? `${proc(sw.pojemnosc, sw.kluby)}%` : null,
    "rok założenia": ww ? `${proc(ww.pokrycie.zalozenie, ww.kluby)}%` : null,
    "barwy prawdziwe": ww ? `${proc(ww.pokrycie.barwyReal, ww.kluby)}%` : null,
  } });
}
// Różnice: mechanizm obecny w większości województw w grze, a brakujący w danym.
const wGrze = parytet.filter((p) => p.wGrze);
const roznice: string[] = [], sprawdzoneLista: string[] = [];
for (const klucz of Object.keys(parytet[0].m)) {
  const brakWsz = wGrze.filter((p) => p.m[klucz] == null || p.m[klucz] === 0 || /^0\//.test(String(p.m[klucz])) || /\(brak:/.test(String(p.m[klucz])));
  // sprawdzone braki (sprawdzone.ts): regulamin wyklucza mechanizm albo publiczne źródła go nie potwierdzają — osobna lista
  const spr = brakWsz.filter((p) => SPRAWDZONE[klucz]?.[p.woj]);
  for (const p of spr) { const x = SPRAWDZONE[klucz][p.woj]; sprawdzoneLista.push(`${klucz} — ${p.woj}: ${x.status} (${x.powod})${x.zrodlo ? ` — ${x.zrodlo}` : ""}`); }
  const brak = brakWsz.filter((p) => !SPRAWDZONE[klucz]?.[p.woj]);
  if (brak.length && brakWsz.length < wGrze.length) roznice.push(`${klucz}: brak/niepełne w ${brak.map((p) => `${p.woj}${p.m[klucz] != null ? ` (${p.m[klucz]})` : ""}`).join(", ")}`);
  const pr = wGrze.map((p) => parseInt(String(p.m[klucz]))).filter((x) => !isNaN(x));
  if (String(wGrze[0]?.m[klucz] ?? "").endsWith("%") && pr.length) {
    const mx = Math.max(...pr), sl = wGrze.filter((p) => parseInt(String(p.m[klucz])) < mx - 25);
    if (sl.length) roznice.push(`${klucz}: wyraźnie poniżej najlepszego (${mx}%) — ${sl.map((p) => `${p.woj} ${p.m[klucz]}`).join(", ")}`);
  }
}

// ——— Zapis ———
const klubyBraki = [...klubyWoj].filter(([w]) => !w.startsWith("III")).flatMap(([woj, mapa]) => [...mapa.values()].map(({ klub, m, poziom, liga }) => ({
  nazwa: klub.nazwa, miasto: klub.miasto, woj, liga, poziom, stadion: klub.stadion ?? null, rezerwa: m.rezerwa,
  braki: POLA.filter(([p]) => !m[p]).map(([p]) => p),
})));
const wynik = { etykieta: ETYKIETA, klubyBraki, stadionyWoj, stadionyLig: stadionyLig.map(({ brakStadionu, brakPojemnosci, ...r }) => r), parytet, roznice, sprawdzone: sprawdzoneLista, data: new Date().toISOString(), pola: POLA, wojewodztwa: wojWiersze, ligi: wiersze.map(({ brakiKlubow, ...r }) => r), brakiKlubow: Object.fromEntries(wiersze.map((w) => [w.liga, w.brakiKlubow])), realia, braki, brakiWoj };
writeFileSync(join(WYJ, `macierz-${ETYKIETA}.json`), JSON.stringify(wynik, null, 1));

const kom = (a: number, b: number) => { const p = proc(a, b); const kol = p >= 90 ? "#1f7a3a" : p >= 60 ? "#7a6a1f" : p >= 30 ? "#8a4a1a" : "#8a1f1f"; return `<td style="background:${kol}" title="${a}/${b}">${p}%</td>`; };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
let html = `<!DOCTYPE html><html lang="pl"><meta charset="utf-8"><title>Audyt województw — ${ETYKIETA}</title><style>body{font:13px system-ui;background:#111;color:#eee;margin:16px}table{border-collapse:collapse;margin:12px 0}td,th{border:1px solid #333;padding:3px 6px;text-align:center}th{background:#222;position:sticky;top:0}td.l{text-align:left}h2{margin-top:28px}</style><h1>Audyt kompletności województw — ${ETYKIETA}</h1><p>${new Date().toISOString().slice(0, 10)}. Komórka = % klubów z prawdziwą wartością (podpowiedź: liczba). Rezerwy dziedziczą herb/barwy/stroje pierwszej drużyny, jak w grze.</p>`;
html += `<h2>Województwa — kluby</h2><table><tr><th>województwo</th><th>ligi</th><th>kluby (gra/źródło)</th><th>rezerwy</th>${POLA.map(([, o]) => `<th>${o}</th>`).join("")}<th>stadion ogólny*</th></tr>`;
for (const w of wojWiersze) html += `<tr><td class="l">${w.woj}</td><td>${w.ligi}</td><td>${w.kluby}/${w.zrodlo}</td><td>${w.rezerwy}</td>${POLA.map(([p]) => kom(w.pokrycie[p], w.kluby)).join("")}<td>${w.stadionOgolny}</td></tr>`;
html += `</table><p>* stadion o nazwie ogólnej („Stadion Miejski”, „Boisko Gminne”) — prawdziwy, ale bez nazwy własnej.</p>`;
html += `<h2>Stadiony (priorytet): nazwa ze źródła, nazwa własna, pojemność ze źródła</h2><table><tr><th>województwo</th><th>kluby</th><th>stadion ze źródła</th><th>nazwa własna</th><th>pojemność ze źródła</th><th>stadion + pojemność</th></tr>`;
for (const w of stadionyWoj) html += `<tr><td class="l">${w.woj}</td><td>${w.kluby}</td>${kom(w.stadion, w.kluby)}${kom(w.nazwaWlasna, w.kluby)}${kom(w.pojemnosc, w.kluby)}${kom(w.oba, w.kluby)}</tr>`;
html += `</table><details><summary>Stadiony per liga</summary><table><tr><th>województwo</th><th>poz.</th><th>liga</th><th>kluby</th><th>stadion</th><th>nazwa własna</th><th>pojemność</th><th>oba</th></tr>`;
for (const w of stadionyLig) html += `<tr><td class="l">${w.woj}</td><td>${w.poziom}</td><td class="l">${esc(w.liga)}</td><td>${w.kluby}</td>${kom(w.stadion, w.kluby)}${kom(w.nazwaWlasna, w.kluby)}${kom(w.pojemnosc, w.kluby)}${kom(w.oba, w.kluby)}</tr>`;
html += `</table></details>`;
html += `<h2>Parytet mechanizmów — 16 województw</h2><table><tr><th>mechanizm</th>${parytet.map((p) => `<th>${p.woj}${p.wGrze ? "" : " (poza grą)"}</th>`).join("")}</tr>`;
for (const k of Object.keys(parytet[0].m)) html += `<tr><td class="l">${esc(k)}</td>${parytet.map((p) => { const v = p.m[k]; const sp = (v == null || v === 0) && p.wGrze ? SPRAWDZONE[k]?.[p.woj] : undefined; return `<td class="l" style="background:${sp ? "#2a2a3a" : v == null ? "#5a1f1f" : "transparent"}" title="${esc(sp ? sp.powod : "")}">${esc(sp ? sp.status : v == null ? "—" : String(v))}</td>`; }).join("")}</tr>`;
html += `</table><h3>Różnice do uzupełnienia (województwa w grze)</h3><ul>${roznice.map((r) => `<li>${esc(r)}</li>`).join("")}</ul><h3>Sprawdzone braki (nie dotyczy / nie znaleziono w źródłach — sprawdzone.ts)</h3><ul>${sprawdzoneLista.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`;
html += `<h2>Województwa — ZPN</h2><table><tr><th>województwo</th><th>kod</th><th>nazwy oficjalne lig</th><th>okręgi/kolegia</th><th>podokręgi na mapie</th><th>regulyZpn</th><th>regulamin PP ZPN</th><th>nagrody ZPN</th><th>puchar woj.</th><th>puchary podokręgów</th><th>plebiscyty</th><th>kalendarz</th><th>media</th><th>sędziowie regionu</th><th>sędz. centr. z ZPN</th></tr>`;
for (const w of wojWiersze) html += `<tr><td class="l">${w.woj}</td><td>${w.kod}</td><td>${w.nazwyOficjalne}</td><td>${w.okregi}</td><td>${w.podokregiMapa}</td><td class="l">${w.reguly.join(", ") || "—"}</td><td class="l" title="${esc(w.ppZrodlo ?? "")}">${w.pp ? "tak" : "—"}</td><td>${w.nagrodyStatus ?? "—"} (${w.nagrodyLigi} lig)</td><td>${w.pucharWoj ? "tak" : "—"}</td><td>${w.pucharyPodokregow}</td><td>${w.plebiscyty}</td><td>${w.kalendarz}</td><td class="l">${esc(w.media ?? "—")}</td><td class="l">${esc(w.sedziowieRegionu)}</td><td>${w.sedziowieKsZpn}</td></tr>`;
html += `</table><h2>Realność osób</h2><ul>${Object.entries(realia).map(([k, v]) => `<li><b>${k}</b>: ${esc(v)}</li>`).join("")}</ul>`;
html += `<h2>Ligi i grupy</h2><table><tr><th>województwo</th><th>poz.</th><th>liga (gra)</th><th>nazwa oficjalna</th><th>kluby/źródło</th><th>rez.</th>${POLA.map(([, o]) => `<th>${o}</th>`).join("")}</tr>`;
for (const w of wiersze) html += `<tr><td class="l">${w.woj}</td><td>${w.poziom}</td><td class="l">${esc(w.liga)}</td><td class="l">${esc(w.oficjalna ?? "—")}</td><td${w.zrodlo != null && w.zrodlo !== w.kluby ? ' style="background:#8a1f1f"' : ""}>${w.kluby}/${w.zrodlo ?? "?"}</td><td>${w.rezerwy}</td>${POLA.map(([p]) => kom(w.pokrycie[p], w.kluby)).join("")}</tr>`;
html += `</table><h2>Największe braki (liga × pole, ważone)</h2><ol>${braki.slice(0, 120).map((b) => `<li>${b.woj} — ${esc(b.liga)}: ${b.pole} brak ${b.brak}/${b.z}</li>`).join("")}</ol></html>`;
writeFileSync(join(WYJ, `macierz-${ETYKIETA}.html`), html);

const txt = [`AUDYT WOJEWÓDZTW (${ETYKIETA})`, "", "STADIONY (ze źródła / nazwa własna / pojemność / oba):", ...stadionyWoj.map((w) => `  ${w.woj.padEnd(20)} ${String(w.kluby).padStart(4)}  ${proc(w.stadion, w.kluby)}% / ${proc(w.nazwaWlasna, w.kluby)}% / ${proc(w.pojemnosc, w.kluby)}% / ${proc(w.oba, w.kluby)}%`), "", "RÓŻNICE MECHANIZMÓW:", ...roznice.map((r) => "  • " + r), "", "SPRAWDZONE BRAKI (nie dotyczy / nie znaleziono):", ...sprawdzoneLista.map((r) => "  ◦ " + r), "", "Braki wg województwa (brak/klubów):", ...brakiWoj.filter((b) => b.brak > 0).map((b) => `  ${b.woj.padEnd(20)} ${b.pole.padEnd(18)} ${String(b.brak).padStart(4)}/${b.z}`), "", "Największe braki liga × pole:", ...braki.slice(0, 80).map((b) => `  ${b.woj} — ${b.liga}: ${b.pole} ${b.brak}/${b.z}`)].join("\n");
writeFileSync(join(WYJ, `braki-${ETYKIETA}.txt`), txt);

// Podsumowanie na konsolę
console.log(`Województwa: ${wojWiersze.length}, ligi/grupy: ${wiersze.length}`);
const skr: Pole[] = ["herbOryg", "zalozenie", "stadion", "pojemnosc", "barwyReal", "stroje", "strojeBR", "wspolrzedne", "otoczenieOsm", "grupy", "zgody", "przyspiewki"];
console.log("woj".padEnd(20) + "klub ".padStart(6) + skr.map((p) => p.slice(0, 8).padStart(9)).join(""));
for (const w of wojWiersze) console.log(w.woj.padEnd(20) + String(w.kluby).padStart(6) + skr.map((p) => (proc(w.pokrycie[p], w.kluby) + "%").padStart(9)).join(""));
const rozne = wiersze.filter((w) => w.zrodlo != null && w.zrodlo !== w.kluby);
if (rozne.length) console.log("Ligi z liczbą klubów ≠ źródło:", rozne.map((w) => `${w.liga} ${w.kluby}/${w.zrodlo}`).join("; "));
console.log("Wynik:", join(WYJ, `macierz-${ETYKIETA}.{json,html}`), join(WYJ, `braki-${ETYKIETA}.txt`));
