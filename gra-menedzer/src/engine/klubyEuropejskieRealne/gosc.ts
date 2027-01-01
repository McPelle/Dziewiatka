// Klub-gość w pucharach europejskich (rywal klubu gracza) z PRAWDZIWYCH danych (scripts/kluby-europejskie): wybór listy A/B
// z prawdziwej kadry, pozycje szczegółowe, wzrost/waga, numery, kariery (historia.ts) i rejestracja prawdziwych strojów
// (3 komplety z pola + bramkarskie) w słowniku strojów gry, z którego korzystają mecz na żywo, Mecz3D, przedmeczówka,
// zdjęcia i portrety (ui/strojeDane.kity → po nazwie klubu). Moduł bez zależności od świata gry (brak cykli importów).
// Brak danych = pole puste: zawodnik bez opublikowanej kariery ma tylko obecny klub (bez statystyk), kompletu bramkarskiego
// bez źródła nie zmyślamy — dobiera go generator strojów gry (kontrast z obiema drużynami).
import type { PozycjaSzczegolowa, WpisKariery } from "../types";
import type { KompletEuro, StrojeEuro, ZawodnikKlubuEuro } from "../../data/kluby-europejskie/typy";
import type { WpisKarieryEuro } from "../../data/kluby-europejskie/typyRealne";
import { STROJE_KLUBOW, type StrojPole } from "../../data/stroje";
import { STROJE_BRAMKARZY, type StrojBR } from "../../data/strojeBramkarzy";

const POZS: Record<string, PozycjaSzczegolowa> = { BR: "BR", LO: "LO", SO: "SO", PO: "PO", LWA: "LWA", PWA: "PWA", DP: "DP", SP: "SP", LP: "LP", PP: "PP", OP: "OP", LS: "LS", PS: "PS", NAP: "NAP", DN: "DN" };
const KAT: Record<PozycjaSzczegolowa, ZawodnikKlubuEuro["pozycja"]> = { BR: "BR", LO: "OBR", SO: "OBR", PO: "OBR", LWA: "OBR", PWA: "OBR", DP: "POM", SP: "POM", LP: "POM", PP: "POM", OP: "POM", LS: "NAP", PS: "NAP", NAP: "NAP", DN: "NAP" };
/** Pozycja szczegółowa z danych (tylko gdy zgodna z kategorią — dane z różnych źródeł). */
export function pozSzczEuro(p: Pick<ZawodnikKlubuEuro, "pozycja" | "pozycjaSzczegolowa">): PozycjaSzczegolowa | undefined {
  const s = p.pozycjaSzczegolowa ? POZS[p.pozycjaSzczegolowa] : undefined;
  return s && KAT[s] === p.pozycja ? s : undefined;
}

const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const wiekW = (dataUr: string | undefined, rok: number) => (dataUr && /^\d{4}/.test(dataUr) ? rok - Number(dataUr.slice(0, 4)) : undefined);

export interface WybranyEuro { z: ZawodnikKlubuEuro; lista: "A" | "B"; /** 0 = podstawowy, 1 = rotacja, 2 = rezerwowy/młodzież — do modelu siły (dane nie podają ocen) */ rola: 0 | 1 | 2 }
/** Zgłoszenie UEFA klubu-gościa z prawdziwej kadry: lista A (maks. 25, w tym min. 2 bramkarzy — art. 31) i lista B (ur. od
 *  1.01.(rok−21), max 5). Kolejność „ważności” bez ocen ze źródeł — MODEL: numer z pierwszej drużyny (1–11 > 12–30 > wyższe >
 *  brak), wiek 22–32, kapitan; deterministycznie. Gdy kadra ma ≤ 25 zawodników — wszyscy na liście A. */
