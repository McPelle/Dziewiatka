// Sklep kibica — ekran: przegląd (sprzedaż, wykres miesięcy, kanały, bestsellery, nazwiska na plecach), asortyment
// (kategorie, podgląd produktu — koszulki rysowane rendererem stroju z herbem i barwami klubu, ceny, przeceny,
// zamówienia), akcje (kampanie, konkurs na szalik, maskotka, podróbki, szalik autorski, nowy produkt), kanały i umowy,
// zasady. Logika: engine/sklepKibica.
import { TekstZIkona } from "../Ikona";
import { useMemo, useState } from "react";
import { Alert, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  KAMPANIE, KOLEJNOSC_KATEGORII, NAZWY_KATEGORII, KOSZT_ONLINE_START, kosztLicencjiLigi, kosztMaskotki, kosztZnakuTowarowego, konkursNaSzalik, kupLicencjeLigi,
  listaProduktow, maskotka, moznaKarteKibica, moznaPunkty, nakladMin, nowyProdukt, podrobkiZglos, propozycjaMaskotki, stanSklepuKibica, statystykiSklepu,
  szalikAutorski, ustawAuto, ustawCene, ustawKarteKibica, ustawPrzecene, ustawPunkty, ustawRabatKarnet, uruchomKampanie, uruchomOnline, wlaczProdukt,
  zamknijOnline, zamow, zarejestrujZnak, zasadySklepu, type KategoriaProduktu, type RodzajKampanii, type WierszProduktu,
} from "../../engine/sklepKibica";
import { K, st } from "../styl";
import { M } from "../motyw";
import { zl, liczba } from "../format";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych, Zakladki } from "../komponenty";
import { Miniatura } from "./Miniatura";
import { SzalikPodglad } from "../Sklep";
import { barwyKlubu } from "../barwy";
import { imieINazwisko } from "../../engine/odmiana";

const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));
type Zakl = "przeglad" | "towar" | "akcje" | "kanaly" | "zasady";
const NAZWY_KANALOW: Record<string, string> = { stoisko: "Dzień meczu", sklep: "Sklep stacjonarny", online: "Internet", muzeum: "Muzeum", punkty: "Punkty w mieście", biuro: "Biuro klubu" };
const KOLORY_KANALOW: Record<string, string> = { stoisko: "#ffce47", sklep: "#1ee68f", online: "#5aa9ff", muzeum: "#c58bff", punkty: "#ff8a5c", biuro: "#9db0c6" };
const MIES = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

function Przycisk({ tekst, onPress, drugi, maly }: { tekst: string; onPress: () => void; drugi?: boolean; maly?: boolean }) {
  if (maly) return <Pressable onPress={onPress} style={[st.przyciskMaly, { marginRight: 6 }]}><Text style={st.przyciskMalyTekst}>{tekst}</Text></Pressable>;
  return <Pressable onPress={onPress} style={[drugi ? st.przyciskDrugi : st.przycisk, { marginHorizontal: 0 }]}><Text style={drugi ? st.przyciskDrugiTekst : st.przyciskTekst}>{tekst}</Text></Pressable>;
}
function Chip({ tekst, akt, onPress }: { tekst: string; akt?: boolean; onPress: () => void }) {
  // cel dotyku 44 px (st.chip), wiodące emoji → ikona wektorowa
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!akt }} style={[st.chip, akt && st.chipAktywny, { paddingVertical: 5 }]}><TekstZIkona tekst={tekst} styl={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12.5, fontWeight: "800" }} kolorIkony={akt ? K.naZlocie : undefined} /></Pressable>;
}

