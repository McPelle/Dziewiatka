// Arkusz plansz sesji 7 (jedne rozgrywki = jeden obraz 800×800 pt, DPR 2 → 1600×1600): PRAWDZIWE komponenty
// ui/transmisja/plansze/WarstwaPlanszTV na prawdziwym meczu (scenariusze.ts), zamrożone w fazie „trzymaj”, na tle belki wyniku.
// Adres: podglad7.html#<id scenariusza>. Plansza, której realizacja nie ma (kompletPlansz = „brak”), ma podpis „brak w tej realizacji”.
import { barwyKlubu } from "../../src/data/barwy";
import { BelkaHalowaTV } from "../../src/ui/transmisja/hala/BelkaHalowaTV";
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Text, View } from "react-native";
import { SCENARIUSZE, dograj, przygotujScen, type MeczScen } from "./scenariusze";
import type { MeczLive } from "../../src/engine/meczNaZywo";
import { BelkaRozgrywek } from "../../src/ui/realizm/OprawaTV";
import { NAPISY_SYTUACJI, belkaStrzaluTV, kompletPlanszProfilu, kontuzjeTV, osobaPlanszy, ostrzezeniaKartekTV, zawodnikMeczuTV, type KompletPlansz } from "../../src/engine/realizmMeczu/planszeTV";
import { BelkaStrzaluTV, NapisSytuacjiTV, OstrzezenieKartkiTV, PlanszaKontuzjiTV, PlanszaZdarzeniaTV, TOP_PRZY_KARNYCH, ZawodnikMeczuPlanszaTV, stylPlansz, type StylPlansz } from "../../src/ui/transmisja/plansze/WarstwaPlanszTV";
import { wczytajSedziowUefa } from "../../src/engine/generatorSedziow/uefa";

const klon = <T,>(x: T): T => { try { return structuredClone(x); } catch { return JSON.parse(JSON.stringify(x)); } };
const FW = 390, FH = 219;

