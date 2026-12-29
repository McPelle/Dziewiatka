// Panel „Rynek transferowy” w zakładce Transfery: okno (daty, odliczanie, ostatni dzień), limity (wypożyczenia FIFA,
// spoza UE, młodzieżowcy, kadra), moje propozycje (kontroferty, pierwokup „Wyrównaj”), kronika okna (media), „Ile mamy na
// sprzedanych” (P68: prawa do odsprzedaży, odkupu, pierwokupu, solidarność) i zasady.
// Logika: src/engine/rynekTransferowy.
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { KOL, ODST, PROM, TYP, DOTYK, Przycisk, Odznaka, akcentA } from "../ds";
import { zl } from "../format";
import { imieINazwisko } from "../../engine/odmiana";
import { odm } from "../../engine/losuj";
import {
  dataTxt, kalendarzOkien, odrzucPropozycje, przyjmijKontre, skorzystajZPierwokupu, stanKadryPrzepisy, stanOkna, stanRynkuTr, zasadyRynku,
  LIMIT_FIFA_JEDEN_KLUB, LIMIT_KRAJOWY_PARA,
} from "../../engine/rynekTransferowy";
import type { StanGry } from "../../engine/types";
import { ZgloszenieKadry } from "../kadryLimity/ZgloszenieKadry";
import { komunikat as oknoGry } from "../okna";
import { PrawaZeSprzedazy } from "./PrawaZeSprzedazy"; // P68

const komunikat = (t: string) => oknoGry(t, "Transfery"); // okno w stylu gry (ui/okna)
const TYP_PROP = { sprzedaz: "sprzedaż", wypOut: "wypożyczenie", wypIn: "wypożyczenie do Ciebie", wymiana: "wymiana", pierwokup: "pierwokup" } as const;

function Licznik({ etyk, wart, max, ok, pod }: { etyk: string; wart: number | string; max?: number | string; ok: boolean; pod?: string }) {
  return (
    <View style={{ flexBasis: "47%", flexGrow: 1, padding: ODST.s, borderRadius: PROM.m, borderWidth: 1, borderColor: ok ? KOL.linia : KOL.ostrzezenie, backgroundColor: "rgba(255,255,255,0.03)" }}>
      <Text style={[TYP.mikro, { color: KOL.tekst3 }]}>{etyk}</Text>
      <Text style={[TYP.liczba, { color: ok ? KOL.tekst : KOL.ostrzezenie, fontSize: 18 }]}>{wart}{max != null ? <Text style={{ color: KOL.tekst3, fontSize: 13 }}> / {max}</Text> : null}</Text>
      {pod ? <Text style={[TYP.mikro, { color: KOL.tekst3 }]} numberOfLines={2}>{pod}</Text> : null}
    </View>
  );
}

