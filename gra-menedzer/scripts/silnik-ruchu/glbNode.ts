// Wczytanie modelu piłkarza (GLB z paczki gry) w node bez przeglądarki: tekstury usunięte z JSON-a (Image niedostępne) —
// szkielet, siatki i klipy zostają. Używane przez testery silnika ruchu (lustro klipów, metryki stóp).
import type * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

export function glbBezTekstur(b64: string): ArrayBuffer {
  const bin = Buffer.from(b64, "base64");
  const dlJson = bin.readUInt32LE(12), json = JSON.parse(bin.subarray(20, 20 + dlJson).toString("utf8"));
  delete json.images; delete json.textures; delete json.samplers;
  if (json.extensionsUsed) json.extensionsUsed = json.extensionsUsed.filter((e: string) => !/texture/i.test(e));
  if (json.extensionsRequired) json.extensionsRequired = json.extensionsRequired.filter((e: string) => !/texture/i.test(e));
  for (const m of json.materials ?? []) {
    for (const k of Object.keys(m)) if (/Texture$/.test(k)) delete m[k];
    if (m.pbrMetallicRoughness) for (const k of Object.keys(m.pbrMetallicRoughness)) if (/Texture$/.test(k)) delete m.pbrMetallicRoughness[k];
    delete m.extensions;
  }
  let js = Buffer.from(JSON.stringify(json), "utf8"); const pad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(pad, 0x20)]);
  const reszta = bin.subarray(20 + dlJson), out = Buffer.alloc(12 + 8 + js.length + reszta.length);
  bin.copy(out, 0, 0, 12); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(js.length, 12); out.writeUInt32LE(0x4e4f534a, 16); js.copy(out, 20); reszta.copy(out, 20 + js.length);
  return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength);
}

export function wczytajGlb(b64: string): Promise<GLTF> {
  return new Promise((ok, zle) => new GLTFLoader().parse(glbBezTekstur(b64), "", ok, zle));
}
export type { THREE };
