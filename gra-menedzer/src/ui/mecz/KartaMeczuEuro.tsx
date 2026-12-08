// Karta meczu europejskich pucharów (LM / LE / LK, eliminacje, faza ligowa, faza pucharowa) — ten sam wygląd co karta meczu
// ligowego (src/ui/mecz/KartaMeczu.tsx). Mecz rozegrany → relacja (wynik, dogrywka/karne, przebieg: strzelcy i kartki — dla meczów
// klubu gracza z nazwiskami z krótkiego zapisu `MeczU.zt`, dla innych ze strzelców `MeczU.strz`; stadion, widzowie, sędzia,
// dwumecz). Mecz przyszły → zapowiedź (forma w pucharach, tabela fazy ligowej, współczynniki, pierwszy mecz dwumeczu,
// kontuzje i pauzy oraz przewidywany skład polskiego klubu, podgląd prawdziwego klubu zagranicznego).
// Ładowany leniwie (dane 420 klubów europejskich): EuropejskiePuchary.tsx, PucharEkran.tsx.
import { useMemo, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { MeczU, ParaU, SezonUefa } from "../../engine/generatorPucharowEuropejskich/typy";
import { NAZWA_R, nazwaEtapu } from "../../engine/generatorPucharowEuropejskich/dostep";
import { tabelaLP, tekstWyniku, wynikPary } from "../../engine/generatorPucharowEuropejskich/symulacja";
import { klubPoId } from "../../engine/generatorPucharowEuropejskich/obsada";
import { KRAJE } from "../../engine/generatorPucharowEuropejskich/wspolczynniki";
import { rozkodujZdarzenia } from "../../engine/zdarzeniaKompakt";
import { absencjeKlubu, przewidywanySklad, type ZnakFormy } from "../../engine/kartaMeczu";
import { imieINazwisko } from "../../engine/odmiana";
import { HerbUczestnika } from "../KlubEuroWiersz";
import { PlakietkaPoz, WierszDanych } from "../komponenty";
import { ProfilZawodnika } from "../ProfilZawodnika";
import { PodgladKlubuEuro } from "../PodgladKlubuEuro";
import { CZCIONKA, K, st } from "../styl";
import { M, akcentA } from "../motyw";
import { dec, liczba } from "../format";

/** Co otworzyć: konkretny mecz (id w `sz.mecze`) albo parę (dwumecz — gdy mecze tła usunięto z zapisu, zostaje wynik pary). */
export interface CelKartyEuro { mecz?: string; para?: ParaU }

const dt = (t?: string) => (t ? `${t.slice(8)}.${t.slice(5, 7)}.${t.slice(0, 4)}` : "");
const idGry = (k: string) => (k.startsWith("pl:") ? k.slice(3) : undefined);
const IKONA: Record<string, string> = { gol: "⚽", samoboj: "⚽", zolta: "🟨", czerwona: "🟥", kontuzja: "🚑" };
const KOLOR: Record<ZnakFormy, string> = { W: K.zielony, R: "#e8c547", P: K.czerwony };

function etapMeczu(m: MeczU): string {
  return `${NAZWA_R[m.r]} · ${m.e === "LP" ? `faza ligowa, ${m.md}. kolejka` : nazwaEtapu(m.r, m.e)}${m.n === 1 ? " · 1. mecz" : m.n === 2 ? " · rewanż" : ""}`;
}
/** Forma drużyny w tegorocznych pucharach (do daty meczu, wyłącznie). */
function formaEuro(sz: SezonUefa, k: string, przed: string): { z: ZnakFormy; t: string }[] {
  return Object.values(sz.mecze).filter((m) => (m.d === k || m.g === k) && m.gd != null && m.data < przed).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5)
    .map((m) => { const my = m.d === k ? m.gd! : m.gg!, oni = m.d === k ? m.gg! : m.gd!; const kar = m.k ? (m.d === k ? m.k[0] - m.k[1] : m.k[1] - m.k[0]) : 0;
      return { z: my > oni ? "W" : my < oni ? "P" : kar > 0 ? "W" : kar < 0 ? "P" : "R", t: `${sz.uczestnicy[m.d === k ? m.g : m.d]?.nazwa ?? "?"} ${my}:${oni}` }; });
}
function stadionMeczu(s: StanGry, sz: SezonUefa, m: MeczU): { nazwa?: string; miasto?: string; poj?: number } {
  if (m.obiekt) return { nazwa: m.obiekt };
  const id = idGry(m.d); const pl = id ? s.kluby[id] : undefined; const zag = pl ? undefined : klubPoId(m.d);
  return pl ? { nazwa: pl.stadion, miasto: pl.miasto, poj: pl.pojemnosc } : zag ? { nazwa: zag.stadion, miasto: zag.miasto, poj: zag.pojemnosc } : {};
}

