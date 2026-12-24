// Arkusz grafik transmisji TV jednego meczu (bez builda gry): esbuild + react-native-web renderuje PRAWDZIWE komponenty
// (src/ui/realizm/oprawaTV/*, OprawaTV.tsx) na prawdziwym stanie gry (scenariusze.ts). Adres: podglad.html#<id>[:poziomo].
// Kolejność jak w transmisji: zapowiedź → skład gospodarzy → skład gości → rezerwowi → sędziowie → belka wyniku na żywo →
// gol (po powtórce) → kartka → zmiana z tablicą sędziego → VAR (sprawdzanie / decyzja) → doliczony → stinger powtórki →
// przerwa ze statystykami → koniec ze statystykami. Element, którego realizacja nie ma, ma podpis „— brak w tej realizacji”.
// Grafiki zamrożone w fazie „trzymaj” (prop `zamroz`), plansze bez animacji wejścia (`animuj={false}`).
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Text, View } from "react-native";
import { SCENARIUSZE, dograj, przygotujScen, type MeczScen } from "./scenariusze";
import { planszaSedziowTV, planszaSkladuTV, profilOprawyTV, statystykiTV, zdarzeniaTV, type GrafikaZdarzenia, type PlanszaSkladuTV, type ProfilOprawyTV } from "../../src/engine/realizmMeczu/oprawaTV";
import type { MeczLive } from "../../src/engine/meczNaZywo";
import { BelkaRozgrywek, PlanszaSkladowLigi, PlanszaWynikuTV } from "../../src/ui/realizm/OprawaTV";
import { DolnaBelkaTV, PlanszaRezerwowychTV, PlanszaSedziowTVKarta, StingerTV, TablicaSedziegoTV, VarTV, ZapowiedzMeczuTV } from "../../src/ui/realizm/oprawaTV/ElementyTV";
import { PlanszaListySkladowTV, PlanszaSkladuTV as PlanszaSkladu } from "../../src/ui/realizm/oprawaTV/PlanszaSkladuTV";
import { dobierzStroje } from "../../src/ui/strojeDane";
import { SekwencjaPrzedmeczowaTV } from "../../src/ui/realizm/oprawaTV/SekwencjaPrzedmeczowaTV";
import { wczytajSedziowUefa } from "../../src/engine/generatorSedziow/uefa";

const klon = <T,>(x: T): T => { try { return structuredClone(x); } catch { return JSON.parse(JSON.stringify(x)); } };

