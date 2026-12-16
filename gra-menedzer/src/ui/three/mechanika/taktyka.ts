// Taktyka widoczna na boisku (łatka 1.11.1): z ustawień drużyny — gracza (StanGry.taktyka) albo trenera AI (charakter
// z DNA, engine/generatorAkcji/trenerAI) — i z bloku z silnika (m.blok: linia obrony, pressing, szerokość, intensywność).
// Ten sam profil dla każdej drużyny, bez założenia, czyją drużyną steruje gracz: kariera menedżera i kariera zawodnika
// widzą to samo ustawienie. Moduł czysty (bez three) — tester w Node.
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry, Taktyka } from "../../../engine/types";
import type { BlokDruzyny } from "../../../engine/silnikSymulacja/typy";
import { charakterTrenera } from "../../../engine/generatorAkcji/trenerAI";

export type StylWidoczny = "posiadanie" | "kontra" | "dlugie" | "skrzydla" | "normalny";
export interface ProfilTaktyki {
  /** blok w obronie (m od własnej bramki, boisko 105 m) */
  linia: number; pressing: number; dlugosc: number; szerokosc: number; intens: number; pulapka: boolean; rodzaj: BlokDruzyny["rodzaj"];
  /** styl z piłką, tempo 0..1 (0,5 — normalne), szerokość w ataku (m), krycie, zachowanie po odbiorze, wznowienie bramkarza */
  styl: StylWidoczny; tempo: number; szerAtak: number; krycie: "strefa" | "indywidualne"; przejscie: "kontra" | "mieszane" | "utrzymanie";
  wznowienie: "krotko" | "mieszane" | "dlugo" | "szybko";
}

const BLOK_DOMYSLNY: Record<string, Pick<ProfilTaktyki, "linia" | "intens">> = { autobus: { linia: 21, intens: 0.15 }, obronne: { linia: 28, intens: 0.35 }, zrownowazone: { linia: 34, intens: 0.45 }, ofensywne: { linia: 40, intens: 0.6 } };

/** Profil z jawnych ustawień (tester, studio): taktyka gracza i blok. */
export function profilZUstawien(t: Partial<Taktyka> & { nastawienie?: string }, blok?: BlokDruzyny): ProfilTaktyki {
  const b0 = BLOK_DOMYSLNY[t.nastawienie ?? "zrownowazone"] ?? BLOK_DOMYSLNY.zrownowazone;
  const lp = t.liniaPressingu === "wysoka" ? 1 : t.liniaPressingu === "niska" ? -1 : 0; // jak engine/silnikSymulacja/blok
  let linia = blok?.linia ?? b0.linia + (t.liniaObrony === "wysoka" ? 6 : t.liniaObrony === "niska" ? -6 : 0) + lp * 3;
  let intens = blok?.intensywnosc ?? b0.intens + (t.pressing === "wysoki" ? 0.3 : t.pressing === "niski" ? -0.2 : 0) + lp * 0.1;
  linia = Math.max(16, Math.min(52, linia)); intens = Math.max(0, Math.min(1, intens));
  const dlugosc = blok?.dlugosc ?? Math.max(24, Math.min(44, 38 - intens * 8));
  const szerokosc = blok?.szerokosc ?? 44 + (t.szerokosc === "szeroka" ? 6 : t.szerokosc === "waska" ? -5 : 0);
  const styl: StylWidoczny = t.kontry || t.przejscie === "kontra" ? (t.stylAtaku && t.stylAtaku !== "normalny" ? t.stylAtaku : "kontra") : (t.stylAtaku ?? "normalny");
  return {
    linia, pressing: blok?.pressing ?? Math.min(100, linia + dlugosc + intens * 10), dlugosc, szerokosc, intens,
    pulapka: blok?.pulapka ?? !!t.pulapka, rodzaj: blok?.rodzaj ?? (linia < 22 ? "autobus" : linia < 30 ? "niski" : linia < 40 ? "sredni" : "wysoki"),
    styl, tempo: t.tempo === "szybkie" ? 0.75 : t.tempo === "wolne" ? 0.3 : 0.5,
    szerAtak: 56 + (t.szerokosc === "szeroka" ? 7 : t.szerokosc === "waska" ? -8 : 0) + (styl === "skrzydla" ? 5 : styl === "posiadanie" ? 2 : 0),
    krycie: t.krycie === "za_czlowiekiem" ? "indywidualne" : "strefa",
    przejscie: t.przejscie ?? (styl === "kontra" ? "kontra" : styl === "posiadanie" ? "utrzymanie" : "mieszane"),
    wznowienie: t.wznowienie ?? (styl === "dlugie" ? "dlugo" : styl === "posiadanie" ? "krotko" : "mieszane"),
  };
}

/** Profil drużyny w meczu (dom/gość) — ustawienia gracza dla jego klubu, charakter trenera AI dla pozostałych. */
export function profilTaktyki(s: StanGry, m: MeczLive, sd: "dom" | "gosc"): ProfilTaktyki {
  const z = sd === "dom" ? m.dom : m.gosc, blok = m.blok?.[sd];
  if (z.klubId === s.mojKlub && s.taktyka) return profilZUstawien({ ...s.taktyka, nastawienie: z.nastawienie }, blok);
  let ch: ReturnType<typeof charakterTrenera> | undefined;
  try { ch = charakterTrenera(s, z.klubId); } catch { ch = undefined; }
  const st = ch?.styl;
  const t: Partial<Taktyka> & { nastawienie?: string } = {
    nastawienie: z.nastawienie,
    stylAtaku: st === "posiadanie" ? "posiadanie" : st === "kontra" ? "kontra" : st === "dlugie" || st === "bezposredni" ? "dlugie" : st === "skrzydla" ? "skrzydla" : "normalny",
    pressing: st === "pressing" ? "wysoki" : st === "kontra" ? "niski" : "sredni",
    tempo: st === "pressing" || st === "bezposredni" ? "szybkie" : st === "posiadanie" ? "wolne" : "normalne",
    krycie: st === "pressing" || ch?.temperament === "uparty" ? "za_czlowiekiem" : "strefowe",
    szerokosc: st === "skrzydla" ? "szeroka" : st === "kontra" ? "waska" : "normalna",
  };
  return profilZUstawien(t, blok);
}
