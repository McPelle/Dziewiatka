import React, { useEffect, useRef } from "react";
import { ScrollView, Text, View } from "react-native";
import { mojaLiga } from "../engine/sezon";
import type { StanGry, Wynik } from "../engine/types";
import { Herb } from "./Herb";
import { daneKs } from "../data/sedziowie";
import { kartaObserwatora } from "../engine/generatorSedziow/smaczki";
import { CZCIONKA, K, KOLOR_POZ, st, web } from "./styl";
import { M, akcentA } from "./motyw";
import { PlakietkaPoz } from "./komponenty";
import { TwarzZawodnika } from "./Twarz";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { dec, zl } from "./format";
import { AnalizaPoMeczu } from "./realizm/AnalizaMeczu";
import { analizaDlaWyniku } from "../engine/realizmMeczu/analiza";

const KOLOR_OCENY = (o: number) => (o >= 8.5 ? K.zielony : o >= 7 ? K.akcent : o >= 5.5 ? K.szary : K.czerwony);

/** Relacja z ostatniego meczu + terminarz sezonu. */
import { oknoFifa } from "../engine/realia5";
import { dataKolejki, kalendarzSzczebla } from "../engine/kalendarz";
import { opisGolaTla } from "../engine/generatorAkcji/tla";
export function Terminarz({ s }: { s: StanGry }) {
  const liga = mojaLiga(s);
  const ostatni = ostatniMecz(s);
  const przew = useRef<any>(null); const yKarty = useRef(0); const yBiez = useRef<number | null>(null);
  useEffect(() => { const t = setTimeout(() => { if (yBiez.current != null && s.kolejka > 3) przew.current?.scrollTo({ y: Math.max(0, yKarty.current + yBiez.current - 160), animated: false }); }, 250); return () => clearTimeout(t); }, [s.kolejka]);
  const poz = s.kluby[s.mojKlub]?.poziom ?? 1; const kal = kalendarzSzczebla(liga.nazwa, poz);

  return (
    <ScrollView ref={przew} style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {s.relacjaPuchar && s.relacjaPuchar.sezon === s.sezon && (s.licznikDni ?? 0) - s.relacjaPuchar.licznik <= 4 && <Relacja s={s} w={s.relacjaPuchar.w} tytul={`🏆 ${s.relacjaPuchar.nazwa}`} />}
      {ostatni && <Relacja s={s} w={ostatni} />}
      <View style={st.karta} onLayout={(e) => { yKarty.current = e.nativeEvent.layout.y; }}>
        <Text style={st.naglowek}>Terminarz — {nazwaLigi(liga.nazwa)}</Text>
        {liga.terminarz.map((pary, r) => {
          const para = pary.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
          const wynik = liga.wyniki[r]?.find((w) => w.dom === s.mojKlub || w.gosc === s.mojKlub);
          if (!para) {
            return <Text key={r} style={[st.maly, { paddingVertical: 6 }]}>{r + 1}. kolejka — pauza</Text>;
          }
          const dom = s.kluby[para[0]];
          const gosc = s.kluby[para[1]];
          let kolor = K.szary;
          if (wynik) {
            const moje = wynik.dom === s.mojKlub ? wynik.gd : wynik.gg;
            const ich = wynik.dom === s.mojKlub ? wynik.gg : wynik.gd;
            kolor = moje > ich ? K.zielony : moje < ich ? K.czerwony : K.akcent;
          }
          const okno = (s.kluby[s.mojKlub]?.poziom ?? 9) <= 2 ? oknoFifa(r, liga.terminarz.length) : null;
          return (
            <React.Fragment key={r}>
            {okno && <Text style={[st.maly, { paddingVertical: 4, color: M.akcent, textAlign: "center" }]}>🌍 Okno FIFA ({okno}) — przerwa reprezentacyjna</Text>}
            <View onLayout={r === s.kolejka ? (e) => { yBiez.current = e.nativeEvent.layout.y; } : undefined} style={[st.wiersz, { paddingVertical: 7, minHeight: 48, borderTopWidth: 1, borderTopColor: K.linia, opacity: r === s.kolejka ? 1 : wynik ? 0.95 : 0.7 }, r === s.kolejka && { backgroundColor: akcentA(0.08), borderRadius: 10, paddingHorizontal: 4 }]}>
              <View style={{ width: 52 }}>
                <Text style={{ color: r === s.kolejka ? M.akcent : K.szary, fontWeight: "800", fontSize: 12 }}>{r + 1}.</Text>
                <Text style={{ color: K.szary, fontSize: 10.5 }} numberOfLines={1}>{dataKolejki(s.sezon, liga.terminarz.length, r, kal).tekst.replace(/\s*\d{4}$/, "").replace(/^(\d+ \S{3})\S*/, "$1")}</Text>
              </View>
              {/* widok „mój klub” jak w FM: plakietka u siebie / na wyjeździe, herb i nazwa rywala, wynik po prawej */}
              <View style={{ width: 24, height: 24, borderRadius: 6, marginRight: 8, alignItems: "center", justifyContent: "center", backgroundColor: dom.id === s.mojKlub ? "rgba(63,212,127,0.16)" : "rgba(90,169,255,0.16)", borderWidth: 1, borderColor: dom.id === s.mojKlub ? "rgba(63,212,127,0.6)" : "rgba(90,169,255,0.6)" }}>
                <Text style={{ color: dom.id === s.mojKlub ? K.zielony : K.niebieski, fontSize: 11, fontWeight: "900" }}>{dom.id === s.mojKlub ? "D" : "W"}</Text>
              </View>
              <Herb klub={dom.id === s.mojKlub ? gosc : dom} rozmiar={26} />
              <View style={{ flex: 1, minWidth: 0, marginLeft: 8 }}>
                <Text numberOfLines={2} style={[st.tekst, { fontSize: 14, fontWeight: "700", lineHeight: 17 }]}>{(dom.id === s.mojKlub ? gosc : dom).nazwa}</Text>
                <Text numberOfLines={1} style={{ color: K.szary, fontSize: 11 }}>{dom.id === s.mojKlub ? "u siebie" : "na wyjeździe"}</Text>
              </View>
              <View style={{ minWidth: 52, marginLeft: 6, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 7, backgroundColor: wynik ? kolor + "33" : r === s.kolejka ? akcentA(0.15) : "transparent", borderWidth: wynik || r === s.kolejka ? 1 : 0, borderColor: wynik ? kolor : M.akcent }}>
                <Text style={{ color: wynik ? kolor : r === s.kolejka ? M.akcent : K.szary, fontWeight: "900", textAlign: "center", fontSize: 14 }}>{wynik ? (wynik.anulowany ? "anul." : `${wynik.gd}:${wynik.gg}${wynik.walkower ? " vo" : ""}`) : r === s.kolejka ? "▶" : "–"}</Text>
              </View>
            </View>
            </React.Fragment>
          );
        })}
      </View>
    </ScrollView>
  );
}

