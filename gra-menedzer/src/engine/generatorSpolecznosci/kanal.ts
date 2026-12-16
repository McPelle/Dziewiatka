// Kanał społecznościowy klubu gracza: z żywego stanu gry (wyniki, terminarz, tabela, transfery, kontuzje, przecieki
// z rozmów, prasa i konferencje, kronika świata) powstają wpisy profilu klubu, kibiców, mieszkańców i kibiców rywali,
// z komentarzami, odpowiedziami, memami, ankietami, notami po meczu i hashtagami.
//
// Determinizm: każdy wpis ma trwały klucz zdarzenia; los = (ziarno świata, klucz). Zdarzenia są przetwarzane od
// najstarszego, z jedną pamięcią fraz na kanał, więc nowe wpisy omijają zwroty z poprzednich, a stare się nie zmieniają.
import { haszDna } from "../dna";
import { dopKlubu } from "../odmiana";
import { Generator, PamiecFraz, type WartoscSlotu } from "../generatorRozmow/gramatyka";
import { imieP, klubP, miastoMs, nazwiskoP, odmL } from "../generatorRozmow/odmiana";
import { wMiesciePewny as wMiescie } from "../audyt2026/miejsce";
import { zapewnijPamiecRozmow, type Echo } from "../generatorRozmow/pamiec";
import { faktyKlubu } from "../generatorSwiata/fakty";
import { historiaKlubu } from "../generatorSwiata/historia";
import { Los } from "../generatorSwiata/los";
import { stanSwiata } from "../generatorSwiata/stan";
import { tekstWpisu } from "../generatorSwiata/teksty";
import { wpisyKlubu } from "../generatorSwiata/kronika";
import { SUFIKSY_FIRM } from "../generatorSwiata/slowniki";
import { transferyKlubu, OPIS_TYPU, type WpisTransferu } from "../rejestrTransferow";
import type { Klub, StanGry, Wynik, Zawodnik } from "../types";
import { autorAdmin, autorKibic, autorKlub, autorRywala, handle, PLATFORMA, rdzenKlubu, slug, wybierzAutora } from "./autorzy";
import { bezpieczny, stylizuj } from "./styl";
import { DOPISKI, G, KOM, LOKALNE, MEMY, ODP, PLOTKI, POST } from "./teksty";
import type { Archetyp, Autor, Komentarz, NotaKibicow, Post, ProfilKlubu, ProfilZawodnikaSpol, StanSpolecznosci, Ton, TypPostu } from "./typy";

// ——— pomocnicze ———
const POZ: Record<string, [string, string]> = { BR: ["bramkarz", "bramkarza"], OBR: ["obrońca", "obrońcę"], POM: ["pomocnik", "pomocnika"], NAP: ["napastnik", "napastnika"] };
/** Liczebniki porządkowe w miejscowniku („na czternastym miejscu”) — bez kropki, która psułaby wielkie litery. */
const ORD_MS = ["", "pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym", "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym", "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym", "dziewiętnastym", "dwudziestym"];
const DNI = ["pon.", "wt.", "śr.", "czw.", "pt.", "sob.", "nd."];
const WAGA_TONU: Record<Ton, number> = { zachwyt: 1, plus: 0.6, humor: 0.2, neutralny: 0, troska: -0.1, ironia: -0.35, zawod: -0.6, zlosc: -1 };
const nz = (z?: Zawodnik) => (z ? `${z.imie} ${z.nazwisko}` : "");
const kwotaTxt = (k?: number) => (!k ? null : k >= 1e6 ? `${(k / 1e6).toFixed(1).replace(".", ",").replace(",0", "")} mln zł` : `${Math.round(k / 1000)} tys. zł`);
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const nizszaLiga = (k: Klub) => k.poziom >= 6;

/** Stan generatora w zapisie (migracja: stare zapisy dostają go przy pierwszym użyciu). */
export function stanSpolecznosci(s: StanGry): StanSpolecznosci {
  const x = s as StanGry & { spolecznosc?: StanSpolecznosci };
  if (!x.spolecznosc || typeof x.spolecznosc !== "object") x.spolecznosc = { v: 1, nastroj: Math.round(cl(s.zaufanieKibicow ?? 55, 20, 80)), hist: [] };
  x.spolecznosc.hist ??= []; x.spolecznosc.nastroj ??= 50; x.spolecznosc.v = 1;
  if (x.spolecznosc.hist.length > 40) x.spolecznosc.hist = x.spolecznosc.hist.slice(-40);
  return x.spolecznosc;
}
export const zapewnijSpolecznosc = (s: StanGry) => { stanSpolecznosci(s); };

/** Kontekst budowy kanału (jedna pamięć fraz → brak powtórek w kanale). */
interface Ctx { s: StanGry; ziarno: number; klub: Klub; pamiec: PamiecFraz; teksty: Set<string>; obserw: number }

function obserwujacyKlubu(s: StanGry, k: Klub): number {
  const baza = [180000, 42000, 14000, 6500, 2600, 1300, 650, 380, 220][Math.min(8, k.poziom - 1)];
  const h = (haszDna(`obs:${k.id}`) % 1000) / 1000;
  return Math.round(baza * (0.55 + k.renoma * 0.9 + h * 0.5) * (0.8 + (s.zaufanieKibicow ?? 55) / 250));
}

/** Świeża pamięć fraz dla jednego wpisu (tekst wpisu nie zależy od tego, co jeszcze jest w kanale). */
const swiezy = (c: Ctx): Ctx => ({ ...c, pamiec: new PamiecFraz(600), teksty: new Set() });

function gen(c: Ctx, los: Los, sloty: Record<string, WartoscSlotu>): Generator {
  return new Generator({ r: () => los.f(), gram: G, sloty, pamiec: c.pamiec });
}

function slotyKlubu(c: Ctx, los: Los): Record<string, WartoscSlotu> {
  const k = c.klub;
  const f = faktyKlubu(c.s, k);
  const rok = Math.max(f.zalozony ?? 1960, 1972) + los.int(0, 25);
  const imie = los.z(["Basi", "Zbyszka", "Krysi", "Heńka", "Gosi", "Staszka", "Ireny", "Mietka"]);
  return {
    klub: klubP(k.nazwa, k.miasto, "M"), klubD: klubP(k.nazwa, k.miasto, "D"), klubN: klubP(k.nazwa, k.miasto, "N"), klubMsBez: klubP(k.nazwa, k.miasto, "Ms"),
    miasto: k.miasto, wMiejscowosci: wMiescie(k.miasto), formacja: c.s.taktyka?.formacja,
    rokDawny: String(Math.min(rok, c.s.sezon - 8)), rokDawny2: String((Math.min(rok, c.s.sezon - 8) + 1) % 100).padStart(2, "0"),
    calaMiejscowosc: f.typMiejscowosci === "wies" ? "Cała wieś" : f.typMiejscowosci === "miasteczko" ? "Całe miasteczko" : "Całe osiedle",
    sklep: los.z([`sklepie u pani ${imie}`, "sklepie „Pod Lipą”", "sklepie na rogu", "kiosku przy przystanku", `piekarni u ${imie}`, "sklepie przy remizie"]),
    sponsor: los.z([`firmie ${slug(los.z(["Kow", "Now", "Mar", "Jan", "Wal", "Zbig", "Rys", "Stan"]))}-${los.z(SUFIKSY_FIRM)}`, `panu ${los.z(["Zbyszkowi", "Heniowi", "Markowi", "Jurkowi"])} z hurtowni`, "piekarni „Złoty Kłos”", "stacji paliw przy obwodnicy", "warsztatowi samochodowemu z ulicy Polnej"]),
  };
}

// ——— komentarze ———
type Kat = keyof typeof KOM;
const TON_KLUCZA = (kat: string, klucz: string, plus: boolean): Ton =>
  (["zachwyt", "plus", "neutralny", "ironia", "zawod", "zlosc", "humor", "troska"] as Ton[]).includes(klucz as Ton) ? (klucz as Ton)
    : klucz === "pozno" ? "zachwyt" : klucz === "sceptyk" || klucz === "rywal" ? (kat === "porazka" ? "humor" : kat === "wygrana" ? "plus" : "ironia")
    : klucz === "statystyk" ? "neutralny" : plus ? "plus" : "troska";

