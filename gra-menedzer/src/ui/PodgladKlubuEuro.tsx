// Podgląd prawdziwego klubu europejskiego (rywal w LM/LE/LK) — jak widok polskiego klubu: skład (realni zawodnicy z DNA, wiek,
// wzrost/waga, narodowość, kariera), sztab, stadion (Wikidane + układ z OSM), stroje 2026/27 rysowane generatorem strojów 3D
// (bez logotypów marek; sponsorzy — fikcyjni z generatora reklam wg zasad UEFA), dane klubu. Źródeł nie pokazujemy (tylko w danych).
// Ładowany LENIWIE (import() z PucharEkran.tsx); dane: src/engine/klubyEuropejskieRealne (też leniwie).
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { Klub } from "../engine/types";
import { historiaZawodnikaEuro, kompletyBramkarzy, kompletyPola, rolaPl, wczytajKlubEuro, type HistoriaZawodnikaEuro, type KlubEuroPelny, type KompletGry, type ZawodnikEuro } from "../engine/klubyEuropejskieRealne";
import { KRAJE_UEFA_DANE } from "../data/kluby-europejskie/kraje";
import { rozmiescUmowy, umowyKlubu, zasadyReklam } from "../engine/generatorReklamStroju";
import { HerbEuro } from "./HerbEuro";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { StrojSvg } from "./StrojSvg";
import { kity } from "./strojeDane";
import { naszywkiDlaRozgrywek, LIGI_ZAGRANICZNE } from "../engine/generatorNaszywek";
import { naszywkiProjektu } from "./naszywkiObraz";
import { Twarz } from "./Twarz";
import { Zakladki, WierszDanych, PlakietkaPoz } from "./komponenty";
import { K, st } from "./styl";
import { dec, liczba } from "./format";
import { odmSlowo } from "../engine/losuj";

type Zakladka = "sklad" | "sztab" | "stadion" | "stroje" | "dane";
const KRAJ = new Map(KRAJE_UEFA_DANE.map((k) => [k.kod, k.nazwa]));
const POZ: Record<string, string> = { BR: "Bramkarze", OBR: "Obrońcy", POM: "Pomocnicy", NAP: "Napastnicy" };
const PUCHAR: Record<string, string> = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" };
const ETAP: Record<string, string> = {
  "faza ligowa": "faza ligowa", "wejście: League phase": "start: faza ligowa", "wejście: Play-off round": "start: runda play-off",
  "wejście: Third qualifying round": "start: 3. runda eliminacji", "wejście: Second qualifying round": "start: 2. runda eliminacji",
  "wejście: First qualifying round": "start: 1. runda eliminacji", "wejście: Preliminary round": "start: runda wstępna",
};
const dataPl = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split("-").reverse().join(".") : "—");

/** Kariera zawodnika (Wikidane) — rozwijana po dotknięciu wiersza. */
function Kariera({ klubId, z }: { klubId: string; z: ZawodnikEuro }) {
  const [h, setH] = useState<HistoriaZawodnikaEuro | null | undefined>(undefined);
  useEffect(() => { let ok = true; historiaZawodnikaEuro(klubId, z).then((x) => ok && setH(x), () => ok && setH(null)); return () => { ok = false; }; }, [klubId, z.id]);
  if (h === undefined) return <ActivityIndicator style={{ margin: 6 }} />;
  if (!h) return <Text style={[st.maly, { color: K.szary, marginLeft: 44 }]}>Brak informacji o wcześniejszych klubach tego zawodnika.</Text>;
  const wiersz = (w: HistoriaZawodnikaEuro["h"][number], i: number) => (
    <View key={i} style={[st.wiersz, { marginLeft: 44, gap: 5 }]}>
      <HerbKlubuNazwa nazwa={w[0]} rozmiar={13} />
      <Text style={[st.maly, { flex: 1 }]}>
        {w[1] || "?"}–{w[2] || "obecnie"} · {w[0]}{w[5] ? " (wyp.)" : ""}{w[3] >= 0 ? ` · ${w[3]} m.` : ""}{w[4] >= 0 ? ` · ${w[4]} gol.` : ""}
      </Text>
    </View>
  );
  return (
    <View style={{ paddingVertical: 4 }}>
      {h.h.map(wiersz)}
      {h.r?.length ? <Text style={[st.maly, { marginLeft: 44, marginTop: 4, fontWeight: "700" }]}>Reprezentacja</Text> : null}
      {h.r?.map(wiersz)}
    </View>
  );
}

