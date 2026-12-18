import { Text, View } from "react-native";
import { cien } from "./styl";

import { kontrast, projektHerbuGen, WZORY_HERBU } from "./herbGenProjekt";
export { WZORY_HERBU };

/**
 * Oryginalny, proceduralny herb klubu — WŁASNY emblemat w prawdziwych barwach klubu
 * (barwy to fakt; kształt/wzór generowany, NIE kopia chronionego logo).
 * Deterministyczny z nazwy: sylwetka (tarcza/koło), wzór heraldyczny, roundel z monogramem,
 * a przy większym rozmiarze wstęga z rokiem założenia.
 */
export function HerbGenerowany({
  nazwa, tlo, akcent, rok, rozmiar = 28, projekt,
}: { nazwa: string; tlo: string; akcent: string; rok?: number; rozmiar?: number; projekt?: { kolo?: boolean; wzor?: string; mono?: string; gwiazdy?: number; rokNaWstedze?: boolean; symbol?: string } }) {
  const R = rozmiar;
  // decyzje projektu (kształt, wzór, monogram, kolory) — wspólne z herbem 3D (three/herb3dObraz.ts rysuje ten sam emblemat na płótnie)
  const pj = projektHerbuGen({ nazwa, tlo, akcent, rok, rozmiar: R, projekt });
  const { ak, akCiemny, kolo, wzor, mono, sufiks, rokWstega, symbol, gw } = pj;
  const W = R;
  const Hh = kolo ? R : R * 1.16;
  const txt = pj.tekst;
  const maly = R < 30;

  // sylwetka
  const ksztalt = kolo
    ? { borderRadius: R / 2 }
    : { borderTopLeftRadius: R * 0.17, borderTopRightRadius: R * 0.17, borderBottomLeftRadius: R * 0.5, borderBottomRightRadius: R * 0.5 };

  // roundel (środek z monogramem) — gwarantuje czytelność na każdym wzorze
  const disc = W * (kolo ? 0.64 : 0.6);

  const ring = Math.max(1.3, R / 20); // jasny obrys dla kontrastu na ciemnym tle
  return (
    <View style={{ width: W, height: Hh, alignItems: "center", justifyContent: "center" }}>
      {/* gwiazdki nad herbem (kreator klubu; np. za tytuły) */}
      {gw > 0 && R >= 24 ? <Text style={{ position: "absolute", top: -R * 0.2, zIndex: 2, color: "#ffd100", fontSize: R * 0.16, fontWeight: "900", letterSpacing: R * 0.02, textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 2 }}>{"★".repeat(gw)}</Text> : null}
      {/* jasny pierścień + cień — tarcza jest wyraźna na każdym tle */}
      <View style={[{ width: W, height: Hh, backgroundColor: "rgba(255,255,255,0.78)", padding: ring, ...cien }, ksztalt]}>
      <View
        style={[
          {
            width: "100%", height: "100%", backgroundColor: tlo, overflow: "hidden",
            borderWidth: Math.max(1, R / 18), borderColor: akCiemny,
            alignItems: "center", justifyContent: "center",
          },
          ksztalt,
        ]}
      >
        {/* ——— wzór heraldyczny (akcent) ——— */}
        {wzor === "pas" && (
          <View style={{ position: "absolute", top: Hh * 0.37, left: 0, right: 0, height: Hh * 0.28, backgroundColor: ak }} />
        )}
        {wzor === "slupy" && (
          <>
            <View style={{ position: "absolute", top: 0, bottom: 0, left: W * 0.19, width: W * 0.16, backgroundColor: ak }} />
            <View style={{ position: "absolute", top: 0, bottom: 0, right: W * 0.19, width: W * 0.16, backgroundColor: ak }} />
          </>
        )}
        {wzor === "skos" && (
          <View style={{ position: "absolute", top: Hh / 2 - W * 0.12, left: -W * 0.25, width: W * 1.5, height: W * 0.24, backgroundColor: ak, transform: [{ rotate: "-42deg" }] }} />
        )}
        {wzor === "szewron" && (
          <>
            <View style={{ position: "absolute", top: Hh * 0.26, left: -W * 0.12, width: W * 0.82, height: W * 0.15, backgroundColor: ak, transform: [{ rotate: "34deg" }] }} />
            <View style={{ position: "absolute", top: Hh * 0.26, right: -W * 0.12, width: W * 0.82, height: W * 0.15, backgroundColor: ak, transform: [{ rotate: "-34deg" }] }} />
          </>
        )}
        {wzor === "polowa" && (
          <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: W / 2, backgroundColor: ak }} />
        )}
        {wzor === "cwiartki" && (
          <>
            <View style={{ position: "absolute", top: 0, left: 0, width: W / 2, height: Hh / 2, backgroundColor: ak }} />
            <View style={{ position: "absolute", bottom: 0, right: 0, width: W / 2, height: Hh / 2, backgroundColor: ak }} />
          </>
        )}
        {wzor === "luk" && (
          <View style={{ position: "absolute", top: -Hh * 0.52, left: -W * 0.1, width: W * 1.2, height: Hh * 0.9, borderRadius: W, backgroundColor: ak }} />
        )}
        {/* "solid" / "gwiazda": bez wzoru tła */}

        {/* delikatny połysk u góry (profesjonalny odcień) */}
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: Hh * 0.3, backgroundColor: "#ffffff", opacity: 0.07 }} />

        {/* gwiazdka nad roundelem (wariant "gwiazda", większe rozmiary) */}
        {wzor === "gwiazda" && R >= 32 && (
          <Text style={{ position: "absolute", top: Hh * 0.08, color: ak, fontSize: R * 0.26, fontWeight: "900" }}>★</Text>
        )}

        {/* roundel z monogramem */}
        <View
          style={{
            width: disc, height: disc, borderRadius: disc / 2, backgroundColor: tlo,
            borderWidth: Math.max(1, R / 22), borderColor: ak,
            alignItems: "center", justifyContent: "center",
            marginTop: wzor === "gwiazda" && R >= 32 ? R * 0.1 : 0,
          }}
        >
          <Text
            style={{
              color: txt, fontWeight: "900", fontSize: disc * (mono.length >= 3 ? 0.42 : 0.5),
              letterSpacing: -0.5, textShadowColor: "rgba(0,0,0,0.25)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1,
            }}
          >
            {symbol || mono}
          </Text>
          {sufiks && !maly && (
            <Text style={{ color: txt, opacity: 0.8, fontWeight: "800", fontSize: disc * 0.2, marginTop: -disc * 0.06 }}>{sufiks}</Text>
          )}
        </View>

        {/* wstęga z rokiem założenia (tylko większe tarcze, gdy rok znany) */}
        {rokWstega && (
          <View style={{ position: "absolute", bottom: Hh * 0.05, backgroundColor: akCiemny, paddingHorizontal: R * 0.1, borderRadius: R * 0.06 }}>
            <Text style={{ color: kontrast(akCiemny), fontWeight: "800", fontSize: R * 0.17 }}>{rok}</Text>
          </View>
        )}
      </View>
      </View>
    </View>
  );
}
