import { zl } from "./format";
import { premiePucharuWoj } from "../engine/nagrody";
import { odm } from "../engine/losuj";
import { potwierdz } from "./okna";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { drabinkaEuropy, NAZWA_ROZGRYWEK } from "../engine/europa";
import { etapPucharu, NAZWY_GLOWNY, pelnaDrabinka, pucharRegion, moznaWycofacZgloszenie, wycofajZgloszenie } from "../engine/puchar";
import { regPP, klasaPP } from "../engine/ppZpn";
import { LogoLigi } from "./LogoLigi";
import { zpnZnany } from "../engine/zpn";
import type { EuroRywal, StanGry } from "../engine/types";
import { Relacja } from "./Terminarz";
import { KartaMeczu, type MeczKarty } from "./mecz/KartaMeczu";
import type { CelKartyEuro } from "./mecz/KartaMeczuEuro";
import { Herb } from "./Herb";
import { EmblematRozgrywek, HerbEuro } from "./HerbEuro";
import { K, st, web } from "./styl";
import { M } from "./motyw";
import { liczba } from "./format";
import { leniwy } from "./leniwe/leniwy";
import { dataGry } from "../engine/extranet";
// Puchary kraju (generatorPucharow): wszystkie drabinki sezonu, terminarz, regulaminy ze źródłami, archiwum — kawałek ładowany leniwie
const PucharyKraju = leniwy(() => import("./PucharyKraju").then((m) => m.PucharyKraju), { ladujGdy: (p: { widoczny: boolean }) => p.widoczny });
// Europejskie puchary (generatorPucharowEuropejskich): LM / LE / LK — eliminacje, faza ligowa 36, drabinka, premie, ranking UEFA
const EuropejskiePuchary = leniwy(() => import("./EuropejskiePuchary").then((m) => m.EuropejskiePuchary), { ladujGdy: (p: { widoczny: boolean }) => p.widoczny });

// Karta meczu europejskich pucharów (relacja / zapowiedź) — kawałek ładowany leniwie razem z danymi klubów europejskich
const KartaMeczuEuro = leniwy(() => import("./mecz/KartaMeczuEuro").then((m) => m.KartaMeczuEuro), { ladujGdy: (p: { cel: CelKartyEuro | null }) => !!p.cel });

/** Mecz Twojego klubu w pucharach europejskich (po nazwie rywala) → cel karty meczu. Faza ligowa — mecz; dwumecz — para. */
function celEuro(s: StanGry, przeciwnik: string, lp: boolean): CelKartyEuro | null {
  const sz = s.uefa; const k = sz?.mojKlub; if (!sz || !k) return null;
  const ryw = Object.values(sz.uczestnicy).find((u) => u.nazwa === przeciwnik)?.k; if (!ryw) return null;
  const z = (a: string, b: string) => (a === k && b === ryw) || (a === ryw && b === k);
  if (lp) { const m = Object.values(sz.mecze).find((x) => x.e === "LP" && z(x.d, x.g)); return m ? { mecz: m.id } : null; }
  const pary = Object.values(sz.rozg).flatMap((r) => Object.values(r.pary).flat()).filter((x) => x && z(x.a, x.b));
  const para = pary[pary.length - 1]; return para ? { para } : null;
}

// Podgląd prawdziwego klubu europejskiego (skład, sztab, stadion, stroje 3D, dane) — kawałek i dane ładowane leniwie
const PodgladKlubuEuro = leniwy(() => import("./PodgladKlubuEuro").then((m) => m.PodgladKlubuEuro));

/** Bieżąca data gry „RRRR-MM-DD” (wiek zawodników rywala liczony na dziś w grze, nie na sztywną datę). */
/** Mecz pucharowy → karta meczu (pełna relacja dla ostatniego meczu gracza, sam wynik dla pozostałych, zapowiedź przed meczem). */
function kartaPucharu(s: StanGry, x: { dom: string; gosc: string; wynik?: string }, rozgrywki: string): MeczKarty {
  const om = s.puchar?.ostatniMecz;
  const pelny = om && om.dom === x.dom && om.gosc === x.gosc ? om : null;
  return { dom: x.dom, gosc: x.gosc, wynik: pelny, wynikTekst: x.wynik && /\d/.test(x.wynik) ? x.wynik : undefined, rozgrywki };
}

