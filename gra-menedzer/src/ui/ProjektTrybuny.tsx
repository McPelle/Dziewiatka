// Okno projektu trybuny: lokalizacja, konstrukcja, zadaszenie, krzesełka, kolory, wzór/napis, sektor + podgląd i koszt.
import { TekstZIkona } from "./Ikona";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";
import { dec, zl, liczba } from "./format";
import { odmSlowo } from "../engine/losuj";
import { wariantyRozbudowy } from "../engine/sezon";
import { bladLicencyjny, domyslnyProjekt, KOLORY, NAZWY, napisWzoru, wplywProjektu, type ProjektTrybuny, type Trybuna } from "../engine/projektTrybuny";
import type { StanGry } from "../engine/types";
import type { Walidacja } from "../engine/ukladTrybun";
import { LokalizacjaTrybuny } from "./projektTrybuny/Lokalizacja";

function Chipy<T extends string>({ tytul, opcje, wart, ust }: { tytul: string; opcje: Record<T, string>; wart: T; ust: (v: T) => void }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{tytul}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {(Object.keys(opcje) as T[]).map((k) => (
          <Pressable key={k} onPress={() => ust(k)} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: wart === k ? M.akcent : K.linia, backgroundColor: wart === k ? akcentA(0.12) : K.karta2 }}>
            <Text style={{ color: wart === k ? M.akcent : K.tekst, fontSize: 12, fontWeight: "700" }}>{opcje[k]}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Kolory({ tytul, wart, ust }: { tytul: string; wart: string; ust: (c: string) => void }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{tytul}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {KOLORY.map(([c, n]) => (
          <Pressable key={c} onPress={() => ust(c)} accessibilityLabel={n} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c, borderWidth: wart === c ? 3 : 1, borderColor: wart === c ? M.akcent : K.linia }} />
        ))}
      </View>
    </View>
  );
}

/** Podgląd trybuny: rzędy krzesełek w wybranym wzorze (napis układa się z krzesełek w kolorze 2). */
export function PodgladTrybuny({ s, p, szer = 300 }: { s: StanGry; p: ProjektTrybuny; szer?: number }) {
  const rzedy = 7, kol = 30, kom = Math.floor(szer / kol);
  const tekst = napisWzoru(s, p).slice(0, 10);
  // prosta czcionka 3x5 dla liter i cyfr (wzór z krzesełek)
  const F: Record<string, string[]> = {
    A: ["010", "101", "111", "101", "101"], B: ["110", "101", "110", "101", "110"], C: ["011", "100", "100", "100", "011"], D: ["110", "101", "101", "101", "110"], E: ["111", "100", "110", "100", "111"], F: ["111", "100", "110", "100", "100"], G: ["011", "100", "101", "101", "011"], H: ["101", "101", "111", "101", "101"], I: ["111", "010", "010", "010", "111"], J: ["001", "001", "001", "101", "010"], K: ["101", "110", "100", "110", "101"], L: ["100", "100", "100", "100", "111"], M: ["101", "111", "111", "101", "101"], N: ["101", "111", "111", "111", "101"], O: ["010", "101", "101", "101", "010"], P: ["110", "101", "110", "100", "100"], R: ["110", "101", "110", "110", "101"], S: ["011", "100", "010", "001", "110"], T: ["111", "010", "010", "010", "010"], U: ["101", "101", "101", "101", "111"], W: ["101", "101", "111", "111", "101"], Y: ["101", "101", "010", "010", "010"], Z: ["111", "001", "010", "100", "111"], Ł: ["100", "110", "100", "100", "111"], Ą: ["010", "101", "111", "101", "101"], Ę: ["111", "100", "110", "100", "111"], Ó: ["010", "101", "101", "101", "010"], Ś: ["011", "100", "010", "001", "110"], Ż: ["111", "001", "010", "100", "111"], Ź: ["111", "001", "010", "100", "111"], Ć: ["011", "100", "100", "100", "011"], Ń: ["101", "111", "111", "111", "101"],
    "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"], "2": ["110", "001", "010", "100", "111"], "3": ["110", "001", "010", "001", "110"], "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "110", "001", "110"], "6": ["011", "100", "110", "101", "010"], "7": ["111", "001", "010", "010", "010"], "8": ["010", "101", "010", "101", "010"], "9": ["010", "101", "011", "001", "110"], " ": ["000", "000", "000", "000", "000"],
  };
  const maska = new Set<string>();
  if (tekst) {
    const znaki = tekst.split("").filter((c) => F[c]);
    const sz = znaki.length * 4 - 1; const x0 = Math.max(0, Math.floor((kol - sz) / 2));
    znaki.forEach((c, i) => F[c].forEach((r, y) => r.split("").forEach((b, x) => { if (b === "1") maska.add(`${y + 1},${x0 + i * 4 + x}`); })));
  }
  const kolor = (r: number, c: number) => {
    if (p.wzor === "pasy") return (Math.floor(c / 3) % 2) ? p.kolor2 : p.kolor1;
    if (p.wzor === "szachownica") return ((Math.floor(c / 2) + r) % 2) ? p.kolor2 : p.kolor1;
    if (p.wzor === "herb") { const dx = c - kol / 2, dy = (r - rzedy / 2) * 2; return dx * dx + dy * dy < 30 ? p.kolor2 : p.kolor1; }
    if (tekst) return maska.has(`${r},${c}`) ? p.kolor2 : p.kolor1;
    return p.kolor1;
  };
  return (
    <View style={{ alignItems: "center", marginTop: 8 }}>
      {p.zadaszenie !== "brak" && <View style={{ width: p.zadaszenie === "pelne" ? kol * kom + 10 : kol * kom * 0.6, height: 6, backgroundColor: "#cfd8dc", borderRadius: 3, marginBottom: 2 }} />}
      <View style={{ backgroundColor: p.konstrukcja === "wal" ? "#4e6b3a" : p.konstrukcja === "zelbetowa" ? "#9e9e9e" : "#607d8b", padding: 4, borderRadius: 4 }}>
        {Array.from({ length: rzedy }, (_, r) => (
          <View key={r} style={{ flexDirection: "row" }}>
            {Array.from({ length: kol }, (_, c) => <View key={c} style={{ width: kom - 1, height: kom - 1, margin: 0.5, borderRadius: p.krzeselka === "brak" ? 0 : 2, backgroundColor: p.krzeselka === "brak" ? "#8d8d8d" : kolor(r, c) }} />)}
          </View>
        ))}
      </View>
      <View style={{ width: kol * kom + 30, height: 10, backgroundColor: "#2e7d32", marginTop: 2, borderRadius: 2 }} />
    </View>
  );
}

