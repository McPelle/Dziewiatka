// Harness zrzutów „Banery TV”: scena meczu bez Mecz3D — zbudujStadion z kontekstem rozgrywek (ustawMeczReklam, jak w Mecz3D),
// tablica wyników z oprawy szczebla (oprawaSzczebla.tablica) z wynikiem i minutą, bandy LED w ruchu, kamera TV jak w Mecz3D.
// Parametry w #hash: sz=ekstraklasa|1liga|…|A|B|C, mecz=liga|lm|kadra|pp, lekka=1, sponsorzy=1 (umowy gracza), min=37,
// oprawa=1 (łatka 1.11: oprawa stadionu wg rozgrywek — engine/oprawaStadionu), wyj=9.5 (chwila wyjścia drużyn: łuk, postument, koło), j=0..3 (poziom jakości)
import { ladujZasobyOtoczenia } from "../../src/ui/three/zasobyBlender";
import * as THREE from "three";
import { zbudujStadion, swiatla } from "../../src/ui/three/stadion3d";
import { ustawMeczReklam, planBand } from "../../src/ui/three/sponsorzyStadionu3d";
import { DL, SZ } from "../../src/ui/three/trybuny3d";
import { trescLedGola } from "../../src/engine/reklamyStadionu/ledTresc";
import { nowaGra } from "../../src/engine/swiat";
import { szczebelLigi } from "../../src/engine/obsadaSedziowska";
import { oprawaSzczebla } from "../../src/engine/realizmMeczu/szczebel";
import { tozsamoscUefa, tozsamoscLigi } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import type { MeczOpis } from "../../src/engine/generatorNaszywek/typy";
import { planOprawyStadionu } from "../../src/engine/oprawaStadionu";
import { zbudujOpraweStadionu } from "../../src/ui/three/oprawaStadionu3d";
import { tozsamoscPucharuPolski } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { tozsamoscReprezentacji } from "../../src/engine/realizmMeczu/oprawaRozgrywek/reprezentacje";

