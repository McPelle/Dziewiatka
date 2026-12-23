// Herb klubu PO NAZWIE — jedyny komponent do herbu przy klubie z transferu, historii kariery, wiadomości, rynku,
// wypożyczenia czy kadry rywala (strażnik: scripts/straznik/sprawdz.ts, reguła „herb-nazwy”). Logika: ui/herbZNazwy.ts.
// Klub bez herbu nie zostawia dziury: kluby spoza świata gry dostają emblemat gry w prawdziwych barwach (jak HerbEuro),
// a brak klubu (wolny agent, akademia, koniec kontraktu, wyjazd do pracy) — ikonę ze studia graficznego.
import { View } from "react-native";
import type { Klub, StanGry } from "../engine/types";
import { Herb } from "./Herb";
import { HerbGenerowany } from "./HerbGen";
import { Ikona } from "./Ikona";
import { barwyKlubu } from "../data/barwy";
import { herbDlaNazwy, type RodzajBezKlubu } from "./herbZNazwy";
import { K } from "./styl";
import { HERBY_BRAK_ORYGINALU } from "../data/herbyBrakOryginalu";

const IKONA_BRAKU: Record<RodzajBezKlubu, string> = {
  akademia: "czapka", bezKlubu: "sylwetka", nizsze: "pilka", zagranica: "globus", praca: "teczka", koniecKariery: "sylwetka", reprezentacja: "flaga",
};

/** Herb klubu o podanej nazwie (albo ikona „bez klubu” / „akademia”, gdy nazwy brak). */
export function HerbKlubuNazwa({ s, nazwa, rozmiar = 16, brak = "bezKlubu", kraj }: { s?: Pick<StanGry, "kluby">; nazwa?: string | null; rozmiar?: number; brak?: RodzajBezKlubu; kraj?: string }) {
  const h = herbDlaNazwy(s, nazwa, brak, kraj);
  if (h.typ === "klub") return <Herb klub={h.klub} rozmiar={rozmiar} />;
  if (h.typ === "plik") return <Herb klub={{ nazwa: h.nazwa, herb: h.klucz } as Klub} rozmiar={rozmiar} />;
  if ((h.typ === "barwy" || h.typ === "nieznany") && HERBY_BRAK_ORYGINALU.has(h.nazwa)) return <Herb klub={{ nazwa: h.nazwa } as Klub} rozmiar={rozmiar} />; // 2.1.23: neutralne pole, nie wymyślony herb
  if (h.typ === "barwy") return <HerbGenerowany nazwa={h.nazwa} tlo={h.barwy[0]} akcent={h.barwy[1]} rok={h.rok} rozmiar={rozmiar} />;
  if (h.typ === "nieznany") { const [t, a] = barwyKlubu(h.nazwa); return <HerbGenerowany nazwa={h.nazwa} tlo={t} akcent={a} rozmiar={rozmiar} />; }
  return (
    <View style={{ width: rozmiar, height: rozmiar, borderRadius: rozmiar / 2, borderWidth: 1, borderColor: K.linia, alignItems: "center", justifyContent: "center" }}>
      <Ikona nazwa={IKONA_BRAKU[h.rodzaj]} rozmiar={rozmiar * 0.72} kolor={K.szary} wypelnienie={0.1} />
    </View>
  );
}
