// P10 (łatka 2.1.7) — JEDEN arkusz ekranu klubu (Finanse, Akademia, Trening, Sztab… — okna wysuwane od dołu). Wcześniej każdy
// ekran składał arkusz sam (Modal + st.zaslona + st.arkusz + ScrollView + NaglowekArkusza + przyciski), z innym paddingiem,
// innymi marginesami kart (karta w karcie) i zakładkami zawijanymi w 2–3 rzędy chipów. Teraz:
//  • nagłówek (NaglowekArkusza), pasek liczb (PasekLiczb) i zakładki (Zakladki — jeden rząd, przewijany, gdy pełne nazwy się
//    nie mieszczą) stoją NAD przewijaną treścią — zamknięcie i przełączanie widoków zawsze pod palcem;
//  • treść: te same odstępy we wszystkich arkuszach; karty sekcji (Sekcja, KartaArkusza) czytają kontekst WArkuszu i nie dokładają
//    własnych marginesów bocznych (koniec „karty w karcie”);
//  • tablet / komputer: szerszy arkusz i treść w dwóch kolumnach (karty jak w gazecie — KolumnyUkladu), telefon: jedna kolumna;
//  • zmiana zakładki: krótkie wejście treści (ds/ruch — wyłączane w trybie lekkim i przy „ogranicz ruch”).
import { type ReactElement, type ReactNode, useEffect } from "react";
import { pauzaPortretowNa } from "./pauzaPrzewijania";
import { Modal, ScrollView, View } from "react-native";
import { Zakladki } from "../komponenty";
import { st } from "../styl";
import { NaglowekArkusza } from "./naglowki";
import { PasekLiczb } from "./ekranyGry";
import type { StatNaglowka } from "./ekrany";
import { KolumnyUkladu } from "./uklad";
import { useUklad } from "./responsywnosc";
import { anim, ograniczRuch } from "./ruch";
import { ODST, RUCH, WEB } from "./tokeny";
import { kolumnyArkusza, szerokoscArkusza } from "./arkuszUklad";
import { ListaWirtualna } from "./listaWirtualna";

import { DostawcaArkusza, useWArkuszu } from "./kontekstArkusza";
export { DostawcaArkusza, useWArkuszu };

/** Długa lista jako przewijany obszar arkusza (FlatList — tylko widoczne wiersze); `children` stają się nagłówkiem listy. */
export interface ListaArkusza { dane: readonly unknown[]; render: (w: never, i: number) => ReactElement | null; klucz: (w: never, i: number) => string }
export interface ZakladkiArkusza<T extends string> { opcje: [T, string][]; wartosc: T; na: (v: T) => void; ikony?: Partial<Record<T, string>> }

export function ArkuszEkranu<T extends string = string>({ widoczny, onZamknij, ikona, nadtytul, tytul, podtytul, prawy, liczby, tytulLiczb, zakladki, kolumny = true, stopka, nakladki, lista, children, wys = "92%", naglowek, podNaglowkiem, wejscie = "slide" }: {
  widoczny: boolean; onZamknij: () => void; ikona?: string; nadtytul?: string; tytul?: string;
  /** własny pasek z ds zamiast NaglowekArkusza (PasekArkusza w barwach klubu/pozycji — profil zawodnika, widok klubu) */ naglowek?: ReactNode;
  /** stały wiersz pod nagłówkiem/zakładkami (filtry, przełącznik miesięcy) — nie przewija się z treścią */ podNaglowkiem?: ReactNode;
  /** wejście arkusza: wjazd od dołu albo przenikanie (raporty po meczu) */ wejscie?: "slide" | "fade"; podtytul?: ReactNode; prawy?: ReactNode;
  /** pasek 2–4 liczb pod nagłówkiem (stan konta, poziom akademii…) */ liczby?: StatNaglowka[]; tytulLiczb?: string;
  /** zakładki widoków arkusza — jeden rząd nad treścią */ zakladki?: ZakladkiArkusza<T>;
  /** tablet/komputer: karty treści w dwóch kolumnach (false — zawsze jedna, np. formularz krok po kroku) */ kolumny?: boolean;
  /** stała stopka pod treścią (np. główna akcja arkusza) */ stopka?: ReactNode;
  /** długa lista (dziennik, archiwum): wirtualna — renderuje tylko wiersze w oknie widoku */ lista?: ListaArkusza;
  /** okna otwierane z arkusza (profil zawodnika, karta wychowanka) — w tym samym oknie, nad arkuszem */ nakladki?: ReactNode;
  children?: ReactNode; wys?: `${number}%`;
}) {
  const u = useUklad();
  const n = kolumny ? kolumnyArkusza(u) : 1;
  const maks = szerokoscArkusza(u, n);
  // wjazd arkusza i pierwszy obraz bez czekania na rendery portretów 3D (dochodzą ~0,45 s później)
  useEffect(() => { if (widoczny) pauzaPortretowNa(450); }, [widoczny]);
  return (
    // „ogranicz ruch” (systemowe): arkusz pojawia się bez wjazdu od dołu
    <Modal visible={widoczny} transparent animationType={ograniczRuch() ? "none" : wejscie} onRequestClose={onZamknij}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, lista || zakladki ? { height: wys } : { maxHeight: wys }, WEB && maks ? ({ maxWidth: maks } as object) : null]}>
          {naglowek}
          <View style={{ paddingHorizontal: ODST.l + 2, paddingTop: naglowek ? 0 : ODST.l + 2 }}>
            {naglowek ? null : <NaglowekArkusza ikona={ikona} nadtytul={nadtytul} tytul={tytul ?? ""} podtytul={podtytul} prawy={prawy} onZamknij={onZamknij} />}
            {liczby?.length ? <PasekLiczb wKarcie tytul={tytulLiczb} styl={{ marginTop: 0 }} statystyki={liczby} /> : null}
            {zakladki ? <Zakladki opcje={zakladki.opcje} wartosc={zakladki.wartosc} na={zakladki.na} ikony={zakladki.ikony} styl={{ marginHorizontal: 0, marginTop: liczby?.length ? ODST.s : 0, marginBottom: ODST.xs }} /> : null}
            {podNaglowkiem}
          </View>
          {lista ? (
            <DostawcaArkusza value>
              <ListaWirtualna dane={lista.dane as unknown[]} render={lista.render as (w: unknown, i: number) => ReactElement | null} klucz={lista.klucz as (w: unknown, i: number) => string}
                styl={{ paddingHorizontal: ODST.l + 2, paddingBottom: ODST.xxl, paddingTop: ODST.xs }} naglowek={<View>{children}</View>} />
            </DostawcaArkusza>
          ) : (
          <ScrollView style={{ flexGrow: 1, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: ODST.l + 2, paddingBottom: ODST.xxl, paddingTop: ODST.xs }} keyboardShouldPersistTaps="handled">
              <DostawcaArkusza value>
                <View key={zakladki ? String(zakladki.wartosc) : "tresc"} style={anim("wejscie", { czas: RUCH.szybki })}>
                  {n > 1 ? <KolumnyUkladu maks={2} wymus={n} odstep={ODST.l} styl={{ marginHorizontal: -ODST.s, paddingHorizontal: 0 }}>{children}</KolumnyUkladu> : children}
                </View>
              </DostawcaArkusza>
            </ScrollView>
          )}
          {stopka ? <View style={{ paddingHorizontal: ODST.l + 2, paddingTop: ODST.s }}>{stopka}</View> : null}
        </View>
      </View>
      {nakladki}
    </Modal>
  );
}
