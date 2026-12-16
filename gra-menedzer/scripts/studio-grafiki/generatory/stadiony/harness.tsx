// Harness macierzy stadionów: prawdziwy komponent Stadion3DWidok (karta klubu → „Stadion z lotu ptaka”), parametry w #hash:
// klub, miasto, woj, poziom, poj, kolejka, moj=0/1, sponsorzy=1, poza=1 (podgląd startuje POD ekranem — jak w karcie klubu, gdzie trzeba przewinąć).
import React from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import * as S3D from "../../../../src/ui/three/stadion3d";
const { zbudujStadion, swiatla } = S3D;
// kamera orbity: funkcja z bieżącego stadion3d; w buildzie „--przed” (stan z gita bez niej) — dawna formuła
const wysokoscKameryOrbity = (g: THREE.Object3D, r: number, y: number): number => ((S3D as Record<string, unknown>).wysokoscKameryOrbity as ((g: THREE.Object3D, r: number, y: number) => number) | undefined)?.(g, r, y) ?? y;
import { planMeczu } from "../../../../src/ui/three/pogodaSwiatlo";
import { klinKameryTV } from "../../../../src/ui/three/klinKameryTV";
import { zbudujSezon } from "../../../../src/ui/three/pogodaSwiatlo/sezon3d";
import { DL, SZ } from "../../../../src/ui/three/trybuny3d";
import { Stadion3DWidok } from "../../../../src/ui/three/Stadion3DWidok";
import { nowaGra } from "../../../../src/engine/swiat";
import { pojemnoscKlubu } from "../../../../src/data/pojemnosci";
import { domyslnaPozycja, obrysyIstniejacych, walidujPozycje, wymiaryTrybuny, type PozycjaTrybuny } from "../../../../src/engine/ukladTrybun";
import type { Konstrukcja, Strona } from "../../../../src/engine/projektTrybuny";
const q = new URLSearchParams(location.hash.slice(1));
const s: any = nowaGra("Macierz");
const nazwa = q.get("klub") ?? "Lech Poznań", poziom = +(q.get("poziom") ?? 1);
let klub: any = Object.values(s.kluby).find((k: any) => k.nazwa === nazwa);
if (!klub) { klub = Object.values(s.kluby).find((k: any) => k.poziom === Math.min(poziom, s.ligi.length)) ?? Object.values(s.kluby)[0]; klub.nazwa = nazwa; klub.poziom = poziom; }
if (q.get("stadion")) klub.stadion = q.get("stadion"); // duże areny: kształt z data/ksztaltyDuzychStadionow (nazwa obiektu)
if (q.get("miasto")) klub.miasto = q.get("miasto"); if (q.get("woj")) klub.woj = q.get("woj");
klub.pojemnosc = +(q.get("poj") ?? 0) || pojemnoscKlubu(nazwa) || klub.pojemnosc;
const moj = q.get("moj") !== "0"; if (moj) s.mojKlub = klub.id;
if (q.get("kolejka")) s.kolejka = +q.get("kolejka")!;
// sponsorzy=1: podpisane umowy klubu gracza (nośniki na stadionie: dach, pylon, elewacja, maty 3D, ścianka, telebim)
if (q.get("sponsorzy") === "1" && moj) s.sponsorzy = [["Arena Kruszywa", "stadionowy"], ["Mleczarnia Gródek", "glowny"], ["Okna Sokół", "trybuna"], ["Ciepłownia Nadwarciańska", "telebim"], ["Piekarnia Kłos", "bandy"]].map(([nazwa, typ]) => ({ nazwa, typ, wartosc: 100000, sezonDo: (s.sezon ?? 2026) + 2 }));
const poza = q.get("poza") === "1";
// duch=1: projekt nowej trybuny (duch 3D) po stronie `strona` (domyślnie wschodnia), przesuwany palcem w scenie
function Scena() {
  const [poz, setPoz] = React.useState<PozycjaTrybuny | null>(null);
  const duchWl = q.get("duch") === "1";
  const w = wymiaryTrybuny(Math.round(klub.pojemnosc * 0.4), (q.get("konstrukcja") as Konstrukcja) ?? "zelbetowa");
  const ist = obrysyIstniejacych(klub.pojemnosc);
  const p = poz ?? domyslnaPozycja((q.get("strona") as Strona) ?? "wschodnia", w, ist);
  const wal = walidujPozycje(p, w, ist);
  (window as any).__dzDuch = { poz: p, ok: wal.ok, bledy: wal.bledy, ustaw: setPoz };
  const duch = duchWl ? { cx: p.x, cz: p.z, rot: p.rot, dl: w.dl, gl: w.gl, wys: w.wys, rzedy: w.rzedy, ok: wal.ok, dach: true } : null;
  return <div style={{ width: "100%", padding: 16, boxSizing: "border-box" }}>
    {poza && <div id="odstep" style={{ height: 3000, color: "#789" }}>karta klubu…</div>}
    <Stadion3DWidok s={moj ? s : null} swiat={s} klub={klub} duch={duch} onPrzesunDucha={duchWl ? (x, z) => setPoz({ ...p, x, z }) : undefined} /></div>;
}
// mecz=1: scena MECZU bez Mecz3D — zbudujStadion z widzami (widzowie=liczba, domyślnie 90% pojemności) i kamera TV jak w Mecz3D
// (FOV 34°, z boku 30 m nad ziemią); window.__dzScena3D + __dzKameraMeczu(rodzaj) dla generatora trojkatyStadionu.mjs.
// Pogoda: deszcz=1 / snieg=1 / mroz=1 (dach rozsuwany zasunięty); pas=1 — czerwony obrys pasa bezpieczeństwa 6 m / 7,5 m (nad wszystkim).
function ScenaMeczu() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current!; const W = el.clientWidth, H = Math.round(W * 0.56);
    const renderer = new THREE.WebGLRenderer({ antialias: false }); renderer.setSize(W, H); renderer.setPixelRatio(2); el.appendChild(renderer.domElement);
    const scena = new THREE.Scene(); const lekka = q.get("lekka") === "1";
    const widz = +(q.get("widzowie") ?? 0) || Math.round(klub.pojemnosc * 0.9), kg = q.get("goscie")?.split("_");
    const stad = zbudujStadion(s, klub, { noc: false, wieczor: false, snieg: q.get("snieg") === "1", deszcz: q.get("deszcz") === "1", mroz: q.get("mroz") === "1", widzowie: widz, lekka, ...(kg && kg.length >= 2 ? { goscie: { kolory: [kg[0], kg[1]] as [string, string], ile: Math.round(widz * 0.05) } } : {}) });
    scena.add(stad.grupa); swiatla(scena, false, false, lekka);
    if (q.get("pas") === "1") for (const [hx, hz, kol] of [[DL / 2, SZ / 2, 0xffffff], [DL / 2 + 7.5, SZ / 2 + 6, 0xff2020]] as [number, number, number][]) {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]].map(([x, z]) => new THREE.Vector3(x, 0.3, z))), new THREE.LineBasicMaterial({ color: kol, depthTest: false }));
      l.renderOrder = 99; scena.add(l); }
    const box = new THREE.Box3(); stad.grupa.traverse((o) => { if ((o as THREE.Mesh).isMesh && /^trybuna/.test(o.name)) box.expandByObject(o); });
    const R = Math.max(90, box.isEmpty() ? 90 : Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z)), roz = 70 + Math.sqrt(klub.pojemnosc) * 0.9;
    // pora=RRRR-MM-DD (opcjonalnie godz=HH:MM): pory roku ze studia pogody (sezon3d: czapki kibiców zimą, szron/śnieg, liście)
    let sezon: ReturnType<typeof zbudujSezon> = null;
    if (q.get("pora")) { try { const plan = planMeczu(s, klub, new Date(q.get("pora") + "T12:00:00"), q.get("godz") ?? "15:00", { telefon: true, lekka }); sezon = zbudujSezon(scena, plan, stad.grupa, { renderer }); (window as any).__dzSezon = plan.sezon; } catch (e) { (window as any).__dzSezonBlad = String(e); } }
    const cam = new THREE.PerspectiveCamera(34, W / H, 0.5, 900);
    // ujęcia: tv (kamera główna), bramka, gora; trybuna = zbliżenie teleobiektywem na trybunę naprzeciw (jak zrzuty pogody, ok. 28 m),
    // blisko = kamera przy linii bocznej na pierwsze rzędy (kibice 3D), mlyn = sektor za bramką gospodarzy, goscie = róg gości;
    // ukos = ukośnie z góry (~35°, odległość wg obrysu trybun), orbita = start podglądu / tło menu (Stadion3DWidok/Menu),
    // lotptaka = ujęcie „Z lotu ptaka” zwiedzania (prawie pionowo) — widoczność murawy pod dachami dużych aren
    const ustaw = (r: string) => { cam.fov = 34;
      if (r === "ukos") { cam.fov = 50; cam.position.set(-R * 1.25, R * 1.45, R * 1.6); }
      else if (r === "orbita") { cam.fov = 40; cam.position.set(Math.cos(0.6) * roz, wysokoscKameryOrbity(stad.grupa, roz, 18 + 0.6 * roz * 0.55), Math.sin(0.6) * roz); }
      else if (r === "lotptaka") { cam.fov = 40; cam.position.set(0, roz * 1.25, roz * 0.3); } else
      if (r === "bramka") cam.position.set(-DL / 2 - 30, 14, 0); else if (r === "gora") cam.position.set(0, 90, 60);
      else if (r === "trybuna") { cam.fov = 12; cam.position.set(6, 9, -24); cam.lookAt(0, 8, -52); }
      else if (r === "blisko") { cam.fov = 40; cam.position.set(4, 3, -SZ / 2 + 1); cam.lookAt(-6, 5, -SZ / 2 - 12); }
      else if (r === "mlyn") { cam.fov = 22; cam.position.set(-DL / 2 + 14, 6, 6); cam.lookAt(-DL / 2 - 14, 6, -2); }
      else if (r === "goscie") { cam.fov = 22; cam.position.set(DL / 2 - 14, 6, -6); cam.lookAt(DL / 2 + 14, 6, -SZ * 0.27); }
      else if (r === "tvgra") cam.position.set(0, 24, SZ / 2 + 46); // kamera TV w trakcie gry (Mecz3D: panorama operatora)
      else cam.position.set(0, 30, SZ / 2 + 52);
      if (!["trybuna", "blisko", "mlyn", "goscie"].includes(r)) cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      klinTV?.ustaw(r === "tv" || r === "tvgra" ? cam.position : null); }; // klin kamery TV jak w Mecz3D (stan „przed” — bez klina)
    const klinTV = (stad as { otoczenie?: THREE.Object3D }).otoczenie ? klinKameryTV((stad as { otoczenie?: THREE.Object3D }).otoczenie!, stad.grupa, SZ / 2) : null; if (klinTV) renderer.localClippingEnabled = true;
    ustaw("tv"); (window as any).__dzKameraMeczu = ustaw;
    (window as any).__dzScena3D = { scena, cam, renderer, stad };
    let raf = 0; const petla = () => { (stad as any).aktualizuj?.(performance.now() / 1000, 0.3); sezon?.aktualizuj(performance.now() / 1000, cam); renderer.render(scena, cam); raf = requestAnimationFrame(petla); };
    try { petla(); } catch (e) { (window as any).__dzAwaria3D = String(e); }
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={ref} style={{ width: "100%" }} />;
}
createRoot(document.getElementById("root")!).render(q.get("mecz") === "1" ? <ScenaMeczu /> : <Scena />);
