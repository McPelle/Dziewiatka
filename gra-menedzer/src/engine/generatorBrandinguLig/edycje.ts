// Stroje okolicznościowe jako PRAWDZIWE projekty koszulki (jubileusz, derby, 11 listopada, charytatywna, profilaktyczna
// „różowa”, retro na rocznicę tytułu) + opaski (kapitan wg rozgrywek i kampanii, czarna opaska żałobna) + nazwiska na
// koszulce (wielkie litery z polskimi znakami) i numery na spodenkach — z warunkiem zgody organizatora wg regulaminu.
// Silnik opisuje projekt (kolory, obszycia, napisy, herb jubileuszowy, logo charytatywne); obraz rysuje
// ui/three/wzorStroju.ts (malujProjekt ← ProjektStroju.edycja / .opaski) przez ui/naszywkiObraz.ts → strojMeczu.
// Moduł NIE jest importowany przez generatorNaszywek ani sezon.ts (unikamy cyklu: tu importujemy generatorKibicow/okazje).
import type { Klub, StanGry } from "../types";
import type { Rozgrywki } from "../generatorNaszywek/typy";
import { zrodlo } from "../generatorNaszywek/zrodla";
import { rokZalozenia } from "../../data/zalozenie";
import { jubileusz } from "./smaczki";
import { projektOpaskiKlubowej, type DruzynaOpaski, type ZnakWodnyOpaski } from "./opaskaKlubowa";
import { regulaOpaski, type DyscyplinaOpaski, type KategoriaOpaski, type StatusOpaski, type ZakazOpaski } from "./opaskaPrzepisy";

export type RodzajEdycji = "jubileusz" | "derby" | "niepodlegla" | "retro" | "charytatywna" | "rozowa";

/** Projekt graficzny edycji (czysty opis — UI mapuje na ProjektStroju.edycja). Kolory #rrggbb. */
export interface ProjektEdycji {
  /** zmiana wzoru (derby: wzór z historii klubu) */ wzor?: "jednolity" | "pasy" | "rekaw" | "poziome" | "szarfa" | "polowki" | "szachownica";
  /** krój kołnierza (retro, jubileusz: polo) */ kolnierz?: "okragly" | "V" | "polo";
  /** kolor ściągacza kołnierza */ kolorKolnierza?: string;
  /** obszycie mankietów rękawów (1–2 paski) */ mankiety?: string[];
  /** napis na karku (tył, strefa kołnierza) zamiast sponsora karku */ napisKark?: string;
  /** mała biało-czerwona flaga na karku */ flagaKark?: boolean;
  /** herb jubileuszowy: złoty wieniec + lata (UEFA 14.04 ≤100 cm²) */ herbJubileuszowy?: { od: number; do: number; kolor: string };
  /** logo charytatywne zamiast sponsora na piersi (fikcyjna fundacja) */ piersCharytatywna?: string;
  /** kolor numerów i nazwisk (różowa edycja) */ kolorNapisow?: string;
}

export interface EdycjaStroju {
  rodzaj: RodzajEdycji; nazwa: string; opis: string;
  projekt: ProjektEdycji;
  zgoda: { wymagana: boolean; kto: string; tryb: string; zrodlo: string; pewnosc: "V" | "V2" | "NV" | "gra" };
  /** liczba kolorów stroju po zmianie (Podręcznik art. 6 ust. 5: co do zasady ≤3) */ kolorow: number;
  uwagi: string[];
}

type S = Pick<StanGry, "kluby" | "sezon" | "kolejka"> & { trofeaKlubow?: StanGry["trofeaKlubow"]; mojKlub?: string };

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const norm = (c: string) => c.toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, "#$1$1$2$2$3$3");
const rgb = (h: string) => { const n = parseInt(norm(h).slice(1, 7), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const blisko = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) < 90; };
const BIALY = "#ffffff", CZERWONY = "#d4213d", ZLOTY = "#c9a227", ROZ = "#ff5fa2";

