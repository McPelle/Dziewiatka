// Puchary kraju (generatorPucharow): drabinki wszystkich rozgrywek pucharowych sezonu — podokręgi → 16 × PP ZPN →
// STS Puchar Polski → Superpuchar (+ Superpuchar Dolnego Śląska), terminy, wyniki, droga klubu gracza, regulaminy (bez przypisów i adresów źródeł),
// nagrody i archiwum zdobywców. Ładowany WYŁĄCZNIE leniwie (import() z PucharEkran) — razem z silnikiem kraju i encyklopedią.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { odm } from "../engine/losuj";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { sezonPucharow } from "../engine/generatorPucharow/kraj";
import { iso, tekstWyniku } from "../engine/generatorPucharow/model";
import { finalyPP, historiaSuperpucharu, zdobywcyZpn, liczbaTrofeowPP, type WpisArchiwum } from "../engine/generatorPucharow/archiwum";
import type { Druzyna, GolPP, MeczPuch, Rozgrywki, RundaPuch, SezonPucharow } from "../engine/generatorPucharow/typy";
import { zawodnikZKadry } from "../engine/generatorPucharow/silnik";
import { losowanieNaZywo } from "../engine/puchar";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { zpnSciezki } from "../engine/zpn";
import { dataGry } from "../engine/extranet";
import { krolowieStrzelcow, strzelcyMeczu, tekstGola } from "../engine/generatorPucharow/kadry";
import { bezPrzypisow, kopciuszek, pucharowyKopciuszek, NAZWA_KLASY, niespodzianki, paryLosowania, pogromcy, premieRund, rekordyFrekwencji } from "../engine/generatorPucharow/smaczki";
import { LogoLigi } from "./LogoLigi";
import { zl } from "./format";
import { K, st } from "./styl";
import { M } from "./motyw";
import { NaglowekArkusza } from "./ds/naglowki";
import { ChipIkony } from "./ds/ekranyGry";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { KartaMeczu, type MeczKarty, type WpisPrzebiegu } from "./mecz/KartaMeczu";

type Zakladka = "droga" | "sts" | "zpn" | "super" | "terminy" | "archiwum";
const ZAKLADKI: [Zakladka, string][] = [["droga", "Nasza droga"], ["sts", "STS Puchar Polski"], ["zpn", "PP ZPN (16)"], ["super", "Superpuchary"], ["terminy", "Terminarz"], ["archiwum", "Archiwum"]];
/** ikony wektorowe zakładek (ds ChipIkony) */
const IK_ZAKL: Record<Zakladka, string> = { droga: "mapa", sts: "puchar", zpn: "tarcza", super: "medal", terminy: "kalendarz", archiwum: "ksiazki" };
const dataPl = (t: string) => (t ? t.split("-").reverse().join(".") : "termin wg kolejki");
/** Podgląd zawodnika z kadry pucharowej: utrwala drużynę w świecie gry (skauting, obserwacja, transfer) i otwiera profil. */
const PokazZawodnika = createContext<(d: Druzyna, g: { dna?: number; id?: string; kto: string }) => void>(() => {});

/** Mecz pucharu → karta meczu (wspólna z ligą: ui/mecz/KartaMeczu.tsx). Mecz Twojego klubu — pełna relacja, jeśli to ostatni. */
function kartaPucharuKraju(s: StanGry, m: MeczPuch, runda?: string): MeczKarty {
  const dom = m.dom.id && s.kluby[m.dom.id] ? m.dom.id : `?${m.dom.klucz}`, gosc = m.gosc.id && s.kluby[m.gosc.id] ? m.gosc.id : `?${m.gosc.klucz}`;
  const om = s.puchar?.ostatniMecz; const pelny = m.zKariery && om && om.dom === dom && om.gosc === gosc ? om : null;
  const przebieg: WpisPrzebiegu[] = strzelcyMeczu(s, m).map((g) => ({ min: g.min, lewo: g.strona === "dom", gol: true, id: g.id, t: g.samoboj ? `⚽ gol samobójczy (${g.kto})` : `⚽ ${g.kto}${g.karny ? " (k.)" : ""}` }));
  if (m.karne) przebieg.push({ lewo: true, t: `rzuty karne ${m.karne[0]}:${m.karne[1]}` });
  return { dom, gosc, nazwy: [m.dom.nazwa, m.gosc.nazwa], wynik: pelny, wynikTekst: m.wynikTekst && !m.wynikTekst.includes(m.dom.nazwa) ? m.wynikTekst : tekstWyniku(m),
    rozgrywki: runda, data: dataPl(m.data), przebieg,
    opis: [`${m.dom.klasa} – ${m.gosc.klasa}`, m.godz ? `godz. ${m.godz}${m.swiatla ? " (przy sztucznym świetle)" : ""}` : "", m.obiekt ? m.obiekt : "", m.widzowie > 0 ? `${m.widzowie.toLocaleString("pl-PL")} widzów${m.komplet ? " (komplet)" : ""}` : "", m.transmisja ? `transmisja: ${m.transmisja}` : ""].filter(Boolean).join(" · ") };
}

