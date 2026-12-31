// Strój na zawodniku — „wygląd 3D, koszt 2D”: zamiast żywej sceny WebGL na ekranie (dawny podgląd 360° w karcie klubu,
// profilu zawodnika i strojach kadry trzymał kontekst przez cały czas oglądania ekranu) jeden obraz z 3D: prawdziwy model
// zawodnika z DNA (twarz, karnacja, sylwetka), tkanina, światło studyjne, cienie — wyrenderowany raz (obrazPostaci.ts),
// potem zwykła grafika z pamięci. Do czasu gotowego obrazu: rysunek stroju (StrojSvg — miniatura 3D albo wektor).
// Obrót 360° palcem — tylko w oknie (Okno360: pełne 3D, gesty, kontekst zwalniany po zamknięciu).
// Bez WebGL: dotychczasowy podgląd (Stroj360 → obrót 2D przód/tył).
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Platform, Pressable, ScrollView, Text, View, type StyleProp, type ViewStyle } from "react-native";
import type { Zawodnik } from "../../engine/types";
import { imieINazwisko } from "../../engine/odmiana";
import { webglDostepny } from "../leniwe/stroj3d";
import { leniwy } from "../leniwe/leniwy";
import { StrojSvg } from "../StrojSvg";
import { CZCIONKA, K, web } from "../styl";
import { opcjeKompletu, Stroj360, przygotuj360, type PropsStroj360 } from "../stroj360/Stroj360";
import type { Opcje360 } from "../stroj360/typy";
import { dprObrazu } from "./kolejka";
import { obrazPostaciSprawdzony, obrazPostaciZPamieci, odrzucObrazPostaci } from "./obrazPostaci";
import type { OpcjePostaci3D } from "./typy";

const Okno360 = leniwy<{ widoczny: boolean; onZamknij: () => void; opcje: Opcje360 }>(() => import("../stroj360/Stroj360").then((m) => m.Okno360), { ladujGdy: (x) => x.widoczny });

/** P7 (punkt 53): w miniaturze (profil zawodnika na telefonie) bez sezonu w etykiecie kompletu — „Bramkarski 1 2026/27”
 *  wychodził poza kartę; sezon jest w tytule okna 360°. */
const etykietaKompakt = (e: string) => e.replace(/\s+\d{4}(\/\d{2})?$/, "");
/** Chipy kompletów w miniaturze: wspólne pierwsze słowo („Bramkarski 1”, „Bramkarski 2”) zostaje tylko w pierwszym chipie. */
export function etykietyKompakt(lista: string[]): string[] {
  const e = lista.map(etykietaKompakt);
  const pierwsze = e.map((x) => x.split(" ")[0]);
  return e.length > 1 && pierwsze.every((p) => p === pierwsze[0]) && e.every((x) => x.includes(" ")) ? e.map((x, i) => (i ? x.slice(pierwsze[0].length + 1) : x)) : e;
}

export interface PropsStrojObraz3D extends PropsStroj360 {
  /** zawodnicy z kadry klubu w strojach (twarz i sylwetka z DNA): pole — komplety z pola, bramkarz — bramkarskie; numer i nazwisko z nich */
  modele?: { pole?: Zawodnik | null; bramkarz?: Zawodnik | null };
}

