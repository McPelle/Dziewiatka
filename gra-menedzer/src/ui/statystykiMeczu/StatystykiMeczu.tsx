// 2.1.20 — widoki statystyk meczu (engine/statystykiMeczu): pełne statystyki obu drużyn na żywo i po meczu (P44),
// ostrzeżenie o meczu policzonym modelem szybkim (P52), wskaźniki na 90 minut w profilu, skautingu i porównaniu (P49).
// Te same komponenty w karierze menedżera i zawodnika — liczby wyłącznie z silnika.
import { Text, View } from "react-native";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry, Zawodnik } from "../../engine/types";
import { statySezonu } from "../../engine/statystykiLigowe";
import { na90, ostrzezenieModelu, statyDlaWyniku, tabelaPelnych, type Na90 } from "../../engine/statystykiMeczu";
import { KOL, ODST, TYP } from "../ds";

const pl = (x: number | null, c = 2) => (x == null ? "—" : x.toFixed(c).replace(".", ","));

function Tabela({ wiersze, naglowek }: { wiersze: [string, string, string][]; naglowek?: [string, string] }) {
  return (
    <View style={{ marginTop: ODST.s }}>
      {naglowek && (
        <View style={{ flexDirection: "row", paddingVertical: 2 }}>
          <Text style={[TYP.mikro, { color: KOL.tekst3, width: 64 }]} numberOfLines={1}>{naglowek[0]}</Text>
          <Text style={[TYP.mikro, { color: KOL.tekst3, flex: 1, textAlign: "center" }]} />
          <Text style={[TYP.mikro, { color: KOL.tekst3, width: 64, textAlign: "right" }]} numberOfLines={1}>{naglowek[1]}</Text>
        </View>
      )}
      {wiersze.map(([e, a, b]) => (
        <View key={e} style={{ flexDirection: "row", alignItems: "center", minHeight: 26, borderTopWidth: 1, borderTopColor: KOL.linia }}>
          <Text style={[TYP.maly, { color: KOL.tekst, width: 64, fontWeight: "700" }]}>{a}</Text>
          <Text style={[TYP.maly, { color: KOL.tekst2, flex: 1, textAlign: "center" }]}>{e}</Text>
          <Text style={[TYP.maly, { color: KOL.tekst, width: 64, textAlign: "right", fontWeight: "700" }]}>{b}</Text>
        </View>
      ))}
    </View>
  );
}

/** P44: pełne statystyki meczu na żywo (zakładka Statystyki — ta sama w meczu menedżera i z oczu zawodnika). */
export function PelneStatyLive({ m }: { m: MeczLive }) {
  if (!m.stP) return null;
  return (
    <View style={{ marginTop: ODST.s }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Pełne statystyki (z przebiegu akcji)</Text>
      <Tabela wiersze={tabelaPelnych(m.stP.d)} />
    </View>
  );
}

/** P44 + P52: statystyki po meczu (relacja / protokół). Mecz modelu szybkiego — tylko wynik i xG oraz ostrzeżenie. */
export function PelneStatyPoMeczu({ s, w }: { s: StanGry; w: { dom: string; gosc: string; gd: number; gg: number } }) {
  const z = statyDlaWyniku(s, w);
  if (!z) return null;
  const nD = s.kluby[w.dom]?.nazwa ?? "", nG = s.kluby[w.gosc]?.nazwa ?? "";
  if (z.model === "szybki") {
    const o = ostrzezenieModelu(s.kluby[w.dom]?.poziom ?? 1);
    return (
      <View style={{ marginTop: ODST.m }}>
        <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Statystyki meczu</Text>
        {z.xg && <Tabela naglowek={[nD, nG]} wiersze={[["xG", pl(z.xg[0]), pl(z.xg[1])]]} />}
        <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>Mecz policzony modelem szybkim — bez mapy strzałów i pełnych statystyk.{o ? ` ${o}` : ""}</Text>
      </View>
    );
  }
  const W: [string, string, string][] = [];
  if (z.pos != null) W.push(["Posiadanie", `${z.pos}%`, `${100 - z.pos}%`]);
  if (z.strz) W.push(["Strzały", String(z.strz[0]), String(z.strz[1])]);
  if (z.celne) W.push(["Celne", String(z.celne[0]), String(z.celne[1])]);
  if (z.xg) W.push(["xG", pl(z.xg[0]), pl(z.xg[1])]);
  if (z.rozne) W.push(["Rzuty rożne", String(z.rozne[0]), String(z.rozne[1])]);
  if (z.d) W.push(...tabelaPelnych(z.d, { obrony: z.obrony, faule: z.faule, spalone: z.spalone }));
  return (
    <View style={{ marginTop: ODST.m }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Statystyki meczu</Text>
      <Tabela naglowek={[nD, nG]} wiersze={W} />
    </View>
  );
}

function wiersze90(a: Na90): [string, string][] {
  return [["Gole", pl(a.gole)], ["Asysty", pl(a.asysty)], ["xG", pl(a.xg)], ["Podania kluczowe", pl(a.kluczowe)], ["Strzały", pl(a.strzaly)]];
}
export const na90Zawodnika = (s: StanGry, z: Zawodnik): Na90 => na90(statySezonu(s, z).razem);

/** P49: wskaźniki na 90 minut (profil zawodnika — menedżer i kariera zawodnika). */
export function Na90Kafle({ a }: { a: Na90 }) {
  if (a.minuty < 90) return null;
  return (
    <View style={{ marginTop: ODST.m }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Na 90 minut</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: ODST.s, marginTop: ODST.xs }}>
        {wiersze90(a).map(([e, v]) => (
          <View key={e} style={{ minWidth: 78, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: KOL.linia }}>
            <Text style={[TYP.mikro, { color: KOL.tekst3 }]}>{e}</Text>
            <Text style={[TYP.maly, { color: KOL.tekst, fontWeight: "800" }]}>{v}</Text>
          </View>
        ))}
      </View>
      {a.minutyPelne < a.minuty && <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: 2 }]}>xG, strzały i podania kluczowe z {a.minutyPelne} min meczów liczonych na żywo (model szybki ich nie liczy).</Text>}
    </View>
  );
}

/** P49: jedna linia dla raportu skauta. */
export function linia90(a: Na90): string | null {
  if (a.minuty < 90) return null;
  return `Na 90': ${wiersze90(a).filter(([, v]) => v !== "—").map(([e, v]) => `${e.toLowerCase()} ${v}`).join(" · ")}`;
}

/** P49: porównanie dwóch zawodników na 90 minut. */
export function Na90Porownanie({ s, a, b }: { s: StanGry; a: Zawodnik; b: Zawodnik }) {
  const x = na90Zawodnika(s, a), y = na90Zawodnika(s, b);
  if (x.minuty < 90 && y.minuty < 90) return null;
  const wx = wiersze90(x), wy = wiersze90(y);
  return <Tabela naglowek={[a.nazwisko, b.nazwisko]} wiersze={wx.map(([e, v], i) => [`${e} / 90'`, v, wy[i][1]] as [string, string, string])} />;
}