function Mecz({ m, moj, s, runda }: { m: MeczPuch; moj: string; s: StanGry; runda?: string }) {
  const [otw, setOtw] = useState(false);
  const [karta, setKarta] = useState<MeczKarty | null>(null);
  const nasz = m.dom.nazwa === moj || m.gosc.nazwa === moj;
  const w = m.wynikTekst ? m.wynikTekst : tekstWyniku(m);
  const zwD = m.zwyciezca === m.dom.klucz;
  if (m.wynikTekst && m.wynikTekst.includes(m.dom.nazwa)) return <Text style={[st.maly, { color: nasz ? M.akcent : K.tekst, paddingVertical: 2 }]}>{m.wynikTekst}</Text>;
  const gole = otw ? strzelcyMeczu(s, m) : []; const pokaz = useContext(PokazZawodnika);
  return (
    <Pressable style={{ paddingVertical: 2 }} onPress={() => setOtw(!otw)} accessibilityRole="button">
      <Text numberOfLines={2} style={[st.maly, { color: nasz ? M.akcent : K.tekst, fontWeight: nasz ? "700" : "400" }]}>
        <Text style={{ fontWeight: zwD ? "800" : "400" }}>{m.dom.nazwa}</Text>
        <Text style={{ color: K.szary }}> ({m.dom.klasa}) </Text>
        {` ${w} `}
        <Text style={{ fontWeight: !zwD ? "800" : "400" }}>{m.gosc.nazwa}</Text>
        <Text style={{ color: K.szary }}> ({m.gosc.klasa})</Text>
      </Text>
      {(m.widzowie > 0 || m.transmisja || m.obiekt) && (
        <Text style={[st.maly, { color: K.szary, fontSize: 11 }]}>{[m.godz ? `🕒 ${m.godz}${m.swiatla ? " 💡" : ""}` : "", m.widzowie > 0 ? `👥 ${m.widzowie.toLocaleString("pl-PL")}${m.komplet ? " (komplet)" : ""}` : "", m.transmisja ? `📺 ${m.transmisja}` : "", m.obiekt ? `🏟 ${m.obiekt}` : "", m.neutralny ? "teren neutralny" : ""].filter(Boolean).join(" · ")}</Text>
      )}
      {otw && (gole.length ? <Text style={[st.maly, { fontSize: 11 }]}>⚽ {gole.map((g, i) => <Text key={i}>{i ? " · " : ""}<Text style={{ color: g.samoboj ? K.szary : K.niebieski }} onPress={g.samoboj ? undefined : () => pokaz(g.strona === "dom" ? m.dom : m.gosc, g)}>{tekstGola(g)}</Text> ({g.strona === "dom" ? m.dom.nazwa : m.gosc.nazwa})</Text>)}</Text>
        : <Text style={[st.maly, { fontSize: 11, color: K.szary }]}>{m.zKariery ? "Mecz Twojego klubu — pełny zapis w historii meczów." : m.walkower ? "Walkower — bez strzelców." : "Bez goli w regulaminowym czasie."}</Text>)}
      {otw && <Pressable onPress={() => setKarta(kartaPucharuKraju(s, m, runda))} style={{ alignSelf: "flex-end", paddingVertical: 4 }}><Text style={[st.maly, { color: M.akcent, fontWeight: "800" }]}>{m.gd != null && (m.zwyciezca || m.wynikTekst) ? "relacja ›" : "zapowiedź ›"}</Text></Pressable>}
      {karta && <KartaMeczu s={s} mecz={karta} onClose={() => setKarta(null)} />}
    </Pressable>
  );
}