/** Wykres słupkowy przychodów z ostatnich miesięcy (sprzedaż + marża). */
function Wykres({ dane }: { dane: { m: string; przychod: number; koszt: number }[] }) {
  if (!dane.length) return <PustyStan maly ikona="📊" tytul="Brak sprzedaży" podpowiedz="Wykres pojawi się po pierwszym miesiącu handlu." />;
  const max = Math.max(1, ...dane.map((d) => d.przychod));
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height: 120, gap: 4, marginTop: 6 }}>
        {dane.map((d) => (
          <View key={d.m} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
            <View style={{ width: "100%", height: `${Math.max(2, (d.przychod / max) * 100)}%`, backgroundColor: "rgba(90,169,255,0.35)", borderTopLeftRadius: 4, borderTopRightRadius: 4, justifyContent: "flex-end" }}>
              <View style={{ width: "100%", height: `${Math.max(0, Math.min(100, ((d.przychod - d.koszt) / Math.max(1, d.przychod)) * 100))}%`, backgroundColor: K.akcent2, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 4, marginTop: 4 }}>
        {dane.map((d) => <Text key={d.m} style={{ flex: 1, textAlign: "center", color: K.szary, fontSize: 9.5 }}>{MIES[Number(d.m.slice(5)) - 1]}</Text>)}
      </View>
      <Text style={[st.maly, { fontSize: 11, marginTop: 4 }]}>Niebieski — sprzedaż (najwyżej {zl(max)}), zielony — marża na towarze.</Text>
    </View>
  );
}

function PasekKanalow({ kanaly, razem }: { kanaly: Partial<Record<string, number>>; razem: number }) {
  const e = Object.entries(kanaly).filter(([, v]) => (v ?? 0) > 0).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  if (!e.length || razem <= 0) return null;
  return (
    <View style={{ marginTop: 8 }}>
      <View style={{ flexDirection: "row", height: 12, borderRadius: 6, overflow: "hidden" }}>
        {e.map(([k, v]) => <View key={k} style={{ flex: v ?? 0, backgroundColor: KOLORY_KANALOW[k] ?? K.szary }} />)}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6, gap: 10 }}>
        {e.map(([k, v]) => <Text key={k} style={{ color: K.szary, fontSize: 11.5 }}><Text style={{ color: KOLORY_KANALOW[k] ?? K.szary }}>■ </Text>{NAZWY_KANALOW[k] ?? k} {Math.round(((v ?? 0) / razem) * 100)}%</Text>)}
      </View>
    </View>
  );
}

