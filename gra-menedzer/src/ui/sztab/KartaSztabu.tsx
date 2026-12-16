// Karta sztabu szkoleniowego klubu (łatka 1.15) — wspólna dla kariery zawodnika (Szatnia: „Twój sztab”), widoku innego
// klubu u menedżera (WidokKlubu) i każdego miejsca, gdzie ogląda się cudzy sztab. Każdy pracownik osobno: twarz (DNA —
// ta sama osoba stoi przy ławce w meczu 3D), tytuł, licencja PZPN/UEFA (z ważnością), gwiazdki jakości i JEGO wpływ
// (generatorSztabu/sztabWGrze.kartaSztabu — efekt całego sztabu minus efekt bez tej osoby). Junior w akademii widzi
// trenera swojej grupy młodzieżowej i wpływ kadry grupy na rozwój. Tylko odczyt.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { kartaSztabu, licencjaOsobno, trenerGrupyZawodnika } from "../../engine/generatorSztabu/sztabWGrze";
import { Sekcja } from "../komponenty";
import { Gwiazdki } from "../Gwiazdki";
import { TwarzSztabu } from "../Twarz";
import { K, st } from "../styl";

const NAZWA_GRUPY: Record<string, string> = { trenerzy: "Trenerzy", medyczni: "Sztab medyczny", organizacja: "Organizacja drużyny", skauting: "Skauting", klub: "Klub i obiekt" };

export function KartaSztabu({ s, klubId, junior, styl }: { s: StanGry; klubId: string; /** id zawodnika — junior widzi trenera swojej grupy */ junior?: string; styl?: object }) {
  const [wszyscy, setWszyscy] = useState(false);
  const wiersze = useMemo(() => { try { return kartaSztabu(s, klubId); } catch { return []; } }, [s, klubId, s.sezon, s.licznikDni]);
  const k = s.kluby[klubId];
  const z = junior ? s.zawodnicy[junior] : undefined;
  const grupa = z && z.wiek <= 19 ? (() => { try { return trenerGrupyZawodnika(s, z); } catch { return undefined; } })() : undefined;
  if (!k || (!wiersze.length && !grupa)) return null;
  const pokaz = wszyscy ? wiersze : wiersze.filter((w) => w.grupa === "trenerzy" || w.grupa === "medyczni").slice(0, 8);
  let ostGrupa = "";
  return (
    <Sekcja tytul={`Sztab szkoleniowy · ${k.nazwa}`} ikona="📋" styl={styl}>
      {k.trenerNazwisko ? <Text style={[st.tekst, { fontWeight: "800" }]}>Trener: {k.trenerImie ?? ""} {k.trenerNazwisko}</Text> : null}
      {grupa?.trener ? (
        <View style={[st.karta, { marginHorizontal: 0, marginTop: 8, padding: 10 }]}>
          <Text style={[st.maly, { color: K.tekst, fontWeight: "800" }]}>Twoja grupa: {grupa.grupa}</Text>
          <Text style={[st.tekst, { marginTop: 2 }]}>{grupa.trener.imie} {grupa.trener.nazwisko} · licencja {grupa.trener.licencja}{grupa.trener.kurs ? ` (na kursie ${grupa.trener.kurs.licencja})` : ""}</Text>
          <Text style={[st.maly, { marginTop: 2 }]}>Rozwój w grupie {grupa.mnoznik >= 1 ? "+" : "−"}{Math.abs(Math.round((grupa.mnoznik - 1) * 1000) / 10).toLocaleString("pl")}%{grupa.asystenci ? ` · asystenci: ${grupa.asystenci}` : ""}</Text>
        </View>
      ) : null}
      {pokaz.map((w) => {
        const naglowek = w.grupa !== ostGrupa ? NAZWA_GRUPY[w.grupa] : null; ostGrupa = w.grupa;
        return (
          <View key={w.id}>
            {naglowek ? <Text style={[st.naglowek, { marginTop: 10, marginBottom: 2 }]}>{naglowek}</Text> : null}
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6, gap: 10 }} accessible accessibilityLabel={`${w.tytul}: ${w.imie} ${w.nazwisko}, ${w.licencja}, wpływ: ${w.wplyw}`}>
              <TwarzSztabu s={s} klubId={klubId} osobaId={w.id} seed={`${w.imie} ${w.nazwisko}`} plec={w.plec} rozmiar={40} wiek={w.wiek} rola="sztab" dna={w.dna} />
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontWeight: "700" }]} numberOfLines={1}>{w.imie} {w.nazwisko}</Text>
                <Text style={st.maly} numberOfLines={2}>{w.tytul} · {w.wiek} l.</Text>
                {/* licencja pokrywająca się z nazwą roli (np. dyplom trenera przygotowania motorycznego) nie powtarza tytułu */}
                {licencjaOsobno(w.licencja, w.tytul) || w.licencjaNiewazna || w.kurs || w.staz ? <Text style={[st.maly, { color: w.licencjaNiewazna ? "#ff9f43" : K.tekst }]} numberOfLines={2}>{licencjaOsobno(w.licencja, w.tytul) ? w.licencja : "kwalifikacje roli"}{w.licencjaNiewazna ? " — nieważna (brak doszkalania)" : ""}{w.kurs ? ` · kurs: ${w.kurs}` : ""}{w.staz ? ` · staż: ${w.staz}` : ""}</Text> : null}
                <Text style={[st.maly, { color: w.kanal ? "#3fd47f" : undefined }]} numberOfLines={2}>{w.wplyw}{w.uwagi.length ? ` · ${w.uwagi.join(", ")}` : ""}</Text>
              </View>
              <Gwiazdki wartosc={w.jakosc} max={5} />
            </View>
          </View>
        );
      })}
      {wiersze.length > pokaz.length || wszyscy ? (
        <Pressable onPress={() => setWszyscy(!wszyscy)} accessibilityRole="button" style={[st.przyciskMaly, { marginTop: 10, minHeight: 44, alignItems: "center", justifyContent: "center" }]}>
          <Text style={st.przyciskMalyTekst}>{wszyscy ? "Pokaż tylko trenerów i sztab medyczny" : `Cały personel (${wiersze.length})`}</Text>
        </Pressable>
      ) : null}
    </Sekcja>
  );
}
