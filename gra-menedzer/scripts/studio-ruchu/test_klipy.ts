// Tester paczki studia ruchu w grze: npx tsx scripts/studio-ruchu/test_klipy.ts
// Ładuje src/ui/three/zasoby/ruchStudioKlipy.ts tak jak gra (GLTFLoader), sprawdza klipy (ścieżki, długości, NaN, warianty stylu)
// i wybór klipów z DNA (klipStudia) na sztucznym rigu dla 400 osób: rozkład technik strzału, zwodów i cieszynek.
import * as THREE from "three";
import { ladujRuchStudio, klipStudia, klipyStudia, kontaktKlipu } from "../../src/ui/three/ruchStudio";
import { stylZDna, type Rig } from "../../src/ui/three/pilkarzModel";
import { RUCH_STUDIO_GRUPY, RUCH_STUDIO_PETLE } from "../../src/ui/three/zasoby/ruchStudioKlipy";

const KOSCI = ["Root", "pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r"];

function sztucznyRig(dna: number, gk = false): Rig {
  const korzen = new THREE.Object3D(); for (const n of KOSCI) { const b = new THREE.Bone(); b.name = n; korzen.add(b); }
  const g = new THREE.Group(); g.add(korzen); if (gk) g.userData.bramkarzCzujny = false;
  const mixer = new THREE.AnimationMixer(korzen);
  return { korzen, mixer, akcje: {}, lustro: false, kosci: {}, ost: 0, tempo: 1, postawa: [], g, styl: stylZDna(dna) } as unknown as Rig;
}

