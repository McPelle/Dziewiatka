// Oceny obserwatorów (kolegium ZPN) — deterministyczne z profilu sędziego, jego dyspozycji i przebiegu meczu.
// Skala jak w ocenach obserwatorów kolegiów (uproszczona): ~8,3 = występ zgodny z oczekiwaniami; 8,6+ bardzo dobry;
// 7,8–7,9 — istotny błąd; poniżej 7,8 — błędy z wpływem na wynik. Krok 0,1.
// REALNI sędziowie: oceny KS PZPN są dokumentem wewnętrznym — gra nie wymyśla im uwag ani błędów (neutralna ocena,
// bez komentarza; skarga klubu nie może zostać „uznana”).
import { haszDna, losDna } from "../dna";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import type { StanGry, Wynik } from "../types";
import { daneZpnKadry, kadraSedziow, podokregGracza, sedziaPoNazwie, trendSedziego, wiekSedziego } from "./kadra";
import { obserwatorRealny } from "./realniZpn";
import { osobaGen, osobaRealna, type OpcjeObsady } from "./obsada";
import { formaSedziego, stylZDna } from "./styl";
import { DOP_KLASY, type OsobaObsady, type SedziaGen } from "./typy";
import { imieINazwisko } from "../odmiana";
import { czestoscObserwacji, obserwacjaMeczu, type RodzajObserwacji } from "./obserwacje";
import { szczebelPoziomu, type Szczebel } from "../obsadaSedziowska";

export interface OcenaObserwatora {
  ocena: number; uwagi: string[]; etykieta: string; obserwator?: string; real: boolean;
  /** czy na meczu był obserwator (obserwacje.ts — w klasach A–C rzadko); false = ocena tylko modelowa (np. do skargi klubu) */
  obecny?: boolean;
  rodzaj?: RodzajObserwacji;
  /** ocena przed odjęciem za poważny błąd (ocena „łamana”) */
  bezBledu?: number;
}

export const etykietaOceny = (o: number) => o >= 8.6 ? "bardzo dobra" : o >= 8.3 ? "zgodna z oczekiwaniami" : o >= 8.0 ? "poprawna, z uwagami" : o >= 7.8 ? "poniżej oczekiwań" : "słaba";

/** Ocena pojedynczego występu (bez kontekstu meczu) — do rozliczenia sezonu i testera. */
export function ocenaWystepu(dna: number, st: { konsekwencja: number; pozycja: number; kondycja: number; odpornosc: number }, forma: number, ziarno: string, presja = 0.3): number {
  const r = losDna(haszDna(`ocena:${dna}:${ziarno}`));
  const v = 8.25 + (st.konsekwencja - 0.5) * 0.45 + forma * 0.18 + (st.pozycja - 0.5) * 0.15 + (st.kondycja - 0.5) * 0.1
    - Math.max(0, presja - 0.5) * Math.max(0, 0.45 - st.odpornosc) * 0.8 + (r() + r() - 1) * 0.28;
  return Math.round(Math.max(7.3, Math.min(8.8, v)) * 10) / 10;
}

/** Obserwator meczu: emerytowany sędzia kolegium (jeśli jest) albo osoba z kolegium (fikcyjna, deterministyczna).
 *  Gdy kolegium ma publiczną listę obserwatorów — bez nazwiska: prawdziwa osoba nie może firmować oceny wymyślonej przez grę. */
function obserwator(s: StanGry, ziarno: string): string {
  const k = kadraSedziow(s);
  const real = obserwatorRealny(k.zpn, podokregGracza(s, daneZpnKadry(k).okregi), ziarno); // prawdziwa lista obserwatorów kolegium (jeśli publiczna)
  if (real) return `obserwator kolegium ${daneZpnKadry(k).skrot}`;
  const byli = Object.values(k.osoby).filter((o) => o.obserwator);
  const los = new Los(k.ziarno, "obserwator", ziarno);
  if (byli.length && los.szansa(0.7)) { const o = los.z(byli); return `${imieINazwisko(o)} (były sędzia ${DOP_KLASY[o.hist?.[o.hist.length - 1]?.k ?? o.klasa]})`; }
  const zpn = daneZpnKadry(k);
  const o = nowaOsoba(los, `obserwator:${k.zpn}:${los.int(0, 40)}`, { rokUr: s.sezon - los.int(48, 68), woj: zpn.woj });
  return `${o.imie} ${o.nazwisko}`;
}

