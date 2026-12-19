// Tożsamość zawodnika — zapis z kreatora (kariera zawodnika i „Stwórz zawodnika” menedżera) i wpływ ścieżki startowej
// na start kariery (poziom, potencjał, historia kariery). Widełki modelu: rdzen.ts WPLYW_SCIEZKI, README.md.
import type { Pozycja, StanGry, Zawodnik } from "../types";
import { haszDna } from "../dna";
import { wojKlubu } from "../regiony";
import { CELE, CHARAKTERY, CIESZYNKI, RYTUALY, STYLE, AGENCI, RODZINY, SCIEZKI_KARIERY, stylDozwolony } from "./katalog";
import { WPLYW_SCIEZKI } from "./rdzen";
import { POZIOM_MLODZIEZOWY_MIN } from "./pochodzenie";
import type { TozsamoscZawodnika } from "./typy";

const jest = <T extends string>(lista: { id: T }[], v: unknown) => v == null || lista.some((x) => x.id === v);

/** Walidacja danych tożsamości — błędy po polsku. `start` — typ startu kariery zawodnika (brak = zawodnik menedżera),
 *  `poz` — pozycja (styl gry musi do niej pasować, np. bramkarz nie jest lisem pola karnego). */
export function walidujTozsamosc(s: StanGry, t: TozsamoscZawodnika | undefined, o: { wiek: number; start?: string; miasto?: string; poz?: Pozycja }): string[] {
  if (!t) return [];
  const b: string[] = [];
  if (!jest(CHARAKTERY, t.charakter)) b.push("Nieznany charakter.");
  if (!jest(SCIEZKI_KARIERY, t.sciezka)) b.push("Nieznana ścieżka kariery.");
  if (!jest(AGENCI, t.agent)) b.push("Nieznany typ agenta.");
  if (!jest(RODZINY, t.rodzina)) b.push("Nieznany typ rodziny.");
  if (!jest(CELE, t.cel)) b.push("Nieznany cel kariery.");
  if (!jest(RYTUALY, t.rytual)) b.push("Nieznany rytuał.");
  if (!jest(STYLE, t.styl)) b.push("Nieznany styl gry.");
  else if (t.styl && o.poz && !stylDozwolony(t.styl, o.poz)) {
    const st = STYLE.find((x) => x.id === t.styl)!; const POZ: Record<Pozycja, string> = { BR: "bramkarz", OBR: "obrońca", POM: "pomocnik", NAP: "napastnik" };
    b.push(`Styl gry „${st.nazwa}” nie pasuje do pozycji (${POZ[o.poz]}). Dozwolone pozycje: ${st.poz.map((p) => POZ[p]).join(", ")}.`);
  }
  const cz = t.cieszynki ?? [];
  if (cz.length > 4) b.push("Cieszynki: wybierz najwyżej 4.");
  if (cz.some((c) => !jest(CIESZYNKI, c))) b.push("Nieznana cieszynka.");
  if (t.ulubiona && !cz.includes(t.ulubiona)) b.push("Ulubiona cieszynka musi być jedną z wybranych.");
  if (t.sciezka && t.sciezka !== "akademia") {
    const w = WPLYW_SCIEZKI[t.sciezka];
    if (o.wiek < w.wiekMin) b.push(`${t.sciezka === "poznyTalent" ? "Późny talent" : "Powrót z zagranicy"}: najmniej ${w.wiekMin} lat (wychodzi ${o.wiek}).`);
    if (t.sciezka === "poznyTalent" && o.start && o.start !== "amator") b.push("Późny talent zaczyna jako amator w klasie A–C (nie w akademii).");
    if (t.sciezka === "powrotZZagranicy" && o.start === "akademiaU17") b.push("Powrót z zagranicy: start w U-19 albo jako amator.");
  }
  if (t.klubMlodziezowyId) {
    const k = s.kluby[t.klubMlodziezowyId];
    if (!k || k.poziom < POZIOM_MLODZIEZOWY_MIN || k.rezerwaDla) b.push("Klub młodzieżowy: wybierz klub z niższych lig (III liga i niżej) istniejący w grze.");
    else if (t.woj && wojKlubu(k) !== t.woj) b.push("Klub młodzieżowy musi być z województwa pochodzenia.");
  }
  if (o.miasto && t.woj && wojKlubu({ nazwa: "", miasto: o.miasto }) && wojKlubu({ nazwa: "", miasto: o.miasto }) !== t.woj && !Object.values(s.kluby).some((k) => k.miasto === o.miasto && wojKlubu(k) === t.woj))
    b.push("Miasto pochodzenia nie leży w wybranym województwie.");
  return b;
}

