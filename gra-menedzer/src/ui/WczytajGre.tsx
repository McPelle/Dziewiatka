import { komunikat, potwierdz } from "./okna";
import { BelkaEkranu } from "./ds/naglowki";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import type { Klub, StanGry } from "../engine/types";
import { Herb } from "./Herb";
import { importujZPliku, wklejZapisZeSchowka, listaZapisow, powodOdmowyWczytania, usunSlot, wczytaj as wczytajAuto, wczytajSlot, listaZapisowZawodnika, wczytajKarieraZawodnika, wczytajSlotZawodnika, usunSlotZawodnika, listaAutozapisowGry, wczytajAutozapis, eksportujSlot, type MetaZapisu } from "./zapis";
import type { MetaAutozapisu } from "./zapisOdporny"; // P117: autozapisy z rotacją
import { CZCIONKA, K, st } from "./styl";
import { KartaWyboru } from "./ds/ekranyGry";
import { TytulSekcji } from "./ds/ekrany";
import { PustyStan } from "./komponenty";
import { CIEN, GRAD, KOL, ODST, PROM, WEB } from "./ds/tokeny";
import { kaskada } from "./ds/ruch";

function nazwaKZ(s: StanGry): string {
  const z = s.karieraZawodnika ? s.zawodnicy?.[s.karieraZawodnika.zawodnikId] : undefined;
  return z ? `${z.imie} ${z.nazwisko}` : "Kariera zawodnika";
}
function kiedyTekst(ms: number): string {
  const d = new Date(ms);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`;
}

/** Wczytywanie zapisów. `tryb` (2.0.0): kariera menedżera i kariera zawodnika mają osobne autozapisy i sloty (ui/zapis.ts);
 *  import z pliku / schowka przyjmuje zapis dowolnego trybu — App.tsx kieruje go wg czyKarieraZawodnika. */
export function WczytajGre({ onWczytaj, onWstecz, tryb = "menedzer" }: { onWczytaj: (s: StanGry) => void; onWstecz: () => void; tryb?: "menedzer" | "zawodnik" }) {
  const kz = tryb === "zawodnik";
  const [lista, setLista] = useState<MetaZapisu[] | null>(null);
  const [auto, setAuto] = useState<StanGry | null>(null);
  const [pierscien, setPierscien] = useState<MetaAutozapisu[]>([]);
  const odswiez = () => (kz ? listaZapisowZawodnika() : listaZapisow()).then(setLista);
  useEffect(() => { odswiez(); listaAutozapisowGry(kz).then(setPierscien, () => setPierscien([])); (kz ? wczytajKarieraZawodnika() : wczytajAuto()).then(setAuto, () => setAuto(null)); }, [kz]);
  const importuj = () => importujZPliku().then(onWczytaj).catch((e) => komunikat(e instanceof Error ? e.message : "Błąd importu."));
  const wklej = () => wklejZapisZeSchowka().then(onWczytaj).catch((e) => komunikat(e instanceof Error ? e.message : "Błąd wklejania."));

  const usun = (m: MetaZapisu) => potwierdz(`Usunąć zapis „${m.nazwa}”? Tego nie da się cofnąć.`, async () => { await (kz ? usunSlotZawodnika(m.id) : usunSlot(m.id)); odswiez(); }, "Usuń");
  const wczytaj = async (m: MetaZapisu) => {
    const s = await (kz ? wczytajSlotZawodnika(m.id) : wczytajSlot(m.id)).catch(() => null);
    if (s) onWczytaj(s);
    else komunikat(powodOdmowyWczytania() ?? `Nie udało się wczytać zapisu „${m.nazwa}” — plik zapisu jest uszkodzony albo niekompletny.`);
  };

  const wczytajAuto2 = async (a: MetaAutozapisu) => {
    const s = await wczytajAutozapis(a.nr, kz).catch(() => null);
    if (s) onWczytaj(s); else komunikat(powodOdmowyWczytania() ?? "Nie udało się wczytać tego autozapisu.");
  };
  const eksport = async (m: MetaZapisu) => { const e = await eksportujSlot(m.id, kz).catch(() => "Eksport nieudany."); if (e) komunikat(e); };

  return (
    <View style={st.ekran}>
      <BelkaEkranu tytul={kz ? "Wczytaj zawodnika" : "Wczytaj grę"} nadtytul={kz ? "Kariera zawodnika" : "Kariera menedżera"} ikona="💾" podtytul="Autozapis, zapisy w slotach i import z pliku" onWstecz={onWstecz} />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 4, paddingBottom: 40 }}>
        {auto && auto.kluby?.[auto.mojKlub] ? (<>
          <TytulSekcji tytul="Ostatnia gra" />
          <KartaWyboru wyrozniona znak={<Herb klub={auto.kluby[auto.mojKlub]} rozmiar={42} />} tytul={kz ? nazwaKZ(auto) : auto.kluby[auto.mojKlub].nazwa} podtytul={`${kz ? `${auto.kluby[auto.mojKlub].nazwa} · ` : ""}Autozapis · sezon ${auto.sezon}`}
            akcja="Kontynuuj ›" etykieta={`Kontynuuj autozapis: ${auto.kluby[auto.mojKlub].nazwa}`} onPress={() => onWczytaj(auto)} />
        </>) : null}
        {pierscien.length ? (<>
          <TytulSekcji tytul="Wcześniejsze autozapisy" licznik={pierscien.length} />
          {pierscien.map((a, i) => (
            <KartaWyboru key={a.nr} ikona="dyskietka" indeks={i} tytul={a.nazwa} podtytul={`${a.liga ? `${a.liga} · ` : ""}sezon ${a.sezon}${a.dzien ? ` · dzień gry ${a.dzien}` : ""} · zapisano ${kiedyTekst(a.kiedy)}`}
              akcja="Wczytaj ›" etykieta={`Wczytaj autozapis z ${kiedyTekst(a.kiedy)}`} onPress={() => wczytajAuto2(a)} />
          ))}
        </>) : null}
        {Platform.OS === "web" && (<>
          <TytulSekcji tytul="Z innego urządzenia" />
          <KartaWyboru ikona="dokument" tytul="Importuj z pliku" indeks={1} onPress={importuj}
            podtytul="Zapis wyeksportowany wcześniej. Na iPhonie wybierz plik w „Przeglądaj” (Pliki / iCloud Drive / Pobrane)." />
          <KartaWyboru ikona="schowek" tytul="Wklej zapis ze schowka" indeks={2} onPress={wklej}
            podtytul="Skopiuj cały tekst pliku zapisu (np. z Plików lub Notatek) i dotknij tutaj." />
        </>)}
        <TytulSekcji tytul="Zapisane gry" licznik={lista?.length ?? undefined} />
        {lista === null ? null : lista.length === 0 ? (
          <View style={[st.karta, { paddingVertical: 14 }]}>
            <PustyStan ikona="dyskietka" tytul="Brak zapisów" podpowiedz={kz ? "Zacznij karierę zawodnika i użyj „Zapisz” w belce ekranu, aby utworzyć zapis." : "Zacznij nową karierę i użyj „Zapisz grę” w menu Więcej, aby utworzyć zapis."} />
          </View>
        ) : (
          lista.map((m, i) => (
            <View key={m.id} style={{ flexDirection: "row", alignItems: "center", marginHorizontal: ODST.m, marginTop: ODST.s, paddingVertical: ODST.s + 2, paddingLeft: ODST.m, paddingRight: ODST.s, borderRadius: PROM.l, borderWidth: 1, borderColor: KOL.linia, backgroundColor: KOL.pow1, ...CIEN[1],
              ...(WEB ? { backgroundColor: "rgba(14,24,38,0.97)", backgroundImage: GRAD.karta } as object : {}), ...kaskada(i + 3, 30) }}>
              <View style={{ marginRight: 12 }}><Herb klub={{ nazwa: m.nazwa } as Klub} rozmiar={40} /></View>
              <Pressable onPress={() => wczytaj(m)} accessibilityRole="button" accessibilityLabel={`Wczytaj ${m.nazwa}`} style={{ flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center" }}>
                <Text numberOfLines={1} style={{ color: K.tekst, fontSize: 15.5, fontWeight: "800", fontFamily: CZCIONKA }}>{m.nazwa}</Text>
                <Text numberOfLines={1} style={{ color: K.szary, fontSize: 12, marginTop: 1, fontFamily: CZCIONKA }}>{m.liga} · sezon {m.sezon}{m.trener ? ` · ${m.trener}` : ""}</Text>
                <Text style={{ color: K.szary, fontSize: 10.5, opacity: 0.8, marginTop: 1, fontFamily: CZCIONKA }}>Zapisano {kiedyTekst(m.kiedy)}</Text>
              </Pressable>
              <Pressable onPress={() => wczytaj(m)} style={({ pressed }) => [{ backgroundColor: K.akcent, borderRadius: 11, paddingHorizontal: 13, minHeight: 44, justifyContent: "center", marginLeft: 8, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
                <Text style={{ color: K.naZlocie, fontWeight: "900", fontSize: 13, fontFamily: CZCIONKA }}>Wczytaj</Text>
              </Pressable>
              {Platform.OS === "web" ? (
                <Pressable onPress={() => eksport(m)} accessibilityRole="button" accessibilityLabel={`Eksportuj zapis ${m.nazwa} do pliku`} style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", marginLeft: 8, borderWidth: 1, borderColor: KOL.linia, opacity: pressed ? 0.6 : 1 }]}>
                  <Text style={{ color: K.tekst, fontSize: 16, fontWeight: "900" }}>⤓</Text>
                </Pressable>) : null}
              <Pressable onPress={() => usun(m)} accessibilityLabel={`Usuń zapis ${m.nazwa}`} style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", marginLeft: 8, borderWidth: 1, borderColor: "rgba(255,100,112,0.45)", opacity: pressed ? 0.6 : 1 }]}>
                <Text style={{ color: K.czerwony, fontSize: 16, fontWeight: "900" }}>✕</Text>
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
