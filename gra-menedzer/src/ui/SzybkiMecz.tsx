// Tryb „Szybki mecz”: dowolne dwie drużyny (Ekstraklasa → klasa C, 10 województw), mecz na żywo w 3D z całą otoczką
// (przedmecz, kibice, oprawy, ochrona), opcjonalnie jak w pucharze (dogrywka i karne). Nie wpływa na karierę.
import { useMemo, useRef, useState } from "react";
import { SCIEZKI } from "../data/sciezki";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { nowaGra } from "../engine/swiat";
import { rozpocznijKariere } from "../engine/sezon";
import type { MeczLive } from "../engine/meczNaZywo";
import type { StanGry } from "../engine/types";
import { Herb } from "./Herb";
import { MeczNaZywo, zapisanyMecz } from "./MeczNaZywo";
import { CZCIONKA, K, plyta3D, st } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { dec } from "./format";
import { BelkaEkranu } from "./ds/naglowki";
import { WyborRegionu } from "./WyborRegionu";
import { SzybkiMeczReprezentacji } from "./SzybkiMeczReprezentacji";
import { ChipIkony, PrzyciskMenu, TablicaMeczu } from "./ds/ekranyGry";
import { TytulSekcji } from "./ds/ekrany";
import { Ikona } from "./Ikona";
import { KOL, ODST, PROM } from "./ds/tokeny";
import { akcentA, M } from "./motyw";

