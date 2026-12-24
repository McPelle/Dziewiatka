// S7 i S8 (2.1.18) — spiker za granicą, kadry i młodzież.
// S7: mecz na stadionie zagranicznym (puchary UEFA, mecz kadry u rywala) — spiker gospodarza jest miejscowy (osoba.ts: spikerObcy)
//     i mówi w języku swojego kraju (jezyki.ts); każde zdanie ma polskie tłumaczenie (napisy z osobnym przełącznikiem).
//     W Polsce spiker zawsze Polak. Komunikat dla sektora gości — w języku gości (UEFA Safety and Security Regulations, art. 46).
// S8: kadry — zapowiedź hymnów obu drużyn (Regulamin Ligi Narodów UEFA 2026/27, art. 50.03: hymny obu drużyn po ustawieniu się
//     zawodników; kolejności regulamin nie podaje, więc spiker jej nie zapowiada); mecz młodzieżowy — spokojny ton, bez okrzyków.
// Lekki moduł (tylko typy z silnika meczu). Liczby i nazwiska wyłącznie z silnika gry.
import type { MeczLive, ScenGol } from "../meczNaZywo";
import type { StanGry, Zawodnik } from "../types";
import { JEZYKI, jezykKraju, type ZestawJezyka } from "./jezyki";
import type { SpikerKlubu } from "./osoba";

export interface KwestiaObca { kto: "spiker" | "kibice"; tekst: string; emocje: number; po: number; jezyk?: string; pl?: string }
export interface GospodarzZaGranica { kraj: string; jezyk: string; klucz: string }
export const KADRA_PL = "kadra-pl", KADRA_RYWAL = "kadra-rywal";

/** Kraj gospodarza zawodów, gdy mecz jest za granicą (klub z pucharów UEFA albo kadra rywala u siebie); w Polsce — brak. */
export function gospodarzZaGranica(s: StanGry, m: Pick<MeczLive, "dom" | "puchar">): GospodarzZaGranica | undefined {
  const id = m.dom.klubId, k = s.kluby[id] as (StanGry["kluby"][string] & { krajUefa?: string }) | undefined;
  const neutralny = !!(m.puchar as { neutralny?: boolean } | undefined)?.neutralny;
  if (id === KADRA_PL) return undefined;
  const kraj = id === KADRA_RYWAL ? k?.nazwa : k?.krajUefa;
  if (!kraj || kraj === "Polska") return undefined;
  if (neutralny) return { kraj: "teren neutralny", jezyk: "en", klucz: `neutralny:${m.puchar?.nazwa ?? kraj}` };
  return { kraj, jezyk: jezykKraju(kraj), klucz: id === KADRA_RYWAL ? `kadra:${kraj}` : `klub:${k?.nazwa ?? id}` };
}
/** Język gości (komunikat dla ich sektora — UEFA SSR art. 46): klub polski — polski, klub/kadra z zagranicy — język kraju. */
export function jezykGosci(s: StanGry, m: Pick<MeczLive, "gosc">): string {
  const id = m.gosc.klubId, k = s.kluby[id] as (StanGry["kluby"][string] & { krajUefa?: string }) | undefined;
  if (id === KADRA_PL) return "pl";
  const kraj = id === KADRA_RYWAL ? k?.nazwa : k?.krajUefa;
  return !kraj || kraj === "Polska" ? "pl" : jezykKraju(kraj);
}
export const meczKadr = (m: Pick<MeczLive, "dom" | "gosc">) => [KADRA_PL, KADRA_RYWAL].includes(m.dom.klubId) || [KADRA_PL, KADRA_RYWAL].includes(m.gosc.klubId);

/** Mecz młodzieżowy (model): nazwa rozgrywek (U-xx, junior, CLJ) albo średni wiek pierwszych składów ≤ 19 lat (dane silnika). */
export function mlodziezowy(s: StanGry, m: Pick<MeczLive, "dom" | "gosc" | "puchar">): boolean {
  if (/\bU-?\d{2}\b|junior|CLJ/i.test(m.puchar?.nazwa ?? "") || /\bU-?\d{2}\b/.test(s.kluby[m.dom.klubId]?.nazwa ?? "")) return true;
  const ids = [...(m.dom.start?.length ? m.dom.start : m.dom.naBoisku ?? []), ...(m.gosc.start?.length ? m.gosc.start : m.gosc.naBoisku ?? [])];
  const w = ids.map((id) => s.zawodnicy[id]?.wiek).filter((x): x is number => typeof x === "number");
  return w.length >= 14 && w.reduce((a, b) => a + b, 0) / w.length <= 19;
}

const J = (k: string): ZestawJezyka => JEZYKI[k] ?? JEZYKI.en;
const naz = (z?: Zawodnik) => (z ? `${z.imie} ${z.nazwisko}`.trim() : "");
/** Kwestia w języku gospodarza z polskim tłumaczeniem (napisy). */
function KO(sp: SpikerKlubu, f: (j: ZestawJezyka) => string, emocje = 0.3, po = 400, jezyk = sp.jezyk ?? "en"): KwestiaObca {
  const j = J(jezyk);
  return { kto: "spiker", tekst: f(j), pl: jezyk === "pl" ? undefined : f(JEZYKI.pl), jezyk: j.kod, emocje, po };
}

