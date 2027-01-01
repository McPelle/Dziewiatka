// 2.1.20 (sesja 3) — mecz hali i plaży w nowej scenie meczu 3D (MeczGrany3D sesji 4: ten sam rdzeń, kamera, światło i fizyka co 11 × 11).
// Montaż w PRAWDZIWYM obiekcie drużyny gospodarzy (obiektDruzyny → stadionFP: hala z trybunami, oświetleniem, bandami LED i tablicą,
// arena plażowa z piaskiem i trybunami), z profilem dyscypliny (profilDyscypliny3d: wymiary z Przepisu 1, piłka z Przepisu 2, podłoże,
// kamery, stroje wg Przepisu 4 — modelPostaci) i minutami z silnika hali (minutaFP: gole w minutach relacji, faule akumulowane, czerwona
// kartka) — wynik sceny = wynik ligi (jeden organizm). Mostem jest mecz3d/mostFP (sesja 4): ZrodloFP + HalaSceny.
import { Mecz3DFPNowy, nowyMeczWlaczony } from "../mecz2/przelacznik";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { LigaFP, MeczFP } from "../../engine/futsalPlaza/typy";
import { MeczGrany3D } from "../leniwe/trojwymiar";
import type { StanGry } from "../../engine/types";
import { aiSedziowMeczuFP, scenaMeczuFP } from "./scenaMeczuFP";
import { frekwencjaMeczu } from "../../engine/futsalPlaza/frekwencja";
export { scenaMeczuFP };
import type { Obiekt } from "./obiekt3dBudowa";
import { plotnaMeczuFP } from "./flagiKadryFP";
import { ubiorKadry } from "../kibice/ubiorKadry";
import type { StadionFP } from "./stadionFP";
import { startDzwiekuFP } from "./dzwiekFP";
import { dzwiekMeczu } from "../dzwiek/dzwiekMeczu";
import { zamilknij } from "../three/glos";
import { wycisz as wyciszMuzyke } from "../muzyka";
import { uriZasobu } from "../uriZasobu";
import { zrodloHerbuFP } from "./herbKlubuFP";
import { HERBY } from "../../data/herby";
import { kluczHerbu } from "../Herb";
import { uriObrazka } from "../three/Konferencja3D";
import { herbKadry, naszywkiProjektu } from "../naszywkiObraz";
import { kodKadry, wczytajHerbyFederacji } from "../reprezentacje/herbFederacji";
import { naszywkiFP } from "../../engine/futsalPlaza/umowy";
import { MostOprawyFP } from "../transmisja/most3d";
import type { TablicaHalowa } from "../transmisja/hala/BelkaHalowaTV";
import { oprawaRozgrywekFP, profilOprawyFP, type MeczOprawyFP } from "../../engine/futsalPlaza/oprawaTV";
import { tablicaTV } from "../../engine/futsalPlaza/grafikaTV";
import { relacjaMeczu } from "../../engine/futsalPlaza/relacja";
import { herbBelki, HerbFP } from "./HerbFP";
import { NapisySpikera } from "../spiker";
import { spikerScenyFP } from "./spikerFP";
import { NapisyKomentarza, type KomentarzWlasny } from "../komentarz3d/NapisyKomentarza";
import type { Komentator } from "../komentarz3d/komentator";
import { nadajZdarzenie3D, sluchajZdarzen3D } from "../three/zdarzenia3d";
import { kontekstKomentarzaFP, TransmisjaFP } from "./transmisjaFP";
import { OprawaZdarzenFP } from "./OprawaZdarzenFP";
import { StanPowtorkiFP } from "./stanPowtorkiFP";
import { uriHerbuGenerowanego } from "../herbGenSvg";
import type { MinutaFP } from "../../engine/futsalPlaza/minutaFP";
/** URI herbu klubu futsalowego (decyzja gracza 23.12: prawdziwy herb przy pełnej nazwie ze sponsorem) — brak → bez herbu na koszulce */
/** Sekcja klubu: drużyna o nazwie klubu świata gry (np. sekcja plażowa) nosi herb tego klubu — ten sam kod co 11 × 11 (Herb.kluczHerbu). */
const herbSekcji = (s: StanGry, n: string): string | null => { const k = Object.values(s.kluby).find((x) => x.nazwa === n.trim()); if (!k) return null;
  const kk = k as { herbWlasny?: string; nazwa: string; herb?: string }; return kk.herbWlasny ?? (uriObrazka(HERBY[kluczHerbu(kk) ?? ""]) || uriHerbuGenerowanego(kk)); };
/** G60 (sesja 7): drużyna reprezentacji — herb z jednego źródła kadr (herbFederacji przez naszywkiObraz.herbKadry: oryginał z herby.ts,
 *  Polska na koszulce godło RP, kraj bez pliku — neutralne pole w barwach strojów); null — to nie kadra. */