export function ProjektTrybunyModal({ s, wariant, onAnuluj, onOglos }: { s: StanGry; wariant: number | null; onAnuluj: () => void; onOglos: (p: ProjektTrybuny) => void }) {
  const [p, setP] = useState<ProjektTrybuny>(() => domyslnyProjekt(s));
  const [walPoz, setWalPoz] = useState<Walidacja | null>(null);
  if (wariant == null) return null;
  const w = wariantyRozbudowy(s)[wariant];
  const wp = wplywProjektu(p); const bl = bladLicencyjny(s, p);
  const ust = (x: Partial<ProjektTrybuny>) => setP((q) => ({ ...q, ...x }));
  const blPoz = walPoz && !walPoz.ok ? walPoz.bledy[0] : null; // położenie z planu / ducha 3D (kolizja, pas bezpieczeństwa)
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onAnuluj}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <View style={[st.karta, { maxHeight: "92%", margin: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }]}>
          <ScrollView>
            <Text style={st.naglowek}>🏟 Projekt trybuny — {w?.nazwa} (+{liczba(w?.miejsca ?? 0)} {odmSlowo(w?.miejsca ?? 0, "miejsce", "miejsca", "miejsc")})</Text>
            <PodgladTrybuny s={s} p={p} />
            <Chipy tytul="Lokalizacja" opcje={NAZWY.strona} wart={p.strona} ust={(v) => ust({ strona: v, poz: undefined })} />
            {s.kluby[s.mojKlub] && <LokalizacjaTrybuny s={s} klub={s.kluby[s.mojKlub]} p={p} miejsca={w?.miejsca ?? 0} rozbudowa={wariant < 2} ustaw={(poz) => ust({ poz })} onWalidacja={setWalPoz} />}
            <Chipy tytul="Konstrukcja" opcje={NAZWY.konstrukcja} wart={p.konstrukcja} ust={(v) => ust({ konstrukcja: v })} />
            <Chipy tytul="Zadaszenie" opcje={NAZWY.zadaszenie} wart={p.zadaszenie} ust={(v) => ust({ zadaszenie: v })} />
            <Chipy tytul="Krzesełka" opcje={NAZWY.krzeselka} wart={p.krzeselka} ust={(v) => ust({ krzeselka: v })} />
            <Kolory tytul="Kolor krzesełek (tło)" wart={p.kolor1} ust={(c) => ust({ kolor1: c })} />
            <Kolory tytul="Kolor wzoru / napisu" wart={p.kolor2} ust={(c) => ust({ kolor2: c })} />
            <Chipy tytul="Wzór na krzesełkach" opcje={NAZWY.wzor} wart={p.wzor} ust={(v) => ust({ wzor: v })} />
            {(p.wzor === "napis" || p.wzor === "skrot") && (
              <TextInput style={[st.input, { marginTop: 6 }]} value={p.napis ?? ""} onChangeText={(t) => ust({ napis: t.slice(0, 10) })} placeholder={p.wzor === "napis" ? "napis (domyślnie nazwa klubu, maks. 10 znaków)" : "skrót klubu"} placeholderTextColor={K.szary} />
            )}
            <Chipy tytul="Przeznaczenie sektora" opcje={NAZWY.sektor} wart={p.sektor} ust={(v) => ust({ sektor: v })} />
            <Text style={[st.maly, { marginTop: 10, fontWeight: "800", color: K.tekst }]}>Nazwa trybuny (opcjonalnie)</Text>
            <TextInput style={[st.input, { marginTop: 4 }]} value={p.nazwa ?? ""} onChangeText={(t) => ust({ nazwa: t.slice(0, 40) })} placeholder="np. imienia legendy klubu" placeholderTextColor={K.szary} />
            <View style={{ marginTop: 10, padding: 8, backgroundColor: K.karta2, borderRadius: 8 }}>
              <Text style={st.tekst}>Szacunkowy koszt: {zl(Math.round((w?.koszt ?? 0) * wp.koszt / 100) * 100)} · czas budowy ×{dec(wp.dni, 2)}</Text>
              <Text style={st.maly}>Frekwencja +{Math.round(wp.frek * 100)}% · przychody +{Math.round(wp.przychod * 100)}% · prestiż {wp.renoma > 0.005 ? "duży" : wp.renoma > 0 ? "średni" : "mały"}</Text>
              {wp.uwagi.map((u, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>• {u}</Text>)}
              {bl && <Text style={[st.maly, { color: K.czerwony, marginTop: 4 }]}>⚠ {bl}</Text>}
              {blPoz && <Text style={[st.maly, { color: K.czerwony, marginTop: 4 }]}>⚠ Położenie: {blPoz}</Text>}
            </View>
            <View style={[st.wiersz, { gap: 8, marginTop: 12, marginBottom: 20 }]}>
              <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, opacity: bl || blPoz ? 0.5 : 1 }]} disabled={!!bl || !!blPoz} onPress={() => onOglos(p)}><TekstZIkona tekst={`📑 Ogłoś przetarg`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} /></Pressable>
              <Pressable style={[st.przyciskMaly, { justifyContent: "center" }]} onPress={onAnuluj}><Text style={st.przyciskMalyTekst}>Anuluj</Text></Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Lista zbudowanych trybun z mini-podglądem. */
export function ListaTrybun({ s }: { s: StanGry }) {
  const t: Trybuna[] = s.kluby[s.mojKlub]?.trybuny ?? [];
  if (!t.length) return null;
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={[st.naglowek, { fontSize: 14 }]}>Twoje trybuny</Text>
      {t.map((x, i) => (
        <View key={i} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
          <Text style={st.tekst}>{NAZWY.strona[x.strona]}{x.nazwa ? ` — „${x.nazwa}”` : ""} · {liczba(x.miejsca)} {odmSlowo(x.miejsca, "miejsce", "miejsca", "miejsc")} · {x.sezon}</Text>
          <Text style={st.maly}>{NAZWY.konstrukcja[x.konstrukcja]} · {NAZWY.zadaszenie[x.zadaszenie]} · {NAZWY.krzeselka[x.krzeselka]} · {NAZWY.wzor[x.wzor]} · {NAZWY.sektor[x.sektor]}</Text>
          <PodgladTrybuny s={s} p={x} szer={210} />
        </View>
      ))}
    </View>
  );
}