function Druzyna({ sz, k, wyrozniona }: { sz: SezonUefa; k: string; wyrozniona?: boolean }) {
  const u = sz.uczestnicy[k];
  return (
    <View style={{ flex: 1, alignItems: "center" }}>
      <HerbUczestnika nazwa={u?.nazwa ?? k} kraj={u?.kraj} rozmiar={52} />
      <Text numberOfLines={2} style={{ color: K.tekst, fontSize: 13.5, fontWeight: wyrozniona ? "900" : "700", textAlign: "center", marginTop: 6, fontFamily: CZCIONKA }}>{u?.nazwa ?? k}</Text>
      {u?.kraj ? <Text style={[st.maly, { fontSize: 11 }]}>{KRAJE[u.kraj]?.nazwa ?? u.kraj}</Text> : null}
    </View>
  );
}

/** Przebieg meczu: z krótkiego zapisu (mecz gracza — nazwiska, kartki, urazy) albo z listy strzelców. */
function Przebieg({ s, sz, m, profil }: { s: StanGry; sz: SezonUefa; m: MeczU; profil: (id: string) => void }) {
  type W = { min: number; lewo: boolean; t: string; id?: string; gol?: boolean };
  const lista: W[] = [];
  if (m.zt && m.ids) {
    for (const e of rozkodujZdarzenia(m.zt, m.ids[0], m.ids[1])) {
      const z = s.zawodnicy[e.zawodnikId]; const n = z ? `${z.imie ? `${z.imie[0]}. ` : ""}${z.nazwisko}` : "—";
      const ik = IKONA[e.typ] ?? "•";
      lista.push({ min: e.min, lewo: e.klubId === m.ids[0], id: z ? e.zawodnikId : undefined, gol: e.typ === "gol" || e.typ === "samoboj",
        t: e.typ === "samoboj" ? `${ik} gol samobójczy${z ? ` (${n})` : ""}` : `${ik} ${n}${e.opis === "rzut karny" ? " (k.)" : ""}` });
    }
  } else for (const [min, strona, n] of m.strz ?? []) lista.push({ min, lewo: strona === 0, gol: true, t: n === "samobójczy" ? "⚽ gol samobójczy" : `⚽ ${n}` });
  let gd = 0, gg = 0;
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>Przebieg meczu</Text>
      {lista.length ? lista.map((x, i) => {
        if (x.gol) { if (x.lewo) gd++; else gg++; }
        const min = x.min > 120 ? `120+${x.min - 120}` : x.min > 90 && !m.dg ? `90+${x.min - 90}` : `${x.min}`;
        const tekst = <Text style={[st.tekst, { fontSize: 13.5, textAlign: x.lewo ? "right" : "left" }]} numberOfLines={2}>{x.t}</Text>;
        return (
          <View key={i} style={[st.wiersz, { paddingVertical: 3 }]}>
            <View style={{ flex: 1 }}>{x.lewo ? (x.id ? <Pressable onPress={() => profil(x.id!)}>{tekst}</Pressable> : tekst) : null}</View>
            <Text style={[st.maly, { width: 62, textAlign: "center" }]}>{min}'{x.gol ? <Text style={{ color: M.akcent, fontWeight: "800" }}>{`  ${gd}:${gg}`}</Text> : null}</Text>
            <View style={{ flex: 1 }}>{!x.lewo ? (x.id ? <Pressable onPress={() => profil(x.id!)}>{tekst}</Pressable> : tekst) : null}</View>
          </View>);
      }) : <Text style={[st.maly, { textAlign: "center" }]}>{m.gd || m.gg ? "Strzelcy nieznani." : "Bez bramek."}</Text>}
      {m.k ? <Text style={[st.maly, { textAlign: "center", marginTop: 6, fontWeight: "800" }]}>Rzuty karne: {m.k[0]}:{m.k[1]}</Text> : null}
      {(m.zolte || m.czerwone) && !(m.zt && m.ids) ? <Text style={[st.maly, { textAlign: "center", marginTop: 4 }]}>Kartki: 🟨 {m.zolte?.[0] ?? 0}:{m.zolte?.[1] ?? 0}{m.czerwone && (m.czerwone[0] || m.czerwone[1]) ? ` · 🟥 ${m.czerwone[0]}:${m.czerwone[1]}` : ""}</Text> : null}
    </View>
  );
}

