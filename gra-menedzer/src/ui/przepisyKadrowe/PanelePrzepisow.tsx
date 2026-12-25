// Panele przepisów kadrowych (runda 9b): zgody na grę 14/15-latków w seniorach, przyjęcia do akademii (Akademia),
// oferty wypożyczeń z zagranicy i umowy wypożyczeń z gwarancją minut (Transfery). Teksty po polsku, bez źródeł.
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { K, st } from "../styl";
import { M } from "../motyw";
import { zl } from "../format";
import { imieINazwisko } from "../../engine/odmiana";
import { kandydaciZgody, opisZgody, wystapOZgode, zgoda } from "../../engine/przepisyKadrowe/zgodySeniorskie";
import { opisPrzyjecia, przyjeciaWToku } from "../../engine/przepisyKadrowe/przyjeciaAkademii";
import { licznikFIFA, odrzucOferteZagr, ofertyZagr, przyjmijOferteZagr, szukajWypozyczeniaZagr, umowaZawodnika, wykupZZagr } from "../../engine/przepisyKadrowe/wypozyczenia";
import { stanOkna } from "../../engine/rynekTransferowy/przepisy";
import { stanPKJesli } from "../../engine/przepisyKadrowe/stan";
import { czyUE } from "../../engine/mecz";
import { komunikat } from "../okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
const Przycisk = ({ t, kolor, onPress }: { t: string; kolor: string; onPress: () => void }) => (
  <Pressable style={[st.przyciskMaly, { borderColor: kolor, minHeight: 40, justifyContent: "center", maxWidth: "100%" /* Z8: zawijanie na 320 px */ }]} onPress={onPress} accessibilityRole="button">
    <Text style={[st.przyciskMalyTekst, { color: kolor }]}>{t}</Text>
  </Pressable>
);