export function ostatniMecz(s: StanGry): Wynik | null {
  const liga = mojaLiga(s);
  for (let r = liga.wyniki.length - 1; r >= 0; r--) {
    const w = liga.wyniki[r]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
    if (w?.zdarzenia) return w;
  }
  return null;
}

export function Relacja({ s, w, tytul }: { s: StanGry; w: Wynik; tytul?: string }) {
  const dom = s.kluby[w.dom];
  const gosc = s.kluby[w.gosc];
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>{tytul ?? "Ostatni mecz"}</Text>
      <View style={[st.wiersz, { justifyContent: "space-between" }]}>
        <View style={{ alignItems: "center", flex: 1 }}>
          <Herb klub={dom} rozmiar={48} />
          <Text numberOfLines={2} style={{ color: K.tekst, fontSize: 13, fontWeight: dom.id === s.mojKlub ? "900" : "600", textAlign: "center", marginTop: 6, fontFamily: CZCIONKA }}>{dom.nazwa}</Text>
        </View>
        <View style={{ marginHorizontal: 10, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: K.liniaMocna, ...web({ boxShadow: "inset 0 2px 6px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.08)" }) }}>
          <Text style={{ color: K.tekst, fontSize: 34, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>{w.gd}<Text style={{ color: K.szary }}>:</Text>{w.gg}</Text>
          <Text style={{ color: K.szary, fontSize: 10, fontWeight: "900", letterSpacing: 1.5, textAlign: "center" }}>KONIEC</Text>
        </View>
        <View style={{ alignItems: "center", flex: 1 }}>
          <Herb klub={gosc} rozmiar={48} />
          <Text numberOfLines={2} style={{ color: K.tekst, fontSize: 13, fontWeight: gosc.id === s.mojKlub ? "900" : "600", textAlign: "center", marginTop: 6, fontFamily: CZCIONKA }}>{gosc.nazwa}</Text>
        </View>
      </View>
      <View style={{ marginTop: 10 }}>
        {(() => {
          // Relacja chronologiczna (minuta po minucie) z narastającym wynikiem.
          const zdarz = [...(w.zdarzenia ?? [])].filter((z) => z.typ !== "zawieszenie" && z.typ !== "karny").sort((a, b) => a.min - b.min);
          let gd = 0, gg = 0;
          return zdarz.map((z, i) => {
            const zaw = s.zawodnicy[z.zawodnikId];
            const nazw = zaw ? `${zaw.imie ? `${zaw.imie[0]}. ` : ""}${zaw.nazwisko}` : "—";
            const lewo = z.klubId === w.dom;
            const ikona = { gol: "⚽", samoboj: "⚽", var: "📺", kontuzja: "🚑", zolta: "🟨", czerwona: "🟥", zawieszenie: "⛔", zmiana: "🔄", karny: "🎯" }[z.typ] ?? "•";
            if (z.typ === "gol" || z.typ === "samoboj") { if (lewo) gd++; else gg++; }
            const wynikTxt = z.typ === "gol" || z.typ === "samoboj" ? `  ${gd}:${gg}` : "";
            const opis = z.typ === "gol" ? `${ikona} ${nazw}${z.opis === "rzut karny" ? " (k.)" : ""}`
              : z.typ === "samoboj" ? `${ikona} ${z.opis}`
              : z.typ === "var" ? `${ikona} ${z.opis}`
              : z.typ === "zolta" && z.opis.includes(" — rezerwowy") ? `${ikona} ${nazw} (${z.opis.split(" — ").slice(1).join(" — ")})` // #38 kartka dla rezerwowego
              : `${ikona} ${nazw}`;
            return (
              <View key={i}>
              <View style={[st.wiersz, { paddingVertical: 3 }]}>
                <Text style={[st.tekst, { flex: 1, textAlign: "right", opacity: lewo ? 1 : 0.25 }]}>{lewo ? opis : ""}</Text>
                <Text style={[st.maly, { width: 58, textAlign: "center" }]}>{z.min}'{z.typ === "gol" ? <Text style={{ color: M.akcent, fontWeight: "800" }}>{wynikTxt}</Text> : null}</Text>
                <Text style={[st.tekst, { flex: 1, opacity: lewo ? 0.25 : 1 }]}>{lewo ? "" : opis}</Text>
              </View>
              {(() => { const ak = z.typ === "gol" ? opisGolaTla(s, w, z) : null; return ak ? <Text style={[st.maly, { textAlign: lewo ? "left" : "right", fontStyle: "italic", opacity: 0.8, marginBottom: 2 }]}>{ak}</Text> : null; })() /* generator akcji: jak padł gol */}
              </View>
            );
          });
        })()}
        {(w.zdarzenia ?? []).filter((z) => z.typ !== "zawieszenie" && z.typ !== "karny").length === 0 && <Text style={[st.maly, { textAlign: "center" }]}>Bez bramek i kontuzji.</Text>}
        {w.kara ? <Text style={[st.maly, { textAlign: "center", marginTop: 6, color: K.czerwony }]}>Kary dyscyplinarne za kartki (taryfikator PZPN/ZPN): {zl(-w.kara)}</Text> : null}
      </View>
      {w.sedzia && (
        <View style={{ marginTop: 6 }}>
          <Text style={[st.maly, { textAlign: "center" }]}>🧑‍⚖️ Sędzia: {w.sedzia.glowny}{w.sedzia.fifa ? " 🌐FIFA" : ""} ({w.sedzia.styl})</Text>
          {(() => { const [i0, ...r] = w.sedzia!.glowny.split(" "); const d = daneKs(i0, r.join(" ")); return d ? <Text style={[st.maly, { textAlign: "center", color: K.szary }]}>{[d.zpn, d.miasto, d.kat?.toLowerCase(), d.fifa].filter(Boolean).join(" · ")}</Text> : null; })()}
          {w.sedzia.klasa && <Text style={[st.maly, { textAlign: "center", color: w.sedzia.real ? K.zielony : K.szary }]}>{w.sedzia.klasa}</Text>}
          {w.sedzia.asystenci.length > 0 && <Text style={[st.maly, { textAlign: "center" }]}>Asystenci: {w.sedzia.asystenci.join(", ")}</Text>}
          {w.sedzia.techniczny && <Text style={[st.maly, { textAlign: "center" }]}>Techniczny (4.): {w.sedzia.techniczny}</Text>}
          {w.sedzia.var && (
            <Text style={[st.maly, { textAlign: "center" }]}>
              VAR: {w.sedzia.varSedzia ?? "tak"}{w.sedzia.avar ? ` · AVAR: ${w.sedzia.avarSedzia ?? "tak"}` : ""}
            </Text>
          )}
          {(() => { let t: string | undefined; try { t = kartaObserwatora(s, w); } catch { t = undefined; } return t ? <Text style={[st.maly, { textAlign: "center", color: K.szary, marginTop: 2 }]}>{t}</Text> : null; })() /* studio sędziów: historia ocen obserwatora */}
        </View>
      )}
      {w.staty && (
        <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 10 }}>
          <Text style={st.naglowek}>Statystyki meczu</Text>
          {([
            ["Posiadanie", `${w.staty.pos[0]}%`, `${w.staty.pos[1]}%`],
            ...(w.staty.xg ? [["xG (oczek. gole)", dec(w.staty.xg[0], 1), dec(w.staty.xg[1], 1)] as const] : []),
            ["Strzały", w.staty.strz[0], w.staty.strz[1]],
            ["Celne", w.staty.celne[0], w.staty.celne[1]],
            ...(w.staty.obronione ? [["Obrony bramkarza", w.staty.obronione[0], w.staty.obronione[1]] as const] : []),
            ...(w.staty.slupki && (w.staty.slupki[0] || w.staty.slupki[1]) ? [["Słupki/poprzeczki", w.staty.slupki[0], w.staty.slupki[1]] as const] : []),
            ["Rożne", w.staty.rozne[0], w.staty.rozne[1]],
            ...(w.staty.spalone ? [["Spalone", w.staty.spalone[0], w.staty.spalone[1]] as const] : []),
            ...(w.staty.faule ? [["Faule", w.staty.faule[0], w.staty.faule[1]] as const] : []),
          ] as const).map(([et, a, b], i) => (
            <PasekStatystyki key={i} et={et} a={a} b={b} />
          ))}
        </View>
      )}
      <OcenyMeczu s={s} w={w} />
      <AnalizaPoMeczu s={s} a={analizaDlaWyniku(s, w)} /* realizm meczu: heatmapy, xG, skróty (mecze obejrzane na żywo) */ />
    </View>
  );
}

