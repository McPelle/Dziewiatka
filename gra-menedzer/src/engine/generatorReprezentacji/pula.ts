// Pula kandydatów do kadr: (1) polscy zawodnicy świata gry (wszystkie szczeble, także klub gracza i jego akademia),
// (2) prawdziwi kadrowicze grający poza polskimi ligami świata gry (Wikipedia/PZPN, kadrowiczeRealne.ts), (3) obserwowani
// Polacy, którzy wyjechali z ligi za granicę (generatorRynku usuwa ich ze świata — tu zostają jako kadrowicze),
// (4) wirtualne roczniki U-15/U-16 z akademii centralnych (z DNA; ten sam chłopak rok później jest w U-16, potem U-17).
import { EURO_WSZYSTKIE } from "../../data/europa-kluby";
import { dnaOsoby } from "../dna";
import { kwalifikujeDoPolski } from "../lista2Reszta/obywatelstwo";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import type { StanGry, Zawodnik } from "../types";
import { KADRY } from "./dane";
import { KADROWICZE_REALNI } from "./kadrowiczeRealne";
import { karieraRealnaDane } from "../generatorKarier/realne";
import { losStaly } from "./rozgrywki";
import type { Kat, KadrowiczPoza, StanReprezentacji } from "./typy";

export type Poz = "BR" | "OBR" | "POM" | "NAP";
export interface Kandydat {
  id: string; imie: string; nazwisko: string; poz: Poz; umiej: number; potencjal: number; wiek: number; rokUr: number;
  klub: string; klubId: string | null; poziom: number; // poziom ligi (1 = Ekstraklasa; 0 = zagranica/akademia centralna)
  forma: number; mecze: number; kontuzja: boolean; zrodlo: "liga" | "poza"; czapki: number; wojewodzka: boolean; zaw?: Zawodnik; poza?: KadrowiczPoza;
}

const PL_KLUBY: Record<string, string> = { "Legia Warsaw": "Legia Warszawa", "Dynamo Kyiv": "Dynamo Kijów", "Inter Milan": "Inter Mediolan", "Slavia Prague": "Slavia Praga",
  "Red Bull Salzburg": "RB Salzburg", Porto: "FC Porto", Rennes: "Stade Rennais", Lens: "RC Lens", "Polonia Warsaw": "Polonia Warszawa", "Widzew Łódź II": "Widzew Łódź II", Benfica: "Benfica Lizbona",
  "Deportivo A Coruña": "Deportivo La Coruña", "Borussia Mönchengladbach": "Borussia Mönchengladbach", Juventus: "Juventus Turyn", "Jong Ajax": "Jong Ajax Amsterdam" };
export const plKlub = (k: string) => PL_KLUBY[k] ?? k;
const slug = (t: string) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const rokZDaty = (d?: string) => (d && /\d{4}$/.test(d) ? Number(d.slice(-4)) : undefined);
export const polak = (z: Zawodnik) => kwalifikujeDoPolski(z); // obywatel polski (także z drugim obywatelstwem), który nie wybrał innej federacji — lista2Reszta/obywatelstwo.ts
export const rokUr = (z: Zawodnik, rJ: number) => rokZDaty(z.dataUr) ?? rJ - z.wiek;

/** OVR zawodnika spoza ligi gry (skala gry): z siły klubu (europa-kluby.ts) albo poziomu ligi kraju, wieku i doświadczenia w kadrze. */
function ovrZagranicznego(klub: string, kraj: string, wiek: number, czapA: number, kat: Kat): number {
  const ek = EURO_WSZYSTKIE.find((k) => k.nazwa === plKlub(klub) || plKlub(klub).includes(k.nazwa) || k.nazwa.includes(plKlub(klub)));
  const LIGA: Record<string, number> = { Anglia: 76, Hiszpania: 76, Niemcy: 75, Włochy: 75, Francja: 75, Portugalia: 73, Holandia: 72, Turcja: 72, Belgia: 72, Szwajcaria: 70, Austria: 70, Czechy: 70, Dania: 70,
    Ukraina: 69, Grecja: 69, Szkocja: 69, Norwegia: 68, Cypr: 67, Słowacja: 66, Azerbejdżan: 66, USA: 72, Katar: 70, "Arabia Saudyjska": 72, Polska: 66 };
  const sila = ek?.sila ?? LIGA[kraj] ?? 68;
  let u = 59 + sila * 0.28;
  if (wiek < 21) u -= (21 - wiek) * 1.6;
  if (wiek > 32) u -= (wiek - 32) * 1.1;
  u += Math.min(3, Math.log10(1 + czapA) * 1.4) + (czapA >= 100 ? 2 : 0);
  if (kat !== "A" && !czapA) u -= 1.5;
  return Math.round(u * 10) / 10;
}

