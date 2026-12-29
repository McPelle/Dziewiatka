// Wspólne klocki interfejsu w stylu menu gier piłkarskich (EA FC / Football Manager):
// karty sekcji z wyraźnym tytułem, plakietki pozycji i ocen w skali kolorów, paski atrybutów,
// kropki formy, siatki kafli ze statystykami, puste stany z ikoną i podpowiedzią.
// Same widoki — żadnej logiki gry. Bez backdropFilter (wydajność iOS Safari).
import { useEffect, useRef, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { MIN_ZAKLADKA, przewiniecieDoAktywnej, trybZakladek } from "./zakladkiUklad";
import { animWejscie, CZCIONKA, K, KOLOR_POZ, plyta3D, st, web } from "./styl";
import { M, akcentA } from "./motyw";
import { Ikona, IkonaLubEmoji, IKONY } from "./Ikona";
import { useWArkuszu } from "./ds/kontekstArkusza";
// Audyt 2026: Sekcja/PustyStan dostają też nazwy ikon („umowa”, „slupki”) — wcześniej IkonaLubEmoji wypisywał je jako goły tekst
const IkonaSekcji = ({ znak, rozmiar, kolor }: { znak: string; rozmiar: number; kolor?: string }) =>
  IKONY[znak] ? <Ikona nazwa={znak} rozmiar={rozmiar} kolor={kolor} /> : <IkonaLubEmoji znak={znak} rozmiar={rozmiar} kolor={kolor} />;

/** Kolor oceny 1–100 w skali „jak w FM”: czerwień → pomarańcz → żółć → zieleń → turkus (elita). */
export function kolorOceny(v: number): string {
  if (v >= 75) return "#2fe0c8";
  if (v >= 62) return "#3fd47f";
  if (v >= 50) return "#a6dc4a";
  if (v >= 40) return "#ffce47";
  if (v >= 28) return "#ff9f43";
  return "#ff6470";
}

/** Pełna nazwa kategorii pozycji. */
export const NAZWA_KAT: Record<string, string> = { BR: "Bramkarz", OBR: "Obrońca", POM: "Pomocnik", NAP: "Napastnik" };

/** Plakietka pozycji (BR/OBR/POM/NAP albo szczegółowa, np. ŚO) w kolorze kategorii KOLOR_POZ. */
export function PlakietkaPoz({ poz, etykieta, maly }: { poz: string; etykieta?: string; maly?: boolean }) {
  const kol = KOLOR_POZ[poz] ?? K.szary;
  return (
    <View style={{ minWidth: maly ? 30 : 36, height: maly ? 20 : 22, paddingHorizontal: 5, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: kol + "26", borderWidth: 1, borderColor: kol + "aa" }}>
      <Text style={{ color: kol, fontSize: maly ? 10.5 : 11.5, fontWeight: "900", letterSpacing: 0.3, fontFamily: CZCIONKA }} numberOfLines={1}>{etykieta ?? poz}</Text>
    </View>
  );
}

/** Ocena OVR w kolorowym kwadracie (prawa kolumna wiersza zawodnika). */
export function OcenaOVR({ v, rozmiar = 38, podpis }: { v: number; rozmiar?: number; podpis?: string }) {
  const kol = kolorOceny(v);
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: rozmiar, height: rozmiar * 0.84, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: kol + "22", borderWidth: 1.5, borderColor: kol, ...web({ boxShadow: `0 0 10px ${kol}33, inset 0 1px 0 rgba(255,255,255,0.12)` }) }}>
        <Text style={{ color: kol, fontSize: rozmiar * 0.45, fontWeight: "900", fontFamily: CZCIONKA }}>{Math.floor(v)}</Text>
      </View>
      {podpis ? <Text style={{ color: K.szary, fontSize: 10.5, marginTop: 2, fontFamily: CZCIONKA }} numberOfLines={1}>{podpis}</Text> : null}
    </View>
  );
}

/** Kolorowa liczba (atrybut) — bez tła, jak w tabelach FM. */
export function LiczbaOceny({ v, rozmiar = 14 }: { v: number; rozmiar?: number }) {
  return <Text style={{ color: kolorOceny(v), fontSize: rozmiar, fontWeight: "900", fontFamily: CZCIONKA, minWidth: rozmiar * 1.7, textAlign: "right" }}>{Math.round(v)}</Text>;
}