/** Statystyka meczu jak w grach konsolowych: wartości po bokach, etykieta pośrodku, pod spodem dwustronny pasek proporcji. */
function PasekStatystyki({ et, a, b }: { et: string; a: string | number; b: string | number }) {
  const na = parseFloat(String(a).replace(",", ".")) || 0, nb = parseFloat(String(b).replace(",", ".")) || 0;
  const suma = na + nb; const pa = suma > 0 ? (na / suma) * 100 : 50;
  return (
    <View style={{ paddingVertical: 4 }}>
      <View style={[st.wiersz, { justifyContent: "space-between" }]}>
        <Text style={[st.tekst, { width: 44, fontWeight: "800", color: na > nb ? K.tekst : K.szary }]}>{a}</Text>
        <Text style={[st.maly, { flex: 1, textAlign: "center", fontSize: 12.5 }]} numberOfLines={1}>{et}</Text>
        <Text style={[st.tekst, { width: 44, textAlign: "right", fontWeight: "800", color: nb > na ? K.tekst : K.szary }]}>{b}</Text>
      </View>
      <View style={{ flexDirection: "row", height: 5, marginTop: 3, gap: 3 }}>
        <View style={{ flex: 1, alignItems: "flex-end", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}><View style={{ width: `${pa}%`, height: 5, backgroundColor: na >= nb ? M.akcent : "#8a9bb0", borderRadius: 3 }} /></View>
        <View style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}><View style={{ width: `${100 - pa}%`, height: 5, backgroundColor: nb >= na ? K.niebieski : "#8a9bb0", borderRadius: 3 }} /></View>
      </View>
    </View>
  );
}

