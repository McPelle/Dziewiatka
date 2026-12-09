// Sekcja „Gdzie stanie trybuna” w oknie projektu: stadion 3D z podświetlonym duchem nowej bryły (przesuwanie palcem w scenie)
// i plan 2D z góry (przesuwanie, obrót dwoma palcami / przyciskami, przyciąganie do boku). Walidacja kolizji wspólna
// (engine/ukladTrybun.ts): w 3D z rzeczywistych obrysów trybun sceny, bez 3D — z typowego układu wg pojemności.
import { TekstZIkona } from "../Ikona";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import type { Klub, StanGry } from "../../engine/types";
import type { ProjektTrybuny } from "../../engine/projektTrybuny";
import { domyslnaPozycja, obrysyIstniejacych, walidujPozycje, wymiaryTrybuny, type PozycjaTrybuny, type Prostokat, type Walidacja } from "../../engine/ukladTrybun";
import { Stadion3DWidok } from "../leniwe/trojwymiar";
import { grafika3D } from "../leniwe/grafika";
import { PlanDucha } from "./PlanDucha";
import { K, st } from "../styl";
import { M, akcentA } from "../motyw";

export function stanUkladu(klub: Klub, p: ProjektTrybuny, miejsca: number, obrysy3d: Prostokat[] | null, rozbudowa = false): { poz: PozycjaTrybuny; w: ReturnType<typeof wymiaryTrybuny>; istniejace: Prostokat[]; wal: Walidacja } {
  const w = wymiaryTrybuny(miejsca, p.konstrukcja);
  const zbud = (klub.trybuny ?? []).filter((t) => t.poz).map((t) => ({ miejsca: t.miejsca, konstrukcja: t.konstrukcja, poz: t.poz }));
  const istniejace = obrysy3d?.length ? [...obrysy3d, ...obrysyIstniejacych(0, zbud)] : obrysyIstniejacych(klub.pojemnosc, zbud);
  const poz = p.poz ?? domyslnaPozycja(p.strona, w, istniejace, rozbudowa);
  return { poz, w, istniejace, wal: walidujPozycje(poz, w, istniejace, rozbudowa) };
}

export function LokalizacjaTrybuny({ s, klub, p, miejsca, rozbudowa = false, ustaw, onWalidacja }: { s: StanGry; klub: Klub; p: ProjektTrybuny; miejsca: number; /** dostawka / rozbudowa istniejącej trybuny (wolno nachodzić na trybuny) */ rozbudowa?: boolean; ustaw: (poz: PozycjaTrybuny) => void; onWalidacja: (w: Walidacja) => void }) {
  const moze3D = Platform.OS === "web" && grafika3D();
  const [tryb, setTryb] = useState<"3d" | "2d">(moze3D ? "3d" : "2d");
  const [obrysy3d, setObrysy3d] = useState<Prostokat[] | null>(null);
  const u = stanUkladu(klub, p, miejsca, obrysy3d, rozbudowa);
  useEffect(() => { if (!p.poz) ustaw(u.poz); }, [p.poz == null, p.strona]);
  useEffect(() => { onWalidacja(u.wal); }, [u.wal.ok, u.wal.bledy.join("|"), u.wal.uwagi.join("|")]);
  const duch = useMemo(() => ({ cx: u.poz.x, cz: u.poz.z, rot: u.poz.rot, dl: u.w.dl, gl: u.w.gl, wys: u.w.wys, rzedy: u.w.rzedy, ok: u.wal.ok, dach: p.zadaszenie !== "brak", kolor: p.kolor1 }), [u.poz.x, u.poz.z, u.poz.rot, u.w.dl, u.w.gl, u.w.wys, u.wal.ok, p.zadaszenie, p.kolor1]);
  const przyciagnij = () => ustaw(domyslnaPozycja(p.strona, u.w, u.istniejace, rozbudowa));
  useEffect(() => { if (obrysy3d?.length && !u.wal.ok) przyciagnij(); }, [obrysy3d]); // rzeczywiste trybuny ze sceny 3D → przesuń ducha na wolne miejsce
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Gdzie stanie trybuna</Text>
      {moze3D && (
        <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
          {(["3d", "2d"] as const).map((t) => (
            <Pressable key={t} onPress={() => setTryb(t)} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: tryb === t ? M.akcent : K.linia, backgroundColor: tryb === t ? akcentA(0.12) : K.karta2 }}>
              <Text style={{ color: tryb === t ? M.akcent : K.tekst, fontSize: 12, fontWeight: "700" }}>{t === "3d" ? "🏟 Stadion 3D" : "🗺 Plan z góry"}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {tryb === "3d" && moze3D ? (
        <View style={{ marginTop: 6 }}>
          <Stadion3DWidok s={s} swiat={s} klub={klub} wysokosc={260} duch={duch} onPrzesunDucha={(x, z) => ustaw({ ...u.poz, x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2 })} onObrysy={setObrysy3d} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6, justifyContent: "center" }}>
            {([["⟲ 15°", 15], ["5° ⟳", -5], ["15° ⟳", -15]] as [string, number][]).map(([t, d]) => <Pressable key={t} onPress={() => ustaw({ ...u.poz, rot: u.poz.rot + d })} style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>{t}</Text></Pressable>)}
            <Pressable onPress={przyciagnij} style={st.przyciskMaly}><TekstZIkona tekst={`🧲 Do boku`} styl={st.przyciskMalyTekst} /></Pressable>
          </View>
          <Text style={[st.maly, { color: K.szary, textAlign: "center", marginTop: 2 }]}>Złap podświetloną bryłę palcem i przesuń · zielona = miejsce wolne, czerwona = kolizja</Text>
          {u.wal.bledy.map((b, i) => <Text key={i} style={[st.maly, { color: K.czerwony, marginTop: 2 }]}>⛔ {b}</Text>)}
          {u.wal.uwagi.map((x, i) => <Text key={"u" + i} style={[st.maly, { color: M.akcent, marginTop: 2 }]}>ℹ {x}</Text>)}
        </View>
      ) : (
        <View style={{ marginTop: 6 }}>
          <PlanDucha poz={u.poz} w={u.w} istniejace={u.istniejace} wal={u.wal} ustaw={ustaw} kolor1={p.kolor1} kolor2={p.kolor2} przyciagnij={przyciagnij} />
        </View>
      )}
    </View>
  );
}