function wagaKlucza(a: Archetyp, klucz: string, nastroj: number): number {
  const W: Partial<Record<Archetyp, Record<string, number>>> = {
    optymista: { zachwyt: 4, plus: 4, troska: 3, humor: 1.5, neutralny: 0.5, zlosc: 0.1, ironia: 0.2 },
    malkontent: { ironia: 4, zlosc: 3, zawod: 3, troska: 1, plus: 0.5, sceptyk: 3 },
    statystyk: { neutralny: 6, statystyk: 5, plus: 1, zawod: 1 },
    taktyk: { neutralny: 5, zawod: 1.5, plus: 1, troska: 1 },
    weteran: { weteran: 6, plus: 1.5, troska: 1.5, zawod: 1 },
    memiarz: { humor: 6, ironia: 2 },
    lokalny: { lokalny: 6, plus: 2, humor: 1 },
    rodzina: { rodzina: 6, troska: 3, plus: 2 },
    rywal: { rywal: 10 },
    mlody: { zachwyt: 3, zlosc: 2, humor: 2, plus: 2, sceptyk: 2 },
    insider: { sceptyk: 1, troska: 2, neutralny: 2 },
    groundhopper: { neutralny: 2, humor: 2, plus: 2 },
    bufet: { humor: 3, plus: 3, troska: 2 },
  };
  const w = W[a]?.[klucz] ?? (["weteran", "lokalny", "rodzina", "rywal", "statystyk"].includes(klucz) ? 0 : 1);
  const n = nastroj < 40 && (klucz === "zlosc" || klucz === "ironia") ? 1.5 : nastroj > 65 && (klucz === "zachwyt" || klucz === "plus") ? 1.4 : 1;
  return w * n;
}

function komentarz(c: Ctx, los: Los, kat: Kat, sloty: Record<string, WartoscSlotu>, autor: Autor, plus: boolean, wymus?: string, dozwolone?: string[]): Komentarz | null {
  const pula = KOM[kat] ?? {};
  let klucze = Object.keys(pula).filter((k) => (!wymus || k === wymus) && (!dozwolone || wymus || dozwolone.includes(k)));
  if (!klucze.length) klucze = Object.keys(pula).filter((k) => !wymus || k === wymus);
  if (!klucze.length) return null;
  const nastroj = 50; // celowo stałe: tekst wpisu nie zmienia się wraz z późniejszymi nastrojami
  const g = gen(c, los, sloty);
  for (let proba = 0; proba < 4; proba++) {
    const klucz = los.wazone(klucze, (k) => wagaKlucza(autor.archetyp, k, nastroj) + 0.05);
    const t = g.jedno(pula[klucz] ?? []);
    if (!t || !bezpieczny(t)) continue;
    const ton = TON_KLUCZA(kat, klucz, plus);
    const tekst = stylizuj(t, autor, ton, los);
    if (c.teksty.has(tekst)) continue;
    c.teksty.add(tekst);
    return { autor, tekst, ton, polubienia: Math.round(los.f() * los.f() * Math.max(6, c.obserw / 60) * (ton === "zachwyt" || ton === "humor" ? 1.5 : 1)) };
  }
  return null;
}

function odpowiedz(c: Ctx, los: Los, na: Komentarz, sloty: Record<string, WartoscSlotu>, autor: Autor): Komentarz | null {
  const mecz = sloty.wynik != null;
  const rodzaj = na.ton === "zlosc" || na.ton === "ironia" || na.ton === "zawod" ? (autor.archetyp === "optymista" || autor.archetyp === "statystyk" ? "spor" : mecz && los.szansa(0.4) ? "info" : "zgoda")
    : mecz && los.szansa(0.3) ? "info" : "zgoda";
  const g = gen(c, los, { ...sloty, dopisek: los.z(DOPISKI) });
  const t = g.jedno(ODP[rodzaj]);
  if (!t || !bezpieczny(t)) return null;
  const ton: Ton = rodzaj === "spor" ? "plus" : na.ton;
  const tekst = `@${na.autor.nick.replace(/\s+/g, "_")} ${stylizuj(t, autor, ton, los)}`;
  if (c.teksty.has(tekst)) return null;
  c.teksty.add(tekst);
  return { autor, tekst, ton, polubienia: los.int(0, Math.max(2, Math.round(c.obserw / 400))) };
}

/** Komentarze pod wpisem: kilka osób, czasem kibic rywala, czasem krótka wymiana zdań. */
const DYSKUSJA = new Set(["wygrana", "porazka", "remis", "blamaz", "przeciek", "sklad"]);
function komentarze(c: Ctx, los: Los, kat: Kat, sloty: Record<string, WartoscSlotu>, o: { ile: number; plus: boolean; rywal?: Klub; pref?: Partial<Record<Archetyp, number>>; lokalnie?: boolean; dozwolone?: string[] }): Komentarz[] {
  const out: Komentarz[] = []; const uzyci = new Set<string>();
  for (let i = 0; i < o.ile; i++) {
    const zRywala = o.rywal && i > 0 && los.szansa(0.14) && KOM[kat]?.rywal;
    const a = zRywala ? autorRywala(c.s, c.ziarno, o.rywal!, los) : wybierzAutora(c.s, c.ziarno, c.klub, los, o.pref, uzyci, o.lokalnie);
    uzyci.add(a.klucz);
    const k = komentarz(c, los, kat, sloty, a, o.plus, zRywala ? "rywal" : undefined, o.dozwolone);
    if (!k) continue;
    if (out.length >= 1 && DYSKUSJA.has(kat) && !/\?\s*\S*$/.test(k.tekst) && los.szansa(0.3)) {
      const b = wybierzAutora(c.s, c.ziarno, c.klub, los, { statystyk: 2, optymista: 2, malkontent: 1.5 }, uzyci, o.lokalnie);
      const od = odpowiedz(c, los, k, sloty, b); if (od) k.odpowiedzi = [od];
    }
    out.push(k);
  }
  return out.sort((a, b) => b.polubienia - a.polubienia);
}

function nastrojPostu(ton: Ton, kom: Komentarz[]): number {
  const t = [WAGA_TONU[ton], ...kom.map((k) => WAGA_TONU[k.ton])];
  return t.reduce((a, b) => a + b, 0) / t.length;
}

function hashtagi(c: Ctx, los: Los, o: { rywal?: Klub; derby?: boolean; plus?: boolean | null; extra?: string[] }): string[] {
  const k = c.klub; const R = slug(rdzenKlubu(k));
  const t: string[] = [];
  if (o.rywal) t.push("#" + (slug(k.skrot || R).slice(0, 3) + slug(o.rywal.skrot || rdzenKlubu(o.rywal)).slice(0, 3)).toUpperCase());
  t.push(los.z([`#${R}`, `#${R}${slug(k.miasto)}`, `#Nasz${R}`, `#${R}NaZawsze`]));
  if (o.derby) t.push(`#Derby${slug(k.miasto)}`);
  const liga = faktyKlubu(c.s, k).ligaOgolna;
  if (los.szansa(0.5)) t.push("#" + slug(liga).replace(/^klasa/, "klasa"));
  if (o.plus === true && los.szansa(0.6)) t.push(los.z(["#3punkty", "#JedziemyDalej", "#TakSieGra", "#ZawszeRazem", "#Brawo"]));
  if (o.plus === false && los.szansa(0.5)) t.push(los.z(["#GlowaDoGory", "#ZawszeRazem", "#DoRoboty", "#WracamySilniejsi"]));
  if (nizszaLiga(k) && los.szansa(0.4)) t.push(los.z(["#PiłkaLokalna", "#NiższeLigi", "#Amatorka", "#SobotaNaBoisku"]).normalize("NFC"));
  for (const e of o.extra ?? []) t.push(e);
  return [...new Set(t)].slice(0, 5);
}

function polub(c: Ctx, los: Los, mnoz = 1) { return Math.round(c.obserw * (0.012 + los.f() * 0.03) * mnoz); }

function nowyPost(c: Ctx, los: Los, p: Omit<Post, "polubienia" | "udostepnienia" | "wplyw" | "miejsce"> & { miejsce?: string; wplywZ?: Record<string, number>; mnoz?: number }): Post {
  const polubienia = polub(c, los, p.mnoz ?? 1);
  const { wplywZ, mnoz: _m, ...reszta } = p;
  return { miejsce: PLATFORMA, ...reszta, polubienia, udostepnienia: Math.round(polubienia * (0.03 + los.f() * 0.08)), wplyw: { nastroj: nastrojPostu(p.ton, p.komentarze), zawodnicy: wplywZ ?? {} } };
}

const grupaLokalna = (k: Klub, ziarno: number) => {
  const los = new Los(ziarno, "grupa", k.id);
  const ms = miastoMs(k.miasto);
  return los.z([`grupa „${k.miasto} i okolice — mieszkańcy”`, `grupa „${k.miasto} — ogłoszenia i nie tylko”`, `grupa „Sąsiedzi — ${k.miasto}”`, `grupa „Kibice i mieszkańcy — ${k.miasto}”`, ...(ms ? [`grupa „Co słychać w ${ms}”`] : [])]);
};

// ——— mecz: sloty i wpisy ———
interface InfoMeczu { w: Wynik; kol: number; dom: boolean; my: number; oni: number; rywal: Klub; kat: "wygrana" | "porazka" | "remis" | "blamaz"; derby: boolean }

