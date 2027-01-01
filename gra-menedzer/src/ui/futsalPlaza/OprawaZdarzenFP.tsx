// 2.1.23 (sesja 3) — grafiki zdarzeń meczu hali i plaży nad sceną 3D z modułów oprawy 11 × 11 (bez kopii klocków): belka strzelca
// i czerwonej kartki (realizm/oprawaTV DolnaBelkaTV), napisy pod belką (transmisja/plansze NapisSytuacjiTV: PRZERWA, KONIEC 1. TERCJI,
// KONIEC MECZU), statystyki w przerwie i po meczu (StatystykiTVKarta), składy i sędziowie przed meczem (PlanszaListySkladowTV,
// PlanszaSedziowTVKarta), przerywnik i stinger powtórki (PrzerywnikPowtorki, StingerTV). Co i kiedy — TransmisjaFP (transmisjaFP.ts) i profil oprawy realizacji (profilOprawyFP). Belka zdarzenia
// czeka na koniec powtórki (jak WarstwaOprawyTV w 11 × 11); zmian lotnych nie podpisujemy (bez limitu, bez tablicy — MODEL realizacji).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import type { StanGry } from "../../engine/types";
import type { OprawaRozgrywek } from "../../engine/realizmMeczu/oprawaRozgrywek";
import type { ProfilOprawyTV, StatystykiTV } from "../../engine/realizmMeczu/oprawaTV";
import { DolnaBelkaTV, PlanszaSedziowTVKarta, StatystykiTVKarta, StingerTV, type DruzynaBelkiTV } from "../realizm/oprawaTV/ElementyTV";
import { PrzerywnikPowtorki } from "../realizm/OprawaTV";
import { PlanszaListySkladowTV } from "../realizm/oprawaTV/PlanszaSkladuTV";
import { NapisSytuacjiTV, type StylPlansz } from "../transmisja/plansze/WarstwaPlanszTV";
import { Twarz, TwarzZawodnika } from "../Twarz";
import { osobaKartyFP } from "../../engine/futsalPlaza/osobaBezKadry";
import type { ZawodnikPlanszy } from "../../engine/realizmMeczu/oprawaTV";
import { sluchajZdarzen3D } from "../three/zdarzenia3d";
import { barwyDruzynyFP } from "./HerbFP";
import { skrotTV } from "../../engine/futsalPlaza/grafikaTV";
import { planszaSedziowFP, planszaSkladuFP, type TransmisjaFP, type WpisOprawyFP } from "./transmisjaFP";

type Belka = Extract<WpisOprawyFP, { g: unknown }>;
type Srodek = { id: number; typ: "sklady" } | { id: number; typ: "sedziowie" } | { id: number; typ: "statystyki"; st: StatystykiTV; zostaje: boolean; /** nie wcześniej niż [ms] */ od?: number };

/** 2.1.27 (nagrania transmisji FE od gracza: plansza składów z twarzami): portret zawodnika piątki. Osoba świata gry (≥ 18 lat) — jej
 *  portret w stroju (TwarzZawodnika, jak belka strzelca); junior < 18 i zawodnik tła drużyny — twarz generowana z ziarna (bez zdjęcia,
 *  bez cech prawdziwej osoby), w barwach drużyny. */
function portretFP(s: StanGry, nazwa: string, z: ZawodnikPlanszy, r: number): ReactNode {
  const zw = s.zawodnicy[z.id];
  if (zw && (zw.wiek ?? 0) >= 18) return <TwarzZawodnika s={s} z={zw} rozmiar={r} />;
  const b = barwyDruzynyFP(nazwa); // kadra — barwy ze strojów kraju (G60)
  // zasada projektu: junior < 18 (osoba świata gry — także z prawdziwych kadr) BEZ twarzy — krążek w barwach drużyny
  if (zw) return <View style={{ width: r, height: r, borderRadius: r / 2, backgroundColor: b[0], borderWidth: Math.max(1, r * 0.06), borderColor: b[1] }} />;
  return <Twarz {...osobaKartyFP(z)} rozmiar={r} jersey={b[0]} dodatek={b[1]} bezRamki />; // ta sama osoba co postać na boisku (AW1)
}

