// Podgląd reprezentacji rywala — jak polskiej kadry: kadra (prawdziwi zawodnicy z DNA: wiek, klub, wzrost/waga, występy, gole)
// w każdej kategorii U-15…A, sztab i selekcjoner, stadiony domowe (Wikidane / uefa.com, otoczenie OSM), stroje 2026 rysowane
// generatorem strojów 3D (bez logo producentów i reklam), historia (turnieje, rekordziści, bilans z Polską, mecze w grze),
// federacja i ranking FIFA (źródła tylko w danych, nie w UI). Najbliższy mecz z Polską: stroje kontrastujące, sędziowie z listy UEFA (generatorSedziow),
// naszywka rozgrywek (generatorNaszywek). Ładowany LENIWIE (EkranReprezentacji → modal). Dane: engine/reprezentacjeZagraniczne.
import { bezZrodel } from "../../engine/bezZrodel";
import { odm } from "../../engine/losuj";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import type { Klub, StanGry } from "../../engine/types";
import { Stadion3DWidok } from "../leniwe/trojwymiar";
import { dataGry } from "../../engine/extranet";
import { KATEGORIE_Z, NAZWA_KAT, kompletyZ, reprezentacjaZ, wczytajReprezentacjeZ, type KatZ, type KompletGry, type ReprezentacjaPelnaZ, type ReprezentacjaZ, type ZawodnikZ } from "../../engine/reprezentacjeZagraniczne";
import { stanReprezentacji, dataSlownie, kompletNaMecz, type Kat, type KompletR, type MeczR } from "../../engine/generatorReprezentacji";
import { reprZRodzajuR, rozgrywkiKadry } from "../../engine/generatorNaszywek";
import { wariantyNaszywekKadry } from "./StrojeKadry";
import { wczytajSedziowUefa, sedziowieUefaWczytani } from "../../engine/generatorSedziow";
import { opisZespoluKadry } from "../../engine/generatorSedziow/reprezentacje";
import { obsadaMeczuR } from "../../engine/generatorReprezentacji/sedziowie";
import { StrojSvg } from "../StrojSvg";
import { Twarz } from "../Twarz";
import { WierszDanych, PlakietkaPoz } from "../komponenty";
import { K, st } from "../styl";
import { dec, liczba } from "../format";
import { FlagaKraju } from "./FlagaKraju";
import { EmblematFederacji } from "./EmblematFederacji";
import { bramkarzeZ, strojeMeczuZ } from "./strojeReprezentacji";
import { roznicaKolorow } from "../strojeDane";
import { HerbKlubuNazwa } from "../HerbKlubuNazwa";
import { ProfilKadrowicza, WierszKadrowicza, type DaneKadrowicza } from "./WierszKadrowicza";
import { KartaMeczuR } from "./KartaMeczuR";
import { meczeU15Kraju, nazwaKraju, stanSwiata, statystykiU15 } from "../../engine/generatorSwiataReprezentacji";
import { ProfilZawodnika } from "../ProfilZawodnika";

