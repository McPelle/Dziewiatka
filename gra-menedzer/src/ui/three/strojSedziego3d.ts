// Warstwa 3D strojów sędziów (studio sędziów, engine/generatorSedziow/stroje.ts) — OSOBNY plik, żeby nie ruszać Mecz3D.tsx.
// Daje: (1) Kit do StrojeMeczu.sedzia (MeczNaZywo — kolor wybrany kontrastowo wobec obu drużyn i bramkarzy, z rozgrywek),
// (2) parametry stworzPostac() dla sędziów i asystentów (spodenki, getry w kolorze koszulki w UEFA, naszywka, rękaw),
// (3) parametry klubowych asystentów (dres w barwach klubu). Mecz3D może z tego skorzystać — hak opisany w scripts/sedziowie/README.md.
import type { Kit, StrojeMeczu } from "../strojeDane";
import { klubowyAsystent, kontekstMeczu, wybierzKomplet, kompletyRozgrywek, PROG_KONTRASTU, type KompletSedziego, type KontekstStroju } from "../../engine/generatorSedziow/stroje";
import { zlewaSie, zlewaSieBr, zapasowyBr, podobienstwo, roznicaKolorow } from "../strojeDane";
import { ubiorSedziego } from "../../engine/generatorUbioru/sedzia";
import { kolorKontrastowy } from "../../engine/generatorUbioru/rekawiczki";
import type { WarunkiUbioru } from "../../engine/generatorUbioru";

/** Komplet sędziowski → Kit (spodenki/getry z kompletu). */
export const kitSedziego = (k: KompletSedziego): Kit => ({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, nazwa: k.nazwa, spodenki: k.spodenki, getry: k.getry });

/** Wybór kompletu sędziów do StrojeMeczu (koszulki obu drużyn z pola i obu bramkarzy). 2.1.12: oprócz progu różnicy baz
 *  (wybierzKomplet, PROG_KONTRASTU) komplet nie może się ZLEWAĆ (strojeDane.zlewaSie — ten sam test co drużyny: wzór, dodatek,
 *  rękawy) z żadnym z czterech strojów; dotąd liczyła się sama baza, więc np. niebieski sędzia stawał obok turkusowego bramkarza. */
export function kompletDlaStrojow(st: Pick<StrojeMeczu, "dom" | "gosc">, kontekst: KontekstStroju): KompletSedziego {
  const stroje = [st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br];
  const kol = stroje.flatMap((k) => (k.wzor === "pasy" ? [k.baza, k.dodatek] : [k.baza]));
  const pierwszy = wybierzKomplet(kontekst, kol), czysty = (k: KompletSedziego) => !stroje.some((x) => zlewaSie(kitSedziego(k), x));
  const l = kompletyRozgrywek(kontekst), minR = (k: KompletSedziego) => Math.min(...kol.map((c) => roznicaKolorow(k.baza, c)));
  // 2.2.0: najpierw komplet, który oko odróżnia bez wątpienia od wszystkich czterech koszulek (≥ 200 — górna granica strojeDane.podobienstwo);
  // sam próg 150 przepuszczał czarnego sędziego przy drużynie w ciemnym graficie
  const wyrazny = l.find((k) => minR(k) >= 200 && czysty(k)); if (wyrazny) return wyrazny;
  if (czysty(pierwszy)) return pierwszy;
  const czyste = l.filter(czysty);
  if (czyste.length) return czyste.find((k) => minR(k) >= PROG_KONTRASTU) ?? czyste.reduce((a, b) => (minR(b) > minR(a) ? b : a));
  const maxPod = (k: KompletSedziego) => Math.max(...stroje.map((x) => podobienstwo(kitSedziego(k), x)));
  return l.reduce((a, b) => (maxPod(b) < maxPod(a) ? b : a));
}

/** 2.1.12: komplet sędziów meczu RAZEM z bramkarzami. Gdy żaden komplet rozgrywek nie odróżnia się od obu drużyn i obu bramkarzy
 *  (np. kolegium ZPN: czarny, żółty, czerwony, zielony, niebieski — a na boisku czerwoni, czarni, turkusowy i żółty bramkarz),
 *  sędzia bierze komplet odmienny od obu drużyn, a bramkarz, z którym się zlewa, zakłada zapasową koszulkę (PZPN IX/140 § 13
 *  ust. 3: koszulka bramkarza odmienna od drużyn i sędziów). Jedno źródło: mecz na żywo / 3D (zKompletemSedziow) i testy. */