/** Umowne „ujęcie z kamery” (wektor, bez zdjęć): trybuna, murawa w pasy, linie. */
function Kadr({ W, H, children }: { W: number; H: number; children?: ReactNode }) {
  return (
    <View style={{ width: W, height: H, overflow: "hidden", backgroundColor: "#2f7a35", ...({ backgroundImage: "linear-gradient(180deg, #1b2430 0%, #2a3140 24%, #3c4a3a 25%, #2f7a35 26%, #2f7a35 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 40px, transparent 40px 80px)" } as object) }}>
      <View style={{ position: "absolute", left: "6%", right: "6%", top: "55%", height: 1.5, backgroundColor: "rgba(255,255,255,0.5)" }} />
      <View style={{ position: "absolute", left: W / 2 - 32, top: H * 0.55 - 32, width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.45)" }} />
      {children}
    </View>);
}
const Podpis = ({ t, brak }: { t: string; brak?: boolean }) => <Text style={{ color: brak ? "#ff9b9b" : "#9fb4c8", fontSize: 11, fontWeight: "800", marginTop: 14, marginBottom: 5, fontFamily: "system-ui" }}>{t}{brak ? " — brak w tej realizacji" : ""}</Text>;

type Dane = MeczScen & { p: ProfilOprawyTV; pl: [PlanszaSkladuTV, PlanszaSkladuTV]; mStart: MeczLive; mLive: MeczLive; mPrz: MeczLive; zd: GrafikaZdarzenia[]; przyklad: Set<string> };

/** Brakujące w rozegranym meczu zdarzenie (np. bez kartki) — przykład z prawdziwych zawodników tego meczu (podpis „przykład”). */
function uzupelnij(d: MeczScen, p: ProfilOprawyTV, zd: GrafikaZdarzenia[], pl: [PlanszaSkladuTV, PlanszaSkladuTV]): { zd: GrafikaZdarzenia[]; przyklad: Set<string> } {
  const out = [...zd]; const przyklad = new Set<string>(); const [a, b] = pl; const x = a.xi[a.xi.length - 1], y = a.xi[5], r = a.rezerwowi[0];
  if (p.gol !== "brak" && !out.some((g) => g.typ === "gol")) { out.push({ typ: "gol", klucz: "gol:p", strona: "dom", klubId: a.klubId, nr: x.nr, imie: x.imie, nazwisko: x.nazwisko, min: "27'", rodzaj: "gol", wMeczu: 1, wSezonie: p.golSezon ? 4 : undefined, wynik: [1, 0] }); przyklad.add("gol"); }
  if (p.kartka !== "brak" && !out.some((g) => g.typ === "kartka")) { const z = b.xi[3]; out.push({ typ: "kartka", klucz: "kartka:p", strona: "gosc", klubId: b.klubId, nr: z.nr, imie: z.imie, nazwisko: z.nazwisko, min: "38'", kolor: "zolta", powod: "faul taktyczny" }); przyklad.add("kartka"); }
  if (p.zmiana !== "brak" && !out.some((g) => g.typ === "zmiana") && r) { out.push({ typ: "zmiana", klucz: "zmiana:p", strona: "dom", klubId: a.klubId, min: "61'", wchodzi: { nr: r.nr, imie: r.imie, nazwisko: r.nazwisko }, schodzi: { nr: y.nr, imie: y.imie, nazwisko: y.nazwisko }, kontuzja: false, ktora: 1, limit: d.m.zasady?.limit && d.m.zasady.limit < 99 ? d.m.zasady.limit : undefined }); przyklad.add("zmiana"); }
  if (p.var && !out.some((g) => g.typ === "var")) { out.push({ typ: "var", klucz: "var:p", etap: "decyzja", incydent: "MOŻLIWY SPALONY", decyzja: "GOL NIEUZNANY" }); przyklad.add("var"); }
  if (p.doliczony !== "brak" && !out.some((g) => g.typ === "doliczony")) { out.push({ typ: "doliczony", klucz: "dol:p", minuty: 4, polowa: 2 }); przyklad.add("doliczony"); }
  return { zd: out, przyklad };
}

function Arkusz({ d, W }: { d: Dane; W: number }) {
  const { s, m, o, p, pl, mLive, mPrz, zd, przyklad } = d;
  const H = Math.round(W * 0.5625);
  const stroje = dobierzStroje(s.kluby[m.dom.klubId], s.kluby[m.gosc.klubId], "dom");
  const kit = (x: "dom" | "gosc") => ({ pole: stroje[x].pole, br: stroje[x].br });
  const sd = p.planszaSedziow ? planszaSedziowTV(s, m, o) : null;
  const pierwszy = <T extends GrafikaZdarzenia["typ"]>(t: T) => zd.find((g) => g.typ === t) as Extract<GrafikaZdarzenia, { typ: T }> | undefined;
  const gol = pierwszy("gol"), kartka = pierwszy("kartka"), zmiana = pierwszy("zmiana"), vr = pierwszy("var"), dol = pierwszy("doliczony");
  const pr = (t: string) => (przyklad.has(t) ? " (przykład — w rozegranym meczu nie było)" : "");
  const Hplansza = Math.round(W > 600 ? W * 0.44 : W * 1.9); // pion: plansza zajmuje górę ekranu; poziom: wysokość ekranu 390
  return (
    <View style={{ width: W, padding: 0 }}>
      <Text style={{ color: "#fff", fontSize: 14, fontWeight: "900", padding: 8, fontFamily: "system-ui" }}>{d.sc.tytul}</Text>
      <Text style={{ color: "#9fb4c8", fontSize: 10.5, paddingHorizontal: 8, fontFamily: "system-ui" }}>{p.opis} · realizacja: {o.realizacja} · plansza składu: {p.planszaSkladu} · zegar: {p.zegar} · przejście: {p.przejscie}{p.jubileusz ? ` · ${p.jubileusz}` : ""}</Text>
      <View style={{ paddingHorizontal: 8 }}>
        <Podpis t="1. Zapowiedź meczu" brak={p.otwarcie === "brak"} />
        {p.otwarcie !== "brak" && <ZapowiedzMeczuTV s={s} m={m} o={o} p={p} szer={Math.min(W - 16, 560)} sedzia={d.sedzia} />}
        {(p.planszaSkladu === "polEkranu" || p.planszaSkladu === "pelnyEkran") ? <>
          <Podpis t={`2. Skład gospodarzy (${p.planszaSkladu === "polEkranu" ? "pół ekranu" : "pełny ekran"})`} />
          <View style={{ paddingVertical: 8, backgroundColor: "#04070d" }}><PlanszaSkladu s={s} o={o} p={p} pl={pl[0]} szer={W - 16} wys={Hplansza} kit={kit("dom")} animuj={false} /></View>
          <Podpis t="3. Skład gości" />
          <View style={{ paddingVertical: 8, backgroundColor: "#04070d" }}><PlanszaSkladu s={s} o={o} p={p} pl={pl[1]} szer={W - 16} wys={Hplansza} kit={kit("gosc")} animuj={false} /></View>
        </> : p.planszaSkladu === "lista" ? <><Podpis t="2–3. Składy (lista streamu)" /><PlanszaListySkladowTV s={s} o={o} p={p} pl={pl} szer={W - 16} animuj={false} /></> : <Podpis t="2–3. Plansza składów" brak />}
        <Podpis t="4. Rezerwowi i trenerzy" brak={!p.planszaRezerwowych} />
        {p.planszaRezerwowych && <PlanszaRezerwowychTV s={s} o={o} p={p} pl={pl} szer={W - 16} />}
        <Podpis t="5. Sędziowie" brak={!sd} />
        {sd && <PlanszaSedziowTVKarta o={o} p={p} sd={sd} szer={W - 16} />}
        <Podpis t="6. Belka wyniku na żywo (zegar, doliczony, karne)" />
        <Kadr W={W - 16} H={H}><BelkaRozgrywek s={s} m={mLive} o={o} /></Kadr>
        <Podpis t={`7. Gol i strzelec — po powtórce${pr("gol")}`} brak={!gol} />
        {gol && <Kadr W={W - 16} H={H}><BelkaRozgrywek s={s} m={mLive} o={o} /><DolnaBelkaTV s={s} o={o} p={p} g={gol} szer={W - 16} zamroz /></Kadr>}
        <Podpis t={`8. Kartka${pr("kartka")}`} brak={!kartka} />
        {kartka && <Kadr W={W - 16} H={H}><BelkaRozgrywek s={s} m={mLive} o={o} /><DolnaBelkaTV s={s} o={o} p={p} g={kartka} szer={W - 16} zamroz /></Kadr>}
        <Podpis t={`9. Zmiana${p.tablicaSedziego === "elektroniczna" ? " + tablica sędziego technicznego" : ""}${pr("zmiana")}`} brak={!zmiana} />
        {zmiana && <Kadr W={W - 16} H={H}><BelkaRozgrywek s={s} m={mLive} o={o} /><DolnaBelkaTV s={s} o={o} p={p} g={zmiana} szer={W - 16} zamroz />
          {p.tablicaSedziego === "elektroniczna" && <TablicaSedziegoTV o={o} wiersze={[{ tekst: String(zmiana.schodzi.nr ?? "–"), kolor: "#ff2a2a" }, { tekst: String(zmiana.wchodzi.nr ?? "–"), kolor: "#2bff6a" }]} zamroz />}</Kadr>}
        <Podpis t={`10. VAR — sprawdzanie → decyzja${pr("var")}`} brak={!vr} />
        {vr && <View style={{ gap: 4 }}>
          <Kadr W={W - 16} H={Math.round(H * 0.42)}><BelkaRozgrywek s={s} m={mLive} o={o} /><VarTV o={o} p={p} g={vr} zamroz="sprawdzanie" /></Kadr>
          <Kadr W={W - 16} H={Math.round(H * 0.42)}><BelkaRozgrywek s={s} m={mLive} o={o} /><VarTV o={o} p={p} g={vr} zamroz="decyzja" /></Kadr></View>}
        <Podpis t={`11. Doliczony czas${pr("doliczony")}`} brak={!dol} />
        {dol && <Kadr W={W - 16} H={Math.round(H * 0.6)}><BelkaRozgrywek s={s} m={mLive} o={o} />{p.tablicaSedziego === "elektroniczna" ? <TablicaSedziegoTV o={o} wiersze={[{ tekst: `+${dol.minuty}`, kolor: "#ffffff" }]} zamroz /> : <Text style={{ position: "absolute", left: 8, bottom: 20, color: "#fff", backgroundColor: "rgba(0,0,0,0.7)", paddingHorizontal: 8, paddingVertical: 3, fontWeight: "800", fontSize: 12 }}>DOLICZONY CZAS: +{dol.minuty}</Text>}</Kadr>}
        <Podpis t={`12. Przejście / stinger powtórki (${p.przejscie})`} brak={p.planszaSkladu === "brak"} />
        {p.planszaSkladu !== "brak" && <Kadr W={W - 16} H={H}><StingerTV o={o} p={p} W={W - 16} H={H} napis={p.napisPowtorki ? "⟲ POWTÓRKA" : undefined} zamroz={0.5} /></Kadr>}
        <Podpis t="13. Przerwa — wynik i statystyki" brak={!o.elementy.planszaWyniku} />
        {o.elementy.planszaWyniku && <PlanszaWynikuTV s={s} m={mPrz} o={o} etap="przerwa" />}
        <Podpis t="14. Koniec meczu — wynik, strzelcy, statystyki, zawodnik meczu" brak={!o.elementy.planszaWyniku} />
        {o.elementy.planszaWyniku && <PlanszaWynikuTV s={s} m={m} o={o} etap="koniec" />}
        <Podpis t="15. Składy pod obrazem (ekran meczu)" brak={!o.elementy.skladyGraficzne} />
        {o.elementy.skladyGraficzne && <PlanszaSkladowLigi s={s} m={m} o={o} />}
        <View style={{ height: 20 }} />
      </View>
    </View>);
}

function Podglad() {
  const [id, orient] = (location.hash.slice(1) || "ekstraklasa").split(":"); // #id[:poziomo][:sekwencja]
  const sc = SCENARIUSZE.find((x) => x.id === id) ?? SCENARIUSZE[0];
  const [d, setD] = useState<Dane | null>(null); const [blad, setBlad] = useState("");
  useEffect(() => {
    (async () => {
      await wczytajSedziowUefa().catch(() => undefined);
      const r = await przygotujScen(sc); const p = profilOprawyTV(r.o, r.s.sezon);
      const pl: [PlanszaSkladuTV, PlanszaSkladuTV] = [planszaSkladuTV(r.s, r.m, "dom", r.o, p), planszaSkladuTV(r.s, r.m, "gosc", r.o, p)];
      const mStart = klon(r.m);
      dograj(r, "przerwa"); const mPrz = klon(r.m);
      dograj(r, "live"); const mLive = klon(r.m);
      dograj(r, "koniec");
      const u = uzupelnij(r, p, zdarzeniaTV(r.s, r.m, r.o, p), pl);
      statystykiTV(r.s, r.m, p, "koniec");
      setD({ ...r, p, pl, mStart, mLive, mPrz, ...u });
      (window as unknown as { __GOTOWE: boolean }).__GOTOWE = true;
    })().catch((e) => { setBlad(String(e?.stack ?? e)); (window as unknown as { __GOTOWE: boolean }).__GOTOWE = true; });
  }, []);
  if (blad) return <Text style={{ color: "#f88", padding: 10 }}>{blad}</Text>;
  if (!d) return <Text style={{ color: "#9fb4c8", padding: 10 }}>…</Text>;
  if (location.hash.includes(":sekwencja")) return <View style={{ flex: 1, backgroundColor: "#2f7a35" }}><SekwencjaPrzedmeczowaTV s={d.s} m={d.mStart} o={d.o} sedzia={d.sedzia} /></View>;
  return <View style={{ backgroundColor: "#0b1420", minHeight: "100%" as unknown as number }}><Arkusz d={d} W={orient === "poziomo" ? 844 : 390} /></View>;
}
(window as unknown as { __SCEN: string[] }).__SCEN = SCENARIUSZE.map((x) => x.id);
import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";
import { wczytajDaneLeniwe } from "../../src/engine/daneLeniwe";
import { wczytajFlagiKibicow } from "../../src/engine/flagiRealne";
import { przygotujUefa } from "../../src/engine/generatorPucharowEuropejskich/most";
import { wczytajDaneRynkuUefa } from "../../src/engine/klubyUefa/rynek";
// dane gry jak ui/zapis.ts → wczytajDaneGry (2.1.24: bez danych leniwych arkusz kończył się błędem „karieryStare nie są wczytane”)
Promise.all([wczytajPrzynaleznosc(), wczytajFlagiKibicow(), przygotujUefa(), wczytajDaneRynkuUefa(), wczytajDaneLeniwe()]).catch((e) => console.error(e)).finally(() => createRoot(document.getElementById("root")!).render(<Podglad />));