function dzisISO(s: StanGry): string | undefined {
  try { const d = dataGry(s); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; } catch { return undefined; }
}

/** Karta z prawdziwymi danymi europejskiego rywala (bez herbu — oryginalny emblemat); dotknięcie — pełny podgląd klubu. */
function KartaRywala({ r, dzis }: { r: EuroRywal; dzis?: string }) {
  const [podglad, setPodglad] = useState(false);
  return (
    <View style={{ marginTop: 8, padding: 8, borderWidth: 1, borderColor: K.linia, borderRadius: 8 }}>
      <Pressable onPress={() => setPodglad(!podglad)} style={[st.wiersz, { alignItems: "center", gap: 10 }]}>
        <HerbEuro rywal={r} rozmiar={40} />
        <View style={{ flex: 1 }}>
          <Text style={[st.tekst, { fontWeight: "800" }]} numberOfLines={1}>{r.nazwa}</Text>
          <Text style={st.maly} numberOfLines={1}>{r.miasto}, {r.kraj} · zał. {r.zalozony}</Text>
          <Text style={st.maly} numberOfLines={1}>🏟 {r.stadion} ({liczba(r.pojemnosc)})</Text>
        </View>
        <Text style={[st.maly, { color: K.akcent }]}>{podglad ? "zwiń" : "skład ›"}</Text>
      </Pressable>
      {podglad ? <PodgladKlubuEuro nazwa={r.nazwa} dzis={dzis} /> : null}
    </View>
  );
}