/** Zapis tożsamości na zawodniku (kreator menedżera i kariery): czyste pola + miasto w Zawodnik.pochodzenie. */
export function zapiszTozsamosc(s: StanGry, z: Zawodnik, t: TozsamoscZawodnika | undefined, miasto?: string): void {
  if (!t) return;
  const km = t.klubMlodziezowyId ? s.kluby[t.klubMlodziezowyId] : undefined;
  const czysta: TozsamoscZawodnika = JSON.parse(JSON.stringify({ ...t, klubMlodziezowy: km?.nazwa ?? undefined, klubMlodziezowyId: km?.id ?? undefined }));
  if (czysta.cieszynki && !czysta.cieszynki.length) delete czysta.cieszynki;
  czysta.celEtapy ??= []; // postęp celu liczony od teraz (z nagrodami)
  z.tozsamosc = { ...(z.tozsamosc ?? {}), ...czysta };
  if (miasto) z.pochodzenie = miasto;
}

const KRAJE_AKADEMII = ["Niemcy", "Holandia", "Belgia", "Anglia", "Włochy", "Austria"];
/** Ścieżka startowa w karierze zawodnika: przesunięcie poziomu startowego (OVR) i potencjału — widełki modelu. */
export const korektaSciezki = (t: TozsamoscZawodnika | undefined) => WPLYW_SCIEZKI[t?.sciezka ?? "akademia"];

/** Historia kariery i wpisy dziennika ze ścieżki i klubu młodzieżowego (start kariery zawodnika). Zwraca wpisy dziennika. */
export function zastosujTozsamoscStartu(s: StanGry, z: Zawodnik, klubStartu: string): string[] {
  const t = z.tozsamosc; if (!t) return [];
  const wpisy: string[] = []; const przed: Zawodnik["kariera"] = [];
  if (t.klubMlodziezowy && t.klubMlodziezowy !== klubStartu) {
    przed.push({ klub: t.klubMlodziezowy, od: s.sezon - Math.max(2, Math.min(6, z.wiek - 12)), do: s.sezon - (t.sciezka === "powrotZZagranicy" ? 3 : 1), mecze: 0, gole: 0 });
    wpisy.push(`🧒 Pierwsze kroki: klub młodzieżowy ${t.klubMlodziezowy}${z.pochodzenie ? ` (${z.pochodzenie})` : ""}.`);
  }
  if (t.sciezka === "powrotZZagranicy") {
    const kraj = KRAJE_AKADEMII[haszDna(`akad-zagr|${z.id}`) % KRAJE_AKADEMII.length];
    przed.push({ klub: `Akademia za granicą (${kraj})`, od: s.sezon - 2, do: s.sezon - 1, mecze: 0, gole: 0 });
    wpisy.push(`✈️ Powrót z zagranicy: dwa lata szkolenia w akademii klubu w kraju: ${kraj}. Teraz czas na piłkę w Polsce.`);
  } else if (t.sciezka === "poznyTalent") {
    wpisy.push("🌱 Późny talent: do niedawna orlik i liga szóstek z kolegami — dopiero teraz poważna piłka. Zapas rozwoju jest duży.");
  }
  if (przed.length) z.kariera = [...przed.filter((p) => p.do! >= p.od), ...(z.kariera ?? [])];
  return wpisy;
}
