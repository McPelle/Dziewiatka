// KOPIA dla nowego meczu — powstaje z src/ui/realizm/AnalizaMeczu.tsx (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// Analiza meczu (UI): mapa strzałów z xG, przebieg xG, heatmapy drużyn i zawodników, skróty z odtworzeniem toru piłki.
// Dane: engine/realizmMeczu (analizaMeczu — mecz na żywo; analizaDlaWyniku — zapis po meczu). Wykresy to grafika
// statystyczna jak w telewizyjnym studiu po meczu (2D celowo — to plansze, nie scena).
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, G as SvgG, Line, Path, Polyline, Rect, Text as SvgText } from "react-native-svg";
import type { AnalizaMeczu, MomentSkrotu } from "../../../../../engine/realizmMeczu/typy";
import { przebiegXg, SIATKA_ZAW } from "../../../../../engine/realizmMeczu/analiza";
import type { PunktAkcji } from "../../../../../engine/meczNaZywo";
import type { StanGry } from "../../../../../engine/types";
import { K, st, CZCIONKA } from "../../../../styl";
import { M } from "../../../../motyw";
import { dec } from "../../../../format";
import { leniwy } from "../../../../leniwe/leniwy";
import { czKlubu } from "../../../../../engine/audyt2026/rodzaj";
import { StrefyMeczu } from "../../../../mecz/StrefyMeczu"; // P48

type Tryb = "strzaly" | "xg" | "strefy" | "druzyny" | "zawodnik" | "skroty";
const KOL_D = "#ffce47", KOL_G = "#5aa9ff";
const cieploKolor = (f: number) => (f > 0.75 ? "#ff3b30" : f > 0.5 ? "#ff7a1a" : f > 0.25 ? "#ffb020" : "#ffe066");

/** Linie boiska 105×68 (współrzędne SVG = metry). */
function LinieBoiska() {
  const k = "#d8eedd", w = 0.35;
  return (<SvgG>
    <Rect x={0.5} y={0.5} width={104} height={67} fill="none" stroke={k} strokeWidth={w} />
    <Line x1={52.5} y1={0.5} x2={52.5} y2={67.5} stroke={k} strokeWidth={w} />
    <Circle cx={52.5} cy={34} r={9.15} fill="none" stroke={k} strokeWidth={w} />
    <Rect x={0.5} y={13.85} width={16.5} height={40.3} fill="none" stroke={k} strokeWidth={w} />
    <Rect x={88} y={13.85} width={16.5} height={40.3} fill="none" stroke={k} strokeWidth={w} />
    <Rect x={0.5} y={24.85} width={5.5} height={18.3} fill="none" stroke={k} strokeWidth={w} />
    <Rect x={99} y={24.85} width={5.5} height={18.3} fill="none" stroke={k} strokeWidth={w} />
    <Circle cx={11} cy={34} r={0.4} fill={k} /><Circle cx={94} cy={34} r={0.4} fill={k} />
  </SvgG>);
}
const BoiskoSvg = ({ children }: { children?: React.ReactNode }) => (
  <Svg width="100%" viewBox="0 0 105 68" style={{ aspectRatio: 105 / 68, backgroundColor: "#22643a", borderRadius: 6 }}>
    {Array.from({ length: 10 }, (_, i) => <Rect key={i} x={i * 10.5} y={0} width={10.5} height={68} fill={i % 2 ? "#256c3e" : "#22643a"} />)}
    {children}<LinieBoiska />
  </Svg>
);

function Heat({ arr, kol, wier }: { arr: number[]; kol: number; wier: number }) {
  const mx = Math.max(1e-6, ...arr); const w = 105 / kol, h = 68 / wier;
  return <SvgG>{arr.map((v, i) => v > 0 ? <Rect key={i} x={(i % kol) * w} y={Math.floor(i / kol) * h} width={w} height={h} rx={Math.min(w, h) * 0.35} fill={cieploKolor(v / mx)} opacity={0.12 + 0.62 * (v / mx)} /> : null)}</SvgG>;
}

