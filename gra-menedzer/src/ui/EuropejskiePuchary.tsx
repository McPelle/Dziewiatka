// Ekran „Europejskie puchary” (generatorPucharowEuropejskich): nasza droga, eliminacje, faza ligowa 36 drużyn, drabinka,
// losowania (także w 3D: gala w Monako / Nyon), premie UEFA, ranking federacji i lista dostępu dla Polski, historia. Ładowany WYŁĄCZNIE leniwie
// (import() z PucharEkran) — razem z silnikiem i danymi 420 klubów. Emblematy rozgrywek własne (logo UEFA jest chronione).
import { TekstZIkona } from "./Ikona";
import { dec } from "./format";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import type { Etap, Rozg, SezonUefa } from "../engine/generatorPucharowEuropejskich/typy";
import { NAZWA_R, nazwaEtapu, tabelaDostepu } from "../engine/generatorPucharowEuropejskich/dostep";
import { krolowieStrzelcow, ROZG, tabelaLP, wynikPary, tekstWyniku, rywaleLP, doszedl, wspSezonuKraju } from "../engine/generatorPucharowEuropejskich/symulacja";
import { rankingDlaSezonu, wspKraju5, KRAJE, wspSezonowyKraju } from "../engine/generatorPucharowEuropejskich/wspolczynniki";
import { PREMIE, fmtEur, zl } from "../engine/generatorPucharowEuropejskich/premie";
import { datyEtapu, finalSezonu } from "../engine/generatorPucharowEuropejskich/terminy";
import { opisPrzepisow } from "../engine/generatorPucharowEuropejskich/regulamin";
import { historia, dzienUefa } from "../engine/generatorPucharowEuropejskich/gra";
import { EmblematRozgrywek } from "./HerbEuro";
import { HerbUczestnika, KlubEuroWiersz } from "./KlubEuroWiersz"; // oryginalne herby i podgląd prawdziwych klubów
import { dataGry } from "../engine/extranet";
import { dataOkresu } from "../engine/okres";
import { K, st } from "./styl";
import { M } from "./motyw";
import { NaglowekArkusza } from "./ds/naglowki";
import { ChipIkony } from "./ds/ekranyGry";
import { leniwy } from "./leniwe/leniwy";
import type { LosowanieUefa3DProps, OdslonaLosowania } from "./three/LosowanieUefa3D";
import { KartaMeczuEuro, type CelKartyEuro } from "./mecz/KartaMeczuEuro";

/** Dotknięcie meczu / pary → karta meczu (relacja albo zapowiedź) — ui/mecz/KartaMeczuEuro.tsx. */
const OtworzMecz = createContext<(c: CelKartyEuro) => void>(() => {});

const Losowanie3D = leniwy<LosowanieUefa3DProps>(() => import("./three/LosowanieUefa3D").then((m) => m.LosowanieUefa3D), { zastepczy: () => <Text style={st.maly}>Wczytywanie studia losowania…</Text> });

type Zakl = "droga" | "elim" | "liga" | "drabinka" | "strzelcy" | "losowania" | "premie" | "ranking" | "historia";
const ZAKL: [Zakl, string][] = [["droga", "Nasza droga"], ["elim", "Eliminacje"], ["liga", "Faza ligowa"], ["drabinka", "Drabinka"], ["strzelcy", "Strzelcy"], ["losowania", "Losowania"], ["premie", "Premie"], ["ranking", "Ranking UEFA"], ["historia", "Historia"]];
/** ikony wektorowe zakładek (ds ChipIkony) */
const IK_ZAKL: Record<Zakl, string> = { droga: "mapa", elim: "cel", liga: "slupki", drabinka: "puchar", strzelcy: "pilka", losowania: "kostka", premie: "monety", ranking: "wykres", historia: "ksiazka" };
const dt = (t?: string) => (t ? `${t.slice(8)}.${t.slice(5, 7)}.${t.slice(0, 4)}` : "—");
const ETAPY_EL: Etap[] = ["Q1", "Q2M", "Q2L", "Q3M", "Q3L", "POM", "POL"];

function Naglowek({ t }: { t: string }) { return <Text style={[st.naglowek, { marginTop: 12 }]}>{t}</Text>; }