export function SzybkiMecz({ onWstecz }: { onWstecz: () => void }) {
  // świat gry per region (podokręg) — prawdziwe kluby od Ekstraklasy po B-klasę z oryginalnymi herbami; tworzony na żądanie
  const swiaty = useRef(new Map<number, StanGry>());
  const ziarnoQ = useRef(0); // P43 (sesja 2): szybki mecz to nie kariera — każde „Graj” losuje nowe ziarno (jak dotąd)
  const [region, setRegion] = useState(() => Math.max(0, SCIEZKI.findIndex((x) => x.nazwa.startsWith("Pomorskie"))));
  const swiat = (i: number) => { let w = swiaty.current.get(i); if (!w) { w = nowaGra("Trener", SCIEZKI[i]); swiaty.current.set(i, w); } return w; };
  const s = useMemo(() => swiat(region), [region]);
  const [domR, setDomR] = useState<number>(region), [goscR, setGoscR] = useState<number>(region);
  const [gra, setGra] = useState<StanGry | null>(null);
  const [liga, setLiga] = useState<number>(0);
  const [szukaj, setSzukaj] = useState("");
  const [dom, setDom] = useState<string | null>(null);
  const [gosc, setGosc] = useState<string | null>(null);
  const [puchar, setPuchar] = useState(false);
  const [gram, setGram] = useState<[string, string] | null>(null);
  const [wynik, setWynik] = useState<MeczLive | null>(null);
  const [rodzaj, setRodzaj] = useState<"kluby" | "kadry">("kluby"); // kluby albo reprezentacje
  const kluby = useMemo(() => {
    const f = szukaj.trim().toLowerCase();
    const wszystkie = f ? Object.values(s.kluby).filter((k) => k.nazwa.toLowerCase().includes(f) || k.miasto.toLowerCase().includes(f)) : (s.ligi[liga]?.kluby ?? []).map((id) => s.kluby[id]);
    return wszystkie.filter(Boolean).slice(0, 60);
  }, [liga, szukaj, s]);
  const wybierz = (id: string) => { if (!dom || (dom && gosc)) { setDom(id); setDomR(region); setGosc(null); } else if (id !== dom || goscR !== region) { setGosc(id); setGoscR(region); } };
  const start = () => { if (dom && gosc) startPara(dom, domR, gosc, goscR); };
  const startPara = (dom: string, domR: number, gosc: string, goscR: number) => {
    const w = swiat(domR); let g = gosc;
    if (goscR !== domR) { // drużyna z innego regionu — „dowozimy” ją (kopia klubu i zawodników z nowymi id)
      const src = swiat(goscR), k = src.kluby[gosc], nowyId = `q_${gosc}_${Date.now() % 100000}`;
      const mapa = new Map<string, string>();
      for (const zid of k.zawodnicy) { const z = src.zawodnicy[zid]; if (!z) continue; const nid = `q_${zid}_${nowyId}`; mapa.set(zid, nid); w.zawodnicy[nid] = { ...JSON.parse(JSON.stringify(z)), id: nid, klubId: nowyId }; }
      w.kluby[nowyId] = { ...JSON.parse(JSON.stringify(k)), id: nowyId, zawodnicy: k.zawodnicy.map((x) => mapa.get(x)!).filter(Boolean) };
      g = nowyId;
    }
    rozpocznijKariere(w, dom); // „Twoja” drużyna = gospodarz (sterujesz nią w meczu)
    w.samouczekZrobiony = true; // 1.19 C: szybki mecz to nie kariera — bez samouczka „Witaj, trenerze!” nad sceną
    w.okres = undefined;
    ziarnoQ.current = Math.floor(Math.random() * 4294967296) >>> 0;
    setGra(w); setWynik(null); setGram([dom, g]);
  };
  // Po powrocie z meczu pojawia się wskazówka dla wybranej pary w tym samym regionie.
  const doWznowienia = !gram && !wynik && dom && gosc && domR === goscR && gra && gra.mojKlub === dom
    ? zapisanyMecz(gra, [dom, gosc])?.m : undefined;
  // strona zestawienia (ds/ekranyGry TablicaMeczu): herb albo pusta tarcza „wybierz”, nazwa, liga
  const strona = (id: string | null, r: number, rola: string) => { const k = id ? swiat(r).kluby[id] : null; return {
    znak: k ? <Herb klub={k} rozmiar={52} /> : <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderStyle: "dashed" as const, borderColor: akcentA(0.6), backgroundColor: akcentA(0.08) }}><Ikona nazwa={rola === "gospodarz" ? "dom" : "autobus"} rozmiar={24} kolor={M.akcent} /></View>,
    nazwa: k ? k.nazwa : `wybierz — ${rola}`, podpis: k ? nazwaLigi(swiat(r).ligi[k.poziom - 1]?.nazwa) : undefined, moj: !!k && rola === "gospodarz",
  }; };

  return (
    <View style={{ flex: 1, backgroundColor: K.tlo }}>
      <BelkaEkranu tytul="Szybki mecz" ikona="⚡" podtytul="Dowolne dwie drużyny — mecz na żywo w 3D. Bez wpływu na karierę." onWstecz={onWstecz} />
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 10 }}>
          {([["kluby", "stadion", "Kluby"], ["kadry", "globus", "Reprezentacje"]] as const).map(([r, ik, n]) => <ChipIkony key={r} ikona={ik} tekst={n} aktywny={rodzaj === r} onPress={() => setRodzaj(r)} styl={{ marginBottom: 0 }} />)}
        </View>
        {rodzaj === "kadry" ? <SzybkiMeczReprezentacji s={s} /> : <>
        <TablicaMeczu wKarcie nadtytul={puchar ? "Mecz pucharowy" : "Mecz towarzyski"} dom={strona(dom, domR, "gospodarz")} gosc={strona(gosc, goscR, "gość")}
          podtytul={!dom ? "Dotknij drużyny gospodarzy na liście poniżej (nią sterujesz)." : !gosc ? "Teraz drużyna gości." : "Gotowe — możesz zmienić wybór, dotykając innej drużyny."} />
        <Pressable onPress={() => setPuchar(!puchar)} accessibilityRole="checkbox" accessibilityState={{ checked: puchar }}
          style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, marginTop: ODST.s, paddingHorizontal: ODST.m, borderRadius: PROM.m, borderWidth: 1, borderColor: puchar ? M.akcent : KOL.linia, backgroundColor: puchar ? akcentA(0.1) : KOL.pow1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
          <View style={{ width: 24, height: 24, borderRadius: 7, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: puchar ? M.akcent : KOL.liniaMocna, backgroundColor: puchar ? M.akcent : "transparent" }}>{puchar ? <Ikona nazwa="zaznacz" rozmiar={16} kolor={KOL.naAkcencie} grubosc={3} /> : null}</View>
          <Text style={[st.tekst, { flex: 1, fontSize: 13.5 }]}>Mecz pucharowy — przy remisie dogrywka i rzuty karne</Text>
        </Pressable>
        <View style={{ opacity: dom && gosc ? 1 : 0.45 }} pointerEvents={dom && gosc ? "auto" : "none"}>
          <PrzyciskMenu glowny ikona="pilka" tytul={doWznowienia ? "Wznów mecz" : "Graj mecz"} podpis={doWznowienia ? "Zapis z " + doWznowienia.min + ". minuty" : "Na żywo w 3D: przedmecz, kibice, oprawa"} prawy="▶" onPress={start} />
        </View>
        <TytulSekcji tytul="Region (województwo / podokręg)" styl={{ marginHorizontal: 0, marginBottom: ODST.s }} />
        <WyborRegionu region={region} onWybierz={(i) => { setRegion(i); setLiga(0); }} />
        <TextInput value={szukaj} onChangeText={setSzukaj} placeholder="Szukaj klubu lub miasta…" placeholderTextColor={K.szary} style={[st.input, { marginTop: 12 }]} />
        {!szukaj && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
          {s.ligi.map((l, i) => <Pressable key={i} onPress={() => setLiga(i)} accessibilityRole="tab" accessibilityState={{ selected: liga === i }} style={[st.chip, { marginBottom: 0 }, liga === i && st.chipAktywny]}><Text style={{ color: liga === i ? K.naZlocie : K.tekst, fontSize: 12.5 }}>{nazwaLigi(l.nazwa)}</Text></Pressable>)}
        </View>}
        <TytulSekcji tytul={szukaj ? "Wyniki wyszukiwania" : "Drużyny"} licznik={kluby.length} styl={{ marginHorizontal: 0, marginBottom: ODST.xs }} />
        {kluby.map((k) => { const jestD = k.id === dom && domR === region, jestG = k.id === gosc && goscR === region; return (
          <Pressable key={k.id} onPress={() => wybierz(k.id)} accessibilityRole="button" accessibilityLabel={`Wybierz drużynę ${k.nazwa}`}
            style={({ pressed }) => [st.wiersz, { gap: 10, paddingVertical: 7, paddingHorizontal: 6, minHeight: 52, borderBottomWidth: 1, borderBottomColor: K.linia, borderRadius: jestD || jestG ? PROM.s : 0, backgroundColor: jestD || jestG ? akcentA(0.12) : pressed ? "rgba(255,255,255,0.04)" : "transparent" }]}>
            <Herb klub={k} rozmiar={30} />
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={[st.tekst, { fontSize: 13.5, fontWeight: jestD || jestG ? "800" : "600" }]}>{k.nazwa}</Text><Text numberOfLines={1} style={st.maly}>{k.miasto} · {nazwaLigi(s.ligi[k.poziom - 1]?.nazwa)}</Text></View>
            {jestD || jestG ? <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, minHeight: 26, borderRadius: PROM.pelny, backgroundColor: akcentA(0.16), borderWidth: 1, borderColor: M.akcentBrzeg }}>
              <Ikona nazwa={jestD ? "dom" : "autobus"} rozmiar={14} kolor={M.akcent} /><Text style={{ color: M.akcent, fontSize: 11, fontWeight: "900" }}>{jestD ? "GOSP." : "GOŚĆ"}</Text></View>
              : <Text style={{ color: K.akcent, fontSize: 18, fontWeight: "900" }}>›</Text>}
          </Pressable>); })}
        </>}
      </ScrollView>
      {gram && gra && <MeczNaZywo s={gra} para={gram} opcje={{ ziarno: ziarnoQ.current, towarzyski: !puchar }} puchar={puchar ? { nazwa: "Szybki mecz — puchar", dogrywka: true, neutralny: false } : undefined}
        onAnuluj={() => setGram(null)} onKoniec={(m) => { setGram(null); setWynik(m); }} />}
      <Modal visible={!!wynik} transparent animationType="fade" onRequestClose={() => setWynik(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 24 }}>
          {wynik && <View style={[st.karta, { marginHorizontal: 0 }]}>
            {gra && <TablicaMeczu wKarcie styl={{ marginTop: 0 }} nadtytul="Koniec meczu" wynik={[wynik.gd, wynik.gg]} wynikPodpis={wynik.karne ? "PO KARNYCH" : "KONIEC"}
              dom={{ znak: <Herb klub={gra.kluby[wynik.dom.klubId]} rozmiar={46} />, nazwa: gra.kluby[wynik.dom.klubId]?.nazwa ?? "", moj: true }}
              gosc={{ znak: <Herb klub={gra.kluby[wynik.gosc.klubId]} rozmiar={46} />, nazwa: gra.kluby[wynik.gosc.klubId]?.nazwa ?? "" }} />}
            {wynik.karne && <Text style={[st.tekst, { textAlign: "center" }]}>Karne {wynik.karne.d.filter(Boolean).length}:{wynik.karne.g.filter(Boolean).length}</Text>}
            <Text style={[st.maly, { textAlign: "center" }]}>Strzały {wynik.staty.strz[0]}:{wynik.staty.strz[1]} · xG {dec(wynik.staty.xg[0], 1)}:{dec(wynik.staty.xg[1], 1)}</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
              <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0 }]} onPress={() => {
                // rewanż: zamiana gospodarza i gościa, start od razu
                if (!dom || !gosc) { setWynik(null); return; }
                const nd = gosc, ng = dom, ndR = goscR, ngR = domR;
                setDom(nd); setGosc(ng); setDomR(ndR); setGoscR(ngR); setWynik(null);
                setTimeout(() => startPara(nd, ndR, ng, ngR), 0);
              }}><Text style={st.przyciskTekst}>Rewanż</Text></Pressable>
              <Pressable style={[st.przyciskDrugi, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0 }]} onPress={() => setWynik(null)}><Text style={st.przyciskDrugiTekst}>Inny mecz</Text></Pressable>
            </View>
            <Pressable style={st.przyciskDrugi} onPress={onWstecz}><Text style={st.przyciskDrugiTekst}>Menu główne</Text></Pressable>
          </View>}
        </View>
      </Modal>
    </View>
  );
}