export function obcePowitanie(s: StanGry, m: MeczLive, sp: SpikerKlubu): KwestiaObca[] {
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return [];
  return [KO(sp, (j) => `${j.witamy} ${j.mikrofon(`${sp.imie} ${sp.nazwisko}`)} ${kd.nazwa} – ${kg.nazwa}.`, 0.5, 0), KO(sp, (j) => j.gosci(kg.nazwa), 0.3, 500)];
}
export function obceSklady(s: StanGry, m: MeczLive, sp: SpikerKlubu): KwestiaObca[] {
  const lista = (ids: string[]) => ids.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z).sort((a, b) => (a.numer ?? 99) - (b.numer ?? 99)).map((z) => `${z.numer ?? ""} ${naz(z)}`.trim()).join(", ");
  const out: KwestiaObca[] = [];
  for (const st of [m.gosc, m.dom]) { const k = s.kluby[st.klubId]; const l = lista(st.start.length ? st.start : st.naBoisku); if (k && l) out.push({ ...KO(sp, () => `${k.nazwa}: ${l}.`, st === m.dom ? 0.5 : 0.1, 600), pl: `Skład — ${k.nazwa}: ${l}.` }); }
  return out;
}
/** S8: hymny przed meczem kadr (UEFA NL art. 50.03) — w języku spikera gospodarza; bez podawania kolejności. */
export function kwestieHymnow(s: StanGry, m: MeczLive, sp: SpikerKlubu): KwestiaObca[] {
  if (!meczKadr(m)) return [];
  return [KO(sp, (j) => j.hymny, 0.1, 900, sp.jezyk ?? "pl")];
}
export function obceGol(s: StanGry, m: MeczLive, sp: SpikerKlubu, g: ScenGol): KwestiaObca[] {
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId], z = s.zawodnicy[g.strzelec]; if (!kd || !kg) return [];
  const nrG = m.gole.indexOf(g), dotad = m.gole.slice(0, nrG + 1), gd = dotad.filter((x) => x.klubId === m.dom.klubId).length, gg = dotad.length - gd;
  const stan = KO(sp, () => `${kd.nazwa} ${nrG >= 0 ? gd : m.gd}, ${kg.nazwa} ${nrG >= 0 ? gg : m.gg}.`, 0.2, 900);
  if (g.typ === "samoboj" || !z) return [stan];
  return g.klubId === m.dom.klubId ? [KO(sp, (j) => j.gol(String(z.numer ?? ""), naz(z)), 0.9, 0), stan] : [KO(sp, (j) => j.golGosci(naz(z)), 0, 0), stan];
}
export function obceZmiana(s: StanGry, m: MeczLive, sp: SpikerKlubu, klubId: string, schodzi: string, wchodzi: string): KwestiaObca[] {
  const kl = s.kluby[klubId], zs = s.zawodnicy[schodzi], zw = s.zawodnicy[wchodzi]; if (!kl || !zs || !zw) return [];
  return [KO(sp, (j) => j.zmiana(kl.nazwa, naz(zw), naz(zs)), klubId === m.dom.klubId ? 0.4 : 0, 0)];
}
export const obceDoliczony = (sp: SpikerKlubu, minut: number): KwestiaObca[] => (minut > 0 ? [KO(sp, (j) => j.doliczony(minut), 0.3, 0)] : []);
export const obceFrekwencja = (sp: SpikerKlubu, widzowie: number): KwestiaObca[] => (widzowie > 0 ? [KO(sp, (j) => j.frekwencja(widzowie), 0.3, 0)] : []);
export function obcePozegnanie(s: StanGry, m: MeczLive, sp: SpikerKlubu, o: { sektorGosci: boolean; karne?: [number, number] }): KwestiaObca[] {
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return [];
  const out = [KO(sp, (j) => `${j.koniec} ${kd.nazwa} ${m.gd}, ${kg.nazwa} ${m.gg}${o.karne ? ` (${o.karne[0]}:${o.karne[1]})` : ""}.`, m.gd > m.gg ? 0.7 : 0.2, 0)];
  if (o.sektorGosci) out.push(KO(sp, (j) => j.zostan, 0, 800, jezykGosci(s, m))); // UEFA SSR art. 46: w języku gości
  out.push(KO(sp, (j) => j.dziekujemy, 0.3, 800));
  return out;
}
/** Bezpieczeństwo za granicą: rasizm — komunikat procedury UEFA (krok 1–2); inne zdarzenia — neutralny apel (bez kar). */
export function obceBezpieczenstwo(sp: SpikerKlubu, dyskryminacja: boolean): KwestiaObca[] {
  return [KO(sp, (j) => (dyskryminacja ? j.rasizm : j.apel), dyskryminacja ? 0.1 : 0.2, 0)];
}
