// Wybór województwa — JEDEN klocek dla startu kariery menedżera (ui/NowaGra: „Województwa — IV liga i niżej”, „Droga od zera”)
// i kariery zawodnika (ui/zawodnik/KreatorZawodnika, krok „Start”). Karta z herbem wojewódzkiego ZPN (oryginalne logo związku),
// nazwą województwa i podpisem; etykiety i najniższa klasa z tego samego źródła (data/wojewodztwaGen).
import { View } from "react-native";
import { WOJ_GEN } from "../../data/wojewodztwaGen";
import { LogoLigi } from "../LogoLigi";
import { KartaWyboru } from "../ds/ekranyGry";

/** Prefiks nazwy ścieżki („Mazowsze — Warszawa I” → „Mazowsze”). */
export const prefiksWoj = (n: string) => n.split(" — ")[0].trim();

/** Prefiks ścieżki → urzędowa nazwa województwa (bez „Losowego regionu” — brak wpisu). */
export const WOJ_LABEL: Record<string, string> = {
  ...Object.fromEntries(WOJ_GEN.map((w) => [w.prefiks, w.etykieta])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  "Małopolska": "Małopolskie", "Pomorskie": "Pomorskie", "Zachodniopomorskie": "Zachodniopomorskie", "Kujawsko-Pomorskie": "Kujawsko-pomorskie",
  "Warmińsko-Mazurskie": "Warmińsko-mazurskie", "Podlaskie": "Podlaskie", "Lubuskie": "Lubuskie", "Opolskie": "Opolskie", "Dolnośląskie": "Dolnośląskie", "Śląskie": "Śląskie",
};

/** Najniższa klasa rozgrywkowa województwa (podlaskie kończy się na klasie A — brak klasy B). */
export const najnizszaKlasa = (label: string) => WOJ_GEN.find((w) => w.etykieta === label)?.najnizsza ?? (label === "Podlaskie" ? "klasa A" : label === "Śląskie" ? "klasa B / C" : "klasa B");

/** Województwo = herb jego wojewódzkiego ZPN (oryginalne logo związku, bez tła). */
export function HerbWojewodztwa({ label, r = 38 }: { label: string; r?: number }) {
  return <View style={{ width: r * 1.15, height: r * 1.15, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={`${label} ZPN`} rozmiar={r * 0.8} maxSzer={r * 0.85} plakietka /></View>;
}

/** Karta województwa na liście wyboru (wspólna karta systemu ds/ekranyGry KartaWyboru + herb ZPN). */
export function KartaWojewodztwa({ label, pod, onPress, indeks, zaznaczona, akcja }: { label: string; pod?: string; onPress: () => void; indeks?: number; zaznaczona?: boolean; akcja?: string }) {
  return <KartaWyboru znak={<HerbWojewodztwa label={label} />} tytul={label} podtytul={pod} onPress={onPress} indeks={indeks} zaznaczona={zaznaczona} akcja={akcja} />;
}
