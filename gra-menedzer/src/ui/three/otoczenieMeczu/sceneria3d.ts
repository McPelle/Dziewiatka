// OTOCZENIE MECZU 3D — rekwizyty przy boisku (three.js, tanie: instancje, po jednym wywołaniu rysowania na rodzaj):
//  • ręczna tabliczka zmian (kierownik drużyny pokazuje numery — III liga i niżej, gdy nie ma sędziego technicznego),
//  • stojaki z zapasowymi piłkami (system wielu piłek w Ekstraklasie i I lidze: za bramkami i przy liniach),
//  • pachołki strefy rozgrzewki rezerwowych (za linią końcową / przy linii),
//  • płonąca raca na murawie (rzucona z sektora) — blask i dym, gaszona przez stewarda; czas życia sterowany z Mecz3D.
import { zacisnijNa } from "../chwyty"; import { profilAktywny } from "../../jakosc4k/profil";
import * as THREE from "three";
import type { PlanOtoczenia } from "./plan";
import { gestZgiety, type Postac } from "../zawodnik3d";

/** Ręczna tabliczka zmian (dwie strony: czerwony numer schodzącego, zielony wchodzącego). */
export function tablicaReczna(): { obj: THREE.Mesh; pokaz: (schodzi: string, wchodzi: string) => void } {
  const c = document.createElement("canvas"); c.width = 128; c.height = 96;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const obj = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.02), new THREE.MeshBasicMaterial({ map: tex }));
  obj.visible = false; obj.name = "tablicaReczna";
  const pokaz = (schodzi: string, wchodzi: string) => {
    const g = c.getContext("2d"); if (!g) return;
    g.fillStyle = "#f4f4f0"; g.fillRect(0, 0, 128, 96); g.strokeStyle = "#1b1b1b"; g.lineWidth = 4; g.strokeRect(2, 2, 124, 92);
    g.font = "bold 40px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#c8102e"; g.fillText(schodzi || "–", 34, 50); g.fillStyle = "#1a8a2e"; g.fillText(wchodzi || "–", 94, 50);
    g.fillStyle = "#1b1b1b"; g.fillRect(63, 14, 2, 68);
    tex.needsUpdate = true;
  };
  return { obj, pokaz };
}

/** Stojaki z zapasowymi piłkami (plan.podajacy.stojaki) + pachołki strefy rozgrzewki. Jedna grupa, 3 wywołania rysowania. */
export function rekwizytyPrzyBoisku(plan: PlanOtoczenia, dl: number, szer: number, kolorPilki = "#f2f2f2"): THREE.Group {
  const g = new THREE.Group(); g.name = "otoczenie:rekwizyty";
  const mtx = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
  // stojaki: słupek + 3 piłki na tacy (system wielu piłek)
  const nSt = plan.podajacy.stojaki;
  if (nSt > 0) {
    const miejsca: [number, number][] = [];
    for (let i = 0; i < nSt; i++) {
      if (i < 4) miejsca.push([(i % 2 ? 1 : -1) * (dl / 2 + 2.6), (i < 2 ? -1 : 1) * 9]); // za bramkami, po obu stronach słupków
      else miejsca.push([(i % 2 ? 1 : -1) * (dl / 4 + (i >> 2) * 6), (i % 4 < 2 ? -1 : 1) * (szer / 2 + 2.2)]); // przy liniach bocznych
    }
    const slup = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 6).translate(0, 0.45, 0), new THREE.MeshLambertMaterial({ color: 0x1d1f24 }), miejsca.length);
    const pilki = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshLambertMaterial({ color: kolorPilki }), miejsca.length * 3);
    miejsca.forEach(([x, z], i) => {
      slup.setMatrixAt(i, mtx.compose(v.set(x, 0, z), q.identity(), sc.set(1, 1, 1)));
      for (let k = 0; k < 3; k++) pilki.setMatrixAt(i * 3 + k, mtx.compose(v.set(x + (k - 1) * 0.2, 0.98 + (k === 1 ? 0.06 : 0), z), q.identity(), sc.set(1, 1, 1)));
    });
    slup.castShadow = false; pilki.castShadow = false; g.add(slup, pilki);
  }
  // pachołki strefy rozgrzewki (tylko szczeble z wyznaczoną strefą: za bramką / przy linii z trenerem przygotowania)
  if (plan.rozgrzewka.trener) {
    const pach: [number, number][] = [];
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
      if (plan.rozgrzewka.miejsce === "zaBramka") pach.push([sx * (dl / 2 + 3 + (k % 2) * 1.6), szer / 2 - 6 - (k >> 1) * 13]);
      else pach.push([sx * (dl / 2 - 15 + (k >> 1) * 12), szer / 2 + 1.8 + (k % 2) * 1.6]);
    }
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.3, 8).translate(0, 0.15, 0), new THREE.MeshLambertMaterial({ color: 0xff6a00 }), pach.length);
    pach.forEach(([x, z], i) => im.setMatrixAt(i, mtx.compose(v.set(x, 0, z), q.identity(), sc.set(1, 1, 1))));
    im.castShadow = false; g.add(im);
  }
  return g;
}

