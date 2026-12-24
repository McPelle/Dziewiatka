// Warstwa grafik zdarzeń na obrazie meczu (spec. 3.2–3.5, różnice 3, 4, 7): kolejka dolnych belek (gol i strzelec — PO powtórce,
// kartka, zmiana), stan VAR pod belką wyniku, tablica sędziego technicznego (zmiana: czerwony/zielony numer; doliczony „+N”) i
// stinger wyjścia z powtórki (wejście rysuje PrzerywnikPowtorki). Kółka serii karnych — w belce wyniku (BelkaRozgrywek).
// Każda grafika pokazywana RAZ (klucze z engine/realizmMeczu/oprawaTV.zdarzeniaTV); zdarzenia sprzed
// zamontowania warstwy (powrót do meczu) nie wracają. Logika poza MeczNaZywo — tam tylko jedna linia.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Text, View, type LayoutChangeEvent } from "react-native";
import { profilOprawyTV, zdarzeniaTV, type GrafikaZdarzenia } from "../../../engine/realizmMeczu/oprawaTV";
import { rgba, type OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { DolnaBelkaTV, StingerTV, TablicaSedziegoTV, VarTV } from "./ElementyTV";
import { tekstTV } from "./wspolne";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry } from "../../../engine/types";
import { czyKadry } from "../../transmisja/kadry/dane";
import { NakladkaKadr } from "../../transmisja/kadry/KadryTV";
import { useTrwaPrzedmecz } from "../../mecz3d/przedmecz/flaga"; // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)

type Wpis = { g: GrafikaZdarzenia; etap: "tablica" | "belka" };

export function WarstwaOprawyTV({ s, m, o, powt, ukryjWynik, wersja }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; powt: boolean; ukryjWynik?: boolean; wersja?: number }) {
  const cisza = useTrwaPrzedmecz(); // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)
  if (cisza && czyKadry(o)) return null;
  if (czyKadry(o)) return <NakladkaKadr s={s} m={m} o={o} powt={powt} ukryjWynik={ukryjWynik} />; // mecze kadr: skórka turnieju (ui/transmisja/kadry); o stałe w meczu
  const p = useMemo(() => profilOprawyTV(o, s.sezon), [o]);
  const [rozm, setRozm] = useState({ w: 390, h: 244 }); const szer = rozm.w;
  // stinger wyjścia z powtórki: zbocze powt true → false (TV; stream i telefon — cięcie)
  const bylaPowt = useRef(powt); const [stinger, setStinger] = useState(0);
  useEffect(() => { if (bylaPowt.current && !powt && p.przejscie !== "ciecie" && p.planszaSkladu !== "brak") setStinger((x) => x + 1); bylaPowt.current = powt; }, [powt]);
  const widziane = useRef<Set<string> | null>(null);
  const kolejka = useRef<Wpis[]>([]);
  const [biezacy, setBiezacy] = useState<Wpis | null>(null);
  const [, odswiez] = useState(0);
  const wszystkie = useMemo(() => { try { return zdarzeniaTV(s, m, o, p); } catch { return []; } }, [wersja, m.min, m.gole.length, m.kartki.length, m.zmianyLog.length, m.komentarz.length]);
  if (!widziane.current) widziane.current = new Set(wszystkie.map((g) => g.klucz)); // stan przy wejściu — bez zaległych grafik
  for (const g of wszystkie) {
    if (widziane.current.has(g.klucz)) continue;
    widziane.current.add(g.klucz);
    const tablica = p.tablicaSedziego === "elektroniczna" && (g.typ === "zmiana" || g.typ === "doliczony");
    if (g.typ === "doliczony" && !tablica && p.doliczony !== "tekst") continue; // TV: „+N” przy zegarze rysuje belka wyniku
    kolejka.current.push({ g, etap: tablica ? "tablica" : "belka" });
  }
  // gol czeka na koniec powtórki i odsłonięcie wyniku w 3D (spec. 3.2: belka strzelca po powtórce, nie „GOOOL!”)
  const czeka = (w: Wpis) => w.g.typ === "gol" && (powt || !!ukryjWynik);
  useEffect(() => { if (!biezacy && kolejka.current.length && !czeka(kolejka.current[0])) setBiezacy(kolejka.current.shift()!); });
  const nastepny = () => {
    setBiezacy((b) => {
      if (b && b.etap === "tablica" && b.g.typ === "zmiana" && p.zmiana !== "brak") return { g: b.g, etap: "belka" };
      return null;
    });
    odswiez((x) => x + 1);
  };
  const naUklad = (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (Math.abs(w - rozm.w) > 2 || Math.abs(h - rozm.h) > 2) setRozm({ w, h }); };

  let tresc: ReactNode = null;
  const b = biezacy;
  if (b && !powt) {
    const g = b.g;
    if (b.etap === "tablica") {
      const wiersze = g.typ === "zmiana" ? [{ tekst: String(g.schodzi.nr ?? "–").padStart(2, " "), kolor: "#ff2a2a" }, { tekst: String(g.wchodzi.nr ?? "–").padStart(2, " "), kolor: "#2bff6a" }]
        : g.typ === "doliczony" ? [{ tekst: `+${g.minuty}`, kolor: "#ffffff" }] : [];
      tresc = <TablicaSedziegoTV key={g.klucz + ":t"} o={o} wiersze={wiersze} onKoniec={nastepny} />;
    } else if (g.typ === "var") tresc = <VarTV key={g.klucz} o={o} p={p} g={g} onKoniec={nastepny} />;
    else if (g.typ === "doliczony") tresc = <PasekDoliczonego key={g.klucz} o={o} p={p} min={g.minuty} onKoniec={nastepny} />;
    else tresc = <DolnaBelkaTV key={g.klucz} s={s} o={o} p={p} g={g} szer={szer} onKoniec={nastepny} />;
  }
  if (cisza) return null;
  return (
    <View pointerEvents="none" onLayout={naUklad} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
      {tresc}
      {stinger > 0 && !powt && <StingerTV key={`st${stinger}`} o={o} p={p} W={rozm.w} H={rozm.h} onKoniec={() => setStinger(0)} />}
    </View>);
}

/** Stream: doliczony czas jako krótki komunikat (bez tablicy na obrazie). */
function PasekDoliczonego({ o, p, min, onKoniec }: { o: OprawaRozgrywek; p: ReturnType<typeof profilOprawyTV>; min: number; onKoniec: () => void }) {
  useEffect(() => { const t = setTimeout(onKoniec, 3500); return () => clearTimeout(t); }, []);
  return (
    <View style={{ position: "absolute", left: 8, bottom: 26, flexDirection: "row", alignItems: "center", backgroundColor: rgba("#000000", 0.72), borderLeftWidth: 4, borderLeftColor: o.paleta.akcent, paddingHorizontal: 8, paddingVertical: 4 }}>
      <Text style={tekstTV(p, { color: "#fff", fontSize: 12 })}>DOLICZONY CZAS: +{min}</Text>
    </View>);
}

/** Czy oprawa TV meczu rysuje własne belki zdarzeń (gol/kartka/zmiana) — wtedy MeczNaZywo chowa stare napisy („GOOOL!”, pasek kartki). */
export function oprawaTVAktywna(o: OprawaRozgrywek | undefined, sezon?: number): boolean {
  if (!o) return false; if (czyKadry(o)) return true; // kadry: zdarzenia rysuje NakladkaKadr
  const p = profilOprawyTV(o, sezon);
  return p.gol !== "brak" || p.kartka !== "brak" || p.zmiana !== "brak";
}
