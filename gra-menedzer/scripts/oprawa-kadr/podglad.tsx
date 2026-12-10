// Arkusz grafik transmisji TV meczu kadr (bez builda gry): esbuild + react-native-web renderuje PRAWDZIWE komponenty skórek kadr
// (src/ui/transmisja/kadry/KadryTV.tsx) na prawdziwym stanie gry ze scenariuszy (scripts/oprawa-kadr/scenariusze.ts — mecz zbudowany
// drogą „Obejrzyj” świata reprezentacji). Adres: podglad.html#<id>[:poziomo]. Kolejność jak w transmisji: otwarcie → zapowiedź →
// hymny (goście, potem gospodarze) → skład gospodarzy → skład gości → rezerwowi → sędziowie → belka na żywo → gol → kartka → zmiana
// (z tablicą sędziego technicznego) → VAR sprawdzanie / decyzja → doliczony → stinger powtórki → karne → przerwa → koniec.
// Zdarzenie, którego nie było w rozegranym meczu, budowane z prawdziwych zawodników tego meczu (podpis „przykład”).
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Text, View } from "react-native";
import { SCEN_KADR, dograj, przygotujKadry } from "./scenariusze";
import type { MeczScen } from "../oprawa-tv/scenariusze";
import { zdarzeniaTV, type GrafikaZdarzenia } from "../../src/engine/realizmMeczu/oprawaTV";
import type { MeczLive } from "../../src/engine/meczNaZywo";
import { TablicaSedziegoTV } from "../../src/ui/realizm/oprawaTV/ElementyTV";
import { BelkaKadr, KrokOtwarciaKadr, PasZdarzeniaKadr, StatystykiKadr, StingerKadr, VarKadr, krokiOtwarciaKadr, type KrokOtwarcia } from "../../src/ui/transmisja/kadry/KadryTV";
import { planszeKadr, profilKadr, skorkaMeczu, type PlanszaKadr } from "../../src/ui/transmisja/kadry/dane";
import type { ProfilOprawyTV } from "../../src/engine/realizmMeczu/oprawaTV";
import type { SkorkaKadr } from "../../src/ui/transmisja/kadry/skorki";
import { wczytajSedziowUefa } from "../../src/engine/generatorSedziow/uefa";
import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";

const klon = <T,>(x: T): T => { try { return structuredClone(x); } catch { return JSON.parse(JSON.stringify(x)); } };