function Forma({ f }: { f: { z: ZnakFormy; t: string }[] }) {
  if (!f.length) return <Text style={st.maly}>—</Text>;
  return <View style={{ gap: 2 }}>{f.map((x, i) => (
    <View key={i} style={[st.wiersz, { gap: 5 }]}>
      <View style={{ width: 18, height: 18, borderRadius: 5, backgroundColor: KOLOR[x.z], alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#10231a", fontWeight: "900", fontSize: 10.5 }}>{x.z === "W" ? "Z" : x.z}</Text></View>
      <Text style={[st.maly, { fontSize: 11.5, flex: 1 }]} numberOfLines={1}>{x.t}</Text>
    </View>))}</View>;
}

/** Zapowiedź: forma w pucharach, faza ligowa, współczynniki, pierwszy mecz, absencje/skład polskiego klubu, podgląd rywala. */
function Zapowiedz({ s, sz, m, profil }: { s: StanGry; sz: SezonUefa; m: MeczU; profil: (id: string) => void }) {
  const [podglad, setPodglad] = useState<string | null>(null);
  const tab = useMemo(() => (m.e === "LP" ? sz.rozg[m.r].tabela ?? tabelaLP(sz, m.r) : []), [sz, m.r, m.e]);
  const poz = (k: string) => { const i = tab.findIndex((w) => w.k === k); return i < 0 ? "—" : `${i + 1}. · ${tab[i].pkt} pkt · ${tab[i].bz}:${tab[i].bs}`; };
  const para = m.para ? sz.rozg[m.r].pary[m.e]?.find((p) => p.id === m.para) : undefined;
  const pierwszy = m.n === 2 && para ? sz.mecze[para.mecze[0]] : undefined;
  const Dwie = ({ tytul, a, b }: { tytul: string; a: ReactNode; b: ReactNode }) => (
    <View style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
      <Text style={[st.maly, { textAlign: "center", fontWeight: "800", marginBottom: 4 }]}>{tytul}</Text>
      <View style={[st.wiersz, { justifyContent: "space-between", alignItems: "flex-start", gap: 10 }]}><View style={{ flex: 1 }}>{a}</View><View style={{ flex: 1 }}>{b}</View></View>
    </View>
  );
  const polskie = [m.d, m.g].map((k) => { const id = idGry(k) ?? (k === sz.mojKlub ? s.mojKlub : undefined); return id && s.kluby[id] ? id : undefined; });
  const zaw = (id: string) => s.zawodnicy[id];
  return (
    <>
      <View style={st.karta}>
        <Text style={st.naglowek}>Przed meczem</Text>
        <Dwie tytul="Forma w pucharach (ostatnie 5)" a={<Forma f={formaEuro(sz, m.d, m.data)} />} b={<Forma f={formaEuro(sz, m.g, m.data)} />} />
        {tab.length ? <Dwie tytul="Faza ligowa" a={<Text style={st.tekst}>{poz(m.d)}</Text>} b={<Text style={[st.tekst, { textAlign: "right" }]}>{poz(m.g)}</Text>} /> : null}
        <Dwie tytul="Współczynnik UEFA" a={<Text style={st.tekst}>{sz.uczestnicy[m.d] ? dec(sz.uczestnicy[m.d].wsp, 3) : "—"}</Text>} b={<Text style={[st.tekst, { textAlign: "right" }]}>{sz.uczestnicy[m.g] ? dec(sz.uczestnicy[m.g].wsp, 3) : "—"}</Text>} />
        <Dwie tytul="Droga do pucharów" a={<Text style={st.maly}>{sz.uczestnicy[m.d]?.opis ?? "—"}</Text>} b={<Text style={[st.maly, { textAlign: "right" }]}>{sz.uczestnicy[m.g]?.opis ?? "—"}</Text>} />
        {pierwszy?.gd != null ? <Text style={[st.tekst, { textAlign: "center", marginTop: 6 }]}>Pierwszy mecz: {sz.uczestnicy[pierwszy.d]?.nazwa} — {sz.uczestnicy[pierwszy.g]?.nazwa} <Text style={{ fontWeight: "900", color: M.akcent }}>{tekstWyniku(pierwszy)}</Text></Text> : null}
        {m.n === 1 ? <Text style={[st.maly, { textAlign: "center", marginTop: 6 }]}>Dwumecz: o awansie decyduje suma bramek (bez reguły goli na wyjeździe), przy remisie dogrywka i rzuty karne.</Text> : null}
      </View>
      {polskie.some(Boolean) && (
        <View style={st.karta}>
          <Text style={st.naglowek}>Kontuzje, pauzy i przewidywany skład</Text>
          <View style={[st.wiersz, { alignItems: "flex-start", gap: 10 }]}>
            {polskie.map((id, j) => (
              <View key={j} style={{ flex: 1, minWidth: 0 }}>
                {id ? <>
                  {absencjeKlubu(s, id).map((a) => (<Pressable key={a.id} onPress={() => profil(a.id)}><Text style={[st.maly, { textAlign: j ? "right" : "left" }]} numberOfLines={2}>{zaw(a.id) ? imieINazwisko(zaw(a.id)) : "?"} — {a.powod}</Text></Pressable>))}
                  {przewidywanySklad(s, id).ids.map((zid) => { const p = zaw(zid); return p ? (
                    <Pressable key={zid} onPress={() => profil(zid)} style={[st.wiersz, { gap: 5, paddingVertical: 2, flexDirection: j ? "row-reverse" : "row" }]}>
                      <PlakietkaPoz poz={p.poz} maly />
                      <Text style={[st.tekst, { fontSize: 12.5, flex: 1, textAlign: j ? "right" : "left" }]} numberOfLines={1}>{p.imie ? `${p.imie[0]}. ` : ""}{p.nazwisko}</Text>
                    </Pressable>) : null; })}
                </> : (
                  <Pressable onPress={() => setPodglad(podglad === (j ? m.g : m.d) ? null : j ? m.g : m.d)} style={[st.przyciskMaly, { alignSelf: j ? "flex-end" : "flex-start" }]}>
                    <Text style={st.przyciskMalyTekst}>{podglad === (j ? m.g : m.d) ? "zwiń" : "Skład i klub ›"}</Text>
                  </Pressable>)}
              </View>))}
          </View>
        </View>
      )}
      {[m.d, m.g].filter((k) => !k.startsWith("pl:") && k !== sz.mojKlub).map((k) => (polskie.some(Boolean) ? podglad === k : true) ? (
        <View key={k} style={st.karta}>
          <Text style={st.naglowek}>{sz.uczestnicy[k]?.nazwa ?? k}</Text>
          <PodgladKlubuEuro nazwa={sz.uczestnicy[k]?.nazwa ?? k} dzis={m.data} />
        </View>) : null)}
    </>
  );
}

function BlokMeczu({ s, sz, m, profil }: { s: StanGry; sz: SezonUefa; m: MeczU; profil: (id: string) => void }) {
  const gral = m.gd != null;
  const sd = stadionMeczu(s, sz, m);
  const para = m.para ? sz.rozg[m.r].pary[m.e]?.find((p) => p.id === m.para) : undefined;
  return (
    <>
      <View style={st.karta}>
        <Text style={[st.maly, { textAlign: "center", marginBottom: 8 }]}>{etapMeczu(m)} · {dt(m.data)}{m.godz ? `, ${m.godz}` : ""}</Text>
        <View style={[st.wiersz, { justifyContent: "space-between" }]}>
          <Druzyna sz={sz} k={m.d} wyrozniona={m.d === sz.mojKlub} />
          {gral ? (
            <View style={{ marginHorizontal: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: K.liniaMocna }}>
              <Text style={{ color: K.tekst, fontSize: 32, fontWeight: "900", fontFamily: CZCIONKA, textAlign: "center" }}>{m.gd}:{m.gg}</Text>
              <Text style={{ color: K.szary, fontSize: 10, fontWeight: "900", letterSpacing: 1.2, textAlign: "center" }}>{m.k ? `K. ${m.k[0]}:${m.k[1]}` : m.dg ? "PO DOGRYWCE" : "KONIEC"}</Text>
            </View>
          ) : (
            <View style={{ marginHorizontal: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: akcentA(0.12), borderWidth: 1, borderColor: M.akcent }}>
              <Text style={{ color: M.akcent, fontSize: 22, fontWeight: "900", fontFamily: CZCIONKA, textAlign: "center" }}>vs</Text>
            </View>
          )}
          <Druzyna sz={sz} k={m.g} wyrozniona={m.g === sz.mojKlub} />
        </View>
        {para?.zw && para.mecze.length > 1 && m.n === 2 ? <Text style={[st.tekst, { textAlign: "center", marginTop: 8 }]}>Dwumecz {wynikPary(sz, para)} — awans: <Text style={{ fontWeight: "900", color: M.akcent }}>{sz.uczestnicy[para.zw]?.nazwa}</Text></Text> : null}
      </View>
      {gral ? <Przebieg s={s} sz={sz} m={m} profil={profil} /> : null}
      <View style={st.karta}>
        <Text style={st.naglowek}>Stadion i sędziowie</Text>
        <WierszDanych pierwszy etyk="Stadion" wart={sd.nazwa ?? "—"} />
        {sd.miasto ? <WierszDanych etyk="Miasto" wart={sd.miasto} /> : null}
        {m.neutr ? <WierszDanych etyk="Uwaga" wart="finał na neutralnym stadionie" /> : null}
        {m.widzowie ? <WierszDanych etyk="Widzowie" wart={liczba(m.widzowie)} /> : sd.poj ? <WierszDanych etyk="Pojemność" wart={liczba(sd.poj)} /> : null}
        <WierszDanych etyk="Sędzia" wart={m.sedzia ?? (gral ? "—" : "obsadę UEFA ogłasza na kilka dni przed meczem")} />
        {m.pirotechnika ? <WierszDanych etyk="Kara UEFA" wart={`${liczba(m.pirotechnika)} €`} /> : null}
      </View>
      {!gral ? <Zapowiedz s={s} sz={sz} m={m} profil={profil} /> : null}
    </>
  );
}

export function KartaMeczuEuro({ s, cel, onClose }: { s: StanGry; cel: CelKartyEuro | null; onClose: () => void }) {
  const [profil, setProfil] = useState<string | null>(null); const [, setT] = useState(0);
  const sz = s.uefa;
  const para = cel?.para;
  const mecze = sz && cel ? (cel.mecz ? [sz.mecze[cel.mecz]] : (para?.mecze ?? []).map((id) => sz.mecze[id])).filter(Boolean) as MeczU[] : [];
  const gral = mecze.some((m) => m.gd != null) || !!para?.w;
  return (
    <Modal visible={!!cel} animationType="slide" onRequestClose={onClose}>
      <View style={[st.ekran, { paddingTop: 6 }]}>
        <View style={[st.wiersz, { paddingHorizontal: 12, paddingVertical: 8, gap: 8 }]}>
          <Pressable onPress={onClose} style={{ paddingVertical: 6, paddingRight: 10 }}><Text style={[st.tekst, { color: M.akcent, fontWeight: "800" }]}>← Wróć</Text></Pressable>
          <Text style={[st.tekst, { flex: 1, fontWeight: "900", textAlign: "right" }]} numberOfLines={1}>{gral ? "Relacja z meczu" : "Zapowiedź meczu"}</Text>
        </View>
        {sz && cel && <ScrollView contentContainerStyle={{ paddingBottom: 36 }}>
          {mecze.length ? mecze.map((m) => <BlokMeczu key={m.id} s={s} sz={sz} m={m} profil={setProfil} />)
            : para ? (
              <View style={st.karta}>
                <Text style={[st.maly, { textAlign: "center", marginBottom: 8 }]}>{NAZWA_R[para.r]} · {nazwaEtapu(para.r, para.e)}</Text>
                <View style={[st.wiersz, { justifyContent: "space-between" }]}>
                  <Druzyna sz={sz} k={para.a} /><Text style={{ color: K.tekst, fontSize: 18, fontWeight: "900", fontFamily: CZCIONKA, textAlign: "center", maxWidth: 130 }}>{wynikPary(sz, para)}</Text><Druzyna sz={sz} k={para.b} />
                </View>
                {para.zw ? <Text style={[st.tekst, { textAlign: "center", marginTop: 8 }]}>Awans: <Text style={{ fontWeight: "900", color: M.akcent }}>{sz.uczestnicy[para.zw]?.nazwa}</Text></Text> : null}
                <Text style={[st.maly, { marginTop: 8 }]}>Z tego dwumeczu zachował się wynik — przebieg (strzelcy, kartki) zapisywany jest dla meczów polskich klubów i Twojej drużyny.</Text>
              </View>
            ) : <Text style={[st.maly, { padding: 16 }]}>Brak danych meczu.</Text>}
        </ScrollView>}
        <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
      </View>
    </Modal>
  );
}