export function OprawaZdarzenFP({ s, o, prof, tr, powt, gotowa, herb }: { s: StanGry; o: OprawaRozgrywek; prof: ProfilOprawyTV; tr: TransmisjaFP; powt: boolean; /** scena gotowa (pierwsza klatka) — plansze przedmeczowe */ gotowa: boolean; herb: (nazwa: string, rozmiar: number) => ReactNode }) {
  const P = o.paleta, st: StylPlansz = { p: prof, tlo: P.tlo, tlo2: P.tlo2, akcent: P.akcent, tekst: P.tekst, wynikTlo: P.wynikTlo, wynikTekst: P.wynikTekst };
  const druzyny = tr.t.nazwy.map((n): DruzynaBelkiTV => { const b = barwyDruzynyFP(n); return { herb: (r) => herb(n, r), barwy: [b[0], b[1]], skrot: skrotTV(n) }; }) as [DruzynaBelkiTV, DruzynaBelkiTV];
  const [rozm, setRozm] = useState({ w: 390, h: 244 }); const szer = rozm.w;
  // powtórka: wejście — przerywnik realizacji (PrzerywnikPowtorki), wyjście — stinger (jak WarstwaOprawyTV 11 × 11; stream i telefon — cięcie)
  const bylaPowt = useRef(powt); const [stinger, setStinger] = useState(0);
  useEffect(() => { if (bylaPowt.current && !powt && prof.przejscie !== "ciecie" && prof.planszaSkladu !== "brak") setStinger((x) => x + 1); bylaPowt.current = powt; }, [powt]);
  const belki = useRef<{ w: Belka; od: number }[]>([]); const [belka, setBelka] = useState<Belka | null>(null);
  const napisy = useRef<string[]>([]); const [napis, setNapis] = useState<{ id: number; t: string } | null>(null);
  const srodki = useRef<Srodek[]>([]); const [srodek, setSrodek] = useState<Srodek | null>(null);
  const nr = useRef(0), [, odswiez] = useState(0);
  const przyjmij = (w: WpisOprawyFP | null) => {
    if (!w) return;
    if ("g" in w) belki.current.push({ w, od: Date.now() + (w.g.typ === "gol" ? 1500 : 600) }); // gol: po powtórce (scena zaczyna ją 1,25 s po bramce)
    else if ("napis" in w) { if (prof.planszaSkladu !== "brak") napisy.current.push(w.napis); }
    else srodki.current.push({ id: ++nr.current, typ: "statystyki", st: w.statystyki, zostaje: /MECZU/.test(w.statystyki.naglowek), ...(/MECZU/.test(w.statystyki.naglowek) ? { od: Date.now() + 9000 } : {}) });
    odswiez((x) => x + 1);
  };
  useEffect(() => {
    const od = tr.sluchaj(przyjmij);
    const od3 = sluchajZdarzen3D((z) => { try { if (z.typ === "gol") przyjmij(tr.gol(z)); else if (z.typ === "kartka") przyjmij(tr.kartka(z)); } catch { /* oprawa nie zatrzymuje meczu */ } });
    const zeg = setInterval(() => odswiez((x) => x + 1), 400); // kolejka czeka na koniec powtórki
    return () => { od(); od3(); clearInterval(zeg); };
  }, [tr]);
  // plansze przed meczem (realizacje z grafiką składów — elementy oprawy FP): składy obu drużyn, potem sędziowie
  useEffect(() => { if (!gotowa || !o.elementy.skladyGraficzne || prof.planszaSkladu === "brak") return;
    srodki.current.unshift({ id: ++nr.current, typ: "sklady" }, { id: ++nr.current, typ: "sedziowie" }); odswiez((x) => x + 1); }, [gotowa]);
  useEffect(() => {
    if (powt) return;
    if (!belka && belki.current.length && belki.current[0].od <= Date.now()) setBelka(belki.current.shift()!.w);
    if (!napis && napisy.current.length) setNapis({ id: ++nr.current, t: napisy.current.shift()! });
    if (!srodek && srodki.current.length && ((srodki.current[0] as { od?: number }).od ?? 0) <= Date.now()) setSrodek(srodki.current.shift()!);
  });
  const naUklad = (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (Math.abs(w - rozm.w) > 2 || Math.abs(h - rozm.h) > 2) setRozm({ w, h }); };
  const [sklady, sedziowie] = (() => { try { return [[planszaSkladuFP(s, tr.t, 0), planszaSkladuFP(s, tr.t, 1)] as const, planszaSedziowFP(s, tr.t)]; } catch { return [null, null]; } })();
  useEffect(() => { // czas planszy na środku: składy 9 s, sędziowie 6 s, statystyki przerwy 7 s, po meczu — do zamknięcia sceny
    if (!srodek || (srodek.typ === "statystyki" && srodek.zostaje)) return;
    if (srodek.typ === "sedziowie" && !sedziowie) { setSrodek(null); return; }
    const t = setTimeout(() => setSrodek(null), srodek.typ === "sklady" ? 9000 : srodek.typ === "sedziowie" ? 6000 : 7000); return () => clearTimeout(t);
  }, [srodek?.id]);
  let tresc: ReactNode = null;
  if (srodek && !powt) {
    tresc = srodek.typ === "sklady" ? (sklady && <PlanszaListySkladowTV s={s} o={o} p={prof} pl={[sklady[0], sklady[1]]} szer={szer - 24} herb={(sd, r) => herb(tr.t.nazwy[sd === "dom" ? 0 : 1], r)} portret={(sd, z, r) => portretFP(s, tr.t.nazwy[sd === "dom" ? 0 : 1], z, r)} />)
      : srodek.typ === "sedziowie" ? (sedziowie && <PlanszaSedziowTVKarta o={o} p={prof} sd={sedziowie} szer={szer - 24} />)
      : <StatystykiTVKarta s={s} m={{ dom: { klubId: "" }, gosc: { klubId: "" }, gd: tr.wynik[0], gg: srodek.zostaje && (tr.t.m as { karne?: [number, number] }).karne ? `${tr.wynik[1]}  (karne ${(tr.t.m as { karne?: [number, number] }).karne!.join(":")})` : tr.wynik[1] } as never} o={o} p={prof} st={srodek.st} szer={szer - 24} druzyny={druzyny} />;
  }
  return (
    <View pointerEvents="none" onLayout={naUklad} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 40 }}>
      {!powt && belka && <DolnaBelkaTV key={belka.g.klucz} s={s} o={o} p={prof} g={belka.g} szer={szer} druzyna={druzyny[belka.sd]} onKoniec={() => setBelka(null)} />}
      {!powt && napis && <View style={{ position: "absolute", left: 0, right: 0, top: 54, alignItems: "center" }}><NapisSytuacjiTV key={napis.id} st={st} tekst={napis.t} czas={3200} onKoniec={() => setNapis(null)} /></View>}
      {powt && o.elementy.przerywnikPowtorki && <PrzerywnikPowtorki o={o} s={s} />}
      {stinger > 0 && !powt && <StingerTV key={`st${stinger}`} o={o} p={prof} W={rozm.w} H={rozm.h} onKoniec={() => setStinger(0)} />}
      {tresc && <View style={{ position: "absolute", left: 0, right: 0, top: 70, alignItems: "center" }}>{tresc}</View>}
    </View>);
}
