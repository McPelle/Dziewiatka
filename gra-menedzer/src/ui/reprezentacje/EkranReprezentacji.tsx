// Ekran „Reprezentacje” (ładowany leniwie z Wiecej.tsx): kadry PZPN od A do U-15 — sztaby i roczniki, terminarz z wynikami,
// tabele grup, powołani na zgrupowania, ranking FIFA, historia i archiwum, ścieżka szkolenia PZPN (kadry wojewódzkie)
// oraz tryb selekcjonera (oferta PZPN, ręczne powołania). Dane: engine/generatorReprezentacji.
import { useMemo, useState, type ReactNode } from "react";
import { Image, Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { KADRY, KATEGORIE, KOMPLETY_2026, budowaKadrowicza, emblematRozgrywek, SCIEZKA_PZPN, SZTABY, dataSlownie, kandydaci, ocenaKandydata, meczeRozgrywek, moznaProwadzic, odrzucOfertePZPN, przyjmijOfertePZPN, rezygnujZKadry,
  selekcjoner, stanReprezentacji, tabelaGrupy, ustawPowolania, type Kat, type MeczR } from "../../engine/generatorReprezentacji";
import { dataGry } from "../../engine/extranet";
import { miejsceWRankingu } from "../../engine/generatorSwiataReprezentacji";
import { IkonaLubEmoji } from "../Ikona";
import { PustyStan } from "../komponenty";
import { K, st } from "../styl";
import { M } from "../motyw";
import { ProfilZawodnika } from "../ProfilZawodnika";
import { ZakladkaRegulaminy, ZakladkaStroje, ZakladkaSztab } from "./StrojeKadry";
import { LogoEdycji, logoRozgrywkiR } from "./NaszywkiMeczuR";
import { PodgladReprezentacji } from "./PodgladReprezentacji";
import { leniwy } from "../leniwe/leniwy";
import { HerbKlubuNazwa } from "../HerbKlubuNazwa";
import { ProfilKadrowicza, WierszKadrowicza, type DaneKadrowicza } from "./WierszKadrowicza";
import { KartaMeczuR } from "./KartaMeczuR";
import { imieINazwisko } from "../../engine/odmiana";
import { dec } from "../format";
import { ChipIkony } from "../ds/ekranyGry";
import { NaglowekZakladki, PasekArkusza } from "../ds/ekrany";
import { KOL, TYP } from "../ds/tokeny";
const SwiatReprezentacji = leniwy(() => import("./SwiatReprezentacji").then((m) => m.SwiatReprezentacji)); // generatorSwiataReprezentacji: rozgrywki świata, ranking, archiwum

type Zakladka = "kadry" | "stroje" | "sztab" | "terminarz" | "tabele" | "powolani" | "ranking" | "historia" | "sciezka" | "regulaminy" | "selekcjoner" | "swiat";
const ZAKLADKI: [Zakladka, string, string][] = [["kadry", "Kadry", "👥"], ["stroje", "Stroje", "👕"], ["sztab", "Sztab", "🧑‍💼"], ["terminarz", "Terminarz", "📅"], ["tabele", "Tabele", "📊"], ["powolani", "Powołani", "📋"],
  ["ranking", "Ranking FIFA", "🌍"], ["historia", "Historia", "📖"], ["sciezka", "Ścieżka PZPN", "🎓"], ["regulaminy", "Regulaminy", "📘"], ["selekcjoner", "Selekcjoner", "🎯"], ["swiat", "Świat reprezentacji", "🌐"]];
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function Chip({ t, aktywny, onPress }: { t: string; aktywny: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[st.chip, { marginRight: 6, marginBottom: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: K.linia, backgroundColor: K.karta2 }, aktywny && st.chipAktywny]}>
    <Text style={[{ color: K.tekst, fontSize: 13, fontWeight: "700" }, aktywny && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}
/** Nagłówek karty: pasek akcentu, ikona wektorowa, wersaliki (jak ds/ekrany TytulSekcji), linia do prawej. */
function Naglowek({ ikona, t }: { ikona: string; t: string }) {
  return <View style={[st.wiersz, { gap: 8, marginBottom: 8, minHeight: 24 }]}>
    <View style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: M.akcent }} /><IkonaLubEmoji znak={ikona} rozmiar={17} kolor={M.akcent} />
    <Text numberOfLines={1} style={[TYP.etykieta, { color: "#dce8f5", flexShrink: 1 }]}>{t}</Text><View style={{ flex: 1, height: 1, backgroundColor: KOL.linia }} /></View>;
}

export function EkranReprezentacji({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [zak, setZak] = useState<Zakladka>("kadry");
  const [kat, setKat] = useState<Kat>("A");
  const [profil, setProfil] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [rywal, setRywal] = useState<string | null>(null); // podgląd reprezentacji rywala (dane ładowane leniwie)
  const [, setT] = useState(0);
  const st0 = stanReprezentacji(s);
  const dzis = isoD(dataGry(s));
  const rJ = st0.sezon;
  const nazwa = (id: string) => { const z = s.zawodnicy[id]; if (z) return `${imieINazwisko(z)}`; const p = st0.poza[id]; return p ? `${imieINazwisko(p)}` : "—"; };
  const klub = (id: string) => { const z = s.zawodnicy[id]; if (z) return z.klubId ? s.kluby[z.klubId]?.nazwa ?? "—" : "bez klubu"; return st0.poza[id]?.klub ?? "—"; };
  const moj = (id: string) => s.zawodnicy[id]?.klubId === s.mojKlub;
  const imieNaz = (id: string): [string, string] => { const z = s.zawodnicy[id] ?? st0.poza[id]; return z ? [z.imie, z.nazwisko] : ["—", ""]; };
  const [profilPoza, setProfilPoza] = useState<DaneKadrowicza | null>(null);
  const [meczR, setMeczR] = useState<MeczR | null>(null); // karta meczu kadry (relacja / zapowiedź)
  /** Profil: zawodnik ligi gry → pełny ProfilZawodnika; kadrowicz spoza ligi → ProfilKadrowicza (wiek, wzrost, waga, występy). */
  const otworz = (id: string) => {
    if (s.zawodnicy[id]) { setProfil(id); return; }
    const p = st0.poza[id]; if (!p) return;
    const b = budowaKadrowicza(p, rJ); const cz = p.czapki[kat] ?? p.czapki.A;
    setProfilPoza({ id, dna: p.dna, imie: p.imie, nazwisko: p.nazwisko, poz: p.poz, klub: p.klub, klubKraj: p.kraj, dataUr: p.dataUr, wiek: rJ - Number(p.dataUr.slice(-4)), wzrost: b.wzrost, waga: b.waga, mecze: cz?.[0], gole: cz?.[1], kadra: KADRY[kat].nazwa });
  };
  const odsw = (t?: string | null) => { if (t) setInfo(t); setT((x) => x + 1); odswiez(); };

  const wyborKat = <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>{KATEGORIE.map((k) => <Chip key={k} t={KADRY[k].nazwa.replace("Polska", k === "A" ? "Polska A" : "").trim()} aktywny={kat === k} onPress={() => setKat(k)} />)}</ScrollView>;
  const wiersz = (m: MeczR) => {
    const pl = m.dom === "Polska" || m.gosc === "Polska"; const gr = m.gd != null;
    const nasze = m.dom === "Polska" ? m.gd : m.gg, ich = m.dom === "Polska" ? m.gg : m.gd;
    const kolor = !gr || !pl ? K.tekst : nasze! > ich! || (m.karne && (m.dom === "Polska" ? m.karne[0] > m.karne[1] : m.karne[1] > m.karne[0])) ? K.zielony : nasze! < ich! ? K.czerwony : M.akcent;
    return <Pressable key={m.id} onPress={() => setMeczR(m)} style={({ pressed }) => ({ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia, opacity: pressed ? 0.6 : 1 })}>
      <Text onPress={pl ? () => setRywal(m.dom === "Polska" ? m.gosc : m.dom) : undefined} style={[st.tekst, { fontSize: 14, color: kolor, fontWeight: pl ? "700" : "400" }]}>{m.dom} – {m.gosc} {gr ? `${m.gd}:${m.gg}${m.karne ? ` (k. ${m.karne[0]}:${m.karne[1]})` : ""}` : ""}</Text>
      <Text style={st.maly}>{dataSlownie(m.data)}{m.orient && !gr ? " (termin orientacyjny)" : ""} · {m.faza}{m.miejsce ? ` · ${m.miejsce}` : ""}</Text>
      {gr && [...(m.sd ?? []), ...(m.sg ?? [])].length > 0 && <Text style={[st.maly, { fontSize: 12 }]}>⚽ {[...(m.sd ?? []), ...(m.sg ?? [])].join(", ")}</Text>}
      {gr && (m.sklad ?? []).some(moj) && <Text style={[st.maly, { fontSize: 12, color: M.akcent }]}>Twoi: {(m.sklad ?? []).filter(moj).map(nazwa).join(", ")}</Text>}
      {m.stroje && <Text style={[st.maly, { fontSize: 11.5 }]}>👕 Polska: {KOMPLETY_2026.find((k) => k.id === m.stroje!.pl)?.nazwa} (bramkarz: {KOMPLETY_2026.find((k) => k.id === m.stroje!.gk)?.nazwa}) · rywal w komplecie {m.stroje.rywal === "domowy" ? "domowym" : m.stroje.rywal === "wyjazdowy" ? "wyjazdowym" : "trzecim"}</Text>}
      <Text style={[st.maly, { fontSize: 11.5, color: M.akcent }]}>{gr ? "relacja ›" : "zapowiedź ›"}</Text>
    </Pressable>;
  };

  const rozgKat = useMemo(() => Object.values(st0.rozgrywki).filter((r) => r.kat === kat).sort((a, b) => (a.stan === "koniec" ? 1 : 0) - (b.stan === "koniec" ? 1 : 0) || b.sezon - a.sezon), [st0, kat, zak]);

  let tresc: ReactNode;
  if (zak === "kadry") {
    const d = KADRY[kat]; const sz = SZTABY[kat]; const r = d.rocznik(rJ);
    tresc = <View style={st.karta}>
      <Naglowek ikona="👥" t={d.pelna} />
      <Text style={st.tekst}>Selekcjoner: <Text style={{ fontWeight: "800" }}>{selekcjoner(st0, kat)}</Text>{st0.gracz?.kat === kat ? " (Ty)" : ""}</Text>
      <Text style={[st.maly, { marginTop: 4 }]}>{d.opis}</Text>
      <Text style={[st.maly, { marginTop: 4 }]}>Sezon {rJ}/{String((rJ + 1) % 100).padStart(2, "0")}: {r ? `rocznik ${r} i młodsi` : "bez limitu wieku"} · kadra {d.kadra}, w protokole {d.meczowa}, zmiany {d.zmiany} · selekcjoner z licencją UEFA {d.licencja === "PRO" ? "Pro" : "A"}</Text>
      {!st0.selekcjonerzy?.[kat] && <View style={{ marginTop: 8 }}>{sz.sztab.map(([rola, kto], i) => <Text key={i} style={[st.maly, { fontSize: 12.5 }]}>{rola}: {kto}</Text>)}</View>}
      {kat === "A" && st0.kapitan && <Text style={[st.maly, { marginTop: 6 }]}>Kapitan: {nazwa(st0.kapitan)}</Text>}
    </View>;
  } else if (zak === "stroje") {
    tresc = <ZakladkaStroje s={s} kat={kat} />;
  } else if (zak === "sztab") {
    tresc = <ZakladkaSztab kat={kat} dzis={dzis} />;
  } else if (zak === "regulaminy") {
    tresc = <ZakladkaRegulaminy />;
  } else if (zak === "swiat") {
    tresc = <SwiatReprezentacji s={s} />;
  } else if (zak === "terminarz") {
    const mecze = Object.values(st0.mecze).filter((m) => m.kat === kat && (m.dom === "Polska" || m.gosc === "Polska")).sort((a, b) => a.data.localeCompare(b.data));
    const przysz = mecze.filter((m) => m.gd == null).slice(0, 12), ost = mecze.filter((m) => m.gd != null).slice(-12).reverse();
    tresc = <View style={st.karta}>
      <Naglowek ikona="📅" t={`${KADRY[kat].nazwa} — najbliższe mecze`} />
      {przysz.length ? przysz.map(wiersz) : <PustyStan maly ikona="📅" tytul="Brak zaplanowanych meczów" podpowiedz="Terminarz uzupełnia się po losowaniach UEFA i planach PZPN." />}
      <View style={{ height: 12 }} />
      <Naglowek ikona="🏁" t="Ostatnie wyniki" />
      {ost.length ? ost.map(wiersz) : <Text style={st.maly}>Jeszcze bez meczów w grze.</Text>}
    </View>;
  } else if (zak === "tabele") {
    tresc = <>{rozgKat.filter((r) => r.typ !== "towarzyskie").map((r) => <View key={r.id} style={st.karta}>
      <View style={[st.wiersz, { gap: 8 }]}>{logoRozgrywkiR(s, r) ? <LogoEdycji o={logoRozgrywkiR(s, r)} wys={40} /> : <Image source={{ uri: emblematRozgrywek(r.rodzaj) }} style={{ width: 30, height: 35 }} />}<View style={{ flex: 1 }}><Naglowek ikona={r.typ === "turniej" ? "🏆" : "📊"} t={r.nazwa} /></View></View>
      {r.wynik && <Text style={[st.tekst, { fontSize: 13.5, color: M.akcent, marginBottom: 4 }]}>{r.wynik}</Text>}
      {r.grupy.filter((g) => g.druzyny.includes("Polska")).map((g) => <View key={g.nazwa} style={{ marginBottom: 6 }}>
        <Text style={[st.maly, { fontWeight: "800" }]}>{r.grupy.length > 1 ? `Grupa ${g.nazwa}` : ""}</Text>
        <View style={[st.wiersz, { borderBottomWidth: 1, borderBottomColor: K.linia, paddingVertical: 3 }]}>
          <Text style={[st.maly, { flex: 1, fontSize: 11.5 }]}>drużyna</Text>{["M", "Z", "R", "P", "bramki", "pkt"].map((h) => <Text key={h} style={[st.maly, { width: h === "bramki" ? 48 : 26, textAlign: "center", fontSize: 11.5 }]}>{h}</Text>)}
        </View>
        {tabelaGrupy(st0, r, g).map((w, i) => <View key={w.d} style={[st.wiersz, { paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: K.linia }]}>
          <Text onPress={w.d !== "Polska" ? () => setRywal(w.d) : undefined} style={[st.tekst, { flex: 1, fontSize: 13.5, fontWeight: w.d === "Polska" ? "900" : "400", color: w.d === "Polska" ? M.akcent : K.tekst }]} numberOfLines={1}>{i + 1}. {w.d}</Text>
          {[w.m, w.w, w.r, w.p].map((x, j) => <Text key={j} style={[st.tekst, { width: 26, textAlign: "center", fontSize: 13 }]}>{x}</Text>)}
          <Text style={[st.tekst, { width: 48, textAlign: "center", fontSize: 13 }]}>{w.bz}:{w.bs}</Text>
          <Text style={[st.tekst, { width: 26, textAlign: "center", fontSize: 13, fontWeight: "900" }]}>{w.pkt}</Text>
        </View>)}
      </View>)}
      {r.inneGrupy && <Text style={[st.maly, { fontSize: 12 }]}>Pozostałe grupy (kolejność): {Object.entries(r.inneGrupy).map(([n, t]) => `${n}: ${t.slice(0, 2).join(", ")}`).join(" · ")}</Text>}
      {meczeRozgrywek(st0, r).filter((m) => m.pucharowy).map(wiersz)}
      <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>{r.zasady.join(" ")}</Text>
    </View>)}{!rozgKat.length && <View style={st.karta}><PustyStan maly ikona="📊" tytul="Brak rozgrywek" /></View>}</>;
  } else if (zak === "powolani") {
    const zgs = st0.zgrupowania.filter((z) => z.kat === kat && z.powolani).sort((a, b) => b.od.localeCompare(a.od));
    const zg = zgs[0]; const nast = st0.zgrupowania.filter((z) => z.kat === kat && !z.powolani && z.od >= dzis).sort((a, b) => a.od.localeCompare(b.od))[0];
    tresc = <View style={st.karta}>
      <Naglowek ikona="📋" t={zg ? `Powołani: ${dataSlownie(zg.od)} – ${dataSlownie(zg.do)}` : "Powołani"} />
      {nast && <Text style={[st.maly, { marginBottom: 6 }]}>Następne zgrupowanie: {dataSlownie(nast.od)} (ogłoszenie {dataSlownie(nast.ogloszenie)}){nast.obowiazkowe ? " · okno FIFA — kluby muszą zwolnić zawodników" : " · poza oknem FIFA"}</Text>}
      {!zg ? <PustyStan maly ikona="📋" tytul="Jeszcze bez powołań" podpowiedz="Lista pojawi się w dniu ogłoszenia powołań." /> : (["BR", "OBR", "POM", "NAP"] as const).map((poz) => <View key={poz} style={{ marginTop: 6 }}>
        <Text style={[st.maly, { fontWeight: "900" }]}>{{ BR: "Bramkarze", OBR: "Obrońcy", POM: "Pomocnicy", NAP: "Napastnicy" }[poz]}</Text>
        {zg.powolani!.filter((p) => p.poz === poz && !p.rez).map((p) => (
          <WierszKadrowicza key={p.id} s={s} imie={imieNaz(p.id)[0]} nazwisko={imieNaz(p.id)[1]} klub={klub(p.id)} klubKraj={st0.poza[p.id]?.kraj} onPress={() => otworz(p.id)} wyrozniony={moj(p.id)} skreslony={!!zg.zwolnieni?.some((x) => x.id === p.id)} />))}
      </View>)}
      {zg && zg.powolani!.some((p) => p.rez) && <View style={{ marginTop: 8 }}><Text style={[st.maly, { fontWeight: "900" }]}>Rezerwowi</Text>
        {zg.powolani!.filter((p) => p.rez).map((p) => <WierszKadrowicza key={p.id} s={s} imie={imieNaz(p.id)[0]} nazwisko={imieNaz(p.id)[1]} klub={klub(p.id)} klubKraj={st0.poza[p.id]?.kraj} onPress={() => otworz(p.id)} wyrozniony={moj(p.id)} />)}</View>}
      {zg?.szeroka && (() => { const ids = zg.szeroka.filter((id) => !zg.powolani!.some((p) => p.id === id && !p.rez)); return ids.length ? <View style={{ marginTop: 8 }}><Text style={[st.maly, { fontWeight: "900" }]}>Szeroka kadra (lista wstępna przed turniejem)</Text>
        {ids.map((id) => <WierszKadrowicza key={id} s={s} imie={imieNaz(id)[0]} nazwisko={imieNaz(id)[1]} klub={klub(id)} klubKraj={st0.poza[id]?.kraj} onPress={() => otworz(id)} wyrozniony={moj(id)} />)}</View> : null; })()}
    </View>;
  } else if (zak === "ranking") {
    const h = st0.ranking.hist;
    // miejsce i punkty Polski — z rankingu całego świata (generatorSwiataReprezentacji), gdy dostępny; inaczej własny licznik kadry
    const sw = (() => { try { return miejsceWRankingu(s); } catch { return null; } })();
    const rMiejsce = sw && sw.miejsce > 0 ? sw.miejsce : st0.ranking.miejsce, rPkt = sw && sw.miejsce > 0 ? sw.pkt : st0.ranking.pkt;
    tresc = <View style={st.karta}>
      <Naglowek ikona="🌍" t="Ranking FIFA — Polska" />
      <Text style={[st.tytul, { fontSize: 28 }]}>{rMiejsce}. <Text style={st.maly}>miejsce · {dec(rPkt, 2)} pkt (stan na {dataSlownie(st0.ranking.data)})</Text></Text>
      <View style={[st.wiersz, { alignItems: "flex-end", height: 90, gap: 4, marginTop: 10 }]}>
        {h.slice(-16).map((x, i) => <View key={i} style={{ flex: 1, alignItems: "center" }}>
          <View style={{ width: "70%", height: Math.max(6, 84 - x.miejsce * 1.2), backgroundColor: M.akcent, opacity: 0.35 + 0.65 * ((i + 1) / Math.min(16, h.length)), borderRadius: 3 }} />
        </View>)}
      </View>
      {h.slice(-8).reverse().map((x, i) => <Text key={i} style={[st.maly, { fontSize: 12.5 }]}>{dataSlownie(x.data)}: {x.miejsce}. ({dec(x.pkt, 2)} pkt)</Text>)}
      <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>Formuła SUM (FIFA, od 2018): P = P₀ + I·(W − We). Waga meczu: towarzyski 10, Liga Narodów 15, eliminacje i baraże 25, EURO 35/40, mistrzostwa świata 50/60.</Text>
    </View>;
  } else if (zak === "historia") {
    const reprez = Object.values(s.zawodnicy).filter((z) => (z.kadraStat?.kraj === "Polska" && z.kadraStat.mecze > 0)).sort((a, b) => b.kadraStat!.mecze - a.kadraStat!.mecze).slice(0, 10);
    tresc = <>
      <View style={st.karta}>
        <Naglowek ikona="📖" t="Archiwum kadr" />
        {st0.archiwum.length ? [...st0.archiwum].reverse().filter((a) => a.kat === kat || kat === "A").slice(0, 30).map((a, i) => <Text key={i} style={[st.maly, { fontSize: 12.5, paddingVertical: 2 }]}>{a.sezon}/{String((a.sezon + 1) % 100).padStart(2, "0")} [{KADRY[a.kat].nazwa}] {a.tekst}</Text>) : <Text style={st.maly}>Archiwum zapełni się po pierwszych rozstrzygnięciach.</Text>}
      </View>
      <View style={st.karta}>
        <Naglowek ikona="🏅" t="Najwięcej występów w kadrze A (zawodnicy w grze)" />
        {reprez.map((z, i) => <Pressable key={z.id} onPress={() => setProfil(z.id)} style={{ minHeight: 44, justifyContent: "center" }}><Text style={[st.tekst, { fontSize: 13.5 }]}>{i + 1}. {z.imie} {z.nazwisko} — {z.kadraStat!.mecze} m., {z.kadraStat!.gole} g.</Text></Pressable>)}
      </View>
    </>;
  } else if (zak === "sciezka") {
    const kw = s.kluby[s.mojKlub].zawodnicy.concat(s.kluby[s.mojKlub].juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z?.tal?.e?.some((w) => w[1] === "kw"));
    const wKadrach = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && (z.kadry ?? []).some((k) => k.druzyna.startsWith("Polska")));
    tresc = <>
      <View style={st.karta}>
        <Naglowek ikona="🎓" t="Ścieżka szkolenia PZPN" />
        {SCIEZKA_PZPN.map(([n, o]) => <View key={n} style={{ marginBottom: 6 }}><Text style={[st.tekst, { fontSize: 14, fontWeight: "800" }]}>{n}</Text><Text style={[st.maly, { fontSize: 12.5 }]}>{o}</Text></View>)}
      </View>
      <View style={st.karta}>
        <Naglowek ikona="📋" t="Twoi zawodnicy w kadrach" />
        {wKadrach.length ? wKadrach.map((z) => <Pressable key={z.id} onPress={() => setProfil(z.id)} style={{ minHeight: 44, justifyContent: "center" }}><Text style={[st.tekst, { fontSize: 13.5 }]}>{z.imie} {z.nazwisko} <Text style={st.maly}>· {(z.kadry ?? []).filter((k) => k.druzyna.startsWith("Polska")).map((k) => `${k.druzyna}: ${k.mecze}/${k.gole}`).join(" · ")}</Text></Text></Pressable>) : <Text style={st.maly}>Na razie nikt — forma i minuty w klubie to przepustka do kadry.</Text>}
        <Text style={[st.naglowek, { marginTop: 10 }]}>Kadry wojewódzkie (Twoja akademia)</Text>
        {kw.length ? kw.map((z) => <WierszKadrowicza key={z.id} s={s} imie={z.imie} nazwisko={z.nazwisko} klub={s.kluby[s.mojKlub]?.nazwa} onPress={() => setProfil(z.id)} />) : <Text style={st.maly}>Brak powołań do kadry wojewódzkiej w tym roku.</Text>}
      </View>
    </>;
  } else {
    const g = st0.gracz; const o = st0.oferta;
    const zgN = g ? st0.zgrupowania.filter((z) => z.kat === g.kat && z.od > dzis).sort((a, b) => a.od.localeCompare(b.od))[0] : undefined;
    tresc = <View style={st.karta}>
      <Naglowek ikona="🎯" t="Selekcjoner" />
      {o && <View style={{ marginBottom: 10 }}>
        <Text style={st.tekst}>Oferta PZPN: {KADRY[o.kat].pelna} (ważna do {dataSlownie(o.wazna)})</Text>
        <Text style={st.maly}>{o.powod} Cele: {o.cele.join("; ")}</Text>
        <View style={[st.wiersz, { gap: 8, marginTop: 6 }]}>
          <Pressable style={st.przyciskMaly} onPress={() => odsw(przyjmijOfertePZPN(s, st0))}><Text style={st.przyciskMalyTekst}>Przyjmuję</Text></Pressable>
          <Pressable style={st.przyciskMaly} onPress={() => odsw(odrzucOfertePZPN(s, st0))}><Text style={st.przyciskMalyTekst}>Odmawiam</Text></Pressable>
        </View>
      </View>}
      {g ? <View>
        <Text style={st.tekst}>Prowadzisz: {KADRY[g.kat].pelna} · bilans {g.w}-{g.r}-{g.p} · ocena PZPN {Math.round(g.ocena)}/100</Text>
        <Text style={st.maly}>Cele: {g.cele.join("; ")}</Text>
        {zgN && <WyborKadry s={s} zgId={zgN.id} kat={g.kat} poczatkowe={g.reczne?.[zgN.id] ?? zgN.powolani?.filter((p) => !p.rez).map((p) => p.id) ?? []} zapisz={(ids) => odsw(ustawPowolania(s, st0, zgN.id, ids))} />}
        <Pressable style={[st.przyciskMaly, { marginTop: 10 }]} onPress={() => odsw(rezygnujZKadry(s, st0))}><Text style={st.przyciskMalyTekst}>Rezygnuję z funkcji</Text></Pressable>
      </View> : !o && <View>
        <Text style={st.maly}>PZPN dzwoni, gdy zwolni się stanowisko selekcjonera, a Ty spełniasz wymagania. Twoje szanse:</Text>
        {KATEGORIE.map((k) => { const m = moznaProwadzic(s, k); return <Text key={k} style={[st.maly, { fontSize: 12.5, color: m.ok ? K.zielony : K.szary }]}>{KADRY[k].nazwa}: {m.ok ? "spełniasz wymagania" : m.powod}</Text>; })}
      </View>}
    </View>;
  }

  return <View style={{ flex: 1 }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* belka ekranu (ds/ekrany NaglowekZakladki, etap 3): ranking FIFA, selekcjoner kadry A, Twoi kadrowicze */}
      <NaglowekZakladki nadtytul="PZPN · kadry od A do U-15" tytul="Reprezentacje Polski" ikona="🇵🇱"
        podtytul={`Selekcjoner kadry A: ${selekcjoner(st0, "A")}`}
        statystyki={[
          { e: "Ranking FIFA", v: `${st0.ranking.miejsce}.`, kolor: M.akcent },
          { e: "Kadry", v: KATEGORIE.length },
          { e: "Twoi w kadrach", v: s.kluby[s.mojKlub]?.zawodnicy.filter((id) => (s.zawodnicy[id]?.kadry ?? []).some((k) => k.druzyna.startsWith("Polska"))).length ?? 0 },
        ]} />
      <View style={{ paddingHorizontal: 12, paddingTop: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -12 }} contentContainerStyle={{ paddingHorizontal: 12 }}>
          {ZAKLADKI.map(([k, t, ik]) => <ChipIkony key={k} ikona={ik} tekst={t} aktywny={zak === k} onPress={() => { setZak(k); setInfo(null); }} />)}
        </ScrollView>
        {zak !== "ranking" && zak !== "sciezka" && zak !== "selekcjoner" && zak !== "regulaminy" && zak !== "swiat" && wyborKat}
        {info && <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>{info}</Text>}
      </View>
      {tresc}
    </ScrollView>
    {meczR && <KartaMeczuR s={s} st0={st0} m={meczR} onClose={() => setMeczR(null)} profil={otworz} />}
    <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
    <ProfilKadrowicza s={s} z={profilPoza} onClose={() => setProfilPoza(null)} />
    <Modal visible={!!rywal} animationType="slide" onRequestClose={() => setRywal(null)}>
      <View style={{ flex: 1, backgroundColor: K.tlo }}>
        <PasekArkusza nadtytul={rywal ? `Rywal · ${rywal}` : "Rywal"} onZamknij={() => setRywal(null)} etykieta="Zamknij podgląd rywala" />
        {rywal && <PodgladReprezentacji s={s} kraj={rywal} katStart={kat} />}
      </View>
    </Modal>
  </View>;
}

/** Ręczne powołania selekcjonera-gracza: kandydaci z oceną sztabu, zaznaczanie do limitu kadry. */
function WyborKadry({ s, zgId, kat, poczatkowe, zapisz }: { s: StanGry; zgId: string; kat: Kat; poczatkowe: string[]; zapisz: (ids: string[]) => void }) {
  const st0 = stanReprezentacji(s);
  const zg = st0.zgrupowania.find((z) => z.id === zgId)!;
  const [wyb, setWyb] = useState<string[]>(poczatkowe);
  const lista = useMemo(() => kandydaci(s, st0, kat, st0.sezon, zg.od).filter((k) => !k.kontuzja).map((k) => ({ k, oc: ocenaKandydata(k, kat) })).sort((a, b) => b.oc - a.oc).slice(0, 60), [zgId]);
  const limit = KADRY[kat].kadra;
  return <View style={{ marginTop: 10 }}>
    <Text style={st.naglowek}>Powołania na {dataSlownie(zg.od)} ({wyb.length}/{limit})</Text>
    {(["BR", "OBR", "POM", "NAP"] as const).map((poz) => { const l = lista.filter((x) => x.k.poz === poz); return l.length ? <View key={poz} style={{ marginTop: 6 }}>
      <Text style={[st.maly, { fontWeight: "900" }]}>{{ BR: "Bramkarze", OBR: "Obrońcy", POM: "Pomocnicy", NAP: "Napastnicy" }[poz]}</Text>
      {l.map(({ k, oc }) => { const w = wyb.includes(k.id); return (
        <WierszKadrowicza key={k.id} s={s} imie={k.imie} nazwisko={k.nazwisko} klub={k.klub} klubKraj={k.poza?.kraj} wyrozniony={w}
          onPress={() => setWyb(w ? wyb.filter((x) => x !== k.id) : wyb.length < limit ? [...wyb, k.id] : wyb)}
          lewy={<Text style={{ width: 22, color: w ? K.zielony : K.szary, fontWeight: "900" }}>{w ? "✔" : "○"}</Text>}
          prawy={<Text style={[st.maly, { width: 44, textAlign: "right" }]}>{Math.round(oc)}</Text>} />); })}
    </View> : null; })}
    <Pressable style={[st.przyciskMaly, { marginTop: 8 }]} onPress={() => zapisz(wyb)}><Text style={st.przyciskMalyTekst}>Zapisz listę powołanych</Text></Pressable>
  </View>;
}
