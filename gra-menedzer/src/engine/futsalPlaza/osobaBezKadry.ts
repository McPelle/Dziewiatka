// Zawodnik AI hali i plaży, którego nie ma w kartotece świata gry: stała osoba z identyfikatora (wiek, kraj, DNA). Jedno źródło dla postaci na boisku (zawodnik3d) i twarzy na grafikach TV (OprawaZdarzenFP).
import { dnaOsoby } from "../dna";
import type { Zawodnik } from "../types";
export function osobaBezKadry(id: string, br: boolean): Zawodnik { const h = dnaOsoby("zawodnik", id) >>> 0; return { id, dna: h, imie: "", nazwisko: id, wiek: 19 + (h >>> 5) % 17, kraj: "POL", poz: br ? "BR" : "PO" } as unknown as Zawodnik; }
/** Dane twarzy tej osoby (portret w grafikach TV) — takie same jak na postaci. */
export function osobaKartyFP(z: { id: string; br?: boolean }): { seed: string; dna: number; wiek: number; kraj: string; rola: "bramkarz" | "zawodnik" } { const o = osobaBezKadry(z.id, !!z.br); return { seed: o.imie + o.nazwisko, dna: o.dna!, wiek: o.wiek, kraj: o.kraj ?? "POL", rola: z.br ? "bramkarz" : "zawodnik" }; }