/** Kampania europejska — emblemat, bieżący rywal, faza ligowa 36 drużyn i drabinka fazy pucharowej. */
function Europa({ s, otworz }: { s: StanGry; otworz: (c: CelKartyEuro) => void }) {
  const e = s.europa;
  if (!e) return null;
  const rundy = drabinkaEuropy(e);
  const naglowek = e.faza === "zdobyty" ? K.akcent : e.faza === "odpadl" ? K.czerwony : K.zielony;
  const status = e.faza === "zdobyty" ? "🏆 Triumf!" : e.faza === "odpadl" ? "Odpadliście" : `W grze · ${e.nazwaRundy}`;
  return (
    <View style={st.karta}>
      <View style={[st.wiersz, { alignItems: "center", gap: 10 }]}>
        <LogoLigi nazwa={NAZWA_ROZGRYWEK[e.rozgrywki]} rozmiar={36} plakietka />
        <Text style={st.naglowek}>{NAZWA_ROZGRYWEK[e.rozgrywki]}</Text>
      </View>
      <Text style={[st.tytul, { color: naglowek, fontSize: 18, marginTop: 4 }]}>{status}</Text>

      {/* bieżący rywal (eliminacje / faza pucharowa) z prawdziwymi danymi */}
      {e.faza === "w_toku" && e.przeciwnikDane && !e.nazwaRundy.includes("Faza ligowa") && (
        <>
          <Text style={[st.maly, { marginTop: 8 }]}>Najbliższy rywal · {e.nazwaRundy}</Text>
          <KartaRywala r={e.przeciwnikDane} dzis={dzisISO(s)} />
        </>
      )}

      {/* faza ligowa: mini-tabela Twoich meczów */}
      {e.fazaLigowa && e.fazaLigowa.length > 0 && (
        <View style={{ marginTop: 10 }}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>Faza ligowa · {e.pktLigowe} pkt · {e.miejsceLigowe}. miejsce / 36</Text>
          {e.fazaLigowa.map((m, i) => (
            <Pressable key={i} onPress={() => { const c = celEuro(s, m.przeciwnik, true); if (c) otworz(c); }} style={({ pressed }) => ({ paddingVertical: 3, opacity: pressed ? 0.6 : 1 })}>
              <View style={[st.wiersz, { alignItems: "center", gap: 8 }]}>
                {m.dane ? <HerbEuro rywal={m.dane} rozmiar={18} /> : <View style={{ width: 18 }} />}
                <Text style={[st.maly, { width: 26, color: K.szary }]}>{m.uSiebie ? "dom" : "wyj"}</Text>
                <Text style={[st.tekst, { flex: 1, fontSize: 13 }]} numberOfLines={1}>{m.przeciwnik}</Text>
                <Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>{m.wynik}</Text>
              </View>
              {m.sedzia ? <Text style={[st.maly, { marginLeft: 26, color: K.szary }]}>🧑‍⚖️ {m.sedzia}</Text> : null}
            </Pressable>
          ))}
        </View>
      )}

      {/* drabinka etapów */}
      <View style={{ marginTop: 12 }}>
        {rundy.map((nazwa, i) => {
          const wpis = (e.sciezka ?? []).find((x) => x.nazwa === nazwa);
          const biezaca = e.faza === "w_toku" && nazwa === e.nazwaRundy && !wpis;
          const kolor = wpis ? (wpis.awans ? K.zielony : K.czerwony) : biezaca ? K.akcent : K.linia;
          return (
            <View key={i} style={[st.wiersz, { alignItems: "stretch" }]}>
              <View style={{ width: 20, alignItems: "center" }}>
                {i > 0 && <View style={{ width: 2, height: 8, backgroundColor: K.linia }} />}
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: kolor, borderWidth: 2, borderColor: K.tlo, ...web({ backgroundImage: `radial-gradient(circle at 35% 30%, #ffffffcc 0%, ${kolor} 45%, #00000088 100%)`, boxShadow: `0 0 8px ${kolor}aa, 0 2px 3px rgba(0,0,0,0.6)` }) }} />
                {i < rundy.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: K.linia }} />}
              </View>
              <View style={{ flex: 1, paddingVertical: 3, paddingBottom: 7 }}>
                <Text style={[st.tekst, { fontSize: 13, fontWeight: biezaca ? "800" : "600", color: wpis || biezaca ? K.tekst : K.szary }]} numberOfLines={1}>
                  {i === rundy.length - 1 ? "🏆 " : ""}{nazwa}
                </Text>
                {wpis ? (
                  <Pressable onPress={() => { const c = celEuro(s, wpis.przeciwnik, false); if (c) otworz(c); }} style={({ pressed }) => [st.wiersz, { gap: 6, alignItems: "center", marginTop: 1, opacity: pressed ? 0.6 : 1 }]}>
                    {wpis.dane ? <HerbEuro rywal={wpis.dane} rozmiar={14} /> : null}
                    <Text style={[st.maly, { color: wpis.awans ? K.zielony : K.czerwony, flex: 1 }]} numberOfLines={1}>{wpis.uSiebie ? "" : "@ "}{wpis.przeciwnik} · {wpis.wynik} {wpis.awans ? "✓" : "✗"}</Text>
                    <Text style={[st.maly, { color: M.akcent }]}>›</Text>
                  </Pressable>
                ) : biezaca ? <Text style={[st.maly, { color: M.akcent }]}>trwa…</Text> : <Text style={st.maly}>—</Text>}
                {wpis?.sedzia ? <Text style={[st.maly, { color: K.szary }]}>🧑‍⚖️ {wpis.sedzia}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Drabinka pucharu — pełna droga do finału: przebyte rundy z wynikiem, bieżąca i przyszłe. */
function Drabinka({ s, otworz }: { s: StanGry; otworz: (m: MeczKarty) => void }) {
  const p = s.puchar;
  if (!p) return null;
  const rundy = pelnaDrabinka(s);
  const sciezka = p.sciezka ?? [];
  const biezaca = (p.faza === "regionalny" || p.faza === "glowny") ? p.nazwaRundy : null;
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>🏆 Drabinka pucharu</Text>
      {rundy.map((nazwa, i) => {
        const wpis = sciezka.find((x) => x.nazwa === nazwa);
        const jestBiezaca = nazwa === biezaca && !wpis;
        const z = zpnZnany(s.sciezka); // każde województwo tak samo: „… Pucharu Polski <ZPN>” → „… (<skrót ZPN>)”
        const krotka = (z ? nazwa.replace(` Pucharu Polski ${z.dop}`, ` (${z.skrot})`) : nazwa).replace(" Pucharu Małopolski", " (Małopolska)").replace(" Pucharu Pomorskiego ZPN", " (Pomorze)").replace(" Pucharu Polski", " (Polska)");
        const kolorKropki = wpis ? (wpis.awans ? K.zielony : K.czerwony) : jestBiezaca ? K.akcent : K.linia;
        return (
          <View key={i} style={[st.wiersz, { alignItems: "stretch" }]}>
            {/* linia pionowa + kropka */}
            <View style={{ width: 22, alignItems: "center" }}>
              {i > 0 && <View style={{ width: 2, height: 10, backgroundColor: K.linia }} />}
              <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: kolorKropki, borderWidth: 2, borderColor: K.tlo, ...web({ backgroundImage: `radial-gradient(circle at 35% 30%, #ffffffcc 0%, ${kolorKropki} 45%, #00000088 100%)`, boxShadow: `0 0 8px ${kolorKropki}aa, 0 2px 3px rgba(0,0,0,0.6)` }) }} />
              {i < rundy.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: K.linia }} />}
            </View>
            <View style={{ flex: 1, paddingVertical: 4, paddingBottom: 8 }}>
              <Text style={[st.tekst, { fontSize: 14, fontWeight: jestBiezaca ? "800" : "600", color: wpis || jestBiezaca ? K.tekst : K.szary }]} numberOfLines={1}>
                {i === rundy.length - 1 ? "🏆 " : ""}{krotka}
              </Text>
              {wpis ? (
                <View style={[st.wiersz, { gap: 6, marginTop: 1 }]}>
                  {s.kluby[wpis.przeciwnik] ? <Herb klub={s.kluby[wpis.przeciwnik]} rozmiar={16} /> : null}
                  <Text onPress={() => otworz(kartaPucharu(s, { dom: wpis.uSiebie ? s.mojKlub : wpis.przeciwnik, gosc: wpis.uSiebie ? wpis.przeciwnik : s.mojKlub, wynik: wpis.wynik }, nazwa))} style={[st.maly, { color: wpis.awans ? K.zielony : K.czerwony }]} numberOfLines={1}>
                    {wpis.uSiebie ? "" : "@ "}{s.kluby[wpis.przeciwnik]?.nazwa ?? "?"} · {wpis.wynik} {wpis.awans ? "✓" : "✗"}
                  </Text>
                </View>
              ) : jestBiezaca ? (
                <Text style={[st.maly, { color: M.akcent }]}>trwa…</Text>
              ) : (
                <Text style={st.maly}>—</Text>
              )}
            </View>
          </View>
        );
      })}
      {p.pary && p.pary.length > 1 && (
        <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 8 }}>
          <Text style={[st.naglowek, { fontSize: 14 }]}>Pełne losowanie par — ostatnia runda</Text>
          {p.pary.map((para, i) => {
            const moj = para.dom === s.mojKlub || para.gosc === s.mojKlub;
            return (
              <Text key={i} onPress={() => otworz(kartaPucharu(s, para, p.nazwaRundy))} style={[st.maly, { paddingVertical: 4, color: moj ? M.akcent : K.tekst, fontWeight: moj ? "700" : "400" }]} numberOfLines={1}>
                {s.kluby[para.dom]?.nazwa ?? "?"} {para.wynik} {s.kluby[para.gosc]?.nazwa ?? "?"}
              </Text>
            );
          })}
        </View>
      )}
    </View>
  );
}