/** Prawdziwi kadrowicze spoza ligi gry (zagranica + polskie kluby, których nie ma w świecie gry) — dodawani do stanu raz. */
export function zasiejKadrowiczow(s: StanGry, st: StanReprezentacji, rJ: number) {
  const wLidze = new Map<string, Zawodnik>();
  for (const z of Object.values(s.zawodnicy)) if (z && polak(z)) wLidze.set(`${z.imie} ${z.nazwisko}|${z.dataUr ?? ""}`.toLowerCase(), z);
  for (const [nazwa, dataUr, poz, klub, kraj, czapki] of KADROWICZE_REALNI) {
    const zLigi = wLidze.get(`${nazwa}|${dataUr}`.toLowerCase());
    if (zLigi) { // prawdziwy dorobek w kadrach (gdy dane gry go nie mają)
      // baza prawdziwych karier (generatorKarier/realne.ts) ma dorobek do końca 2025/26, a mecze 2026/27 gra rozgrywa sama —
      // stan listy z listopada 2026 zdublowałby jesienne występy
      if (karieraRealnaDane(zLigi.imie, zLigi.nazwisko, zLigi.dataUr)) continue;
      const d = (zLigi.kadry ??= []);
      for (const [k, [m, g]] of Object.entries(czapki) as [Kat, [number, number]][]) {
        const druzyna = KADRY[k].nazwa; const w = d.find((x) => x.druzyna === druzyna);
        if (!w) d.push({ druzyna, od: rJ, do: null, mecze: m, gole: g }); else if (w.mecze < m) { w.mecze = m; w.gole = Math.max(w.gole, g); }
      }
      if (czapki.A && (!zLigi.kadraStat || zLigi.kadraStat.mecze < czapki.A[0])) zLigi.kadraStat = { kraj: "Polska", mecze: czapki.A[0], gole: czapki.A[1], debiut: zLigi.kadraStat?.debiut };
      continue;
    }
    const id = `rz:${slug(nazwa)}`; if (st.poza[id]) continue;
    const [imie, ...reszta] = nazwa.split(" ");
    const r = rokZDaty(dataUr) ?? rJ - 20; const wiek = rJ - r;
    const katMax = (Object.keys(czapki) as Kat[])[0] ?? "A";
    st.poza[id] = { id, dna: dnaOsoby("zawodnik", id), imie, nazwisko: reszta.join(" "), dataUr: dataUr.replace("??.??.", "01.07."), poz, klub: plKlub(klub), kraj: kraj || undefined,
      umiej: ovrZagranicznego(klub, kraj || "Polska", wiek, czapki.A?.[0] ?? 0, katMax), realny: true, czapki: kopiaCzapek(czapki), zrodlo: "Wikipedia / PZPN (2026)" };
  }
}

/** Głęboka kopia czapek (krotki [mecze, gole]) — mecz kadry dopisuje do krotek, więc wspólne z danymi KADROWICZE_REALNI
 *  krotki zmieniałyby dane modułu i następna nowa gra w tym samym procesie startowałaby z innymi czapkami. */
export function kopiaCzapek(c: Partial<Record<Kat, [number, number]>>): Partial<Record<Kat, [number, number]>> {
  const out: Partial<Record<Kat, [number, number]>> = {};
  for (const [k, v] of Object.entries(c) as [Kat, [number, number]][]) if (v) out[k] = [v[0], v[1]];
  return out;
}

