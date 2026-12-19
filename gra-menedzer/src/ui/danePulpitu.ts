// Dane kafelków pulpitu (2.1.13, „jeden organizm”): forma drużyny, najbliższy mecz, liga, tabela „wokół Ciebie” — JEDNO źródło dla
// pulpitu menedżera (Klub) i pulpitu kariery zawodnika (Kalendarz), seniorzy i drużyny juniorów (U-17 / U-19). Czysty moduł (bez
// react-native) — rysuje ui/KafelkiPulpitu.tsx, sprawdza tester parytetu (sekcja 62).
import { mojaLiga } from "../engine/sezon";
import { tabelaLigi, type WierszTabeli } from "../engine/swiat";
import { mojaLigaJun, tabelaJun, xiJun } from "../engine/ligaJuniorow";
import { przydzielSloty } from "../engine/mecz";
import { SLOT, siatkaFormacji } from "../engine/taktyka";
import { protokolMeczu } from "../engine/karieraZawodnika/selektory";
import type { KatJun, StanGry } from "../engine/types";

export interface DanePulpitu {
  /** drużyna, której dotyczą kafle (seniorzy albo kategoria juniorów) */ druzyna: "seniorzy" | KatJun;
  liga: { nazwa: string; poziom: number; kolejka: number; kolejek: number; druzyn: number };
  tabela: WierszTabeli[]; /** indeks drużyny w tabeli */ i: number; wiersz: WierszTabeli | undefined;
  /** pięć drużyn wokół Twojej */ okno: WierszTabeli[];
  najblizszy: { rywal: string; rywalId: string; dom: boolean; kolejka: number; rozgrywki: string } | null;
}

/** Kafle pulpitu drużyny gracza (menedżer: jego klub; zawodnik: klub i drużyna zawodnika — `juniorzy` dla U-17 / U-19). */
export function danePulpitu(s: StanGry, juniorzy?: KatJun): DanePulpitu | null {
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const okno = (t: WierszTabeli[], i: number) => { const a = Math.max(0, Math.min(i - 2, t.length - 5)); return t.slice(a, a + 5); };
  if (juniorzy) {
    const lj = mojaLigaJun(s, juniorzy); if (!lj) return null;
    // forma juniorów: wyniki kolejek ligi juniorów w kolejności rozegrania (jak forma w tabeli seniorów)
    const forma: Record<string, string[]> = {};
    for (const kol of lj.wyniki) for (const w of kol ?? []) {
      (forma[w.dom] ??= []).push(w.gd > w.gg ? "Z" : w.gd < w.gg ? "P" : "R"); (forma[w.gosc] ??= []).push(w.gg > w.gd ? "Z" : w.gg < w.gd ? "P" : "R");
    }
    const t: WierszTabeli[] = tabelaJun(lj, s.kluby).map((w) => ({ ...w, forma: forma[w.klubId] ?? [] }));
    const i = t.findIndex((w) => w.klubId === s.mojKlub);
    let najblizszy: DanePulpitu["najblizszy"] = null;
    for (let r = lj.wyniki.length; r < lj.terminarz.length && !najblizszy; r++) {
      const p = lj.terminarz[r].find(([a, b]) => a === s.mojKlub || b === s.mojKlub); if (!p) continue;
      const dom = p[0] === s.mojKlub, id = dom ? p[1] : p[0]; najblizszy = { rywal: s.kluby[id]?.nazwa ?? "rywal", rywalId: id, dom, kolejka: r + 1, rozgrywki: lj.nazwa };
    }
    return { druzyna: juniorzy, liga: { nazwa: lj.nazwa, poziom: lj.poziom, kolejka: lj.wyniki.length, kolejek: lj.terminarz.length, druzyn: lj.kluby.length }, tabela: t, i, wiersz: t[i], okno: okno(t, i), najblizszy };
  }
  const liga = s.ligi[k.poziom - 1]; if (!liga) return null;
  const t = tabelaLigi(s, liga), i = t.findIndex((w) => w.klubId === s.mojKlub);
  const l = mojaLiga(s); let najblizszy: DanePulpitu["najblizszy"] = null;
  for (let r = s.kolejka; r < l.terminarz.length && !najblizszy; r++) {
    const p = l.terminarz[r].find(([a, b]) => a === s.mojKlub || b === s.mojKlub); if (!p) continue;
    const dom = p[0] === s.mojKlub, id = dom ? p[1] : p[0]; najblizszy = { rywal: s.kluby[id]?.nazwa ?? "rywal", rywalId: id, dom, kolejka: r + 1, rozgrywki: l.nazwa };
  }
  return { druzyna: "seniorzy", liga: { nazwa: liga.nazwa, poziom: k.poziom, kolejka: Math.min(s.kolejka, l.terminarz.length), kolejek: l.terminarz.length, druzyn: liga.kluby.length }, tabela: t, i, wiersz: t[i], okno: okno(t, i), najblizszy };
}