function Runda({ r, moj, otwarta, przelacz, s, premia, smaczek }: { r: RundaPuch; moj: string; otwarta: boolean; przelacz: () => void; s: StanGry; premia?: string; smaczek?: string }) {
  const nasz = r.mecze.find((m) => m.dom.nazwa === moj || m.gosc.nazwa === moj);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6 }}>
      <Pressable onPress={przelacz} accessibilityRole="button">
        <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{otwarta ? "▾" : "▸"} {r.nazwa}</Text>
        <Text style={st.maly}>
          📅 {r.daty?.length ? `${dataPl(r.daty[0])}–${dataPl(r.daty[r.daty.length - 1])}` : dataPl(r.data)} · {r.mecze.length} {r.mecze.length === 1 ? "mecz" : "mecze/meczów"}
          {r.wchodza.length ? ` · dołącza ${r.wchodza.length}` : ""}{r.wolnyLos.length ? ` · wolny los ${r.wolnyLos.length}` : ""} · {r.dogrywka ? "remis: dogrywka + karne" : "remis: od razu karne"}
          {nasz ? ` · nasz mecz: ${nasz.dom.nazwa} – ${nasz.gosc.nazwa}` : ""}
        </Text>
        {premia && <Text style={[st.maly, { fontSize: 11 }]}>💰 Premia PZPN: {premia}</Text>}
        {smaczek && <Text style={[st.maly, { fontSize: 11, color: M.akcent }]}>{smaczek}</Text>}
      </Pressable>
      {otwarta && r.mecze.map((m) => <Mecz key={m.id} m={m} moj={moj} s={s} runda={r.nazwa} />)}
    </View>
  );
}

function Zasady({ roz }: { roz: Rozgrywki }) {
  const [pokaz, setPokaz] = useState(false);
  return (
    <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 6 }}>
      <Pressable onPress={() => setPokaz(!pokaz)}><Text style={[st.maly, { fontWeight: "800" }]}>{pokaz ? "▾" : "▸"} 📜 Regulamin i nagrody</Text></Pressable>
      {pokaz && (
        <View>
          {roz.zasady.map((z, i) => <Text key={i} style={st.maly}>• {bezPrzypisow(z)}</Text>)}
          {roz.nagrody.length > 0 && <Text style={[st.maly, { fontWeight: "800", marginTop: 4 }]}>🏅 Nagrody</Text>}
          {roz.nagrody.map((n, i) => <Text key={"n" + i} style={st.maly}>• {n.za}: {n.kwota ? zl(n.kwota) : ""}{n.kwota && n.rzecz ? " + " : ""}{n.rzecz ?? ""}</Text>)}
        </View>
      )}
    </View>
  );
}

/** Losowanie na żywo następnej rundy. Rozgrywki z klubem gracza: CAŁA runda losowana teraz przez silnik gry (koszyki wg regulaminu:
 *  schemat rundy wstępnej, koszyk I/II w I rundzie STS PP, potem jeden koszyk; gospodarz — niższa klasa) i zapisana — z tego
 *  losowania biorą się mecz gracza i wszystkie pozostałe pary. Pozostałe rozgrywki — losowanie kraju tym samym kodem. */
