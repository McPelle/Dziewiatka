// Punkt 43: zakładka „Liczby” w Tabeli — liga w liczbach jak w serwisach ligowych: przegląd sezonu, rankingi indywidualne
// (strzelcy, asysty, kanadyjka, czyste konta, minuty, oceny, kartki, młodzież), drużyny (dom/wyjazd, serie, wyniki),
// frekwencja, xG, rozkład goli w czasie, struktura składów. Dane: engine/statystykiLigowe → ligaWLiczbach.
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import type { Liga, StanGry } from "../../engine/types";
import { ligaWLiczbach, type PozycjaRankingu, type WierszKlubu } from "../../engine/statystykiLigowe";
import { KOL, ODST, PasekLiczb, TYP } from "../ds";
import { PustyStan } from "../komponenty";
import { M } from "../motyw";
import { liczbaPL, MalyKafel, Sekcja, Segmenty, SiatkaKafli, WierszRankingu } from "./wspolne";
import { odm } from "../../engine/losuj";

type Dzial = "zawodnicy" | "druzyny" | "kibice";

export function LigaWLiczbach({ s, liga, onZawodnik, onKlub }: { s: StanGry; liga: Liga; onZawodnik: (id: string) => void; onKlub: (id: string) => void }) {
  const d = useMemo(() => ligaWLiczbach(s, liga), [s, liga, s.kolejka, s.dzien]);
  const [dzial, setDzial] = useState<Dzial>("zawodnicy");
  const [ranking, setRanking] = useState<"strzelcy" | "asystenci" | "kanadyjka" | "bramkarze" | "minuty" | "oceny" | "kartki" | "mlodziez">("strzelcy");
  const [pelnaLista, setPelnaLista] = useState(false);
  if (!d.mecze) return <Sekcja tytul="Liga w liczbach"><PustyStan ikona="📊" tytul="Sezon jeszcze się nie zaczął" podpowiedz="Statystyki ligi pojawią się po pierwszej kolejce." /></Sekcja>;
  const nazwaK = (id: string) => s.kluby[id]?.nazwa ?? "—";
  const wierszZ = (p: PozycjaRankingu, i: number, jedn = "") => (
    <WierszRankingu key={p.z.id + i} nr={i + 1} klub={s.kluby[p.klubId]} tytul={`${p.z.imie} ${p.z.nazwisko}`} podpis={[nazwaK(p.klubId), p.dod].filter(Boolean).join(" · ")}
      wartosc={`${typeof p.v === "number" && !Number.isInteger(p.v) ? liczbaPL(p.v, 1) : liczbaPL(p.v)}${jedn}`} moj={p.klubId === s.mojKlub} onPress={() => onZawodnik(p.z.id)} />
  );
  const wierszK = (w: WierszKlubu, i: number, jedn = "") => (
    <WierszRankingu key={w.klubId + i} nr={i + 1} klub={s.kluby[w.klubId]} tytul={nazwaK(w.klubId)} podpis={w.dod}
      wartosc={`${Number.isInteger(w.v) ? liczbaPL(w.v) : liczbaPL(w.v, 1)}${jedn}`} moj={w.klubId === s.mojKlub} onPress={() => onKlub(w.klubId)} />
  );
  const ileGoliCzas = d.goleI + d.goleII;
  const RANKINGI: [typeof ranking, string][] = [["strzelcy", "Gole"], ["asystenci", "Asysty"], ["kanadyjka", "Kanadyjka"], ["bramkarze", "Czyste konta"], ...(d.pelne ? [["minuty", "Minuty"], ["oceny", "Oceny"]] as [typeof ranking, string][] : []), ["kartki", "Kartki"], ...(d.pelne ? [["mlodziez", "U-21"]] as [typeof ranking, string][] : [])];
  const lista = ranking === "kartki" ? d.zolte : d[ranking];
  return (
    <View>
      <PasekLiczb wKarcie tytul="Sezon w skrócie" statystyki={[
        { e: "Mecze", v: d.mecze },
        { e: "Gole", v: d.gole },
        { e: "Na mecz", v: liczbaPL(d.sredniaGoli, 2), kolor: M.akcent },
        { e: "0:0", v: d.bezbramkowe },
      ]} />
      <View style={{ marginHorizontal: ODST.m, marginTop: ODST.m }}>
        <Segmenty opcje={[["zawodnicy", "Zawodnicy"], ["druzyny", "Drużyny"], ["kibice", "Kibice i xG"]]} wartosc={dzial} na={setDzial} />
      </View>

      {dzial === "zawodnicy" ? (
        <>
          <Sekcja tytul="Rankingi indywidualne" licznik={RANKINGI.find(([k]) => k === ranking)?.[1]}
            opis={d.pelne ? "Tylko mecze ligowe tego sezonu. Oceny: zawodnicy z co najmniej 40% minut drużyny." : "Liga spoza Twojej rozgrywki — dane podstawowe (gole, asysty, czyste konta)."}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: ODST.s, marginHorizontal: -ODST.l }} contentContainerStyle={{ gap: ODST.xs, paddingHorizontal: ODST.l }}>
              {RANKINGI.map(([k, n]) => (
                <Text key={k} onPress={() => { setRanking(k); setPelnaLista(false); }} accessibilityRole="button" accessibilityState={{ selected: k === ranking }}
                  style={[TYP.maly, { minHeight: 44, lineHeight: 44, paddingHorizontal: ODST.m, borderRadius: 22, overflow: "hidden", fontWeight: "800", color: k === ranking ? M.naAkcencie : KOL.tekst2, backgroundColor: k === ranking ? M.akcent : "rgba(255,255,255,0.06)" }]}>{n}</Text>
              ))}
            </ScrollView>
            {lista.length ? (pelnaLista ? lista : lista.slice(0, 5)).map((p, i) => wierszZ(p, i, ranking === "minuty" ? "'" : "")) : <PustyStan maly ikona="📋" tytul="Jeszcze pusto" />}
            {lista.length > 5 ? <Text onPress={() => setPelnaLista((x) => !x)} accessibilityRole="button" style={[TYP.maly, { color: M.akcent, fontWeight: "800", minHeight: 44, lineHeight: 44, textAlign: "center" }]}>{pelnaLista ? "Pokaż mniej" : `Pokaż ${lista.length}`}</Text> : null}
            {ranking === "kartki" && d.czerwone.length ? (
              <>
                <Text style={[TYP.etykieta, { color: KOL.kartkaCzerwona, marginTop: ODST.m }]}>Czerwone kartki</Text>
                {d.czerwone.slice(0, 5).map((p, i) => wierszZ(p, i))}
              </>
            ) : null}
          </Sekcja>
          {d.pelne && (d.hattricki.length || d.najszybszy) ? (
            <Sekcja tytul="Wyczyny sezonu">
              {d.najszybszy ? <Text style={[TYP.tresc, { color: KOL.tekst }]}>⚡ Najszybszy gol: <Text style={{ fontWeight: "800" }}>{d.najszybszy.min}'</Text> — {d.najszybszy.z ? `${d.najszybszy.z.imie} ${d.najszybszy.z.nazwisko}` : "—"} ({nazwaK(d.najszybszy.klubId)}, {d.najszybszy.kolejka + 1}. kolejka)</Text> : null}
              {d.hattricki.slice(0, 6).map((h, i) => (
                <Text key={i} style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.xs }]}>🎩 {h.z ? `${h.z.imie} ${h.z.nazwisko}` : "—"} — {h.gole} gole przeciw {nazwaK(h.rywal)} ({h.kolejka + 1}. kol.)</Text>
              ))}
            </Sekcja>
          ) : null}
        </>
      ) : null}

      {dzial === "druzyny" ? (
        <>
          <Sekcja tytul="Wyniki meczów">
            <SiatkaKafli>
              <MalyKafel e="Gospodarze" v={`${d.procDom}%`} pod="zwycięstw" kolor={KOL.sukces} />
              <MalyKafel e="Remisy" v={`${d.procRemis}%`} />
              <MalyKafel e="Goście" v={`${d.procWyjazd}%`} pod="zwycięstw" kolor={KOL.info} />
              {d.najlepszyAtak ? <MalyKafel e="Najlepszy atak" v={d.najlepszyAtak.v} pod={nazwaK(d.najlepszyAtak.klubId)} /> : null}
              {d.najlepszaObrona ? <MalyKafel e="Najlepsza obrona" v={d.najlepszaObrona.v} pod={nazwaK(d.najlepszaObrona.klubId)} /> : null}
              {d.najwiecejRemisow ? <MalyKafel e="Najwięcej remisów" v={d.najwiecejRemisow.v} pod={nazwaK(d.najwiecejRemisow.klubId)} /> : null}
            </SiatkaKafli>
          </Sekcja>
          {d.pelne && ileGoliCzas ? (
            <Sekcja tytul="Kiedy padają gole" opis="Rozkład goli z gry i karnych w lidze (bez samobójczych).">
              <SiatkaKafli>
                <MalyKafel e="I połowa" v={`${Math.round((d.goleI / ileGoliCzas) * 100)}%`} pod={odm(d.goleI, "gol", "gole", "goli")} />
                <MalyKafel e="II połowa" v={`${Math.round((d.goleII / ileGoliCzas) * 100)}%`} pod={odm(d.goleII, "gol", "gole", "goli")} />
                <MalyKafel e="Od 76. min" v={d.golePozno} pod="końcówki" kolor={KOL.ostrzezenie} />
                <MalyKafel e="Doliczony czas" v={d.goleDoliczony} />
                <MalyKafel e="Z karnych" v={d.karne} />
                <MalyKafel e="Samobójcze" v={d.samoboje} />
              </SiatkaKafli>
            </Sekcja>
          ) : null}
          <Sekcja tytul="Najlepsi u siebie">{d.dom.map((w, i) => wierszK(w, i, " pkt"))}</Sekcja>
          <Sekcja tytul="Najlepsi na wyjazdach">{d.wyjazd.map((w, i) => wierszK(w, i, " pkt"))}</Sekcja>
          <Sekcja tytul="Serie" opis="Najdłuższe w sezonie; ● — seria trwa.">
            <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Bez porażki</Text>
            {d.bezPorazki.slice(0, 3).map((x, i) => wierszK({ klubId: x.klubId, v: x.dl, dod: x.trwa ? "● trwa" : undefined }, i))}
            <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.s }]}>Zwycięstw z rzędu</Text>
            {d.zwyciestwa.slice(0, 3).map((x, i) => wierszK({ klubId: x.klubId, v: x.dl, dod: x.trwa ? "● trwa" : undefined }, i))}
            <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.s }]}>Bez zwycięstwa</Text>
            {d.bezZwyciestwa.slice(0, 3).map((x, i) => wierszK({ klubId: x.klubId, v: x.dl, dod: x.trwa ? "● trwa" : undefined }, i))}
          </Sekcja>
          <Sekcja tytul="Czyste konta drużyn">{d.czysteKontaDruzyn.map((w, i) => wierszK(w, i))}</Sekcja>
          <Sekcja tytul="Najwyższe wygrane">
            {d.wygrane.map((w, i) => <WierszRankingu key={i} nr={i + 1} klub={s.kluby[w.gd >= w.gg ? w.dom : w.gosc]} tytul={`${nazwaK(w.dom)} — ${nazwaK(w.gosc)}`} podpis={`${w.kolejka + 1}. kolejka`} wartosc={`${w.gd}:${w.gg}`} moj={w.dom === s.mojKlub || w.gosc === s.mojKlub} />)}
          </Sekcja>
          {d.pelne && d.wiekXI.length ? (
            <Sekcja tytul="Struktura składów" opis="Średni wiek wyjściowej jedenastki, minuty młodzieżowców i udział minut obcokrajowców.">
              <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Najmłodsze XI</Text>
              {d.wiekXI.slice(0, 3).map((w, i) => wierszK(w, i, " l."))}
              <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.s }]}>Minuty młodzieżowców</Text>
              {d.mlodziezowcyKlubow.slice(0, 3).map((w, i) => wierszK(w, i, "'"))}
              {d.obcokrajowcy.length ? <><Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.s }]}>Minuty obcokrajowców</Text>{d.obcokrajowcy.slice(0, 3).map((w, i) => wierszK(w, i, "%"))}</> : null}
            </Sekcja>
          ) : null}
        </>
      ) : null}

      {dzial === "kibice" ? (
        d.pelne ? (
          <>
            <PasekLiczb wKarcie tytul="Frekwencja" statystyki={[
              { e: "Średnio", v: liczbaPL(d.frekwencjaSrednia), kolor: M.akcent },
              { e: "Razem", v: liczbaPL(d.frekwencjaRazem) },
              ...(d.rekordWidzow ? [{ e: "Rekord", v: liczbaPL(d.rekordWidzow.widzowie) }] : []),
            ]} />
            {d.rekordWidzow ? <Text style={[TYP.maly, { color: KOL.tekst3, marginHorizontal: ODST.l, marginTop: ODST.xs }]}>Rekord: {nazwaK(d.rekordWidzow.dom)} — {nazwaK(d.rekordWidzow.gosc)}, {d.rekordWidzow.kolejka + 1}. kolejka.</Text> : null}
            <Sekcja tytul="Średnia widzów">{d.frekwencja.length ? d.frekwencja.map((w, i) => wierszK(w, i)) : <PustyStan maly ikona="🎟️" tytul="Brak meczów domowych" />}</Sekcja>
            <Sekcja tytul="Oczekiwane gole (xG)" opis="xG za — jakość sytuacji stworzonych, xG przeciw — dopuszczonych. Gole ponad xG to skuteczność albo szczęście.">
              {[...d.xg].sort((a, b) => (b.za - b.przeciw) - (a.za - a.przeciw)).map((x, i) => (
                <WierszRankingu key={x.klubId} nr={i + 1} klub={s.kluby[x.klubId]} tytul={nazwaK(x.klubId)} moj={x.klubId === s.mojKlub} onPress={() => onKlub(x.klubId)}
                  podpis={`xG ${liczbaPL(x.za, 1)} : ${liczbaPL(x.przeciw, 1)} · bramki ${x.gole}:${x.stracone}`}
                  wartosc={`${x.za - x.przeciw >= 0 ? "+" : "−"}${liczbaPL(Math.abs(x.za - x.przeciw), 1)}`} kolorWartosci={x.za >= x.przeciw ? KOL.sukces : KOL.blad} />
              ))}
            </Sekcja>
          </>
        ) : <Sekcja tytul="Kibice i xG"><PustyStan ikona="🎟️" tytul="Tylko Twoja liga" podpowiedz="Frekwencję i xG zbieramy dla ligi, w której grasz." /></Sekcja>
      ) : null}
      <View style={{ height: ODST.l }} />
    </View>
  );
}
