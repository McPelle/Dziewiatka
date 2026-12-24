// Przydział duetu komentatorów do meczu (K1). KAŻDY mecz ma dwie osoby: sprawozdawcę i eksperta. Nigdy nie jest to „sam spiker”
// ani jeden głos. Duet jest STAŁY dla gospodarza i rodzaju rozgrywek: klucz nie zawiera daty, kolejki ani sezonu,
// więc ten sam klub u siebie w lidze ma tych samych komentatorów co tydzień, a w pucharze i w Europie inny duet.
// Lokalnie (klasa A–C) jeden duet klubu na wszystkie mecze u siebie: plan „stały duet przypisany do klubu”.
// Funkcja nie zna trybu kariery, więc 4 kariery (menedżer i zawodnik, mecz symulowany i grany) dostają ten sam duet.
// K2: grupa i profil z profilMeczu (szczebel z nazwy ligi wg struktury województwa). K5 (najlepsze duety na hity, derby,
// UEFA i kadrę) wybiera osoby z puli świata (duet/pula: duetMeczuSwiata); tu zostaje wariant bez stanu gry.
import { haszDna } from "../../../engine/dna";
import { osobaKomentatora } from "./osoby";
import { profilMeczu, type MeczDoProfilu } from "./profile";
import type { DuetKomentatorow, GrupaKomentatorow, MeczDoPrzydzialu, RodzajRozgrywek, SkladKomentarza } from "./typy";

/** Grupa komentatorów meczu (K2): z profilu transmisji — dyscyplina, młodzież, kadra, UEFA, puchar centralny lub wojewódzki
 *  i SZCZEBEL z nazwy ligi gospodarza (struktura województwa), numer poziomu tylko rezerwowo. */
export function grupaMeczu(m: MeczDoProfilu): GrupaKomentatorow {
  return profilMeczu(m).grupa;
}

/** Trwały klucz duetu meczu. */
export function kluczDuetu(m: MeczDoPrzydzialu): { klucz: string; grupa: GrupaKomentatorow; rozgrywki: RodzajRozgrywek } {
  const grupa = grupaMeczu(m), rozgrywki: RodzajRozgrywek = m.rozgrywki ?? "liga";
  // puchar: nazwa rozgrywek bez rundy („STS Puchar Polski — 1/8 finału” → „sts puchar polski”), więc duet nie zmienia się co rundę
  const pp = rozgrywki === "puchar" ? `:${(m.puchar ?? "").split(" — ")[0].toLowerCase().replace(/\s+/g, " ").trim()}` : "";
  // kadra: duet reprezentacji danej kategorii (A, U-21…), ten sam u siebie i na wyjeździe
  const gosp = rozgrywki === "kadra" ? `kadra:${/\bU-?\s?(\d\d)\b/i.exec(m.puchar ?? "")?.[1] ?? "A"}` : m.dom;
  const klucz = grupa === "lokalni" ? `lok|${gosp}` : `${grupa}|${rozgrywki}${pp}|${gosp}`;
  return { klucz, grupa, rozgrywki };
}

/** Duet komentatorów meczu: zawsze 2 różne osoby, stałe dla gospodarza i rozgrywek. */
/** Skład komentarza wg realizacji szczebla (zob. DuetKomentatorow.sklad). */
export function skladKomentarza(poziom: number, rozgrywki: RodzajRozgrywek = "liga"): SkladKomentarza {
  if (rozgrywki === "uefa" || rozgrywki === "kadra" || poziom <= 3) return "duet";
  return poziom <= 5 ? "jeden" : "amator";
}

export function duetMeczu(m: MeczDoPrzydzialu): DuetKomentatorow {
  const { klucz, grupa, rozgrywki } = kluczDuetu(m);
  const sprawozdawca = osobaKomentatora(klucz, "sprawozdawca", grupa, { woj: m.woj });
  const ekspert = osobaKomentatora(klucz, "ekspert", grupa, {
    woj: m.woj, zajete: new Set([sprawozdawca.imie, sprawozdawca.nazwisko]), bezPowiedzonek: new Set(sprawozdawca.powiedzonka),
  });
  const chemia = (haszDna(`chemia:${klucz}`) % 1000) / 1000;
  return { klucz, grupa, rozgrywki, profil: profilMeczu(m), sprawozdawca, ekspert, chemia, sklad: skladKomentarza(m.poziom, rozgrywki) };
}