function Losowanie({ roz, s, moj, dzis }: { roz: Rozgrywki; s: StanGry; moj: string; dzis: string }) {
  const p = s.puchar; const mojKod = zpnSciezki(s.sciezka).kod;
  const nasze = !!p && ((roz.kod === "STS" && p.faza === "glowny") || (roz.kod === mojKod && p.faza === "regionalny"));
  const i = roz.rundy.findIndex((r) => r.etap !== "podokreg" && r.mecze.length > 1 && (r.daty?.[0] ?? r.data) > dzis);
  const r = roz.rundy[i];
  const poprzOk = i <= 0 || (() => { const pr = roz.rundy[i - 1]; const d = pr.daty?.[pr.daty.length - 1] ?? pr.data; return !d || d <= dzis; })();
  const [wynik, setWynik] = useState<{ pary: { dom: string; gosc: string; nasz?: boolean }[]; nazwa: string; koszyki: string } | null>(null);
  const [ile, setIle] = useState(-1);
  useEffect(() => { if (ile < 0 || !wynik || ile >= wynik.pary.length) return; const t = setTimeout(() => setIle(ile + 1), 650); return () => clearTimeout(t); }, [ile, wynik]);
  const losuj = () => {
    if (nasze) {
      const l = losowanieNaZywo(s); if (!l) return;
      const n = (id: string) => s.kluby[id]?.nazwa ?? id;
      setWynik({ nazwa: l.nazwa, koszyki: l.los.koszyki.map((k) => `${k.nazwa} (${k.ile})`).join(" · "), pary: [...l.los.pary.map(([a, b]) => ({ dom: n(a), gosc: n(b), nasz: a === s.mojKlub || b === s.mojKlub })), ...(l.los.wolny ? [{ dom: n(l.los.wolny), gosc: "wolny los" }] : [])] });
    } else if (r && poprzOk) setWynik({ nazwa: r.nazwa, koszyki: roz.kod === "STS" && i === 1 ? "koszyk I (zdobywcy PP ZPN) · koszyk II" : "jeden koszyk", pary: paryLosowania(s, roz, i) });
    setIle(0);
  };
  if (!nasze && !r) return null;
  if (!nasze && !poprzOk) return <Text style={[st.maly, { marginTop: 6 }]}>🎱 Losowanie rundy „{r.nazwa}” — po zakończeniu rundy „{roz.rundy[i - 1].nazwa}”.</Text>;
  return (
    <View style={{ marginTop: 8, borderWidth: 1, borderColor: M.akcent, borderRadius: 8, padding: 8 }}>
      <Text style={[st.tekst, { fontWeight: "800" }]}>🎱 Losowanie{wynik ? `: ${wynik.nazwa}` : r ? `: ${r.nazwa} (${dataPl(r.daty?.[0] ?? r.data)})` : ""}</Text>
      {!wynik ? (
        <Pressable onPress={losuj} style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 4 }]}><Text style={st.przyciskMalyTekst}>▶ Losuj na żywo{nasze ? " — z Twoim klubem w koszyku" : ""}</Text></Pressable>
      ) : (
        <View>
          <Text style={[st.maly, { color: K.szary }]}>{wynik.koszyki}</Text>
          {wynik.pary.slice(0, Math.max(0, ile)).map((x, k) => <Text key={k} style={[st.maly, { color: x.nasz ? M.akcent : K.tekst, fontWeight: x.nasz ? "800" : "400" }]}>{k + 1}. {x.dom} – {x.gosc}</Text>)}
          {ile < wynik.pary.length ? <Text style={[st.maly, { color: K.szary }]}>🔵 kula {ile + 1}…  <Text onPress={() => setIle(wynik.pary.length)} style={{ color: K.niebieski }}>pokaż wszystko</Text></Text> : <Text style={[st.maly, { color: K.szary }]}>Koniec losowania. Gospodarz: drużyna z niższej klasy, przy równych — wylosowana jako pierwsza.</Text>}
        </View>
      )}
    </View>
  );
}

