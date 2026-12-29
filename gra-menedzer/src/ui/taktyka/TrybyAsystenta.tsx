// Tryby asystenta AUTO na ekranie składu (generatorTaktyki/tryby.ts): Auto, Najmocniejszy, Rotacja, Młodzież, Pod rywala,
// Oszczędzanie. Każdy przycisk przygotowuje CAŁĄ drużynę (skład, ławka, formacja, role i zadania, instrukcje, SFG, plany
// na wynik i zmiany) wg przepisów meczu i włącza AUTO w tym trybie; pod spodem — co asystent zmienił (z odprawy).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { TRYBY, TRYBY_LISTA, zastosujTryb, type TrybAsystenta } from "../../engine/generatorTaktyki";
import type { StanGry } from "../../engine/types";
import { CZCIONKA, K, st } from "../styl";
import { M } from "../motyw";
import { DlaczegoPrzepisu } from "../DlaczegoPrzepisu";

export function TrybyAsystenta({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const t = s.taktyka;
  const [info, setInfo] = useState<{ tytul: string; zdania: string[]; blad?: boolean } | null>(null);
  const akt: TrybAsystenta | null = t.auto ? t.asystent?.tryb ?? "auto" : null;
  // Łatka 1.3 (klikacz: „martwy” przycisk Rotacja na słabym Androidzie): plan asystenta liczy się kilkaset ms na wolnym
  // telefonie — najpierw natychmiastowa odpowiedź („przygotowuje…”), plan w następnej klatce; po nim — ile zmian w jedenastce.
  const [pracuje, setPracuje] = useState<TrybAsystenta | null>(null);
  const wybierz = (tr: TrybAsystenta) => {
    if (pracuje) return;
    setPracuje(tr); setInfo({ tytul: `${TRYBY[tr].nazwa}: asystent przygotowuje skład…`, zdania: [] });
    setTimeout(() => {
      const przed = new Set(s.taktyka.sklad);
      const p = zastosujTryb(s, tr, true);
      if (!p) setInfo({ tytul: "Asystent nie może teraz przygotować planu.", zdania: [], blad: true });
      else if (!p.poprawny) setInfo({ tytul: `Plan niezgodny z przepisami: ${p.bledy.join(", ")}.`, zdania: [], blad: true });
      else {
        const zmian = s.taktyka.sklad.filter((id) => !przed.has(id)).length;
        const zmiany = zmian === 0 ? "jedenastka bez zmian" : `${zmian} ${zmian === 1 ? "zmiana" : zmian < 5 ? "zmiany" : "zmian"} w jedenastce`;
        // łatka 1.5 (#76): tryb ustawia drużynę od A do Z — jedno zdanie o tym, co poza jedenastką przygotował asystent
        const nzw = (id?: string | null) => (id && s.zawodnicy[id] ? s.zawodnicy[id].nazwisko : null);
        const opaska = nzw(p.opaska), karne = nzw(p.sfg.karne[0]), rozne = nzw(p.sfg.rozneLewa ?? p.sfg.rozneP);
        const calosc = [`ławka ${p.lawka.length}`, opaska && `opaska: ${opaska}`, karne && `karne: ${karne}`, rozne && `rożne: ${rozne}`, p.planZmian.length ? `plan zmian: ${p.planZmian.length}` : null].filter(Boolean).join(" · ");
        setInfo({ tytul: `${TRYBY[tr].nazwa}: ${p.formacja} · ${zmiany}`, zdania: [calosc, ...(p.odprawa?.zmiany ?? []).slice(0, 4)] });
      }
      setPracuje(null); odswiez();
    }, 30);
  };
  return (
    <View style={{ marginTop: 8 }}>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 6 }]}>
        {TRYBY_LISTA.map((tr) => (
          <Pressable key={tr} onPress={() => wybierz(tr)} accessibilityRole="button" accessibilityState={{ selected: akt === tr }}
            style={[st.przyciskMaly, { minHeight: 40, justifyContent: "center" }, akt === tr && { borderColor: M.akcent }]}>
            <Text style={[st.przyciskMalyTekst, akt === tr && { color: M.akcent }]}>{TRYBY[tr].krotko}{pracuje === tr ? " …" : akt === tr ? " ✓" : ""}</Text>
          </Pressable>
        ))}
      </View>
      {info && (
        <View style={{ marginTop: 6 }}>
          <Text style={{ fontFamily: CZCIONKA, color: info.blad ? K.czerwony : M.akcent, fontSize: 12.5, fontWeight: "800" }}>{info.tytul}</Text>
          {info.blad ? <DlaczegoPrzepisu key={info.tytul} tekst={info.tytul} /> : null}
          {info.zdania.map((z, i) => <Text key={i} style={[st.maly, { fontSize: 12, marginTop: 2 }]}>• {z}</Text>)}
        </View>
      )}
    </View>
  );
}
