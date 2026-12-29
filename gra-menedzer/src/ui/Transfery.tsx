import { przelaczWypozyczenie } from "../engine/rynekGracza";
import { mow } from "./three/glos"; // pkt 46: odsłuch raportu sztabu z testów
import { potencjalWidoczny, tekstPotencjalu } from "../engine/potencjalWidoczny"; // P62: potencjał jako przedział
import { WypozyczeniaPanel } from "./przepisyKadrowe/PanelePrzepisow"; // punkt 43 (ocalone)
import { zlMies, naMiesiac, zMiesiecznej, krokMies } from "../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { ProfilZawodnika } from "./ProfilZawodnika";
import { dopKlubu, narzKlubu, narzOsoby, imieINazwisko } from "../engine/odmiana";
import { przelaczObserwowanego, wypozyczZWykupem, zlozOferte, zlozPrzedluzenie } from "../engine/transfery";
import { NegocjacjePanel } from "./NegocjacjePanel";
import { GieldaPlotek } from "./GieldaPlotek";
import { PanelRynku } from "./rynekTransferowy/PanelRynku";
import { klauzuleOferty, kontrofertaRynku, odrzucOferteRynku, oferentOferty, przyjmijOferteRynku } from "../engine/generatorRynku";
import { TwarzZawodnika } from "./Twarz";
import { useState } from "react";
import { Alert, FlatList, Platform, Pressable, Text, View } from "react-native";
import { zl } from "./format";
import { POZYCJE } from "../engine/mecz";
import { bilansKolejki, cenaKupna, cenaWywolawcza, ffpStan, kup, latDoKonca, negocjujTransfer, oknoInfo, oknoOtwarte, oplataWypozyczenia, pensjaPoTransferze, rynek, rynekWypozyczen, statusOkna, sugerowanaCenaSprzedazy, wypozyczDoSiebie, wystawNaSprzedaz, zadaniePlacowe, zakonczWypozyczenieTeraz, zdejmijZeSprzedazy } from "../engine/sezon";
import { podpiszTestowanego, przedluzTesty, raportSztabuTestu, statusPrawny } from "../engine/poprawkiGracza/testy";
import { stanPoprawek } from "../engine/poprawkiGracza/stan";
import { ileTestowanych, limitTestow, mozeTesty, odeslijZTestow, raportTestu, rynekTestow, wezNaTesty, odrzucKandydata, odrzucWszystkichKandydatow } from "../engine/testy";
import { dataKontraktu, NAZWA_KONTRAKTU, wartosc } from "../engine/swiat";
import { KAT_POZ, SKROT_POZ, ETYKIETA_POZ } from "../data/pozycje";
import type { OfertaTransferu } from "../engine/sezon";
import type { Pozycja, PozycjaSzczegolowa, StanGry, Zawodnik } from "../engine/types";
import { K, KOLOR_POZ, st, web } from "./styl";
import { M } from "./motyw";
import { OcenaOVR, PlakietkaPoz, PustyStan } from "./komponenty";
import { Herb } from "./Herb";
import { Ikona, TekstZIkona } from "./Ikona";
import { dzwiekUI } from "./muzyka";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { PropozycjeZagr } from "./klubyUefa/PropozycjeZagr";
import { NaglowekZakladki, kwotaSkrot } from "./ds/ekrany";
import { ArkuszEkranu } from "./ds/arkusz";
import { KolumnyUkladu } from "./ds/uklad";
import { komunikat as oknoGry } from "./okna";
import { przepisyKadry } from "../engine/kadryLimity/przepisy";
import { DlaczegoPrzepisu } from "./DlaczegoPrzepisu";

const komunikat = (t: string) => oknoGry(t, "Transfer"); // okno w stylu gry (ui/okna)

type Zrodlo = "wolni" | "kluby" | "wypozyczenia" | "sprzedaz";
const ZRODLA: [Zrodlo, string][] = [["wolni", "Bez klubu"], ["kluby", "Z klubów"], ["wypozyczenia", "🔁 Wypożycz"], ["sprzedaz", "🏷 Sprzedaj"]];
const WIEK_OPCJE: [string, string, [number, number]][] = [
  ["dowolny", "Każdy wiek", [0, 99]], ["u19", "≤19", [0, 19]], ["u21", "≤21", [0, 21]],
  ["u23", "≤23", [0, 23]], ["u27", "≤27", [0, 27]], ["u30", "≤30", [0, 30]], ["30+", "31+", [31, 99]],
];
const CENA_OPCJE: [string, string, number | null][] = [
  ["dowolna", "Każda cena", null], ["darmo", "Za darmo", 0], ["100", "do 100 tys.", 100000],
  ["250", "do 250 tys.", 250000], ["500", "do 500 tys.", 500000], ["1000", "do 1 mln", 1000000], ["budzet", "W budżecie", -1],
];
const SORT_OPCJE: [string, string][] = [["ovr", "OVR"], ["pot", "Potencjał"], ["mlodzi", "Najmłodsi"], ["tanio", "Najtańsi"], ["talent", "Talent"], ["wysocy", "Najwyżsi"]];
/** Filtr wzrostu (skauting): „wieża” do pola karnego albo mały technik na skrzydło. */
const WZROST_OPCJE: [string, string, [number, number]][] = [
  ["dowolny", "Każdy wzrost", [0, 999]], ["n175", "≤175 cm", [0, 175]], ["176", "176–184", [176, 184]], ["185", "185+", [185, 999]], ["190", "190+", [190, 999]],
];

