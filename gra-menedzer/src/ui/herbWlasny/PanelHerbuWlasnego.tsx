// Własny herb z pliku (łatka 2.0.0) — JEDEN komponent dla:
//   • kreatora klubu (ui/KreatorKlubu: kariera menedżera „Własny klub” i kariera zawodnika „Zacznij w swoim klubie”),
//   • edycji własnego klubu (ui/EdytorKlubu).
// Gracz wgrywa dowolny obraz (z internetu, zdjęcie, rozmyty, z tłem albo bez) → silnik engine/herbWlasny (ten sam schemat
// co nasz proces herbów) w Web Workerze: wycina tło, wygładza krawędź, wyostrza, kadruje do 256 px jak oryginały.
// Podgląd przed/po, „Użyj” / „Spróbuj ponownie”, poprawki: tolerancja, pędzel „usuń/przywróć obszar”, obrót, wielkość.
// Plik nigdy nie opuszcza urządzenia (zero sieci) — wynik (WebP/PNG ≤ 180 KB) zapisuje się z klubem (`herbWlasny`).
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, Platform, Pressable, ScrollView, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import { K, st } from "../styl";
import { NaglowekArkusza } from "../ds/naglowki"; // 1.16: nagłówek okna z systemu wizualnego
import { Suwak } from "../kreator/Ramka";
import type { PoleKreatora } from "../../engine/tworzenieKlubu";
import {
  AKCEPTOWANE, BladHerbu, ETAPY_HERBU, herbDoZapisu, obrazDoUri, podgladUri, uruchomObrobke, wczytajPlik,
  type ObrobkaHerbu, type OpcjeHerbu, type PociagniecieHerbu, type WynikHerbu,
} from "../../engine/herbWlasny/praca";
import { wybierzZdjecie } from "../zdjecie";
import { komunikat } from "../okna";

const TLO_UI = "#0f1a2e";
const POLE_TOL: PoleKreatora = { id: "tolerancja", zak: "herb", sek: "", et: "Tolerancja tła", min: 0, max: 100, krok: 1, fmt: (v) => (v < 35 ? "ostrożnie" : v > 65 ? "mocno" : "normalnie") };
const POLE_SKALA: PoleKreatora = { id: "skala", zak: "herb", sek: "", et: "Wielkość herbu", min: 0.6, max: 1, krok: 0.02, fmt: (v) => `${Math.round(v * 100)}%` };
const POLE_OBROT: PoleKreatora = { id: "obrot", zak: "herb", sek: "", et: "Obrót", min: -20, max: 20, krok: 1, fmt: (v) => `${v}°` };
const PEDZLE = [["S", 0.015], ["M", 0.03], ["L", 0.06]] as const;

/** Otwiera systemowy wybór pliku (web). */
function wybierzPlik(): Promise<File | null> {
  return new Promise((ok) => {
    const i = document.createElement("input");
    i.type = "file"; i.accept = AKCEPTOWANE;
    i.onchange = () => ok(i.files?.[0] ?? null);
    i.click();
  });
}