type Zakladka = "kadra" | "sztab" | "stadion" | "stroje" | "historia" | "dane";
const ZAK: [Zakladka, string][] = [["kadra", "Kadra"], ["sztab", "Sztab"], ["stadion", "Stadion"], ["stroje", "Stroje"], ["historia", "Historia"], ["dane", "Federacja"]];
const POZ: Record<string, string> = { BR: "Bramkarze", OBR: "Obrońcy", POM: "Pomocnicy", NAP: "Napastnicy", "": "Bez podanej pozycji" };
const KONF: Record<string, string> = { UEFA: "UEFA (Europa)", CONMEBOL: "CONMEBOL (Ameryka Płd.)", CAF: "CAF (Afryka)", AFC: "AFC (Azja)", CONCACAF: "CONCACAF (Ameryka Płn. i Środk.)", OFC: "OFC (Oceania)" };
const dataPl = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split("-").reverse().join(".") : "—");
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function Chip({ t, aktywny, onPress, wyl }: { t: string; aktywny: boolean; onPress: () => void; wyl?: boolean }) {
  return <Pressable onPress={onPress} style={[st.chip, { marginRight: 6, marginBottom: 6, paddingHorizontal: 10, borderWidth: 1, borderColor: K.linia, backgroundColor: K.karta2, opacity: wyl ? 0.45 : 1 }, aktywny && st.chipAktywny]}>
    <Text style={[{ color: K.tekst, fontSize: 12.5, fontWeight: "700" }, aktywny && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}

function Zawodnik({ z, kit, onPress }: { z: ZawodnikZ; kit?: KompletGry; onPress: () => void }) {
  // lista kadry: tylko imię i nazwisko (→ profil) oraz klub z herbem; wiek, wzrost, waga i występy — w profilu
  return <WierszKadrowicza imie={z.imie} nazwisko={z.nazwisko} klub={z.klub} klubKraj={z.klubKraj} onPress={onPress}
    lewy={<Twarz seed={z.id} dna={z.dna} rola={z.poz === "BR" ? "bramkarz" : (z.wiek ?? 20) < 19 ? "junior" : "zawodnik"} rozmiar={34} wiek={z.wiek} jersey={kit?.baza} dodatek={kit?.dodatek} wzor={kit?.wzor} />} />;
}

function Kadra({ r, kat, kit }: { r: ReprezentacjaPelnaZ; kat: KatZ; kit?: KompletGry }) {
  const k = r.kategorie[kat];
  const [profil, setProfil] = useState<DaneKadrowicza | null>(null);
  if (!k) return <Text style={[st.maly, { marginTop: 8 }]}>Skład tej kadry nie został jeszcze ogłoszony.</Text>;
  if (!k.zawodnicy.length) return <Text style={[st.maly, { marginTop: 8 }]}>Kadra {NAZWA_KAT[kat]}: lista powołanych nie została jeszcze ogłoszona.</Text>;
  return (
    <View>
      {k.powolanie && bezZrodel(k.powolanie) ? <Text style={[st.maly, { marginTop: 6 }]}>{bezZrodel(k.powolanie)}</Text> : null}
      {k.stan ? <Text style={[st.maly, { color: K.szary }]}>Stan kadry: {k.stan}</Text> : null}
      {(["BR", "OBR", "POM", "NAP", ""] as const).map((p) => {
        const l = k.zawodnicy.filter((z) => (z.poz ?? "") === p);
        return l.length ? (
          <View key={p} style={{ marginTop: 8 }}>
            <Text style={[st.tekst, { fontWeight: "800", color: K.akcent }]}>{POZ[p]} ({l.length})</Text>
            {l.map((z) => <Zawodnik key={z.id} z={z} kit={kit} onPress={() => setProfil({ id: z.id, dna: z.dna, imie: z.imie, nazwisko: z.nazwisko, poz: z.poz, klub: z.klub, klubKraj: z.klubKraj,
              dataUr: z.dataUr ? dataPl(z.dataUr) : z.rocznik ? `rocznik ${z.rocznik}` : undefined, wiek: z.wiek, wzrost: z.wzrost ?? z.budowa?.wzrost, waga: z.waga ?? z.budowa?.waga, mecze: z.mecze, gole: z.gole, kadra: `${r.kraj}${kat === "A" ? "" : ` ${NAZWA_KAT[kat]}`}`, kapitan: z.kapitan })} />)}
          </View>
        ) : null;
      })}
      <ProfilKadrowicza z={profil} onClose={() => setProfil(null)} />
    </View>
  );
}

function Sztab({ r, kat }: { r: ReprezentacjaPelnaZ; kat: KatZ }) {
  const k = r.kategorie[kat];
  if (!k?.ludzie.length) return <Text style={[st.maly, { marginTop: 8 }]}>Selekcjoner i sztab tej kadry nie zostali jeszcze ogłoszeni.</Text>;
  return (
    <View style={{ marginTop: 6 }}>
      {k.ludzie.map((o) => (
        <View key={o.id} style={[st.wiersz, { alignItems: "center", gap: 8, paddingVertical: 5, borderBottomWidth: 1, borderColor: K.linia }]}>
          <Twarz seed={o.id} dna={o.dna} rola={o.rola === "Selekcjoner" ? "trener" : "sztab"} rozmiar={34} jersey="#22252b" />
          <View style={{ flex: 1 }}>
            <Text style={[st.tekst, { fontWeight: "700" }]}>{o.imie} {o.nazwisko}</Text>
            <Text style={st.maly}>{o.rola}{o.kraj ? ` · ${o.kraj}` : ""}{o.dataUr ? ` · ur. ${dataPl(o.dataUr)}` : ""}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Stadion kadry jako „klub” dla sceny 3D (stadion3d + prawdziwe otoczenie OSM zarejestrowane pod nazwą kraju / „kraj U21”). */
function klubStadionu(r: ReprezentacjaPelnaZ, kat: KatZ, s: { nazwa: string; miasto?: string; pojemnosc?: number }): Klub {
  const k = kompletyZ(r as unknown as ReprezentacjaZ, kat)[0];
  return { id: `repz-stadion:${r.kod}:${kat}`, nazwa: kat === "A" ? r.kraj : `${r.kraj} ${kat}`, skrot: r.kod, miasto: s.miasto ?? r.kraj, poziom: 1, renoma: 0.8, kasa: 0,
    zawodnicy: [], prawdziwy: true, stadion: s.nazwa, pojemnosc: s.pojemnosc ?? 10000, adres: "", murawa: "naturalna",
    obiekty: { gastronomia: 2, parking: 2, sklep: 1 }, ...(k ? { barwyWlasne: [k.baza, k.dodatek] as [string, string] } : {}) } as Klub;
}

function Stadion({ s: stan, r, kat }: { s: StanGry; r: ReprezentacjaPelnaZ; kat: KatZ }) {
  const l = r.kategorie[kat]?.stadiony ?? [];
  if (!l.length) return <Text style={[st.maly, { marginTop: 8 }]}>Kadra {NAZWA_KAT[kat]} nie ma stałego stadionu — mecze domowe rozgrywa w różnych miastach.</Text>;
  return (
    <View style={{ marginTop: 6 }}>
      <View style={{ height: 240, borderRadius: 8, overflow: "hidden", marginBottom: 8 }}>
        <Stadion3DWidok s={null} swiat={stan} klub={klubStadionu(r, kat, l[0])} wysokosc={240} />
      </View>
      {l.map((s, i) => (
        <View key={i} style={{ marginBottom: 8 }}>
          <WierszDanych pierwszy etyk={i === 0 ? "Główny stadion" : "Także"} wart={s.nazwa} />
          {s.miasto ? <WierszDanych etyk="Miasto" wart={s.miasto} /> : null}
          {s.pojemnosc ? <WierszDanych etyk="Pojemność" wart={liczba(s.pojemnosc)} /> : null}
          {s.lat != null ? <WierszDanych etyk="Położenie" wart={`${dec(s.lat, 4)}°, ${dec(s.lon!, 4)}°`} /> : null}
        </View>
      ))}
      <Text style={[st.maly, { color: K.szary }]}>Nazwy stadionów bez marek sponsorów (zasada gry).</Text>
    </View>
  );
}

function Stroje({ s, r, kat, kapitan, bramkarz, start }: { s: StanGry; r: ReprezentacjaPelnaZ; kat: KatZ; kapitan?: ZawodnikZ; bramkarz?: ZawodnikZ; start: number }) {
  const pole = useMemo(() => kompletyZ(r as unknown as ReprezentacjaZ, kat), [r, kat]);
  const br = useMemo(() => bramkarzeZ(r.kraj, pole, kat), [r.kraj, pole, kat]);
  // rozgrywki kategorii (chipy): odznaki tego kraju — gwiazdki mistrza świata, odznaka mistrza / obrońcy LN — przełączane na żywo, także w oknie 360°
  const warianty = useMemo(() => { try { return wariantyNaszywekKadry(s, kat, r.kod, r.konf); } catch { return []; } }, [r.kod, kat]); // eslint-disable-line react-hooks/exhaustive-deps
  const [wyb, setWyb] = useState(start);
  useEffect(() => setWyb(start), [start, kat]);
  const iw = Math.max(0, Math.min(wyb, warianty.length - 1)), w = warianty[iw];
  const naszywki = w?.naszywki;
  const rozgrywki = useMemo(() => warianty.map((x) => ({ etykieta: x.etykieta, naszywki: x.naszywki, opis: x.opis })), [warianty]);
  if (!pole.length) return <Text style={[st.maly, { marginTop: 8 }]}>Stroje tej kadry nie zostały jeszcze zaprezentowane.</Text>;
  const p360 = { rozgrywki, rozgrywkiStart: iw };
  return (
    <View>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 6 }]}>
        {warianty.map((x, i) => <Pressable key={x.etykieta} onPress={() => setWyb(i)} accessibilityRole="button" accessibilityState={{ selected: i === iw }} style={[st.chip, { paddingHorizontal: 10 }, i === iw && st.chipAktywny]}><Text style={[{ color: K.tekst, fontSize: 12.5 }, i === iw && st.chipTekstAktywny]}>{x.etykieta}</Text></Pressable>)}
      </View>
      {w ? <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>{w.opis}</Text> : null}
      <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 6 }]}>
        {pole.map((c, i) => (
          <View key={i} style={{ alignItems: "center", width: 104 }}>
            <StrojSvg kit={c} szer={92} naszywki={naszywki} podglad360={{ komplety: [...pole.map((x) => ({ etykieta: x.nazwa, kit: x, numer: kapitan?.nr ?? 10, nazwisko: kapitan?.nazwisko })), ...br.map((x) => ({ etykieta: x.nazwa, kit: x, bramkarz: true, numer: bramkarz?.nr ?? 1, nazwisko: bramkarz?.nazwisko }))], start: i, tytul: `${r.kraj} — stroje`, ...p360 }} />
            <Text style={[st.maly, { fontWeight: "700", textAlign: "center" }]}>{c.nazwa}</Text>
            <StrojSvg kit={c} szer={60} tyl tylkoKoszulka numer={kapitan?.nr ?? 10} nazwisko={kapitan?.nazwisko} podglad360={{ naszywki, tytul: `${r.kraj} — ${c.nazwa}`, ...p360 }} />
          </View>
        ))}
      </View>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Bramkarze</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "center", gap: 6 }]}>
        {br.map((c, i) => (
          <View key={i} style={{ alignItems: "center", width: 104 }}>
            <StrojSvg kit={c} szer={80} bramkarz numer={bramkarz?.nr ?? 1} naszywki={naszywki} podglad360={{ nazwisko: bramkarz?.nazwisko, tytul: `${r.kraj} — ${c.nazwa}`, ...p360 }} />
            <Text style={st.maly}>{c.nazwa}</Text>
          </View>
        ))}
      </View>
      <Text style={[st.maly, { color: K.szary, marginTop: 6 }]}>
        Reprezentacje grają bez reklam sponsorów na koszulkach. Stroje bramkarskie dobrane tak, by odróżniały się od kompletów z pola.
      </Text>
    </View>
  );
}