export function wybierzZgloszenieEuro(kadra: ZawodnikKlubuEuro[], rok: number, kapitanowie: Set<string> = new Set()): WybranyEuro[] {
  const ocena = (z: ZawodnikKlubuEuro) => {
    const w = wiekW(z.dataUr, rok); const n = z.numer ?? 0;
    return (n >= 1 && n <= 11 ? 4 : n >= 12 && n <= 30 ? 3 : n > 30 ? 1.5 : 0) + (w == null ? 0 : w >= 22 && w <= 32 ? 1.2 : w >= 20 && w <= 34 ? 0.6 : 0)
      + (kapitanowie.has(`${z.nazwisko}|${z.dataUr ?? ""}`) ? 1 : 0) + (hasz(`${z.nazwisko}|${z.imie}`) % 100) / 1000;
  };
  const posort = [...kadra].sort((a, b) => ocena(b) - ocena(a));
  const MIN: Record<ZawodnikKlubuEuro["pozycja"], number> = { BR: 3, OBR: 7, POM: 7, NAP: 4 };
  const A: ZawodnikKlubuEuro[] = [];
  if (kadra.length <= 25) A.push(...posort);
  else {
    for (const poz of ["BR", "OBR", "POM", "NAP"] as const) A.push(...posort.filter((z) => z.pozycja === poz).slice(0, MIN[poz]));
    for (const z of posort) { if (A.length >= 25) break; if (!A.includes(z)) A.push(z); }
  }
  const granicaB = `${rok - 21}-01-01`;
  const B = posort.filter((z) => !A.includes(z) && z.dataUr && z.dataUr >= granicaB).slice(0, 5);
  // role: 11 najwyżej ocenionych w układzie 1-4-3-3 (1 BR, 4 OBR, 3 POM, 3 NAP), kolejnych 8 — rotacja
  const podst = new Set<ZawodnikKlubuEuro>(); const ile: Record<string, number> = { BR: 1, OBR: 4, POM: 3, NAP: 3 };
  for (const z of A) if ((ile[z.pozycja] ?? 0) > 0) { podst.add(z); ile[z.pozycja]--; }
  let rot = 0;
  return [...A.map((z): WybranyEuro => ({ z, lista: "A", rola: podst.has(z) ? 0 : rot++ < 8 ? 1 : 2 })), ...B.map((z): WybranyEuro => ({ z, lista: "B", rola: 2 }))];
}

/** Kariera z danych (historia.ts) → format gry; brak opublikowanej historii → tylko obecny klub, bez statystyk. */
/** Nazwa klubu do porównań: bez znaków, nawiasów i skrótów formy („Shelbourne F.C.” = „Shelbourne”). */
export const normNazwyKlubu = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ł/g, "l").replace(/ø/g, "o").replace(/đ/g, "d").replace(/\(.*?\)/g, "").replace(/\b([a-z])\.\s?(?=[a-z]\b)/g, "$1").replace(/\./g, " ").replace(/\b(fc|fk|sk|sc|cf|ac|afc|nk|kf|ks|cd|club|jk|sl|sp|ss|sv|bk|if|rc|cp|pfc|hnk|gnk|mfk|as|ud|sd)\b/g, "").replace(/[^a-z0-9]/g, "");
const normK = normNazwyKlubu;
export function karieraEuroDoGry(h: ZawodnikKlubuEuro["historia"] | undefined, klub: string, rok: number, inneNazwy: (string | undefined)[] = [], /** gra tu na wypożyczeniu (klubyUefa/przynaleznosc) */ wypozyczony = false): WpisKariery[] {
  const out: WpisKariery[] = [];
  const nazwy = new Set([klub, ...inneNazwy].filter((x): x is string => !!x).map(normK));
  for (const w of h ?? []) {
    if (!w.klub || !w.od) continue;
    const m = w.mecze ?? -1, g = w.gole ?? -1;
    out.push({ klub: w.klub, od: w.od, do: w.do ?? null, mecze: Math.max(0, m), gole: Math.max(0, g), ...(m < 0 ? { bezStat: true } : {}), ...((w as { wyp?: boolean }).wyp ? { wypozyczenie: true } : {}) });
  }
  if (!out.some((w) => w.do === null)) {
    // etap w tym klubie zapisany w źródle z rokiem końca (stan danych z bieżącego roku) — to obecny klub, nie nowy wpis
    const tu = [...out].reverse().find((w) => nazwy.has(normK(w.klub)) && !w.wypozyczenie && (w.do ?? 0) >= rok - 1);
    if (tu) { tu.do = null; tu.klub = klub; } else out.push({ klub, od: rok, do: null, mecze: 0, gole: 0, bezStat: true });
  } else for (const w of out) if (w.do === null && nazwy.has(normK(w.klub))) w.klub = klub; // nazwa klubu jak w grze
  // Obecny klub zawsze jest w karierze pod nazwą z gry: zakończone w tym roku wypożyczenie do niego to ten sam etap, a gdy źródło go jeszcze nie zna — nowy wpis bez statystyk.
  if (!out.some((w) => w.klub === klub)) {
    const tu = out.filter((w) => nazwy.has(normK(w.klub)) && (w.do === null || w.do >= rok - 1)).sort((a, b) => a.od - b.od || (a.do ?? 9999) - (b.do ?? 9999)).pop();
    if (tu) tu.klub = klub;
    else { if (!wypozyczony) for (const w of out) if (w.do === null) w.do = Math.max(w.od, rok); out.push({ klub, od: rok, do: null, mecze: 0, gole: 0, bezStat: true, ...(wypozyczony ? { wypozyczenie: true } : {}) }); }
  }
  return out.sort((a, b) => a.od - b.od || (a.do ?? 9999) - (b.do ?? 9999));
}
/** Wiersz kariery z historia.ts → pole `historia` formatu wspólnego (ZawodnikKlubuEuro). */
export const historiaZWierszy = (h: WpisKarieryEuro[]): NonNullable<ZawodnikKlubuEuro["historia"]> =>
  h.map(([klub, od, d, m, g, wyp]) => ({ klub, od, ...(d ? { do: d } : {}), ...(m >= 0 ? { mecze: m } : {}), ...(g >= 0 ? { gole: g } : {}), ...(wyp ? { wyp: true } : {}) }));

