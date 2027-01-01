// Karta meczu — otwierana dotknięciem meczu w terminarzu (klubu, ligi, pucharu), w wynikach kolejki i w kalendarzu.
// Mecz rozegrany → relacja (wynik, przebieg: strzelcy, kartki, urazy; sędziowie, statystyki, oceny — jeśli zapisane).
// Mecz przyszły → zapowiedź (forma, tabela, bezpośrednie mecze, kontuzje i pauzy, przewidywane składy, stadion, sędzia).
// Dane zapowiedzi: engine/kartaMeczu.ts; krótki zapis meczów tła: engine/zdarzeniaKompakt.ts.
import { useMemo, useState, type ReactNode } from "react";
import { nazwaWyswietlana } from "../../data/aliasyNazwKlubow";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { Liga, StanGry, Wynik } from "../../engine/types";
import { zapowiedzMeczu, type ZnakFormy } from "../../engine/kartaMeczu";
import { wynikDoRelacji } from "../../engine/zdarzeniaKompakt";
import { imieINazwisko } from "../../engine/odmiana";
import { Herb } from "../Herb";
import { HerbKlubuNazwa } from "../HerbKlubuNazwa";
import { PlakietkaPoz, WierszDanych } from "../komponenty";
import { ProfilZawodnika } from "../ProfilZawodnika";
import { CZCIONKA, K, st } from "../styl";
import { M, akcentA } from "../motyw";
import { liczba } from "../format";
import { Relacja } from "./Relacja";
import { etykietaFormacji } from "../../engine/generatorTaktyki/formacje";

export interface MeczKarty {
  dom: string; gosc: string;
  /** pełny wynik (relacja) */ wynik?: Wynik | null;
  /** sam wynik tekstem (np. pary pucharu: „2:1 (k. 4:3)”) */ wynikTekst?: string;
  rozgrywki?: string; kolejka?: number; liga?: Liga; data?: string;
  /** nazwy drużyn spoza ligi gry (sparingi z rezerwami, juniorami, klubami zagranicznymi) — gdy brak klubu w s.kluby */ nazwy?: [string, string];
  /** dopisek pod nagłówkiem (format sparingu, miejsce, widzowie) */ opis?: string;
  /** przebieg z innych generatorów (puchary ZPN, juniorzy): minuta (opcjonalnie), strona, tekst, id zawodnika gry */
  przebieg?: WpisPrzebiegu[];
}
export interface WpisPrzebiegu { min?: number; lewo: boolean; t: string; id?: string; gol?: boolean }

/** Prosty przebieg (bez pełnego zapisu zdarzeń): strzelcy i wyróżnienia z generatorów pucharów, juniorów itp. */
function PrzebiegProsty({ s, p, profil }: { s: StanGry; p: WpisPrzebiegu[]; profil: (id: string) => void }) {
  let gd = 0, gg = 0;
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>Przebieg meczu</Text>
      {p.map((x, i) => {
        if (x.gol) { if (x.lewo) gd++; else gg++; }
        const tekst = <Text style={[st.tekst, { fontSize: 13.5, textAlign: x.lewo ? "right" : "left" }]} numberOfLines={2}>{x.t}</Text>;
        const el = x.id && s.zawodnicy[x.id] ? <Pressable onPress={() => profil(x.id!)}>{tekst}</Pressable> : tekst;
        return (
          <View key={i} style={[st.wiersz, { paddingVertical: 3 }]}>
            <View style={{ flex: 1 }}>{x.lewo ? el : null}</View>
            <Text style={[st.maly, { width: 62, textAlign: "center" }]}>{x.min != null ? `${x.min}'` : ""}{x.gol ? <Text style={{ color: M.akcent, fontWeight: "800" }}>{`  ${gd}:${gg}`}</Text> : null}</Text>
            <View style={{ flex: 1 }}>{!x.lewo ? el : null}</View>
          </View>);
      })}
    </View>
  );
}