/** Płonąca raca na murawie: rdzeń (kula), blask (sprite addytywny), dym (punkty liczone na CPU, 18 sztuk). */
export function racaNaMurawie(): { obj: THREE.Group; start: (x: number, z: number) => void; krok: (dt: number) => boolean; aktywna: () => boolean } {
  const obj = new THREE.Group(); obj.name = "otoczenie:raca"; obj.visible = false;
  const rdzen = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0d0 }));
  rdzen.position.y = 0.06; obj.add(rdzen);
  const cv = document.createElement("canvas"); cv.width = cv.height = 64; const cx = cv.getContext("2d");
  if (cx) { const gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,240,230,1)"); gr.addColorStop(0.25, "rgba(255,60,30,0.9)"); gr.addColorStop(1, "rgba(255,20,0,0)"); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); }
  const blask = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  blask.scale.set(2.4, 2.4, 1); blask.position.y = 0.3; obj.add(blask);
  const N = 18, pz = new Float32Array(N * 3), geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pz, 3));
  const dym = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfc9c4, size: 1.6, transparent: true, opacity: 0.45, depthWrite: false }));
  dym.frustumCulled = false; obj.add(dym);
  let t = 0, zyc = 0;
  return {
    obj,
    start: (x, z) => { obj.position.set(x, 0, z); obj.visible = true; t = 0; zyc = 28; },
    aktywna: () => obj.visible,
    krok: (dt) => {
      if (!obj.visible) return false;
      t += dt; zyc -= dt;
      const f = Math.max(0, Math.min(1, zyc / 6)); // wygasa w ostatnich sekundach (zgaszona / dopalona)
      const mig = 0.85 + Math.sin(t * 31) * 0.1 + Math.sin(t * 17) * 0.08;
      blask.scale.setScalar(2.4 * mig * f + 0.01); rdzen.scale.setScalar(Math.max(0.01, f));
      for (let i = 0; i < N; i++) { const u = (t * 0.22 + i / N) % 1; pz[i * 3] = Math.sin(i * 2.1 + t * 0.4) * 0.4 + u * 2.2; pz[i * 3 + 1] = 0.2 + u * 5.5; pz[i * 3 + 2] = Math.cos(i * 1.7) * 0.4 + u * 0.8; }
      geo.attributes.position.needsUpdate = true; (dym.material as THREE.PointsMaterial).opacity = 0.45 * Math.min(1, zyc / 3 + 0.2);
      if (zyc <= -3) { obj.visible = false; return false; }
      return true;
    },
  };
}

/** Sprzęt fotografa: lustrzanka z długim obiektywem (fotoreporter) albo telefon (działacz robi zdjęcia na profil klubu).
 *  Teleobiektyw jak prawdziwy 400 mm f/2.8: jasnoszary (biało-szary) tubus, czarne pierścienie (ostrość, zoom, mocowanie statywu),
 *  czarna osłona przeciwsłoneczna z przodu, czarny korpus z gripem i wizjerem. Oś obiektywu wzdłuż +z (od fotografa). */