function infoMeczu(s: StanGry, w: Wynik, kol: number): InfoMeczu | null {
  const dom = w.dom === s.mojKlub;
  const rywal = s.kluby[dom ? w.gosc : w.dom]; if (!rywal) return null;
  const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  const kat = my > oni ? "wygrana" : my === oni ? "remis" : oni - my >= 3 ? "blamaz" : "porazka";
  const h = historiaKlubu(s, s.mojKlub);
  const derby = !!h?.rywalizacje.some((r) => r.klubId === rywal.id && r.km != null && r.km < 40) || rywal.miasto === s.kluby[s.mojKlub].miasto;
  return { w, kol, dom, my, oni, rywal, kat, derby };
}

function slotyMeczu(c: Ctx, los: Los, m: InfoMeczu): Record<string, WartoscSlotu> {
  const s = c.s, k = c.klub, w = m.w, R = m.rywal;
  const gole = (w.zdarzenia ?? []).filter((z) => z.typ === "gol" && z.klubId === s.mojKlub);
  const strz = gole.length ? s.zawodnicy[gole[gole.length - 1].zawodnikId] : undefined;
  const oc = [...(w.oceny ?? [])].sort((a, b) => b.ocena - a.ocena);
  const naj = oc[0] ? s.zawodnicy[oc[0].id] : undefined;
  const najg = oc.length > 3 && oc[oc.length - 1].ocena < 6.2 ? s.zawodnicy[oc[oc.length - 1].id] : undefined;
  const grali = new Set(oc.map((o) => o.id));
  const lawka = oc.length ? k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !grali.has(z.id) && z.kontuzja <= 0 && z.zawieszenie <= 0).sort((a, b) => b.umiej - a.umiej)[0] : undefined;
  const kadraSr = k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.umiej ?? 0), 0) / Math.max(1, k.zawodnicy.length);
  const lawkaOk = lawka && lawka.umiej >= kadraSr + 4 ? lawka : undefined;
  const pozno = gole.find((z) => z.min >= 85);
  const st = w.staty; const ja = m.dom ? 0 : 1;
  const statystyka = st && k.poziom <= 5 ? `${st.pos[ja]}% posiadania, ${st.strz[ja]} ${odmL(st.strz[ja], "strzał", "strzały", "strzałów")}${st.celne ? ` (celnych ${st.celne[ja]})` : ""} przy ${st.strz[1 - ja]} rywala` : null;
  const nast = nastepnyMecz(s, m.kol + 1);
  return {
    ...slotyKlubu(c, los),
    rywal: klubP(R.nazwa, R.miasto, "M"), rywalD: klubP(R.nazwa, R.miasto, "D"), rywalN: klubP(R.nazwa, R.miasto, "N"), rywalB: klubP(R.nazwa, R.miasto, "B"),
    wynik: `${m.my}:${m.oni}`, my: m.my, oni: m.oni,
    strzelec: strz?.nazwisko, najlepszy: naj?.nazwisko, najgorszy: najg?.nazwisko, lawka: lawkaOk?.nazwisko, lawkaN: lawkaOk ? nazwiskoP(lawkaOk.nazwisko, "N") : null,
    minuta: pozno?.min, statystyka, nastepny: nast ? nast.rywal.nazwa : null, miejsce: miejsceWTabeli(s, m.kol)?.miejsce,
    typ: nast ? typWyniku(los, s, nast.rywal) : null,
  };
}

function nastepnyMecz(s: StanGry, kol: number): { rywal: Klub; dom: boolean; kol: number } | null {
  const l = s.ligi[s.kluby[s.mojKlub].poziom - 1];
  const para = l?.terminarz[kol]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!para) return null;
  const dom = para[0] === s.mojKlub; const r = s.kluby[dom ? para[1] : para[0]];
  return r ? { rywal: r, dom, kol } : null;
}

function typWyniku(los: Los, s: StanGry, r: Klub): string {
  const my = s.kluby[s.mojKlub]; const roz = (my.renoma - r.renoma) * 3 + (los.f() - 0.45) * 2.2;
  const a = cl(Math.round(1.3 + roz * 0.6 + los.f()), 0, 5), b = cl(Math.round(1.1 - roz * 0.5 + los.f() * 0.9), 0, 4);
  return los.szansa(0.25) && a !== b ? `${Math.max(a, b)}:${Math.min(a, b)} dla ${a > b ? "nas" : "nich"}` : `${a}:${b}`;
}

/** Uproszczona tabela (punkty, bramki) — tylko do komentarzy kibiców; pełne kryteria PZPN są w swiat.tabelaLigi. */
function tabelaProsta(l: StanGry["ligi"][number], doKol = Infinity) {
  const t = new Map(l.kluby.map((id) => [id, { klubId: id, pkt: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0 }]));
  for (const [i, kol] of l.wyniki.entries()) if (i <= doKol) for (const w of kol) {
    if (w.anulowany) continue; const d = t.get(w.dom), g = t.get(w.gosc); if (!d || !g) continue;
    d.bz += w.gd; d.bs += w.gg; g.bz += w.gg; g.bs += w.gd;
    if (w.gd > w.gg) { d.w++; g.p++; d.pkt += 3; } else if (w.gd < w.gg) { g.w++; d.p++; g.pkt += 3; } else { d.r++; g.r++; d.pkt++; g.pkt++; }
  }
  return [...t.values()].sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz);
}

function miejsceWTabeli(s: StanGry, doKol = Infinity): { miejsce: number; pkt: number; bilans: string; druzyn: number; lider: boolean } | null {
  const l = s.ligi[s.kluby[s.mojKlub].poziom - 1]; if (!l) return null;
  const t = tabelaProsta(l, doKol); const i = t.findIndex((x) => x.klubId === s.mojKlub); if (i < 0) return null;
  const x = t[i];
  return { miejsce: i + 1, pkt: x.pkt, bilans: `${x.w}-${x.r}-${x.p}`, druzyn: t.length, lider: i === 0 };
}

