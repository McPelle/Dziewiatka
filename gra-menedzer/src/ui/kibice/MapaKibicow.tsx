// KM1 — mapa kibicowska: województwa, wyszukiwarka miejscowości i karta miejscowości. Otwiera się przyciskiem na mapie klubów (MapaWojewodztwa), więc jest w obu trybach kariery, a układ menu zostaje.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { barwyKlubu } from "../../data/barwy";
import { MIASTA } from "../../data/miasta";
import type { MiejsceKibicow, StanMiejsca } from "../../data/mapaKibicow";
import { miejscaMapy, NAZWA_STANU, polozenieMiejsca, uproscNazwe, WOJEWODZTWA } from "../../engine/mapaKibicow";
import { kartaMiejsca, kolorMiejsca } from "../../engine/mapaKibicow/karta";
import type { StanGry } from "../../engine/types";
import { PrzyciskZamknij } from "../ds/zamknij";
import { Herb } from "../Herb";
import { klubyMapy, rzut } from "../mapaKlubow";
import { CZCIONKA, K, st } from "../styl";
import { WOJ_GEO } from "../zasoby/mapaPolski";

type Stan = StanMiejsca | "brak"; interface Wpis { miejsce: string; woj?: string; stan: Stan; dane?: MiejsceKibicow; druzyny: string[] }
const KOLOR: Record<Stan, string> = { jeden: "#3fe08a", podzielone: "#ffce47", neutralne: "#9fb3c8", miejscowy: "#5aa9ff", brak: "#6b7d96" }, wielka = (t: string) => t.charAt(0).toUpperCase() + t.slice(1), NS = { vectorEffect: "non-scaling-stroke" } as object;
const POLSKA = Object.values(WOJ_GEO).reduce((a, w) => [Math.min(a[0], w.b[0]), Math.min(a[1], w.b[1]), Math.max(a[2], w.b[2]), Math.max(a[3], w.b[3])], [1e9, 1e9, -1e9, -1e9]);

