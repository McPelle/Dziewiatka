import { LiczbaOceny, PlakietkaPoz } from "./komponenty";
import { LogoLigi } from "./LogoLigi";
import { useMemo, useState } from "react";
import { odm } from "../engine/losuj";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SCIEZKI } from "../data/sciezki";
import { sortujGrupy } from "../engine/kolejnoscGrup";
import type { KlubDane } from "../data/kluby";
import { POZYCJE } from "../engine/mecz";
import { KADRA, nowyZawodnik, tabelaLigi } from "../engine/swiat";
import type { Klub, Pozycja, StanGry, Zawodnik } from "../engine/types";
import { SKROT_POZ } from "../data/pozycje";
import { Herb } from "./Herb";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { WidokKlubu } from "./WidokKlubu";
import { K, KOLOR_POZ, st, szklo3D } from "./styl";
import { akcentA, motywKlubu, paletaKlubu } from "./motyw";
import { BelkaEkranu } from "./ds/naglowki";
import { KartaWyboru, PasekLiczb } from "./ds/ekranyGry";
import { NaglowekZakladki, TytulSekcji } from "./ds/ekrany";
import { rozdzielEmoji } from "./Ikona";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { noweKlubySwiata } from "../engine/noweKlubySwiata"; // 2.1.21 (#87)

import { WOJ_GEN } from "../data/wojewodztwaGen";
// „Wszystkie ligi” — podgląd całej gry z dowolnej kariery: ligi centralne, III liga (grupy) i 10 województw (IV liga → klasa B/C).
// Ligi z Twojej piramidy są symulowane (żywa tabela, pełne kluby, oferty za zawodników).
// Pozostałe grupy/województwa: lista klubów z herbami i podgląd kadry (bez symulacji wyników — gra liczy tylko Twoją piramidę).

type LigaKat = { nazwa: string; poziom: number; kluby: KlubDane[] };
const WOJ = ["Małopolska", "Pomorskie", "Zachodniopomorskie", "Kujawsko-Pomorskie", "Warmińsko-Mazurskie", "Podlaskie", "Lubuskie", "Opolskie", "Dolnośląskie", "Śląskie", ...WOJ_GEN.map((w) => w.prefiks)];
const WOJ_ETYK: Record<string, string> = { ...Object.fromEntries(WOJ_GEN.map((w) => [w.prefiks, w.etykieta])), "Małopolska": "Małopolskie", "Pomorskie": "Pomorskie", "Zachodniopomorskie": "Zachodniopomorskie", "Kujawsko-Pomorskie": "Kujawsko-pomorskie", "Warmińsko-Mazurskie": "Warmińsko-mazurskie", "Podlaskie": "Podlaskie", "Lubuskie": "Lubuskie", "Opolskie": "Opolskie", "Dolnośląskie": "Dolnośląskie", "Śląskie": "Śląskie" };

/** Katalog wszystkich lig w danych gry (bez duplikatów). */
function katalog() {
  const centralne: LigaKat[] = [];
  const trzecia: LigaKat[] = [];
  const woj: Record<string, Record<string, LigaKat[]>> = {};
  const seen = new Set<string>();
  for (const sc of SCIEZKI) {
    const w = WOJ.find((x) => sc.nazwa.startsWith(x));
    sc.ligi.forEach((l, i) => {
      const poziom = i + 1;
      const klucz = `${poziom}|${l.nazwa}`;
      if (seen.has(klucz) || !l.kluby?.length) return;
      seen.add(klucz);
      const lk = { nazwa: l.nazwa, poziom, kluby: l.kluby };
      if (poziom <= 3) { if (!centralne.some((c) => c.poziom === poziom)) centralne.push(lk); return; }
      if (poziom === 4) { trzecia.push(lk); return; }
      if (!w) return;
      const szczebel = szczebelNazwy(l.nazwa);
      ((woj[w] ??= {})[szczebel] ??= []).push(lk);
    });
  }
  const sortuj = (lista: { nazwa: string }[]) => { const p = sortujGrupy(lista, (x) => x.nazwa); lista.splice(0, lista.length, ...p); };
  sortuj(trzecia as { nazwa: string }[]); for (const w of Object.values(woj)) for (const l of Object.values(w)) sortuj(l as { nazwa: string }[]);
  return { centralne: centralne.sort((a, b) => a.poziom - b.poziom), trzecia, woj };
}
function szczebelNazwy(n: string): string {
  const m = n.toLowerCase();
  if (m.includes("iv liga")) return "IV liga";
  if (m.includes("v liga")) return "V liga";
  if (m.includes("okręgow")) return "Klasa okręgowa";
  if (m.includes("klasa a")) return "Klasa A";
  if (m.includes("klasa b")) return "Klasa B";
  if (m.includes("klasa c")) return "Klasa C";
  return "Inne";
}
const KOLEJNOSC = ["IV liga", "V liga", "Klasa okręgowa", "Klasa A", "Klasa B", "Klasa C", "Inne"];