function FChip({ akt, label, onPress }: { akt: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, { paddingHorizontal: 12, marginRight: 6, marginBottom: 6 }, akt && st.chipAktywny]}>
      <Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "700", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function Transfery({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [profil, setProfil] = useState<string | null>(null); // pełny profil zawodnika z rynku (dane, kariera, oferta)
  const [zrodlo, setZrodlo] = useState<Zrodlo>("wolni");
  const [kat, setKat] = useState<Pozycja | "wszyscy">("wszyscy");
  const [pozS, setPozS] = useState<PozycjaSzczegolowa | null>(null);
  const [wiekKey, setWiekKey] = useState("dowolny");
  const [wzrostKey, setWzrostKey] = useState("dowolny");
  const [cenaKey, setCenaKey] = useState("dowolna");
  const [tylkoWygasa, setTylkoWygasa] = useState(false);
  const [sort, setSort] = useState("ovr");
  const [neg, setNeg] = useState<Zawodnik | null>(null);

  const klub = s.kluby[s.mojKlub];
  const limitKadry = przepisyKadry(s, klub.poziom).limit; // S6: limit kadry szczebla (Ekstraklasa: lista A 25 + lista B)
  const r = rynek(s);
  const wyp = zrodlo === "wypozyczenia";
  const sprzedaz = zrodlo === "sprzedaz";
  const [, , wiekZakres] = WIEK_OPCJE.find((o) => o[0] === wiekKey)!;
  const [, , wzrostZakres] = WZROST_OPCJE.find((o) => o[0] === wzrostKey)!;
  const cenaMax = CENA_OPCJE.find((o) => o[0] === cenaKey)![2];

  const cenaZa = (z: Zawodnik): number => {
    if (wyp) { const p = z.klubId ? s.kluby[z.klubId] : undefined; return p && p.poziom < klub.poziom ? 0 : oplataWypozyczenia(s, z); }
    return cenaKupna(s, z.id);
  };

  // Źródło listy.
  let baza: Zawodnik[];
  if (sprzedaz) baza = klub.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty);
  else if (wyp) baza = rynekWypozyczen(s);
  else baza = zrodlo === "wolni" ? r.wolni : r.zKlubow;

  // Filtry.
  let lista = baza.filter((z) => {
    if (kat !== "wszyscy" && z.poz !== kat) return false;
    if (pozS && z.pozS !== pozS) return false;
    if (z.wiek < wiekZakres[0] || z.wiek > wiekZakres[1]) return false;
    if (wzrostKey !== "dowolny" && ((z.wzrost ?? 0) < wzrostZakres[0] || (z.wzrost ?? 0) > wzrostZakres[1])) return false;
    if (!sprzedaz && cenaMax !== null) {
      const c = cenaZa(z);
      if (cenaMax === 0 && c !== 0) return false;
      if (cenaMax === -1 && c > klub.kasa) return false;
      if (cenaMax > 0 && c > cenaMax) return false;
    }
    if (tylkoWygasa && !sprzedaz && zrodlo === "kluby" && !(z.klubId && latDoKonca(s, z) <= 1)) return false;
    return true;
  });
  // Sortowanie.
  const klucz: Record<string, (z: Zawodnik) => number> = {
    ovr: (z) => -z.umiej, pot: (z) => -(potencjalWidoczny(s, z)?.srodek ?? 0), mlodzi: (z) => z.wiek,
    tanio: (z) => cenaZa(z), talent: (z) => -((potencjalWidoczny(s, z)?.srodek ?? z.umiej) - z.umiej), wysocy: (z) => -(z.wzrost ?? 0),
  };
  const LIMIT_LISTY = 120;
  const znalezionych = lista.length; // przed przycięciem — gracz widzi, że lista jest ucięta
  lista = [...lista].sort((a, b) => klucz[sort](a) - klucz[sort](b)).slice(0, LIMIT_LISTY);

  const koncza = klub.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => latDoKonca(s, z) <= 1).sort((a, b) => a.kontraktDo - b.kontraktDo);
  const wypozyczeni = Object.values(s.zawodnicy).filter((z) => z.macierzysty === s.mojKlub && z.klubId !== s.mojKlub);

  // Kupno zawsze przez negocjacje (oferta → odpowiedź klubu → kontrakt → badania → rejestracja); wypożyczenie od ręki.
  const kupuj = (z: Zawodnik) => { if (!wyp) { setNeg(z); return; } const blad = wypozyczDoSiebie(s, z.id); odswiez(); if (blad) komunikat(blad); };
  const wypZWykupem = (z: Zawodnik, obow: boolean) => {
    const kw = Math.round(cenaKupna(s, z.id) * (obow ? 0.9 : 1.1) / 1000) * 1000;
    const blad = wypozyczZWykupem(s, z.id, kw, obow); odswiez(); if (blad) komunikat(blad);
  };

  // Pozycje szczegółowe w wybranej kategorii.
  const pozSWKat = kat === "wszyscy" ? [] : (Object.keys(SKROT_POZ) as PozycjaSzczegolowa[]).filter((p) => KAT_POZ[p] === kat);

  const pusteKom =
    zrodlo === "sprzedaz" ? "Brak zawodników do wystawienia w tym filtrze."
    : zrodlo === "wolni" ? "Brak wolnych zawodników w tym filtrze. Poluzuj filtry albo zaczekaj — pojawią się po wygaśnięciu kontraktów."
    : zrodlo === "wypozyczenia" ? "Brak zawodników do wypożyczenia w tym filtrze."
    : "Brak zawodników z innych klubów w tym filtrze. Zmień pozycję, wiek lub cenę.";

  const okno = oknoInfo(s); const ffp = ffpStan(s); const bilKol = bilansKolejki(s).bilans;
  const Naglowek = (
    <View>
      {/* belka ekranu (ds/ekrany): budżet, kadra, bilans kolejki i FFP — liczby, które decydują o każdym ruchu na rynku */}
      <NaglowekZakladki ikona="🔄" nadtytul={okno.nazwa ? `Okno ${okno.nazwa} otwarte` : "Okno transferowe zamknięte"} tytul="Rynek transferowy"
        podtytul={`${okno.zawodowe ? "Liga zawodowa" : "Liga amatorska"} · ${okno.zakres}`}
        statystyki={[
          { e: "Budżet", v: kwotaSkrot(klub.kasa), kolor: klub.kasa < 0 ? K.czerwony : M.akcent },
          { e: "Kadra", v: `${klub.zawodnicy.length}/${limitKadry}`, kolor: klub.zawodnicy.length > limitKadry ? K.czerwony : K.tekst }, // S6: limit szczebla (kadryLimity), nie stałe 26
          { e: "Bilans/kol.", v: kwotaSkrot(bilKol), kolor: bilKol < 0 ? K.czerwony : K.zielony },
          { e: "FFP płace", v: `${Math.round(ffp.ratio * 100)}%`, kolor: ffp.przekroczony ? K.czerwony : ffp.ratio > 1 ? M.akcent : K.zielony },
        ]} />
      <KolumnyUkladu maks={2}>{/* P10: panele rynku na tablecie w dwóch kolumnach, filtry i lista na całej szerokości */}
      <PanelRynku s={s} odswiez={odswiez} />
      <NegocjacjePanel s={s} odswiez={odswiez} />
      <GieldaPlotek s={s} />
      <PropozycjeZagr s={s} odswiez={odswiez} />
      <WypozyczeniaPanel s={s} odswiez={odswiez} />{/* punkt 43: umowy wypożyczeń (gwarancja minut, raporty), oferty z zagranicy, limit */}
      {s.oferty.length > 0 && (
        <View style={st.karta}>
          <Text style={st.naglowek}>📨 Oferty za Twoich zawodników</Text>
          {s.oferty.map((o, i) => {
            const z = s.zawodnicy[o.zawodnikId];
            if (!z || (!o.zagr && !s.kluby[o.klubId])) return null; // oferta za zawodnika, który już odszedł / klub usunięty
            const kl = klauzuleOferty(o);
            return (
              <View key={i} style={[st.wiersz, { paddingVertical: 6, gap: 6 }]}>
                <HerbKlubuNazwa s={s} nazwa={o.zagr ?? s.kluby[o.klubId]?.nazwa} rozmiar={18} />
                <Text style={[st.maly, { flex: 1, color: K.tekst }]}>
                  {o.zagr ? `${o.zagr}` : `${oferentOferty(s, o)} (${s.ligi[s.kluby[o.klubId].poziom - 1]?.nazwa ?? ""})`}: {imieINazwisko(z)} ({Math.floor(z.umiej)}) — {o.typ === "wypozyczenie" ? `🔁 wypożyczenie, pokrywa ${o.procPensji ?? 50}% pensji` : `za ${zl(o.kwota)}`}{kl ? ` ${kl}` : ""}{o.licytacja ? " · 🔨 licytacja" : ""}{(z.wystawiony ?? 0) > 0 ? " · wystawiony" : ""}{o.waznaDo != null ? ` · ważna do ${o.waznaDo + 1}. kol.` : ""}
                </Text>
                <View style={{ gap: 4 }}>
                  <Pressable style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => { const b = przyjmijOferteRynku(s, i); dzwiekUI("kasa"); odswiez(); if (b) komunikat(b); }}>
                    <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>{o.typ === "wypozyczenie" ? "Wypożycz" : "Sprzedaj"}</Text>
                  </Pressable>
                  <Pressable style={st.przyciskMaly} onPress={() => { komunikat(kontrofertaRynku(s, i)); odswiez(); }}><Text style={st.przyciskMalyTekst}>Kontroferta</Text></Pressable>
                  <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => { komunikat(odrzucOferteRynku(s, i)); odswiez(); }}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Odrzuć</Text></Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
      {koncza.length > 0 && (
        <View style={st.karta}>
          <Text style={[st.naglowek, { color: M.akcent }]}>Kontrakty do przedłużenia</Text>
          {koncza.map((z) => (
            <View key={z.id} style={[st.wiersz, { paddingVertical: 6, gap: 10, borderBottomWidth: 1, borderBottomColor: K.linia }]}>
              <TwarzZawodnika s={s} z={z} rozmiar={40} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: K.tekst, fontWeight: "800", fontSize: 14 }} numberOfLines={1}>{imieINazwisko(z)}</Text>
                <Text style={[st.maly, { color: latDoKonca(s, z) <= 0 ? K.czerwony : K.szary }]} numberOfLines={2}>
                  <Text style={{ color: KOLOR_POZ[z.poz], fontWeight: "800" }}>{z.pozS ? SKROT_POZ[z.pozS as keyof typeof SKROT_POZ] : z.poz}</Text> · OVR {Math.floor(z.umiej)} · {z.wiek} l. · do {dataKontraktu(z.kontraktDo)}{latDoKonca(s, z) <= 0 ? " · ostatni sezon!" : ""}
                </Text>
              </View>
              <Pressable style={st.przyciskMaly} onPress={() => { const b = zlozPrzedluzenie(s, z.id); odswiez(); komunikat(b ?? `📞 Rozmowy o nowym kontrakcie z ${narzOsoby(z)}${z.agent ? ` (agent: ${z.agent})` : ""} — oczekiwania jutro (panel „Negocjacje w toku”).`); }}>
                <TekstZIkona tekst={(s.negocjacje ?? []).some((n) => n.zawodnikId === z.id && n.przedluzenie && n.etap !== "zakonczona" && n.etap !== "zerwana") ? "⏳ Rozmowy" : "Negocjuj"} styl={st.przyciskMalyTekst} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {wypozyczeni.length > 0 && (
        <View style={st.karta}>
          <Text style={[st.naglowek, { color: K.niebieski }]}>Twoi wypożyczeni (poza klubem)</Text>
          {wypozyczeni.map((z) => (
            <View key={z.id} style={[st.wiersz, { paddingVertical: 5 }]}>
              <Text style={[st.maly, { flex: 1, color: K.tekst }]}>
                {imieINazwisko(z)} ({Math.floor(z.umiej)}) → {z.klubId ? s.kluby[z.klubId].nazwa : "?"}{z.doplataMacierzystego ? ` · dopłacasz ${zlMies(s, z.doplataMacierzystego)}` : ""}
              </Text>
              <Pressable style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => { const b = zakonczWypozyczenieTeraz(s, z.id); odswiez(); if (b) komunikat(b); }}>
                <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>↩ Odwołaj</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {mozeTesty(s) && (() => {
        const testowani = (klub.testowani ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
        const kandydaci = rynekTestow(s);
        const pelno = ileTestowanych(s) >= limitTestow(s);
        return (
          <View style={st.karta}>
            <Text style={[st.naglowek, { color: M.akcent }]}>🧪 Testy zawodników ({ileTestowanych(s)}/{limitTestow(s)})</Text>
            <Text style={st.maly}>Zawodnicy na okresie próbnym (wolni albo za zgodą swojego klubu) — ocena sztabu wyostrza się z treningami i sparingami, potem decyzja.</Text>
            {testowani.map((z) => (
              <View key={z.id} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }}>
                <Text style={[st.tekst, { fontSize: 14 }]} numberOfLines={1}>{z.poz} {imieINazwisko(z)} · {z.wiek} l.</Text>
                <Text style={st.maly}>{raportTestu(z)}{z.test?.zKlubu ? ` · z ${s.kluby[z.test.zKlubu]?.nazwa ?? "klubu"} (za zgodą)` : ""} · do {z.test?.do}. kolejki</Text>
                {(() => { const sp = statusPrawny(s, z); return <Text style={[st.maly, { fontSize: 11.5, marginTop: 2 }]}>{sp.etykieta} — {sp.punkty.join(" ")}</Text>; })()}
                {raportSztabuTestu(s, z).map((r) => <Text key={r.rola} style={[st.maly, { fontSize: 11.5, color: r.rola.includes("Werdykt") ? M.akcent : K.szary }]}>{r.rola}: {r.ocena}</Text>)}
                {raportSztabuTestu(s, z).length ? ( // pkt 46: raport z testów nie jest już niemy — każda rola sztabu mówi swoim głosem
                  <Pressable accessibilityRole="button" accessibilityLabel="Odsłuchaj raport sztabu z testów" style={{ alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingRight: 12 }}
                    onPress={() => raportSztabuTestu(s, z).forEach((r, i) => mow(`${r.rola}: ${r.ocena}`, "sztab", { przerwij: i === 0, kto: `${s.mojKlub}|sztab|${r.rola}` }))}>
                    <Text style={[st.maly, { color: K.niebieski, fontWeight: "800" }]}>🔊 Odsłuchaj raport</Text>
                  </Pressable>) : null}
                <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap" }]}>
                  {!z.test?.przedluzony && <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={() => { const b = przedluzTesty(s, z.id); odswiez(); if (b) komunikat(b); }}><TekstZIkona tekst="⏱ Przedłuż testy" styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} /></Pressable>}
                  <Pressable style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => { const b = podpiszTestowanego(s, z.id); dzwiekUI("kartka"); odswiez(); komunikat(b ?? (z.test?.zKlubu ? "Oferta wysłana do klubu — Negocjacje w toku." : "Rozmowy rozpoczęte — Negocjacje w toku.")); }}>
                    <TekstZIkona tekst={(s.negocjacje ?? []).some((n) => n.zawodnikId === z.id && n.etap !== "zakonczona" && n.etap !== "zerwana") ? "⏳ W negocjacjach" : "🤝 Negocjuj kontrakt"} styl={[st.przyciskMalyTekst, { color: K.zielony }]} kolorIkony={K.zielony} />
                  </Pressable>
                  <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => { odeslijZTestow(s, z.id); odswiez(); }}>
                    <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Odeślij</Text>
                  </Pressable>
                </View>
              </View>
            ))}
            {stanPoprawek(s).prosbyTesty.map((p) => { const z = s.zawodnicy[p.zId]; return z ? <Text key={p.zId} style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>📨 Czeka na zgodę {s.kluby[p.klubId]?.nazwa}: {imieINazwisko(z)} ({z.pozS ?? z.poz}, {z.wiek} l.)</Text> : null; })}
            <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>Zawodnika z innego klubu (wypatrzonego w sparingu albo przez skauta) zaprosisz na testy z raportu skauta — klub musi się zgodzić.</Text>
            {!pelno && (
              <>
                <Text style={[st.maly, { marginTop: 8, color: K.szary }]}>Dostępni na testy (szac. OVR):</Text>
                {!kandydaci.length && <Text style={st.maly}>Brak kandydatów — lista zawodników bez klubu odświeży się w najbliższych dniach (albo poślij skauta po wolnych zawodników).</Text>}
                {kandydaci.slice(0, 8).map((z) => (
                  <View key={z.id} style={[st.wiersz, { paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
                    <Text style={[st.maly, { flex: 1, color: K.tekst }]} numberOfLines={2}>{z.poz} {imieINazwisko(z)} · {z.wiek} l. · ~{z.test?.min ?? "?"}–{z.test?.max ?? "?"}{(z as { poKontuzji?: string }).poKontuzji ? ` · 🩹 po kontuzji (${(z as { poKontuzji?: string }).poKontuzji}) — wraca do gry, był w wyższej lidze` : ""}</Text>
                    <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={() => { const b = wezNaTesty(s, z.id); odswiez(); if (b) komunikat(b); }}>
                      <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>Na testy ›</Text>
                    </Pressable>
                    <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony, marginLeft: 6, paddingHorizontal: 10 }]} onPress={() => { odrzucKandydata(s, z.id); odswiez(); }}>
                      <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✕</Text>
                    </Pressable>
                  </View>
                ))}
                {kandydaci.length > 0 && (
                  <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony, marginTop: 8, alignSelf: "flex-start" }]} onPress={() => { odrzucWszystkichKandydatow(s, kandydaci.slice(0, 8).map((z) => z.id)); odswiez(); }}>
                    <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✕ Odrzuć wszystkich (nowi kandydaci pojawią się w kolejnych dniach)</Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        );
      })()}

      {/* Okno + budżet + FFP */}
      <View style={[st.karta, { paddingBottom: 6 }]}>
        <Text style={[st.maly, { color: oknoOtwarte(s) ? K.zielony : K.czerwony, fontWeight: "700", marginBottom: 2 }]}>{statusOkna(s)}</Text>
        <Text style={[st.maly, { color: K.szary, marginBottom: 4 }]}>
          {oknoInfo(s).zawodowe
            ? "PZPN — liga zawodowa: letnie 1 VII–8 IX, zimowe 1 II–koniec lutego."
            : "PZPN — liga amatorska: letnie 1 VII–30 IX, zimowe 1 II–pocz. kwietnia."}
        </Text>
        {!oknoOtwarte(s) && (
          <Text style={[st.maly, { color: K.zielony, marginBottom: 4 }]}>
            ✅ Wolnych zawodników („Bez klubu”) podpiszesz też poza oknem — kupno z klubu i wypożyczenia dopiero w oknie.
          </Text>
        )}
        <Text style={st.maly}>Budżet: <Text style={{ color: K.tekst, fontWeight: "700" }}>{zl(klub.kasa)}</Text> · kadra {klub.zawodnicy.length}/26 · bilans/kol. {zl(bilansKolejki(s).bilans)}</Text>
        {(() => { const f = ffpStan(s); return (
          <Text style={[st.maly, { color: f.przekroczony ? K.czerwony : f.ratio > 1 ? M.akcent : K.zielony }]}>
            ⚖️ FFP: płace {Math.round(f.ratio * 100)}% przychodów{f.przekroczony ? " — przekroczone! blokada zakupów" : f.ratio > 1 ? " — uważaj" : " — OK"}
          </Text>
        ); })()}
      </View>
      </KolumnyUkladu>

      {/* FILTRY */}
      <View style={[st.karta, { paddingVertical: 10 }]}>
        <Text style={[st.maly, { color: K.szary, marginBottom: 4, fontWeight: "700" }]}>RYNEK</Text>
        <View style={[st.wiersz, { flexWrap: "wrap" }]}>
          {ZRODLA.map(([id, n]) => <FChip key={id} akt={zrodlo === id} label={n} onPress={() => setZrodlo(id)} />)}
        </View>

        <Text style={[st.maly, { color: K.szary, marginTop: 4, marginBottom: 4, fontWeight: "700" }]}>POZYCJA</Text>
        <View style={[st.wiersz, { flexWrap: "wrap" }]}>
          <FChip akt={kat === "wszyscy"} label="Wszyscy" onPress={() => { setKat("wszyscy"); setPozS(null); }} />
          {(POZYCJE as Pozycja[]).map((p) => <FChip key={p} akt={kat === p} label={p} onPress={() => { setKat(p); setPozS(null); }} />)}
        </View>
        {pozSWKat.length > 0 && (
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            <FChip akt={pozS === null} label={`Wszystkie ${kat}`} onPress={() => setPozS(null)} />
            {pozSWKat.map((p) => <FChip key={p} akt={pozS === p} label={ETYKIETA_POZ[p]} onPress={() => setPozS(p)} />)}
          </View>
        )}

        <Text style={[st.maly, { color: K.szary, marginTop: 4, marginBottom: 4, fontWeight: "700" }]}>WIEK</Text>
        <View style={[st.wiersz, { flexWrap: "wrap" }]}>
          {WIEK_OPCJE.map(([id, n]) => <FChip key={id} akt={wiekKey === id} label={n} onPress={() => setWiekKey(id)} />)}
        </View>

        <View style={[st.wiersz, { gap: 6, marginTop: 4, marginBottom: 4 }]}><Ikona nazwa="wzrost" rozmiar={14} kolor={K.szary} /><Text style={[st.maly, { color: K.szary, marginTop: 0, fontWeight: "700" }]}>WZROST</Text></View>
        <View style={[st.wiersz, { flexWrap: "wrap" }]}>
          {WZROST_OPCJE.map(([id, n]) => <FChip key={id} akt={wzrostKey === id} label={n} onPress={() => setWzrostKey(id)} />)}
        </View>

        {!sprzedaz && (
          <>
            <Text style={[st.maly, { color: K.szary, marginTop: 4, marginBottom: 4, fontWeight: "700" }]}>CENA</Text>
            <View style={[st.wiersz, { flexWrap: "wrap" }]}>
              {CENA_OPCJE.map(([id, n]) => <FChip key={id} akt={cenaKey === id} label={n} onPress={() => setCenaKey(id)} />)}
            </View>
          </>
        )}

        <Text style={[st.maly, { color: K.szary, marginTop: 4, marginBottom: 4, fontWeight: "700" }]}>SORTUJ</Text>
        <View style={[st.wiersz, { flexWrap: "wrap" }]}>
          {SORT_OPCJE.map(([id, n]) => <FChip key={id} akt={sort === id} label={n} onPress={() => setSort(id)} />)}
        </View>

        {zrodlo === "kluby" && (
          <Pressable onPress={() => setTylkoWygasa((v) => !v)} hitSlop={6} style={[st.wiersz, { alignItems: "center", marginTop: 2, minHeight: 44 }]}>
            <View style={{ width: 24, height: 24, borderRadius: 4, borderWidth: 2, borderColor: tylkoWygasa ? M.akcent : K.linia, backgroundColor: tylkoWygasa ? M.akcent : "transparent", marginRight: 8, alignItems: "center", justifyContent: "center" }}>
              {tylkoWygasa && <Text style={{ color: K.naZlocie, fontWeight: "900", fontSize: 12 }}>✓</Text>}
            </View>
            <Text style={st.maly}>Tylko z wygasającym kontraktem (tani/okazje)</Text>
          </Pressable>
        )}
        <Text style={[st.maly, { color: K.szary, marginTop: 6 }]}>
          {sprzedaz ? `Twoja kadra: ${lista.length} — ustaw kwotę i „Wystaw”.` : znalezionych > lista.length ? `Znaleziono: ${znalezionych} (pokazano ${lista.length} — zawęź filtry)` : `Znaleziono: ${znalezionych}`}
        </Text>
      </View>
    </View>
  );

  return (<>
    <View style={st.ekran}>
      <FlatList
        style={{ flex: 1 }}
        data={lista}
        keyExtractor={(z) => z.id}
        ListHeaderComponent={Naglowek}
        ListEmptyComponent={<View style={[st.karta, { marginTop: 6 }]}><PustyStan ikona="🔍" tytul="Nikt nie pasuje do filtrów" podpowiedz={pusteKom} /></View>}
        contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: 2 }}
        renderItem={({ item: z }) =>
          sprzedaz
            ? <WierszSprzedazy s={s} z={z} odswiez={odswiez} />
            : <WierszRynku s={s} z={z} bilans0={bilKol} wyp={wyp} cena={cenaZa(z)} onKup={() => kupuj(z)} onNeg={() => setNeg(z)} onWykup={(o) => wypZWykupem(z, o)} onProfil={() => setProfil(z.id)} />
        }
      />
      <NegocjacjeModal s={s} z={neg} onClose={() => setNeg(null)} odswiez={odswiez} />
    </View>
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={odswiez} />
  </>);
}

function WierszRynku({ s, z, wyp, cena, onKup, onNeg, onWykup, onProfil, bilans0 }: { s: StanGry; z: Zawodnik; /** Z18: bilans kolejki bez nowej pensji — liczony raz na listę */ bilans0?: number; wyp: boolean; cena: number; onKup: () => void; onNeg: () => void; onWykup: (obowiazek: boolean) => void; onProfil?: () => void }) {
  const klub = s.kluby[s.mojKlub];
  const parent = z.klubId ? s.kluby[z.klubId] : undefined;
  const pensja = pensjaPoTransferze(s, z.id);
  // Z18 (2.1.26): bilansKolejki przegląda wszystkich zawodników świata (dopłaty) — ~0,9 ms na wiersz (×6 na słabym telefonie) przy
  // każdym nowym wierszu listy; bilans jest liniowy w dodatkowej pensji, więc liczony raz na listę (ten sam wynik)
  const poBilans = bilans0 != null ? bilans0 - (wyp ? z.pensja : pensja) : bilansKolejki(s, wyp ? z.pensja : pensja).bilans;
  const doplaci = wyp && parent && parent.poziom < klub.poziom;
  return (
    <View style={[st.karta, { marginTop: 6, paddingVertical: 10 }]}>
      {/* dane zawodnika — cały blok otwiera profil; akcje pod spodem na całą szerokość */}
      <Pressable onPress={onProfil} disabled={!onProfil} style={st.wiersz}>
        <View style={{ marginRight: 10 }}><TwarzZawodnika s={s} z={z} rozmiar={44} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: K.tekst, fontSize: 15, fontWeight: "800" }} numberOfLines={2}>{imieINazwisko(z)}{onProfil ? <Text style={[st.maly, { color: K.niebieski }]}>  ⓘ</Text> : null}</Text>
          <View style={[st.wiersz, { gap: 6, marginTop: 3 }]}>
            <PlakietkaPoz poz={z.poz} etykieta={z.pozS ? SKROT_POZ[z.pozS] : z.poz} maly />
            {parent ? <Herb klub={parent} rozmiar={14} /> : null}
            <Text style={[st.maly, { flex: 1, fontSize: 12.5 }]} numberOfLines={2}>{z.wiek} l.{z.wzrost ? ` · ${z.wzrost} cm` : ""}{z.waga ? `/${Math.round(z.waga)} kg` : ""} · {parent ? parent.nazwa : "wolny zawodnik"}</Text>
          </View>
          <Text style={[st.maly, { marginTop: 3 }]} numberOfLines={1}>
            <Text style={{ color: cena ? M.akcent : K.zielony, fontWeight: "800" }}>{wyp ? `wypożyczenie ${cena ? zl(cena) : "za darmo"}` : (cena ? zl(cena) : "za darmo")}</Text> · pensja {zlMies(s, z.pensja, z.klubId ? s.kluby[z.klubId]?.poziom : undefined)}
          </Text>
          <Text style={[st.maly, { fontSize: 11.5 }]}>
            {wyp
              ? `na sezon, wraca po rozgrywkach${doplaci ? ` · ${parent!.nazwa} dopłaci do pensji` : ""}`
              : (z.klubId ? `${NAZWA_KONTRAKTU[z.kontraktTyp]} · do ${dataKontraktu(z.kontraktDo)}${latDoKonca(s, z) === 1 ? " — ostatni sezon (tanio!)" : ""}` : "Bosman, bez kwoty odstępnego")}
          </Text>
          {poBilans < 0 && <Text style={[st.maly, { color: K.czerwony }]}>Po {wyp ? "wypożyczeniu" : "transferze"} bilans kolejki: {zl(poBilans)}</Text>}
        </View>
        <View style={{ marginLeft: 8 }}>
          <OcenaOVR v={z.umiej} rozmiar={40} podpis={`pot. ${tekstPotencjalu(s, z)}`} />
        </View>
      </Pressable>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
        {wyp ? (
          <>
            <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 40, marginBottom: 0, alignItems: "center", justifyContent: "center" }]} onPress={() => { dzwiekUI("kartka"); onKup(); }}>
              <Text style={st.przyciskMalyTekst}>Wypożycz</Text>
            </Pressable>
            {z.kontraktTyp !== "amator" && (
              <>
                <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 40, marginBottom: 0, alignItems: "center", justifyContent: "center", borderColor: M.akcent }]} onPress={() => onWykup(false)}>
                  <Text style={[st.przyciskMalyTekst, { color: M.akcent, fontSize: 12.5 }]}>+ opcja wykupu</Text>
                </Pressable>
                <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 40, marginBottom: 0, alignItems: "center", justifyContent: "center", borderColor: K.szary }]} onPress={() => onWykup(true)}>
                  <Text style={[st.przyciskMalyTekst, { fontSize: 12.5 }]}>+ obowiązek wykupu</Text>
                </Pressable>
              </>
            )}
          </>
        ) : (
          // kupno i podpisanie wolnego zawsze przez negocjacje — jeden przycisk zamiast dwóch robiących to samo
          <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 44, marginBottom: 0, alignItems: "center", justifyContent: "center", borderColor: M.akcent }]} onPress={() => { dzwiekUI("kartka"); onNeg(); }}>
            <TekstZIkona tekst={`🤝 ${cena ? "Negocjuj transfer" : "Negocjuj kontrakt"}`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function WierszSprzedazy({ s, z, odswiez }: { s: StanGry; z: Zawodnik; odswiez: () => void }) {
  const sugest = sugerowanaCenaSprzedazy(s, z.id);
  const [kwota, setKwota] = useState(z.wystawiony ?? sugest);
  const krok = sugest >= 100000 ? Math.max(10000, Math.round(sugest * 0.1 / 10000) * 10000) : Math.max(100, Math.round(sugest * 0.1 / 100) * 100);
  const amator = z.kontraktTyp === "amator";
  const wystaw = () => { const b = wystawNaSprzedaz(s, z.id, kwota); odswiez(); if (b) komunikat(b); };
  const zdejmij = () => { zdejmijZeSprzedazy(s, z.id); odswiez(); };
  return (
    <View style={[st.karta, { marginTop: 6, paddingVertical: 10 }]}>
      <View style={st.wiersz}>
        <View style={{ marginRight: 10 }}><TwarzZawodnika s={s} z={z} rozmiar={44} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: K.tekst, fontSize: 15, fontWeight: "800" }} numberOfLines={1}>{imieINazwisko(z)}</Text>
          <View style={[st.wiersz, { gap: 6, marginTop: 3 }]}>
            <PlakietkaPoz poz={z.poz} etykieta={z.pozS ? SKROT_POZ[z.pozS] : z.poz} maly />
            <Text style={[st.maly, { flex: 1, fontSize: 12.5 }]} numberOfLines={1}>{z.wiek} l. · wartość ~{zl(wartosc(z))}</Text>
          </View>
          <Text style={[st.maly, { marginTop: 2 }]} numberOfLines={1}>{NAZWA_KONTRAKTU[z.kontraktTyp]} · do {dataKontraktu(z.kontraktDo)}</Text>
          {(z.wystawiony ?? 0) > 0 && <Text style={[st.maly, { color: M.akcent, fontWeight: "700" }]}>🏷 Na sprzedaż: {zl(z.wystawiony!)}</Text>}
        </View>
        <View style={{ marginLeft: 8 }}>
          <OcenaOVR v={z.umiej} rozmiar={40} podpis={`pot. ${tekstPotencjalu(s, z)}`} />
        </View>
      </View>
      {amator && <Text style={[st.maly, { marginTop: 6, color: K.szary }]}>Umowa amatorska — zamiast kwoty transferowej klub dostaje symboliczną opłatę / ekwiwalent za wyszkolenie (uchwała PZPN) za zgodę na zmianę barw.</Text>}
      {(
        <View style={{ marginTop: 8, gap: 8 }}>
          <View style={[st.wiersz, { gap: 8, alignItems: "center", justifyContent: "center" }]}>
            <Pressable style={[st.przyciskMaly, st.przyciskIkona, { marginBottom: 0 }]} onPress={() => setKwota((k) => Math.max(amator ? 50 : 1000, k - krok))}><Text style={[st.przyciskMalyTekst, { fontSize: 18 }]}>−</Text></Pressable>
            <Text style={[st.tekst, { fontWeight: "800", minWidth: 96, textAlign: "center" }]}>{zl(kwota)}</Text>
            <Pressable style={[st.przyciskMaly, st.przyciskIkona, { marginBottom: 0 }]} onPress={() => setKwota((k) => k + krok)}><Text style={[st.przyciskMalyTekst, { fontSize: 18 }]}>+</Text></Pressable>
          </View>
          <View style={[st.wiersz, { gap: 6, flexWrap: "wrap" }]}>
            <Pressable style={[st.przyciskMaly, { borderColor: K.zielony, flex: 1, alignItems: "center" }]} onPress={wystaw}>
              <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>{(z.wystawiony ?? 0) > 0 ? "Zmień" : "🏷 Wystaw"}</Text>
            </Pressable>
            <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski, flex: 1, alignItems: "center" }]} onPress={() => { const b = przelaczWypozyczenie(s, z.id); odswiez(); if (b) komunikat(b); }}>
              <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>{z.wystawionyWyp ? "🔁 Zdejmij z wyp." : "🔁 Na wypożyczenie"}</Text>
            </Pressable>
            {(z.wystawiony ?? 0) > 0 && (
              <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony, flex: 1, alignItems: "center" }]} onPress={zdejmij}>
                <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Zdejmij</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

