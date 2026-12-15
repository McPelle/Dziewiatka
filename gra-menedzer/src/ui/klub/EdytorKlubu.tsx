// Edytor klubu (2.0.0) — LUSTRO ui/zawodnik/EdytorWygladu.tsx: krok „Wygląd” kreatora klubu. Ten sam układ i te same klocki
// (ui/kreator/Ramka): podgląd na żywo (herb · strój na zawodniku 3D · stadion 3D) z osią czasu (dziś, +5 … +50 lat — odpowiednik
// wieku 18–50), gotowe ustawienia (losuj, losuj herb, losuj barwy, w stylu regionu, cofnij, z DNA), zakładki Herb / Barwy /
// Stroje / Stadion / Tożsamość / Zarząd i karta łagodnego wpływu na grę. Wartości: engine/tworzenieKlubu (schemat, DNA, projekt).
import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { StanGry, Zawodnik, Klub } from "../../engine/types";
import { LATA_PODGLADU, ZAKLADKI_KLUBU, etapKlubu, gotoweUstawienieKlubu, projektKlubu, wplywKlubu, zakresPojemnosci, type DaneKlubu, type GotoweKlubu, type PoleKreatora, type ZakladkaKlubu } from "../../engine/tworzenieKlubu";
import { BARWY_WLASNE } from "../../data/barwy";
import { rejestrujStrojePola, rejestrujStrojeBramkarskie } from "../../engine/wlasnyKlub";
import { HerbGenerowany } from "../HerbGen";
import { Stroj360 } from "../stroj360/Stroj360";
import { Stadion3DWidok } from "../leniwe/trojwymiar";
import { Zakladki } from "../komponenty";
import { st } from "../styl";
import { ODST } from "../ds/tokeny";
import { KartaWplywu, PanelPodgladu, PasekGotowych, SekcjePol, stlSekcji, useHistoria } from "../kreator/Ramka";

export interface PropsEdytoraKlubu {
  sw: StanGry; dna: number; dane: DaneKlubu; poziom: number; pola: PoleKreatora<ZakladkaKlubu>[];
  v: Record<string, number>; setV: (v: Record<string, number>) => void; baza: Record<string, number>;
  /** barwy klubów regionu (gotowe ustawienie „w stylu regionu”) */ barwyRegionu: string[];
  /** zakładka startowa (testy/zrzuty) */ zakladka?: ZakladkaKlubu;
}

