// Doping: prawdziwe przyśpiewki (TYLKO z istniejących danych data/przyspiewki.ts, dosłownie — zasada 40: filtr treści
// odrzuca wulgaryzmy w każdej postaci, obelgi, przemoc, policję, narkotyki, upijanie się, politykę i religię) oraz generowane
// szablony dopingu (okrzyki, zaśpiewy, call-and-response dwóch trybun) — dla każdego klubu, także z B-klasy.
import { pierwszaDruzyna } from "../flagiRealne";
import { PRZYSPIEWKI, type Przyspiewka } from "../../data/przyspiewki";
import { PRZYSPIEWKI_WULGARNE } from "../../data/przyspiewkiWulgarne";
import { wulgarnePrzyspiewki } from "./ustawieniaPrzyspiewek";
import type { Klub } from "../types";
import { wypelnij, type Sloty } from "./hasla";
import type { Los } from "./los";
import { dozwolony, maskuj, wg, type Rodzaj } from "./tekst";

/** Na meczach rezerw (II, III) dopingują kibice pierwszej drużyny — te same przyśpiewki, tak jak te same flagi. */
export const daneDopingu = (n: string) => PRZYSPIEWKI[n] ?? PRZYSPIEWKI[pierwszaDruzyna(n) ?? ""];
const _pamiec = new Map<string, Przyspiewka[]>();
/** Przyśpiewki klubu dopuszczone do gry (filtr treści + maskowanie). */
export function przyspiewkiKlubu(k: Pick<Klub, "nazwa">): Przyspiewka[] {
  let l = _pamiec.get(k.nazwa);
  if (!l) { l = (daneDopingu(k.nazwa)?.przyspiewki ?? []).filter((p) => dozwolony(p.tekst)).map((p) => ({ ...p, tekst: maskuj(p.tekst.replace(/\s*\(bis\)\s*/giu, " ").trim()) })); _pamiec.set(k.nazwa, l); }
  return l;
}
/** Statystyka filtra (do testera). */
export function filtrPrzyspiewek(): { wszystkie: number; dopuszczone: number; odrzucone: string[] } {
  const odrz: string[] = []; let n = 0, ok = 0;
  for (const v of Object.values(PRZYSPIEWKI)) for (const p of v.przyspiewki) { n++; if (dozwolony(p.tekst)) ok++; else odrz.push(p.tekst); }
  return { wszystkie: n, dopuszczone: ok, odrzucone: odrz };
}

const pasujeDoRywala = (p: Przyspiewka, r: Klub) => {
  const kto = p.rywal ?? "";
  if (kto) return r.nazwa.includes(kto) || kto.includes(r.nazwa.split(" ")[0]);
  const rdz = r.nazwa.split(" ").find((w) => w.length > 3) ?? r.nazwa;
  return p.tekst.includes(rdz.slice(0, Math.max(4, rdz.length - 2)));
};
/** Czy przyśpiewka „na rywala” nie wymienia INNEGO klubu niż dzisiejszy rywal (żeby nie śpiewać o Lechii na meczu z Wisłą). */
function tylkoDzisiejszyRywal(p: Przyspiewka, r: Klub): boolean { return pasujeDoRywala(p, r); }

export interface SytuacjaDopingu { wynik: number; min: number; derby: boolean; zgoda: boolean; kosa?: boolean; gol?: boolean; strzelec?: string; koniec?: boolean; okazja?: string }

/** Wulgarna przyśpiewka (decyzja gracza 29.12; w danych tylko z gwiazdkami): głównie derby i mecze z kosą, poza nimi rzadko
 *  i tylko bez obrażania rywala; nigdy na meczu zgody. Własny strumień losowy — wyłącznik nie zmienia niczego innego. */