/** Umowne „ujęcie z kamery” (wektor, bez zdjęć): trybuna, murawa w pasy, linia środkowa. */
function Kadr({ W, H, children }: { W: number; H: number; children?: ReactNode }) {
  return (
    <View style={{ width: W, height: H, overflow: "hidden", backgroundColor: "#2f7a35", ...({ backgroundImage: "linear-gradient(180deg, #1b2430 0%, #2a3140 24%, #3c4a3a 25%, #2f7a35 26%, #2f7a35 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 40px, transparent 40px 80px)" } as object) }}>
      <View style={{ position: "absolute", left: "6%", right: "6%", top: "55%", height: 1.5, backgroundColor: "rgba(255,255,255,0.5)" }} />
      <View style={{ position: "absolute", left: W / 2 - 32, top: H * 0.55 - 32, width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.45)" }} />
      {children}
    </View>);
}
const Podpis = ({ t }: { t: string }) => <Text style={{ color: "#9fb4c8", fontSize: 11, fontWeight: "800", marginTop: 14, marginBottom: 5, fontFamily: "system-ui" }}>{t}</Text>;
const NAZWA_KROKU: Record<KrokOtwarcia, string> = { otwarcie: "Otwarcie transmisji", zapowiedz: "Zapowiedź meczu", hymnGosci: "Hymn gości", hymnGosp: "Hymn gospodarzy",
  skladDom: "Skład gospodarzy", skladGosc: "Skład gości", rezerwowi: "Rezerwowi i selekcjonerzy", sedziowie: "Sędziowie" };

type Dane = MeczScen & { sk: SkorkaKadr; p: ProfilOprawyTV; pl: [PlanszaKadr, PlanszaKadr]; mLive: MeczLive; mPrz: MeczLive; mKarne: MeczLive; zd: GrafikaZdarzenia[]; przyklad: Set<string>; kroki: KrokOtwarcia[] };

/** Brakujące zdarzenia (np. mecz bez kartki) — z prawdziwych zawodników tego meczu. */
function uzupelnij(m: MeczLive, zd: GrafikaZdarzenia[], pl: [PlanszaKadr, PlanszaKadr]) {
  const out = [...zd]; const przyklad = new Set<string>(); const a = pl[0].pl, b = pl[1].pl; const x = a.xi[a.xi.length - 1], y = a.xi[5], r = a.rezerwowi[0];
  if (!out.some((g) => g.typ === "gol")) { out.push({ typ: "gol", klucz: "gol:p", strona: "dom", klubId: a.klubId, nr: x.nr, imie: x.imie, nazwisko: x.nazwisko, min: "27'", rodzaj: "gol", wMeczu: 1, wynik: [1, 0] }); przyklad.add("gol"); }
  if (!out.some((g) => g.typ === "kartka")) { const z = b.xi[3]; out.push({ typ: "kartka", klucz: "kartka:p", strona: "gosc", klubId: b.klubId, nr: z.nr, imie: z.imie, nazwisko: z.nazwisko, min: "38'", kolor: "zolta", powod: "faul taktyczny" }); przyklad.add("kartka"); }
  if (!out.some((g) => g.typ === "zmiana") && r) { out.push({ typ: "zmiana", klucz: "zmiana:p", strona: "dom", klubId: a.klubId, min: "61'", wchodzi: { nr: r.nr, imie: r.imie, nazwisko: r.nazwisko }, schodzi: { nr: y.nr, imie: y.imie, nazwisko: y.nazwisko }, kontuzja: false, ktora: 1, limit: m.zasady?.limit && m.zasady.limit < 99 ? m.zasady.limit : undefined }); przyklad.add("zmiana"); }
  if (!out.some((g) => g.typ === "var")) { out.push({ typ: "var", klucz: "var:p", etap: "decyzja", incydent: "MOŻLIWY SPALONY", decyzja: "GOL NIEUZNANY" }); przyklad.add("var"); }
  if (!out.some((g) => g.typ === "doliczony")) { out.push({ typ: "doliczony", klucz: "dol:p", minuty: 4, polowa: 2 }); przyklad.add("doliczony"); }
  return { zd: out, przyklad };
}
/** Seria rzutów karnych w toku (4:3 po 4. kolejce gości, gospodarze strzelają piąty) — na kopii końcowego stanu meczu. */
function zKarnymi(m: MeczLive): MeczLive {
  const k = klon(m); k.koniec = false; k.gg = k.gd; k.min = 120; k.polowa = 4;
  k.karne = { d: [true, true, false, true], g: [true, false, true, true], wykD: [...m.dom.start].reverse(), wykG: [...m.gosc.start].reverse(), pierwszy: "gosc" };
  return k;
}

function Arkusz({ d, W, poz }: { d: Dane; W: number; poz: boolean }) {
  const { s, m, o, sk, mLive, mPrz, mKarne, zd, przyklad, kroki } = d;
  const S = W - 16; const H = Math.round(S * 0.5625); const Hplansza = poz ? 390 - 16 : 844 - 40;
  const pierwszy = <T extends GrafikaZdarzenia["typ"]>(t: T) => zd.find((g) => g.typ === t) as Extract<GrafikaZdarzenia, { typ: T }> | undefined;
  const gol = pierwszy("gol"), kartka = pierwszy("kartka"), zmiana = pierwszy("zmiana"), vr = pierwszy("var"), dol = pierwszy("doliczony");
  const pr = (t: string) => (przyklad.has(t) ? " (przykład)" : "");
  const elektr = o.zasady.tablicaZmian === "elektroniczna";
  let n = 0; const nr = () => `${++n}. `;
  return (
    <View style={{ width: W }}>
      <Text style={{ color: "#fff", fontSize: 14, fontWeight: "900", padding: 8, fontFamily: "system-ui" }}>{d.sc.tytul}</Text>
      <Text style={{ color: "#9fb4c8", fontSize: 10.5, paddingHorizontal: 8, fontFamily: "system-ui" }}>{o.nazwa} · skórka: {sk.rodzina} ({sk.opis}) · pakiet: {sk.pakiet} · plansza: {sk.plansza.wariant} · belka: {sk.belka.ksztalt}</Text>
      <View style={{ paddingHorizontal: 8 }}>
        {kroki.map((k) => <View key={k}><Podpis t={nr() + NAZWA_KROKU[k]} /><View style={{ backgroundColor: "#04070d", paddingVertical: 6 }}><KrokOtwarciaKadr s={s} m={m} o={o} krok={k} szer={S} wys={k === "skladDom" || k === "skladGosc" ? Hplansza : Math.min(Hplansza, 520)} /></View></View>)}
        <Podpis t={nr() + "Belka wyniku na żywo"} />
        <Kadr W={S} H={Math.round(H * 0.5)}><BelkaKadr s={s} m={mLive} o={o} sk={sk} sekundy={17} /></Kadr>
        {gol && <><Podpis t={nr() + "Gol" + pr("gol")} /><Kadr W={S} H={H}><BelkaKadr s={s} m={mLive} o={o} sk={sk} sekundy={17} /><PasZdarzeniaKadr s={s} m={m} sk={sk} z={gol} szer={S} /></Kadr></>}
        {kartka && <><Podpis t={nr() + "Kartka" + pr("kartka")} /><Kadr W={S} H={H}><BelkaKadr s={s} m={mLive} o={o} sk={sk} sekundy={17} /><PasZdarzeniaKadr s={s} m={m} sk={sk} z={kartka} szer={S} /></Kadr></>}
        {zmiana && <><Podpis t={nr() + "Zmiana" + (elektr ? " + tablica sędziego technicznego" : "") + pr("zmiana")} /><Kadr W={S} H={H}><BelkaKadr s={s} m={mLive} o={o} sk={sk} sekundy={17} /><PasZdarzeniaKadr s={s} m={m} sk={sk} z={zmiana} szer={S} />
          {elektr && <TablicaSedziegoTV o={o} wiersze={[{ tekst: String(zmiana.schodzi.nr ?? "–"), kolor: "#ff2a2a" }, { tekst: String(zmiana.wchodzi.nr ?? "–"), kolor: "#2bff6a" }]} zamroz />}</Kadr></>}
        {vr && <><Podpis t={nr() + "VAR — sprawdzanie → decyzja" + pr("var")} /><View style={{ gap: 4 }}>
          <Kadr W={S} H={Math.round(H * 0.5)}><BelkaKadr s={s} m={mLive} o={o} sk={sk} sekundy={17} /><VarKadr sk={sk} incydent={vr.incydent} etap="sprawdzanie" /></Kadr>
          <Kadr W={S} H={Math.round(H * 0.5)}><BelkaKadr s={s} m={mLive} o={o} sk={sk} sekundy={17} /><VarKadr sk={sk} incydent={vr.incydent} decyzja={vr.decyzja} etap="decyzja" /></Kadr></View></>}
        {dol && <><Podpis t={nr() + "Doliczony czas" + pr("doliczony")} /><Kadr W={S} H={Math.round(H * 0.6)}><BelkaKadr s={s} m={{ ...mLive, min: dol.polowa === 1 ? 45 : 90, polowa: dol.polowa === 1 ? 1 : 2, dolicz: dol.polowa === 1 ? [dol.minuty, 0] : [mLive.dolicz[0], dol.minuty], dolUst: [true, dol.polowa !== 1, false, false] } as MeczLive} o={o} sk={sk} sekundy={0} />
          <PasZdarzeniaKadr s={s} m={m} sk={sk} z={dol} szer={S} />{elektr && <TablicaSedziegoTV o={o} wiersze={[{ tekst: `+${dol.minuty}`, kolor: "#ff2a2a" }]} zamroz />}</Kadr></>}
        <Podpis t={nr() + "Stinger powtórki"} />
        <Kadr W={S} H={H}><StingerKadr o={o} sk={sk} zamroz={0.5} /></Kadr>
        <Podpis t={nr() + "Rzuty karne (seria w toku)"} />
        <Kadr W={S} H={Math.round(H * 0.6)}><BelkaKadr s={s} m={mKarne} o={o} sk={sk} sekundy={0} /></Kadr>
        <Podpis t={nr() + "Przerwa — wynik i statystyki"} />
        <StatystykiKadr s={s} m={mPrz} o={o} etap="przerwa" szer={S} />
        <Podpis t={nr() + "Koniec meczu — wynik, strzelcy, statystyki, zawodnik meczu"} />
        <StatystykiKadr s={s} m={m} o={o} etap="koniec" szer={S} />
        <View style={{ height: 20 }} />
      </View>
    </View>);
}

function Podglad() {
  const [id, orient] = (location.hash.slice(1) || SCEN_KADR[0].id).split(":");
  const sc = SCEN_KADR.find((x) => x.id === id) ?? SCEN_KADR[0];
  const [d, setD] = useState<Dane | null>(null); const [blad, setBlad] = useState("");
  useEffect(() => {
    (async () => {
      await wczytajSedziowUefa().catch(() => undefined);
      const r = await przygotujKadry(sc.id);
      const sk = skorkaMeczu(r.s, r.m, r.o); const p = profilKadr(r.o, sk); const pl = planszeKadr(r.s, r.m, r.o, p);
      const kroki = krokiOtwarciaKadr(r.s, r.m, r.o);
      dograj(r, "przerwa"); const mPrz = klon(r.m);
      dograj(r, "live"); const mLive = klon(r.m);
      dograj(r, "koniec");
      const u = uzupelnij(r.m, zdarzeniaTV(r.s, r.m, r.o, p), pl);
      setD({ ...r, sk, p, pl, mLive, mPrz, mKarne: zKarnymi(r.m), kroki, ...u });
      setTimeout(() => { (window as unknown as { __GOTOWE: boolean }).__GOTOWE = true; }, 1200);
    })().catch((e) => { setBlad(String(e?.stack ?? e)); (window as unknown as { __GOTOWE: boolean }).__GOTOWE = true; });
  }, []);
  if (blad) return <Text style={{ color: "#f88", padding: 10 }}>{blad}</Text>;
  if (!d) return <Text style={{ color: "#9fb4c8", padding: 10 }}>…</Text>;
  const poz = orient === "poziomo";
  return <View style={{ backgroundColor: "#0b1420", minHeight: "100%" as unknown as number }}><Arkusz d={d} W={poz ? 844 : 390} poz={poz} /></View>;
}
(window as unknown as { __SCEN: string[] }).__SCEN = SCEN_KADR.map((x) => x.id);
wczytajPrzynaleznosc().catch(() => {}).finally(() => createRoot(document.getElementById("root")!).render(<Podglad />));