// ——— stroje → słownik strojów gry (data/stroje.ts, data/strojeBramkarzy.ts; czytane przez ui/strojeDane.kity po nazwie) ———
const WZOR: Record<NonNullable<KompletEuro["wzor"]>, [StrojPole["wzor"], string?]> = {
  gladki: ["jednolity"], pasy: ["pasy"], rekawy: ["rekaw"], pasyPoziome: ["jednolity", "poziome"], szarfa: ["jednolity", "szarfa"], polowki: ["jednolity", "polowki"], kratka: ["jednolity", "szachownica"],
  prazki: ["jednolity", "prazki"], pasPiers: ["jednolity", "pasPiers"], pasSrodek: ["jednolity", "pasSrodek"], pasSzeroki: ["jednolity", "pasSzeroki"], gradient: ["jednolity", "gradient"],
};
const ciemny = (h: string) => { const x = parseInt(h.slice(1), 16); return ((x >> 16) & 255) * 0.299 + ((x >> 8) & 255) * 0.587 + (x & 255) * 0.114 < 128; };
function kitZKompletu(c: KompletEuro, nazwa: string): StrojPole & { wzorSvg?: string; kolnierz?: string } {
  const [wzor, wzorSvg] = c.wzor ? WZOR[c.wzor] : (["jednolity"] as [StrojPole["wzor"]]);
  const dodatek = c.kolor2 ?? (c.spodenki !== c.koszulka ? c.spodenki : ciemny(c.koszulka) ? "#ffffff" : "#111111");
  return { nazwa, baza: c.koszulka, dodatek, wzor, spodenki: c.spodenki, getry: c.getry, ...(wzorSvg ? { wzorSvg } : {}), ...(c.kolnierz ? { kolnierz: c.kolnierz } : {}) };
}
/** Prawdziwe komplety klubu w formacie słownika strojów gry (role z podpisu: „Domowy 2026/27” itd.). */
export function strojeEuroDoGry(st: StrojeEuro | undefined): { pole: StrojPole[]; bramkarz: StrojBR[] } {
  if (!st) return { pole: [], bramkarz: [] };
  const sez = st.sezon ? ` ${st.sezon}` : "";
  const pole = ([["domowy", "Domowy"], ["wyjazdowy", "Wyjazdowy"], ["trzeci", "Trzeci"]] as const).filter(([k]) => st[k])
    .map(([k, n]) => kitZKompletu(st[k]!, /^(Domowy|Wyjazdowy|Trzeci)/.test(st[k]!.opis ?? "") ? st[k]!.opis! : n + sez));
  const bramkarz = (st.bramkarz ?? []).map((c, i) => { const k = kitZKompletu(c, `Bramkarski ${i + 1}`); return { ...k, wzor: k.wzor } as StrojBR; });
  return { pole, bramkarz };
}
const ZAREJESTROWANE = new Set<string>();
/** Rejestruje prawdziwe stroje klubu zagranicznego pod nazwą, pod którą klub występuje w grze. Nie nadpisuje strojów
 *  klubów z danych gry (polskich itd.) — tylko nazwy wolne albo już zarejestrowane tutaj. Zwraca true, gdy coś dopisano. */
export function zarejestrujStrojeEuro(nazwa: string, st: StrojeEuro | undefined): boolean {
  if (!nazwa || !st) return false;
  if (STROJE_KLUBOW[nazwa] && !ZAREJESTROWANE.has(nazwa)) return false;
  const { pole, bramkarz } = strojeEuroDoGry(st);
  if (!pole.length) return false;
  const jest = STROJE_KLUBOW[nazwa];
  if (jest && JSON.stringify(jest) === JSON.stringify(pole)) return false;
  STROJE_KLUBOW[nazwa] = pole;
  if (bramkarz.length && (!STROJE_BRAMKARZY[nazwa] || ZAREJESTROWANE.has(nazwa))) STROJE_BRAMKARZY[nazwa] = bramkarz;
  ZAREJESTROWANE.add(nazwa);
  return true;
}
export const strojeEuroZarejestrowane = (nazwa: string) => ZAREJESTROWANE.has(nazwa);