/** Karta produktu (modal): podgląd, ceny, przecena, zamówienia, włączenie do oferty. */
function KartaProduktu({ s, w, onZamknij, odswiez }: { s: StanGry; w: WierszProduktu; onZamknij: () => void; odswiez: () => void }) {
  const klub = s.kluby[s.mojKlub];
  const [tyl, setTyl] = useState(false);
  const kadra = klub.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const gw = w.nazwisko ? kadra.find((z) => `${imieINazwisko(z)}` === w.nazwisko) : [...kadra].sort((a, b) => (b.reprezentant ? 1 : 0) - (a.reprezentant ? 1 : 0) || b.gole - a.gole || b.umiej - a.umiej)[0];
  const min = nakladMin(w.sz, klub.poziom);
  const krok = w.cenaRef >= 100 ? 10 : w.cenaRef >= 20 ? 5 : 1;
  const akcja = (f: () => string | null | void) => { const b = f(); if (b) komunikat(b); odswiez(); };
  const koszulka = !!w.sz.koszulka || w.sz.id === "minikit";
  const marza = w.cena * (1 - w.przecena) - w.koszt;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onZamknij}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "92%" }]}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View style={[st.wiersz, { justifyContent: "space-between" }]}>
              <Text style={[st.tytul, { flex: 1, fontSize: 18 }]} numberOfLines={2}>{w.nazwa}</Text>
              <Pressable onPress={onZamknij} hitSlop={6} accessibilityLabel="Zamknij" style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: K.karta2 }}><Text style={{ color: K.tekst, fontSize: 17, fontWeight: "900" }}>✕</Text></Pressable>
            </View>
            <View style={{ alignItems: "center", marginVertical: 10 }}>
              <Miniatura s={s} klub={klub} sz={w.sz} szer={koszulka ? 170 : 150} duza tyl={tyl} nazwisko={w.nazwisko?.split(" ").slice(-1)[0] ?? gw?.nazwisko} numer={gw?.numer} />
              {koszulka ? <View style={{ flexDirection: "row", marginTop: 6 }}><Chip tekst="Przód" akt={!tyl} onPress={() => setTyl(false)} /><Chip tekst={`Tył${gw ? ` — ${gw.nazwisko}` : ""}`} akt={tyl} onPress={() => setTyl(true)} /></View> : null}
            </View>
            <Text style={st.tekst}>{w.sz.opis}</Text>
            {w.sz.zasada ? <Text style={[st.maly, { marginTop: 6, color: K.akcent }]}>⚠️ {w.sz.zasada}</Text> : null}
            {w.sz.personalizacja ? <Text style={[st.maly, { marginTop: 6 }]}>Nadruk nazwiska i numeru zawodnika na życzenie (w ramach umowy zawodnika z klubem; niepełnoletni — za zgodą rodziców).</Text> : null}
            {!w.dostepny ? <Text style={[st.maly, { marginTop: 8, color: K.czerwony }]}>{w.powod}</Text> : null}
            <SiatkaKafli kolumny={3} styl={{ marginTop: 10 }} kafle={[
              { etykieta: "Na stanie", wartosc: liczba(w.stan), pod: w.wDrodze ? `+${liczba(w.wDrodze)} w drodze` : undefined },
              { etykieta: "Sprzedano", wartosc: liczba(w.szt), pod: zl(w.przychod) },
              { etykieta: "Popyt", wartosc: liczba(Math.round(w.prognozaMies)), pod: "szt. / miesiąc" },
            ]} />
            <WierszDanych pierwszy etyk="Koszt sztuki" wart={zl(w.koszt)} />
            <WierszDanych etyk="Cena rynkowa" wart={zl(w.cenaRef)} />
            <WierszDanych etyk="Marża na sztuce" wart={zl(marza)} kolor={marza >= 0 ? K.zielony : K.czerwony} />
            <Text style={[st.maly, { marginTop: 10 }]}>Cena półkowa</Text>
            <View style={[st.wiersz, { gap: 8, marginTop: 4 }]}>
              <Przycisk maly tekst="−" onPress={() => akcja(() => ustawCene(s, w.id, w.cena - krok))} />
              <Text style={[st.tekst, { fontWeight: "900", minWidth: 80, textAlign: "center" }]}>{zl(w.cena)}</Text>
              <Przycisk maly tekst="+" onPress={() => akcja(() => ustawCene(s, w.id, w.cena + krok))} />
              <Text style={[st.maly, { fontSize: 12 }]}>{Math.round((w.cena / w.cenaRef - 1) * 100) >= 0 ? "+" : ""}{Math.round((w.cena / w.cenaRef - 1) * 100)}% wobec rynku</Text>
            </View>
            <Text style={[st.maly, { marginTop: 10 }]}>Przecena</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
              {[0, 0.1, 0.2, 0.3, 0.5, 0.7].map((p) => <Chip key={p} tekst={p ? `−${p * 100}%` : "brak"} akt={Math.abs(w.przecena - p) < 0.01} onPress={() => akcja(() => ustawPrzecene(s, w.id, p))} />)}
            </View>
            {w.dostepny && !w.id.includes("@") ? (
              <>
                <Text style={[st.maly, { marginTop: 10 }]}>Zamów towar (płatne z góry, dostawa ok. {w.sz.dostawa} dni; minimalny nakład {min} szt.)</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
                  {[min, min * 2, min * 5, Math.max(min, Math.round(w.prognozaMies * 3))].filter((x, i, t) => t.indexOf(x) === i).map((n) => (
                    <Chip key={n} tekst={`${liczba(n)} szt. · ${zl(n * w.koszt)}`} onPress={() => akcja(() => zamow(s, w.id, n))} />
                  ))}
                </View>
              </>
            ) : null}
            <View style={{ marginTop: 10 }}>
              <Przycisk drugi={w.aktywny} tekst={w.aktywny ? "Wycofaj z oferty" : "Wprowadź do oferty"} onPress={() => akcja(() => wlaczProdukt(s, w.id, !w.aktywny))} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Przeglad({ s }: { s: StanGry }) {
  const x = statystykiSklepu(s);
  const st0 = stanSklepuKibica(s);
  const ss = x.sezon;
  const top = listaProduktow(s).filter((p) => p.szt > 0).sort((a, b) => b.przychod - a.przychod).slice(0, 6);
  return (
    <>
      <Sekcja tytul="Sezon w sklepie" ikona="🛍">
        <SiatkaKafli kolumny={2} kafle={[
          { etykieta: "Sprzedaż", wartosc: zl(ss.przychod), kolor: K.zielony, pod: `${liczba(ss.szt)} szt.` },
          { etykieta: x.zysk >= 0 ? "Zysk" : "Strata", wartosc: zl(x.zysk), kolor: x.zysk >= 0 ? K.zielony : K.czerwony, pod: `stałe ${zl(ss.stale)}` },
          { etykieta: "Magazyn", wartosc: zl(x.wartoscMagazynu), pod: x.wDrodze ? `w drodze ${zl(x.wDrodze)}` : undefined },
          { etykieta: "Zadowolenie kupujących", wartosc: `${x.nastroj}/100`, kolor: x.nastroj >= 60 ? K.zielony : x.nastroj >= 40 ? K.akcent : K.czerwony, pod: `baza ok. ${liczba(x.baza)} kibiców` },
        ]} />
        <PasekKanalow kanaly={ss.kanaly} razem={ss.przychod} />
        {ss.charytatywnie > 0 ? <Text style={[st.maly, { marginTop: 8 }]}>❤️ Na cele charytatywne (licytacje, akcje): {zl(ss.charytatywnie)}</Text> : null}
        {ss.wyprzedane > 0 ? <Text style={[st.maly, { marginTop: 4 }]}>📭 Kibice odeszli z pustymi rękami ({liczba(ss.wyprzedane)} szt. — braki towaru)</Text> : null}
      </Sekcja>
      <Sekcja tytul="Przychody — ostatnie miesiące" ikona="📊"><Wykres dane={x.miesiace} /></Sekcja>
      <Sekcja tytul="Bestsellery sezonu" ikona="⭐">
        {top.length ? top.map((p, i) => <WierszDanych key={p.id} pierwszy={i === 0} etyk={p.nazwa} wart={`${liczba(p.szt)} szt. · ${zl(p.przychod)}`} />) : <PustyStan maly ikona="🛍" tytul="Jeszcze nic nie sprzedano" />}
      </Sekcja>
      {x.nazwiska.length ? (
        <Sekcja tytul="Nazwiska na plecach" ikona="👕">
          {x.nazwiska.map((n, i) => <WierszDanych key={n.id} pierwszy={i === 0} etyk={`${i + 1}. ${n.n}${s.zawodnicy[n.id]?.klubId === s.mojKlub ? "" : " (odszedł)"}`} wart={`${liczba(n.szt)} koszulek`} />)}
        </Sekcja>
      ) : null}
      {x.producent ? (
        <Sekcja tytul="Dostawca towaru" ikona="🤝">
          <Text style={[st.tekst, { fontWeight: "800" }]}>{x.producent.nazwa}</Text>
          <Text style={st.maly}>{x.producent.opis}</Text>
          <Text style={[st.maly, { marginTop: 4 }]}>Umowa do sezonu {x.producent.do}/{String(x.producent.do + 1).slice(2)}{x.producent.minimum ? ` · zamówione koszulki w tym sezonie: ${liczba(st0.flagi[`zam-kosz-${s.sezon}`] ?? 0)} z ${liczba(x.producent.minimum)}` : ""}</Text>
        </Sekcja>
      ) : null}
      <Sekcja tytul="Z życia sklepu" ikona="📰">
        {st0.zdarzenia.slice(0, 8).map((z, i) => <Text key={i} style={[st.maly, { marginTop: i ? 6 : 0, color: K.tekst }]}>• {z.tekst}</Text>)}
      </Sekcja>
      {x.historia.length > 1 ? (
        <Sekcja tytul="Historia sezonów" ikona="📚">
          {x.historia.map((h, i) => <WierszDanych key={h.sezon} pierwszy={i === 0} etyk={`${h.sezon}/${String(h.sezon + 1).slice(2)}`} wart={`${zl(h.przychod)} · ${h.zysk >= 0 ? "zysk" : "strata"} ${zl(Math.abs(h.zysk))}`} kolor={h.zysk >= 0 ? K.zielony : K.czerwony} />)}
        </Sekcja>
      ) : null}
    </>
  );
}