/** Odtworzenie toru piłki skrótu w 2D (animacja punkt po punkcie). */
function PodgladToru({ sek }: { sek: PunktAkcji[] }) {
  const [k, setK] = useState(0);
  useEffect(() => { setK(0); const t = setInterval(() => setK((x) => (x >= sek.length * 6 + 8 ? 0 : x + 1)), 70); return () => clearInterval(t); }, [sek]);
  const i = Math.min(sek.length - 1, Math.floor(k / 6)), f = (k % 6) / 6;
  const a = sek[i], b = sek[Math.min(sek.length - 1, i + 1)];
  const bx = (a.x + (b.x - a.x) * (k / 6 >= sek.length - 1 ? 0 : f)) * 1.05, by = (a.y + (b.y - a.y) * (k / 6 >= sek.length - 1 ? 0 : f)) * 0.68;
  const pts = sek.slice(0, i + 1).map((p) => `${p.x * 1.05},${p.y * 0.68}`).join(" ") + ` ${bx},${by}`;
  return (<BoiskoSvg>
    <Polyline points={pts} fill="none" stroke="#fff" strokeWidth={0.45} strokeDasharray="1.2,0.8" opacity={0.85} />
    {sek.slice(0, i + 1).map((p, j) => p.zdarzenie ? <Circle key={j} cx={p.x * 1.05} cy={p.y * 0.68} r={1.1} fill={p.zdarzenie === "gol" ? "#ffce47" : p.zdarzenie === "faul" ? "#ff6470" : "none"} stroke="#fff" strokeWidth={0.3} /> : null)}
    <Circle cx={bx} cy={by} r={1.2} fill={sek.some((p) => p.zdarzenie === "gol") && i === sek.length - 1 ? "#ff8a00" : "#ffffff"} stroke="#000" strokeWidth={0.25} />
  </BoiskoSvg>);
}

