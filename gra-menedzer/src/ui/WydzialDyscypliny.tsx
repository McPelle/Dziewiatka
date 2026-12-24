// Panel „Wydział Dyscypliny” (generatorDyscypliny): komunikaty organów (numer, data, skład, uchwały, pouczenie),
// uchwały dotyczące Twojego klubu z możliwością odwołania do Komisji Odwoławczej, zakaz ławki trenera.
import { TekstZIkona } from "./Ikona";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { orzeczeniaKomunikatu, stanDyscypliny, zlozOdwolanie } from "../engine/generatorDyscypliny";
import { K, st } from "./styl";
import { M } from "./motyw";
import { zl } from "./format";
import { RaportIntegralnosci } from "./RaportIntegralnosci";

const STATUS: Record<string, string> = { mozliwe: "można się odwołać", zlozone: "⏳ odwołanie rozpatrywane", utrzymane: "❌ kara utrzymana", zlagodzone: "✅ kara złagodzona", uchylone: "✅ uchwała uchylona", prawomocne: "prawomocna" };

export function WydzialDyscypliny({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const D = stanDyscypliny(s);
  const [info, setInfo] = useState<string | null>(null);
  const [otwarty, setOtwarty] = useState<string | null>(null);
  const moje = D.orzeczenia.filter((o) => o.moje && o.sezon === s.sezon).slice(0, 8);
  return (
    <View style={[st.karta, { marginTop: 10 }]}>
      <Text style={st.naglowek}>📜 Wydział Dyscypliny · Wydział Gier · Komisja Odwoławcza</Text>
      {info && <Text style={[st.tekst, { color: M.akcent, marginBottom: 6 }]}>{info}</Text>}
      {D.trener.zakaz > 0 && <Text style={[st.tekst, { color: K.czerwony, fontWeight: "800", marginBottom: 6 }]}>🪑 Zakaz ławki trenera: {D.trener.zakaz} {D.trener.zakaz === 1 ? "mecz" : "mecze"} — prowadzisz z trybun, na ławce asystent.</Text>}
      <Text style={st.maly}>Twoje napomnienia (trener) w sezonie: {D.trener.zolte} · mecze z incydentami kibiców: {D.incydentyKolejek}</Text>
      <Text style={[st.maly, { fontWeight: "800", marginTop: 8, marginBottom: 4 }]}>Uchwały dotyczące klubu</Text>
      {moje.length === 0 ? <Text style={st.maly}>Brak uchwał w tym sezonie.</Text> : moje.map((o) => (
        <View key={o.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: K.linia }}>
          <Text style={st.tekst}>{o.nrUchwaly} · {o.osoba ?? ""}</Text>
          <Text style={st.maly}>{o.tresc}{o.odwolanie ? ` · ${STATUS[o.odwolanie.status]}` : ""}</Text>
          {!!o.odwolanie && o.odwolanie.status !== "mozliwe" && o.odwolanie.status !== "prawomocne" && (
            <Text style={[st.maly, { marginTop: 2 }]}>{[
              o.odwolanie.decydent === "klub" ? "odwołanie wniósł zarząd klubu" : "",
              o.odwolanie.rygor ? "rygor natychmiastowej wykonalności — kara wykonywana mimo odwołania" : o.odwolanie.wstrzymane ? `wykonanie wstrzymane (${o.odwolanie.wstrzymane} ${o.odwolanie.wstrzymane === 1 ? "mecz" : "mecze"}) do decyzji` : "",
              o.odwolanie.sklad ? `skład II instancji: ${o.odwolanie.sklad}` : "",
              o.odwolanie.uzasadnienie ? `uzasadnienie: ${o.odwolanie.uzasadnienie}` : "",
            ].filter(Boolean).join(" · ")}</Text>)}
          {o.odwolanie?.status === "mozliwe" && s.kolejka <= o.odwolanie.termin && !s.karieraZawodnika && (
            <Pressable onPress={() => { setInfo(zlozOdwolanie(s, o.id)); odswiez(); }} style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 4 }]}>
              <TekstZIkona tekst={`⚖️ Odwołaj się (${zl(o.odwolanie.oplata)})`} styl={st.przyciskMalyTekst} />
            </Pressable>)}
        </View>))}
      <Text style={[st.maly, { fontWeight: "800", marginTop: 10, marginBottom: 4 }]}>Komunikaty</Text>
      {D.komunikaty.length === 0 ? <Text style={st.maly}>Pierwsze komunikaty po rozegranej kolejce.</Text> : D.komunikaty.slice(0, 8).map((k) => (
        <View key={k.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: K.linia }}>
          <Pressable onPress={() => setOtwarty(otwarty === k.id ? null : k.id)}>
            <Text style={st.tekst}>{otwarty === k.id ? "▾" : "▸"} {k.nr} {k.dopOrganu ?? k.nazwaOrganu} z {k.data}</Text>
          </Pressable>
          {otwarty === k.id && (
            <View style={{ marginTop: 4 }}>
              <Text style={st.maly}>Skład: {k.sklad.join("; ")}</Text>
              {orzeczeniaKomunikatu(s, k).map((o) => (
                <Text key={o.id} style={[st.maly, { marginTop: 3, color: o.moje ? M.akcent : undefined }]}>{o.nrUchwaly} — {o.osoba}{o.podmiot === "zawodnik" ? ` (${s.kluby[o.klubId]?.nazwa ?? ""})` : ""}: {o.tresc}. Podstawa: {o.podstawa}.</Text>))}
              {k.pouczenie && <Text style={[st.maly, { marginTop: 4, fontStyle: "italic" }]}>Pouczenie: {k.pouczenie}</Text>}
            </View>)}
        </View>))}
      <RaportIntegralnosci s={s} />
    </View>
  );
}