function WierszZawodnika({ k, z, kit }: { k: KlubEuroPelny; z: ZawodnikEuro; kit?: KompletGry }) {
  const [otw, setOtw] = useState(false);
  return (
    <View style={{ borderBottomWidth: 1, borderColor: K.linia }}>
      <Pressable onPress={() => setOtw(!otw)} style={[st.wiersz, { alignItems: "center", gap: 8, paddingVertical: 5 }]}>
        <Text style={[st.tekst, { width: 24, textAlign: "right", fontWeight: "800" }]}>{z.numer ?? ""}</Text>
        <Twarz seed={z.id} dna={z.dna} rola={z.pozycja === "BR" ? "bramkarz" : "zawodnik"} rozmiar={34} kraj={z.kraj} wiek={z.wiek} jersey={kit?.baza} dodatek={kit?.dodatek} wzor={kit?.wzor} />
        <View style={{ flex: 1 }}>
          <Text style={[st.tekst, { fontWeight: "700" }]} numberOfLines={1}>{z.imie} {z.nazwisko}{z.kapitan ? " (K)" : ""}</Text>
          <Text style={st.maly} numberOfLines={1}>
            {z.kraj ?? "—"} · {z.wiek != null ? `${z.wiek} l. (${dataPl(z.dataUr)})` : "data ur. —"}{z.wzrost ? ` · ${z.wzrost} cm` : ""}{z.waga ? ` · ${Math.round(z.waga)} kg` : ""}
          </Text>
          {z.wypozyczonyZ ? <View style={[st.wiersz, { gap: 4 }]}><Text style={st.maly}>wyp. z:</Text><HerbKlubuNazwa nazwa={z.wypozyczonyZ} rozmiar={12} /><Text style={st.maly} numberOfLines={1}>{z.wypozyczonyZ}</Text></View> : null}
        </View>
        <PlakietkaPoz poz={z.pozycja} etykieta={z.pozycjaSzczegolowa} maly />
      </Pressable>
      {otw ? <Kariera klubId={k.id} z={z} /> : null}
    </View>
  );
}

function Sklad({ k, kit }: { k: KlubEuroPelny; kit?: KompletGry }) {
  if (!k.zawodnicy.length) return <Text style={st.maly}>Kadra klubu nie została jeszcze ogłoszona.</Text>;
  return (
    <View>
      {(["BR", "OBR", "POM", "NAP"] as const).map((p) => {
        const l = k.zawodnicy.filter((z) => z.pozycja === p);
        return l.length ? (
          <View key={p} style={{ marginTop: 8 }}>
            <Text style={[st.tekst, { fontWeight: "800", color: K.akcent }]}>{POZ[p]} ({l.length})</Text>
            {l.map((z) => <WierszZawodnika key={z.id} k={k} z={z} kit={kit} />)}
          </View>
        ) : null;
      })}
      <Text style={[st.maly, { color: K.szary, marginTop: 6 }]}>Dotknij zawodnika, by zobaczyć karierę.</Text>
    </View>
  );
}