const herbKadryFP = (n: string): string | null => { const k = kodKadry(n); return k ? herbKadry(k) ?? null : null; };
/** Herb drużyny w scenie (koszulka, koło środkowe) — kolejność jak HerbFP w 2D: klub futsalowy, kadra, sekcja klubu świata gry. */
const herbDruzyny = (s: StanGry, n: string): string | null => herbUri(n) ?? herbKadryFP(n) ?? herbSekcji(s, n);
const herbUri = (n: string): string | null => { const z = zrodloHerbuFP(n); return z ? uriZasobu(z) || null : null; };

/** 2.1.24: drużyny faulujące, których rzut z 10 m w tej minucie scena NIE gra (inny rzut albo gol w tej samej minucie) — komentarz
 *  opisuje wtedy tylko faul widoczny na ekranie, bez zapowiedzi rzutu (K14). Strona = faulujący (wykonuje rywal). */
const bezRzutu10m = (w: MinutaFP): { dom?: boolean; gosc?: boolean } | undefined => {
  const r = w.rzuty10m ?? []; if (!r.length) return undefined;
  const bez = (sdFaul: 0 | 1) => r.some((x) => x.sd !== sdFaul) && !r.some((x) => x.sd !== sdFaul && x.widoczny);
  return { dom: bez(0), gosc: bez(1) };
};

/** Przycisk „Obejrzyj mecz w 3D” i scena na pełnym ekranie (zamknięcie po meczu albo przyciskiem). */
/** Nowy albo dotychczasowy mecz — wg przełącznika w ustawieniach (decyzja zapada przy otwarciu meczu i nie zmienia się w trakcie). */
export function Mecz3DFP(p: Parameters<typeof Mecz3DFPDotad>[0]) { const [nowy] = useState(nowyMeczWlaczony); return nowy ? <Mecz3DFPNowy {...p} /> : <Mecz3DFPDotad {...p} />; }
function Mecz3DFPDotad({ s, mecz }: { s: StanGry; mecz: { L: LigaFP; kol: number; m: MeczFP; obiekt: Obiekt; nazwy: [string, string] } | null }) {
  const [gra, setGra] = useState(false);
  useEffect(() => { void wczytajHerbyFederacji(); }, []); // herby kadr i spis strojów przed budową sceny (koszulka, koło środkowe)
  if (!mecz) return null;
  if (!gra) return (
    <Pressable onPress={() => { void wczytajHerbyFederacji().finally(() => setGra(true)); }} style={{ backgroundColor: "#1e3a8a", padding: 10, borderRadius: 8, marginVertical: 6 }}>
      <Text style={{ color: "#fff", fontWeight: "800", textAlign: "center" }}>🎬 Obejrzyj mecz w 3D — {mecz.nazwy[0]} {mecz.m.ga}:{mecz.m.gb} {mecz.nazwy[1]}</Text>
    </Pressable>);
  return <ScenaFP s={s} mecz={mecz} zamknij={() => setGra(false)} />;
}

