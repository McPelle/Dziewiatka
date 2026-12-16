// Baraże drużyny gracza (po ostatniej kolejce): tabela par, mecz na żywo albo symulacja. Wspólny panel kariery menedżera (Pulpit)
// i kariery zawodnika (Kalendarz) — w karierze zawodnika drużynę w meczu na żywo prowadzi trener AI (meczNaZywo: decydujeGracz).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { barazDoRozegrania, symulujBarazGracza, zapiszBaraz } from "../engine/sezon";
import type { MeczLive } from "../engine/meczNaZywo";
import { MeczNaZywo } from "./MeczNaZywo";
import { Herb } from "./Herb";
import { TekstZIkona } from "./Ikona";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";

export function PanelBarazy({ s, odswiez, onMecz, zawodnikId }: { s: StanGry; odswiez: () => void; onMecz?: (m: MeczLive, rozgrywki: string) => void; /** kariera zawodnika: mecz oczami zawodnika */ zawodnikId?: string }) {
  const [barazLive, setBarazLive] = useState<[string, string] | null>(null);
  return (
    <>
      {s.koniecSezonu && s.barazeGracza?.sezon === s.sezon && (() => { const b = s.barazeGracza!; const nast = barazDoRozegrania(s); return (
        <View style={[st.karta, { borderColor: K.czerwony }]}>
          <Text style={st.naglowek}>⚔️ {b.nazwa}</Text>
          {b.mecze.map((m, i) => { const moj = m.dom === s.mojKlub || m.gosc === s.mojKlub; return (
            <View key={i} style={[st.wiersz, { gap: 6, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: K.linia, backgroundColor: moj ? akcentA(0.08) : "transparent" }]}>
              <Text style={[st.maly, { width: 74, fontSize: 11 }]}>{m.runda.replace(" baraży", "")}</Text>
              <Herb klub={s.kluby[m.dom]} rozmiar={18} /><Text style={[st.tekst, { flex: 1, fontSize: 12.5, fontWeight: moj ? "800" : "400" }]} numberOfLines={1}>{s.kluby[m.dom].nazwa} — {s.kluby[m.gosc].nazwa}</Text><Herb klub={s.kluby[m.gosc]} rozmiar={18} />
              <Text style={{ color: m.zwyc ? (m.zwyc === s.mojKlub ? K.zielony : moj ? K.czerwony : K.tekst) : M.akcent, fontWeight: "800", fontSize: 12, minWidth: 54, textAlign: "right" }}>{m.wynik ?? "—"}</Text>
            </View>); })}
          {nast ? (<>
            <Text style={[st.maly, { marginTop: 6 }]}>{nast.noga === 1 ? "Pierwszy mecz dwumeczu — remis możliwy, rozstrzygnięcie w rewanżu." : nast.noga === 2 ? "Rewanż — liczy się bilans dwumeczu; przy remisie dogrywka 2×15 i rzuty karne (regulamin PZPN)." : b.format ? `Jeden mecz, gospodarz z losowania · przy remisie ${b.dogrywka === false ? "od razu rzuty karne" : "dogrywka 2×15 i rzuty karne"}.` : `Jeden mecz u wyżej sklasyfikowanego · przy remisie ${b.dogrywka === false ? "od razu rzuty karne (regulamin ZPN)" : "dogrywka 2×15 i rzuty karne (regulamin PZPN)"}.`}</Text>
            <View style={[st.wiersz, { gap: 8, marginTop: 8 }]}>
              <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, paddingVertical: 0, justifyContent: "center" }]} onPress={() => setBarazLive([nast.dom, nast.gosc])}><TekstZIkona tekst={`📺 Na żywo`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} /></Pressable>
              <Pressable style={[st.przyciskMaly, { flex: 1, minHeight: 50, marginBottom: 0, alignItems: "center", justifyContent: "center" }]} onPress={() => { symulujBarazGracza(s); odswiez(); }}><Text style={st.przyciskMalyTekst}>⏩ Symuluj</Text></Pressable>
            </View></>) : <Text style={[st.maly, { marginTop: 6 }]}>Twoje baraże zakończone — rozstrzygnięcie (także pozostałych par) wejdzie w życie przy zakończeniu sezonu.</Text>}
        </View>); })()}
      {barazLive && (() => { const nast = barazDoRozegrania(s); return <MeczNaZywo s={s} para={barazLive} zawodnikId={zawodnikId} puchar={{ nazwa: `${s.barazeGracza?.nazwa ?? "Baraż"} — ${nast?.runda ?? ""}`, dogrywka: nast?.noga === 1 ? false : s.barazeGracza?.dogrywka ?? true, neutralny: false,
          remis: nast?.noga === 1, bilans: nast?.noga === 2 ? (() => { const n1 = s.barazeGracza!.mecze.find((x) => x.noga === 1)!; return { d: n1.gg ?? 0, g: n1.gd ?? 0 }; })() : undefined }} onAnuluj={() => setBarazLive(null)}
        onKoniec={(m) => { setBarazLive(null); onMecz?.(m, `${s.barazeGracza?.nazwa ?? "Baraż"} — ${barazDoRozegrania(s)?.runda ?? ""}`.replace(/ — $/, "")); zapiszBaraz(s, m.gd, m.gg, m.polowa >= 3, m.karne?.zwyciezca ? [m.karne.d.filter(Boolean).length, m.karne.g.filter(Boolean).length] : undefined); odswiez(); }} />; })()}
    </>
  );
}