/** P5 (punkt 55): sezon kadry U-15 w świecie — mecze (turnieje rozwojowe UEFA / towarzyskie), bilans, najczęściej grający
 *  i strzelcy (miejsce w kadrze → osoba z kadry U-15 tego sezonu). */
function SezonU15({ s, r }: { s: StanGry; r: ReprezentacjaPelnaZ }) {
  const dzis = isoD(dataGry(s));
  const mecze = useMemo(() => { try { return meczeU15Kraju(s, stanSwiata(s), r.kod, dzis); } catch { return []; } }, [s, r.kod, dzis]);
  const k = r.kategorie.U15;
  if (!mecze.length) return <Text style={[st.maly, { marginBottom: 8 }]}>Kadra U-15 nie rozegrała jeszcze w tym sezonie meczu (gra w oknach: wrzesień/październik, marzec, czerwiec).</Text>;
  const sx = statystykiU15(mecze, r.kod);
  const linia = (p: string) => (k?.zawodnicy ?? []).filter((z) => (z.poz ?? "") === p);
  const osoba = (klucz: string) => { const [p, n] = klucz.split(":"); const l = linia(p); return l.length ? l[Number(n) % l.length] : undefined; };
  const top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([kl, n]) => { const o = osoba(kl); return o ? `${o.imie} ${o.nazwisko} (${n})` : null; }).filter(Boolean);
  const strz = top(sx.gole), wyst = top(sx.wyst);
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={[st.tekst, { fontWeight: "800" }]}>Sezon kadry U-15</Text>
      <Text style={st.tekst}>{odm(sx.mecze, "mecz", "mecze", "meczów")}: {sx.w} zw. · {sx.r} rem. · {sx.p} por. · bramki {sx.bz}:{sx.bs}</Text>
      {mecze.map((m) => <Text key={m.id} style={st.maly}>{dataSlownie(m.d)} · {nazwaKraju(m.a)} – {nazwaKraju(m.b)} {m.ga}:{m.gb} · {m.faza}</Text>)}
      {strz.length ? <WierszDanych etyk="Strzelcy" wart={strz.join(", ")} /> : null}
      {wyst.length ? <WierszDanych etyk="Najwięcej występów" wart={wyst.join(", ")} /> : null}
    </View>
  );
}