export function NegocjacjeModal({ s, z, onClose, odswiez }: { s: StanGry; z: Zawodnik | null; onClose: () => void; odswiez: () => void }) {
  return (
    <ArkuszEkranu widoczny={!!z} onZamknij={onClose} kolumny={false} ikona="🤝" nadtytul="Negocjacje" tytul={z ? imieINazwisko(z) : ""}>
      {z ? <NegocjacjeTresc key={z.id} s={s} z={z} onClose={onClose} odswiez={odswiez} /> : null}
    </ArkuszEkranu>
  );
}

function Chip({ akt, label, onPress }: { akt: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, akt && st.chipAktywny]}>
      <Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600", fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

function NegocjacjeTresc({ s, z, onClose, odswiez }: { s: StanGry; z: Zawodnik; onClose: () => void; odswiez: () => void }) {
  const klub = s.kluby[s.mojKlub];
  const wolny = !z.klubId;
  const asking = cenaWywolawcza(s, z.id);
  const zada = zadaniePlacowe(s, z, klub.poziom);
  const w = wartosc(z);
  // krok ~10% ceny, zaokrąglony do 100 zł — w niższych ligach (kwoty rzędu kilku tys.) jedno „−” nie zeruje oferty
  const stepK = Math.max(100, Math.round(((asking || w) * 0.1) / 100) * 100);
  const klauzOpcje = [0, Math.round((w * 2) / 10000) * 10000, Math.round((w * 4) / 10000) * 10000];

  const [kwota, setKwota] = useState(asking);
  const [raty, setRaty] = useState(1);
  const [odsprzedaz, setOdsprzedaz] = useState(0);
  const [pensja, setPensja] = useState(zada);
  const [lata, setLata] = useState(z.wiek >= 31 ? 2 : 3);
  const [klauzula, setKlauzula] = useState(0);
  const [blad, setBlad] = useState<string | null>(null);
  const [wstepna, setWstepna] = useState(false);
  const moznaWstepna = !wolny && latDoKonca(s, z) === 0;

  const zloz = () => {
    const o: OfertaTransferu = { kwota: wolny ? 0 : kwota, ratySezony: raty, odsprzedazProc: odsprzedaz || undefined, pensja, lata, klauzula: klauzula || undefined };
    const b = zlozOferte(s, z.id, o, { wstepna });
    if (b) { setBlad(b); return; }
    odswiez();
    komunikat(wolny || z.kontraktTyp === "amator" || wstepna ? `📞 Rozpoczęto rozmowy z ${narzOsoby(z)}. Oczekiwania poznasz jutro (Transfery → Negocjacje).` : `📨 Oferta wysłana do ${dopKlubu(s.kluby[z.klubId!].nazwa)}. Odpowiedź w ciągu 1–3 dni.`);
    onClose();
  };

  const Stepper = ({ etyk, wart, set, step, min = 0 }: { etyk: string; wart: number; set: (n: number) => void; step: number; min?: number }) => (
    <View style={[st.wiersz, { justifyContent: "space-between", alignItems: "center", paddingVertical: 4 }]}>
      <Text style={st.maly}>{etyk}</Text>
      <View style={[st.wiersz, { gap: 8, alignItems: "center" }]}>
        <Pressable style={[st.przyciskMaly, st.przyciskIkona, { marginBottom: 0 }]} onPress={() => set(Math.max(min, wart - step))}><Text style={[st.przyciskMalyTekst, { fontSize: 18 }]}>−</Text></Pressable>
        <Text style={[st.tekst, { fontWeight: "700", minWidth: 90, textAlign: "center" }]}>{zl(wart)}</Text>
        <Pressable style={[st.przyciskMaly, st.przyciskIkona, { marginBottom: 0 }]} onPress={() => set(wart + step)}><Text style={[st.przyciskMalyTekst, { fontSize: 18 }]}>+</Text></Pressable>
      </View>
    </View>
  );

  return (
    <>
          <View style={[st.wiersz, { gap: 12, marginTop: 6, marginBottom: 10 }]}>
            <TwarzZawodnika s={s} z={z} rozmiar={56} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.tytul, { fontSize: 19 }]} numberOfLines={1}>{imieINazwisko(z)}</Text>
              <View style={[st.wiersz, { gap: 6, marginTop: 4 }]}>
                <PlakietkaPoz poz={z.poz} etykieta={z.pozS ? SKROT_POZ[z.pozS] : z.poz} maly />
                <Text style={[st.maly, { flex: 1 }]} numberOfLines={2}>{z.wiek} l. · {wolny ? "wolny zawodnik" : `${s.kluby[z.klubId!].nazwa} (do ${dataKontraktu(z.kontraktDo)})`}</Text>
              </View>
            </View>
            <OcenaOVR v={z.umiej} rozmiar={44} podpis={`pot. ${tekstPotencjalu(s, z)}`} />
          </View>
          <Text style={[st.maly, { color: K.tekst }]}>Budżet: <Text style={{ fontWeight: "700" }}>{zl(klub.kasa)}</Text>{!wolny ? ` · cena wywoławcza klubu: ${zl(asking)}` : ""}</Text>

          {!wolny && (
            <View style={{ marginTop: 10 }}>
              <Text style={[st.naglowek, { fontSize: 14 }]}>Kwota i struktura</Text>
              <Stepper etyk="Oferta za zawodnika" wart={kwota} set={setKwota} step={stepK} min={Math.min(stepK, asking)} />
              <Text style={[st.maly, { marginTop: 4 }]}>Rozłożenie na raty:</Text>
              <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 2 }]}>
                {[1, 2, 3, 4].map((n) => <Chip key={n} akt={raty === n} label={n === 1 ? "całość" : `${n} sezony`} onPress={() => setRaty(n)} />)}
              </View>
              <Text style={[st.maly, { marginTop: 6 }]}>Klauzula odsprzedaży dla klubu (% z przyszłego transferu):</Text>
              <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 2 }]}>
                {[0, 10, 20, 30].map((n) => <Chip key={n} akt={odsprzedaz === n} label={n === 0 ? "brak" : `${n}%`} onPress={() => setOdsprzedaz(n)} />)}
              </View>
            </View>
          )}

          {moznaWstepna && (
            <Pressable onPress={() => setWstepna(!wstepna)} style={[st.karta, { marginHorizontal: 0, marginTop: 10, borderColor: wstepna ? M.akcent : K.linia, borderWidth: 1 }]}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{wstepna ? "☑" : "☐"} Umowa wstępna — wolny transfer latem</Text>
              <Text style={st.maly}>Kontrakt kończy mu się po sezonie: podpisz umowę wstępną teraz, przyjdzie za darmo po sezonie (bez kwoty dla klubu).</Text>
            </Pressable>
          )}
          <Pressable onPress={() => { przelaczObserwowanego(s, z.id); odswiez(); }} style={{ marginTop: 4, minHeight: 40, justifyContent: "center" }}>
            <Text style={[st.maly, { color: M.akcent }]}>{(s.obserwowani ?? []).includes(z.id) ? "⭐ Obserwowany (dotknij, by usunąć)" : "☆ Dodaj do obserwowanych"}</Text>
          </Pressable>
          <View style={{ marginTop: 12 }}>
            <Text style={[st.naglowek, { fontSize: 14 }]}>Warunki dla zawodnika</Text>
            <Stepper etyk={`Pensja zł/mies. (żąda ~${zlMies(s, zada)})`} wart={naMiesiac(s, pensja)} set={(x: number) => setPensja(zMiesiecznej(s, x))} step={krokMies(naMiesiac(s, zada))} />
            <Text style={[st.maly, { marginTop: 4 }]}>Długość kontraktu:</Text>
            <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 2 }]}>
              {[1, 2, 3, 4].map((n) => <Chip key={n} akt={lata === n} label={`${n} ${n === 1 ? "sezon" : "sezony"}`} onPress={() => setLata(n)} />)}
            </View>
            <Text style={[st.maly, { marginTop: 6 }]}>Klauzula wykupu w nowej umowie:</Text>
            <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 2 }]}>
              {klauzOpcje.map((n, i) => <Chip key={i} akt={klauzula === n} label={n === 0 ? "brak" : `${zl(n)}`} onPress={() => setKlauzula(n)} />)}
            </View>
          </View>

          {blad && (
            <View style={[st.karta, { marginTop: 12, borderColor: K.czerwony }]}>
              <Text style={[st.maly, { color: K.czerwony }]}>{blad}</Text>
              <DlaczegoPrzepisu key={blad} tekst={blad} />
            </View>
          )}

          <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 14 }]} onPress={zloz}>
            <Text style={st.przyciskTekst}>Złóż ofertę</Text>
          </Pressable>
          <Pressable style={[st.przyciskMaly, { alignItems: "center", marginTop: 8 }]} onPress={onClose}>
            <Text style={st.przyciskMalyTekst}>Anuluj</Text>
          </Pressable>
    </>
  );
}