function Sztab({ k }: { k: KlubEuroPelny }) {
  if (!k.ludzie.length) return <Text style={st.maly}>Sztab szkoleniowy nie został jeszcze ogłoszony.</Text>;
  return (
    <View style={{ marginTop: 6 }}>
      {k.ludzie.map((o) => (
        <View key={o.id} style={[st.wiersz, { alignItems: "center", gap: 8, paddingVertical: 5, borderBottomWidth: 1, borderColor: K.linia }]}>
          <Twarz seed={o.id} dna={o.dna} rola={o.rola === "Prezes" ? "prezes" : o.rola === "Trener" ? "trener" : "sztab"} rozmiar={34} kraj={o.kraj} jersey="#22252b" />
          <View style={{ flex: 1 }}>
            <Text style={[st.tekst, { fontWeight: "700" }]}>{o.imie} {o.nazwisko}</Text>
            <Text style={st.maly}>{rolaPl(o.rola)}{o.kraj ? ` · ${o.kraj}` : ""}{o.dataUr ? ` · ur. ${dataPl(o.dataUr)}` : ""}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Stadion({ k }: { k: KlubEuroPelny }) {
  const s = k.szczegoly, u = s?.uklad;
  const boki: Record<string, string> = { S: "główna", N: "naprzeciw głównej", W: "za bramką", E: "za bramką" };
  return (
    <View style={{ marginTop: 6 }}>
      <WierszDanych pierwszy etyk="Stadion" wart={k.stadion ?? "—"} />
      <WierszDanych etyk="Pojemność" wart={k.pojemnosc ? liczba(k.pojemnosc) : "—"} />
      {k.stadionZastepczy ? <WierszDanych etyk="Mecze w pucharach" wart={`${k.stadionZastepczy.nazwa}, ${k.stadionZastepczy.miasto} (${liczba(k.stadionZastepczy.pojemnosc)} ${odmSlowo(k.stadionZastepczy.pojemnosc, "miejsce", "miejsca", "miejsc")})`} /> : null}
      <WierszDanych etyk="Miasto" wart={k.miasto ?? "—"} />
      {s?.adresStadionu ? <WierszDanych etyk="Adres" wart={s.adresStadionu} /> : null}
      {s?.otwarcie ? <WierszDanych etyk="Otwarty" wart={String(s.otwarcie)} /> : null}
      {s?.lat != null ? <WierszDanych etyk="Położenie" wart={`${dec(s.lat, 4)}°, ${dec(s.lon!, 4)}°`} /> : null}
      {u?.boisko ? <WierszDanych etyk="Boisko" wart={`${u.boisko.dl}×${u.boisko.sz} m${u.boisko.nawierzchnia ? ` · ${u.boisko.nawierzchnia === "grass" ? "trawa" : u.boisko.nawierzchnia}` : ""}`} /> : null}
      {u?.trybuny?.length ? <WierszDanych etyk="Trybuny" wart={[...new Set(u.trybuny.map((t) => boki[t.bok] + (t.dach ? " (dach)" : "")))].join(", ")} /> : null}
      {u?.maszty ? <WierszDanych etyk="Maszty oświetleniowe" wart={String(u.maszty)} /> : null}
      {s?.smaczki?.stadion?.przydomek ? <WierszDanych etyk="Przydomek obiektu" wart={s.smaczki.stadion.przydomek} /> : null}
      {s?.smaczki?.stadion?.rekordFrekwencji ? <WierszDanych etyk="Rekord frekwencji" wart={s.smaczki.stadion.rekordFrekwencji} /> : null}
      {!u?.boisko?.nawierzchnia && s?.smaczki?.stadion?.nawierzchnia ? <WierszDanych etyk="Murawa" wart={s.smaczki.stadion.nawierzchnia} /> : null}
      {!s?.otwarcie && s?.smaczki?.stadion?.otwarcie ? <WierszDanych etyk="Otwarty" wart={s.smaczki.stadion.otwarcie} /> : null}
      {s?.smaczki?.stadion?.architekt ? <WierszDanych etyk="Architekt" wart={s.smaczki.stadion.architekt} /> : null}
      {s?.smaczki?.stadion?.dawneNazwy ? <WierszDanych etyk="Dawne nazwy" wart={s.smaczki.stadion.dawneNazwy} /> : null}
    </View>
  );
}

function Stroje({ k, komplety }: { k: KlubEuroPelny; komplety: KompletGry[] }) {
  // sponsorzy: fikcyjne marki z generatora reklam gry (deterministycznie z klubu), rozmieszczone wg zasad UEFA (pierś + rękaw)
  const sponsorzy = useMemo(() => rozmiescUmowy(umowyKlubu(null, { id: k.id, nazwa: k.nazwa, poziom: 1 }),
    zasadyReklam({ rodzaj: "uefa", nazwa: "", poziom: 1, organizator: "UEFA", sezon: 2026, fazaUefa: "ligowa" })).naKoszulce, [k.id]);
  // naszywka ligi krajowej klubu (stroje ligowe) — tylko prawdziwy znak ligi; liga bez oryginału: bez naszywki (#84, łatka 1.7)
  const liga = LIGI_ZAGRANICZNE[k.kraj];
  const naszywki = useMemo(() => { try { return naszywkiProjektu(naszywkiDlaRozgrywek({ ligi: [], kluby: {}, sezon: 2026 } as never, { rodzaj: "liga", nazwa: liga?.nazwa ?? "", poziom: 1, organizator: "klub", sezon: 2026, krajKlubu: k.kraj }, `euro:${k.id}`)); } catch { return undefined; } }, [k.id, k.kraj]);
  const dom = komplety[0]?.baza ?? k.barwy?.[0] ?? "#ffffff", wyj = komplety[1]?.baza ?? k.barwy?.[1] ?? "#111111";
  const realneBr = useMemo(() => kompletyBramkarzy(k.stroje), [k.stroje]);
  const br = useMemo(() => (realneBr.length ? realneBr : kity({ nazwa: k.nazwa } as Klub).bramkarz), [k.nazwa, dom, wyj, realneBr]);
  const kapitan = k.zawodnicy.find((z) => z.kapitan) ?? k.zawodnicy.find((z) => z.pozycja !== "BR");
  const bramkarz = k.zawodnicy.find((z) => z.pozycja === "BR");
  if (!komplety.length) return <Text style={st.maly}>Stroje na sezon 2026/27 nie zostały jeszcze zaprezentowane.</Text>;
  return (
    <View>
      <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 6 }]}>
        {komplety.map((c, i) => (
          <View key={i} style={{ alignItems: "center", width: 104 }}>
            <StrojSvg kit={c} szer={92} sponsorzy={sponsorzy} naszywki={naszywki} podglad360={{ komplety: [...komplety.map((x) => ({ etykieta: x.nazwa, kit: x, numer: kapitan?.numer ?? 10, nazwisko: kapitan?.nazwisko })), ...br.map((x) => ({ etykieta: x.nazwa, kit: x, bramkarz: true, numer: bramkarz?.numer ?? 1, nazwisko: bramkarz?.nazwisko }))], start: i, tytul: `${k.nazwa} — stroje` }} />
            <Text style={[st.maly, { fontWeight: "700" }]}>{c.nazwa}</Text>
            <StrojSvg kit={c} szer={60} tyl tylkoKoszulka numer={kapitan?.numer ?? 10} nazwisko={kapitan?.nazwisko} sponsorzy={sponsorzy} naszywki={naszywki} podglad360={{ tytul: `${k.nazwa} — ${c.nazwa}` }} />
          </View>
        ))}
      </View>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Bramkarze</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "center", gap: 6 }]}>
        {br.map((c, i) => (
          <View key={i} style={{ alignItems: "center", width: 104 }}>
            <StrojSvg kit={c} szer={80} bramkarz sponsorzy={sponsorzy} naszywki={naszywki} numer={bramkarz?.numer} podglad360={{ nazwisko: bramkarz?.nazwisko, tytul: `${k.nazwa} — ${c.nazwa}` }} />
            <Text style={st.maly}>{c.nazwa}</Text>
          </View>
        ))}
      </View>
      <Text style={[st.maly, { color: K.szary, marginTop: 6 }]}>
        Komplety z pola w kolorach, wzorach i z kołnierzami jak w oryginale — bez logotypów producentów.
        {naszywki?.prawy.length && liga ? ` Na prawym rękawie naszywka ${liga.nazwa}.` : ""}{liga?.numerPrzod ? ` W ${liga.nazwa} numer także z przodu koszulki.` : ""}
        {realneBr.length ? "" : " Stroje bramkarskie dobrane tak, by odróżniały się od kompletów drużyny."} Sponsorzy: marki fikcyjne.
      </Text>
    </View>
  );
}

