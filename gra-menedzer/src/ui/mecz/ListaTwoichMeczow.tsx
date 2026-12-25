// „Twoje mecze” — JEDNA lista meczów dla kariery menedżera (zakładka Mecze: Terminarz.tsx) i kariery zawodnika (zakładka
// Mecze: KarieraZawodnika.tsx), łatka 2.1.9. Wiersz: numer kolejki, data, temperatura, plakietka D/W, herb i nazwa rywala,
// „u siebie / na wyjeździe”, wynik w kolorowej plakietce (ZnakWyniku); grupy miesięcy (TytulSekcji). Kariera zawodnika dokłada
// w wierszu swoją notę i minuty (`dodatek`) — reszta wiersza jest ta sama.
import React, { type ReactNode } from "react";
import { nazwaWyswietlana } from "../../data/aliasyNazwKlubow";
import { Pressable, Text, View, type LayoutChangeEvent } from "react-native";
import type { Klub, StanGry } from "../../engine/types";
import { dataMeczuKolejki, dateKolejki, kalendarzSzczebla } from "../../engine/kalendarz";
const MIES = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
/** „26 lip” — krótka data wiersza terminarza. */
export const krotkaData = (d: Date) => `${d.getDate()} ${MIES[d.getMonth()]}`;
import { oknoFifa } from "../../engine/realia5";
import { pogodaKolejki, type PogodaKolejki } from "../../engine/pogoda/index";
import { Herb } from "../Herb";
import { K, st } from "../styl";
import { M, akcentA } from "../motyw";
import { TytulSekcji, ZnakWyniku, rodzajWyniku, type RodzajWyniku } from "../ds/ekrany";
import { useUklad } from "../ds/responsywnosc"; // Z8

export const MIESIAC = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
/** Kolor temperatury w terminarzu: mróz — niebieski, chłód — błękit, upał — pomarańcz. */
export const kolorTemp = (t: number) => (t <= 0 ? "#7fb6ff" : t <= 8 ? "#a9c9e8" : t >= 28 ? "#ff9a4d" : t >= 22 ? "#f1c27a" : K.szary);

/** Jeden wiersz listy (albo pauza w kolejce). */
export interface PozycjaMeczu {
  klucz: string;
  /** numer kolejki (indeks od 0) — do przewinięcia do bieżącej */
  r: number;
  nr: string;
  data?: string;
  miesiac?: number;
  temp?: PogodaKolejki | null;
  okno?: string | null;
  pauza?: boolean;
  dom?: Klub; gosc?: Klub;
  /** czy mój klub gra u siebie */
  uSiebie?: boolean;
  wynik: string;
  rodzaj: RodzajWyniku | null;
  rozegrany: boolean;
  biezacy: boolean;
  /** dopisek w wierszu przed wynikiem (kariera zawodnika: nota i minuty) */
  dodatek?: ReactNode;
  onPress?: () => void;
}

/** Mecze mojego klubu z terminarza rozgrywek (liga seniorów albo liga juniorów — ten sam kształt terminarza). */
export function pozycjeTerminarza(s: StanGry, o: { terminarz: [string, string][][]; wyniki: ({ dom: string; gosc: string; gd: number; gg: number; anulowany?: boolean; walkower?: boolean } | undefined)[][] | unknown[];
  nazwaLigi: string; biezaca: number; ileSeniorow?: number; fifa?: boolean; pogoda?: boolean }): PozycjaMeczu[] {
  const poz = s.kluby[s.mojKlub]?.poziom ?? 1; const kal = kalendarzSzczebla(o.nazwaLigi, poz);
  const ile = o.ileSeniorow ?? o.terminarz.length;
  const wyniki = o.wyniki as ({ dom: string; gosc: string; gd: number; gg: number; anulowany?: boolean; walkower?: boolean } | undefined)[][];
  return o.terminarz.map((pary, r) => {
    const para = pary.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
    const wDacie = r < ile;
    // 2.1.12: data dnia, w którym mecz się rozgrywa (sobota albo niedziela — kalendarz.ts: dataMeczuKolejki), nie zawsze sobota
    const dM = wDacie ? (para ? dataMeczuKolejki(s, ile, r, kal) : dateKolejki(s.sezon, ile, r, kal)) : undefined;
    const base = { klucz: `k${r}`, r, nr: `${r + 1}.`, data: dM ? krotkaData(dM) : undefined, miesiac: dM?.getMonth(),
      okno: o.fifa && poz <= 2 ? oknoFifa(r, ile) : null, biezacy: r === o.biezaca };
    if (!para) return { ...base, pauza: true, wynik: "", rodzaj: null, rozegrany: false };
    const w = wyniki[r]?.find((x) => x && (x.dom === s.mojKlub || x.gosc === s.mojKlub));
    const uSiebie = para[0] === s.mojKlub;
    const moje = w ? (uSiebie ? w.gd : w.gg) : 0, ich = w ? (uSiebie ? w.gg : w.gd) : 0;
    let temp: PogodaKolejki | null = null;
    if (o.pogoda !== false && wDacie) { try { temp = pogodaKolejki({ ...s } as StanGry, r); } catch { temp = null; } }
    return { ...base, temp, dom: s.kluby[para[0]], gosc: s.kluby[para[1]], uSiebie,
      wynik: w ? (w.anulowany ? "anul." : `${w.gd}:${w.gg}${w.walkower ? " vo" : ""}`) : r === o.biezaca ? "TERAZ" : "–",
      rodzaj: w && !w.anulowany ? rodzajWyniku(moje, ich) : null, rozegrany: !!w };
  });
}