export function PanelRynku({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [zasady, setZasady] = useState(false);
  const [kronAll, setKronAll] = useState(false);
  if (s.zwolniony || !s.kluby[s.mojKlub]) return null;
  const poziom = s.kluby[s.mojKlub].poziom;
  const okno = stanOkna(s);
  const kad = stanKadryPrzepisy(s);
  const rt = stanRynkuTr(s);
  const prop = rt.prop.filter((p) => (p.st === "czeka" || p.st === "kontra") && s.zawodnicy[p.z]);
  const kron = rt.kron.filter((k) => k.s >= s.sezon - 1);
  const okna = kalendarzOkien(s.sezon, poziom);

  const odznaka = okno.otwarte
    ? okno.ostatniDzien ? "OSTATNI DZIEŃ OKNA" : `okno ${okno.nazwa ?? ""}${okno.dniDoKonca != null ? ` · ${okno.biezace && !okno.ostatniTydzien ? `do ${dataTxt(okno.biezace.do)}: ` : ""}${odm(okno.dniDoKonca, "dzień", "dni", "dni")}` : ""}`
    : "okno zamknięte";

  return (
    <View style={{ marginHorizontal: 12, marginTop: 12, padding: ODST.m, borderRadius: PROM.l, borderWidth: 1, borderColor: okno.ostatniTydzien ? KOL.ostrzezenie : akcentA(0.3), backgroundColor: "rgba(255,255,255,0.035)" }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: ODST.s }}>
        <Text style={[TYP.etykieta, { color: KOL.akcent }]} numberOfLines={1}>Rynek transferowy</Text>
        <Odznaka tekst={odznaka} kolor={okno.otwarte ? (okno.ostatniTydzien ? KOL.ostrzezenie : KOL.sukces) : KOL.tekst3} puls={okno.ostatniTydzien} />
      </View>
      <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.xs }]}>
        {okno.otwarte && okno.biezace ? `Okno ${okno.biezace.nazwa}: ${dataTxt(okno.biezace.od)} – ${dataTxt(okno.biezace.do)}. ` : ""}
        {!okno.otwarte && okno.nastepne ? `Następne okno (${okno.nastepne.nazwa}): ${dataTxt(okno.nastepne.od)} – ${dataTxt(okno.nastepne.do)}. ` : ""}
        {okno.ostatniTydzien && !okno.ostatniDzien ? "Ostatni tydzień — kluby przyspieszają, ceny rosną. " : ""}
        {okno.ostatniDzien ? "Dziś zamyka się okno: odpowiedzi klubów przychodzą od ręki. " : ""}
        {!okno.otwarte ? "Wolnych zawodników podpiszesz także teraz." : ""}
      </Text>
      {okna.length > 0 && <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: 2 }]}>Sezon {s.sezon}/{String((s.sezon + 1) % 100).padStart(2, "0")}: {okna.map((o) => `${o.nazwa} ${dataTxt(o.od)}–${dataTxt(o.do)}`).join(" · ")}</Text>}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: ODST.xs, marginTop: ODST.s }}>
        <Licznik etyk="Wypożyczeni do Ciebie" wart={kad.wyp.doMnie} max={kad.wyp.limit} ok={kad.wyp.doMnie < kad.wyp.limit} pod={`max ${LIMIT_KRAJOWY_PARA} z jednego klubu w Polsce (${LIMIT_FIFA_JEDEN_KLUB} z zagranicy) · do 21 lat poza limitem`} />
        <Licznik etyk="Wypożyczeni od Ciebie" wart={kad.wyp.odeMnie} max={kad.wyp.limit} ok={kad.wyp.odeMnie < kad.wyp.limit} pod={kad.wyp.amDo + kad.wyp.amOd ? `amatorzy: ${kad.wyp.amDo} do / ${kad.wyp.amOd} od (bez limitu liczbowego)` : "do 21 lat poza limitem (za granicę: do 21 lat i wychowanek)"} />
        <Licznik etyk="Spoza UE w kadrze" wart={kad.spozaUE} ok pod={kad.limitSpozaUE >= 99 ? "na boisku bez limitu" : `na boisku jednocześnie najwyżej ${kad.limitSpozaUE}`} />
        <Licznik etyk="Młodzieżowcy" wart={kad.mlodziezowcy} max={kad.wymogMlodziezowca ? `wymóg ${kad.wymogMlodziezowca}` : "bez wymogu"} ok={kad.mlodziezowcy >= kad.wymogMlodziezowca} />
      </View>
      <View style={{ marginHorizontal: -12 }}><ZgloszenieKadry s={s} odswiez={odswiez} kompakt /></View>

      {prop.length > 0 && <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.m }]}>Twoje propozycje</Text>}
      {prop.map((p) => {
        const z = s.zawodnicy[p.z]; const kl = s.kluby[p.k];
        return (
          <View key={p.id} style={{ marginTop: ODST.xs, padding: ODST.s, borderRadius: PROM.m, borderWidth: 1, borderColor: p.st === "kontra" || p.typ === "pierwokup" ? KOL.akcent : KOL.linia, backgroundColor: p.st === "kontra" ? akcentA(0.1) : "rgba(255,255,255,0.03)" }}>
            <Text style={[TYP.maly, { color: KOL.tekst, fontWeight: "700" }]}>{imieINazwisko(z)} · {TYP_PROP[p.typ]}{kl ? ` · ${kl.nazwa}` : ""}</Text>
            <Text style={[TYP.mikro, { color: KOL.tekst2 }]}>
              {p.typ === "pierwokup" ? `Masz prawo pierwokupu — najlepsza oferta: ${zl(p.kw)}. Wyrównaj albo odpuść.` : p.st === "kontra" ? (p.tekst ?? "Kontroferta.") : `Czekasz na odpowiedź${p.kw ? ` · ${zl(Math.abs(p.kw))}` : ""}.`}
            </Text>
            <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.xs }}>
              {p.typ === "pierwokup" && <View style={{ flex: 1 }}><Przycisk tekst="Wyrównaj" ikona="✋" maly onPress={() => { const b = skorzystajZPierwokupu(s, p.id); odswiez(); komunikat(b ?? `${imieINazwisko(z)} przechodzi do Ciebie za ${zl(p.kw)}.`); }} /></View>}
              {p.typ !== "pierwokup" && p.st === "kontra" && <View style={{ flex: 1 }}><Przycisk tekst="Przyjmij" ikona="✅" maly onPress={() => { const b = przyjmijKontre(s, p.id); odswiez(); komunikat(b ?? "Gotowe — szczegóły w wiadomościach."); }} /></View>}
              <View style={{ flex: 1 }}><Przycisk tekst={p.typ === "pierwokup" ? "Odpuść" : p.st === "kontra" ? "Odrzuć" : "Wycofaj"} wariant="drugi" maly onPress={() => { odrzucPropozycje(s, p.id); odswiez(); }} /></View>
            </View>
          </View>
        );
      })}

      {kron.length > 0 && <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.m }]}>Z mediów</Text>}
      {(kronAll ? kron.slice(0, 15) : kron.slice(0, 3)).map((k, i) => (
        <View key={i} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: KOL.linia }}>
          <Text style={[TYP.maly, { color: k.w >= 2 ? KOL.tekst : KOL.tekst2, fontWeight: k.w >= 2 ? "700" : "500" }]}>{k.t}</Text>
          <Text style={[TYP.mikro, { color: KOL.tekst3 }]}>{k.zr}</Text>
        </View>
      ))}
      {kron.length > 3 && <Pressable onPress={() => setKronAll(!kronAll)} style={{ minHeight: DOTYK, justifyContent: "center" }}><Text style={[TYP.maly, { color: KOL.akcent }]}>{kronAll ? "Zwiń" : `Więcej (${Math.min(15, kron.length) - 3})`}</Text></Pressable>}

      <PrawaZeSprzedazy s={s} />

      <Pressable onPress={() => setZasady(!zasady)} style={{ minHeight: DOTYK, justifyContent: "center", marginTop: ODST.xs }}>
        <Text style={[TYP.maly, { color: KOL.akcent, fontWeight: "700" }]}>{zasady ? "▾" : "▸"} Zasady rynku (PZPN, FIFA)</Text>
      </Pressable>
      {zasady && zasadyRynku(s).map((t, i) => <Text key={i} style={[TYP.maly, { color: KOL.tekst2, marginBottom: ODST.xs }]}>• {t}</Text>)}
    </View>
  );
}
