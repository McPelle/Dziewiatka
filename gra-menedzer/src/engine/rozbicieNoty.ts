// P46 (2.1.18): rozbicie noty meczowej 1–10 — co dało plus, co minus. Bez nowej mechaniki: składniki to te same wagi,
// którymi liczy silnik (mecz symulowany: mecz.ts → ocenDruzyne; mecz na żywo: meczNaZywo.ts → ocena(): start noty,
// gole, asysty, kartki, stracone gole, ocenyKoncowe, decyzje zawodnika „z oczu”). Silnik meczu NIE jest tu zmieniany —
// rozbicie odtwarza składniki z protokołu, a to, czego silnik nie zapisuje osobno, idzie do jednej pozycji „reszta”
// (losowy rozrzut dnia / stałość formy, a w meczu na żywo także strzały, obrony, dotknięcia piłki). Zgodność wag pilnuje
// parytet 92 (tester czyta źródła silnika). Czego silnik nie udostępnia — patrz BRAKI i README (sekcja P46).
import type { Pozycja, StanGry, Wynik, Zawodnik } from "./types";
import type { MeczZawodnika } from "./karieraZawodnika/typy";

export interface SkladnikNoty { klucz: string; etykieta: string; wartosc: number }
export interface RozbicieNoty { nota: number; model: "symulacja" | "naZywo"; skladniki: SkladnikNoty[]; reszta: number; opisReszty: string; braki: string[] }
export interface DaneNoty {
  poz: Pozycja; umiej: number; forma: number;
  gole: number; asysty: number; zolta: boolean; czerwona: boolean; samoboje?: number;
  strzelone: number; stracone: number; nota: number;
  /** decyzje zawodnika w meczu na żywo (MeczZawodnika.zOczu.lista) — mecz grany */
  decyzje?: { efekt: string; sukces: boolean }[];
  model: "symulacja" | "naZywo";
  /** czego w danych brakuje (np. asysty w protokole meczu menedżera) */
  braki?: string[];
}

/** Wagi silnika symulacji (mecz.ts: ocenDruzyne / rozliczenie meczu na żywo bez ocen). */
export const WAGI_SYM = { baza: 6.0, ovr: 0.8, golObr: 1.8, golPom: 1.4, golNap: 1.1, asysta: 0.8, czysteBr: 1.6, czysteObr: 0.8, straconyBr: 0.5, straconyObr: 0.35, limitStraconych: 1.8, wygrana: 0.5, porazka: -0.4, forma: 0.06, czerwona: -2.6, zolta: -0.3 } as const;
/** Wagi meczu na żywo (meczNaZywo.ts: start noty, zapiszGol, kartki, ocenyKoncowe, decyzje „z oczu”). */
export const WAGI_ZYWO = { baza: 6.0, ovr: 0.8, forma: 0.06, gol: 1.1, asysta: 0.7, samoboj: -1, zolta: -0.3, czerwona: -2.4, straconyBrMecz: -0.35, straconyObrMecz: -0.12,
  wygrana: 0.5, porazka: -0.4, czysteBr: 1.2, czysteObr: 0.7, straconyBr: 0.35, straconyObr: 0.25, limitStraconych: 1.5 } as const;