export function aparatFoto(amator: boolean): THREE.Object3D {
  if (amator) { const tel = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.012), new THREE.MeshLambertMaterial({ color: 0x15171b })); tel.rotation.x = -0.4; return tel; }
  const czarny = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55 }), szary = new THREE.MeshStandardMaterial({ color: 0xd4d6d6, roughness: 0.45 }), szklo = new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: 0.12 }), metal = new THREE.MeshStandardMaterial({ color: 0x6b6f75, roughness: 0.4, metalness: 0.4 });
  const aparat = new THREE.Group(), N = profilAktywny().profil === "slaby" ? 24 : 32; aparat.name = "aparatFoto";
  const d = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const t = new THREE.Mesh(g, m); t.position.set(x, y, z); aparat.add(t); return t; };
  /** Bryła toczona wokół osi obiektywu: kolejne pary promień, miejsce na osi; gładka w obrębie jednej części, ostra między częściami. */
  const tocz = (p: [number, number][], m: THREE.Material) => d(new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(r, z)), N).rotateX(Math.PI / 2), m);
  // korpus (JL1: z bliska był stosem pudełek): przód z opadającymi ramionami i garbem wizjera, ścięte krawędzie, wypukły uchwyt pod prawą dłoń, pokrętła, spust, stopka lampy, muszla oczna i ekran z tyłu
  const k = new THREE.Shape(([[-0.07, -0.05], [0.07, -0.05], [0.07, 0.034], [0.062, 0.045], [0.034, 0.05], [0.022, 0.078], [-0.022, 0.078], [-0.034, 0.05], [-0.064, 0.044], [-0.07, 0.036]] as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y)));
  d(new THREE.ExtrudeGeometry(k, { depth: 0.046, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 1 }), czarny, 0, 0, -0.027);
  const uch = new THREE.LatheGeometry(([[0, -0.052], [0.011, -0.049], [0.017, -0.042], [0.019, -0.033], [0.019, 0.033], [0.017, 0.042], [0.011, 0.049], [0, 0.052]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)), 12); uch.normalizeNormals(); /* ostatni pierścień bryły toczonej ma w three.js normalne bliskie zeru */ d(uch, czarny, -0.06, -0.006, 0.03).scale.set(1, 1, 1.25);
  d(new THREE.CylinderGeometry(0.0075, 0.0085, 0.007, 14), metal, -0.061, 0.046, 0.036).rotation.x = 0.35; // spust
  d(new THREE.CylinderGeometry(0.0125, 0.0135, 0.011, 20), czarny, 0.05, 0.057, -0.006); d(new THREE.CylinderGeometry(0.009, 0.0105, 0.009, 16), czarny, -0.046, 0.056, -0.01); // pokrętła
  d(new THREE.BoxGeometry(0.02, 0.004, 0.02), metal, 0, 0.085, -0.008); // stopka lampy
  d(new THREE.TorusGeometry(0.0135, 0.0048, 6, 14), czarny, 0, 0.06, -0.037).scale.set(1.25, 0.85, 1); // muszla oczna
  d(new THREE.BoxGeometry(0.078, 0.052, 0.003), szklo, 0.004, -0.006, -0.0345); // ekran
  // obiektyw
  tocz([[0.033, 0.024], [0.033, 0.074], [0.035, 0.078], [0.035, 0.082]], czarny); // bagnet i pierścień mocowania
  tocz([[0.0345, 0.08], [0.037, 0.083], [0.042, 0.16], [0.042, 0.24]], szary); // tył tubusu
  const os = tocz([[0.041, 0.236], [0.0455, 0.239], [0.0455, 0.269], [0.043, 0.272]], czarny), oP = os.geometry.getAttribute("position"); for (let i = 0; i < oP.count; i++) if (Math.floor(i / 4) % 2) { oP.setX(i, oP.getX(i) * 0.97); oP.setY(i, oP.getY(i) * 0.97); } os.geometry.computeVertexNormals(); // pierścień ostrości z gumowym żebrowaniem
  tocz([[0.043, 0.27], [0.046, 0.274], [0.048, 0.31], [0.059, 0.372], [0.06, 0.38], [0.06, 0.428]], szary); // przód tubusu (szerszy — duża soczewka)
  tocz([[0.0595, 0.426], [0.0625, 0.43], [0.0625, 0.446], [0.0575, 0.447]], czarny); // pierścień przedni
  tocz([[0.0615, 0.444], [0.0665, 0.56], [0.0645, 0.5625], [0.0605, 0.56], [0.0565, 0.452]], czarny); // osłona przeciwsłoneczna z grubością, czarna także w środku
  tocz([[0.0575, 0.45], [0.05, 0.4555], [0.034, 0.4605], [0.016, 0.4632], [0, 0.464]], szklo); // przednia soczewka
  tocz([[0.0425, 0.186], [0.047, 0.188], [0.047, 0.212], [0.0425, 0.214]], szary); // pierścień statywu
  d(new THREE.BoxGeometry(0.018, 0.034, 0.03), czarny, 0, -0.058, 0.2); d(new THREE.BoxGeometry(0.03, 0.009, 0.085), czarny, 0, -0.078, 0.2); // stopka statywowa obiektywu
  return aparat;
}

/** Jak pracuje fotoreporter za linią końcową: na składanym stołku, na klęczkach na poduszce, na twardej walizce ze sprzętem albo chwilę odpoczywa z aparatem
 *  opuszczonym na jednonogu (siedzenie, klęczenie i niski stołek oraz jednonóg do długich obiektywów: blog.evoto.ai/football-photography-tips,
 *  adorama.com/alc/soccer-photography, sprawdzone 30.12.2026; podział i kolory: MODEL). */
