// Własny klub: gracz zakłada nowy klub i zgłasza go do wybranej ligi (zastępuje jedną z drużyn).
import { dopiszNaGre } from "./resetModulow";
import { BARWY_WLASNE } from "../data/barwy";
import { PRZYDOMKI } from "../data/przydomki";
import { GRUPY_KIBICOW } from "../data/grupyKibicow";
import { DERBY } from "../data/derby";
import { RENOMA_POZIOM } from "../data/renoma";
import { MIASTA, wspolrzedneMiasta } from "../data/miasta";
import { MIASTA_WOJ } from "../data/miastaWoj";
import { KADRA, nadajNumery, noweId, nowyZawodnik, terminarz } from "./swiat";
import { kasaStartu } from "./generatorFinansow/stawki";
import { STROJE_BRAMKARZY } from "../data/strojeBramkarzy";
import type { ProjektHerbu, StanGry, StrojBramkarskiWlasny, StrojPolaWlasny, TozsamoscKlubu, WlasnoscKlubu } from "./types";
import { STROJE_KLUBOW } from "../data/stroje";
import { wplywKlubu } from "./tworzenieKlubu";
import { FORMY, zastosujZakladanie, type ZakladanieKlubu } from "./zakladanieKlubu";

export interface OpcjeKlubu {
  nazwa: string;
  skrot: string;
  miasto: string;
  rokZalozenia: number;
  barwy: [string, string];
  stadion: string;
  pojemnosc: number;
  wlasciciel: WlasnoscKlubu;
  budzet: "skromny" | "sredni" | "bogaty";
  zastepujeId: string; // klub, którego miejsce w lidze zajmuje nowy klub (Ekstraklasa → okręgówka: stała liczba drużyn)
  dolacz?: boolean; // klasa A/B (C): klub DOCHODZI jako dodatkowa drużyna — grupa powiększa się o jeden zespół
  herbWlasny?: string; // wgrany plik herbu (data URI)
  herbProjekt?: ProjektHerbu;
  tozsamosc?: TozsamoscKlubu;
  akademia?: number; // 1–3 na start (więcej = mniej pieniędzy)
  murawa?: "podgrzewana" | "naturalna" | "sztuczna";
  oswietlenie?: boolean;
  strojeBramkarskie?: StrojBramkarskiWlasny[]; // projektant w kreatorze: 3 komplety bramkarskie (brak = generowane)
  strojePola?: StrojPolaWlasny[]; // 2.0.0: komplety domowy / wyjazdowy / trzeci z kreatora (brak = generowane z barw)
  zakladanie?: ZakladanieKlubu; // łatka 1.12: proces zakładania wg PZPN (forma prawna, obiekt, nabór kadry, sztab) — engine/zakladanieKlubu
  dna?: number; projekt?: Record<string, number>; // 2.0.0: DNA klubu i wartości kreatora (engine/tworzenieKlubu.projektKlubu)
}
/** Klasy A/B/C mają zmienną liczbę drużyn (nowe zgłoszenia do ZPN) — tam nowy klub dołącza, a nie zastępuje. */
export const ligaOtwarta = (nazwaLigi: string) => /klasa [ABC]\b|[ABC] klasa|klasa-[abc]|kl\. [ABC]/i.test(nazwaLigi);

/** Łatka 1.3: miejscowość wpisana przez gracza (często wieś spoza bazy miejscowości) nie miała współrzędnych — odległości
 *  liczyły się wtedy od domyślnego środka mapy, więc nowy klub z klasy B/C płacił za każdy wyjazd jak za trasę przez pół
 *  Polski (kilka tysięcy zł w pierwszych tygodniach → kasa pod kreską). Bez współrzędnych klub dostaje środek swojej grupy
 *  (średnia miejscowości rywali z ligi) — deterministycznie, także po wczytaniu zapisu. */
export function zakotwiczMiejscowosc(s: StanGry, klubId: string): void {
  const k = s.kluby[klubId]; if (!k?.miasto || wspolrzedneMiasta(k.miasto, k.woj)) return;
  const liga = s.ligi.find((l) => l.kluby.includes(klubId));
  const pkt = (liga?.kluby ?? []).filter((id) => id !== klubId).map((id) => s.kluby[id]).filter(Boolean)
    .map((r) => wspolrzedneMiasta(r.miasto, r.woj)).filter((w): w is [number, number] => !!w);
  if (!pkt.length) return;
  const w: [number, number] = [pkt.reduce((a, x) => a + x[0], 0) / pkt.length, pkt.reduce((a, x) => a + x[1], 0) / pkt.length];
  if (k.woj) dopiszNaGre(MIASTA_WOJ, `${k.woj}|${k.miasto}`, w); else dopiszNaGre(MIASTA, k.miasto, w); // łatka 1.14: tylko na czas tej gry
}

