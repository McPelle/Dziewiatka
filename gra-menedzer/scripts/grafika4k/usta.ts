// Usta spokojnej twarzy na siatce modelu: npx tsx scripts/grafika4k/usta.ts [ile osób]
//  • wargi domknięte: spód górnej wargi zachodzi na wierzch dolnej w każdym przekroju co 0,5 mm, osobno po lewej i prawej (szpara 0,2–1,3 mm pokazywała zęby), także przy oddechu
//  • bez wspólnego półuśmiechu: kąciki średnio prawie na wysokości środka linii, rozrzut między ludźmi jak na portretach (docs/GRAFIKA_4K_WZORY.md: ok. +1 ± 4% szerokości ust na wprost)
import * as THREE from "three";
import { dnaOsoby } from "../../src/engine/dna";
import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";
import { morfyMimiki, parametryTwarzy, wyrazistaTwarz } from "../../src/ui/three/twarzParametry";
import { asymetriaUst, kacikSpoczynku } from "../../src/ui/three/twarzMeczu/twarzZywa";
import { DOMKNIECIE, domkniecieUst, poprawMorfyTwarzy } from "../../src/ui/three/twarzMeczu/ksztaltTwarzy4k";
import { wczytajGlb } from "../silnik-ruchu/glbNode";

void (async () => {
  const ILE = +(process.argv[2] ?? 300), g = await wczytajGlb(PILKARZ_GLB); poprawMorfyTwarzy(g.scene); let sk: THREE.Mesh | undefined; g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!sk && m.isMesh && (m.material as THREE.Material).name === "Skora") sk = m; });
  const P = sk!.geometry.getAttribute("position"), M = sk!.geometry.morphAttributes.position!, D = sk!.morphTargetDictionary!, I = sk!.geometry.getIndex()!, J = M[D.e_szczeka];
  // krawędzie obu warg przy linii styku; dolna warga jedzie za szczęką, górna stoi
  const rodz = (i: number) => { const a = Math.abs(P.getX(i)), y = P.getY(i), j = -J.getY(i); return a > 0.0248 || y < 1.6905 || y > 1.6962 || P.getZ(i) < 0.146 ? -1 : j < 0.0125 ? 0 : j > 0.0145 ? 1 : -1; }, E: [number[], number[]] = [[], []], uzyte = new Set<number>(); let sr = -1, kac = [-1, -1], naj = [9, 9];
  for (let t = 0; t < I.count; t += 3) for (let k = 0; k < 3; k++) { const a = I.getX(t + k), b = I.getX(t + ((k + 1) % 3)), r = rodz(a); if (a < b && r >= 0 && rodz(b) === r) { E[r].push(a, b); uzyte.add(a).add(b); } }
  for (let i = 0; i < P.count; i++) { if (P.getZ(i) < 0.146) continue; if (Math.abs(P.getX(i)) < 0.0012 && rodz(i) === 0 && (sr < 0 || P.getY(i) < P.getY(sr))) sr = i; [-1, 1].forEach((z, s) => { const o = Math.hypot(P.getX(i) * z - 0.0262, P.getY(i) - 1.6932, P.getZ(i) - 0.158); if (o < naj[s]) { naj[s] = o; kac[s] = i; } }); } uzyte.add(sr).add(kac[0]).add(kac[1]);
  let otwarte = 0, najwieksza = -9; const K: number[] = [], usm: number[] = [];
  for (let n = 0; n < ILE; n++) {
    const kob = n % 5 === 4, p0 = parametryTwarzy({ dna: dnaOsoby("zawodnik", `usta-${n}`), seed: `Osoba Usta${n}`, wiek: 18 + ((n * 7) % 40), kraj: n % 4 === 3 ? "Nigeria" : "Polska", rola: kob ? "kibic" : "zawodnik", plec: kob ? "K" : "M" } as never), p = wyrazistaTwarz(p0, false), as = asymetriaUst(p.ziarno), mm = morfyMimiki(p.mimika, {});
    const mina: Record<string, number> = { e_usmL: kacikSpoczynku(mm.e_usmL ?? 0, as), e_usmP: kacikSpoczynku(mm.e_usmP ?? 0, -as) }, w: Record<string, number> = { powieki4k: 1, ...Object.fromEntries(Object.entries(p.morfy).filter(([k]) => !k.startsWith("e_"))), korekta4k: 1 }, wagi = M.map(() => 0); for (const [k, v] of Object.entries(w)) if (D[k] != null) wagi[D[k]] = v;
    domkniecieUst(sk!, wagi, mina).forEach((v, q) => { w[DOMKNIECIE[q]] = v; }); Object.assign(w, mina, { e_smutek: (mm.e_smutek ?? 0) * 0.45, e_szczeka: 0.009 }); usm.push((mina.e_usmL + mina.e_usmP) / 2);
    const akt = Object.entries(w).filter(([k, v]) => D[k] != null && Math.abs(v) > 1e-4).map(([k, v]) => [M[D[k]], v] as const), poz = new Map<number, [number, number]>(); for (const i of uzyte) { let x = P.getX(i), y = P.getY(i); for (const [a, v] of akt) { x += a.getX(i) * v; y += a.getY(i) * v; } poz.set(i, [x * 1e3, y * 1e3]); }
    let sz = -9; for (let x = -22; x <= 22; x += 0.5) { const wys = [1e9, -1e9], baza = [0, 0]; E.forEach((L, r) => { for (let e = 0; e < L.length; e += 2) { const a = poz.get(L[e])!, b = poz.get(L[e + 1])!; if ((a[0] - x) * (b[0] - x) >= 0) continue; const f = (x - a[0]) / (b[0] - a[0]), y = a[1] + (b[1] - a[1]) * f; if (r ? y > wys[1] : y < wys[0]) { wys[r] = y; baza[r] = Math.abs(P.getX(L[e]) + (P.getX(L[e + 1]) - P.getX(L[e])) * f); } } });
      if (wys[0] < 1e8 && wys[1] > -1e8 && Math.max(...baza) < 0.0225 /* dalej jest już sam kącik */) sz = Math.max(sz, wys[0] - wys[1]); }
    najwieksza = Math.max(najwieksza, sz); if (sz > 0.05) otwarte++; const [kp, kl] = kac.map((i) => poz.get(i)!), s = poz.get(sr)!; K.push((100 * ((kp[1] + kl[1]) / 2 - s[1])) / (kl[0] - kp[0]));
  }
  const srd = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, m = srd(K), od = Math.sqrt(srd(K.map((v) => (v - m) ** 2))), u = srd(usm), bl: string[] = []; // MediaPipe pokazuje kąciki o ok. 2,5% niżej niż ta miara (punkt kącika na brzegu czerwieni)
  console.log(`osób ${ILE}: wargi rozchylone u ${otwarte}, największa szpara ${najwieksza.toFixed(2)} mm (ujemna — zakładka); kąciki wobec środka linii ${m.toFixed(1)} ± ${od.toFixed(1)}% szerokości ust; uśmiech w spoczynku śr. ${u.toFixed(3)}, najwięcej ${Math.max(...usm).toFixed(2)}`);
  if (otwarte > ILE * 0.01 || najwieksza > 0.4) bl.push("wargi się nie domykają"); if (m < 0.5 || m > 6) bl.push("wspólna mina: kąciki średnio za nisko albo za wysoko"); if (od < 2.8) bl.push("usta za mało różne"); if (u > 0.06 || Math.max(...usm) > 0.16) bl.push("uśmiech w spoczynku u wszystkich");
  console.log(bl.length ? "WYNIK: BŁĄD — " + bl.join("; ") : "WYNIK: OK"); process.exit(bl.length ? 1 : 0);
})();
