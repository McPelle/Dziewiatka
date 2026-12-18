import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { eksportujDoPliku, kopiujZapisDoSchowka, listaZapisow, listaZapisowZawodnika, type MetaZapisu, zapiszSlot } from "./zapis";
import { czyKarieraZawodnika } from "../engine/karieraZawodnika/wspolne";
import { CZCIONKA, K, st } from "./styl";
import { M } from "./motyw";
import { ArkuszEkranu } from "./ds/arkusz";
import { komunikat, potwierdz } from "./okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
export function kiedyTekst(ms: number): string {
  const d = new Date(ms);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`;
}

/** Okno „Zapisz grę”: nadpisz bieżący zapis, wybierz dowolny slot do nadpisania, nowy zapis albo eksport do pliku.
 *  To samo okno w karierze menedżera i zawodnika (sloty kariery zawodnika są osobne — ui/zapis). */
const lista0 = (s: StanGry) => (czyKarieraZawodnika(s) ? listaZapisowZawodnika() : listaZapisow());
export function ZapiszGre({ s, otwarte, onClose }: { s: StanGry; otwarte: boolean; onClose: () => void }) {
  const [lista, setLista] = useState<MetaZapisu[]>([]);
  const [trwa, setTrwa] = useState(false);
  useEffect(() => { if (otwarte) lista0(s).then(setLista); }, [otwarte]); // eslint-disable-line react-hooks/exhaustive-deps

  const zapisz = async (opcje: { nowy?: boolean; id?: string }) => {
    setTrwa(true);
    try {
      const m = await zapiszSlot(s, opcje);
      setLista(await lista0(s));
      komunikat(`✅ Zapisano: ${m.nazwa} · sezon ${m.sezon} (${kiedyTekst(m.kiedy)}).\nZnajdziesz go w menu głównym (${czyKarieraZawodnika(s) ? "„Wczytaj” kariery zawodnika" : "„Wczytaj grę”"}).`);
      onClose();
    } catch (e) {
      komunikat(e instanceof Error ? e.message : "Nie udało się zapisać.");
    } finally { setTrwa(false); }
  };
  const biezacy = lista.find((m) => m.id === s.slotId);

  return (
    <ArkuszEkranu widoczny={otwarte} onZamknij={onClose} wys="88%" kolumny={false} ikona="💾" nadtytul="Kariera" tytul="Zapisz grę" podtytul="Wybierz, gdzie zapisać bieżącą karierę.">

            {biezacy && (
              <Pressable disabled={trwa} onPress={() => zapisz({ id: biezacy.id })} style={[st.karta, { marginTop: 12, borderColor: M.akcent, borderWidth: 1 }]}>
                <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA }}>↻ Nadpisz bieżący zapis</Text>
                <Text style={st.maly}>{biezacy.nazwa} · sezon {biezacy.sezon} · {kiedyTekst(biezacy.kiedy)}</Text>
              </Pressable>
            )}
            <Pressable disabled={trwa} onPress={() => zapisz({ nowy: true })} style={[st.karta, { marginTop: 10 }]}>
              <Text style={{ color: K.zielony, fontWeight: "900", fontFamily: CZCIONKA }}>＋ Nowy zapis</Text>
              <Text style={st.maly}>Utwórz osobny slot (poprzednie zapisy zostają).</Text>
            </Pressable>

            {lista.filter((m) => m.id !== s.slotId).length > 0 && (
              <Text style={[st.naglowek, { marginTop: 16 }]}>Nadpisz inny zapis</Text>
            )}
            {lista.filter((m) => m.id !== s.slotId).map((m) => (
              <Pressable key={m.id} disabled={trwa}
                onPress={() => potwierdz(`Nadpisać zapis „${m.nazwa}” (sezon ${m.sezon}, ${kiedyTekst(m.kiedy)})? Tamten stan gry zostanie zastąpiony.`, () => zapisz({ id: m.id }))}
                style={[st.karta, st.wiersz, { marginTop: 8, justifyContent: "space-between" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: K.tekst, fontWeight: "800", fontFamily: CZCIONKA }}>{m.nazwa}</Text>
                  <Text style={st.maly}>{m.liga} · sezon {m.sezon}{m.trener ? ` · ${m.trener}` : ""}</Text>
                  <Text style={[st.maly, { fontSize: 10.5 }]}>{kiedyTekst(m.kiedy)}</Text>
                </View>
                <Text style={{ color: K.czerwony, fontWeight: "800" }}>Nadpisz</Text>
              </Pressable>
            ))}

            {Platform.OS === "web" && (
              <Pressable onPress={() => { const b = eksportujDoPliku(s); if (b) komunikat(b); }} style={[st.karta, { marginTop: 16 }]}>
                <Text style={{ color: K.niebieski, fontWeight: "900", fontFamily: CZCIONKA }}>⬇ Eksportuj do pliku</Text>
                <Text style={st.maly}>Na iPhonie otworzy się okno Udostępnij — wybierz „Zachowaj w Plikach”. Przeniesiesz go przez „Wczytaj grę → Importuj z pliku”.</Text>
              </Pressable>
            )}
            {Platform.OS === "web" && (
              <Pressable onPress={() => { kopiujZapisDoSchowka(s).then(komunikat).catch(() => komunikat("Nie udało się skopiować — spróbuj eksportu do pliku.")); }} style={[st.karta, { marginTop: 10 }]}>
                <Text style={{ color: K.niebieski, fontWeight: "900", fontFamily: CZCIONKA }}>📋 Kopiuj zapis do schowka</Text>
                <Text style={st.maly}>Zapas, gdy plik nie chce się zapisać: wklej tekst np. do Notatek, a w nowej grze użyj „Wklej zapis ze schowka”.</Text>
              </Pressable>
            )}
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 16 }]} onPress={onClose}>
              <Text style={st.przyciskTekst}>Zamknij</Text>
            </Pressable>
    </ArkuszEkranu>
  );
}
