// Tester „Mecz AAA” (#56) — to, co mecz 3D zrobi z prawdziwym przebiegiem meczu na żywo, policzone bez przeglądarki:
//   • kamera TV: operator (realizm3d/operatorTV) vs dawny lerp na torze piłki z sekwencji akcji (m.sekwencja, jak w Mecz3D) —
//     maks. przyspieszenie kadru, średni zryw, odchyłka od piłki, cięcia;
//   • ruch: ile wślizgów (boczny / blok po strzale), bramkarz 1 na 1 (gwiazda / noga) i parad na mecz — decyzje jak w Mecz3D;
//   • murawa: wzór koszenia i kontrast pasów wg szczebla (zasoby/murawa: wariantKoszenia, parametryMurawy).
// Kilka sezonów meczów domowych (każdy z każdym u siebie) dla Ekstraklasy, III ligi i klasy B. Uruchom:
//   npx tsx scripts/mecz-aaa/tester.ts [--sezony 3] [--poziomy 1,4,8] [--ziarno 56]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo, krokMinuty, type PunktAkcji } from "../../src/engine/meczNaZywo";
import { krokOperatora, nowyOperator } from "../../src/ui/three/realizm3d/operatorTV";
import { parametryMurawy, wariantKoszenia } from "../../src/ui/three/zasoby/murawa";
import type { StanGry } from "../../src/engine/types";
import * as THREE from "three";
import { WolnaPilka, napiecieSiatki } from "../../src/ui/three/fizykaPilki";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SEZONY = +arg("--sezony", "3"), POZIOMY = arg("--poziomy", "1,4,8").split(",").map(Number), ZIARNO = +arg("--ziarno", "56");
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };
const NAZWA_POZ: Record<number, string> = { 1: "Ekstraklasa", 2: "I liga", 3: "II liga", 4: "III liga", 5: "IV liga", 6: "V liga / okręgówka", 7: "klasa A", 8: "klasa B", 9: "klasa C" };
let bledy = 0; const ok = (w: boolean, t: string) => { log(`${w ? "✔" : "✘"} ${t}`); if (!w) bledy++; };

// —— tor piłki z sekwencji akcji (współrzędne silnika 0–100 → metry; czas odcinka jak w Mecz3D: z długości i rodzaju zagrania)
const DL = 105, SZ = 68, WX = (x: number) => (x / 100 - 0.5) * DL, WZ = (y: number) => (y / 100 - 0.5) * SZ;
function torPilki(sek: PunktAkcji[]): { t: number; x: number; z: number }[] {
  const out: { t: number; x: number; z: number }[] = []; let t = 0;
  for (let i = 1; i < sek.length; i++) {
    const a = sek[i - 1], b = sek[i], ax = WX(a.x), az = WZ(a.y), bx = WX(b.x), bz = WZ(b.y), d = Math.hypot(bx - ax, bz - az);
    const strzal = !!b.zdarzenie && ["strzal", "gol", "obrona", "slupek"].includes(b.zdarzenie);
    const dur = Math.max(0.35, d / (strzal ? 24 : (b.h ?? 0) > 2 ? 17 : 12)); // podanie po ziemi ~12 m/s, górą ~17, strzał ~24
    for (let u = 0; u < 1 - 1e-9; u += 1 / 60 / dur) { const e = u * u * (3 - 2 * u); out.push({ t: t + u * dur, x: ax + (bx - ax) * e, z: az + (bz - az) * e }); }
    t += dur;
    if (b.zdarzenie && ["gol", "aut", "rozny", "wolny", "karny", "faul", "spalony"].includes(b.zdarzenie)) for (let k = 0; k < 72; k++) { out.push({ t, x: bx, z: bz }); t += 1 / 60; } // przerwa w grze (piłka leży)
  }
  return out;
}

