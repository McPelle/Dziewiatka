// Harness zrzutów meczu hali i plaży w nowej scenie 3D (sesja 3): MeczGrany3D (sesja 4) w PRAWDZIWYM obiekcie gospodarza (stadionFP),
// minuty z silnika hali (minutaFP), profil dyscypliny (profilDyscypliny3d). #hala=futsal|plaza, profil=…, tempo=N.
// 2.1.27 (tunel plaży wg rangi): #liga=pEkstra|pI (rozgrywki z gry), #poziom=N (np. 3 — turniej amatorski / niższy szczebel), #faza=final|turniejMP|…,
// #kadra=1 (reprezentacja), #noc=1 i #godz=HH:MM (pora meczu). 2.1.27 (G58): temperatura ubioru z terminu plaży (#stare=1 — bez terminu,
// jak przed poprawką: data gry i zapas miesiąca).
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra } from "../../src/engine/swiat";
import { wczytajDaneGry } from "../../src/ui/zapis";
import { ligaFP, symulujMecz } from "../../src/engine/futsalPlaza/liga";
import { plotnaMeczuFP } from "../../src/ui/futsalPlaza/flagiKadryFP";
import { ubiorKadry } from "../../src/ui/kibice/ubiorKadry";
import { obiektDruzyny } from "../../src/engine/futsalPlaza/obiekty";
import { MeczGrany3D } from "../../src/ui/mecz3d/MeczGrany3D";
import "../../src/ui/mecz3d/ubiorPostaci"; // haki ubioru i emocji jak w aplikacji (ui/leniwe/trojwymiar)
import "../../src/ui/mecz3d/emocjePostaci";
import "../../src/ui/three/otoczenieNowejSceny"; // jak w grze (leniwe/trojwymiar): hak otoczenia — kibice z bliska
import { ustawStroj } from "../../src/engine/futsalPlaza/stroje";
import { scenaMeczuFP } from "../../src/ui/futsalPlaza/scenaMeczuFP";
import { HERBY_FUTSAL } from "../../src/data/herbyFutsal";
import { herbKadry, naszywkiProjektu } from "../../src/ui/naszywkiObraz"; import { kodKadry, wczytajHerbyFederacji } from "../../src/ui/reprezentacje/herbFederacji";
import { naszywkiFP } from "../../src/engine/futsalPlaza/umowy";
import { MostOprawyFP } from "../../src/ui/transmisja/most3d";
import { oprawaRozgrywekFP, profilOprawyFP } from "../../src/engine/futsalPlaza/oprawaTV";
import { tablicaTV } from "../../src/engine/futsalPlaza/grafikaTV";
import { relacjaMeczu } from "../../src/engine/futsalPlaza/relacja";
import { herbBelki, HerbFP } from "../../src/ui/futsalPlaza/HerbFP";
import { OprawaZdarzenFP } from "../../src/ui/futsalPlaza/OprawaZdarzenFP";
import { TransmisjaFP } from "../../src/ui/futsalPlaza/transmisjaFP";
import { sluchajZdarzen3D } from "../../src/ui/three/zdarzenia3d";

