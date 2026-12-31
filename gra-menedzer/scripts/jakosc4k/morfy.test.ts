import * as THREE from "three"; import { morfyBezBuforow } from "../../src/ui/jakosc4k/morfyBezBuforow";
const wys: any[] = [], gl: any = { texStorage3D() {}, bufferData: (...a: any[]) => wys.push(["d", a[1]]), bufferSubData: (...a: any[]) => wys.push(["s", a[2]]) };
morfyBezBuforow({ getContext: () => gl } as any);
const g = new THREE.BoxGeometry(); const m = new Float32Array(72); g.morphAttributes.position = [new THREE.BufferAttribute(m, 3)];
g.addEventListener("dispose", () => {}); gl.bufferData(1, m, 2); gl.bufferData(1, g.attributes.position.array, 2); gl.bufferSubData(1, 0, m); gl.bufferSubData(1, 0, g.attributes.position.array);
const h = new THREE.BoxGeometry(); h.morphAttributes.position = [h.attributes.position as any]; h.addEventListener("dispose", () => {}); gl.bufferData(1, h.attributes.position.array, 2);
const ok = wys.length === 4 && wys[0][1] === 4 && wys[1][1] === g.attributes.position.array && wys[2][0] === "s" && wys[2][1] === g.attributes.position.array && wys[3][1] === h.attributes.position.array;
console.log(ok ? "morfy OK" : "morfy BŁĄD " + wys.length); process.exit(ok ? 0 : 1);