const Chip = ({ t, on, akt, maly }: { t: string; on: () => void; akt?: boolean; maly?: boolean }) => (
  // cel dotyku 44 px (#69 etap 5) — pigułka zostaje mała, przezroczysty margines dotyku dookoła
  <Pressable onPress={on} accessibilityRole="button" accessibilityState={{ selected: !!akt }} style={{ minHeight: 44, justifyContent: "center", marginRight: 5 }}>
    <View style={{ paddingVertical: maly ? 3 : 5, paddingHorizontal: maly ? 7 : 10, borderRadius: 14, borderWidth: 1, borderColor: akt ? K.akcent : "rgba(255,255,255,0.22)", backgroundColor: akt ? "rgba(255,206,71,0.22)" : "rgba(5,8,13,0.55)", minHeight: maly ? 26 : 32, justifyContent: "center" }}>
      <Text style={{ color: akt ? K.akcent : K.tekst, fontSize: maly ? 10.5 : 12, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
    </View>
  </Pressable>
);

/** Rozmiar obrazu w pikselach urządzenia: progi co 32 px (mniej wariantów w pamięci przy drobnych zmianach układu). */
const px = (css: number) => Math.max(64, Math.ceil((css * dprObrazu(3)) / 32) * 32);

export function StrojObraz3D(p0: PropsStrojObraz3D) {
  const w3d = Platform.OS === "web" && webglDostepny();
  if (!w3d) { const { modele: _m, ...reszta } = p0; return <Stroj360 {...reszta} />; }
  return <Obraz {...p0} />;
}

function Obraz(p0: PropsStrojObraz3D) {
  const { komplety, kompakt } = p0;
  const [ir, setIr] = useState(p0.rozgrywkiStart ?? 0);
  useEffect(() => { if (p0.rozgrywkiStart != null) setIr(p0.rozgrywkiStart); }, [p0.rozgrywkiStart]);
  const rz = p0.rozgrywki?.[ir];
  const p = useMemo(() => (rz ? { ...p0, naszywki: rz.naszywki, sponsorzy: rz.sponsorzy ?? p0.sponsorzy } : p0), [p0, rz]);
  const [idx, setIdx] = useState(Math.min(p.start ?? 0, Math.max(0, komplety.length - 1)));
  const [okno, setOkno] = useState(false);
  const k = komplety[idx] ?? komplety[0];
  const szer = p.szer ?? 300, wys = p.wys ?? Math.round(szer * 1.45);
  const model = (kk: typeof k) => (kk?.bramkarz ? p.modele?.bramkarz : p.modele?.pole) ?? p.zawodnik ?? undefined;
  const opcje = (kk: typeof k): OpcjePostaci3D | null => {
    if (!kk) return null;
    const z = model(kk);
    const st = opcjeKompletu(p, kk);
    if (z && p.modele) st.numer = z.numer || st.numer; // zawodnik z kadry: jego numer
    return { stroj: st, zawodnik: z, poziom: p.poziom, osoba: z ? undefined : p.osoba, szer: px(szer), wys: px(wys) };
  };
  const o = opcje(k);
  const klucz = o ? JSON.stringify([o.stroj, o.zawodnik?.id, o.zawodnik?.dna, o.osoba, o.szer, o.wys]) : "";
  const [obraz, setObraz] = useState<string | null>(() => (o ? obrazPostaciZPamieci(o) : null));
  const zyje = useRef(true); useEffect(() => () => { zyje.current = false; }, []);
  // obraz pokazywany TYLKO po sprawdzeniu (dekoduje się i ma postać); render się nie udał / pusta klatka → rysunek 2D stroju
  // (StrojSvg) zamiast pustego miejsca — zgłoszenie 1.4 (iPhone): pusty „Wyjazdowy” KSZO, bo pusta klatka z utraconego
  // kontekstu WebGL siedziała w pamięci obrazów i w IndexedDB
  const [proba, setProba] = useState(0);
  useEffect(() => {
    if (!o) return;
    const z = obrazPostaciZPamieci(o); setObraz(z);
    let akt = true; const czeka = () => akt && zyje.current; // 2.3.0: po zamknięciu ekranu prace z kolejki nie ruszają
    const pozostale = () => { // w bezczynności: pozostałe komplety (przełączenie chipem bez czekania)
      for (const x of komplety) { if (x === k) continue; const ox = opcje(x); if (ox) void obrazPostaciSprawdzony(ox, { czeka }); }
    };
    if (z) pozostale();
    else obrazPostaciSprawdzony(o, { pilne: true, czeka }).then((u) => { if (!akt || !zyje.current) return; setObraz(u); if (u) pozostale(); }, () => akt && setObraz(null));
    return () => { akt = false; };
  }, [klucz, proba]); // eslint-disable-line react-hooks/exhaustive-deps
  // obraz nie wczytał się na ekranie (np. zwolniony adres blob:) — wpis do kosza i jedna ponowna próba, potem rysunek 2D
  const bladObrazu = () => { if (!o) return; odrzucObrazPostaci(o, obraz); setObraz(null); if (proba < 1) setProba((x) => x + 1); };
  if (!k || !o) return null;
  const z = model(k);
  const opcjeOkna: Opcje360 = (({ szer: _s, wys: _w, pelny: _p, kompakt: _k, style: _st, modele: _m, ...x }) => ({ ...x, start: idx, rozgrywkiStart: ir, zawodnik: z, numer: o.stroj.numer, tryb: z ? "postac" : x.tryb }))(p0);
  const wysRys = wys * 0.94, szerRys = Math.min(szer * 0.62, wysRys / 1.5);
  return (
    <View style={[{ width: p.pelny ? "100%" : szer }, p.style as StyleProp<ViewStyle>]}>
      <Pressable onPress={() => setOkno(true)} onPressIn={przygotuj360} accessibilityRole="imagebutton" accessibilityLabel={`Strój ${k.etykieta}${z ? ` na zawodniku ${z.nazwisko}` : ""} — dotknij, aby obrócić o 360 stopni`}
        style={[{ width: "100%", height: wys, alignItems: "center", justifyContent: "center" }, web({ cursor: "zoom-in" }) as ViewStyle]}>
        {obraz ? (
          <Image source={{ uri: obraz }} style={{ width: "100%", height: wys }} resizeMode="contain" onError={bladObrazu} />
        ) : (
          <View style={{ opacity: 0.9 }} /* placeholder: rysunek stroju (miniatura 3D z pamięci albo wektor) */>
            <StrojSvg kit={k.kit} szer={szerRys} bramkarz={k.bramkarz} numer={o.stroj.numer} herb={p.herb ?? null} sponsorzy={p.sponsorzy} naszywka={p.naszywka} naszywki={p.naszywki} edycja={o.stroj.edycja} opaski={o.stroj.opaski} />
          </View>
        )}
        <View style={{ position: "absolute", right: 4, bottom: 4, paddingHorizontal: kompakt ? 5 : 8, paddingVertical: 2, borderRadius: 10, backgroundColor: "rgba(5,8,13,0.6)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" }}>
          <Text style={{ color: K.tekst, fontSize: kompakt ? 9.5 : 11, fontWeight: "800", fontFamily: CZCIONKA }}>360°</Text>
        </View>
      </Pressable>
      {komplety.length > 1 ? (kompakt ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, flexGrow: 0 }}>
          {etykietyKompakt(komplety.map((x) => x.etykieta)).map((et, i) => <Chip key={i} t={et} akt={i === idx} maly on={() => setIdx(i)} />)}
        </ScrollView>
      ) : (
        <View style={{ marginTop: 6, flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
          {komplety.map((x, i) => <Chip key={i} t={x.etykieta} akt={i === idx} on={() => setIdx(i)} />)}
        </View>
      )) : kompakt ? <Text style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginTop: 3, fontWeight: "700", fontFamily: CZCIONKA }}>{etykietaKompakt(k.etykieta)}</Text> : null}
      {!kompakt && p0.rozgrywki && p0.rozgrywki.length > 1 ? (
        <View style={{ marginTop: 4 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
            {p0.rozgrywki.map((x, i) => <Chip key={i} t={x.etykieta} akt={i === ir} on={() => setIr(i)} />)}
          </View>
          {rz?.opis ? <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA, marginBottom: 2 }} numberOfLines={3}>{rz.opis}</Text> : null}
        </View>
      ) : null}
      {!kompakt ? <Text style={{ color: K.szary, fontSize: 11, textAlign: "center", marginTop: 2, fontFamily: CZCIONKA }}>{z ? `${imieINazwisko(z)} · ` : ""}dotknij, aby obrócić strój palcem</Text> : null}
      {okno ? <Okno360 widoczny onZamknij={() => setOkno(false)} opcje={opcjeOkna} /> : null}
    </View>
  );
}