function Kadr({ children }: { children?: ReactNode }) {
  return (
    <View style={{ width: FW, height: FH, overflow: "hidden", backgroundColor: "#2f7a35", ...({ backgroundImage: "linear-gradient(180deg, #1b2430 0%, #2a3140 24%, #3c4a3a 25%, #2f7a35 26%, #2f7a35 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 40px, transparent 40px 80px)" } as object) }}>
      <View style={{ position: "absolute", left: "6%", right: "6%", top: "55%", height: 1.5, backgroundColor: "rgba(255,255,255,0.5)" }} />
      <View style={{ position: "absolute", left: FW / 2 - 30, top: FH * 0.55 - 30, width: 60, height: 60, borderRadius: 30, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.45)" }} />
      {children}
    </View>);
}
const POZ = { gora: { position: "absolute" as const, left: 8, top: 54 }, dol: { position: "absolute" as const, right: 8, bottom: 26, alignItems: "flex-end" as const }, srodek: { position: "absolute" as const, left: 0, right: 0, top: "22%" as const, alignItems: "center" as const } };

type Dane = MeczScen & { st: StylPlansz; kp: KompletPlansz; mLive: MeczLive };

function Pole({ tytul, brak, przyklad, children }: { tytul: string; brak?: boolean; przyklad?: boolean; children?: ReactNode }) {
  return (
    <View style={{ width: FW }}>
      <Text style={{ color: brak ? "#ff9b9b" : "#9fb4c8", fontSize: 10.5, fontWeight: "800", marginBottom: 3, fontFamily: "system-ui" }} numberOfLines={1}>{tytul}{brak ? " — brak w tej realizacji" : przyklad ? " (przykład)" : ""}</Text>
      {children}
    </View>);
}

function Arkusz({ d }: { d: Dane }) {
  const { s, m, o, st, kp, mLive } = d;
  const belka = <BelkaRozgrywek s={s} m={mLive} o={o} />;
  const kont = kontuzjeTV(s, m)[0];
  const ost = ostrzezeniaKartekTV(s, m)[0];
  const xi = m.dom.start;
  const osK = kont?.osoba ?? osobaPlanszy(s, m, xi[6])!;
  const osO = ost?.osoba ?? osobaPlanszy(s, m, m.gosc.start[4])!;
  const strz = m.gole.find((g) => g.typ !== "samoboj")?.strzelec ?? xi[xi.length - 1];
  const bs = belkaStrzaluTV(s, m, strz, 3, 2)!;
  const zm = zawodnikMeczuTV(s, m)!;
  return (
    <View style={{ width: 800, height: 800, padding: 8, backgroundColor: "#0b1420" }}>
      <Text style={{ color: "#fff", fontSize: 15, fontWeight: "900", fontFamily: "system-ui" }} numberOfLines={1}>{d.sc.tytul}</Text>
      <Text style={{ color: "#9fb4c8", fontSize: 10, fontFamily: "system-ui", marginBottom: 6 }} numberOfLines={1}>{o.nazwa} · {o.faza} · {st.p.opis} · realizacja: {o.realizacja}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 4, rowGap: 8, width: 784 }}>
        <Pole tytul="Napis sytuacji pod belką: SPALONY" brak={kp.napisSytuacji === "brak"}>
          <Kadr>{belka}{kp.napisSytuacji !== "brak" && <View style={POZ.gora}><NapisSytuacjiTV st={st} tekst={NAPISY_SYTUACJI.spalony} zamroz /></View>}</Kadr></Pole>
        <Pole tytul="Koniec meczu: KONIEC MECZU" brak={kp.napisSytuacji === "brak"}>
          <Kadr><BelkaRozgrywek s={s} m={m} o={o} />{kp.napisSytuacji !== "brak" && <View style={m.karne ? { ...POZ.gora, top: TOP_PRZY_KARNYCH } : POZ.gora}><NapisSytuacjiTV st={st} tekst={NAPISY_SYTUACJI.koniec} zamroz /></View>}</Kadr></Pole>
        <Pole tytul={`Kontuzja (${kp.kontuzja === "pelna" ? "pełna" : "prosta"})`} brak={kp.kontuzja === "brak"} przyklad={!kont}>
          <Kadr>{belka}{kp.kontuzja !== "brak" && <View style={POZ.dol}><PlanszaKontuzjiTV s={s} st={st} osoba={osK} min={kont?.min ?? "58'"} opis={kont?.opis} szer={FW} prosta={kp.kontuzja === "prosta"} zamroz /></View>}</Kadr></Pole>
        <Pole tytul="Ostrzeżenie po pierwszej żółtej kartce" brak={kp.ostrzezenieKartki === "brak"} przyklad={!ost}>
          <Kadr>{belka}{kp.ostrzezenieKartki !== "brak" && <View style={POZ.gora}><OstrzezenieKartkiTV st={st} osoba={osO} tekst="KOLEJNA ŻÓŁTA KARTKA = CZERWONA" szer={FW} zamroz /></View>}</Kadr></Pole>
        <Pole tytul="Belka strzału (liczby strzałów: przykład ze sceny 3D)" brak={kp.strzal === "brak"}>
          <Kadr>{belka}{kp.strzal !== "brak" && <View style={POZ.dol}><BelkaStrzaluTV s={s} st={st} osoba={bs.osoba} strzaly={bs.strzaly} celne={bs.celne} gole={bs.gole} szer={FW} zamroz /></View>}</Kadr></Pole>
        <Pole tytul="Zawodnik meczu (najwyższa ocena)" brak={kp.zawodnikMeczu === "brak"}>
          <Kadr>{kp.zawodnikMeczu !== "brak" && zm && <View style={POZ.srodek}><ZawodnikMeczuPlanszaTV s={s} st={st} osoba={zm.osoba} ocena={zm.ocena} gole={zm.gole} asysty={zm.asysty} szer={FW} zamroz /></View>}</Kadr></Pole>
      </View>
      <Text style={{ color: "#6f8399", fontSize: 9.5, fontFamily: "system-ui", marginTop: 8 }} numberOfLines={2}>
        {(["pelna", "prosta", "brak"] as const).map((w) => `${w === "pelna" ? "Pełne" : w === "prosta" ? "Proste" : "Brak"}: ${Object.entries(kp).filter(([, v]) => v === w).map(([k]) => k).join(", ") || "—"}`).join("   ·   ")}
      </Text>
    </View>);
}