function Historia({ s, r, kat, mecze, otworz }: { s: StanGry; r: ReprezentacjaPelnaZ; kat: KatZ; mecze: MeczR[]; otworz: (m: MeczR) => void }) {
  const k = r.kategorie[kat], b = r.bilansZPolska;
  return (
    <View style={{ marginTop: 6 }}>
      {kat === "U15" ? <SezonU15 s={s} r={r} /> : null}
      {kat === "A" && b ? (
        <View style={{ marginBottom: 8 }}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>Bilans z Polską</Text>
          {b.mecze ? <Text style={st.tekst}>{odm(b.mecze, "mecz", "mecze", "meczów")}: {r.kraj} {b.z} zw. · {b.r} rem. · {b.p} por. · bramki {b.bz}:{b.bs}{b.lacznieZ ? ` (łącznie z ${b.lacznieZ.join(", ")})` : ""}</Text>
            : <Text style={st.tekst}>Nigdy nie grali z Polską (pełne zestawienie PZPN).</Text>}
          <Text style={[st.maly, { color: K.szary }]}>Stan: {b.stan}</Text>
        </View>
      ) : null}
      {mecze.length ? (
        <View style={{ marginBottom: 8 }}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>Mecze z Polską w tej karierze</Text>
          {mecze.map((m) => <Pressable key={m.id} onPress={() => otworz(m)} style={({ pressed }) => [st.wiersz, { minHeight: 32, opacity: pressed ? 0.6 : 1 }]}><Text style={[st.maly, { flex: 1 }]}>{dataSlownie(m.data)} · {m.dom} – {m.gosc} {m.gd != null ? `${m.gd}:${m.gg}` : "(zaplanowany)"} · {m.faza}</Text><Text style={[st.maly, { color: K.akcent }]}>{m.gd != null ? "relacja ›" : "zapowiedź ›"}</Text></Pressable>)}
        </View>
      ) : null}
      {k?.turnieje.length ? <Text style={[st.tekst, { fontWeight: "800" }]}>Turnieje</Text> : null}
      {k?.turnieje.map((t, i) => <Text key={i} style={st.maly}>{t.nazwa}: {t.udzialy ? `${t.udzialy} udz.` : ""}{t.pierwszy ? ` · pierwszy: ${t.pierwszy}` : ""}{t.najlepszy ? ` · najlepiej: ${t.najlepszy}` : ""}</Text>)}
      {k?.najwiecejMeczow ? <WierszDanych etyk="Najwięcej meczów" wart={`${k.najwiecejMeczow.nazwa}${k.najwiecejMeczow.liczba ? ` (${k.najwiecejMeczow.liczba})` : ""}`} /> : null}
      {k?.krolStrzelcow ? <WierszDanych etyk="Najlepszy strzelec" wart={`${k.krolStrzelcow.nazwa}${k.krolStrzelcow.liczba ? ` (${k.krolStrzelcow.liczba})` : ""}`} /> : null}
      {k?.kapitan ? <WierszDanych etyk="Kapitan" wart={k.kapitan} /> : null}
      {k?.pierwszyMecz ? <WierszDanych etyk="Pierwszy mecz" wart={k.pierwszyMecz} /> : null}
      {k?.najwyzszeZwyciestwo ? <WierszDanych etyk="Najwyższe zwycięstwo" wart={k.najwyzszeZwyciestwo} /> : null}
      {k?.najwyzszaPorazka ? <WierszDanych etyk="Najwyższa porażka" wart={k.najwyzszaPorazka} /> : null}
      {!k?.turnieje.length && !k?.najwiecejMeczow && !b && kat !== "U15" ? <Text style={st.maly}>Ta kadra nie ma jeszcze zapisanej historii występów.</Text> : null}
    </View>
  );
}