function postyMeczu(c: Ctx, m: InfoMeczu): Post[] {
  const s = c.s, k = c.klub, w = m.w;
  const id = `mecz:${s.sezon}:${m.kol}:${w.dom}:${w.gosc}`;
  const los = new Los(c.ziarno, id);
  const sl = slotyMeczu(c, los, m);
  const plus = m.kat === "wygrana" ? true : m.kat === "remis" ? null : false;
  const baza = (s.sezon * 100 + m.kol) * 100;
  const godzKoniec = `${los.int(17, 21)}:${String(los.int(0, 59)).padStart(2, "0")}`;
  const out: Post[] = [];
  // 1) profil klubu: wynik
  const gole = (w.zdarzenia ?? []).filter((z) => z.typ === "gol" && z.klubId === s.mojKlub);
  const strzelcyLinia = gole.length ? `⚽ ${gole.map((z) => `${s.zawodnicy[z.zawodnikId]?.nazwisko ?? "?"} ${z.min}'`).join(", ")}\n` : "";
  const dk = s.kluby[w.dom], gk = s.kluby[w.gosc];
  const nast = nastepnyMecz(s, m.kol + 1);
  c = swiezy(c);
  const g = gen(c, los, { ...sl, wynikPelny: `${dk.nazwa} ${w.gd}:${w.gg} ${gk.nazwa}`, zKomentarzem: () => g.jedno(POST.komWyniku),
    zwyciestwoOpis: m.my - m.oni >= 3 ? "Wysokie zwycięstwo" : m.my > m.oni ? "Zwycięstwo" : null, nastepnyPelny: nast ? `${nast.dom ? k.nazwa : nast.rywal.nazwa} — ${nast.dom ? nast.rywal.nazwa : k.nazwa}` : null });
  const kat = m.kat === "blamaz" ? "blamaz" : m.kat;
  const tekst = [g.jedno(nizszaLiga(k) ? POST.wynikKlubNisko : POST.wynikKlub) ?? `${dk.nazwa} ${w.gd}:${w.gg} ${gk.nazwa}`, strzelcyLinia.trim(), g.jedno(POST.wynikStopka) ?? ""].filter(Boolean).join("\n");
  const ileK = cl(Math.round(3 + Math.log10(c.obserw + 10) * 1.3 + los.f() * 3 + (m.derby ? 2 : 0)), 3, 11);
  const kom = komentarze(c, los, kat, sl, { ile: ileK, plus: plus !== false, rywal: m.rywal });
  if (sl.minuta && plus) { const a = wybierzAutora(s, c.ziarno, k, los, { mlody: 2, optymista: 2 }); const x = komentarz(c, los, "wygrana", sl, a, true, "pozno"); if (x) kom.unshift(x); }
  const wplyw: Record<string, number> = {};
  const oc = [...(w.oceny ?? [])].sort((a, b) => b.ocena - a.ocena);
  if (oc[0] && oc[0].ocena >= 7) wplyw[oc[0].id] = 1;
  if (oc.length > 3 && oc[oc.length - 1].ocena < 5.5 && kom.some((x) => sl.najgorszy && x.tekst.includes(String(sl.najgorszy)))) wplyw[oc[oc.length - 1].id] = -1;
  out.push(nowyPost(c, los, { id, typ: "wynik", autor: autorKlub(s, k), tekst: stylizuj(tekst, autorKlub(s, k), plus ? "zachwyt" : "neutralny", los), hashtagi: hashtagi(c, los, { rywal: m.rywal, derby: m.derby, plus }),
    komentarze: kom, sezon: s.sezon, kolejka: m.kol, kiedy: `${DNI[5]} ${godzKoniec}`, porzadek: baza + 50, ton: plus ? "zachwyt" : plus === null ? "neutralny" : "zawod", wplywZ: wplyw, mnoz: m.derby ? 1.8 : 1 }));
  // 2) noty kibiców (ankieta na profilu)
  if (oc.length >= 6) out.push(postNot(c, los, m, sl, baza + 55));
  // 3) mem
  if (los.szansa(m.derby ? 0.7 : 0.4)) { const p = postMem(c, los, m.kat === "blamaz" ? "porazka" : m.kat, sl, `${id}:mem`, m.kol, baza + 57); if (p) out.push(p); }
  // 4) zawodnik o meczu (strzelec po wygranej / kapitan po porażce)
  const autorZ = plus && gole.length ? s.zawodnicy[gole[0].zawodnikId] : (s.kapitan && s.zawodnicy[s.kapitan]?.klubId === k.id ? s.zawodnicy[s.kapitan] : undefined);
  if (autorZ && los.szansa(k.poziom <= 5 ? 0.75 : 0.45)) { const p = postZawodnika(c, los, autorZ, plus ? "gol" : plus === null ? "remis" : "porazka", m.kol, baza + 60, sl); if (p) out.push(p); }
  // 5) skład: gwiazda na ławce / debiut młodzieżowca
  if (sl.lawka && los.szansa(0.85)) {
    const a = wybierzAutora(s, c.ziarno, k, los, { malkontent: 2, taktyk: 2, mlody: 1.5 });
    const t = gen(c, los, sl).jedno(POST.sklad);
    if (t && bezpieczny(t)) out.push(nowyPost(c, los, { id: `${id}:sklad`, typ: "sklad", autor: a, tekst: stylizuj(t, a, "troska", los), hashtagi: hashtagi(c, los, {}), komentarze: komentarze(c, los, "sklad", sl, { ile: los.int(2, 5), plus: false }),
      sezon: s.sezon, kolejka: m.kol, kiedy: `${DNI[6]} ${los.int(9, 22)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: baza + 62, ton: "troska", mnoz: 0.5 }));
  }
  const deb = oc.map((o) => s.zawodnicy[o.id]).find((z) => z && z.wiek <= 20 && z.mecze <= 1 && z.klubId === k.id);
  if (deb) {
    const a = wybierzAutora(s, c.ziarno, k, los, { rodzina: 2, weteran: 2, optymista: 2, lokalny: 2 }, new Set(), nizszaLiga(k));
    const sl2 = { ...sl, debiut: deb.nazwisko, debiutD: (() => { const i = imieP(deb.imie, "D"), n = nazwiskoP(deb.nazwisko, "D"); return i && n ? `${i} ${n}` : null; })(), wiekDebiut: `${deb.wiek} ${odmL(deb.wiek, "rok", "lata", "lat")}` };
    const t = gen(c, los, sl2).jedno(POST.debiut);
    if (t) out.push(nowyPost(c, los, { id: `${id}:debiut`, typ: "sklad", autor: a, tekst: stylizuj(t, a, "zachwyt", los), hashtagi: hashtagi(c, los, { extra: ["#Wychowanek"] }), komentarze: komentarze(c, los, "sklad", sl2, { ile: los.int(2, 4), plus: true, pref: { optymista: 3, rodzina: 2 } }).filter((x) => x.ton !== "zlosc"),
      sezon: s.sezon, kolejka: m.kol, kiedy: `${DNI[6]} ${los.int(9, 21)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: baza + 61, ton: "zachwyt", wplywZ: { [deb.id]: 1 }, mnoz: 0.7 }));
  }
  return out;
}

const KOM_NOTY = {
  wys: { BR: ["parady jak z telewizji", "uratował wynik", "pewny jak skała", "wszystko wyłapał"], OBR: ["ściana", "nie przepuścił nikogo", "wygrał każdy pojedynek", "spokój i pewność"], POM: ["mózg drużyny", "był wszędzie", "rozdawał piłki jak chciał", "motor napędowy"], NAP: ["zabójczy", "zawsze tam, gdzie trzeba", "postrach obrońców", "gol i dużo pracy"] },
  sr: ["poprawnie", "solidnie", "bez fajerwerków", "swoje zrobił", "przyzwoicie", "bez błędów, bez szału", "rzemieślniczo"],
  nis: ["słabszy dzień", "do poprawy", "mało widoczny", "nie jego mecz", "zgubiony momentami", "stać go na więcej"],
};
function postNot(c: Ctx, los: Los, m: InfoMeczu, sl: Record<string, WartoscSlotu>, porz: number): Post {
  const s = c.s;
  const gole = new Set((m.w.zdarzenia ?? []).filter((z) => z.typ === "gol" && z.klubId === s.mojKlub).map((z) => z.zawodnikId));
  const noty: NotaKibicow[] = [...(m.w.oceny ?? [])].map((o) => {
    const z = s.zawodnicy[o.id];
    const bias = (gole.has(o.id) ? 0.4 : 0) + (z?.wychowanek === c.klub.nazwa ? 0.2 : 0) + (los.f() - 0.5) * 0.8 + (m.kat === "wygrana" ? 0.2 : m.kat === "remis" ? 0 : -0.3);
    const nota = cl(Math.round((o.ocena + bias) * 2) / 2, 1, 10);
    const poz = (z?.poz ?? "POM") as keyof typeof KOM_NOTY.wys;
    const komentarz = nota >= 7.5 ? los.z(KOM_NOTY.wys[poz]) : nota >= 5.5 ? los.z(KOM_NOTY.sr) : los.z(KOM_NOTY.nis);
    return { id: o.id, nazwisko: z ? z.nazwisko : "?", nota, komentarz };
  }).sort((a, b) => b.nota - a.nota);
  const glosy = Math.round(c.obserw * (0.02 + los.f() * 0.04)) + 8;
  const a = autorKlub(s, c.klub);
  const t = gen(c, los, sl).jedno(["📊 [Noty kibiców|Wasze oceny|Oceny od trybun] po meczu z {rywalN} [— głosowało {glosy} osób|({glosy} głosów)]. [Zgadzacie się?|Kto zasłużył na więcej?|Zawodnik meczu według Was: {mvp}!]", "📊 [Noty kibiców po ostatnim meczu|Wasze oceny za ostatni mecz] ({glosy} głosów). [Zgadzacie się?|Zawodnik meczu według Was: {mvp}!]"].map((x) => x.replace("{glosy}", String(glosy)).replace("{mvp}", noty[0].nazwisko)))
    ?? `📊 Noty kibiców (${glosy} głosów)`;
  const kom = komentarze(c, los, m.kat === "blamaz" ? "blamaz" : m.kat, sl, { ile: los.int(2, 4), plus: m.kat === "wygrana", pref: { statystyk: 3, taktyk: 2, malkontent: 1.5 } });
  return nowyPost(c, los, { id: `mecz:${s.sezon}:${m.kol}:noty`, typ: "oceny", autor: a, tekst: t, noty, hashtagi: hashtagi(c, los, { rywal: m.rywal }), komentarze: kom, sezon: s.sezon, kolejka: m.kol,
    kiedy: `${DNI[6]} ${los.int(10, 13)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: porz, ton: "neutralny", mnoz: 0.6,
    ankieta: { pytanie: "Zawodnik meczu?", opcje: noty.slice(0, 3).map((n, i) => ({ tekst: n.nazwisko, proc: [52, 31, 17][i] + Math.round((los.f() - 0.5) * 12) })), glosy } });
}

function postMem(c: Ctx, los: Los, kat: "wygrana" | "porazka" | "remis" | "zapowiedz", sl: Record<string, WartoscSlotu>, id: string, kol: number, porz: number): Post | null {
  const g = gen(c, los, sl);
  const gora = g.jedno(MEMY.gora[kat]), dol = g.jedno(MEMY.dol[kat]);
  if (!gora || !dol) return null;
  const a = wybierzAutora(c.s, c.ziarno, c.klub, los, { memiarz: 12, mlody: 2 });
  const scena = los.z(MEMY.scena);
  const opis = gen(c, los, sl).jedno(["[Zrobiłem mema|Mem dnia|Musiałem|Nie mogłem się powstrzymać|Klasyka]"]) ?? "Mem dnia";
  return nowyPost(c, los, { id, typ: "mem", autor: a, tekst: stylizuj(opis, a, "humor", los), mem: { scena, gora, dol }, hashtagi: hashtagi(c, los, { extra: ["#memy"] }),
    komentarze: komentarze(c, los, "mem", sl, { ile: los.int(2, 5), plus: true, pref: { mlody: 3, memiarz: 2 } }), sezon: c.s.sezon, kolejka: kol,
    kiedy: `${DNI[kat === "zapowiedz" ? 3 : 6]} ${los.int(8, 23)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: porz, ton: "humor", mnoz: 1.3 });
}

const ZAW_POSTY: Record<string, string[]> = {
  gol: ["[Gol dla Was|Ta bramka jest dla kibiców|Dziękuję za doping|Ważne trzy punkty]! [Jedziemy dalej|Robimy swoje|Krok po kroku]💪", "[Co za atmosfera|Dziękuję wszystkim na trybunach|Świetny mecz całej drużyny]! [Do zobaczenia w następnej kolejce|Teraz pełna koncentracja na kolejnym meczu]."],
  remis: ["[Punkt szanujemy|Remis, ale walczyliśmy do końca]. [Dziękujemy za wsparcie|Gramy dalej]."],
  porazka: ["[Nie tak miało być|Bolesna porażka|Przepraszamy za ten wynik]. [Wrócimy silniejsi|Pracujemy dalej|Dziękujemy, że jesteście z nami mimo wszystko]."],
  kontuzja: ["[Kontuzja wyłączyła mnie na chwilę z gry|Krótka przerwa od boiska|Pech, ale tak bywa]. [Wrócę silniejszy|Pracuję, żeby wrócić jak najszybciej]! [Dzięki za wszystkie wiadomości|Dziękuję za wsparcie]🙏"],
  przyjscie: ["[Nowy rozdział|Nowe wyzwanie|Czas na nowy etap]. [Dziękuję za zaufanie|Nie mogę się doczekać pierwszego meczu], {klub}! [Do zobaczenia na boisku|Widzimy się na stadionie]."],
};
function postZawodnika(c: Ctx, los: Los, z: Zawodnik, rodzaj: string, kol: number, porz: number, sl: Record<string, WartoscSlotu>): Post | null {
  const a = autorZawodnik(c.s, z);
  const obcy = z.kraj && z.kraj !== "Polska" && (z.polski ?? 30) < 40;
  let t = gen(c, los, sl).jedno(ZAW_POSTY[rodzaj] ?? []);
  if (!t) return null;
  if (obcy) t = los.z(["Thank you fans! ", "Grazie! ", "Thanks for support! ", "Obrigado! "]) + los.z(["Dziękuję! 🙏", "Dziękuję kibice!", "Dobra drużyna! 💪"]);
  const kom = komentarze(c, los, rodzaj === "kontuzja" ? "kontuzja" : rodzaj === "przyjscie" ? "przyjscie" : rodzaj === "gol" ? "wygrana" : rodzaj === "porazka" ? "porazka" : "remis",
    { ...sl, zdrowiejKto: `, ${z.imie}` }, { ile: los.int(2, 5), plus: rodzaj !== "porazka", pref: { optymista: 3, rodzina: 2, mlody: 2 }, dozwolone: rodzaj === "porazka" ? ["troska", "weteran", "rodzina"] : rodzaj === "gol" ? ["zachwyt", "plus", "humor", "rodzina", "lokalny"] : undefined }).filter((x) => x.ton !== "zlosc");
  return nowyPost(c, los, { id: `zaw:${z.id}:${c.s.sezon}:${kol}:${rodzaj}`, typ: "zawodnik", autor: a, tekst: stylizuj(t, a, "plus", los), hashtagi: hashtagi(c, los, {}),
    komentarze: kom, sezon: c.s.sezon, kolejka: kol, kiedy: `${DNI[rodzaj === "kontuzja" ? 2 : 6]} ${los.int(9, 23)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: porz, ton: "plus", mnoz: 0.5 + z.umiej / 120, wplywZ: { [z.id]: 1 } });
}

export function autorZawodnik(s: StanGry, z: Zawodnik): Autor {
  const k = z.klubId ? s.kluby[z.klubId] : s.kluby[s.mojKlub];
  const a = autorKibic(s, 0, k, haszDna(z.id) % 1000, "mlody");
  return { ...a, klucz: `zaw:${z.id}`, nick: `${z.imie} ${z.nazwisko}`, podpis: `${POZ[z.poz]?.[0] ?? "zawodnik"} ${k?.nazwa ?? ""}${z.numer ? ` · #${z.numer}` : ""}`, imie: z.imie, nazwisko: z.nazwisko, plec: "M", wiek: z.wiek, dna: z.dna ?? a.dna, awatar: "⚽", oficjalny: true, weryfikowany: (k?.poziom ?? 9) <= 3 || !!z.reprezentant,
    styl: { ...a.styl, bezOgonkow: false, caps: false, male: false } };
}

// ——— zapowiedź ———
function postZapowiedzi(c: Ctx, kol: number): Post[] {
  const s = c.s, k = c.klub; const n = nastepnyMecz(s, kol); if (!n) return [];
  const id = `zap:${s.sezon}:${kol}:${n.rywal.id}`; const los = new Los(c.ziarno, id);
  const l = s.ligi[k.poziom - 1];
  const gosp = n.dom ? k : n.rywal;
  const godz = los.z(gosp.poziom <= 1 ? ["15:00", "17:30", "20:15", "12:30"] : gosp.poziom <= 3 ? ["12:40", "15:00", "17:30", "18:00"] : gosp.poziom <= 5 ? ["14:00", "15:00", "16:00", "17:00"] : ["11:00", "14:00", "15:00", "16:00", "17:00"]);
  const bilety = k.poziom <= 2 ? `Bilety w kasach i w sprzedaży internetowej od ${los.z([25, 30, 35, 40])} zł` : k.poziom <= 4 ? `Bilety po ${los.z([15, 20, 25])} zł, ulgowe taniej` : k.poziom <= 6 ? `Wejściówki po ${los.z([5, 10])} zł, dzieci za darmo` : "Wstęp wolny";
  const h = historiaKlubu(s, k.id); const derby = !!h?.rywalizacje.some((r) => r.klubId === n.rywal.id && r.km != null && r.km < 40) || n.rywal.miasto === k.miasto;
  const sl: Record<string, WartoscSlotu> = { ...slotyKlubu(c, los), rywal: klubP(n.rywal.nazwa, n.rywal.miasto, "M"), rywalN: klubP(n.rywal.nazwa, n.rywal.miasto, "N"), rywalD: klubP(n.rywal.nazwa, n.rywal.miasto, "D"),
    godz, bilety: n.dom ? bilety : null, zapowiedzPara: n.dom ? `${k.nazwa} — ${n.rywal.nazwa}` : `${n.rywal.nazwa} — ${k.nazwa} (wyjazd)`, typ: () => typWyniku(los, s, n.rywal), wynik: null };
  const t = gen(c, los, sl).jedno(POST.zapowiedz) ?? `Najbliższy mecz: ${sl.zapowiedzPara}`;
  const a = autorKlub(s, k);
  const out: Post[] = [nowyPost(c, los, { id, typ: "zapowiedz", autor: a, tekst: stylizuj(t, a, "plus", los), hashtagi: hashtagi(c, los, { rywal: n.rywal, derby }), komentarze: komentarze(c, los, "zapowiedz", sl, { ile: los.int(3, 7), plus: true, rywal: n.rywal }),
    sezon: s.sezon, kolejka: kol, kiedy: `${DNI[4]} ${los.int(12, 20)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: (s.sezon * 100 + kol) * 100 + 10, ton: "plus", mnoz: derby ? 1.6 : 0.9,
    ankieta: (() => { const p1 = cl(Math.round(45 + (k.renoma - n.rywal.renoma) * 60 + (n.dom ? 8 : -5) + (los.f() - 0.5) * 10), 12, 80); const p2 = cl(Math.round((100 - p1) * (0.45 + los.f() * 0.15)), 5, 60); return { pytanie: "Jaki wynik?", opcje: [{ tekst: `Wygrana ${klubP(k.nazwa, k.miasto, "D") ?? "nasza"}`.replace(/^Wygrana nasza$/, "Nasza wygrana"), proc: p1 }, { tekst: "Remis", proc: p2 }, { tekst: `Wygrana ${klubP(n.rywal.nazwa, n.rywal.miasto, "D") ?? "rywala"}`, proc: Math.max(0, 100 - p1 - p2) }], glosy: Math.round(c.obserw * 0.03 * (0.6 + los.f())) + 5 }; })() })];
  if (derby && los.szansa(0.6)) { const m = postMem(c, los, "zapowiedz", sl, `${id}:mem`, kol, (s.sezon * 100 + kol) * 100 + 12); if (m) out.push(m); }
  return out;
}

// ——— transfery ———
function postTransferu(c: Ctx, t: WpisTransferu, przyszedl: boolean, nr: number): Post | null {
  const s = c.s, k = c.klub;
  if (!przyszedl && (t.t === "powrot" && t.od === k.nazwa)) return null;
  const id = `tr:${t.s}:${t.z}:${przyszedl ? "in" : "out"}:${t.t}`; const los = new Los(c.ziarno, id);
  const kol = /^(\d+)\. kolejka/.exec(t.d ?? "")?.[1]; const kolejka = kol ? Number(kol) - 1 : 0;
  const zKlub = (n?: string) => (n ? Object.values(s.kluby).find((x) => x.nazwa === n) : undefined);
  const odK = zKlub(t.od);
  const [imie] = t.n.split(" ");
  const sl: Record<string, WartoscSlotu> = { ...slotyKlubu(c, los), imieNazwisko: t.n, imieKrotko: imie, pozycja: POZ[t.p]?.[0], pozycjaB: POZ[t.p]?.[1], wiek: t.w, rocznik: rokOd(s, t.w),
    odKlubu: przyszedl ? (t.od ? ` (poprzednio: ${t.od})` : t.t === "akademia" ? " (z naszej akademii)" : "") : "", odKlubMs: odK ? klubP(odK.nazwa, odK.miasto, "Ms") : null,
    doKlub: t.do, doKlubD: t.do ? dopKlubu(t.do) : null, kwota: kwotaTxt(t.k), opisTypu: OPIS_TYPU[t.t] };
  const tekst = gen(c, los, sl).jedno(przyszedl ? POST.przyjscie : POST.odejscie);
  if (!tekst) return null;
  const sr = k.zawodnicy.reduce((a, id2) => a + (s.zawodnicy[id2]?.umiej ?? 0), 0) / Math.max(1, k.zawodnicy.length);
  const mocny = t.u >= sr + 3;
  const a = autorKlub(s, k);
  const kom = komentarze(c, los, przyszedl ? "przyjscie" : "odejscie", sl, { ile: los.int(2, 6), plus: przyszedl ? mocny || los.szansa(0.5) : false, pref: przyszedl ? { statystyk: 2, malkontent: mocny ? 0.5 : 2 } : { weteran: 2, optymista: 2 } });
  const ton: Ton = przyszedl ? (mocny ? "zachwyt" : "plus") : "troska";
  const z = s.zawodnicy[t.z];
  const out = nowyPost(c, los, { id, typ: przyszedl ? "przyjscie" : "odejscie", autor: a, tekst: stylizuj(tekst, a, ton, los), hashtagi: hashtagi(c, los, { extra: przyszedl ? [los.z(["#Witamy", "#NowyZawodnik", "#Transfer"])] : ["#Dziękujemy"] }),
    komentarze: kom, sezon: t.s, kolejka, kiedy: `${DNI[los.int(0, 4)]} ${los.int(9, 20)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: (t.s * 100 + kolejka) * 100 + 20 + (nr % 9), ton, mnoz: przyszedl && mocny ? 1.4 : 0.9,
    wplywZ: z && przyszedl ? { [z.id]: 1 } : {} });
  return out;
}
const rokOd = (s: StanGry, wiek: number) => String((s.sezon >= 2000 ? s.sezon : 2025) - wiek);

// ——— przecieki z rozmów i prasa ———
function postPrzecieku(c: Ctx, e: Echo): Post | null {
  if (!PLOTKI[e.t]) return null;
  const s = c.s; const zid = e.z.startsWith("z:") ? e.z.slice(2) : ""; const z = s.zawodnicy[zid];
  const [imie, ...naz] = e.im.split(" "); const nazwisko = naz.join(" ");
  const id = `plotka:${e.z}:${e.t}:${e.k}`; const los = new Los(c.ziarno, id);
  const p = (pp: "D" | "B" | "C" | "N") => { const a = imieP(z?.imie ?? imie, pp), b = nazwiskoP(z?.nazwisko ?? nazwisko, pp); return a && b ? `${a} ${b}` : null; };
  const sl: Record<string, WartoscSlotu> = { ...slotyKlubu(c, los), im: e.im, imD: () => p("D"), imB: () => p("B"), imC: () => p("C"), imN: () => p("N") };
  const g = gen(c, los, { ...sl, plotka: () => g.jedno(PLOTKI[e.t]) });
  const t = g.jedno(POST.przeciek);
  if (!t || !bezpieczny(t)) return null;
  const a = wybierzAutora(s, c.ziarno, c.klub, los, { insider: 30, mlody: 1 });
  const kol = e.k % 100; const sez = Math.floor(e.k / 100);
  return nowyPost(c, los, { id, typ: "przeciek", autor: a, tekst: stylizuj(t, a, "neutralny", los), hashtagi: hashtagi(c, los, { extra: [los.z(["#plotki", "#SzatniaMówi", "#nieoficjalnie"])] }),
    komentarze: komentarze(c, los, "przeciek", sl, { ile: los.int(3, 6), plus: e.t === "pochwala" || e.t === "kapitan" || e.t === "przeprosiny", pref: { malkontent: 2, statystyk: 1 } }),
    sezon: sez, kolejka: kol, kiedy: `${DNI[los.int(1, 4)]} ${los.int(19, 23)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: e.k * 100 + 30, ton: e.t === "awantura" || e.t === "transfer" || e.t === "zlamana" ? "troska" : "neutralny",
    mnoz: 1.2, wplywZ: z ? { [z.id]: e.t === "pochwala" || e.t === "kapitan" ? 1 : e.t === "awantura" || e.t === "zlamana" ? -1 : 0 } : {} });
}

const PRAWDZIWE_MEDIA = /\b(Przegląd Sportowy|Sport\.pl|Weszło|Meczyki|Facebook|TVP|Polsat|Canal|Onet|WP\.pl|Interia)\b/i;
function postPrasy(c: Ctx, a: { sezon: number; kolejka: number; gazeta: string; tytul: string }, nr: number): Post | null {
  if (PRAWDZIWE_MEDIA.test(a.gazeta) || PRAWDZIWE_MEDIA.test(a.tytul) || !bezpieczny(a.tytul)) return null;
  const id = `prasa:${a.sezon}:${a.kolejka}:${haszDna(a.tytul)}`; const los = new Los(c.ziarno, id);
  const autor = wybierzAutora(c.s, c.ziarno, c.klub, los, { weteran: 2, taktyk: 2, statystyk: 2 });
  const t = gen(c, los, {}).jedno(POST.prasa) ?? "👇";
  const sl = slotyKlubu(c, los);
  return nowyPost(c, los, { id, typ: "prasa", autor, tekst: stylizuj(t, autor, "neutralny", los), udostepniono: `${a.gazeta}: „${a.tytul}”`, hashtagi: hashtagi(c, los, {}),
    komentarze: komentarze(c, los, "prasa", sl, { ile: los.int(1, 4), plus: true }), sezon: a.sezon, kolejka: a.kolejka, kiedy: `${DNI[los.int(0, 3)]} ${los.int(7, 22)}:${String(los.int(0, 59)).padStart(2, "0")}`,
    porzadek: (a.sezon * 100 + a.kolejka) * 100 + 35 + (nr % 5), ton: "neutralny", mnoz: 0.6 });
}

// ——— kronika, tabela, kontuzje, rywal, lokalne ———
function postKroniki(c: Ctx, w: ReturnType<typeof wpisyKlubu>[number]): Post | null {
  if (!["jubileuszM", "jubileuszG", "jubileuszK", "rekordM", "rekordG", "rekordW", "rocznica", "seria", "lider", "awans", "mistrz", "debiut", "powrot", "tradycja"].includes(w.t)) return null;
  const tx = tekstWpisu(c.s, w); if (PRAWDZIWE_MEDIA.test(tx.naglowek + tx.medium)) return null;
  const id = `kron:${w.s}:${w.kol}:${w.t}:${w.n}:${String(w.d.z ?? w.d.n ?? "")}`; const los = new Los(c.ziarno, id);
  const autor = los.szansa(0.5) ? autorKlub(c.s, c.klub) : wybierzAutora(c.s, c.ziarno, c.klub, los, { weteran: 3, statystyk: 3 });
  const t = gen(c, los, {}).jedno(POST.kronika) ?? "👇";
  return nowyPost(c, los, { id, typ: "kronika", autor, tekst: stylizuj(t, autor, "zachwyt", los), udostepniono: `${tx.ikona} ${tx.medium}: „${tx.naglowek}”`, hashtagi: hashtagi(c, los, { extra: ["#historia"] }),
    komentarze: komentarze(c, los, "kronika", slotyKlubu(c, los), { ile: los.int(2, 5), plus: true, pref: { weteran: 3 } }), sezon: w.s, kolejka: Math.max(0, w.kol - 1), kiedy: `${DNI[los.int(0, 6)]} ${los.int(8, 22)}:${String(los.int(0, 59)).padStart(2, "0")}`,
    porzadek: (w.s * 100 + Math.max(0, w.kol - 1)) * 100 + 66, ton: "zachwyt", mnoz: w.w === 3 ? 1.5 : 0.8 });
}

function postTabeli(c: Ctx, kol: number): Post | null {
  const t = miejsceWTabeli(c.s, kol - 1); if (!t || kol < 3) return null;
  const id = `tab:${c.s.sezon}:${kol}`; const los = new Los(c.ziarno, id);
  const spadek = t.miejsce > t.druzyn - Math.max(2, Math.round(t.druzyn / 6));
  const kom = t.lider ? "Jesteśmy liderem! 🥇" : t.miejsce <= 3 ? "W czołówce, tak trzymać." : spadek ? "Strefa spadkowa — czas się obudzić." : t.miejsce <= t.druzyn / 2 ? "Górna połowa tabeli." : "Środek stawki, stać nas na więcej.";
  const a = wybierzAutora(c.s, c.ziarno, c.klub, los, { statystyk: 40 });
  const sl = { ...slotyKlubu(c, los), kol: kol, miejsce: ORD_MS[t.miejsce] ?? null, pkt: t.pkt, bilans: t.bilans, tabelaKomentarz: kom };
  const tx = gen(c, los, sl).jedno(POST.tabela); if (!tx) return null;
  const plus = t.lider || t.miejsce <= 3;
  return nowyPost(c, los, { id, typ: "tabela", autor: a, tekst: stylizuj(tx, a, plus ? "plus" : spadek ? "zawod" : "neutralny", los), hashtagi: hashtagi(c, los, {}),
    komentarze: komentarze(c, los, "tabela", sl, { ile: los.int(1, 4), plus, pref: { statystyk: 2, optymista: 2, malkontent: 2 }, dozwolone: plus ? ["plus", "neutralny"] : spadek ? ["zawod", "neutralny"] : ["neutralny", "zawod"] }),
    sezon: c.s.sezon, kolejka: kol - 1, kiedy: `${DNI[0]} ${los.int(7, 22)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: (c.s.sezon * 100 + kol - 1) * 100 + 80, ton: plus ? "plus" : spadek ? "zawod" : "neutralny", mnoz: 0.5 });
}

function postyKontuzji(c: Ctx): Post[] {
  const out: Post[] = [];
  for (const z of c.klub.zawodnicy.map((id) => c.s.zawodnicy[id]).filter((x) => x && x.kontuzja > 0)) {
    const id = `kont:${z.id}:${z.uraz?.od ?? z.urazy ?? 0}`; const los = new Los(c.ziarno, id);
    const tyg = Math.max(1, Math.round(z.kontuzja));
    const sl = { ...slotyKlubu(c, los), imieNazwisko: nz(z), uraz: z.uraz?.typ ?? "uraz", tyg: `${tyg} ${odmL(tyg, "tydzień", "tygodnie", "tygodni")}`, zdrowiejKto: los.szansa(0.5) ? `, ${z.imie}` : "" };
    const t = gen(c, los, sl).jedno(POST.kontuzja); if (!t) continue;
    const a = autorKlub(c.s, c.klub);
    const kolej = Math.max(0, c.s.kolejka - 1);
    out.push(nowyPost(c, los, { id, typ: "kontuzja", autor: a, tekst: stylizuj(t, a, "troska", los), hashtagi: hashtagi(c, los, {}), komentarze: komentarze(c, los, "kontuzja", sl, { ile: los.int(2, 5), plus: false, pref: { optymista: 2, rodzina: 3 } }),
      sezon: c.s.sezon, kolejka: kolej, kiedy: `${DNI[1]} ${los.int(10, 18)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: (c.s.sezon * 100 + kolej) * 100 + 70, ton: "troska", mnoz: 0.6 }));
    if (z.umiej >= 50 && los.szansa(0.5)) { const p = postZawodnika(c, los, z, "kontuzja", kolej, (c.s.sezon * 100 + kolej) * 100 + 71, sl); if (p) out.push(p); }
  }
  return out.slice(0, 4);
}

function postRywala(c: Ctx, kol: number): Post | null {
  const h = historiaKlubu(c.s, c.klub.id);
  const r = h?.rywalizacje.map((x) => c.s.kluby[x.klubId]).find((x) => x && x.id !== c.klub.id && c.s.ligi[x.poziom - 1]);
  if (!r) return null;
  const l = c.s.ligi[r.poziom - 1];
  const w = l.wyniki[kol]?.find((x) => x.dom === r.id || x.gosc === r.id); if (!w) return null;
  const ich = w.dom === r.id ? w.gd : w.gg, oni = w.dom === r.id ? w.gg : w.gd;
  if (ich > oni && c.s.kluby[w.dom === r.id ? w.gosc : w.dom]) {/* wygrana rywala — rzadziej */}
  const id = `rywal:${c.s.sezon}:${kol}:${r.id}`; const los = new Los(c.ziarno, id);
  if (!los.szansa(ich < oni ? 0.8 : 0.3)) return null;
  const przeciw = c.s.kluby[w.dom === r.id ? w.gosc : w.dom];
  const sl = { ...slotyKlubu(c, los), wynikRywala: `${nazwaK(w.dom, c)} ${w.gd}:${w.gg} ${nazwaK(w.gosc, c)}` };
  const t = gen(c, los, sl).jedno(POST.rywal); if (!t) return null;
  const a = wybierzAutora(c.s, c.ziarno, c.klub, los, { memiarz: 2, mlody: 3, malkontent: 1 });
  return nowyPost(c, los, { id, typ: "rywal", autor: a, tekst: stylizuj(t, a, "humor", los), hashtagi: hashtagi(c, los, { extra: [`#${slug(rdzenKlubu(r))}`] }),
    komentarze: komentarze(c, los, "rywal", sl, { ile: los.int(1, 4), plus: ich > oni, dozwolone: ich > oni ? ["plus"] : ["humor"] }), sezon: c.s.sezon, kolejka: kol, kiedy: `${DNI[6]} ${los.int(18, 23)}:${String(los.int(0, 59)).padStart(2, "0")}`,
    porzadek: (c.s.sezon * 100 + kol) * 100 + 68, ton: "humor", mnoz: 0.6 + (przeciw ? 0 : 0) });
}
const nazwaK = (id: string, c: Ctx) => c.s.kluby[id]?.nazwa ?? "?";

function postyLokalne(c: Ctx, kol: number): Post[] {
  const k = c.klub; if (!nizszaLiga(k) && faktyKlubu(c.s, k).typMiejscowosci === "miasto") return [];
  const out: Post[] = []; const grupa = grupaLokalna(k, c.ziarno);
  const ile = k.poziom >= 7 ? 2 : 1;
  for (let i = 0; i < ile; i++) {
    const id = `lok:${c.s.sezon}:${kol}:${i}`; const los = new Los(c.ziarno, id);
    if (!los.szansa(0.75)) continue;
    const n = nastepnyMecz(c.s, kol);
    const inne = c.s.ligi[k.poziom - 1]?.kluby.map((x) => c.s.kluby[x]).filter((x) => x && x.miasto !== k.miasto) ?? [];
    const sl: Record<string, WartoscSlotu> = { ...slotyKlubu(c, los), godz: los.z(["15:00", "16:00", "17:00", "11:00"]), okolica: inne.length ? miastoMs(los.z(inne).miasto) : null,
      wyjazdMiasto: null, nastepnyN: n && !n.dom ? klubP(n.rywal.nazwa, n.rywal.miasto, "N") : null };
    const g = gen(c, los, sl);
    const t = g.jedno([...LOKALNE, "[Czy ktoś jedzie w sobotę na mecz z {nastepnyN}?|Jedzie ktoś na wyjazd na mecz z {nastepnyN}?] [Szukam miejsca w aucie dla siebie i syna|Potrzebuję podwózki, zwrócę za paliwo]. [Dziękuję|Z góry dzięki]!"]);
    if (!t || !bezpieczny(t)) continue;
    const a = los.szansa(0.3) ? autorAdmin(c.s, c.ziarno, k) : wybierzAutora(c.s, c.ziarno, k, los, { lokalny: 4, bufet: 2, rodzina: 2, weteran: 1.5 }, new Set(), true);
    out.push(nowyPost(c, los, { id, typ: "lokalne", autor: a, miejsce: grupa, tekst: stylizuj(t, a, "plus", los), hashtagi: [], komentarze: komentarze(c, los, "lokalne", sl, { ile: los.int(1, 5), plus: true, pref: { lokalny: 4, bufet: 2, rodzina: 2 }, lokalnie: true }),
      sezon: c.s.sezon, kolejka: kol, kiedy: `${DNI[los.int(0, 4)]} ${los.int(7, 21)}:${String(los.int(0, 59)).padStart(2, "0")}`, porzadek: (c.s.sezon * 100 + kol) * 100 + 40 + i, ton: "plus", mnoz: 0.25 }));
  }
  return out;
}

// ——— API ———
export interface OpcjeKanalu { kolejek?: number; filtr?: TypPostu[] }

/** Kanał klubu gracza: najnowsze wpisy (od najnowszego). Deterministyczny dla danego stanu gry. */
export function kanalKlubu(s: StanGry, o: OpcjeKanalu = {}): Post[] {
  const klub = s.kluby[s.mojKlub]; if (!klub) return [];
  const ziarno = stanSwiata(s).ziarno;
  const c: Ctx = { s, ziarno, klub, pamiec: new PamiecFraz(4000), teksty: new Set(), obserw: obserwujacyKlubu(s, klub) };
  const ileKol = o.kolejek ?? 4;
  const posty: Post[] = [];
  const odKol = Math.max(0, s.kolejka - ileKol);
  const l = s.ligi[klub.poziom - 1];
  // chronologicznie: transfery sezonu, potem kolejki (zapowiedź → wynik → reszta), przecieki, prasa, kronika
  const { przyszli, odeszli } = transferyKlubu(s, klub.nazwa, s.sezon);
  const tr = [...przyszli.map((t) => [t, true] as const), ...odeszli.map((t) => [t, false] as const)].filter(([t]) => t.t !== "akademia" || przyszli.length < 4).slice(-8);
  tr.forEach(([t, p], i) => { const x = postTransferu(swiezy(c), t, p, i); if (x) posty.push(x); });
  for (let k = odKol; k <= s.kolejka; k++) {
    posty.push(...postyLokalne(swiezy(c), k));
    if (k < s.kolejka || !s.koniecSezonu) posty.push(...postZapowiedzi(swiezy(c), k));
    const w = l?.wyniki[k]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
    if (w && k < s.kolejka) { const m = infoMeczu(s, w, k); if (m) posty.push(...postyMeczu(swiezy(c), m)); const r = postRywala(swiezy(c), k); if (r) posty.push(r); }
    if (k === s.kolejka && k > 0) { const t = postTabeli(swiezy(c), k); if (t) posty.push(t); }
  }
  const pr = zapewnijPamiecRozmow(s);
  for (const e of pr.e.filter((x) => (x.pr ?? 0) >= 1 || ["awantura", "transfer", "kapitan", "podwyzka"].includes(x.t)).slice(-6)) { const p = postPrzecieku(swiezy(c), e); if (p) posty.push(p); }
  (s.prasa ?? []).filter((a) => a.sezon === s.sezon && a.kolejka >= odKol).slice(0, 4).forEach((a, i) => { const p = postPrasy(swiezy(c), a, i); if (p) posty.push(p); });
  for (const w of wpisyKlubu(s, klub.id).filter((x) => x.k === klub.id && x.s === s.sezon && x.kol >= odKol).slice(0, 4)) { const p = postKroniki(swiezy(c), w); if (p) posty.push(p); }
  posty.push(...postyKontuzji(swiezy(c)));
  const wynik = posty.filter((p) => !o.filtr || o.filtr.includes(p.typ)).sort((a, b) => b.porzadek - a.porzadek);
  return wynik;
}

/** Wpisy o jednym meczu (hak po meczu gracza — przed zapisaniem wyniku w tabeli). */
export function wpisyPoMeczu(s: StanGry, w: Wynik, kolejka = s.kolejka): Post[] {
  const klub = s.kluby[s.mojKlub]; if (!klub) return [];
  const c: Ctx = { s, ziarno: stanSwiata(s).ziarno, klub, pamiec: new PamiecFraz(2000), teksty: new Set(), obserw: obserwujacyKlubu(s, klub) };
  const m = infoMeczu(s, w, kolejka); if (!m) return [];
  return postyMeczu(swiezy(c), m);
}

/**
 * Hak po meczu Twojego klubu: lekki wpływ sieci na kibiców i zawodników + najlepsze komentarze do starego panelu
 * „Kibice w sieci” (s.social). Zaufanie kibiców ±0–2, morale wybranych zawodników ±1. Raz na kolejkę.
 */
export function poMeczuSpolecznosc(s: StanGry, w: Wynik): string | null {
  const st = stanSpolecznosci(s);
  const nr = s.sezon * 100 + s.kolejka;
  if (st.ost === nr) return null;
  st.ost = nr;
  const posty = wpisyPoMeczu(s, w);
  if (!posty.length) return null;
  const glowny = posty[0];
  const n = posty.reduce((a, p) => a + p.wplyw.nastroj, 0) / posty.length; // −1..1
  st.nastroj = Math.round(cl(st.nastroj + n * 9 + (50 - st.nastroj) * 0.12, 5, 95));
  st.hist.push(st.nastroj); if (st.hist.length > 40) st.hist.shift();
  const dz = Math.round(cl(n * 2.2, -2, 2));
  if (dz && s.zaufanieKibicow != null) s.zaufanieKibicow = cl(s.zaufanieKibicow + dz, 0, 100);
  const zm: Record<string, number> = {};
  for (const p of posty) for (const [id, v] of Object.entries(p.wplyw.zawodnicy)) zm[id] = cl((zm[id] ?? 0) + v, -1, 1);
  for (const [id, v] of Object.entries(zm)) { const z = s.zawodnicy[id]; if (z && v) z.morale = cl(z.morale + v, 0, 100); }
  const kom = posty.flatMap((p) => p.komentarze).sort((a, b) => b.polubienia - a.polubienia).slice(0, 4);
  s.social = [...kom.map((k) => ({ sezon: s.sezon, kolejka: s.kolejka, autor: k.autor.nick.replace(/\s+/g, "_"), tekst: k.tekst, serca: k.polubienia })), ...(s.social ?? [])].slice(0, 60);
  if (Math.abs(n) < 0.45) return null;
  return `📱 ${PLATFORMA}: ${n > 0 ? "kibice w sieci zachwyceni" : "w sieci burza po meczu"} — ${glowny.komentarze.length} komentarzy pod wpisem klubu${dz ? ` (zaufanie kibiców ${dz > 0 ? "+" : ""}${dz})` : ""}.`;
}

/** Profil klubu na platformie. */
export function profilKlubu(s: StanGry, klubId = s.mojKlub): ProfilKlubu {
  const k = s.kluby[klubId]; const ziarno = stanSwiata(s).ziarno; const los = new Los(ziarno, "profil", klubId);
  const st = stanSpolecznosci(s); const f = faktyKlubu(s, k);
  const n = klubId === s.mojKlub ? st.nastroj : 50;
  return {
    nazwa: k.nazwa, handle: handle(k.nazwa), obserwujacy: obserwujacyKlubu(s, k), nastroj: n,
    opisNastroju: n >= 75 ? "euforia" : n >= 60 ? "dobre nastroje" : n >= 42 ? "spokojnie" : n >= 28 ? "niepokój" : "burza w sieci",
    bio: `${los.z(["Oficjalny profil", "Profil klubu", "Tu kibicujemy razem —"])} ${k.nazwa} · ${f.ligaOgolna} · ${k.miasto}${f.zalozony ? ` · od ${f.zalozony}` : ""}${f.przydomek ? ` · „${f.przydomek}”` : ""}`,
    hashtag: `#${slug(rdzenKlubu(k))}`, grupaLokalna: nizszaLiga(k) || f.typMiejscowosci !== "miasto" ? grupaLokalna(k, ziarno) : undefined,
  };
}

/** Bazowa liczba obserwujących profil zawodnika (szczebel, umiejętności, wiek, reprezentant) — jedno źródło dla profili klubu
 *  i dla konta zawodnika w module rozgłosu (rozglos/media.ts dokłada do tego popularność z boiska). */
export function obserwujacyZawodnika(z: Pick<Zawodnik, "id" | "umiej" | "wiek" | "reprezentant">, poziom: number): number {
  const h = (haszDna(`obsZ:${z.id}`) % 1000) / 1000;
  const baza = [24000, 5200, 1500, 700, 320, 180, 110, 70, 45][Math.max(0, Math.min(8, poziom - 1))];
  return Math.round(baza * Math.pow(1.045, z.umiej - 50) * (z.wiek < 27 ? 1.3 : 0.9) * (z.reprezentant ? 3 : 1) * (0.4 + h * 1.4));
}

/** Profile zawodników klubu (obserwujący wg poziomu, umiejętności, wieku i statusu reprezentanta). */
export function profileZawodnikow(s: StanGry, klubId = s.mojKlub): ProfilZawodnikaSpol[] {
  const k = s.kluby[klubId];
  return k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => {
    const obs = obserwujacyZawodnika(z, k.poziom);
    const los = new Los("bioZ", z.id);
    const bio = [`${POZ[z.poz]?.[0] ?? "zawodnik"} ${k.nazwa}`, z.numer ? `#${z.numer}` : "", los.z(["⚽", "💪", "🙏", "", "Rodzina · piłka", "Dzień po dniu", "Praca, cierpliwość, gole"])].filter(Boolean).join(" · ");
    return { id: z.id, nazwa: `${z.imie} ${z.nazwisko}`, handle: handle(`${z.imie}${z.nazwisko}${z.numer ?? ""}`), bio, obserwujacy: obs, weryfikowany: k.poziom <= 3 || !!z.reprezentant };
  }).sort((a, b) => b.obserwujacy - a.obserwujacy);
}
