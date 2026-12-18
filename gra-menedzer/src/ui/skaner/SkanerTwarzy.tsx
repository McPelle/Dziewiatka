// Skaner twarzy (łatka 1.17.1) — okno skanera w kreatorach wyglądu (kawałek JS ładowany przy pierwszym otwarciu).
// Selfie albo zdjęcie z telefonu (+ opcjonalnie z boku) → punkty twarzy liczone w urządzeniu → dopasowanie NASZEJ głowy 3D
// (engine/skanerTwarzy) → podgląd: zdjęcie obok obracanej głowy, przed/po, wskaźnik dopasowania → „Zastosuj” = suwaki edytora
// (do dalszej korekty). Zdjęcie żyje tylko w pamięci tego okna — po zamknięciu znika; do gry trafiają wyłącznie parametry.
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, PanResponder, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { skanujTwarz, type WynikSkanu } from "../../engine/skanerTwarzy";
import type { Wariant } from "../../engine/skanerTwarzy/wyglad";
import { ustawWygladOsoby, wygladOsoby } from "../../engine/wygladOsoby";
import { zaladujTwarz3d } from "../leniwe/twarz3d";
import { CZCIONKA, K, st, web } from "../styl";
import { KOL, ODST } from "../ds/tokeny";
import { tylkoZmiany } from "../zawodnik/wygladSchemat";
import { opcjeSkanu, scalSkan, type OsobaSkanu } from "./adapter";
import { podgladZPunktami, przygotujDetektor, ROZMIAR_SKANERA_MB, wczytajZdjecie, wybierzPlik, wykryjTwarz, type ZdjecieWPamieci } from "./detektor";

export interface PropsSkanera {
  osoba: OsobaSkanu;
  /** bieżące wartości edytora (pełne) i wartości z DNA */ v: Record<string, number>; baza: Record<string, number>;
  /** wynik zaakceptowany: pełne wartości edytora po skanie */ onZastosuj: (v: Record<string, number>) => void;
  onZamknij: () => void;
}

type Etap = { t: "start" } | { t: "pracuje"; opis: string; postep?: number } | { t: "blad"; tekst: string } | { t: "wynik" };
export const TEKST_PRYWATNOSCI_SKANERA = "🔒 Zdjęcie nie opuszcza urządzenia: skaner liczy wszystko lokalnie, a w grze zapisuje tylko parametry twarzy — bez zdjęcia.";
const KATY = [-0.85, -0.6, -0.36, -0.14, 0, 0.14, 0.36, 0.6, 0.85];