/** Efekty decyzji zawodnika (meczNaZywo: rozliczenie decyzji) → zmiana noty. Klucz = tekst efektu z protokołu. */
export const WAGI_DECYZJI: Record<string, number> = {
  "celne podanie": 0.1, "kluczowe podanie": 0.16, "strata": -0.15, "strata i gol rywala": -0.15, "minął rywala": 0.2, "strata w dryblingu": -0.15,
  "dośrodkowanie na głowę": 0.08, "dośrodkowanie wybite": -0.06, "odbiór": 0.22, "odbiór pressingiem": 0.18, "nieudany odbiór": -0.08, "pressing ominięty": -0.03,
  "strzał obroniony": 0.03, "karny obroniony": -0.6, "karny zmarnowany": -0.7, "karny bez gola — rzut wolny pośredni": -0.5,
};
/** Nazwy efektów dla gracza (strata zakończona golem rywala = błąd prowadzący do gola). */
const NAZWA_EFEKTU: Record<string, string> = { "strata i gol rywala": "błąd prowadzący do gola (strata)", "strata": "strata piłki", "strata w dryblingu": "przegrany pojedynek w dryblingu", "minął rywala": "wygrany pojedynek w dryblingu", "odbiór": "wygrany odbiór", "nieudany odbiór": "przegrany odbiór" };
/** Czego silnik nie zapisuje osobno (opis dla gracza i README). */
export const BRAKI_SILNIKA = ["straty piłki, pojedynki i błędy poza decyzjami z widoku z oczu (silnik meczu na żywo nie zapisuje zmian noty osobno)", "w meczu symulowanym: pojedynki i straty (model symulacji ich nie liczy)", "dotknięcia piłki (premia na koniec meczu na żywo)", "asystent gola w protokole meczu"];

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Rozbicie noty na składniki silnika + reszta (to, czego silnik nie zapisuje osobno). */
export function rozbijNote(d: DaneNoty): RozbicieNoty {
  const S: SkladnikNoty[] = [];
  const dodaj = (klucz: string, etykieta: string, w: number) => { if (Math.abs(w) >= 0.005) S.push({ klucz, etykieta, wartosc: r2(w) }); };
  const obr = d.poz === "BR" || d.poz === "OBR";
  const wynik = d.strzelone > d.stracone ? 1 : d.strzelone < d.stracone ? -1 : 0;
  if (d.model === "symulacja") {
    const W = WAGI_SYM;
    dodaj("baza", "Punkt wyjścia", W.baza);
    dodaj("ovr", "Umiejętności (OVR)", ((d.umiej - 50) / 100) * W.ovr);
    dodaj("gole", `Gole (${d.gole})`, d.gole * (obr ? W.golObr : d.poz === "POM" ? W.golPom : W.golNap));
    dodaj("asysty", `Asysty (${d.asysty})`, d.asysty * W.asysta);
    if (obr) { if (d.stracone === 0) dodaj("czyste", "Czyste konto", d.poz === "BR" ? W.czysteBr : W.czysteObr); else dodaj("stracone", `Stracone gole (${d.stracone})`, -Math.min(W.limitStraconych, d.stracone * (d.poz === "BR" ? W.straconyBr : W.straconyObr))); }
    dodaj("wynik", wynik === 1 ? "Zwycięstwo drużyny" : wynik === -1 ? "Porażka drużyny" : "Remis", wynik === 1 ? W.wygrana : wynik === -1 ? W.porazka : 0);
    dodaj("forma", "Forma", d.forma * W.forma);
    dodaj("kartki", d.czerwona ? "Czerwona kartka" : "Żółta kartka", d.czerwona ? W.czerwona : d.zolta ? W.zolta : 0);
  } else {
    const W = WAGI_ZYWO;
    dodaj("baza", "Punkt wyjścia", W.baza);
    dodaj("ovr", "Umiejętności (OVR)", ((d.umiej - 50) / 100) * W.ovr);
    dodaj("forma", "Forma", d.forma * W.forma);
    dodaj("gole", `Gole (${d.gole})`, d.gole * W.gol);
    dodaj("asysty", `Asysty (${d.asysty})`, d.asysty * W.asysta);
    if (d.samoboje) dodaj("samoboje", `Gol samobójczy (${d.samoboje})`, d.samoboje * W.samoboj);
    dodaj("kartki", d.czerwona ? "Czerwona kartka" : "Żółta kartka", d.czerwona ? W.czerwona + (d.zolta ? W.zolta : 0) : d.zolta ? W.zolta : 0);
    if (d.poz === "BR") dodaj("straconeMecz", `Gole stracone w trakcie meczu (${d.stracone})`, d.stracone * W.straconyBrMecz);
    else if (d.poz === "OBR") dodaj("straconeMecz", `Gole stracone w trakcie meczu (${d.stracone})`, d.stracone * W.straconyObrMecz);
    dodaj("wynik", wynik === 1 ? "Zwycięstwo drużyny" : wynik === -1 ? "Porażka drużyny" : "Remis", wynik === 1 ? W.wygrana : wynik === -1 ? W.porazka : 0);
    if (obr) { if (d.stracone === 0) dodaj("czyste", "Czyste konto", d.poz === "BR" ? W.czysteBr : W.czysteObr); else dodaj("stracone", "Defensywa na koniec meczu", -Math.min(W.limitStraconych, d.stracone * (d.poz === "BR" ? W.straconyBr : W.straconyObr))); }
    // decyzje zawodnika (mecz z oczu): plusy i minusy według efektu z protokołu
    const grupy = new Map<string, { n: number; w: number }>();
    for (const x of d.decyzje ?? []) { const w = WAGI_DECYZJI[x.efekt]; if (w == null) continue; const g = grupy.get(x.efekt) ?? { n: 0, w: 0 }; g.n++; g.w += w; grupy.set(x.efekt, g); }
    for (const [ef, g] of [...grupy].sort((a, b) => b[1].w - a[1].w)) dodaj(`decyzja:${ef}`, `${NAZWA_EFEKTU[ef] ?? ef} (${g.n}×)`, g.w);
  }
  const suma = S.reduce((a, x) => a + x.wartosc, 0);
  const reszta = r2(d.nota - suma);
  return {
    nota: d.nota, model: d.model, skladniki: S, reszta,
    opisReszty: d.model === "symulacja" ? "Dyspozycja dnia (losowy rozrzut zależny od stałości formy) i skala 1–10" : "Pozostałe akcje meczu (strzały, obrony, dotknięcia piłki), dyspozycja dnia i skala 1–10",
    braki: [...(d.braki ?? []), ...(d.model === "naZywo" && !d.decyzje ? ["decyzje zawodnika (mecz bez widoku z oczu)"] : [])],
  };
}

