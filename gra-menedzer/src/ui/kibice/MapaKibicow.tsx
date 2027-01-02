// KM1 — mapa kibicowska: części dokładane do mapy klubów (MapaWojewodztwa). Podkład, przesuwanie, grupowanie i podpisy są wspólne; tu są dane, kółko miejscowości, karta, wyszukiwarka, legenda i lista.
import { flagaPewna, podzielPewne } from "../../engine/kibiceRelacje/pewnosc";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { barwyKlubu } from "../../data/barwy";
import { MIASTA } from "../../data/miasta";
import type { MiejsceKibicow, StanMiejsca } from "../../data/mapaKibicow";
import { miejscaMapy, NAZWA_STANU, polozenieMiejsca, uproscNazwe } from "../../engine/mapaKibicow";
import { kartaMiejsca } from "../../engine/mapaKibicow/karta";
import type { Klub, StanGry } from "../../engine/types";
import { PrzyciskZamknij } from "../ds/zamknij";
import { Herb } from "../Herb";
import { klubyMapy, rzut, type PunktKlubu } from "../mapaKlubow";
import { CZCIONKA, K, st, web } from "../styl";

type Stan = StanMiejsca | "brak"; const SZARY = "#9fb3c8";
export interface WpisMiejsca { id: string; miejsce: string; woj?: string; stan: Stan; dane?: MiejsceKibicow; druzyny: string[]; punkt?: PunktKlubu }
const idM = (woj: string | undefined, m: string) => `m|${woj ?? ""}|${uproscNazwe(m)}`, cmp = (a: WpisMiejsca, b: WpisMiejsca) => a.miejsce.localeCompare(b.miejsce, "pl");
/** barwy klubów miejscowości; neutralna i bez danych — szara */
const barwyM = (kluby: readonly string[]): [string, string] => (!kluby.length ? [SZARY, SZARY] : kluby.length === 1 ? barwyKlubu(kluby[0]) : [barwyKlubu(kluby[0])[0], barwyKlubu(kluby[1])[0]]);
export interface MapaK { punkty: PunktKlubu[]; wpisy: WpisMiejsca[]; wszystkie: WpisMiejsca[]; bezPunktu: number; klub: string | null; setKlub: (k: string | null) => void; stan: Stan | null; setStan: (x: Stan | null) => void; legenda: { klub: Klub; n: number }[]; znajdz: (id: string) => WpisMiejsca | null; przewaga: (l: PunktKlubu[]) => PunktKlubu; obwodka: (p: PunktKlubu) => [string, string] }