export function SkanerTwarzy(p: PropsSkanera) {
  const [etap, setEtap] = useState<Etap>({ t: "start" });
  const [przod, setPrzod] = useState<{ z: ZdjecieWPamieci; podglad: string } | null>(null);
  const [bok, setBok] = useState<{ z: ZdjecieWPamieci; podglad: string } | null>(null);
  const [wynik, setWynik] = useState<WynikSkanu | null>(null);
  const [vPo, setVPo] = useState<Record<string, number> | null>(null);
  const [widok, setWidok] = useState<"po" | "przed">("po");
  // runda 2: wybór wariantu fryzury i zarostu jednym dotknięciem (domyślnie najbardziej prawdopodobny)
  const [wyb, setWyb] = useState<{ fryzura: number; zarost: number }>({ fryzura: 0, zarost: 0 });
  const warianty = wynik?.wyglad.warianty;
  const vWybrane = useMemo(() => {
    if (!vPo || !warianty) return vPo;
    return { ...vPo, ...(warianty.fryzura[wyb.fryzura]?.v ?? {}), ...(warianty.zarost[wyb.zarost]?.v ?? {}) };
  }, [vPo, warianty, wyb]);
  const okno = useWindowDimensions(); const szer = Math.min(okno.width - 24, 760); const kol = szer > 560 ? 2 : 1;
  const zyje = useRef(true); useEffect(() => () => { zyje.current = false; }, []);

  const skanuj = async (pz: ZdjecieWPamieci, bz: ZdjecieWPamieci | null) => {
    try {
      setEtap({ t: "pracuje", opis: "Przygotowuję skaner…" });
      await przygotujDetektor((u) => { if (zyje.current) setEtap({ t: "pracuje", opis: `Pobieram skaner (${ROZMIAR_SKANERA_MB.toFixed(1).replace(".", ",")} MB, tylko za pierwszym razem)…`, postep: u }); });
      setEtap({ t: "pracuje", opis: "Szukam twarzy i 478 punktów…" });
      const wp = await wykryjTwarz(pz.plotno);
      if (!wp) { setEtap({ t: "blad", tekst: "Nie znalazłem twarzy na zdjęciu. Spróbuj zdjęcia z przodu, przy dobrym świetle, bez czapki i okularów — albo ustaw wygląd suwakami jak dotąd." }); return; }
      const wb = bz ? await wykryjTwarz(bz.plotno) : null;
      setEtap({ t: "pracuje", opis: "Dopasowuję kształt głowy i kolory…" });
      await new Promise((r) => setTimeout(r, 30));
      const w = skanujTwarz(
        { punkty: wp.punkty, szer: pz.obraz.szer, wys: pz.obraz.wys, obraz: pz.obraz, mimika: wp.mimika, ileTwarzy: wp.ileTwarzy },
        wb && bz ? { punkty: wb.punkty, szer: bz.obraz.szer, wys: bz.obraz.wys, obraz: bz.obraz, mimika: wb.mimika, ileTwarzy: wb.ileTwarzy } : null,
        opcjeSkanu(p.osoba, p.v, p.baza),
      );
      if (bz && !wb) w.uwagi.push({ poziom: "uwaga", tekst: "Na zdjęciu z boku nie znalazłem twarzy — użyłem tylko zdjęcia z przodu." });
      if (!zyje.current) return;
      setPrzod({ z: pz, podglad: podgladZPunktami(pz, wp.punkty) });
      if (bz) setBok({ z: bz, podglad: podgladZPunktami(bz, wb?.punkty ?? null) });
      setWynik(w);
      if (!w.ok) { setEtap({ t: "blad", tekst: w.uwagi.filter((u) => u.poziom === "blad").map((u) => u.tekst).join(" ") + " Możesz też ustawić wygląd suwakami jak dotąd." }); return; }
      setVPo(scalSkan(p.v, w.wyglad.v)); setWyb({ fryzura: 0, zarost: 0 }); setWidok("po"); setEtap({ t: "wynik" });
    } catch (e) {
      setEtap({ t: "blad", tekst: `Skaner nie zadziałał na tym urządzeniu (${String((e as Error)?.message ?? e).slice(0, 80)}). Wygląd ustawisz suwakami jak dotąd.` });
    }
  };
  // wybierzPlik MUSI być wołany przed pierwszym await (gest użytkownika — iOS Safari inaczej nie otworzy aparatu/galerii)
  const wybierz = async (rodzaj: "przod" | "bok", aparat: boolean) => {
    const f = await wybierzPlik(aparat); if (!f) return;
    try {
      setEtap({ t: "pracuje", opis: "Wczytuję zdjęcie…" });
      const z = await wczytajZdjecie(f);
      if (rodzaj === "przod") { setPrzod({ z, podglad: z.podglad }); await skanuj(z, bok?.z ?? null); }
      else { setBok({ z, podglad: z.podglad }); if (przod) await skanuj(przod.z, z); else setEtap({ t: "start" }); }
    } catch { setEtap({ t: "blad", tekst: "Nie udało się odczytać zdjęcia. Wybierz inne (JPG, PNG, HEIC z telefonu)." }); }
  };
  const zamknij = () => { setPrzod(null); setBok(null); setWynik(null); p.onZamknij(); }; // zdjęcia znikają z pamięci razem z oknem

  return (
    <Modal visible transparent animationType="fade" onRequestClose={zamknij}>
      <View style={[{ flex: 1, backgroundColor: "rgba(0,0,0,0.74)", justifyContent: "center", alignItems: "center", padding: 10 }, web({ backdropFilter: "blur(6px)" })]}>
        <ScrollView style={{ maxWidth: 780, width: "100%" }} contentContainerStyle={[st.karta, { marginHorizontal: 0, paddingBottom: 18 }]}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={[st.tytul, { fontSize: 19, flex: 1 }]}>📷 Skaner twarzy</Text>
            <Pressable onPress={zamknij} accessibilityRole="button" accessibilityLabel="Zamknij skaner" style={st.przyciskIkona}><Text style={{ color: K.szary, fontSize: 20, fontWeight: "900" }}>✕</Text></Pressable>
          </View>
          <Text style={[st.maly, { color: K.zielony, marginTop: 2 }]}>{TEKST_PRYWATNOSCI_SKANERA}</Text>

          {etap.t === "start" || etap.t === "blad" ? (
            <View style={{ marginTop: ODST.m }}>
              {etap.t === "blad" ? <View style={{ borderWidth: 1, borderColor: KOL.ostrzezenie, borderRadius: 12, padding: 10, marginBottom: ODST.m, backgroundColor: "rgba(255,181,71,0.08)" }}><Text style={[st.tekst, { color: KOL.ostrzezenie, fontSize: 14 }]}>⚠️ {etap.tekst}</Text></View> : null}
              <Text style={[st.tekst, { fontWeight: "800" }]}>1. Zdjęcie z przodu</Text>
              <Text style={st.maly}>Patrz prosto w obiektyw, spokojna mina, zamknięte usta, równe światło (bez mocnego cienia), bez okularów i czapki. Najlepiej z odległości wyciągniętej ręki lub dalej.</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                <Przycisk t="🤳 Zrób selfie" glowny onP={() => wybierz("przod", true)} />
                <Przycisk t="🖼️ Wybierz zdjęcie" onP={() => wybierz("przod", false)} />
              </View>
              <Text style={[st.tekst, { fontWeight: "800", marginTop: ODST.m }]}>2. Zdjęcie z boku (opcjonalnie)</Text>
              <Text style={st.maly}>Głowa obrócona o ok. 45° — drugi widok tej samej twarzy (kształt liczony z obu zdjęć).</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                <Przycisk t={bok ? "✔ Zdjęcie z boku — zmień" : "➕ Dodaj zdjęcie z boku"} onP={() => wybierz("bok", false)} />
                {bok ? <Przycisk t="Usuń" onP={() => setBok(null)} /> : null}
              </View>
              {etap.t === "blad" ? <Przycisk t="Wróć do kreatora" onP={zamknij} /> : null}
            </View>
          ) : null}

          {etap.t === "pracuje" ? (
            <View style={{ alignItems: "center", paddingVertical: 28, gap: 10 }}>
              <ActivityIndicator color={K.akcent} size="large" />
              <Text style={[st.tekst, { textAlign: "center" }]}>{etap.opis}</Text>
              {etap.postep != null ? <Pasek u={etap.postep} kolor={K.akcent} /> : null}
            </View>
          ) : null}

          {etap.t === "wynik" && wynik && vPo && vWybrane && przod ? (
            <View style={{ marginTop: ODST.m }}>
              <View style={{ flexDirection: kol === 2 ? "row" : "column", gap: 12, alignItems: "center", justifyContent: "center" }}>
                <View style={{ alignItems: "center" }}>
                  <Zdjecie uri={przod.podglad} szer={kol === 2 ? 300 : Math.min(320, szer - 40)} />
                  {bok ? <Image source={{ uri: bok.podglad }} style={{ width: 90, height: 90 * bok.z.obraz.wys / bok.z.obraz.szer, borderRadius: 8, marginTop: 6 }} accessibilityLabel="Zdjęcie z boku" /> : null}
                  <Text style={[st.maly, { marginTop: 4 }]}>Twoje zdjęcie (punkty twarzy)</Text>
                </View>
                <View style={{ alignItems: "center" }}>
                  <GlowaObrotowa osoba={p.osoba} v={widok === "po" ? vWybrane : p.v} baza={p.baza} rozmiar={kol === 2 ? 300 : Math.min(320, szer - 40)} />
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                    {(["przed", "po"] as const).map((w) => (
                      <Pressable key={w} onPress={() => setWidok(w)} accessibilityRole="button" accessibilityState={{ selected: widok === w }} style={[st.chip, { minHeight: 36, paddingVertical: 4 }, widok === w ? st.chipAktywny : null]}>
                        <Text style={[{ color: K.tekst, fontWeight: "800", fontFamily: CZCIONKA }, widok === w ? st.chipTekstAktywny : null]}>{w === "po" ? "Po skanie" : "Przed"}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
              {warianty ? (["fryzura", "zarost"] as const).map((rodz) => warianty[rodz].length > 1 ? (
                <Warianty key={rodz} tytul={rodz === "fryzura" ? "Fryzura — wybierz, która pasuje" : "Zarost — wybierz, który pasuje"} lista={warianty[rodz]} wybrany={wyb[rodz]}
                  onWybierz={(i) => { setWyb((x) => ({ ...x, [rodz]: i })); setWidok("po"); }} osoba={p.osoba} vBaza={vWybrane} baza={p.baza} />
              ) : null) : null}
              <Dopasowanie z={wynik.zgodnosc} profil={!!bok} />
              {wynik.uwagi.length ? <View style={{ marginTop: 8 }}>{wynik.uwagi.map((u, i) => <Text key={i} style={[st.maly, { color: KOL.ostrzezenie }]}>⚠️ {u.tekst}</Text>)}</View> : null}
              <View style={{ marginTop: 8 }}>{wynik.wyglad.opisy.map((o, i) => <Text key={i} style={st.maly}>• {o}</Text>)}</View>
              <Text style={[st.maly, { marginTop: 6 }]}>Po zastosowaniu wszystkie suwaki (Głowa, Twarz, Włosy) zostają do ręcznej korekty — „Cofnij” przywraca poprzedni wygląd.</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, justifyContent: "center" }}>
                <Przycisk t="✔ Zastosuj i popraw suwakami" glowny onP={() => { p.onZastosuj(vWybrane); zamknij(); }} />
                <Przycisk t="Inne zdjęcie" onP={() => { setEtap({ t: "start" }); }} />
                <Przycisk t="Anuluj" onP={zamknij} />
              </View>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

/** Kolejka renderów głowy: rejestr wyglądu jest wspólny, więc miniatury i obracana głowa renderują się po kolei. */
let kolejkaRenderu: Promise<unknown> = Promise.resolve();
function wKolejce<T>(f: () => Promise<T>): Promise<T> { const r = kolejkaRenderu.then(f, f); kolejkaRenderu = r.catch(() => undefined); return r; }

/** Warianty fryzury albo zarostu: miniatury głowy z przodu, dotknięcie = wybór (podgląd i „Zastosuj” biorą wybrany). */
function Warianty({ tytul, lista, wybrany, onWybierz, osoba, vBaza, baza }: { tytul: string; lista: Wariant[]; wybrany: number; onWybierz: (i: number) => void; osoba: OsobaSkanu; vBaza: Record<string, number>; baza: Record<string, number> }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={[st.tekst, { fontWeight: "800" }]}>{tytul}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
        {lista.map((w, i) => (
          <Pressable key={i} onPress={() => onWybierz(i)} accessibilityRole="button" accessibilityState={{ selected: wybrany === i }} accessibilityLabel={`${w.opis}, ${Math.round(w.p * 100)}%`}
            style={{ alignItems: "center", padding: 4, borderRadius: 10, borderWidth: 2, borderColor: wybrany === i ? K.akcent : "transparent", backgroundColor: wybrany === i ? "rgba(255,206,71,0.10)" : "transparent" }}>
            <Miniatura osoba={osoba} v={{ ...vBaza, ...w.v }} baza={baza} />
            <Text style={[st.maly, { maxWidth: 104, textAlign: "center", color: wybrany === i ? K.akcent : K.tekst }]} numberOfLines={2}>{w.opis}</Text>
            <Text style={[st.maly, { fontSize: 11 }]}>{i === 0 ? "najbardziej prawdopodobne" : `${Math.round(w.p * 100)}%`}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
function Miniatura({ osoba, v, baza }: { osoba: OsobaSkanu; v: Record<string, number>; baza: Record<string, number> }) {
  const [u, setU] = useState<string | null>(null);
  const klucz = useMemo(() => JSON.stringify(tylkoZmiany(v, baza).v), [v, baza]);
  useEffect(() => {
    let ok = true;
    wKolejce(async () => {
      if (!ok) return null;
      const m = await zaladujTwarz3d(); const stare = wygladOsoby(osoba.dna);
      try { ustawWygladOsoby(osoba.dna, tylkoZmiany(v, baza)); return await m.glowa3dWidok({ dna: osoba.dna, seed: `kz${osoba.dna}`, wiek: osoba.wiek, rola: osoba.rola, przezroczyste: true }, { obrot: 0.25, rozmiar: 192 }); }
      finally { ustawWygladOsoby(osoba.dna, stare ?? null); }
    }).then((x) => { if (ok) setU(x ?? null); }).catch(() => undefined);
    return () => { ok = false; };
  }, [klucz, osoba.dna, osoba.wiek, osoba.rola]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={[{ width: 96, height: 96, borderRadius: 8, backgroundColor: "#1a2432", alignItems: "center", justifyContent: "center", overflow: "hidden" }, web({ backgroundImage: "radial-gradient(circle at 50% 40%, #2b3a50, #111925)" })]}>
      {u ? <Image source={{ uri: u }} style={{ width: 96, height: 96 }} /> : <ActivityIndicator color={K.akcent} />}
    </View>
  );
}

function Przycisk({ t, onP, glowny }: { t: string; onP: () => void; glowny?: boolean }) {
  return (
    <Pressable onPress={onP} accessibilityRole="button" style={[st.przyciskMaly, { marginBottom: 0 }, glowny ? { borderColor: K.akcent, backgroundColor: "rgba(255,206,71,0.14)" } : null]}>
      <Text style={[st.przyciskMalyTekst, glowny ? { color: K.akcent } : null]}>{t}</Text>
    </Pressable>
  );
}
function Pasek({ u, kolor }: { u: number; kolor: string }) {
  return <View style={{ width: 240, height: 8, borderRadius: 4, backgroundColor: KOL.pow3, overflow: "hidden" }}><View style={{ width: `${Math.round(u * 100)}%`, height: 8, backgroundColor: kolor }} /></View>;
}
function Zdjecie({ uri, szer }: { uri: string; szer: number }) {
  const [wys, setWys] = useState(szer);
  useEffect(() => { Image.getSize(uri, (w, h) => setWys(Math.min(szer * 1.4, (szer * h) / w)), () => undefined); }, [uri, szer]);
  return <Image source={{ uri }} style={{ width: szer, height: wys, borderRadius: 12, backgroundColor: "#222" }} resizeMode="cover" accessibilityLabel="Zdjęcie twarzy z punktami" />;
}
function Dopasowanie({ z, profil }: { z: number; profil: boolean }) {
  const kolor = z >= 80 ? KOL.sukces : z >= 60 ? KOL.ostrzezenie : KOL.blad;
  return (
    <View style={{ marginTop: 12, alignItems: "center", gap: 4 }}>
      <Text style={[st.tekst, { fontWeight: "900" }]}>Dopasowanie kształtu: <Text style={{ color: kolor }}>{z}%</Text></Text>
      <Pasek u={z / 100} kolor={kolor} />
      <Text style={[st.maly, { textAlign: "center" }]}>{z >= 80 ? "Bardzo dobre — punkty twarzy pokrywają się z modelem." : z >= 60 ? "Dobre — sprawdź szczegóły suwakami." : "Słabe — spróbuj zdjęcia z przodu przy lepszym świetle."}{profil ? " Użyto też zdjęcia z boku." : ""}</Text>
    </View>
  );
}

/** Obracana głowa 3D (ten sam silnik co portrety gry): klatki pod kilkoma kątami, przeciąganie lub auto-obrót. */
function GlowaObrotowa({ osoba, v, baza, rozmiar }: { osoba: OsobaSkanu; v: Record<string, number>; baza: Record<string, number>; rozmiar: number }) {
  const [klatki, setKlatki] = useState<(string | null)[]>([]);
  const [i, setI] = useState(4); const [auto, setAuto] = useState(true);
  const klucz = useMemo(() => JSON.stringify(tylkoZmiany(v, baza).v), [v, baza]);
  useEffect(() => {
    let ok = true; setKlatki([]);
    (async () => {
      const m = await zaladujTwarz3d(); const out: (string | null)[] = KATY.map(() => null);
      const stare = wygladOsoby(osoba.dna);
      try {
        // najpierw widok z przodu (od razu na ekranie), potem kolejne kąty na boki
        for (const [n, j] of [4, 3, 5, 2, 6, 1, 7, 0, 8].entries()) {
          out[j] = await wKolejce(async () => { ustawWygladOsoby(osoba.dna, tylkoZmiany(v, baza)); return m.glowa3dWidok({ dna: osoba.dna, seed: `kz${osoba.dna}`, wiek: osoba.wiek, rola: osoba.rola, przezroczyste: true }, { obrot: KATY[j], rozmiar: 320 }); });
          if (!ok) return;
          if (n === 0 || n === KATY.length - 1) setKlatki([...out]);
        }
      } finally { ustawWygladOsoby(osoba.dna, stare ?? null); }
    })().catch(() => undefined);
    return () => { ok = false; };
  }, [klucz, osoba.dna, osoba.wiek, osoba.rola]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!auto || klatki.some((x) => !x)) return;
    let kier = 1; const t = setInterval(() => setI((x) => { if (x + kier >= KATY.length || x + kier < 0) kier = -kier; return x + kier; }), 260);
    return () => clearInterval(t);
  }, [auto, klatki]);
  const start = useRef({ i: 4 });
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { setAuto(false); setI((x) => { start.current.i = x; return x; }); },
    onPanResponderMove: (_, g) => setI(Math.max(0, Math.min(KATY.length - 1, start.current.i + Math.round(g.dx / 28)))),
  }), []);
  const u = klatki[i] ?? klatki[4] ?? null;
  return (
    <View {...pan.panHandlers} style={[{ width: rozmiar, height: rozmiar, borderRadius: 12, backgroundColor: "#1a2432", alignItems: "center", justifyContent: "center", overflow: "hidden" }, web({ cursor: "grab", touchAction: "none", userSelect: "none", backgroundImage: "radial-gradient(circle at 50% 40%, #2b3a50, #111925)" })]}
      accessibilityLabel="Głowa 3D po skanie — przeciągnij, by obrócić">
      {u ? <Image source={{ uri: u }} style={{ width: rozmiar, height: rozmiar }} /> : <ActivityIndicator color={K.akcent} />}
      <Text style={{ position: "absolute", bottom: 6, color: "rgba(255,255,255,0.55)", fontSize: 11, fontFamily: CZCIONKA }}>↔ przeciągnij, by obrócić</Text>
    </View>
  );
}
