// K7: kontekst meczu z DANYCH GRY — tabela, forma, serie, pierwszy mecz tych drużyn w sezonie, nowi zawodnicy (rejestr
// transferów), kariera zawodnika gracza, taktyka menedżera. Wszystkie liczby wprost z silnika (tabelaLigi, wyniki ligi,
// statystyki zawodnika, taktyka), nic nie zgadujemy. Funkcja czysta i deterministyczna (bez losowania) — kolejność faktów
// ustala waga, a komentator wybiera z nich tylko to, co da się powiedzieć (np. zawodnik musi być w kadrze meczowej).
// Ten sam silnik w 4 karierach: różni się tylko to, czego dotyczy fakt „gracza” (zawodnik kariery albo taktyka menedżera).
import type { StanGry } from "../../../engine/types";
import { tabelaLigi } from "../../../engine/swiat";
import { wpisyTransferow } from "../../../engine/rejestrTransferow";

export type Strona = "dom" | "gosc";
export type KategoriaKontekstu =
  | "kLider" | "kOstatni" | "kTabela" | "kFormaDobra" | "kFormaZla" | "kSeriaW" | "kSeriaBez" | "kSeriaP" | "kSeriaBezW"
  | "kRewanz" | "kRewanzRemis" | "kNowy" | "kGracz" | "kTaktyka" | "kStyl"
  // reprezentacje (duet/kadra.ts)
  | "kKadraLN" | "kKadraEl" | "kKadraBaraz" | "kKadraTurniej" | "kKadraTow" | "kKadraMlodziez" | "kKadraTabela" | "kKadraStawka"
  | "kKadraRanking" | "kDebiut" | "kJubileusz" | "kKadraNowi" | "kKapitan";
export interface FaktMeczu {
  kat: KategoriaKontekstu;
  /** drużyna, której fakt dotyczy (pola {d}, {dD}… w komentatorze) */
  strona?: Strona;
  /** zawodnik (pola {k}, {kD}… — tylko gdy jest w kadrze meczowej) */
  osoba?: string;
  /** liczby i teksty z silnika: {m} miejsce, {n}/{t} liczby, {wp} wynik, {f} ustawienie lub styl */
  pola: Record<string, string>;
  waga: number;
  /** tylko gdy zawodnik pojawił się już na boisku (debiut, jubileusz — inaczej twierdzenie byłoby nieprawdziwe) */
  naBoisku?: boolean;
}

type Wynik = { dom: string; gosc: string; gd: number; gg: number; anulowany?: boolean };
/** Wyniki ligi klubu od najnowszego (bez anulowanych). */
function wynikiKlubu(wyniki: readonly (readonly (Wynik | undefined)[] | undefined)[], id: string): Wynik[] {
  const out: Wynik[] = [];
  for (let k = wyniki.length - 1; k >= 0; k--) { const w = wyniki[k]?.find((x) => x && (x.dom === id || x.gosc === id)); if (w && !w.anulowany) out.push(w); }
  return out;
}
const bilans = (w: Wynik, id: string) => { const a = w.dom === id ? w.gd : w.gg, b = w.dom === id ? w.gg : w.gd; return a > b ? "W" : a === b ? "R" : "P"; };
/** Długość serii od najnowszego meczu spełniającej warunek. */
const seria = (f: string[], ok: (x: string) => boolean) => { let n = 0; for (const x of f) { if (ok(x)) n++; else break; } return n; };

const STYL: Record<string, string> = { posiadanie: "gra z posiadaniem piłki", skrzydla: "atak skrzydłami", dlugie: "długie podania", kontra: "gra z kontry" };
const PRESSING: Record<string, string> = { wysoki: "wysoki pressing", niski: "niski pressing" };