export function EdytorKlubu(p: PropsEdytoraKlubu) {
  const [zak, setZak] = useState<ZakladkaKlubu>(p.zakladka ?? "herb");
  const [lat, setLat] = useState(0);
  const [widok, setWidok] = useState<"herb" | "stroj" | "stadion">("herb");
  const [ziarno, setZiarno] = useState(1);
  const v = p.v;
  const hist = useHistoria(v, p.setV);
  const ustaw = (id: string, x: number) => hist.ustaw({ ...v, [id]: x });
  const preset = (r: GotoweKlubu) => { const n = ziarno + 1; setZiarno(n); hist.ustaw(gotoweUstawienieKlubu(r, p.dna, v, n, p.poziom, p.barwyRegionu)); };
  const o = useMemo(() => projektKlubu(p.dane, p.dna, v, p.poziom), [p.dane, p.dna, v, p.poziom]);
  const etap = useMemo(() => etapKlubu(o, p.poziom, lat), [o, p.poziom, lat]);
  const wplyw = useMemo(() => wplywKlubu(o, p.poziom), [o, p.poziom]);
  // podgląd: klub-wzór (struktura ligi) z danymi z kreatora pod nazwą podglądu — rejestry strojów i barw jak po założeniu klubu
  const nazwaP = `${(p.dane.nazwa || "Nowy Klub").trim()} · podgląd`;
  useEffect(() => {
    BARWY_WLASNE[nazwaP] = o.barwy;
    if (o.strojePola) rejestrujStrojePola(nazwaP, o.strojePola);
    if (o.strojeBramkarskie) rejestrujStrojeBramkarskie(nazwaP, o.strojeBramkarskie);
  }, [nazwaP, o]);
  const wzor = p.sw.kluby[p.dane.zastepujeId];
  const klubP = useMemo(() => ({
    ...wzor, id: "podglad-klubu", nazwa: nazwaP, miasto: p.dane.miasto || wzor?.miasto, barwyWlasne: o.barwy, herbProjekt: o.herbProjekt, herbWlasny: o.herbWlasny, zalozony: o.rokZalozenia,
    pojemnosc: etap.pojemnosc, oswietlenie: etap.oswietlenie, murawa: o.murawa, wlasny: true, prawdziwy: false, herb: undefined,
  }) as unknown as Klub, [wzor, nazwaP, p.dane.miasto, o, etap]);
  const komplety = useMemo(() => [
    ...(o.strojePola ?? []).map((k) => ({ etykieta: k.nazwa, kit: { ...k, nazwa: k.nazwa } })),
    ...(o.strojeBramkarskie ?? []).map((k, i) => ({ etykieta: `Bramkarski ${i + 1}`, kit: { ...k, nazwa: `BR ${i + 1}` }, bramkarz: true })),
  ] as never[], [o.strojePola, o.strojeBramkarskie]);
  const zawodnik3d = useMemo(() => ({
    id: `klub-podglad-${p.dna}`, imie: "Jan", nazwisko: "Nowak", dna: (p.dna ^ 0x5bd1e995) >>> 0, wiek: 25, wzrost: 181, waga: 76, wagaMeczowa: 76, poz: "POM", pozS: "SP", numer: 9, umiej: 30, potencjal: 50,
    atrybuty: {}, kariera: [], kontuzja: 0, forma: 0, kondycja: 100, morale: 70, klubId: null,
  }) as unknown as Zawodnik, [p.dna]);
  const [pMin, pMax] = zakresPojemnosci(p.poziom);

  return (
    <View>
      {/* ——— podgląd (wspólny panel kreatorów: widoki + oś czasu) ——— */}
      <PanelPodgladu widoki={[["herb", "Herb"], ["stroj", "Strój na zawodniku 3D"], ["stadion", "Stadion 3D"]]} widok={widok} setWidok={setWidok}
        os={LATA_PODGLADU} osEt={(n) => (n === 0 ? "dziś" : `+${n} l.`)} osA11y={(n) => (n === 0 ? "Klub dziś" : `Za ${n} lat`)} punkt={lat} setPunkt={setLat}
        opis={etap.opis}>
        {widok === "herb" ? (
          <View style={{ alignItems: "center", paddingTop: 14 }}>
            <HerbGenerowany nazwa={p.dane.nazwa.trim() || "Nowy Klub"} tlo={o.barwy[0]} akcent={o.barwy[1]} rok={o.rokZalozenia} rozmiar={150} projekt={{ ...o.herbProjekt, gwiazdy: etap.gwiazdy }} />
            {etap.jubileusz ? <Text style={[st.maly, { marginTop: 6 }]}>🎉 {etap.jubileusz} w {etap.rok}</Text> : null}
          </View>
        ) : widok === "stroj" ? (
          <View style={{ width: "100%", alignItems: "center" }}>
            <Stroj360 key={`${p.dna}|${JSON.stringify(o.strojePola)}|${JSON.stringify(o.strojeBramkarskie ?? null)}`} komplety={komplety} zawodnik={zawodnik3d} numer={9} nazwisko="NOWAK" szer={300} wys={360} tryb="postac" />
            <Text style={[st.maly, { marginTop: 4, textAlign: "center" }]}>Przeciągnij, by obrócić · komplety: domowy, wyjazdowy, trzeci{o.strojeBramkarskie ? " i bramkarskie" : ""}</Text>
          </View>
        ) : (
          <View style={{ width: "100%" }}>
            <Stadion3DWidok key={`${etap.pojemnosc}|${etap.oswietlenie}|${o.barwy.join("")}`} s={null} swiat={p.sw} klub={klubP} wysokosc={260} noc={etap.oswietlenie && lat >= 10} />
          </View>
        )}
      </PanelPodgladu>
      {/* ——— gotowe ustawienia ——— */}
      <PasekGotowych przyciski={[["losuj", "🎲 Losuj"], ["herb", "🛡 Losuj herb"], ["barwy", "🎨 Losuj barwy"], ["region", "📍 W stylu regionu"]] as const} na={preset}
        cofnij={hist.cofnij} mozeCofnac={hist.moze} reset={() => hist.ustaw({ ...p.baza })} resetEt="↺ Z DNA" resetA11y="Przywróć klub z DNA" />
      {/* ——— zakładki ——— */}
      <Zakladki opcje={ZAKLADKI_KLUBU} wartosc={zak} na={setZak} />
      <SekcjePol pola={p.pola} zak={zak} v={v} baza={p.baza} ustaw={ustaw} />
      {zak === "stadion" ? (
        <View style={[st.karta, { marginTop: ODST.s }]}>
          <Text style={stlSekcji}>Stadion na osi czasu</Text>
          <Text style={st.maly}>{etap.opis}</Text>
          <Text style={[st.maly, { marginTop: 4 }]}>Na tym szczeblu typowo {pMin.toLocaleString("pl-PL")}–{pMax.toLocaleString("pl-PL")} miejsc. Wymogi licencyjne PZPN rosną z ligą (oświetlenie, krzesełka, zadaszenie).</Text>
        </View>
      ) : null}
      {zak === "zarzad" || zak === "stadion" || zak === "tozsamosc" ? (
        <KartaWplywu tytul="Wpływ decyzji na grę (łagodny)" linie={wplyw.opisy.length ? wplyw.opisy : ["Bez dodatkowych kosztów — klub startuje z typowym budżetem swojej ligi."]}
          glowny={`Budżet startowy: −${Math.round(wplyw.kosztUdzial * 100)}% na inwestycje · renoma ${wplyw.renoma >= 0 ? "+" : ""}${Math.round(wplyw.renoma * 100)} pkt.`}
          stopka="Te same zasady liczą klub w obu trybach (engine/tworzenieKlubu.wplywKlubu → stworzWlasnyKlub); efekty są łagodne, decydują wyniki i zarząd." />
      ) : null}
    </View>
  );
}
