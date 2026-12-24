// Komentarz meczów reprezentacji (kadra A i młodzieżowe) — fakty WYŁĄCZNIE ze stanu gry (generatorReprezentacji):
// rozgrywki i faza meczu (Liga Narodów, eliminacje, baraże, turniej finałowy, towarzyski), tabela grupy przed meczem,
// stawka z zasad rozgrywek w grze (ZASADY_LN / ZASADY_EURO… — zgodne z regulaminami UEFA, źródła w README i zrodla.md
// generatora), ranking FIFA, debiutanci i jubileuszowe występy (liczniki z.kadry / czapki kadrowiczów spoza ligi),
// kapitan ostatniego meczu, nowi powołani na zgrupowanie. Dwumecz (rewanż) — przez pole `bilans` jak w pucharach.
import type { StanGry, Zawodnik } from "../../../engine/types";
import { dataGry } from "../../../engine/extranet";
import { KADRY } from "../../../engine/generatorReprezentacji/dane";
import { tabelaGrupy } from "../../../engine/generatorReprezentacji/rozgrywki";
import type { Kat, MeczR, RozgrywkiR, StanReprezentacji } from "../../../engine/generatorReprezentacji/typy";
import type { FaktMeczu, Strona } from "./kontekst";

export const KLUBY_KADR = ["kadra-pl", "kadra-rywal"] as const;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const stanR = (s: StanGry) => (s as StanGry & { reprezentacjePZPN?: StanReprezentacji }).reprezentacjePZPN;
/** Jubileusze występów w reprezentacji, o których się mówi (10., 25., 50., 75., 100. i co 25 dalej). */
export const jubileusz = (n: number) => n === 10 || (n >= 25 && n % 25 === 0);

/** Mecz kadry rozgrywany na żywo: dziś, z Polską, bez wyniku, rywal = nazwa drużyny meczowej rywala. */
export function meczKadryNaZywo(s: StanGry, rywal: string): { st: StanReprezentacji; m: MeczR; roz: RozgrywkiR } | undefined {
  const st = stanR(s); if (!st) return undefined;
  const dzis = iso(dataGry(s));
  for (const m of Object.values(st.mecze)) {
    if (m.data !== dzis || m.gd != null || (m.dom !== "Polska" && m.gosc !== "Polska")) continue;
    if ((m.dom === "Polska" ? m.gosc : m.dom) !== rywal) continue;
    const roz = st.rozgrywki[m.roz]; if (roz) return { st, m, roz };
  }
  return undefined;
}
/** Występy zawodnika w danej kadrze PRZED meczem (osoba gry: z.kadry; kadrowicz spoza ligi: czapki). */
export function wystepyWKadrze(s: StanGry, st: StanReprezentacji, id: string, kat: Kat): number {
  const z: Zawodnik | undefined = s.zawodnicy[id];
  const p = st.poza[id];
  if (p) return p.czapki[kat]?.[0] ?? 0;
  return z?.kadry?.find((x) => x.druzyna === KADRY[kat].nazwa)?.mecze ?? 0;
}
/** Stawka z zasad rozgrywek w grze: pierwsze zdanie o awansie (bez nawiasów), krótkie — inaczej nic. */
export function stawkaRozgrywek(roz: RozgrywkiR): string | undefined {
  const z = roz.zasady.find((x) => /^(1\.|Awans)/.test(x)); if (!z) return undefined;
  const f = z.split(";")[0].replace(/\s*\([^)]*\)/g, "").replace(/^Awans:\s*/, "awans: ").replace(/\.$/, "").trim();
  return f.length <= 58 ? f : undefined;
}
const TYP: Partial<Record<RozgrywkiR["typ"], FaktMeczu["kat"]>> = { "liga-narodow": "kKadraLN", eliminacje: "kKadraEl", baraze: "kKadraBaraz", turniej: "kKadraTurniej", towarzyskie: "kKadraTow", "turniej-towarzyski": "kKadraTow", "elite-league": "kKadraTow" };

