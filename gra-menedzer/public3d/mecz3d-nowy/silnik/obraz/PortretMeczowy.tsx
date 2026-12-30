// PORTRET W STROJU Z TEGO MECZU: karty składu, ekran przerwy i końca. Zwykły portret w grze nosi pierwszy komplet klubu, a na boisku drużyna gra w tym, co wybrano
// do meczu (wyjazdowy, trzeci, komplet bramkarza) — stąd na planszy ten sam piłkarz miał inną koszulkę niż na murawie. Twarz, kołnierz, herb i sponsor z gry (ui/Twarz, ui/strojOsoby).
import React from "react";
import { nastrojZawodnika, propsStroju, Twarz } from "../../../../src/ui/Twarz";
import { strojZawodnikaTeraz, type StrojOsoby } from "../../../../src/ui/strojOsoby";
import type { StrojeMeczu } from "../../../../src/ui/strojeDane";
import { dnaOsoby } from "../../../../src/engine/dna";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry, Zawodnik } from "../../../../src/engine/types";

let teraz: { stroje: Pick<StrojeMeczu, "dom" | "gosc">; m: MeczLive } | null = null;
/** Komplety trwającego meczu (MeczNaZywo ustawia przy każdym renderze, zanim narysuje plansze). Zwraca je bez zmian. */
export function strojeTegoMeczu<T extends Pick<StrojeMeczu, "dom" | "gosc">>(stroje: T, m: MeczLive): T { teraz = { stroje, m }; return stroje; }
/** Strój zawodnika w tym meczu: komplet jego drużyny (bramkarz — bramkarski); osoba spoza obu składów zostaje w stroju klubu. */
export function strojWMeczu(s: StanGry, z: Zawodnik): StrojOsoby {
  const zwykly = strojZawodnikaTeraz(s, z), t = teraz; if (!t) return zwykly;
  const gra = (d: MeczLive["dom"]) => d.start.includes(z.id) || d.zagrali.includes(z.id) || d.naBoisku.includes(z.id) || (d.lawka ?? []).includes(z.id), d = gra(t.m.dom) ? t.m.dom : gra(t.m.gosc) ? t.m.gosc : null; if (!d) return zwykly;
  const zest = d === t.m.dom ? t.stroje.dom : t.stroje.gosc, kit = z.poz === "BR" ? zest.br : zest.pole, k = s.kluby[d.klubId], kadra = !!k && z.klubId !== k.id && !k.rezerwaDla, baza = kadra ? strojZawodnikaTeraz(s, z, { rodzaj: "kadra" }) : zwykly;
  return { ...baza, kit, klucz: `${baza.klucz}|mecz:${kit.baza}${kit.dodatek}${kit.wzorSvg ?? kit.wzor}` };
}
export function TwarzWMeczu({ s, z, rozmiar }: { s: StanGry; z: Zawodnik; rozmiar?: number }) {
  const st = strojWMeczu(s, z);
  return <Twarz key={st.klucz} seed={z.imie + z.nazwisko} rozmiar={rozmiar} zdjecie={z.zdjecie} cechy={z.twarz} kraj={z.kraj} wiek={z.wiek} {...propsStroju(s, st)} dna={z.dna ?? dnaOsoby("zawodnik", z.id)}
    rola={z.poz === "BR" ? "bramkarz" : z.wiek < 19 ? "junior" : "zawodnik"} nastroj={nastrojZawodnika(z)} realna={!!z.realny} />;
}
