// EW1 (2.4.0): okno jednej z karier z kafla menu — Kontynuuj, Nowa, Wczytaj; te same przyciski i podpisy co w dotychczasowym menu. Osobna część paczki (ładowana w tle po pokazaniu menu).
import { Text, View } from "react-native";
import type { Klub } from "../../engine/types";
import { ArkuszEkranu } from "../ds/arkusz";
import { PrzyciskMenu } from "../ds/ekranyGry";
import { Herb } from "../Herb";
import { CZCIONKA } from "../styl";

/** `wToku` — zapisana kariera: co pokazać na złotym przycisku; null — nie ma jeszcze zapisu. */
export interface OknoKariery { rodzaj: "menedzer" | "zawodnik"; wToku: { tytul: string; podpis: string; klub: Klub } | null; naKontynuuj?: () => void; naNowa?: () => void; naWczytaj?: () => void }
const NAPISY = {
  menedzer: { ikona: "💼", tytul: "Kariera menedżera", pod: "Od klasy C po Ekstraklasę", dalej: "Kontynuuj karierę", nowa: ["tarczaPlus", "Nowa kariera", "Wybierz ligę, województwo i klub"], wczytaj: ["Wczytaj grę", "Twoje zapisane kariery"], uwaga: "Nowa kariera nadpisze obecny autozapis (zapisy w „Wczytaj grę” zostają)." },
  zawodnik: { ikona: "👕", tytul: "Kariera zawodnika", pod: "Od akademii do reprezentacji", dalej: "Kontynuuj karierę zawodnika", nowa: ["koszulka", "Nowy zawodnik", "Akademia U-17/U-19 albo amator w klasie A–C"], wczytaj: ["Wczytaj zawodnika", "Zapisane kariery zawodnika"], uwaga: "Nowy zawodnik nadpisze autozapis kariery zawodnika (zapisy w „Wczytaj zawodnika” i kariera menedżera zostają)." },
} as const; // ikona okna: znak z mapy Ikona (emoji → ikona wektorowa)

export function ArkuszKariery({ widoczny, okno, naZamknij }: { widoczny: boolean; okno: OknoKariery; naZamknij: () => void }) {
  const n = NAPISY[okno.rodzaj], i = (f?: () => void) => () => { naZamknij(); f?.(); };
  return <ArkuszEkranu widoczny={widoczny} onZamknij={naZamknij} ikona={n.ikona} nadtytul="Menu główne" tytul={n.tytul} podtytul={n.pod} kolumny={false}>
    {okno.wToku ? <PrzyciskMenu glowny onPress={i(okno.naKontynuuj)} nadtytul={n.dalej} tytul={okno.wToku.tytul} prawy="▶" indeks={0} znak={<View style={{ padding: 3 }}><Herb klub={okno.wToku.klub} rozmiar={38} /></View>} podpis={okno.wToku.podpis} /> : null}
    <PrzyciskMenu glowny={!okno.wToku} onPress={i(okno.naNowa)} ikona={n.nowa[0]} tytul={n.nowa[1]} podpis={n.nowa[2]} indeks={1} />
    {okno.naWczytaj ? <PrzyciskMenu onPress={i(okno.naWczytaj)} ikona="dyskietka" tytul={n.wczytaj[0]} podpis={n.wczytaj[1]} indeks={2} /> : null}
    {okno.wToku ? <Text style={{ color: "#a9b8c9", fontSize: 11, textAlign: "center", fontFamily: CZCIONKA, marginTop: 12 }}>{n.uwaga}</Text> : null}
  </ArkuszEkranu>;
}
