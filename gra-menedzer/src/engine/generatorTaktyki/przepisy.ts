// Generator taktyki — przepisy meczu dla wyboru składu: młodzieżowiec (uchwała PZPN dla 1.–3. Ligi, regulaminy ZPN niżej,
// Ekstraklasa — „Młodzieżowiec 2.0” bez obowiązku), limit zmian i okienek (5 w 3 przerwach + przerwa; w dogrywce szósta
// zmiana — w Pucharze Polski bez dodatkowej przerwy, w barażach i UEFA z czwartą; ZPN — wg regulaminów wojewódzkich), liczba rezerwowych w protokole wg
// szczebla, limit spoza UE, zagrożeni pauzą. Same teksty; liczby z istniejących źródeł prawdy (zmiany.ts, meczNaZywo.ts,
// swiat.ts, mecz.ts, przepisyPzpn/kartki.ts) — tu nic nie liczymy od nowa.
import { regulaZmian } from "../zmiany";
import { zasadySparingu, zasadyZmian } from "../meczNaZywo";
import { czyUE, dostepny, limitSpozaUE, liczySieDoLimituUE } from "../mecz";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../swiat";
import { zagrozeniPauza } from "../przepisyPzpn/kartki";
import { imieINazwisko } from "../odmiana";
import { odm } from "../losuj";
import { zpnSciezki } from "../zpn";
import type { StanGry } from "../types";

/** Liczba rezerwowych w protokole na mecz gracza (UEFA 12, PZPN 9, ZPN wg regulaminu). */
export function rezerwowiWProtokole(s: StanGry, rodzaj?: string, towarzyski = false): number {
  if (rodzaj === "reprezentacja" && towarzyski) return MECZ_TOWARZYSKI_A.rezerwowi;
  if (rodzaj === "uefa" || rodzaj === "reprezentacja") return 12;
  return zasadyZmian(s).lawka;
}

export interface RegulyZmianMeczu { limit: number; okienka: number | null; powrotne: boolean; rezerwowi: number; maxIIpol?: number; opis: string; dogrywka?: string }
/** Zmiany i okienka wg rodzaju meczu: liga (PZPN 1.–3. Liga i ZPN wg regulaminów wojewódzkich — zmiany.ts), puchar
 *  (Puchar Polski / puchary ZPN), UEFA (5 zmian w 3 przerwach + przerwa, w dogrywce 6. zmiana i dodatkowa przerwa,
 *  12 rezerwowych), reprezentacja (eliminacje: jak UEFA; towarzyski A: do 8 zmian, 11 za zgodą obu drużyn, 3 przerwy,
 *  do 15 rezerwowych — przepis 3.2 IFAB 2026/27). */
export const MECZ_TOWARZYSKI_A = { zmiany: 8, zmianyZaZgoda: 11, okienka: 3, rezerwowi: 15 } as const;
export function regulyZmianMeczu(s: StanGry, rodzaj: string = "liga", towarzyski = false, zgodaObu = false): RegulyZmianMeczu {
  if (rodzaj === "uefa") return { limit: 5, okienka: 3, powrotne: false, rezerwowi: 12, opis: "5 zmian w maks. 3 przerwach w grze (przerwa między połowami się nie liczy), 12 rezerwowych — regulamin UEFA", dogrywka: "w dogrywce szósta zmiana i dodatkowa przerwa" };
  if (rodzaj === "reprezentacja") return towarzyski
    ? { limit: zgodaObu ? MECZ_TOWARZYSKI_A.zmianyZaZgoda : MECZ_TOWARZYSKI_A.zmiany, okienka: MECZ_TOWARZYSKI_A.okienka, powrotne: false, rezerwowi: MECZ_TOWARZYSKI_A.rezerwowi, opis: `mecz towarzyski reprezentacji: do ${zgodaObu ? MECZ_TOWARZYSKI_A.zmianyZaZgoda : `${MECZ_TOWARZYSKI_A.zmiany} zmian (${MECZ_TOWARZYSKI_A.zmianyZaZgoda} za zgodą obu drużyn)`}${zgodaObu ? " zmian" : ""}, maks. 3 przerwy w grze, do 15 rezerwowych` }
    : { limit: 5, okienka: 3, powrotne: false, rezerwowi: 12, opis: "mecz o punkty reprezentacji: 5 zmian w maks. 3 przerwach w grze, 23 zawodników w protokole", dogrywka: "w dogrywce szósta zmiana" };
  if (rodzaj === "sparing") { const z = zasadySparingu(s); return { limit: z.limit, okienka: null, powrotne: false, rezerwowi: z.lawka, opis: z.opis }; } // IFAB 3.2 „Other matches”
  const p = s.kluby[s.mojKlub]?.poziom ?? 1;
  const r = regulaZmian(s, p, rodzaj === "puchar", false);
  const z = zasadyZmian(s);
  return { limit: r.powrotne ? 99 : r.limit, okienka: r.okienka >= 99 ? null : r.okienka, powrotne: r.powrotne, rezerwowi: z.lawka, maxIIpol: r.maxIIpol, opis: r.opis,
    dogrywka: rodzaj === "puchar" ? (p <= 4 ? "w dogrywce szósta zmiana, nadal najwyżej 3 przerwy w grze" : regulaZmian(s, p, true, true).opis) : undefined };
}

