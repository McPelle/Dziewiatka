// Warstwa 3D strojów sędziów (studio sędziów, engine/generatorSedziow/stroje.ts) — OSOBNY plik, żeby nie ruszać Mecz3D.tsx.
// Daje: (1) Kit do StrojeMeczu.sedzia (MeczNaZywo — kolor wybrany kontrastowo wobec obu drużyn i bramkarzy, z rozgrywek),
// (2) parametry stworzPostac() dla sędziów i asystentów (spodenki, getry w kolorze koszulki w UEFA, naszywka, rękaw),
// (3) parametry klubowych asystentów (dres w barwach klubu). Mecz3D może z tego skorzystać — hak opisany w scripts/sedziowie/README.md.
import type { Kit, StrojeMeczu } from "../strojeDane";
import { klubowyAsystent, kontekstMeczu, wybierzKomplet, type KompletSedziego, type KontekstStroju } from "../../engine/generatorSedziow/stroje";

/** Komplet sędziowski → Kit (spodenki/getry z kompletu). */
export const kitSedziego = (k: KompletSedziego): Kit => ({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, nazwa: k.nazwa, spodenki: k.spodenki, getry: k.getry });

/** Wybór kompletu sędziów do StrojeMeczu (koszulki obu drużyn z pola i obu bramkarzy). */
export function kompletDlaStrojow(st: Pick<StrojeMeczu, "dom" | "gosc">, kontekst: KontekstStroju): KompletSedziego {
  const kol = [st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br].flatMap((k) => (k.wzor === "pasy" ? [k.baza, k.dodatek] : [k.baza]));
  return wybierzKomplet(kontekst, kol);
}

/** StrojeMeczu z kompletem sędziów z rozgrywek (zamiast ogólnej palety strojeDane). */
export function zKompletemSedziow(st: StrojeMeczu, nazwaLigi: string, poziom: number, puchar?: string, fifa?: boolean, zpn?: string, sezon?: number): StrojeMeczu & { kompletSedziow: KompletSedziego } {
  const k = kompletDlaStrojow(st, kontekstMeczu(nazwaLigi, poziom, puchar, fifa, zpn, sezon));
  return { ...st, sedzia: kitSedziego(k), kompletSedziow: k };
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