/** Pasek atrybutu: etykieta, pasek w kolorze oceny, wartość. */
export function PasekAtrybutu({ etykieta, v, wyrozniony, szerEtykiety = 112 }: { etykieta: string; v: number; wyrozniony?: boolean; szerEtykiety?: number }) {
  const kol = kolorOceny(v);
  return (
    <View style={[st.wiersz, { gap: 8, paddingVertical: 3, minHeight: 24 }]}>
      <Text style={{ width: szerEtykiety, color: wyrozniony ? K.tekst : K.szary, fontSize: 13, fontWeight: wyrozniony ? "800" : "500", fontFamily: CZCIONKA }} numberOfLines={1}>{etykieta}</Text>
      <View style={{ flex: 1, height: 8, backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 4, overflow: "hidden" }}>
        <View style={{ width: `${Math.max(2, Math.min(100, v))}%`, height: 8, borderRadius: 4, backgroundColor: kol, ...web({ backgroundImage: `linear-gradient(90deg, ${kol}99, ${kol})` }) }} />
      </View>
      <LiczbaOceny v={v} />
    </View>
  );
}

/** Kropki formy — ostatnie mecze jako W/R/P (zielona/szara/czerwona). Przyjmuje też „Z” = zwycięstwo. */
export function KropkiFormy({ forma, ile = 5, rozmiar = 22 }: { forma: string[]; ile?: number; rozmiar?: number }) {
  const ost = forma.slice(-ile);
  const puste = Math.max(0, ile - ost.length);
  // jasne tło + ciemna litera (paleta ZnakWyniku z ds/ekrany) — kontrast litery ≥ 4,5 (WCAG AA); biała litera na zielonym miała 1,9
  const kol = (r: string) => (r === "W" || r === "Z" ? "#4fd98a" : r === "P" ? "#ff7a84" : "#a9b7c8");
  const kolLit = (r: string) => (r === "W" || r === "Z" ? "#062012" : r === "P" ? "#2a0508" : "#0b1424");
  const lit = (r: string) => (r === "Z" ? "W" : r);
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {ost.map((r, i) => (
        <View key={i} style={{ width: rozmiar, height: rozmiar, borderRadius: rozmiar / 2, backgroundColor: kol(r), alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: kolLit(r), fontSize: rozmiar * 0.5, fontWeight: "900", fontFamily: CZCIONKA }}>{lit(r)}</Text>
        </View>
      ))}
      {Array.from({ length: puste }).map((_, i) => (
        <View key={"p" + i} style={{ width: rozmiar, height: rozmiar, borderRadius: rozmiar / 2, borderWidth: 1.5, borderColor: K.liniaMocna, borderStyle: "dashed" }} />
      ))}
    </View>
  );
}

/** Karta sekcji z paskiem tytułu (ikona + tytuł + opcjonalny element po prawej). */
export function Sekcja({ tytul, ikona, prawy, children, styl, akcent = M.akcent2, bezOdstepu }: {
  tytul: string; ikona?: string; prawy?: ReactNode; children?: ReactNode; styl?: object; akcent?: string; bezOdstepu?: boolean;
}) {
  const wArkuszu = useWArkuszu(); // P10: w arkuszu ekranu (ds/arkusz) bez własnych marginesów bocznych — krawędzie kart w jednej linii
  return (
    <View style={[st.karta, { padding: 0, overflow: "hidden" }, wArkuszu && { marginHorizontal: 0 }, animWejscie, styl]}>
      <View style={[st.wiersz, { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: K.linia, backgroundColor: "rgba(255,255,255,0.025)", gap: 8 }]}>
        <View style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: akcent }} />
        {ikona ? <IkonaSekcji znak={ikona} rozmiar={17} kolor={akcent} /> : null}
        <Text style={{ flex: 1, color: "#dce8f5", fontSize: 12.5, fontWeight: "900", letterSpacing: 1.4, textTransform: "uppercase", fontFamily: CZCIONKA }} numberOfLines={2}>{tytul}</Text>
        {prawy}
      </View>
      <View style={bezOdstepu ? undefined : { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 }}>{children}</View>
    </View>
  );
}