function Towar({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [kat, setKat] = useState<KategoriaProduktu>("koszulki");
  const [wybrany, setWybrany] = useState<string | null>(null);
  const klub = s.kluby[s.mojKlub];
  const lista = listaProduktow(s, kat);
  const w = wybrany ? listaProduktow(s).find((p) => p.id === wybrany) : undefined;
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 10 }}>
        {KOLEJNOSC_KATEGORII.map((k) => <Chip key={k} tekst={`${NAZWY_KATEGORII[k].ikona} ${NAZWY_KATEGORII[k].nazwa}`} akt={k === kat} onPress={() => setKat(k)} />)}
      </ScrollView>
      <View style={[st.karta, { paddingHorizontal: 10 }]}>
        {lista.length === 0 ? <PustyStan maly ikona={NAZWY_KATEGORII[kat].ikona} tytul="Brak produktów w tej kategorii" podpowiedz={kat === "limitowane" ? "Edycje limitowane pojawiają się po awansie, mistrzostwie, pucharze, na jubileusz klubu, derby i 11 listopada." : "Na tym szczeblu nie ma na to rynku."} /> : null}
        {lista.map((p) => (
          <Pressable key={p.id} onPress={() => setWybrany(p.id)} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 6, marginTop: 6, borderRadius: 12, backgroundColor: pressed ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.035)", borderWidth: 1, borderColor: p.aktywny ? "rgba(30,230,143,0.35)" : K.linia, opacity: p.dostepny || p.stan > 0 ? 1 : 0.5 }]}>
            <View style={{ width: 58, alignItems: "center" }}><Miniatura s={s} klub={klub} sz={p.sz} szer={52} /></View>
            <View style={{ flex: 1, minWidth: 0, marginLeft: 8 }}>
              <Text style={{ color: K.tekst, fontSize: 14, fontWeight: "800" }} numberOfLines={2}>{p.nazwa}</Text>
              <Text style={{ color: K.szary, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                {p.dostepny || p.stan > 0 ? `${p.aktywny ? "w ofercie" : "poza ofertą"} · stan ${liczba(p.stan)}${p.wDrodze ? ` (+${liczba(p.wDrodze)})` : ""} · sprzedano ${liczba(p.szt)}` : p.powod}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", marginLeft: 6 }}>
              <Text style={{ color: p.przecena ? K.akcent : K.tekst, fontWeight: "900", fontSize: 14 }}>{zl(Math.round(p.cena * (1 - p.przecena)))}</Text>
              {p.przecena ? <Text style={{ color: K.szary, fontSize: 11, textDecorationLine: "line-through" }}>{zl(p.cena)}</Text> : null}
            </View>
          </Pressable>
        ))}
      </View>
      {w ? <KartaProduktu s={s} w={w} onZamknij={() => setWybrany(null)} odswiez={odswiez} /> : null}
    </>
  );
}