function Dane({ r, kat }: { r: ReprezentacjaPelnaZ; kat: KatZ }) {
  const f = r.federacja, rk = r.ranking;
  return (
    <View style={{ marginTop: 6 }}>
      <WierszDanych pierwszy etyk="Federacja" wart={`${f.nazwa}${f.skrot ? ` (${f.skrot})` : ""}`} />
      {f.nazwaPl ? <WierszDanych etyk="Po polsku" wart={f.nazwaPl} /> : null}
      <WierszDanych etyk="Konfederacja" wart={KONF[r.konf] ?? r.konf} />
      {f.zalozona ? <WierszDanych etyk="Założona" wart={f.zalozona} /> : null}
      {f.siedziba ? <WierszDanych etyk="Siedziba" wart={f.siedziba} /> : null}
      {f.prezes ? <WierszDanych etyk="Prezes" wart={f.prezes} /> : null}
      {r.przydomek ? <WierszDanych etyk="Przydomek" wart={r.przydomek} /> : null}
      {rk ? <WierszDanych etyk="Ranking FIFA" wart={`${rk.miejsce}. (${dec(rk.pkt, 2)} pkt, ${rk.data})`} /> : null}
      {rk?.max ? <WierszDanych etyk="Najwyżej" wart={`${rk.max}.${rk.maxData ? ` (${rk.maxData})` : ""}`} /> : null}
      {rk?.min ? <WierszDanych etyk="Najniżej" wart={`${rk.min}.${rk.minData ? ` (${rk.minData})` : ""}`} /> : null}
      {r.ms2026 ? <WierszDanych etyk="MŚ 2026" wart="uczestnik turnieju finałowego" /> : null}
      {r.emblemat ? <Text style={[st.maly, { color: K.szary, marginTop: 6 }]}>Emblemat: {r.emblemat.opis}</Text> : null}
    </View>
  );
}