export interface MeczKadryKomentarza {
  fakty: FaktMeczu[];
  /** dwumecz: wynik 1. meczu z perspektywy gospodarza rewanżu; `pierwszy` — to 1. mecz dwumeczu */
  dwumecz?: { bilans?: { d: number; g: number }; pierwszy?: boolean };
}
/** Fakty meczu kadry na żywo (`plStrona` — strona Polski w meczu). */
export function faktyKadry(s: StanGry, rywal: string, plStrona: Strona): MeczKadryKomentarza | undefined {
  const x = meczKadryNaZywo(s, rywal); if (!x) return undefined;
  const { st, m, roz } = x; const out: FaktMeczu[] = [];
  const f0 = m.faza.replace(/^el\.\s*/, "eliminacje ");
  const faza = f0.length <= 44 ? f0 : f0.split(" — ")[0].slice(0, 44);
  const typ = TYP[roz.typ];
  if (typ) out.push({ kat: typ, strona: plStrona, pola: { f: faza }, waga: 10 });
  if (m.kat !== "A") out.push({ kat: "kKadraMlodziez", strona: plStrona, pola: { f: KADRY[m.kat].nazwa }, waga: 2 });
  // tabela grupy przed meczem (rozgrywki grupowe, Polska ma już mecz w grupie)
  const g = roz.grupy.find((gr) => gr.druzyny.includes("Polska") && gr.druzyny.includes(rywal)) ?? roz.grupy.find((gr) => gr.druzyny.includes("Polska"));
  if (g && !m.pucharowy && roz.typ !== "towarzyskie") {
    const tab = tabelaGrupy(st, roz, g); const i = tab.findIndex((w) => w.d === "Polska");
    if (i >= 0 && tab[i].m >= 1) out.push({ kat: "kKadraTabela", strona: plStrona, pola: { m: String(i + 1), n: String(tab[i].pkt) }, waga: 8 });
    const sw = stawkaRozgrywek(roz); if (sw && (roz.typ === "liga-narodow" || roz.typ === "eliminacje")) out.push({ kat: "kKadraStawka", pola: { f: sw }, waga: 6 });
  }
  if (m.kat === "A" && st.ranking?.miejsce) out.push({ kat: "kKadraRanking", strona: plStrona, pola: { m: String(st.ranking.miejsce) }, waga: 3 });
  // ludzie: debiutanci i jubileusze (tylko gdy zawodnik pojawi się na boisku — `naBoisku`), kapitan ostatniego meczu
  const zg = st.zgrupowania.find((z) => z.mecze.includes(m.id));
  const powolani = (zg?.powolani ?? []).filter((p) => !p.rez && !(zg?.zwolnieni ?? []).some((q) => q.id === p.id));
  let nowi = 0;
  for (const p of powolani) {
    const n = wystepyWKadrze(s, st, p.id, m.kat);
    if (n === 0) { nowi++; out.push({ kat: "kDebiut", osoba: p.id, pola: {}, waga: 7, naBoisku: true }); }
    else if (jubileusz(n + 1)) out.push({ kat: "kJubileusz", osoba: p.id, pola: { n: String(n + 1) }, waga: 7, naBoisku: true });
  }
  // nowi na zgrupowaniu (bez występu w tej kadrze) — tylko przy pierwszym meczu zgrupowania
  if (nowi >= 2 && zg && zg.mecze[0] === m.id) out.push({ kat: "kKadraNowi", strona: plStrona, pola: { n: String(nowi) }, waga: 5 });
  const kap = m.kat === "A" ? st.kapitan : [...st.zgrupowania].reverse().find((z) => z.kat === m.kat && z.kapitan && z.id !== zg?.id)?.kapitan;
  if (kap && powolani.some((p) => p.id === kap)) out.push({ kat: "kKapitan", osoba: kap, pola: {}, waga: 4 });
  // dwumecz (baraże, fazy pucharowe): rewanż → bilans 1. meczu; 1. mecz → zapowiedź
  const p1 = m.rewanzZa ? st.mecze[m.rewanzZa] : undefined;
  const pierwszy = !m.rewanzZa && Object.values(st.mecze).some((y) => y.rewanzZa === m.id);
  const dwumecz = p1 && p1.gd != null ? { bilans: { d: p1.gg!, g: p1.gd! } } : pierwszy ? { pierwszy: true } : undefined;
  return { fakty: out.sort((a, b) => b.waga - a.waga), dwumecz };
}