/** Smaczki: mecze z polskimi klubami (prawdziwe wyniki), sukcesy w Europie, legendy (źródła tylko w danych). */
function Smaczki({ k }: { k: KlubEuroPelny }) {
  const m = k.szczegoly?.smaczki;
  if (!m) return null;
  const ETYK: Record<string, string> = { dom: "u siebie", home: "u siebie", wyjazd: "na wyjeździe", away: "na wyjeździe", "ogólnie": "dwumecz", aggregate: "dwumecz", "agg.": "dwumecz", agg: "dwumecz" };
  return (
    <View>
      {m.meczeZPolska?.length ? (
        <>
          <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Mecze z polskimi klubami</Text>
          {m.meczeZPolska.map((x, i) => (
            <Text key={i} style={st.maly}>
              {[x.sezon, x.rozgrywki].filter(Boolean).join(" · ")}{x.runda ? ` (${x.runda})` : ""} — {x.rywal}: {x.wyniki.map((w, j) => (w ? `${w}${x.kolumny[j] ? ` ${ETYK[x.kolumny[j]] ?? x.kolumny[j]}` : ""}` : "")).filter(Boolean).join(" · ")}
            </Text>
          ))}
          <Text style={[st.maly, { color: K.szary }]}>Wyniki z perspektywy {k.nazwa}.</Text>
        </>
      ) : null}
      {m.sukcesyEuropa?.length ? (
        <>
          <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Sukcesy w Europie i na świecie</Text>
          {m.sukcesyEuropa.map((x) => <Text key={x} style={st.maly}>• {x}</Text>)}
        </>
      ) : null}
      {m.legendy?.length ? (
        <>
          <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Legendy i znani zawodnicy</Text>
          <Text style={st.maly}>{m.legendy.join(" · ")}</Text>
        </>
      ) : null}
    </View>
  );
}

