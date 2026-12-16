// Komentarz meczu 3D na ekranie (łatka 1.8): komentator słucha szyny zdarzeń widoku 3D (three/zdarzenia3d) — napis pojawia
// się w tej samej klatce co strzał, parada czy gol; głos (gdy włączony) idzie przez kolejkę bez nakładania się.
// Nakładka siedzi w Mecz3D — każdy mecz 3D (kariera menedżera, powtórka skrótu bez komentarza, w przyszłości zawodnik)
// komentuje ten sam moduł.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { sluchajZdarzen3D, type Strona } from "../three/zdarzenia3d";
import { glosMeczu } from "./glosKomentatora";
import { Komentator, type Wypowiedz } from "./komentator";
import { hasz } from "./bezPowtorzen";
import { komentarzGlos, komentarzNapisy, subskrybujKomentarz, trybKomentarza } from "./ustawienia";

export interface OpcjeKomentarza { widzow: number; pojemnosc: number; derby?: boolean; uefa?: boolean }

const CZAS_NAPISU = (w: Wypowiedz) => Math.min(6500, 2200 + w.tekst.length * 55 + (w.prio >= 9 ? 1200 : 0));

export function NapisyKomentarza({ s, m, o, wlaczony = true }: { s: StanGry; m: MeczLive; o: OpcjeKomentarza; wlaczony?: boolean }) {
  const [tryb, setTryb] = useState(trybKomentarza());
  const [linie, setLinie] = useState<{ w: Wypowiedz; id: number; do: number }[]>([]);
  const nr = useRef(0);
  useEffect(() => subskrybujKomentarz(() => { setTryb(trybKomentarza()); if (!komentarzGlos()) glosMeczu.zatrzymaj(); }), []);
  useEffect(() => {
    if (!wlaczony || tryb === "wyl") return;
    const strona = (id: string): Strona | undefined => ([...m.dom.naBoisku, ...m.dom.lawka, ...m.dom.zagrali].includes(id) ? "dom" : [...m.gosc.naBoisku, ...m.gosc.lawka, ...m.gosc.zagrali].includes(id) ? "gosc" : undefined);
    const k = new Komentator({
      osoba: (id) => { const z = s.zawodnicy[id], sd = strona(id); return z && sd ? { imie: z.imie, nazwisko: z.nazwisko || z.imie, kraj: z.kraj, strona: sd, bramkarz: z.poz === "BR" } : undefined; },
      bramkarz: (sd) => m[sd].naBoisku.find((id) => s.zawodnicy[id]?.poz === "BR"),
      druzyny: { dom: s.kluby[m.dom.klubId]?.nazwa ?? "Gospodarze", gosc: s.kluby[m.gosc.klubId]?.nazwa ?? "Goście" },
      poziom: m.poziom ?? 5, widzow: o.widzow, pojemnosc: o.pojemnosc, uefa: o.uefa, derby: o.derby, liniowi: (m.poziom ?? 5) <= 6,
      ziarno: hasz(`${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}`), gd: m.gd, gg: m.gg, min: m.min, polowa: m.polowa,
    }, (w) => {
      try { const d = (window as unknown as { __komentarz3d?: typeof diag }).__komentarz3d; if (d) { d.wypowiedzi.push(`${Math.round(w.t / 100) / 10}s p${w.prio} ${w.tekst}`); if (d.wypowiedzi.length > 200) d.wypowiedzi.shift(); } } catch { /* */ }
      if (komentarzGlos()) glosMeczu.powiedz(w);
      if (komentarzNapisy()) { const id = ++nr.current; setLinie((l) => [...l.slice(-1), { w, id, do: performance.now() + CZAS_NAPISU(w) }]); }
    });
    const diag = { zdarzenia: 0, wypowiedzi: [] as string[], statystyka: k.statystyka }; // diagnostyka (testery na buildzie): window.__komentarz3d
    try { const w = window as unknown as { __komentarz3d?: { instancje: number } & typeof diag }; w.__komentarz3d = { ...diag, instancje: (w.__komentarz3d?.instancje ?? 0) + 1 }; } catch { /* */ }
    const odp = sluchajZdarzen3D((z, t) => { k.przyjmij(z, t); try { const d = (window as unknown as { __komentarz3d: typeof diag }).__komentarz3d; d.zdarzenia++; } catch { /* */ } });
    const zegar = setInterval(() => { const t = performance.now(); k.tik(t); setLinie((l) => (l.some((x) => x.do < t) ? l.filter((x) => x.do >= t) : l)); }, 250);
    return () => { odp(); clearInterval(zegar); glosMeczu.zatrzymaj(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, wlaczony, tryb === "wyl"]);
  if (!wlaczony || !komentarzNapisy(tryb) || !linie.length) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: "16%", alignItems: "center", paddingHorizontal: 12 }}>
      {linie.map(({ w, id }, i) => {
        const wazne = w.prio >= 7, stare = i < linie.length - 1;
        return (
          <View key={id} style={{ maxWidth: "92%", marginTop: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: wazne ? "rgba(8,14,28,0.82)" : "rgba(8,14,28,0.62)", borderLeftWidth: wazne ? 3 : 0, borderLeftColor: "#f2c14e", opacity: stare ? 0.55 : 1 }}>
            <Text style={{ color: "#fff", fontSize: wazne ? 15 : 13.5, fontWeight: wazne ? "800" : "600", textAlign: "center", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 2 }} numberOfLines={2}>{w.tekst}</Text>
          </View>
        );
      })}
    </View>
  );
}
