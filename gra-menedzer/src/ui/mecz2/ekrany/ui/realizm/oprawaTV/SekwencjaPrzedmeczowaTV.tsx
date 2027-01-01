// KOPIA dla nowego meczu — powstaje z src/ui/realizm/oprawaTV/SekwencjaPrzedmeczowaTV.tsx (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// Sekwencja grafik przed pierwszym gwizdkiem (spec. 3.1, różnica 5): opener (stinger z logo rozgrywek) → zapowiedź meczu →
// skład gospodarzy → skład gości → rezerwowi i trenerzy → sędziowie. Wersja skromna (stream): zapowiedź i statyczna plansza
// „SKŁADY”. Telefon: nic. Nakładka (Modal) na cały ekran (pion i poziom), stuknięcie — następna plansza, „Pomiń” — koniec.
// Każda plansza wchodzi (kaskada) i wychodzi (zanik + przesunięcie); pokazywana RAZ na mecz.
import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Modal, Pressable, Text, View, type LayoutChangeEvent } from "react-native";
import { planszaSedziowTV, planszaSkladuTV, profilOprawyTV, type PlanszaSkladuTV } from "../../../../../../engine/realizmMeczu/oprawaTV";
import { rgba, type OprawaRozgrywek } from "../../../../../../engine/realizmMeczu/oprawaRozgrywek";
import { CZCIONKA } from "../../../../../styl";
import { PlanszaRezerwowychTV, PlanszaSedziowTVKarta, StingerTV, ZapowiedzMeczuTV } from "../../../../../realizm/oprawaTV/ElementyTV";
import { PlanszaListySkladowTV, PlanszaSkladuTV as PlanszaSkladu, type KomplecikTV } from "../../../../../realizm/oprawaTV/PlanszaSkladuTV";
import { NATYWNIE } from "../../../../../realizm/oprawaTV/wspolne";
import type { MeczLive } from "../../../../../../engine/meczNaZywo";
import type { StanGry } from "../../../../../../engine/types";
import type { KoszulkaTV } from "../../../../../../engine/realizmMeczu/oprawaTV";
import { czyKadry } from "../../../../../transmisja/kadry/dane";
import { ekranSkladow } from "../../../../silnik/obraz/EkranSkladow";
import { KrokOtwarciaKadr, czasKrokuKadr, krokiOtwarciaKadr, type KrokOtwarcia } from "../../../../../transmisja/kadry/KadryTV";

const POKAZANE = new WeakSet<object>();
type Krok = "opener" | "zapowiedz" | "dom" | "gosc" | "rezerwowi" | "sedziowie" | "lista";
const CZAS: Record<Krok, number> = { opener: 1100, zapowiedz: 6000, dom: 11000, gosc: 11000, rezerwowi: 7000, sedziowie: 6000, lista: 9000 };

/** Komplety meczu (StrojeMeczu ze strojeDane) → koszulki planszy. */
type StrojeSekwencji = { dom: { pole: KoszulkaTV; br: KoszulkaTV }; gosc: { pole: KoszulkaTV; br: KoszulkaTV } };

