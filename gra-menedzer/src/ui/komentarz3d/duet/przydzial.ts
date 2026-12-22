// Przydział duetu komentatorów do meczu (K1). KAŻDY mecz ma dwie osoby: sprawozdawcę i eksperta. Nigdy nie jest to „sam spiker”
// ani jeden głos. Duet jest STAŁY dla gospodarza i rodzaju rozgrywek: klucz nie zawiera daty, kolejki ani sezonu,
// więc ten sam klub u siebie w lidze ma tych samych komentatorów co tydzień, a w pucharze i w Europie inny duet.
// Lokalnie (klasa A–C) jeden duet klubu na wszystkie mecze u siebie: plan „stały duet przypisany do klubu”.
// Funkcja nie zna trybu kariery, więc 4 kariery (menedżer i zawodnik, mecz symulowany i grany) dostają ten sam duet.
// K2 (profile transmisji i mapowanie szczebli wg struktury województwa) podmieni `grupaMeczu`; K5 (najlepsze duety
// na hity, derby, UEFA i kadrę) podmieni wybór osób w grupie zawodowej. Kształt wyniku zostaje.
import { haszDna } from "../../../engine/dna";
import { osobaKomentatora } from "./osoby";
import type { DuetKomentatorow, GrupaKomentatorow, MeczDoPrzydzialu, RodzajRozgrywek } from "./typy";

/** Grupa komentatorów meczu: dyscyplina, młodzież, ranga rozgrywek i szczebel gospodarza (1 Ekstraklasa … 9 klasa C). */
export function grupaMeczu(m: Pick<MeczDoPrzydzialu, "poziom" | "rozgrywki" | "mlodziez" | "dyscyplina">): GrupaKomentatorow {
  if (m.dyscyplina === "futsal") return "futsal";
  if (m.dyscyplina === "plaza") return "plaza";
  if (m.mlodziez) return "mlodziez";
  if (m.rozgrywki === "uefa" || m.rozgrywki === "kadra") return "zawodowi";
  const p = m.poziom || 5;
  return p <= 3 ? "zawodowi" : p <= 6 ? "regionalni" : "lokalni"; // II liga i wyżej / III liga–okręgówka / klasy A–C
}

/** Trwały klucz duetu meczu. */
export function kluczDuetu(m: MeczDoPrzydzialu): { klucz: string; grupa: GrupaKomentatorow; rozgrywki: RodzajRozgrywek } {
  const grupa = grupaMeczu(m), rozgrywki: RodzajRozgrywek = m.rozgrywki ?? "liga";
  const pp = rozgrywki === "puchar" ? `:${(m.puchar ?? "").toLowerCase().replace(/\s+/g, " ").trim()}` : "";
  const klucz = grupa === "lokalni" ? `lok|${m.dom}` : `${grupa}|${rozgrywki}${pp}|${m.dom}`;
  return { klucz, grupa, rozgrywki };
}

/** Duet komentatorów meczu: zawsze 2 różne osoby, stałe dla gospodarza i rozgrywek. */
export function duetMeczu(m: MeczDoPrzydzialu): DuetKomentatorow {
  const { klucz, grupa, rozgrywki } = kluczDuetu(m);
  const sprawozdawca = osobaKomentatora(klucz, "sprawozdawca", grupa, { woj: m.woj });
  const ekspert = osobaKomentatora(klucz, "ekspert", grupa, {
    woj: m.woj, zajete: new Set([sprawozdawca.imie, sprawozdawca.nazwisko]), bezPowiedzonek: new Set(sprawozdawca.powiedzonka),
  });
  const chemia = (haszDna(`chemia:${klucz}`) % 1000) / 1000;
  return { klucz, grupa, rozgrywki, sprawozdawca, ekspert, chemia };
}