export function EuropejskiePuchary({ s, widoczny, onClose }: { s: StanGry; widoczny: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<Zakl>("droga");
  const [r, setR] = useState<Rozg>("LM");
  const [, setTik] = useState(0);
  const [karta, setKarta] = useState<CelKartyEuro | null>(null);
  // pierwsze otwarcie bez sezonu (np. zapis sprzed generatora) — utwórz/nadrób do dziś
  useEffect(() => { if (widoczny && !s.uefa) { try { dzienUefa(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch { /* */ } setTik((x) => x + 1); } }, [widoczny]);
  const sz = s.uefa;
  useEffect(() => { if (sz?.mojKlub) { const st0 = sz.uczestnicy[sz.mojKlub]; const lp = ROZG.find((x) => sz.rozg[x].wejscia.LP?.includes(sz.mojKlub!)); setR(lp ?? st0?.start?.r ?? "LM"); } }, [sz?.rok]);
  if (!widoczny) return null;
  return (
    <Modal visible={widoczny} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <OtworzMecz.Provider value={setKarta}>
        <View style={[st.arkusz, { maxHeight: "94%" }]}>
          <ScrollView contentContainerStyle={{ padding: 12 }} stickyHeaderIndices={[1]}>
            <View style={{ paddingHorizontal: 6, paddingTop: 6 }}>
              {/* nagłówek arkusza (ds/naglowki) z emblematami trzech rozgrywek; ✕ 44 px */}
              <NaglowekArkusza nadtytul={sz ? `Sezon ${sz.rok}/${String(sz.rok + 1).slice(2)}` : "UEFA"} tytul="Europejskie puchary" onZamknij={onClose}
                podtytul="Liga Mistrzów · Liga Europy · Liga Konferencji — eliminacje, faza ligowa 36 drużyn, drabinka, premie UEFA i ranking federacji."
                prawy={<View style={[st.wiersz, { gap: 4 }]}><EmblematRozgrywek rozgrywki="LM" rozmiar={30} /><EmblematRozgrywek rozgrywki="LE" rozmiar={26} /><EmblematRozgrywek rozgrywki="LK" rozmiar={24} /></View>} />
            </View>
            <View style={{ backgroundColor: K.tlo, paddingVertical: 6 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={[st.wiersz, { gap: 6 }]}>
                  {ZAKL.map(([k, t]) => <ChipIkony key={k} tekst={t} ikona={IK_ZAKL[k]} aktywny={tab === k} onPress={() => setTab(k)} styl={{ marginRight: 0, marginBottom: 0 }} />)}
                </View>
              </ScrollView>
              {["elim", "liga", "drabinka", "strzelcy", "losowania"].includes(tab) && (
                <View style={[st.wiersz, { gap: 6, marginTop: 6 }]}>
                  {ROZG.map((x) => (
                    <Pressable key={x} onPress={() => setR(x)} style={[st.przyciskMaly, { flexDirection: "row", gap: 6, alignItems: "center", borderColor: r === x ? M.akcent : K.linia }]}>
                      <EmblematRozgrywek rozgrywki={x} rozmiar={18} /><Text style={[st.przyciskMalyTekst, { color: r === x ? M.akcent : K.szary }]}>{NAZWA_R[x]}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
            {!sz ? <Text style={[st.maly, { marginTop: 12 }]}>Sezon pucharów europejskich ruszy z pierwszym dniem kalendarza (losowanie I rundy eliminacji w czerwcu).</Text> :
              tab === "droga" ? <Droga s={s} sz={sz} /> : tab === "elim" ? <Eliminacje sz={sz} r={r} moj={sz.mojKlub} /> : tab === "liga" ? <FazaLigowa sz={sz} r={r} moj={sz.mojKlub} /> :
              tab === "drabinka" ? <Drabinka sz={sz} r={r} moj={sz.mojKlub} /> : tab === "strzelcy" ? <Strzelcy sz={sz} r={r} /> : tab === "losowania" ? <Losowania sz={sz} r={r} moj={sz.mojKlub} /> : tab === "premie" ? <Premie sz={sz} /> :
              tab === "ranking" ? <Ranking s={s} sz={sz} /> : <Historia s={s} />}
          </ScrollView>
          <KartaMeczuEuro s={s} cel={karta} onClose={() => setKarta(null)} />
        </View>
        </OtworzMecz.Provider>
      </View>
    </Modal>
  );
}

function Droga({ s, sz }: { s: StanGry; sz: SezonUefa }) {
  const k = sz.mojKlub; const otworz = useContext(OtworzMecz);
  const polskie = Object.values(sz.uczestnicy).filter((u) => u.kraj === "POL");
  const mecze = k ? Object.values(sz.mecze).filter((m) => m.d === k || m.g === k).sort((a, b) => a.data.localeCompare(b.data)) : [];
  return (
    <View>
      <Naglowek t={`🇵🇱 Polskie kluby ${sz.rok}/${String(sz.rok + 1).slice(2)} (Polska ${sz.ranking.indexOf("POL") + 1}. w rankingu)`} />
      {polskie.map((u) => (
        <View key={u.k} style={{ paddingVertical: 3 }}>
          <Text style={[st.tekst, { fontWeight: u.k === k ? "900" : "700", color: u.k === k ? M.akcent : K.tekst }]}>{u.nazwa} <Text style={st.maly}>· {u.opis} · start: {NAZWA_R[u.start!.r]}, {nazwaEtapu(u.start!.r, u.start!.e)} · wsp. {dec(u.wsp, 3)}</Text></Text>
          <Text style={st.maly}>→ {doszedl(sz, u.k).opis}{sz.odpadl[u.k] ? " (koniec)" : ""} · punkty sezonu: {(sz.pktKlub[u.k] ?? 0).toFixed(2).replace(".", ",")} · premie: {fmtEur((sz.premie[u.k] ?? []).reduce((a, p) => a + p.eur, 0))}</Text>
        </View>
      ))}
      {k ? (
        <>
          <Naglowek t="⭐ Terminarz i wyniki" />
          {mecze.map((m) => (
            <Pressable key={m.id} onPress={() => otworz({ mecz: m.id })} style={({ pressed }) => ({ paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: K.linia, opacity: pressed ? 0.6 : 1 })}>
              <Text style={st.maly}>{dt(m.data)} {m.godz} · {NAZWA_R[m.r]} — {m.e === "LP" ? `faza ligowa, ${m.md}. kolejka` : nazwaEtapu(m.r, m.e)}{m.n === 1 ? " (1. mecz)" : m.n === 2 ? " (rewanż)" : ""}</Text>
              <Text style={[st.tekst, { fontSize: 13 }]}>{sz.uczestnicy[m.d]?.nazwa} — {sz.uczestnicy[m.g]?.nazwa} <Text style={{ fontWeight: "900" }}>{tekstWyniku(m)}</Text></Text>
              {m.strz?.length ? <Text style={[st.maly, { fontSize: 11 }]}>⚽ {m.strz.map(([min, st0, n]) => `${n}${n === "samobójczy" ? "" : ` (${st0 ? sz.uczestnicy[m.g]?.nazwa : sz.uczestnicy[m.d]?.nazwa})`} ${min > 90 && !m.dg ? "90+" + (min - 90) : min}'`).join(", ")}</Text> : null}
              {(m.obiekt || m.sedzia || m.widzowie) ? <Text style={[st.maly, { color: K.szary, fontSize: 11 }]}>{[m.obiekt ? `🏟 ${m.obiekt}` : "", m.widzowie ? `👥 ${m.widzowie.toLocaleString("pl-PL")}` : "", m.sedzia ? `🧑‍⚖️ ${m.sedzia}` : "", m.pirotechnika ? `🔥 kara ${fmtEur(m.pirotechnika)}` : ""].filter(Boolean).join(" · ")}</Text> : null}
              <Text style={[st.maly, { color: M.akcent, fontSize: 11, textAlign: "right" }]}>{m.gd != null ? "relacja ›" : "zapowiedź ›"}</Text>
            </Pressable>
          ))}
          {sz.kadraGracza && (
            <>
              <Naglowek t="📝 Zgłoszenie UEFA (lista A / B)" />
              <Text style={st.maly}>Lista A: {sz.kadraGracza.A.length}/25 (szkoleni w klubie {sz.kadraGracza.klubowo}, w federacji {sz.kadraGracza.federacyjnie}; min. 8 szkolonych lokalnie, w tym maks. 4 w federacji) · Lista B: {sz.kadraGracza.B.length} (ur. od 1.01.{sz.rok - 21}) · termin {dt(sz.kadraGracza.data)}</Text>
              <Text style={st.maly}>{sz.kadraGracza.A.map((id) => s.zawodnicy[id]?.nazwisko).filter(Boolean).join(", ")}</Text>
              {sz.kadraGracza.uwagi.map((u, i) => <Text key={i} style={[st.maly, { color: K.czerwony }]}>{u}</Text>)}
            </>
          )}
          <Naglowek t="📜 Przepisy meczowe UEFA" />
          {opisPrzepisow("LM", "LP", false).map((t, i) => <Text key={i} style={st.maly}>• {t}</Text>)}
        </>
      ) : <Text style={[st.maly, { marginTop: 8 }]}>Twój klub nie gra w tym sezonie w Europie. Kwalifikacja: miejsce w Ekstraklasie albo STS Puchar Polski (zakładka Ranking — tabela lista dostępu).</Text>}
      <Naglowek t="🗞 Kronika" />
      {sz.dziennik.filter((w) => w.pl || /^(🏆|🏁)/.test(w.tekst)).slice(-25).reverse().map((w, i) => <Text key={i} style={st.maly}>{dt(w.data)} · {w.tekst}</Text>)}
    </View>
  );
}

function Para({ sz, p, moj }: { sz: SezonUefa; p: import("../engine/generatorPucharowEuropejskich/typy").ParaU; moj?: string }) {
  const nasza = p.a === moj || p.b === moj; const pl = p.a.startsWith("pl:") || p.b.startsWith("pl:");
  const n = (k: string) => sz.uczestnicy[k]?.nazwa ?? k; const otworz = useContext(OtworzMecz);
  return (
    <Pressable onPress={() => otworz({ para: p })} style={({ pressed }) => [st.wiersz, { alignItems: "center", gap: 4, paddingVertical: 2, minHeight: 30, opacity: pressed ? 0.6 : 1 }]}>
      <HerbUczestnika nazwa={n(p.a)} kraj={sz.uczestnicy[p.a]?.kraj} />
      <HerbUczestnika nazwa={n(p.b)} kraj={sz.uczestnicy[p.b]?.kraj} />
      <Text style={[st.maly, { flex: 1, color: nasza ? M.akcent : pl ? K.tekst : K.szary, fontWeight: nasza || pl ? "800" : "400" }]}>
        <Text style={{ fontWeight: p.zw === p.a ? "900" : undefined }}>{n(p.a)}</Text> — <Text style={{ fontWeight: p.zw === p.b ? "900" : undefined }}>{n(p.b)}</Text> {p.zw ? wynikPary(sz, p) : `· ${dt(sz.mecze[p.mecze[0]]?.data)}`}
      </Text>
      <Text style={[st.maly, { color: M.akcent, fontSize: 11 }]}>›</Text>
    </Pressable>
  );
}
function Eliminacje({ sz, r, moj }: { sz: SezonUefa; r: Rozg; moj?: string }) {
  const st0 = sz.rozg[r];
  return (
    <View>
      {ETAPY_EL.filter((e) => (st0.liczby[e] ?? 0) > 0).map((e) => (
        <View key={e}>
          <Naglowek t={`${nazwaEtapu(r, e)} · ${st0.liczby[e]} drużyn · ${dt(datyEtapu(r, e, sz.rok)?.[0])} / ${dt(datyEtapu(r, e, sz.rok)?.[1])}`} />
          {st0.pary[e]?.length ? st0.pary[e]!.map((p) => <Para key={p.id} sz={sz} p={p} moj={moj} />) : <Text style={st.maly}>Losowanie, gdy znani będą wszyscy uczestnicy ({(st0.wejscia[e] ?? []).length}/{st0.liczby[e]}).</Text>}
        </View>
      ))}
      {sz.przesuniecia.length > 0 && <><Naglowek t="↕ Przesunięcia listy dostępu" />{sz.przesuniecia.map((t, i) => <Text key={i} style={st.maly}>• {t}</Text>)}</>}
    </View>
  );
}
function FazaLigowa({ sz, r, moj }: { sz: SezonUefa; r: Rozg; moj?: string }) {
  const st0 = sz.rozg[r];
  const t = useMemo(() => (st0.lpMecze?.length ? st0.tabela ?? tabelaLP(sz, r) : []), [sz, r, sz.przetworzono]);
  if (!t.length) return <Text style={[st.maly, { marginTop: 10 }]}>Faza ligowa {NAZWA_R[r] === "Liga Konferencji" ? "(6 meczów)" : "(8 meczów)"} — losowanie po rundzie play-off ({(st0.wejscia.LP ?? []).length}/36 drużyn znanych).</Text>;
  return (
    <View>
      <Naglowek t={`${NAZWA_R[r]} — faza ligowa (36 drużyn)`} />
      <Text style={st.maly}>1–8 → 1/8 finału · 9–24 → play-off fazy pucharowej · 25–36 odpadają. Kryteria: pkt, różnica bramek, bramki, bramki na wyjeździe, zwycięstwa, zwycięstwa na wyjeździe, punkty/bilans/bramki rywali, współczynnik.</Text>
      {t.map((w, i) => {
        const nasza = w.k === moj; const strefa = i < 8 ? K.zielony : i < 24 ? M.akcent : K.czerwony;
        return (
          <KlubEuroWiersz key={w.k} nazwa={sz.uczestnicy[w.k]?.nazwa ?? w.k} kraj={sz.uczestnicy[w.k]?.kraj} polski={w.k.startsWith("pl:")} styl={{ paddingVertical: 2, borderLeftWidth: 3, borderLeftColor: strefa, paddingLeft: 6, backgroundColor: nasza ? "rgba(255,206,71,0.12)" : undefined }}>
            <Text style={[st.maly, { width: 22 }]}>{i + 1}.</Text>
            <Text style={[st.maly, { flex: 1, color: w.k.startsWith("pl:") ? K.tekst : K.szary, fontWeight: w.k.startsWith("pl:") ? "900" : "400" }]} numberOfLines={1}>{sz.uczestnicy[w.k]?.nazwa} <Text style={{ fontSize: 10 }}>({sz.uczestnicy[w.k]?.kraj})</Text></Text>
            <Text style={[st.maly, { width: 70, textAlign: "right" }]}>{w.m} {w.z}-{w.r}-{w.p}</Text>
            <Text style={[st.maly, { width: 48, textAlign: "right" }]}>{w.bz}:{w.bs}</Text>
            <Text style={[st.maly, { width: 30, textAlign: "right", fontWeight: "900" }]}>{w.pkt}</Text>
          </KlubEuroWiersz>
        );
      })}
      {moj && st0.wejscia.LP?.includes(moj) ? <Text style={[st.maly, { marginTop: 6 }]}>Nasi rywale: {rywaleLP(sz, r, moj).map((x) => sz.uczestnicy[x]?.nazwa).join(", ")}</Text> : null}
    </View>
  );
}
function Drabinka({ sz, r, moj }: { sz: SezonUefa; r: Rozg; moj?: string }) {
  const st0 = sz.rozg[r]; const f = finalSezonu(r, sz.rok, sz.finaly);
  return (
    <View>
      {(["KPO", "R16", "QF", "SF", "F"] as Etap[]).map((e) => (
        <View key={e}>
          <Naglowek t={`${nazwaEtapu(r, e)} · ${dt(datyEtapu(r, e, sz.rok)?.[0])}${e !== "F" ? ` / ${dt(datyEtapu(r, e, sz.rok)?.[1])}` : ` · ${f.stadion}, ${f.miasto}`}`} />
          {st0.pary[e]?.length ? st0.pary[e]!.map((p) => <Para key={p.id} sz={sz} p={p} moj={moj} />) : <Text style={st.maly}>—</Text>}
        </View>
      ))}
      {st0.mistrz && <Text style={[st.tytul, { color: M.akcent, marginTop: 10 }]}>🏆 {sz.uczestnicy[st0.mistrz]?.nazwa}</Text>}
    </View>
  );
}
function Strzelcy({ sz, r }: { sz: SezonUefa; r: Rozg }) {
  const top = krolowieStrzelcow(sz, r, 25);
  return (
    <View>
      <Naglowek t={`⚽ Klasyfikacja strzelców — ${NAZWA_R[r]} (od fazy ligowej)`} />
      {!top.length && <Text style={st.maly}>Pierwsze gole fazy ligowej we wrześniu.</Text>}
      {top.map((x, i) => (
        <View key={`${x.k}|${x.nazwa}`} style={[st.wiersz, { paddingVertical: 2, backgroundColor: x.k.startsWith("pl:") ? "rgba(255,206,71,0.12)" : undefined }]}>
          <Text style={[st.maly, { width: 24 }]}>{i + 1}.</Text>
          <Text style={[st.maly, { flex: 1, fontWeight: x.k.startsWith("pl:") ? "900" : "600" }]} numberOfLines={1}>{x.nazwa} <Text style={{ color: K.szary }}>· {x.klub}</Text></Text>
          <Text style={[st.maly, { width: 30, textAlign: "right", fontWeight: "900" }]}>{x.gole}</Text>
        </View>
      ))}
    </View>
  );
}
/** Kolejne odsłony losowania do sceny 3D: faza ligowa — nasza kula i rywale z koszyków (dobiera ich program UEFA), pary — polskie najpierw. */
function odslony(sz: SezonUefa, r: Rozg, e: Etap, moj?: string): { lista: OdslonaLosowania[]; koszyki: number } {
  const st0 = sz.rozg[r]; const n = (k: string) => sz.uczestnicy[k]?.nazwa ?? k; const pl = (k: string) => k.startsWith("pl:");
  if (e === "LP" && st0.koszyki?.length) {
    const kosz = (k: string) => (st0.koszyki!.findIndex((x) => x.includes(k)) + 1) || 1;
    const nasi = moj && st0.wejscia.LP?.includes(moj) ? moj : st0.koszyki.flat().find(pl);
    const lista: OdslonaLosowania[] = st0.koszyki[0].filter((k) => k !== nasi).slice(0, 3).map((k) => ({ koszyk: 1, tekst: `${n(k)} (${sz.uczestnicy[k]?.kraj ?? ""})`, pl: pl(k) }));
    if (nasi) {
      lista.push({ koszyk: kosz(nasi), tekst: `${n(nasi)} — kula wylosowana, program dobiera rywali`, nasz: nasi === moj, pl: true });
      for (const k of rywaleLP(sz, r, nasi).sort((a, b) => kosz(a) - kosz(b))) lista.push({ koszyk: kosz(k), tekst: `${n(nasi)} ⟷ ${n(k)} (${sz.uczestnicy[k]?.kraj ?? ""})`, nasz: nasi === moj, pl: true });
    }
    return { lista, koszyki: st0.koszyki.length };
  }
  const pary = [...(st0.pary[e] ?? [])].sort((a, b) => Number(pl(b.a) || pl(b.b)) - Number(pl(a.a) || pl(a.b))).slice(0, 12);
  return { lista: pary.map((p) => ({ koszyk: 1, tekst: `${n(p.a)} — ${n(p.b)}`, nasz: !!moj && (p.a === moj || p.b === moj), pl: pl(p.a) || pl(p.b) })), koszyki: 1 };
}
function Losowania({ sz, r, moj }: { sz: SezonUefa; r: Rozg; moj?: string }) {
  const st0 = sz.rozg[r];
  const [scena, setScena] = useState<Etap | null>(null);
  const o = scena ? odslony(sz, r, scena, moj) : null;
  return (
    <View>
      <Naglowek t="🎱 Losowania sezonu (data w grze)" />
      {Object.entries(st0.losowano).map(([e, d]) => (
        <View key={e} style={[st.wiersz, { alignItems: "center" }]}>
          <Text style={[st.maly, { flex: 1 }]}>• {nazwaEtapu(r, e as Etap)} — {dt(d)}{e === "LP" ? " · Monako" : " · Nyon"}</Text>
          {(e === "LP" ? !!st0.koszyki?.length : !!st0.pary[e as Etap]?.length) && <Pressable onPress={() => setScena(e as Etap)} style={[st.przyciskMaly, { marginBottom: 2, paddingVertical: 4 }]}><TekstZIkona tekst={`🎥 3D`} styl={st.przyciskMalyTekst} /></Pressable>}
        </View>
      ))}
      {scena && o && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setScena(null)}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: 12 }}>
            <Losowanie3D rozg={r} miejsce={scena === "LP" ? "Monako" : "Nyon"} tytul={`${NAZWA_R[r]} — losowanie: ${nazwaEtapu(r, scena).toLowerCase()}`} odslony={o.lista} koszyki={o.koszyki} rok={sz.rok} />
            <Pressable onPress={() => setScena(null)} style={[st.przycisk, { marginTop: 10 }]}><Text style={st.przyciskTekst}>Zamknij</Text></Pressable>
          </View>
        </Modal>
      )}
      {st0.koszyki && (<>
        <Naglowek t={`Koszyki fazy ligowej (${st0.koszyki.length} × ${st0.koszyki[0]?.length})`} />
        {st0.koszyki.map((k, i) => <Text key={i} style={st.maly}><Text style={{ fontWeight: "900" }}>Koszyk {i + 1}:</Text> {k.map((x) => sz.uczestnicy[x]?.nazwa).join(", ")}</Text>)}
        <Text style={[st.maly, { marginTop: 4, color: K.szary }]}>{r === "LK" ? "Po jednym rywalu z każdego koszyka (3 mecze u siebie, 3 na wyjeździe)." : "Po dwóch rywali z każdego koszyka (jeden u siebie, jeden na wyjeździe)."} Bez rywali z własnej federacji, maks. 2 z jednej federacji.</Text>
      </>)}
    </View>
  );
}
function Premie({ sz }: { sz: SezonUefa }) {
  const pl = Object.entries(sz.premie).filter(([k]) => k.startsWith("pl:"));
  return (
    <View>
      <Naglowek t="💶 Premie UEFA polskich klubów" />
      {pl.length ? pl.map(([k, l]) => { const sum = l.reduce((a, p) => a + p.eur, 0); return (
        <View key={k} style={{ marginTop: 4 }}>
          <Text style={[st.tekst, { fontWeight: "800", color: k === sz.mojKlub ? M.akcent : K.tekst }]}>{sz.uczestnicy[k]?.nazwa}: {fmtEur(sum)} ≈ {zl(sum).toLocaleString("pl-PL")} zł{k === sz.mojKlub ? " (wpłacone do kasy)" : ""}</Text>
          {l.slice(-8).map((p, i) => <Text key={i} style={st.maly}>{dt(p.data)} · {p.za} — {fmtEur(p.eur)}</Text>)}
        </View>); }) : <Text style={st.maly}>Brak premii (jeszcze).</Text>}
      <Naglowek t="Stawki 2026/27 (LM / LE / LK)" />
      {([["Udział w fazie ligowej", PREMIE.start], ["Zwycięstwo / remis w fazie ligowej", null], ["Play-off fazy pucharowej", PREMIE.KPO], ["1/8 finału", PREMIE.R16], ["Ćwierćfinał", PREMIE.QF], ["Półfinał", PREMIE.SF], ["Finał", PREMIE.F], ["Zwycięzca (dodatkowo)", PREMIE.zwyciezca]] as [string, Record<Rozg, number> | null][]).map(([n, v]) => (
        <Text key={n} style={st.maly}>• {n}: {v ? ROZG.map((x) => fmtEur(v[x])).join(" / ") : ROZG.map((x) => `${fmtEur(PREMIE.wygrana[x])}–${fmtEur(PREMIE.remis[x])}`).join(" / ")}</Text>
      ))}
      <Text style={st.maly}>• Miejsce w fazie ligowej: udział × (37 − miejsce): {ROZG.map((x) => fmtEur(PREMIE.udzialMiejsca[x])).join(" / ")}; top 8: +{ROZG.map((x) => fmtEur(PREMIE.top8[x])).join(" / ")}; 9–16: +{ROZG.map((x) => fmtEur(PREMIE.m9_16[x])).join(" / ")}</Text>
      <Text style={st.maly}>• Eliminacje LM/LE: {fmtEur(PREMIE.rundaElim)} za rundę; przegrany play-off LM: {fmtEur(PREMIE.przegranyPOLM)}; odpadnięcie w el. LK (I/II/III/PO): {Object.values(PREMIE.odpadLK).map(fmtEur).join(" / ")}; mistrz kraju bez fazy ligowej: {fmtEur(PREMIE.mistrzBezFazy)}. Kurs: 4,25 zł/€.</Text>
    </View>
  );
}
function Ranking({ s, sz }: { s: StanGry; sz: SezonUefa }) {
  const h = historia(s);
  const nast = rankingDlaSezonu(h, sz.rok + 1);
  // prognoza: bieżący sezon gry wliczony do rankingu (decyduje o liście dostępu za 2 sezony)
  const tmp = { ...h, kraje: Object.fromEntries(Object.entries(KRAJE).map(([kod]) => [kod, { ...(h.kraje[kod] ?? {}), [sz.rok]: wspSezonuKraju(sz, kod) }])) };
  const prog = rankingDlaSezonu(tmp, sz.rok + 2);
  const pl = (x: { kolejnosc: string[] }) => x.kolejnosc.indexOf("POL") + 1;
  return (
    <View>
      <Naglowek t={`Ranking federacji — lista dostępu ${sz.rok}/${String(sz.rok + 1).slice(2)}: Polska ${sz.ranking.indexOf("POL") + 1}.`} />
      <Text style={st.maly}>O miejscach w pucharach decyduje ranking federacji sprzed dwóch sezonów (5 ostatnich sezonów, liczone także wyniki w grze).</Text>
      {tabelaDostepu(sz.ranking.indexOf("POL") + 1).map((x, i) => <Text key={i} style={st.maly}>• {x.kto} → {x.opis}</Text>)}
      <Text style={[st.maly, { marginTop: 4 }]}>Przydział po przesunięciach: {sz.przydzialPL.map((p) => `${p.nazwa} (${p.opis}) — ${NAZWA_R[p.r]}, ${nazwaEtapu(p.r, p.e)}`).join("; ")}</Text>
      <Naglowek t={`Następny sezon ${sz.rok + 1}/${String(sz.rok + 2).slice(2)}: Polska ${pl(nast)}. · prognoza ${sz.rok + 2}/${String(sz.rok + 3).slice(2)}: ${pl(prog)}.`} />
      {tabelaDostepu(pl(nast)).map((x, i) => <Text key={i} style={st.maly}>• {x.kto} → {x.opis}</Text>)}
      <Naglowek t="Współczynniki federacji (5 sezonów)" />
      {prog.kolejnosc.slice(0, 30).map((kod, i) => (
        <View key={kod} style={[st.wiersz, { paddingVertical: 1, backgroundColor: kod === "POL" ? "rgba(255,206,71,0.14)" : undefined }]}>
          <Text style={[st.maly, { width: 24 }]}>{i + 1}.</Text>
          <Text style={[st.maly, { flex: 1, fontWeight: kod === "POL" ? "900" : "400" }]}>{KRAJE[kod]?.nazwa}</Text>
          {[sz.rok - 4, sz.rok - 3, sz.rok - 2, sz.rok - 1].map((y) => <Text key={y} style={[st.maly, { width: 44, textAlign: "right", color: K.szary }]}>{wspSezonowyKraju(h, kod, y).toFixed(2).replace(".", ",")}</Text>)}
          <Text style={[st.maly, { width: 44, textAlign: "right" }]}>{wspSezonuKraju(sz, kod).toFixed(2).replace(".", ",")}</Text>
          <Text style={[st.maly, { width: 56, textAlign: "right", fontWeight: "900" }]}>{wspKraju5(tmp, kod, sz.rok).toFixed(2).replace(".", ",")}</Text>
        </View>
      ))}
      <Text style={[st.maly, { color: K.szary, marginTop: 4 }]}>Kolumny: sezony {sz.rok - 4}/{String(sz.rok - 3).slice(2)} … {sz.rok}/{String(sz.rok + 1).slice(2)} (bieżący — na żywo), suma 5 lat.</Text>
    </View>
  );
}
function Historia({ s }: { s: StanGry }) {
  const h = historia(s);
  const lata = Object.keys(h.polska).map(Number).sort((a, b) => b - a);
  return (
    <View>
      {lata.length === 0 && <Text style={[st.maly, { marginTop: 10 }]}>Archiwum zapełni się po pierwszym sezonie.</Text>}
      {lata.map((y) => (
        <View key={y} style={{ marginTop: 8 }}>
          <Text style={[st.tekst, { fontWeight: "900" }]}>{y}/{String(y + 1).slice(2)} · Polska {h.polska[y].miejsce}. w rankingu · współczynnik sezonu {dec(h.polska[y].wsp, 3)}</Text>
          {Object.entries(h.finaly?.[y] ?? {}).map(([r, f]) => <Text key={r} style={st.maly}>🏆 {NAZWA_R[r as Rozg]}: {f!.zw} (finał z {f!.fin}, {f!.wynik} — {f!.miejsce})</Text>)}
          {h.polska[y].druzyny.map((d, i) => <Text key={i} style={st.maly}>🇵🇱 {d.nazwa}: start {NAZWA_R[d.r]}, {nazwaEtapu(d.r, d.e)} → {d.doszedl}</Text>)}
        </View>
      ))}
    </View>
  );
}
