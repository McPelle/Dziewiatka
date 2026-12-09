import { Platform, StyleSheet } from "react-native";

// Profesjonalny motyw „nocna murawa” — głęboka zieleń, subtelne linie, złoto jako akcent.
// Motyw „noc meczowa” (przebudowa 2026): grafitowo-granatowa baza jak w menu konsolowych gier piłkarskich, karty z matowego
// szkła nad wyrenderowanym w Blenderze stadionem, złoto dla głównych akcji, neonowa zieleń dla aktywnych elementów.
export const K = {
  tlo: "#070c14", // głęboki granat-grafit
  pas: "#0b1420",
  karta: "#101b2a", // szkło kart (na natywnych pełny kolor)
  karta2: "#17263a", // chipy / małe przyciski
  linia: "rgba(255,255,255,0.08)",
  liniaMocna: "rgba(255,255,255,0.18)",
  tekst: "#f1f6fc",
  szary: "#9db0c6", // chłodny szary
  akcent: "#ffce47", // złoto (CTA, aktywne)
  akcent2: "#1ee68f", // neonowa zieleń (aktywne / dodatnie)
  zielony: "#3fd47f",
  czerwony: "#ff6470",
  niebieski: "#5aa9ff",
  naZlocie: "#1d1405", // tekst na złotym tle (aktywny chip, złoty przycisk)
  murawa: "#0c5230", // (stary motyw — już nieużywany w UI; zostawiony dla zgodności)
  murawaCien: "#083f24",
};

// Jednolita, czytelna czcionka (na web stos systemowych sans-serif; na natywnych — systemowa).
export const CZCIONKA = Platform.OS === "web"
  ? '"SF Pro Display", "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif'
  : undefined;