/** Osoba z obsady wyniku (po imieniu i nazwisku): realna z list KS PZPN albo z kadry kolegium. */
export function osobaZWyniku(s: StanGry, w: Wynik): OsobaObsady | undefined {
  const n = w.sedzia?.glowny; if (!n) return undefined;
  const o = sedziaPoNazwie(s, n); if (o) return osobaGen(o); // kadra kolegium (generowani i prawdziwi z list ZPN)
  if (w.sedzia?.real) { const [imie, ...r] = n.split(" "); return osobaRealna({ imie, nazwisko: r.join(" ") }); }
  return undefined;
}

/** Ocena obserwatora po meczu (deterministyczna — ta sama przy każdym wywołaniu). `kolejka` = kolejka meczu. */
export function ocenaObserwatora(s: StanGry, w: Wynik, kolejka: number, opts: OpcjeObsady = {}): OcenaObserwatora {
  const g = osobaZWyniku(s, w);
  const klucz = `${s.sezon}|${kolejka}|${w.dom}|${w.gosc}`;
  const z = w.zdarzenia ?? [];
  const czerwone = z.filter((e) => e.typ === "czerwona").length, karne = z.filter((e) => e.typ === "karny").length;
  // czy obserwator był na meczu (szczebel centralny — zawsze; ZPN — część meczów, A–C rzadko)
  const poz = Math.min(s.kluby[w.dom]?.poziom ?? 9, s.kluby[w.gosc]?.poziom ?? 9);
  const sz = szczebelPoziomu(s, poz);
  const mlody = !!g?.gen && g.gen.real == null && wiekSedziego(g.gen, s.sezon) < 28;
  const obs = obserwacjaMeczu(sz, klucz, { puchar: opts.puchar, mlodySedzia: mlody });
  const zObs = (o: OcenaObserwatora): OcenaObserwatora => ({ ...o, obecny: obs.jest, ...(obs.rodzaj ? { rodzaj: obs.rodzaj } : {}),
    ...(!obs.jest ? { obserwator: undefined, uwagi: ["na meczu nie było obserwatora kolegium — ocena tylko z analizy nagrania na wniosek klubu"] } : {}) });
  if (!g || g.real) {
    const r = losDna(haszDna(`ocena-ks:${g?.dna ?? 0}:${klucz}`));
    const ocena = Math.round((8.2 + r() * 0.35) * 10) / 10;
    return zObs({ ocena, uwagi: [g ? "ocena obserwatora KS PZPN — dokument wewnętrzny kolegium, bez komentarza publicznego" : "ocena obserwatora — bez uwag"], etykieta: etykietaOceny(ocena), real: true });
  }
  const forma = formaSedziego(g.dna, s.sezon, kolejka, false, trendSedziego(g.gen));
  const spoleczni = !(w.sedzia?.asystenci.length) || !!w.sedzia?.asystenci.some((a) => a.includes("asystent społeczny"));
  const ob = { klucz, spoleczni, profil: { forma } };
  const presja = opts.derby ? 1 : opts.puchar ? 0.55 : 0.3;
  let ocena = ocenaWystepu(g.dna, g.styl, ob.profil.forma, ob.klucz, presja);
  const los = new Los(g.dna, "uwagi", ob.klucz);
  const uwagi: string[] = [];
  // przebieg meczu: dużo decyzji „na krawędzi” obciąża niekonsekwentnego arbitra
  const bezBledu = Math.round(Math.max(7.3, Math.min(8.8, ocena)) * 10) / 10;
  if (czerwone + karne >= 2 && g.styl.konsekwencja < 0.45) { ocena -= 0.2; uwagi.push(los.z(["chaos w ocenie przewinień w drugiej połowie", "różna miara przy podobnych faulach", "niekonsekwencja w karaniu kartkami"])); }
  if (ob.spoleczni) uwagi.push("brak asystentów z obsady — spalone oceniane samodzielnie");
  const st = g.styl;
  const plus: [number, string[]][] = [
    [st.konsekwencja, ["konsekwentny przez cały mecz", "jednolita linia w karaniu", "pewny w decyzjach dyscyplinarnych"]],
    [st.pozycja, ["dobre ustawianie się przy stałych fragmentach", "blisko akcji w kluczowych momentach", "właściwa pozycja przy sytuacjach w polu karnym"]],
    [st.przepuszczanie, ["trafnie stosowana korzyść", "płynne prowadzenie zawodów"]],
    [st.komunikacja, ["dobra komunikacja z zawodnikami", "spokojnie rozładowywał spięcia"]],
    [st.kondycja, ["bardzo dobre przygotowanie fizyczne", "w końcówce wciąż przy akcji"]],
  ];
  const minus: [number, string[]][] = [
    [st.konsekwencja, ["niekonsekwencja w karaniu kartkami", "różna miara dla obu drużyn"]],
    [st.pozycja, ["zła pozycja przy sytuacji w polu karnym", "za daleko od akcji przy faulach w środku pola"]],
    [st.przepuszczanie, ["zbyt częste przerywanie gry", "korzyść przerywana za wcześnie"]],
    [st.odpornosc, ["uległ presji ławek w końcówce", "dał się wciągnąć w dyskusje"]],
    [st.kondycja, ["w końcówce spóźniony za akcją", "braki kondycyjne w drugiej połowie"]],
  ];
  const najlepsze = [...plus].sort((a, b) => b[0] - a[0])[0], najgorsze = [...minus].sort((a, b) => a[0] - b[0])[0];
  ocena = Math.round(Math.max(7.3, Math.min(8.8, ocena)) * 10) / 10;
  if (ocena >= 8.3) uwagi.unshift(los.z(najlepsze[1]));
  if (ocena < 8.3) uwagi.push(los.z(najgorsze[1]));
  if (ocena >= 8.6) uwagi.unshift("bardzo dobra kontrola meczu");
  if (obs.rodzaj === "tv") uwagi.push("obserwacja telewizyjna — z nagrania meczu na serwerze związku");
  if (obs.rodzaj === "komisja") uwagi.push("ocenę wystawił członek Komisji Szkoleniowej kolegium");
  return zObs({ ocena, uwagi: [...new Set(uwagi)].slice(0, 3), etykieta: etykietaOceny(ocena), obserwator: obs.jest ? obserwator(s, ob.klucz) : undefined, real: false, bezBledu });
}