const AKADEMIE_RZAD = 0; // akademie: kluby szczebla centralnego świata gry (Centralna Liga Juniorów)
/** Wirtualny rocznik kadry centralnej (najlepsi chłopcy z akademii CLJ, poza ligami seniorskimi świata gry). */
export function zapewnijRocznik(s: StanGry, st: StanReprezentacji, rocznik: number, ile = 26) {
  const akademie = s.ligi.slice(AKADEMIE_RZAD, 3).flatMap((l) => l.kluby).map((id) => s.kluby[id]).filter(Boolean);
  if (!akademie.length) return;
  const POZ: Poz[] = ["BR", "BR", "BR", "OBR", "OBR", "OBR", "OBR", "OBR", "OBR", "OBR", "OBR", "POM", "POM", "POM", "POM", "POM", "POM", "POM", "POM", "POM", "NAP", "NAP", "NAP", "NAP", "NAP", "NAP"];
  for (let n = 0; n < ile; n++) {
    const id = `rw:${rocznik}:${n}`; if (st.poza[id]) continue;
    const los = new Los("repr-rocznik", rocznik, n);
    const k = los.wazone(akademie, (x) => 4 - Math.min(3, x.poziom));
    const o = nowaOsoba(los, id, { rokUr: rocznik, woj: k.woj, miasto: k.miasto });
    const talent = los.f();
    st.poza[id] = { id, dna: dnaOsoby("zawodnik", id), imie: o.imie, nazwisko: o.nazwisko, dataUr: `${String(los.int(1, 28)).padStart(2, "0")}.${String(los.int(1, 12)).padStart(2, "0")}.${rocznik}`,
      poz: POZ[n % POZ.length], klub: `${k.nazwa} (akademia)`, kraj: "Polska", umiej: 50 + talent * 12, realny: false, czapki: {} };
  }
}
/** OVR wirtualnego juniora w danym wieku (rozwój z talentu zapisanego przy narodzinach w generatorze). */
export function ovrWirtualnego(k: KadrowiczPoza, rJ: number): number {
  const r = rokZDaty(k.dataUr) ?? rJ - 15; const wiek = rJ - r;
  const talent = (k.umiej - 50) / 12; // 0..1
  return Math.round((44 + (wiek - 13) * 3.6 + talent * 13) * 10) / 10;
}

/** OVR kadrowicza spoza ligi w sezonie rJ (prawdziwy — zapisany; wirtualny junior — z wieku i talentu). */
export const umiejPoza = (k: KadrowiczPoza, rJ: number) => (k.realny ? k.umiej : ovrWirtualnego(k, rJ));

/** Roczny rozwój kadrowiczów spoza ligi (zmiana sezonu): młodzi rosną, starsi tracą. */
export function rozwojPoza(st: StanReprezentacji, rJ: number) {
  for (const k of Object.values(st.poza)) {
    if (!k.realny) continue;
    const wiek = rJ - (rokZDaty(k.dataUr) ?? rJ - 25);
    k.umiej = Math.round((k.umiej + (wiek <= 21 ? 1.8 : wiek <= 24 ? 1 : wiek <= 29 ? 0.2 : wiek <= 31 ? -0.4 : -1.3)) * 10) / 10;
  }
}