export function sedziowieMeczu<T extends Pick<StrojeMeczu, "dom" | "gosc">>(st: T, kontekst: KontekstStroju): { stroje: T; komplet: KompletSedziego; zmienilBramkarz: ("dom" | "gosc")[] } {
  const k = kompletDlaStrojow(st, kontekst), wszystkie = (x: T) => [x.dom.pole, x.gosc.pole, x.dom.br, x.gosc.br];
  if (!wszystkie(st).some((x) => zlewaSie(kitSedziego(k), x))) return { stroje: st, komplet: k, zmienilBramkarz: [] };
  const pola = [st.dom.pole, st.gosc.pole];
  for (const kk of kompletyRozgrywek(kontekst)) {
    const ks = kitSedziego(kk); if (pola.some((p) => zlewaSie(ks, p))) continue;
    let brD = st.dom.br, brG = st.gosc.br; const zm: ("dom" | "gosc")[] = [];
    if (zlewaSie(ks, brD)) { brD = zapasowyBr(brD, [...pola, brG, ks], `${st.dom.pole.nazwa ?? ""}|dom`); zm.push("dom"); }
    if (zlewaSie(ks, brG) || zlewaSieBr(brG, brD)) { brG = zapasowyBr(brG, [...pola, brD, ks], `${st.gosc.pole.nazwa ?? ""}|gosc`); zm.push("gosc"); }
    if ([brD, brG].some((b) => zlewaSie(ks, b) || pola.some((p) => zlewaSieBr(b, p))) || zlewaSieBr(brG, brD)) continue;
    return { stroje: { ...st, dom: { ...st.dom, br: brD }, gosc: { ...st.gosc, br: brG } }, komplet: kk, zmienilBramkarz: zm };
  }
  return { stroje: st, komplet: k, zmienilBramkarz: [] };
}

/** StrojeMeczu z kompletem sędziów z rozgrywek (zamiast ogólnej palety strojeDane). */
export function zKompletemSedziow(st: StrojeMeczu, nazwaLigi: string, poziom: number, puchar?: string, fifa?: boolean, zpn?: string, sezon?: number): StrojeMeczu & { kompletSedziow: KompletSedziego } {
  const w = sedziowieMeczu(st, kontekstMeczu(nazwaLigi, poziom, puchar, fifa, zpn, sezon));
  const uwagi = w.zmienilBramkarz.length ? [...st.uwagi, "🧤 Koszulka bramkarza zlewała się ze strojem sędziów — bramkarz gra w zapasowej koszulce (polecenie sędziego)."] : st.uwagi;
  return { ...w.stroje, uwagi, sedzia: kitSedziego(w.komplet), kompletSedziow: w.komplet };
}

/** 2.1.24 [stroje] (zrzuty S3: sędziowie w grudniu w krótkim rękawie): ubiór zimowy zespołu sędziowskiego meczu — długi rękaw całego
 *  zespołu (Postanowienia PZPN pkt 37: ta sama długość rękawa), w mrozie rękawiczki w marce partnera kolegium. Reguła chłodu ta sama
 *  co bluz przedmeczowych zawodników (mecz3d/ubiorPostaci.fazaUbioru): ≤ 10 °C albo opad. Liczone raz na mecz (MeczNaZywo) i niesione
 *  w komplecie sędziów do sceny (parametrySedziego3d) — nowa scena dotąd dawała długi rękaw wyłącznie przy śniegu. */
export interface ZimaSedziow { dlugiRekaw: true; rekawiczki?: string; rekawiceMarka?: string }
export type KompletSedziegoMeczu = KompletSedziego & { /** ubiór zimowy (brak — ciepło, bez zmian) */ zima?: ZimaSedziow };
/** Chłód meczu — reguła bluz przedmeczowych i ubioru sędziów (≤ 10 °C albo opad). */
export const zimnoNaMeczu = (w: { temp: number; opad?: string | null }): boolean => w.temp <= 10 || !!w.opad;
/** Warunki ubioru meczu bez planu pogody stadionu (zapas mecz3d/ubiorPostaci — gra nie podaje scenie daty — i MeczNaZywo dla
 *  sędziów): śnieg albo XI–III — 2 °C, X i IV albo deszcz — 8 °C, inaczej 16 °C; opad z pogody sceny. */
export function pogodaZapasowaMeczu(mies: number, pogoda?: string): { temp: number; opad: "deszcz" | "snieg" | null } {
  const zimno = pogoda === "snieg" || [11, 12, 1, 2, 3].includes(mies), chlodno = [10, 4].includes(mies) || pogoda === "deszcz";
  return { temp: zimno ? 2 : chlodno ? 8 : 16, opad: pogoda === "deszcz" ? "deszcz" : pogoda === "snieg" ? "snieg" : null };
}
/** Mróz: rękawiczki u sędziów zawsze (gdy generator ubioru ich nie dał z nawyku). */
export const MROZ_SEDZIOW = 0;
/** Ubiór zimowy z TEGO SAMEGO generatora co zawodnicy i sędziowie starej sceny (engine/generatorUbioru/sedzia — nawyk głównego
 *  z DNA): rękawiczki z nawyku albo wymuszone w mrozie (kolor kontrastowy do rękawa, marka partnera kolegium). */