/** Rok założenia klubu: pole klubu albo baza danych gry (data/zalozenie). */
export function rokZalozeniaKlubu(k: Pick<Klub, "zalozony" | "nazwa"> | undefined): number | undefined {
  return k?.zalozony ?? (k ? rokZalozenia(k.nazwa) : undefined);
}

/** Barwy kompletu (podstawowa, dodatkowa): z kompletu meczu (UI: strojeDane.kity), barwy własne gracza albo neutralne. */
function barwy(k: Klub, z?: [string, string]): [string, string] {
  return z ?? (k as Klub & { barwyWlasne?: [string, string] }).barwyWlasne ?? ["#1f7a43", BIALY];
}

/** Zgoda organizatora na koszulkę okolicznościową wg rozgrywek. */
export function zgodaNaEdycje(r: Rozgrywki, charytatywna = false): EdycjaStroju["zgoda"] {
  if (r.rodzaj === "uefa") return charytatywna
    ? { wymagana: true, kto: "UEFA (administracja)", tryb: "deklaracja fundacji (non-profit, apolityczna, bez wynagrodzenia) + potwierdzenie klubu", zrodlo: zrodlo("uefaArt10_11"), pewnosc: "V" }
    : { wymagana: true, kto: "UEFA (administracja)", tryb: "tylko zgłoszone stroje; herb jubileuszowy za zgodą UEFA", zrodlo: zrodlo("uefaArt10_11"), pewnosc: "V" };
  if (r.rodzaj === "reprezentacja") return { wymagana: true, kto: "PZPN/UEFA", tryb: "stroje reprezentacji — poza klubem", zrodlo: zrodlo("uefaEq2026"), pewnosc: "V" };
  if (r.poziom === 1 && (r.rodzaj === "liga" || r.rodzaj === "baraz")) return { wymagana: true, kto: "Ekstraklasa S.A.", tryb: "zgłoszenie wzoru przed meczem (praktyka ligi jak w Podręczniku)", zrodlo: zrodlo("regEkstra2627"), pewnosc: "NV" };
  if (r.rodzaj === "pucharPolski" || r.rodzaj === "superpuchar") return { wymagana: true, kto: "PZPN", tryb: "każdorazowa zgoda organizatora", zrodlo: zrodlo("regPP2627"), pewnosc: "NV" };
  if (r.poziom <= 4) return { wymagana: true, kto: "PZPN/PLP", tryb: "każdorazowa pisemna zgoda PZPN/PLP; niezatwierdzony strój — kara dyscyplinarna", zrodlo: zrodlo("pmBetclic2526"), pewnosc: "V" };
  return { wymagana: false, kto: "—", tryb: "ligi ZPN: brak przepisu o strojach okolicznościowych — decyzja klubu; kolory odróżniające od rywala", zrodlo: zrodlo("ix140"), pewnosc: "V" };
}

/** Prawdziwy klub gra w prawdziwym stroju. Edycja bez potwierdzonego źródła nie zmienia mu wzoru, kołnierza, mankietów ani numerów.
 *  Sprawdzone 31.12.2026: koszulka derbowa w polskich ligach — znaleziona tylko jedna, Wisła Kraków na mecz z Wieczystą 20.02.2026
 *  (Kappa, bordowa ze złotymi zdobieniami, „w nich tylko jeden raz”: wislakrakow.com 19.02.2026, gazetakrakowska.pl, footyheadlines.com
 *  2026/02) — mecz sprzed początku gry (sezon 2026/27), więc nie wraca. Derby Śląska, Trójmiasta, Łodzi, Poznania i Warszawy: brak
 *  źródła, więc strój domowy. Edycje klubów stworzonych w grze (gracz, kluby fikcyjne) — MODEL. */
const prawdziwyStroj = (k: Pick<Klub, "prawdziwy" | "wlasny">): boolean => k.prawdziwy && !k.wlasny;

