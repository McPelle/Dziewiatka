// Audyt 2026 — nazwa miejscowości po przyimku: „w Krasiejowie”, „z Opola”, „do Nysy” zamiast „w Krasiejów”, „z Opole”.
// Odmiana tylko pewna (słownik + wzorce z generatorKibicow/tekst i generatorRozmow/odmiana); wzorce z ruchomym „e”/wymianą
// samogłoski (Ozimek → Ozimku, Myślibórz → Myśliborzu, Kozieł) odrzucamy — wtedy „w miejscowości Ozimek” (zawsze poprawne).
import { dopMiasta } from "../generatorKibicow/tekst";
import { wMiescie } from "../generatorRozmow/odmiana";
import { zZe } from "../odmiana";

const NIEPEWNE = /([^aeiouyąęó]ek|ór[zż]|ół|ój|ąb|ęb|ieł|ień)$/;
const we = (x: string) => (/^[WwFf][^aeiouyąęó]/.test(x) ? "we " : "w ") + x;
// wzorce z ruchomym „e” i wymianą ó/o (jednowyrazowe): Ozimek → Ozimku/Ozimka, Myślibórz → Myśliborzu/Myśliborza, Wąbrzeźno itp. przez słowniki
function ruchome(m: string): { ms: string; d: string } | null {
  if (/\s|-/.test(m)) return null;
  let r = /^(.*[^aeiouyąęó])ek$/.exec(m); if (r && m.length > 4) return { ms: r[1] + "ku", d: r[1] + "ka" };   // Ozimek, Kórnik nie (-ik)
  r = /^(.*)ór([zż])$/.exec(m); if (r) return { ms: r[1] + "or" + r[2] + "u", d: r[1] + "or" + r[2] + "a" };     // Myślibórz, Dobrzeń? nie
  r = /^(.{3,})niec$/.exec(m); if (r) return { ms: r[1] + "ńcu", d: r[1] + "ńca" };                    // Lubliniec → Lublińcu / Lublińca
  r = /^(.*[^aeiouyąęói])ec$/.exec(m); if (r && m.length > 4) return { ms: r[1] + "cu", d: r[1] + "ca" };      // Mielec → Mielcu / Mielca
  r = /^(.*[^szcrżd])([sz])no$/.exec(m); if (r && m.length > 4) return { ms: r[1] + (r[2] === "s" ? "śnie" : "źnie"), d: m.slice(0, -1) + "a" }; // Krosno → Krośnie, Gniezno → Gnieźnie
  return null;
}

/** Miejscownik bez przyimka-fallbacku (null = niepewne) — zamiennik wMiescie z generatorRozmow z poprawką ruchomego „e” i ó/o. */
export function wMiesciePewny(m: string): string | null {
  const r = ruchome(m); if (r) return we(r.ms);
  const w = NIEPEWNE.test(m) ? null : wMiescie(m);
  if (w) return w;
  // nazwy w liczbie mnogiej (jednowyrazowe): Czarnowąsy → w Czarnowąsach, Białobrzegi → w Białobrzegach, Suwałki → w Suwałkach
  if (!/\s|-/.test(m) && /([^aeioui]y|[gk]i)$/.test(m) && m.length > 5) return we(m.slice(0, -1) + "ach");
  return null;
}
/** Dopełniacz (null = niepewne). */
export function dopMiejscowosci(m: string): string | null {
  const r = ruchome(m); if (r) return r.d;
  return NIEPEWNE.test(m) ? null : dopMiasta(m);
}
/** Miejscownik z przyimkiem: „w Krakowie”, „we Wrocławiu”, „w Ozimku”; niepewne → „w miejscowości X”. */
export function wMiejscowosci(m: string): string {
  return wMiesciePewny(m) ?? `w miejscowości ${m}`;
}
/** Dopełniacz z przyimkiem „z/ze”: „z Opola”, „ze Szczecina”, „z miejscowości Brzeg”. */
export function zMiejscowosci(m: string): string {
  const d = dopMiejscowosci(m);
  return d ? zZe(d) : `z miejscowości ${m}`;
}
/** Dopełniacz z przyimkiem „do”: „do Nysy”, „do miejscowości Brzeg”. */
export function doMiejscowosci(m: string): string {
  const d = dopMiejscowosci(m);
  return d ? `do ${d}` : `do miejscowości ${m}`;
}
