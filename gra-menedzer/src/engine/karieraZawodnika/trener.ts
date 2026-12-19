// Trener AI a „Mój zawodnik”: decyzja o składzie (forma, OVR, pozycja, kondycja), powołanie z akademii do seniorów.
// Seniorzy: skład ustala asystent AUTO silnika (generatorTaktyki — s.taktyka.auto); decyzja i powody ze wspólnego engine/szatnia (decyzjaSkladu) — ten sam tekst co u menedżera.
// Akademia: jedenastka juniorów z ligaJuniorow.ts (xiJun — ta sama funkcja co w symulacji, nie kopia).
// Powody niedostępności: asystentPrzepisow.dlaczegoNieGra (ten sam tekst co u menedżera, bez podstawy prawnej — bezZrodel).
import { ofertaWlasnegoKlubu } from "../kontrakty/oferty";
import { losK } from "../kontrakty/stan";
import type { KatJun, StanGry, Zawodnik } from "../types";
import { skladJun, promujJuniora } from "../juniorzy";
import { xiJun } from "../ligaJuniorow";
import { porzadkujKadreAI } from "../kadryLimity/ai";
import { dlaczegoNieGra } from "../asystentPrzepisow";
import { ETYKIETA_POZ } from "../../data/pozycje";
import type { DecyzjaTrenera } from "./typy";
import { kzStan, mojZawodnik, wpisDziennika } from "./wspolne";
import { WIEK_SENIORA } from "./przepisy";
import { mozeGracWSeniorach } from "../mecz";
import { decyzjaSkladu, hierarchiaPozycji } from "../szatnia/decyzja";
import { postepM20, uprawnionyM20 } from "../mlodziezowiec20"; // ten sam program młodzieżowca co u menedżera

const nazwaTrenera = (s: StanGry) => s.trener || "trener";
const GRUPA: Record<string, string> = { BR: "bramkarzy", OBR: "obrońców", POM: "pomocników", NAP: "napastników" };
const ulamek = (x: number) => x.toFixed(1).replace(".", ",");

/** Kategoria juniorska, w której zawodnik realnie gra (U-17, jeśli łapie się do XI U-17, inaczej U-19). */
export function kategoriaGry(s: StanGry, z: Zawodnik): KatJun {
  if (z.wiek > 17) return "U19";
  if (xiJun(s, "U17").some((x) => x.id === z.id)) return "U17";
  return xiJun(s, "U19").some((x) => x.id === z.id) ? "U19" : "U17";
}

/** Decyzja trenera na najbliższy mecz (selektor — nie zmienia stanu). */
export function decyzjaTrenera(s: StanGry): DecyzjaTrenera {
  const kz = kzStan(s); const z = mojZawodnik(s);
  const trener = nazwaTrenera(s);
  const powody: string[] = [];
  if (kz.druzyna !== "seniorzy") {
    const kat = kategoriaGry(s, z);
    const sk = skladJun(s, s.mojKlub, kat).filter((x) => x.poz === z.poz);
    const miejsce = Math.max(1, sk.findIndex((x) => x.id === z.id) + 1);
    const xi = xiJun(s, kat).some((x) => x.id === z.id);
    const d = z.kontuzja > 0 ? dlaczegoNieGra(s, z) : null;
    if (d) powody.push(`${d.tytul}. ${d.wyjasnienie}`);
    powody.push(xi ? `Trener akademii stawia na Ciebie w ${kat === "U17" ? "U-17" : "U-19"} (OVR ${ulamek(z.umiej)}).` : `Za mocna konkurencja w ${kat === "U17" ? "U-17" : "U-19"} — w jedenastce grają zawodnicy z wyższym OVR.`);
    powody.push(`Wśród ${GRUPA[z.poz] ?? z.poz} jesteś ${miejsce}. z ${sk.length}.`);
    return { druzyna: kat, status: z.kontuzja > 0 ? "kontuzja" : xi ? "XI" : "lawka", pozycja: ETYKIETA_POZ[z.pozS ?? "SP"], miejsceWHierarchii: miejsce, rywaleNaPozycji: sk.length, powody, trener: "trener akademii" };
  }
  // Seniorzy: ta sama decyzja co u menedżera (engine/szatnia — decyzjaSkladu), tylko z przepisem wieku seniora.
  if (!mozeGracWSeniorach(z)) {
    const naPoz = hierarchiaPozycji(s, z);
    powody.push(`Przepis: w seniorach od ${WIEK_SENIORA}. roku życia (od 15 lat za zgodą rodziców i lekarza, od 14 — także po meczu w reprezentacji i z opinią Komisji Technicznej PZPN).`);
    return { druzyna: "seniorzy", status: "zaMlody", pozycja: ETYKIETA_POZ[z.pozS ?? "SP"], miejsceWHierarchii: Math.max(1, naPoz.findIndex((x) => x.id === z.id) + 1), rywaleNaPozycji: naPoz.length, powody, trener };
  }
  const d = decyzjaSkladu(s, z.id);
  // młodzieżowiec: ten sam licznik programu co w karierze menedżera (minuty i mecze do progu ligi)
  const m20 = uprawnionyM20(z) ? postepM20(s, z) : null;
  if (m20?.prog) powody.push(`Grasz jako młodzieżowiec — w tym sezonie ${m20.min} min w ${m20.mecze} meczach (próg ligi: ${m20.prog.min} min, ${m20.prog.mecze} meczów)${m20.spelnia ? ", próg spełniony" : ""}.`);
  return { druzyna: "seniorzy", status: d.status, pozycja: d.pozycja, miejsceWHierarchii: d.miejsce, rywaleNaPozycji: d.rywali, powody: [...powody, ...d.powody], trener };
}