export function MapaKibicow({ s, woj, zmienWoj, pokazKlub }: { s: StanGry; woj: string; zmienWoj: (w: string) => void; pokazKlub?: (id: string) => void }) {
  const [q, setQ] = useState(""), [filtr, setFiltr] = useState<Stan | null>(null), [ile, setIle] = useState(30), [wyb, setWyb] = useState<{ miejsce: string; woj?: string } | null>(null), [szer, setSzer] = useState(340);
  // wszystkie miejscowości, które zna gra: wiersze mapy i siedziby drużyn; reszta nazw dopiero w wyszukiwarce
  const wszystkie = useMemo(() => { const m = new Map<string, Wpis>(), kl = (w: string | undefined, n: string) => `${w ?? ""}|${uproscNazwe(n)}`; for (const x of miejscaMapy()) m.set(kl(x.woj, x.miejsce), { miejsce: x.miejsce, woj: x.woj, stan: x.stan, dane: x, druzyny: [] });
    for (const p of klubyMapy(s, "polska").punkty) { if (p.rodzic || !p.k.miasto) continue; const w = (p.k as { woj?: string }).woj, k = kl(w, p.k.miasto), e = m.get(k); if (e) { if (!e.druzyny.includes(p.k.nazwa)) e.druzyny.push(p.k.nazwa); } else m.set(k, { miejsce: p.k.miasto, woj: w, stan: "brak", druzyny: [p.k.nazwa] }); }
    return [...m.values()].sort((a, b) => a.miejsce.localeCompare(b.miejsce, "pl")); }, [s]);
  const tu = useMemo(() => (woj === "polska" ? wszystkie : wszystkie.filter((x) => x.woj === woj)), [wszystkie, woj]);
  const liczby = useMemo(() => tu.reduce((o, x) => { o[x.stan]++; return o; }, { jeden: 0, podzielone: 0, neutralne: 0, miejscowy: 0, brak: 0 } as Record<Stan, number>), [tu]);
  const szuk = uproscNazwe(q), lista = useMemo(() => { if (szuk.length < 2) return tu.filter((x) => (filtr ? x.stan === filtr : x.stan !== "brak")); const poczatek = (x: Wpis) => (uproscNazwe(x.miejsce).startsWith(szuk) ? 0 : 1), l = wszystkie.filter((x) => uproscNazwe(x.miejsce).includes(szuk) || x.dane?.kluby.some((k) => uproscNazwe(k).includes(szuk))), juz = new Set(l.map((x) => uproscNazwe(x.miejsce)));
    for (const n of Object.keys(MIASTA)) if (uproscNazwe(n).startsWith(szuk) && !juz.has(uproscNazwe(n))) l.push({ miejsce: n, stan: "brak", druzyny: [] }); return l.sort((a, b) => poczatek(a) - poczatek(b) || a.miejsce.localeCompare(b.miejsce, "pl")); }, [szuk, tu, wszystkie, filtr]);
  const b = woj === "polska" ? POLSKA : WOJ_GEO[woj]?.b ?? POLSKA, mar = (b[2] - b[0]) * 0.03, vb = [b[0] - mar, b[1] - mar, b[2] - b[0] + 2 * mar, b[3] - b[1] + 2 * mar], wys = Math.min(460, Math.round((szer * vb[3]) / vb[2])), skala = Math.min(szer / vb[2], wys / vb[3]), pk = useMemo(() => tu.filter((x) => x.dane && (!filtr || x.stan === filtr)).flatMap((x) => { const g = polozenieMiejsca(x.dane!); if (!g) return []; const [X, Y] = rzut(g[0], g[1]); return [{ x, X, Y }]; }), [tu, filtr]);
  const karta = wyb ? kartaMiejsca(wyb.miejsce, wyb.woj, wszystkie.find((x) => x.miejsce === wyb.miejsce && x.woj === wyb.woj)?.druzyny) : null, id = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n)?.id;
  const chip = (akt: boolean, t: string, na: () => void, kol?: string) => <Pressable key={t} onPress={na} accessibilityRole="button" accessibilityState={{ selected: akt }} style={[st.chip, { marginBottom: 0, marginRight: 6, minHeight: 44, justifyContent: "center", paddingVertical: 6, paddingHorizontal: 12 }, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: akt ? "800" : "600", fontFamily: CZCIONKA }}>{kol ? <Text style={{ color: kol }}>● </Text> : null}{t}</Text></Pressable>;
  const klubW = (n: string) => <Pressable key={n} disabled={!id(n) || !pokazKlub} onPress={() => pokazKlub?.(id(n)!)} accessibilityRole="button" accessibilityLabel={n} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }}><Herb klub={(s.kluby[id(n) ?? ""] ?? { nazwa: n }) as never} rozmiar={30} /><Text style={[st.tekst, { fontSize: 15, fontWeight: "800", flex: 1 }]}>{n}</Text><View style={{ flexDirection: "row", borderRadius: 4, overflow: "hidden" }}>{barwyKlubu(n).slice(0, 2).map((k, i) => <View key={i} style={{ width: 14, height: 14, backgroundColor: k }} />)}</View></Pressable>;
  const wiersz = (t: string, l: string[], kol: string) => (l.length ? <Text key={t} style={[st.maly, { fontSize: 12.5, marginTop: 3 }]}><Text style={{ color: kol, fontWeight: "800" }}>{t}: </Text>{l.slice(0, 12).join(", ")}{l.length > 12 ? ` i ${l.length - 12} innych` : ""}</Text> : null);
  return (
    <View onLayout={(e) => setSzer(Math.max(240, Math.round(e.nativeEvent.layout.width)))}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>{chip(woj === "polska", "Polska", () => { zmienWoj("polska"); setIle(30); })}{WOJEWODZTWA.map((w) => chip(woj === w, wielka(w), () => { zmienWoj(w); setIle(30); }))}</ScrollView>
      <TextInput value={q} onChangeText={(t) => { setQ(t); setIle(30); }} placeholder="Szukaj miejscowości albo klubu…" placeholderTextColor={K.szary} accessibilityLabel="Szukaj miejscowości" style={{ color: K.tekst, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: K.linia, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 15, fontFamily: CZCIONKA, marginBottom: 8 }} />
      {karta && <View style={{ padding: 12, borderRadius: 14, borderWidth: 1, borderColor: KOLOR[karta.stan], backgroundColor: "rgba(10,18,32,0.96)", marginBottom: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}><View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 18, fontWeight: "900" }]}>{karta.miejsce}</Text><Text style={[st.maly, { fontSize: 12 }]}>{karta.woj ? `woj. ${karta.woj} · ` : ""}<Text style={{ color: KOLOR[karta.stan], fontWeight: "800" }}>{NAZWA_STANU[karta.stan]}</Text></Text></View><PrzyciskZamknij onPress={() => setWyb(null)} etykieta="Zamknij kartę miejscowości" rozmiar={44} /></View>
        {karta.stan === "brak" ? <Text style={[st.maly, { fontSize: 13, marginTop: 4 }]}>Nie wiadomo jeszcze, komu kibicuje ta miejscowość.</Text> : karta.stan === "neutralne" ? <Text style={[st.maly, { fontSize: 13, marginTop: 4 }]}>Żaden klub nie ma tu przewagi.</Text> : karta.kluby.map(klubW)}
        {karta.flaga ? <Text style={[st.maly, { fontSize: 12.5, marginTop: 4 }]}>Flaga: „{karta.flaga}”</Text> : null}
        {wiersz("Fanklub", karta.fankluby, K.akcent)}
        {karta.relacje.map((r) => <View key={r.klub} style={{ marginTop: 6 }}>{karta.relacje.length > 1 ? <Text style={[st.maly, { fontWeight: "800", fontSize: 12.5 }]}>{r.klub}</Text> : null}{wiersz("Zgody", r.zgody, "#3fe08a")}{wiersz("Układy", r.uklady, "#5aa9ff")}{wiersz("Kosy", r.kosy, "#ff6b6b")}{wiersz("Dawne zgody i układy", r.dawne, K.szary)}</View>)}
        {karta.przyjacieleBlisko.length ? wiersz("Przyjaciele w pobliżu", karta.przyjacieleBlisko.map((x) => `${x.klub} (${x.miejsce}, ${x.km} km)`), "#3fe08a") : null}
        {karta.miejscowe.length ? wiersz("Drużyny stąd", karta.miejscowe.map((x) => (x.patron ? `${x.klub} (kibice sympatyzują z: ${x.patron})` : x.klub)), K.tekst) : null}
      </View>}
      {szuk.length < 2 && <Svg width={szer} height={wys} viewBox={vb.join(" ")} accessibilityLabel="Mapa kibicowska">
        <G>{Object.entries(WOJ_GEO).map(([n, w]) => <Path key={n} d={w.d} fill={n === woj ? "#2a4a78" : "#1b2d49"} stroke="rgba(214,228,248,0.4)" strokeWidth={1} strokeLinejoin="round" {...NS} onPress={() => { if (woj === "polska") zmienWoj(n); }} />)}</G>
        {pk.map(({ x, X, Y }) => { const kol = kolorMiejsca(x.dane!), r = (woj === "polska" ? 4 : 7) / skala, wy = wyb?.miejsce === x.miejsce && wyb?.woj === x.woj; return <G key={`${x.woj}|${x.miejsce}`} onPress={() => setWyb({ miejsce: x.miejsce, woj: x.woj })}><Circle cx={X} cy={Y} r={22 / skala / (woj === "polska" ? 2 : 1)} fill="rgba(0,0,0,0.004)" /><Circle cx={X} cy={Y} r={r} fill={x.stan === "miejscowy" ? "#0b1524" : kol[0]} stroke={wy ? "#ffffff" : x.stan === "miejscowy" ? kol[0] : "#071020"} strokeWidth={wy ? 3 : 1.5} {...NS} />{x.stan === "podzielone" && kol[1] ? <Path d={`M${X} ${Y - r}A${r} ${r} 0 0 1 ${X} ${Y + r}Z`} fill={kol[1]} /> : null}</G>; })}
      </Svg>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>{(Object.keys(NAZWA_STANU) as Stan[]).map((x) => chip(filtr === x, `${wielka(NAZWA_STANU[x])} ${liczby[x]}`, () => { setFiltr(filtr === x ? null : x); setIle(30); }, KOLOR[x]))}</ScrollView>
      {lista.slice(0, ile).map((x) => <Pressable key={`${x.woj}|${x.miejsce}`} onPress={() => setWyb({ miejsce: x.miejsce, woj: x.woj })} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderBottomWidth: 1, borderBottomColor: K.linia }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: KOLOR[x.stan] }} /><View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 14, fontWeight: "700" }]}>{x.miejsce}</Text>{woj === "polska" || szuk.length > 1 ? <Text style={[st.maly, { fontSize: 11 }]}>{x.woj ?? "województwo nieznane"}</Text> : null}</View><Text style={[st.maly, { fontSize: 12.5, maxWidth: "55%", textAlign: "right" }]}>{x.dane?.kluby.length ? x.dane.kluby.join(", ") : NAZWA_STANU[x.stan]}</Text></Pressable>)}
      {lista.length > ile ? <Pressable onPress={() => setIle(ile + 60)} accessibilityRole="button" style={[st.chip, { alignSelf: "center", marginTop: 8, minHeight: 44, justifyContent: "center" }]}><Text style={st.tekst}>Pokaż więcej ({lista.length - ile})</Text></Pressable> : null}
      {!lista.length ? <Text style={[st.maly, { marginTop: 6 }]}>{szuk.length > 1 ? "Nie ma takiej miejscowości w grze." : "Brak danych dla tego województwa."}</Text> : null}
    </View>
  );
}