/** Kariera zawodnika: rozbicie noty z dziennika meczu (MeczZawodnika). Mecz z oczu zawodnika = model meczu na żywo. */
export function rozbicieMeczuZawodnika(z: Zawodnik, m: MeczZawodnika): RozbicieNoty | null {
  if (m.nota == null || m.minuty <= 0) return null;
  const [moje, ich] = m.wynik.split(":").map(Number);
  return rozbijNote({ poz: z.poz, umiej: z.umiej, forma: z.forma, gole: m.gole, asysty: m.asysty, zolta: m.kartki > 0, czerwona: !!m.czerwona, strzelone: moje || 0, stracone: ich || 0, nota: m.nota,
    model: m.zOczu ? "naZywo" : "symulacja", decyzje: m.zOczu?.lista, braki: m.czerwona === undefined ? ["czerwona kartka (stary zapis: dziennik meczu zawodnika miał tylko nowe żółte)"] : [] }); // 2.1.23: pole czerwona z protokołu
}

/** Kariera menedżera: rozbicie noty zawodnika z protokołu meczu (Wynik: zdarzenia + oceny). */
export function rozbicieZWyniku(s: StanGry, w: Wynik, zid: string): RozbicieNoty | null {
  const z = s.zawodnicy[zid]; const o = w.oceny?.find((x) => x.id === zid);
  if (!z || !o) return null;
  const zd = w.zdarzenia ?? [];
  const mojKlubId = zd.find((x) => x.zawodnikId === zid)?.klubId ?? (s.kluby[w.dom]?.zawodnicy.includes(zid) ? w.dom : w.gosc);
  const dom = mojKlubId === w.dom;
  const gole = zd.filter((x) => x.typ === "gol" && x.zawodnikId === zid).length;
  const samoboje = zd.filter((x) => x.typ === "samoboj" && x.zawodnikId === zid).length;
  return rozbijNote({ poz: z.poz, umiej: z.umiej, forma: z.forma, gole, asysty: 0, samoboje, zolta: zd.some((x) => x.typ === "zolta" && x.zawodnikId === zid), czerwona: zd.some((x) => x.typ === "czerwona" && x.zawodnikId === zid),
    strzelone: dom ? w.gd : w.gg, stracone: dom ? w.gg : w.gd, nota: o.ocena, model: "symulacja", braki: ["asysty (protokół meczu nie zapisuje asystenta gola)", "czy mecz był grany na żywo (protokół tego nie zapisuje)"] });
}
