// Kopia materiału bez kopiowania userData przez JSON. Material.copy z three robi JSON.parse(JSON.stringify(userData)), a w userData
// postaci leżą tekstury (wzorRzut.tex, rekTex) — ich toJSON koduje całe obrazy do tekstu: do ~2 s na telefonie przy pierwszej osobie.
// Znaczniki i odwołania przechodzą płytko: dopisanie pola w kopii nie zmienia oryginału, tekstury zostają wspólne.
import type * as THREE from "three";

export function klonMaterialu<T extends THREE.Material>(m: T): T {
  const ud = m.userData; m.userData = {};
  try { const k = m.clone() as T; k.userData = { ...ud }; return k; } finally { m.userData = ud; }
}
