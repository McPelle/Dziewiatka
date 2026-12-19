// Warstwa 3D strojów sędziów (studio sędziów, engine/generatorSedziow/stroje.ts) — OSOBNY plik, żeby nie ruszać Mecz3D.tsx.
// Daje: (1) Kit do StrojeMeczu.sedzia (MeczNaZywo — kolor wybrany kontrastowo wobec obu drużyn i bramkarzy, z rozgrywek),
// (2) parametry stworzPostac() dla sędziów i asystentów (spodenki, getry w kolorze koszulki w UEFA, naszywka, rękaw),
// (3) parametry klubowych asystentów (dres w barwach klubu). Mecz3D może z tego skorzystać — hak opisany w scripts/sedziowie/README.md.
import type { Kit, StrojeMeczu } from "../strojeDane";
import { klubowyAsystent, kontekstMeczu, wybierzKomplet, kompletyRozgrywek, PROG_KONTRASTU, type KompletSedziego, type KontekstStroju } from "../../engine/generatorSedziow/stroje";
import { zlewaSie, zlewaSieBr, zapasowyBr, podobienstwo, roznicaKolorow } from "../strojeDane";

/** Komplet sędziowski → Kit (spodenki/getry z kompletu). */
export const kitSedziego = (k: KompletSedziego): Kit => ({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, nazwa: k.nazwa, spodenki: k.spodenki, getry: k.getry });

/** Wybór kompletu sędziów do StrojeMeczu (koszulki obu drużyn z pola i obu bramkarzy). 2.1.12: oprócz progu różnicy baz
 *  (wybierzKomplet, PROG_KONTRASTU) komplet nie może się ZLEWAĆ (strojeDane.zlewaSie — ten sam test co drużyny: wzór, dodatek,
 *  rękawy) z żadnym z czterech strojów; dotąd liczyła się sama baza, więc np. niebieski sędzia stawał obok turkusowego bramkarza. */
export function kompletDlaStrojow(st: Pick<StrojeMeczu, "dom" | "gosc">, kontekst: KontekstStroju): KompletSedziego {
  const stroje = [st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br];
  const kol = stroje.flatMap((k) => (k.wzor === "pasy" ? [k.baza, k.dodatek] : [k.baza]));
  const pierwszy = wybierzKomplet(kontekst, kol), czysty = (k: KompletSedziego) => !stroje.some((x) => zlewaSie(kitSedziego(k), x));
  if (czysty(pierwszy)) return pierwszy;
  const l = kompletyRozgrywek(kontekst), minR = (k: KompletSedziego) => Math.min(...kol.map((c) => roznicaKolorow(k.baza, c)));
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

/** Parametry stworzPostac() dla sędziego / asystenta związkowego. */
export function parametrySedziego3d(k: KompletSedziego, dlugiRekaw: boolean) {
  return { koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry, skarpety: k.getryDetal?.kolor ?? k.getry, dlugiRekaw, naszywka: true, producent: k.producent } as const;
}
/** Parametry stworzPostac() dla klubowego asystenta (dres w barwie klubu, bez naszywki kolegium). */
export function parametryKlubowegoAsystenta3d(barwaKlubu: string) {
  const k = klubowyAsystent(barwaKlubu);
  return { koszulka: k.baza, spodenki: k.spodenki, getry: k.getry, cywil: true } as const;
}
