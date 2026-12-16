// Generator wizerunku — edytor kadru po wgraniu zdjęcia: przesuwanie (przeciągnij), przybliżenie, obrót, owalny podgląd z linią oczu.
// FaceDetector przeglądarki (jeśli jest) proponuje automatyczny kadr; bez niego — środek zdjęcia i ręczna korekta.
// Wynik: rekord 512 px + 128 px + kolory w IndexedDB, w zapisie gry tylko klucz. Zdjęcie nigdy nie opuszcza urządzenia.
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Modal, PanResponder, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { K, st, web } from "../styl";
import { NaglowekArkusza } from "../ds/naglowki"; // 1.16: nagłówek okna z systemu wizualnego
import { analizujKolory, KADR } from "./kolory";
import { doKwadratu, jpegDoMalego } from "./jpegMaly";
import { dodajRekordWizerunku, TEKST_PRYWATNOSCI } from "./index";
import { kadrAutomatyczny, KADR_DOMYSLNY, maWykrywaczTwarzy, rekordZKadru, wczytajObraz, type Kadr } from "./obraz";
import { wybierzZdjecie } from "../zdjecie";

const P = 260; // bok podglądu (px)

/** Wybór zdjęcia z urządzenia w dużej rozdzielczości (do kadrowania). */
export async function wybierzZdjecieDoKadru(): Promise<string | null | "BRAK_PICKERA"> {
  return wybierzZdjecie({ max: 1400 });
}