/** Przepisy dotyczące składu na najbliższy mecz — zdania po polsku. */
export function przepisyMeczu(s: StanGry, xi: string[], lawka: string[], puchar: boolean, rodzaj?: string): string[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const p = k.poziom; const liga = s.ligi[p - 1]?.nazwa ?? "";
  const out: string[] = [];
  if (rodzaj === "uefa" || rodzaj === "reprezentacja") {
    const ru = regulyZmianMeczu(s, rodzaj);
    out.push(`Zmiany: ${ru.opis}${ru.dogrywka ? `; ${ru.dogrywka}` : ""}.`);
    out.push(rodzaj === "uefa" ? "Zagrać mogą tylko zawodnicy zgłoszeni na listę A lub B. Krajowy przepis o młodzieżowcu i limit spoza UE nie obowiązują; kartki ligowe też nie — liczy się osobna ewidencja UEFA (pauza po 3. żółtej)." : "Zagrać mogą tylko powołani i zgłoszeni do meczu zawodnicy; klubowe przepisy (młodzieżowiec, limit spoza UE) nie obowiązują.");
    return out;
  }
  const wym = wymogMlodziezowca(p, s.sciezka, liga);
  const mlodzi = xi.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka));
  if (p <= 1) out.push(`Młodzieżowiec: w Ekstraklasie nie ma obowiązku — program „Młodzieżowiec 2.0” nagradza kluby za minuty młodzieżowców${mlodzi.length ? ` (w składzie: ${mlodzi.map((id) => imieINazwisko(s.zawodnicy[id])).join(", ")})` : ""}.`);
  else if (wym > 0) out.push(`Młodzieżowiec: przez cały mecz na boisku musi być ${odm(wym, "młodzieżowiec", "młodzieżowców", "młodzieżowców")} (${p <= 4 ? "tylko z polskim obywatelstwem, " : ""}zmiana młodzieżowca — wyłącznie na młodzieżowca). W składzie: ${mlodzi.length ? mlodzi.map((id) => imieINazwisko(s.zawodnicy[id])).join(", ") : "brak!"}.`);
  else out.push(`Młodzieżowiec: regulamin ${zpnSciezki(s.sciezka).dop ?? "ZPN"} nie wymaga go na tym szczeblu.`);
  const z = zasadyZmian(s);
  out.push(`Zmiany: ${z.opis}. Rezerwowych w protokole: ${z.lawka} (razem ${11 + z.lawka} zawodników)${lawka.length < z.lawka ? ` — mamy tylko ${lawka.length} zdolnych do gry` : ""}.`);
  if (puchar) {
    if (p <= 4) out.push("Puchar: przy remisie dogrywka 2×15 min — dodatkowa, szósta zmiana, ale nadal najwyżej 3 przerwy w grze (plus przerwa przed dogrywką i w jej połowie), potem rzuty karne.");
    else { const rp = regulaZmian(s, p, true, true); out.push(`Puchar ZPN: ${rp.opis}.`); }
  }
  return out.concat(kartkiIUE(s, xi, p, liga, k.zawodnicy));
}