/** Karta „Wgraj własny herb” — miniatura, wgranie, usunięcie. Okno obróbki otwiera się po wyborze pliku. */
export function PanelHerbuWlasnego({ herb, onHerb, opis = true }: { herb?: string; onHerb: (uri: string | undefined) => void; opis?: boolean }) {
  const [plik, setPlik] = useState<File | null>(null);
  const wgraj = async () => {
    if (Platform.OS !== "web") { // natywnie: bez obróbki (brak płótna) — jak dotąd, plik pomniejszony
      const r = await wybierzZdjecie({ max: 256, png: true });
      if (r === "BRAK_PICKERA") { komunikat("Wgrywanie pliku z telefonu wymaga pakietu expo-image-picker. W wersji w przeglądarce działa od razu, z automatyczną obróbką."); return; }
      if (r) onHerb(r);
      return;
    }
    const f = await wybierzPlik();
    if (f) setPlik(f);
  };
  return (
    <View>
      {opis ? <Text style={[st.maly, { marginBottom: 8 }]}>Dowolny obraz: z internetu, zdjęcie, rozmyty, z tłem albo już bez. Gra sama wytnie tło, wyostrzy i wykadruje herb tak jak oryginalne herby klubów. Plik nie opuszcza Twojego urządzenia.</Text> : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {herb ? <View style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: TLO_UI, alignItems: "center", justifyContent: "center" }}>{/* herb-tlo: ok — podgląd wgranego pliku w kreatorze */}<Image source={{ uri: herb }} style={{ width: 56, height: 56 }} resizeMode="contain" accessibilityLabel="Twój herb" /></View> : null}
        <Pressable onPress={wgraj} accessibilityRole="button" style={[st.przyciskMaly, { borderColor: K.niebieski }]}>
          <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>📁 {herb ? "Wgraj inny herb" : "Wgraj własny herb"}</Text>
        </Pressable>
        {herb ? <Pressable onPress={() => onHerb(undefined)} accessibilityRole="button" style={[st.przyciskMaly, { borderColor: K.czerwony }]}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Usuń</Text></Pressable> : null}
      </View>
      {plik ? <OknoHerbu plik={plik} onZamknij={() => setPlik(null)} onUzyj={(u) => { onHerb(u); setPlik(null); }} onInnyPlik={async () => { const f = await wybierzPlik(); if (f) setPlik(f); }} /> : null}
    </View>
  );
}