export function useMapaKibicow(s: StanGry, woj: string, wl: boolean): MapaK {
  const [klub, setKlub] = useState<string | null>(null), [stan, setStan] = useState<Stan | null>(null);
  // miejscowości znane grze: wiersze mapy i siedziby drużyn (te bez wiersza — „brak danych”, bez kółka na mapie)
  const wszystkie = useMemo(() => { if (!wl) return []; const m = new Map<string, WpisMiejsca>(), poN = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k])), kl = (n: string) => poN.get(n) ?? ({ id: `map_${n}`, nazwa: n, miasto: "", poziom: 9 } as unknown as Klub);
    for (const x of miejscaMapy()) { const id = idM(x.woj, x.miejsce), g = polozenieMiejsca(x), kluby = x.kluby.map(kl), w: WpisMiejsca = { id, miejsce: x.miejsce, woj: x.woj, stan: x.stan, dane: x, druzyny: [] }; if (g) { const [X, Y] = rzut(g[0], g[1]); w.punkt = { id, k: kluby[0] ?? kl(""), liga: "", kat: kluby.length ? "2" : "B", ll: g, x: X, y: Y, dokl: "miejscowość", wSwiecie: false, miejsce: { nazwa: x.miejsce, woj: x.woj, stan: x.stan, kluby } }; } m.set(id, w); }
    for (const p of klubyMapy(s, "polska").punkty) { if (p.rodzic || !p.k.miasto) continue; const w = (p.k as { woj?: string }).woj, id = idM(w, p.k.miasto), e = m.get(id); if (e) { if (!e.druzyny.includes(p.k.nazwa)) e.druzyny.push(p.k.nazwa); } else m.set(id, { id, miejsce: p.k.miasto, woj: w, stan: "brak", druzyny: [p.k.nazwa] }); }
    return [...m.values()].sort(cmp); }, [s, wl]);
  const tu = useMemo(() => (woj === "polska" ? wszystkie : wszystkie.filter((x) => x.woj === woj)), [wszystkie, woj]);
  const legenda = useMemo(() => { const n = new Map<string, { klub: Klub; n: number }>(); for (const x of tu) for (const k of x.punkt?.miejsce?.kluby ?? x.dane?.kluby.map((q) => ({ id: `map_${q}`, nazwa: q }) as unknown as Klub) ?? []) { const e = n.get(k.nazwa); if (e) e.n++; else n.set(k.nazwa, { klub: k, n: 1 }); } return [...n.values()].sort((a, b) => b.n - a.n || a.klub.nazwa.localeCompare(b.klub.nazwa, "pl")); }, [tu]);
  const wpisy = useMemo(() => tu.filter((x) => (stan ? x.stan === stan : x.stan !== "brak") && (!klub || !!x.dane?.kluby.includes(klub))), [tu, stan, klub]), punkty = useMemo(() => wpisy.flatMap((x) => (x.punkt ? [x.punkt] : [])), [wpisy]), poId = useMemo(() => new Map(wszystkie.map((x) => [x.id, x])), [wszystkie]);
  return { punkty, wpisy, wszystkie, bezPunktu: wpisy.filter((x) => x.dane && !x.punkt).length, klub: klub && legenda.some((x) => x.klub.nazwa === klub) ? klub : null, setKlub, stan, setStan, legenda,
    znajdz: (id) => poId.get(id) ?? (id.startsWith("m||") ? { id, miejsce: Object.keys(MIASTA).find((n) => idM(undefined, n) === id) ?? id.slice(3), stan: "brak", druzyny: [] } : null),
    // w grupie herb klubu, który ma w niej najwięcej miejscowości
    przewaga: (l) => { const n = new Map<string, number>(); for (const p of l) for (const k of p.miejsce?.kluby ?? []) n.set(k.nazwa, (n.get(k.nazwa) ?? 0) + 1 / p.miejsce!.kluby.length); let naj = "", ile = 0; for (const [k, q] of n) if (q > ile) { naj = k; ile = q; } const k = l.flatMap((p) => p.miejsce?.kluby ?? []).find((q) => q.nazwa === naj); return k ? { ...l[0], k, miejsce: { ...l[0].miejsce!, kluby: [k] } } : l[0]; },
    obwodka: (p) => barwyM((p.miejsce?.kluby ?? []).map((k) => k.nazwa)) };
}