/** Wszystkie edycje możliwe w danym meczu (priorytet malejąco). Pusta lista = zwykły komplet. */
export function edycjeMeczu(s: S, r: Rozgrywki, klubId: string, o: { derby?: string | null; data?: Date; u_siebie?: boolean; barwy?: [string, string]; wzor?: string } = {}): EdycjaStroju[] {
  const k = s.kluby[klubId]; if (!k) return [];
  if (r.rodzaj === "reprezentacja" || r.rodzaj === "sparing") return [];
  const [b, d] = barwy(k, o.barwy); const out: EdycjaStroju[] = [];
  const uSiebie = o.u_siebie !== false, bezZmian = prawdziwyStroj(k);
  const kolorow = (...extra: string[]) => { const l: string[] = [b, d]; for (const c of extra) if (!l.some((x) => blisko(x, c))) l.push(c); return l.length; };
  const nowa = (rodzaj: RodzajEdycji, nazwa: string, opis: string, projekt: ProjektEdycji, extra: string[], uwagi: string[] = []): EdycjaStroju =>
    ({ rodzaj, nazwa, opis, projekt, zgoda: zgodaNaEdycje(r, rodzaj === "charytatywna"), kolorow: kolorow(...extra), uwagi });
  const uefa = r.rodzaj === "uefa";
  // ——— jubileusz (co 25 lat od założenia): mecze u siebie w sezonie jubileuszu; UEFA — tylko herb jubileuszowy (14.04) ———
  const zal = rokZalozeniaKlubu(k); const jub = jubileusz({ zalozony: zal }, s.sezon);
  if (jub && uSiebie) out.push(nowa("jubileusz", `Koszulka na ${jub}-lecie`, bezZmian ? `zwykły strój z herbem jubileuszowym „${zal}–${s.sezon}” w wieńcu` : `barwy z ${zal} r., kołnierzyk polo, złote obszycia, herb jubileuszowy „${zal}–${s.sezon}” w wieńcu`,
    uefa || bezZmian ? { herbJubileuszowy: { od: zal!, do: s.sezon, kolor: ZLOTY } } : { kolnierz: "polo", kolorKolnierza: ZLOTY, mankiety: [ZLOTY], napisKark: `${zal} · ${s.sezon}`, herbJubileuszowy: { od: zal!, do: s.sezon, kolor: ZLOTY } },
    uefa || bezZmian ? [] : [ZLOTY], [`herb jubileuszowy ≤100 cm²; w lidze — koszulka okolicznościowa „w związku z rocznicą powstania klubu”`]));
  if (uefa) return out; // w UEFA tylko zgłoszone stroje (+ ewentualnie herb jubileuszowy / logo charytatywne)
  // ——— derby u siebie: wzór z historii klubu, hasło na karku ———
  if (o.derby && uSiebie && !bezZmian) {
    const wzory = (["szarfa", "polowki", "pasy", "poziome"] as const).filter((w) => w !== o.wzor);
    const w = wzory[h32(`derby:${k.id}:${s.sezon}`) % wzory.length];
    out.push(nowa("derby", "Koszulka derbowa", `${o.derby}: wzór ${w === "szarfa" ? "z szarfą" : w === "polowki" ? "z połówek" : w === "pasy" ? "w pasy" : "w obręcze"} nawiązujący do pierwszych strojów klubu, hasło „${k.miasto.toUpperCase()} JEST NASZE” na karku`,
      { wzor: w, napisKark: `${k.miasto.toUpperCase()} JEST NASZE`.slice(0, 24) }, [], ["hasło lokalne, nie polityczne — IFAB Przepis 4 pkt 5 zakazuje haseł politycznych, religijnych i osobistych"]));
  }
  // ——— 11 listopada (7–15.11): biało-czerwone mankiety i flaga; jeśli barwy klubu + biel + czerwień > 3 kolory — tylko flaga ———
  const dt = o.data;
  if (dt && dt.getMonth() === 10 && dt.getDate() >= 7 && dt.getDate() <= 15) {
    const pelna = !bezZmian && (kolorow(BIALY, CZERWONY) <= 3 || r.poziom >= 5);
    out.push(nowa("niepodlegla", "Edycja niepodległościowa", pelna ? "biało-czerwone mankiety, flaga na karku, napis „NIEPODLEGŁA” — kolejka wokół 11 listopada" : bezZmian ? "zwykły strój, flaga na karku i napis „NIEPODLEGŁA”" : "flaga na karku i napis „NIEPODLEGŁA” (biel i czerwień przekroczyłyby 3 kolory stroju)",
      pelna ? { mankiety: [BIALY, CZERWONY], flagaKark: true, napisKark: "NIEPODLEGŁA" } : { flagaKark: true, napisKark: "NIEPODLEGŁA" }, pelna ? [BIALY, CZERWONY] : []));
  }
  // ——— retro: okrągła rocznica (25/50 lat) mistrzostwa Polski klubu — kołnierz polo, jednolity wzór ———
  const tyt = (s.trofeaKlubow?.[klubId] ?? []).filter((t) => t.kod === "ekstraklasa-1").map((t) => t.sezon);
  const rocz = tyt.find((t) => s.sezon - t > 0 && (s.sezon - t) % 25 === 0);
  if (rocz && uSiebie && !bezZmian) out.push(nowa("retro", `Retro ${rocz}`, `kopia koszulki mistrzowskiej z sezonu ${rocz}/${String(rocz + 1).slice(2)} (${s.sezon - rocz}. rocznica tytułu): jednolita, kołnierzyk polo w kolorze dodatkowym`,
    { wzor: "jednolity", kolnierz: "polo", kolorKolnierza: d, mankiety: [d], napisKark: `MISTRZ ${rocz}` }, []));
  // ——— charytatywna: raz w sezonie (mecz u siebie, kolejka z hasza klubu) — sponsor główny odstępuje pierś fundacji ———
  const kolCh = 3 + (h32(`charyt:${k.id}:${s.sezon}`) % 12);
  if (uSiebie && s.kolejka === kolCh) out.push(nowa("charytatywna", "Koszulka charytatywna", `zamiast sponsora na piersi logo fundacji „${k.miasto} Pomaga” — koszulki meczowe na licytację po meczu`,
    { piersCharytatywna: `Fundacja ${k.miasto} Pomaga` }, [], ["sponsor główny odstępuje miejsce na 1 mecz (zapis w umowie); w UEFA dozwolone jedno logo charytatywne"]));
  // ——— „różowa” (październik, profilaktyka): różowe numery i nazwiska, różowe mankiety ———
  if (dt && dt.getMonth() === 9 && uSiebie && !bezZmian && h32(`roz:${k.id}:${s.sezon}`) % 3 === 0 && dt.getDate() >= 15) out.push(nowa("rozowa", "Edycja profilaktyczna (październik)", "różowe numery, nazwiska i mankiety — akcja zachęcająca do badań profilaktycznych",
    { kolorNapisow: ROZ, mankiety: [ROZ] }, [ROZ], ["kolor numerów musi kontrastować z koszulką — przy jasnej koszulce zostają zwykłe numery"]));
  return out.filter((e) => r.poziom >= 5 || e.kolorow <= 3 || e.rodzaj === "jubileusz");
}

