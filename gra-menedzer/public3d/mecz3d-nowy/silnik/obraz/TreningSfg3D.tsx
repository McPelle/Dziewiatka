// Ekran treningu stałych fragmentów: scena meczu bez widowni i bez wyniku, na górze pasek z rodzajem ćwiczenia i wynikami (reguły: silnik/trening.ts).
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ligaFP, symulujMecz } from "../../../../src/engine/futsalPlaza/liga";
import { obiektDruzyny } from "../../../../src/engine/futsalPlaza/obiekty";
import { rozpocznijMeczNaZywo } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import { zrodloHerbuFP } from "../../../../src/ui/futsalPlaza/herbKlubuFP";
import { scenaMeczuFP } from "../../../../src/ui/futsalPlaza/scenaMeczuFP";
import { MeczGrany3D } from "../../../../src/ui/mecz3d/MeczGrany3D";
import { useUkladPoziomy } from "../../../../src/ui/mecz3d/PowlokaPozioma";
import { dobierzStroje } from "../../../../src/ui/strojeDane";
import { zKompletemSedziow } from "../../../../src/ui/three/strojSedziego3d";
import { uriZasobu } from "../../../../src/ui/uriZasobu";
import { ustawieniaGry } from "../../podlaczenie/most2";
import type { RodzajTreningu } from "../trening";

type Reszta = Partial<React.ComponentProps<typeof MeczGrany3D>>;
/** Ćwiczenia żyją w ustawieniach silnika tylko tak długo, jak ekran. */
const useCwiczenie = (co: RodzajTreningu) => useEffect(() => { ustawieniaGry.trening = co; return () => { ustawieniaGry.trening = null; }; }, [co]);

function Boisko({ s, klub, rywal, co, ...reszta }: { s: StanGry; klub: string; rywal: string; co: RodzajTreningu } & Reszta) {
  const [gra] = useState(() => { ustawieniaGry.trening = co; const m = rozpocznijMeczNaZywo(s, klub, rywal, { ziarno: 1 }); m.min = 1; return { m, stroje: zKompletemSedziow(dobierzStroje(s.kluby[klub], s.kluby[rywal], "dom"), s.ligi[m.poziom - 1]?.nazwa ?? "", m.poziom) }; }); useCwiczenie(co);
  return <MeczGrany3D s={s} m={gra.m} stroje={gra.stroje} widzowie={0} bezPowloki tempo={1} {...reszta} />;
}
/** Hala i plaża: drużyny z najwyższej ligi tej dyscypliny (sekcja klubu gracza, gdy w niej gra), ta sama scena i ten sam silnik co w meczu, bez wyjścia drużyn. */
function MaleBoisko({ s, klub, dysc, co, ...reszta }: { s: StanGry; klub: string; dysc: "futsal" | "plaza"; co: RodzajTreningu } & Reszta) {
  const [sc] = useState(() => { ustawieniaGry.trening = co; const L = ligaFP(s, dysc === "futsal" ? "fEkstra" : "pEkstra", s.sezon, undefined), ja = Math.max(0, L.druzyny.findIndex((q) => q.nazwa === s.kluby[klub]?.nazwa)), kol = Math.max(0, L.terminarz.findIndex((k) => k.some(([a]) => a === ja))), [ia, ib] = L.terminarz[kol].find(([a]) => a === ja) ?? L.terminarz[kol][0], d = L.druzyny[ia], nazwy: [string, string] = [d.nazwa, L.druzyny[ib].nazwa], w = scenaMeczuFP(s, L, kol, symulujMecz(s, L, kol, ia, ib), obiektDruzyny(s, d.nazwa, d.miasto ?? "", dysc, L.poziom), nazwy);
    const projekt = (sd: 0 | 1) => { const h = zrodloHerbuFP(nazwy[sd]); return { ...(w.hala.projekt?.(sd) ?? {}), herb: h ? uriZasobu(h) || null : null }; }; return { ...w, hala: { ...w.hala, projekt } as typeof w.hala }; }); useCwiczenie(co);
  return <MeczGrany3D s={s} hala={sc.hala} stroje={sc.stroje} dyscyplina={sc.dyscyplina} data={sc.termin?.data} bezPowloki tempo={1} {...reszta} />;
}

/** `klub` — ćwicząca drużyna, `rywal` — kto stoi w murze i w bramce (hala i plaża: drużyny z ich lig); zapisu gry nie zmienia (nowy mecz tylko w pamięci). */
export function TreningSfg3D({ s, klub, rywal, co = "wolny", dysc = "11", onKoniec, ...reszta }: { s: StanGry; klub: string; rywal: string; co?: RodzajTreningu; dysc?: "11" | "futsal" | "plaza"; onKoniec?: () => void } & Reszta) {
  const { strefy } = useUkladPoziomy(); // wycięcie telefonu po lewej
  return <View style={StyleSheet.absoluteFill}>{dysc === "11" ? <Boisko s={s} klub={klub} rywal={rywal} co={co} {...reszta} /> : <MaleBoisko s={s} klub={klub} dysc={dysc} co={co} {...reszta} />}
    {onKoniec ? <Pressable testID="trening-koniec" accessibilityRole="button" accessibilityLabel="Zakończ trening" onPress={onKoniec} hitSlop={6} style={{ position: "absolute", left: Math.max(14, strefy.l), top: 8, minWidth: 44, minHeight: 36, paddingHorizontal: 11, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(9,18,32,0.86)", zIndex: 60 }}><Text style={{ color: "#fff", fontWeight: "800", fontSize: 13 }}>✕ Koniec</Text></Pressable> : null}</View>;
}
