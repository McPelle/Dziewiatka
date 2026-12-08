// Ekran „Sprawy związkowe” (lista urealnień 2: 8, 15, 22, 38, 42, 127, 161) — decyzje gracza, przepis o młodzieżowcu,
// zawodnicy z podwójnym obywatelstwem, licencje trenerów akademii, umowy „za mecz” i przepisy meczowe.
// Bez numerów uchwał i źródeł (są w komentarzach silnika: src/engine/lista2Reszta/).
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../engine/types";
import { brakiLicencji, opisMlodziezowca, podejmijDecyzjeL2R, WYMOG_ROLI } from "../engine/lista2Reszta";
import { drugiKrajPolaka, maObywatelstwoPolskie, przeszkodaZmianyFederacji } from "../engine/lista2Reszta/obywatelstwo";
import { PROTOKOL_WSTRZASNIEN } from "../engine/lista2Reszta/naZywo";
import { jestMlodziezowcem, liczySieJakoMlodziezowiec } from "../engine/swiat";
import { zl } from "./format";
import { K, st } from "./styl";
import { M } from "./motyw";
import { odm } from "../engine/losuj";

const ROLA: Record<string, string> = { koordynator: "Koordynator szkolenia", U19: "Trener U-19", U17: "Trener U-17", U15: "Trener U-15", U13: "Trener U-13", U10: "Trener U-10" };

