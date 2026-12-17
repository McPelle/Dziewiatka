// SCENOGRAFIA KONFERENCJI I ROZMÓW wg szczebla klubu — jak to wygląda naprawdę w polskiej piłce:
//  • Ekstraklasa: sala konferencyjna stadionu, ścianka sponsorska (backdrop), banda LED sponsorów pod stołem, podest,
//    rzecznik prasowy prowadzi, kilka kamer telewizyjnych na statywach, fotoreporterzy z fleszami (obowiązek konferencji
//    przed- i pomeczowej wynika z regulaminu rozgrywek i umów medialnych ligi);
//  • I liga: mniejsza sala, ścianka, 2 kamery (transmisje i klubowa TV);
//  • II liga: sala klubowa, dwa roll-upy sponsorów, kamera klubowej telewizji, kilku dziennikarzy lokalnych;
//  • III i IV liga: świetlica / sala VIP klubu, roll-up, herb na ścianie, telefon na statywie (relacje w mediach
//    klubowych), dyktafony lokalnych portali;
//  • klasa okręgowa i A: rozmowa w szatni — ławki, wieszaki z koszulkami, kafelki, kierownik drużyny obok trenera;
//  • klasa B i C: barak / kontener przy boisku — boazeria, okienko, kalendarz, czajnik, plastikowe krzesła,
//    jarzeniówka; pyta jeden człowiek z lokalnego portalu, nagrywa telefonem, obok siedzi prezes.
// Plan jest czysty i deterministyczny (szczebel + ziarno klubu); budowa THREE — `budujScenografie`.
import * as THREE from "three";
import { tynk } from "./teksturyWnetrz";

export type RodzajSali = "salaPrasowa" | "salaKlubowa" | "swietlica" | "szatnia" | "barak";
export interface PlanScenografii {
  rodzaj: RodzajSali;
  /** podest pod stołem (sala prasowa) */ podest: boolean;
  tlo: "scianka" | "rollupy" | "herb" | "szafki" | "boazeria";
  bandaLed: boolean;
  /** kamery TV na statywach / telefon na statywie / brak */ kamery: number; telefonNaStatywie: boolean;
  /** liczba osób na sali (bez trenera i prowadzącego), osobno dla telefonu (wydajność) */ sluchacze: number; sluchaczeTelefon: number;
  /** kto siedzi obok trenera */ prowadzacy: "rzecznik" | "kierownik" | "prezes";
  /** światło: studyjne (ciepły klucz + kontra), dzienne z okna, jarzeniówka */ swiatlo: "studio" | "okno" | "jarzeniowka";
  /** flesze aparatów (fotoreporterzy) */ flesze: number;
  obrus: boolean; krzesla: "konferencyjne" | "plastikowe" | "lawki";
  /** napis na planszy UI (krótko, po polsku) */ opis: string;
}

export function planScenografii(poziom: number): PlanScenografii {
  const p = Math.max(1, Math.min(9, Math.round(poziom || 9)));
  if (p === 1) return { rodzaj: "salaPrasowa", podest: true, tlo: "scianka", bandaLed: true, kamery: 3, telefonNaStatywie: false, sluchacze: 14, sluchaczeTelefon: 10, prowadzacy: "rzecznik", swiatlo: "studio", flesze: 1, obrus: true, krzesla: "konferencyjne", opis: "sala konferencyjna stadionu" };
  if (p === 2) return { rodzaj: "salaPrasowa", podest: true, tlo: "scianka", bandaLed: false, kamery: 2, telefonNaStatywie: false, sluchacze: 10, sluchaczeTelefon: 8, prowadzacy: "rzecznik", swiatlo: "studio", flesze: 0.7, obrus: true, krzesla: "konferencyjne", opis: "sala konferencyjna" };
  if (p === 3) return { rodzaj: "salaKlubowa", podest: false, tlo: "rollupy", bandaLed: false, kamery: 1, telefonNaStatywie: false, sluchacze: 7, sluchaczeTelefon: 6, prowadzacy: "rzecznik", swiatlo: "studio", flesze: 0.4, obrus: true, krzesla: "konferencyjne", opis: "sala klubowa" };
  if (p <= 5) return { rodzaj: "swietlica", podest: false, tlo: "herb", bandaLed: false, kamery: 0, telefonNaStatywie: true, sluchacze: 4, sluchaczeTelefon: 4, prowadzacy: "kierownik", swiatlo: "okno", flesze: 0.15, obrus: false, krzesla: "konferencyjne", opis: "świetlica klubowa" };
  if (p <= 7) return { rodzaj: "szatnia", podest: false, tlo: "szafki", bandaLed: false, kamery: 0, telefonNaStatywie: true, sluchacze: 3, sluchaczeTelefon: 3, prowadzacy: "kierownik", swiatlo: "jarzeniowka", flesze: 0, obrus: false, krzesla: "lawki", opis: "szatnia" };
  return { rodzaj: "barak", podest: false, tlo: "boazeria", bandaLed: false, kamery: 0, telefonNaStatywie: false, sluchacze: 2, sluchaczeTelefon: 2, prowadzacy: "prezes", swiatlo: "jarzeniowka", flesze: 0, obrus: false, krzesla: "plastikowe", opis: "barak przy boisku" };
}