/** Tryb poziomy (#id:poziom:<plansza>): jeden kadr meczu 800×367 pt (DPR 2 → 1600×734, proporcje iPhone 17 Pro Max w poziomie,
 *  §7 WSPOLNE_ZASADY), belka wyniku + plansza; strefy HUD sesji 4 (gałka, przyciski, mini-mapa) zaznaczone obrysem. */
function Poziom({ d, plansza, klatka, rozm }: { d: Dane; plansza: string; klatka?: number; rozm?: [number, number] }) {
  const { s, m, o, st, mLive } = d; const [W, H] = rozm ?? [800, 367]; // rozm — ekran telefonu w poziomie (SE2 667×375, XR 896×414, Pro Max 956×440)
  const zm = zawodnikMeczuTV(s, m)!; const strz = m.gole.find((g) => g.typ !== "samoboj")?.strzelec;
  const os = strz ? osobaPlanszy(s, m, strz)! : osobaPlanszy(s, m, m.dom.start[9])!;
  const strefa = (st0: object) => <View style={[{ position: "absolute", borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.35)" }, st0]} />;
  return (
    <View style={{ width: W, height: H, overflow: "hidden", backgroundColor: "#2f7a35", ...({ backgroundImage: "linear-gradient(180deg, #1b2430 0%, #2a3140 22%, #3c4a3a 23%, #2f7a35 24%, #2f7a35 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 60px, transparent 60px 120px)" } as object) }}>
      {strefa({ left: 0, bottom: 0, width: W * 0.45, height: H * 0.55 })}{strefa({ right: 0, bottom: 0, width: 290 * 0.84, height: 300 * 0.84 })}{strefa({ left: W / 2 - 55, bottom: 0, width: 110, height: 72 })}
      {plansza !== "hala" && plansza !== "plaza" ? <BelkaRozgrywek s={s} m={plansza === "gol" ? m : mLive} o={o} wynik={plansza === "gol" && !(m.gd + m.gg) ? [1, 0] : undefined} /> : (() => {
        // podgląd belki hali/plaży (dane przykładowe w kształcie TablicaTV sesji 3; kluby ze scenariusza — tylko herby i skróty)
        const ka = s.kluby[m.dom.klubId], kb = s.kluby[m.gosc.klubId], sk = (k: typeof ka) => (k?.skrot ?? k?.nazwa ?? "").slice(0, 3).toUpperCase();
        const t = plansza === "hala" ? { dysc: "futsal" as const, a: sk(ka), b: sk(kb), ga: 3, gb: 2, okres: "2. połowa", czas: "14:37", faule: [3, 6] as [number, number], timeout: [true, false] as [boolean, boolean] }
          : { dysc: "plaza" as const, a: sk(ka), b: sk(kb), ga: 5, gb: 4, okres: "3. tercja", czas: "08:12" };
        return <BelkaHalowaTV t={t} klubA={ka} klubB={kb} kolA={barwyKlubu(ka?.nazwa ?? "")[0]} kolB={barwyKlubu(kb?.nazwa ?? "")[0]} />; })()}
      {plansza === "spalony" && <View style={{ position: "absolute", left: 8, top: 54 }}><NapisSytuacjiTV st={st} tekst={NAPISY_SYTUACJI.spalony} zamroz /></View>}
      {plansza === "gol" && <PlanszaZdarzeniaTV s={s} o={o} st={st} zdarzenie="gol" podpis={o.krotka} m={m} osoba={os} min={`${m.gole.find((g) => g.strzelec === os.id)?.min ?? 27}'`} wynik={m.gd + m.gg ? [m.gd, m.gg] : [1, 0]} W={W} H={H} zamroz={klatka ?? 0.5} />}
      {plansza === "faul" && <PlanszaZdarzeniaTV s={s} o={o} st={st} zdarzenie="faul" W={W} H={H} zamroz={klatka ?? 0.5} />}
      {plansza === "zawodnik" && zm && <View style={{ position: "absolute", left: 0, right: 0, top: "24%", alignItems: "center" }}><ZawodnikMeczuPlanszaTV s={s} st={st} osoba={zm.osoba} ocena={zm.ocena} gole={zm.gole} asysty={zm.asysty} szer={W} zamroz /></View>}
    </View>);
}

function Podglad() {
  const [id0, tryb, plansza, kl, rz] = (location.hash.slice(1) || "ekstraklasa").split(":"); const id = id0;
  const sc = SCENARIUSZE.find((x) => x.id === id) ?? SCENARIUSZE[0];
  const [d, setD] = useState<Dane | null>(null); const [blad, setBlad] = useState("");
  useEffect(() => {
    (async () => {
      await wczytajSedziowUefa().catch(() => undefined);
      // stałe ziarno (jak testy gry: scripts/testy-gry/srodowisko.ustawZiarno) — ten sam mecz przy każdym wczytaniu, więc klatki
      // jednej animacji pokazują tego samego strzelca i wynik; po przygotowaniu przywracamy Math.random
      const los0 = Math.random; let x = 4242 ^ [...sc.id].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261);
      Math.random = () => { x |= 0; x = (x + 0x6d2b79f5) | 0; let q = Math.imul(x ^ (x >>> 15), 1 | x); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      let r: Awaited<ReturnType<typeof przygotujScen>>, mLive: MeczLive;
      try { r = await przygotujScen(sc); dograj(r, "live"); mLive = klon(r.m); dograj(r, "koniec"); } finally { Math.random = los0; }
      const st = stylPlansz(r.s, r.m, r.o); const kp = kompletPlanszProfilu(st.p);
      setD({ ...r, st, kp, mLive });
      (window as unknown as { __GOTOWE: boolean }).__GOTOWE = true;
    })().catch((e) => { setBlad(String(e?.stack ?? e)); (window as unknown as { __GOTOWE: boolean }).__GOTOWE = true; });
  }, []);
  if (blad) return <Text style={{ color: "#f88", padding: 10 }}>{blad}</Text>;
  if (!d) return <Text style={{ color: "#9fb4c8", padding: 10 }}>…</Text>;
  if (tryb === "poziom") return <Poziom d={d} plansza={plansza ?? "spalony"} klatka={kl != null && kl !== "" ? Number(kl) : undefined} rozm={rz ? (rz.split("x").map(Number) as [number, number]) : undefined} />;
  return <Arkusz d={d} />;
}
(window as unknown as { __SCEN: string[] }).__SCEN = SCENARIUSZE.map((x) => x.id);
import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";
import { wczytajDaneLeniwe } from "../../src/engine/daneLeniwe";
import { wczytajFlagiKibicow } from "../../src/engine/flagiRealne";
import { przygotujUefa } from "../../src/engine/generatorPucharowEuropejskich/most";
import { wczytajDaneRynkuUefa } from "../../src/engine/klubyUefa/rynek";
// dane gry jak ui/zapis.ts → wczytajDaneGry (bez importu zapisu — pamięć przeglądarki zbędna w arkuszu)
Promise.all([wczytajPrzynaleznosc(), wczytajFlagiKibicow(), przygotujUefa(), wczytajDaneRynkuUefa(), wczytajDaneLeniwe()]).catch((e) => console.error(e)).finally(() => createRoot(document.getElementById("root")!).render(<Podglad />));