interface Statsy { mecze: number; ciecia: number; maxA: [number, number]; zryw: [number, number]; blad: [number, number]; n: number; wsl: number; blok: number; gw: number; noga: number; parada: number; strzaly: number }
function kamera(tor: { t: number; x: number; z: number }[], st: Statsy) {
  if (tor.length < 4) return; // obie kamery startują na piłce (jak w scenie)
  const op = nowyOperator(); let cel = tor[0].x * 0.92, cel2 = cel; const xs: [number, number][] = [];
  for (const p of tor) {
    const dt = 1 / 60; // klatki co 1/60 s (tor próbkowany równo)
    cel += (p.x * 0.92 - cel) * (1 - Math.exp(-dt * 5));
    krokOperatora(op, dt, p.x, p.z, { tv: true, dl: DL, szer: SZ }); if (op.ciecie) st.ciecia++;
    cel2 = op.ciecie ? op.x : cel2 + (op.x - cel2) * (1 - Math.exp(-dt * 12));
    xs.push([cel, cel2]); st.blad[0] += Math.abs(cel - p.x * 0.92); st.blad[1] += Math.abs(cel2 - p.x * 0.92); st.n++;
  }
  const dt = 1 / 60;
  for (let k = 0; k < 2; k++) for (let i = 3; i < xs.length; i++) {
    const v = (xs[i][k] - xs[i - 1][k]) / dt, v0 = (xs[i - 1][k] - xs[i - 2][k]) / dt, v1 = (xs[i - 2][k] - xs[i - 3][k]) / dt;
    if (Math.abs(xs[i][k] - xs[i - 1][k]) > 3 || Math.abs(xs[i - 1][k] - xs[i - 2][k]) > 3 || Math.abs(xs[i - 2][k] - xs[i - 3][k]) > 3) continue;
    const a = (v - v0) / dt, a0 = (v0 - v1) / dt; st.maxA[k] = Math.max(st.maxA[k], Math.abs(a)); st.zryw[k] += Math.abs(a - a0) / dt / xs.length;
  }
}

function ruch(s: StanGry, sek: PunktAkcji[], st: Statsy) {
  const strona = (id?: string) => (id ? s.zawodnicy[id]?.klubId : undefined);
  for (let i = 1; i < sek.length; i++) {
    const a = sek[i - 1], b = sek[i];
    const strzal = !!b.zdarzenie && ["gol", "obrona"].includes(b.zdarzenie);
    if (strzal) { // jak Mecz3D: bramkarz przy linii bramkowej, strzał z punktu a, wysokość na końcu hk
      st.strzaly++;
      const gx = b.x > 50 ? DL / 2 - 0.6 : -DL / 2 + 0.6, gz = WZ(b.y) * 0.3, dS = Math.hypot(WX(a.x) - gx, WZ(a.y) - gz), bok = Math.abs(WZ(b.y) - gz), hk = b.hk ?? 0.4;
      const jnj = dS < 9 && hk < 1.0;
      if (jnj && bok < 1.5) st.gw++; else if (jnj && bok < 2.8 && hk < 0.5) st.noga++; else if (bok > 0.5 || hk > 1.4) st.parada++;
    }
    // przechwyt: następny nośnik z drugiej drużyny (nie bramkarz) — w Mecz3D wślizg z prawd. 0,45, blok gdy odcinek był strzałem
    if (i >= 2 && b.nosnik && sek[i - 1].nosnik && strona(b.nosnik) && strona(b.nosnik) !== strona(sek[i - 1].nosnik) && s.zawodnicy[b.nosnik]?.poz !== "BR") {
      st.wsl += 0.45; if (b.zdarzenie && ["strzal", "obrona", "gol", "slupek"].includes(b.zdarzenie)) st.blok += 0.45;
    }
  }
}