/** Kandydaci do kadry `kat` w sezonie rJ (dostępni i niedostępni — UI pokazuje powód). */
export function kandydaci(s: StanGry, st: StanReprezentacji, kat: Kat, rJ: number, dzien: string): Kandydat[] {
  const def = KADRY[kat]; const odR = def.rocznik(rJ);
  const out: Kandydat[] = [];
  const rokMax = rJ - def.wiekMin; // najmłodsi dopuszczeni
  for (const z of Object.values(s.zawodnicy)) {
    if (!z || !polak(z) || !z.klubId) continue;
    const r = rokUr(z, rJ); if (odR != null && r < odR) continue; if (r > rokMax) continue;
    const k = s.kluby[z.klubId]; if (!k || k.pozaLiga) continue;
    const woj = !!z.tal?.e?.some((w) => w[1] === "kw");
    out.push({ id: z.id, imie: z.imie, nazwisko: z.nazwisko, poz: z.poz as Poz, umiej: z.umiej, potencjal: z.potencjal ?? z.umiej, wiek: z.wiek, rokUr: r, klub: k.nazwa, klubId: k.id, poziom: k.poziom,
      forma: z.forma ?? 0, mecze: z.mecze ?? 0, kontuzja: z.kontuzja > 0, zrodlo: "liga", czapki: (z.kadry ?? []).find((x) => x.druzyna === def.nazwa)?.mecze ?? 0, wojewodzka: woj, zaw: z });
  }
  // wirtualne roczniki: U-15–U-17 zawsze (akademie CLJ), starsze kadry — gdy w ligach świata gry brakuje chłopców z rocznika
  const zLigi = out.length;
  const wirtualne = kat === "U15" || kat === "U16" || kat === "U17" || (odR != null && kat !== "U21" && zLigi < def.kadra * 2);
  if (wirtualne && odR != null) zapewnijRocznik(s, st, odR);
  for (const p of Object.values(st.poza)) {
    const r = rokZDaty(p.dataUr) ?? 0; if (odR != null && r < odR) continue; if (r > rokMax) continue;
    if (!p.realny && odR != null && r !== odR) continue; // wirtualne roczniki tylko w swojej kategorii (U-15/U-16/U-17)
    if (!p.realny && (odR == null || !wirtualne)) continue; // od U-18 kadra z zawodników lig (CLJ U-19, seniorzy) i zagranicy
    const wiek = rJ - r;
    const umiej = p.realny ? p.umiej : ovrWirtualnego(p, rJ);
    out.push({ id: p.id, imie: p.imie, nazwisko: p.nazwisko, poz: p.poz, umiej, potencjal: umiej + Math.max(0, 24 - wiek) * 1.2, wiek, rokUr: r, klub: p.klub, klubId: null, poziom: 0,
      forma: Math.round((losStaly(s, `forma|${p.id}|${dzien.slice(0, 7)}`).f() - 0.5) * 4), mecze: 20, kontuzja: !!p.uraz && p.uraz >= dzien, zrodlo: "poza", czapki: p.czapki[kat]?.[0] ?? 0, wojewodzka: false, poza: p });
  }
  return out;
}

/** Ocena kandydata przez sztab kadry: umiejętności, forma, granie w klubie, szczebel, doświadczenie w kadrze, potencjał (młodsze kadry). */
export function ocenaKandydata(k: Kandydat, kat: Kat): number {
  const mlodsza = kat !== "A" && kat !== "U21";
  const gra = k.zrodlo === "poza" ? 1.5 : Math.min(3, k.mecze * 0.12) - (k.mecze === 0 && k.poziom > 0 ? 1.5 : 0);
  const szczebel = k.poziom === 0 ? 0.5 : k.poziom <= 1 ? 1 : k.poziom === 2 ? 0.2 : k.poziom === 3 ? -0.8 : -2 - (k.poziom - 4) * 0.4;
  return k.umiej + k.forma * 0.5 + gra + (mlodsza ? szczebel * 0.4 : szczebel) + Math.min(2, k.czapki * 0.08) + (mlodsza ? (k.potencjal - k.umiej) * 0.12 : 0) + (k.wojewodzka ? 0.8 : 0);
}

/** P106: składniki oceny sztabu (te same wzory co ocenaKandydata — suma = ocena; strażnik w parytet-trybow, sekcja 360).
 *  Służą rozmowie z selekcjonerem: „dlaczego nie”, „co poprawić”. Wagi to parametry MODELU gry (nie przepis). */
export interface SkladnikiOceny { umiej: number; forma: number; gra: number; szczebel: number; doswiadczenie: number; potencjal: number; wojewodzka: number }
export function skladnikiOceny(k: Kandydat, kat: Kat): SkladnikiOceny {
  const mlodsza = kat !== "A" && kat !== "U21";
  const gra = k.zrodlo === "poza" ? 1.5 : Math.min(3, k.mecze * 0.12) - (k.mecze === 0 && k.poziom > 0 ? 1.5 : 0);
  const szczebel = k.poziom === 0 ? 0.5 : k.poziom <= 1 ? 1 : k.poziom === 2 ? 0.2 : k.poziom === 3 ? -0.8 : -2 - (k.poziom - 4) * 0.4;
  return { umiej: k.umiej, forma: k.forma * 0.5, gra, szczebel: mlodsza ? szczebel * 0.4 : szczebel, doswiadczenie: Math.min(2, k.czapki * 0.08),
    potencjal: mlodsza ? (k.potencjal - k.umiej) * 0.12 : 0, wojewodzka: k.wojewodzka ? 0.8 : 0 };
}
export const sumaSkladnikow = (x: SkladnikiOceny) => x.umiej + x.forma + x.gra + x.szczebel + x.doswiadczenie + x.potencjal + x.wojewodzka;