export function wulgarnaPrzyspiewka(L0: Los, k: Pick<Klub, "nazwa">, r: Klub, st: SytuacjaDopingu, uzyte?: Set<string>): string | null {
  if (st.zgoda || st.gol || st.koniec || !wulgarnePrzyspiewki()) return null;
  const l = PRZYSPIEWKI_WULGARNE[k.nazwa] ?? PRZYSPIEWKI_WULGARNE[pierwszaDruzyna(k.nazwa) ?? ""]; if (!l) return null;
  const L = L0.pod("wulgarne"), goraco = st.derby || !!st.kosa;
  if (!L.szansa(goraco ? 0.35 : 0.04)) return null;
  const pula = l.filter((p) => (p.typ === "rywal" ? goraco && pasujeDoRywala(p, r) : true) && !uzyte?.has(p.tekst));
  if (!pula.length) return null;
  const t = L.jeden(pula).tekst; uzyte?.add(t); return t;
}

/** Prawdziwa przyśpiewka pasująca do chwili (albo null, gdy klub nie ma danych / nic nie pasuje). */
export function realnaPrzyspiewka(L: Los, k: Klub, r: Klub, st: SytuacjaDopingu, uzyte?: Set<string>): string | null {
  const wu = wulgarnaPrzyspiewka(L, k, r, st, uzyte); if (wu) return wu;
  const l = przyspiewkiKlubu(k); if (!l.length) return null;
  let pula: Przyspiewka[] = [];
  if (st.derby && L.szansa(0.4)) pula = l.filter((p) => p.typ === "rywal" && tylkoDzisiejszyRywal(p, r));
  if (!pula.length && st.zgoda) pula = l.filter((p) => p.typ === "zgoda" && pasujeDoRywala(p, r));
  if (!pula.length) pula = l.filter((p) => (st.wynik < 0 ? p.typ === "doping" : p.typ === "doping" || p.typ === "okrzyk" || p.typ === "miasto"));
  if (!pula.length) pula = l.filter((p) => p.typ !== "rywal" && p.typ !== "zgoda");
  if (!pula.length) return null;
  const sw = pula.filter((p) => !uzyte?.has(p.tekst));
  const p = L.jeden(sw.length ? sw : pula);
  uzyte?.add(p.tekst);
  return p.tekst;
}

// ——— szablony generowanego dopingu ———
// {K} krótka nazwa, {M} miasto, {MD} dopełniacz miasta, {P} przydomek, {S} strzelec; formy wg rodzaju: {gra} {ukochany} {nasz}
const OKRZYKI = ["{K}! {K}! {K}!", "{M}! {M}! {M}!", "Hej, {K}, hej!", "Ole, ole, ole, ole — {K}, {K}!", "Allez, allez, {K} allez!", "{K}, gol! {K}, gol!", "Raz, dwa, trzy — {K} to my!",
  "{P}! {P}! {P}!", "Kto wygra mecz? {K}!", "Do boju, {K}!", "Na-na-na-na, hej, {K}!", "{K} — oooo!", "Jazda, jazda, {K} jazda!"];
const DOPING = ["Walcz, {K}, walcz — {M} jest z tobą!", "Nieważne, czy wygrywasz, czy nie — my zawsze będziemy z tobą!", "Gramy u siebie — trzy punkty muszą być!",
  "{K} {gra}, my śpiewamy — nigdy cię nie zostawimy!", "Z całych sił, z całych sił — dawaj, {K}, strzel nam gola!", "Tylko {K}, {ukochany} {K}!", "My jesteśmy z wami — całe miasto jest z wami!",
  "Kto nie skacze, ten nie z {MD}! Hop, hop, hop!", "Choćby padał deszcz, choćby wiał wiatr — my z tobą, {K}, do końca!", "Sercem, gardłem, całym sobą — {K}!", "Od {MD} po świata kres — zawsze z tobą, {K}!",
  "Hej, {K}, dziś wygrana musi być!", "Śpiewaj z nami, cały stadion — {K}!", "Do przodu, chłopaki, {M} patrzy!", "Wszyscy razem, wszyscy głośno — {K}!"];