/** Edycja noszona w tym meczu (najwyższy priorytet) albo null. */
export function edycjaMeczu(s: S, r: Rozgrywki, klubId: string, o: Parameters<typeof edycjeMeczu>[3] = {}): EdycjaStroju | null {
  return edycjeMeczu(s, r, klubId, o)[0] ?? null;
}

// ————————————————————————————— opaski —————————————————————————————
export interface Opaska { kolor: string; napis: string; obwodka?: string; opis: string; pewnosc: "V" | "V2" | "NV" | "gra"; zrodlo: string;
  /** 2.1.18: znak wodny ton w ton opaski klubowej (monogram + wzór splotu) — zapas, gdy herbu nie ma (klub bez pliku herbu) */ znak?: ZnakWodnyOpaski;
  /** G41 (sesja 7): herb drużyny na opasce — „wodny” (tło, ton w ton), „ostry” (oznaczenie drużyny obok „C”: UEFA/FIFA); brak — bez herbu */ herb?: "wodny" | "ostry";
  /** G41: obok „C” znak rozgrywek = obraz naszywki prawego rękawa (ten sam emblemat — naszywkaMeczu), pełne kolory */ znakRozgrywek?: boolean;
  /** G41: kategoria przepisów (opaskaPrzepisy.PRZEPISY_OPASKI) i status zgodności: V / MODEL / V2 */ regula?: KategoriaOpaski; status?: StatusOpaski;
  /** G41: elementy projektu wyłączone przez przepis (opis dla twórców — w grze nie pokazujemy) */ wylaczone?: ZakazOpaski[];
  /** G41 (wzór gracza 25.12): TŁO w obu barwach drużyny (klub / barwy narodowe) — rekawy.opaskaNaRekaw układa pasy do rękawu */ tlo?: [string, string];
  /** G41: opaska jednokolorowa z przepisu — barwy drużyny na wypadek, gdy kolor przepisu zlewa się z rękawem (zamiast bieli/czerni) */ zapas?: string[] }