function Dane({ k }: { k: KlubEuroPelny }) {
  const s = k.szczegoly;
  return (
    <View style={{ marginTop: 6 }}>
      {s?.nazwaOficjalna ? <WierszDanych pierwszy etyk="Nazwa oficjalna" wart={s.nazwaOficjalna} /> : null}
      {s?.pelnaNazwa && s.pelnaNazwa !== s.nazwaOficjalna ? <WierszDanych pierwszy={!s?.nazwaOficjalna} etyk="Pełna nazwa" wart={s.pelnaNazwa} /> : null}
      {s?.siedziba ? <WierszDanych etyk="Siedziba" wart={s.siedziba} /> : null}
      {s?.adres ? <WierszDanych etyk="Adres" wart={s.adres} /> : null}
      <WierszDanych etyk="Kraj" wart={KRAJ.get(k.kraj) ?? k.kraj} />
      <WierszDanych etyk="Rok założenia" wart={k.zalozony ? String(k.zalozony) : "—"} />
      <WierszDanych etyk="Przydomek" wart={s?.przydomki?.join(" · ") || k.przydomek || "—"} />
      <WierszDanych etyk="Barwy" wart={k.barwy ? <View style={[st.wiersz, { gap: 4 }]}>{k.barwy.map((b) => <View key={b} style={{ width: 18, height: 14, backgroundColor: b, borderWidth: 1, borderColor: K.linia }} />)}</View> : "—"} />
      {s?.wspUefa != null ? <WierszDanych etyk="Współczynnik UEFA" wart={`${dec(s.wspUefa, 3)} pkt (${s.pozUefa}. miejsce)`} /> : null}
      {s?.udzial?.length ? <WierszDanych etyk="Puchary 2026/27" wart={[...new Set(s.udzial.map((u) => `${PUCHAR[u.puchar]} (${ETAP[u.etap] ?? u.etap})`))].join("; ")} /> : null}
      <Smaczki k={k} />
    </View>
  );
}

/** Podgląd klubu europejskiego po nazwie (z gry lub UEFA) albo id z bazy. */
export function PodgladKlubuEuro({ nazwa, dzis }: { nazwa: string; dzis?: string }) {
  const [k, setK] = useState<KlubEuroPelny | null | undefined>(undefined);
  const [z, setZ] = useState<Zakladka>("sklad");
  useEffect(() => { let ok = true; wczytajKlubEuro(nazwa, dzis).then((x) => ok && setK(x), () => ok && setK(null)); return () => { ok = false; }; }, [nazwa, dzis]);
  const komplety = useMemo(() => kompletyPola(k?.stroje), [k]);
  if (k === undefined) return <ActivityIndicator style={{ margin: 12 }} />;
  if (!k) return <Text style={[st.maly, { margin: 8 }]}>Brak danych tego klubu w bazie klubów europejskich.</Text>;
  return (
    <View style={{ marginTop: 8 }}>
      <View style={[st.wiersz, { alignItems: "center", gap: 10 }]}>
        <HerbEuro rywal={{ nazwa: k.nazwa, kraj: k.kraj, kolor: k.barwy?.[0] ?? "#888888", kolor2: k.barwy?.[1] ?? "#ffffff", ...(k.herb ? { herb: k.herb } : {}) }} rozmiar={46} />
        <View style={{ flex: 1 }}>
          <Text style={[st.tekst, { fontWeight: "900", fontSize: 16 }]}>{k.nazwa}</Text>
          <Text style={st.maly}>{KRAJ.get(k.kraj) ?? k.kraj}{k.miasto ? ` · ${k.miasto}` : ""}{k.zalozony ? ` · zał. ${k.zalozony}` : ""}</Text>
          {k.trener ? <Text style={st.maly}>Trener: {k.trener.imie} {k.trener.nazwisko}{k.trener.kraj ? ` (${k.trener.kraj})` : ""}</Text> : null}
        </View>
      </View>
      <Zakladki<Zakladka> opcje={[["sklad", "Skład"], ["sztab", "Sztab"], ["stadion", "Stadion"], ["stroje", "Stroje"], ["dane", "Dane"]]} wartosc={z} na={setZ} styl={{ marginTop: 8 }} />
      {z === "sklad" && <Sklad k={k} kit={komplety[0]} />}
      {z === "sztab" && <Sztab k={k} />}
      {z === "stadion" && <Stadion k={k} />}
      {z === "stroje" && <Stroje k={k} komplety={komplety} />}
      {z === "dane" && <Dane k={k} />}
    </View>
  );
}