function Akcje({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const st0 = stanSklepuKibica(s);
  const klub = s.kluby[s.mojKlub];
  const i = Math.min(11, klub.poziom - 1);
  const akcja = (f: () => string | null | void, ok?: string) => { const b = f(); if (b) komunikat(b); else if (ok) komunikat(ok); odswiez(); };
  const [b1, b2] = klub.barwyWlasne ?? barwyKlubu(klub.nazwa);
  const aut = st0.dynamiczne["szal-autorski"]?.szalik;
  const [szal, setSzal] = useState({ kolor1: aut?.kolor1 ?? b1, kolor2: aut?.kolor2 ?? b2, wzor: aut?.wzor ?? "pasy", napis: aut?.napis ?? klub.nazwa.toUpperCase() });
  const [nowy, setNowy] = useState("");
  const [nowyKat, setNowyKat] = useState<KategoriaProduktu>("gadzety");
  const dzien = st0.dzien;
  const mask = statystykiSklepu(s).maskotka;
  const prop = useMemo(() => propozycjaMaskotki(s), [s.mojKlub]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Sekcja tytul="Akcje i kampanie" ikona="📣">
        {(Object.keys(KAMPANIE) as RodzajKampanii[]).filter((r) => r !== "konkursSzalika").map((r, n) => {
          const d = KAMPANIE[r];
          const trwa = st0.kampanie.some((c) => c.rodzaj === r && c.od <= dzien && c.do >= dzien);
          return (
            <View key={r} style={{ paddingVertical: 8, borderTopWidth: n ? 1 : 0, borderTopColor: K.linia }}>
              <View style={[st.wiersz, { justifyContent: "space-between", gap: 8 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[st.tekst, { fontWeight: "800" }]}>{d.nazwa}{trwa ? " — trwa" : ""}</Text>
                  <Text style={st.maly}>{d.opis} ({d.dni} {d.dni === 1 ? "dzień" : "dni"}{d.koszt[i] ? `, ${zl(d.koszt[i])}` : ""})</Text>
                </View>
                {!trwa ? <Przycisk maly tekst="Start" onPress={() => akcja(() => uruchomKampanie(s, r))} /> : null}
              </View>
            </View>
          );
        })}
      </Sekcja>
      <Sekcja tytul="Konkurs kibiców na szalik" ikona="🧣">
        {st0.konkurs?.zwyciezca ? <Text style={st.maly}>Ostatni konkurs wygrał(a) {st0.konkurs.zwyciezca.imie} {st0.konkurs.zwyciezca.nazwisko} ({st0.konkurs.zwyciezca.wiek} l.) — szalik jest w sprzedaży.</Text>
          : st0.konkurs ? <Text style={st.maly}>Konkurs trwa — kibice przysyłają projekty, rozstrzygnięcie za {Math.max(0, st0.konkurs.do - dzien)} dni.</Text>
            : <Text style={st.maly}>Kibice projektują szalik, najlepszy projekt (wybrany w głosowaniu) trafia do sprzedaży, a autor dostaje karnet i pierwszy egzemplarz.</Text>}
        {!st0.konkurs || st0.konkurs.zwyciezca ? <View style={{ marginTop: 8 }}><Przycisk tekst="Ogłoś konkurs" onPress={() => akcja(() => konkursNaSzalik(s), "Konkurs ogłoszony — rozstrzygnięcie za 3 tygodnie.")} /></View> : null}
      </Sekcja>
      <Sekcja tytul="Maskotka klubu" ikona="🧸">
        {mask ? <Text style={st.tekst}>Maskotka: <Text style={{ fontWeight: "900" }}>{mask}</Text> — wita dzieci w sektorze rodzinnym, pluszaki są w sklepie.</Text> : (
          <>
            <Text style={st.maly}>Propozycja działu marketingu: {prop.zwierze} {prop.imie}. Strój maskotki: {zl(kosztMaskotki(klub.poziom))}. Odblokowuje pluszaki i akcje dla dzieci.</Text>
            <View style={{ marginTop: 8 }}><Przycisk tekst={`Wprowadź maskotkę (${prop.zwierze} ${prop.imie})`} onPress={() => akcja(() => maskotka(s))} /></View>
          </>
        )}
      </Sekcja>
      <Sekcja tytul="Podróbki" ikona="🕵️">
        <Text style={st.maly}>{st0.podrobki.nasilenie > 0.05 ? `Na bazarze i w internecie krążą podróbki — sprzedaż koszulek i szalików niższa o ok. ${Math.round(st0.podrobki.nasilenie * 28)}%.` : "Na razie spokój — podróbek nie widać."}</Text>
        <Text style={[st.maly, { marginTop: 4 }]}>{st0.znakTowarowy != null ? "Herb jest zarejestrowanym znakiem towarowym." : `Herb nie jest zarejestrowany jako znak towarowy (koszt ${zl(kosztZnakuTowarowego(klub))}).`}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
          {st0.znakTowarowy == null ? <Przycisk maly tekst="Zarejestruj herb" onPress={() => akcja(() => zarejestrujZnak(s), "Herb zgłoszony w Urzędzie Patentowym.")} /> : null}
          {st0.podrobki.nasilenie > 0.05 ? <Przycisk maly tekst="Zgłoś podróbki" onPress={() => { komunikat(podrobkiZglos(s)); odswiez(); }} /> : null}
        </View>
      </Sekcja>
      <Sekcja tytul="Szalik autorski" ikona="✏️">
        <SzalikPodglad p={{ ...szal, wzor: szal.wzor as never, cena: 0 }} szer={300} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
          {["pasy", "bloki", "szachownica", "polszalik", "jodelka", "gladki"].map((wz) => <Chip key={wz} tekst={wz === "polszalik" ? "półszalik" : wz === "jodelka" ? "jodełka" : wz === "gladki" ? "gładki" : wz} akt={szal.wzor === wz} onPress={() => setSzal({ ...szal, wzor: wz })} />)}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {[b1, b2, "#ffffff", "#111111"].map((c, n) => <Pressable key={`${c}${n}`} onPress={() => setSzal({ ...szal, kolor1: c })} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c, marginRight: 6, borderWidth: szal.kolor1 === c ? 3 : 1, borderColor: szal.kolor1 === c ? M.akcent : K.liniaMocna }} />)}
          <Text style={[st.maly, { marginHorizontal: 6, alignSelf: "center" }]}>/</Text>
          {[b2, b1, "#ffffff", "#111111"].map((c, n) => <Pressable key={`b${c}${n}`} onPress={() => setSzal({ ...szal, kolor2: c })} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c, marginRight: 6, borderWidth: szal.kolor2 === c ? 3 : 1, borderColor: szal.kolor2 === c ? M.akcent : K.liniaMocna }} />)}
        </View>
        <TextInput value={szal.napis} onChangeText={(t) => setSzal({ ...szal, napis: t.slice(0, 28) })} style={[st.input, { marginTop: 8 }]} placeholder="Napis na szaliku" placeholderTextColor={K.szary} />
        <Text style={[st.maly, { marginTop: 4 }]}>Bez polityki, wulgaryzmów i obrażania rywali — taki towar nie przejdzie.</Text>
        <View style={{ marginTop: 8 }}><Przycisk tekst="Zatwierdź projekt" onPress={() => akcja(() => szalikAutorski(s, szal), "Projekt zatwierdzony — szalik trafi do oferty.")} /></View>
      </Sekcja>
      <Sekcja tytul="Nowy produkt" ikona="💡">
        <TextInput value={nowy} onChangeText={setNowy} style={st.input} placeholder="np. zakładka do książki, termofor, otwieracz…" placeholderTextColor={K.szary} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {(["gadzety", "dom", "odziez", "dzieci", "kolekcje"] as KategoriaProduktu[]).map((k) => <Chip key={k} tekst={NAZWY_KATEGORII[k].nazwa} akt={nowyKat === k} onPress={() => setNowyKat(k)} />)}
        </ScrollView>
        <Przycisk tekst="Dodaj do katalogu" onPress={() => akcja(() => { const b = nowyProdukt(s, nowy, nowyKat); if (!b) setNowy(""); return b; }, "Produkt dodany — zamów pierwszą partię w zakładce Towar.")} />
      </Sekcja>
    </>
  );
}

