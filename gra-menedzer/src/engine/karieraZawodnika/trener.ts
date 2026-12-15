// Trener AI a „Mój zawodnik”: decyzja o składzie (forma, OVR, pozycja, kondycja), powołanie z akademii do seniorów.
// Seniorzy: skład ustala asystent AUTO silnika (generatorTaktyki — s.taktyka.auto), tu tylko odczyt i uzasadnienie.
// Akademia: jedenastka juniorów z ligaJuniorow.ts (xiJun — ta sama funkcja co w symulacji, nie kopia).
// Powody niedostępności: asystentPrzepisow.dlaczegoNieGra (ten sam tekst co u menedżera, bez podstawy prawnej — bezZrodel).
import type { KatJun, StanGry, Zawodnik } from "../types";
import { dostepny, ocenaNaMecz, przydzielSloty } from "../mecz";
import { skladJun, promujJuniora } from "../juniorzy";
import { xiJun } from "../ligaJuniorow";
import { porzadkujKadreAI } from "../kadryLimity/ai";
import { dlaczegoNieGra } from "../asystentPrzepisow";
import { ETYKIETA_POZ } from "../../data/pozycje";
import type { DecyzjaTrenera } from "./typy";
import { kzStan, mojZawodnik, wpisDziennika } from "./wspolne";
import { WIEK_SENIORA } from "./przepisy";
import { imieINazwisko } from "../odmiana";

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
  const k = s.kluby[s.mojKlub];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const naPoz = kadra.filter((x) => x.poz === z.poz).sort((a, b) => ocenaNaMecz(b) - ocenaNaMecz(a));
  const miejsce = Math.max(1, naPoz.findIndex((x) => x.id === z.id) + 1);
  let status: DecyzjaTrenera["status"];
  if (z.wiek < WIEK_SENIORA) { status = "zaMlody"; powody.push(`Przepis: w seniorach od ${WIEK_SENIORA}. roku życia.`); }
  else if (z.kontuzja > 0 || z.zawieszenie > 0 || s.niedostepni[z.id]) {
    status = z.kontuzja > 0 ? "kontuzja" : z.zawieszenie > 0 ? "zawieszenie" : "niedostepny";
    const d = dlaczegoNieGra(s, z);
    if (d) powody.push(`${d.tytul}. ${d.wyjasnienie}`);
  }
  else if (s.taktyka.sklad.includes(z.id)) status = "XI";
  else if ((s.taktyka.lawka ?? []).includes(z.id)) status = "lawka";
  else status = "pozaKadra";
  let pozycja: string | undefined = ETYKIETA_POZ[z.pozS ?? "SP"];
  if (status === "XI") { const slot = przydzielSloty(s, s.taktyka.sklad, s.taktyka.formacja, !!s.taktyka.reczneSloty).find((x) => x.id === z.id); if (slot) pozycja = ETYKIETA_POZ[slot.slot]; }
  if (dostepny(s, z) || status === "XI" || status === "lawka" || status === "pozaKadra") {
    powody.push(`Hierarchia wśród ${GRUPA[z.poz] ?? z.poz}: ${miejsce}. z ${naPoz.length} — OVR ${ulamek(z.umiej)}, forma ${z.forma > 0 ? "+" : ""}${ulamek(z.forma)}, kondycja ${Math.round(z.kondycja)}%.`);
    const przed = naPoz[0];
    if (status !== "XI" && przed && przed.id !== z.id) powody.push(`Przed Tobą m.in. ${imieINazwisko(przed)} (OVR ${ulamek(przed.umiej)}).`);
    if (z.kondycja < 75) powody.push("Trener oszczędza Cię — kondycja poniżej 75%.");
    if (z.forma <= -2) powody.push("Słaba forma w ostatnich tygodniach.");
    if (z.forma >= 2) powody.push("Wysoka forma przemawia za Tobą.");
  }
  return { druzyna: "seniorzy", status, pozycja, miejsceWHierarchii: miejsce, rywaleNaPozycji: naPoz.length, powody, trener };
}

/** Raz w tygodniu: trener pierwszego zespołu może powołać zawodnika z akademii (16+, OVR na poziomie kadry). */
export function powolanieZAkademii(s: StanGry, wymus = false): boolean {
  const kz = kzStan(s); const z = mojZawodnik(s);
  if (kz.druzyna === "seniorzy" || z.wiek < WIEK_SENIORA) return false;
  const k = s.kluby[s.mojKlub];
  const naPoz = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz).map((x) => x.umiej).sort((a, b) => b - a);
  const prog = naPoz.length >= 3 ? naPoz[Math.min(naPoz.length - 1, z.poz === "BR" ? 1 : 3)] : 0; // poziom rezerwowego na pozycji
  if (!wymus && z.umiej < prog - 1) return false;
  const juz = (k.juniorzy ?? []).includes(z.id);
  if (!juz) return false;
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
  z.kontraktTyp = "amator"; z.pensja = 0; // 2.0.0: bez kontraktów zawodowych (punkt zaczepienia 2.0.2)
  if (k.poziom <= 4) kz.hakKontraktu = { sezon: s.sezon, klubId: k.id, powod: "Zawodnik akademii w kadrze pierwszego zespołu klubu szczebla centralnego — klub chce rozmawiać o kontrakcie zawodowym (2.0.2)." };
  wpisDziennika(s, "⬆", `${nazwaTrenera(s)} powołuje Cię z akademii do pierwszego zespołu klubu ${k.nazwa}${wymus ? " (koniec wieku juniora)" : ""}. Numer ${z.numer || "—"}.`);
  return true;
}
