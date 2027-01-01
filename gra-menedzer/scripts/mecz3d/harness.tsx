// Harness zrzutów nowego meczu 3D (sesja 4): prawdziwy komponent MeczGrany3D na świecie gry (Ekstraklasa), bez reszty aplikacji.
// #hash: profil=iphone17promax|slaby|komputer, tempo=N, noc=1, minuta=M (szybka symulacja do minuty M przed startem sceny).
import { planOpraw } from "../../src/engine/oprawy"; import { planKadryPolski } from "../../src/engine/trybunyKibicow/doBojuPolsko"; import { projektWedrujacej } from "../../src/engine/trybunyKibicow/wedrujaca";
import { kulturaTrybun } from "../../src/engine/flagi";
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo, krokMinuty, sledzZawodnika } from "../../src/engine/meczNaZywo";
import { MeczGrany3D } from "../../src/ui/mecz3d/MeczGrany3D";
// Poprawka w obszarze harnessu zrzutów 3D (właściciel: sesja 4), 2.1.26: haki nowej sceny jak w aplikacji (ui/leniwe/trojwymiar) —
// ubiór, projekt kompletu z herbem i sponsorem, bluzy przedmeczowe (S5), emocje twarzy (S5), otoczenie meczu (S7); bez nich zrzuty
// narzędzi pokazywały koszulki bez nadruków (sprawdzenie S3 25.12: przedmecz i mecz z 2,6 m)
import "../../src/ui/mecz3d/ubiorPostaci";
import "../../src/ui/mecz3d/emocjePostaci";
import "../../src/ui/three/otoczenieNowejSceny";
import { wczytajDaneGry } from "../../src/ui/zapis";
import * as THREE from "three";
import { zrodloProbneFP } from "./zrodloProbneFP";
import type { ProfilSceny } from "../../src/ui/mecz3d/dyscyplinaSceny";
import { dobierzStroje } from "../../src/ui/strojeDane";
import { SCIEZKI } from "../../src/data/sciezki";
import { stworzWlasnyKlub } from "../../src/engine/wlasnyKlub";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { barwyKlubu } from "../../src/data/barwy"; import { sektorGosci } from "../../src/engine/kibice"; import { ekipyWsparcia } from "../../src/engine/kibiceRelacje/wsparcie";
import { zKompletemSedziow } from "../../src/ui/three/strojSedziego3d";

/** #hala=futsal|plaza: test ścieżki hali (mostFP) na prostym obiekcie testowym — właściwa hala / arena: sesja 3 (stadionFP). */
function profilTestowy(d: "futsal" | "plaza"): ProfilSceny {
  const fut = d === "futsal", dl = fut ? 40 : 37, sz = fut ? 20 : 28;
  return { dyscyplina: d, boisko: { dl, sz }, bramka: fut ? { szer: 3, wys: 2, glebokosc: 1, slupek: 0.08 } : { szer: 5.5, wys: 2.2, glebokosc: 1.5, slupek: 0.1 }, naStrone: 5, modelPostaci: fut ? { korki: "IC" } : { boso: true }, // jak profil sesji 3 (Przepis 4)
    pilka: fut ? { r: 0.1, masa: 0.42, e: 0.535, mu: 0.5, crr: 0.02 } : { r: 0.11, masa: 0.42, e: 0.3, mu: 0.8, crr: 0.15 }, sedziowie: [],
    kamera: { wys: 9, odl: 22, fovPoz: 34, wysPrzyBramce: 6, odlPrzyBramce: 14, fovPrzyBramce: 30 },
    obiekt: () => { const g = new THREE.Group();
      const pod = new THREE.Mesh(new THREE.PlaneGeometry(dl + 8, sz + 8), new THREE.MeshStandardMaterial({ color: fut ? "#b9824e" : "#d9c08a", roughness: fut ? 0.45 : 0.95 })); pod.rotation.x = -Math.PI / 2; pod.receiveShadow = true; g.add(pod);
      const lin = new THREE.LineBasicMaterial({ color: fut ? "#ffffff" : "#1d4ed8" }), pts = [[-dl / 2, -sz / 2], [dl / 2, -sz / 2], [dl / 2, sz / 2], [-dl / 2, sz / 2], [-dl / 2, -sz / 2]];
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, 0.01, z))), lin));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.01, -sz / 2), new THREE.Vector3(0, 0.01, sz / 2)]), lin));
      return { grupa: g, kibiceBaza: new Float32Array(0), reflektory: [], siatki: [], aktualizuj: () => {} }; } };
}