/** Oceny Twoich zawodników z ostatniego meczu (1–10) + zawodnik meczu. */
function OcenyMeczu({ s, w }: { s: StanGry; w: Wynik }) {
  // oceny zapisane przy tym meczu; starsze zapisy gry — tylko gdy to ostatni mecz
  const ost = ostatniMecz(s);
  const zrodlo = w.oceny ?? (ost && ost.dom === w.dom && ost.gosc === w.gosc && ost.gd === w.gd && ost.gg === w.gg ? s.ostatnieOceny : undefined);
  const oceny = (zrodlo ?? []).filter((o) => s.zawodnicy[o.id]).sort((a, b) => b.ocena - a.ocena);
  if (!oceny.length) return null;
  const best = oceny[0];
  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 10 }}>
      <Text style={st.naglowek}>Oceny zawodników</Text>
      {best && (
        <View style={[st.wiersz, { backgroundColor: akcentA(0.14), borderRadius: 10, padding: 8, marginBottom: 6 }]}>
          <Text style={{ fontSize: 18, marginRight: 6 }}>⭐</Text>
          <Text style={[st.tekst, { flex: 1, fontWeight: "800" }]}>Najlepszy w drużynie: {s.zawodnicy[best.id].imie} {s.zawodnicy[best.id].nazwisko}</Text>
          <Text style={{ color: KOLOR_OCENY(best.ocena), fontWeight: "900", fontSize: 18 }}>{dec(best.ocena, 1)}</Text>
        </View>
      )}
      {oceny.map((o) => {
        const z = s.zawodnicy[o.id];
        return (
          <View key={o.id} style={[st.wiersz, { paddingVertical: 5, minHeight: 40, borderTopWidth: 1, borderTopColor: K.linia }]}>
            <TwarzZawodnika s={s} z={z} rozmiar={30} />
            <View style={{ marginHorizontal: 8 }}><PlakietkaPoz poz={z.poz} maly /></View>
            <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{z.imie} {z.nazwisko}</Text>
            <View style={{ width: 40, height: 24, borderRadius: 6, backgroundColor: KOLOR_OCENY(o.ocena), alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#10231a", fontWeight: "900", fontSize: 13 }}>{dec(o.ocena, 1)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
