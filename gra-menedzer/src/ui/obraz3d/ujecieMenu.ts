// EW1 (2.4.0): ujęcie „menu” — zawodnik na tle nocnego stadionu w menu głównym. Wspólne dla zdjęcia (obraz3d/postac.ts) i żywej postaci (stroj360/scena360.ts): to samo światło, poza, mina i kamera,
// więc żywa postać wchodzi dokładnie na miejsce zdjęcia.
import * as THREE from "three";
import { skretGlowy, ustawPozeZdjecia, type Postac } from "../three/zawodnik3d";

/** Tułów lekko bokiem (opaska kapitana na lewym ramieniu do gracza), głowa i wzrok do gracza. */
export const KAT_MENU = 0.4;
/** Siła odbić otoczenia (scena.environmentIntensity) — ciemniej niż w studiu, noc na trybunach. */
export const OTOCZENIE_MENU = 0.26;
/** 2.4.0 (EW1): światło nocnego meczu w menu — miękki klucz z przodu na wysokości masztów (oczy i policzki nie toną w cieniu), dwie mocne kontry obrysowują sylwetkę na ciemnej trybunie, od dołu odbicie murawy. */
export function swiatloNocy(scena: THREE.Scene): void {
  const sw = (x: number, y: number, z: number, c: number, i: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.target.position.set(0, 1.3, 0); scena.add(l, l.target); return l; };
  const kl = sw(-1.75, 3.0, 3.1, 0xfff4e8, 1.2); kl.castShadow = true; kl.shadow.mapSize.set(1536, 1536); Object.assign(kl.shadow.camera, { left: -0.8, right: 0.8, top: 0.95, bottom: -0.75, near: 0.5, far: 8 }); kl.shadow.bias = -0.0007; kl.shadow.normalBias = 0.014; kl.shadow.radius = 5;
  sw(1.7, 1.5, 2.6, 0xdfe7ff, 0.42); sw(0.1, 0.1, 2.4, 0xeef2dc, 0.24); sw(-2.3, 2.5, -2.3, 0xffe6c4, 2.7); sw(2.4, 2.9, -2.3, 0xd3e2ff, 3.6); scena.add(new THREE.HemisphereLight(0xb6c4e0, 0x2a3620, 0.42));
}
/** Mina do menu: pewna i spokojna — lekko skupione oczy, kąciki ust odrobinę w górę. Wrodzony smutek brwi i ust osoby (neutralBrwi, neutralUsta) na to jedno zdjęcie wyrównany; parametry twarzy zostają. */
function minaMenu(post: Postac): void {
  const st = post.twarzM?.parametry.mimika; if (!st || !post.twarzM) return; const wlasna = { ...st };
  Object.assign(st, { neutralBrwi: Math.max(0, st.neutralBrwi), neutralUsta: Math.max(0.1, st.neutralUsta), asymetria: st.asymetria * 0.5, zebyUsmiech: 0 }); post.twarzM.ustawEmocje({ skupienie: 0.22, radosc: 0.13 }, 0.01); Object.assign(st, wlasna);
}
export function ustawPozeMenu(post: Postac, kat: number, faza: number, poza: "rekeNaBiodrach" | "rekeSkrzyz" | "rekeZaPlecami" | "stoi" = "rekeNaBiodrach"): void {
  ustawPozeZdjecia(post, poza, faza); skretGlowy(post, Math.abs(kat) > 1.8 ? 0.42 /* tyłem: głowa lekko w bok */ : -kat * 0.9); post.twarzM?.zywa?.wymusWzrok({ yaw: 0, pitch: -0.05 }); minaMenu(post);
}
/** Kamera: od ud w górę, dłuższy obiektyw trochę z dołu; oczy kamery na wysokości z tła menu (horyzont na 73% kadru). `kam.aspect` ustawiony wcześniej. */
export function kameraMenu(kam: THREE.PerspectiveCamera, wysP: number): void {
  const dol = wysP * 0.44, sr = (dol + wysP * 1.03) / 2; kam.fov = 15; const d = Math.max((wysP * 1.03 - dol) / 2, 0.47 / kam.aspect) / Math.tan(THREE.MathUtils.degToRad(kam.fov / 2)); kam.position.set(0, sr - 0.24, d); kam.lookAt(0, sr, 0);
}
