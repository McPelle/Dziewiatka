// Strona meczu 3D: nasz ekran meczu (MeczNaZywo — przedmecz, scena, oprawa TV, zmiany, przerwa, statystyki) z nowym silnikiem.
// #para=Lech Poznań|Cracovia&minuty=3&poziom=1&gram=1 — mecz od razu (testy).
import { createRoot } from "react-dom/client";
import "../../../src/ui/mecz3d/ubiorPostaci";
import "../../../src/ui/mecz3d/emocjePostaci";
import "../../../src/ui/three/otoczenieNowejSceny";
import { nowaGra } from "../../../src/engine/swiat";
import { autoSklad } from "../../../src/engine/mecz";
import { rozpocznijMeczNaZywo } from "../../../src/engine/meczNaZywo";
import { MeczNaZywo } from "../../../src/ui/MeczNaZywo";
import { MeczGrany3D, type OpcjeMeczuGranego } from "../../../src/ui/mecz3d/MeczGrany3D";
import { dobierzStroje } from "../../../src/ui/strojeDane";
import { zKompletemSedziow } from "../../../src/ui/three/strojSedziego3d";
import { wczytajDaneGry } from "../../../src/ui/zapis";
import { ligaFP, symulujMecz } from "../../../src/engine/futsalPlaza/liga";
import { obiektDruzyny } from "../../../src/engine/futsalPlaza/obiekty";
import { scenaMeczuFP } from "../../../src/ui/futsalPlaza/scenaMeczuFP";
import { wczytajHerbyFederacji } from "../../../src/ui/reprezentacje/herbFederacji";
import { PO_KLUCZU } from "../../../src/engine/naszywkiReprezentacji";
import { zmianaKoszulki } from "../../../src/engine/generatorUbioru/krew";
import { pilkaZimowaMeczu } from "../../../src/engine/realizmMeczu";
import type { StanGry } from "../../../src/engine/types";
import { ustawieniaGry } from "../podlaczenie/most2";
import { PanelUstawienMeczu } from "../podlaczenie/PanelUstawienMeczu";
import { TreningSfg3D } from "../silnik/obraz/TreningSfg3D";
import { trybRamki } from "./most";
import type { ReactElement } from "react";

