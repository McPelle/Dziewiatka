// Ekran „Przepisy i regulaminy” — żywy stan przepisów PZPN/ZPN dla klubu gracza: liga (awanse, spadki, tabela),
// procedura licencyjna, rynek (okna, wypożyczenia, cudzoziemcy), pieniądze (cennik dnia meczowego, składki od płac),
// mecz (protokół, zmiany, przerwanie), puchary i reforma lig na Podkarpaciu. Bez źródeł i numerów uchwał (są w silniku).
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { przepisyKlubu } from "../../engine/przepisyPzpn/rejestr";
import { brakiLicencyjne, licencjaCyklAktywny, NAZWA_WYNIKU } from "../../engine/przepisyPzpn/licencjaCykl";
import { cennik, obciazeniaPlac, piwoDozwolone, ustawCennik } from "../../engine/przepisyPzpn/ekonomia";
import { zagrozeniPauza } from "../../engine/przepisyPzpn/kartki";
import { przepisyStanBez } from "../../engine/przepisyPzpn/typy";
import type { Cennik } from "../../engine/przepisyPzpn/typy";
import { K, st } from "../styl";
import { M } from "../motyw";
import { SEZON_PRZEPISOW, protokolyMojejDruzyny, zmianySezonuDlaGracza } from "../../engine/centrumPrzepisow"; // P120: centrum przepisów sezonu

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const ETAP: Record<string, string> = { brak: "przed procedurą", wniosek: "zbieranie dokumentów (do 31 marca)", zlozony: "wniosek złożony — czeka na decyzję komisji", decyzja: "decyzja pierwszej instancji — trwa odwołanie", odwolanie: "odwołanie", ostateczna: "decyzja ostateczna" };
const OPCJE: { k: keyof Cennik; nazwa: string; opis: string }[] = [
  { k: "ulgowe", nazwa: "Bilety ulgowe", opis: "dzieci, młodzież, seniorzy — połowa ceny; kibice to doceniają" },
  { k: "rodzinne", nazwa: "Bilety rodzinne", opis: "2+1 / 2+2 — taniej dla rodzin, więcej dzieci na trybunach" },
  { k: "piwo", nazwa: "Piwo w bufecie", opis: "tylko tam, gdzie prawo pozwala; nigdy na meczach podwyższonego ryzyka" },
];

