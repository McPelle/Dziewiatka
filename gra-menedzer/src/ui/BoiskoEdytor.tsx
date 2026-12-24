// „Ustaw skład na boisku” — ekran jak w FIFA/FM: boisko z Blendera, karty zawodników (twarz, nazwisko, numer, OVR w skali
// kolorów, kondycja, kontuzja/kartki), ławka jako przewijany pasek kart, przeciąganie (dotyk i mysz) z przyciąganiem do
// najbliższego slotu siatki FM, zamiana miejscami, WŁASNE FORMACJE (dowolny slot siatki, nazwa wynikowego ustawienia,
// zapis pod nazwą) i oznaczenie gry poza nominalną pozycją (kolor, ikonka i spadek OVR).
// Dotknięcia też działają: dotknij zawodnika → dotknij miejsca (slot, wolne pole siatki albo kartę na ławce).
import { ovrInt } from "./format";
import { useMemo, useRef, useState } from "react";
import { Animated, Modal, PanResponder, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import type { GestureResponderEvent, PanResponderGestureState } from "react-native";
import { tekstRocznika } from "./wiekOsoby";
import { FORMACJE, przydzielSloty, silaSkladu } from "../engine/mecz";
import { jestMlodziezowcem, liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../engine/swiat";
import { SKROT_POZ, dopasowanieDoSlotu } from "../data/pozycje";
import type { Klub, StanGry, Zawodnik } from "../engine/types";
import { Herb } from "./Herb";
import { CZCIONKA, K, KOLOR_POZ, st, web } from "./styl";
import { M } from "./motyw";
import { kolorOceny } from "./komponenty";
import { TwarzZawodnika } from "./Twarz";
import { BoiskoGrafika, BOISKO_PROPORCJA, naObraz, skalaPerspektywy } from "./Boisko";
import { SIATKA, SLOT, nazwaUstawienia, opisUstawienia, siatkaAktualna, ustawSlot, usunFormacje, walidujSiatke, wczytajFormacje, zapiszFormacje } from "../engine/taktyka";
import { PYTANIE_AWARYJNY } from "../engine/poprawkiGracza/bramkarz";
import { uklad } from "./ds/responsywnosc";
import { potwierdz, zapytaj } from "./okna"; // potwierdzenia w stylu gry

type Cel = string | "lawka" | null; // id slotu siatki / ławka
interface Drag { id: string; from: number | null }
const KOL_KOND = (k: number) => (k >= 80 ? "#3fd47f" : k >= 60 ? "#ffce47" : "#ff6470");

export function BoiskoEdytor({ s, widoczny, onClose, odswiez }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  return (
    <Modal visible={widoczny} animationType="slide" onRequestClose={onClose}>
      {widoczny ? <Edytor s={s} onClose={onClose} odswiez={odswiez} /> : null}
    </Modal>
  );
}

function Edytor({ s, onClose, odswiez }: { s: StanGry; onClose: () => void; odswiez: () => void }) {
  const t = s.taktyka;
  // stan ustawienia czytany z silnika (src/engine/taktyka.ts — ustawSlot/zamien/zapiszFormacje/wczytajFormacje)
  const [wer, setWer] = useState(0);
  const formacja = t.formacja;
  const siatka = useMemo(() => siatkaAktualna(s), [s, wer, t.formacja]);
  const ustaw = useMemo(() => przydzielSloty(s, t.sklad, t.formacja, !!t.reczneSloty).map((r) => r.id), [s, wer, t.formacja]);
  const [wybrany, setWybrany] = useState<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [cel, setCel] = useState<Cel>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const { width: szer, height: wys } = useWindowDimensions();
  const [zwin, setZwin] = useState(false);
  // boisko + przypięta u dołu ławka mieszczą się bez przewijania (iPhone SE 375×667: boisko ~265 px szer.)
  const boiskoW = Math.round(Math.min(szer - 16, 470, Math.max(230, (wys - (zwin ? 196 : 300)) * BOISKO_PROPORCJA)));
  const boiskoH = boiskoW / BOISKO_PROPORCJA;
  const kartaW = Math.round(Math.max(46, Math.min(60, boiskoW * 0.835 * 0.195)));

  const klub = s.kluby[s.mojKlub];
  const kadra = klub.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const wUstaw = new Set(ustaw.filter(Boolean) as string[]);
  const KOL = ["BR", "OBR", "POM", "NAP"];
  const lawka = kadra.filter((z) => !wUstaw.has(z.id)).sort((a, b) => (KOL.indexOf(a.poz) - KOL.indexOf(b.poz)) || b.umiej - a.umiej);
  const naBoisku = ustaw.filter(Boolean) as string[];
  const komplet = naBoisku.length === ustaw.length;
  const silaRaw = silaSkladu(s, komplet ? (ustaw as string[]) : naBoisku, FORMACJE[formacja] ? formacja : "4-4-2", komplet);
  const sila = Math.round((silaRaw.atak + silaRaw.obrona) / 2);
  const wymog = wymogMlodziezowca(klub.poziom, s.sciezka, s.ligi[klub.poziom - 1]?.nazwa);
  const mlodzi = naBoisku.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], klub.poziom, s.sciezka)).length;
  const ksztalt = nazwaUstawienia(siatka);
  const uwaga = walidujSiatke(siatka).uwagi[0];
  const wlasne = t.wlasneFormacje ?? [];
  const po = (err: string | null) => { setBlad(err); setWer((w) => w + 1); if (!err) odswiez(); };

  const wybierzFormacje = (nazwa: string) => { setWybrany(null); po(wczytajFormacje(s, nazwa)); };
  const zapiszPodNazwa = () => {
    const dom = `Moja ${ksztalt}`;
    zapytaj("Nazwa formacji (zapis w karierze):", dom, (n) => { if (n.trim()) po(zapiszFormacje(s, n.trim())); }, "Zapisz", "Własna formacja");
  };
  const usun = (nazwa: string) => {
    potwierdz(`Usunąć formację „${nazwa.replace(/^★ /, "")}”?`, () => { usunFormacje(s, nazwa); po(null); }, "Usuń");
  };

  // ——— logika przenosin (wspólna dla przeciągania i dotknięć) ———
  const przenies = (d: Drag, c: Cel) => {
    if (!c) return;
    if (c === "lawka") {
      if (d.from == null) return;
      t.sklad = t.sklad.filter((x) => x !== d.id); t.reczneSloty = false; t.auto = false;
      t.plan = { formacja: t.formacja, sklad: [...t.sklad], reczneSloty: false };
      po(null); return;
    }
    const b = ustawSlot(s, d.id, c);
    if (b?.startsWith(PYTANIE_AWARYJNY)) { // zawodnik z pola w bramce — tylko świadomie (awaryjnie)
      potwierdz(b.slice(PYTANIE_AWARYJNY.length).trim(), () => po(ustawSlot(s, d.id, c, true)), "Tak", { nie: () => po(null), zniszcz: false }); return;
    }
    po(b);
  };
  const kandydaci = (d: Drag): string[] => {
    if (d.from != null && siatka[d.from] === "BR") return siatka;
    if (d.from != null) return SIATKA.map((x) => x.id);
    return ustaw.some((x, i) => !x && siatka[i] !== "BR") ? SIATKA.map((x) => x.id) : siatka;
  };

  // ——— przeciąganie ———
  type Miarka = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null;
  const boiskoRef = useRef<Miarka>(null), korzenRef = useRef<Miarka>(null);
  const prost = useRef({ bx: 0, by: 0, kx: 0, ky: 0 });
  const duch = useRef(new Animated.ValueXY({ x: -999, y: -999 })).current;
  const celRef = useRef<Cel>(null);
  const zmierz = () => {
    boiskoRef.current?.measureInWindow((x, y) => { prost.current.bx = x; prost.current.by = y; });
    korzenRef.current?.measureInWindow((x, y) => { prost.current.kx = x; prost.current.ky = y; });
  };
  const najblizszy = (d: Drag, px: number, py: number): Cel => {
    const k = uklad().skala; // współrzędne dotyku/myszy są w pikselach okna, układ — w pikselach efektywnych (ds/responsywnosc)
    const lx = (px - prost.current.bx) / k, ly = (py - prost.current.by) / k;
    if (ly > boiskoH + 6) return d.from != null ? "lawka" : null;
    let best: string | null = null, bd = Infinity;
    for (const id of kandydaci(d)) {
      const sl = SLOT[id]; const p = naObraz(sl.x, sl.y);
      const dd = Math.hypot(p.x * boiskoW - lx, p.y * boiskoH - ly);
      if (dd < bd) { bd = dd; best = id; }
    }
    return bd < Math.max(46, boiskoW * 0.17) ? best : null;
  };
  const start = (d: Drag, g: PanResponderGestureState) => {
    zmierz(); setWybrany(null); setDrag(d); celRef.current = null; setCel(null);
    const k = uklad().skala; duch.setValue({ x: (g.x0 - prost.current.kx) / k - 32, y: (g.y0 - prost.current.ky) / k - 40 });
  };
  const ruch = (d: Drag, g: PanResponderGestureState) => {
    const k = uklad().skala; duch.setValue({ x: (g.moveX - prost.current.kx) / k - 32, y: (g.moveY - prost.current.ky) / k - 40 });
    const c = najblizszy(d, g.moveX, g.moveY);
    if (c !== celRef.current) { celRef.current = c; setCel(c); }
  };
  const koniec = (d: Drag) => { const c = celRef.current; setDrag(null); setCel(null); celRef.current = null; duch.setValue({ x: -999, y: -999 }); przenies(d, c); };
  const anuluj = () => { setDrag(null); setCel(null); celRef.current = null; duch.setValue({ x: -999, y: -999 }); };
  const api = useRef({ start, ruch, koniec, anuluj }); api.current = { start, ruch, koniec, anuluj };

  // ——— dotknięcia (tryb wybierz → postaw) ———
  const klikZawodnik = (d: Drag) => {
    if (!wybrany) { setWybrany(d); return; }
    if (wybrany.id === d.id) { setWybrany(null); return; }
    if (wybrany.from == null && d.from == null) { setWybrany(d); return; }
    const cel2: Cel = d.from != null ? siatka[d.from] : "lawka";
    if (wybrany.from == null && cel2 === "lawka") { setWybrany(d); return; }
    przenies(wybrany, cel2); setWybrany(null);
  };
  const klikWolny = (id: string) => { if (wybrany) { przenies(wybrany, id); setWybrany(null); } };

  const aktywny = drag ?? wybrany;
  const kand = new Set(aktywny ? kandydaci(aktywny) : []);
  const podpowiedz = drag ? (cel === "lawka" ? "Upuść, by zdjąć na ławkę" : cel ? `Upuść: ${SLOT[cel]?.etykieta}` : "Przeciągnij na slot")
    : wybrany ? `${s.zawodnicy[wybrany.id]?.nazwisko ?? "?"} — dotknij miejsca na boisku${wybrany.from != null ? " lub ławki" : ""}`
    : "Przeciągnij zawodnika na dowolny slot — albo dotknij i wskaż miejsce";

  const stdNazwy = Object.keys(FORMACJE);
  const naLawke = () => { if (wybrany?.from != null) { przenies(wybrany, "lawka"); setWybrany(null); } };

  return (
    <View ref={korzenRef as never} style={[st.ekran, { paddingTop: Platform.OS === "android" ? 30 : 6 }]}>
      {/* pasek */}
      <View style={[st.wiersz, { paddingHorizontal: 10, paddingBottom: 6, alignItems: "center" }]}>
        <Pressable onPress={onClose} accessibilityLabel="Wstecz" style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, minHeight: 40, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.28)", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", marginRight: 8, opacity: pressed ? 0.8 : 1 }]}>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginRight: 3 }}>‹</Text>
          <Text style={{ color: "#fff", fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>Wstecz</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: K.tekst, fontSize: 16, fontWeight: "900", fontFamily: CZCIONKA }} numberOfLines={1}>Ustaw skład</Text>
          <Text style={{ color: K.szary, fontSize: 11, fontWeight: "700", fontFamily: CZCIONKA }} numberOfLines={1}>
            <Text style={{ color: M.akcent, fontWeight: "900" }}>{stdNazwy.includes(formacja) ? formacja : `${formacja.replace(/^★ /, "")}${formacja.startsWith("★") ? ` (${ksztalt})` : ""}`}</Text> · siła {sila} · {naBoisku.length}/11
          </Text>
        </View>
        <Pressable onPress={onClose} style={({ pressed }) => [st.przycisk, { marginTop: 0, marginBottom: 0, marginHorizontal: 0, paddingVertical: 0, paddingHorizontal: 16, minHeight: 40, justifyContent: "center", opacity: pressed ? 0.9 : 1 }]}>
          <Text style={[st.przyciskTekst, { fontSize: 14 }]}>Gotowe</Text>
        </Pressable>
      </View>

      {/* formacje: standardowe + własne */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 46, minHeight: 46 }} contentContainerStyle={{ paddingHorizontal: 10, height: 46, alignItems: "center" }}>
        <Pressable onPress={zapiszPodNazwa} style={({ pressed }) => [st.chip, { marginBottom: 0, minHeight: 36, paddingVertical: 6, borderColor: M.akcentBrzeg, opacity: pressed ? 0.8 : 1 }]}>
          <Text style={{ color: M.akcent, fontWeight: "900", fontSize: 12.5, fontFamily: CZCIONKA }}>💾 Zapisz</Text>
        </Pressable>
        {[...wlasne.map((f) => f.nazwa), ...stdNazwy].map((nazwa) => {
          const akt = nazwa === formacja, wl = !stdNazwy.includes(nazwa);
          return (
            <Pressable key={nazwa} onPress={() => wybierzFormacje(nazwa)} onLongPress={wl ? () => usun(nazwa) : undefined} delayLongPress={600}
              style={[st.chip, { marginBottom: 0, minHeight: 36, paddingVertical: 6 }, akt && st.chipAktywny]}>
              <Text style={[{ color: K.tekst, fontWeight: "800", fontSize: 12.5, fontFamily: CZCIONKA }, akt && st.chipTekstAktywny]}>{nazwa}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 18 }} scrollEnabled={!drag}>
        <Text style={{ color: blad ? K.czerwony : aktywny ? M.akcent : K.szary, fontSize: 11.5, fontWeight: "700", textAlign: "center", marginTop: 2, marginBottom: 5, marginHorizontal: 12, fontFamily: CZCIONKA }} numberOfLines={2}>{blad ? `⚠ ${blad}` : podpowiedz}</Text>
        {/* BOISKO */}
        <View ref={boiskoRef as never} style={{ alignSelf: "center" }} onLayout={zmierz}>
          <BoiskoGrafika szer={boiskoW}>
            {/* nazwa ustawienia na murawie */}
            <View pointerEvents="none" style={{ position: "absolute", left: 10, top: 6, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: "rgba(0,0,0,0.45)" }}>
              <Text style={{ color: "#fff", fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>{opisUstawienia(siatka)}</Text>
            </View>
            {/* wolne sloty siatki (podświetlane w trakcie przeciągania / po wybraniu zawodnika) */}
            {aktywny && SIATKA.filter((x) => !siatka.includes(x.id) && kand.has(x.id)).map((x) => {
              const p = naObraz(x.x, x.y), r = Math.round(kartaW * 0.62 * skalaPerspektywy(x.y)), tu = cel === x.id;
              return (
                <Pressable key={x.id} onPress={() => klikWolny(x.id)} style={{ position: "absolute", left: p.x * boiskoW - r / 2, top: p.y * boiskoH - r / 2, width: r, height: r, borderRadius: r / 2, borderWidth: 2, borderStyle: tu ? "solid" : "dashed", borderColor: tu ? "#fff" : "rgba(255,255,255,0.55)", backgroundColor: tu ? M.akcentPoswiata : "rgba(0,0,0,0.25)", alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: "#fff", fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", fontFamily: CZCIONKA }}>{x.etykieta}</Text>
                </Pressable>
              );
            })}
            {/* zawodnicy */}
            {siatka.map((gid, i) => {
              const sl = SLOT[gid]; const p = naObraz(sl.x, sl.y); const sk = skalaPerspektywy(sl.y);
              const id = ustaw[i]; const z = id ? s.zawodnicy[id] : null;
              const w = Math.round(kartaW * sk);
              const tu = cel === gid, wyb = !!z && wybrany?.id === z.id, ciagniety = !!z && drag?.id === z.id;
              if (!z) {
                return (
                  <Pressable key={`p${i}`} onPress={() => klikWolny(gid)} style={{ position: "absolute", left: p.x * boiskoW - w / 2, top: p.y * boiskoH - w / 2, width: w, height: w, borderRadius: w / 2, borderWidth: 2, borderStyle: "dashed", borderColor: tu || aktywny ? "#fff" : "rgba(255,255,255,0.6)", backgroundColor: tu ? M.akcentPoswiata : "rgba(0,0,0,0.3)", alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900", fontFamily: CZCIONKA }}>{sl.etykieta}</Text>
                  </Pressable>
                );
              }
              return (
                <View key={z.id} style={{ position: "absolute", left: p.x * boiskoW - w / 2, top: p.y * boiskoH - w * 0.62, width: w, opacity: ciagniety ? 0.35 : 1, zIndex: Math.round(sl.y) }}>
                  <Przeciagalny d={{ id: z.id, from: i }} api={api} pion={false}>
                    <KartaBoisko s={s} z={z} slot={sl.poz} etykieta={sl.etykieta} w={w} podswietl={tu} wybrany={wyb} onPress={() => klikZawodnik({ id: z.id, from: i })} />
                  </Przeciagalny>
                </View>
              );
            })}
          </BoiskoGrafika>
        </View>
        <View style={[st.wiersz, { justifyContent: "space-between", alignItems: "center", marginTop: 6, marginHorizontal: 12, gap: 8 }]}>
          <Text style={{ color: mlodzi >= wymog ? K.szary : K.czerwony, fontSize: 11, fontFamily: CZCIONKA, flex: 1 }} numberOfLines={2}>
            {mlodzi >= wymog ? "✓" : "⚠"} Młodzieżowcy ({tekstRocznika(s.sezon)}): {mlodzi}/{wymog}{uwaga ? `\n⚠ ${uwaga}` : ""}
          </Text>
          {wybrany?.from != null && (
            <Pressable onPress={naLawke} style={({ pressed }) => [{ backgroundColor: K.karta2, borderWidth: 1, borderColor: K.czerwony, borderRadius: 10, paddingHorizontal: 12, minHeight: 36, justifyContent: "center", opacity: pressed ? 0.8 : 1 }]}>
              <Text style={{ color: K.czerwony, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>⬇ Na ławkę</Text>
            </Pressable>
          )}
        </View>

        <Text style={{ color: K.szary, fontSize: 10.5, marginHorizontal: 14, marginTop: 6, lineHeight: 14, fontFamily: CZCIONKA }}>
          ⚠ pomarańczowa ramka = gra poza nominalną pozycją (OVR spada). Własne ustawienie zapisuje się samo jako „Własna …”; 💾 zapisuje je pod nazwą (przytrzymaj chip, by usunąć).
        </Text>
      </ScrollView>
      {/* ŁAWKA — przewijany pasek kart */}
      <View style={{ marginHorizontal: 6, marginBottom: Platform.OS === "web" ? 0 : 6, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 4, paddingBottom: 4, ...web({ paddingBottom: "max(4px, env(safe-area-inset-bottom))", boxShadow: "0 -10px 24px rgba(0,0,0,0.5)" }), backgroundColor: cel === "lawka" ? M.akcentMiekki : "rgba(6,10,17,0.94)", borderWidth: 1, borderColor: cel === "lawka" ? M.akcent : "rgba(255,255,255,0.10)" }}>
        <Pressable onPress={() => setZwin((z) => !z)} accessibilityLabel={zwin ? "Rozwiń ławkę" : "Zwiń ławkę"} style={[st.wiersz, { minHeight: 30, paddingHorizontal: 8, justifyContent: "space-between" }]}>
          <Text style={[st.naglowek, { marginBottom: 0, fontSize: 10.5, flex: 1 }]} numberOfLines={1}>Ławka i kadra ({lawka.length}){zwin ? "" : " — przeciągnij w górę"}</Text>
          <Text style={{ color: M.akcent, fontSize: 12, fontWeight: "900", fontFamily: CZCIONKA }}>{zwin ? "▲ pokaż" : "▼ zwiń"}</Text>
        </Pressable>
        {!zwin && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 6, paddingBottom: 4 }}>
          {lawka.map((z) => (
            <View key={z.id} style={{ marginRight: 6, opacity: drag?.id === z.id ? 0.35 : 1 }}>
              <Przeciagalny d={{ id: z.id, from: null }} api={api} pion>
                <KartaLawka s={s} z={z} wybrany={wybrany?.id === z.id} onPress={() => klikZawodnik({ id: z.id, from: null })} />
              </Przeciagalny>
            </View>
          ))}
        </ScrollView>}
      </View>

      {/* „duch” przeciąganego zawodnika */}
      {drag && s.zawodnicy[drag.id] ? (
        <Animated.View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, transform: duch.getTranslateTransform(), zIndex: 50, ...web({ filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.6))" }) }}>
          <View style={{ transform: [{ scale: 1.12 }] }}><KartaLawka s={s} z={s.zawodnicy[drag.id]} wybrany /></View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Obudowa przeciągania: przejmuje gest po krótkim ruchu (boisko — w każdą stronę; ławka — w pionie, poziomo przewija pasek). */
function Przeciagalny({ d, api, pion, children }: { d: Drag; api: React.MutableRefObject<{ start: (d: Drag, g: PanResponderGestureState) => void; ruch: (d: Drag, g: PanResponderGestureState) => void; koniec: (d: Drag) => void; anuluj: () => void }>; pion: boolean; children: React.ReactNode }) {
  const dRef = useRef(d); dRef.current = d;
  const pr = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_e: GestureResponderEvent, g) => (pion ? Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2 : Math.hypot(g.dx, g.dy) > 5),
    onMoveShouldSetPanResponder: (_e, g) => (pion ? Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2 : Math.hypot(g.dx, g.dy) > 5),
    onPanResponderGrant: (_e, g) => api.current.start(dRef.current, g),
    onPanResponderMove: (_e, g) => api.current.ruch(dRef.current, g),
    onPanResponderRelease: () => api.current.koniec(dRef.current),
    onPanResponderTerminate: () => api.current.anuluj(),
    onPanResponderTerminationRequest: () => false,
  }), [pion]);
  return <View {...pr.panHandlers} style={web({ touchAction: pion ? "pan-x" : "none", userSelect: "none", cursor: "grab" })}>{children}</View>;
}

function Ikony({ z }: { z: Zawodnik }) {
  const ik: string[] = [];
  if (z.kontuzja > 0) ik.push("🩹");
  if (z.zawieszenie > 0) ik.push("🟥");
  else if (z.kartki > 0) ik.push(z.kartki > 1 ? `🟨${z.kartki}` : "🟨");
  if (!ik.length) return null;
  return <Text style={{ position: "absolute", left: -3, bottom: -2, fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, ...web({ textShadow: "0 1px 2px #000" }) }}>{ik.join("")}</Text>;
}

/** Karta zawodnika na boisku: OVR (w kolorze skali) i numer nad twarzą, nazwisko na pasku w barwach klubu, kondycja. */
export function KartaBoisko({ s, z, slot, etykieta, w, podswietl, wybrany, onPress, ocena, klub }: { s: StanGry; z: Zawodnik; slot: Parameters<typeof dopasowanieDoSlotu>[1]; etykieta: string; w: number; podswietl?: boolean; wybrany?: boolean; onPress?: () => void;
  /** tryb „XI kolejki”: ocena meczu 1–10 zamiast OVR, herb klubu zamiast numeru, bez kondycji */ ocena?: number; klub?: Klub }) {
  const xi = ocena != null;
  const d = xi ? 1 : dopasowanieDoSlotu(z, slot);
  const poza = d < 0.999;
  const ovr = Math.floor(z.umiej * d);
  const kol = xi ? KOLOR_OCENY_MECZU(ocena!) : kolorOceny(ovr);
  const twarz = Math.round(w * 0.6);
  const ramka = wybrany || podswietl ? "#fff" : poza ? (d < 0.8 ? "#ff6470" : "#ff9f43") : "rgba(255,255,255,0.28)";
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityLabel={`${z.nazwisko}, ${etykieta}`} style={{ alignItems: "center" }}>
      <View style={{ width: w, borderRadius: 8, borderWidth: wybrany || podswietl ? 2 : 1.5, borderColor: ramka, overflow: "hidden", backgroundColor: "rgba(8,13,22,0.82)", ...web({ backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 45%, rgba(0,0,0,0.25) 100%)", boxShadow: wybrany || podswietl ? "0 0 14px rgba(255,255,255,0.6)" : "0 4px 10px rgba(0,0,0,0.55)" }) }}>
        <View style={{ height: twarz, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
          <View style={{ marginBottom: -2 }}><TwarzZawodnika s={s} z={z} rozmiar={twarz} /></View>
          <Text style={{ position: "absolute", left: 2, top: 0, color: kol, fontSize: Math.max(10, w * (xi ? 0.21 : 0.24)), fontWeight: "900", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px #000, 0 0 4px #000" }) }}>{xi ? ocena!.toFixed(1).replace(".", ",") : ovr}</Text>
          {klub ? <View style={{ position: "absolute", right: 1, top: 1 }}><Herb klub={klub} rozmiar={Math.round(w * 0.26)} /></View>
            : <Text style={{ position: "absolute", right: 2, top: 1, color: "#fff", fontSize: Math.max(8.5, w * 0.17), fontWeight: "900", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px #000" }) }}>{z.numer || ""}</Text>}
          {!xi && jestMlodziezowcem(z) ? <Text style={{ position: "absolute", right: 2, bottom: 2, color: "#0b1a10", backgroundColor: K.zielony, borderRadius: 3, paddingHorizontal: 2, fontSize: 7.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", overflow: "hidden" }}>M</Text> : null}
          {!xi && <Ikony z={z} />}
        </View>
        <View style={{ backgroundColor: M.tloKlubu, borderTopWidth: 1.5, borderTopColor: M.akcent, paddingHorizontal: 2, paddingVertical: 1 }}>
          <Text numberOfLines={1} style={{ color: "#fff", fontSize: Math.max(8.5, w * 0.17), fontWeight: "800", textAlign: "center", fontFamily: CZCIONKA }}>{z.nazwisko}</Text>
        </View>
        {!xi && <View style={{ height: 3, backgroundColor: "rgba(0,0,0,0.6)" }}><View style={{ width: `${Math.max(3, Math.min(100, z.kondycja))}%`, height: 3, backgroundColor: KOL_KOND(z.kondycja) }} /></View>}
      </View>
      {poza ? (
        <View style={{ marginTop: 1, backgroundColor: "rgba(0,0,0,0.72)", borderRadius: 5, paddingHorizontal: 3, minWidth: w * 0.9, alignItems: "center" }}>
          <Text numberOfLines={1} style={{ color: d < 0.8 ? "#ff6470" : "#ff9f43", fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", fontFamily: CZCIONKA }}>⚠{etykieta} −{ovrInt(z.umiej) - ovrInt(ovr)}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
const KOLOR_OCENY_MECZU = (o: number) => (o >= 8.5 ? "#2fe0c8" : o >= 7.5 ? "#3fd47f" : o >= 6.5 ? "#ffce47" : o >= 5.5 ? "#ff9f43" : "#ff6470");

/** Karta na ławce (większa, z pozycją i kondycją). */
function KartaLawka({ s, z, wybrany, onPress }: { s: StanGry; z: Zawodnik; wybrany: boolean; onPress?: () => void }) {
  const niedost = z.kontuzja > 0 || z.zawieszenie > 0;
  const poz = z.pozS ? SKROT_POZ[z.pozS] : z.poz;
  const ovr = ovrInt(z.umiej);
  return (
    <Pressable onPress={onPress} accessibilityLabel={`${z.nazwisko} (ławka)`} style={{ width: 64, borderRadius: 10, borderWidth: wybrany ? 2 : 1, borderColor: wybrany ? M.akcent : "rgba(255,255,255,0.16)", overflow: "hidden", backgroundColor: "#101b2a", opacity: niedost ? 0.55 : 1, ...web({ backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 50%, rgba(0,0,0,0.2) 100%)" }) }}>
      <View style={{ height: 40, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
        <View style={{ marginBottom: -2 }}><TwarzZawodnika s={s} z={z} rozmiar={40} /></View>
        <Text style={{ position: "absolute", left: 3, top: 1, color: kolorOceny(ovr), fontSize: 14, fontWeight: "900", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px #000, 0 0 4px #000" }) }}>{ovr}</Text>
        <Text style={{ position: "absolute", right: 3, top: 2, color: "#fff", fontSize: 10, fontWeight: "900", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px #000" }) }}>{z.numer || ""}</Text>
        <Ikony z={z} />
      </View>
      <View style={{ backgroundColor: M.tloKlubu, borderTopWidth: 1.5, borderTopColor: M.akcent, paddingVertical: 1, paddingHorizontal: 2 }}>
        <Text numberOfLines={1} style={{ color: "#fff", fontSize: 10, fontWeight: "800", textAlign: "center", fontFamily: CZCIONKA }}>{z.nazwisko}</Text>
      </View>
      <View style={[st.wiersz, { justifyContent: "center", paddingVertical: 1 }]}>
        <Text style={{ color: KOLOR_POZ[z.poz] ?? K.szary, fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", fontFamily: CZCIONKA }}>{poz}</Text>
        {jestMlodziezowcem(z) ? <Text style={{ color: K.zielony, fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", marginLeft: 3 }}>M</Text> : null}
      </View>
      <View style={{ height: 3, backgroundColor: "rgba(0,0,0,0.6)" }}><View style={{ width: `${Math.max(3, Math.min(100, z.kondycja))}%`, height: 3, backgroundColor: KOL_KOND(z.kondycja) }} /></View>
    </Pressable>
  );
}