/** Kółko miejscowości: herb klubu, obwódka w jego barwach; podzielona — herby obok siebie i obwódka z dwóch barw; neutralna — szare. */
export function KrazekMiejsca({ p, x, y, r, wyb, na }: { p: PunktKlubu; x: number; y: number; r: number; wyb: boolean; na: () => void }) {
  const kl = p.miejsce!.kluby, ile = Math.min(kl.length, 3), [a, b] = barwyM(kl.map((k) => k.nazwa)), h = Math.round(r * 2 + 2), hb = kl.length > 1 ? h * 0.6 : h * 0.7, w = kl.length > 1 ? hb * ile + 12 + (kl.length > 3 ? 14 : 0) : h, dw = Math.max(44, w), dh = 44;
  return <Pressable onPress={na} accessibilityLabel={`${p.miejsce!.nazwa}: ${kl.map((k) => k.nazwa).join(", ") || "neutralne"}`} {...({ dataSet: { znacznik: "1" } } as object)} style={{ position: "absolute", left: x - dw / 2, top: y - dh / 2, width: dw, height: dh, alignItems: "center", justifyContent: "center" }}>
    <View style={{ width: w, height: h, borderRadius: h / 2, flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: kl.length ? "rgba(9,17,31,0.92)" : "rgba(120,136,156,0.85)", borderWidth: 2.5, borderColor: a, borderRightColor: b, borderBottomColor: b, ...web({ boxShadow: wyb ? "0 0 0 2.5px #ffffff, 0 3px 8px rgba(0,0,0,0.6)" : "0 0 0 1px rgba(6,12,22,0.7), 0 3px 8px rgba(0,0,0,0.55)" }) }}>
      {kl.slice(0, ile).map((k) => <Herb key={k.nazwa} klub={k} rozmiar={hb} />)}{kl.length > 3 ? <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900", fontFamily: CZCIONKA }}>+{kl.length - 3}</Text> : null}
    </View></Pressable>;
}
/** Znak na liście i w legendzie: kropka w barwach klubu albo dwóch klubów. */
const Kropka = ({ kluby }: { kluby: readonly string[] }) => { const [a, b] = barwyM(kluby); return <View style={{ width: 13, height: 13, borderRadius: 7, overflow: "hidden", flexDirection: "row", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" }}><View style={{ flex: 1, backgroundColor: a }} /><View style={{ flex: 1, backgroundColor: b }} /></View>; };

export function WyszukiwarkaMiejsc({ mk, wybierz }: { mk: MapaK; wybierz: (id: string) => void }) {
  const [q, setQ] = useState(""), sz = uproscNazwe(q), wyniki = useMemo(() => { if (sz.length < 2) return []; const l = mk.wszystkie.filter((x) => uproscNazwe(x.miejsce).includes(sz)), juz = new Set(l.map((x) => uproscNazwe(x.miejsce))), p = (x: WpisMiejsca) => (uproscNazwe(x.miejsce).startsWith(sz) ? 0 : 1) + (x.dane ? 0 : 0.5);
    for (const n of Object.keys(MIASTA)) if (uproscNazwe(n).startsWith(sz) && !juz.has(uproscNazwe(n))) l.push({ id: idM(undefined, n), miejsce: n, stan: "brak", druzyny: [] }); return l.sort((a, b) => p(a) - p(b) || cmp(a, b)).slice(0, 8); }, [sz, mk.wszystkie]);
  return <View style={{ marginBottom: 8 }}>
    <TextInput value={q} onChangeText={setQ} placeholder="Szukaj miejscowości…" placeholderTextColor={K.szary} accessibilityLabel="Szukaj miejscowości" style={{ color: K.tekst, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: K.linia, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 16, fontFamily: CZCIONKA }} />
    {wyniki.map((x) => <Pressable key={x.id} onPress={() => { setQ(""); wybierz(x.id); }} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderBottomWidth: 1, borderBottomColor: K.linia, paddingHorizontal: 6 }}><Kropka kluby={x.dane?.kluby ?? []} /><Text style={[st.tekst, { fontSize: 14, fontWeight: "700" }]}>{x.miejsce}</Text><Text style={[st.maly, { fontSize: 11, flex: 1 }]}>{x.woj ?? ""}</Text><Text style={[st.maly, { fontSize: 12 }]}>{x.dane?.kluby.length ? x.dane.kluby.slice(0, 2).join(", ") : NAZWA_STANU[x.stan]}</Text></Pressable>)}
    {sz.length > 1 && !wyniki.length ? <Text style={[st.maly, { marginTop: 6 }]}>Nie ma takiej miejscowości w grze.</Text> : null}
  </View>;
}

/** Karta na mapie: ten sam wygląd co karta klubu. */
export function KartaMiejscowosci({ s, w, wys, akcent, zamknij, pokazKlub, odMnie }: { s: StanGry; w: WpisMiejsca; wys: number; akcent: string; zamknij: () => void; pokazKlub: (id: string) => void; odMnie?: (ll: [number, number]) => number }) {
  const k = useMemo(() => kartaMiejsca(w.miejsce, w.woj, w.druzyny), [w]), id = (n: string) => Object.values(s.kluby).find((x) => x.nazwa === n)?.id, [a] = barwyM(k.kluby), stan = k.stan === "jeden" && w.dane?.niepelne ? "znany klub, mogą być też inni" : NAZWA_STANU[k.stan];
  const zn = (klub: string, l: string[]) => { const p = podzielPewne(null, klub, l); return [...p.pewne, ...p.niepewne.map((x) => `${x} (?)`)]; }, sa = k.relacje.some((r) => podzielPewne(null, r.klub, [...r.zgody, ...r.uklady, ...r.kosy]).niepewne.length > 0);
  const wiersz = (t: string, l: string[], kol: string) => (l.length ? <Text key={t} style={[st.maly, { fontSize: 12.5, marginTop: 3 }]}><Text style={{ color: kol, fontWeight: "800" }}>{t}: </Text>{l.slice(0, 12).join(", ")}{l.length > 12 ? ` i ${l.length - 12} innych` : ""}</Text> : null);
  return <View {...({ dataSet: { sterowanie: "1" } } as object)} style={{ position: "absolute", left: 8, right: 8, bottom: 8, maxHeight: wys - 16, padding: 12, borderRadius: 14, backgroundColor: "rgba(10,18,32,0.96)", borderWidth: 1, borderColor: k.kluby.length ? a : SZARY, ...web({ boxShadow: "0 8px 24px rgba(0,0,0,0.55)" }) }}>
    <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
      {k.kluby.length ? <View style={{ flexDirection: "row" }}>{k.kluby.slice(0, 3).map((n) => <Herb key={n} klub={(s.kluby[id(n) ?? ""] ?? { nazwa: n }) as never} rozmiar={k.kluby.length > 1 ? 36 : 52} />)}</View> : null}
      <View style={{ flex: 1 }}><Text numberOfLines={1} style={[st.tekst, { fontSize: 16, fontWeight: "900" }]}>{k.miejsce}</Text><Text numberOfLines={2} style={{ color: K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>{k.kluby.join(", ") || (k.stan === "brak" ? "Nie wiadomo, komu kibicuje" : "Żaden klub nie ma przewagi")}</Text><Text style={[st.maly, { fontSize: 12 }]}>{stan}{k.woj ? ` · woj. ${k.woj}` : ""}{w.punkt && odMnie ? ` · ~${odMnie(w.punkt.ll)} km` : ""}</Text></View>
      <View style={{ alignSelf: "flex-start" }}><PrzyciskZamknij onPress={zamknij} etykieta="Zamknij kartę miejscowości" rozmiar={44} /></View>
    </View>
    <ScrollView style={{ marginTop: 6 }} nestedScrollEnabled>
      {k.flaga ? wiersz("Flaga", [`„${k.flaga}”${k.kluby.some((n) => flagaPewna(n, k.flaga!)) ? "" : " (niepotwierdzona)"}`], akcent) : null}{wiersz("Fanklub", k.fankluby, akcent)}
      {k.relacje.map((r) => <View key={r.klub} style={{ marginTop: 3 }}>{k.relacje.length > 1 ? <Text style={[st.maly, { fontWeight: "800", fontSize: 12.5, color: K.tekst }]}>{r.klub}</Text> : null}{wiersz("Zgody", zn(r.klub, r.zgody), "#3fe08a")}{wiersz("Układy", zn(r.klub, r.uklady), "#5aa9ff")}{wiersz("Kosy", zn(r.klub, r.kosy), "#ff6b6b")}{wiersz("Dawne zgody i układy", r.dawne, K.szary)}</View>)}
      {sa ? <Text style={[st.maly, { fontSize: 11.5, marginTop: 3, color: K.szary }]}>(?) — relacja niepotwierdzona</Text> : null}
      {wiersz("Przyjaciele w pobliżu", k.przyjacieleBlisko.map((x) => `${x.klub} (${x.miejsce}, ${x.km} km)`), "#3fe08a")}
      {wiersz("Drużyny stąd", k.miejscowe.map((x) => (x.patron ? `${x.klub} (kibice sympatyzują z: ${x.patron})` : x.klub)), K.tekst)}
    </ScrollView>
    {k.kluby.some((n) => id(n)) ? <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>{k.kluby.filter((n) => id(n)).slice(0, 2).map((n) => <Pressable key={n} onPress={() => pokazKlub(id(n)!)} accessibilityRole="button" style={[st.chip, st.chipAktywny, { marginBottom: 0, marginRight: 0, minHeight: 44, flex: 1, alignItems: "center", justifyContent: "center" }]}><Text numberOfLines={1} style={{ color: K.naZlocie, fontWeight: "900", fontSize: 13, fontFamily: CZCIONKA }}>{n}</Text></Pressable>)}</View> : null}
  </View>;
}

/** Legenda: kluby z herbem i liczbą miejscowości w tym województwie; dotknięcie zostawia na mapie tylko ten klub. */
export function LegendaKlubow({ mk }: { mk: MapaK }) {
  const [wiecej, setWiecej] = useState(false), l = wiecej ? mk.legenda : mk.legenda.slice(0, 12);
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8, padding: 10, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: K.linia }}>
    {l.map(({ klub, n }) => { const akt = mk.klub === klub.nazwa, [a, b] = barwyM([klub.nazwa]); return <Pressable key={klub.nazwa} onPress={() => mk.setKlub(akt ? null : klub.nazwa)} accessibilityRole="button" accessibilityState={{ selected: akt }} accessibilityLabel={`${klub.nazwa}: ${n}`} style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 9, borderRadius: 22, borderWidth: 2, borderColor: a, borderRightColor: b, borderBottomColor: b, backgroundColor: akt ? "rgba(255,255,255,0.2)" : "rgba(9,17,31,0.7)", opacity: mk.klub && !akt ? 0.5 : 1 }}><Herb klub={klub} rozmiar={24} /><Text style={{ color: K.tekst, fontSize: 12, fontWeight: "700", fontFamily: CZCIONKA }}>{klub.nazwa}</Text><Text style={{ color: "#fff", fontSize: 13, fontWeight: "900", fontFamily: CZCIONKA }}>{n}</Text></Pressable>; })}
    {mk.legenda.length > 12 ? <Pressable onPress={() => setWiecej(!wiecej)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 10 }}><Text style={[st.maly, { fontWeight: "800" }]}>{wiecej ? "Pokaż mniej" : `Pokaż wszystkie (${mk.legenda.length})`}</Text></Pressable> : null}
  </View>;
}