/** Wiersz meczu — ten sam w obu karierach. */
export function WierszTwojegoMeczu({ p, onLayout }: { p: PozycjaMeczu; onLayout?: (e: LayoutChangeEvent) => void }) {
  const szerEkranu = useUklad().szer; // Z8
  if (p.pauza || !p.dom || !p.gosc) return <Text style={[st.maly, { paddingVertical: 6 }]} onLayout={onLayout}>{p.nr} kolejka — pauza</Text>;
  const rywal = p.uSiebie ? p.gosc : p.dom;
  const waski = szerEkranu < 375; // Z8: 320 px — długa nazwa mniejszym krojem (słowo „Termalica” mieści się w kolumnie)
  return (
    <Pressable onPress={p.onPress} disabled={!p.onPress} onLayout={onLayout} accessibilityRole={p.onPress ? "button" : undefined}
      style={({ pressed }) => [st.wiersz, { paddingVertical: 7, minHeight: 48, borderTopWidth: 1, borderTopColor: K.linia, opacity: p.biezacy ? 1 : p.rozegrany ? 0.95 : 0.7 }, p.biezacy && { backgroundColor: akcentA(0.08), borderRadius: 10, paddingHorizontal: 4 }, pressed && { opacity: 0.6 }]}>
      <View style={{ width: 52 }}>
        <Text style={{ color: p.biezacy ? M.akcent : K.szary, fontWeight: "800", fontSize: 12 }}>{p.nr}</Text>
        {p.data ? <Text style={{ color: K.szary, fontSize: 10.5 }} numberOfLines={1}>{p.data}</Text> : null}
        {p.temp ? <Text style={{ color: kolorTemp(p.temp.temp), fontSize: 10, fontWeight: "700" }} numberOfLines={1}>{p.temp.typ === "norma" ? `śr. ${p.temp.temp}°C` : `${p.temp.temp}°C`}{p.temp.zagrozony ? " !" : ""}</Text> : null}
      </View>
      {/* widok „mój klub” jak w FM: plakietka u siebie / na wyjeździe, herb i nazwa rywala, wynik po prawej */}
      <View style={{ width: 24, height: 24, borderRadius: 6, marginRight: 8, alignItems: "center", justifyContent: "center", backgroundColor: p.uSiebie ? "rgba(63,212,127,0.16)" : "rgba(90,169,255,0.16)", borderWidth: 1, borderColor: p.uSiebie ? "rgba(63,212,127,0.6)" : "rgba(90,169,255,0.6)" }}>
        <Text style={{ color: p.uSiebie ? K.zielony : K.niebieski, fontSize: 11, fontWeight: "900" }}>{p.uSiebie ? "D" : "W"}</Text>
      </View>
      <Herb klub={rywal} rozmiar={26} />
      <View style={{ flex: 1, minWidth: 0, marginLeft: 8 }}>
        <Text numberOfLines={3} /* Z8: trzywyrazowe nazwy (Bruk-Bet Termalica Nieciecza) bez „…” */ style={[st.tekst, { fontSize: waski && (nazwaWyswietlana(rywal.nazwa) ?? "").length > 15 ? 12.5 : 14, /* 320 px: „Puszcza Niepołomice”, „Bruk-Bet Termalica Nieciecza” */ fontWeight: "700", lineHeight: 17 }]}>{nazwaWyswietlana(rywal.nazwa)}</Text>
        <Text numberOfLines={2} style={{ color: K.szary, fontSize: 11 }}>{p.uSiebie ? "u siebie" : "na wyjeździe"}</Text>
      </View>
      {p.dodatek ? <View style={{ marginLeft: 6, alignItems: "flex-end" }}>{p.dodatek}</View> : null}
      <View style={{ marginLeft: 6 }}>
        <ZnakWyniku tekst={p.wynik} rodzaj={p.rodzaj} nastepny={!p.rozegrany && p.biezacy} />
      </View>
    </Pressable>
  );
}

/** Karta „Twoje mecze”: wiersze pogrupowane miesiącami, okna FIFA, podpis pod listą. */
export function ListaTwoichMeczow({ pozycje, tytul = "Twoje mecze", podpis, naKarte, naBiezacy, puste }: {
  pozycje: PozycjaMeczu[]; tytul?: string; podpis?: string; naKarte?: (y: number) => void; naBiezacy?: (y: number) => void; puste?: string;
}) {
  let ostMiesiac = -1;
  return (
    <View style={st.karta} onLayout={naKarte ? (e) => naKarte(e.nativeEvent.layout.y) : undefined}>
      <Text style={st.naglowek}>{tytul}</Text>
      {!pozycje.length && puste ? <Text style={[st.maly, { paddingVertical: 6 }]}>{puste}</Text> : null}
      {pozycje.map((p) => {
        const nowyMies = !p.pauza && p.miesiac != null && p.miesiac !== ostMiesiac; if (!p.pauza && p.miesiac != null) ostMiesiac = p.miesiac;
        return (
          <React.Fragment key={p.klucz}>
            {nowyMies ? <TytulSekcji wKarcie tytul={MIESIAC[p.miesiac!]} /> : null}
            {p.okno ? <Text style={[st.maly, { paddingVertical: 4, color: M.akcent, textAlign: "center" }]}>🌍 Okno FIFA ({p.okno}) — przerwa reprezentacyjna</Text> : null}
            <WierszTwojegoMeczu p={p} onLayout={p.biezacy && naBiezacy ? (e) => naBiezacy(e.nativeEvent.layout.y) : undefined} />
          </React.Fragment>
        );
      })}
      {podpis ? <Text style={[st.maly, { marginTop: 8, textAlign: "center" }]}>{podpis}</Text> : null}
    </View>
  );
}
