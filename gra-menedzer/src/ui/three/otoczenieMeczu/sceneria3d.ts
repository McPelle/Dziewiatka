// OTOCZENIE MECZU 3D — rekwizyty przy boisku (three.js, tanie: instancje, po jednym wywołaniu rysowania na rodzaj):
//  • ręczna tabliczka zmian (kierownik drużyny pokazuje numery — III liga i niżej, gdy nie ma sędziego technicznego),
//  • stojaki z zapasowymi piłkami (system wielu piłek w Ekstraklasie i I lidze: za bramkami i przy liniach),
//  • pachołki strefy rozgrzewki rezerwowych (za linią końcową / przy linii),
//  • płonąca raca na murawie (rzucona z sektora) — blask i dym, gaszona przez stewarda; czas życia sterowany z Mecz3D.
import * as THREE from "three";
import type { PlanOtoczenia } from "./plan";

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

/** Sprzęt fotografa: lustrzanka z długim obiektywem (fotoreporter) albo telefon (działacz robi zdjęcia na profil klubu). */
export function aparatFoto(amator: boolean): THREE.Object3D {
  if (amator) { const tel = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.012), new THREE.MeshLambertMaterial({ color: 0x15171b })); tel.rotation.x = -0.4; return tel; }
  const aparat = new THREE.Group(); const korp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.08), new THREE.MeshLambertMaterial({ color: 0x151515 })); aparat.add(korp);
  const obiektyw = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.34, 10), new THREE.MeshLambertMaterial({ color: 0xd9d6cf })); // jasny teleobiektyw 400 mm
  obiektyw.rotation.x = Math.PI / 2; obiektyw.position.z = 0.2; aparat.add(obiektyw);
  return aparat;
}
