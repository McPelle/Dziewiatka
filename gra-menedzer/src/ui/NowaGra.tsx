import { PrzyciskWstecz } from "./PrzyciskWstecz";
import { TekstJednaLinia } from "./TekstJednaLinia";
import { KafelIkony } from "./Ikona";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SCIEZKI } from "../data/sciezki";
import { sortujGrupy } from "../engine/kolejnoscGrup";
import { sciezkaDlaKlubu } from "../engine/regiony";
import { nowaGra, silaKlubu } from "../engine/swiat";
import { rozpocznijKariere } from "../engine/sezon";
import { ustawTryb, type TrybGry } from "../engine/tryby";
import type { StanGry } from "../engine/types";
import { OcenaOVR } from "./komponenty";
import { Szkielet } from "./ds/komponenty";
import { Herb } from "./Herb";
import { LogoLigi, nazwaLogoSzczebla } from "./LogoLigi";
import Svg, { Path } from "react-native-svg";
import { kontur } from "../data/granice";
import { KreatorKlubu } from "./KreatorKlubu";
import { stworzWlasnyKlub } from "../engine/wlasnyKlub";
import { cien, CZCIONKA, ikona3D, K, st, szklo3D } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";

import { WOJ_GEN } from "../data/wojewodztwaGen";
// Barwy oryginalnych herbów lig (wg szczebla) i województw (wg regionu) — własne, nie kopie logo.
const BARWY_LIGI: [string, string, string][] = [
  ["Ekstraklasa", "#123a22", "#ffce47"], // złoto-zielony premium
  ["Pierwsza Liga", "#263445", "#b9c6d6"], // srebrno-granatowy
  ["Druga Liga", "#2f2214", "#d9a066"], // brązowy
  ["Trzecia Liga", "#123320", "#36d989"], // szmaragdowy
];
const BARWY_WOJ: Record<string, [string, string]> = {
  ...Object.fromEntries(WOJ_GEN.map((w) => [w.etykieta, w.barwy])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  "Małopolskie": ["#9c1b2e", "#ffffff"],
  "Pomorskie": ["#123a63", "#ffd34d"],
  "Zachodniopomorskie": ["#1b4b86", "#e24b4b"],
  "Kujawsko-pomorskie": ["#9c1b1b", "#f0c23a"],
  "Warmińsko-mazurskie": ["#a3172b", "#f2f2f2"],
  "Podlaskie": ["#b3122e", "#f5d36b"],
};
// Oryginalne logo lig (bez generowanych odznak) i kontury województw (prawdziwe granice) zamiast wymyślonych herbów.
const NAZWY_LOGO = ["PKO BP Ekstraklasa", "Betclic 1. Liga", "Betclic 2. Liga", "Betclic 3. Liga"];
const crestLigi = (idx: number, r = 38) => idx === 0
  ? <View style={{ width: r * 3.4, height: r, justifyContent: "center" }}><LogoLigi nazwa={NAZWY_LOGO[0]} poziom={1} rozmiar={r * 0.5} plakietka /></View> // pełne logo PKO BP Ekstraklasy
  : <View style={{ width: r * 1.25, height: r, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={NAZWY_LOGO[Math.min(idx, 3)]} poziom={idx + 1} rozmiar={r * 0.7} maxSzer={r * 0.95} plakietka /></View>;
const KLUCZ_WOJ: Record<string, string> = { ...Object.fromEntries(WOJ_GEN.map((w) => [w.etykieta, w.woj])), "Małopolskie": "małopolskie", "Pomorskie": "pomorskie", "Zachodniopomorskie": "zachodniopomorskie", "Kujawsko-pomorskie": "kujawsko-pomorskie", "Warmińsko-mazurskie": "warmińsko-mazurskie", "Podlaskie": "podlaskie" };
// województwo = herb jego wojewódzkiego ZPN (oryginalne logo związku, bez tła)
const crestWoj = (label: string, r = 38) => <View style={{ width: r * 1.15, height: r * 1.15, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={`${label} ZPN`} rozmiar={r * 0.8} maxSzer={r * 0.85} plakietka /></View>;

/** Najniższa klasa rozgrywkowa województwa (podlaskie kończy się na klasie A — brak klasy B). */
const najnizsza = (label: string) => WOJ_GEN.find((w) => w.etykieta === label)?.najnizsza ?? (label === "Podlaskie" ? "klasa A" : label === "Śląskie" ? "klasa B / C" : "klasa B");
// ——— Struktura wyboru: ligi krajowe + województwa (IV liga → najniższa klasa) ———
const PREF = (n: string) => n.split(" — ")[0].trim();
const WOJ_LABEL: Record<string, string> = {
  ...Object.fromEntries(WOJ_GEN.map((w) => [w.prefiks, w.etykieta])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  "Małopolska": "Małopolskie", "Pomorskie": "Pomorskie", "Zachodniopomorskie": "Zachodniopomorskie", "Kujawsko-Pomorskie": "Kujawsko-pomorskie",
  "Warmińsko-Mazurskie": "Warmińsko-mazurskie", "Podlaskie": "Podlaskie", "Lubuskie": "Lubuskie", "Opolskie": "Opolskie", "Dolnośląskie": "Dolnośląskie", "Śląskie": "Śląskie",
};
// Województwa (alfabetycznie) → ich ścieżki.
const WOJEWODZTWA = (() => {
  const m: Record<string, { label: string; sciezki: typeof SCIEZKI }> = {};
  for (const s of SCIEZKI) {
    const p = PREF(s.nazwa);
    const label = WOJ_LABEL[p];
    if (!label) continue; // pomijamy „Losowy region”
    (m[label] ??= { label, sciezki: [] as any }).sciezki.push(s);
  }
  return Object.values(m).sort((a, b) => a.label.localeCompare(b.label, "pl"));
})();
// Grupy III ligi (idx 3) — bez losowego regionu.
const TRZECIA_GRUPY = (() => {
  const seen = new Set<string>();
  const out: { nazwa: string; sciezkaId: string }[] = [];
  for (const s of SCIEZKI) {
    if (!WOJ_LABEL[PREF(s.nazwa)]) continue;
    const n = s.ligi[3]?.nazwa;
    if (n && !seen.has(n)) { seen.add(n); out.push({ nazwa: n, sciezkaId: s.id }); }
  }
  return sortujGrupy(out, (g) => g.nazwa);
})();
// Klasyfikacja szczebla regionalnego po nazwie ligi.
function poziomLabel(nazwa: string): string {
  if (/IV liga/i.test(nazwa)) return "IV liga";
  if (/V liga/i.test(nazwa)) return "V liga";
  if (/okręgow/i.test(nazwa)) return "Klasa okręgowa";
  if (/Klasa A/i.test(nazwa)) return "Klasa A";
  if (/Klasa B/i.test(nazwa)) return "Klasa B";
  if (/Klasa C/i.test(nazwa)) return "Klasa C";
  return nazwa;
}
const KOLEJNOSC = ["IV liga", "V liga", "Klasa okręgowa", "Klasa A", "Klasa B", "Klasa C"];
// Dla województwa: szczeble (idx 4..8) → grupy (distinct nazwy).
function szczebleWoj(woj: { sciezki: typeof SCIEZKI }) {
  const seen = new Set<string>();
  const grupy: { label: string; nazwa: string; sciezkaId: string; idx: number }[] = [];
  for (const s of woj.sciezki) {
    for (let idx = 4; idx <= 9; idx++) { // do klasy C (śląskie: poziom 10)
      const n = s.ligi[idx]?.nazwa;
      if (n && !seen.has(n)) { seen.add(n); grupy.push({ label: poziomLabel(n), nazwa: n, sciezkaId: s.id, idx }); }
    }
  }
  // pogrupuj po szczeblu, zachowaj kolejność IV→C
  const poziomy: { label: string; grupy: typeof grupy }[] = [];
  for (const lab of KOLEJNOSC) {
    const g = sortujGrupy(grupy.filter((x) => x.label === lab), (x) => x.nazwa);
    if (g.length) poziomy.push({ label: lab, grupy: g });
  }
  return poziomy;
}

const REPR = SCIEZKI[0]; // dowolna ścieżka ma ligi krajowe (te same kluby)

type Widok =
  | { typ: "root" }
  | { typ: "trzecia" }
  | { typ: "woj"; wi: number }
  | { typ: "wojLevel"; wi: number; label: string; grupy: { nazwa: string; sciezkaId: string; idx: number }[] }
  | { typ: "kluby"; sciezkaId: string; idx: number; tytul: string; powrot: Widok }
  | { typ: "kreator"; sciezkaId: string; idx: number; powrot: Widok }
  | { typ: "budowa" } | { typ: "budowaWoj"; wi: number };

/** Odmiana: 1 grupa, 2–4 grupy, 5+ grup (12–14 grup). */
const grupyTxt = (n: number) => `${n} ${n === 1 ? "grupa" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "grupy" : "grup"}`;

/** Trener bez wpisanego nazwiska — losowe polskie imię i nazwisko (zamiast „Trener”). */
const domyslnyTrener = () => { const I = ["Marek", "Tomasz", "Piotr", "Krzysztof", "Andrzej", "Paweł", "Michał", "Jarosław"], N = ["Nowak", "Kowalczyk", "Zieliński", "Wójcik", "Lewandowski", "Kamiński", "Dąbrowski", "Mazur"]; return `${I[Math.floor(Math.random() * I.length)]} ${N[Math.floor(Math.random() * N.length)]}`; };

export function NowaGra({ onStart }: { onStart: (s: StanGry) => void }) {
  const [trener, setTrener] = useState("");
  const [tryb, setTryb] = useState<TrybGry>("kariera");
  const [ziarno, setZiarno] = useState(0);
  const [widok, setWidok] = useState<Widok>({ typ: "root" });
  const cache = useRef<Map<string, StanGry>>(new Map());
  const [, setGotowe] = useState(0);

  const budujSwiat = (sciezkaId: string) => {
    const key = sciezkaId + ":" + ziarno;
    if (!cache.current.has(key)) cache.current.set(key, nowaGra(trener || "Trener", SCIEZKI.find((x) => x.id === sciezkaId)!));
    return cache.current.get(key)!;
  };
  const otworzKluby = (sciezkaId: string, idx: number, tytul: string, powrot: Widok) => setWidok({ typ: "kluby", sciezkaId, idx, tytul, powrot });
  const wybierz = (sciezkaId0: string, klubId0: string) => {
    // Ścieżka zawsze zgodna z województwem i podokręgiem wybranego klubu (spadki tylko do JEGO grup).
    let sciezkaId = sciezkaId0, klubId = klubId0;
    const k0 = budujSwiat(sciezkaId0).kluby[klubId0];
    const sc = k0 ? sciezkaDlaKlubu(k0, k0.poziom - 1) : null;
    if (k0 && sc && sc.id !== sciezkaId0) {
      const nowy = budujSwiat(sc.id);
      const id = Object.values(nowy.kluby).find((x) => x.nazwa === k0.nazwa)?.id;
      if (id) {
        sciezkaId = sc.id; klubId = id;
        // ta sama kadra, którą widziałeś na liście (bez ponownego losowania): kopiujemy zawodników ze świata podglądu
        const stary = budujSwiat(sciezkaId0); const nk = nowy.kluby[id];
        if (!nk.wlasny && !(nk as { _kadraZListy?: boolean })._kadraZListy) {
          for (const zid of nk.zawodnicy) delete nowy.zawodnicy[zid];
          nk.zawodnicy = k0.zawodnicy.filter((zid) => stary.zawodnicy[zid]).map((zid) => {
            const nid = `l${zid}`; nowy.zawodnicy[nid] = { ...JSON.parse(JSON.stringify(stary.zawodnicy[zid])), id: nid, klubId: id }; return nid;
          });
          (nk as { _kadraZListy?: boolean })._kadraZListy = true;
        }
      }
    }
    const sw = budujSwiat(sciezkaId);
    sw.trener = trener.trim() || domyslnyTrener();
    rozpocznijKariere(sw, klubId);
    ustawTryb(sw, tryb);
    onStart(sw);
  };

  const Pasek = ({ tytul, pod, onBack }: { tytul: string; pod?: string; onBack: () => void }) => (
    <View style={[st.wiersz, { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: K.pas, borderBottomWidth: 1, borderBottomColor: K.liniaMocna }]}>
      <PrzyciskWstecz onPress={onBack} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <TekstJednaLinia rozmiar={15} style={{ color: K.tekst, fontWeight: "800", fontFamily: CZCIONKA }}>{tytul}</TekstJednaLinia>
        {pod ? <TekstJednaLinia rozmiar={11.5} style={{ color: K.szary, fontFamily: CZCIONKA }}>{pod}</TekstJednaLinia> : null}
      </View>
    </View>
  );

  const Pozycja = ({ ikona, herb, tytul, pod, onPress, zlote }: { ikona?: string; herb?: ReactNode; tytul: string; pod?: string; onPress: () => void; zlote?: boolean }) => (
    <Pressable onPress={onPress} style={({ pressed }) => [st.karta, st.wiersz, { marginTop: 8, paddingVertical: 14, opacity: pressed ? 0.85 : 1, borderColor: zlote ? "rgba(255,206,71,0.4)" : K.linia }]}>
      {herb ? <View style={{ marginRight: 12 }}>{herb}</View>
        : ikona ? <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: K.karta2, borderWidth: 1, borderColor: K.liniaMocna, ...ikona3D, alignItems: "center", justifyContent: "center", marginRight: 12 }}><Text style={{ fontSize: 20 }}>{ikona}</Text></View> : null}
      <View style={{ flex: 1 }}>
        <TekstJednaLinia rozmiar={15.5} style={{ color: K.tekst, fontWeight: "800", fontFamily: CZCIONKA }}>{tytul}</TekstJednaLinia>
        {pod ? <Text style={{ color: K.szary, fontSize: 12, marginTop: 1, fontFamily: CZCIONKA }}>{pod}</Text> : null}
      </View>
      <Text style={{ color: K.akcent, fontSize: 20, fontWeight: "900" }}>›</Text>
    </Pressable>
  );

  // ——— Kreator własnego klubu ———
  if (widok.typ === "kreator") {
    const sw = budujSwiat(widok.sciezkaId);
    return <KreatorKlubu sw={sw} idx={widok.idx} onWstecz={() => setWidok(widok.powrot)} onUtworz={(o) => {
      sw.trener = trener.trim() || domyslnyTrener();
      const id = stworzWlasnyKlub(sw, o);
      rozpocznijKariere(sw, id);
      ustawTryb(sw, tryb);
      onStart(sw);
    }} />;
  }

  // ——— Droga od zera: własny klub w najniższej klasie wybranego województwa → aż do Ekstraklasy ———
  if (widok.typ === "budowa") {
    return (
      <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 28 }}>
        <Pasek tytul="🏗 Droga od zera" pod="Własny klub od najniższej klasy do Ekstraklasy" onBack={() => setWidok({ typ: "root" })} />
        <View style={[st.karta, { borderColor: K.akcent }]}>
          <Text style={st.tekst}>Zakładasz nowy klub w swojej miejscowości i zgłaszasz go do najniższej klasy rozgrywkowej województwa (jak każdy nowy klub w Polsce). Awans po awansie — klasa C (gdzie istnieje), B, A, okręgówka, IV liga, III liga… aż do Ekstraklasy i europejskich pucharów.</Text>
        </View>
        <Text style={[st.naglowek, { marginHorizontal: 16, marginTop: 10 }]}>Wybierz województwo</Text>
        {WOJEWODZTWA.map((w, i) => (
          <Pozycja key={w.label} herb={crestWoj(w.label)} tytul={w.label} pod={`start: ${najnizsza(w.label)} · ${grupyTxt(new Set(w.sciezki.map((s) => s.ligi[s.ligi.length - 1].nazwa)).size)}`} onPress={() => setWidok({ typ: "budowaWoj", wi: i })} />
        ))}
      </ScrollView>
    );
  }
  if (widok.typ === "budowaWoj") {
    const woj = WOJEWODZTWA[widok.wi];
    const seen = new Set<string>();
    const grupy = sortujGrupy(woj.sciezki.map((s) => ({ s, n: s.ligi[s.ligi.length - 1].nazwa })).filter((x) => !seen.has(x.n) && seen.add(x.n)), (x) => x.n);
    return (
      <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 28 }}>
        <Pasek tytul={`🏗 ${woj.label}`} pod="Wybierz grupę najniższej klasy (Twój podokręg)" onBack={() => setWidok({ typ: "budowa" })} />
        {grupy.map(({ s, n }) => (
          <Pozycja key={n} ikona="🌱" tytul={nazwaLigi(n)} pod={`droga: ${s.ligi.slice(4).map((l) => poziomLabel(l.nazwa)).reverse().join(" → ")} → III liga → … → Ekstraklasa`}
            onPress={() => setWidok({ typ: "kreator", sciezkaId: s.id, idx: s.ligi.length - 1, powrot: widok })} />
        ))}
      </ScrollView>
    );
  }

  // ——— Ekran klubów ———
  if (widok.typ === "kluby") {
    // płynność: budowa świata ligi trwa na telefonie 1–3 s — najpierw pokazujemy ekran klubów ze szkieletem listy
    // (reakcja na dotknięcie w jednej klatce), a świat budujemy dopiero po narysowaniu klatki
    if (!cache.current.has(widok.sciezkaId + ":" + ziarno)) {
      const id = widok.sciezkaId;
      return (
        <View style={st.ekran}>
          <Pasek tytul="Wybierz klub" pod={`${nazwaLigi(widok.tytul)} · losowanie kadr…`} onBack={() => setWidok(widok.powrot)} />
          <PoKlatce zrob={() => { budujSwiat(id); setGotowe((x) => x + 1); }} />
          <View style={{ paddingHorizontal: 12, paddingTop: 8, gap: 8 }}>
            {Array.from({ length: 7 }, (_, i) => <Szkielet key={i} wys={i ? 62 : 70} promien={14} />)}
          </View>
        </View>
      );
    }
    const sw = budujSwiat(widok.sciezkaId);
    const liga = sw.ligi[widok.idx];
    const kluby = [...liga.kluby].sort((a, b) => sw.kluby[a].nazwa.localeCompare(sw.kluby[b].nazwa, "pl"));
    return (
      <View style={st.ekran}>
        <Pasek tytul="Wybierz klub" pod={`${nazwaLigi(widok.tytul)} · ${kluby.length} klubów`} onBack={() => setWidok(widok.powrot)} />
        <Pressable onPress={() => setWidok({ typ: "kreator", sciezkaId: widok.sciezkaId, idx: widok.idx, powrot: widok })}
          style={({ pressed }) => [st.karta, st.wiersz, { marginTop: 8, paddingVertical: 14, borderColor: K.akcent, borderWidth: 1, opacity: pressed ? 0.85 : 1 }]}>
          <Text style={{ fontSize: 26, marginRight: 12 }}>🏗</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: K.akcent, fontSize: 15.5, fontWeight: "900", fontFamily: CZCIONKA }}>＋ Stwórz własny klub w tej lidze</Text>
            <Text style={st.maly}>Nazwa, barwy, herb, stadion, właściciel, budżet — od zera</Text>
          </View>
        </Pressable>
        <FlatList
          data={kluby}
          keyExtractor={(id) => id}
          contentContainerStyle={{ paddingBottom: 28, paddingTop: 4 }}
          renderItem={({ item }) => {
            const k = sw.kluby[item];
            return (
              <Pressable onPress={() => wybierz(widok.sciezkaId, item)} style={({ pressed }) => [st.karta, st.wiersz, { marginTop: 8, paddingVertical: 12, opacity: pressed ? 0.85 : 1 }]}>
                <Herb klub={k} rozmiar={38} />
                <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
                  <Text style={{ color: K.tekst, fontSize: k.nazwa.length > 18 ? 14 : 15.5, lineHeight: k.nazwa.length > 18 ? 17 : undefined, fontWeight: "800", fontFamily: CZCIONKA }} numberOfLines={2}>{k.nazwa}</Text>
                  <Text style={st.maly} numberOfLines={1}>📍 {k.miasto}</Text>
                </View>
                <View style={{ marginHorizontal: 10 }}><OcenaOVR v={silaKlubu(sw, item)} rozmiar={36} /></View>
                <View style={{ backgroundColor: "rgba(255,206,71,0.14)", borderRadius: 11, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <Text style={{ color: K.akcent, fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>Wybierz ›</Text>
                </View>
              </Pressable>
            );
          }}
        />
      </View>
    );
  }

  // ——— Grupy III ligi ———
  if (widok.typ === "trzecia") {
    return (
      <View style={st.ekran}>
        <Pasek tytul="Betclic 3. Liga" pod="Wybierz grupę" onBack={() => setWidok({ typ: "root" })} />
        <ScrollView contentContainerStyle={{ padding: 10, paddingBottom: 26 }}>
          {TRZECIA_GRUPY.map((g) => (
            <Pozycja key={g.nazwa} herb={crestLigi(3)} tytul={nazwaLigi(g.nazwa)} pod="III liga" onPress={() => otworzKluby(g.sciezkaId, 3, g.nazwa, { typ: "trzecia" })} />
          ))}
        </ScrollView>
      </View>
    );
  }

  // ——— Szczeble województwa ———
  if (widok.typ === "woj") {
    const woj = WOJEWODZTWA[widok.wi];
    const poziomy = szczebleWoj(woj);
    return (
      <View style={st.ekran}>
        <Pasek tytul={woj.label} pod={`Wybierz szczebel (IV liga → ${najnizsza(woj.label)})`} onBack={() => setWidok({ typ: "root" })} />
        <ScrollView contentContainerStyle={{ padding: 10, paddingBottom: 26 }}>
          {poziomy.map((p) => (
            <Pozycja key={p.label} herb={<View style={{ width: 46, height: 38, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={nazwaLogoSzczebla(p.grupy.map((g) => g.nazwa), `${p.label} ${woj.label}`)} rozmiar={24} maxSzer={36} plakietka /></View>} tytul={p.label} pod={p.grupy.length > 1 ? grupyTxt(p.grupy.length) : nazwaLigi(p.grupy[0].nazwa)}
              onPress={() => p.grupy.length > 1 ? setWidok({ typ: "wojLevel", wi: widok.wi, label: p.label, grupy: p.grupy }) : otworzKluby(p.grupy[0].sciezkaId, p.grupy[0].idx, p.grupy[0].nazwa, { typ: "woj", wi: widok.wi })} />
          ))}
        </ScrollView>
      </View>
    );
  }

  // ——— Grupy wewnątrz szczebla województwa ———
  if (widok.typ === "wojLevel") {
    const woj = WOJEWODZTWA[widok.wi];
    return (
      <View style={st.ekran}>
        <Pasek tytul={`${woj.label} · ${widok.label}`} pod="Wybierz grupę" onBack={() => setWidok({ typ: "woj", wi: widok.wi })} />
        <ScrollView contentContainerStyle={{ padding: 10, paddingBottom: 26 }}>
          {widok.grupy.map((g) => (
            <Pozycja key={g.nazwa} herb={<View style={{ width: 46, height: 38, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={g.nazwa} rozmiar={24} maxSzer={36} plakietka /></View>} tytul={nazwaLigi(g.nazwa)} onPress={() => otworzKluby(g.sciezkaId, g.idx, g.nazwa, { typ: "wojLevel", wi: widok.wi, label: widok.label, grupy: widok.grupy })} />
          ))}
        </ScrollView>
      </View>
    );
  }

  // ——— ROOT ———
  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={st.karta}>
        <Text style={st.naglowek}>Imię i nazwisko trenera</Text>
        <TextInput style={st.input} value={trener} onChangeText={setTrener} placeholder="np. Jan Kowalski" placeholderTextColor={K.szary} />
        <Text style={[st.naglowek, { marginTop: 12 }]}>Tryb gry</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
          {([["kariera", "🏟 Kariera", "pełne sezony"], ["runda", "⚡ Sezon jednej rundy", "każdy z każdym raz"], ["ratuj", "🆘 Ratuj klub", "start z długiem"]] as [TrybGry, string, string][]).map(([t, et, op]) => (
            <Pressable key={t} onPress={() => setTryb(t)} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: tryb === t ? K.akcent : K.linia, backgroundColor: tryb === t ? "rgba(255,206,71,0.12)" : K.karta2 }}>
              <Text style={{ color: tryb === t ? K.akcent : K.tekst, fontWeight: "800", fontSize: 13 }}>{et}</Text>
              <Text style={{ color: K.szary, fontSize: 11 }}>{op}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => { cache.current.clear(); setZiarno(ziarno + 1); }} style={{ marginTop: 6, minHeight: 40, justifyContent: "center" }}>
          <Text style={[st.maly, { color: K.niebieski, fontWeight: "700" }]}>↻ Wylosuj kadry od nowa</Text>
        </Pressable>
        {ziarno > 0 && <Text style={[st.maly, { color: K.zielony }]}>✓ Nowe kadry wylosowane (losowanie nr {ziarno}) — zobaczysz je po wybraniu klubu.</Text>}
      </View>

      <Pressable onPress={() => setWidok({ typ: "budowa" })} style={({ pressed }) => [st.karta, st.wiersz, { marginTop: 12, paddingVertical: 16, borderColor: K.akcent, borderWidth: 2, opacity: pressed ? 0.85 : 1 }]}>
        <View style={{ marginRight: 12 }}><KafelIkony nazwa="tarczaPlus" rozmiar={46} kolor={K.akcent} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: K.akcent, fontSize: 16, fontWeight: "900", fontFamily: CZCIONKA }}>Załóż własny klub — droga od zera</Text>
          <Text style={st.maly}>Herb (projekt albo własny plik), barwy, stadion, kibice, rywal — start w najniższej klasie dowolnego z {WOJEWODZTWA.length} województw i marsz aż do Ekstraklasy</Text>
        </View>
        <Text style={{ color: K.akcent, fontSize: 20, fontWeight: "900" }}>›</Text>
      </Pressable>

      <Text style={[st.naglowek, { marginHorizontal: 16, marginTop: 14 }]}>Ligi krajowe</Text>
      <Pozycja herb={crestLigi(0)} tytul={nazwaLigi(REPR.ligi[0].nazwa)} pod="Najwyższy poziom" zlote onPress={() => otworzKluby(REPR.id, 0, REPR.ligi[0].nazwa, { typ: "root" })} />
      <Pozycja herb={crestLigi(1)} tytul={nazwaLigi(REPR.ligi[1].nazwa)} onPress={() => otworzKluby(REPR.id, 1, REPR.ligi[1].nazwa, { typ: "root" })} />
      <Pozycja herb={crestLigi(2)} tytul={nazwaLigi(REPR.ligi[2].nazwa)} onPress={() => otworzKluby(REPR.id, 2, REPR.ligi[2].nazwa, { typ: "root" })} />
      <Pozycja herb={crestLigi(3)} tytul="Betclic 3. Liga" pod={`${TRZECIA_GRUPY.length} grupy`} onPress={() => setWidok({ typ: "trzecia" })} />

      <Text style={[st.naglowek, { marginHorizontal: 16, marginTop: 18 }]}>Województwa — IV liga i niżej</Text>
      {WOJEWODZTWA.map((w, i) => (
        <Pozycja key={w.label} herb={crestWoj(w.label)} tytul={w.label} pod={`IV liga → ${najnizsza(w.label)}`} onPress={() => setWidok({ typ: "woj", wi: i })} />
      ))}
      <View style={{ height: 8 }} />
    </ScrollView>
  );
}

/** Wywołuje `zrob` po narysowaniu bieżącej klatki (dwa requestAnimationFrame) — ciężka praca nie opóźnia reakcji na dotknięcie. */
function PoKlatce({ zrob }: { zrob: () => void }) {
  useEffect(() => {
    let a = 0, b = 0;
    const raf = typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame : (f: FrameRequestCallback) => setTimeout(() => f(0), 16) as unknown as number;
    a = raf(() => { b = raf(() => zrob()) as number; }) as number;
    return () => { if (typeof cancelAnimationFrame !== "undefined") { cancelAnimationFrame(a); cancelAnimationFrame(b); } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