const q = new URLSearchParams(location.hash.slice(1));
async function start() {
  await wczytajDaneGry().catch(() => undefined);
  if (location.hash === "#most" && window.parent !== window) { const r = createRoot(document.getElementById("root")!); trybRamki((e) => r.render(e)); return; } // otwarte przez grę (kariera, puchar)
  let s = nowaGra("Mecz 3D") as StanGry; const klub = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n)?.id;
  const liga = q.get("liga") ? s.ligi[Number(q.get("liga")) - 1] : undefined; // #liga=7 — dwa pierwsze kluby tej ligi (niższe rozgrywki: inna piłka, niepodgrzewana płyta)
  const [a, b] = (q.get("para") ?? "Lech Poznań|Cracovia").split("|"); let dom = liga?.kluby[0] ?? klub(a) ?? s.ligi[0].kluby[0], gosc = liga?.kluby[1] ?? klub(b) ?? s.ligi[0].kluby.find((k) => k !== dom)!;
  if (q.get("swiat")) { // mecz reprezentacji 11 na 11 tą samą drogą co w grze (MeczSwiata3D): #swiat=POL — najbliższy mecz tej kadry w rozgrywkach świata gry, #swiat=POL|POR — towarzyski
    const [ka, kb] = q.get("swiat")!.split("|"), { stanSwiata, swiatDo } = await import("../../../src/engine/generatorSwiataReprezentacji/stan"), { przygotujMeczSwiata3D } = await import("../../../src/ui/reprezentacje/swiat3d"); let e: unknown = null, mm: unknown = null; if (!kb) swiatDo(s, q.get("dzien") ?? "2026-09-20", true);
    if (!kb) for (const x of Object.values((stanSwiata(s) as unknown as { edycje: Record<string, { kat: string; mecze: { a: string; b: string; ga?: number }[] }> }).edycje ?? {})) { const w = x.kat === "A" ? x.mecze.find((y) => (y.a === ka || y.b === ka) && y.ga == null) : undefined; if (w) { e = x; mm = w; break; } }
    if (!e) { mm = { d: "2026-12-04", a: ka, b: kb ?? "POR", f: "mecz towarzyski" }; e = { id: "szybki-tow", def: "tow", nazwa: "Mecz towarzyski", skrot: "Tow.", kat: "A", konf: "FIFA", rok: 2026, I: [1, 1], stan: "trwa", etap: "", grupy: [], mecze: [mm], zasady: [], zrodla: [] }; }
    const r = await przygotujMeczSwiata3D(s, e as never, mm as never, "A", (mm as { d: string }).d); if (typeof r === "string") console.warn("[kadry]", r); else { [s, dom, gosc] = r; (window as unknown as { __kadry: unknown }).__kadry = { e: (e as { nazwa: string }).nazwa, m: mm }; }
  }
  ustawieniaGry.minuty = Number(q.get("minuty") ?? 3); ustawieniaGry.poziom = Number(q.get("poziom") ?? 1); if (q.get("stary") === "1") ustawieniaGry.nowySilnik = false;
  s.mojKlub = dom; if (!s.taktyka.sklad?.length) s.taktyka.sklad = autoSklad(s, dom, s.taktyka.formacja);
  (window as unknown as { __gra: unknown }).__gra = { s, para: [dom, gosc] };
  if (q.get("napisy")) { // próba napisów na plecach: co trzeci zawodnik ma pseudonim, co trzeci długie nazwisko z polskimi znakami (reszta — swoje nazwisko)
    const D = ["Brzęczyszczykiewicz", "Wąchock-Żółkiewski", "Święchowicz-Ćwikła"]; Object.values(s.zawodnicy).forEach((z, i) => { if (i % 3 === 1) z.napisKoszulki = { typ: "pseudonim", tekst: ["Żubr", "Kosa", "Łowca"][Math.floor(i / 3) % 3] }; else if (i % 3 === 2) z.nazwisko = D[Math.floor(i / 3) % 3]; }); }
  if (q.get("tylko") === "dane") return; // sam świat gry (test kontraktu z ramką)
  const okno = window as unknown as Record<string, unknown>, root = createRoot(document.getElementById("root")!);
  if (q.get("tylko") === "ustawienia") { root.render(<div style={{ position: "absolute", inset: 0, overflow: "auto", background: "#0d1b2a", padding: 14 }}><PanelUstawienMeczu wlaczony={() => q.get("wl") !== "0"} wlacz={() => undefined} pobierz={async () => undefined} /></div>); return; } // #tylko=ustawienia: ekran ustawień nowego meczu
  if (q.get("trening")) { root.render(<div style={{ position: "absolute", inset: 0 }}><TreningSfg3D s={s} klub={dom} rywal={gosc} co={q.get("trening") as "wolny"} dysc={(q.get("dysc") ?? "11") as "11"} onKoniec={() => root.render(<div />)} profil={(q.get("profil") ?? undefined) as OpcjeMeczuGranego["profil"]} szczebel={q.get("szczebel") ? Number(q.get("szczebel")) : undefined} regulatorStaly={!!q.get("szczebel")} onGotowe={(u) => { okno.__rdzen = u; }} /></div>); return; } // #trening=wolny|rozny|karny, z dysc=futsal: karny|przedluzony, z dysc=plaza: karny|wolny
  if (q.get("tylko") === "scena") { // sama scena (zrzuty i pomiary): bez przedmeczu i nakładek; #profil=, szczebel=, widzowie=, noc=, pogoda=, ster=nazwisko
    const m = rozpocznijMeczNaZywo(s, dom, gosc, q.get("ziarno") ? { ziarno: Number(q.get("ziarno")) } : undefined), stroje = zKompletemSedziow(dobierzStroje(s.kluby[dom], s.kluby[gosc], "dom"), s.ligi[m.poziom - 1]?.nazwa ?? "", m.poziom), ster = q.get("ster"), o = q as URLSearchParams;
    if (q.get("puchar")) m.puchar = { nazwa: q.get("puchar")!, dogrywka: true }; // mecz pucharowy: przy remisie dogrywka (pomiar najcięższego przypadku)
    if (q.get("krew")) okno.__krew = (id: string) => { // próba: krwawiąca rana (jak meczNaZywo.przepisyIfab2026) i powrót po #krew=N minutach meczu
      const sd = m.dom.naBoisku.includes(id) ? "dom" as const : "gosc" as const, zr = sd === "dom" ? m.dom : m.gosc, zk = { ...zmianaKoszulki({ id, sd, min: m.min, numer: s.zawodnicy[id]?.numer ?? 0, poziom: m.poziom, organizator: "PZPN", koszulka: "#ffffff", klucz: "proba", klubId: zr.klubId }), rana: (q.get("rana") ?? "luk") as "luk", opatrunek: (q.get("rana") === "glowa" ? "opaska" : "plaster") as "plaster", wraca: m.min + Number(q.get("krew")) };
      zr.naBoisku = zr.naBoisku.filter((x) => x !== id); (m.pozaBoiskiem ??= []).push({ sd, id, wraca: zk.wraca, krew: true }); (m.koszulkiZapasowe ??= []).push(zk); };
    if (q.get("zima") === "1") { pilkaZimowaMeczu(s, m); const pw = (m as unknown as { realizm?: { pogoda?: { zimowa?: boolean } } }).realizm?.pogoda; if (pw) pw.zimowa = true; } // próba piłki zimowej: płyta pod śniegiem
    if (q.get("wyjscie") !== "1") m.min = Number(q.get("od") ?? 1); // bez wyjścia z tunelu — od razu gra
    okno.__pokazPowtorke = () => { const L = m.skroty ?? [], k = [...L].reverse().find((x) => x.gol) ?? L[L.length - 1]; if (!k) return "brak skrótu"; okno.__rdzen = null; root.render(<div style={{ position: "absolute", inset: 0 }}><MeczGrany3D key={`p${k.min}`} s={s} m={m} stroje={stroje} bezPowloki tempo={1} powtorkaAkcji={{ sek: k.sek.map((p) => ({ ...p })), id: 1 }} profil={(o.get("profil") ?? undefined) as OpcjeMeczuGranego["profil"]} regulatorStaly onGotowe={(u) => { okno.__rdzen = u; }} /></div>); return `${k.min} ${k.tekst} klip ${k.sek.map((p) => (p as { klip?: number }).klip).filter(Boolean)}`; }; // powtórka na żądanie jak w ekranie meczu
    okno.__zamknijMecz = () => { okno.__rdzen = null; root.render(<div />); setTimeout(() => root.render(<p />), 400); }; // wyjście w dowolnej chwili (narzedzia/wyjscie-z-meczu.mjs); drugie rysowanie jak w grze: React trzyma ostatnią zmianę stanu do następnego
    okno.__nastepnyMecz = (nr: number, ciSami = false) => { // następny mecz w tej samej karcie (pamięć przy kolejnych wejściach): poprzednia scena znika, rywal i ziarno inne; `ciSami` — ten sam mecz jeszcze raz: pamięć nie może wtedy rosnąć
      okno.__rdzen = null; root.render(<div />); setTimeout(() => { const lista = Object.values(s.kluby).filter((k) => k.poziom === s.kluby[dom].poziom && k.id !== dom && k.id !== gosc), g2 = ciSami ? gosc : lista[(nr * 5) % lista.length].id, m2 = rozpocznijMeczNaZywo(s, dom, g2, { ziarno: ciSami ? Number(q.get("ziarno") ?? 5) : 100 + nr }); if (q.get("wyjscie") !== "1") m2.min = 1;
        root.render(<div style={{ position: "absolute", inset: 0 }}><MeczGrany3D key={`m${nr}`} s={s} m={m2} stroje={zKompletemSedziow(dobierzStroje(s.kluby[dom], s.kluby[g2], "dom"), s.ligi[m2.poziom - 1]?.nazwa ?? "", m2.poziom)} bezPowloki tempo={1} noc={o.get("noc") === "1"} widzowie={o.get("widzowie") ? Number(o.get("widzowie")) : undefined} profil={(o.get("profil") ?? undefined) as OpcjeMeczuGranego["profil"]} regulatorStaly onGotowe={(u) => { okno.__rdzen = u; }} /></div>); }, 1500); };
    root.render(<div style={{ position: "absolute", inset: 0 }}><MeczGrany3D s={s} m={m} stroje={stroje} bezPowloki tempo={1} noc={o.get("noc") === "1"} pogoda={(o.get("pogoda") ?? undefined) as OpcjeMeczuGranego["pogoda"]} widzowie={o.get("widzowie") ? Number(o.get("widzowie")) : undefined}
      profil={(o.get("profil") ?? undefined) as OpcjeMeczuGranego["profil"]} szczebel={o.get("szczebel") ? Number(o.get("szczebel")) : undefined} regulatorStaly sterowany={ster ? [...m.dom.naBoisku].find((id) => s.zawodnicy[id]?.nazwisko === ster) ?? m.dom.naBoisku[9] : undefined} onGotowe={(u) => { okno.__rdzen = u; }} /></div>);
    return;
  }
  if (q.get("tylko") === "rozgrywki") { // mecz z dowolnych rozgrywek hali i plaży, tak jak pokazuje go gra: #tylko=rozgrywki&dysc=futsal|plaza&szukaj=Puchar Polski&co=karne|dogrywka|finał&nr=0
    const { rozegrajSezon } = await import("../narzedzia/sezon-probny"), { meczeRozgrywekFP, przygotujMeczFP } = await import("../podlaczenie/rozgrywkiFP"), { ScenaFP } = await import("../../../src/ui/futsalPlaza/Mecz3DFP"); await wczytajHerbyFederacji(); rozegrajSezon(s);
    const co = q.get("co") ?? "", l = meczeRozgrywekFP(s, q.get("dysc") === "plaza" ? "plaza" : "futsal", "2099-12-31").filter((o) => o.rozgrywki.includes(q.get("szukaj") ?? "") && (co === "karne" ? !!o.d.karne : co === "dogrywka" ? !!o.d.dogr && !o.d.karne : !co || o.etap.includes(co))), o = l[Number(q.get("nr") ?? 0)]; okno.__opisMeczu = o ? `${o.rozgrywki} · ${o.etap} · ${o.nazwy[0]} ${o.wynik} ${o.nazwy[1]}` : "brak meczu"; if (!o) return;
    okno.__opcjeSceny = { regulatorStaly: true, bezPowloki: true, ...(q.get("profil") ? { profil: q.get("profil") } : {}), ...(q.get("szczebel") ? { szczebel: Number(q.get("szczebel")) } : {}) }; Object.defineProperty(okno, "__rdzen", { configurable: true, get: () => okno.__rdzenFP }); const mecz = await przygotujMeczFP(s, o); okno.__zamknijMecz = () => { root.render(<div />); setTimeout(() => root.render(<p />), 400); }; okno.__wynikLigi = [o.d.ga, o.d.gb]; const S = ScenaFP as unknown as (p: { s: StanGry; mecz: unknown; zamknij: () => void }) => ReactElement; root.render(<div style={{ position: "absolute", inset: 0 }}><S s={s} mecz={mecz} zamknij={() => { okno.__zamkniety = true; }} /></div>); return;
  }
  if (q.get("tylko") === "obiekty") { // same hale albo areny, bez meczu: #tylko=obiekty&dysc=futsal|plaza&ligi=fEkstra,f1&nr=0,1,2&kamera=tv|rog|gora
    const { podgladObiektow } = await import("./podgladObiektow"), dysc = q.get("dysc") === "plaza" ? "plaza" as const : "futsal" as const; okno.__obiekty = await podgladObiektow(s, dysc, (q.get("ligi") ?? (dysc === "plaza" ? "pEkstra" : "fEkstra")).split(","), (q.get("nr") ?? "0,1,2,3").split(",").map(Number), { w: Number(q.get("w") ?? 960), h: Number(q.get("h") ?? 442), kamera: q.get("kamera") ?? "tv", zapelnienie: Number(q.get("ludzie") ?? 0.8), fov: Number(q.get("fov") ?? 0) }).catch((e: unknown) => { console.error("[obiekty]", e); return []; }); return;
  }
  if (q.get("tylko") === "hala") { // mecz hali albo plaży w tej samej scenie: #tylko=hala&dysc=futsal|plaza&kol=0&mecz=0[&kadry=…]
    if (q.get("kadry")) await wczytajHerbyFederacji(); // herby i stroje kadr przed budową sceny, jak w grze
    const dysc = q.get("dysc") === "plaza" ? "plaza" as const : "futsal" as const, L = ligaFP(s, dysc === "futsal" ? "fEkstra" : "pEkstra", s.sezon, undefined), kol = Number(q.get("kol") ?? 0), [ia, ib] = L.terminarz[kol][Number(q.get("mecz") ?? 0)], m = symulujMecz(s, L, kol, ia, ib), dr = L.druzyny[ia], /* kadry=klucz|rok|etap|gospodarz|gość — mecz reprezentacji (np. uefa:euroF|2030|finał|Polska|Portugalia) */ kd = q.get("kadry")?.split("|"), wp = kd ? PO_KLUCZU[kd[0]] : undefined, nazwy: [string, string] = kd && wp ? [kd[3], kd[4]] : [dr.nazwa, L.druzyny[ib].nazwa], sc = scenaMeczuFP(s, L, kol, m, obiektDruzyny(s, dr.nazwa, dr.miasto ?? "", dysc, L.poziom), nazwy, kd && wp ? { kadra: true } : {});
    if (kd && wp) sc.hala.zrodlo = { ...sc.hala.zrodlo, kadry: { wpis: wp, rok: Number(kd[1]), etap: kd[2] } } as typeof sc.hala.zrodlo;
    okno.__zamknijMecz = () => { okno.__rdzen = null; root.render(<div />); setTimeout(() => root.render(<p />), 400); };
    okno.__nastepnyMecz = (nr: number, ciSami = false) => { okno.__rdzen = null; root.render(<div />); setTimeout(() => { const k2 = ciSami ? kol : kol + nr, [a, b] = L.terminarz[k2][ciSami ? Number(q.get("mecz") ?? 0) : 0], m2 = symulujMecz(s, L, k2, a, b), d2 = L.druzyny[a], s2 = scenaMeczuFP(s, L, k2, m2, obiektDruzyny(s, d2.nazwa, d2.miasto ?? "", dysc, L.poziom), [d2.nazwa, L.druzyny[b].nazwa], {}); root.render(<div style={{ position: "absolute", inset: 0 }}><MeczGrany3D key={`m${nr}`} s={s} hala={s2.hala} stroje={s2.stroje} dyscyplina={s2.dyscyplina} data={s2.termin?.data} profil={(q.get("profil") ?? undefined) as OpcjeMeczuGranego["profil"]} regulatorStaly bezPowloki tempo={1} onGotowe={(u) => { okno.__rdzen = u; }} /></div>); }, 1500); };
    okno.__wynikLigi = [m.ga, m.gb]; root.render(<div style={{ position: "absolute", inset: 0 }}><MeczGrany3D s={s} hala={sc.hala} stroje={sc.stroje} dyscyplina={sc.dyscyplina} szczebel={q.get("szczebel") ? Number(q.get("szczebel")) : undefined} data={sc.termin?.data} profil={(q.get("profil") ?? undefined) as OpcjeMeczuGranego["profil"]} regulatorStaly bezPowloki tempo={1} onGotowe={(u) => { okno.__rdzen = u; }} /></div>); return;
  }
  root.render(<div style={{ position: "absolute", inset: 0 }}><MeczNaZywo s={s} para={[dom, gosc]} onKoniec={() => undefined} onAnuluj={() => undefined} /></div>);
}
void start();