async function main() {
  const mod = await import("../../src/ui/three/zasoby/ruchStudioKlipy");
  const plik = (await import("node:path")).resolve(__dirname, "../../public3d", mod.RUCH_STUDIO_PLIK.replace(/^3d\//, "")), bin = (await import("node:fs")).readFileSync(plik);
  const ok = await ladujRuchStudio(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
  if (!ok) { console.error("BŁĄD: paczka się nie wczytała"); process.exit(1); }
  const nazwy = klipyStudia();
  console.log(`Klipy studia (styl neutralny): ${nazwy.length}; zapętlone: ${RUCH_STUDIO_PETLE.length}`);
  for (const [gr, lista] of Object.entries(RUCH_STUDIO_GRUPY)) console.log(`  ${gr.padEnd(10)} ${lista.join(", ")}`);
  // próbkowanie wszystkich klipów: każdy kanał skończony, czas > 0
  let bledy = 0;
  const tsKB = (await import("node:fs")).statSync((await import("node:path")).resolve(__dirname, "../../src/ui/three/zasoby/ruchStudioKlipy.ts")).size / 1024;
  console.log(`Paczka: ${(bin.length / 1024).toFixed(0)} KB glb (${mod.RUCH_STUDIO_PLIK}, pobierany leniwie), moduł TS ${tsKB.toFixed(1)} KB`);
  if (bin.length !== mod.RUCH_STUDIO_BAJTY) { console.log("  BŁĄD: rozmiar pliku ≠ RUCH_STUDIO_BAJTY"); bledy++; }
  if (tsKB > 64) { console.log("  BŁĄD: moduł TS klipów za duży (dane klipów mają być w pliku binarnym)"); bledy++; }
  for (const n of nazwy) {
    const r = sztucznyRig(7);
    const a = klipStudia(r, n, undefined, false, 0);
    if (!a || !r.akcje[a]) { console.log("  brak akcji dla", n); bledy++; continue; }
    r.akcje[a].play();
    for (let t = 0; t < 3; t++) {
      r.mixer.update(0.2);
      for (const k of KOSCI) { const b = r.korzen.getObjectByName(k)!; if (![b.quaternion.x, b.quaternion.w, b.position.x].every(Number.isFinite)) { console.log("  NaN w", a, k); bledy++; } }
    }
  }
  // wybór z DNA
  const licz = (poza: string, gk = false, ud: Record<string, unknown> = {}) => {
    const h: Record<string, number> = {};
    for (let d = 1; d <= 400; d++) { const r = sztucznyRig(d * 2654435761 >>> 0, gk); Object.assign(r.g!.userData, ud); const k = klipStudia(r, poza, undefined, d % 2 === 0, 0) ?? "(dotychczasowy)"; h[k] = (h[k] ?? 0) + 1; }
    return Object.entries(h).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · ");
  };
  console.log("\nWybór z DNA (400 osób):");
  for (const [p, gk, ud] of [["strzal", false, {}], ["strzal", true, {}], ["podanie", false, {}], ["wybicie", true, {}], ["zwod", false, {}], ["radosc", false, {}], ["lezy", false, {}], ["rzut", true, { paradaWysoka: true }], ["strzal", false, { typStrzalu: "wolej" }], ["sedziaKartka", false, {}]] as [string, boolean, Record<string, unknown>][])
    console.log(`  ${(p + (gk ? " (bramkarz)" : "") + (Object.keys(ud).length ? " " + JSON.stringify(ud) : "")).padEnd(40)} ${licz(p, gk, ud)}`);
  // stałość wyboru w trakcie pozy i wstawanie po upadku
  const r = sztucznyRig(99);
  const a1 = klipStudia(r, "strzal", undefined, false, 0); r.jednorazowa = a1; const a2 = klipStudia(r, "strzal", undefined, false, 0);
  console.log(`\nStałość: ${a1} → ${a2} ${a1 === a2 ? "OK" : "BŁĄD"}`); if (a1 !== a2) bledy++;
  const u = klipStudia(r, "lezy", undefined, false, 0); r.jednorazowa = u; r.akcje[u!].play(); r.mixer.update(0.5);
  const w = klipStudia(r, "stoi", undefined, false, 0); console.log(`Upadek → wstawanie: ${u} → ${w} ${w?.startsWith("wstawanie") ? "OK" : "BŁĄD"}`); if (!w?.startsWith("wstawanie")) bledy++;
  // #56: wślizg (boczny wg nogi wiodącej / blok przy strzale), ślizg na kolanach po golu, bramkarz 1 na 1 (gwiazda, noga w stronę piłki)
  { const sprawdz = (poza: string, ud: Record<string, unknown>, lustro: boolean, wzor: RegExp, opis: string, dna = 5) => {
      const rr = sztucznyRig(dna, poza.startsWith("bramkarz")); Object.assign(rr.g!.userData, ud); const k = klipStudia(rr, poza, undefined, lustro, 0);
      const okk = !!k && wzor.test(k) && !!rr.akcje[k]; console.log(`#56 ${opis}: ${k ?? "(brak)"} ${okk ? "OK" : "BŁĄD"}`); if (!okk) bledy++; };
    sprawdz("wslizg", {}, false, /^wslizgBok[LP]/, "wślizg w obronie");
    sprawdz("wslizg", { wslizgBlok: true }, false, /^wslizgBlok/, "wślizg blokujący (strzał)");
    sprawdz("wslizg", { slizgRadosc: true }, false, /^radoscSlizgKolana/, "ślizg na kolanach po golu");
    sprawdz("bramkarzGwiazda", {}, false, /^bramkarzGwiazda/, "bramkarz 1 na 1 — gwiazda");
    sprawdz("bramkarzNoga", {}, false, /^bramkarzNogaL/, "obrona nogą w lewo");
    sprawdz("bramkarzNoga", {}, true, /^bramkarzNogaP/, "obrona nogą w prawo");
    let lewo = 0; for (let d = 1; d <= 200; d++) { const rr = sztucznyRig(d * 2654435761 >>> 0); const k = klipStudia(rr, "wslizg", undefined, false, 0) ?? ""; if (rr.styl?.lewonozny === k.includes("BokP")) lewo++; }
    console.log(`#56 strona wślizgu zgodna z nogą wiodącą: ${lewo}/200 ${lewo === 200 ? "OK" : "BŁĄD"}`); if (lewo !== 200) bledy++; }
  console.log(`Kontakt z piłką: strzalPodbicie ${kontaktKlipu("strzalPodbicie")} s, podanieKrotkie ${kontaktKlipu("podanieKrotkie")} s, bramkarzWyrzut ${kontaktKlipu("bramkarzWyrzut")} s (gra: 0,43 / 0,40 / 0,42)`);
  console.log(bledy ? `\nBŁĘDY: ${bledy}` : "\nWszystko OK");
  process.exit(bledy ? 1 : 0);
}
void main();
