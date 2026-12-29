// P68: sekcja „Ile mamy na sprzedanych” w panelu rynku (zakładka Transfery): procent od następnej sprzedaży, prawo odkupu
// i pierwokupu, wkład solidarnościowy za wychowanków — kto, gdzie gra, jaki %, szacunek i co już wpłynęło.
// Logika: src/engine/rynekTransferowy/prawaZeSprzedazy.ts.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { KOL, ODST, TYP, DOTYK } from "../ds";
import { zl } from "../format";
import { prawaZeSprzedazy, type TypPrawa } from "../../engine/rynekTransferowy/prawaZeSprzedazy";
import type { StanGry } from "../../engine/types";

const NAZWA: Record<TypPrawa, string> = { odsprzedaz: "% od następnej sprzedaży", odkup: "prawo odkupu", pierwokup: "prawo pierwokupu", solidarnosc: "wkład solidarnościowy" };
const NAZWA_WPL = { odsprzedaz: "% od sprzedaży", solidarnosc: "solidarność" } as const;
const proc = (x: number) => `${x.toLocaleString("pl", { maximumFractionDigits: 2 })}%`;

export function PrawaZeSprzedazy({ s }: { s: StanGry }) {
  const [otw, setOtw] = useState(false);
  const d = prawaZeSprzedazy(s);
  if (!d.pozycje.length && !d.wplywy.length) return null;
  return (
    <View style={{ marginTop: ODST.s }}>
      <Pressable onPress={() => setOtw(!otw)} style={{ minHeight: DOTYK, justifyContent: "center" }}>
        <Text style={[TYP.maly, { color: KOL.akcent, fontWeight: "700" }]}>{otw ? "▾" : "▸"} Ile mamy na sprzedanych: ~{zl(d.szacRazem)} · wpłynęło {zl(d.wplynelo)}</Text>
      </Pressable>
      {otw && <>
        {d.pozycje.map((p, i) => (
          <View key={`${p.typ}${p.zId ?? p.kto}${i}`} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: KOL.linia }}>
            <Text style={[TYP.maly, { color: KOL.tekst, fontWeight: "700" }]}>{p.kto} · {p.gdzie}</Text>
            <Text style={[TYP.mikro, { color: KOL.tekst2 }]}>
              {NAZWA[p.typ]}{p.proc != null ? ` ${proc(p.proc)}` : ""}{p.kwota ? ` za ${zl(p.kwota)}` : ""}{p.doS != null ? ` (do ${p.doS + 1})` : ""}
              {" · "}{p.zagranica && p.typ === "odsprzedaz" ? "ostatni transfer" : "wycena"} {zl(p.wycena)}
              {p.typ === "pierwokup" ? " · wyrównujesz najlepszą ofertę" : ` · szacunek ${p.typ === "odkup" ? "zysku " : ""}${zl(p.szac)}`}
              {p.zagranica && p.typ === "solidarnosc" ? " (przy transferze międzynarodowym)" : ""}
            </Text>
          </View>
        ))}
        {d.wplywy.length > 0 && <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.s }]}>Już wpłynęło</Text>}
        {d.wplywy.slice(0, 15).map((w, i) => (
          <Text key={i} style={[TYP.mikro, { color: KOL.tekst2, paddingVertical: 2 }]}>
            {w.s}/{String((w.s + 1) % 100).padStart(2, "0")} · {w.n}{w.gdzie ? ` (${w.gdzie})` : ""} · {NAZWA_WPL[w.typ]} {proc(w.proc)} · {zl(w.kw)}
          </Text>
        ))}
        {d.ksiegaTransferySezon != null && <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>W tym sezonie z praw: {zl(d.wplyneloSezon)} z {zl(d.ksiegaTransferySezon)} wpływów transferowych w księdze finansów.</Text>}
        <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>Szacunek = wycena transferowa × udział; procent i wkład solidarnościowy wpływają tylko przy transferze za kwotę (solidarność — przy transferze międzynarodowym).</Text>
      </>}
    </View>
  );
}