/** Najbliższy mecz rywala z Polską (z generatora reprezentacji): stroje kontrastujące, sędziowie UEFA, naszywka rozgrywek. */
function NajblizszyMecz({ s, r, m, kat, pol }: { s: StanGry; r: ReprezentacjaZ; m: MeczR; kat: KatZ; pol: ReprezentacjaZ | null }) {
  const [sedziowie, setSedziowie] = useState(sedziowieUefaWczytani());
  useEffect(() => { if (!sedziowie) wczytajSedziowUefa().then(() => setSedziowie(true), () => undefined); }, []);
  // Polska: jeden mechanizm z generatorem reprezentacji (kompletNaMecz — komplety PZPN 2026 i kontrast z rywalem); rywal: jego prawdziwe komplety
  const stroje = useMemo(() => {
    const plDom = m.dom === "Polska", rywal = plDom ? m.gosc : m.dom;
    const ich = kompletyZ(r, kat); if (!ich.length) return strojeMeczuZ({ r: plDom ? pol : r, kraj: m.dom }, { r: plDom ? r : pol, kraj: m.gosc }, kat);
    const w = kompletNaMecz(kat as Kat, rywal, plDom);
    const naGre = (k: KompletR): KompletGry => ({ nazwa: k.nazwa, baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry, zrodlo: "realny" });
    const kr = ich[{ domowy: 0, wyjazdowy: 1, trzeci: 2 }[w.rywalKomplet]] ?? ich[0];
    const plK = naGre(w.pole), plB = naGre(w.bramkarz);
    const brR = bramkarzeZ(rywal, ich, kat).sort((a, b) => Math.min(roznicaKolorow(b.baza, plK.baza), roznicaKolorow(b.baza, kr.baza), roznicaKolorow(b.baza, plB.baza)) - Math.min(roznicaKolorow(a.baza, plK.baza), roznicaKolorow(a.baza, kr.baza), roznicaKolorow(a.baza, plB.baza)))[0];
    return plDom ? { dom: plK, gosc: kr, brDom: plB, brGosc: brR, uwagi: [w.powod] } : { dom: kr, gosc: plK, brDom: brR, brGosc: plB, uwagi: [w.powod] };
  }, [m.id, pol, r]);
  // P5/pkt 57: ta sama obsada co w kalendarzu kadr (ogłoszona kilka dni przed meczem) — wspólna dla obu trybów kariery
  const przewid = !m.sedziowie && sedziowie ? obsadaMeczuR(stanReprezentacji(s), m) : undefined;
  const opisObsady = m.sedziowie ?? (przewid ? opisZespoluKadry(przewid) : undefined);
  return (
    <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
      <Text style={[st.tekst, { fontWeight: "800" }]}>Najbliższy mecz z Polską: {m.dom} – {m.gosc}</Text>
      <Text style={st.maly}>{dataSlownie(m.data)} · {m.faza}{m.miejsce ? ` · ${m.miejsce}` : ""}</Text>
      {stroje ? (
        <View style={[st.wiersz, { justifyContent: "center", gap: 10, marginTop: 6 }]}>
          {[[m.dom, stroje.dom, stroje.brDom], [m.gosc, stroje.gosc, stroje.brGosc]].map(([n, k, b]) => (
            <View key={n as string} style={{ alignItems: "center" }}>
              <View style={[st.wiersz, { gap: 4 }]}><StrojSvg kit={k as KompletGry} szer={56} podglad360={{ tytul: `${n as string} — ${(k as KompletGry).nazwa}` }} /><StrojSvg kit={b as KompletGry} szer={44} bramkarz podglad360={{ tytul: `${n as string} — bramkarz` }} /></View>
              <Text style={st.maly}>{n as string}: {(k as KompletGry).nazwa}</Text>
            </View>
          ))}
        </View>
      ) : <Text style={st.maly}>Brak danych strojów jednej z drużyn.</Text>}
      {stroje?.uwagi.map((u, i) => <Text key={i} style={[st.maly, { color: K.szary }]}>{u}</Text>)}
      {opisObsady ? <Text style={[st.maly, { marginTop: 4 }]}>Sędziowie (kraj neutralny{m.sedzia ? "" : ", obsada przewidywana"}): {opisObsady}</Text> : null}
    </View>
  );
}