/** Sparing (okres przygotowawczy) → karta meczu: relacja (pełna, jeśli to ostatni rozegrany mecz, inaczej wynik) albo zapowiedź. */
export function kartaSparingu(s: StanGry, sp: { rywal: string; rywalId?: string; wynik?: string; uSiebie?: boolean; format?: string; miejsce?: string; opisWidowni?: string; odwolany?: string }, data?: string): MeczKarty {
  const rid = sp.rywalId && s.kluby[sp.rywalId] ? sp.rywalId : Object.values(s.kluby).find((k) => k.nazwa === sp.rywal && k.id !== s.mojKlub)?.id ?? `?${sp.rywal}`;
  const dom = sp.uSiebie === false ? rid : s.mojKlub, gosc = sp.uSiebie === false ? s.mojKlub : rid;
  const moja = s.kluby[s.mojKlub]?.nazwa ?? "";
  const rp = s.relacjaPuchar?.w; const m = sp.wynik?.match(/^(\d+):(\d+)/);
  const pelny = rp && m && rp.dom === dom && rp.gosc === gosc && `${rp.gd}:${rp.gg}` === (sp.uSiebie === false ? `${m[2]}:${m[1]}` : `${m[1]}:${m[2]}`) ? rp : null;
  return { dom, gosc, wynik: pelny, wynikTekst: m ? (sp.uSiebie === false ? `${m[2]}:${m[1]}` : `${m[1]}:${m[2]}`) : undefined, rozgrywki: "Sparing", data,
    nazwy: sp.uSiebie === false ? [sp.rywal, moja] : [moja, sp.rywal], opis: [sp.format, sp.miejsce, sp.opisWidowni, sp.odwolany ? `odwołany (${sp.odwolany})` : ""].filter(Boolean).join(" · ") || undefined };
}

const KOLOR_ZNAKU: Record<ZnakFormy, string> = { W: K.zielony, R: "#e8c547", P: K.czerwony };

