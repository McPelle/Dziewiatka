// „Ustaw skład na boisku” — ekran jak w FIFA/FM: boisko z Blendera, karty zawodników (twarz, nazwisko, numer, OVR w skali
// kolorów, kondycja, kontuzja/kartki), ławka jako przewijany pasek kart, przeciąganie (dotyk i mysz) z przyciąganiem do
// najbliższego slotu siatki FM, zamiana miejscami, WŁASNE FORMACJE (dowolny slot siatki, nazwa wynikowego ustawienia,
// zapis pod nazwą) i oznaczenie gry poza nominalną pozycją (kolor, ikonka i spadek OVR).
// Dotknięcia też działają: dotknij zawodnika → dotknij miejsca (slot, wolne pole siatki albo kartę na ławce).
import { useMemo, useRef, useState } from "react";
import { Animated, Modal, PanResponder, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import type { GestureResponderEvent, PanResponderGestureState } from "react-native";
import { tekstRocznika } from "./wiekOsoby";
import { FORMACJE, przydzielSloty, silaSkladu } from "../engine/mecz";
import { jestMlodziezowcem, liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../engine/swiat";
import { SKROT_POZ, dopasowanieDoSlotu } from "../data/pozycje";
import type { StanGry, Zawodnik } from "../engine/types";
import { CZCIONKA, K, KOLOR_POZ, st, web } from "./styl";
import { M } from "./motyw";
import { kolorOceny } from "./komponenty";
import { TwarzZawodnika } from "./Twarz";
import { BoiskoGrafika, BOISKO_PROPORCJA, naObraz, skalaPerspektywy } from "./Boisko";
import { SIATKA, SLOT, nazwaUstawienia, siatkaFormacji, standardowaDla, usunFormacje, wczytajFormacje, zapiszFormacje, zarejestrujWlasneFormacje } from "./formacje";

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
  useMemo(() => zarejestrujWlasneFormacje(s), [s]);
  const [formacja, setFormacja] = useState(t.formacja);
  const [siatka, setSiatka] = useState<string[]>(() => siatkaFormacji(s, t.formacja));
  const [ustaw, setUstaw] = useState<(string | null)[]>(() => przydzielSloty(s, t.sklad, t.formacja, !!t.reczneSloty).map((r) => r.id));
  const [wybrany, setWybrany] = useState<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [cel, setCel] = useState<Cel>(null);
  const [, setWer] = useState(0);
  const { width: szer, height: wys } = useWindowDimensions();
  const boiskoW = Math.round(Math.min(szer - 16, 470, Math.max(250, (wys - 262) * BOISKO_PROPORCJA)));
  const boiskoH = boiskoW / BOISKO_PROPORCJA;
  const kartaW = Math.round(Math.min(60, boiskoW * 0.835 * 0.185));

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
  const wlasne = wczytajFormacje(s);

  // ——— zapis ustawienia do taktyki (standardowa formacja albo własna, zarejestrowana w silniku) ———
  const zatwierdz = (nSiatka: string[], nUstaw: (string | null)[]) => {
    let klucz: string;
    const std = standardowaDla(nSiatka);
    if (std) {
      const g = siatkaFormacji(null, std);
      nUstaw = g.map((id) => nUstaw[nSiatka.indexOf(id)] ?? null); nSiatka = g; klucz = std;
    } else {
      const zap = wlasne.find((f) => !f.robocza && [...f.sloty].sort().join() === [...nSiatka].sort().join());
      klucz = zap ? zapiszFormacje(s, nSiatka, zap.nazwa.replace(/^★ /, "")) : zapiszFormacje(s, nSiatka);
    }
    setSiatka(nSiatka); setUstaw(nUstaw); setFormacja(klucz);
    const pelny = nUstaw.every(Boolean);
    t.formacja = klucz;
    t.sklad = pelny ? (nUstaw as string[]) : (nUstaw.filter(Boolean) as string[]);
    t.reczneSloty = pelny; t.auto = false;
    t.plan = { formacja: klucz, sklad: [...t.sklad], reczneSloty: pelny };
    odswiez();
  };

  const wybierzFormacje = (nazwa: string) => {
    const g = siatkaFormacji(s, nazwa);
    const gracze = ustaw.filter(Boolean) as string[];
    const re = przydzielSloty(s, gracze, nazwa).map((r) => r.id);
    setWybrany(null);
    zatwierdz(g, re);
  };
  const zapiszPodNazwa = () => {
    const dom = `Moja ${ksztalt}`;
    const n = Platform.OS === "web" && typeof window !== "undefined" ? window.prompt("Nazwa formacji (zapis w karierze):", dom) : dom;
    if (!n || !n.trim()) return;
    const klucz = zapiszFormacje(s, siatka, n);
    setFormacja(klucz); t.formacja = klucz; t.plan = { formacja: klucz, sklad: [...t.sklad], reczneSloty: t.reczneSloty }; odswiez(); setWer((w) => w + 1);
  };
  const usun = (nazwa: string) => {
    const ok = Platform.OS === "web" && typeof window !== "undefined" ? window.confirm(`Usunąć formację „${nazwa.replace(/^★ /, "")}”?`) : true;
    if (!ok) return;
    usunFormacje(s, nazwa); if (formacja === nazwa) zatwierdz(siatka, ustaw); setWer((w) => w + 1);
  };

  // ——— logika przenosin (wspólna dla przeciągania i dotknięć) ———
  const przenies = (d: Drag, c: Cel) => {
    if (!c) return;
    const nS = [...siatka], nU = [...ustaw];
    if (c === "lawka") { if (d.from != null) { nU[d.from] = null; zatwierdz(nS, nU); } return; }
    const j = nS.indexOf(c);
    if (d.from != null) {
      if (j === d.from) return;
      if (j >= 0) { [nU[d.from], nU[j]] = [nU[j], nU[d.from]]; } // zamiana miejscami
      else { if (nS[d.from] === "BR") return; nS[d.from] = c; } // nowe miejsce w siatce → własna formacja
    } else {
      if (j >= 0) nU[j] = d.id; // z ławki na zajęty/pusty slot (poprzedni schodzi na ławkę)
      else { const k = nU.findIndex((x, i) => !x && nS[i] !== "BR"); if (k < 0) return; nS[k] = c; nU[k] = d.id; }
    }
    zatwierdz(nS, nU);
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
    const lx = px - prost.current.bx, ly = py - prost.current.by;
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
    duch.setValue({ x: g.x0 - prost.current.kx - 32, y: g.y0 - prost.current.ky - 40 });
  };
  const ruch = (d: Drag, g: PanResponderGestureState) => {
    duch.setValue({ x: g.moveX - prost.current.kx - 32, y: g.moveY - prost.current.ky - 40 });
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
        <Text style={{ color: aktywny ? M.akcent : K.szary, fontSize: 11.5, fontWeight: "700", textAlign: "center", marginTop: 2, marginBottom: 5, marginHorizontal: 12, fontFamily: CZCIONKA }} numberOfLines={1}>{podpowiedz}</Text>
        {/* BOISKO */}
        <View ref={boiskoRef as never} style={{ alignSelf: "center" }} onLayout={zmierz}>
          <BoiskoGrafika szer={boiskoW}>
            {/* nazwa ustawienia na murawie */}
            <View pointerEvents="none" style={{ position: "absolute", left: 10, top: 6, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: "rgba(0,0,0,0.45)" }}>
              <Text style={{ color: "#fff", fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>{ksztalt}</Text>
            </View>
            {/* wolne sloty siatki (podświetlane w trakcie przeciągania / po wybraniu zawodnika) */}
            {aktywny && SIATKA.filter((x) => !siatka.includes(x.id) && kand.has(x.id)).map((x) => {
              const p = naObraz(x.x, x.y), r = Math.round(kartaW * 0.62 * skalaPerspektywy(x.y)), tu = cel === x.id;
              return (
                <Pressable key={x.id} onPress={() => klikWolny(x.id)} style={{ position: "absolute", left: p.x * boiskoW - r / 2, top: p.y * boiskoH - r / 2, width: r, height: r, borderRadius: r / 2, borderWidth: 2, borderStyle: tu ? "solid" : "dashed", borderColor: tu ? "#fff" : "rgba(255,255,255,0.55)", backgroundColor: tu ? M.akcentPoswiata : "rgba(0,0,0,0.25)", alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: "#fff", fontSize: 8.5, fontWeight: "900", fontFamily: CZCIONKA }}>{x.etykieta}</Text>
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
            {mlodzi >= wymog ? "✓" : "⚠"} Młodzieżowcy ({tekstRocznika(s.sezon)}): {mlodzi}/{wymog}
          </Text>
          {wybrany?.from != null && (
            <Pressable onPress={naLawke} style={({ pressed }) => [{ backgroundColor: K.karta2, borderWidth: 1, borderColor: K.czerwony, borderRadius: 10, paddingHorizontal: 12, minHeight: 36, justifyContent: "center", opacity: pressed ? 0.8 : 1 }]}>
              <Text style={{ color: K.czerwony, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>⬇ Na ławkę</Text>
            </Pressable>
          )}
        </View>

        {/* ŁAWKA — przewijany pasek kart */}
        <View style={{ marginTop: 6, marginHorizontal: 8, borderRadius: 14, paddingTop: 7, paddingBottom: 4, backgroundColor: cel === "lawka" ? M.akcentMiekki : "rgba(6,10,17,0.72)", borderWidth: 1, borderColor: cel === "lawka" ? M.akcent : "rgba(255,255,255,0.10)" }}>
          <Text style={[st.naglowek, { marginHorizontal: 8, marginBottom: 5, fontSize: 10.5 }]}>Ławka i kadra ({lawka.length}) — przeciągnij w górę na boisko</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 6, paddingBottom: 4 }}>
            {lawka.map((z) => (
              <View key={z.id} style={{ marginRight: 6, opacity: drag?.id === z.id ? 0.35 : 1 }}>
                <Przeciagalny d={{ id: z.id, from: null }} api={api} pion>
                  <KartaLawka s={s} z={z} wybrany={wybrany?.id === z.id} onPress={() => klikZawodnik({ id: z.id, from: null })} />
                </Przeciagalny>
              </View>
            ))}
          </ScrollView>
        </View>
        <Text style={{ color: K.szary, fontSize: 10.5, marginHorizontal: 14, marginTop: 6, lineHeight: 14, fontFamily: CZCIONKA }}>
          ⚠ pomarańczowa ramka = gra poza nominalną pozycją (OVR spada). Własne ustawienie zapisuje się samo jako „Własna …”; 💾 zapisuje je pod nazwą (przytrzymaj chip, by usunąć).
        </Text>
      </ScrollView>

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
  return <Text style={{ position: "absolute", left: -3, bottom: -2, fontSize: 9, ...web({ textShadow: "0 1px 2px #000" }) }}>{ik.join("")}</Text>;
}

/** Karta zawodnika na boisku: OVR (w kolorze skali) i numer nad twarzą, nazwisko na pasku w barwach klubu, kondycja. */
function KartaBoisko({ s, z, slot, etykieta, w, podswietl, wybrany, onPress }: { s: StanGry; z: Zawodnik; slot: Parameters<typeof dopasowanieDoSlotu>[1]; etykieta: string; w: number; podswietl: boolean; wybrany: boolean; onPress: () => void }) {
  const d = dopasowanieDoSlotu(z, slot);
  const poza = d < 0.999;
  const ovr = Math.floor(z.umiej * d);
  const kol = kolorOceny(ovr);
  const twarz = Math.round(w * 0.6);
  const ramka = wybrany || podswietl ? "#fff" : poza ? (d < 0.8 ? "#ff6470" : "#ff9f43") : "rgba(255,255,255,0.28)";
  return (
    <Pressable onPress={onPress} accessibilityLabel={`${z.nazwisko}, ${etykieta}`} style={{ alignItems: "center" }}>
      <View style={{ width: w, borderRadius: 8, borderWidth: wybrany || podswietl ? 2 : 1.5, borderColor: ramka, overflow: "hidden", backgroundColor: "rgba(8,13,22,0.82)", ...web({ backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 45%, rgba(0,0,0,0.25) 100%)", boxShadow: wybrany || podswietl ? `0 0 14px ${"rgba(255,255,255,0.6)"}` : "0 4px 10px rgba(0,0,0,0.55)" }) }}>
        <View style={{ height: twarz, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
          <View style={{ marginBottom: -2 }}><TwarzZawodnika s={s} z={z} rozmiar={twarz} /></View>
          <Text style={{ position: "absolute", left: 2, top: 0, color: kol, fontSize: Math.max(10, w * 0.24), fontWeight: "900", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px #000, 0 0 4px #000" }) }}>{ovr}</Text>
          <Text style={{ position: "absolute", right: 2, top: 1, color: "#fff", fontSize: Math.max(8.5, w * 0.17), fontWeight: "900", fontFamily: CZCIONKA, ...web({ textShadow: "0 1px 2px #000" }) }}>{z.numer || ""}</Text>
          {jestMlodziezowcem(z) ? <Text style={{ position: "absolute", right: 2, bottom: 2, color: "#0b1a10", backgroundColor: K.zielony, borderRadius: 3, paddingHorizontal: 2, fontSize: 7.5, fontWeight: "900", overflow: "hidden" }}>M</Text> : null}
          <Ikony z={z} />
        </View>
        <View style={{ backgroundColor: M.tloKlubu, borderTopWidth: 1.5, borderTopColor: M.akcent, paddingHorizontal: 2, paddingVertical: 1 }}>
          <Text numberOfLines={1} style={{ color: "#fff", fontSize: Math.max(8.5, w * 0.17), fontWeight: "800", textAlign: "center", fontFamily: CZCIONKA }}>{z.nazwisko}</Text>
        </View>
        <View style={{ height: 3, backgroundColor: "rgba(0,0,0,0.6)" }}><View style={{ width: `${Math.max(3, Math.min(100, z.kondycja))}%`, height: 3, backgroundColor: KOL_KOND(z.kondycja) }} /></View>
      </View>
      {poza ? (
        <View style={{ marginTop: 1, backgroundColor: "rgba(0,0,0,0.72)", borderRadius: 5, paddingHorizontal: 3 }}>
          <Text style={{ color: d < 0.8 ? "#ff6470" : "#ff9f43", fontSize: 8.5, fontWeight: "900", fontFamily: CZCIONKA }}>⚠ {etykieta} −{Math.round(z.umiej - ovr)}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Karta na ławce (większa, z pozycją i kondycją). */
function KartaLawka({ s, z, wybrany, onPress }: { s: StanGry; z: Zawodnik; wybrany: boolean; onPress?: () => void }) {
  const niedost = z.kontuzja > 0 || z.zawieszenie > 0;
  const poz = z.pozS ? SKROT_POZ[z.pozS] : z.poz;
  const ovr = Math.round(z.umiej);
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
        <Text style={{ color: KOLOR_POZ[z.poz] ?? K.szary, fontSize: 9.5, fontWeight: "900", fontFamily: CZCIONKA }}>{poz}</Text>
        {jestMlodziezowcem(z) ? <Text style={{ color: K.zielony, fontSize: 9, fontWeight: "900", marginLeft: 3 }}>M</Text> : null}
      </View>
      <View style={{ height: 3, backgroundColor: "rgba(0,0,0,0.6)" }}><View style={{ width: `${Math.max(3, Math.min(100, z.kondycja))}%`, height: 3, backgroundColor: KOL_KOND(z.kondycja) }} /></View>
    </Pressable>
  );
}