log(`══ MECZ AAA (#56) — ${SEZONY} sezony, szczeble ${POZIOMY.map((p) => NAZWA_POZ[p]).join(", ")} ══`);
const wyniki: { poz: number; st: Statsy; klub: string; wzory: Record<string, number>; sheen: number }[] = [];
for (const poz of POZIOMY) {
  ustawZiarno(ZIARNO + poz);
  cisza(); const s: StanGry = nowaGra("Test"); glos();
  const liga = s.ligi.find((l) => (l.poziom ?? 0) === poz && l.kluby.length >= 8);
  if (!liga) { ok(false, `brak ligi poziomu ${poz}`); continue; }
  cisza(); rozpocznijKariere(s, liga.kluby[0]); glos();
  const st: Statsy = { mecze: 0, ciecia: 0, maxA: [0, 0], zryw: [0, 0], blad: [0, 0], n: 0, wsl: 0, blok: 0, gw: 0, noga: 0, parada: 0, strzaly: 0 };
  for (let sez = 0; sez < SEZONY; sez++) {
    const dom = liga.kluby[0];
    for (const gosc of liga.kluby.slice(1)) {
      cisza(); const m = rozpocznijMeczNaZywo(s, dom, gosc); let k = 0; const sek: PunktAkcji[][] = [];
      while (!m.koniec && k++ < 400) { krokMinuty(s, m); if (m.sekwencja?.length) sek.push(m.sekwencja.slice()); }
      glos(); st.mecze++;
      for (const q of sek) { ruch(s, q, st); }
      kamera(torPilki(sek.flat()), st);
    }
    if (sez < SEZONY - 1) { try { cisza(); nowySezon(s); } catch { /* sezon przejściowy reformy — dalej ten sam skład */ } finally { glos(); } }
  }
  const wzory: Record<string, number> = {};
  for (const id of liga.kluby) { const k = s.kluby[id]; const w = wariantKoszenia(k.nazwa, poz).wzor; wzory[w] = (wzory[w] ?? 0) + 1; }
  wyniki.push({ poz, st, klub: s.kluby[liga.kluby[0]].nazwa, wzory, sheen: parametryMurawy(poz).sheen });
}