/** Opaska kapitana w TYM meczu (G41, sesja 7 — projekt gracza z poprawką przepisów, opaskaPrzepisy.ts):
 *  TŁO barwy klubu + herb jako znak wodny ton w ton; PIERWSZY PLAN „C” + znak rozgrywek (naszywka rękawa) — rozgrywki krajowe
 *  (MODEL: wzór zatwierdzony przez organizatora, IFAB 4.2). UEFA eliminacje i kadry: barwy + „C” + herb ostry (42.01h — jedno
 *  oznaczenie drużyny, bez ozdób); UEFA od fazy ligowej — opaska kampanii UEFA; turnieje finałowe FIFA i BSWW — jednokolorowa „C”.
 *  11.11 — biało-czerwona (kolejka niepodległościowa, za zgodą organizatora). Bez haseł (IFAB 4.5). */
export function opaskaKapitana(r: Rozgrywki, o: { data?: Date; barwy?: [string, string]; /** 2.1.18: drużyna — opaska klubowa */ druzyna?: DruzynaOpaski; /** G41: futsal / plaża (inaczej z nazwaLigi) */ dyscyplina?: DyscyplinaOpaski } = {}): Opaska {
  const dt = o.data; const niep = !!dt && dt.getMonth() === 10 && dt.getDate() >= 7 && dt.getDate() <= 15;
  const reg = regulaOpaski(r, o.dyscyplina);
  const z = (x: Omit<Opaska, "regula" | "status" | "wylaczone" | "herb" | "znakRozgrywek"> & { herb?: "wodny" | "ostry"; znakRozgrywek?: boolean }): Opaska =>
    ({ ...x, regula: reg.kategoria, status: reg.status, wylaczone: reg.wylaczone, ...(x.herb ? { herb: x.herb } : {}), ...(x.znakRozgrywek ? { znakRozgrywek: true } : {}) });
  const herbReg = reg.herb === "brak" ? undefined : reg.herb;
  // G41 (wzór gracza): barwy drużyny — klub: barwy klubu; reprezentacja: barwy narodowe (Polska biało-czerwona, gdy brak danych)
  const kadraPl = r.rodzaj === "reprezentacja" && (!o.druzyna?.kraj || /^(polska|pol)$/i.test(o.druzyna.kraj));
  const barwy: [string, string] | undefined = o.barwy ?? (kadraPl ? [BIALY, CZERWONY] : undefined);
  const p = o.druzyna || barwy ? projektOpaskiKlubowej(o.druzyna ?? { id: "druzyna", nazwa: "Drużyna" }, barwy) : null;
  const tlo = p && barwy ? p.barwy : undefined;
  const zapas = p && barwy ? [...new Set([p.kolor, ...p.barwy])] : undefined;
  const zz = (x: Parameters<typeof z>[0]) => z({ ...x, ...(tlo ? { tlo } : {}) }); // opaska dwubarwna (tam, gdzie przepis nie każe jednego koloru)
  // opaska dostarczana przez organizatora: UEFA (faza ligowa i dalej) — kampania UEFA, wzór własny gry bez znaków UEFA (jednokolorowa)
  if (reg.kategoria === "uefaFaza") return z({ kolor: "#0b1e5b", napis: "C", obwodka: BIALY, ...(zapas ? { zapas } : {}), opis: "opaska kampanii UEFA (RESPECT) — dostarcza UEFA w fazie ligowej", pewnosc: "V2", zrodlo: zrodlo("uefaArt10_11") });
  // FIFA (turnieje finałowe), BSWW: jednokolorowa z „C” — wariant pewny IFAB 4.2 (wzoru opaski organizatora nie zgadujemy); kolor — barwa drużyny
  if (reg.herb === "brak" && !reg.znakRozgrywek) { const k = p?.kolor ?? o.barwy?.[0] ?? "#ffd200";
    return z({ kolor: k, napis: "C", ...(zapas ? { zapas } : {}), opis: "opaska jednokolorowa z „C” w barwie drużyny (przepis organizatora — bez herbu i znaków)", pewnosc: "V", zrodlo: zrodlo("ifabPrawo4") }); }
  if (r.rodzaj === "reprezentacja" || reg.kategoria === "kadraUefa" || reg.kategoria === "kadraFifa") {
    if (p) return zz({ kolor: p.kolor, napis: "C", obwodka: p.obwodka, herb: herbReg, opis: kadraPl ? "opaska reprezentacji w barwach narodowych (biało-czerwona) z godłem jak na koszulce" : `opaska reprezentacji${o.druzyna?.kraj ? ` (${o.druzyna.kraj})` : ""} w barwach narodowych, z herbem związku`, pewnosc: kadraPl ? "V2" : "gra", zrodlo: zrodlo(kadraPl ? "uefaArt10_11" : "ifabPrawo4") });
    return z({ kolor: BIALY, napis: "C", obwodka: CZERWONY, tlo: [BIALY, CZERWONY], herb: herbReg, opis: "opaska reprezentacji (biało-czerwona) z godłem jak na koszulce", pewnosc: "V2", zrodlo: zrodlo("uefaArt10_11") });
  }
  if (reg.herb === "ostry") return zz({ // UEFA eliminacje, UEFA futsal: jedno oznaczenie drużyny (herb), bez znaku wodnego i znaku rozgrywek
    kolor: p?.kolor ?? o.barwy?.[0] ?? "#ffd200", napis: "C", obwodka: p?.obwodka, herb: "ostry", opis: "opaska drużyny w jej barwach: jedno oznaczenie (herb) ≤50 cm², bez producenta i ozdób", pewnosc: "V", zrodlo: zrodlo("uefaArt10_11") });
  if (niep) return z({ kolor: BIALY, napis: "C", obwodka: CZERWONY, tlo: [BIALY, CZERWONY], opis: "biało-czerwona opaska w kolejce niepodległościowej (za zgodą organizatora)", pewnosc: "gra", zrodlo: zrodlo("ifabPrawo4") });
  // rozgrywki krajowe (Ekstraklasa → klasa C, puchary, sparingi, futsal i plaża PZPN): projekt gracza — MODEL
  const zr = reg.kategoria === "ekstraklasa" ? zrodlo("regEkstra2627") : reg.kategoria === "ligaZpn" ? zrodlo("ix140") : zrodlo("pmBetclic2526");
  if (p && o.druzyna) return zz({ kolor: p.kolor, napis: "C", obwodka: p.obwodka, znak: p.znak, herb: "wodny", znakRozgrywek: true, opis: "opaska klubowa: tło w barwach klubu z herbem jako znakiem wodnym, na wierzchu „C” i znak rozgrywek (wzór zatwierdzony przez organizatora)", pewnosc: "gra", zrodlo: zr });
  return zz({ kolor: o.barwy?.[1] && o.barwy[1].toLowerCase() !== BIALY ? o.barwy[1] : o.barwy?.[0] ?? "#ffd200", napis: "C", znakRozgrywek: true, opis: "opaska klubowa", pewnosc: "gra", zrodlo: zr });
}