// Delikatny cień wyniesienia dla kart (web/iOS/Android).
export const cien = {
  shadowColor: "#000",
  shadowOpacity: 0.3,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

// ——— Język wizualny 3D (web): gradienty, fazowania, światło na krawędziach, głębokie cienie ———
const W = Platform.OS === "web";
/** Styl tylko dla web (gradienty/cienie CSS) — na natywnych pomijany. */
export const web = (o: Record<string, unknown>) => (W ? (o as object) : {});
export const G = {
  tlo: "radial-gradient(120% 70% at 50% -10%, #17324d 0%, #0a1422 45%, #05080e 100%)",
  karta: "linear-gradient(160deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 40%, rgba(10,16,26,0.35) 100%)",
  zloto: "linear-gradient(180deg, #fff0a6 0%, #ffd54a 28%, #f2b322 62%, #d6930f 100%)",
  szklo: "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 50%, rgba(0,0,0,0.18) 100%)",
  ciemny: "linear-gradient(180deg, #1b2d44 0%, #111d2e 100%)",
};
import { TLO_PION, TLO_POZIOM } from "./zasoby/tloMenu";
/** Tło ekranów: render stadionu z Blendera pod przyciemniającym gradientem (web). Obraz zależny od orientacji wybiera
 *  media query w CSS (zmienna --dz-tlo) — po obróceniu telefonu tło zmienia się bez przeładowania. Bez background-attachment:
 *  „fixed” (iOS Safari je ignoruje) — tło jest przypięte do kontenera ekranu, który sam się nie przewija, więc wszędzie wygląda tak samo. */
const warstwaTla = (u: string) => `linear-gradient(180deg, rgba(5,8,14,0.25) 0%, rgba(5,8,14,0.62) 40%, rgba(5,8,14,0.86) 100%), url(${u})`;
if (W && typeof document !== "undefined" && !document.getElementById("dz-tlo")) {
  const el = document.createElement("style"); el.id = "dz-tlo";
  const pion = TLO_PION || TLO_POZIOM, poziom = TLO_POZIOM || TLO_PION;
  el.textContent = (pion ? `:root{--dz-tlo:${warstwaTla(pion)}}@media (orientation: landscape){:root{--dz-tlo:${warstwaTla(poziom)}}}` : "")
    // studio graficzne: cyfry o stałej szerokości w całym interfejsie (tabele, budżet, oceny nie „skaczą” przy zmianie wartości),
    // wygładzanie fontów jak w natywnych aplikacjach iOS
    + "*{font-variant-numeric:tabular-nums!important;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}";
  document.head.appendChild(el);
}
const tloObraz = () => (W ? `var(--dz-tlo, ${G.tlo})` : G.tlo);
/** Zmienna CSS motywu kariery z wartością domyślną motywu gry (patrz motyw.ts → zastosujMotyw). */
const mv = (n: string, d: string) => (W ? `var(${n}, ${d})` : d);
// tło ekranu: [znak wodny herbu] + [poświata w barwach klubu] + zdjęcie stadionu — jedno tło CSS, bez dodatkowych warstw DOM
const tloEkranu = () => (W ? `var(--dz-wm, linear-gradient(transparent, transparent)), var(--dz-tint, linear-gradient(transparent, transparent)), var(--dz-klimat, linear-gradient(transparent, transparent)), ${tloObraz()}` : G.tlo);
const cienKarty = "0 14px 28px rgba(0,0,0,0.45), 0 2px 6px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.09), inset 0 -1px 0 rgba(0,0,0,0.35)";
const cienPrzycisku = "0 5px 0 #9c6a07, 0 12px 20px rgba(0,0,0,0.45), inset 0 2px 0 rgba(255,255,255,0.75), inset 0 -2px 0 rgba(0,0,0,0.18)";
const cienMalego = "0 3px 0 rgba(0,0,0,0.45), 0 6px 12px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)";

/** Gotowe wykończenia 3D (tylko web): płyta (karta/kafel), szkło (mały przycisk), ikona w pudełku. */
export const plyta3D = web({ backgroundImage: G.karta, boxShadow: "0 4px 0 rgba(0,0,0,0.4), 0 10px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.09)" });
export const szklo3D = web({ backgroundImage: G.szklo, boxShadow: "0 3px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.14)" });
export const ikona3D = web({ backgroundImage: G.ciemny, boxShadow: "0 3px 0 rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.18), 0 0 10px rgba(255,206,71,0.12)" });
/** Wejście elementu (web, CSS przez react-native-web): krótkie wyłonienie z uniesieniem o 8 px — karty sekcji, puste stany.
 *  Tylko opacity/transform (kompozytor GPU), raz przy zamontowaniu; bez opóźnień, żeby nic nie „czekało” na animację. */
export const animWejscie = web({ animationKeyframes: [{ from: { opacity: 0, transform: [{ translateY: 8 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } }], animationDuration: "320ms", animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)", animationFillMode: "both" });
export const pasek3D = web({ boxShadow: "inset 0 2px 4px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.06)" });

export const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: K.tlo, ...web({ backgroundImage: tloEkranu(), backgroundSize: "var(--dz-wm-size, 100% 100%), 100% 100%, var(--dz-klimat-size, 100% 100%), cover, cover", backgroundPosition: "var(--dz-wm-pos, center), center top, var(--dz-klimat-pos, center top), center top, center top", backgroundRepeat: "no-repeat" }) },
  karta: { backgroundColor: K.karta, borderRadius: 16, padding: 16, marginHorizontal: 12, marginTop: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", ...cien, ...web({ backgroundColor: "rgba(16,27,42,0.97)", backgroundImage: G.karta, boxShadow: cienKarty }) }, // bez backdrop-filter: dziesiątki rozmytych kart dławią przewijanie na iPhonie
  tytul: { color: K.tekst, fontSize: 21, fontWeight: "800", letterSpacing: -0.3, fontFamily: CZCIONKA, ...web({ textShadow: "0 2px 6px rgba(0,0,0,0.5)" }) },
  naglowek: { color: "#dce8f5", fontSize: 11.5, fontWeight: "900", letterSpacing: 1.8, textTransform: "uppercase", marginBottom: 10, fontFamily: CZCIONKA, borderLeftWidth: 3, borderLeftColor: mv("--dz-akc2", "#1ee68f"), paddingLeft: 8, ...web({ textShadow: "0 1px 0 rgba(0,0,0,0.6)" }) },
  tekst: { color: K.tekst, fontSize: 15, fontFamily: CZCIONKA },
  maly: { color: K.szary, fontSize: 13, fontFamily: CZCIONKA },
  wiersz: { flexDirection: "row", alignItems: "center" },
  przycisk: { backgroundColor: mv("--dz-akc", K.akcent), borderRadius: 14, paddingVertical: 15, alignItems: "center", marginHorizontal: 12, marginTop: 14, marginBottom: 4, ...cien, ...web({ backgroundImage: mv("--dz-btn", G.zloto), boxShadow: mv("--dz-btn-cien", cienPrzycisku), borderWidth: 1, borderColor: mv("--dz-btn-brzeg", "#b47a08") }) },
  przyciskTekst: { color: mv("--dz-akc-txt", K.naZlocie), fontSize: 16, fontWeight: "900", letterSpacing: 0.4, textAlign: "center", fontFamily: CZCIONKA, ...web({ textShadow: mv("--dz-btn-txt-cien", "0 1px 0 rgba(255,255,255,0.55)") }) },
  przyciskMaly: { backgroundColor: K.karta2, borderRadius: 12, minHeight: 44, justifyContent: "center", paddingVertical: 9, paddingHorizontal: 13, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", marginBottom: 3, ...web({ backgroundImage: G.szklo, boxShadow: cienMalego }) },
  przyciskMalyTekst: { color: K.tekst, fontSize: 14, fontWeight: "800", textAlign: "center", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px rgba(0,0,0,0.6)" }) },
  // duży przycisk drugorzędny (szkło zamiast złota) — używać zamiast nadpisywania backgroundColor na st.przycisk (na web gradient złota zostaje)
  przyciskDrugi: { backgroundColor: K.karta2, borderRadius: 14, paddingVertical: 14, alignItems: "center", justifyContent: "center", marginHorizontal: 12, marginTop: 14, marginBottom: 4, borderWidth: 1, borderColor: K.liniaMocna, ...web({ backgroundImage: G.szklo, boxShadow: cienMalego }) },
  przyciskDrugiTekst: { color: K.tekst, fontSize: 15, fontWeight: "800", textAlign: "center", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px rgba(0,0,0,0.6)" }) },
  // przycisk-ikona (−/+, « ‹ › », ✕) — cel dotyku min. 44×44
  przyciskIkona: { minWidth: 44, minHeight: 44, paddingVertical: 0, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },
  chip: { borderRadius: 18, minHeight: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 14, backgroundColor: K.karta2, marginRight: 8, marginBottom: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", ...web({ backgroundImage: G.szklo, boxShadow: "0 2px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)" }) },
  chipTekstAktywny: { color: mv("--dz-akc-txt", K.naZlocie), fontWeight: "900" },
  chipAktywny: { backgroundColor: mv("--dz-akc", K.akcent), borderColor: mv("--dz-btn-brzeg", "#c48a0d"), ...web({ backgroundImage: mv("--dz-btn", G.zloto), boxShadow: mv("--dz-chip-cien", "0 2px 0 #9c6a07, 0 0 12px rgba(255,206,71,0.45), inset 0 1px 0 rgba(255,255,255,0.7)") }) },
  // okna wysuwane od dołu (arkusze 3D): przyciemnione, rozmyte tło + arkusz z gradientem, złotą krawędzią i cieniem
  zaslona: { flex: 1, backgroundColor: "rgba(0,0,0,0.62)", justifyContent: "flex-end", ...web({ backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)", paddingTop: "max(8px, env(safe-area-inset-top, 0px))", paddingLeft: "env(safe-area-inset-left, 0px)", paddingRight: "env(safe-area-inset-right, 0px)" }) }, // #1039: arkusz nigdy pod wycięciem/paskiem stanu (poziomo — pod notchem z boku)
  // szerokość arkusza: telefon cała, tablet/komputer maks. --dz-arkusz-max (ds/responsywnosc), wyśrodkowany
  arkusz: { backgroundColor: K.tlo, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 2, borderLeftWidth: 1, borderRightWidth: 1, borderColor: mv("--dz-akc-brzeg", "rgba(255,206,71,0.55)"), overflow: "hidden", paddingBottom: 20, ...web({ width: "100%", maxWidth: "var(--dz-arkusz-max, 100%)", alignSelf: "center", paddingBottom: "max(20px, env(safe-area-inset-bottom))", backgroundImage: G.tlo, boxShadow: "0 -14px 44px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.18), 0 -2px 18px rgba(255,206,71,0.18)" }) },
  input: { backgroundColor: K.karta2, color: K.tekst, borderRadius: 12, padding: 13, fontSize: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", fontFamily: CZCIONKA, ...web({ boxShadow: "inset 0 2px 6px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.06)" }) },
});

export const KOLOR_POZ: Record<string, string> = { BR: "#ffce47", OBR: "#5aa9ff", POM: "#3fd47f", NAP: "#ff6470" };
