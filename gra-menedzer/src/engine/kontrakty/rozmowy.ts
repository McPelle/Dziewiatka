// Rozmowa o przyszłości (2.0.2): prośba zawodnika o zgodę na transfer albo o nowy kontrakt — przez rozmowę z trenerem
// i zarządem ze wspólnego modułu szatni (szatnia/prosby.ts: ocenProsbe, zastosujDecyzjeProsby, rozpatrzProsbe).
// Kariera zawodnika: decyduje trener AI z zarządem; kariera menedżera: decyduje gracz (prośba w profilu zawodnika).
//  • transfer — zgoda: zawodnik na liście transferowej (Zawodnik.prosiOTransfer, wystawiony), klub łatwiej przyjmuje oferty,
//  • kontrakt — zgoda: kariera zawodnika — oferta nowej umowy z obecnego klubu (oferty.ts), menedżer — negocjacje
//    przedłużenia (transfery.ts: zlozPrzedluzenie).
import type { StanGry, Zawodnik } from "../types";
import { miejsceWKadrze } from "../rynekRealia";
import { wartosc } from "../swiat";
import { zlozPrzedluzenie } from "../transfery";
import { typKontraktu, typUmowyKlubu } from "./przepisy";
import { ofertaWlasnegoKlubu, ofertyZawodnika } from "./oferty";
import { losK } from "./stan";

const SLOTY: Record<string, number> = { BR: 1, OBR: 4, POM: 4, NAP: 2 };

export function ocenaRozmowyKontraktowej(s: StanGry, z: Zawodnik, temat: "transfer" | "kontrakt"): { x: number; arg: string[]; blokada?: string } {
  const arg: string[] = []; let x = 0; let blokada: string | undefined;
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k) return { x: -5, arg, blokada: "Nie masz klubu." };
  const miejsce = miejsceWKadrze(s, z); const sloty = SLOTY[z.poz] ?? 3;
  const kluczowy = miejsce <= sloty;
  if (z.macierzysty) return { x: -5, arg, blokada: "Jesteś na wypożyczeniu — o przyszłości decyduje klub macierzysty po sezonie." };
  if (temat === "transfer") {
    if (z.prosiOTransfer && z.wystawiony) blokada = "Klub już zgodził się na Twoje odejście — czekasz na oferty.";
    x += kluczowy ? -1.4 : 0.6; arg.push(kluczowy ? "− jesteś ważny dla drużyny — zarząd nie chce Cię puszczać" : "+ nie jesteś pierwszym wyborem — klub nie będzie trzymał na siłę");
    if (z.morale < 40) { x += 0.6; arg.push("+ widać, że nie jesteś szczęśliwy w klubie"); }
    if (z.kontraktDo <= s.sezon) { x += 0.8; arg.push("+ kontrakt i tak się kończy — klub woli coś zarobić"); }
    if (z.wiek <= 21 && z.potencjal > z.umiej + 10) { x -= 0.5; arg.push("− klub widzi w Tobie przyszłość"); }
  } else {
    const typ = typUmowyKlubu(k.poziom, z.wiek), obecny = typKontraktu(z);
    if (typ === "amator" && obecny === "amator") blokada = "W tej klasie rozgrywkowej klub nie podpisuje kontraktów — grasz na deklaracji amatora.";
    if (ofertyZawodnika(s, z.id, false).some((o) => o.typ === "przedluzenie")) blokada = "Klub już przedstawił Ci propozycję umowy.";
    if (z.id !== s.karieraZawodnika?.zawodnikId && (s.negocjacje ?? []).some((n) => n.zawodnikId === z.id && n.etap !== "zakonczona" && n.etap !== "zerwana")) blokada = "Rozmowy o umowie już trwają.";
    x += kluczowy ? 0.9 : miejsce <= sloty * 2 ? 0 : -1; arg.push(kluczowy ? "+ jesteś w podstawowym składzie" : miejsce <= sloty * 2 ? "± walczysz o miejsce w składzie" : "− jesteś daleko w hierarchii");
    if ((z.forma ?? 0) >= 1) { x += 0.4; arg.push("+ dobra forma"); }
    if (z.kontraktDo <= s.sezon) { x += 0.5; arg.push("+ kończy Ci się umowa — klub nie chce Cię stracić za darmo"); }
    else if (z.kontraktDo >= s.sezon + 2) { x -= 0.8; arg.push("− masz jeszcze długą umowę"); }
    if (z.wiek <= 21) { x += 0.3; arg.push("+ młody zawodnik — klub chce go związać"); }
  }
  return { x, arg, ...(blokada ? { blokada } : {}) };
}

/** Skutki zgody (wołane z szatnia/prosby.ts: zastosujDecyzjeProsby). */
export function skutekRozmowyKontraktowej(s: StanGry, z: Zawodnik, temat: "transfer" | "kontrakt"): string[] {
  if (temat === "transfer") {
    z.prosiOTransfer = true; z.wystawiony = Math.round(wartosc(z) / 100) * 100;
    return ["Zarząd zgadza się na Twoje odejście — jesteś na liście transferowej, klub przyjmie rozsądną ofertę."];
  }
  if (z.id === s.karieraZawodnika?.zawodnikId) {
    const o = ofertaWlasnegoKlubu(s, z, losK(s, "rozmowa-kontrakt", z.id), true);
    return [o ? "Zarząd przygotuje propozycję nowej umowy — znajdziesz ją w zakładce Kontrakt." : "Zarząd obiecał wrócić do tematu umowy, ale na razie nie ma propozycji."];
  }
  const b = zlozPrzedluzenie(s, z.id);
  return [b ? `Rozmowy o nowej umowie nie ruszyły: ${b}` : "Rozmowy o nowej umowie rozpoczęte (Transfery → Negocjacje)."];
}
