// Generator taktyki — przepisy meczu dla wyboru składu: młodzieżowiec (uchwała PZPN dla 1.–3. Ligi, regulaminy ZPN niżej,
// Ekstraklasa — „Młodzieżowiec 2.0” bez obowiązku), limit zmian i okienek (5 w 3 przerwach + przerwa; w dogrywce szósta
// zmiana i dodatkowe okienko — przepis 3 IFAB; ZPN — wg regulaminów wojewódzkich), liczba rezerwowych w protokole wg
// szczebla, limit spoza UE, zagrożeni pauzą. Same teksty; liczby z istniejących źródeł prawdy (zmiany.ts, meczNaZywo.ts,
// swiat.ts, mecz.ts, przepisyPzpn/kartki.ts) — tu nic nie liczymy od nowa.
import { regulaZmian } from "../zmiany";
import { zasadyZmian } from "../meczNaZywo";
import { czyUE, dostepny, limitSpozaUE } from "../mecz";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../swiat";
import { zagrozeniPauza } from "../przepisyPzpn/kartki";
import { imieINazwisko } from "../odmiana";
import { odm } from "../losuj";
import { zpnSciezki } from "../zpn";
import type { StanGry } from "../types";

/** Liczba rezerwowych w protokole na mecz gracza (UEFA 12, PZPN 9, ZPN wg regulaminu). */
export function rezerwowiWProtokole(s: StanGry): number { return zasadyZmian(s).lawka; }

/** Przepisy dotyczące składu na najbliższy mecz — zdania po polsku. */
export function przepisyMeczu(s: StanGry, xi: string[], lawka: string[], puchar: boolean): string[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const p = k.poziom; const liga = s.ligi[p - 1]?.nazwa ?? "";
  const out: string[] = [];
  const wym = wymogMlodziezowca(p, s.sciezka, liga);
  const mlodzi = xi.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka));
  if (p <= 1) out.push(`Młodzieżowiec: w Ekstraklasie nie ma obowiązku — program „Młodzieżowiec 2.0” nagradza kluby za minuty młodzieżowców${mlodzi.length ? ` (w składzie: ${mlodzi.map((id) => imieINazwisko(s.zawodnicy[id])).join(", ")})` : ""}.`);
  else if (wym > 0) out.push(`Młodzieżowiec: przez cały mecz na boisku musi być ${odm(wym, "młodzieżowiec", "młodzieżowców", "młodzieżowców")} (${p <= 4 ? "tylko z polskim obywatelstwem, " : ""}zmiana młodzieżowca — wyłącznie na młodzieżowca). W składzie: ${mlodzi.length ? mlodzi.map((id) => imieINazwisko(s.zawodnicy[id])).join(", ") : "brak!"}.`);
  else out.push(`Młodzieżowiec: regulamin ${zpnSciezki(s.sciezka).dop ?? "ZPN"} nie wymaga go na tym szczeblu.`);
  const z = zasadyZmian(s);
  out.push(`Zmiany: ${z.opis}. Rezerwowych w protokole: ${z.lawka} (razem ${11 + z.lawka} zawodników)${lawka.length < z.lawka ? ` — mamy tylko ${lawka.length} zdolnych do gry` : ""}.`);
  if (puchar) {
    if (p <= 4) out.push("Puchar: przy remisie dogrywka 2×15 min — dodatkowa, szósta zmiana i dodatkowa przerwa na zmiany (przepis 3 Przepisów gry), potem rzuty karne.");
    else { const rp = regulaZmian(s, p, true, true); out.push(`Puchar ZPN: ${rp.opis}.`); }
  }
  const lim = limitSpozaUE(p, s.sciezka, liga);
  if (lim < 99) {
    const ile = xi.filter((id) => s.zawodnicy[id] && !czyUE(s.zawodnicy[id]) && !(p >= 5 && s.zawodnicy[id].kraj === "Ukraina")).length;
    if (ile || k.zawodnicy.some((id) => s.zawodnicy[id] && !czyUE(s.zawodnicy[id]))) out.push(`Spoza UE na boisku jednocześnie: ${ile}/${lim}${p >= 5 ? " (obywatele Ukrainy nie liczą się do limitu ZPN)" : ""}.`);
  }
  const zag = zagrozeniPauza(s).filter((x) => xi.includes(x.z.id));
  if (zag.length) out.push(`Kartki: ${zag.map((x) => `${imieINazwisko(x.z)} (${x.kartki} ż.)`).join(", ")} — kolejna żółta oznacza pauzę.`);
  return out;
}

/** Twarda kontrola poprawności składu (tester i strażnik asystenta). Pusta lista = skład zgodny z przepisami. */
export function bledySkladu(s: StanGry, klubId: string, xi: string[], lawka: string[] = []): string[] {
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
  if (br > 1) b.push("więcej niż jeden bramkarz w XI");
  if (br === 0 && maBR) b.push("brak bramkarza w XI");
  const wym = wymogMlodziezowca(p, s.sciezka, s.ligi[p - 1]?.nazwa);
  const ileM = xi.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka)).length;
  const dostM = k.zawodnicy.filter((id) => ok(id) && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka)).length;
  if (ileM < wym && dostM >= wym) b.push(`młodzieżowców ${ileM}/${wym}`);
  const lim = limitSpozaUE(p, s.sciezka, s.ligi[p - 1]?.nazwa);
  const ue = xi.filter((id) => s.zawodnicy[id] && !czyUE(s.zawodnicy[id]) && !(p >= 5 && s.zawodnicy[id].kraj === "Ukraina")).length;
  if (ue > lim) b.push(`spoza UE ${ue}/${lim}`);
  if (lawka.length > zasadyZmian(s).lawka) b.push(`ławka ${lawka.length} > ${zasadyZmian(s).lawka}`);
  return b;
}