export function AnalizaMeczu({ s, a, on3D }: { s: StanGry; a: AnalizaMeczu; on3D?: (k: MomentSkrotu) => void }) {
  const [tryb, setTryb] = useState<Tryb>("strzaly");
  const [druz, setDruz] = useState<"dom" | "gosc">("dom");
  const [zaw, setZaw] = useState<string | null>(null);
  const [skrot, setSkrot] = useState<number | null>(null);
  const kd = s.kluby[a.dom], kg = s.kluby[a.gosc];
  const nz = (id?: string | null) => (id && s.zawodnicy[id] ? s.zawodnicy[id].nazwisko : "");
  const xgP = useMemo(() => przebiegXg(a, Math.max(90, ...a.strzaly.map((x) => x.min))), [a]);
  const zawodnicy = useMemo(() => Object.keys(a.cieploZaw).filter((id) => { const lista = a.zagrali?.[druz]; if (lista) return lista.includes(id); const z = s.zawodnicy[id]; return !!z && z.klubId === (druz === "dom" ? a.dom : a.gosc); })
    .sort((x, y) => (a.kontakty[y] ?? 0) - (a.kontakty[x] ?? 0)), [a, druz]);
  const Chip = ({ t, akt, on }: { t: string; akt: boolean; on: () => void }) => (
    <Pressable onPress={on} style={[st.chip, { paddingHorizontal: 10, paddingVertical: 5, marginBottom: 6 }, akt && { borderColor: M.akcent }]}><Text style={{ color: akt ? M.akcent : K.szary, fontSize: 12, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text></Pressable>
  );
  const strzD = a.strzaly.filter((x) => x.strona === "dom"), strzG = a.strzaly.filter((x) => x.strona === "gosc");
  const maxXg = Math.max(0.5, xgP[xgP.length - 1][1], xgP[xgP.length - 1][2]);
  const maxMin = xgP[xgP.length - 1][0];
  return (
    <View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {([["strzaly", "🎯 Strzały i xG"], ["xg", "📈 Przebieg xG"], ...(a.strefy ? [["strefy", "🧭 Strefy strat i xG"]] : []), ["druzyny", "🔥 Heatmapa drużyny"], ["zawodnik", "👤 Heatmapa zawodnika"], ["skroty", `📽 Skróty (${a.skroty.length})`]] as [Tryb, string][]).map(([k, t]) => <Chip key={k} t={t} akt={tryb === k} on={() => setTryb(k)} />)}
      </View>
      {(tryb === "druzyny" || tryb === "zawodnik") && <View style={{ flexDirection: "row", gap: 6 }}><Chip t={kd?.nazwa ?? "Gospodarze"} akt={druz === "dom"} on={() => { setDruz("dom"); setZaw(null); }} /><Chip t={kg?.nazwa ?? "Goście"} akt={druz === "gosc"} on={() => { setDruz("gosc"); setZaw(null); }} /></View>}

      {tryb === "strzaly" && (<>
        <BoiskoSvg>
          {a.strzaly.map((p, i) => <Circle key={i} cx={p.x * 1.05} cy={p.y * 0.68} r={0.7 + Math.sqrt(p.xg) * 4.2} fill={p.gol ? (p.strona === "dom" ? KOL_D : KOL_G) : "none"} fillOpacity={0.9} stroke={p.strona === "dom" ? KOL_D : KOL_G} strokeWidth={0.45} />)}
        </BoiskoSvg>
        <Text style={[st.maly, { marginTop: 4 }]}>Wielkość kółka = jakość sytuacji (xG), wypełnione = gol. {kd?.nazwa}: {strzD.length} strzałów, xG {dec(a.xg[0], 2)} · {kg?.nazwa}: {strzG.length}, xG {dec(a.xg[1], 2)}.</Text>
        {[...a.strzaly].sort((x, y) => y.xg - x.xg).slice(0, 4).map((p, i) => (
          <Text key={i} style={[st.maly, { color: p.strona === "dom" ? KOL_D : KOL_G }]}>{p.min ? `${p.min}' ` : ""}{p.gol ? "⚽ " : "• "}{nz(p.kto) || (p.strona === "dom" ? kd?.nazwa : kg?.nazwa)} — xG {dec(p.xg, 2)}{p.xg >= 0.35 ? " (stuprocentowa sytuacja)" : p.xg <= 0.05 ? " (strzał z daleka)" : ""}</Text>))}
      </>)}

      {tryb === "xg" && (<>
        <Svg width="100%" viewBox="0 0 110 60" style={{ aspectRatio: 110 / 60, backgroundColor: "rgba(255,255,255,0.03)", borderRadius: 6 }}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => <SvgG key={f}><Line x1={8} x2={106} y1={52 - f * 46} y2={52 - f * 46} stroke="rgba(255,255,255,0.12)" strokeWidth={0.25} /><SvgText x={1} y={53 - f * 46} fontSize={3} fill="#9aa">{dec(maxXg * f, 1)}</SvgText></SvgG>)}
          {[0, 15, 30, 45, 60, 75, 90].map((mi) => <SvgText key={mi} x={8 + (mi / maxMin) * 98 - 2} y={58} fontSize={3} fill="#9aa">{mi}'</SvgText>)}
          <Line x1={8 + (45 / maxMin) * 98} x2={8 + (45 / maxMin) * 98} y1={6} y2={52} stroke="rgba(255,255,255,0.25)" strokeWidth={0.3} strokeDasharray="1,1" />
          {(["dom", "gosc"] as const).map((sd, j) => <Path key={sd} d={xgP.map((p, i) => `${i ? "L" : "M"}${8 + (p[0] / maxMin) * 98},${52 - ((j ? p[2] : p[1]) / maxXg) * 46}`).join(" ")} fill="none" stroke={j ? KOL_G : KOL_D} strokeWidth={0.8} />)}
          {a.strzaly.filter((p) => p.gol && p.min).map((p, i) => { const pk = xgP.find((q) => q[0] === p.min); const y = pk ? (p.strona === "dom" ? pk[1] : pk[2]) : 0; return <Circle key={i} cx={8 + (p.min / maxMin) * 98} cy={52 - ((y + p.xg) / maxXg) * 46} r={1.4} fill={p.strona === "dom" ? KOL_D : KOL_G} stroke="#000" strokeWidth={0.2} />; })}
        </Svg>
        <Text style={[st.maly, { marginTop: 4 }]}>Narastające gole oczekiwane — kropki to bramki. {a.xg[0] > a.xg[1] + 0.8 ? `${kd?.nazwa} ${czKlubu(kd?.nazwa ?? "", "stworzył", "stworzyli")} wyraźnie więcej.` : a.xg[1] > a.xg[0] + 0.8 ? `${kg?.nazwa} ${czKlubu(kg?.nazwa ?? "", "miał", "mieli")} lepsze sytuacje.` : "Wyrównany mecz pod względem sytuacji."}</Text>
      </>)}

      {tryb === "strefy" && a.strefy && <StrefyMeczu a={a.strefy} nazwy={[kd?.nazwa ?? "Gospodarze", kg?.nazwa ?? "Goście"]} />}

      {tryb === "druzyny" && (<>
        <BoiskoSvg><Heat arr={druz === "dom" ? a.cieplo.dom : a.cieplo.gosc} kol={12} wier={8} /></BoiskoSvg>
        <Text style={[st.maly, { marginTop: 4 }]}>Gdzie toczyła się gra {druz === "dom" ? "gospodarzy (atak w prawo)" : "gości (atak w lewo)"} — im czerwieńsze pole, tym częściej była tam piłka.</Text>
      </>)}

      {tryb === "zawodnik" && (<>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>{zawodnicy.slice(0, 16).map((id) => <Chip key={id} t={`${s.zawodnicy[id]?.numer ?? ""} ${nz(id)}`} akt={(zaw ?? zawodnicy[0]) === id} on={() => setZaw(id)} />)}</View>
        {(zaw ?? zawodnicy[0]) ? (<>
          <BoiskoSvg><Heat arr={a.cieploZaw[(zaw ?? zawodnicy[0])!]} kol={SIATKA_ZAW.kol} wier={SIATKA_ZAW.wier} /></BoiskoSvg>
          <Text style={[st.maly, { marginTop: 4 }]}>{nz(zaw ?? zawodnicy[0])}: {a.kontakty[(zaw ?? zawodnicy[0])!] ?? 0} kontaktów z piłką.</Text>
        </>) : <Text style={st.maly}>Brak danych o zawodnikach tej drużyny.</Text>}
      </>)}

      {tryb === "skroty" && (<>
        {a.skroty.length === 0 && <Text style={st.maly}>Mecz bez akcji wartych skrótu.</Text>}
        {skrot != null && a.skroty[skrot]?.sek && a.skroty[skrot].sek!.length > 1 && <View style={{ marginBottom: 6 }}><PodgladToru sek={a.skroty[skrot].sek!} /></View>}
        {a.skroty.map((k, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
            <Text style={{ color: k.typ === "gol" ? M.akcent : k.typ === "czerwona" ? K.czerwony : K.szary, fontWeight: "900", width: 40, fontFamily: CZCIONKA }}>{k.min}</Text>
            <View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 12.5, fontWeight: "800" }]}>{{ gol: "⚽", karny: "🎯", czerwona: "🟥", slupek: "🥅", obrona: "🧤", okazja: "🔥", var: "📺" }[k.typ]} {k.tytul}</Text><Text style={st.maly} numberOfLines={2}>{k.tekst}</Text></View>
            {k.sek && k.sek.length > 1 && <Chip t={skrot === i ? "■" : "▶ 2D"} akt={skrot === i} on={() => setSkrot(skrot === i ? null : i)} />}
            {on3D && k.sek && k.sek.length > 1 && <Chip t="🎬 3D" akt={false} on={() => on3D(k)} />}
          </View>))}
      </>)}
    </View>
  );
}

