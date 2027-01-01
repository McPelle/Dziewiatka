// Ustawienia → Grafika: jakość obrazu 3D — Auto / Słaby / Średni / Wysoki / 4K (fundament 4K, łatka 2.1.18). Bez three.js.
// Ta sama karta w hubie „Więcej” menedżera i w „Świecie” kariery zawodnika (UstawieniaGrafiki) — identycznie w 4 karierach.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { K, st } from "../styl";
import { ostatniRestart } from "../stabilnosc/czarnaSkrzynka";
import { PARAMETRY, PROFILE, profilAktywny, ustawienieProfilu, ustawUstawienieProfilu, type UstawienieProfilu } from "./profil";

const OPCJE: { v: UstawienieProfilu; t: string }[] = [{ v: "auto", t: "Auto" }, ...PROFILE.map((p) => ({ v: p, t: PARAMETRY[p].etykieta }))];

/** 2.3.0: co się stało, gdy gra sama się zamknęła (ostatnie 3 dni) — gracz widzi miejsce i godzinę, może je podać w zgłoszeniu. */
export function opisZamkniecia(teraz = Date.now()): string | null {
  const r = ostatniRestart(); if (!r?.nieoczekiwany || teraz - r.kiedy > 3 * 86_400_000) return null;
  const d = new Date(r.kiedy), dwa = (n: number) => String(n).padStart(2, "0"), p = r.poprzednia;
  const gdzie = [p?.ekran ? `ekran „${p.ekran}”` : null, p?.zakladka ? `zakładka „${p.zakladka.replace(/^kz:/, "")}”` : null].filter(Boolean).join(", ");
  return `Ostatnie nagłe zamknięcie: ${dwa(d.getDate())}.${dwa(d.getMonth() + 1)}, ${dwa(d.getHours())}:${dwa(d.getMinutes())}${gdzie ? ` (${gdzie})` : ""}. Najczęściej telefonowi zabrakło pamięci — pomaga niższa jakość obrazu.`;
}

/** Opis profilu dla gracza (bez szczegółów technicznych urządzenia). */
export function opisProfilu(): string {
  const a = profilAktywny(), p = PARAMETRY[a.profil];
  const tekst = p.teksturaMaks >= 4096 ? "tekstury do 4096 px (4K)" : `tekstury do ${p.teksturaMaks} px`;
  const cien = p.cienie ? `cienie ${p.cienie} px` : "bez cieni z mapy (cienie kontaktowe)";
  return `${a.reczny ? "Wybrany" : "Automatycznie"}: ${p.etykieta} — ${tekst}, ${cien}, ${p.fpsCel} kl./s${a.reczny ? "" : `. ${a.powod.charAt(0).toUpperCase()}${a.powod.slice(1)}`}.`;
}

export function UstawieniaProfilu({ poZmianie }: { poZmianie?: () => void }) {
  const [ust, setUst] = useState<UstawienieProfilu>(ustawienieProfilu());
  const [, odswiez] = useState(0);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 8 }}>
      <Text style={st.tekst}>Jakość obrazu 3D</Text>
      <Text style={st.maly}>„Auto” dobiera jakość do urządzenia i sam ją obniża, gdy obraz przestaje być płynny (i podnosi, gdy jest zapas). 4K: tekstury murawy, strojów, herbów i banerów w 4K, pełna rozdzielczość ekranu. Zmiana działa od następnej sceny 3D.</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }} accessibilityRole="radiogroup" accessibilityLabel="Jakość obrazu 3D">
        {OPCJE.map((o) => (
          <Pressable key={o.v} accessibilityRole="radio" accessibilityState={{ checked: ust === o.v }} onPress={() => { ustawUstawienieProfilu(o.v); setUst(o.v); odswiez((n) => n + 1); poZmianie?.(); }}
            style={{ flexGrow: 1, minWidth: 58, minHeight: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, backgroundColor: ust === o.v ? K.zielony : K.karta2 }}>
            <Text style={[st.tekst, { fontSize: 13, color: ust === o.v ? "#0b1a10" : undefined /* 2.1.24: jak UstawieniaRenderera — ciemny napis na zieleni (biały 1,92:1, ten 9,6:1, WCAG AA) */ }]}>{o.t}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[st.maly, { marginTop: 6 }]}>{opisProfilu()}</Text>
      {opisZamkniecia() ? <Text style={[st.maly, { marginTop: 6 }]} selectable>{opisZamkniecia()}</Text> : null}
    </View>
  );
}