// ——— 2.1.13: podgląd składu (kariera zawodnika: tylko do odczytu — skład ustala trener) ———
export interface GraczPodgladu { id: string; slot: string; /** współrzędne slotu siatki (% boiska, jak w edytorze składu) */ x: number; y: number }
export interface PodgladSkladu { ktory: "najblizszy" | "ostatni"; druzyna: "seniorzy" | KatJun; formacja: string; opis: string; gracze: GraczPodgladu[]; /** zawodnik gracza w XI */ wXI: boolean }

/** XI drużyny na boisku: najbliższy mecz (plan trenera — s.taktyka u seniorów, xiJun w akademii) albo ostatni mecz (protokół) —
 *  rozmieszczenie TĄ SAMĄ funkcją co edytor składu menedżera (przydzielSloty + siatka formacji). `zawodnik` — wyróżniany. */
export function podgladSkladu(s: StanGry, ktory: "najblizszy" | "ostatni", zawodnik: string, juniorzy?: KatJun): PodgladSkladu | null {
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  let ids: string[] = [], formacja = juniorzy ? "4-4-2" : s.taktyka.formacja, reczne = false, opis = "";
  if (juniorzy) {
    if (ktory === "najblizszy") { ids = xiJun(s, juniorzy).map((z) => z.id); opis = `Najbliższy mecz ${juniorzy === "U17" ? "U-17" : "U-19"} — jedenastka trenera akademii`; }
    else { const m = [...(s.meczeJun ?? [])].reverse().find((x) => x.kat === juniorzy && x.sezon === s.sezon && x.xi?.length); if (!m) return null; ids = m.xi!.slice(0, 11); opis = `Ostatni mecz: ${m.dom ? "" : "@ "}${m.rywal} ${m.moje}:${m.ich}`; }
  } else if (ktory === "najblizszy") {
    ids = [...s.taktyka.sklad]; reczne = !!s.taktyka.reczneSloty; opis = "Najbliższy mecz — skład ustalony przez trenera";
  } else {
    const kadra = new Set(k.zawodnicy);
    const ost = (s.karieraZawodnika?.mecze ?? []).find((m) => m.druzyna === "seniorzy" && m.sezon === s.sezon && m.klubId === s.mojKlub);
    const w = ost ? protokolMeczu(s, ost) : null;
    const oc = (w?.oceny ?? s.ostatnieOceny ?? []).filter((o) => kadra.has(o.id));
    if (oc.length < 11) return null; ids = oc.slice(0, 11).map((o) => o.id);
    opis = ost ? `Ostatni mecz: ${ost.dom ? "" : "@ "}${ost.rywal} ${ost.wynik}` : "Ostatni mecz";
  }
  ids = ids.filter((id) => s.zawodnicy[id]); if (!ids.length) return null;
  const sloty = przydzielSloty(s, ids, formacja, reczne && ids.length === 11), siatka = siatkaFormacji(s, formacja);
  const gracze: GraczPodgladu[] = [];
  sloty.forEach((r, i) => { const sl = SLOT[siatka[i]]; if (r.id && sl) gracze.push({ id: r.id, slot: r.slot, x: sl.x, y: sl.y }); });
  return { ktory, druzyna: juniorzy ?? "seniorzy", formacja, opis, gracze, wXI: gracze.some((g) => g.id === zawodnik) };
}