/** Pełna drabinka sezonu: każda runda (wszystkie pary i wyniki), rundy do rozegrania z terminami, zdobywca. */
function PelnaDrabinka({ s, otworz }: { s: StanGry; otworz: (m: MeczKarty) => void }) {
  const p = s.puchar!; const [otwarta, setOtwarta] = useState<number | null>(null);
  const historia = p.historia ?? [];
  const faza = p.fazaGry ?? (p.faza === "glowny" || p.faza === "zdobyty" ? "glowny" : "regionalny");
  const nazwy = faza === "glowny" ? NAZWY_GLOWNY : pelnaDrabinka(s);
  const rozegrane = new Set(historia.map((h) => h.nazwa));
  const przyszle = nazwy.filter((n) => !rozegrane.has(n));
  const nazwaKlubu = (id: string) => s.kluby[id]?.nazwa ?? "?";
  const zdobywca = p.zdobywcaAI ?? (faza === "glowny" ? p.zdobywcaGlowny : p.zdobywcaRegion);
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>📋 Cały puchar — wszystkie rundy ({faza === "glowny" ? "STS Puchar Polski" : pucharRegion(s).nom})</Text>
      <Text style={[st.maly, { marginBottom: 6 }]}>Dotknij rundy, żeby zobaczyć wszystkie pary i wyniki. {faza === "regionalny" ? "Na etapie ZPN kluby wyższych klas dochodzą w kolejnych rundach; zdobywca gra w kolejnym sezonie w STS Pucharze Polski (szczebel centralny)." : "Szczebel centralny PZPN: zdobywca zagra w europejskich pucharach i w Superpucharze Polski."}</Text>
      {historia.map((h, i) => {
        const moja = h.pary.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
        return (
          <View key={i} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6 }}>
            <Pressable onPress={() => setOtwarta(otwarta === i ? null : i)}>
              <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{otwarta === i ? "▾" : "▸"} {h.nazwa}</Text>
              <Text style={st.maly}>{odm(h.pary.length, "mecz", "mecze", "meczów")}{moja ? ` · nasz mecz: ${nazwaKlubu(moja.dom)} ${moja.wynik} ${nazwaKlubu(moja.gosc)}` : ""}{h.wolneLosy && h.wolneLosy.length > 1 ? ` · wolne losy: ${odm(h.wolneLosy.length, "drużyna", "drużyny", "drużyn")}` : h.wolnyLos ? ` · wolny los: ${nazwaKlubu(h.wolnyLos)}` : ""}</Text>
            </Pressable>
            {otwarta === i && h.pary.map((x, j) => {
              const nasz = x.dom === s.mojKlub || x.gosc === s.mojKlub;
              return <Text key={j} numberOfLines={1} onPress={() => otworz(kartaPucharu(s, x, h.nazwa))} style={[st.maly, { paddingVertical: 4, color: nasz ? M.akcent : K.tekst, fontWeight: nasz ? "700" : "400" }]}>{nazwaKlubu(x.dom)} {x.wynik} {nazwaKlubu(x.gosc)}</Text>;
            })}
          </View>
        );
      })}
      {!zdobywca && przyszle.map((n, i) => {
        const idx = nazwy.indexOf(n); const kol = p.harmonogram[Math.min(idx, p.harmonogram.length - 1)];
        return (
          <View key={"f" + i} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6, opacity: 0.7 }}>
            <Text style={[st.tekst, { fontSize: 14 }]}>⏳ {n}</Text>
            <Text style={st.maly}>do rozegrania{kol != null ? ` · w tygodniu ${kol + 1}. kolejki (środa)` : ""}{i === 0 && p.pole?.length ? ` · w grze ${p.pole.length + (p.faza === "regionalny" || p.faza === "glowny" ? 1 : 0)} drużyn` : ""}</Text>
          </View>
        );
      })}
      {zdobywca && (
        <View style={[st.wiersz, { borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 8, gap: 10 }]}>
          <Herb klub={s.kluby[zdobywca]} rozmiar={34} />
          <Text style={[st.tekst, { fontWeight: "800", flex: 1 }]}>🏆 Zdobywca: {nazwaKlubu(zdobywca)}</Text>
        </View>
      )}
      {faza === "regionalny" && (
        <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 8 }}>
          <Text style={[st.maly, { fontWeight: "800" }]}>Dalsza droga zdobywcy (kolejny sezon) — STS Puchar Polski:</Text>
          <Text style={st.maly}>{NAZWY_GLOWNY.join(" → ")}</Text>
        </View>
      )}
    </View>
  );
}

