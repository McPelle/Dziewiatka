// Edytor stałych fragmentów (sesja 6, P32) w Taktyce: rożne (obrona strefa / indywidualne / mieszana, blok, krótko,
// słupek, kto na główki), rzuty wolne (mur rywala: liczba zawodników, zasłona, styl), kolejka rzutów karnych (także seria),
// wrzuty z autu (wykonawca, długie). Zapis: engine/taktykaZespolu/sfg.ts → ustawPlanSfg (te same pola czyta silnik
// symulacji i meczu na żywo; AUTO i trener AI układają ten sam plan tymi samymi regułami).
import { Pressable, Text, View } from "react-native";
import { kontrolaPlanuSfg, planSfgGracza, ustawPlanSfg, type PlanSfg } from "../../engine/taktykaZespolu";
import { MUR_ODSTEP_ATAKUJACYCH_M, MUR_PROG_ZAWODNIKOW } from "../../engine/przepisyIfab/odleglosci";
import type { StanGry, Zawodnik } from "../../engine/types";
import { SKROT_POZ } from "../../data/pozycje";
import { CZCIONKA, K, st } from "../styl";
import { M } from "../motyw";

function Chipy<T extends string | number>({ tytul, opis, wartosc, opcje, na }: { tytul: string; opis?: string; wartosc: T; opcje: [T, string][]; na: (v: T) => void }) {
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={{ color: K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>{tytul}</Text>
      <View style={[st.wiersz, { flexWrap: "wrap" }]}>
        {opcje.map(([v, et]) => (
          <Pressable key={String(v)} onPress={() => na(v)} style={[st.chip, v === wartosc && st.chipAktywny]} accessibilityRole="radio" accessibilityState={{ selected: v === wartosc }}>
            <Text style={{ color: v === wartosc ? K.naZlocie : K.tekst, fontWeight: "600", fontSize: 12.5 }}>{et}</Text>
          </Pressable>
        ))}
      </View>
      {opis ? <Text style={[st.maly, { fontSize: 11 }]}>{opis}</Text> : null}
    </View>
  );
}
const etZ = (z: Zawodnik) => `${z.pozS ? SKROT_POZ[z.pozS] : z.poz} ${z.nazwisko}`;

export function EdytorSfg({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const xi = s.taktyka.sklad.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  if (!xi.length) return <Text style={st.maly}>Ustaw jedenastkę, by przygotować stałe fragmenty.</Text>;
  const p = planSfgGracza(s, xi, []);
  const zmien = (f: (x: PlanSfg) => void) => { ustawPlanSfg(s, f); odswiez(); };
  const bledy = kontrolaPlanuSfg(p, xi);
  const pole = xi.filter((z) => z.poz !== "BR");
  const karne = p.karne.filter((id) => xi.some((z) => z.id === id));
  const przesun = (id: string, d: number) => zmien((x) => { const l = x.karne.filter((k) => xi.some((z) => z.id === k)); const i = l.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; x.karne = l; });
  return (
    <View>
      <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA, marginTop: 2 }}>Rzuty rożne</Text>
      <Chipy tytul="Obrona rożnych" wartosc={p.rozne.obrona} opcje={[["strefowe", "Strefa"], ["indywidualne", "Krycie indywidualne"], ["mieszane", "Mieszana"]]} na={(v) => zmien((x) => { x.rozne.obrona = v; })}
        opis="Strefa — przy mocnych w powietrzu; indywidualne — przy dobrze kryjących obrońcach." />
      <Chipy tytul="Wrzutka" wartosc={p.rozne.krotko ? "krotko" : p.rozne.strefa} opcje={[["mieszane", "Mieszana"], ["bliski", "Bliższy słupek"], ["daleki", "Dalszy słupek"], ["krotko", "Krótko"]]}
        na={(v) => zmien((x) => { x.rozne.krotko = v === "krotko"; if (v !== "krotko") x.rozne.strefa = v; })} />
      <Chipy tytul="Blok (zasłona bez kontaktu)" wartosc={p.rozne.blok ? "tak" : "nie"} opcje={[["nie", "Nie"], ["tak", "Tak"]]} na={(v) => zmien((x) => { x.rozne.blok = v === "tak"; })}
        opis="Zawodnik staje na drodze kryjącego — działa najlepiej na krycie indywidualne. Wbieganie w rywala bez piłki to przewinienie." />
      <Text style={{ color: K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA, marginTop: 8 }}>Na główki ({p.rozne.naGlowki.length})</Text>
      <View style={[st.wiersz, { flexWrap: "wrap" }]}>
        {pole.map((z) => { const akt = p.rozne.naGlowki.includes(z.id); return (
          <Pressable key={z.id} onPress={() => zmien((x) => { x.rozne.naGlowki = akt ? x.rozne.naGlowki.filter((i) => i !== z.id) : [...x.rozne.naGlowki, z.id].slice(-5); })} style={[st.chip, akt && st.chipAktywny, { paddingVertical: 4 }]}>
            <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 11.5 }}>{etZ(z)}</Text>
          </Pressable>); })}
      </View>

      <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA, marginTop: 12 }}>Rzuty wolne</Text>
      <Chipy tytul="Mur przy wolnym rywala" wartosc={p.wolne.mur} opcje={[[0, "Bez muru"], [2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]]} na={(v) => zmien((x) => { x.wolne.mur = v; })}
        opis={p.wolne.mur >= MUR_PROG_ZAWODNIKOW ? `Mur ${p.wolne.mur}-osobowy: zawodnicy rywala muszą stać co najmniej ${MUR_ODSTEP_ATAKUJACYCH_M} m od muru — mniej zasłon, mniej ludzi do krycia w polu karnym.` : "Mały mur: więcej ludzi do krycia, ale rywal może stanąć tuż przy murze i zasłonić bramkarzowi piłkę."} />
      <Chipy tytul="Zasłona przy naszym wolnym" wartosc={p.wolne.zaslona ? "tak" : "nie"} opcje={[["tak", "Tak"], ["nie", "Nie"]]} na={(v) => zmien((x) => { x.wolne.zaslona = v === "tak"; })}
        opis="Przy murze z 3 i więcej zawodników zasłaniający stoi z odstępem — zasłona działa słabiej." />
      <Chipy tytul="Wolne bezpośrednie" wartosc={p.wolne.styl} opcje={[["mieszane", "Mieszane"], ["strzal", "Strzał"], ["dosrodkowanie", "Dośrodkowanie"]]} na={(v) => zmien((x) => { x.wolne.styl = v; })} />

      <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA, marginTop: 12 }}>Rzuty karne — kolejność (także seria po dogrywce)</Text>
      {karne.map((id, i) => { const z = s.zawodnicy[id]; return (
        <View key={id} style={[st.wiersz, { gap: 6, alignItems: "center", minHeight: 44 }]}>
          <Text style={{ color: K.tekst, width: 22, fontWeight: "900" }}>{i + 1}.</Text>
          <Text style={{ color: K.tekst, flex: 1 }} numberOfLines={1}>{z ? etZ(z) : id}</Text>
          <Pressable onPress={() => przesun(id, -1)} disabled={i === 0} style={[st.przyciskMaly, { opacity: i === 0 ? 0.35 : 1, minWidth: 44, minHeight: 40 }]} accessibilityLabel="wyżej"><Text style={st.przyciskMalyTekst}>▲</Text></Pressable>
          <Pressable onPress={() => przesun(id, 1)} disabled={i === karne.length - 1} style={[st.przyciskMaly, { opacity: i === karne.length - 1 ? 0.35 : 1, minWidth: 44, minHeight: 40 }]} accessibilityLabel="niżej"><Text style={st.przyciskMalyTekst}>▼</Text></Pressable>
        </View>); }).slice(0, 6)}
      {karne.length > 6 ? <Text style={st.maly}>…i dalej {karne.length - 6} zawodników wg umiejętności.</Text> : null}

      <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA, marginTop: 12 }}>Wrzuty z autu</Text>
      <Text style={{ color: K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA, marginTop: 4 }}>Wykonawca</Text>
      <View style={[st.wiersz, { flexWrap: "wrap" }]}>
        {pole.filter((z) => z.poz === "OBR" || z.poz === "POM").map((z) => { const akt = p.auty.wykonawca === z.id; return (
          <Pressable key={z.id} onPress={() => zmien((x) => { x.auty.wykonawca = akt ? undefined : z.id; })} style={[st.chip, akt && st.chipAktywny, { paddingVertical: 4 }]}>
            <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 11.5 }}>{etZ(z)}</Text>
          </Pressable>); })}
      </View>
      <Chipy tytul="Długie wrzuty w pole karne" wartosc={p.auty.dlugie ? "tak" : "nie"} opcje={[["nie", "Nie"], ["tak", "Tak"]]} na={(v) => zmien((x) => { x.auty.dlugie = v === "tak"; })}
        opis="Działa przy sile rzutu wykonawcy. Z wrzutu nie można zdobyć gola bezpośrednio." />
      {bledy.map((b, i) => <Text key={i} style={[st.maly, { color: K.czerwony }]}>⚠ {b}</Text>)}
    </View>
  );
}