export function ListaMiejscowosci({ mk, wyb, wybierz, zWoj }: { mk: MapaK; wyb: string | null; wybierz: (id: string) => void; zWoj: boolean }) {
  const [ile, setIle] = useState(25);
  return <View style={{ marginTop: 10 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>{([null, "podzielone", "neutralne", "miejscowy", "brak"] as (Stan | null)[]).map((x) => { const akt = mk.stan === x, t = x ? NAZWA_STANU[x] : "wszystkie z danymi"; return <Pressable key={t} onPress={() => { mk.setStan(x); setIle(25); }} accessibilityRole="button" accessibilityState={{ selected: akt }} style={[st.chip, { marginBottom: 0, marginRight: 6, minHeight: 44, justifyContent: "center", paddingVertical: 6, paddingHorizontal: 12 }, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: akt ? "800" : "600", fontFamily: CZCIONKA }}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text></Pressable>; })}</ScrollView>
    {mk.wpisy.slice(0, ile).map((x) => <Pressable key={x.id} onPress={() => wybierz(x.id)} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderBottomWidth: 1, borderBottomColor: K.linia, backgroundColor: x.id === wyb ? "rgba(255,255,255,0.08)" : undefined }}><Kropka kluby={x.dane?.kluby ?? []} /><View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 14, fontWeight: "700" }]}>{x.miejsce}</Text>{zWoj ? <Text style={[st.maly, { fontSize: 11 }]}>{x.woj ?? ""}</Text> : null}</View><Text style={[st.maly, { fontSize: 12.5, maxWidth: "58%", textAlign: "right" }]}>{x.dane?.kluby.length ? x.dane.kluby.join(", ") : NAZWA_STANU[x.stan]}</Text></Pressable>)}
    {mk.wpisy.length > ile ? <Pressable onPress={() => setIle(ile + 50)} accessibilityRole="button" style={[st.chip, { alignSelf: "center", marginTop: 8, minHeight: 44, justifyContent: "center" }]}><Text style={st.tekst}>Pokaż więcej ({mk.wpisy.length - ile})</Text></Pressable> : null}
    {!mk.wpisy.length ? <Text style={[st.maly, { marginTop: 6 }]}>Nic do pokazania.</Text> : null}
  </View>;
}
