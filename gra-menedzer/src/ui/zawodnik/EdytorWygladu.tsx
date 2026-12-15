// Edytor wyglądu zawodnika (2.0.0) — krok „Wygląd” kreatora: podgląd na żywo (portret 3D w wieku 18/25/32/38/44/50,
// zbliżenie twarzy, sylwetka 3D w stroju klubu z obrotem), gotowe ustawienia (losuj, losuj twarz, losuj ciało, podobny do rodzica),
// zakładki Głowa / Twarz / Włosy / Ciało / Detale / Sprzęt i opis wpływu budowy na grę. Wartości: wygladSchemat.ts → engine/wygladOsoby.
import { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import type { Klub, PozycjaSzczegolowa, Zawodnik } from "../../engine/types";
import { kluczWygladu, ustawWygladOsoby, wplywWygladu } from "../../engine/wygladOsoby";
import { czynnikiFizyczne } from "../../engine/budowa";
import { Twarz } from "../Twarz";
import { Stroj360 } from "../stroj360/Stroj360";
import { kity } from "../strojeDane";
import { Zakladki } from "../komponenty";
import { CZCIONKA, K, st } from "../styl";
import { KOL, ODST, PROM } from "../ds/tokeny";
import { KartaWplywu, PanelPodgladu, PasekGotowych, SekcjePol, Suwak, stlSekcji, useHistoria } from "../kreator/Ramka"; // wspólna rama kreatorów (zawodnik i klub)
import { POLA_WYGLADU, ZAKLADKI_WYGLADU, gotoweUstawienie, tylkoZmiany, wartoscTekst, type GotoweUstawienie, type PoleWygladu, type ZakladkaWygladu } from "./wygladSchemat";

export const WIEKI_PODGLADU = [18, 25, 32, 38, 44, 50];

export interface PropsEdytora {
  dna: number; imie: string; nazwisko: string; pozS: PozycjaSzczegolowa; wiekStart: number;
  wzrost: number; setWzrost: (w: number) => void; wzrostMin: number; wzrostMax: number;
  klub: Klub | null; jersey: string; dodatek?: string;
  v: Record<string, number>; setV: (v: Record<string, number>) => void; baza: Record<string, number>;
  /** zakładka startowa (testy/zrzuty) */ zakladka?: ZakladkaWygladu;
}

export function EdytorWygladu(p: PropsEdytora) {
  const [zak, setZak] = useState<ZakladkaWygladu>(p.zakladka ?? "glowa");
  const [wiekP, setWiekP] = useState(18);
  const [widok, setWidok] = useState<"twarz" | "zblizenie" | "sylwetka">("twarz");
  const [ziarno, setZiarno] = useState(1);
  const [wer, setWer] = useState(0);
  const czas = useRef<ReturnType<typeof setTimeout> | null>(null);
  const v = p.v;
  // podgląd na żywo: rejestr wyglądu (wspólny moduł) po krótkiej przerwie w przesuwaniu suwaka
  useEffect(() => {
    if (czas.current) clearTimeout(czas.current);
    czas.current = setTimeout(() => { ustawWygladOsoby(p.dna, tylkoZmiany(v, p.baza)); setWer((x) => x + 1); }, 220);
    return () => { if (czas.current) clearTimeout(czas.current); };
  }, [v, p.dna, p.baza]);
  const hist = useHistoria(v, p.setV);
  const ustaw = (id: string, x: number) => hist.ustaw({ ...v, [id]: x });
  const preset = (r: GotoweUstawienie) => { const n = ziarno + 1; setZiarno(n); hist.ustaw(gotoweUstawienie(r, p.dna, v, n, p.wzrost)); };
  const bramkarz = p.pozS === "BR";
  const wplyw = useMemo(() => wplywWygladu(tylkoZmiany(v, p.baza), bramkarz), [v, p.baza, bramkarz]);
  const waga = v.waga ?? 75, bmi = waga / (p.wzrost / 100) ** 2;
  const cz = czynnikiFizyczne({ wzrost: p.wzrost, waga, bmi }, bramkarz);
  const kw = kluczWygladu(p.dna) + "|" + wer;
  const rola = wiekP < 19 ? "junior" : "zawodnik";
  const zawodnik3d = useMemo(() => ({
    id: `kz-podglad-${p.dna}`, imie: p.imie || "Jan", nazwisko: p.nazwisko || "Nowak", dna: p.dna, wiek: wiekP, wzrost: p.wzrost, waga, wagaMeczowa: waga,
    poz: bramkarz ? "BR" : "POM", pozS: p.pozS, numer: 9, umiej: 30, potencjal: 50, atrybuty: {}, kariera: [], kontuzja: 0, forma: 0, kondycja: 100, morale: 70, klubId: p.klub?.id ?? null, wyglad: tylkoZmiany(v, p.baza),
  }) as unknown as Zawodnik, [p.dna, p.imie, p.nazwisko, wiekP, p.wzrost, waga, bramkarz, p.pozS, p.klub, kw]); // eslint-disable-line react-hooks/exhaustive-deps
  const komplety = useMemo(() => {
    if (!p.klub) return [{ etykieta: "Strój", kit: { baza: p.jersey, dodatek: p.dodatek ?? "#ffffff", wzor: "jednolity" } }];
    const k = kity(p.klub); const kit = (bramkarz ? k.bramkarz[0] : k.pole[0]) ?? { baza: p.jersey, dodatek: "#fff", wzor: "jednolity" };
    return [{ etykieta: bramkarz ? "Bramkarski" : "Domowy", kit, bramkarz }];
  }, [p.klub, bramkarz, p.jersey, p.dodatek]);

  return (
    <View>
      {/* ——— podgląd (wspólny panel kreatorów: widoki + oś czasu) ——— */}
      <PanelPodgladu widoki={[["twarz", "Portret"], ["zblizenie", "Twarz z bliska"], ["sylwetka", "Sylwetka 3D"]]} widok={widok} setWidok={setWidok}
        os={WIEKI_PODGLADU} osEt={(w) => `${w} l.`} osA11y={(w) => `Wiek ${w} lat`} punkt={wiekP} setPunkt={setWiekP}
        opis="Starzenie liczy ten sam generator co u wszystkich postaci — siwienie, zakola i zmarszczki według genów z zakładki Włosy i Twarz.">
        {widok === "sylwetka" ? (
          <View style={{ width: "100%", alignItems: "center" }}>
            <Stroj360 key={`${kw}|${wiekP}`} komplety={komplety} zawodnik={zawodnik3d} numer={9} nazwisko={(p.nazwisko || "NOWAK").toUpperCase()} szer={300} wys={360} tryb="postac" />
            <Text style={[st.maly, { marginTop: 4, textAlign: "center" }]}>Przeciągnij, by obrócić · szczypanie / kółko — przybliżenie · strój: {p.klub?.nazwa ?? "klub"}</Text>
          </View>
        ) : (
          <Twarz key={`${kw}|${wiekP}|${widok}`} seed={`kz${p.dna}`} dna={p.dna} rola={rola} wiek={wiekP} rozmiar={widok === "zblizenie" ? 230 : 150} jersey={p.jersey} dodatek={p.dodatek} bezRamki={widok === "zblizenie"} />
        )}
      </PanelPodgladu>
      {/* ——— gotowe ustawienia ——— */}
      <PasekGotowych przyciski={[["losuj", "🎲 Losuj"], ["twarz", "🙂 Losuj twarz"], ["cialo", "💪 Losuj ciało"], ["rodzic", "👨‍👦 Podobny do rodzica"]] as const} na={preset}
        cofnij={hist.cofnij} mozeCofnac={hist.moze} reset={() => hist.ustaw({ ...p.baza })} resetEt="↺ Z DNA" resetA11y="Przywróć wygląd z DNA" />
      {/* ——— zakładki ——— */}
      <Zakladki opcje={ZAKLADKI_WYGLADU} wartosc={zak} na={setZak} />
      {zak === "cialo" ? (
        <View style={[st.karta, { marginTop: ODST.s }]}>
          <Text style={stlS.sek}>Wzrost</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Suwak p={{ id: "wzrost", zak: "cialo", sek: "", et: "Wzrost", min: p.wzrostMin, max: p.wzrostMax, krok: 1 }} v={p.wzrost} na={(x) => p.setWzrost(Math.round(x))} />
          </View>
          <Text style={[st.maly, { textAlign: "right" }]}>{p.wzrost} cm · BMI {bmi.toFixed(1).replace(".", ",")}</Text>
        </View>
      ) : null}
      <SekcjePol pola={POLA_WYGLADU} zak={zak} v={v} baza={p.baza} ustaw={ustaw} tekst={(pole, x) => wartoscTekst(pole as PoleWygladu, x)} />
      {zak === "cialo" ? (
        <KartaWplywu tytul="Wpływ budowy na grę (łagodny)" linie={wplyw.opisy}
          glowny={`Gra głową ${cz.powietrze >= 0.3 ? "lepsza" : cz.powietrze <= -0.3 ? "słabsza" : "przeciętna"} · starcia ${cz.starcia >= 0.3 ? "mocniejsze" : cz.starcia <= -0.3 ? "słabsze" : "przeciętne"} · zwrotność ${cz.zwrotnosc >= 0.3 ? "większa" : cz.zwrotnosc <= -0.3 ? "mniejsza" : "przeciętna"}${cz.wytrzymalosc <= -0.3 ? " · szybciej się męczysz" : ""}${bramkarz ? ` · zasięg ${cz.zasieg >= 0.3 ? "duży" : cz.zasieg <= -0.3 ? "mały" : "przeciętny"}` : ""}.`}
          stopka="Wzrost i waga działają w meczu przez ten sam silnik co u każdego piłkarza; proporcje dają najwyżej ±2 punkty atrybutów na starcie." />
      ) : null}
    </View>
  );
}
const stlS = { sek: stlSekcji };
export { PROM };
