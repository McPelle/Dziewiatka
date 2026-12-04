import { useState } from "react";
import { dopKlubu, narzKlubu, zKlubem } from "../engine/odmiana";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { zl } from "./format";
import {
  blokadaSlotu, karaZaZerwanie, nazwaSponsora, ofertySponsorow, podpiszSponsora, przychodSponsorow, SPONSOR_GRUPY, umowaSponsora, zerwijSponsora,
} from "../engine/sezon";
import type { Sponsor, SponsorTyp, StanGry } from "../engine/types";
import { LogoMarki } from "./LogoMarki";
import { K, st } from "./styl";
import { M } from "./motyw";
import { mnoznikOferty, NAZWA_MIEJSCA, reklamyStroju } from "../engine/generatorReklamStroju";
import { wplaconoUmowa, wplywySezonu } from "../engine/poprawkiGracza/sponsorzy";

const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));
const potwierdz = (t: string, ok: () => void) => {
  if (Platform.OS === "web") { if (window.confirm(t)) ok(); }
  else Alert.alert("Potwierdź", t, [{ text: "Anuluj", style: "cancel" }, { text: "Tak", onPress: ok }]);
};

export function Sponsorzy({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [otwarty, setOtwarty] = useState<SponsorTyp | null>(null);
  const [oferty, setOferty] = useState<Sponsor[]>([]);
  const klub = s.kluby[s.mojKlub];
  const wszystkie = SPONSOR_GRUPY.flatMap((g) => g.typy);
  const aktywne = wszystkie.filter((t) => umowaSponsora(s, t)).length;
  // gdzie eksponowany każdy sponsor (generatorReklamStroju): mecz ligowy i — gdy klub gra w Europie — mecz UEFA
  const rekLiga = reklamyStroju(s, null, s.mojKlub);
  const rekUefa = s.europa && s.europa.faza === "w_toku" ? reklamyStroju(s, `${{ LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" }[s.europa.rozgrywki]} — ${s.europa.nazwaRundy}`, s.mojKlub) : null;
  const gdzie = (nazwa: string) => {
    const e = rekLiga.ekspozycja.find((x) => x.nazwa === nazwa); if (!e) return null;
    const u = rekUefa?.ekspozycja.find((x) => x.nazwa === nazwa);
    const dod = e.dodatkowe.filter((m) => m !== e.miejsce).map((m) => NAZWA_MIEJSCA[m]);
    return `📍 ${NAZWA_MIEJSCA[e.miejsce]}${dod.length ? ` + ${dod.join(", ")}` : ""}${u && e.naStroju && !u.naStroju ? ` · w meczach UEFA bez koszulki (${NAZWA_MIEJSCA[u.miejsce]})` : ""}`;
  };

  const pokazOferty = (typ: SponsorTyp) => {
    if (otwarty === typ) { setOtwarty(null); return; }
    setOferty(ofertySponsorow(s, typ));
    setOtwarty(typ);
  };
  const podpisz = (o: Sponsor) => {
    const kara = karaZaZerwanie(s, o.typ);
    const dalej = () => { const b = podpiszSponsora(s, o); setOtwarty(null); odswiez(); if (b) komunikat(b); };
    if (kara > 0) {
      const obecny = umowaSponsora(s, o.typ)!;
      potwierdz(`Umowa ${zKlubem(obecny.nazwa)} trwa do ${obecny.sezonDo}. Zerwanie przed terminem = kara umowna ${zl(kara)}.\n\nZapłacić karę i podpisać ${o.nazwa} (${zl(o.wartosc)}/sezon)?`, dalej);
    } else dalej();
  };
  const zerwij = (typ: SponsorTyp) => {
    const u = umowaSponsora(s, typ)!;
    potwierdz(`Zerwać umowę ${zKlubem(u.nazwa)}? Kara umowna: ${zl(karaZaZerwanie(s, typ))}.`, () => { const b = zerwijSponsora(s, typ); odswiez(); if (b) komunikat(b); });
  };

  return (
    <View style={{ marginTop: 6 }}>
      <Text style={st.naglowek}>🤝 Sponsorzy i partnerzy</Text>
      <Text style={st.maly}>Aktywne umowy: {aktywne}/{wszystkie.length} · razem {zl(przychodSponsorow(s))}/sezon</Text>
      {(() => { const w = wplywySezonu(s); return (
        <View style={{ marginTop: 8, backgroundColor: K.karta, borderRadius: 8, padding: 8, borderLeftWidth: 3, borderLeftColor: K.zielony }}>
          <Text style={[st.maly, { color: K.zielony, fontWeight: "800" }]}>💵 WPŁYNĘŁO OD SPONSORÓW W SEZONIE: {zl(w.razem)}</Text>
          <Text style={st.maly}>Raty po kolejkach {zl(w.raty)} · zaliczki przy podpisie {zl(w.zaliczki)} · premie {zl(w.premie)}. Pieniądze trafiają prosto do kasy klubu.</Text>
          {w.ostatnie.slice(0, 4).map((x, i) => <Text key={i} style={[st.maly, { fontSize: 10.5 }]}>• {x.kolejka ? `po ${x.kolejka}. kolejce` : "przed sezonem"}: {x.nazwa} +{zl(x.kwota)}{x.rodzaj === "wygrana" ? " (premia za zwycięstwo)" : x.rodzaj === "premia" ? " (premia za cel sezonu)" : x.rodzaj === "zaliczka" ? " (zaliczka)" : ""}</Text>)}
        </View>); })()}
      {SPONSOR_GRUPY.map((g) => (
        <View key={g.nazwa} style={{ marginTop: 10 }}>
          <Text style={[st.maly, { color: M.akcent, fontWeight: "800", letterSpacing: 0.5 }]}>{g.nazwa.toUpperCase()}</Text>
          {g.typy.map((typ) => {
            const sp = umowaSponsora(s, typ);
            const blok = blokadaSlotu(klub, typ);
            const kara = karaZaZerwanie(s, typ);
            return (
              <View key={typ} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 7 }}>
                <View style={[st.wiersz, { justifyContent: "space-between", gap: 8 }]}>
                  <View style={[st.wiersz, { flex: 1, gap: 8 }]}>
                    {sp ? <LogoMarki nazwa={sp.nazwa} rozmiar={28} /> : <View style={{ width: 28, height: 28, borderRadius: 6, borderWidth: 1, borderColor: K.linia, borderStyle: "dashed" }} />}
                    <View style={{ flex: 1 }}>
                      <Text style={st.maly}>{nazwaSponsora(typ)}{sp?.patron ? " · patron" : ""}</Text>
                      {sp ? (
                        <Text style={st.tekst}>{sp.nazwa} <Text style={st.maly}>· {zl(sp.wartosc)}/sezon · do {sp.sezonDo}{sp.premia ? ` · premia ${zl(sp.premia.kwota)} za ${({ awans: "awans", podium: "podium", utrzymanie: "utrzymanie", puchar: "puchar" } as const)[sp.premia.cel]}` : ""}</Text></Text>
                      ) : blok ? (
                        <Text style={[st.maly, { color: K.szary }]}>🔒 {blok}</Text>
                      ) : (
                        <Text style={{ color: K.czerwony }}>wolne miejsce — podpisz partnera</Text>
                      )}
                      {sp && gdzie(sp.nazwa) ? <Text style={[st.maly, { fontSize: 10, color: K.szary }]}>{gdzie(sp.nazwa)}</Text> : null}
                      {sp ? <Text style={[st.maly, { fontSize: 10, color: K.zielony }]}>Wpłynęło w tym sezonie: {zl(wplaconoUmowa(s, sp))} z {zl(sp.wartosc)}{sp.premiaWygrana ? ` · premia ${zl(sp.premiaWygrana)} za każde zwycięstwo` : ""}</Text> : null}
                      {sp ? <Text style={[st.maly, { fontSize: 10 }]}>Zerwanie przed terminem: kara {zl(kara)}</Text> : null}
                    </View>
                  </View>
                  {!blok && (
                    <View style={{ gap: 4 }}>
                      <Pressable style={[st.przyciskMaly, otwarty === typ && { borderColor: M.akcent }]} onPress={() => pokazOferty(typ)}>
                        <Text style={[st.przyciskMalyTekst, otwarty === typ && { color: M.akcent }]}>{sp ? "Oferty" : "Podpisz"}</Text>
                      </Pressable>
                      {sp && (
                        <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => zerwij(typ)}>
                          <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Zerwij</Text>
                        </Pressable>
                      )}
                    </View>
                  )}
                </View>
                {otwarty === typ && (
                  <View style={{ marginTop: 6, backgroundColor: K.karta, borderRadius: 8, padding: 6 }}>
                    {sp ? <Text style={[st.maly, { color: M.akcent, marginBottom: 4 }]}>⚠ Trwa umowa z {sp.nazwa} — nowa oferta oznacza karę {zl(kara)}.</Text> : null}
                    {(() => { const mo = mnoznikOferty(s, typ); return mo.powody.length ? <Text style={[st.maly, { fontSize: 10, color: K.szary, marginBottom: 4 }]}>Wycena ×{mo.mnoznik.toFixed(2)}: {mo.powody.join("; ")}.</Text> : null; })()}
                    {oferty.length === 0 && <Text style={st.maly}>Brak ofert w tej kategorii — spróbuj ponownie po kolejnej kolejce (lepsze wyniki i frekwencja przyciągają sponsorów).</Text>}
                    {oferty.map((o, i) => (
                      <View key={i} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, gap: 6 }]}>
                        <View style={[st.wiersz, { gap: 6, flex: 1 }]}>
                          <LogoMarki nazwa={o.nazwa} rozmiar={20} />
                          <Text style={st.maly}>{o.nazwa} — {zl(o.wartosc)}/sezon, {o.sezonDo - s.sezon + 1} sez. (do {o.sezonDo}){o.premia ? ` · premia ${zl(o.premia.kwota)} za ${({ awans: "awans", podium: "podium", utrzymanie: "utrzymanie", puchar: "puchar" } as const)[o.premia.cel]}` : ""}{o.premiaWygrana ? ` · ${zl(o.premiaWygrana)} za każde zwycięstwo` : ""} · zaliczka {zl(Math.round(o.wartosc * 0.2 / 100) * 100)} od razu</Text>
                        </View>
                        <Pressable style={[st.przyciskMaly, { minHeight: 40, justifyContent: "center", marginBottom: 0 }]} onPress={() => podpisz(o)}>
                          <Text style={st.przyciskMalyTekst}>Podpisz</Text>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ))}
      <View style={{ marginTop: 10, backgroundColor: K.karta, borderRadius: 8, padding: 8 }}>
        <Text style={[st.maly, { color: M.akcent, fontWeight: "800" }]}>EKSPOZYCJA W MECZU LIGOWYM ({rekLiga.rozgrywki.nazwa})</Text>
        <Text style={st.maly}>Koszulka: {rekLiga.ekspozycja.filter((e) => e.naStroju).map((e) => `${e.napis} — ${NAZWA_MIEJSCA[e.miejsce]}`).join("; ") || "brak"}.</Text>
        <Text style={st.maly}>Stadion i program: {rekLiga.ekspozycja.filter((e) => !e.naStroju).map((e) => `${e.napis} — ${NAZWA_MIEJSCA[e.miejsce]}`).join("; ") || "brak"}.</Text>
        {rekLiga.konflikty.map((k) => <Text key={k.sponsor} style={[st.maly, { color: K.szary }]}>⚖ {k.sponsor}: {k.skutek}</Text>)}
        {rekLiga.zablokowani.map((k) => <Text key={k.nazwa} style={[st.maly, { color: K.czerwony }]}>⛔ {k.nazwa}: {k.powod}</Text>)}
        <Text style={[st.maly, { fontSize: 10, color: K.szary, marginTop: 2 }]}>{rekLiga.zasady.opis}.</Text>
      </View>
      <Text style={[st.maly, { marginTop: 6 }]}>Kluczowi sponsorzy odnawiają się co sezon automatycznie; partnerów dodatkowych pozyskujesz sam. Przy podpisie partner przelewa 20% rocznej kwoty, resztę w ratach po każdej kolejce. Zerwanie trwającej umowy kosztuje 50% wartości pozostałych sezonów.</Text>
    </View>
  );
}