/** Sprzęt na sezon i polisa OC pobierane w 1. kolejce (realia5.ts #129, #135) — tu tylko do wyliczenia poduszki startowej. */
const SPRZET_START = [0, 90000, 45000, 22000, 9000, 5000, 3200, 2200, 1500, 1100];
/** Łatka 1.3: nowy klub z najniższych klas zaczynał z kasą mniejszą niż wydatki pierwszych tygodni (sprzęt, OC, wpisowe,
 *  murawa, pensje/zwroty kosztów, wyjazdy) — dotacja z gminy i raty partnerów przychodzą co kolejkę, więc kasa spadała
 *  pod kreskę po ok. 5–6 tygodniach mimo dodatniego bilansu sezonu. Założyciele (stowarzyszenie) w praktyce dostają na
 *  start „mały grant” z gminy (ustawa o pożytku publicznym, art. 19a: do 10 tys. zł, zadanie do 90 dni) albo zrzutkę
 *  członków. Klub dostaje więc tyle, by pokryć wydatki startowe i pensje za ok. 12 kolejek (prawie cała runda jesienna, z zapasem
 *  na losowe wydatki; wariant „skromny” — 80%), najwyżej 10 tys. zł ponad budżet z kreatora. */
export function zapewnijPoduszkeStartowa(s: StanGry, klubId: string, budzet: OpcjeKlubu["budzet"]): number {
  const k = s.kluby[klubId]; if (!k) return 0;
  const pensjeKol = k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0);
  const start = (SPRZET_START[Math.min(9, k.poziom)] ?? 1100) + Math.max(300, Math.round(k.pojemnosc * (k.poziom <= 3 ? 1.2 : 0.6) / 10) * 10);
  const potrzeba = Math.round((start + pensjeKol * 12) * (budzet === "skromny" ? 0.8 : 1) / 100) * 100;
  const grant = Math.max(0, Math.min(10_000, potrzeba - k.kasa));
  k.kasa += grant;
  return grant;
}

/** Łatka 1.6.6: komplety bramkarskie z projektanta kreatora → dane strojów (strojeDane.kity czyta STROJE_BRAMKARZY po nazwie
 *  klubu: podgląd strojów, portrety, mecz 2D/3D i dobór kompletów przez sędziego). Nowa tablica = świeża pamięć kompletów. */
export function rejestrujStrojeBramkarskie(nazwa: string, stroje: StrojBramkarskiWlasny[]) {
  STROJE_BRAMKARZY[nazwa] = stroje.slice(0, 3).map((x, i) => ({ nazwa: `BR ${i + 1}`, baza: x.baza, dodatek: x.dodatek, wzor: x.wzor, zrodlo: "projekt gracza (kreator klubu)" }));
}

/** 2.0.0: komplety z pola z kreatora klubu → dane strojów (strojeDane.kity czyta STROJE_KLUBOW po nazwie klubu). */
export function rejestrujStrojePola(nazwa: string, stroje: StrojPolaWlasny[]) {
  STROJE_KLUBOW[nazwa] = stroje.slice(0, 3).map((x) => ({ ...x })) as (typeof STROJE_KLUBOW)[string];
}

/** Rejestruje barwy i tożsamość klubów gracza (po wczytaniu zapisu): przydomek, grupa kibiców (flagi), derby z rywalem. */
export function zarejestrujBarwy(s: StanGry) {
  for (const k of Object.values(s.kluby)) {
    if (k.wlasny) zakotwiczMiejscowosc(s, k.id);
    if (k.barwyWlasne) BARWY_WLASNE[k.nazwa] = k.barwyWlasne;
    if (k.wlasny && k.strojeBramkarskie?.length) rejestrujStrojeBramkarskie(k.nazwa, k.strojeBramkarskie);
    if (k.wlasny && k.strojePola?.length) rejestrujStrojePola(k.nazwa, k.strojePola);
    const t = k.tozsamosc; if (!t) continue;
    if (t.przydomek) PRZYDOMKI[k.nazwa] = t.przydomek;
    if (t.grupaKibicow) { const g = (GRUPY_KIBICOW[k.nazwa] ??= {}); g.ultras = [t.grupaKibicow]; g.flagi = [...new Set([...(g.flagi ?? []), t.grupaKibicow, ...(t.motto ? [t.motto] : [])])]; }
    const r = t.rywal ? s.kluby[t.rywal] : undefined;
    if (r && !DERBY.some((d) => (d.a === k.nazwa && d.b === r.nazwa) || (d.b === k.nazwa && d.a === r.nazwa)))
      DERBY.push({ a: k.nazwa, b: r.nazwa, nazwa: k.miasto === r.miasto ? `Derby ${k.miasto}` : "Derby regionu" });
  }
}