function Drabinka({ roz, moj, s }: { roz: Rozgrywki; moj: string; s: StanGry }) {
  const [otw, setOtw] = useState<string | null>(null);
  const [okreg, setOkreg] = useState<string | null>(null);
  const podokr = roz.rundy.filter((r) => r.etap === "podokreg");
  const okregi = [...new Set(podokr.map((r) => r.okreg ?? "—"))];
  const mojOkreg = podokr.find((r) => r.mecze.some((m) => m.dom.nazwa === moj || m.gosc.nazwa === moj))?.okreg ?? (s.puchar as { okreg?: string } | undefined)?.okreg;
  const wybrany = okreg ?? (mojOkreg && okregi.includes(mojOkreg) ? mojOkreg : okregi[0]);
  const rundy = [...podokr.filter((r) => (r.okreg ?? "—") === wybrany), ...roz.rundy.filter((r) => r.etap !== "podokreg")];
  const premie = useMemo(() => new Map(premieRund(roz).map((p) => [p.runda, p.opis])), [roz]);
  const dzis = iso(dataGry(s));
  const rozegrana = (r: RundaPuch) => { const d = r.daty?.[r.daty.length - 1] ?? r.data; return !d || d <= dzis; };
  const smaczek = (r: RundaPuch) => {
    if (!rozegrana(r) || r.etap === "podokreg" || !r.mecze.length) return undefined;
    const i = roz.rundy.indexOf(r); const kop = kopciuszek(roz, i); const ns = niespodzianki(r).length;
    return [kop && r.mecze.length >= 2 ? `👠 Kopciuszek: ${kop.d.nazwa} (${NAZWA_KLASY[kop.d.klasa] ?? kop.d.klasa})` : "", ns >= 2 ? `⚡ niespodzianki: ${ns}` : "", r.mecze.some((m) => m.przeniesiony) ? `🏟 przeniesione: ${r.mecze.filter((m) => m.przeniesiony).length}` : ""].filter(Boolean).join(" · ") || undefined;
  };
  const [krolOtw, setKrolOtw] = useState(false); const pokaz = useContext(PokazZawodnika);
  const krol = useMemo(() => (krolOtw ? krolowieStrzelcow(s, roz.rundy.filter(rozegrana).flatMap((r) => r.mecze), 10) : []), [krolOtw, roz]);
  const pog = useMemo(() => pogromcy(roz, roz.rundy.filter(rozegrana).length - 1), [roz]);
  const kopE = useMemo(() => pucharowyKopciuszek(roz, roz.rundy.filter(rozegrana).length - 1), [roz]);
  return (
    <View style={st.karta}>
      <View style={[st.wiersz, { gap: 12, alignItems: "center" }]}>
        <LogoLigi nazwa={roz.logo ?? roz.nazwa} rozmiar={40} plakietka />
        <View style={{ flex: 1 }}>
          <Text style={st.naglowek}>{roz.nazwa}</Text>
          <Text style={st.maly}>{roz.organizator} · {roz.uczestnikow} drużyn</Text>
          {roz.zwyciezca && <Text style={[st.tekst, { fontWeight: "800" }]}>🏆 {roz.zwyciezca.nazwa}{roz.finalista ? <Text style={st.maly}>  (finalista: {roz.finalista.nazwa})</Text> : null}</Text>}
        </View>
      </View>
      {kopE && (
        <View style={{ marginTop: 8, padding: 8, borderRadius: 8, backgroundColor: K.karta2, borderLeftWidth: 3, borderLeftColor: "#e0a3c8" }}>
          <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>👠 Pucharowy Kopciuszek: {kopE.d.nazwa} ({NAZWA_KLASY[kopE.d.klasa] ?? kopE.d.klasa})</Text>
          <Text style={st.maly}>{kopE.runda === "zdobywca trofeum" ? "Zdobył trofeum!" : kopE.wGrze ? `Wciąż w grze — ${kopE.runda}` : `Dotarł do rundy: ${kopE.runda}`} · {kopE.wygrane} {kopE.wygrane < 5 ? "wygrane" : "wygranych"} · wyeliminował: {kopE.ofiary.map((o) => `${o.nazwa} (${NAZWA_KLASY[o.klasa] ?? o.klasa})`).join(", ")}</Text>
        </View>
      )}
      {okregi.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          <View style={[st.wiersz, { gap: 6 }]}>
            {okregi.map((o) => (
              <Pressable key={o} onPress={() => setOkreg(o)} style={[st.przyciskMaly, { borderColor: o === wybrany ? M.akcent : K.linia }]}>
                <Text style={[st.przyciskMalyTekst, { color: o === wybrany ? M.akcent : K.szary }]}>{o}{o === mojOkreg ? " ★" : ""}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      )}
      {roz.podokregi && roz.podokregi.length > 1 && (
        <Text style={[st.maly, { marginTop: 4 }]}>Etap I ({roz.podokregi.length} {roz.podokregi.length < 5 ? "podokręgi/strefy" : "podokręgów/stref"}): {roz.podokregi.filter((p) => p.zwyciezca).map((p) => `${p.okreg} — ${p.zwyciezca}`).join(" · ")}</Text>
      )}
      <Losowanie roz={roz} s={s} moj={moj} dzis={dzis} />
      {rundy.map((r, i) => <Runda key={r.nazwa + (r.okreg ?? "") + i} r={r} moj={moj} s={s} premia={premie.get(r.nazwa)} smaczek={smaczek(r)} otwarta={otw === `${i}`} przelacz={() => setOtw(otw === `${i}` ? null : `${i}`)} />)}
      {!rundy.length && <Text style={st.maly}>Drabinka pojawi się po losowaniu.</Text>}
      {pog.length > 0 && <Text style={[st.maly, { marginTop: 6 }]}>🗡 Pogromcy faworytów: {pog.slice(0, 3).map((p) => `${p.d.nazwa} (${NAZWA_KLASY[p.d.klasa] ?? p.d.klasa}) — ${p.ofiary.map((o) => o.nazwa).join(", ")}`).join(" · ")}</Text>}
      {rundy.some((r) => r.mecze.length) && (
        <View style={{ marginTop: 6 }}>
          <Pressable onPress={() => setKrolOtw(!krolOtw)}><Text style={[st.maly, { fontWeight: "800" }]}>{krolOtw ? "▾" : "▸"} 👟 Król strzelców (mecze rozegrane do dziś; dotknij nazwiska — profil, skauting, transfer)</Text></Pressable>
          {krolOtw && (krol.length ? krol.map((k, i) => <View key={k.kto + k.klub} style={[st.wiersz, { gap: 5 }]}><HerbKlubuNazwa s={s} nazwa={k.klub} rozmiar={13} /><Text style={[st.maly, { flex: 1 }]} onPress={() => pokaz(k.druzyna, k)}>{i + 1}. <Text style={{ color: K.niebieski }}>{k.kto}</Text> ({k.klub}) — {k.gole}</Text></View>) : <Text style={st.maly}>Jeszcze nikt nie strzelił.</Text>)}
        </View>
      )}
      <Zasady roz={roz} />
    </View>
  );
}

function NaszaDroga({ sp, s, moj }: { sp: SezonPucharow; s: StanGry; moj: string }) {
  const wszystkie = [...sp.wojewodzkie, sp.sts, sp.superpuchar, ...sp.superpucharyRegionalne];
  const mecze = wszystkie.flatMap((roz) => roz.rundy.flatMap((r) => r.mecze.filter((m) => m.dom.nazwa === moj || m.gosc.nazwa === moj).map((m) => ({ roz, r, m }))));
  const stat = (s.puchar as { statystyki?: Record<string, { m: number; g: number; z: number; c: number }> } | undefined)?.statystyki ?? {};
  const top = Object.entries(stat).filter(([id]) => s.zawodnicy[id]).sort((a, b) => b[1].g - a[1].g || b[1].m - a[1].m).slice(0, 8);
  return (
    <View>
      <View style={st.karta}>
        <Text style={st.naglowek}>🛣 Droga {moj} w pucharach {sp.sezon}/{String((sp.sezon + 1) % 100).padStart(2, "0")}</Text>
        {!mecze.length && <Text style={st.maly}>W tym sezonie klub nie rozegrał jeszcze meczu pucharowego.</Text>}
        {mecze.map(({ roz, r, m }) => (
          <View key={m.id} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 4 }}>
            <Text style={[st.maly, { fontWeight: "800" }]}>{roz.nazwa} — {r.nazwa} · {dataPl(r.data)}</Text>
            <Mecz m={m} moj={moj} s={s} runda={`${roz.nazwa} — ${r.nazwa}`} />
          </View>
        ))}
      </View>
      {top.length > 0 && (
        <View style={st.karta}>
          <Text style={st.naglowek}>📊 Statystyki pucharowe zawodników</Text>
          {top.map(([id, x]) => <Text key={id} style={st.maly}>{s.zawodnicy[id].imie} {s.zawodnicy[id].nazwisko} — {odm(x.m, "mecz", "mecze", "meczów")}, {odm(x.g, "gol", "gole", "goli")}, 🟨 {x.z}{x.c ? `, 🟥 ${x.c}` : ""}</Text>)}
          <Text style={[st.maly, { color: K.szary, marginTop: 4 }]}>Kary w pucharze liczone osobno: 2. żółta kartka — 1 mecz pauzy, 4. — 2 mecze; żółte zerowane po ćwierćfinale; czerwone przechodzą z etapu ZPN do STS PP (regulamin PZPN 2026/27).</Text>
        </View>
      )}
    </View>
  );
}

