// G2-D (sesja 2): przebieg urazu i powrotu — oś etapów (leczenie → trening indywidualny → pełny trening z drużyną → gotowy),
// znacznik „dziś”, dni do powrotu z datą, a po powrocie: okno ryzyka nawrotu (21 dni) z wykresem malejącego mnożnika ryzyka
// i wpływem sztabu medycznego (fizjoterapeuta) oraz skróconej rehabilitacji. Dane wyłącznie z silnika: engine/urazy (Uraz:
// od, indyw, pelny, do; ryzykoNawrotuWDniu), engine/rehabilitacja (OKNO_NAWROTU). Wspólny klocek obu karier (PanelSzatni).
import { useState } from "react";
import { Text, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Line, Polyline, Rect } from "react-native-svg";
import type { StanGry } from "../../engine/types";
import { dzisiaj, ryzykoNawrotuWDniu } from "../../engine/urazy";
import { dataZNr } from "../../engine/extranet";
import { OKNO_NAWROTU } from "../../engine/rehabilitacja";
import { poziomSztabu } from "../../engine/sztab";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";
import { polozeniePodpowiedzi, useDotykWykresu } from "../historia/dotykWykresu"; // G2-E: podpowiedź po dotknięciu

const ETAPY = [{ k: "leczenie", n: "Leczenie", kol: "#ff6470" }, { k: "indyw", n: "Trening indywidualny", kol: "#ffce47" }, { k: "pelny", n: "Pełny trening z drużyną", kol: "#3fd47f" }] as const;
const dni = (n: number) => `${n} ${n === 1 ? "dzień" : "dni"}`;
const krotka = (nr: number) => dataZNr(nr).replace(/\.\d{4}$/, "");