const q = new URLSearchParams(location.hash.slice(1));
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** gotowa = scena 3D zbudowana (window.__rdzen — jak onGotowe w Mecz3DFP) */
function PoGotowej({ children }: { children: (g: boolean) => React.ReactNode }) {
  const [g, setG] = React.useState(false); React.useEffect(() => { const t = setInterval(() => { if ((window as any).__rdzen) { setG(true); clearInterval(t); } }, 200); return () => clearInterval(t); }, []);
  return <>{children(g)}</>;
}
async function start() {
  const s: any = nowaGra("Zrzuty hali 3D");
  const d = (q.get("hala") ?? "futsal") as "futsal" | "plaza";
  const L = ligaFP(s, q.get("liga") ?? (d === "futsal" ? "fEkstra" : "pEkstra"), s.sezon, undefined);
  if (q.get("poziom")) L.poziom = +q.get("poziom")!; // ranga z danych meczu (poziom ligi) — zrzuty rangi „brama”
  const [i, j] = L.terminarz[0][+(q.get("para") ?? 0)]; /* para kolejki (zrzuty nagrań: gol z przewrotki na początku) */ const m = symulujMecz(s, L, 0, i, j); L.wyniki[0] = [m];
  const dom = L.druzyny[m.a]; const ob = obiektDruzyny(s, dom.nazwa, dom.miasto ?? "", d, L.poziom); if (q.get("zapelnienie")) (ob as any).zapelnienie = +q.get("zapelnienie")!; // odbiór frekwencji
  /* mecz kadr: ?nazwy=Polska,Hiszpania — stroje, herby i koło środkowe jak w Mecz3DFP */ const kadry = q.get("nazwy")?.split(",") as [string, string] | undefined; if (kadry) await wczytajHerbyFederacji();
  const nz = kadry ?? [L.druzyny[m.a].nazwa, L.druzyny[m.b].nazwa]; const hu = (n: string) => { const kk = kodKadry(n); if (kk) return herbKadry(kk) ?? null; const x = HERBY_FUTSAL[n] as any; return typeof x === "string" ? x : x?.uri ?? x?.default ?? null; };
  const herbSrodka = d === "futsal" && q.get("herbSrodka") !== "0" ? hu(nz[0]) ?? undefined : undefined; // jak Mecz3DFP (2.1.27)
  if (kadry) (ob as any).kadry = kadry.map((n) => ubiorKadry(n)); if (kadry) (ob as any).plotna = plotnaMeczuFP(kadry, d as any, q.get("mecz") ?? "1", Object.values(s.kluby));
  const sc = scenaMeczuFP(s, L, 0, m, { ...(ob as any), ...(herbSrodka ? { herbSrodka } : {}) }, nz as [string, string], { faza: (q.get("faza") as any) ?? undefined, kadra: q.get("kadra") === "1" });
  const p0 = sc.hala.projekt; sc.hala.projekt = (sd) => ({ ...(p0?.(sd) ?? {}), herb: hu(nz[sd]), naszywki: naszywkiProjektu(naszywkiFP(s, L, nz[sd])) });
  if (q.get("stroj")) for (const id of [...sc.hala.zrodlo.sklady.flat(), ...(sc.hala.zrodlo.lawka ?? []).flat()]) ustawStroj(s, id, d, q.get("stroj")!, q.get("kolorStroju") ?? "czerwony"); // #stroj=halowki|halowkiTurf|boso|opaski&kolorStroju=… — wybór z zakładki „Hala i plaża” (H49)
  if (q.get("lotny")) { const mi = sc.hala.zrodlo.minuta; sc.hala.zrodlo.minuta = (min) => ({ ...mi(min), lotny: [true, true] }); } // 2.2.0 #lotny=1: lotny bramkarz obu drużyn od pierwszej minuty (zrzuty stroju)
  (window as any).__mecz = { s, L, m, ob };
  // 2.1.27 (zrzuty nagrań MŚ, --nagrania): zdarzenia szyny 3D do okna i techniki goli z minut silnika (przewrotka / wolej wg relacji)
  if (q.get("nagrania")) { const zd: any[] = ((window as any).__zd = []); sluchajZdarzen3D((z: any) => { zd.push({ ...z, tw: performance.now() }); if ((window as any).__pauza?.(z)) (window as any).__klatka = 0; }); // pauza w klatce zdarzenia
    const tech: Record<number, Record<string, string>> = {}; for (let mm = 0; mm < sc.hala.zrodlo.dlugosc; mm++) { const w: any = sc.hala.zrodlo.minuta(mm); if (w.technika) tech[mm] = w.technika;
      const ost = w.sek[w.sek.length - 1]; if (ost?.zdarzenie === "obrona" && !(window as any).__obrona) (window as any).__obrona = { min: mm, kto: ost.nosnik }; }
    (window as any).__tech = tech; }
  const el = (<div style={{ position: "absolute", inset: 0 }}>
    <MeczGrany3D s={s} hala={sc.hala} szczebel={q.get("szczebel") ? +q.get("szczebel")! : undefined} regulatorStaly={!!q.get("szczebel")} {...(q.get("stare") ? {} : { stroje: sc.stroje })} dyscyplina={sc.dyscyplina} noc={q.get("noc") === "1"} data={q.get("stare") ? undefined : sc.termin?.data} godz={q.get("godz") ?? (q.get("stare") ? undefined : sc.termin?.godz)} temp={q.get("stare") ? undefined : sc.termin?.temp} profil={(q.get("profil") as any) ?? undefined} tempo={+(q.get("tempo") ?? "1")}
      czasNaKlatke={() => (window as any).__klatka ?? 0.05} onGotowe={(u) => { (window as any).__rdzen = u; }} />
    {/* nakładka 2D oprawy TV jak w Mecz3DFP (tablica po całej relacji — zrzut belki) */}
    {(() => { const mo = { dysc: d, poziom: L.poziom ?? 1, nazwa: L.nazwa, faza: "liga" as const, etap: "1. KOLEJKA", sezon: s.sezon }; const w = relacjaMeczu(s, L, 0, m);
      const tb = tablicaTV(L, m.a, m.b, w, q.get("przed") ? 0 : w.length) as any /* #przed=1: belka z początku meczu (zdjęcia przedmeczu) */;
      // 2.1.27 #plansze=sklady|koniec: grafiki zdarzeń jak Mecz3DFP (OprawaZdarzenFP + TransmisjaFP) — plansza składów przed meczem
      // albo statystyki po meczu (wszystkie minuty silnika hali przez TransmisjaFP, jak tester sekcji 100)
      const pl = q.get("plansze"); let op: React.ReactNode = null;
      if (pl) { const o = oprawaRozgrywekFP(mo), prof = profilOprawyFP(mo), zr = sc.hala.zrodlo;
        const tr = new TransmisjaFP(s, { L, kol: 0, m, nazwy: nz as [string, string], sklady: zr.sklady, lawka: zr.lawka, zawodnik: sc.hala.zawodnik, kapitanowie: sc.hala.kapitanowie }, prof, w);
        op = <PoGotowej>{(g) => <OprawaZdarzenFP s={s} o={o} prof={prof} tr={tr} powt={false} gotowa={pl === "sklady" && g} herb={(n, r) => <HerbFP nazwa={n} rozmiar={r} />} />}</PoGotowej>;
        if (pl === "koniec") { for (let k = 0; k < zr.dlugosc; k++) tr.minuta(k, zr.minuta(k)); const czekaj = () => (window as any).__rdzen ? setTimeout(() => tr.wyslij(tr.koniec().grafiki.filter((g) => "statystyki" in g)), 1500) : setTimeout(czekaj, 300); czekaj(); } }
      return <><MostOprawyFP o={oprawaRozgrywekFP(mo)} prof={profilOprawyFP(mo)} tablica={tb} herb={herbBelki(tb)} />{op}</>; })()}</div>);
  // --pamiec: wejście do meczu i wyjście z niego jak w grze (odmontowanie sceny); #pamiec=1 startuje bez meczu
  const root = createRoot(document.getElementById("root")!); (window as any).__mecz3d = (wl: boolean) => { if (!wl) (window as any).__rdzen = undefined; root.render(wl ? el : null); }; root.render(q.get("pamiec") ? null : el);
}
void wczytajDaneGry().then(start);