/** Siatka kafli ze statystykami (2–4 w rzędzie). */
export type Kafel = { etykieta: string; wartosc: string | number; kolor?: string; ikona?: string; pod?: string };
/** Rozmiar liczby w kafelku: adjustsFontSizeToFit nie działa na webie — długie wartości („+19 363 702 zł”) zmniejszamy sami (iPhone 390 px). */
function rozmiarWartosci(t: string, kolumny: number): number {
  // znak cyfry/łącznika w CZCIONCE (900) ≈ 0,66 em; wnętrze kafla na iPhonie 375–390 px: 4 kol. ≈ 57 px, 3 kol. ≈ 82 px
  const baza = kolumny >= 4 ? 16 : 19, miesci = kolumny >= 4 ? 5 : kolumny === 3 ? 6.5 : 11;
  return t.length <= miesci ? baza : Math.max(11, Math.floor((baza * miesci) / t.length * 10) / 10);
}
export function SiatkaKafli({ kafle, kolumny = 3, styl }: { kafle: Kafel[]; kolumny?: number; styl?: object }) {
  const szer = `${100 / kolumny}%` as const;
  return (
    <View style={[{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 }, styl]}>
      {kafle.map((k, i) => (
        <View key={i} style={{ width: szer as unknown as number, padding: 4 }}>
          <View style={{ backgroundColor: "rgba(255,255,255,0.045)", borderRadius: 12, borderWidth: 1, borderColor: K.linia, paddingVertical: 10, paddingHorizontal: 8, alignItems: "center", minHeight: 66, justifyContent: "center", ...plyta3D }}>
            <Text style={{ color: k.kolor ?? K.tekst, fontSize: rozmiarWartosci(`${k.ikona ? k.ikona + " " : ""}${k.wartosc}`, kolumny), fontWeight: "900", fontFamily: CZCIONKA }} numberOfLines={1} adjustsFontSizeToFit>{k.ikona ? `${k.ikona} ` : ""}{k.wartosc}</Text>
            <Text style={{ color: K.szary, fontSize: kolumny >= 4 ? 9.5 : 10.5, fontWeight: "800", letterSpacing: kolumny >= 4 ? 0.2 : 0.8, textTransform: "uppercase", marginTop: 3, textAlign: "center", fontFamily: CZCIONKA }} numberOfLines={2}>{k.etykieta}</Text>
            {k.pod ? <Text style={{ color: K.szary, fontSize: 11, marginTop: 1, fontFamily: CZCIONKA, textAlign: "center" }} numberOfLines={2} /* Z8: 320 px — druga linia zamiast „…” */>{k.pod}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Pusty stan: ikona w kółku, tytuł i podpowiedź, co zrobić. */
export function PustyStan({ ikona, tytul, podpowiedz, maly }: { ikona: string; tytul: string; podpowiedz?: string; maly?: boolean }) {
  return (
    <View style={{ alignItems: "center", paddingVertical: maly ? 10 : 18, paddingHorizontal: 12, ...animWejscie }}>
      <View style={{ width: maly ? 40 : 52, height: maly ? 40 : 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: K.liniaMocna, marginBottom: 8 }}>
        <IkonaSekcji znak={ikona} rozmiar={maly ? 20 : 26} kolor="#b9c8da" />
      </View>
      <Text style={{ color: K.tekst, fontSize: 14, fontWeight: "800", textAlign: "center", fontFamily: CZCIONKA }}>{tytul}</Text>
      {podpowiedz ? <Text style={{ color: K.szary, fontSize: 12.5, textAlign: "center", marginTop: 3, lineHeight: 17, fontFamily: CZCIONKA }}>{podpowiedz}</Text> : null}
    </View>
  );
}

/** Wiersz listy jako karta: lewy element (portret/herb), tytuł, metadane w jednej linii, wartość po prawej. */
export function WierszKarta({ lewy, tytul, meta, prawy, onPress, wyrozniony, przyciemniony, linie = 1 }: {
  lewy?: ReactNode; tytul: ReactNode; meta?: ReactNode; prawy?: ReactNode; onPress?: () => void; wyrozniony?: boolean; przyciemniony?: boolean; linie?: number;
}) {
  const tresc = (
    <>
      {lewy ? <View style={{ marginRight: 10 }}>{lewy}</View> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: K.tekst, fontSize: 15, fontWeight: "800", fontFamily: CZCIONKA }} numberOfLines={2}>{tytul}</Text>
        {meta ? <Text style={{ color: K.szary, fontSize: 12.5, marginTop: 2, fontFamily: CZCIONKA }} numberOfLines={linie}>{meta}</Text> : null}
      </View>
      {prawy ? <View style={{ marginLeft: 8, alignItems: "flex-end" }}>{prawy}</View> : null}
    </>
  );
  const styl = {
    flexDirection: "row" as const, alignItems: "center" as const, minHeight: 56, paddingVertical: 8, paddingHorizontal: 10, marginTop: 6, borderRadius: 12,
    backgroundColor: wyrozniony ? akcentA(0.10) : "rgba(255,255,255,0.035)", borderWidth: 1, borderColor: wyrozniony ? akcentA(0.45) : K.linia,
    opacity: przyciemniony ? 0.55 : 1,
  };
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => [styl, pressed && { backgroundColor: "rgba(255,255,255,0.08)" }]}>{tresc}</Pressable> : <View style={styl}>{tresc}</View>;
}

/** Segmentowy przełącznik zakładek wewnątrz ekranu (np. Kadra / Taktyka / Ustawienia). Gdy pełne nazwy się nie mieszczą
 *  (zakladkiUklad.trybZakladek — np. 11 zakładek kariery zawodnika na telefonie), pasek przewija się poziomo: pełne nazwy
 *  (z ikoną, jeśli podana), aktywna zakładka przewija się na środek. Jeden komponent dla kariery menedżera i zawodnika. */
export function Zakladki<T extends string>({ opcje, wartosc, na, styl, ikony }: { opcje: [T, string][]; wartosc: T; na: (v: T) => void; styl?: object; ikony?: Partial<Record<T, string>> }) {
  const { width } = useWindowDimensions();
  const ramka = { marginHorizontal: 12, marginTop: 12, padding: 4, borderRadius: 14, backgroundColor: "rgba(7,12,20,0.75)", borderWidth: 1, borderColor: K.linia };
  // szerokość wnętrza paska: ekran − marginesy (12 × 2) − padding (4 × 2) − ramka; z bocznym menu ekran jest szerszy — zwykle „rowne”
  const tryb = trybZakladek(opcje.map(([, et]) => et), width - 24 - 10);
  const pasek = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null);
  const poz = useRef<Record<string, { x: number; w: number }>>({});
  const widok = useRef(0), calosc = useRef(0), pierwszy = useRef(true);
  const przewin = (anim: boolean) => { const p = poz.current[wartosc]; if (!p || !widok.current) return; pasek.current?.scrollTo({ x: przewiniecieDoAktywnej(p.x, p.w, widok.current, calosc.current), animated: anim }); };
  useEffect(() => { if (tryb === "przewijane") przewin(!pierwszy.current); }, [wartosc, tryb]); // eslint-disable-line react-hooks/exhaustive-deps
  if (tryb === "przewijane") return (
    <View style={[ramka, { paddingHorizontal: 0 }, styl]}>
      <ScrollView ref={pasek as never} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 4, gap: 2 }} accessibilityRole="tablist"
        onLayout={(e) => { widok.current = e.nativeEvent.layout.width; przewin(false); }} onContentSizeChange={(w) => { calosc.current = w; przewin(false); }}>
        {opcje.map(([v, et]) => {
          const akt = v === wartosc, ik = ikony?.[v];
          return (
            <Pressable key={v} onPress={() => na(v)} accessibilityRole="tab" accessibilityState={{ selected: akt }} accessibilityLabel={et}
              onLayout={(e) => { poz.current[v] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width }; if (akt && pierwszy.current) { pierwszy.current = false; przewin(false); } }}
              style={[{ minHeight: 40, minWidth: MIN_ZAKLADKA, borderRadius: 10, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 5, paddingHorizontal: 14 }, akt && st.chipAktywny]}>
              {ik ? <Text style={{ fontSize: 14 }}>{ik}</Text> : null}
              <Text style={{ color: akt ? M.naAkcencie : K.szary, fontSize: 13.5, fontWeight: "900", fontFamily: CZCIONKA }}>{et}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
  return (
    <View style={[{ flexDirection: "row" }, ramka, styl]}>
      {opcje.map(([v, et]) => {
        const akt = v === wartosc, gesto = opcje.length > 5;
        return (
          <Pressable key={v} onPress={() => na(v)} accessibilityRole="tab" accessibilityState={{ selected: akt }}
            // 6+ zakładek, które się mieszczą: szerokość wg długości etykiety i mniejsza czcionka
            style={[{ flex: gesto ? undefined : 1, flexGrow: gesto ? et.length + 2 : 1, flexBasis: 0, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: gesto ? 2 : 4 }, akt && st.chipAktywny]}>
            <Text style={{ color: akt ? M.naAkcencie : K.szary, fontSize: gesto ? 12.5 : 14, fontWeight: "900", fontFamily: CZCIONKA }} numberOfLines={1}>{et}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Wiersz klucz–wartość (etykieta szara po lewej, wartość pogrubiona po prawej, bez zawijania wartości). */
export function WierszDanych({ etyk, wart, kolor, pierwszy }: { etyk: string; wart: ReactNode; kolor?: string; pierwszy?: boolean }) {
  return (
    <View style={[st.wiersz, { justifyContent: "space-between", minHeight: 34, paddingVertical: 6, borderTopWidth: pierwszy ? 0 : 1, borderTopColor: K.linia, gap: 10 }]}>
      <Text style={{ color: K.szary, fontSize: 13.5, flexShrink: 1, fontFamily: CZCIONKA }}>{etyk}</Text>
      <Text style={{ color: kolor ?? K.tekst, fontSize: 14, fontWeight: "800", textAlign: "right", flexShrink: 0, maxWidth: "62%", fontFamily: CZCIONKA }}>{wart}</Text>
    </View>
  );
}
