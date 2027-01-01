// Dane grafik TV meczu kadr (czysty TS): kraje drużyn (kod FIFA, konfederacja, barwy flagi), hymny w kolejności protokołu,
// zapowiedź meczu, plansze składu (z modułu oprawy TV — engine/realizmMeczu/oprawaTV.planszaSkladuTV — z oznaczeniami wg skórki),
// komplety strojów meczu (słownik strojów kadr rejestrowany przez świat meczu „Obejrzyj”), seria rzutów karnych, występy i gole
// w kadrze (dane reprezentacji zagranicznych — ładowane leniwie, bez haka w świecie meczu).
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry } from "../../../engine/types";
import type { OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { planszaSkladuTV, profilOprawyTV, type KoszulkaTV, type PlanszaSkladuTV, type ProfilOprawyTV } from "../../../engine/realizmMeczu/oprawaTV";
import { kontekstReprezentacji } from "../../../engine/generatorNaszywek/reprezentacje";
import { PO_KODZIE, kodKraju, nazwaKraju, nazwaRz } from "../../../engine/generatorSwiataReprezentacji/kraje";
import { BARWY_FLAG } from "../../../engine/naszywkiReprezentacji/barwyFlag";
import { STROJE_KLUBOW } from "../../../data/stroje";
import { barwyKlubu } from "../../../data/barwy";
import { STROJE_BRAMKARZY } from "../../../data/strojeBramkarzy";
import { rozbierzKlucz, skorkaKadr, type SkorkaKadr } from "./skorki";

/** Czy oprawa meczu to mecz reprezentacji (hak dla wspólnych komponentów oprawy TV). */
export const czyKadry = (o?: Pick<OprawaRozgrywek, "rodzaj"> | null): boolean => o?.rodzaj === "reprezentacja";

/** Kod FIFA drużyny meczu: kontekst świata meczu „Obejrzyj” → skrót klubu (kadra) → nazwa kraju. */
export function kodDruzyny(s: StanGry, klubId: string): string {
  const kr = kontekstReprezentacji(s)?.kraje?.[klubId]; if (kr) return kr;
  const k = s.kluby[klubId]; const sk = (k?.skrot ?? "").toUpperCase();
  if (PO_KODZIE[sk]) return sk;
  return kodKraju(k?.nazwa) ?? sk.slice(0, 3) ?? "???";
}

export interface KrajTV { klubId: string; kod: string; nazwa: string; konf: string; barwy: string[]; flagaUri?: string }
export function krajTV(s: StanGry, klubId: string): KrajTV {
  const kod = kodDruzyny(s, klubId); const k = s.kluby[klubId];
  const barwy = BARWY_FLAG[kod] ?? [...barwyKlubu(k?.nazwa ?? "")];
  return { klubId, kod, nazwa: PO_KODZIE[kod] ? nazwaKraju(kod) : k?.nazwa ?? kod, konf: PO_KODZIE[kod]?.konf ?? "UEFA", barwy, flagaUri: k?.herbWlasny };
}

/** Skórka meczu z kontekstem edycji (gospodarze turnieju, kraj gospodarza meczu towarzyskiego). */
export function skorkaMeczu(s: StanGry, m: Pick<MeczLive, "dom">, o: OprawaRozgrywek): SkorkaKadr {
  const kr = kontekstReprezentacji(s); const dom = krajTV(s, m.dom.klubId);
  return skorkaKadr(o, { gosp: kr?.edycja?.gosp, krajGosp: dom.kod, konfGosp: dom.konf, konf: kr?.konf ?? kr?.edycja?.konf });
}

/** Profil oprawy TV (moduł wspólny) dopasowany do skórki: oznaczenia (C w kółku vs (BR)/(K)), plansza, selekcjoner. */
export function profilKadr(o: OprawaRozgrywek, sk: SkorkaKadr): ProfilOprawyTV {
  const p = profilOprawyTV(o);
  const intl = sk.plansza.kapitan === "kolko";
  return { ...p, krój: sk.kroj, trener: sk.trener === "TRENER" ? "TRENER" : "SELEKCJONER", planszaSkladu: sk.plansza.wariant,
    oznaczenia: { br: sk.plansza.bramkarz === "BR" ? "BR" : "", k: intl ? "C" : "K", m: "", kolkoKapitana: intl },
    statystyki: sk.statystykiXg ? "pelne" : "podstawowe", zawodnikMeczu: sk.zawodnikMeczu, napisPowtorki: false, znakRealizatora: "nadawca" };
}

const kosz = (x?: { baza: string; dodatek: string; wzor?: string; wzorSvg?: string }): KoszulkaTV | undefined => x ? { baza: x.baza, dodatek: x.dodatek, wzor: x.wzor ?? "jednolity", ...(x.wzorSvg ? { wzorSvg: x.wzorSvg } : {}) } : undefined;
/** Komplet meczowy kadry (pierwszy komplet ze słownika strojów — świat meczu rejestruje prawdziwe stroje kadr; gość w kolizji barw —
 *  komplet wyjazdowy). */
export function kompletKadry(nazwa: string, wyjazd = false): { pole: KoszulkaTV; br: KoszulkaTV } | undefined {
  const st = STROJE_KLUBOW[nazwa]; if (!st?.length) return undefined;
  const pole = kosz(wyjazd && st[1] ? st[1] : st[0])!;
  const br = kosz(STROJE_BRAMKARZY[nazwa]?.[0]) ?? { baza: "#2b2b2b", dodatek: "#9be15d", wzor: "jednolity" };
  return { pole, br };
}
const roznica = (a: string, b: string) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

export interface PlanszaKadr { pl: PlanszaSkladuTV; kraj: KrajTV; kit: { pole: KoszulkaTV; br: KoszulkaTV } }
/** Plansze składu obu kadr (gospodarz → gość). Komplet gościa — wyjazdowy, gdy domowy zlewa się z gospodarzem. */
export function planszeKadr(s: StanGry, m: MeczLive, o: OprawaRozgrywek, p: ProfilOprawyTV): [PlanszaKadr, PlanszaKadr] {
  const kd = krajTV(s, m.dom.klubId), kg = krajTV(s, m.gosc.klubId);
  const pd = planszaSkladuTV(s, m, "dom", o, p), pg = planszaSkladuTV(s, m, "gosc", o, p);
  for (const x of [pd, pg]) if (/\b(vacant|wakat|tbd|n\/a)\b/i.test(x.trener ?? "")) x.trener = ""; // dane świata: „Vacant” — stanowisko nieobsadzone, plansza bez nazwiska
  const nd = s.kluby[m.dom.klubId]?.nazwa ?? "", ng = s.kluby[m.gosc.klubId]?.nazwa ?? "";
  const kitD = kompletKadry(nd) ?? { pole: pd.koszulka, br: pd.koszulkaBr };
  let kitG = kompletKadry(ng) ?? { pole: pg.koszulka, br: pg.koszulkaBr };
  if (roznica(kitG.pole.baza, kitD.pole.baza) < 90) kitG = kompletKadry(ng, true) ?? kitG;
  return [{ pl: pd, kraj: kd, kit: kitD }, { pl: pg, kraj: kg, kit: kitG }];
}

// ——— hymny ———
export interface HymnTV { strona: "dom" | "gosc"; kod: string; kraj: string; tytul: string; tytulEn?: string }
/** Hymny w kolejności protokołu: najpierw goście (na turnieju — drużyna wymieniona druga), potem gospodarze. Brak tytułu w danych —
 *  sama nazwa kraju (plansza „HYMN PAŃSTWOWY”). */
/** Uzupełnienie luk w danych hymnów (generatorSwiataReprezentacji/dane/kraje.ts: puste pole) — tylko pewne tytuły oficjalne;
 *  niepewne (np. Gibraltar, Kajmany, Afganistan) zostają bez tytułu. */
const HYMNY_UZUP: Record<string, string> = {
  SUI: "Schweizerpsalm", URU: "Himno Nacional de Uruguay", UZB: "O‘zbekiston Respublikasining Davlat Madhiyasi", FIN: "Maamme",
  CUW: "Himno di Kòrsou", FRO: "Tú alfagra land mítt", TKM: "Garaşsyz, Bitarap Türkmenistanyň Döwlet Gimni", HKG: "Yìyǒngjūn Jìnxíngqǔ",
  MAC: "Yìyǒngjūn Jìnxíngqǔ", PUR: "La Borinqueña", NCL: "Soyons unis, devenons frères", TAH: "Ia Ora 'O Tahiti Nui", MRI: "Motherland",
  ARU: "Aruba Dushi Tera", COK: "Te Atua Mou E", ASA: "Amerika Samoa", VIR: "The Star-Spangled Banner",
};
/** Poprawki tytułów w danych świata (tam, gdzie wpisano opis po angielsku zamiast tytułu hymnu) — realne tytuły. */
const HYMNY_POPRAWKI: Record<string, string> = {
  RSA: "Nkosi Sikelel' iAfrika", YEM: "Al-Jumhuriyah al-Muttahidah", LBN: "Kulluna lil-watan",
};
export function hymnyMeczu(s: StanGry, m: Pick<MeczLive, "dom" | "gosc">): HymnTV[] {
  const h = (strona: "dom" | "gosc"): HymnTV => { const k = krajTV(s, strona === "dom" ? m.dom.klubId : m.gosc.klubId); const d = PO_KODZIE[k.kod];
    return { strona, kod: k.kod, kraj: k.nazwa, tytul: HYMNY_POPRAWKI[k.kod] || d?.hymn || HYMNY_UZUP[k.kod] || "", tytulEn: d?.hymnEn || undefined }; };
  return [h("gosc"), h("dom")];
}

// ——— zapowiedź meczu ———
export interface ZapowiedzTV { naglowek: string; faza: string; stadion: string; miasto: string; pogoda?: string; temp?: number; neutralny: boolean; kategoria: string }
export function zapowiedzMeczu(s: StanGry, m: MeczLive, o: OprawaRozgrywek): ZapowiedzTV {
  const k = s.kluby[m.dom.klubId]; const { kat } = rozbierzKlucz(o);
  const r = m.realizm as { pogoda?: { temp?: number; nazwa?: string } } | undefined;
  return { naglowek: o.krotka, faza: o.znak ?? o.faza ?? "", stadion: (m.puchar as { obiekt?: string } | undefined)?.obiekt ?? k?.stadion ?? "", miasto: k?.miasto ?? "",
    pogoda: r?.pogoda?.nazwa, temp: r?.pogoda?.temp, neutralny: !!(m.puchar as { neutralny?: boolean } | undefined)?.neutralny,
    kategoria: kat && kat !== "A" ? kat.replace(/^U(\d+)/, "U-$1") : "" };
}

// ——— rzuty karne ———
export type StrzalKarny = "gol" | "pudlo" | "czeka";
export interface SeriaKarnychTV { dom: StrzalKarny[]; gosc: StrzalKarny[]; wynik: [number, number]; pierwszy: "dom" | "gosc"; nastepny?: { strona: "dom" | "gosc"; nazwisko: string }; koniec: boolean; zwyciezca?: "dom" | "gosc" }
/** Seria rzutów karnych pod belką: co najmniej 5 pól na drużynę (pierwsza piątka), potem seria do rozstrzygnięcia. */
export function seriaKarnych(s: StanGry, m: Pick<MeczLive, "karne">): SeriaKarnychTV | null {
  const k = m.karne; if (!k) return null;
  const n = Math.max(5, k.d.length, k.g.length + (k.g.length < k.d.length ? 1 : 0));
  const pole = (l: boolean[]) => Array.from({ length: n }, (_, i): StrzalKarny => (i < l.length ? (l[i] ? "gol" : "pudlo") : "czeka"));
  const pierwszy = k.pierwszy ?? "dom";
  const strona: "dom" | "gosc" = k.d.length === k.g.length ? pierwszy : k.d.length < k.g.length ? "dom" : "gosc";
  const lista = strona === "dom" ? k.wykD : k.wykG; const i = strona === "dom" ? k.d.length : k.g.length;
  const z = lista.length ? s.zawodnicy[lista[i % lista.length]] : undefined;
  return { dom: pole(k.d), gosc: pole(k.g), wynik: [k.d.filter(Boolean).length, k.g.filter(Boolean).length], pierwszy,
    nastepny: !k.zwyciezca && z ? { strona, nazwisko: z.nazwisko } : undefined, koniec: !!k.zwyciezca, zwyciezca: k.zwyciezca };
}

// ——— występy i gole w kadrze ———
export type Capsy = Record<string, { mecze?: number; gole?: number }>;
const CAPSY = new Map<string, Promise<Capsy>>();
/** Występy i gole w reprezentacji (dane kadr zagranicznych; id zawodnika w świecie meczu = „swiat3d:<id>”). */
export function wczytajCapsy(kod: string, kat: string): Promise<Capsy> {
  const klucz = `${kod}:${kat}`; const b = CAPSY.get(klucz); if (b) return b;
  const p = import("../../../engine/reprezentacjeZagraniczne").then(async (rz) => {
    const lista = await rz.zawodnicyZ(nazwaRz(kod), (kat || "A") as never).catch(() => []);
    const out: Capsy = {}; for (const z of lista) if ((z.mecze ?? -1) >= 0 || (z.gole ?? -1) >= 0) out[`swiat3d:${z.id}`] = { mecze: z.mecze != null && z.mecze >= 0 ? z.mecze : undefined, gole: z.gole != null && z.gole >= 0 ? z.gole : undefined };
    return out;
  }).catch(() => ({}));
  CAPSY.set(klucz, p); return p;
}

/** Tekst etapu VAR po polsku (stany belki: sprawdzanie → analiza na monitorze → decyzja). */
export const ETAP_VAR: Record<"sprawdzanie" | "analiza" | "decyzja", string> = { sprawdzanie: "SPRAWDZANIE", analiza: "ANALIZA NA MONITORZE", decyzja: "DECYZJA" };