function Terminy({ sp }: { sp: SezonPucharow }) {
  const wpisy: { data: string; tekst: string }[] = [];
  for (const r of sp.sts.rundy) wpisy.push({ data: r.daty?.[0] ?? r.data, tekst: `STS Puchar Polski — ${r.nazwa}${r.daty?.length ? ` (${dataPl(r.daty[0])}–${dataPl(r.daty[r.daty.length - 1])})` : ""}` });
  for (const roz of [sp.superpuchar, ...sp.superpucharyRegionalne]) for (const r of roz.rundy) wpisy.push({ data: r.data, tekst: `${roz.nazwa} — ${r.nazwa}` });
  const fin = new Map<string, string[]>();
  for (const w of sp.wojewodzkie) { const o = w.rundy[w.rundy.length - 1]; if (o?.data) fin.set(o.data, [...(fin.get(o.data) ?? []), w.kod]); }
  for (const [d, k] of fin) wpisy.push({ data: d, tekst: `Finały PP ZPN: ${k.join(", ")}` });
  wpisy.sort((a, b) => a.data.localeCompare(b.data));
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>📅 Terminarz pucharowy sezonu</Text>
      <Text style={[st.maly, { marginBottom: 4 }]}>STS PP — terminarz PZPN (okna wt–czw, bez okien FIFA i tygodni pucharów UEFA); PP ZPN — środy (etap I jesienią, etap II wiosną).</Text>
      {wpisy.filter((w) => w.data).map((w, i) => <Text key={i} style={st.maly}><Text style={{ fontWeight: "800" }}>{dataPl(w.data)}</Text> — {w.tekst}</Text>)}
    </View>
  );
}