function Kanaly({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const st0 = stanSklepuKibica(s);
  const klub = s.kluby[s.mojKlub];
  const x = statystykiSklepu(s);
  const akcja = (f: () => string | null | void) => { const b = f(); if (b) komunikat(b); odswiez(); };
  const lv = klub.obiekty.sklep ?? 0;
  return (
    <>
      <Sekcja tytul="Kanały sprzedaży" ikona="🏪">
        <WierszDanych pierwszy etyk="Dzień meczu" wart={klub.poziom >= 5 ? "stolik przy wejściu" : lv ? "stoiska na stadionie" : "stoisko przy kasach"} />
        <WierszDanych etyk="Sklep przy stadionie" wart={lv ? `poziom ${lv}` : klub.poziom <= 2 ? "punkt w budynku klubu" : "brak (rozbuduj w obiektach)"} />
        <WierszDanych etyk="Muzeum klubu" wart={(klub.obiekty.muzeum ?? 0) ? "sklepik w muzeum" : "brak"} />
        <View style={{ marginTop: 8 }}>
          {st0.online ? <Przycisk drugi tekst="Zamknij sklep internetowy" onPress={() => akcja(() => zamknijOnline(s))} />
            : <Przycisk tekst={`Uruchom sklep internetowy (${zl(KOSZT_ONLINE_START[Math.min(11, klub.poziom - 1)])})`} onPress={() => akcja(() => uruchomOnline(s))} />}
        </View>
        {moznaPunkty(klub) ? <View style={{ marginTop: 6 }}><Przycisk drugi={st0.punkty} tekst={st0.punkty ? "Zakończ współpracę z punktami w mieście" : "Punkty partnerskie w mieście (prowizja 20%)"} onPress={() => akcja(() => ustawPunkty(s, !st0.punkty))} /></View> : null}
      </Sekcja>
      <Sekcja tytul="Rabaty i karta kibica" ikona="🎟">
        <Text style={st.maly}>Rabat w sklepie dla posiadaczy karnetów</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
          {[0, 0.05, 0.1, 0.15].map((r) => <Chip key={r} tekst={r ? `${r * 100}%` : "brak"} akt={Math.abs(st0.rabatKarnet - r) < 0.001} onPress={() => akcja(() => ustawRabatKarnet(s, r))} />)}
        </View>
        {moznaKarteKibica(klub) ? <View style={{ marginTop: 6 }}><Przycisk drugi={st0.kartaKibica} tekst={st0.kartaKibica ? "Wyłącz klubową kartę kibica" : "Wprowadź klubową kartę kibica (program lojalnościowy)"} onPress={() => akcja(() => ustawKarteKibica(s, !st0.kartaKibica))} /></View> : null}
      </Sekcja>
      <Sekcja tytul="Licencje" ikona="📜">
        {kosztLicencjiLigi(klub) ? (
          <>
            <Text style={st.maly}>{st0.licencjaLigi === s.sezon ? "Licencja na logo ligi wykupiona na ten sezon — repliki z oficjalną naszywką." : `Licencja na logo ligi na gadżetach i replikach: ${zl(kosztLicencjiLigi(klub))} za sezon.`}</Text>
            {st0.licencjaLigi !== s.sezon ? <View style={{ marginTop: 6 }}><Przycisk tekst="Wykup licencję" onPress={() => akcja(() => kupLicencjeLigi(s))} /></View> : null}
          </>
        ) : <Text style={st.maly}>Na tym szczeblu sprzedajesz wyłącznie gadżety z własnym herbem — licencje ligowe nie mają zastosowania.</Text>}
      </Sekcja>
      <Sekcja tytul="Koszty miesięczne" ikona="💸">
        <WierszDanych pierwszy etyk="Personel sklepu" wart={x.kosztyMies.personel ? zl(x.kosztyMies.personel) : "wolontariusze"} />
        <WierszDanych etyk="Platforma internetowa" wart={zl(x.kosztyMies.platforma)} />
        <WierszDanych etyk="Magazyn" wart={x.kosztyMies.magazyn ? zl(x.kosztyMies.magazyn) : "klubowy kontener"} />
        <WierszDanych etyk="Karta kibica" wart={zl(x.kosztyMies.karta)} />
        <WierszDanych etyk="Razem" wart={zl(x.kosztyMies.razem)} kolor={K.akcent} />
      </Sekcja>
    </>
  );
}

export function SklepKibica({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [zakl, setZakl] = useState<Zakl>("przeglad");
  const [, setT] = useState(0);
  const klub = s.kluby[s.mojKlub];
  if (!klub) return null;
  const st0 = stanSklepuKibica(s);
  const odsw = () => { odswiez(); setT((x) => x + 1); };
  return (
    <View style={{ paddingBottom: 30 }}>
      <View style={st.karta}>
        <Text style={st.naglowek}>🛍 Sklep kibica — {klub.nazwa}</Text>
        <Text style={st.maly}>{klub.poziom <= 2 ? "Oficjalny sklep klubu: stadion, internet i dzień meczu." : klub.poziom <= 4 ? "Sklepik klubowy, stoisko w dniu meczu i sprzedaż wysyłkowa." : "Stolik przy wejściu w dniu meczu, gadżety w biurze klubu."}</Text>
        <View style={[st.wiersz, { marginTop: 8, gap: 8 }]}>
          <Chip tekst={st0.auto ? "🤖 Zarządca sklepu: włączony" : "✋ Zarządzasz sam"} akt={st0.auto} onPress={() => { ustawAuto(s, !st0.auto); odsw(); }} />
        </View>
        <Text style={[st.maly, { fontSize: 11.5 }]}>{st0.auto ? "Zarządca dobiera asortyment, zamawia towar i przecenia nadwyżki — Ty możesz zmieniać ceny, produkty i akcje." : "Sam zamawiasz towar i pilnujesz zapasów — braki oznaczają rozczarowanych kibiców."}</Text>
      </View>
      <Zakladki opcje={[["przeglad", "Przegląd"], ["towar", "Towar"], ["akcje", "Akcje"], ["kanaly", "Kanały"], ["zasady", "Zasady"]]} wartosc={zakl} na={setZakl} />
      {zakl === "przeglad" ? <Przeglad s={s} /> : null}
      {zakl === "towar" ? <Towar s={s} odswiez={odsw} /> : null}
      {zakl === "akcje" ? <Akcje s={s} odswiez={odsw} /> : null}
      {zakl === "kanaly" ? <Kanaly s={s} odswiez={odsw} /> : null}
      {zakl === "zasady" ? (
        <Sekcja tytul="Zasady sprzedaży" ikona="⚖️">
          {zasadySklepu(klub).map((z, i) => (
            <View key={z.tytul} style={{ paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{z.tytul}</Text>
              <Text style={st.maly}>{z.tekst}</Text>
            </View>
          ))}
        </Sekcja>
      ) : null}
    </View>
  );
}