const plotno = (w: number, h: number, rys: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; rys(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const pudlo = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

export interface WynikScenografii {
  /** obiekty do animacji co klatkę (banda LED, migotanie jarzeniówki) */ krok: (dt: number, t: number) => void;
  /** wysokość podłogi sali (bez podestu — podłoga na wysokości podestu, postacie bez zmian) */ podloga: number;
}

/**
 * Buduje tło i rekwizyty sali wg planu. Układ jak w Konferencja3D: ściana z tyłu z = −3,2, stół z = −1,0, trener x = −0,75,
 * dziennikarze z ≥ 1,6, kamera od strony +z. `herb` — tekstura herbu (może dojść później), `k1/k2` — barwy klubu.
 */
export function budujScenografie(scena: THREE.Scene, plan: PlanScenografii, o: { nazwa: string; sponsorzy: string[]; k1: string; k2: string; herb: THREE.Texture | null; tekstScianki?: THREE.Texture | null }): WynikScenografii {
  const podloga = plan.podest ? 0 : 0.3;
  const lista = [...(o.sponsorzy.length ? o.sponsorzy : ["Partner klubu"])];
  let krokLed: ((dt: number) => void) | null = null, jarz: THREE.Mesh | null = null, jarzS: THREE.PointLight | null = null;
  // podłoga
  const podTex = plan.rodzaj === "szatnia" ? plotno(256, 256, (g) => { g.fillStyle = "#b9bfc4"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#8d9399"; g.lineWidth = 3; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } })
    : plan.rodzaj === "barak" ? plotno(256, 256, (g) => { g.fillStyle = "#6d5a44"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,25,10,${0.05 + (i % 5) * 0.02})`; g.fillRect((i * 37) % 256, (i * 53) % 256, 60, 6); } })
    : plan.rodzaj === "swietlica" ? plotno(256, 256, (g) => { g.fillStyle = "#8a6a48"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#5e4630"; g.lineWidth = 2; for (let i = 0; i < 256; i += 24) { g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } })
    : null;
  if (podTex) { podTex.wrapS = podTex.wrapT = THREE.RepeatWrapping; podTex.repeat.set(10, 7); }
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), mat({ color: podTex ? 0xffffff : 0x2b2f36, map: podTex ?? undefined, roughness: plan.rodzaj === "szatnia" ? 0.35 : 0.95 }));
  pod.rotation.x = -Math.PI / 2; pod.position.y = podloga; pod.receiveShadow = true; scena.add(pod);
  // ściana tylna i boczne (mniejsze pomieszczenia — ściany bliżej)
  const kolSciany = plan.rodzaj === "salaPrasowa" ? 0x3a3f48 : plan.rodzaj === "salaKlubowa" ? 0x50565f : plan.rodzaj === "swietlica" ? 0xcfc6b4 : plan.rodzaj === "szatnia" ? 0xdfe3e6 : 0xa3825c;
  const boaz = plan.rodzaj === "barak" ? plotno(512, 256, (g) => { for (let x = 0; x < 512; x += 32) { g.fillStyle = x % 64 ? "#a17c52" : "#94704a"; g.fillRect(x, 0, 32, 256); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, 0, 2, 256); } }) : null;
  if (boaz) { boaz.wrapS = THREE.RepeatWrapping; boaz.repeat.set(6, 1); }
  // P6: tynk z ziarnem, smugami i listwą zamiast płaskiego koloru (sale, świetlica, szatnia)
  const tynkS = boaz ? null : tynk(kolSciany, false, 5); if (tynkS) tynkS.repeat.set(6, 1);
  const tynkB = boaz ? null : tynk(kolSciany, true, 9);
  const sciana = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), mat({ color: boaz || tynkS ? 0xffffff : kolSciany, map: boaz ?? tynkS ?? undefined, roughness: 1 })); sciana.position.set(0, 4 + podloga, -3.2); scena.add(sciana);
  if (plan.rodzaj !== "salaPrasowa") for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), mat({ color: boaz || tynkB ? 0xffffff : kolSciany, map: boaz ?? tynkB ?? undefined, roughness: 1 })); b.position.set(s * (plan.rodzaj === "barak" ? 3.4 : 4.6), 4 + podloga, 1.5); b.rotation.y = -s * Math.PI / 2; scena.add(b); }
  // TŁO ZA TRENEREM
  if (plan.tlo === "scianka" && o.tekstScianki) { const sc = new THREE.Mesh(new THREE.PlaneGeometry(plan.bandaLed ? 7.2 : 6, 3.6), mat({ map: o.tekstScianki, roughness: 0.6 })); sc.position.set(0, 2.2, -3.0); scena.add(sc); }
  if (plan.tlo === "rollupy") for (const [x, i] of [[-1.9, 0], [1.9, 1]] as const) {
    const t = plotno(256, 640, (g) => { g.fillStyle = "#f6f6f6"; g.fillRect(0, 0, 256, 640); g.fillStyle = o.k1; g.fillRect(0, 0, 256, 120); g.fillStyle = o.k2; g.fillRect(0, 112, 256, 8);
      g.fillStyle = "#fff"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText(o.nazwa.toUpperCase().slice(0, 16), 128, 70);
      for (let k = 0; k < 4; k++) { const s = lista[(i * 2 + k) % lista.length]; g.fillStyle = k % 2 ? "#22262c" : o.k1; g.font = `bold ${s.length > 12 ? 22 : 28}px Arial`; g.fillText(s.toUpperCase().slice(0, 16), 128, 230 + k * 105); } });
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.1), mat({ map: t, roughness: 0.7 })); r.position.set(x, 1.05 + podloga + 0.04, -2.7); scena.add(r);
    scena.add(pudlo(0.9, 0.08, 0.2, mat({ color: 0x9aa0a6, metalness: 0.7, roughness: 0.3 }), x, podloga + 0.04, -2.7));
  }
  const herbNaScianie = (x: number, y: number, s: number) => { if (!o.herb) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat({ map: o.herb, transparent: true, roughness: 0.8 })); m.position.set(x, y, -3.18); scena.add(m); };
  if (plan.tlo === "herb" || plan.tlo === "rollupy") herbNaScianie(0, 2.6 + podloga, 1.1);
  if (plan.tlo === "herb") { // świetlica: gablota z pucharami, zdjęcie drużyny, roll-up jednego sponsora
    const zd = plotno(256, 160, (g) => { g.fillStyle = "#d8d2c4"; g.fillRect(0, 0, 256, 160); for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { g.fillStyle = r ? o.k1 : o.k2; g.beginPath(); g.arc(18 + k * 27, 70 + r * 40, 9, 0, 7); g.fill(); g.fillStyle = "#c9a27e"; g.beginPath(); g.arc(18 + k * 27, 56 + r * 40, 6, 0, 7); g.fill(); } g.strokeStyle = "#3a2a1a"; g.lineWidth = 10; g.strokeRect(0, 0, 256, 160); });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), mat({ map: zd })); f.position.set(-2.4, 2.0 + podloga, -3.17); scena.add(f);
    const gab = pudlo(1.1, 1.6, 0.4, mat({ color: 0x4a3420, roughness: 0.5 }), 2.6, podloga + 0.8, -2.95); scena.add(gab);
    const zloto = mat({ color: 0xd4af37, metalness: 0.9, roughness: 0.3 });
    for (let i = 0; i < 5; i++) { const pu = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.2, 8), zloto); pu.position.set(2.25 + (i % 3) * 0.3, podloga + 1.0 + Math.floor(i / 3) * 0.45, -2.72); scena.add(pu); }
  }
  if (plan.tlo === "szafki") { // szatnia: szafki w barwach klubu, wieszaki z koszulkami, ławka pod ścianą, tablica taktyczna
    const mSz = mat({ color: o.k1, roughness: 0.5, metalness: 0.3 }), mKosz = mat({ color: o.k1, roughness: 0.9, side: THREE.DoubleSide }), mDod = mat({ color: o.k2, roughness: 0.9 });
    for (let i = 0; i < 8; i++) { const x = -3.5 + i * 1.0; if (Math.abs(x) < 1.2) continue; scena.add(pudlo(0.92, 1.9, 0.5, mSz, x, podloga + 0.95, -2.95));
      const kz = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.62), mKosz); kz.position.set(x, podloga + 1.35, -2.69); scena.add(kz); const nr = pudlo(0.2, 0.22, 0.01, mDod, x, podloga + 1.4, -2.68); scena.add(nr); }
    const tab = plotno(320, 200, (g) => { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 320, 200); g.strokeStyle = "#1f6f3a"; g.lineWidth = 3; g.strokeRect(8, 8, 304, 184); g.beginPath(); g.moveTo(160, 8); g.lineTo(160, 192); g.stroke(); g.fillStyle = "#c62828"; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(40 + (i % 4) * 30, 40 + Math.floor(i / 4) * 55, 7, 0, 7); g.fill(); } g.strokeStyle = "#1565c0"; g.beginPath(); g.moveTo(60, 160); g.quadraticCurveTo(160, 80, 270, 120); g.stroke(); });
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95), mat({ map: tab })); t.position.set(0, 2.3 + podloga, -3.17); scena.add(t);
    scena.add(pudlo(5.0, 0.06, 0.4, mat({ color: 0x8a6a48 }), 0, podloga + 0.45, -2.45));
  }
  if (plan.tlo === "boazeria") { // barak: okienko z widokiem na boisko, kalendarz, czajnik, szafka, gaśnica
    const ok = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshBasicMaterial({ map: plotno(128, 96, (g) => { const gr = g.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, "#bcd8f0"); gr.addColorStop(0.55, "#e2eef6"); gr.addColorStop(0.56, "#4f8a3c"); gr.addColorStop(1, "#3c6e2e"); g.fillStyle = gr; g.fillRect(0, 0, 128, 96); g.fillStyle = "#fff"; g.fillRect(20, 40, 3, 16); g.fillRect(20, 40, 40, 3); g.fillRect(58, 40, 3, 16); }) }));
    ok.position.set(-1.9, 2.0 + podloga, -3.17); scena.add(ok);
    const rama = mat({ color: 0xf2f2f2 }); for (const [w, h, x, y] of [[1.2, 0.06, 0, 0.42], [1.2, 0.06, 0, -0.42], [0.06, 0.9, 0.57, 0], [0.06, 0.9, -0.57, 0], [0.04, 0.8, 0, 0]] as const) scena.add(pudlo(w, h, 0.05, rama, -1.9 + x, 2.0 + podloga + y, -3.15));
    const kal = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.6), mat({ map: plotno(84, 120, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 84, 120); g.fillStyle = o.k1; g.fillRect(0, 0, 84, 44); g.fillStyle = "#333"; for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) g.fillRect(6 + k * 11, 54 + r * 12, 7, 7); }) }));
    kal.position.set(1.4, 2.0 + podloga, -3.17); scena.add(kal);
    herbNaScianie(0.2, 2.3 + podloga, 0.6);
    scena.add(pudlo(1.0, 0.9, 0.5, mat({ color: 0xe9e4da }), 2.4, podloga + 0.45, -2.9));
    const czajnik = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.22, 10), mat({ color: 0xffffff, roughness: 0.3 })); czajnik.position.set(2.3, podloga + 1.02, -2.9); scena.add(czajnik);
    const gasn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10), mat({ color: 0xc62828 })); gasn.position.set(-3.1, podloga + 0.3, -2.8); scena.add(gasn);
  }
  // banda LED pod stołem (Ekstraklasa): przewijane logotypy sponsorów
  if (plan.bandaLed) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 64; const g = c.getContext("2d")!;
    g.fillStyle = "#0b0d12"; g.fillRect(0, 0, 1024, 64);
    for (let i = 0; i < 6; i++) { const s = (i % 2 ? o.nazwa : lista[i % lista.length]).toUpperCase().slice(0, 16); g.fillStyle = i % 2 ? o.k1 : "#ffffff"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.fillText(s, 85 + i * 171, 43); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
    const led = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.26), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); led.position.set(0, 0.52 + 0.3, -0.53); scena.add(led);
    krokLed = (dt) => { t.offset.x = (t.offset.x + dt * 0.04) % 1; };
  }
  // kamery: TV na statywach / telefon na statywie
  const statyw = (x: number, z: number, tel: boolean) => {
    const k = new THREE.Group();
    if (tel) { const tlf = pudlo(0.08, 0.16, 0.012, mat({ color: 0x111111, metalness: 0.5 }), 0, 1.35, 0); k.add(tlf); const ekr = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.14), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })); ekr.position.set(0, 1.35, 0.007); k.add(ekr); }
    else {
      k.add(pudlo(0.35, 0.3, 0.6, mat({ color: 0x1a1a1a, metalness: 0.4 }), 0, 1.55, 0));
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.25, 12), mat({ color: 0x0a0a0a })); ob.rotation.x = Math.PI / 2; ob.position.set(0, 1.55, -0.4); k.add(ob);
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.025), new THREE.MeshBasicMaterial({ color: 0xff2020 })); d.position.set(0.12, 1.72, -0.2); k.add(d);
    }
    const nm = mat({ color: 0x555555 }), wys = tel ? 1.3 : 1.5;
    for (const a of [0, 2.1, 4.2]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(tel ? 0.01 : 0.02, tel ? 0.01 : 0.02, wys), nm); n.position.set(Math.sin(a) * 0.22, wys / 2 - 0.05, Math.cos(a) * 0.22); n.rotation.z = Math.sin(a) * 0.2; n.rotation.x = Math.cos(a) * 0.2; k.add(n); }
    k.position.set(x, podloga, z); k.lookAt(0, 1.4 + podloga, -1); scena.add(k);
  };
  const xs = plan.kamery === 3 ? [-3.6, 3.6, 0.9] : plan.kamery === 2 ? [-3.6, 3.6] : plan.kamery === 1 ? [3.4] : [];
  xs.forEach((x, i) => statyw(x, i === 2 ? 4.6 : 3.8, false));
  if (plan.telefonNaStatywie) statyw(2.4, 2.6, true);
  // jarzeniówka (szatnia, barak): zimne światło z sufitu, czasem mrugnie
  if (plan.swiatlo === "jarzeniowka") {
    jarz = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.12), new THREE.MeshBasicMaterial({ color: 0xf4fbff })); jarz.position.set(0, 3.3 + podloga, -0.6); scena.add(jarz);
    jarzS = new THREE.PointLight(0xe6f2ff, 3.2, 9, 1.4); jarzS.position.set(0, 3.1 + podloga, -0.4); scena.add(jarzS);
  }
  if (plan.swiatlo === "okno") { const s = new THREE.DirectionalLight(0xfff4e0, 0.9); s.position.set(-5, 5 + podloga, 2); s.target.position.set(0, 1, -1); scena.add(s, s.target); }
  return {
    podloga,
    krok: (dt, t) => {
      krokLed?.(dt);
      if (jarzS && jarz) { const mr = Math.sin(t * 0.37) > 0.995 && Math.sin(t * 31) > 0 ? 0.35 : 1; jarzS.intensity = 3.2 * mr; (jarz.material as THREE.MeshBasicMaterial).color.setScalar(mr > 0.5 ? 1 : 0.55); }
    },
  };
}