for (const { poz, st, klub, wzory, sheen } of wyniki) {
  const m = Math.max(1, st.mecze), n = Math.max(1, st.n);
  log(`\n── ${NAZWA_POZ[poz]} (${klub}, ${st.mecze} meczów domowych) ──`);
  log(`  kamera TV   dawny lerp: maks. przysp. ${st.maxA[0].toFixed(0)} m/s², śr. zryw ${(st.zryw[0] / m).toFixed(1)} m/s³, odchyłka ${(st.blad[0] / n).toFixed(2)} m`);
  log(`              operator:   maks. przysp. ${st.maxA[1].toFixed(0)} m/s², śr. zryw ${(st.zryw[1] / m).toFixed(1)} m/s³, odchyłka ${(st.blad[1] / n).toFixed(2)} m, cięć/mecz ${(st.ciecia / m).toFixed(1)}`);
  log(`  ruch / mecz: wślizgi ${(st.wsl / m).toFixed(1)} (w tym blok ${(st.blok / m).toFixed(1)}), strzały w światło ${(st.strzaly / m).toFixed(1)}: gwiazda ${(st.gw / m).toFixed(2)}, noga ${(st.noga / m).toFixed(2)}, parada ${(st.parada / m).toFixed(1)}`);
  log(`  murawa: połysk pasów ${sheen}, wzory w lidze: ${Object.entries(wzory).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  ok(st.mecze >= 2 * SEZONY, `${NAZWA_POZ[poz]}: rozegrane mecze (${st.mecze})`);
  ok(st.zryw[1] < st.zryw[0] && st.maxA[1] <= st.maxA[0] * 1.05, `${NAZWA_POZ[poz]}: kamera operatora płynniejsza niż dawny lerp`);
  ok(st.blad[1] / n < 2.5, `${NAZWA_POZ[poz]}: kadr trzyma piłkę (odchyłka < 2,5 m)`);
  const wM = st.wsl / m; ok(wM >= 2 && wM <= 40, `${NAZWA_POZ[poz]}: wślizgi na mecz w realnym zakresie 2–40 (${wM.toFixed(1)})`);
  ok(st.gw + st.noga <= st.strzaly, `${NAZWA_POZ[poz]}: interwencje 1 na 1 nie częstsze niż strzały`);
}
if (wyniki.length >= 2) {
  const sh = wyniki.map((w) => w.sheen); ok(sh.every((x, i) => i === 0 || x <= sh[i - 1]), "kontrast pasów koszenia maleje z szczeblem (Ekstraklasa najwyraźniej)");
  const b = wyniki.find((w) => w.poz >= 8); if (b) ok((b.wzory.brak ?? 0) > 0, "klasa B: część boisk bez wzoru koszenia");
  const e = wyniki.find((w) => w.poz === 1); if (e) ok(!e.wzory.brak, "Ekstraklasa: każde boisko ma wzór koszenia");
}
// —— siatka bramki w fizyce piłki (hak bramka.userData.siatka): strzał zostaje w bramce, głębokość wg kształtu, luźna siatka gasi piłkę
{
  log("\n── siatka bramki (fizyka piłki) ──");
  const ksztalty = [{ napiecie: "box", glebGora: 2, glebDol: 2 }, { napiecie: "trapez", glebGora: 0.9, glebDol: 2.2 }, { napiecie: "szpilki", glebGora: 0.8, glebDol: 2.6 }, { napiecie: "chmurka", glebGora: 1.5, glebDol: 1.5 }];
  const odbicia: number[] = [];
  for (const k of ksztalty) {
    let wszystkie = true, maxGl = 0, odb = 0;
    for (const [y, z, sz, sx] of [[1.0, 0.5, 26, 1], [0.25, -3.0, 26, 1], [2.1, 2.8, 26, 1], [2.2, 2.8, 38, 1], [1.8, -3.3, 38, -1]]) { // + mocne strzały w górne rogi (dawniej przelatywały przez siatkę), obie bramki
      const w = new WolnaPilka(DL, { sztuczna: false, mokro: false, snieg: false, zuzycie: 0 }); w.ustawSiatke(1, k); w.ustawSiatke(-1, k);
      const p = new THREE.Vector3(sx * 40, y, z * 0.6), cel = new THREE.Vector3(sx * (DL / 2 + 2.5), y, z), v = cel.clone().sub(p).setLength(sz), q = new THREE.Quaternion(), vv = new THREE.Vector3();
      w.wypusc(p, v); let gl = 0, minVx = 0;
      for (let i = 0; i < 180; i++) { w.krok(1 / 60, p, q); gl = Math.max(gl, sx * p.x - DL / 2); w.predkosc(vv); if (sx * p.x > DL / 2) minVx = Math.min(minVx, sx * vv.x); }
      if (!(sx * p.x > DL / 2 && sx * p.x - DL / 2 < Math.max(k.glebGora, k.glebDol) + 0.6 && Math.abs(p.z) < 3.8)) { wszystkie = false; }
      maxGl = Math.max(maxGl, gl); odb += (gl - (sx * p.x - DL / 2)) / 5; void minVx; // powrót piłki od najgłębszego punktu (średnio)
    }
    odbicia.push(odb);
    log(`  ${k.napiecie.padEnd(8)} gł. ${k.glebGora}/${k.glebDol} m: maks. wejście ${maxGl.toFixed(2)} m, powrót z głębi śr. ${odb.toFixed(2)} m, wybrzuszenie ×${napiecieSiatki(k).wybrzuszenie}`);
    ok(wszystkie, `siatka „${k.napiecie}”: piłka po strzale zostaje w bramce (w obrysie siatki)`);
  }
  ok(odbicia.every((o) => o < 0.25), "siatka trzyma piłkę: powrót z głębi < 25 cm dla każdego napięcia (dawniej piłka wytaczała się z bramki)");
}
log(bledy ? `\nBŁĘDY: ${bledy}` : "\nWszystko OK");
process.exit(bledy ? 1 : 0);