/** Akademia: 14/15-latkowie — zgoda na grę w seniorach (rodzice → lekarz → [Komisja Techniczna] → związek). */
export function ZgodySeniorskiePanel({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const kand = kandydaciZgody(s);
  if (!kand.length) return null;
  return (
    <View style={[st.karta, { marginHorizontal: 0 }]}>
      <Text style={st.naglowek}>Najmłodsi w seniorach</Text>
      <Text style={[st.maly, { marginBottom: 6 }]}>Seniorzy — od 16 lat. 15-latek może zagrać po pisemnej zgodzie rodziców i pozytywnej opinii lekarza medycyny sportowej; 14-latek — tylko z meczem w reprezentacji Polski i opinią Komisji Technicznej. Opinia ważna pół roku, lekarz może ograniczyć minuty.</Text>
      {kand.map((z) => {
        const g = zgoda(s, z.id);
        const mozna = !g || g.etap === "odmowa" || g.etap === "wygasla";
        return (
          <View key={z.id} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6 }}>
            <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{imieINazwisko(z)} <Text style={st.maly}>· {z.wiek} l. · {z.poz} · OVR {Math.floor(z.umiej)}</Text></Text>
            <Text style={[st.maly, { color: g?.etap === "przyznana" ? K.zielony : g?.etap === "odmowa" ? K.czerwony : K.szary }]}>{opisZgody(s, z)}</Text>
            {mozna && (z.wiek === 15 || z.wiek === 14) && (
              <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap" }]}>
                <Przycisk t="Wniosek — badania NFZ (dłużej)" kolor={K.zielony} onPress={() => { const b = wystapOZgode(s, z.id, "nfz"); odswiez(); if (b) komunikat(b); }} />
                <Przycisk t="Wniosek — prywatnie (szybciej, płatnie)" kolor={M.akcent} onPress={() => { const b = wystapOZgode(s, z.id, "prywatnie"); odswiez(); if (b) komunikat(b); }} />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** Akademia: kandydaci w trakcie przyjęcia (zgoda rodziców, badania, karta). */
export function PrzyjeciaAkademiiPanel({ s }: { s: StanGry }) {
  const lista = przyjeciaWToku(s);
  if (!lista.length) return null;
  return (
    <View style={[st.karta, { marginHorizontal: 0 }]}>
      <Text style={st.naglowek}>Przyjęcia do akademii ({lista.length})</Text>
      <Text style={[st.maly, { marginBottom: 6 }]}>Junior zostaje zawodnikiem akademii po pisemnej zgodzie rodziców, badaniach w poradni medycyny sportowej i potwierdzeniu karty. Do tego czasu nie trenuje z drużyną i nie można go powołać.</Text>
      {lista.map(({ z, p }) => (
        <View key={z.id} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 5 }}>
          <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]}>{imieINazwisko(z)} <Text style={st.maly}>· {z.wiek} l. · {z.poz} · {p.kanal}</Text></Text>
          <Text style={st.maly}>{opisPrzyjecia(p)}{p.koszt ? ` · koszt ${zl(p.koszt)}` : ""}</Text>
        </View>
      ))}
    </View>
  );
}

/** Transfery: oferty z zagranicy + wypożyczenia z gwarancją minut + licznik limitu FIFA. */
export function WypozyczeniaPanel({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const oferty = ofertyZagr(s);
  const umowy = (stanPKJesli(s)?.umowy ?? []).filter((u) => !u.koniec && (u.pl === s.mojKlub || u.wl === s.mojKlub) && s.zawodnicy[u.z]);
  const l = licznikFIFA(s);
  // zapytanie o wypożyczenie z zagranicy: w oknie, III liga i wyżej (silnik: szukajWypozyczeniaZagr — ten sam generator ofert)
  const moznaSzukac = !s.karieraZawodnika && (s.kluby[s.mojKlub]?.poziom ?? 99) <= 4 && stanOkna(s).otwarte && !oferty.length;
  if (!oferty.length && !umowy.length && !l.doMnie && !l.odeMnie && !moznaSzukac) return null;
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>Wypożyczenia — umowy i limity</Text>
      <Text style={st.maly}>Limit (zawodnicy powyżej 21 lat, poza wychowankami): do Was {l.doMnie}/{l.limit}{l.zagr ? ` (w tym z zagranicy: ${l.zagr})` : ""}, od Was {l.odeMnie}/{l.limit}; z jednym klubem najwyżej 3 w każdą stronę. Wcześniejszy powrót — tylko w oknie.</Text>
      {moznaSzukac ? <View style={{ marginTop: 4 }}><Przycisk t="🌍 Szukaj wypożyczenia za granicą" kolor={M.akcent} onPress={() => { const b = szukajWypozyczeniaZagr(s); odswiez(); komunikat(b); }} /></View> : null}
      {oferty.map((o) => {
        const z = s.zawodnicy[o.z]; if (!z) return null;
        return (
          <View key={o.id} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6, marginTop: 4 }}>
            <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>🌍 {imieINazwisko(z)} <Text style={st.maly}>· {z.poz} · {z.wiek} l. · OVR {Math.floor(z.umiej)} · {z.kraj}{!czyUE(z) ? " (spoza UE)" : ""}</Text></Text>
            <Text style={st.maly}>{o.klub} ({o.kraj}): płacisz {o.proc}% pensji · opłata {o.oplata ? zl(o.oplata) : "brak"} · gwarancja {o.minMinut} min ligowych (kara {zl(o.karaMin)} za każde brakujące 90 min){o.wykup ? ` · opcja wykupu ${zl(o.wykup)}` : ""}</Text>
            <View style={[st.wiersz, { gap: 6, marginTop: 4 }]}>
              <Przycisk t="Przyjmij" kolor={K.zielony} onPress={() => { const b = przyjmijOferteZagr(s, o.id); odswiez(); if (b) komunikat(b); }} />
              <Przycisk t="Odrzuć" kolor={K.czerwony} onPress={() => { odrzucOferteZagr(s, o.id); odswiez(); }} />
            </View>
          </View>
        );
      })}
      {umowy.map((u) => {
        const z = s.zawodnicy[u.z]; const um = umowaZawodnika(s, u.z);
        const kto = u.zagr ? `${u.zagr.klub} (${u.zagr.kraj})` : s.kluby[u.wl === s.mojKlub ? u.pl : u.wl]?.nazwa ?? "—";
        return (
          <View key={`${u.z}${u.start}`} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 5, marginTop: 4 }}>
            <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]}>{u.wl === s.mojKlub ? "↗" : "↘"} {imieINazwisko(z)} <Text style={st.maly}>· {u.wl === s.mojKlub ? `w ${kto}` : `z ${kto}`}</Text></Text>
            <Text style={st.maly}>ok. {u.minuty} min{u.minMinut ? ` z gwarantowanych ${u.minMinut}` : ""} · raporty: {u.raporty}{u.odwolanieZima ? " · klauzula odwołania zimą" : ""}</Text>
            {um?.zagr && um.wykup ? <View style={{ marginTop: 4 }}><Przycisk t={`Wykup za ${zl(um.wykup)}`} kolor={M.akcent} onPress={() => { const b = wykupZZagr(s, u.z); odswiez(); if (b) komunikat(b); }} /></View> : null}
          </View>
        );
      })}
    </View>
  );
}
