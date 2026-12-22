// Futsal i piłka plażowa — katalog rozgrywek 2026/27 (2026 dla plaży) i terminy. Nazwy szczebli centralnych z regulaminów;
// niższe szczeble i dokładne terminy kolejek — model (luka w README).
import type { Dyscyplina } from "./typy";

export interface RozgrywkiFP { kod: string; dysc: Dyscyplina; nazwa: string; poziom: number; druzyn: number; format: "liga" | "zjazdy" | "turniej"; opis: string; model?: boolean }
export const ROZGRYWKI: RozgrywkiFP[] = [
  { kod: "fEkstra", dysc: "futsal", nazwa: "Futsal Ekstraklasa", poziom: 1, druzyn: 16, format: "liga", opis: "najwyższa liga futsalu mężczyzn; 16 drużyn, mecz i rewanż, ósemka gra play-off o mistrzostwo Polski, trzy ostatnie spadają; sezon rusza w ostatni weekend sierpnia" },
  { kod: "fI", dysc: "futsal", nazwa: "I liga futsalu", poziom: 2, druzyn: 12, format: "liga", opis: "zaplecze Ekstraklasy: grupa północna i południowa po 12 drużyn; zwycięzcy grup awansują, drugie drużyny grają baraż" },
  { kod: "fII", dysc: "futsal", nazwa: "II liga futsalu", poziom: 3, druzyn: 8, format: "liga", opis: "cztery grupy po 8 drużyn wg województw; zwycięzcy grup awansują do I ligi" },
  { kod: "fZPN", dysc: "futsal", nazwa: "III liga futsalu", poziom: 4, druzyn: 8, format: "liga", opis: "liga wojewódzka ZPN, sezon halowy jesień–wiosna; mistrz gra baraż o II ligę", model: true },
  { kod: "fLato", dysc: "futsal", nazwa: "Letni turniej futsalu", poziom: 5, druzyn: 8, format: "turniej", opis: "jednodniowe turnieje na hali lub orliku, czerwiec–sierpień", model: true },
  { kod: "pEkstra", dysc: "plaza", nazwa: "Ekstraklasa piłki nożnej plażowej", poziom: 1, druzyn: 10, format: "zjazdy", opis: "10 drużyn, każdy z każdym; najlepsza ósemka gra o mistrzostwo Polski" },
  { kod: "pI", dysc: "plaza", nazwa: "1 Liga piłki nożnej plażowej", poziom: 2, druzyn: 8, format: "zjazdy", opis: "dwie najlepsze drużyny awansują do Ekstraklasy" },
  { kod: "pAmator", dysc: "plaza", nazwa: "Amatorski turniej plażowy", poziom: 3, druzyn: 8, format: "turniej", opis: "turnieje nad morzem i nad jeziorami, maj–wrzesień", model: true },
];
export const INNE_ROZGRYWKI = {
  futsal: ["Puchar Polski w futsalu", "Młodzieżowe Mistrzostwa Polski w futsalu (U-19, U-17, U-15, U-13)", "Centralna Liga Juniorów U-19 w futsalu", "Ekstraliga futsalu kobiet"],
  plaza: ["Puchar Polski w piłce nożnej plażowej", "Mistrzostwa Polski w piłce nożnej plażowej (finał w dwóch grupach)", "Młodzieżowe Mistrzostwa Polski U-21 w piłce nożnej plażowej", "Ekstraklasa piłki nożnej plażowej kobiet", "Mistrzostwa i Puchar Polski kobiet w piłce nożnej plażowej"],
};
export const KADRY_FP = {
  futsal: [{ kod: "fA", nazwa: "reprezentacja Polski w futsalu" }, { kod: "fU19", nazwa: "reprezentacja Polski U-19 w futsalu" }, { kod: "fK", nazwa: "reprezentacja Polski kobiet w futsalu", kobiety: true }],
  plaza: [{ kod: "pA", nazwa: "reprezentacja Polski w piłce nożnej plażowej" }, { kod: "pK", nazwa: "reprezentacja Polski kobiet w piłce nożnej plażowej", kobiety: true }],
};
export const rozgrywki = (kod: string) => ROZGRYWKI.find((r) => r.kod === kod)!;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const sobotaOd = (r: number, m: number, d: number) => { const x = new Date(r, m - 1, d); while (x.getDay() !== 6) x.setDate(x.getDate() + 1); return x; };
const niedzielaOd = (r: number, m: number, d: number) => { const x = new Date(r, m - 1, d); while (x.getDay() !== 0) x.setDate(x.getDate() + 1); return x; };

/** Liga futsalu: `rok` = pierwszy rok sezonu (2026 → 2026/27). Plaża i letnie turnieje: `rok` = rok kalendarzowy lata. */
export function terminy(kod: string, rok: number, n: number): string[] {
  const sezon = rok;
  const r = rozgrywki(kod); const out: string[] = [];
  if (r.dysc === "futsal" && r.format === "liga") {
    // Ekstraklasa: od ostatniego weekendu sierpnia; niższe — od drugiej połowy września (ZPN: od października); przerwa świąteczna
    let d = kod === "fEkstra" ? sobotaOd(sezon, 8, 29) : kod === "fZPN" ? sobotaOd(sezon, 10, 3) : sobotaOd(sezon, 9, 12);
    while (out.length < n) {
      const m = d.getMonth() + 1, dd = d.getDate();
      const swieta = (m === 12 && dd >= 14) || (m === 1 && dd <= 10);
      if (!swieta) out.push(iso(d));
      d.setDate(d.getDate() + (kod === "fZPN" ? 14 : 7));
    }
  } else if (r.format === "zjazdy") {
    // zjazdy piątek–niedziela co 4 tygodnie od początku czerwca (po 3 kolejki), finał mistrzostw Polski pod koniec sierpnia
    const d = sobotaOd(rok, 6, 5); d.setDate(d.getDate() - 1);
    while (out.length < n) { out.push(iso(d)); d.setDate(d.getDate() + (out.length % 3 === 0 ? 26 : 1)); }
  } else {
    // cykl jednodniowych turniejów — jeden mecz drużyny na turniej: hala/orlik co tydzień od czerwca, plaża co 2 tygodnie od końca maja
    const d = r.dysc === "futsal" ? niedzielaOd(rok, 6, 7) : sobotaOd(rok, 5, 23);
    while (out.length < n) { out.push(iso(d)); d.setDate(d.getDate() + (r.dysc === "futsal" ? 7 : 14)); }
  }
  return out;
}
export { iso as isoFP };