function ListaArchiwum({ tytul, lista, max = 40 }: { tytul: string; lista: WpisArchiwum[]; max?: number }) {
  const [wiecej, setWiecej] = useState(false);
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>{tytul}</Text>
      {lista.slice(0, wiecej ? lista.length : max).map((w, i) => (
        <Text key={i} style={[st.maly, { color: w.zGry ? M.akcent : K.tekst }]}>{w.sezon}: <Text style={{ fontWeight: "800" }}>{w.zwyciezca}</Text>{w.finalista ? ` — ${w.finalista}` : ""}{w.wynik ? ` ${w.wynik}` : ""}{w.zGry ? " (w grze)" : ""}</Text>
      ))}
      {lista.length > max && <Pressable onPress={() => setWiecej(!wiecej)}><Text style={[st.maly, { color: K.niebieski }]}>{wiecej ? "Zwiń" : `Pokaż wszystkie (${lista.length})`}</Text></Pressable>}
    </View>
  );
}

export function PucharyKraju({ s, widoczny, onClose }: { s: StanGry; widoczny: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<Zakladka>("droga");
  const mojKod = zpnSciezki(s.sciezka).kod;
  const [kod, setKod] = useState<string>(mojKod);
  const sp = useMemo(() => (widoczny ? sezonPucharow(s) : null), [widoczny, s, s.licznikDni, s.sezon]);
  const moj = s.kluby[s.mojKlub]?.nazwa ?? "";
  const [profil, setProfil] = useState<string | null>(null); const [, setT] = useState(0);
  const pokaz = (d: Druzyna, g: { dna?: number; id?: string; kto: string }) => { const id = zawodnikZKadry(s, d, { dna: g.dna ?? -1, id: g.id, nazwisko: g.kto.replace(/^\S+\s/, "").replace(/ \(sam\.\)$/, "") }); if (id) setProfil(id); };
  if (!widoczny) return null;
  return (
    <PokazZawodnika.Provider value={pokaz}>
    <Modal visible={widoczny} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "94%" }]}>
          <ScrollView contentContainerStyle={{ padding: 12 }} stickyHeaderIndices={[1]}>
            <View style={{ paddingHorizontal: 6, paddingTop: 6 }}>
              {/* nagłówek arkusza (ds/naglowki) z logo Pucharu Polski; ✕ 44 px */}
              <NaglowekArkusza nadtytul="PZPN i 16 ZPN" tytul="Puchary w Polsce" onZamknij={onClose} prawy={<LogoLigi nazwa="Puchar Polski" rozmiar={34} plakietka />}
                podtytul="Podokręgi → 16 × Puchar Polski ZPN → STS Puchar Polski → Superpuchar. Wyniki innych drużyn — symulacja z ziarna kariery; mecze Twojego klubu — z gry." />
            </View>
            <View style={{ backgroundColor: K.tlo, paddingVertical: 6 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={[st.wiersz, { gap: 6 }]}>
                  {ZAKLADKI.map(([k, t]) => <ChipIkony key={k} tekst={t} ikona={IK_ZAKL[k]} aktywny={tab === k} onPress={() => setTab(k)} styl={{ marginRight: 0, marginBottom: 0 }} />)}
                </View>
              </ScrollView>
            </View>
            {!sp && <Text style={st.maly}>Liczę drabinki…</Text>}
            {sp && tab === "droga" && <NaszaDroga sp={sp} s={s} moj={moj} />}
            {sp && tab === "sts" && <Drabinka roz={sp.sts} moj={moj} s={s} />}
            {sp && tab === "zpn" && (
              <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
                  <View style={[st.wiersz, { gap: 6 }]}>
                    {sp.wojewodzkie.map((w) => (
                      <ChipIkony key={w.kod} tekst={`${w.kod}${w.kod === mojKod ? " ★" : ""}`} aktywny={w.kod === kod} onPress={() => setKod(w.kod)} styl={{ marginRight: 0, marginBottom: 0 }} />
                    ))}
                  </View>
                </ScrollView>
                {sp.wojewodzkie.filter((w) => w.kod === kod).map((w) => <Drabinka key={w.kod} roz={w} moj={moj} s={s} />)}
              </View>
            )}
            {sp && tab === "super" && [sp.superpuchar, ...sp.superpucharyRegionalne].map((r) => <Drabinka key={r.kod} roz={r} moj={moj} s={s} />)}
            {sp && tab === "terminy" && <Terminy sp={sp} />}
            {tab === "archiwum" && (
              <View>
                <ListaArchiwum tytul="🏆 Finały Pucharu Polski" lista={finalyPP(s)} />
                <View style={st.karta}><Text style={st.naglowek}>Najwięcej Pucharów Polski</Text>{liczbaTrofeowPP(s).slice(0, 8).map((x) => <Text key={x.klub} style={st.maly}>{x.klub} — {x.ile}</Text>)}</View>
                <ListaArchiwum tytul="🏆 Superpuchar Polski" lista={historiaSuperpucharu(s)} max={15} />
                {Object.keys(rekordyFrekwencji(s)).length > 0 && (
                  <View style={st.karta}>
                    <Text style={st.naglowek}>🎟 Rekordy frekwencji — kluby z III ligi i niżej w STS PP</Text>
                    {Object.entries(rekordyFrekwencji(s)).sort((a, b) => b[1].w - a[1].w).slice(0, 12).map(([k, x]) => <Text key={k} style={st.maly}>{k} — {x.w.toLocaleString("pl-PL")} widzów ({x.rywal}, {x.runda}, {x.rok}/{String((x.rok + 1) % 100).padStart(2, "0")})</Text>)}
                  </View>
                )}
                <ListaArchiwum tytul={`🏆 Puchar Polski ZPN — ${kod}`} lista={zdobywcyZpn(s, kod)} />
              </View>
            )}
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 10 }]} onPress={onClose}>
              <Text style={st.przyciskTekst}>Zamknij</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
    </Modal>
    </PokazZawodnika.Provider>
  );
}