export function SekwencjaPrzedmeczowaTV({ s, m, o, stroje, sedzia, onKoniec }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; stroje?: StrojeSekwencji; sedzia?: string; onKoniec?: () => void }) {
  const p = useMemo(() => profilOprawyTV(o, s.sezon), [o]);
  const [koniec, setKoniec] = useState(() => POKAZANE.has(m) || m.min > 0);
  const kroki0 = useMemo<Krok[]>(() => {
    if (czyKadry(o)) return krokiOtwarciaKadr(s, m, o) as unknown as Krok[]; // mecze kadr: hymny i plansze w skórce turnieju
    if (p.otwarcie === "brak") return [];
    if (p.otwarcie === "proste") return p.planszaSkladu === "lista" ? ["zapowiedz", "lista"] : ["zapowiedz"];
    return ["opener", "zapowiedz", "dom", "gosc", ...(p.planszaRezerwowych ? ["rezerwowi" as const] : []), ...(p.planszaSedziow ? ["sedziowie" as const] : [])];
  }, [p]);
  const kroki = useMemo(() => kroki0.filter((k) => !/^(dom|gosc|lista|skladDom|skladGosc)$/.test(k)), [kroki0]);
  useEffect(() => { ekranSkladow.plansze(!koniec && kroki.length > 0); return () => ekranSkladow.plansze(false); }, [koniec, kroki]);
  const pl = useMemo(() => [planszaSkladuTV(s, m, "dom", o, p), planszaSkladuTV(s, m, "gosc", o, p)] as [PlanszaSkladuTV, PlanszaSkladuTV], []);
  const sd = useMemo(() => (p.planszaSedziow ? planszaSedziowTV(s, m, o) : null), []);
  const [i, setI] = useState(0); const [rozm, setRozm] = useState<{ w: number; h: number } | null>(null);
  const wyj = useRef(new Animated.Value(0)).current; const zmiana = useRef(false);
  const zakoncz = () => { POKAZANE.add(m); setKoniec(true); onKoniec?.(); };
  const dalej = () => {
    if (zmiana.current) return; zmiana.current = true;
    Animated.timing(wyj, { toValue: 1, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: NATYWNIE }).start(() => {
      zmiana.current = false; wyj.setValue(0);
      setI((x) => { if (x + 1 >= kroki.length) { zakoncz(); return x; } return x + 1; });
    });
  };
  const krok = kroki[i];
  useEffect(() => { if (koniec || !krok || krok === "opener") return; const t = setTimeout(dalej, czyKadry(o) ? czasKrokuKadr(krok) : CZAS[krok]); return () => clearTimeout(t); }, [i, koniec, krok]);
  useEffect(() => { if (!koniec && !kroki.length) zakoncz(); }, []);
  if (koniec || !kroki.length) return null;
  const naUklad = (e: LayoutChangeEvent) => { const { width, height } = e.nativeEvent.layout; if (!rozm || Math.abs(rozm.w - width) > 2 || Math.abs(rozm.h - height) > 2) setRozm({ w: width, h: height }); };
  const kit = (x: "dom" | "gosc"): KomplecikTV | undefined => stroje ? { pole: stroje[x].pole, br: stroje[x].br } : undefined;
  const W = (rozm?.w ?? 390) - 16, H = (rozm?.h ?? 700) - 70;
  const poziomo = W > H * 1.15;
  const tresc = () => {
    if (czyKadry(o)) return <KrokOtwarciaKadr s={s} m={m} o={o} krok={krok as unknown as KrokOtwarcia} szer={W} wys={H} stroje={stroje} />;
    switch (krok) {
      case "opener": return <StingerTV o={o} p={p} W={rozm?.w ?? 390} H={rozm?.h ?? 700} onKoniec={dalej} />;
      case "zapowiedz": return <ZapowiedzMeczuTV s={s} m={m} o={o} p={p} szer={Math.min(W, poziomo ? W * 0.7 : W)} sedzia={sedzia} />;
      case "dom": case "gosc": return <PlanszaSkladu s={s} o={o} p={p} pl={pl[krok === "dom" ? 0 : 1]} szer={W} wys={H} kit={kit(krok)} />;
      case "rezerwowi": return <PlanszaRezerwowychTV s={s} o={o} p={p} pl={pl} szer={W} />;
      case "sedziowie": return sd ? <PlanszaSedziowTVKarta o={o} p={p} sd={sd} szer={W} /> : null;
      case "lista": return <PlanszaListySkladowTV s={s} o={o} p={p} pl={pl} szer={W} />;
      default: return null;
    }
  };
  const lewo = poziomo && (krok === "dom" || krok === "gosc") && p.planszaSkladu === "polEkranu";
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent supportedOrientations={["portrait", "landscape"]} onRequestClose={zakoncz}>
    <View onLayout={naUklad} style={{ flex: 1, backgroundColor: krok === "opener" ? rgba("#04070d", 0.35) : rgba("#04070d", 0.84) }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Następna plansza" onPress={krok === "opener" ? undefined : dalej} style={{ flex: 1, padding: 8, paddingBottom: 62, justifyContent: "center", alignItems: lewo ? "flex-start" : "center" }}>
        {rozm && <Animated.View key={krok} style={{ opacity: wyj.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: wyj.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }] }}>{tresc()}</Animated.View>}
      </Pressable>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
        {kroki.map((k, j) => <View key={k} style={{ width: j === i ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: j === i ? o.paleta.akcent : rgba("#ffffff", 0.35) }} />)}
        <Pressable accessibilityRole="button" onPress={zakoncz} style={{ marginLeft: 10, minHeight: 44, minWidth: 44, paddingHorizontal: 14, justifyContent: "center", borderRadius: 22, backgroundColor: rgba("#000000", 0.55), borderWidth: 1, borderColor: rgba("#ffffff", 0.25) }}>
          <Text style={{ color: "#fff", fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>Pomiń ⏭</Text>
        </Pressable>
      </View>
    </View>
    </Modal>
  );
}
