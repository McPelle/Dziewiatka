// Łatka 1.19 C — podgląd 3D (bundlowany esbuildem przez scripts/latka119c/zrzuty.mjs, jak scripts/budowa3d): ten sam kod co gra.
//   ?widok=przod   — mróz i nawyki (czapka, termo, rękawiczki, lajkry), bramkarz, trener/lekarz z akredytacją, bluza z tunelu, opatrunek
//   ?widok=plecy   — zapasowa koszulka: numer z taśmy, bez nazwiska, zwykła; moduł GPS pod koszulką; sama kamizelka (szatnia)
//   ?widok=detal   — zbliżenia: rzep rękawicy bramkarza, karta akredytacyjna, numer z taśmy, moduł GPS
//   ?widok=dlonie  — przegląd dłoni: każdy klip modelu piłkarza i cywila (poza w połowie klipu), kadr na ręce
import * as THREE from "three";
import { ladujModele, klatkaRig, koszulkaZapasowa3d, opatrunek3d } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj, type Postac } from "../../../src/ui/three/zawodnik3d";
import { dnaOsoby } from "../../../src/engine/dna";
import { ubiorZawodnika, kamizelkaGps, akredytacjaOsoby, zmianaKoszulki, CZAPKA_ZIMOWA_ZAWODNIKA, type StrojUbioru } from "../../../src/engine/generatorUbioru";
import { opcjeModeluUbioru, warstwyPoUtworzeniu, nalozWierzch, kamizelkaGps3d } from "../../../src/ui/ubior3d";
import { wyjscieDruzyny } from "../../../src/engine/generatorUbioru/wyjscie";
import { zbudujOpraweStadionu } from "../../../src/ui/three/oprawaStadionu3d";

const ST: StrojUbioru = { koszulka: "#c8102e", dodatek: "#ffffff", wzor: "rekaw", spodenki: "#ffffff", getry: "#c8102e" };
type Kom = { opis: string; p: Postac };

/** Osoba z cechą (szuka DNA, przy którym silnik daje żądany ubiór — scena pokazuje prawdziwe decyzje, nie ustawione ręcznie). */
function szukaj(pred: (id: string, dna: number) => boolean, pref: string): { id: string; dna: number } {
  for (let i = 0; i < 4000; i++) { const id = `${pref}-${i}`, dna = dnaOsoby("zawodnik", id); if (pred(id, dna)) return { id, dna }; }
  return { id: `${pref}-0`, dna: dnaOsoby("zawodnik", `${pref}-0`) };
}