export function PodgladReprezentacji({ s, kraj, katStart = "A" }: { s: StanGry; kraj: string; katStart?: KatZ }) {
  const dzis = isoD(dataGry(s));
  const [r, setR] = useState<ReprezentacjaPelnaZ | null | undefined>(undefined);
  const [pol, setPol] = useState<ReprezentacjaZ | null>(null);
  const [kat, setKat] = useState<KatZ>(katStart);
  const [z, setZ] = useState<Zakladka>("kadra");
  useEffect(() => { let ok = true; wczytajReprezentacjeZ(kraj, dzis).then((x) => ok && setR(x), () => ok && setR(null)); reprezentacjaZ("Polska").then((x) => ok && setPol(x), () => undefined); return () => { ok = false; }; }, [kraj]);
  const [meczR, setMeczR] = useState<MeczR | null>(null); // karta meczu kadry (relacja / zapowiedź)
  const [profil, setProfil] = useState<string | null>(null);
  const st0 = stanReprezentacji(s);
  const mecze = useMemo(() => Object.values(st0.mecze).filter((m) => m.kat === kat && ((m.dom === kraj && m.gosc === "Polska") || (m.gosc === kraj && m.dom === "Polska"))).sort((a, b) => a.data.localeCompare(b.data)), [st0, kraj, kat]);
  const nast = mecze.find((m) => m.gd == null);
  // chip startowy: rozgrywki najbliższego meczu z Polską (rodzaj z generatora reprezentacji), inaczej pierwsze niespecjalne
  const repr = nast ? reprZRodzajuR(st0.rozgrywki[nast.roz]?.rodzaj ?? "TOW", nast.faza, kat) : null;
  const startR = Math.max(0, rozgrywkiKadry(kat, r?.konf).findIndex((x) => x.klucz === repr));
  if (r === undefined) return <ActivityIndicator style={{ margin: 12 }} />;
  if (!r) return <Text style={[st.maly, { margin: 8 }]}>Brak danych reprezentacji „{kraj}” w bazie (scripts/reprezentacje-zagraniczne).</Text>;
  const k = r.kategorie[kat];
  const kit = kompletyZ(r as unknown as ReprezentacjaZ, kat)[0];
  const kapitan = k?.zawodnicy.find((x) => x.kapitan) ?? k?.zawodnicy.find((x) => x.poz && x.poz !== "BR");
  const bramkarz = k?.zawodnicy.find((x) => x.poz === "BR");
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.wiersz, { alignItems: "center", gap: 10, marginTop: 8 }]}>
        <EmblematFederacji emblemat={r.emblemat} kod={r.kod} rozmiar={44} barwy={kit ? [kit.baza, kit.dodatek] : undefined} />
        <View style={{ flex: 1 }}>
          <View style={[st.wiersz, { gap: 6, alignItems: "center" }]}><FlagaKraju kraj={r.kraj} kod={r.kod} wys={16} /><Text style={[st.tekst, { fontWeight: "900", fontSize: 17 }]}>{r.kraj}</Text></View>
          <Text style={st.maly} numberOfLines={1}>{r.federacja.nazwa}{r.federacja.skrot ? ` (${r.federacja.skrot})` : ""}</Text>
          {k?.trener ? <Text style={st.maly}>Selekcjoner: {k.trener.imie} {k.trener.nazwisko}{k.trener.kraj && k.trener.kraj !== r.kraj ? ` (${k.trener.kraj})` : ""}</Text> : null}
          {r.ranking ? <Text style={st.maly}>Ranking FIFA: {r.ranking.miejsce}. · {dec(r.ranking.pkt, 2)} pkt</Text> : null}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
        {KATEGORIE_Z.map((x) => <Chip key={x} t={NAZWA_KAT[x]} aktywny={kat === x} wyl={!r.kategorie[x]} onPress={() => setKat(x)} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {ZAK.map(([x, t]) => <Chip key={x} t={t} aktywny={z === x} onPress={() => setZ(x)} />)}
      </ScrollView>
      {nast ? <NajblizszyMecz s={s} r={r as unknown as ReprezentacjaZ} m={nast} kat={kat} pol={pol} /> : null}
      {z === "kadra" && <Kadra r={r} kat={kat} kit={kit} />}
      {z === "sztab" && <Sztab r={r} kat={kat} />}
      {z === "stadion" && <Stadion s={s} r={r} kat={kat} />}
      {z === "stroje" && <Stroje s={s} r={r} kat={kat} kapitan={kapitan} bramkarz={bramkarz} start={startR} />}
      {z === "historia" && <Historia s={s} r={r} kat={kat} mecze={mecze} otworz={setMeczR} />}
      {meczR && <KartaMeczuR s={s} st0={st0} m={meczR} onClose={() => setMeczR(null)} profil={setProfil} />}
      {profil && <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => undefined} />}
      {z === "dane" && <Dane r={r} kat={kat} />}
    </ScrollView>
  );
}