function kartkiIUE(s: StanGry, xi: string[], p: number, liga: string, kadra: string[]): string[] {
  const out: string[] = [];
  const lim = limitSpozaUE(p, s.sciezka, liga);
  if (lim < 99) {
    const ile = xi.filter((id) => s.zawodnicy[id] && liczySieDoLimituUE(s.zawodnicy[id], p)).length;
    if (ile || kadra.some((id) => s.zawodnicy[id] && !czyUE(s.zawodnicy[id]))) out.push(`Spoza UE na boisku jednocześnie: ${ile}/${lim} (obywatele Ukrainy nie liczą się do limitu).`);
  }
  const zag = zagrozeniPauza(s).filter((x) => xi.includes(x.z.id));
  if (zag.length) out.push(`Kartki: ${zag.map((x) => `${imieINazwisko(x.z)} (${x.kartki} ż.)`).join(", ")} — kolejna żółta oznacza pauzę.`);
  return out;
}

/** Twarda kontrola poprawności składu (tester i strażnik asystenta). Pusta lista = skład zgodny z przepisami. */
export function bledySkladu(s: StanGry, klubId: string, xi: string[], lawka: string[] = [], rodzaj?: string): string[] {
  const b: string[] = [];
  const k = s.kluby[klubId]; if (!k) return ["brak klubu"];
  const p = k.poziom;
  if (new Set(xi).size !== xi.length) b.push("duplikat w jedenastce");
  if (xi.some((id) => lawka.includes(id))) b.push("zawodnik jednocześnie w XI i na ławce");
  if (new Set(lawka).size !== lawka.length) b.push("duplikat na ławce");
  const ok = (id: string) => !!s.zawodnicy[id] && (xi.includes(id) || dostepny(s, s.zawodnicy[id]));
  const dostepnych = k.zawodnicy.filter(ok).length;
  if (xi.length !== 11 && dostepnych >= 11) b.push(`XI ma ${xi.length} zawodników`);
  const br = xi.filter((id) => s.zawodnicy[id]?.poz === "BR").length;
  const maBR = k.zawodnicy.some((id) => ok(id) && s.zawodnicy[id].poz === "BR");
  // drugi bramkarz w polu jest zgodny z przepisami gry (w bramce stoi jeden, w stroju bramkarza) — błąd tylko, gdy zabiera
  // miejsce zdolnemu zawodnikowi z pola (klasa B: 9 zdolnych do gry, w tym 2 bramkarzy — lepiej 9 niż 8 na boisku)
  if (br > 1 && k.zawodnicy.some((id) => !xi.includes(id) && ok(id) && s.zawodnicy[id].poz !== "BR")) b.push("więcej niż jeden bramkarz w XI");
  if (br === 0 && maBR) b.push("brak bramkarza w XI");
  const krajowe = rodzaj !== "uefa" && rodzaj !== "reprezentacja"; // młodzieżowiec i limit spoza UE — tylko rozgrywki krajowe
  const wym = krajowe ? wymogMlodziezowca(p, s.sciezka, s.ligi[p - 1]?.nazwa) : 0;
  const ileM = xi.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka)).length;
  const dostM = k.zawodnicy.filter((id) => ok(id) && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka)).length;
  if (ileM < wym && dostM >= wym) b.push(`młodzieżowców ${ileM}/${wym}`);
  const lim = krajowe ? limitSpozaUE(p, s.sciezka, s.ligi[p - 1]?.nazwa) : 99;
  const ue = xi.filter((id) => s.zawodnicy[id] && liczySieDoLimituUE(s.zawodnicy[id], p)).length;
  if (ue > lim) b.push(`spoza UE ${ue}/${lim}`);
  const limL = rezerwowiWProtokole(s, rodzaj);
  if (lawka.length > limL) b.push(`ławka ${lawka.length} > ${limL}`);
  if ([...xi, ...lawka].some((id) => s.zawodnicy[id] && !dostepny(s, s.zawodnicy[id]))) b.push("w protokole zawodnik niedostępny (uraz, pauza, brak zgłoszenia)");
  return b;
}
