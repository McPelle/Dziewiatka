// Herb klubu PO NAZWIE — jedyny komponent do herbu przy klubie z transferu, historii kariery, wiadomości, rynku,
// wypożyczenia czy kadry rywala (strażnik: scripts/straznik/sprawdz.ts, reguła „herb-nazwy”). Logika: ui/herbZNazwy.ts.
// Klub bez herbu nie zostawia dziury: kluby spoza świata gry dostają emblemat gry w prawdziwych barwach (jak HerbEuro),
// a brak klubu (wolny agent, akademia, koniec kontraktu, wyjazd do pracy) — ikonę ze studia graficznego.
import { Text, View } from "react-native";
import type { Klub, StanGry } from "../engine/types";
import { Herb } from "./Herb";
import { HerbGenerowany } from "./HerbGen";
import { Ikona } from "./Ikona";
import { herbDlaNazwy, type RodzajBezKlubu } from "./herbZNazwy";
import { K } from "./styl";

const IKONA_BRAKU: Record<RodzajBezKlubu, string> = {
  akademia: "czapka", bezKlubu: "sylwetka", nizsze: "pilka", zagranica: "globus", praca: "teczka", koniecKariery: "sylwetka", reprezentacja: "flaga",
};

/** Herb klubu o podanej nazwie (albo ikona „bez klubu” / „akademia”, gdy nazwy brak). */
export function HerbKlubuNazwa({ s, nazwa, rozmiar = 16, brak = "bezKlubu", kraj }: { s?: Pick<StanGry, "kluby">; nazwa?: string | null; rozmiar?: number; brak?: RodzajBezKlubu; kraj?: string }) {
  const h = herbDlaNazwy(s, nazwa, brak, kraj);
  if (h.typ === "klub") return <Herb klub={h.klub} rozmiar={rozmiar} />;
  if (h.typ === "plik") return <Herb klub={{ nazwa: h.nazwa, herb: h.klucz } as Klub} rozmiar={rozmiar} />;
  if (h.typ === "barwy") return <HerbGenerowany nazwa={h.nazwa} tlo={h.barwy[0]} akcent={h.barwy[1]} rok={h.rok} rozmiar={rozmiar} />;
  // 2.1.22: brak herbu i barw (klub bez żadnych danych) — neutralny zastępnik (tarcza z inicjałem), nie zmyślony emblemat
  if (h.typ === "nieznany") return <ZastepnikHerbu nazwa={h.nazwa} rozmiar={rozmiar} />;
  return (
    <View style={{ width: rozmiar, height: rozmiar, borderRadius: rozmiar / 2, borderWidth: 1, borderColor: K.linia, alignItems: "center", justifyContent: "center" }}>
      <Ikona nazwa={IKONA_BRAKU[h.rodzaj]} rozmiar={rozmiar * 0.72} kolor={K.szary} wypelnienie={0.1} />
    </View>
  );
}

/** Neutralny zastępnik herbu: szara tarcza z obwódką i inicjałem klubu (bez barw — nic nie dopowiadamy). */
export function ZastepnikHerbu({ nazwa, rozmiar = 16 }: { nazwa?: string; rozmiar?: number }) {
  const lit = (nazwa ?? "").replace(/^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|UKS|FC|AKS|RKS|ZKS)\s+/i, "").trim().charAt(0).toUpperCase() || "?";
  return (
    <View accessibilityLabel={`Brak herbu${nazwa ? `: ${nazwa}` : ""}`} style={{ width: rozmiar, height: rozmiar, borderWidth: 1, borderColor: K.linia, backgroundColor: "rgba(255,255,255,0.06)", borderTopLeftRadius: rozmiar * 0.18, borderTopRightRadius: rozmiar * 0.18, borderBottomLeftRadius: rozmiar / 2, borderBottomRightRadius: rozmiar / 2, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: K.szary, fontSize: Math.max(8, rozmiar * 0.5), fontWeight: "700", lineHeight: Math.max(9, rozmiar * 0.6) }}>{lit}</Text>
    </View>
  );
}