/** Średnia ocen sezonu sędziego: realne oceny z Twoich meczów + model pozostałych meczów (stała liczba wg klasy). */
export function sredniaSezonu(o: SedziaGen, sezon: number): { sr: number; m: number } {
  const los = new Los(o.dna, "sezon-sedziego", sezon);
  const ile = o.klasa === "3liga" ? los.int(10, 16) : o.klasa === "4liga" ? los.int(12, 20) : los.int(14, 24);
  let suma = o.oc?.[0] ?? 0, n = o.oc?.[1] ?? 0;
  // obserwowana jest część meczów (w niższych klasach rzadziej) — tyle ocen trafia do rankingu
  // klasy: 3liga (szczebel centralny — każdy mecz), 4liga ~45%, okręgówka ~27%, A ~17%, B ~11% (obserwacje.ts); min. 2 do klasyfikacji
  const obserwowane = Math.max(2, Math.round(ile * (o.klasa === "3liga" ? 1 : czestoscObserwacji(o.klasa as Szczebel))));
  for (let i = 0; i < obserwowane; i++) {
    const forma = Math.sin(i * 0.9 + los.f() * 6) * 0.3 + (los.f() * 2 - 1) * 0.3;
    suma += ocenaWystepu(o.dna, stylGen(o), forma, `${sezon}:${i}`); n++;
  }
  return { sr: Math.round((suma / Math.max(1, n)) * 100) / 100, m: ile + (o.oc?.[1] ?? 0) };
}
const stylGen = (o: SedziaGen) => stylZDna(o.dna, false);

