// Ekran „Świat reprezentacji” (ładowany leniwie z ekranu Reprezentacji): wszystkie rozgrywki FIFA i konfederacji (tabele, drabinki,
// zasady, historia i ciekawostki; źródła wyłącznie w kodzie — zasada gry: bez źródeł w UI), ranking FIFA mężczyzn (formuła SUM) i kobiet, terminarz świata, archiwum zwycięzców, powołania zawodników
// gry przez inne federacje, ciekawostki (hymny, bilans Polski, KWR, Narodowy, Arłamów, przynależność). Wyniki rzeczywiste
// z przyszłości (względem daty gry) są ukryte.
import { useMemo, useState, type ReactNode } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { dataGry } from "../../engine/extranet";
import { emblematRozgrywek } from "../../engine/generatorReprezentacji";
import type { RodzajR } from "../../engine/generatorReprezentacji/typy";
import {
  FAKTY, NAZWA_KONF, PO_KODZIE, nazwaRz, PRZYNALEZNOSC, bilansZPolska, dataSlownie, edycjeSwiata, hymnKraju, nazwaKraju, podrozKadry, rankingSwiata,
  stanSwiata, tabelaGrupyS, terminarzSwiata, wynikZnany, turniejeU15, sedziaU15, dataKr, type Edycja, type MeczS,
} from "../../engine/generatorSwiataReprezentacji";
import { IkonaLubEmoji } from "../Ikona";
import { PustyStan } from "../komponenty";
import { K, st } from "../styl";
import { M } from "../motyw";
import { FlagaKraju } from "./FlagaKraju";
import { MeczSwiata } from "./MeczSwiata";
import { GospodarzeTurniejow } from "./GospodarzeTurniejow";
import { WierszKadrowicza } from "./WierszKadrowicza";
import { LogoEdycji, logoSwiata } from "./NaszywkiMeczuR";
import { TozsamoscSwiata } from "./TozsamoscEdycjiR";
import { ProfilZawodnika } from "../ProfilZawodnika";
import { dec } from "../format";

type Zak = "rozgrywki" | "gospodarze" | "ranking" | "terminarz" | "u15" | "archiwum" | "powolania" | "ciekawostki";
const ZAK: [Zak, string, string][] = [["rozgrywki", "Rozgrywki", "🏆"], ["gospodarze", "Gospodarze", "🏟"], ["ranking", "Ranking FIFA", "🌍"], ["terminarz", "Terminarz", "📅"], ["u15", "Kadry U-15", "🌱"], ["archiwum", "Archiwum", "📖"], ["powolania", "Powołania", "📋"], ["ciekawostki", "Ciekawostki", "💡"]];
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Emblemat rozgrywek (generator reprezentacji — te same naszywki co przy meczach Polski) dla rozgrywek UEFA/FIFA. */
const RODZAJ: [RegExp, RodzajR][] = [[/^ms\d/, "MS"], [/^euro\d/, "EURO"], [/^ln\d/, "LN"], [/^eleuro/, "EL_EURO"], [/^elms/, "EL_MS"], [/^meu21/, "ME_U21"], [/^msu20/, "MS_U20"], [/^meu19/, "ME_U19"], [/^meu17/, "ME_U17"], [/^msu17/, "MS_U17"]];

