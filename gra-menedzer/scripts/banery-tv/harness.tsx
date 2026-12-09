// Harness zrzutów „Banery TV”: scena meczu bez Mecz3D — zbudujStadion z kontekstem rozgrywek (ustawMeczReklam, jak w Mecz3D),
// tablica wyników z oprawy szczebla (oprawaSzczebla.tablica) z wynikiem i minutą, bandy LED w ruchu, kamera TV jak w Mecz3D.
// Parametry w #hash: sz=ekstraklasa|1liga|…|A|B|C, mecz=liga|lm|kadra|pp, lekka=1, sponsorzy=1 (umowy gracza), min=37
import * as THREE from "three";
import { zbudujStadion, swiatla } from "../../src/ui/three/stadion3d";
import { ustawMeczReklam, planBand } from "../../src/ui/three/sponsorzyStadionu3d";
import { DL, SZ } from "../../src/ui/three/trybuny3d";
import { nowaGra } from "../../src/engine/swiat";
import { szczebelLigi } from "../../src/engine/obsadaSedziowska";
import { oprawaSzczebla } from "../../src/engine/realizmMeczu/szczebel";
import { tozsamoscUefa, tozsamoscLigi } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import type { MeczOpis } from "../../src/engine/generatorNaszywek/typy";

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
const mecz: MeczOpis = rodzM === "lm" ? { rodzaj: "uefa", uefa: "LM", fazaUefa: "ligowa", nazwa: "Liga Mistrzów — Faza ligowa" }
  : rodzM === "kadra" ? { rodzaj: "reprezentacja", nazwa: "Eliminacje MŚ 2030 — Grupa G — 5. kolejka", kat: "A" }
  : rodzM === "pp" ? { rodzaj: "pucharPolski", cwiercfinalPlus: true, nazwa: "STS Puchar Polski — ćwierćfinał" } : null;
const el = document.getElementById("root")!;
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H); renderer.setPixelRatio(1); el.appendChild(renderer.domElement);
const scena = new THREE.Scene(); const lekka = q.get("lekka") === "1";
let op: any; try { op = oprawaSzczebla(s, { domId: klub.id, goscId: rywal.id }); } catch { op = undefined; }
const tablica = rodzM === "kadra" || rodzM === "lm" ? "telebim" : op?.tablica;
ustawMeczReklam(mecz);
const plan = planBand(s, klub);
const stad = zbudujStadion(s, klub, { noc: false, wieczor: false, snieg: false, deszcz: false, widzowie: Math.round(klub.pojemnosc * 0.7), lekka, tablica });
ustawMeczReklam(null);
scena.add(stad.grupa); swiatla(scena, false, false, lekka);
const toz = rodzM === "lm" ? tozsamoscUefa("LM", "ligowa") : (() => { try { return tozsamoscLigi(s.ligi.find((l: any) => l.kluby.includes(klub.id))?.nazwa ?? "", klub.poziom); } catch { return null; } })();
const min = +(q.get("min") ?? 37);
stad.tablica?.(klub.skrot ?? "GOSP", rywal.skrot ?? "GOŚĆ", 1, 0, min, undefined, toz ? { tlo: toz.paleta.tlo, akcent: toz.paleta.akcent, wynikTlo: toz.paleta.wynikTlo, wynikTekst: toz.paleta.wynikTekst, napis: toz.krotka, zegar: `${min}:12` } : undefined);
const cam = new THREE.PerspectiveCamera(34, W / H, 0.5, 900);
const ustaw = (r: string) => { cam.fov = 34;
  if (r === "bramka") cam.position.set(-DL / 2 - 30, 14, 0); else if (r === "szeroko") { cam.fov = 52; cam.position.set(0, 26, SZ / 2 + 44); }
  else if (r === "zblizenie") { cam.fov = 16; cam.position.set(0, 24, SZ / 2 + 50); cam.lookAt(18, 0, -SZ / 2); cam.updateProjectionMatrix(); return; }
  else cam.position.set(0, 30, SZ / 2 + 52);
  cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); };
ustaw("tv");
(window as any).__dzKameraMeczu = ustaw;
(window as any).__dzScena3D = { scena, cam, renderer, stad };
(window as any).__dzBandy = { klub: klub.nazwa, poziom: klub.poziom, sz, mecz: rodzM, rodzaj: plan.rodzaj, led: plan.led, lista: plan.lista.map((x: string) => x.startsWith("¤P|") ? x.split("|")[3] : x), tablica: tablica ?? "z DNA", wywolania: 0 };
let t0 = performance.now();
const petla = () => { const t = performance.now(); stad.ledy?.aktualizuj((t - t0) / 1000); t0 = t; stad.aktualizuj(t / 1000, 0.3); renderer.render(scena, cam); requestAnimationFrame(petla); };
try { petla(); } catch (e) { (window as any).__dzAwaria3D = String(e); }