export async function start() {
  const par = new URLSearchParams(location.search), widok = par.get("widok") ?? "przod";
  await ladujModele(); await new Promise((r) => setTimeout(r, 300));
  const W = 1600, H = widok === "dlonie" ? 1500 : 900;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(window.devicePixelRatio || 1); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setScissorTest(true);
  document.body.style.cssText = "margin:0;background:#0b1220;font:13px system-ui;color:#dfe8f2"; document.body.appendChild(renderer.domElement);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x9fb3c8);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.5)); const sl = new THREE.DirectionalLight(0xffffff, 1.7); sl.position.set(3, 6, 8); scena.add(sl);
  const sl2 = new THREE.DirectionalLight(0xffffff, 0.9); sl2.position.set(-3, 4, -8); scena.add(sl2);
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshLambertMaterial({ color: 0x4f7a3e })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
  const kom: Kom[] = []; const wynik: Record<string, unknown> = {};
  const ust = (p: Postac, x: number, ry = 0) => { p.g.position.set(x, 0, 0); p.g.rotation.y = ry; scena.add(p.g); };
  const zawodnik = (o: { id: string; dna: number; imie?: string; nazwisko?: string; numer?: number }, temp: number, rola: "pole" | "bramkarz", kol = ST, extra: Record<string, unknown> = {}) => {
    const ub = ubiorZawodnika({ id: o.id, dna: o.dna, imie: o.imie, nazwisko: o.nazwisko, numer: o.numer, wiek: 26 }, { temp, organizator: "PZPN", poziom: 1 }, kol, rola);
    const p = stworzPostac({ dna: o.dna, rola: rola === "bramkarz" ? "bramkarz" : "zawodnik", osoba: o.id, koszulka: kol.koszulka, dodatek: kol.dodatek, wzor: "rekaw", spodenki: kol.spodenki, getry: kol.getry, nr: o.numer ?? 9, nazwisko: o.nazwisko ?? "KOWALSKI", seed: 7, model: true, ...opcjeModeluUbioru(ub), ...extra });
    warstwyPoUtworzeniu(p.rig, ub); return { p, ub };
  };
  const mroz = szukaj((id, dna) => { const u = ubiorZawodnika({ id, dna, wiek: 26 }, { temp: -6, organizator: "PZPN", poziom: 1 }, ST, "pole"); return u.czapka?.rodzaj === "zimowa" && !!u.rekawiczki && !!u.termo && u.lajkry?.dlugosc === "lydka"; }, "mroz");
  const brO = szukaj((id, dna) => { const u = ubiorZawodnika({ id, dna, imie: "Łukasz", nazwisko: "Żółkiewski", numer: 1, wiek: 26 }, { temp: 10, organizator: "PZPN", poziom: 1 }, ST, "bramkarz"); return !!u.rekawiczki?.napis && /\./.test(u.rekawiczki.napis); }, "br");
  if (widok === "przod" || widok === "detal") {
    const a = zawodnik(mroz, -6, "pole"); ust(a.p, -2.4); kom.push({ opis: `mróz −6°C: ${a.ub.czapka?.rodzaj} czapka ${a.ub.czapka?.kolor === CZAPKA_ZIMOWA_ZAWODNIKA ? "czarna" : a.ub.czapka?.kolor}, termo ${a.ub.termo?.kolor}, lajkry ${a.ub.lajkry?.kolor} ${a.ub.lajkry?.dlugosc}`, p: a.p });
    const b = zawodnik({ ...brO, imie: "Łukasz", nazwisko: "Żółkiewski", numer: 1 }, 10, "bramkarz", { koszulka: "#1fa34a", dodatek: "#111111", spodenki: "#111111", getry: "#1fa34a" }); ust(b.p, -1.2); kom.push({ opis: `bramkarz, rzep: ${b.ub.rekawiczki?.napis}`, p: b.p }); wynik.rzep = b.ub.rekawiczki?.napis;
    // trener i lekarz z akredytacją (UEFA)
    const op = zbudujOpraweStadionu({ klucz: "LM:ligowa", szczebel: null, skalaTV: "pelna", czysty: true, led: true, ledDoliczonyLigi: false, tablicaCentralna: null, luk: null, postument: null, koloSrodkowe: null,
      flagi: [{ tekst: "UEFA", tlo: "#0b1f4b", akcent: "#ffffff" }], owijki: null, kubiki: null, akredytacje: { kolor: "#0b1f4b", napis: "UEFA" }, stolTrofeum: false, banerZwiazku: null, hymn: "rozgrywek", logo: null, ceremonia: ["wyjscie"] } as never, { jakosc: 3, lekka: false });
    const roz = { napis: "UEFA", kolor: "#0b1f4b", klucz: "2026|UEFA" };
    const tr = stworzPostac({ dna: dnaOsoby("trener", "tr119c"), rola: "trener", osoba: "tr119c", koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 21, model: true, cywil: true }); ust(tr, 0);
    const ka = akredytacjaOsoby({ id: "tr119c", rola: "trener", imie: "Jan", nazwisko: "Żółtowski" }, roz); op.akredytacja(tr.g, tr.rig?.kosci.neck_01, ka); kom.push({ opis: `trener: akredytacja ${ka.etykieta} ${ka.nazwisko} strefy ${ka.strefy.join(" ")}`, p: tr });
    const le = stworzPostac({ dna: dnaOsoby("sztab", "le119c"), rola: "sztab", osoba: "le119c", koszulka: "#1f8f4a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 33, model: true, cywil: true }); ust(le, 1.2);
    const kl = akredytacjaOsoby({ id: "le119c", rola: "lekarz", nazwisko: "Nowak" }, roz); op.akredytacja(le.g, le.rig?.kosci.neck_01, kl); kom.push({ opis: `lekarz: ${kl.etykieta} (kategoria medyczna)`, p: le });
    // bluza z tunelu (kadra) i opatrunek
    const wy = wyjscieDruzyny({ klubId: "POL", klucz: "m", kadra: true, hymn: true }, { temp: 12, organizator: "UEFA" }, { koszulka: "#ffffff", dodatek: "#dc143c", spodenki: "#dc143c", getry: "#ffffff" });
    const c = zawodnik(szukaj(() => true, "kad"), 12, "pole", { koszulka: "#ffffff", dodatek: "#dc143c", spodenki: "#dc143c", getry: "#ffffff" }); ust(c.p, 2.4); nalozWierzch(c.p.rig, wy.wierzch); kom.push({ opis: `kadra przy wyjściu: ${wy.wierzch?.rodzaj} (${wy.zdejmuja})`, p: c.p });
    const d = zawodnik(szukaj(() => true, "krew"), 15, "pole"); ust(d.p, 3.6); opatrunek3d(d.p.rig, "opaska"); kom.push({ opis: "po ranie głowy: opaska", p: d.p });
    const e = zawodnik(szukaj(() => true, "krew2"), 15, "pole"); ust(e.p, 4.8); opatrunek3d(e.p.rig, "plaster"); kom.push({ opis: "rozcięty łuk: plaster", p: e.p });
  }
  if (widok === "plecy" || widok === "detal") {
    const dx = widok === "detal" ? 8 : 0;
    const mk = (x: number, kos: "pelna" | "bezNazwiska" | "numerTasma", kol: StrojUbioru, nr: number) => { const z = zawodnik(szukaj(() => true, `pl${x}`), 15, "pole", kol, { nr, nazwisko: "WIŚNIEWSKI" }); ust(z.p, x + dx, Math.PI);
      const zk = zmianaKoszulki({ id: `pl${x}`, sd: "dom", min: 30, numer: nr, poziom: kos === "numerTasma" ? 8 : kos === "pelna" ? 1 : 3, koszulka: kol.koszulka, klucz: `k${x}`, klubId: "k" });
      koszulkaZapasowa3d(z.p.rig, { ...zk, koszulka: kos }); kom.push({ opis: `zapasowa: ${kos}${zk.kolorTasmy ? ` (taśma ${zk.kolorTasmy})` : ""}`, p: z.p }); return z.p; };
    mk(-3, "numerTasma", { koszulka: "#ffffff", dodatek: "#c8102e", spodenki: "#c8102e", getry: "#ffffff" }, 17);
    mk(-1.8, "numerTasma", { koszulka: "#0b1f4b", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#0b1f4b" }, 8);
    mk(-0.6, "bezNazwiska", ST, 23);
    mk(0.6, "pelna", ST, 23);
    const t = stworzPostac({ dna: dnaOsoby("zawodnik", "gps1"), rola: "zawodnik", osoba: "gps1", koszulka: "#262b33", dodatek: "#c8102e", wzor: "rekaw", spodenki: "#262b33", getry: "#c8102e", nr: 0, seed: 5, model: true }); ust(t, 1.8 + dx, Math.PI);
    kamizelkaGps3d(t.rig, kamizelkaGps({ id: "gps1", poziom: 3, scena: "trening" })); kom.push({ opis: "trening: moduł GPS pod koszulką", p: t });
    const v = stworzPostac({ dna: dnaOsoby("zawodnik", "gps2"), rola: "zawodnik", osoba: "gps2", koszulka: "#262b33", dodatek: "#c8102e", wzor: "rekaw", spodenki: "#262b33", getry: "#262b33", nr: 0, seed: 6, model: true, dlugiRekaw: true }); ust(v, 3 + dx, Math.PI * 0.85);
    kamizelkaGps3d(v.rig, { nosi: true, widok: "naWierzchu", kolor: "#16181c" }); kom.push({ opis: "szatnia: sama kamizelka GPS", p: v });
  }
  if (widok === "dlonie") {
    // każdy klip × model (piłkarz i cywil): poza w 45% klipu, kadr na obie dłonie (półzbliżenie)
    const pil = stworzPostac({ dna: dnaOsoby("zawodnik", "dl"), rola: "zawodnik", osoba: "dl", koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e", nr: 9, seed: 1, model: true });
    const klipy = Object.keys(pil.rig?.akcje ?? {}).sort(); wynik.klipy = klipy;
    const modele: { nazwa: string; opcje: Record<string, unknown> }[] = [
      { nazwa: "piłkarz", opcje: { rola: "zawodnik", koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e", nr: 9 } },
      { nazwa: "bramkarz", opcje: { rola: "bramkarz", koszulka: "#1fa34a", dodatek: "#111111", spodenki: "#111111", getry: "#1fa34a", nr: 1, rekawiczki: "#f2f2f2", rekawiceBr: { akcent: "#111111", dlon: "#9ccc65", napis: "Ł.Ż." } } },
      { nazwa: "cywil", opcje: { rola: "trener", cywil: true, koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0 } },
    ];
    const kom2: { model: string; klip: string; v: THREE.Vector3; p: Postac; bok: number }[] = [];
    let i = 0;
    for (const md of modele) for (const k of klipy) {
      const p = stworzPostac({ dna: dnaOsoby("zawodnik", `dl-${md.nazwa}`), osoba: `dl-${md.nazwa}`, seed: 3, model: true, ...(md.opcje as never) });
      const x = (i % 40) * 3, z = Math.floor(i / 40) * 4; p.g.position.set(x, 0, z); scena.add(p.g); i++;
      const r = p.rig; if (!r) continue; for (const a of Object.values(r.akcje)) a.stop();
      const a = r.akcje[k]; if (!a) { scena.remove(p.g); continue; } for (const b of Object.values(r.akcje)) { b.stopFading(); if (b !== a) { b.setEffectiveWeight(0); b.stop(); } } a.reset(); a.enabled = true; a.play(); a.setEffectiveWeight(1); a.clampWhenFinished = true; a.time = a.getClip().duration * 0.45; a.timeScale = 0; r.jednorazowa = k; r.ost = performance.now() / 1000; r.dtZal = 0; klatkaRig(r); p.g.updateMatrixWorld(true);
      const hl = r.kosci.hand_l, hr = r.kosci.hand_r, v1 = new THREE.Vector3(), v2 = new THREE.Vector3(); hl?.getWorldPosition(v1); hr?.getWorldPosition(v2);
      kom2.push({ model: md.nazwa, klip: k, v: v1.clone().add(v2).multiplyScalar(0.5), p, bok: Math.max(0.3, v1.distanceTo(v2) * 0.55 + 0.12) });
    }
    // siatka komórek: każda komórka — własna kamera na środek między dłońmi (z przodu, lekko z boku)
    const kol = 9, sz = Math.floor(W / kol), rz = Math.ceil(kom2.length / kol), h = sz;
    renderer.setSize(W, rz * h); const cam = new THREE.PerspectiveCamera(30, sz / h, 0.05, 50);
    kom2.forEach((c, j) => {
      const cx = (j % kol) * sz, cy = (rz - 1 - Math.floor(j / kol)) * h; renderer.setViewport(cx, cy, sz, h); renderer.setScissor(cx, cy, sz, h);
      const ry = c.p.g.rotation.y; const d = new THREE.Vector3(Math.sin(ry) + 0.35, 0.15, Math.cos(ry)).normalize().multiplyScalar(c.bok / Math.tan((15 * Math.PI) / 180));
      cam.position.copy(c.v).add(d); cam.lookAt(c.v); renderer.render(scena, cam);
    });
    const div = document.createElement("div"); div.style.cssText = `display:grid;grid-template-columns:repeat(${kol},${sz}px);width:${W}px;font-size:10px;position:absolute;top:0;left:0`;
    div.innerHTML = kom2.map((c) => `<div style="height:${h}px;padding:2px;text-shadow:0 0 3px #000">${c.model}: ${c.klip}</div>`).join(""); document.body.appendChild(div);
    wynik.komorek = kom2.length; 
    (window as unknown as { wynik: unknown }).wynik = wynik; (window as unknown as { gotowe: boolean }).gotowe = true; return;
  }
  for (let k = 0; k < 20; k++) { for (const c of kom) { animuj(c.p, 0, 1 / 30); if (c.p.rig) klatkaRig(c.p.rig); } }
  const cam = new THREE.PerspectiveCamera(widok === "detal" ? 8 : 9.5, W / H, 0.05, 200);
  renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H);
  if (widok !== "detal") { const xs = kom.map((c) => c.p.g.position.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2; cam.position.set(cx, 1.1, 34); cam.lookAt(cx, 1.0, 0); renderer.render(scena, cam); }
  else {
    // sześć zbliżeń: rzep (obie dłonie bramkarza, od zewnątrz), karta trenera, opaska, plaster, czapka zimowa
    const zew = (p: Postac, kosc: string) => { const v = new THREE.Vector3(), c = new THREE.Vector3(); p.rig?.kosci[kosc]?.getWorldPosition(v); p.rig?.kosci.spine_02?.getWorldPosition(c); return new THREE.Vector3(v.x - c.x, 0, 0).normalize().add(new THREE.Vector3(0, 0.15, 0.35)); };
    const cel: [Postac, string, () => THREE.Vector3, number, number][] = [[kom[1].p, "hand_l", () => zew(kom[1].p, "hand_l"), 0.32, 0], [kom[1].p, "hand_r", () => zew(kom[1].p, "hand_r"), 0.32, 0],
      [kom[2].p, "neck_01", () => new THREE.Vector3(0, -0.1, 1), 0.75, -0.22], [kom[5].p, "head", () => new THREE.Vector3(0.3, 0.1, 1), 0.55, 0.08], [kom[6].p, "head", () => new THREE.Vector3(0.2, 0, 1), 0.4, 0.07], [kom[0].p, "head", () => new THREE.Vector3(0.3, 0.1, 1), 0.55, 0.08]];
    cel.forEach(([p, kosc, dir, odl, dy], j) => { const v = new THREE.Vector3(); p.g.updateMatrixWorld(true); p.rig?.kosci[kosc]?.getWorldPosition(v); v.y += dy;
      const cw = W / 3, ch = H / 2, cx = (j % 3) * cw, cy = j < 3 ? ch : 0; renderer.setViewport(cx, cy, cw, ch); renderer.setScissor(cx, cy, cw, ch);
      const c2 = new THREE.PerspectiveCamera(30, cw / ch, 0.02, 50); c2.position.copy(v).add(dir().normalize().multiplyScalar(odl)); c2.lookAt(v); renderer.render(scena, c2); });
  }
  const div = document.createElement("div"); div.style.cssText = "padding:6px;font-size:12px"; div.innerHTML = kom.map((c) => c.opis).join(" · "); document.body.appendChild(div);
  wynik.opisy = kom.map((c) => c.opis);
  (window as unknown as { wynik: unknown }).wynik = wynik; (window as unknown as { gotowe: boolean }).gotowe = true;
}
start().catch((e) => { (window as unknown as { wynik: unknown }).wynik = { blad: String(e?.stack ?? e) }; (window as unknown as { gotowe: boolean }).gotowe = true; });