export type StanowiskoFoto = "stolek" | "kleczy" | "walizka" | "odpoczywa";
const STANOWISKA: StanowiskoFoto[] = ["stolek", "kleczy", "walizka", "odpoczywa"];
/** Stanowisko i-tego fotoreportera za bramką — sąsiedzi pracują inaczej, układ stały dla meczu. */
export const rodzajStanowiska = (i: number, ziarno: number): StanowiskoFoto => STANOWISKA[(i + (ziarno >>> 0) % 4) % 4];
/** O ile niżej niż na stołku są biodra klęczącego (siedzi na piętach na poduszce). */
export const OBNIZENIE_KLECZACEGO = 0.4;
/** Klęczenie: poza siedząca modelu ze złożonymi podudziami (pięty pod biodrami); po każdym przeliczeniu animacji. */
function klekanie(p: Postac): void {
  const r = p.rig; if (!r) return; const prev = r.poMikserze, os = new THREE.Vector3(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), w = new THREE.Quaternion();
  const obroc = (k: THREE.Object3D | undefined, kat: number) => { if (!k?.parent) return; k.parent.getWorldQuaternion(q); p.g.getWorldQuaternion(w); os.set(1, 0, 0).applyQuaternion(w); qr.setFromAxisAngle(os, kat); k.quaternion.premultiply(qr.premultiply(q.clone().invert()).multiply(q)); k.updateMatrixWorld(true); };
  r.poMikserze = (x) => { prev?.(x); for (const s of ["l", "r"] as const) { obroc(r.kosci[`calf_${s}`], 1.5); obroc(r.kosci[`foot_${s}`], 0.9); } };
}

/** Stanowisko fotoreportera za linią końcową (jak w Ekstraklasie): siedzi albo klęczy, aparat z teleobiektywem na jednonogu przed sobą
 *  (obiektyw na wysokości oka, ku boisku). Dodaje do postaci (układ postaci: przód +z). Sprzęt widać na każdym planie, na którym widać człowieka. */
export function stanowiskoFotoreportera(postac: Postac, rodzaj: StanowiskoFoto = "stolek"): THREE.Group {
  const g = new THREE.Group(); g.name = "stanowiskoFotoreportera"; postac.g.userData.stanowiskoFoto = rodzaj;
  const czarny = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6 }), stal = new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.4, metalness: 0.5 }), H = 0.44, kleczy = rodzaj === "kleczy", wysOka = kleczy ? 1.12 - OBNIZENIE_KLECZACEGO : rodzaj === "odpoczywa" ? 0.93 : 1.12;
  if (kleczy) { const pod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.36), new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: 0.95 })); pod.position.set(0, 0.03, 0.3); g.add(pod); klekanie(postac); } // poduszka pod kolana
  else if (rodzaj === "walizka") { const w = new THREE.Mesh(new THREE.BoxGeometry(0.52, H, 0.32), new THREE.MeshStandardMaterial({ color: 0x26282b, roughness: 0.8 })); w.position.set(0, H / 2, -0.1); g.add(w); for (const x of [-0.16, 0.16]) { const z = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.02), stal); z.position.set(x, H * 0.72, 0.065); g.add(z); } const rys = new THREE.Mesh(new THREE.BoxGeometry(0.525, 0.012, 0.325), czarny); rys.position.set(0, H * 0.72, -0.1); g.add(rys); } // walizka na sprzęt z zatrzaskami
  else { // stołek: siedzisko z tkaniny na trzech nogach (składany „trójnóg” fotoreporterów)
    const siedz = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.03, 14), czarny); siedz.position.set(0, H, -0.08); g.add(siedz);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, n = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, H / Math.cos(0.18), 6), stal);
      n.position.set(Math.sin(a) * 0.08, H / 2, -0.08 + Math.cos(a) * 0.08); n.rotation.set(Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18); g.add(n); } }
  // aparat na jednonogu: obiektyw ku boisku, korpus przed twarzą (odpoczywa: niżej, przed piersią)
  const ap = aparatFoto(false); ap.position.set(0.02, wysOka, 0.34); g.add(ap);
  const mono = wysOka - 0.06 - 0.03, rura = new THREE.Mesh(new THREE.LatheGeometry(([[0.014, 0], [0.014, 0.022], [0.009, 0.026], [0.009, mono * 0.3], [0.015, mono * 0.3 + 0.004], [0.015, mono * 0.3 + 0.03], [0.0115, mono * 0.3 + 0.034], [0.0115, mono * 0.62], [0.0175, mono * 0.62 + 0.004], [0.0175, mono * 0.62 + 0.032], [0.014, mono * 0.62 + 0.036], [0.014, mono - 0.03], [0.021, mono - 0.024], [0.021, mono]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)), 12), czarny); rura.geometry.normalizeNormals(); rura.position.set(0.02, 0, 0.54); g.add(rura); // jednonóg: gumowa stopka, trzy odcinki z zaciskami i głowica
  if (rodzaj !== "walizka") { const torba = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.22), new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.95 })); torba.position.set(0.62, 0.12, -0.05); torba.rotation.y = 0.35; g.add(torba); } // torba ze sprzętem obok
  if (kleczy) g.position.y = OBNIZENIE_KLECZACEGO / (postac.g.scale.y || 1); // człowiek stoi niżej (y0), sprzęt zostaje na murawie
  g.traverse((o) => { o.castShadow = false; o.userData.wszystkieLod = true; }); // 2.2.0: plany średni i daleki chowały sprzęt, a człowiek siedział w powietrzu
  zacisnijNa(postac.rig, 0, "telefon"); if (rodzaj !== "odpoczywa") zacisnijNa(postac.rig, 1, "obiektyw"); // 2.4.0: palce obejmują aparat i obiektyw
  postac.g.add(g); return g;
}