function ScenaFP({ s, mecz, zamknij }: { s: StanGry; mecz: { L: LigaFP; kol: number; m: MeczFP; obiekt: Obiekt; nazwy: [string, string] }; zamknij: () => void }) {
  // oprawa TV hali i plaży (MostOprawyFP sesji 7): tylko nakładka 2D nad sceną — belka (wynik, okres, czas, faule, time-out) i napisy;
  // tablica z relacji meczu do minuty, którą scena właśnie gra (decyzja gracza 23.12: bez zmian w samej scenie 3D)
  const tv = useMemo(() => { const mo: MeczOprawyFP = { dysc: mecz.L.dysc, poziom: mecz.L.poziom ?? 1, nazwa: mecz.L.nazwa, faza: "liga", etap: `${mecz.kol + 1}. KOLEJKA`, sezon: s.sezon };
    try { return { o: oprawaRozgrywekFP(mo), prof: profilOprawyFP(mo), wpisy: relacjaMeczu(s, mecz.L, mecz.kol, mecz.m) }; } catch { return null; } }, [s, mecz]);
  const [nTv, setNTv] = useState(1); const [, setWersjaTv] = useState(0);
  const aktywna = useRef(true);
  // 2.1.23: komentarz duetu (wspólny Komentator 11 × 11) — instancja do zdarzeń spoza szyny 3D (przerwa na żądanie, faule akumulowane)
  const kom = useRef<Komentator | null>(null);
  // 2.1.24: stan powtórki wystawia hala (StanPowtorkiFP: pole + zdarzenie zmiany z zapisu sceny do narzędzi) — bez odpytywania co 250 ms
  const stanPowt = useMemo(() => new StanPowtorkiFP(), []); const [powt, setPowt] = useState(false); const [gotowa, setGotowa] = useState(false);
  useEffect(() => { const od = stanPowt.sluchaj((trwa) => setPowt(trwa)); return () => { od(); stanPowt.odepnij(); }; }, [stanPowt]);
  const sc = useMemo(() => {
    // 2.1.26: widzowie z frekwencji meczu silnika hali (engine/futsalPlaza/frekwencja — ta sama liczba co bilety w budżecie, H35):
    // tłum na trybunach (zapełnienie obiektu 3D), spiker (frekwencja), dźwięk trybun i komentarz — jedna liczba; brak → 60% (MODEL)
    const fr = (() => { try { return frekwencjaMeczu(s, mecz.L, mecz.kol, mecz.m.a, mecz.m.b); } catch { return null; } })();
    const zapelnienie = fr && fr.pojemnosc > 0 ? Math.min(1, fr.widzowie / fr.pojemnosc) : 0.6;
    const widzow = Math.round(mecz.obiekt.pojemnosc * zapelnienie);
    // 2.1.27: herb gospodarzy w kole środkowym parkietu (futsal; ten sam herb co na koszulce — HERBY_FUTSAL / herb sekcji klubu)
    const herbSrodka = mecz.L.dysc === "futsal" ? herbDruzyny(s, mecz.nazwy[0]) ?? undefined : undefined;
    const b = scenaMeczuFP(s, mecz.L, mecz.kol, mecz.m, { ...mecz.obiekt, herbSrodka, herbySztabu: [herbDruzyny(s, mecz.nazwy[0]) ?? undefined, herbDruzyny(s, mecz.nazwy[1]) ?? undefined], kadry: [ubiorKadry(mecz.nazwy[0]), ubiorKadry(mecz.nazwy[1])], plotna: plotnaMeczuFP(mecz.nazwy, mecz.L.dysc === "futsal" ? "futsal" : "plaza", `${mecz.L.key}/${mecz.kol}/${mecz.L.sezon}`, Object.values(s.kluby)), zapelnienie }, mecz.nazwy);
    // 2.1.23: spiker zawodów — wspólny moduł spikera 11 × 11 (engine/spiker/meczFP + ui/spiker: głos z nagłośnieniem w pogłosie obiektu, napisy)
    const zr = b.hala.zrodlo; const kadry = zr.lawka ? ([0, 1] as const).map((j) => ({ piatka: zr.sklady[j], lawka: zr.lawka![j] })) as [{ piatka: string[]; lawka: string[] }, { piatka: string[]; lawka: string[] }] : undefined;
    const spiker = spikerScenyFP(s, { L: mecz.L, kol: mecz.kol, m: mecz.m, nazwy: mecz.nazwy, obiekt: mecz.obiekt.nazwa, widzow, kadry }, { wolno: () => aktywna.current });
    // dźwięk: start po zbudowaniu obiektu (hala — pogłos z jej wymiarów); scena 3D nie nadpisuje działającego dźwięku (zgodnosc.startDzwieku)
    const obiekt = (lekka: boolean) => { const st = (b.dyscyplina.obiekt as (l: boolean) => StadionFP)(lekka);
      try { if (!dzwiekMeczu.aktywny) dzwiekMeczu.start(startDzwiekuFP(mecz.L, mecz.nazwy, widzow, mecz.obiekt.pojemnosc, st.akustyka)); } catch { /* bez dźwięku */ }
      return st; };
    // 2.1.23: transmisja meczu tym samym kodem co 11 × 11 (transmisjaFP): minuty silnika hali → szyna zdarzeń 3D (gwizdki i minuty jak
    // nadajMinute — komentarz duetu, dźwięk), belka (wynik odsłaniany golem w 3D, zegar okresu, faule akumulowane) i grafiki zdarzeń
    const tMecz = { L: mecz.L, kol: mecz.kol, m: mecz.m, nazwy: mecz.nazwy, sklady: zr.sklady, lawka: zr.lawka, zawodnik: b.hala.zawodnik, kapitanowie: b.hala.kapitanowie };
    const tr = tv ? new TransmisjaFP(s, tMecz, tv.prof, tv.wpisy) : null;
    const komentarz: KomentarzWlasny | null = tv ? { ...kontekstKomentarzaFP(s, tMecz, { realizacja: tv.o.realizacja, widzow, pojemnosc: mecz.obiekt.pojemnosc }),
      podlacz: (k) => { kom.current = k; return () => { if (kom.current === k) kom.current = null; }; } } : null;
    if (tr && komentarz) tr.podepnij(komentarz.kontekst);
    // komentarz duetu i spiker w minucie, którą scena właśnie pobiera z silnika hali (relacja w panelu — ten sam przebieg)
    const minuta = (min: number) => { const w = b.hala.zrodlo.minuta(min);
      if (tv) setNTv(Math.max(1, tv.wpisy.filter((x) => Number(x.min.split(":")[0]) <= min).length));
      if (tr) { try { const r = tr.minuta(min, w); for (const z of r.szyna) nadajZdarzenie3D(z); const t = performance.now();
        for (const sd of r.timeouty) kom.current?.czasNaZadanie(sd, t); kom.current?.fauleAkumulowane(w.fauleAkum[0], w.fauleAkum[1], t, bezRzutu10m(w as MinutaFP)); tr.wyslij(r.grafiki); setWersjaTv((x) => x + 1); } catch { /* transmisja nie zatrzymuje meczu */ } }
      spiker.minuta(min, w); // spiker: gole gospodarzy, time-out, faule akumulowane, przerwa, ostatnia minuta, frekwencja (napisy także bez głosu)
      return w; };
    const projekt = (sd: 0 | 1) => ({ ...(b.hala.projekt?.(sd) ?? {}), herb: herbDruzyny(s, mecz.nazwy[sd]),
      naszywki: (() => { try { return naszywkiProjektu(naszywkiFP(s, mecz.L, mecz.nazwy[sd])); } catch { return undefined; } })() });
    // 2.1.26: zespół sędziowski z modułu AI sędziów hali (aiSedziowMeczuFP — obsada meczu); scena S4 czyta pole `aiSedziow` po dopisaniu haka
    return { termin: b.termin, stroje: b.stroje, hala: { ...b.hala, projekt, zrodlo: { ...b.hala.zrodlo, minuta }, aiSedziow: aiSedziowMeczuFP(s, mecz.L, mecz.kol, mecz.m) }, dyscyplina: { ...b.dyscyplina, obiekt } as typeof b.dyscyplina, spiker, tr, komentarz, widzow };
  }, [s, mecz, tv]);
  useEffect(() => { aktywna.current = true; sc.spiker.start(); return () => { aktywna.current = false; sc.spiker.stop(); }; }, [sc]);
  useEffect(() => sluchajZdarzen3D((z) => { if (z.typ === "gol") setWersjaTv((x) => x + 1); }), []); // belka: wynik odsłonięty golem w 3D (TransmisjaFP.gol)
  const koniec = () => { try { if (sc.tr) { const r = sc.tr.koniec(); for (const z of r.szyna) nadajZdarzenie3D(z); sc.tr.wyslij(r.grafiki); } } catch { /* — */ }
    setTimeout(zamknij, Math.max(7000, sc.spiker.koniec() + 1500)); };
  useEffect(() => { wyciszMuzyke(true); return () => { wyciszMuzyke(false); zamilknij(); try { dzwiekMeczu.stop(); } catch { /* — */ } }; }, []);
  return (
    <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 50, backgroundColor: "#000" }}>
      <MeczGrany3D s={s} hala={sc.hala} stroje={sc.stroje} dyscyplina={sc.dyscyplina} data={sc.termin?.data} godz={sc.termin?.godz} temp={sc.termin?.temp} onKoniec={koniec} onGotowe={(u) => { stanPowt.podepnij(u.narz); setGotowa(true); }} />
      {tv ? (() => { const t0 = tablicaTV(mecz.L, mecz.m.a, mecz.m.b, tv.wpisy, nTv), tb = (sc.tr ? sc.tr.tablica(t0) : t0) as TablicaHalowa;
        return <MostOprawyFP o={tv.o} prof={tv.prof} tablica={tb} herb={herbBelki(tb)} powt={powt} />; })() : null}
      {tv && sc.tr ? <OprawaZdarzenFP s={s} o={tv.o} prof={tv.prof} tr={sc.tr} powt={powt} gotowa={gotowa} herb={(n, r) => <HerbFP nazwa={n} rozmiar={r} />} /> : null}
      {/* komentarz duetu (sprawozdawca + ekspert) — ten sam moduł i miejsce napisów co w 11 × 11 (nad mini-mapą), wyciszony w powtórce */}
      {sc.komentarz ? <View pointerEvents="none" style={{ position: "absolute", left: "22%", right: "22%", top: 0, bottom: "24%" }}><NapisyKomentarza s={s} o={{ widzow: sc.widzow, pojemnosc: mecz.obiekt.pojemnosc }} wlasny={sc.komentarz} wlaczony={!powt} /></View> : null}
      <NapisySpikera />
      <Pressable onPress={zamknij} style={{ position: "absolute", top: 12, right: 12, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 }}>
        <Text style={{ color: "#fff", fontWeight: "800" }}>✕ Zamknij</Text>
      </Pressable>
    </View>);
}
