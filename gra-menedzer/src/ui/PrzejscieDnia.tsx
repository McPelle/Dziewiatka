// Przejście do kolejnego dnia jak w Football Managerze, ale w 3D: kartka kalendarza z poprzednim dniem odwraca się
// w przestrzeni (perspektywa, obrót w osi X), a na jej miejsce opada nowa — wielka data, dzień tygodnia, miesiąc
// i to, co dziś czeka klub (trening, mecz, wolne). Złota oprawa, poświata, cień. Dotknięcie pomija animację.
import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { anim } from "./ds/ruch";
import { lekkaGrafika } from "./leniwe/grafika";
import { CZCIONKA, K, web } from "./styl";
import { M, akcentA } from "./motyw";
import { dokonczDzien } from "./dzienEtapami";

import type { DzienKarty } from "./perspektywaKalendarza";
export type { DzienKarty } from "./perspektywaKalendarza"; // kartka dnia — wspólna dla kariery menedżera i zawodnika
const MIES = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

function Kartka({ d, akcent }: { d: DzienKarty; akcent?: boolean }) {
  return (
    <View style={[{ width: 240, height: 290, borderRadius: 22, overflow: "hidden", backgroundColor: K.karta, borderWidth: 2, borderColor: M.akcent },
      web({ backgroundImage: "linear-gradient(180deg, #1b2d44 0%, #111d2e 100%)", boxShadow: `0 30px 60px rgba(0,0,0,0.65), 0 0 40px ${akcent ? akcentA(0.45) : "rgba(0,0,0,0)"}, inset 0 2px 0 rgba(255,255,255,0.2)` })]}>
      <View style={[{ height: 62, backgroundColor: "#c8102e", alignItems: "center", justifyContent: "center" }, web({ backgroundImage: "linear-gradient(180deg, #ef3b4f, #a50d22)", boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.3)" })]}>
        <Text style={{ color: "#fff", fontSize: 20, fontWeight: "900", letterSpacing: 3, fontFamily: CZCIONKA }}>{d.nazwa.toUpperCase()}</Text>
      </View>
      {/* kółka spiralki */}
      <View style={{ position: "absolute", top: 6, left: 0, right: 0, flexDirection: "row", justifyContent: "space-around" }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: "#0a1a10", borderWidth: 2, borderColor: "#d9d9d9" }} />)}</View>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <Text style={[{ color: M.akcent, fontSize: 104, fontWeight: "900", lineHeight: 110, fontFamily: CZCIONKA }, web({ textShadow: "0 4px 0 #7a4a00, 0 10px 18px rgba(0,0,0,0.6)" })]}>{d.data.getDate()}</Text>
        <Text style={{ color: "#dfeee5", fontSize: 17, fontWeight: "800", fontFamily: CZCIONKA }}>{MIES[d.data.getMonth()]} {d.data.getFullYear()}</Text>
        <View style={[{ marginTop: 12, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.3)" }, web({ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1)" })]}>
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "800", fontFamily: CZCIONKA }}>{d.ikona} {d.tytul}</Text>
        </View>
      </View>
    </View>
  );
}

/** Przejście do następnego dnia bez zamrożenia obrazu: animacje to CSS na kompozytorze (transform/opacity) — kartka zrywa się
 *  i nowa opada płynnie nawet wtedy, gdy silnik liczy dzień w wątku głównym. Z `licz` (zalecane): zasłona i stara kartka
 *  pojawiają się NATYCHMIAST po dotknięciu, a dzień jest liczony dopiero po namalowaniu dwóch klatek (zrywanie już trwa);
 *  wynik `licz()` to nowa kartka (null → koniec bez kartki, np. przejście do meczu). Bez `licz` — dawne użycie (stary + nowy).
 *  2.1.25: `liczEtapami` (pierwszeństwo przed `licz`) — dzień liczony etapami między klatkami (ui/dzienEtapami.ts), kartka
 *  przychodzi w `gotowe`; dotknięcie w trakcie liczenia najpierw kończy dzień (dokonczDzien), potem zamyka przejście. */