const q = new URLSearchParams(location.hash.slice(1)); if (q.get("kombinezony")) (globalThis as any).__kombinezony = true; // #kombinezony=1 — cała grupa pirotechników w białych kombinezonach
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function start() {
// #kreator=slaskie-c-zabrze&barwy=7a1fa2-ffd400 — klub z kreatora w najniższej lidze ścieżki (dom), droga jak w grze: stworzWlasnyKlub → rozpocznijKariere; &poziom=N — ten sam klub po awansie
const sciezkaK = q.get("kreator") ? SCIEZKI.find((x) => x.id === q.get("kreator")) : undefined; let klubK: string | null = null;
let s: any = nowaGra("Zrzuty 3D", sciezkaK);
if (sciezkaK) { const od = [...s.ligi].reverse().find((l: any) => l.kluby.length), k0 = s.kluby[od.kluby[0]], bk = (q.get("barwy") ?? "7a1fa2-ffd400").split("-").map((x) => `#${x}`) as [string, string];
  klubK = stworzWlasnyKlub(s, { nazwa: q.get("nazwa") ?? `KS Kreator ${k0.miasto}`, skrot: "KRE", miasto: k0.miasto, rokZalozenia: 2026, barwy: bk, stadion: "", pojemnosc: 400, wlasciciel: "stowarzyszenie", budzet: "sredni", zastepujeId: k0.id, dolacz: true, akademia: 1 } as any); rozpocznijKariere(s, klubK);
  if (q.get("poziom")) { const l = s.ligi[+q.get("poziom")! - 1]; od.kluby = od.kluby.filter((x: string) => x !== klubK); l.kluby.push(klubK); s.kluby[klubK].poziom = l.poziom; } }
if (q.get("sezon")) s.sezon = +q.get("sezon")!; /* ST2: widownia po latach */
const hala = q.get("hala") as "futsal" | "plaza" | null;
if (hala) { const z = zrodloProbneFP(hala); (window as any).__mecz = { s };
  createRoot(document.getElementById("root")!).render(<div style={{ position: "absolute", inset: 0 }}>
    <MeczGrany3D s={s} hala={{ zrodlo: z, nazwy: ["Rekord Bielsko-Biała", "Piast Gliwice"], zawodnik: (id) => ({ numer: +id.slice(-1) + 1 }) }} dyscyplina={profilTestowy(hala)} noc={false} profil={(q.get("profil") as any) ?? undefined}
      tempo={+(q.get("tempo") ?? "1")} czasNaKlatke={() => (window as any).__klatka ?? 0.05} onGotowe={(u) => { (window as any).__rdzen = u; }} /></div>);
  return; }
// #kadra=POL-GER&ed=eleuro2028|ln2027|ms2026|tow — mecz reprezentacji dokładnie tą drogą co w grze (ui/reprezentacje/MeczSwiata3D → przygotujMeczSwiata3D)
let paraK: [string, string] | null = null; if (q.get("kadra")) { const [ka, kb] = q.get("kadra")!.split("-"), id = q.get("ed") ?? "eleuro2028", d = q.get("data")?.slice(0, 10) ?? "2027-03-26", e = { id, def: id === "tow" ? "tow" : "test", nazwa: id === "tow" ? "Mecz towarzyski" : "Test", skrot: "", kat: "A", konf: "UEFA", rok: +(id.match(/\d{4}/)?.[0] ?? 2027), gosp: [], mecze: [], grupy: [] };
  const x = await (await import("../../src/ui/reprezentacje/swiat3d")).przygotujMeczSwiata3D(s, e as any, { d, a: ka, b: kb, f: q.get("faza") ?? "Grupa A" } as any, "A", d); if (typeof x === "string") throw new Error(x); s = x[0]; paraK = [x[1], x[2]]; }
const liga = s.ligi[Math.max(0, +(q.get("poziom") ?? "1") - 1)]; // #poziom=4 — IV liga (murawa bez podgrzewania)
const lech = Object.values(s.kluby).find((k: any) => k.nazwa === (q.get("gosp") ?? "Lech Poznań")) as any; // #gosp=<nazwa> — inny gospodarz (stadion)
// mecz dwóch drużyn AI (składy z autoSkładu silnika); „mój klub” z innej ligi — jak w laboratorium
const gospN = q.get("gosp") ? (Object.values(s.kluby).find((k: any) => k.nazwa === q.get("gosp")) as any)?.id : undefined; /* ?gosp=<nazwa> — inny gospodarz (napisy z krzesełek, stadiony) */ const gosp = gospN ?? (liga === s.ligi[0] ? lech?.id : undefined) ?? liga.kluby[0];
s.mojKlub = paraK?.[0] ?? klubK ?? s.ligi[1].kluby[0];
// mecz wzorcowy (scena wzorcowa 26.12): Lech Poznań – Cracovia; #rywal=<nazwa> — inny gość; inna liga — pierwszy mecz gospodarza
const rywal = Object.values(s.kluby).find((k: any) => k.nazwa === (q.get("rywal") ?? "Cracovia")) as any;
const para = paraK ?? (klubK ? [klubK, s.ligi.find((l: any) => l.kluby.includes(klubK)).kluby.find((x: string) => x !== klubK)] as [string, string] : null) ?? ((gosp === lech?.id || gospN) && rywal && rywal.id !== gosp ? [gosp, rywal.id] : null) ?? liga.terminarz.flat().find(([d, g]: [string, string]) => d === gosp && g !== PAUZA) ?? liga.terminarz[0][0];
const m = rozpocznijMeczNaZywo(s, para[0], para[1]);
if (q.get("graffiti")) m.graffitiSektora = q.get("graffiti")!; // PK35: napis na ścianie sektora gości
if (q.get("maskotka")) s.kluby[m.dom.klubId].tozsamosc = { ...(s.kluby[m.dom.klubId].tozsamosc ?? {}), maskotka: q.get("maskotka") };
if (q.get("polewaczka")) m.bezp = { ryzyko: 0, derby: false, widzowie: +(q.get("widzowie") ?? "3000"), poziom: +(q.get("poziom") ?? "1"), polewaczka: true }; // mecz podwyższonego ryzyka bez derbów (kosa)
const do_ = +(q.get("minuta") ?? "0"); while (m.min < do_ && !m.koniec) krokMinuty(s, m);
const ster = m.dom.naBoisku.find((id: string) => s.zawodnicy[id]?.poz === "N") ?? m.dom.naBoisku[9];
sledzZawodnika(m, ster, "zawodnik", true);
// sektor gości jak w grze (MeczNaZywo: kibice gości z engine/kibice.sektorGosci, mecz bez derby) — bez tego m.sektorGosci = 0
// i scena nie sadza kibiców gości w ich barwach (warunek goscie w MeczGrany3D)
{ const kd = s.kluby[para[0]], kg = s.kluby[para[1]], sg = sektorGosci(s, kd, false); const g = sg.zamkniety ? 0 : Math.min(sg.miejsca, Math.round(sg.miejsca * (0.35 + kg.renoma * 0.5)));
  if (g > 0 && !(q.get("widzowie") === "0")) m.sektorGosci = g; }
// ?zgoda=1 — mecz zgody (kibice przemieszani w młynie), ?wsparcie=1 — grupy zaprzyjaźnionych klubów w młynie i w sektorze gości
if (q.get("zgoda")) m.zgodaMecz = true; if (q.get("wsparcie")) { const kd = s.kluby[para[0]], kg = s.kluby[para[1]], w = (a: any, b: any) => ekipyWsparcia(s, a, b, kd.miasto, true).map((x) => ({ nazwa: x.klub.nazwa, kolory: barwyKlubu(x.klub.nazwa), osob: x.osob })); m.wsparcie = { dom: w(kd, kg), gosc: w(kg, kd) }; console.log("wsparcie", JSON.stringify(m.wsparcie)); } // prawdziwe zgody tych klubów, jak na derbach
if (q.get("puchar")) m.puchar = { ...(m.puchar ?? {}), nazwa: q.get("puchar")! } as any; // #puchar=Liga Europy — oprawa UEFA (akredytacje)
m.kultura ??= { dom: kulturaTrybun(s, s.kluby[m.dom.klubId]), gosc: kulturaTrybun(s, s.kluby[m.gosc.klubId]) }; // jak w grze (MeczNaZywo) — bez tego trybuny bez flag
if (q.get("bezpiro")) (m as any).oprawyPlan = []; /* sama płachta z części „s”, bez dymu z zaplanowanego pokazu */ (window as any).__mecz = { s, m }; /* po jednej oprawie kadry każdego rodzaju i wędrująca (zrzuty --akcje --czesc k) */ (window as any).__oprawyKadry = () => { const w = new Map<string, any>(); for (const r of ["Niemcy", "Holandia", "Litwa", "Malta", "Szkocja", "Walia", "Czechy", "Dania", "Austria", "Norwegia", "Francja", "Belgia", "Irlandia", "Turcja"]) for (const o of planKadryPolski(2026, r, "gospodarzy", 2)) if (!w.has(o.id.split("|")[1])) w.set(o.id.split("|")[1], o); const kl = s.ligi[0].kluby.map((id: number) => ({ klub: s.kluby[id].nazwa })); w.set("wedrujaca", projektWedrujacej(s, s.kluby[para[0]], 7, kl.slice(1, 5) as never)); return [...w]; }; (window as any).__oprawy = (n: number, wsz = false) => { const l: any[] = []; for (let i = 0; i < n * 6 && l.length < n; i++) for (const p of planOpraw(s, s.kluby[para[0]], s.kluby[para[1]], { derby: "Derby", zgoda: null, gosci: 800, silaD: 0.95, silaG: 0.7, widzowie: +(q.get("poziom") ?? "1") > 5 ? 180 : +(q.get("poziom") ?? "1") > 1 ? 5000 : 30000 } as any)) if (p.sektor === "gospodarzy" && (wsz ? !["szaliki", "flagi_na_kijach", "folie", "kartoniada"].includes(p.o.rodzaj) : p.o.rodzaj === "sektorowka")) l.push(p.o); return l; };
// stroje jak w grze (MeczNaZywo / PowtorkaSkrotu3D): dobór wg uchwały PZPN (bez kolizji barw, bramkarz kontrastuje) + komplet sędziów
const stroje = zKompletemSedziow(dobierzStroje(s.kluby[para[0]], s.kluby[para[1]], para[0] === s.mojKlub ? "dom" : "gosc"), s.ligi[m.poziom - 1]?.nazwa ?? "", m.poziom, m.puchar?.nazwa);
createRoot(document.getElementById("root")!).render(
  <div style={{ position: "absolute", inset: 0 }}>
    <MeczGrany3D s={s} m={m} stroje={stroje} szczebel={q.get("szczebel") ? +q.get("szczebel")! : undefined} sterowany={ster} pogoda={(q.get("pogoda") as any) ?? undefined} data={q.get("data") ? new Date(q.get("data")!) : undefined} widzowie={q.get("widzowie") ? +q.get("widzowie")! : undefined} noc={q.get("noc") === "1" ? true : q.get("noc") === "auto" ? undefined : false} godz={q.get("godz") ?? undefined} profil={(q.get("profil") as any) ?? undefined} tempo={+(q.get("tempo") ?? "1")} aiSesji6={q.get("ai6") !== "0"} regulatorStaly={q.get("staly") === "1"} czasNaKlatke={() => (window as any).__klatka ?? 0.05}
      onGotowe={(u) => { (window as any).__rdzen = u; }} />
  </div>,
);
}
void wczytajDaneGry().then(start);
