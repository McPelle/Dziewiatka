// OTOCZENIE MECZU 3D — oprawy kibiców (wydzielone 1:1 ze starej sceny three/Mecz3D, 2.1.24): płótno oprawy (sektorówka,
// kartoniada, folie, dwupoziomowa…) — z generatora kibiców (warstwy `render` → zasoby/oprawaRender.meshOprawy) albo dawny rysunek
// z układu barw, hasła i motywu; rozłożenie na kibicach młyna (zasoby/naTrybunie) i flagi na kijach oprawy (flagiOprawy).
// Pokaz w minucie z planu meczu (m.oprawyPlan — engine/oprawy.planOpraw, ten sam w relacji i w 3D) przez 3 minuty.
// Używają: Mecz3D i hak otoczenia nowej sceny (three/otoczenieNowejSceny).
import * as THREE from "three";
import type { Oprawa, PokazOprawy } from "../../../engine/oprawy";
import type { OprawaGen, WarstwaOprawy } from "../../../engine/generatorKibicow/typy";
import { flagiOprawy, meshOprawy } from "../zasoby/oprawaRender";
import { sektorowka, type Sektorowka3D } from "./sektorowka3d";
import { krajZPodpisu } from "../zasoby/flagaKraju3d";
import { plotnaMlyna, type PlotnaMeczu } from "./plotnaMlyna";
import { kartoniada, type Kartoniada3D } from "./kartoniada3d";
import { uniformyTlumu } from "../stadion3d";
import { czytelnaZObuStron, ulozNaTrybunie, type Obrys } from "../zasoby/naTrybunie";