export function zimaSedziow(k: KompletSedziego, w: WarunkiUbioru, glowny: { id: string; dna?: number }): ZimaSedziow | undefined {
  if (!zimnoNaMeczu(w)) return undefined;
  let rek: string | undefined, marka: string | undefined;
  try { const ub = ubiorSedziego(glowny, w, { koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry, producent: k.producent }, glowny); rek = ub.rekawiczki?.kolor; marka = ub.rekawiczki?.marka; } catch { rek = undefined; }
  if (!rek && w.temp <= MROZ_SEDZIOW) { rek = kolorKontrastowy([], [k.baza]); marka = k.producent; }
  return { dlugiRekaw: true, ...(rek ? { rekawiczki: rek, ...(marka ?? k.producent ? { rekawiceMarka: marka ?? k.producent } : {}) } : {}) };
}
/** StrojeMeczu z ubiorem zimowym w komplecie sędziów (MeczNaZywo → scena 3D). */
export function zZimaSedziow<T extends { kompletSedziow: KompletSedziego }>(st: T, w: WarunkiUbioru, glowny: { id: string; dna?: number }): T & { kompletSedziow: KompletSedziegoMeczu } {
  const zima = zimaSedziow(st.kompletSedziow, w, glowny);
  return (zima ? { ...st, kompletSedziow: { ...st.kompletSedziow, zima } } : st) as T & { kompletSedziow: KompletSedziegoMeczu };
}

/** 2.2.0: kołnierz kompletu z opisu kroju kolegium — zapinany kołnierzyk albo ściągacz przy szyi, w kolorze dodatków. MODEL: wymiary. */
export const kolnierzSedziego = (k: Pick<KompletSedziego, "kroj" | "dodatek">): string => `K1.${/kołnierzyk/.test(k.kroj) ? "2.21.55.2" : "0.13.0.0"}.0.0.0.0.0.0.${k.dodatek.replace("#", "").toLowerCase()}.000000.000000.000000`;
/** 2.2.0: odznaka na piersi wg rozgrywek (opis kompletu: engine/generatorSedziow/stroje) — sędzia z listy międzynarodowej, kolegium PZPN albo kolegium ZPN. Napis, bez cudzych logotypów. */
export function odznakaSedziego(k: Pick<KompletSedziego, "naszywka" | "organ" | "sezonKompletu">): { gora: string; linie: [string, string]; kolor: string } {
  if (/odznaka sędziego FIFA/.test(k.naszywka) || k.organ === "UEFA" || k.organ === "FIFA") return { gora: "FIFA", linie: ["SĘDZIA", String(k.sezonKompletu ?? "")], kolor: "#1b3f8b" };
  return { gora: k.organ && k.organ !== "PZPN" ? "ZPN" : "PZPN", linie: ["KOLEGIUM", "SĘDZIÓW"], kolor: "#c8102e" };
}
/** Parametry stworzPostac() dla sędziego / asystenta związkowego. `dlugiRekaw` — z sceny (śnieg); ubiór zimowy kompletu meczu
 *  (zZimaSedziow) dokłada długi rękaw i rękawiczki w chłodzie. */
export function parametrySedziego3d(k: KompletSedziegoMeczu, dlugiRekaw: boolean) {
  const z = k.zima;
  return { koszulka: k.baza, dodatek: k.dodatek, kolnierz: kolnierzSedziego(k), wzor: k.wzor, spodenki: k.spodenki, getry: k.getry, skarpety: k.getryDetal?.kolor ?? k.getry, dlugiRekaw: dlugiRekaw || !!z?.dlugiRekaw, naszywka: odznakaSedziego(k), producent: k.producent,
    ...(z?.rekawiczki ? { rekawiczki: z.rekawiczki, rekawiceMarka: z.rekawiceMarka } : {}) } as const;
}
/** Parametry stworzPostac() dla klubowego asystenta (dres w barwie klubu, bez naszywki kolegium). */
export function parametryKlubowegoAsystenta3d(barwaKlubu: string) {
  const k = klubowyAsystent(barwaKlubu);
  return { koszulka: k.baza, spodenki: k.spodenki, getry: k.getry, cywil: true } as const;
}