export function PrzepisyPzpn({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [, setT] = useState(0);
  const klub = s.kluby[s.mojKlub];
  if (!klub) return null;
  const sekcje = przepisyKlubu(s);
  const stan = przepisyStanBez(s);
  const c = cennik(s);
  const L = stan?.licencja;
  const braki = brakiLicencyjne(s);
  const zagrozeni = zagrozeniPauza(s);
  const pl = obciazeniaPlac(s);
  const piwo = piwoDozwolone(s);
  const bil = stan?.cennikBilans?.sezon === s.sezon ? stan.cennikBilans : undefined;
  const przerwane = (stan?.przerwane ?? []).slice(0, 6);
  const [otwarta, setOtwarta] = useState<string | null>(null); // P120
  const zmiany = zmianySezonuDlaGracza(s), zdarzPrzepisow = protokolyMojejDruzyny(s).length;
  const przelacz = (k: keyof Cennik) => { ustawCennik(s, { [k]: !c[k] }); setT((x) => x + 1); odswiez(); };
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}>
      {/* P120: centrum przepisów sezonu — zmiany IFAB / PZPN / ZPN i ich skutki w grze */}
      <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
        <Text style={st.naglowek}>📘 Nowe przepisy sezonu {SEZON_PRZEPISOW}/{String((SEZON_PRZEPISOW + 1) % 100).padStart(2, "0")}</Text>
        <Text style={st.maly}>Co się zmieniło i jak działa w grze — tak samo w meczu symulowanym i granym.{zdarzPrzepisow ? ` W Twoich meczach w tym sezonie sędziowie stosowali Przepisy Gry w szczególnych sytuacjach ${zdarzPrzepisow} ${zdarzPrzepisow === 1 ? "raz" : "razy"}.` : ""}</Text>
        {zmiany.map((z) => (
          <Pressable key={z.id} onPress={() => setOtwarta(otwarta === z.id ? null : z.id)} accessibilityRole="button" accessibilityState={{ expanded: otwarta === z.id }} style={{ marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)", minHeight: 40 }}>
            <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}><Text style={{ color: M.akcent }}>{z.organ}</Text> · {z.tytul} {otwarta === z.id ? "▴" : "▾"}</Text>
            {otwarta === z.id ? (<>
              <Text style={[st.maly, { color: K.tekst, marginTop: 3 }]}>{z.co}</Text>
              <Text style={[st.maly, { marginTop: 3 }]}>🎮 W grze: {z.wGrze}</Text>
            </>) : null}
          </Pressable>
        ))}
      </View>
      {licencjaCyklAktywny(s) && (
        <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
          <Text style={st.naglowek}>📑 Licencja na przyszły sezon</Text>
          <Text style={st.maly}>Etap: {L && L.sezon === s.sezon ? ETAP[L.etap] ?? L.etap : "procedura rusza w styczniu"}</Text>
          {L?.wynik && L.sezon === s.sezon && <Text style={[st.maly, { color: L.wynik === "bez_nadzoru" ? K.zielony : L.wynik === "odmowa" ? K.czerwony : K.tekst, marginTop: 3 }]}>Decyzja: {NAZWA_WYNIKU[L.wynik]}{L.odwolanie ? ` — odwołanie ${L.odwolanie === "uwzglednione" ? "uwzględnione" : "oddalone (licencja warunkowa, 5 pkt ujemnych)"}` : ""}</Text>}
          <Text style={[st.maly, { marginTop: 6, fontWeight: "800" }]}>Dziś komisja zakwestionowałaby:</Text>
          {[...braki.infra, ...braki.fin, ...braki.personel].map((b) => <Text key={b} style={[st.maly, { color: K.czerwony }]}>✗ {b}</Text>)}
          {!braki.infra.length && !braki.fin.length && !braki.personel.length && <Text style={[st.maly, { color: K.zielony }]}>✓ nic — kryteria spełnione</Text>}
          {!!stan?.licencjeHist?.filter((h) => h.sezon !== s.sezon).length && <Text style={[st.maly, { marginTop: 6 }]}>Poprzednie: {stan.licencjeHist.filter((h) => h.sezon !== s.sezon).map((h) => `${h.sezon + 1}/${String((h.sezon + 2) % 100).padStart(2, "0")} — ${NAZWA_WYNIKU[h.wynik]}`).join("; ")}</Text>}
        </View>
      )}

      <View style={st.karta}>
        <Text style={st.naglowek}>🎟 Cennik dnia meczowego</Text>
        {OPCJE.map((o) => (
          <Pressable key={o.k} style={[st.przyciskMaly, { marginTop: 5, borderColor: c[o.k] ? K.zielony : "rgba(255,255,255,0.10)" }]} onPress={() => przelacz(o.k)}>
            <Text style={st.przyciskMalyTekst}>{c[o.k] ? "✓" : "○"} {o.nazwa} — {o.opis}</Text>
          </Pressable>
        ))}
        <Text style={[st.maly, { marginTop: 6 }]}>Piwo u siebie: {piwo.powod}.</Text>
        {bil && <Text style={[st.maly, { marginTop: 3 }]}>W tym sezonie: ulgi kosztowały {zl(bil.ulgi)}, piwo przyniosło {zl(bil.piwo)}.</Text>}
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>🧾 Płace: składki i podatki (tydzień)</Text>
        <Text style={st.maly}>Pensje brutto: {zl(pl.brutto)} (umowy o pracę {zl(pl.umowyOPrace)}, cywilnoprawne {zl(pl.cywilne)}, amatorzy {zl(pl.amatorzy)})</Text>
        <Text style={st.maly}>ZUS pracodawcy (na wierzch): {zl(pl.zusPracodawcy)} · ZUS zawodników: {zl(pl.zusPracownika)} · zdrowotna: {zl(pl.zdrowotna)} · zaliczki PIT: {zl(pl.pit)}</Text>
        <Text style={st.maly}>Na rękę zawodnicy dostają ok. {zl(pl.netto)}.</Text>
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>🟨 Na krawędzi pauzy za kartki</Text>
        {!zagrozeni.length && <Text style={st.maly}>Nikt — albo w tej lidze za żółte kartki są tylko kary pieniężne.</Text>}
        {zagrozeni.slice(0, 8).map((x) => <Text key={x.z.id} style={st.maly}>{x.z.imie} {x.z.nazwisko} — {x.kartki} ŻK, kolejna: {x.pauza === 1 ? "1 mecz" : `${x.pauza} mecze`} pauzy</Text>)}
      </View>

      {!!przerwane.length && (
        <View style={st.karta}>
          <Text style={st.naglowek}>⛈ Mecze przerwane i dokończone</Text>
          {przerwane.map((p) => <Text key={`${p.sezon}-${p.kolejka}`} style={[st.maly, { marginTop: 3 }]}>{p.sezon}/{String((p.sezon + 1) % 100).padStart(2, "0")}, kolejka {p.kolejka + 1}: {p.dom ? "u siebie" : "na wyjeździe"} z {p.rywal} — przerwany w {p.minuta}. min ({p.powod}) przy {p.wynikPrzerwania}, dokończony {p.dokonczenie}; końcowy {p.wynikKoncowy}{p.koszt ? `, koszt ${zl(p.koszt)}` : ""}.</Text>)}
        </View>
      )}

      {sekcje.map((sek) => (
        <View key={sek.klucz} style={st.karta}>
          <Text style={st.naglowek}>{sek.tytul}</Text>
          {sek.wiersze.map((w, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {w}</Text>)}
        </View>
      ))}
    </ScrollView>
  );
}