/** Przebieg urazu (gdy zawodnik się leczy) albo okno ryzyka nawrotu (do 21 dni po powrocie). Inaczej nic. */
export function PrzebiegUrazu({ s, zid, styl }: { s: StanGry; zid: string; styl?: object }) {
  const [szer, setSzer] = useState(0);
  const dot = useDotykWykresu(OKNO_NAWROTU + 1, 4, () => Math.max(0, szer - 8)); // przed warunkami — kolejność hooków
  const z = s.zawodnicy[zid]; if (!z) return null;
  const dzis = dzisiaj(s), u = z.uraz;
  const naSzer = (e: LayoutChangeEvent) => setSzer(Math.round(e.nativeEvent.layout.width));
  if (u) {
    const od = u.od, doo = Math.max(u.do, od + 1), indyw = Math.min(doo, Math.max(od, u.indyw ?? doo)), pelny = Math.min(doo, Math.max(indyw, u.pelny ?? doo));
    const x = (d: number) => ((Math.min(doo, Math.max(od, d)) - od) / (doo - od)) * szer;
    const granice = [od, indyw, pelny, doo];
    const etap = dzis >= pelny ? 2 : dzis >= indyw ? 1 : 0, zostalo = Math.max(0, u.do - dzis), H = 30;
    return (
      <Sekcja tytul="Uraz — przebieg i powrót" ikona="🩺" styl={styl}>
        <Text style={[st.tekst, { fontWeight: "800" }]}>{u.typ}{u.mech ? ` · ${u.mech}` : ""}</Text>
        <Text style={st.maly}>Od {dataZNr(u.od)} · przerwa {dni(u.do - u.od)}{u.decyzja ? ` · ${u.decyzja === "operacja" ? "po operacji" : u.decyzja === "zachowawcza" ? "leczenie zachowawcze" : u.decyzja === "szybka" ? "szybszy powrót" : "pełna rehabilitacja"}` : ""}</Text>
        <View accessibilityLabel={`Etap: ${ETAPY[etap].n}. Do powrotu ${dni(zostalo)}, gotowy ${dataZNr(u.do)}.`} onLayout={naSzer} style={{ height: H, marginTop: 8 }}>
          {szer > 0 && (
            <Svg width={szer} height={H}>
              {ETAPY.map((e, i) => <Rect key={e.k} x={x(granice[i])} y={8} width={Math.max(0, x(granice[i + 1]) - x(granice[i]))} height={10} fill={e.kol} opacity={i <= etap ? 1 : 0.35} />)}
              <Line x1={x(dzis)} x2={x(dzis)} y1={2} y2={H - 4} stroke={K.tekst} strokeWidth={2} />
              <Circle cx={x(dzis)} cy={3} r={3} fill={K.tekst} />
            </Svg>
          )}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 2 }}>
          {ETAPY.map((e, i) => <Text key={e.k} style={[st.maly, { color: i === etap ? K.tekst : K.szary, fontWeight: i === etap ? "800" : "400" }]}>{"■\u00a0"}{e.n}{"\u00a0od\u00a0"}{krotka(granice[i])}</Text>)}
        </View>
        <Text style={[st.tekst, { marginTop: 6, fontSize: 14 }]}>{zostalo <= 0 ? "Gotowy do gry od dziś." : `Do powrotu: ${dni(zostalo)} — gotowy ${dataZNr(u.do)}.`}</Text>
        <Text style={[st.maly, { marginTop: 2 }]}>Po powrocie przez {OKNO_NAWROTU} dni ryzyko nawrotu jest wyższe{u.decyzja === "szybka" || u.decyzja === "zachowawcza" ? " — skrócona rehabilitacja je podnosi" : ""}; zmniejsza je fizjoterapeuta klubu.</Text>
      </Sekcja>
    );
  }
  if (!z.powrotPoUrazie) return null;
  const ile = dzis - z.powrotPoUrazie; if (ile < 0 || ile > OKNO_NAWROTU) return null;
  const punkty = Array.from({ length: OKNO_NAWROTU + 1 }, (_, d) => ryzykoNawrotuWDniu(s, z, d)), maks = Math.max(1.05, ...punkty), H = 64;
  const px = (d: number) => 4 + (d / OKNO_NAWROTU) * Math.max(0, szer - 8), py = (v: number) => 4 + (1 - (v - 1) / (maks - 1)) * (H - 8);
  const teraz = ryzykoNawrotuWDniu(s, z, ile), fizjo = z.klubId === s.mojKlub ? poziomSztabu(s, "fizjo") : 2;
  return (
    <Sekcja tytul="Po urazie — ryzyko nawrotu" ikona="🩺" styl={styl}>
      <Text style={st.maly}>Powrót {dataZNr(z.powrotPoUrazie)} · dzień {ile} z {OKNO_NAWROTU} okna ryzyka · fizjoterapeuta klubu: poziom {fizjo}{z.skrotRehab ? ` · rehabilitacja skrócona o ${dni(z.skrotRehab)}` : ""}</Text>
      <View accessibilityLabel={`Ryzyko nawrotu teraz ×${teraz.toFixed(2)}, maleje do ×1 za ${dni(OKNO_NAWROTU - ile)}.`} onLayout={naSzer} style={{ height: H, marginTop: 6 }} {...dot.uchwyt}>
        {szer > 0 && (
          <Svg width={szer} height={H}>
            <Line x1={0} x2={szer} y1={py(1)} y2={py(1)} stroke={K.linia} strokeWidth={1} />
            <Polyline points={punkty.map((v, d) => `${px(d)},${py(v)}`).join(" ")} fill="none" stroke="#ffce47" strokeWidth={2.2} />
            <Circle cx={px(ile)} cy={py(teraz)} r={4} fill="#ff6470" />
            {dot.idx != null && <Line x1={px(dot.idx)} x2={px(dot.idx)} y1={0} y2={H} stroke={K.tekst} strokeWidth={1} strokeDasharray="3 3" />}
            {dot.idx != null && <Circle cx={px(dot.idx)} cy={py(punkty[dot.idx])} r={5} fill="#ffce47" stroke={K.tekst} strokeWidth={1.5} />}
          </Svg>
        )}
        {dot.idx != null && szer > 0 && (
          <View pointerEvents="none" style={{ position: "absolute", ...polozeniePodpowiedzi(px(dot.idx), py(punkty[dot.idx]), szer, H, 150), width: 150, paddingVertical: 3, borderRadius: 6, backgroundColor: "rgba(10,14,22,0.92)", borderWidth: 1, borderColor: "#ffce47", alignItems: "center" }}>
            <Text style={[st.maly, { color: K.tekst, fontSize: 12 }]}>{`Dzień ${dot.idx}: ryzyko ×${punkty[dot.idx].toFixed(2).replace(".", ",")}`}</Text>
          </View>
        )}
      </View>
      <Text style={[st.tekst, { marginTop: 4, fontSize: 14 }]}>Ryzyko urazu teraz ×{teraz.toFixed(2).replace(".", ",")} — maleje do zwykłego za {dni(OKNO_NAWROTU - ile)}.</Text>
    </Sekcja>
  );
}