type Kier = [number, number, number];
/** Kierunki ramię / przedramię (prawa, lewa) zmierzone tak, żeby dłonie leżały na aparacie w każdej pozycji (sesja silnika, 31.12). */
const RECE_FOTO: Record<string, [Kier, Kier, Kier, Kier]> = {
  stolek: [[0, 0, 1], [0.36, 0.88, -0.31], [-0.05, -0.15, 0.99], [-0.36, 0.85, 0.39]], walizka: [[0.07, -0.76, 0.64], [0.25, 0.97, -0.06], [0, -0.71, 0.71], [-0.41, 0.77, 0.49]],
  kleczy: [[0.24, -0.35, 0.91], [0.17, 0.93, -0.31], [-0.02, -0.48, 0.88], [-0.37, 0.88, 0.29]], odpoczywa: [[-0.22, -0.98, 0.01], [0.54, 0.59, 0.6], [0.28, -0.96, -0.02], [-0.39, -0.15, 0.91]],
};
/** Ręce fotoreportera przy aparacie na jednonogu: prawa na gripie, lewa pod obiektywem (odpoczywa: prawa na aparacie, lewa na kolanie).
 *  Gesty sceny trwają jedną klatkę (zawodnik3d: gest) — wołać CO KLATKĘ dla widocznej postaci. */
export function rekiFotoreportera(p: Postac): void {
  const [A, B, C, D] = RECE_FOTO[p.g.userData.stanowiskoFoto as string] ?? RECE_FOTO.kleczy; gestZgiety(p, 0, A, B); gestZgiety(p, 1, C, D);
}

/** Zestaw interkomu operatora: pałąk przez głowę, dwie nauszne muszle i mikrofon na wysięgniku przy ustach (układ głowy jak w zawodnik3d.naGlowie). */
export function sluchawkiInterkomu(): THREE.Group {
  const g = new THREE.Group(); g.name = "sluchawkiInterkomu"; const cz = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.6 }), sz = new THREE.MeshStandardMaterial({ color: 0x4d535b, roughness: 0.5 }), d = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const pal = d(new THREE.TorusGeometry(0.098, 0.008, 6, 24, Math.PI), cz, 0, 0.012, 0.012); pal.scale.set(0.95, 1.3, 1.6); g.position.set(0, -0.042, 0.004);
  for (const s of [-1, 1]) { d(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 18), cz, s * 0.094, 0.0, 0.012).rotation.z = Math.PI / 2; d(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 14), sz, s * 0.11, 0.0, 0.012).rotation.z = Math.PI / 2; }
  const kr = new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, -0.012, 0.02), new THREE.Vector3(0.092, -0.05, 0.075), new THREE.Vector3(0.05, -0.066, 0.125)]); d(new THREE.TubeGeometry(kr, 12, 0.0035, 5), cz, 0, 0, 0); d(new THREE.SphereGeometry(0.011, 10, 8), cz, 0.047, -0.066, 0.128); // mikrofon przy ustach
  g.traverse((o) => { o.castShadow = false; o.userData.wszystkieLod = true; }); return g;
}