function Chip({ t, aktywny, onPress }: { t: string; aktywny: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[st.chip, { marginRight: 6, marginBottom: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: K.linia, backgroundColor: K.karta2 }, aktywny && st.chipAktywny]}>
    <Text style={[{ color: K.tekst, fontSize: 13, fontWeight: "700" }, aktywny && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}
function Naglowek({ ikona, t }: { ikona: string; t: string }) {
  return <View style={[st.wiersz, { gap: 8, marginBottom: 6 }]}><IkonaLubEmoji znak={ikona} rozmiar={18} /><Text style={st.naglowek}>{t}</Text></View>;
}
const Kraj = ({ kod, pl }: { kod: string; pl?: boolean }) => <View style={[st.wiersz, { gap: 6, flexShrink: 1 }]}>
  <FlagaKraju kraj={nazwaRz(kod)} kod={kod} wys={14} />
  <Text style={[st.tekst, { fontSize: 13.5, fontWeight: pl ? "900" : "400", color: pl ? M.akcent : K.tekst, flexShrink: 1 }]} numberOfLines={1}>{nazwaKraju(kod)}</Text>
</View>;

export function SwiatReprezentacji({ s }: { s: StanGry }) {
  const [zak, setZak] = useState<Zak>("rozgrywki");
  const [ed, setEd] = useState<string | null>(null);
  const [kobiet, setKobiet] = useState(false);
  const [ile, setIle] = useState(50);
  const [otw, setOtw] = useState<string | null>(null); // rozwinięta karta meczu (stroje, naszywki, sędziowie, stadion 3D, pogoda/światło)
  const [meczeGr, setMeczeGr] = useState(false);
  const [profil, setProfil] = useState<string | null>(null); const [, setT] = useState(0);
  const dzis = isoD(dataGry(s));
  const sw = stanSwiata(s);
  const edycje = useMemo(() => edycjeSwiata(s), [s, sw.dzien]);

  const wiersz = (m: MeczS, i: number, e?: Edycja) => {
    const zn = wynikZnany(m, dzis); const pl = m.a === "POL" || m.b === "POL"; const klucz = `${e?.id}|${m.d}|${m.a}|${m.b}`;
    return <Pressable key={`${m.d}${m.a}${m.b}${i}`} onPress={() => e && setOtw(otw === klucz ? null : klucz)} style={{ paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }}>
      <View style={[st.wiersz, { gap: 6 }]}>
        <View style={{ flex: 1 }}><Kraj kod={m.a} pl={m.a === "POL"} /></View>
        <Text style={[st.tekst, { fontSize: 14, fontWeight: "800", minWidth: 54, textAlign: "center" }]}>{zn ? `${m.ga}:${m.gb}` : "–:–"}</Text>
        <View style={{ flex: 1, alignItems: "flex-end" }}><Kraj kod={m.b} pl={m.b === "POL"} /></View>
      </View>
      <Text style={[st.maly, { fontSize: 11.5 }]}>{dataSlownie(m.d)} · {m.f}{zn && m.dg ? " · po dogrywce" : ""}{zn && m.k ? ` · karne ${m.k[0]}:${m.k[1]}` : ""}{m.st ? ` · ${m.st}` : ""}{m.w ? ` · widzów: ${m.w.toLocaleString("pl-PL")}` : ""}{pl && m.pl ? " · mecz kadry PZPN" : ""}</Text>
      {e && otw === klucz ? <MeczSwiata s={s} e={e} m={m} dzis={dzis} /> : null}
    </Pressable>;
  };
  const tabelaW = (e: Edycja, g: string) => {
    const t = tabelaGrupyS(e, g); const znane = e.mecze.filter((m) => m.ga != null && m.d > dzis).length === 0;
    return <View key={g} style={{ marginBottom: 8 }}>
      <Text style={[st.maly, { fontWeight: "800" }]}>{e.grupy.length > 1 ? `Grupa ${g}` : "Tabela"}{!znane ? " (stan na dziś)" : ""}</Text>
      {t.map((w, i) => <View key={w.d} style={[st.wiersz, { paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: K.linia }]}>
        <Text style={[st.maly, { width: 20 }]}>{i + 1}.</Text><View style={{ flex: 1 }}><Kraj kod={w.d} pl={w.d === "POL"} /></View>
        {[w.m, w.w, w.r, w.p].map((x, j) => <Text key={j} style={[st.tekst, { width: 24, textAlign: "center", fontSize: 12.5 }]}>{x}</Text>)}
        <Text style={[st.tekst, { width: 46, textAlign: "center", fontSize: 12.5 }]}>{w.bz}:{w.bs}</Text>
        <Text style={[st.tekst, { width: 26, textAlign: "center", fontSize: 12.5, fontWeight: "900" }]}>{w.pkt}</Text>
      </View>)}
    </View>;
  };

  let tresc: ReactNode = null;
  if (zak === "rozgrywki") {
    const e = ed ? sw.edycje[ed] : undefined;
    if (!e) tresc = <View style={st.karta}>
      <Naglowek ikona="🏆" t="Rozgrywki reprezentacji na świecie" />
      {edycje.length ? edycje.map((x) => { const r = RODZAJ.find(([re]) => re.test(x.id))?.[1]; return <Pressable key={x.id} onPress={() => setEd(x.id)} style={[st.wiersz, { gap: 8, minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia }]}>
        {logoSwiata(s, x) ? <LogoEdycji o={logoSwiata(s, x)} wys={30} /> : r ? <Image source={{ uri: emblematRozgrywek(r) }} style={{ width: 22, height: 26 }} /> : <IkonaLubEmoji znak={x.def === "turniej" ? "🏆" : "📊"} rozmiar={18} />}
        <View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 14 }]}>{x.nazwa}</Text>
          <Text style={st.maly}>{x.konf in NAZWA_KONF ? NAZWA_KONF[x.konf as keyof typeof NAZWA_KONF] : x.konf} · {x.stan === "koniec" ? `zakończone${x.mistrz ? ` — ${nazwaKraju(x.mistrz)}` : ""}` : "w toku"}{x.orient ? " · format/termin orientacyjny" : ""}</Text></View>
      </Pressable>; }) : <PustyStan maly ikona="🏆" tytul="Świat jeszcze się nie rozkręcił" podpowiedz="Rozgrywki pojawiają się w dniu losowania." />}
    </View>;
    else {
      const ko = e.mecze.filter((m) => m.ko || m.dw || !e.grupy.some((g) => g.d.includes(m.a) && g.d.includes(m.b)));
      const grupy = e.grupy.length > 16 ? e.grupy.filter((g) => g.d.includes("POL")).concat(e.grupy.filter((g) => !g.d.includes("POL")).slice(0, 12)) : e.grupy;
      tresc = <View style={st.karta}>
        <Pressable onPress={() => setEd(null)} style={{ minHeight: 36, justifyContent: "center" }}><Text style={[st.maly, { color: K.niebieski }]}>‹ wszystkie rozgrywki</Text></Pressable>
        <Naglowek ikona="🏆" t={e.nazwa} />
        <View style={{ alignItems: "center", marginBottom: 6 }}><LogoEdycji o={logoSwiata(s, e)} wys={120} /></View>
        <TozsamoscSwiata s={s} e={e} />
        {e.mistrz && <Text style={[st.tekst, { color: M.akcent, marginBottom: 6 }]}>Zwycięzca: {nazwaKraju(e.mistrz)}{e.finalista ? ` · finał z ${nazwaKraju(e.finalista)}` : ""}{e.trzeci ? ` · 3. miejsce: ${nazwaKraju(e.trzeci)}` : ""}</Text>}
        {e.awans && !e.mistrz && e.stan === "koniec" && <Text style={[st.maly, { marginBottom: 6 }]}>Awans: {e.awans.map(nazwaKraju).join(", ")}</Text>}
        {e.losowanie && <Text style={[st.maly, { marginBottom: 6 }]}>Losowanie: {dataSlownie(e.losowanie.data)}{e.losowanie.miejsce ? ` (${e.losowanie.miejsce})` : ""}</Text>}
        {grupy.map((g) => tabelaW(e, g.n))}
        {ko.length > 0 && <><Naglowek ikona="⚽" t="Faza pucharowa / baraże" />{ko.slice(-40).map((m, i) => wiersz(m, i, e))}</>}
        {e.mecze.length > ko.length && <Pressable onPress={() => setMeczeGr(!meczeGr)} style={{ minHeight: 36, justifyContent: "center" }}><Text style={[st.maly, { color: K.niebieski }]}>{meczeGr ? "▾ ukryj" : "▸ pokaż"} mecze fazy grupowej / ligowej ({e.mecze.length - ko.length})</Text></Pressable>}
        {meczeGr && e.mecze.filter((m) => !ko.includes(m)).slice(0, 200).map((m, i) => wiersz(m, i, e))}
        <Text style={[st.maly, { fontSize: 11.5, color: K.szary, marginTop: 4 }]}>Dotknij meczu: stroje z naszywką rozgrywek, sędziowie, stadion w 3D, pogoda i światło.</Text>
        <Naglowek ikona="📜" t="Regulamin, historia i ciekawostki" />
        {e.zasady.map((z, i) => <Text key={i} style={[st.maly, { fontSize: 12, marginTop: 2 }]}>• {z}</Text>)}
      </View>;
    }
  } else if (zak === "gospodarze") {
    tresc = <GospodarzeTurniejow s={s} />;
  } else if (zak === "ranking") {
    const r = rankingSwiata(s, kobiet); const pl = r.find((x) => x[0] === "POL"); const pub = sw.publikacje[sw.publikacje.length - 1];
    tresc = <View style={st.karta}>
      <View style={[st.wiersz, { marginBottom: 4 }]}><Chip t="Mężczyźni" aktywny={!kobiet} onPress={() => setKobiet(false)} /><Chip t="Kobiety" aktywny={kobiet} onPress={() => setKobiet(true)} /></View>
      <Naglowek ikona="🌍" t={`Ranking FIFA ${kobiet ? "kobiet" : "mężczyzn"} — bieżący (formuła SUM)`} />
      {pl && <Text style={[st.tekst, { color: M.akcent, marginBottom: 6 }]}>Polska: {pl[2]}. miejsce · {dec(pl[1], 2)} pkt{!kobiet && pl[3] ? ` (${pl[3] > 0 ? "▲" : "▼"} ${Math.abs(pl[3])} od publikacji ${pub ? dataSlownie(pub.data) : ""})` : ""}</Text>}
      {r.slice(0, ile).map(([k, p, m, zm]) => <View key={k} style={[st.wiersz, { paddingVertical: 3, borderTopWidth: 1, borderTopColor: K.linia }]}>
        <Text style={[st.maly, { width: 34 }]}>{m}.</Text><View style={{ flex: 1 }}><Kraj kod={k} pl={k === "POL"} /></View>
        <Text style={[st.maly, { width: 40, textAlign: "right", color: zm > 0 ? K.zielony : zm < 0 ? K.czerwony : K.szary }]}>{zm > 0 ? `▲${zm}` : zm < 0 ? `▼${-zm}` : "–"}</Text>
        <Text style={[st.tekst, { width: 74, textAlign: "right", fontSize: 13 }]}>{dec(p, 2)}</Text>
      </View>)}
      {ile < r.length && <Pressable onPress={() => setIle(ile + 50)} style={[st.przyciskMaly, { marginTop: 8 }]}><Text style={st.przyciskMalyTekst}>Pokaż kolejne 50</Text></Pressable>}
      <Text style={[st.maly, { fontSize: 12, marginTop: 8 }]}>P = P(przed) + I·(W − We), We = 1/(10^(−dr/600)+1). I: 5/10 towarzyski (poza/w oknie), 15 LN, 25 eliminacje i fazy pucharowe LN, 35/40 turnieje konfederacji, 50/60 MŚ. Karne: 0,75/0,5. Porażka w fazie pucharowej turnieju nie odbiera punktów.</Text>
    </View>;
  } else if (zak === "terminarz") {
    const t = terminarzSwiata(s, dzis, 21);
    tresc = <View style={st.karta}><Naglowek ikona="📅" t="Najbliższe 3 tygodnie — kadry A" />
      {t.length ? t.slice(0, 80).map(({ e, m }, i) => <View key={i}><Text style={[st.maly, { fontSize: 11, marginTop: 4 }]}>{e.skrot}</Text>{wiersz(m, i, e)}</View>) : <PustyStan maly ikona="📅" tytul="Brak meczów reprezentacji" podpowiedz="Mecze kadr grane są w oknach FIFA i w turniejach finałowych." />}
    </View>;
  } else if (zak === "u15") {
    // P5 (punkt 55): kadry U-15 całego świata — turnieje rozwojowe UEFA i mecze towarzyskie w oknach sezonu
    const tur = turniejeU15(s, sw, dzis).filter((x) => x.mecze.some((m) => m.d <= dzis));
    tresc = <View style={st.karta}><Naglowek ikona="🌱" t="Kadry U-15 — sezon" />
      <Text style={[st.maly, { marginBottom: 6 }]}>Każda federacja ma kadrę U-15. W Europie grają turnieje rozwojowe UEFA (cztery drużyny, każdy z każdym, u gospodarza), na innych kontynentach — mecze towarzyskie. Bez tabel o tytuł: liczą się minuty dla całej kadry.</Text>
      {tur.length ? tur.slice(0, 60).map((x) => <View key={x.id} style={{ marginTop: 6 }}>
        <Text style={[st.maly, { fontWeight: "800" }]}>{x.nazwa}{x.gosp && x.rodzaj === "rozwojowy" ? ` · gospodarz: ${nazwaKraju(x.gosp)}` : ""}</Text>
        {x.mecze.filter((m) => m.d <= dzis).map((m) => <View key={m.id} style={[st.wiersz, { gap: 6, paddingVertical: 2 }]}><Text style={[st.maly, { width: 44 }]}>{dataKr(m.d)}</Text><Kraj kod={m.a} /><Text style={[st.maly, { fontWeight: "800" }]}>{m.ga}:{m.gb}</Text><Kraj kod={m.b} />{sedziaU15(x, m) ? <Text style={[st.maly, { flex: 1, fontSize: 11, textAlign: "right" }]} numberOfLines={1}>🧑‍⚖️ {sedziaU15(x, m)}</Text> : null}</View>)}
      </View>) : <PustyStan maly ikona="🌱" tytul="Kadry U-15 jeszcze nie grały" podpowiedz="Mecze U-15 rozgrywane są w oknach: wrzesień/październik, marzec i czerwiec." />}
    </View>;
  } else if (zak === "archiwum") {
    const a = [...sw.archiwum].sort((x, y) => y.rok - x.rok || x.nazwa.localeCompare(y.nazwa));
    tresc = <View style={st.karta}><Naglowek ikona="📖" t="Archiwum zwycięzców" />
      {a.slice(0, 120).map((x, i) => <View key={i} style={[st.wiersz, { gap: 8, paddingVertical: 3, borderTopWidth: 1, borderTopColor: K.linia }]}>
        <Text style={[st.maly, { width: 40 }]}>{x.rok}</Text><Text style={[st.maly, { flex: 1 }]} numberOfLines={1}>{x.nazwa}</Text>
        <Kraj kod={x.mistrz} pl={x.mistrz === "POL"} />{x.wynik ? <Text style={[st.maly, { fontSize: 11.5 }]}>{x.wynik}</Text> : null}
      </View>)}
    </View>;
  } else if (zak === "powolania") {
    const lista = sw.powolania.filter((p) => p.do >= dzis).sort((a, b) => a.od.localeCompare(b.od)).slice(0, 80);
    tresc = <View style={st.karta}><Naglowek ikona="📋" t="Zawodnicy z polskich lig w kadrach innych federacji" />
      <Text style={[st.maly, { marginBottom: 6 }]}>Powołanie zależy od siły kraju (ranking FIFA) — reprezentant Bahamów może grać nawet w IV lidze. Kadry A: obowiązkowe zwolnienie w oknach FIFA i na turnieje, kadry młodzieżowe — za zgodą klubu.</Text>
      {lista.length ? lista.map((p, i) => { const z = s.zawodnicy[p.id]; if (!z) return null; const moj = z.klubId === s.mojKlub; return <View key={i}>
        <WierszKadrowicza s={s} imie={z.imie} nazwisko={z.nazwisko} klub={z.klubId ? s.kluby[z.klubId]?.nazwa : null} wyrozniony={moj} onPress={() => setProfil(z.id)}
          lewy={<FlagaKraju kraj={nazwaRz(p.kraj)} kod={p.kraj} wys={14} />}
          prawy={<Text style={[st.maly, { fontSize: 11.5, textAlign: "right" }]}>{nazwaKraju(p.kraj)}{p.kat === "A" ? "" : ` ${p.kat.replace("U", "U-")}`}{"\n"}{dataSlownie(p.od)}</Text>} />
      </View>; }) : <PustyStan maly ikona="📋" tytul="Brak bieżących powołań" podpowiedz="Federacje ogłaszają powołania ok. 10 dni przed oknem FIFA." />}
    </View>;
  } else {
    const rywale = Object.keys(sw.bilans).filter((k) => k.includes("POL")).map((k) => k.replace("POL", "").replace("|", "")).slice(0, 30);
    tresc = <>
      <View style={st.karta}><Naglowek ikona="💡" t="Ciekawostki i przepisy" />
        {FAKTY.map((f, i) => <View key={i} style={{ marginBottom: 6 }}><Text style={[st.tekst, { fontSize: 13.5 }]}>{f.t}</Text></View>)}
        <Text style={[st.maly, { fontWeight: "800", marginTop: 6 }]}>Przynależność reprezentacyjna (FIFA)</Text>
        {PRZYNALEZNOSC.map((t, i) => <Text key={i} style={[st.maly, { fontSize: 12.5 }]}>{t}</Text>)}
      </View>
      <View style={st.karta}><Naglowek ikona="🏟" t="Bilans Polski w grze i hymny rywali" />
        {rywale.length ? rywale.map((k) => { const b = bilansZPolska(s, k); return b && <View key={k} style={[st.wiersz, { gap: 8, paddingVertical: 3, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <View style={{ flex: 1 }}><Kraj kod={k} /><Text style={[st.maly, { fontSize: 11 }]} numberOfLines={1}>hymn: „{hymnKraju(k) || "—"}”{PO_KODZIE[k] ? ` · ${PO_KODZIE[k].konf}` : ""}</Text></View>
          <Text style={[st.maly, { fontSize: 12.5 }]}>{b.m} m. · {b.w}-{b.r}-{b.p} · {b.bz}:{b.bs}</Text></View>; }) : <Text style={st.maly}>Jeszcze bez meczów Polski w grze.</Text>}
      </View>
    </>;
  }

  return <View style={{ marginTop: 6 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>{ZAK.map(([k, t]) => <Chip key={k} t={t} aktywny={zak === k} onPress={() => { setZak(k); setEd(null); }} />)}</ScrollView>
    {tresc}
    <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
  </View>;
}
