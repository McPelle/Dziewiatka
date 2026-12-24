// Nakładka kalibracji UEFA (MODEL, gra.kalibracjaPL / zrodla KALIBRACJA_PL) na mecz klubu gracza: gracz = AI, wspólna skala.
// Polskie kluby AI grają w symulacji siłą kadry − δ (sz.kalibracjaPL) przeciw sile klubu zagranicznego. Klub gracza gra silnikiem
// meczu na kadrach (grajGracza → zagrajMecz / meczZeScenariusza, mecz na żywo — ui/PrzyciskUefa, ui/FinalUefaPoSezonie przez
// most.ustawMeczUefaNaZywo), a rywal-gość ma umiejętności ≈ siła UEFA klubu (gra.klubGoscia). Żeby różnica sił była ta sama co
// w symulacji, zagraniczny rywal dostaje na czas meczu wszystkie umiejętności +δ (skala umiejętności zawodnika = skala siły klubu:
// siła = średnia OVR top 11). Oryginały (z.at, z.atrybuty, z.umiej) w s._kalibracjaUefa — przywracane po meczu; zapis gry w trakcie
// meczu na żywo zachowuje oryginały, więc przywrócenie działa też po wczytaniu. Sezon bez kalibracjaPL (stary zapis) — bez nakładki.
// Ograniczenie: umiejętności przycinane do 99 (najsilniejsze kluby, siła > 90) — tam przesunięcie częściowo mniejsze niż δ.
import type { StanGry } from "../types";
import type { SezonUefa } from "./typy";
import { przesunUmiejetnosci } from "../umiejetnosci";

interface Nakladka { klub: string; d: number; z: Record<string, [string | undefined, unknown, number]> }
const stan = (s: StanGry) => s as StanGry & { _kalibracjaUefa?: Nakladka; _kalibracjaUefaZapis?: { klub: string; d: number }; _uefaNaZywo?: boolean };

/** Klucz UEFA klubu-gościa (zagranicznego) o id w s.kluby — undefined dla polskich klubów i klubów spoza sezonu. */
function kluczGoscia(sz: SezonUefa, id: string): string | undefined {
  const k = Object.entries(sz.goscie ?? {}).find(([, x]) => x === id)?.[0];
  return k && sz.uczestnicy[k] && sz.uczestnicy[k].kraj !== "POL" ? k : undefined;
}
/** Nakłada +δ na zawodników zagranicznego rywala klubu gracza (idempotentne). Zwraca zastosowane δ (0 — bez nakładki). */
export function nalozKalibracjeRywala(s: StanGry, sz: SezonUefa | undefined, rywId: string | undefined): number {
  const x = stan(s);
  if (x._kalibracjaUefa) { if (x._kalibracjaUefa.klub === rywId) return x._kalibracjaUefa.d; zdejmijKalibracjeRywala(s); }
  const d = sz?.kalibracjaPL ?? 0;
  if (!sz || !rywId || !d || !s.kluby[rywId] || !kluczGoscia(sz, rywId)) return 0;
  const n: Nakladka = { klub: rywId, d, z: {} };
  for (const id of s.kluby[rywId].zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    n.z[id] = [z.at, z.atrybuty ? { ...z.atrybuty } : undefined, z.umiej];
    przesunUmiejetnosci(z, d);
  }
  x._kalibracjaUefa = n; return d;
}
/** Przywraca umiejętności rywala sprzed nakładki (idempotentne). */
export function zdejmijKalibracjeRywala(s: StanGry): void {
  const x = stan(s); const n = x._kalibracjaUefa; if (!n) return;
  for (const [id, [at, atr, um]] of Object.entries(n.z)) {
    const z = s.zawodnicy[id]; if (!z) continue;
    if (at === undefined) delete z.at; else z.at = at;
    if (atr === undefined) delete z.atrybuty; else z.atrybuty = atr as typeof z.atrybuty;
    z.umiej = um;
  }
  delete x._kalibracjaUefa;
}
/** Czy trwa mecz z nakładką (zapis po kawałku nie może jej zdjąć na czas asynchronicznej serializacji). */
export const nakladkaAktywna = (s: StanGry) => !!stan(s)._kalibracjaUefa;
/** Zapis gry w trakcie meczu z nakładką: do zapisu trafiają oryginalne umiejętności rywala (nakładka zdjęta na czas `f`,
 *  potem nałożona ponownie z tym samym δ) — w kadrach gości nic z nakładki nie zostaje zapisane (decyzja koordynatora 24.12). */
export function bezNakladki<T>(s: StanGry, f: () => T): T {
  const n = stan(s)._kalibracjaUefa; if (!n) return f();
  zdejmijKalibracjeRywala(s);
  stan(s)._kalibracjaUefaZapis = { klub: n.klub, d: n.d }; // w zapisie: którą nakładkę nałożyć po wczytaniu (mecz na żywo trwa)
  try { return f(); } finally {
    delete stan(s)._kalibracjaUefaZapis;
    const m: Nakladka = { klub: n.klub, d: n.d, z: {} };
    for (const id of Object.keys(n.z)) { const z = s.zawodnicy[id]; if (!z) continue; m.z[id] = [z.at, z.atrybuty ? { ...z.atrybuty } : undefined, z.umiej]; przesunUmiejetnosci(z, n.d); }
    stan(s)._kalibracjaUefa = m;
  }
}

/** Po wczytaniu zapisu (ui/zapis): pozostałość nakładki zdjęta; zapis z trwającego meczu UEFA na żywo (_uefaNaZywo) — nakładka
 *  rywala nałożona ponownie z tym samym δ (zapis trzyma oryginalne umiejętności i {klub, d}). */
export function nakladkaPoWczytaniu(s: StanGry): void {
  zdejmijKalibracjeRywala(s);
  const x = stan(s), z = x._kalibracjaUefaZapis; delete x._kalibracjaUefaZapis;
  if (!z || !x._uefaNaZywo || !s.kluby[z.klub] || !z.d) return;
  const n: Nakladka = { klub: z.klub, d: z.d, z: {} };
  for (const id of s.kluby[z.klub].zawodnicy) { const zw = s.zawodnicy[id]; if (!zw) continue; n.z[id] = [zw.at, zw.atrybuty ? { ...zw.atrybuty } : undefined, zw.umiej]; przesunUmiejetnosci(zw, z.d); }
  x._kalibracjaUefa = n;
}