/** Okno obróbki: postęp → przed/po → poprawki → „Użyj”. */
export function OknoHerbu({ plik, onZamknij, onUzyj, onInnyPlik }: { plik: File; onZamknij: () => void; onUzyj: (uri: string) => void; onInnyPlik: () => void }) {
  const [blad, setBlad] = useState<string | null>(null);
  const [etap, setEtap] = useState<{ nazwa: string; u: number }>({ nazwa: ETAPY_HERBU[0], u: 0.05 });
  const [przed, setPrzed] = useState<string | null>(null);
  const [wynik, setWynik] = useState<{ w: WynikHerbu; uri: string; maska: string } | null>(null);
  const [liczy, setLiczy] = useState(true);
  const [opcje, setOpcje] = useState<OpcjeHerbu>({ tolerancja: 50, obrot: 0, skala: 1, pedzel: [] });
  const [poprawki, setPoprawki] = useState(false);
  const [pedzel, setPedzel] = useState<null | "usun" | "przywroc">(null);
  const [rozmiar, setRozmiar] = useState(1);
  const [jasneTlo, setJasneTlo] = useState(false);
  const ob = useRef<ObrobkaHerbu | null>(null);
  const nr = useRef(0);

  // start: wczytanie pliku (bez sieci) i worker
  useEffect(() => {
    let zyje = true;
    setBlad(null); setWynik(null); setPrzed(null); setLiczy(true); setEtap({ nazwa: ETAPY_HERBU[0], u: 0.05 });
    setOpcje({ tolerancja: 50, obrot: 0, skala: 1, pedzel: [] });
    (async () => {
      try {
        const { obraz } = await wczytajPlik(plik);
        if (!zyje) return;
        setPrzed(podgladUri(obraz, 360));
        ob.current?.zakoncz();
        ob.current = await uruchomObrobke(obraz);
        if (!zyje) { ob.current.zakoncz(); return; }
        policz({ tolerancja: 50, obrot: 0, skala: 1, pedzel: [] });
      } catch (e) { if (zyje) { setBlad(e instanceof BladHerbu ? e.message : "Nie udało się odczytać pliku. Spróbuj innego obrazu."); setLiczy(false); } }
    })();
    return () => { zyje = false; ob.current?.zakoncz(); ob.current = null; };
  }, [plik]); // eslint-disable-line react-hooks/exhaustive-deps

  const policz = (o: OpcjeHerbu) => {
    const o2 = ob.current; if (!o2) return;
    const id = ++nr.current; setLiczy(true);
    o2.przetworz(o, (nazwa, u) => { if (id === nr.current) setEtap({ nazwa, u }); })
      .then((w) => { if (id !== nr.current) return; setWynik({ w, uri: obrazDoUri(w.obraz), maska: obrazDoUri(w.maska) }); setLiczy(false); })
      .catch((e: Error) => { if (id === nr.current) { setBlad(e.message); setLiczy(false); } });
  };
  // poprawki ręczne — przeliczenie z opóźnieniem (suwaki), worker pamięta wycięte tło (tylko krawędź i kadr od nowa)
  const zmien = (o: Partial<OpcjeHerbu>, odRazu = false) => {
    const n = { ...opcje, ...o }; setOpcje(n);
    if (czas.current) clearTimeout(czas.current);
    czas.current = setTimeout(() => policz(n), odRazu ? 0 : 220);
  };
  const czas = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (czas.current) clearTimeout(czas.current); }, []);

  const uzyj = () => { if (wynik) onUzyj(herbDoZapisu(wynik.w.obraz)); };
  const ponownie = () => { setPedzel(null); zmien({ tolerancja: 50, obrot: 0, skala: 1, pedzel: [] }, true); };
  const krokiGotowe = Math.max(0, ETAPY_HERBU.indexOf(etap.nazwa));
  const m = wynik?.w.metryki;
  const info = wynik ? [`Rozpoznano: ${wynik.w.opisMetody}`, m && m.wyostrzenie > 0.05 ? "wyostrzono" : null, m && m.zyskKontrastu > 1.05 ? `kontrast +${Math.round((m.zyskKontrastu - 1) * 100)}%` : null, m && m.szum > 3.5 ? "odszumiono" : null].filter(Boolean).join(" · ") : "";

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onZamknij}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "94%" }]}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }} keyboardShouldPersistTaps="handled">
            <NaglowekArkusza ikona="🛡" nadtytul="Herb klubu" tytul="Własny herb" podtytul={`${plik.name || "obraz"} · obróbka na Twoim urządzeniu`} onZamknij={onZamknij} />
            {blad ? (
              <View style={[st.karta, { marginHorizontal: 0, borderColor: K.czerwony }]}>
                <Text style={[st.tekst, { color: K.czerwony, fontWeight: "800" }]}>⚠ {blad}</Text>
                <Text style={[st.maly, { marginTop: 6 }]}>Obsługiwane: PNG, JPG, WebP, SVG (do 30 MB).</Text>
              </View>
            ) : null}
            {/* postęp */}
            {!blad && (liczy || !wynik) ? (
              <View style={{ marginTop: 14 }} accessibilityLiveRegion="polite">
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <ActivityIndicator color={K.akcent} />
                  <Text style={[st.tekst, { fontWeight: "800" }]}>{etap.nazwa}</Text>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.12)", marginTop: 10, overflow: "hidden" }}>
                  <View style={{ width: `${Math.round(etap.u * 100)}%`, height: 6, backgroundColor: K.akcent, borderRadius: 3 }} />
                </View>
                {!wynik ? (
                  <View style={{ marginTop: 10, gap: 3 }}>
                    {ETAPY_HERBU.slice(1).map((e, i) => (
                      <Text key={e} style={[st.maly, { color: i + 1 < krokiGotowe ? K.zielony : i + 1 === krokiGotowe ? K.tekst : K.szary }]}>{i + 1 < krokiGotowe ? "✓" : i + 1 === krokiGotowe ? "›" : "·"} {e.replace("…", "")}</Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
            {/* przed / po */}
            <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={st.naglowek}>Przed</Text>
                <View style={{ aspectRatio: 1, borderRadius: 12, backgroundColor: "#202a3a", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {przed ? <Image source={{ uri: przed }} style={{ width: "92%", height: "92%" }} resizeMode="contain" accessibilityLabel="Wgrany obraz" /> : <ActivityIndicator color={K.szary} />}
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.naglowek}>Po {wynik && !liczy ? "✓" : ""}</Text>
                <Pressable onPress={() => setJasneTlo((x) => !x)} accessibilityRole="button" accessibilityLabel="Przełącz tło podglądu"
                  style={{ aspectRatio: 1, borderRadius: 12, backgroundColor: jasneTlo ? "#eef1f5" : TLO_UI, alignItems: "center", justifyContent: "center", overflow: "hidden", opacity: liczy && wynik ? 0.6 : 1 }}>
                  {wynik ? <Image source={{ uri: wynik.uri }} style={{ width: "88%", height: "88%" }} resizeMode="contain" accessibilityLabel="Herb po obróbce" /> : null}
                </Pressable>
                <Text style={[st.maly, { fontSize: 11, marginTop: 3, textAlign: "center" }]}>dotknij: {jasneTlo ? "ciemne" : "jasne"} tło</Text>
              </View>
            </View>
            {wynik ? <Text style={[st.maly, { marginTop: 8, color: K.zielony }]}>{liczy ? "Przeliczam…" : `Gotowe · ${info}`}</Text> : null}
            {wynik?.w.ostrzezenia.map((o) => <Text key={o} style={[st.maly, { marginTop: 4, color: K.akcent }]}>⚠ {o}</Text>)}
            {/* poprawki ręczne */}
            {wynik ? (
              <Pressable onPress={() => setPoprawki((x) => !x)} accessibilityRole="button" style={[st.przyciskMaly, { marginTop: 12 }]}>
                <Text style={st.przyciskMalyTekst}>{poprawki ? "▾" : "▸"} Poprawki ręczne (opcjonalnie)</Text>
              </Pressable>
            ) : null}
            {wynik && poprawki ? (
              <View style={{ marginTop: 10, gap: 10 }}>
                <View>
                  <Text style={st.naglowek}>Tolerancja tła · {POLE_TOL.fmt!(opcje.tolerancja ?? 50)}</Text>
                  <Suwak p={POLE_TOL} v={opcje.tolerancja ?? 50} na={(v) => zmien({ tolerancja: v })} />
                </View>
                <View>
                  <Text style={st.naglowek}>Obrót · {opcje.obrot ?? 0}°</Text>
                  <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <Pressable onPress={() => zmien({ obrot: (((opcje.obrot ?? 0) - 90 + 540) % 360) - 180 }, true)} accessibilityRole="button" accessibilityLabel="Obróć w lewo o 90 stopni" style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>↺ 90°</Text></Pressable>
                    <View style={{ flex: 1 }}><Suwak p={POLE_OBROT} v={Math.max(-20, Math.min(20, opcje.obrot ?? 0))} na={(v) => zmien({ obrot: v })} /></View>
                    <Pressable onPress={() => zmien({ obrot: (((opcje.obrot ?? 0) + 90 + 540) % 360) - 180 }, true)} accessibilityRole="button" accessibilityLabel="Obróć w prawo o 90 stopni" style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>↻ 90°</Text></Pressable>
                  </View>
                </View>
                <View>
                  <Text style={st.naglowek}>Wielkość w kadrze · {Math.round((opcje.skala ?? 1) * 100)}%</Text>
                  <Suwak p={POLE_SKALA} v={opcje.skala ?? 1} na={(v) => zmien({ skala: v })} />
                </View>
                <View>
                  <Text style={st.naglowek}>Pędzel</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {([["usun", "🧽 Usuń obszar"], ["przywroc", "🖌 Przywróć obszar"]] as const).map(([k, et]) => (
                      <Pressable key={k} onPress={() => setPedzel(pedzel === k ? null : k)} accessibilityRole="button" accessibilityState={{ selected: pedzel === k }} style={[st.chip, pedzel === k ? st.chipAktywny : null]}>
                        <Text style={[st.przyciskMalyTekst, pedzel === k ? st.chipTekstAktywny : null]}>{et}</Text>
                      </Pressable>
                    ))}
                    {PEDZLE.map(([et], i) => (
                      <Pressable key={et} onPress={() => setRozmiar(i)} accessibilityRole="button" accessibilityLabel={`Rozmiar pędzla ${et}`} style={[st.chip, rozmiar === i ? st.chipAktywny : null]}>
                        <Text style={[st.przyciskMalyTekst, rozmiar === i ? st.chipTekstAktywny : null]}>{et}</Text>
                      </Pressable>
                    ))}
                  </View>
                  {pedzel ? (
                    <PlotnoPedzla maska={wynik.maska} w={wynik.w.maska.w} h={wynik.w.maska.h} r={PEDZLE[rozmiar][1]} usun={pedzel === "usun"}
                      onPociagniecie={(p) => zmien({ pedzel: [...(opcje.pedzel ?? []), ...p] }, true)} />
                  ) : <Text style={[st.maly, { marginTop: 6 }]}>Wybierz pędzel i maluj po obrazie: czerwone = wycięte tło.</Text>}
                  {(opcje.pedzel?.length ?? 0) > 0 ? (
                    <Pressable onPress={() => zmien({ pedzel: [] }, true)} accessibilityRole="button" style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 8 }]}><Text style={st.przyciskMalyTekst}>Wyczyść pędzel</Text></Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}
            {/* akcje */}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
              <Pressable onPress={onZamknij} accessibilityRole="button" style={[st.przyciskMaly, { flexGrow: 1 }]}><Text style={st.przyciskMalyTekst}>Anuluj</Text></Pressable>
              {blad ? (
                <Pressable onPress={onInnyPlik} accessibilityRole="button" style={[st.przyciskMaly, { flexGrow: 1, borderColor: K.niebieski }]}><Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>📁 Wybierz inny plik</Text></Pressable>
              ) : (
                <>
                  <Pressable onPress={ponownie} disabled={!wynik} accessibilityRole="button" style={[st.przyciskMaly, { flexGrow: 1, opacity: wynik ? 1 : 0.5 }]}><Text style={st.przyciskMalyTekst}>🔄 Spróbuj ponownie</Text></Pressable>
                  <Pressable onPress={onInnyPlik} accessibilityRole="button" style={[st.przyciskMaly, { flexGrow: 1 }]}><Text style={st.przyciskMalyTekst}>📁 Inny plik</Text></Pressable>
                </>
              )}
            </View>
            {!blad ? (
              <Pressable onPress={uzyj} disabled={!wynik || liczy} accessibilityRole="button" style={[st.przycisk, { marginHorizontal: 0, opacity: wynik && !liczy ? 1 : 0.5 }]}>
                <Text style={st.przyciskTekst}>✅ Użyj tego herbu</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Pędzel: podgląd maski (czerwone = tło) i malowanie palcem; pociągnięcie wysyłane po puszczeniu. */
function PlotnoPedzla({ maska, w, h, r, usun, onPociagniecie }: { maska: string; w: number; h: number; r: number; usun: boolean; onPociagniecie: (p: PociagniecieHerbu[]) => void }) {
  const [szer, setSzer] = useState(1);
  const [kropki, setKropki] = useState<{ x: number; y: number }[]>([]);
  const wys = (szer * h) / w, promPx = r * Math.max(szer, wys);
  const dodaj = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX, y = e.nativeEvent.locationY;
    setKropki((k) => { const o = k[k.length - 1]; if (o && Math.hypot(o.x - x, o.y - y) < promPx * 0.5) return k; return k.length > 400 ? k : [...k, { x, y }]; });
  };
  const koniec = () => {
    if (kropki.length) onPociagniecie(kropki.map((k) => ({ x: k.x / szer, y: k.y / wys, r, usun })));
    setKropki([]);
  };
  return (
    <View onLayout={(e: LayoutChangeEvent) => setSzer(Math.max(1, e.nativeEvent.layout.width))} style={{ marginTop: 8, width: "100%", height: wys, borderRadius: 10, overflow: "hidden" }}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={dodaj} onResponderMove={dodaj} onResponderRelease={koniec} onResponderTerminate={koniec}
      accessibilityLabel={usun ? "Maluj, aby usunąć obszar" : "Maluj, aby przywrócić obszar"}>
      <Image source={{ uri: maska }} style={{ width: "100%", height: "100%" }} resizeMode="stretch" pointerEvents="none" />
      {kropki.map((k, i) => (
        <View key={i} pointerEvents="none" style={{ position: "absolute", left: k.x - promPx, top: k.y - promPx, width: promPx * 2, height: promPx * 2, borderRadius: promPx, backgroundColor: usun ? "rgba(255,80,100,0.45)" : "rgba(80,220,140,0.45)" }} />
      ))}
    </View>
  );
}