export function EdytorKadru({ zrodlo, tytul, onGotowe, onAnuluj }: { zrodlo: string; tytul?: string; onGotowe: (klucz: string) => void; onAnuluj: () => void }) {
  const [kadr, setKadr] = useState<Kadr>({ ...KADR_DOMYSLNY });
  const [wym, setWym] = useState<{ w: number; h: number } | null>(null);
  const [info, setInfo] = useState("");
  const [zapisuje, setZapisuje] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const kadrRef = useRef(kadr); kadrRef.current = kadr;

  useEffect(() => {
    let zyje = true;
    if (Platform.OS !== "web") { Image.getSize(zrodlo, (w, h) => zyje && setWym({ w, h }), () => undefined); return () => { zyje = false; }; }
    wczytajObraz(zrodlo).then(async (img) => {
      if (!zyje) return; imgRef.current = img; setWym({ w: img.naturalWidth, h: img.naturalHeight });
      if (maWykrywaczTwarzy()) {
        const a = await kadrAutomatyczny(img);
        if (!zyje) return;
        if (a) { setKadr(a); setInfo("✨ Kadr ustawiony automatycznie na twarz — popraw, jeśli trzeba."); }
        else setInfo("Nie znaleziono twarzy — ustaw kadr ręcznie.");
      } else setInfo("Ustaw twarz w owalu: przeciągnij zdjęcie, przybliż i obróć.");
    }).catch(() => setInfo("Nie udało się odczytać zdjęcia."));
    return () => { zyje = false; };
  }, [zrodlo]);

  const start = useRef({ x: 0, y: 0 });
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { start.current = { x: kadrRef.current.x, y: kadrRef.current.y }; },
    onPanResponderMove: (_e, g) => setKadr((k) => ({ ...k, auto: false, x: start.current.x + g.dx / P, y: start.current.y + g.dy / P })),
  }), []);

  const s0 = wym ? P / Math.min(wym.w, wym.h) : 1;
  const iw = (wym?.w ?? P) * s0 * kadr.zoom, ih = (wym?.h ?? P) * s0 * kadr.zoom;
  const zmien = (f: (k: Kadr) => Kadr) => setKadr((k) => ({ ...f(k), auto: false }));
  const gotowe = async () => {
    if (zapisuje) return;
    setZapisuje(true);
    try {
      if (Platform.OS === "web" && imgRef.current) { const r = rekordZKadru(imgRef.current, kadr); onGotowe(await dodajRekordWizerunku(r)); }
      else { // natywnie: zdjęcie przycięte już przez systemowy wybór (1:1), bez canvasu
        const klucz = "wiz:" + Date.now().toString(36);
        // kolory, fryzura i zarost bez canvasu: dekoder JPEG (DC, obraz 1/8) z base64 zwróconego przez systemowy wybór zdjęcia
        const male = /^data:image\/jpe?g;base64,/.test(zrodlo) ? jpegDoMalego(zrodlo) : null;
        const k = male ? analizujKolory(doKwadratu(male, 64), 64, 64) : null;
        onGotowe(await dodajRekordWizerunku({ klucz, duze: zrodlo, mini: zrodlo, skora: k?.skora ?? "#e3b08b", wlosy: k?.wlosy ?? "#3d2b1c", skoraIdx: k?.skoraIdx ?? 2, wlosyIdx: k?.wlosyIdx ?? 2, stylIdx: k?.stylIdx, zarostIdx: k?.zarostIdx, kadr, utworzono: Date.now() }));
      }
    } catch { setInfo("Nie udało się zapisać zdjęcia w pamięci urządzenia."); setZapisuje(false); }
  };
  const Przycisk = ({ t, onP, kolor }: { t: string; onP: () => void; kolor?: string }) => (
    <Pressable onPress={onP} style={[st.przyciskMaly, { borderColor: kolor ?? K.niebieski, minWidth: 44, alignItems: "center" }]}><Text style={[st.przyciskMalyTekst, { color: kolor ?? K.niebieski }]}>{t}</Text></Pressable>
  );
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onAnuluj}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "center", alignItems: "center", padding: 12 }}>
        <ScrollView style={{ maxWidth: 420, width: "100%" }} contentContainerStyle={[st.karta, { alignItems: "center" }]}>
          <View style={{ alignSelf: "stretch" }}><NaglowekArkusza ikona="📷" nadtytul="Zdjęcie" tytul={(tytul ?? "Kadr zdjęcia").replace(/^📷\s*/, "")} onZamknij={onAnuluj} /></View>
          <View {...pan.panHandlers} style={[{ width: P, height: P, overflow: "hidden", borderRadius: 12, backgroundColor: "#808080" }, web({ cursor: "grab", touchAction: "none", userSelect: "none" })]}>
            <Image source={{ uri: zrodlo }} resizeMode="stretch"
              style={{ position: "absolute", width: iw, height: ih, left: P / 2 + kadr.x * P - iw / 2, top: P / 2 + kadr.y * P - ih / 2, transform: [{ rotate: `${kadr.obrot}deg` }] }} />
            {/* owal twarzy (ten sam co w projekcji na głowę 3D) i linia oczu */}
            <View pointerEvents="none" style={[{ position: "absolute", left: (KADR.cx - KADR.rx) * P, top: (KADR.cy - KADR.ry) * P, width: KADR.rx * 2 * P, height: KADR.ry * 2 * P, borderWidth: 2, borderColor: "rgba(255,255,255,0.85)", borderRadius: KADR.rx * P },
              web({ borderRadius: "50%", boxShadow: "0 0 0 400px rgba(0,0,0,0.5)" })]} />
            <View pointerEvents="none" style={{ position: "absolute", left: (KADR.cx - KADR.rx * 0.8) * P, width: KADR.rx * 1.6 * P, top: KADR.oczy * P, height: 1, backgroundColor: "rgba(255,255,255,0.45)" }} />
          </View>
          <Text style={[st.maly, { marginTop: 6, textAlign: "center" }]}>{info || "Ustaw twarz w owalu; linia — wysokość oczu."}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8, justifyContent: "center" }}>
            <Przycisk t="－" onP={() => zmien((k) => ({ ...k, zoom: Math.max(0.3, k.zoom / 1.12) }))} />
            <Przycisk t="＋" onP={() => zmien((k) => ({ ...k, zoom: Math.min(8, k.zoom * 1.12) }))} />
            <Przycisk t="⟲" onP={() => zmien((k) => ({ ...k, obrot: k.obrot - 3 }))} />
            <Przycisk t="⟳" onP={() => zmien((k) => ({ ...k, obrot: k.obrot + 3 }))} />
            <Przycisk t="↑" onP={() => zmien((k) => ({ ...k, y: k.y - 0.02 }))} />
            <Przycisk t="↓" onP={() => zmien((k) => ({ ...k, y: k.y + 0.02 }))} />
            <Przycisk t="←" onP={() => zmien((k) => ({ ...k, x: k.x - 0.02 }))} />
            <Przycisk t="→" onP={() => zmien((k) => ({ ...k, x: k.x + 0.02 }))} />
            <Przycisk t="Środek" onP={() => setKadr({ ...KADR_DOMYSLNY })} />
            {maWykrywaczTwarzy() && <Przycisk t="✨ Auto" onP={() => { if (imgRef.current) kadrAutomatyczny(imgRef.current).then((a) => { if (a) setKadr(a); else setInfo("Nie znaleziono twarzy — ustaw kadr ręcznie."); }); }} />}
          </View>
          <Text style={[st.maly, { marginTop: 10, color: K.zielony, textAlign: "center" }]}>{TEKST_PRYWATNOSCI}</Text>
          <Text style={[st.maly, { marginTop: 4, textAlign: "center" }]}>Zdjęcie pojawi się na portretach, kartach i listach, a w 3D — na twarzy modelu (mecz, ławka, konferencja, rozmowy, zdjęcie drużyny).</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
            <Pressable onPress={onAnuluj} style={[st.przyciskMaly, { borderColor: K.czerwony }]}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Anuluj</Text></Pressable>
            <Pressable onPress={gotowe} style={[st.przyciskMaly, { borderColor: K.zielony }]}><Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>{zapisuje ? "Zapisuję…" : "✔ Użyj zdjęcia"}</Text></Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