/** Czarna opaska żałobna całej drużyny: pamięć zmarłego (kibic, zasłużony działacz) — minuta ciszy przed meczem. */
export function opaskaZalobna(powod: string | null | undefined): Opaska | null {
  if (!powod) return null;
  return { kolor: "#111111", napis: "", opis: `czarne opaski na lewym ramieniu (kapitan — na prawym, lewe zajmuje opaska kapitańska) i minuta ciszy — ${powod} (zgłoszenie do organizatora/sędziego przed meczem; neutralny znak żałoby, nie hasło)`, pewnosc: "V2", zrodlo: zrodlo("ifabPrawo4") };
}

// ————————————————————————————— napisy —————————————————————————————
/** Nazwisko na koszulce: WIELKIE litery z polskimi znakami (Ł, Ś, Ż, Ź, Ć, Ń, Ó, Ą, Ę — alfabet łaciński, UEFA 11.04);
 *  dopuszczalne imię albo pseudonim zamiast nazwiska (Podręcznik art. 6 ust. 13, UEFA 11.01). Bez polskich znaków nie zmieniamy. */
export function nazwiskoNaKoszulce(nazwisko: string, o: { pseudonim?: string; imie?: string } = {}): string {
  const t = (o.pseudonim || nazwisko || o.imie || "").trim();
  return t.toLocaleUpperCase("pl-PL").replace(/\s+/g, " ");
}

