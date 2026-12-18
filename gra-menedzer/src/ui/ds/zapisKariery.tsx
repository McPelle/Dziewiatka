// Zapis kariery — JEDEN klocek dla kariery menedżera („Więcej”: Wiecej.tsx) i kariery zawodnika („Więcej”: KarieraZawodnika.tsx),
// łatka 2.1.9: „⚡ Szybki zapis” (nadpisuje zapis tej kariery), „Zapisz jako…” (slot / nowy / plik — okno ZapiszGre) i zielony
// pasek „✓ Zapisano: …” w motywie gry (bez systemowych okienek). Zapis kariery zawodnika trafia do jej własnych slotów (ui/zapis).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { zapiszSlot } from "../zapis";
import { ZapiszGre } from "../ZapiszGre";
import { Ikona } from "../Ikona";
import { CZCIONKA, cien, G, K, st, web } from "../styl";
import { M, akcentA } from "../motyw";

export function PasekZapisu({ s }: { s: StanGry }) {
  const [oknoZapisu, setOknoZapisu] = useState(false);
  const [trwa, setTrwa] = useState(false);
  // baner informacji zwrotnej w motywie (zamiast blokującego okienka)
  const [info, setInfo] = useState<{ t: string; blad?: boolean } | null>(null);
  const pokazInfo = (t: string, blad?: boolean) => { setInfo({ t, blad }); setTimeout(() => setInfo((x) => (x?.t === t ? null : x)), 3500); };
  return (
    <>
    <View style={{ flexDirection: "row", gap: 8, marginHorizontal: 12, marginTop: 10 }}>
          <Pressable
            accessibilityRole="button" accessibilityLabel="Szybki zapis" disabled={trwa}
            onPress={async () => {
              if (trwa) return; setTrwa(true);
              try { const m = await zapiszSlot(s); pokazInfo(`✓ Zapisano: ${m.nazwa} · sezon ${m.sezon}`); }
              catch (e) { pokazInfo(e instanceof Error ? e.message : "Nie udało się zapisać.", true); }
              finally { setTrwa(false); }
            }}
            style={({ pressed }) => [st.przyciskDrugi, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, borderColor: akcentA(0.55), opacity: pressed ? 0.9 : 1 }]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}><Ikona nazwa="blyskawica" rozmiar={16} kolor={M.akcent} /><Text style={st.przyciskDrugiTekst}>Szybki zapis</Text></View>
            <Text style={{ color: K.szary, fontSize: 11, textAlign: "center", fontFamily: CZCIONKA }}>{s.slotId ? "nadpisuje zapis tej kariery" : "tworzy zapis tej kariery"}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button" accessibilityLabel="Zapisz jako" onPress={() => setOknoZapisu(true)}
            style={({ pressed }) => [{ flex: 1, backgroundColor: M.akcent, borderRadius: 14, paddingVertical: 14, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.9 : 1, ...cien, ...web({ backgroundImage: G.zloto, boxShadow: "0 4px 0 #9c6a07, 0 10px 18px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.7)", transform: pressed ? "translateY(3px)" : "none" }) }]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Ikona nazwa="dyskietka" rozmiar={17} kolor={K.naZlocie} /><Text style={{ color: K.naZlocie, fontSize: 15, fontWeight: "900", fontFamily: CZCIONKA }}>Zapisz jako…</Text></View>
            <Text style={{ color: K.naZlocie, fontSize: 10.5, fontFamily: CZCIONKA }}>wybierz slot / nowy / plik</Text>
          </Pressable>
        </View>
        {info && <View style={{ marginHorizontal: 12, marginTop: 8, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: info.blad ? K.czerwony : K.zielony, backgroundColor: info.blad ? "rgba(255,100,112,0.12)" : "rgba(63,212,127,0.12)" }}>
          <Text style={[st.maly, { color: info.blad ? K.czerwony : K.zielony, fontWeight: "700" }]}>{info.t}</Text>
        </View>}
        <ZapiszGre s={s} otwarte={oknoZapisu} onClose={() => setOknoZapisu(false)} />
    </>
  );
}