/** Płótno oprawy w×h [m]; `herbUri` — herb klubu (motyw „herb”). */
export function rysujOprawe(o: Oprawa, herbUri: string | undefined, w: number, h: number): THREE.Mesh {
  const rg = (o as Partial<OprawaGen>).render; if (rg) return meshOprawy(rg, w, h, herbUri); // oprawa z generatora kibiców (warstwy)
  const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext("2d")!; const W2 = c.width, H2 = c.height;
  const [a, b] = o.kolory;
  const tlo = () => {
    if (o.uklad === "pasy_pion") for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * W2 / 16, 0, W2 / 16 + 1, H2); }
    else if (o.uklad === "pasy_poziom") for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * H2 / 6, W2, H2 / 6 + 1); }
    else if (o.uklad === "szachownica") for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * W2 / 16, y * H2 / 4, W2 / 16 + 1, H2 / 4 + 1); }
    else if (o.uklad === "ukos") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; for (let i = -4; i < 20; i += 2) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 64 - H2, H2); g.lineTo(i * 64 - H2, H2); g.fill(); } }
    else if (o.uklad === "promienie") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(W2 / 2, H2 / 2); g.arc(W2 / 2, H2 / 2, W2, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2); g.fill(); } }
    else if (o.uklad === "polowy") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; g.fillRect(0, H2 / 2, W2, H2 / 2); }
    else if (o.uklad === "fale") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; for (let y = 0; y < H2; y += 40) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W2; x += 32) g.lineTo(x, y + Math.sin(x / 60) * 12); g.lineTo(W2, y + 18); g.lineTo(0, y + 18); g.fill(); } }
    else { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; g.fillRect(0, H2 * 0.25, W2, H2 * 0.5); }
  };
  tlo();
  // (łatka 1.10: wędrująca oprawa „Do boju Polsko” ma własny projekt z generatora — rysowana z warstw `render` powyżej)
  // motyw (obrazek) — przy prowokacji w barwach rywala
  const emoji = o.motyw.split(" ")[0];
  if (o.obrazliwa && o.rywalKolory) { g.fillStyle = o.rywalKolory[0]; g.beginPath(); g.arc(W2 * 0.15, H2 * 0.5, H2 * 0.42, 0, 7); g.fill(); g.strokeStyle = o.rywalKolory[1]; g.lineWidth = 10; g.stroke(); }
  g.font = `${Math.round(H2 * 0.6)}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(emoji, W2 * 0.15, H2 * 0.52);
  if (o.rodzaj !== "kartoniada") { g.fillText(emoji, W2 * 0.85, H2 * 0.52); }
  // hasło — wulgaryzmy zamazane czarnym paskiem
  const czesci = o.haslo.toUpperCase().split(/(\{[^}]*\})/).filter(Boolean);
  let rozm = Math.round(H2 * 0.2); g.font = `bold ${rozm}px Arial`;
  const szer = () => czesci.reduce((acc, t) => acc + g.measureText(t.replace(/[{}]/g, "")).width, 0);
  while (szer() > W2 * 0.62 && rozm > 18) { rozm -= 2; g.font = `bold ${rozm}px Arial`; }
  let x = W2 / 2 - szer() / 2; const y = H2 * 0.5;
  g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(W2 * 0.18, y - rozm * 0.8, W2 * 0.64, rozm * 1.6);
  g.textAlign = "left";
  for (const t of czesci) { const czysty = t.replace(/[{}]/g, ""), wdt = g.measureText(czysty).width;
    g.fillStyle = "#ffffff"; g.fillText(czysty, x, y);
    if (t.startsWith("{")) { g.fillStyle = "#000"; g.fillRect(x - 3, y - rozm * 0.55, wdt + 6, rozm * 1.1); for (let k2 = 0; k2 < 14; k2++) { g.fillStyle = `rgba(60,60,60,${Math.random() * 0.8})`; g.fillRect(x + Math.random() * wdt, y - rozm * 0.5 + Math.random() * rozm, 8, 8); } }
    x += wdt; }
  if (o.rodzaj === "kartoniada" || o.rodzaj === "dwupoziomowa") { g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1; for (let xx = 0; xx < W2; xx += 16) { g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, H2); g.stroke(); } for (let yy = 0; yy < H2; yy += 16) { g.beginPath(); g.moveTo(0, yy); g.lineTo(W2, yy); g.stroke(); } }
  if (o.rodzaj === "folie") { g.fillStyle = "rgba(255,255,255,0.18)"; for (let k2 = 0; k2 < 60; k2++) g.fillRect(Math.random() * W2, Math.random() * H2, 30, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  // herb klubu na środku sektorówki (gdy motyw = herb)
  if (o.herb) { const uri = herbUri; if (uri) { const im = new Image(); im.onload = () => { const r = H2 * 0.8; g.drawImage(im, W2 / 2 - r / 2, H2 / 2 - r / 2, r, r); t.needsUpdate = true; }; im.src = uri; } }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  return mesh;
}

export interface OprawaMeczu3D { p: PokazOprawy; mesh: THREE.Mesh; pokazana: boolean; normalna: THREE.Vector3; rk: ReturnType<typeof flagiOprawy>; /** 2.2.0: sektorówka jako tkanina na dłoniach kibiców */ sekt?: Sektorowka3D; /** 2.2.0: oprawa bez płótna — las flag na drzewcach albo szaliki w dłoniach tłumu */ las?: PlotnaMeczu | null; szaliki?: boolean; /** kartony w dłoniach widzów */ karty?: Kartoniada3D | null }

/** Wszystkie oprawy meczu (derby / zgody: kilka) — schowane; pokazuje je `krokOpraw` w minucie z planu.
 *  Gospodarze: sektorówka NA kibicach młyna (wzdłuż nachylenia trybuny, przodem do boiska) — nie między kamerą TV a boiskiem. */
export function oprawyMeczu(cel: THREE.Object3D, plan: PokazOprawy[], o: { DL: number; SZ: number; herbDom?: string; herbGosc?: string; obrysMlyna: () => Obrys | undefined; /** 2.2.0: nowa scena — sektorówki z tkaniny */ tkanina?: { stadion: THREE.Object3D; uCzas: { value: number }; noc: boolean } }): OprawaMeczu3D[] {
  const { DL, SZ } = o;
  return plan.map((p, nr) => {
    const obS = p.sektor === "gospodarzy" ? o.obrysMlyna() : undefined, rgS = (p.o as Partial<OprawaGen>).render;
    if (o.tkanina && obS && (p.o.rodzaj === "sektorowka" || p.o.rodzaj === "dwupoziomowa")) { const stok = Math.hypot(Math.min(obS.max.x - obS.min.x, obS.max.z - obS.min.z), obS.max.y - obS.min.y), w0 = Math.min(rgS?.szer ?? 40, 58), h = Math.max(4, Math.min(stok * 0.8, w0 * 0.5, Math.max(rgS?.wys ?? 9, w0 * 0.34))), w = Math.min(w0, h * 4.4); // niska trybuna: mniejsza płachta zamiast wąskiego paska
      const m0 = rysujOprawe(p.o, o.herbDom, w, h), s = sektorowka(m0, o.tkanina.stadion, obS, w, h, DL, SZ, o.tkanina.uCzas, (p.min + nr) % 2 === 1, o.tkanina.noc), rk = rgS ? flagiOprawy(rgS, obS) : null; if (rk) { rk.obiekt.visible = false; cel.add(rk.obiekt); } m0.visible = false; cel.add(m0); return { p, mesh: m0, pokazana: false, normalna: s.normalna, rk, sekt: s }; }
    // 2.2.0: „flagi na kijach” i „szaliki” robią ludzie w młynie, nie malowana plansza
    if (o.tkanina && obS && rgS && (p.o.rodzaj === "flagi_na_kijach" || p.o.rodzaj === "szaliki") && !krajZPodpisu(rgS.podpis)) { const f = rgS.warstwy.find((x): x is Extract<WarstwaOprawy, { typ: "flagi" }> => x.typ === "flagi"), kol: [string, string] = [f?.kolory[0] ?? p.o.kolory[0], f?.kolory[1] ?? p.o.kolory[1]];
      const las = f ? plotnaMlyna(cel, { stadion: o.tkanina.stadion, DL, SZ, ziarno: rgS.podpis, uCzas: o.tkanina.uCzas, lekki: false, las: { ile: Math.min(110, Math.round(f.ile * 0.36)), kolory: kol, uklad: rgS.scena?.styl }, dom: { flagi: [], barwy: kol, klub: "" } }) : null; if (las) { las.trzymaja(false); for (const x of las.obiekty) x.visible = false; }
      const zN = rgS.warstwy.some((x) => x.typ === "napis"), m0 = zN ? rysujOprawe(p.o, o.herbDom, 36, 3.2) : new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()), nN = zN ? ulozNaTrybunie(m0, obS, 36, 3.2, DL, SZ, 0.03) : new THREE.Vector3(0, 0, 1); if (zN) { czytelnaZObuStron(m0.material as THREE.Material); cel.add(m0); } /* transparent z pieśnią w pierwszych rzędach */ m0.visible = false; return { p, mesh: m0, pokazana: false, normalna: nN, rk: null, las, szaliki: p.o.rodzaj === "szaliki" }; }
    if (o.tkanina && obS && rgS && p.o.rodzaj === "kartoniada") { const w = rgS.warstwy.find((x): x is Extract<WarstwaOprawy, { typ: "kartony" }> => x.typ === "kartony"), karty = w ? kartoniada(cel, o.tkanina.stadion, DL, SZ, w, Math.min(96, rgS.szer * 1.35), rgS.podpis.length * 7919 + p.min) : null;
      if (karty) { const m0 = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); m0.visible = false; return { p, mesh: m0, pokazana: false, normalna: new THREE.Vector3(0, 0, 1), rk: null, karty }; } }
    const mesh = p.sektor === "gospodarzy" ? rysujOprawe(p.o, o.herbDom, Math.min(70, DL * 0.65), p.o.rodzaj === "dwupoziomowa" ? 13 : 9) : rysujOprawe(p.o, o.herbGosc, 14, 3.2);
    let normalna = new THREE.Vector3(0, 0, 1); const ob = p.sektor === "gospodarzy" ? o.obrysMlyna() : undefined;
    if (p.sektor === "gospodarzy" && ob) normalna = ulozNaTrybunie(mesh, ob, Math.min(70, DL * 0.65), p.o.rodzaj === "dwupoziomowa" ? 13 : 9, DL, SZ, 0.12);
    else if (p.sektor === "gospodarzy") { mesh.position.set(0, 8.5, -SZ / 2 - 15); mesh.rotation.x = -0.45; } else mesh.position.set(DL / 2 - 7, 3.4, -SZ / 2 - 5.6);
    czytelnaZObuStron(mesh.material as THREE.Material);
    const rg = (p.o as Partial<OprawaGen>).render, rk = ob && rg ? flagiOprawy(rg, ob) : null; if (rk) { rk.obiekt.visible = false; cel.add(rk.obiekt); } // flagi na kijach w młynie
    mesh.visible = false; cel.add(mesh); return { p, mesh, pokazana: false, normalna, rk };
  });
}

const _v = new THREE.Vector3();
/** Co klatkę: oprawa widoczna od swojej minuty przez 3 minuty (do końca meczu); kamera za płótnem — nie zasłaniamy kadru.
 *  `naPokaz` — raz przy pierwszym pokazie (emocje sektora, race przy oprawie z pirotechniką). */
export function krokOpraw(lista: OprawaMeczu3D[], m: { koniec?: boolean; min: number }, dt: number, kamera: THREE.Vector3, naPokaz?: (x: OprawaMeczu3D, /** sektorówka: race dopiero po zwinięciu płótna — nigdy pod tkaniną */ race: boolean) => void): void {
  let szal = false, zakryte = false;
  for (const x of lista) { const w = !m.koniec && m.min >= x.p.min && m.min <= x.p.min + 3; if (x.szaliki) szal ||= w; if (x.karty) { x.karty.krok(dt, w); zakryte ||= x.karty.obiekt.visible; if (w && !x.pokazana) { x.pokazana = true; naPokaz?.(x, true); } continue; } if (x.las || x.szaliki) { x.mesh.visible = w; if (x.las && x.mesh.userData.byla !== w) { x.mesh.userData.byla = w; x.las.trzymaja(w); for (const q of x.las.obiekty) q.visible = w; } if (w && !x.pokazana) { x.pokazana = true; naPokaz?.(x, true); } continue; } if (x.rk) { x.rk.obiekt.visible = w; if (w) x.rk.aktualizuj(dt, 1); } if (x.sekt) { const jest = x.sekt.krok(dt, w); if (x.rk) x.rk.obiekt.visible = false; zakryte ||= jest; /* pod płótnem flagi na kijach są opuszczone */ if (w && !x.pokazana) { x.pokazana = true; naPokaz?.(x, false); } if (x.pokazana && !w && !jest && !x.mesh.userData.poRacach) { x.mesh.userData.poRacach = true; if (!m.koniec) naPokaz?.(x, true); } continue; } x.mesh.visible = w && _v.copy(kamera).sub(x.mesh.position).dot(x.normalna) > 0; /* kamera za płótnem — nie zasłaniamy kadru */ if (w && !x.pokazana) { x.pokazana = true; naPokaz?.(x, true); } }
  /* flagi na kijach nie zasłaniają kartonów i nie wystają spod płótna; jedna decyzja dla całej listy (druga oprawa meczu odsłaniała je z powrotem) */
  const cel = lista.map((x) => x.karty?.obiekt.parent ?? x.mesh.parent).find((x) => !!x); if (cel && cel.userData.flagiZakryte !== zakryte) { cel.userData.flagiZakryte = zakryte; cel.traverse((f) => { if (f.name === "flagiKijeMlyna") f.scale.setScalar(zakryte ? 1e-6 : 1); }); }
  uniformyTlumu().uSzal.value = szal ? 1 : 0;
}
