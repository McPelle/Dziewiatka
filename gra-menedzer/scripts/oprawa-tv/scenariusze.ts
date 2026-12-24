// Scenariusze meczów dla generatora arkuszy oprawy TV i testera (scripts/oprawa-tv): PRAWDZIWY stan gry (nowaGra dla ścieżki
// województwa, mecz na żywo z silnika), dla kadr — świat meczu z prawdziwymi kadrami i selekcjonerami (ui/reprezentacje/swiat3d,
// ta sama droga co „Obejrzyj”). Czysty TS (działa w Node i w paczce esbuild podglądu).
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { krokMinuty, rozpocznijMeczNaZywo, type MeczLive } from "../../src/engine/meczNaZywo";
import { startTransmisji } from "../../src/engine/generatorTransmisji";
import { oprawaRozgrywek, type OprawaRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { sedziaNaZywo } from "../../src/engine/generatorSedziow/obsada";
import { sedziaGlownyTV } from "../../src/engine/realizmMeczu/oprawaTV";
import { haszDna } from "../../src/engine/dna";
import { zaladujUefa } from "../../src/engine/generatorPucharowEuropejskich/most";
import { klubPoId } from "../../src/engine/generatorPucharowEuropejskich/obsada";
import { przygotujMeczSwiata3D } from "../../src/ui/reprezentacje/swiat3d";
import type { StanGry } from "../../src/engine/types";

export type EdycjaScen = { id: string; def: string; skrot: string; konf: string; kat: string; rok: number; nazwa: string; gosp?: string[] };
export type Scen = {
  id: string; tytul: string; sciezka?: RegExp; liga?: RegExp | number; dom?: string; gosc?: string; puchar?: MeczLive["puchar"];
  obcy?: string; kolejka?: number; paraKolejki?: boolean;
  /** mecz kadr: edycja, faza, kody krajów (gospodarz, gość) */
  kadra?: { e: EdycjaScen; f: string; a: string; b: string };
};

export const SCENARIUSZE: Scen[] = [
  { id: "ekstraklasa", tytul: "PKO BP Ekstraklasa", liga: 1, dom: "Górnik Zabrze", gosc: "Jagiellonia Białystok", kolejka: 14 },
  { id: "1liga", tytul: "Betclic 1. Liga", liga: 2, dom: "Ruch Chorzów", gosc: "ŁKS Łódź", kolejka: 9 },
  { id: "2liga", tytul: "Betclic 2. Liga", liga: 3, kolejka: 11 },
  { id: "3liga", tytul: "Betclic 3. Liga (gr. III)", sciezka: /^Śląskie/, liga: 4, kolejka: 7 },
  { id: "4liga", tytul: "IV liga — mecz kolejki na kanale ZPN", sciezka: /^Śląskie/, liga: 5, kolejka: 5, paraKolejki: true },
  { id: "okregowka", tytul: "Klasa okręgowa", sciezka: /^Małopolska/, liga: /okręgow/i, kolejka: 4 },
  { id: "klasaB", tytul: "Klasa B", sciezka: /^Śląskie.*Tychy/, liga: /^Klasa B/, kolejka: 3 },
  { id: "klasaC", tytul: "Klasa C (podokręg Zabrze)", sciezka: /^Śląskie — Zabrze$/, liga: /^Klasa C/, kolejka: 3 }, // sesja 7: most oprawy 3D — najniższy szczebel
  { id: "pp_116", tytul: "STS Puchar Polski — 1/16 finału", liga: 1, dom: "Legia Warszawa", gosc: "Lech Poznań", puchar: { nazwa: "STS Puchar Polski — 1/16 STS Pucharu Polski", dogrywka: true } },
  { id: "pp_final", tytul: "STS Puchar Polski — finał", liga: 1, dom: "Raków Częstochowa", gosc: "Górnik Zabrze", puchar: { nazwa: "STS Puchar Polski — Finał STS Pucharu Polski", dogrywka: true, obiekt: "PGE Narodowy, Warszawa" } },
  { id: "superpuchar", tytul: "STS Superpuchar Polski", liga: 1, dom: "Lech Poznań", gosc: "Górnik Zabrze", puchar: { nazwa: "Superpuchar Polski", dogrywka: false } },
  { id: "pp_zpn", tytul: "Puchar Polski na szczeblu ZPN — półfinał", sciezka: /^Śląskie/, liga: 5, puchar: { nazwa: "Puchar Polski (ZPN) — Półfinał Pucharu Polski Śląskiego ZPN", dogrywka: false } },
  { id: "lm_elim", tytul: "Liga Mistrzów — 2. runda eliminacji", liga: 1, dom: "Lech Poznań", obcy: "HUN-ferencvaros", puchar: { nazwa: "Liga Mistrzów — 2. runda eliminacji", dogrywka: true, bilans: { d: 1, g: 2 } } },
  { id: "lm_liga", tytul: "Liga Mistrzów — faza ligowa", liga: 1, dom: "Lech Poznań", obcy: "NOR-sk-brann-bergen", puchar: { nazwa: "Liga Mistrzów — Faza ligowa", dogrywka: false, remis: true } },
  { id: "le_puchar", tytul: "Liga Europy — 1/8 finału", liga: 1, dom: "Jagiellonia Białystok", obcy: "HUN-ferencvaros", puchar: { nazwa: "Liga Europy — 1/8 finału", dogrywka: true, bilans: { d: 0, g: 1 } } },
  { id: "lm_final", tytul: "Liga Mistrzów — finał", liga: 1, dom: "Lech Poznań", obcy: "NOR-sk-brann-bergen", puchar: { nazwa: "Liga Mistrzów — Finał", dogrywka: true, obiekt: "Puskás Aréna, Budapeszt" } },
  { id: "superpuchar_uefa", tytul: "Superpuchar UEFA", liga: 1, dom: "Lech Poznań", obcy: "HUN-ferencvaros", puchar: { nazwa: "Superpuchar UEFA", dogrywka: false, obiekt: "Stadion Salzburg, Salzburg" } },
  { id: "lk_po", tytul: "Liga Konferencji — runda play-off", liga: 1, dom: "Raków Częstochowa", obcy: "NOR-sk-brann-bergen", puchar: { nazwa: "Liga Konferencji — Runda play-off eliminacji", dogrywka: false, remis: true } },
  { id: "kadra_pl", tytul: "Eliminacje MŚ — Polska", kadra: { e: { id: "elms2030", def: "el", skrot: "el. MŚ 2030", konf: "UEFA", kat: "A", rok: 2030, nazwa: "Eliminacje MŚ 2030" }, f: "Grupa G — 5. kolejka", a: "POL", b: "NED" } },
  { id: "kadra_ms_final", tytul: "Mistrzostwa Świata — finał", kadra: { e: { id: "ms2030", def: "turniej", skrot: "MŚ 2030", konf: "FIFA", kat: "A", rok: 2030, nazwa: "Mistrzostwa Świata 2030", gosp: ["ESP", "POR", "MAR"] }, f: "Finał", a: "ESP", b: "ARG" } },
  { id: "kadra_pna", tytul: "Puchar Narodów Afryki", kadra: { e: { id: "pna2027", def: "turniej", skrot: "Puchar Narodów Afryki 2027", konf: "CAF", kat: "A", rok: 2027, nazwa: "Puchar Narodów Afryki 2027", gosp: ["KEN", "UGA", "TAN"] }, f: "Ćwierćfinał", a: "SEN", b: "CIV" } },
  { id: "kadra_euro", tytul: "EURO — faza grupowa", kadra: { e: { id: "euro2028", def: "turniej", skrot: "EURO 2028", konf: "UEFA", kat: "A", rok: 2028, nazwa: "EURO 2028", gosp: ["ENG", "IRL", "SCO", "WAL"] }, f: "Grupa B — 2. kolejka", a: "POL", b: "ESP" } },
  { id: "kadra_tow", tytul: "Mecz towarzyski kadr", kadra: { e: { id: "tow2026", def: "tow", skrot: "", konf: "UEFA", kat: "A", rok: 2026, nazwa: "Mecze towarzyskie" }, f: "towarzyski", a: "POL", b: "JPN" } },
  // 2.1.24: najdłuższe nazwy klubów w danych (nazwaWyswietlana) — kontrola napisów uciętych / wychodzących poza ramkę
  { id: "1liga_dlugie", tytul: "Betclic 1. Liga — najdłuższe nazwy", liga: 2, dom: "Bruk-Bet Termalica Nieciecza", gosc: "Podbeskidzie Bielsko-Biała", kolejka: 6 },
  { id: "2liga_leczna", tytul: "Betclic 2. Liga — polskie znaki", liga: 3, dom: "Górnik Łęczna", gosc: "Chojniczanka Chojnice", kolejka: 6 },
  { id: "le_dlugie", tytul: "Liga Europy — długa nazwa rywala", liga: 1, dom: "Jagiellonia Białystok", obcy: "ROU-universitatea-craiova", puchar: { nazwa: "Liga Europy — 1/8 finału", dogrywka: true, bilans: { d: 0, g: 1 } } },
  { id: "sparing", tytul: "Sparing", liga: 2, dom: "Ruch Chorzów", gosc: "Odra Opole", puchar: { nazwa: "Sparing", dogrywka: false } },
];

export interface MeczScen { sc: Scen; s: StanGry; m: MeczLive; o: OprawaRozgrywek; sedzia?: string }

const hasz = (t: string) => haszDna(t);

/** Przygotowanie meczu scenariusza (deterministyczne). */
export async function przygotujScen(sc: Scen): Promise<MeczScen> {
  let s: StanGry, dom: string, gosc: string;
  if (sc.kadra) {
    const K = sc.kadra; const s0 = nowaGra("Adam Nowak");
    const r = await przygotujMeczSwiata3D(s0, K.e as never, { a: K.a, b: K.b, f: K.f } as never, K.e.kat as never, "2026-12-09");
    if (typeof r === "string") throw new Error(`${sc.id}: ${r}`);
    [s, dom, gosc] = r;
  } else {
    const sciezka = sc.sciezka ? SCIEZKI.find((x) => sc.sciezka!.test(x.nazwa)) : undefined;
    s = nowaGra("Adam Nowak", sciezka);
    const liga = typeof sc.liga === "number" ? s.ligi[sc.liga - 1] : s.ligi.find((l) => (sc.liga as RegExp).test(l.nazwa)) ?? s.ligi[s.ligi.length - 1];
    const id = (n?: string) => (n ? Object.keys(s.kluby).find((k) => s.kluby[k].nazwa === n) : undefined);
    dom = id(sc.dom) ?? liga.kluby[0]; gosc = id(sc.gosc) ?? liga.kluby[1];
    s.kolejka = sc.kolejka ?? 0;
    if (sc.dom && sc.gosc && !sc.puchar) { const k = liga.terminarz.findIndex((pp) => pp.some(([a, b]) => a === dom && b === gosc)); if (k >= 0) s.kolejka = k; }
    if (sc.paraKolejki || !sc.dom) { const pary = liga.terminarz[s.kolejka] ?? liga.terminarz[0]; const i = sc.paraKolejki ? hasz(`mecz-kolejki:${liga.nazwa}:${s.sezon}:${s.kolejka}`) % pary.length : 0; [dom, gosc] = pary[i]; }
    // rywal z pucharów: TA SAMA droga co w grze (generatorPucharowEuropejskich.klubGoscia) — prawdziwa kadra, trener, oryginalny
    // herb i stroje z data/kluby-europejskie (sesja 7: wcześniej kopia polskiego klubu z nową nazwą — obce herby i kadra były złe)
    if (sc.obcy) { const G = await zaladujUefa(); const kl = klubPoId(sc.obcy); if (!kl) throw new Error(`brak klubu UEFA ${sc.obcy}`);
      gosc = G.klubGoscia(s, { rok: s.sezon, ziarno: hasz(sc.id), goscie: {}, uczestnicy: { [sc.obcy]: { nazwa: kl.nazwa, kraj: kl.kraj, sila: 70 } } } as never, sc.obcy); }
    for (let k = 0; k < s.kolejka; k++) liga.wyniki[k] = (liga.terminarz[k] ?? []).map(([a, b]) => ({ dom: a, gosc: b, gd: hasz(`${a}${b}${k}`) % 4, gg: hasz(`${b}${a}${k}`) % 3 }));
    rozpocznijKariere(s, dom);
  }
  const m = rozpocznijMeczNaZywo(s, dom, gosc);
  if (sc.puchar) m.puchar = sc.puchar;
  if (sc.kadra && /fina|półfina|ćwierćfina/i.test(sc.kadra.f)) m.puchar = { nazwa: `${sc.kadra.e.nazwa} — ${sc.kadra.f}`, dogrywka: true, neutralny: true } as never;
  m.bezp = { ryzyko: 0, derby: false, widzowie: Math.round((s.kluby[dom].pojemnosc ?? 1000) * 0.6) } as never;
  try { startTransmisji(s, m, { widzowie: m.bezp!.widzowie, puchar: sc.puchar?.nazwa }); } catch { /* transmisja opcjonalna */ }
  let sedzia: string | undefined; try { const g = sedziaNaZywo(s, m).obsada.glowny; sedzia = `${g.imie} ${g.nazwisko}`; } catch { /* brak */ }
  const o = oprawaRozgrywek(s, m); sedzia = sedziaGlownyTV(s, m, o) ?? sedzia; // UEFA/kadry: sędzia z planszy sędziów TV
  return { sc, s, m, o, sedzia };
}

/** Dogrywa mecz do etapu: start (0'), live (ok. 63'), przerwa, koniec. */
export function dograj(d: MeczScen, etap: "start" | "live" | "przerwa" | "koniec") {
  const { s, m } = d; let n = 0;
  const cel = etap === "start" ? 0 : etap === "live" ? 63 : 999;
  while (!m.koniec && n++ < 400) {
    if (etap === "start") break;
    if (etap === "przerwa" && m.polowa === 2 && m.min === 45) break;
    if (etap === "live" && m.min >= cel) break;
    krokMinuty(s, m);
  }
}