/** Raz w tygodniu: trener pierwszego zespołu może powołać zawodnika z akademii (16+, OVR na poziomie kadry). */
export function powolanieZAkademii(s: StanGry, wymus = false): boolean {
  const kz = kzStan(s); const z = mojZawodnik(s);
  if (kz.druzyna === "seniorzy" || !mozeGracWSeniorach(z)) return false;
  const k = s.kluby[s.mojKlub];
  const naPoz = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz).map((x) => x.umiej).sort((a, b) => b - a);
  const prog = naPoz.length >= 3 ? naPoz[Math.min(naPoz.length - 1, z.poz === "BR" ? 1 : 3)] : 0; // poziom rezerwowego na pozycji
  if (!wymus && z.umiej < prog - 1) return false;
  const juz = (k.juniorzy ?? []).includes(z.id);
  if (!juz) return false;
  const umowa0 = { kontraktTyp: z.kontraktTyp, kontraktDo: z.kontraktDo, pensja: z.pensja }; // promujJuniora daje umowę z automatu
  let blad = promujJuniora(s, z.id);
  if (blad && wymus) {
    // koniec wieku juniora przy pełnej kadrze: klub robi miejsce tak jak każdy klub AI (kadryLimity/ai: porzadkujKadreAI —
    // limity kadry i lista zgłoszeń), potem zwykłe powołanie silnika; bez dopisywania z pominięciem limitów
    porzadkujKadreAI(s, k, k.zawodnicy.length - 1, true);
    blad = promujJuniora(s, z.id);
  }
  if (blad) {
    if (wymus) kzStan(s).hakTransferu = { sezon: s.sezon, klubId: k.id, powod: `koniec wieku juniora, brak miejsca w kadrze: ${blad.replace(/^⛔\s*/, "")}` };
    return false;
  }
  kz.druzyna = "seniorzy";
  Object.assign(z, umowa0); // 2.0.2: zawodnik kariery dostaje ofertę umowy i sam decyduje (engine/kontrakty)
  // 2.0.2: awans do kadry — klub proponuje umowę właściwą dla szczebla (engine/kontrakty: kontraktowy / zawodowy od 16 lat)
  if (ofertaWlasnegoKlubu(s, z, losK(s, "powolanie", z.id))) kz.hakKontraktu = { sezon: s.sezon, klubId: k.id, powod: "Klub przedstawił propozycję umowy (zakładka Kontrakt)." };
  wpisDziennika(s, "⬆", `${nazwaTrenera(s)} powołuje Cię z akademii do pierwszego zespołu klubu ${k.nazwa}${wymus ? " (koniec wieku juniora)" : ""}. Numer ${z.numer || "—"}.`, undefined, "powolanie", 3);
  return true;
}