import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";
import { wczytajDaneLeniwe } from "../../src/engine/daneLeniwe";
import { wczytajFlagiKibicow } from "../../src/engine/flagiRealne";
import { przygotujUefa } from "../../src/engine/generatorPucharowEuropejskich/most";
import { wczytajDaneRynkuUefa } from "../../src/engine/klubyUefa/rynek";
// sesja 7: dane gry przed nowaGra (jak ui/zapis.ts → wczytajDaneGry) — bez nich nowaGra rzuca „Dane … nie są jeszcze wczytane”
function start() {
  const q = new URLSearchParams(location.hash.slice(1));
  const s: any = nowaGra("BaneryTV");
  const kluby: any[] = Object.values(s.kluby);
  const sz = q.get("sz") ?? "ekstraklasa";
  const szK = (k: any) => szczebelLigi(s.ligi.find((l: any) => l.kluby.includes(k.id))?.nazwa ?? "", k.poziom);
  const kand = kluby.filter((k) => szK(k) === sz).sort((a, b) => b.pojemnosc - a.pojemnosc);
  const klub = q.get("klub") ? kluby.find((k) => k.nazwa === q.get("klub")) : kand[Math.min(kand.length - 1, +(q.get("nr") ?? 0))];
  const rywal = kluby.find((k) => k.id !== klub.id && k.poziom === klub.poziom)!;
  if (q.get("sponsorzy") === "1") { s.mojKlub = klub.id; s.sponsorzy = [["Mleczarnia Gródek", "glowny"], ["Okna Sokolik", "bandy"], ["Piekarnia Kłos", "bandy"], ["Hurtownia Wygasła", "bandy", -1]].map(([nazwa, typ, d]) => ({ nazwa, typ, wartosc: 100000, sezonDo: s.sezon + (d ? +d : 2) })); }
  const rodzM = q.get("mecz") ?? "liga";
  const mecz: MeczOpis = rodzM === "lmpo" ? { rodzaj: "uefa", uefa: "LM", fazaUefa: "playoff", nazwa: "Liga Mistrzów — Runda play-off" } // sesja 7: clean stadium od play-off (art. 73.01)
    : rodzM === "lm" ? { rodzaj: "uefa", uefa: "LM", fazaUefa: "ligowa", nazwa: "Liga Mistrzów — Faza ligowa" }
    : rodzM === "kadra" ? { rodzaj: "reprezentacja", nazwa: "Eliminacje MŚ 2030 — Grupa G — 5. kolejka", kat: "A" }
    : rodzM === "pp" ? { rodzaj: "pucharPolski", cwiercfinalPlus: true, nazwa: "STS Puchar Polski — ćwierćfinał" } : null;
  const el = document.getElementById("root")!;
  const W = innerWidth, H = innerHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H); renderer.setPixelRatio(1); el.appendChild(renderer.domElement);
  const scena = new THREE.Scene(); const lekka = q.get("lekka") === "1";
  let op: any; try { op = oprawaSzczebla(s, { domId: klub.id, goscId: rywal.id }); } catch { op = undefined; }
  const tablica = rodzM === "kadra" || rodzM === "lm" || rodzM === "lmpo" ? "telebim" : op?.tablica;
  ustawMeczReklam(mecz);
  const plan = planBand(s, klub);
  const stad = zbudujStadion(s, klub, { noc: false, wieczor: false, snieg: false, deszcz: false, widzowie: Math.round(klub.pojemnosc * 0.7), lekka, tablica });
  ustawMeczReklam(null);
  scena.add(stad.grupa); swiatla(scena, false, false, lekka);
  const toz = rodzM === "lm" ? tozsamoscUefa("LM", "ligowa") : rodzM === "lmpo" ? tozsamoscUefa("LM", "playoff") : (() => { try { return tozsamoscLigi(s.ligi.find((l: any) => l.kluby.includes(klub.id))?.nazwa ?? "", klub.poziom); } catch { return null; } })();
  const min = +(q.get("min") ?? 37);
  // łatka 1.11: oprawa stadionu (ten sam moduł co Mecz3D)
  let opSt: ReturnType<typeof zbudujOpraweStadionu> | undefined; const wyj = +(q.get("wyj") ?? 0);
  if (q.get("oprawa") === "1") {
    const t = rodzM === "pp" ? tozsamoscPucharuPolski("1/4") : rodzM === "kadra" ? tozsamoscReprezentacji({ repr: "eliminacjeMS", kat: "A", rok: 2030, skrot: "el. MŚ 2030", konf: "UEFA", nazwa: "Eliminacje MŚ 2030", organizator: "UEFA" } as never, null, "Grupa G") : toz;
    if (t) { const pOp = planOprawyStadionu({ t, czysty: plan.czysty, led: plan.led });
      const bandy = stad.grupa.getObjectByName("bandy") as THREE.Mesh | undefined; let odl: number | undefined; if (bandy) { bandy.geometry.computeBoundingBox(); odl = -(bandy.geometry.boundingBox!.min.z) - SZ / 2 - 0.075; }
      opSt = zbudujOpraweStadionu(pOp, { obrysy: stad.obrysy, bandyOdl: odl, jakosc: +(q.get("j") ?? 3), lekka, barierka: plan.rodzaj === "banery" }); scena.add(opSt.grupa); }
  }
  stad.tablica?.(klub.skrot ?? "GOSP", rywal.skrot ?? "GOŚĆ", 1, 0, min, undefined, toz ? { tlo: toz.paleta.tlo, akcent: toz.paleta.akcent, wynikTlo: toz.paleta.wynikTlo, wynikTekst: toz.paleta.wynikTekst, napis: toz.krotka, zegar: `${min}:12` } : undefined);
  const cam = new THREE.PerspectiveCamera(34, W / H, 0.5, 900);
  const ustaw = (r: string) => { cam.fov = 34;
    if (r === "bramka") cam.position.set(-DL / 2 - 30, 14, 0); else if (r === "szeroko") { cam.fov = 52; cam.position.set(0, 26, SZ / 2 + 44); }
    else if (r === "srodek") { cam.fov = 18; cam.position.set(0, 22, SZ / 2 + 50); cam.lookAt(0, 1, -SZ / 2 - 3); cam.updateProjectionMatrix(); return; }
    else if (r === "murawa") { cam.fov = 40; cam.position.set(DL / 2 - 13, 1.7, 5); cam.lookAt(DL / 2 - 19, 0, 0); cam.updateProjectionMatrix(); return; } // sesja 7: murawa z bliska (punkt karny)
    else if (r === "przyBramce") { cam.fov = 30; cam.position.set(DL / 2 - 30, 9, SZ / 2 - 6); cam.lookAt(DL / 2, 0.8, 0); cam.updateProjectionMatrix(); return; }
    else if (r === "trybuna") { cam.fov = 46; cam.position.set(12, 5, 2); cam.lookAt(-12, 9, -SZ / 2 - 14); cam.updateProjectionMatrix(); return; } // sesja 7: trybuna naprzeciw z boiska
    else if (r === "trybunaBlisko") { cam.fov = 40; cam.position.set(DL / 4, 2.2, -SZ / 2 + 3); cam.lookAt(DL / 4 - 12, 5.5, -SZ / 2 - 14); cam.updateProjectionMatrix(); return; } // krzesełka, schody, barierki
    else if (r === "lawka") { cam.fov = 44; cam.position.set(-1, 1.9, SZ / 2 - 7); cam.lookAt(-9, 1.1, SZ / 2 + 2.4); cam.updateProjectionMatrix(); return; } // ławka rezerwowych gospodarzy
    else if (r === "lawkaTyl") { cam.fov = 40; cam.position.set(-3, 3.2, SZ / 2 + 8.5); cam.lookAt(-8, 1.2, SZ / 2 + 2.2); cam.updateProjectionMatrix(); return; } // z trybuny: tył wiaty, pas sponsora
    else if (r === "maszt") { const mm = stad.grupa.getObjectByName("maszt"); const p0 = mm ? mm.position : new THREE.Vector3(DL / 2 + 20, 0, SZ / 2 + 20);
      const k = new THREE.Vector3(-p0.x, 0, -p0.z).normalize(); cam.fov = 38; cam.position.set(p0.x + k.x * 26, 8, p0.z + k.z * 26); cam.lookAt(p0.x, 18, p0.z); cam.updateProjectionMatrix(); return; } // pierwszy maszt w scenie, z boiska
    else if (r === "w2") { cam.fov = 40; cam.position.set(-18, 24, 26); cam.lookAt(-44, 0, -4); cam.updateProjectionMatrix(); return; } // jak W2 sesji 4 (gra przy bramce, trybuna za bramką)
    else if (r === "dach") { cam.fov = 50; cam.position.set(-8, 3, -SZ / 2 + 8); cam.lookAt(-14, 22, -SZ / 2 - 12); cam.updateProjectionMatrix(); return; } // spód dachu (kratownica)
    else if (r === "tunel") { cam.fov = 50; cam.position.set(-6, 7, SZ / 2 - 22); cam.lookAt(1, 1.5, SZ / 2 - 2); cam.updateProjectionMatrix(); return; }
    else if (r === "zblizenie") { cam.fov = 16; cam.position.set(0, 24, SZ / 2 + 50); cam.lookAt(18, 0, -SZ / 2); cam.updateProjectionMatrix(); return; }
    else cam.position.set(0, 30, SZ / 2 + 52);
    cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); };
  ustaw("tv");
  (window as any).__dzKameraMeczu = ustaw;
  // sesja 7: #gol=1 — bandy LED w chwili gola gospodarzy (treść z engine/reklamyStadionu/ledTresc, jak hak w Mecz3D)
  (window as any).__dzGol = () => { const strz = klub.zawodnicy.find((id: string) => s.zawodnicy[id]?.poz === "N") ?? klub.zawodnicy[0];
    const g = trescLedGola(s, { klubStrzelcaId: klub.id, gospodarzId: klub.id, strzelecId: strz, czysty: stad.ledy?.czysty, paletaRozgrywek: toz ? { tlo: toz.paleta.tlo, akcent: toz.paleta.akcent } : undefined });
    if (g) stad.ledy?.gol(g.tlo, g.akcent, g.napis); return g?.napis ?? null; };
  (window as any).__dzScena3D = { scena, cam, renderer, stad };
  (window as any).__dzBandy = { klub: klub.nazwa, poziom: klub.poziom, sz, mecz: rodzM, rodzaj: plan.rodzaj, led: plan.led, czysty: plan.czysty, lista: plan.lista.map((x: string) => x.startsWith("¤P|") ? x.split("|")[3] : x), tablica: tablica ?? "z DNA", wywolania: 0 };
  let t0 = performance.now();
  const petla = () => { const t = performance.now(); stad.ledy?.aktualizuj((t - t0) / 1000); opSt?.aktualizuj(t / 1000, wyj, (t - t0) / 1000); t0 = t; stad.aktualizuj(t / 1000, 0.3); renderer.render(scena, cam); requestAnimationFrame(petla); };
  try { petla(); } catch (e) { (window as any).__dzAwaria3D = String(e); }
}
Promise.all([ladujZasobyOtoczenia().catch(() => undefined) /* modele z Blendera jak w grze (maszty, detale) */, wczytajPrzynaleznosc(), wczytajFlagiKibicow(), przygotujUefa(), wczytajDaneRynkuUefa(), wczytajDaneLeniwe()]).catch((e) => { (window as any).__dzAwaria3D = String(e); }).then(() => { try { start(); } catch (e) { (window as any).__dzAwaria3D = String((e as Error)?.stack ?? e); } });