// Kadry klubów spoza symulacji — generowane raz na sesję (podgląd).
const cacheKadr = new Map<string, Zawodnik[]>();
function kadraPodgladu(s: StanGry, d: KlubDane, poziom: number): Zawodnik[] {
  const klucz = `${poziom}|${d.nazwa}`;
  const c = cacheKadr.get(klucz);
  if (c) return c;
  const tmp = { ...s, kluby: {}, zawodnicy: {}, licznikId: 0 } as StanGry;
  const lista = KADRA.map((poz) => nowyZawodnik(tmp, poziom, poz as Pozycja));
  lista.forEach((z, i) => { z.numer = i + 1; });
  cacheKadr.set(klucz, lista);
  return lista;
}

type Widok =
  | { t: "root" }
  | { t: "woj"; w: string }
  | { t: "szczebel"; w: string; sz: string }
  | { t: "liga"; l: LigaKat }
  | { t: "klubPodglad"; l: LigaKat; d: KlubDane };

export function PrzegladLig({ s, widoczny, onClose, odswiez }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const kat = useMemo(katalog, []);
  const [hist, setHist] = useState<Widok[]>([{ t: "root" }]);
  const [klubId, setKlubId] = useState<string | null>(null);
  const [zawId, setZawId] = useState<string | null>(null);
  const [pokazNowe, setPokazNowe] = useState(false);
  const nowe = useMemo(() => (widoczny ? noweKlubySwiata(s) : []), [widoczny, s.sezon, Object.keys(s.kluby).length]); // eslint-disable-line react-hooks/exhaustive-deps
  const w = hist[hist.length - 1];
  const idz = (x: Widok) => setHist([...hist, x]);
  const wstecz = () => (hist.length > 1 ? setHist(hist.slice(0, -1)) : onClose());
  const zyjaca = (l: LigaKat) => s.ligi.find((x) => x.nazwa === l.nazwa || (l.poziom <= 3 && x.poziom === l.poziom));

  // wiersz listy = wspólna karta wyboru (ds/ekranyGry): herb albo logo ligi, nazwa (do 2 linii, bez ucinania), podpis, „›”
  const Wiersz = ({ tytul, pod, onPress, herb, zlote, liga }: { tytul: string; pod?: string; onPress: () => void; herb?: Klub; zlote?: boolean; liga?: LigaKat }) => (
    <KartaWyboru tytul={tytul} podtytul={pod} onPress={onPress} wyrozniona={zlote} linieTytulu={2} styl={{ marginHorizontal: 0, marginTop: 6 }}
      znak={herb ? <Herb klub={herb} rozmiar={32} /> : liga ? <LogoLigi nazwa={liga.nazwa} poziom={liga.poziom} rozmiar={22} maxSzer={32} znak plakietka /> : undefined} />
  );
  const pseudoKlub = (d: KlubDane, poziom: number): Klub => ({ id: "p-" + d.nazwa, nazwa: d.nazwa, skrot: d.skrot, miasto: d.miasto, poziom, herb: (d as { herb?: string }).herb } as unknown as Klub);

  let tresc: React.ReactNode = null;
  let tytul = "🌍 Wszystkie ligi";
  if (w.t === "root") {
    tresc = (
      <View>
        <Text style={[st.maly, { marginBottom: 4 }]}>Ligi z Twojej piramidy są rozgrywane na żywo (★). Pozostałe — podgląd klubów i kadr.</Text>
        <TytulSekcji tytul="Ligi centralne" licznik={kat.centralne.length} wKarcie />
        {kat.centralne.map((l) => <Wiersz key={l.nazwa} tytul={nazwaLigi(l.nazwa)} pod={`${odm(l.kluby.length, "klub", "kluby", "klubów")} ★`} onPress={() => idz({ t: "liga", l })} zlote={l.poziom === 1} liga={l} />)}
        <TytulSekcji tytul="Betclic 3. Liga" licznik={kat.trzecia.length} wKarcie />
        {kat.trzecia.map((l) => <Wiersz key={l.nazwa} tytul={nazwaLigi(l.nazwa)} pod={`${odm(l.kluby.length, "klub", "kluby", "klubów")}${zyjaca(l) ? " ★ Twoja grupa" : ""}`} onPress={() => idz({ t: "liga", l })} liga={l} />)}
        {nowe.length ? (<>
          {/* 2.1.21 (#87): kluby założone w grze — zgłoszone do najniższej klasy ZPN (ten sam widok w obu karierach) */}
          <TytulSekcji tytul="Nowe kluby w świecie gry" licznik={nowe.length} wKarcie />
          {nowe.slice(0, pokazNowe ? 200 : 6).map((n) => <Wiersz key={n.id} tytul={n.nazwa} pod={`zał. ${n.zalozony} · ${n.miasto} · woj. ${n.woj}${n.status === "wycofany" ? " · wycofany z rozgrywek" : n.liga ? ` · ${nazwaLigi(n.liga)}` : ""}`} herb={s.kluby[n.id]} onPress={() => setKlubId(n.id)} />)}
          {nowe.length > 6 ? <Pressable onPress={() => setPokazNowe(!pokazNowe)} accessibilityRole="button" style={{ paddingVertical: 10 }}><Text style={[st.maly, { color: K.zielony }]}>{pokazNowe ? "Pokaż mniej" : `Pokaż wszystkie (${nowe.length})`}</Text></Pressable> : null}
        </>) : null}
        <TytulSekcji tytul="Województwa — IV liga → klasa B" wKarcie />
        {WOJ.filter((x) => kat.woj[x]).map((x) => <Wiersz key={x} tytul={WOJ_ETYK[x]} pod={odm(Object.values(kat.woj[x]).flat().length, "liga", "ligi", "lig")} onPress={() => idz({ t: "woj", w: x })} />)}
      </View>
    );
  } else if (w.t === "woj") {
    tytul = WOJ_ETYK[w.w];
    tresc = <View>{KOLEJNOSC.filter((sz) => kat.woj[w.w]?.[sz]).map((sz) => <Wiersz key={sz} tytul={sz} pod={`${kat.woj[w.w][sz].length === 1 ? "1 liga" : odm(kat.woj[w.w][sz].length, "grupa", "grupy", "grup")}`} onPress={() => idz({ t: "szczebel", w: w.w, sz })} />)}</View>;
  } else if (w.t === "szczebel") {
    tytul = `${WOJ_ETYK[w.w]} · ${w.sz}`;
    tresc = <View>{kat.woj[w.w][w.sz].map((l) => <Wiersz key={l.nazwa} tytul={nazwaLigi(l.nazwa)} pod={`${odm(l.kluby.length, "klub", "kluby", "klubów")}${zyjaca(l) ? " ★ Twoja piramida" : ""}`} onPress={() => idz({ t: "liga", l })} liga={l} />)}</View>;
  } else if (w.t === "liga") {
    tytul = nazwaLigi(w.l.nazwa);
    const live = zyjaca(w.l);
    if (live) {
      const tab = tabelaLigi(s, live);
      tresc = (
        <View>
          <Text style={[st.maly, { color: K.zielony }]}>★ Liga rozgrywana — tabela na żywo. Dotknij klubu, by zobaczyć kadrę, stadion i złożyć ofertę za zawodnika.</Text>
          {tab.map((r, i) => {
            const k = s.kluby[r.klubId];
            return (
              <Pressable key={r.klubId} onPress={() => setKlubId(r.klubId)} accessibilityRole="button" style={[st.wiersz, { paddingVertical: 7, minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia, backgroundColor: r.klubId === s.mojKlub ? akcentA(0.08) : undefined }]}>
                <Text style={{ color: K.szary, width: 24, fontWeight: "700" }}>{i + 1}</Text>
                <Herb klub={k} rozmiar={24} />
                <Text style={[st.tekst, { flex: 1, marginLeft: 8, fontSize: 14 }]} numberOfLines={1}>{k.nazwa}</Text>
                <Text style={[st.maly, { width: 46, textAlign: "right" }]}>{r.m} m.</Text>
                <Text style={{ color: K.tekst, fontWeight: "900", width: 34, textAlign: "right" }}>{r.pkt}</Text>
              </Pressable>
            );
          })}
        </View>
      );
    } else {
      tresc = (
        <View>
          <Text style={[st.maly, { color: K.szary }]}>Liga spoza Twojej piramidy — gra nie symuluje tu wyników. Podgląd klubów, herbów, stadionów i kadr.</Text>
          {w.l.kluby.map((d) => <Wiersz key={d.nazwa} tytul={d.nazwa} pod={[d.miasto, (d as { stadion?: string }).stadion].filter(Boolean).join(" · ")} herb={pseudoKlub(d, w.l.poziom)} onPress={() => idz({ t: "klubPodglad", l: w.l, d })} />)}
        </View>
      );
    }
  } else if (w.t === "klubPodglad") {
    tytul = w.d.nazwa;
    const kadra = [...kadraPodgladu(s, w.d, w.l.poziom)].sort((a, b) => POZYCJE.indexOf(a.poz) - POZYCJE.indexOf(b.poz) || b.umiej - a.umiej);
    const dd = w.d as KlubDane & { stadion?: string; adres?: string };
    tresc = (
      <View>
        {/* belka ekranu ma już nazwę klubu i ligę — karta podglądu: obiekt, adres i liczby kadry (bez powtórzeń) */}
        <NaglowekZakladki nadtytul="Podgląd klubu" tytul={dd.stadion ?? w.d.miasto} podtytul={[dd.stadion ? w.d.miasto : null, dd.adres].filter(Boolean).join(" · ") || undefined}
          znak={<Herb klub={pseudoKlub(w.d, w.l.poziom)} rozmiar={56} />} styl={{ marginHorizontal: 0 }}
          statystyki={[{ e: "Poziom", v: w.l.poziom }, { e: "Kadra", v: kadra.length }, { e: "Śr. OVR", v: kadra.length ? Math.round(kadra.reduce((a, z) => a + z.umiej, 0) / kadra.length) : "—" }, { e: "Wiek", v: kadra.length ? (kadra.reduce((a, z) => a + z.wiek, 0) / kadra.length).toFixed(1).replace(".", ",") : "—" }]} />
        <TytulSekcji tytul="Kadra — podgląd" licznik={kadra.length} wKarcie />
        <Text style={[st.maly, { marginBottom: 4 }]}>Amatorzy spoza symulacji: składy generowane (podgląd), bez transferów.</Text>
        {kadra.map((z) => (
          <View key={z.id} style={[st.wiersz, { paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
            <View style={{ width: 42 }}><PlakietkaPoz poz={z.poz} etykieta={z.pozS ? SKROT_POZ[z.pozS] : z.poz} maly /></View>
            <Text style={[st.tekst, { flex: 1, fontSize: 14, marginLeft: 6 }]} numberOfLines={1}>{z.imie} {z.nazwisko}</Text>
            <Text style={[st.maly, { width: 40 }]}>{z.wiek} l.</Text>
            <LiczbaOceny v={Math.floor(z.umiej)} rozmiar={15} />
          </View>
        ))}
      </View>
    );
  }

  // belka ekranu (ds/naglowki) w barwach klubu gracza: herb/logo bieżącego widoku, ścieżka w nadtytule, „‹” 44 px (Esc = wstecz)
  const [ikTyt, tytulBelki] = rozdzielEmoji(tytul);
  const moj = s.kluby[s.mojKlub];
  const znakBelki = w.t === "liga" ? <LogoLigi nazwa={w.l.nazwa} poziom={w.l.poziom} rozmiar={26} maxSzer={38} znak plakietka />
    : w.t === "klubPodglad" ? <Herb klub={pseudoKlub(w.d, w.l.poziom)} rozmiar={34} /> : moj ? <Herb klub={moj} rozmiar={34} /> : undefined;
  const nadtytulBelki = w.t === "root" ? "Rozgrywki" : w.t === "woj" ? "Wszystkie ligi" : w.t === "szczebel" ? WOJ_ETYK[w.w] : w.t === "liga" ? `Poziom ${w.l.poziom}` : nazwaLigi(w.l.nazwa);
  return (
    <Modal visible={widoczny} animationType="slide" onRequestClose={wstecz}>
      <View style={st.ekran}>
        <BelkaEkranu tytul={tytulBelki} ikona={ikTyt ?? undefined} nadtytul={nadtytulBelki} onWstecz={wstecz} znak={znakBelki}
          barwy={motywKlubu() && moj ? paletaKlubu(moj.nazwa) : undefined} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
          {w.t === "root" ? <PasekLiczb wKarcie styl={{ marginTop: 0, marginBottom: 10 }} statystyki={[
            { e: "Centralne", v: kat.centralne.length }, { e: "Grupy III ligi", v: kat.trzecia.length },
            { e: "Województwa", v: WOJ.filter((x) => kat.woj[x]).length },
            { e: "Lig razem", v: kat.centralne.length + kat.trzecia.length + WOJ.reduce((a, x) => a + (kat.woj[x] ? Object.values(kat.woj[x]).flat().length : 0), 0) },
          ]} /> : w.t === "liga" ? <PasekLiczb wKarcie styl={{ marginTop: 0, marginBottom: 10 }} statystyki={[
            { e: "Kluby", v: w.l.kluby.length }, { e: "Poziom", v: w.l.poziom },
            { e: "Rozgrywki", v: zyjaca(w.l) ? "na żywo" : "podgląd", kolor: zyjaca(w.l) ? K.zielony : K.szary },
          ]} /> : null}
          {tresc}
        </ScrollView>
      </View>
      <WidokKlubu s={s} klubId={klubId} onClose={() => setKlubId(null)} odswiez={odswiez} onZawodnik={(id) => setZawId(id)} />
      <ProfilZawodnika s={s} zawodnikId={zawId} onClose={() => setZawId(null)} odswiez={odswiez} />
    </Modal>
  );
}