function Forma({ f }: { f: ZnakFormy[] }) {
  if (!f.length) return <Text style={st.maly}>—</Text>;
  return <View style={{ flexDirection: "row", gap: 3 }}>{[...f].reverse().map((z, i) => (
    <View key={i} style={{ width: 20, height: 20, borderRadius: 5, backgroundColor: KOLOR_ZNAKU[z], alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#10231a", fontWeight: "900", fontSize: 11 }}>{z === "W" ? "Z" : z}</Text>
    </View>))}</View>;
}

function Naglowek({ s, m, srodek }: { s: StanGry; m: MeczKarty; srodek: ReactNode }) {
  const d = s.kluby[m.dom], g = s.kluby[m.gosc];
  const Strona = ({ k, nazwa }: { k?: typeof d; nazwa?: string }) => (
    <View style={{ flex: 1, alignItems: "center" }}>
      {k ? <Herb klub={k} rozmiar={52} /> : nazwa ? <HerbKlubuNazwa s={s} nazwa={nazwa.replace(/\s+(U-\d+|II|III)$/, "")} rozmiar={52} brak="zagranica" /> : null}
      <Text numberOfLines={2} style={{ color: K.tekst, fontSize: 13.5, fontWeight: k?.id === s.mojKlub ? "900" : "700", textAlign: "center", marginTop: 6, fontFamily: CZCIONKA }}>{nazwaWyswietlana(k?.nazwa ?? nazwa) ?? "?"}</Text>
    </View>
  );
  return (
    <View style={st.karta}>
      {(m.rozgrywki || m.kolejka != null || m.data) && <Text style={[st.maly, { textAlign: "center", marginBottom: 8 }]}>{[m.rozgrywki, m.kolejka != null ? `${m.kolejka + 1}. kolejka` : null, m.data].filter(Boolean).join(" · ")}</Text>}
      <View style={[st.wiersz, { justifyContent: "space-between" }]}><Strona k={d} nazwa={m.nazwy?.[0]} />{srodek}<Strona k={g} nazwa={m.nazwy?.[1]} /></View>
      {m.opis ? <Text style={[st.maly, { textAlign: "center", marginTop: 8 }]}>{m.opis}</Text> : null}
    </View>
  );
}

/** Zapowiedź meczu przyszłego. */
function Zapowiedz({ s, m, profil }: { s: StanGry; m: MeczKarty; profil: (id: string) => void }) {
  const z = useMemo(() => zapowiedzMeczu(s, m.dom, m.gosc, { liga: m.liga, kolejka: m.kolejka }), [s, m.dom, m.gosc, m.kolejka, m.liga]);
  const nazwa = (id: string) => nazwaWyswietlana(s.kluby[id]?.nazwa) ?? "?";
  const zaw = (id: string) => s.zawodnicy[id];
  const Dwie = ({ tytul, a, b }: { tytul: string; a: ReactNode; b: ReactNode }) => (
    <View style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
      <Text style={[st.maly, { textAlign: "center", fontWeight: "800", marginBottom: 4 }]}>{tytul}</Text>
      <View style={[st.wiersz, { justifyContent: "space-between" }]}><View style={{ flex: 1, alignItems: "flex-start" }}>{a}</View><View style={{ flex: 1, alignItems: "flex-end" }}>{b}</View></View>
    </View>
  );
  const Lista = ({ ids, prawa }: { ids: { id: string; t: string }[]; prawa?: boolean }) => ids.length
    ? <View style={{ alignItems: prawa ? "flex-end" : "flex-start", gap: 2 }}>{ids.map((x) => (
      <Pressable key={x.id} onPress={() => zaw(x.id) && profil(x.id)}><Text style={[st.tekst, { fontSize: 13, textAlign: prawa ? "right" : "left" }]} numberOfLines={2}>{x.t}</Text></Pressable>))}</View>
    : <Text style={st.maly}>—</Text>;
  return (
    <>
      <View style={st.karta}>
        <Text style={st.naglowek}>Przed meczem</Text>
        <Dwie tytul="Forma (ostatnie 5)" a={<Forma f={z.forma[0]} />} b={<Forma f={z.forma[1]} />} />
        {(z.tabela[0] || z.tabela[1]) && <Dwie tytul="Tabela" a={<Text style={st.tekst}>{z.tabela[0] ? `${z.tabela[0].m}. · ${z.tabela[0].pkt} pkt · ${z.tabela[0].bz}:${z.tabela[0].bs}` : "—"}</Text>} b={<Text style={st.tekst}>{z.tabela[1] ? `${z.tabela[1].m}. · ${z.tabela[1].pkt} pkt · ${z.tabela[1].bz}:${z.tabela[1].bs}` : "—"}</Text>} />}
        <Dwie tytul="Najlepsi strzelcy" a={<Lista ids={z.strzelcy[0].map((x) => ({ id: x.id, t: `${zaw(x.id) ? imieINazwisko(zaw(x.id)) : "?"} (${x.gole})` }))} />} b={<Lista prawa ids={z.strzelcy[1].map((x) => ({ id: x.id, t: `${zaw(x.id) ? imieINazwisko(zaw(x.id)) : "?"} (${x.gole})` }))} />} />
      </View>
      <View style={st.karta}>
        <Text style={st.naglowek}>Bezpośrednie mecze</Text>
        {z.bilans && z.bilans.mecze > 0 && <Text style={[st.tekst, { marginBottom: 6 }]}>{nazwa(m.dom)}: {z.bilans.w} zw. · {z.bilans.r} rem. · {z.bilans.p} por.</Text>}
        {z.h2h.length ? z.h2h.map((h, i) => (
          <View key={i} style={[st.wiersz, { paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
            <Text style={[st.maly, { width: 74 }]}>{h.sezon}/{String((h.sezon + 1) % 100).padStart(2, "0")}{h.kolejka ? ` · ${h.kolejka}.` : ""}</Text>
            <Text style={[st.tekst, { flex: 1, fontSize: 13 }]} numberOfLines={1}>{nazwa(h.dom)} <Text style={{ fontWeight: "900", color: M.akcent }}>{h.gd}:{h.gg}</Text> {nazwa(h.gosc)}</Text>
          </View>)) : <Text style={st.maly}>Pierwszy mecz tych drużyn w Twojej karierze.</Text>}
      </View>
      <View style={st.karta}>
        <Text style={st.naglowek}>Kontuzje i pauzy</Text>
        <Dwie tytul={`${nazwa(m.dom)} · ${nazwa(m.gosc)}`} a={<Lista ids={z.absencje[0].map((x) => ({ id: x.id, t: `${zaw(x.id) ? imieINazwisko(zaw(x.id)) : "?"} — ${x.powod}` }))} />} b={<Lista prawa ids={z.absencje[1].map((x) => ({ id: x.id, t: `${zaw(x.id) ? imieINazwisko(zaw(x.id)) : "?"} — ${x.powod}` }))} />} />
      </View>
      <View style={st.karta}>
        <Text style={st.naglowek}>Przewidywane składy</Text>
        <View style={[st.wiersz, { alignItems: "flex-start", gap: 10 }]}>
          {z.sklady.map((sk, j) => (
            <View key={j} style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.maly, { fontWeight: "800", textAlign: j ? "right" : "left", marginBottom: 4 }]}>{etykietaFormacji(sk.formacja).krotka}</Text>
              {sk.ids.length ? sk.ids.map((id) => { const p = zaw(id); return p ? (
                <Pressable key={id} onPress={() => profil(id)} style={[st.wiersz, { gap: 5, paddingVertical: 2, flexDirection: j ? "row-reverse" : "row" }]}>
                  <PlakietkaPoz poz={p.poz} maly />
                  <Text style={[st.tekst, { fontSize: 12.5, flex: 1, textAlign: j ? "right" : "left" }]} numberOfLines={1}>{p.imie ? `${p.imie[0]}. ` : ""}{p.nazwisko}</Text>
                </Pressable>) : null; }) : <Text style={st.maly}>Skład nieznany.</Text>}
            </View>))}
        </View>
      </View>
      <View style={st.karta}>
        <Text style={st.naglowek}>Stadion i sędziowie</Text>
        <WierszDanych pierwszy etyk="Stadion" wart={z.stadion.nazwa} />
        {z.stadion.miasto ? <WierszDanych etyk="Miejscowość" wart={z.stadion.miasto} /> : null}
        {z.stadion.pojemnosc ? <WierszDanych etyk="Pojemność" wart={liczba(z.stadion.pojemnosc)} /> : null}
        {z.stadion.murawa ? <WierszDanych etyk="Murawa" wart={z.stadion.murawa === "sztuczna" ? "sztuczna" : z.stadion.murawa === "podgrzewana" ? "naturalna, podgrzewana" : "naturalna"} /> : null}
        {z.stadion.zastepczy ? <WierszDanych etyk="Uwaga" wart={z.stadion.zastepczy} /> : null}
        {z.sedzia ? <>
          <WierszDanych etyk="Sędzia" wart={`${z.sedzia.glowny}${z.sedzia.klasa ? ` (${z.sedzia.klasa})` : ""}`} />
          {z.sedzia.asystenci.length ? <WierszDanych etyk="Asystenci" wart={z.sedzia.asystenci.join(", ")} /> : <WierszDanych etyk="Asystenci" wart="klubowi (po jednym z każdej drużyny)" />}
          {z.sedzia.techniczny ? <WierszDanych etyk="Sędzia techniczny" wart={z.sedzia.techniczny} /> : null}
          {z.sedzia.var ? <WierszDanych etyk="VAR" wart={z.sedzia.var} /> : null}
        </> : <WierszDanych etyk="Sędzia" wart="obsada zostanie ogłoszona w tygodniu meczu" />}
      </View>
    </>
  );
}

export function KartaMeczu({ s, mecz, onClose }: { s: StanGry; mecz: MeczKarty | null; onClose: () => void }) {
  const [profil, setProfil] = useState<string | null>(null); const [, setT] = useState(0);
  const m = mecz;
  const pelny = m?.wynik ? wynikDoRelacji(m.wynik) : null;
  // samobój z krótkiego zapisu: nazwisko autora do opisu
  const w = pelny && pelny !== m?.wynik ? { ...pelny, zdarzenia: pelny.zdarzenia?.map((e) => e.typ === "samoboj" && e.zawodnikId && s.zawodnicy[e.zawodnikId] ? { ...e, opis: `gol samobójczy (${imieINazwisko(s.zawodnicy[e.zawodnikId])})` } : e) } : pelny;
  const szczegoly = !!(w && (w.zdarzenia || w.staty || w.sedzia));
  return (
    <Modal visible={!!m} animationType="slide" onRequestClose={onClose}>
      <View style={[st.ekran, { paddingTop: 6 }]}>
        <View style={[st.wiersz, { paddingHorizontal: 12, paddingVertical: 8, gap: 8 }]}>
          <Pressable onPress={onClose} style={{ paddingVertical: 6, paddingRight: 10 }}><Text style={[st.tekst, { color: M.akcent, fontWeight: "800" }]}>← Wróć</Text></Pressable>
          <Text style={[st.tekst, { flex: 1, fontWeight: "900", textAlign: "right" }]} numberOfLines={1}>{m && (m.wynik || m.wynikTekst) ? "Relacja z meczu" : "Zapowiedź meczu"}</Text>
        </View>
        {m && <ScrollView contentContainerStyle={{ paddingBottom: 36 }}>
          {w && szczegoly ? <Relacja s={s} w={w} tytul={[m.rozgrywki, m.kolejka != null ? `${m.kolejka + 1}. kolejka` : null, m.data].filter(Boolean).join(" · ") || "Mecz"} />
            : m.wynik || m.wynikTekst ? <>
              <Naglowek s={s} m={m} srodek={<View style={{ marginHorizontal: 10, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: K.liniaMocna }}>
                <Text style={{ color: K.tekst, fontSize: m.wynikTekst && m.wynikTekst.length > 5 ? 20 : 32, fontWeight: "900", fontFamily: CZCIONKA, textAlign: "center" }}>{m.wynik ? `${m.wynik.gd}:${m.wynik.gg}` : m.wynikTekst}</Text>
                <Text style={{ color: K.szary, fontSize: 10, fontWeight: "900", letterSpacing: 1.5, textAlign: "center" }}>{m.wynik?.walkower ? "WALKOWER" : m.wynik?.anulowany ? "ANULOWANY" : "KONIEC"}</Text>
              </View>} />
              {m.przebieg?.length ? <PrzebiegProsty s={s} p={m.przebieg} profil={setProfil} /> : null}
              {m.przebieg?.length && !m.wynik?.walkower ? null : <View style={st.karta}><Text style={st.maly}>{m.wynik?.walkower ? (m.przebieg?.length ? "Mecz przerwany przed końcem — wynik zweryfikowany jako walkower." : "Wynik zweryfikowany jako walkower — mecz nie został rozegrany na boisku.") : m.rozgrywki === "Sparing" ? "Mecz kontrolny — wynik nie wchodzi do oficjalnych statystyk; pełna relacja zostaje tylko z ostatniego meczu." : "Z tego meczu zachował się sam wynik (mecz rozegrany przed zapisem przebiegu lub z innych rozgrywek)."}</Text></View>}
            </>
            : <>
              <Naglowek s={s} m={m} srodek={<View style={{ marginHorizontal: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: akcentA(0.12), borderWidth: 1, borderColor: M.akcent }}>
                <Text style={{ color: M.akcent, fontSize: 22, fontWeight: "900", fontFamily: CZCIONKA, textAlign: "center" }}>vs</Text>
              </View>} />
              {s.kluby[m.dom] && s.kluby[m.gosc] ? <Zapowiedz s={s} m={m} profil={setProfil} /> : <View style={st.karta}><Text style={st.maly}>{m.rozgrywki === "Sparing" ? "Mecz kontrolny — wynik nie wchodzi do oficjalnych statystyk. Skład ustala sztab (rotacja, minuty dla całej kadry)." : "Skład ustala trener drużyny — przebieg (strzelcy) w relacji po meczu."}</Text></View>}
            </>}
        </ScrollView>}
        <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
      </View>
    </Modal>
  );
}