/** Numer na spodenkach: miejsce i wysokość wg rozgrywek. */
export function numerNaSpodenkach(r: Rozgrywki): { nogawka: "prawa" | "dowolna"; wysCm: [number, number]; zrodlo: string; obowiazkowy: boolean } {
  if (r.rodzaj === "uefa") return { nogawka: "dowolna", wysCm: [10, 15], zrodlo: zrodlo("uefaArt10_11"), obowiazkowy: true };
  if (r.poziom <= 4 || r.rodzaj === "pucharPolski") return { nogawka: "prawa", wysCm: [10, 12], zrodlo: zrodlo("pmBetclic2526"), obowiazkowy: true };
  return { nogawka: "prawa", wysCm: [10, 12], zrodlo: zrodlo("ix140"), obowiazkowy: false };
}

/** Katalog edycji specjalnych klubu w BIEŻĄCYM sezonie (ekran Stroje): każda z terminem i warunkiem zgody. */
export function katalogEdycji(s: S, r: Rozgrywki, klubId: string, o: { barwy?: [string, string]; wzor?: string; derby?: string | null } = {}): { edycja: EdycjaStroju; kiedy: string }[] {
  const out: { edycja: EdycjaStroju; kiedy: string }[] = [];
  const k = s.kluby[klubId]; if (!k) return out;
  const baza = { barwy: o.barwy, wzor: o.wzor, u_siebie: true };
  const kolCh = 3 + (h32(`charyt:${k.id}:${s.sezon}`) % 12);
  const proby: [Partial<S>, Parameters<typeof edycjeMeczu>[3], RodzajEdycji, string][] = [
    [{}, {}, "jubileusz", "mecze u siebie w sezonie jubileuszu"],
    [{}, { derby: o.derby }, "derby", "derby u siebie"],
    [{}, { data: new Date(s.sezon, 10, 11) }, "niepodlegla", "kolejka 7–15 listopada"],
    [{}, {}, "retro", "mecze u siebie w roku rocznicy tytułu"],
    [{ kolejka: kolCh }, {}, "charytatywna", `${kolCh + 1}. kolejka (mecz u siebie)`],
    [{}, { data: new Date(s.sezon, 9, 20) }, "rozowa", "druga połowa października"],
  ];
  for (const [zm, op, rodzaj, kiedy] of proby) {
    if (rodzaj === "derby" && !o.derby) continue;
    const e = edycjeMeczu({ ...s, ...zm } as S, r, klubId, { ...baza, ...op }).find((x) => x.rodzaj === rodzaj);
    if (e) out.push({ edycja: e, kiedy });
  }
  return out;
}
