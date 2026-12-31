import * as THREE from "three"; import { morfyBezBuforow, wspolneKsztalty } from "../../src/ui/jakosc4k/morfyBezBuforow";
const wys: any[] = [], gl: any = { texStorage3D() {}, bufferData: (...a: any[]) => wys.push(["d", a[1]]), bufferSubData: (...a: any[]) => wys.push(["s", a[2]]) };
morfyBezBuforow({ getContext: () => gl } as any);
const g = new THREE.BoxGeometry(); const m = new Float32Array(72); g.morphAttributes.position = [new THREE.BufferAttribute(m, 3)];
g.addEventListener("dispose", () => {}); gl.bufferData(1, m, 2); gl.bufferData(1, g.attributes.position.array, 2); gl.bufferSubData(1, 0, m); gl.bufferSubData(1, 0, g.attributes.position.array);
const h = new THREE.BoxGeometry(); h.morphAttributes.position = [h.attributes.position as any]; h.addEventListener("dispose", () => {}); gl.bufferData(1, h.attributes.position.array, 2);
const ok = wys.length === 4 && wys[0][1] === 4 && wys[1][1] === g.attributes.position.array && wys[2][0] === "s" && wys[2][1] === g.attributes.position.array && wys[3][1] === h.attributes.position.array;
// puste kształty mają jedną wspólną tablicę, niepuste zostają swoje
const pz = [0, 1].map(() => { const x = new THREE.BoxGeometry(), p1 = new Float32Array(72); p1[5] = 0.1; x.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(72), 3), new THREE.BufferAttribute(p1, 3)]; x.addEventListener("dispose", () => {}); return x.morphAttributes.position; });
if (pz[0][0].array !== pz[1][0].array || pz[0][1].array === pz[1][1].array || pz[0][0].count !== 24) { console.log("morfy BŁĄD: wspólne zera"); process.exit(1); }
// odmiany siatek w userData (jeszcze poza kartą) też; niepuste bez zmian
{ const mk = () => { const x = new THREE.BoxGeometry(), p1 = new Float32Array(72); p1[7] = 0.2; x.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(72), 3), new THREE.BufferAttribute(p1, 3)]; return x; }, S = new THREE.Group(), a = new THREE.Mesh(mk()), b = mk(), c = mk(); a.userData.geoHD = b; b.userData.stojace = c; S.add(a);
  const c1 = c.morphAttributes.position[1].array; if (!wspolneKsztalty(S) || [b, c].some((q) => q.morphAttributes.position[0].array !== a.geometry.morphAttributes.position![0].array) || c.morphAttributes.position[1].array !== c1 || c1[7] === 0) { console.log("morfy BŁĄD: odmiany"); process.exit(1); } }
// po wysłaniu na kartę kopia kształtów znika z pamięci; tekstury gry (z nazwą, 8-bitowe) zostają
const war = (typ: THREE.TextureDataType, nazwa = "") => { const x = new THREE.DataArrayTexture(typ === THREE.FloatType ? new Float32Array(16) : new Uint8Array(16), 2, 2, 1); x.type = typ; x.name = nazwa; x.addEventListener("dispose", () => {}); (x as any).onUpdate?.(x); return x.image.data as unknown; };
const zw = war(THREE.FloatType) === null && war(THREE.UnsignedByteType) !== null && war(THREE.FloatType, "gra") !== null; if (!zw) { console.log("morfy BŁĄD: kopia po wysłaniu"); process.exit(1); }
console.log(ok ? "morfy OK" : "morfy BŁĄD " + wys.length); process.exit(ok ? 0 : 1);