/** Analiza zapisanego meczu (Terminarz → relacja). Nic nie pokazuje, gdy meczu nie oglądano na żywo. */
export function AnalizaPoMeczu({ s, a }: { s: StanGry; a?: AnalizaMeczu }) {
  const [moment3D, setMoment3D] = useState<MomentSkrotu | null>(null); // powtórka 3D skrótu (Mecz3D, kawałek ładowany leniwie)
  if (!a) return null;
  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 10 }}>
      <Text style={st.naglowek}>📊 Analiza meczu</Text>
      {(a.pogoda || a.oprawa) && <Text style={[st.maly, { marginBottom: 4 }]}>{[a.pogoda, a.oprawa].filter(Boolean).join(" · ")}</Text>}
      {a.kartkiSztabu?.filter((k) => k.typ !== "upomnienie").map((k, i) => <Text key={i} style={[st.maly, { color: k.typ === "czerwona" ? K.czerwony : "#ffd84d" }]}>{k.typ === "czerwona" ? "🟥" : "🟨"} {k.min}' sztab {s.kluby[k.klubId]?.nazwa}: {k.kto === "trener" ? "trener" : k.kto} — {k.powod}</Text>)}
      {moment3D && <PowtorkaSkrotu3DLeniwa s={s} a={a} moment={moment3D} onZamknij={() => setMoment3D(null)} />}
      <AnalizaMeczu s={s} a={a} on3D={(k) => setMoment3D(k)} />
    </View>
  );
}
// three.js i Mecz3D tylko przez import() — paczka startowa bez silnika 3D (scripts/paczka/graf.mjs)
const PowtorkaSkrotu3DLeniwa = leniwy(() => import("../three/realizm3d/PowtorkaSkrotu3D").then((x) => x.PowtorkaSkrotu3D), { zastepczy: () => <Text style={st.maly}>Wczytywanie powtórki 3D…</Text> });