export function PucharEkran({ s, odswiez }: { s: StanGry; odswiez?: () => void }) {
  const [kraj, setKraj] = useState(false);
  const [uefa, setUefa] = useState(false);
  const [karta, setKarta] = useState<MeczKarty | null>(null); // karta meczu (relacja / zapowiedź)
  const [kartaEuro, setKartaEuro] = useState<CelKartyEuro | null>(null); // karta meczu pucharów europejskich
  const p = s.puchar;
  if (!p) {
    return (
      <View style={[st.ekran, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={st.maly}>Puchar ruszy w nowym sezonie.</Text>
      </View>
    );
  }
  const wPucharze = p.faza === "regionalny" || p.faza === "glowny";
  const kolor = p.faza === "zdobyty" ? K.akcent : p.faza === "odpadl" ? K.czerwony : K.zielony;

  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {s.superpuchar && (
        <Pressable onPress={() => { const sp = s.superpuchar!; const id = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n)?.id ?? `?${n}`; setKarta({ dom: id(sp.zwyciezca), gosc: id(sp.przegrany), nazwy: [sp.zwyciezca, sp.przegrany], wynikTekst: sp.wynik, rozgrywki: `Superpuchar Polski ${sp.sezon}` }); }} style={({ pressed }) => [st.karta, st.wiersz, { gap: 12, alignItems: "center", opacity: pressed ? 0.7 : 1 }]}>
          <LogoLigi nazwa="Superpuchar Polski" rozmiar={48} plakietka />
          <View style={{ flex: 1 }}>
            <Text style={st.naglowek}>Superpuchar Polski {s.superpuchar.sezon}</Text>
            <Text style={[st.tekst, { fontWeight: "800" }]}>🏆 {s.superpuchar.zwyciezca}</Text>
            <Text style={st.maly}>{s.superpuchar.zwyciezca} — {s.superpuchar.przegrany}: {s.superpuchar.wynik} · mistrz kontra zdobywca Pucharu Polski, przy remisie od razu rzuty karne</Text>
          </View>
          <Text style={[st.tekst, { color: M.akcent }]}>›</Text>
        </Pressable>)}
      <Europa s={s} otworz={setKartaEuro} />
      <KartaMeczuEuro s={s} cel={kartaEuro} onClose={() => setKartaEuro(null)} />
      <Pressable onPress={() => setUefa(true)} accessibilityRole="button" style={[st.karta, st.wiersz, { gap: 10, alignItems: "center", borderColor: M.akcent, borderWidth: 1 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>⭐ Europejskie puchary{s.uefa ? ` ${s.uefa.rok}/${String(s.uefa.rok + 1).slice(2)}` : ""}</Text>
          <Text style={st.maly}>Liga Mistrzów, Liga Europy, Liga Konferencji — eliminacje, faza ligowa 36 drużyn, drabinka, losowania, premie UEFA, ranking federacji</Text>
        </View>
        <Text style={[st.tekst, { color: M.akcent }]}>›</Text>
      </Pressable>
      <EuropejskiePuchary s={s} widoczny={uefa} onClose={() => setUefa(false)} />
      <View style={st.karta}>
        <View style={[st.wiersz, { gap: 12 }]}>
          <LogoLigi nazwa={p.faza === "glowny" || p.faza === "zdobyty" ? "Puchar Polski" : pucharRegion(s).nom} rozmiar={p.faza === "glowny" || p.faza === "zdobyty" ? 46 : 34} plakietka />
          <View style={{ flex: 1 }}>
            <Text style={st.naglowek}>{p.faza === "glowny" || p.faza === "zdobyty" ? "STS Puchar Polski" : pucharRegion(s).nom}</Text>
            <Text style={[st.tytul, { color: kolor }]}>{etapPucharu(s)}</Text>
          </View>
        </View>
        {p.faza === "regionalny" && (
          <Text style={[st.maly, { marginTop: 6 }]}>
            Grasz {pucharRegion(s).nom} (etap I STS Pucharu Polski). Zdobywca w kolejnym sezonie wchodzi do szczebla centralnego od I rundy —
            zawsze u siebie — i może trafić na Ekstraklasę albo I ligę.
          </Text>
        )}
        {(p.faza === "regionalny" || (p.faza === "odpadl" && p.fazaGry === "regionalny")) && (() => {
          const r = regPP(s); const kl = klasaPP(s, s.mojKlub);
          const nazwa = (x: string) => ({ III: "III liga", IV: "IV liga", V: "V liga", OKR: "klasa okręgowa", A: "klasa A", B: "klasa B", C: "klasa C", NZ: "drużyny niezrzeszone" } as Record<string, string>)[x] ?? x;
          return (
            <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 8 }}>
              <Text style={[st.maly, { fontWeight: "800" }]}>📜 Regulamin</Text>
              <Text style={st.maly}>• Udział obowiązkowy: {r.obow.map(nazwa).join(", ")}{r.obow.includes("OKR") && !r.obow.includes("V") ? "" : ""}</Text>
              <Text style={st.maly}>• Udział dobrowolny (zgłoszenie): {[...r.dobr.map(nazwa), ...(r.nz ? ["drużyny niezrzeszone"] : [])].join(", ")}</Text>
              <Text style={st.maly}>• {r.etapI === "podokreg" ? `Etap I (${r.nazwaEtapuI}) w podokręgach — potem etap wojewódzki: ${r.rundyII.join(" → ")}` : `Jedna drabinka województwa (${r.nazwaEtapuI}), potem ${r.rundyII.join(" → ")}`}</Text>
              <Text style={st.maly}>• Remis: {r.dogI ? "dogrywka 2×15, potem karne" : "od razu rzuty karne"} w etapie I; w etapie II {r.dogIIod >= 99 ? "od razu karne" : r.dogIIod === 0 ? "dogrywka i karne" : `dogrywka od rundy „${r.rundyII[r.dogIIod]}”`}. Gospodarz — drużyna z niższej klasy.</Text>
              {kl && <Text style={st.maly}>• Twoja klasa: {nazwa(kl)} — {r.obow.includes(kl) ? "udział obowiązkowy" : "udział dobrowolny"}.</Text>}
              {moznaWycofacZgloszenie(s) && (
                <Pressable onPress={() => potwierdz("Wycofać zgłoszenie do pucharu? Drużyna nie zagra w tej edycji.", () => { wycofajZgloszenie(s); odswiez?.(); }, "Wycofaj")} style={[st.przyciskMaly, { marginTop: 6, alignSelf: "flex-start", minHeight: 40, justifyContent: "center", borderColor: K.czerwony }]}>
                  <Text style={st.przyciskMalyTekst}>Wycofaj zgłoszenie (przed pierwszym meczem)</Text>
                </Pressable>
              )}
            </View>
          );
        })()}
        {p.faza === "glowny" && (
          <Text style={[st.maly, { marginTop: 6 }]}>
            {p.zdobywcaRegion === s.mojKlub
              ? `Jako zdobywca ${pucharRegion(s).gen} gracie teraz w głównym Pucharze Polski!`
              : "Grasz główny Puchar Polski."}
          </Text>
        )}
        {p.faza === "odpadl" && <Text style={[st.maly, { marginTop: 6 }]}>Odpadliście w tym sezonie. Spróbujecie w następnym.</Text>}
        {p.faza === "zdobyty" && <Text style={[st.maly, { marginTop: 6 }]}>🏆 Puchar Polski zdobyty! Największy sukces w historii klubu.</Text>}
      </View>

      {wPucharze && p.przeciwnik && (
        <Pressable onPress={() => { const n = p.najblizszy; const u = n && n.rywal === p.przeciwnik ? n.uSiebie : true; setKarta(p.ostatniMecz ? kartaPucharu(s, { dom: p.ostatniMecz.dom, gosc: p.ostatniMecz.gosc, wynik: `${p.ostatniMecz.gd}:${p.ostatniMecz.gg}` }, p.nazwaRundy) : { dom: u ? s.mojKlub : p.przeciwnik!, gosc: u ? p.przeciwnik! : s.mojKlub, rozgrywki: p.nazwaRundy }); }} style={[st.karta, st.wiersz]}>
          <Herb klub={s.kluby[p.przeciwnik]} rozmiar={36} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={st.maly}>{p.ostatniMecz ? "Ostatni rywal" : "Rywal"}</Text>
            <Text style={st.tekst}>{s.kluby[p.przeciwnik].nazwa}</Text>
            <Text style={st.maly}>{s.kluby[p.przeciwnik].pozaLiga ? "drużyna spoza lig" : nazwaLigi(s.ligi[s.kluby[p.przeciwnik].poziom - 1]?.nazwa)}</Text>
          </View>
          <Text style={[st.tekst, { color: M.akcent }]}>›</Text>
        </Pressable>
      )}

      {p.ostatniMecz && <Relacja s={s} w={p.ostatniMecz} />}

      <Pressable onPress={() => setKraj(true)} accessibilityRole="button" style={[st.karta, st.wiersz, { gap: 10, alignItems: "center", borderColor: M.akcent, borderWidth: 1 }]}>
        <LogoLigi nazwa="Puchar Polski" rozmiar={28} plakietka />
        <View style={{ flex: 1 }}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>🇵🇱 Puchary w całej Polsce</Text>
          <Text style={st.maly}>16 × PP ZPN, STS Puchar Polski, Superpuchar — drabinki, terminy, regulaminy, archiwum zdobywców</Text>
        </View>
        <Text style={[st.tekst, { color: M.akcent }]}>›</Text>
      </Pressable>
      <PucharyKraju s={s} widoczny={kraj} onClose={() => setKraj(false)} />
      <Drabinka s={s} otworz={setKarta} />
      <PelnaDrabinka s={s} otworz={setKarta} />
      <KartaMeczu s={s} mecz={karta} onClose={() => setKarta(null)} />

      <View style={st.karta}>
        <Text style={st.naglowek}>Jak to działa</Text>
        <Text style={st.maly}>• Rundy pucharu rozgrywają się co kilka kolejek — mecz pucharowy pojawia się w kalendarzu i rozgrywasz go przyciskiem „Dalej” (albo na żywo).</Text>
        <Text style={st.maly}>• Jeden mecz; przy remisie dogrywka 2×15 i/lub rzuty karne — zgodnie z regulaminem danego etapu (wyżej). Przegrana = koniec w tym sezonie.</Text>
        <Text style={st.maly}>• Nagrody wg regulaminów: STS Puchar Polski płaci za etap, na którym klub odpadł (I runda 15 tys., 1/16 45 tys., 1/8 90 tys., ćwierćfinał 190 tys., półfinał 380 tys., finalista 1 mln, zdobywca 5 mln zł netto + puchar i 40 medali). Puchar ZPN: zdobywca {zl(premiePucharuWoj(s).zwyciezca)}, finalista {zl(premiePucharuWoj(s).finalista)} (środki PZPN){premiePucharuWoj(s).polfinalista ? `, półfinaliści ${zl(premiePucharuWoj(s).polfinalista)}` : ""} — za samo przejście rundy nie ma premii.</Text>
      </View>
    </ScrollView>
  );
}