/** Tworzy własny klub w miejscu `zastepujeId` (ta sama liga). Zwraca id klubu. */
export function stworzWlasnyKlub(s: StanGry, o: OpcjeKlubu): string {
  let k = s.kluby[o.zastepujeId];
  if (o.dolacz) { // nowa drużyna w grupie A/B klasy: kopia struktury klubu z tej ligi, nowe id, grupa +1, terminarz od nowa
    const liga = s.ligi.find((l) => l.kluby.includes(o.zastepujeId))!;
    const nowy = { ...JSON.parse(JSON.stringify(k)), id: noweId(s, "k"), zawodnicy: [], juniorzy: [] } as typeof k;
    s.kluby[nowy.id] = nowy; liga.kluby.push(nowy.id);
    liga.terminarz = terminarz(liga.kluby); liga.wyniki = [];
    k = nowy;
  } else {
  for (const zid of k.zawodnicy) delete s.zawodnicy[zid];
  if (k.rezerwaId && s.kluby[k.rezerwaId]) s.kluby[k.rezerwaId].rezerwaDla = undefined;
  }
  const bazaRen = RENOMA_POZIOM[Math.min(k.poziom - 1, RENOMA_POZIOM.length - 1)] ?? 0.2;
  Object.assign(k, {
    nazwa: o.nazwa.trim(), skrot: (o.skrot.trim() || o.nazwa.trim().slice(0, 3)).toUpperCase().slice(0, 4), miasto: o.miasto.trim(),
    herb: undefined, prawdziwy: false, wlasny: true, barwyWlasne: o.barwy, zalozony: o.rokZalozenia,
    stadion: o.stadion.trim() || `Stadion Miejski w ${o.miasto.trim()}`, adres: undefined, pojemnosc: Math.max(100, Math.round(o.pojemnosc)),
    renoma: Math.max(0.05, bazaRen * 0.6), rezerwaId: undefined, rezerwaDla: undefined, wlasciciel: o.wlasciciel,
    kasa: Math.round(kasaStartu(s, k.poziom) * { skromny: 0.6, sredni: 1, bogaty: 1.8 }[o.budzet]),
    obiekty: { gastronomia: 0, parking: 0, sklep: 0 }, zawodnicy: [], juniorzy: [], trenerReal: false, trenerHistoria: undefined,
    herbWlasny: o.herbWlasny, herbProjekt: o.herbProjekt, tozsamosc: o.tozsamosc,
    strojeBramkarskie: o.strojeBramkarskie?.length ? o.strojeBramkarskie.slice(0, 3).map((x) => ({ baza: x.baza, dodatek: x.dodatek, wzor: x.wzor })) : undefined,
    strojePola: o.strojePola?.length ? o.strojePola.slice(0, 3).map((x) => ({ ...x })) : undefined,
    projektKlubu: o.dna != null ? { dna: o.dna, v: { ...(o.projekt ?? {}) } } : undefined,
    akademia: Math.max(1, Math.min(3, o.akademia ?? 1)), murawa: o.murawa ?? k.murawa, oswietlenie: o.oswietlenie ?? k.oswietlenie,
  });
  // Akademia, infrastruktura i tożsamość na start: łagodny wpływ (engine/tworzenieKlubu.wplywKlubu — ten sam opis widzi gracz w kreatorze).
  const wp = wplywKlubu(o, k.poziom);
  k.kasa = Math.max(0, k.kasa - Math.round(kasaStartu(s, k.poziom) * wp.kosztUdzial));
  k.renoma = Math.max(0.05, k.renoma + wp.renoma);
  BARWY_WLASNE[k.nazwa] = o.barwy;
  zakotwiczMiejscowosc(s, k.id);
  zarejestrujBarwy(s);
  // Kadra generowana na poziomie ligi (nowy klub — bez gwiazd, ale pełny skład).
  for (const poz of KADRA) { const z = nowyZawodnik(s, k.poziom, poz); z.klubId = k.id; k.zawodnicy.push(z.id); }
  nadajNumery(s, k);
  if (o.zakladanie) zastosujZakladanie(s, k.id, o.zakladanie); // łatka 1.12: forma prawna, obiekt, nabór, sztab (oba tryby)
  if (!o.zakladanie || FORMY[o.zakladanie.forma]?.dotacje) zapewnijPoduszkeStartowa(s, k.id, o.budzet); // „mały grant” gminy — tylko stowarzyszenia i UKS
  return k.id;
}
