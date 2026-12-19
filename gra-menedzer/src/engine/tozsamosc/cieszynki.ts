// Tożsamość zawodnika — cieszynki po golu: wybór z listy (1–4) i ulubiona na ważne gole. Teksty relacji meczu (raport dnia
// kariery zawodnika i kronika meczu) używają tego teraz; mecz 3D podepnie `cieszynkaGolu(...).id3d` (najbliższa radość
// z katalogu 3D, engine/szatnia/cieszynki.ts) — interfejs danych gotowy, bez logiki 3D w tej łatce.
import { haszDna } from "../dna";
import type { Zawodnik } from "../types";
import { CIESZYNKI } from "./katalog";
import { charakterZawodnika, cieszynkiTozs } from "./rdzen";
import type { IdCieszynki } from "./typy";

export interface CieszynkaGolu { id: IdCieszynki; nazwa: string; opis: string; id3d: number; ulubiona: boolean }
/** Cieszynka do konkretnego gola: ważny gol (puchar, derby, decydujący, kadra) → ulubiona; inaczej rotacja wybranych (hasz klucza). */
export function cieszynkaGolu(z: Zawodnik, o: { wazny: boolean; klucz: string }): CieszynkaGolu {
  const c = cieszynkiTozs(z);
  const id = o.wazny || c.lista.length === 1 ? c.ulubiona : c.lista[haszDna(`ciesz|${z.id}|${o.klucz}`) % c.lista.length];
  const k = CIESZYNKI.find((x) => x.id === id) ?? CIESZYNKI[0];
  return { id: k.id, nazwa: k.nazwa, opis: k.opis, id3d: k.id3d, ulubiona: id === c.ulubiona };
}
/** Zdanie do relacji po golu (z dopowiedzeniem charakteru). */
export function tekstCieszynki(z: Zawodnik, o: { wazny: boolean; klucz: string }): string {
  const c = cieszynkaGolu(z, o); const ch = charakterZawodnika(z);
  const dop = ch === "showman" ? " Trybuny dostały show." : ch === "cichy" ? " Bez przesady — i szybko z powrotem na swoją połowę." : ch === "porywczy" ? " Emocje wzięły górę — sędzia upomina, żeby nie przedłużać." : ch === "lider" ? " Potem zbiera drużynę: „Jeszcze nic nie wygraliśmy!”" : "";
  return `🎉 Po golu: ${c.nazwa} — ${c.opis}${o.wazny && c.ulubiona ? " (ulubiona — na ważne gole)" : ""}.${dop}`;
}

/** Ważny gol (ulubiona cieszynka): dublet albo zwycięstwo jedną bramką (gol na wagę punktów). */
export function golWazny(m: { wynik: string; rez: "W" | "R" | "P"; gole: number }): boolean {
  const [a, b] = m.wynik.split(":").map((x) => parseInt(x, 10));
  return m.gole >= 2 || (m.rez === "W" && Math.abs(a - b) === 1) || (m.rez === "R" && a + b > 0);
}