export function SprawyZwiazkowe({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [wynik, setWynik] = useState<string | null>(null);
  const st2 = s.lista2Reszta;
  const klub = s.kluby[s.mojKlub];
  const kadra = klub.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  const mlodzi = kadra.filter((z) => jestMlodziezowcem(z));
  const podwojni = kadra.filter((z) => !z.realny && (drugiKrajPolaka(z) || (z.federacja && z.federacja !== "Polska" && maObywatelstwoPolskie(z))));
  const ak = st2?.akademia?.klubId === s.mojKlub ? st2.akademia : undefined;
  const zaMecz = kadra.filter((z) => z.umowaZaMecz);
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}>
      {wynik && <View style={[st.karta, { borderColor: K.zielony, borderWidth: 1 }]}><Text style={st.maly}>{wynik}</Text></View>}

      <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
        <Text style={st.naglowek}>📌 Sprawy do decyzji ({st2?.decyzje.length ?? 0})</Text>
        {!st2?.decyzje.length && <Text style={st.maly}>Nic nie czeka na Twoją decyzję.</Text>}
        {st2?.decyzje.map((d) => (
          <View key={d.id} style={{ marginTop: 8, backgroundColor: K.karta2, borderRadius: 8, padding: 8 }}>
            <Text style={[st.maly, { fontWeight: "800" }]}>{d.tytul}</Text>
            <Text style={[st.maly, { marginTop: 3 }]}>{d.tekst}</Text>
            {d.opcje.map((o) => (
              <Pressable key={o.id} style={[st.przyciskMaly, { marginTop: 5 }]} onPress={() => { setWynik(podejmijDecyzjeL2R(s, d.id, o.id)); odswiez(); }}>
                <Text style={st.przyciskMalyTekst}>{o.etykieta}{o.opis ? ` — ${o.opis}` : ""}</Text>
              </Pressable>
            ))}
            <Text style={[st.maly, { fontSize: 10.5, marginTop: 3 }]}>Bez decyzji w ciągu {odm(Math.max(0, d.termin - (s.sezon * 100 + s.kolejka)), "kolejki", "kolejek", "kolejek")} — wariant domyślny.</Text>
          </View>
        ))}
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>🧒 Młodzieżowiec w Twojej lidze</Text>
        <Text style={st.maly}>{opisMlodziezowca(s)}</Text>
        {mlodzi.map((z) => {
          const ok = liczySieJakoMlodziezowiec(z, klub.poziom, s.sciezka);
          return <Text key={z.id} style={[st.maly, { color: ok ? K.zielony : K.szary }]}>{ok ? "✓" : "✗"} {z.imie} {z.nazwisko} ({z.wiek} l.{z.kraj && z.kraj !== "Polska" ? `, ${z.kraj}` : ""}){!ok ? maObywatelstwoPolskie(z) ? "" : z.szkolonyPZPN ? " — szkolony w Polsce, ale tu to nie wystarcza" : " — bez polskiego obywatelstwa" : ""}</Text>;
        })}
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>🛂 Podwójne obywatelstwo</Text>
        <Text style={st.maly}>Zawodnik z dwoma obywatelstwami może grać dla jednej z dwóch reprezentacji. Mecze w kadrach młodzieżowych go nie wiążą — wiąże oficjalny mecz pierwszej reprezentacji. Zmienić federację można tylko raz: jeśli w pierwszej reprezentacji zagrał najwyżej 3 oficjalne mecze, wszystkie przed 21. urodzinami, żadnego w turnieju finałowym, i od ostatniego minęły 3 lata. Do pierwszej reprezentacji Polski i kadry U-21 powołuje się tylko obywateli polskich.</Text>
        {!podwojni.length && <Text style={[st.maly, { marginTop: 4 }]}>W kadrze nie ma zawodników z podwójnym obywatelstwem.</Text>}
        {podwojni.map((z) => {
          const drugi = drugiKrajPolaka(z) ?? z.federacja;
          const stan = !z.federacja ? "jeszcze nie wybrał federacji (PZPN może go powołać)" : z.federacja === "Polska" ? `gra dla Polski${z.zmianaFederacji ? " (po zmianie federacji)" : ""}` : `gra dla: ${z.federacja}${(() => { const p = przeszkodaZmianyFederacji(z, "Polska", s.sezon); return p ? ` — zmiana na Polskę niemożliwa: ${p}` : " — może jeszcze raz zmienić federację na Polskę"; })()}`;
          return <Text key={z.id} style={[st.maly, { marginTop: 3 }]}>• {z.imie} {z.nazwisko} ({z.wiek} l.) — Polska i {drugi}: {stan}{z.kadraObca?.mlodziezowe ? `; mecze w kadrach młodzieżowych drugiego kraju: ${z.kadraObca.mlodziezowe}` : ""}</Text>;
        })}
      </View>

      {ak && (
        <View style={st.karta}>
          <Text style={st.naglowek}>🎓 Licencje trenerów akademii</Text>
          <Text style={st.maly}>{klub.poziom === 1 ? "Licencja Ekstraklasy wymaga koordynatora szkolenia z licencją UEFA Elite Youth A i trenerów z określonymi licencjami w każdej drużynie młodzieżowej." : "W Centralnej Lidze Juniorów na każdym meczu musi być trener z wymaganą licencją. Kary: 1500 zł, potem 3000 zł, a od trzeciego razu walkower."}</Text>
          {ak.trenerzy.map((t) => {
            const brak = brakiLicencji(ak).some((x) => x.id === t.id);
            return <Text key={t.id} style={[st.maly, { marginTop: 3, color: brak ? K.czerwony : K.tekst }]}>{brak ? "⚠" : "✓"} {ROLA[t.rola]}: {t.imie} {t.nazwisko} ({t.wiek} l.) — {t.licencja}{brak ? ` (wymagana: ${WYMOG_ROLI[t.rola]})` : ""}{t.kurs ? ` · na kursie ${t.kurs.licencja}` : ""}</Text>;
          })}
          {ak.naruszenia > 0 && <Text style={[st.maly, { marginTop: 4, color: K.czerwony }]}>Naruszenia w tym sezonie: {ak.naruszenia}</Text>}
        </View>
      )}

      {klub.poziom >= 5 && (
        <View style={st.karta}>
          <Text style={st.naglowek}>💵 Umowy „za mecz”</Text>
          <Text style={st.maly}>W IV lidze i niżej możesz zamiast stałej pensji zaproponować stawkę za każdy rozegrany mecz (Transfery → negocjacje kontraktu). Amator może dostawać tylko zwrot kosztów — każde wynagrodzenie oznacza pisemną umowę i status zawodnika zawodowego.</Text>
          {zaMecz.map((z) => <Text key={z.id} style={[st.maly, { marginTop: 3 }]}>• {z.imie} {z.nazwisko}: {zl(z.umowaZaMecz!)} za mecz</Text>)}
          {st2?.zaMecz?.sezon === s.sezon && st2.zaMecz.wystepy > 0 && <Text style={[st.maly, { marginTop: 4 }]}>W tym sezonie: {st2.zaMecz.wystepy} występów, wypłacono {zl(st2.zaMecz.wyplacono)}.</Text>}
        </View>
      )}

      <View style={st.karta}>
        <Text style={st.naglowek}>📏 Przepisy meczowe</Text>
        <Text style={st.maly}>• Rezerwowi rozgrzewają się tylko w wyznaczonej strefie, bez piłek, z jednym członkiem sztabu. Po wykorzystaniu wszystkich zmian rozgrzewka jest niedozwolona. Rezerwowy może dostać żółtą lub czerwoną kartkę (np. za krytykę sędziego, wbiegnięcie na boisko czy opóźnianie gry) — czerwona kartka rezerwowego nie osłabia drużyny na boisku, ale zawodnik nie może już wejść.</Text>
        <Text style={[st.maly, { marginTop: 4 }]}>• Uraz głowy: ocena na boisku trwa najwyżej 3 minuty, a zawodnik wraca do gry tylko za zgodą lekarza. {PROTOKOL_WSTRZASNIEN.size ? "W części rozgrywek przysługuje dodatkowa zmiana z powodu wstrząśnienia mózgu (rywal dostaje wtedy też dodatkową zmianę)." : "W rozgrywkach, w których prowadzisz drużynę, nie ma dodatkowej zmiany z powodu wstrząśnienia mózgu — zawodnik z podejrzeniem wstrząśnienia schodzi w ramach limitu zmian."}</Text>
        <Text style={[st.maly, { marginTop: 4 }]}>• Gdy kontuzji dozna bramkarz-młodzieżowiec (1.–3. Liga), można go zmienić na starszego bramkarza — wymóg młodzieżowców zmniejsza się wtedy o jednego.</Text>
      </View>

      {!!st2?.historia.length && (
        <View style={st.karta}>
          <Text style={st.naglowek}>🗂 Rozstrzygnięte sprawy</Text>
          {st2.historia.slice(0, 20).map((h, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>{h.sezon}/{String((h.sezon + 1) % 100).padStart(2, "0")}: {h.tekst}</Text>)}
        </View>
      )}
    </ScrollView>
  );
}
