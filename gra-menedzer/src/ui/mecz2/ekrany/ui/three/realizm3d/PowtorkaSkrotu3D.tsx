// KOPIA dla nowego meczu — powstaje z src/ui/three/realizm3d/PowtorkaSkrotu3D.tsx (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// Powtórka 3D skrótu z zapisanego meczu (Terminarz → Analiza meczu → „🎬 3D”): nowa scena meczu (MeczGrany3D, sesja 4 — ta sama
// co w meczu na żywo; stara Mecz3D tylko zapasem po błędzie WebGL) z prawdziwymi składami
// z analizy (kto zagrał), tor piłki z MomentSkrotu.sek odtwarzany jako powtórka akcji (bez rozgrywania minut).
// Mecz-atrapa: rozpocznijMeczNaZywo (stroje, kapitanowie, obsada) + składy z analizy; min ≠ 0 — bez wyjścia z tunelu.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../../../../../engine/types";
import type { AnalizaMeczu, MomentSkrotu } from "../../../../../../engine/realizmMeczu/typy";
import { rozpocznijMeczNaZywo } from "../../../../../../engine/meczNaZywo";
import { dobierzStroje } from "../../../../../strojeDane";
import { zKompletemSedziow } from "../../../../../three/strojSedziego3d";
import { lekkaGrafika } from "../../../../../leniwe/grafika";
import { Mecz3D, type PowtorkaAkcji, type Ustawienia3D } from "../../../../../three/Mecz3D";
import { MeczGrany3D } from "../../leniwe/trojwymiar";
import { kolegiumZWoj } from "../../../../../../engine/generatorSedziow/stroje";

export function PowtorkaSkrotu3D({ s, a, moment, onZamknij }: { s: StanGry; a: AnalizaMeczu; moment: MomentSkrotu; onZamknij: () => void }) {
  const m = useMemo(() => {
    if (!s.kluby[a.dom] || !s.kluby[a.gosc]) return null;
    try {
      const mm = rozpocznijMeczNaZywo(s, a.dom, a.gosc);
      for (const [sd, ids] of [["dom", a.zagrali?.dom], ["gosc", a.zagrali?.gosc]] as const) {
        const xi = (ids ?? []).filter((id) => s.zawodnicy[id]).slice(0, 11); if (xi.length >= 7) { mm[sd].naBoisku = xi; mm[sd].start = [...xi]; mm[sd].zagrali = [...xi]; mm[sd].lawka = mm[sd].lawka.filter((x) => !xi.includes(x)); }
      }
      mm.min = Math.max(1, parseInt(moment.min, 10) || 1); mm.gd = a.gd; mm.gg = a.gg; mm.losowanie = undefined; mm.komentarz = [];
      if (mm.min > 45) mm.polowa = 2;
      return mm;
    } catch { return null; }
  }, [a, moment]);
  const stroje = useMemo(() => zKompletemSedziow(dobierzStroje(s.kluby[a.dom], s.kluby[a.gosc], a.dom === s.mojKlub ? "dom" : "gosc"), s.ligi[(m?.poziom ?? 1) - 1]?.nazwa ?? "", m?.poziom ?? 1, m?.puchar?.nazwa ?? (/puchar|liga (mistrz|europy|konferencji)/i.test(a.nazwa ?? "") ? a.nazwa : undefined), false, kolegiumZWoj(s.kluby[a.dom]?.woj), s.sezon), [a, m]);
  const ust: Ustawienia3D = useMemo(() => ({ noc: false, pogoda: /deszcz/i.test(a.pogoda ?? "") ? "deszcz" : /śnieg/i.test(a.pogoda ?? "") ? "snieg" : /mgła/i.test(a.pogoda ?? "") ? "mgla" : "slonce", widzowie: Math.round((s.kluby[a.dom]?.pojemnosc ?? 1000) * 0.6), lekka: lekkaGrafika() }), [a]);
  const [powt, setPowt] = useState<PowtorkaAkcji | null>(() => (moment.sek?.length ? { sek: moment.sek.map((p) => ({ ...p })), id: 1 } : null));
  const [blad, setBlad] = useState(false);
  const [stara, setStara] = useState(false); // zapas: stara scena po błędzie nowej (WebGL, utrata kontekstu)
  if (!m || !moment.sek?.length) return null;
  return (
    <View style={{ marginVertical: 8 }}>
      {blad ? <Text style={{ color: "#bbb", fontSize: 12 }}>Ten telefon nie wyświetli powtórki 3D.</Text>
        : !stara ? <View style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 8, overflow: "hidden" }}>
          <MeczGrany3D key={powt?.id ?? 0} bezPowloki s={s} m={m} stroje={stroje} tempo={1} pogoda={ust.pogoda as "slonce" | "deszcz" | "snieg" | "mgla"} widzowie={ust.widzowie}
            powtorkaAkcji={powt ? { sek: powt.sek, id: powt.id } : undefined} onBlad={() => setStara(true)} /></View>
        : <Mecz3D s={s} m={m} wersja={0} predkosc={1} kamera="auto" ust={ust} stroje={stroje} powtorkaAkcji={powt} spiker={false} onKoniecSekwencji={() => undefined} onPowtorka={() => undefined} onBlad={() => setBlad(true)} />}
      <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
        <Pressable onPress={() => setPowt({ sek: moment.sek!.map((p) => ({ ...p })), id: Date.now() })} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: "#24324a" }}><Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>↻ Jeszcze raz</Text></Pressable>
        <Pressable onPress={onZamknij} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: "#3a2430" }}><Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>✕ Zamknij</Text></Pressable>
      </View>
    </View>
  );
}