export function PrzejscieDnia({ stary, nowy, licz, liczEtapami, onKoniec }: { stary: DzienKarty; nowy?: DzienKarty | null; licz?: () => DzienKarty | null; liczEtapami?: (gotowe: (n: DzienKarty | null) => void) => void; onKoniec: () => void }) {
  const [nowa, setNowa] = useState<DzienKarty | null>(nowy ?? null);
  const [znika, setZnika] = useState(false);
  const skonczone = useRef(false);
  // 2.1.25: dzień etapami — start (raz) i dokończenie; zamknięcie przejścia zawsze dopiero po policzonym dniu (pod kartką
  // gracz nie może zmienić stanu w środku dnia), także gdy dotknął, zanim dzień ruszył
  const etap = useRef<{ ruszyl: boolean; trwa: boolean }>({ ruszyl: false, trwa: false });
  const ruszEtapy = (poDniu: (n: DzienKarty | null) => void) => {
    if (!liczEtapami || etap.current.ruszyl) return; etap.current.ruszyl = true; etap.current.trwa = true;
    liczEtapami((n) => { etap.current.trwa = false; poDniu(n); });
  };
  const koniec = () => { if (skonczone.current) return; if (liczEtapami) { ruszEtapy(() => {}); if (etap.current.trwa) dokonczDzien(); } skonczone.current = true; onKoniec(); };
  // animacja ~1 s; wyłączana w Więcej → Grafika („Animacja zmiany dnia”)
  const bezAnimacji = typeof window !== "undefined" && window.localStorage?.getItem("dz_animDnia") === "0";
  const lekka = lekkaGrafika();
  useEffect(() => {
    if (bezAnimacji) { if (liczEtapami) { ruszEtapy(() => {}); dokonczDzien(); } else if (licz) licz(); koniec(); return; }
    let t1: ReturnType<typeof setTimeout> | undefined, t2: ReturnType<typeof setTimeout> | undefined;
    const raf = typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame : (f: () => void) => setTimeout(f, 16);
    const zakoncz = (opozn: number) => { t1 = setTimeout(() => { setZnika(true); t2 = setTimeout(koniec, 160); }, opozn); };
    if (liczEtapami) {
      raf(() => raf(() => ruszEtapy((n) => { if (skonczone.current) return; if (!n) { koniec(); return; } setNowa(n); zakoncz(620); })));
    } else if (licz) {
      // dwie klatki: zasłona i stara kartka są już na ekranie, zrywanie biegnie na kompozytorze — dopiero teraz liczymy dzień
      raf(() => raf(() => { const n = licz(); if (!n) { koniec(); return; } setNowa(n); zakoncz(620); }));
    } else zakoncz(980);
    return () => { if (t1) clearTimeout(t1); if (t2) clearTimeout(t2); };
  }, []);
  if (bezAnimacji) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={koniec}>
      <Pressable onPress={koniec} style={{ flex: 1 }}>
        <View style={[{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: lekka ? "rgba(5,8,14,0.9)" : "rgba(5,8,14,0.82)", opacity: znika ? 0 : 1 },
          anim("zaslona", { czas: 110, zawsze: true }), web({ transition: "opacity 150ms ease-out", ...(lekka ? {} : { backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }) })]}>
          <Text style={{ color: K.szary, fontSize: 12, fontWeight: "900", letterSpacing: 3, marginBottom: 16, fontFamily: CZCIONKA }}>NASTĘPNY DZIEŃ</Text>
          <View style={{ width: 240, height: 290 }}>
            {/* nowa kartka — opada z perspektywą, gdy dzień jest policzony */}
            {nowa ? <View style={[{ position: "absolute" }, anim("opadanie", { czas: 340, krzywa: "cubic-bezier(0.34, 1.4, 0.64, 1)", zawsze: true }), web({ willChange: "transform, opacity" })]}><Kartka d={nowa} akcent /></View>
              : <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
                  <View style={[{ width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: "rgba(255,255,255,0.15)", borderTopColor: M.akcent }, anim("obrot", { czas: 800, powtorz: true, krzywa: "linear", zawsze: true })]} />
                </View>}
            {/* stara kartka — zrywana i odwracana w górę (CSS: płynnie także podczas liczenia dnia) */}
            <View style={[{ position: "absolute" }, anim("zrywanie", { czas: 300, opoznienie: 90, krzywa: "cubic-bezier(0.55, 0, 1, 0.45)", zawsze: true }), web({ willChange: "transform, opacity" })]}><Kartka d={stary} /></View>
          </View>
          <Text style={{ color: K.szary, fontSize: 11, marginTop: 18, fontFamily: CZCIONKA }}>dotknij, aby pominąć</Text>
        </View>
      </Pressable>
    </Modal>
  );
}
