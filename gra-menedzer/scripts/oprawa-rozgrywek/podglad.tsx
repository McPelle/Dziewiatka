// Podgląd oprawy transmisji (bez builda gry): esbuild + react-native-web renderuje PRAWDZIWE komponenty gry
// (src/ui/realizm/OprawaTV.tsx, LogoLigi, Herb) na prawdziwym stanie gry (nowaGra dla ścieżki województwa, mecz na żywo z silnika).
// Scenariusz z adresu: podglad.html#<id>:<etap>  (etap: start | live | koniec | powtorka). Zrzuty: zrzuty.mjs.
import { useMemo } from "react";
import { createRoot } from "react-dom/client";
import { ScrollView, Text, View } from "react-native";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { krokMinuty, rozpocznijMeczNaZywo, type MeczLive } from "../../src/engine/meczNaZywo";
import { startTransmisji } from "../../src/engine/generatorTransmisji";
import { oprawaRozgrywek, type OprawaRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { sedziaNaZywo } from "../../src/engine/generatorSedziow/obsada";
import { BelkaRozgrywek, PasekKolejkiTV, PlanszaOtwarciaTV, PlanszaSkladowLigi, PlanszaWynikuTV, PrzerywnikPowtorki, TabelaNaZywoTV } from "../../src/ui/realizm/OprawaTV";
import type { StanGry } from "../../src/engine/types";
import { haszDna } from "../../src/engine/dna";

type Scen = { id: string; tytul: string; sciezka?: RegExp; liga?: RegExp | number; dom?: string; gosc?: string; puchar?: MeczLive["puchar"]; obcy?: [string, string]; kolejka?: number; mlodyLiga?: boolean; paraKolejki?: boolean };
export const SCEN: Scen[] = [
  { id: "ekstraklasa", tytul: "PKO BP Ekstraklasa — Górnik Zabrze – Jagiellonia", liga: 1, dom: "Górnik Zabrze", gosc: "Jagiellonia Białystok", kolejka: 14 },
  { id: "1liga", tytul: "Betclic 1. Liga", liga: 2, dom: "Ruch Chorzów", gosc: "ŁKS Łódź", kolejka: 9 },
  { id: "2liga", tytul: "Betclic 2. Liga", liga: 3, kolejka: 11 },
  { id: "3liga", tytul: "Betclic 3. Liga (gr. III)", sciezka: /^Śląskie/, liga: 4, kolejka: 7 },
  { id: "4liga", tytul: "IV liga śląska — mecz kolejki na kanale ZPN", sciezka: /^Śląskie/, liga: 5, kolejka: 5, paraKolejki: true },
  { id: "4liga_maz", tytul: "Decathlon IV Liga Mazowiecka — stream klubowy", sciezka: /^Mazowieckie/, liga: 5, kolejka: 6 },
  { id: "okregowka", tytul: "Klasa okręgowa (Małopolska)", sciezka: /^Małopolska/, liga: /okręgow/i, kolejka: 4 },
  { id: "klasaB", tytul: "Klasa B (Śląskie, Tychy)", sciezka: /^Śląskie.*Tychy/, liga: /^Klasa B/, kolejka: 3 },
  { id: "pp_116", tytul: "STS Puchar Polski — 1/16 finału", liga: 1, dom: "Legia Warszawa", gosc: "Lech Poznań", puchar: { nazwa: "STS Puchar Polski — 1/16 STS Pucharu Polski", dogrywka: true } },
  { id: "pp_final", tytul: "STS Puchar Polski — finał na PGE Narodowym", liga: 1, dom: "Raków Częstochowa", gosc: "Górnik Zabrze", puchar: { nazwa: "STS Puchar Polski — Finał STS Pucharu Polski", dogrywka: true, obiekt: "PGE Narodowy, Warszawa" } },
  { id: "superpuchar", tytul: "STS Superpuchar Polski", liga: 1, dom: "Lech Poznań", gosc: "Górnik Zabrze", puchar: { nazwa: "Superpuchar Polski", dogrywka: false } },
  { id: "pp_zpn", tytul: "Poltent Puchar Polski Śl. ZPN — półfinał", sciezka: /^Śląskie/, liga: 5, puchar: { nazwa: "Puchar Polski (ZPN) — Półfinał Pucharu Polski Śląskiego ZPN", dogrywka: false } },
  { id: "pp_okreg", tytul: "Puchar podokręgu (Śląskie, Tychy)", sciezka: /^Śląskie.*Tychy/, liga: /^Klasa A/, puchar: { nazwa: "Puchar Polski (ZPN) — I runda — etap podokręgowy, Tychy", dogrywka: false } },
  { id: "lm_elim", tytul: "Liga Mistrzów — 2. runda eliminacji", liga: 1, dom: "Lech Poznań", obcy: ["", "Ferencvárosi TC"], puchar: { nazwa: "Liga Mistrzów — 2. runda eliminacji", dogrywka: true, bilans: { d: 1, g: 2 } } },
  { id: "lm_liga", tytul: "Liga Mistrzów — faza ligowa", liga: 1, dom: "Lech Poznań", obcy: ["", "Brann Bergen"], puchar: { nazwa: "Liga Mistrzów — Faza ligowa", dogrywka: false } },
  { id: "le_puchar", tytul: "Liga Europy — 1/8 finału", liga: 1, dom: "Jagiellonia Białystok", obcy: ["", "Ferencvárosi TC"], puchar: { nazwa: "Liga Europy — 1/8 finału", dogrywka: true, bilans: { d: 0, g: 1 } } },
  { id: "lk_po", tytul: "Liga Konferencji — runda play-off", liga: 1, dom: "Raków Częstochowa", obcy: ["", "Brann Bergen"], puchar: { nazwa: "Liga Konferencji — Runda play-off eliminacji", dogrywka: false, remis: true } },
];

function przygotuj(sc: Scen): { s: StanGry; m: MeczLive; o: OprawaRozgrywek; sedzia?: string } {
  const sciezka = sc.sciezka ? SCIEZKI.find((x) => sc.sciezka!.test(x.nazwa)) : undefined;
  const s = nowaGra("Adam Nowak", sciezka);
  const liga = typeof sc.liga === "number" ? s.ligi[sc.liga - 1] : s.ligi.find((l) => (sc.liga as RegExp).test(l.nazwa)) ?? s.ligi[s.ligi.length - 1];
  const id = (n?: string) => (n ? Object.keys(s.kluby).find((k) => s.kluby[k].nazwa === n) : undefined);
  let dom = id(sc.dom) ?? liga.kluby[0], gosc = id(sc.gosc) ?? liga.kluby[1];
  s.kolejka = sc.kolejka ?? 0;
  if (sc.dom && sc.gosc && !sc.puchar) { const k = liga.terminarz.findIndex((pp) => pp.some(([a, b]) => a === dom && b === gosc)); if (k >= 0) s.kolejka = k; }
  if (sc.paraKolejki || !sc.dom) { const pary = liga.terminarz[s.kolejka] ?? liga.terminarz[0]; const i = sc.paraKolejki ? haszDna(`mecz-kolejki:${liga.nazwa}:${s.sezon}:${s.kolejka}`) % pary.length : 0; [dom, gosc] = pary[i]; }
  if (sc.obcy) { const wz = s.kluby[liga.kluby.find((k) => k !== dom)!]; const nid = "obcy_podglad"; s.kluby[nid] = { ...wz, id: nid, nazwa: sc.obcy[1], skrot: sc.obcy[1].slice(0, 3).toUpperCase(), poziom: 1, herb: undefined } as any; gosc = nid; }
  // wypełnij wyniki poprzednich kolejek (tabela na żywo, pasek kolejki) — prosty deterministyczny wynik z ziarna pary
  for (let k = 0; k < s.kolejka; k++) liga.wyniki[k] = (liga.terminarz[k] ?? []).map(([a, b]) => ({ dom: a, gosc: b, gd: hasz(`${a}${b}${k}`) % 4, gg: hasz(`${b}${a}${k}`) % 3 }));
  rozpocznijKariere(s, dom);
  const m = rozpocznijMeczNaZywo(s, dom, gosc);
  if (sc.puchar) m.puchar = sc.puchar;
  m.bezp = { ryzyko: 0, derby: false, widzowie: Math.round((s.kluby[dom].pojemnosc ?? 1000) * 0.6) };
  try { startTransmisji(s, m, { widzowie: m.bezp.widzowie, puchar: sc.puchar?.nazwa }); } catch { /* transmisja opcjonalna */ }
  let sedzia: string | undefined; try { const g = sedziaNaZywo(s, m).obsada.glowny; sedzia = `${g.imie} ${g.nazwisko}`; } catch { /* brak */ }
  return { s, m, o: oprawaRozgrywek(s, m), sedzia };
}
function hasz(t: string) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function Boisko({ children }: { children: React.ReactNode }) {
  // umowne „ujęcie z kamery” (bez zdjęć): trybuna, murawa w pasy, linie
  return (
    <View style={{ width: "100%", height: 219, overflow: "hidden", backgroundColor: "#2f6d34", ...( { backgroundImage: "linear-gradient(180deg, #1b2430 0%, #2a3140 26%, #3c4a3a 27%, #2f7a35 28%, #2f7a35 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 40px, transparent 40px 80px)" } as object) } as any}>
      <View style={{ position: "absolute", left: "8%", right: "8%", top: "52%", height: 1.5, backgroundColor: "rgba(255,255,255,0.55)" }} />
      <View style={{ position: "absolute", left: "45%", top: "40%", width: 60, height: 60, borderRadius: 30, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.5)" }} />
      {children}
    </View>);
}

function Podglad() {
  const [id, etap] = (location.hash.slice(1) || "ekstraklasa:start").split(":");
  const sc = SCEN.find((x) => x.id === id) ?? SCEN[0];
  const d = useMemo(() => {
    const r = przygotuj(sc);
    const doMin = etap === "start" ? 0 : etap === "przerwa" ? 45 : etap === "koniec" ? 999 : 63;
    let n = 0; while (!r.m.koniec && n++ < 400 && !(etap === "przerwa" ? r.m.polowa === 2 && r.m.min === 45 : r.m.min >= doMin && doMin < 999)) krokMinuty(r.s, r.m);
    if (etap === "live" && r.m.var) r.m.komentarz.unshift({ min: `${r.m.min}'`, typ: "info", tekst: "VAR sprawdza sytuację w polu karnym." });
    return r;
  }, []);
  const { s, m, o, sedzia } = d;
  return (
    <ScrollView style={{ backgroundColor: "#0b1420" }} contentContainerStyle={{ paddingBottom: 30 }}>
      <Text style={{ color: "#8aa", fontSize: 10, padding: 6 }}>{sc.tytul} · {o.realizacja} · {o.klucz}</Text>
      <Boisko>
        {etap === "powtorka" ? <PrzerywnikPowtorki o={o} /> : <BelkaRozgrywek s={s} m={m} o={o} />}
        {etap === "live" && o.elementy.pasekKolejki && <PasekKolejkiTV s={s} m={m} o={o} />}
      </Boisko>
      <View style={{ paddingHorizontal: 10 }}>
        {etap === "start" && <><PlanszaOtwarciaTV s={s} m={m} o={o} sedzia={sedzia} />{o.elementy.skladyGraficzne && !sc.obcy && <PlanszaSkladowLigi s={s} m={m} o={o} />}</>}
        {(etap === "przerwa" || etap === "koniec") && o.elementy.planszaWyniku && <PlanszaWynikuTV s={s} m={m} o={o} etap={etap} />}
        {(etap === "live" || etap === "przerwa" || etap === "koniec") && o.elementy.tabelaNaZywo && <TabelaNaZywoTV s={s} m={m} o={o} />}
      </View>
    </ScrollView>);
}
(window as any).__SCEN = SCEN.map((x) => x.id);
import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";
wczytajPrzynaleznosc().catch(() => {}).finally(() => createRoot(document.getElementById("root")!).render(<Podglad />));