/** Fakty o meczu `dom`–`gosc` ze stanu gry (przed pierwszym gwizdkiem). `puchar` — mecz nie ligowy (bez tabeli i rewanżu). */
export function faktyMeczu(s: StanGry, dom: string, gosc: string, o: { puchar?: boolean } = {}): FaktMeczu[] {
  const out: FaktMeczu[] = [];
  const strony: [Strona, string][] = [["dom", dom], ["gosc", gosc]];
  const liga = s.ligi?.find((l) => l.kluby.includes(dom));
  const wspolnaLiga = !!liga && liga.kluby.includes(gosc) && !o.puchar;
  // tylko mecze PRZED bieżącą kolejką (wynik tego meczu może już stać w wynikach — bez zdradzania go w komentarzu)
  const kol = Math.max(0, s.kolejka ?? 0);
  const przed = (l: { wyniki: unknown[] }) => l.wyniki.slice(0, kol) as never;
  const juzWTabeli = !!liga?.wyniki[kol]?.some((w) => w && w.dom === dom && w.gosc === gosc);
  // tabela (po co najmniej 3 kolejkach): lider, ostatni, miejsca obu drużyn
  if (wspolnaLiga && !juzWTabeli) {
    let tab: { klubId: string; m: number }[] = [];
    try { tab = tabelaLigi(s, liga!); } catch { /* bez tabeli */ }
    for (const [st, id] of strony) {
      const i = tab.findIndex((w) => w.klubId === id); if (i < 0 || (tab[i].m ?? 0) < 3) continue;
      if (i === 0) out.push({ kat: "kLider", strona: st, pola: {}, waga: 9 });
      else if (i === tab.length - 1) out.push({ kat: "kOstatni", strona: st, pola: {}, waga: 7 });
      else out.push({ kat: "kTabela", strona: st, pola: { m: String(i + 1) }, waga: 4 });
    }
  }
  // forma i serie z wyników ligi (sezon bieżący)
  if (liga) for (const [st, id] of strony) {
    const l = s.ligi.find((x) => x.kluby.includes(id)); if (!l) continue;
    const f = wynikiKlubu(przed(l), id).map((w) => bilans(w, id));
    const sw = seria(f, (x) => x === "W"), sb = seria(f, (x) => x !== "P"), sp = seria(f, (x) => x === "P"), sbw = seria(f, (x) => x !== "W");
    if (sw >= 3) out.push({ kat: "kSeriaW", strona: st, pola: { n: String(sw) }, waga: 8 });
    else if (sb >= 4) out.push({ kat: "kSeriaBez", strona: st, pola: { n: String(sb) }, waga: 7 });
    else if (sp >= 3) out.push({ kat: "kSeriaP", strona: st, pola: { n: String(sp) }, waga: 7 });
    else if (sbw >= 4) out.push({ kat: "kSeriaBezW", strona: st, pola: { n: String(sbw) }, waga: 6 });
    const p5 = f.slice(0, 5);
    if (p5.length === 5) {
      const w = p5.filter((x) => x === "W").length, p = p5.filter((x) => x === "P").length;
      if (w >= 4 && sw < 3) out.push({ kat: "kFormaDobra", strona: st, pola: { n: String(w) }, waga: 5 });
      else if (p >= 4 && sp < 3) out.push({ kat: "kFormaZla", strona: st, pola: { n: String(p) }, waga: 5 });
    }
  }
  // pierwszy mecz tych drużyn w tym sezonie (runda jesienna → rewanż)
  if (wspolnaLiga) {
    const w = wynikiKlubu(przed(liga!), dom).find((x) => (x.dom === dom && x.gosc === gosc) || (x.dom === gosc && x.gosc === dom));
    if (w) {
      const gDom = w.dom === dom ? w.gd : w.gg, gGosc = w.dom === dom ? w.gg : w.gd;
      const wyg: Strona | undefined = gDom > gGosc ? "dom" : gGosc > gDom ? "gosc" : undefined;
      const wp = wyg ? `${Math.max(gDom, gGosc)}:${Math.min(gDom, gGosc)}` : `${gDom}:${gGosc}`;
      out.push({ kat: wyg ? "kRewanz" : "kRewanzRemis", strona: wyg, pola: { wp }, waga: 6 });
    }
  }
  // nowi zawodnicy (rejestr transferów: przyszli w tym sezonie i nadal w klubie)
  try {
    const wpisy = wpisyTransferow(s);
    for (const [st, id] of strony) {
      const k = s.kluby[id]; if (!k) continue;
      const nowi = wpisy.filter((x) => x.s === s.sezon && x.do === k.nazwa && x.t !== "rozwiazanie" && s.zawodnicy[x.z]?.klubId === id);
      for (const x of nowi.slice(-2)) out.push({ kat: "kNowy", strona: st, osoba: x.z, pola: {}, waga: 3 });
    }
  } catch { /* stary zapis bez rejestru */ }
  // „gracz”: zawodnik kariery (bilans sezonu) albo taktyka menedżera (ustawienie i plan gry z taktyki)
  const kz = s.karieraZawodnika?.zawodnikId ? s.zawodnicy[s.karieraZawodnika.zawodnikId] : undefined;
  if (kz && (kz.klubId === dom || kz.klubId === gosc) && (kz.mecze ?? 0) >= 1)
    out.push({ kat: "kGracz", strona: kz.klubId === dom ? "dom" : "gosc", osoba: kz.id, pola: { n: String(kz.mecze), t: String(kz.gole ?? 0) }, waga: 8 });
  else if (!s.karieraZawodnika && (s.mojKlub === dom || s.mojKlub === gosc) && s.taktyka?.formacja) {
    const st: Strona = s.mojKlub === dom ? "dom" : "gosc";
    out.push({ kat: "kTaktyka", strona: st, pola: { f: s.taktyka.formacja }, waga: 6 });
    const styl = (s.taktyka.stylAtaku && STYL[s.taktyka.stylAtaku]) || (s.taktyka.pressing && PRESSING[s.taktyka.pressing]);
    if (styl) out.push({ kat: "kStyl", strona: st, pola: { f: styl }, waga: 5 });
  }
  return out.sort((a, b) => b.waga - a.waga);
}
