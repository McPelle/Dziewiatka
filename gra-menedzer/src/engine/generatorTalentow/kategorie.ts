// Kategorie wiekowe PZPN (od skrzata do juniora starszego) i statusy młodego zawodnika (młodzieżowiec, uprawnienie do gry
// w seniorach). Kategorie liczone ROCZNIKOWO — jak w polskich rozgrywkach: o kategorii decyduje rok urodzenia, a „U-x” to wiek
// osiągany w roku kalendarzowym rundy wiosennej (sezon 2026/27 → rok 2027).
import { dataUrodzenia, jestMlodziezowcem, liczySieJakoMlodziezowiec, WIEK_MLODZIEZOWCA } from "../swiat";
import type { StanGry, Zawodnik } from "../types";
import type { KategoriaWiekowa } from "./typy";

const KAT: KategoriaWiekowa[] = [
  { u: 19, kod: "A1", nazwa: "Junior starszy", grupa: "juniorzy starsi", format: "11×11", czas: "2×45 min" },
  { u: 18, kod: "A2", nazwa: "Junior starszy", grupa: "juniorzy starsi", format: "11×11", czas: "2×45 min" },
  { u: 17, kod: "B1", nazwa: "Junior młodszy", grupa: "juniorzy młodsi", format: "11×11", czas: "2×40 min" },
  { u: 16, kod: "B2", nazwa: "Junior młodszy", grupa: "juniorzy młodsi", format: "11×11", czas: "2×40 min" },
  { u: 15, kod: "C1", nazwa: "Trampkarz", grupa: "trampkarze", format: "11×11", czas: "2×35 min" },
  { u: 14, kod: "C2", nazwa: "Trampkarz", grupa: "trampkarze", format: "11×11", czas: "2×35 min" },
  { u: 13, kod: "D1", nazwa: "Młodzik", grupa: "młodzicy", format: "9×9", czas: "2×30 min" },
  { u: 12, kod: "D2", nazwa: "Młodzik", grupa: "młodzicy", format: "9×9", czas: "2×30 min" },
  { u: 11, kod: "E1", nazwa: "Orlik", grupa: "orliki", format: "7×7", czas: "2×25 min" },
  { u: 10, kod: "E2", nazwa: "Orlik", grupa: "orliki", format: "7×7", czas: "2×25 min" },
  { u: 9, kod: "F1", nazwa: "Żak", grupa: "żaki", format: "5×5", czas: "turnieje" },
  { u: 8, kod: "F2", nazwa: "Żak", grupa: "żaki", format: "5×5", czas: "turnieje" },
  { u: 7, kod: "G", nazwa: "Skrzat", grupa: "skrzaty", format: "4×4 / 5×5", czas: "turnieje" },
];
const SENIOR: KategoriaWiekowa = { u: 99, kod: "S", nazwa: "Senior", grupa: "seniorzy", format: "11×11", czas: "2×45 min" };

/** Rocznik (rok urodzenia) zawodnika — z prawdziwej albo wygenerowanej daty urodzenia (spójnej z wiekiem). */
export function rocznikZawodnika(s: StanGry, z: Zawodnik): number {
  const d = dataUrodzenia(z, s.sezon);
  const r = Number(d.split(".")[2]);
  return Number.isFinite(r) ? r : s.sezon - z.wiek;
}
/** „U-x” rocznika w danym sezonie (rok rundy wiosennej − rok urodzenia). */
export function uRocznika(sezon: number, rocznik: number): number { return sezon + 1 - rocznik; }
/** Kategoria wiekowa PZPN dla rocznika w sezonie (powyżej U-19 — senior; poniżej U-7 — skrzat). */
export function kategoriaRocznika(sezon: number, rocznik: number): KategoriaWiekowa {
  const u = uRocznika(sezon, rocznik);
  if (u > 19) return SENIOR;
  return KAT.find((k) => k.u === u) ?? KAT[KAT.length - 1];
}
export function kategoriaZawodnika(s: StanGry, z: Zawodnik): KategoriaWiekowa { return kategoriaRocznika(s.sezon, rocznikZawodnika(s, z)); }
/** Wszystkie kategorie od najstarszej (U-19) do najmłodszej (U-7). */
export const KATEGORIE = KAT;
/** Etykieta „Trampkarz (C1, U-15)”. */
export const etykietaKategorii = (k: KategoriaWiekowa) => (k.kod === "S" ? "Senior" : `${k.nazwa} (${k.kod}, U-${k.u})`);

export interface StatusMlodego { kategoria: KategoriaWiekowa; rocznik: number; mlodziezowiec: boolean; mlodziezowiecTu: boolean; seniorzy: string; opis: string[] }

/** Statusy młodego zawodnika wg przepisów (młodzieżowiec ZPN/PZPN, uprawnienie do gry w seniorach). */
export function statusMlodego(s: StanGry, z: Zawodnik): StatusMlodego {
  const rocznik = rocznikZawodnika(s, z);
  const kategoria = kategoriaRocznika(s.sezon, rocznik);
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const mlodziezowiec = jestMlodziezowcem(z);
  const mlodziezowiecTu = !!k && liczySieJakoMlodziezowiec(z, k.poziom, s.sciezka);
  const seniorzy = z.wiek >= 16 ? "uprawniony do gry w seniorach" : z.wiek === 15 ? "w seniorach tylko wyjątkowo — za zgodą lekarza i rodziców" : "za młody na seniorów (gra w swojej kategorii)";
  const opis: string[] = [];
  const sez = `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`;
  if (kategoria.kod === "S" && z.wiek <= 19 && k?.juniorzy?.includes(z.id)) opis.push(`Rocznik ${rocznik} — w sezonie ${sez} formalnie już senior; w akademii dogrywa ostatni sezon jako najstarszy junior.`);
  else opis.push(`Rocznik ${rocznik} — w sezonie ${sez}: ${etykietaKategorii(kategoria)}${kategoria.kod !== "S" ? `, gra ${kategoria.format}, ${kategoria.czas}` : ""}.`);
  if (mlodziezowiec) opis.push(`Młodzieżowiec — liczy się do wymogu młodzieżowca w seniorach${k && !mlodziezowiecTu && k.poziom > 1 ? " — ale na tym szczeblu nie spełnia wymogu (obywatelstwo)" : ""}.`);
  else if (z.wiek <= WIEK_MLODZIEZOWCA + 2) opis.push("Status młodzieżowca już stracił — teraz musi wygrać miejsce w składzie bez taryfy ulgowej.");
  if (z.wiek <= 17) opis.push(`Seniorzy: ${seniorzy}.`);
  return { kategoria, rocznik, mlodziezowiec, mlodziezowiecTu, seniorzy, opis };
}