const PROWADZI = ["Jeszcze jeden, jeszcze jeden — {K}!", "Prowadzi {K}, a goście w ciszy!", "Ole! — przy każdym podaniu", "Tak {gra} {K}!", "Nie ma mocnych na {K}!", "Kto prowadzi? {K}!"];
const PRZEGRYWA = ["Nie poddawać się! {M} jest z wami!", "Walczyć, trenować, {K} musi panować!", "Podnieście głowy — my jesteśmy tu!", "Do końca, do końca — {K} do końca!", "Jeszcze nie koniec — {K}, walcz!", "Głośniej! Nie zostawiamy ich samych!"];
const ZLOSC = ["Grać, a nie spacerować!", "Ambicji! Ambicji!", "Za te barwy się walczy!", "Ruszcie się, panowie!", "Chcemy walki, nie wymówek!"];
const GOL = ["{S}! {S}! {S}!", "Kto strzelił gola? {S}!", "Ole, ole, {S}!", "{S} — cała trybuna śpiewa dla ciebie!", "Jeeest! {K}! {K}!"];
const ZGODA_D = ["{K} i {R} — zgoda na wieki!", "Przyjaźń, przyjaźń — {M} i {MR}!", "Pozdrawiamy przyjaciół z {MRD}!", "Hej, {R}! Hej, {K}! Razem zawsze, razem wszędzie!"];
const DERBY_D = ["Nic was nie słychać!", "Coście tak cicho?", "Gdzie jest doping gości?", "{M} to my!", "Ten mecz jest nasz!", "Tu rządzi {K}!", "Głośniej niż sąsiedzi!"];
const KONIEC_W = ["Dziękujemy! Dziękujemy!", "Zwycięstwo! {K}!", "Mistrzowie dzisiejszego wieczoru!", "Do szatni z podniesioną głową!"];
const KONIEC_P = ["Wstydu oszczędźcie!", "Za te barwy trzeba walczyć!", "Następnym razem — z sercem!", "Mimo wszystko — {K} zawsze!"];

export interface Zaspiew { tekst: string; realny: boolean }

/** Doping na chwilę meczu: z danych (gdy klub ma przyśpiewki i los sprzyja) albo generowany z szablonu. */
export function doping(L: Los, k: Klub, r: Klub, sl: Sloty, rodzaj: Rodzaj, st: SytuacjaDopingu, uzyte?: Set<string>): Zaspiew {
  const realnaSzansa = st.gol || st.koniec ? 0.2 : 0.5;
  if (L.szansa(realnaSzansa)) { const t = realnaPrzyspiewka(L, k, r, st, uzyte); if (t) return { tekst: t, realny: true }; }
  let pula: string[];
  if (st.gol) pula = st.strzelec ? GOL : OKRZYKI;
  else if (st.koniec) pula = st.wynik >= 0 ? KONIEC_W : KONIEC_P;
  else if (st.zgoda && L.szansa(0.4)) pula = ZGODA_D;
  else if (st.derby && L.szansa(0.3)) pula = DERBY_D;
  else if (st.wynik > 0) pula = [...PROWADZI, ...OKRZYKI];
  else if (st.wynik <= -2 && st.min > 60) pula = ZLOSC;
  else if (st.wynik < 0) pula = PRZEGRYWA;
  else pula = L.szansa(0.5) ? DOPING : OKRZYKI;
  const sl2: Sloty = { ...sl, S: st.strzelec, gra: wg(rodzaj, "gra", "gra", "gra", "grają") };
  const kand = L.tasuj(pula).map((t) => wypelnij(t, sl2)).filter((x): x is string => !!x);
  const sw = kand.filter((x) => !uzyte?.has(x));
  const t = (sw.length ? sw : kand)[0] ?? `${sl.K}! ${sl.K}! ${sl.K}!`;
  uzyte?.add(t);
  return { tekst: t, realny: false };
}
