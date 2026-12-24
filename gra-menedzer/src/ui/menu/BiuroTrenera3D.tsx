// Biuro trenera 3D — menu główne w trakcie kariery (następca prostego Biuro3D; te same właściwości { s, klub }).
// • Pora dnia z ZEGARA URZĄDZENIA i prawdziwego wschodu/zachodu słońca w mieście klubu (poraDnia): niebo za oknem
//   z gradientem, słońcem/księżycem i gwiazdami, sylwetka miasta i stadionu — po zmroku palą się reflektory i okna.
// • Okazje sezonowe z kalendarza (okazjeDnia): wieniec adwentowy z właściwą liczbą świec, choinka z migającymi
//   lampkami, czapka Mikołaja i prezenty 6 XII, opłatek, fajerwerki w Sylwestra, pączki w Tłusty Czwartek, pisanki,
//   palemka, balony na Dzień Dziecka, flaga 2–3 V i 11 XI; śnieg lub liście za oknem.
// • Monitor = pulpit kariery: herb, liga, miejsce w tabeli, najbliższy rywal, data w kalendarzu gry; ścienny kalendarz
//   z datą gry; zegar z prawdziwą godziną; tablica z formacją Twojej drużyny; półka z trofeami z historii kariery.
// • Wydajność (iPhone): JEDEN renderer, wspólne materiały i geometrie, ~30 kl./s, pauza poza ekranem i w tle,
//   lżejsza grafika na iOS (bez antyaliasingu, niższa rozdzielczość), pełne sprzątanie (zwolnijWidok) i obsługa
//   utraty kontekstu — przy utracie scena gaśnie i pokazuje tło 2D, nie blokując portretów 3D.
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import * as THREE from "three";
import { barwyKlubu } from "../../data/barwy";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { dataGry } from "../../engine/extranet";
import { mojaLiga, oknoOtwarte } from "../../engine/sezon";
import { tabelaLigi } from "../../engine/swiat";
import type { Klub, StanGry } from "../../engine/types";
import { uriHerbu } from "../Herb";
import { lekkaGrafika } from "../leniwe/grafika";
import { TloStadion } from "../TloStadion";
import { zwolnijScene } from "../three/sprzatanie";
import { warunkiWidokuStadionu } from "../three/warunkiWidoku";
import { dzisiaj } from "../../engine/dzien";
import type { Plener } from "./plenerMenu";
import { planUjec, szczebelLigi, type DzienUjec, type IdUjecia, type KontekstUjec, type Ujecie } from "./rezyser";
import { okazjeDnia, poraDnia, type Okazje, type PoraDnia } from "./poraDnia";
import { uruchomScene, type ScenaZywa } from "../three/renderer/scenaZywa"; // P9: fabryka WebGPU/WebGL + prerender + bateria
import { kluczKadruSceny, TloMenuZKadru } from "../leniwe/kadrTla";

const MIESIACE = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
const MIES_M = ["STYCZEŃ", "LUTY", "MARZEC", "KWIECIEŃ", "MAJ", "CZERWIEC", "LIPIEC", "SIERPIEŃ", "WRZESIEŃ", "PAŹDZIERNIK", "LISTOPAD", "GRUDZIEŃ"];
const DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
const PRZENIK = 650; // ms przenikania między ujęciami
const UJECIA_BIURA = new Set<string>(["biurko", "okno", "deszczNaSzybie", "sniegZaOknem", "telefonOkna", "programMeczowy"]);
const skrot = (nazwa: string, sk?: string) => (sk && sk.length <= 4 ? sk : nazwa.replace(/^(KS|MKS|GKS|LKS|UKS|TS|AKS|RKS|KKS|OKS|WKS|ZKS|MZKS|GLKS)\s+/i, "").slice(0, 3)).toUpperCase();
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** Dane pulpitu na monitorze (czyste, z żywego stanu gry). */
export function danePulpitu(s: StanGry): { liga: string; miejsce: number; druzyn: number; rywal?: string; uSiebie?: boolean; data: Date; kolejka: number } {
  const liga = mojaLiga(s);
  let miejsce = 0; try { miejsce = tabelaLigi(s, liga).findIndex((w) => w.klubId === s.mojKlub) + 1; } catch { /* tabela niedostępna */ }
  const para = liga.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  const rywalId = para ? (para[0] === s.mojKlub ? para[1] : para[0]) : null;
  let data = new Date(); try { data = dataGry(s); } catch { /* data niedostępna */ }
  return { liga: nazwaLigi(liga.nazwa), miejsce, druzyn: liga.kluby.length, rywal: rywalId ? s.kluby[rywalId]?.nazwa : undefined, uSiebie: para ? para[0] === s.mojKlub : undefined, data, kolejka: s.kolejka + 1 };
}

function plotno(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!];
}
function tekstura(c: HTMLCanvasElement): THREE.CanvasTexture { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** Widok z okna: niebo pory dnia, słońce/księżyc, gwiazdy, miasto i stadion klubu (reflektory po zmroku). */
function rysujOkno(p: PoraDnia, o: Okazje, k1: string, ziarno: number, pochmurno = false): HTMLCanvasElement {
  const [c, g] = plotno(512, 320);
  const gr = g.createLinearGradient(0, 0, 0, 230); gr.addColorStop(0, p.niebo[0]); gr.addColorStop(1, p.niebo[1]);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
  if (pochmurno) { g.fillStyle = p.lampy ? "rgba(30,34,44,0.55)" : "rgba(120,128,140,0.62)"; g.fillRect(0, 0, 512, 320); }
  let los = ziarno || 1; const r = () => ((los = (los * 16807) % 2147483647) / 2147483647);
  if (p.gwiazdy && !pochmurno) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * 512, r() * 170, r() < 0.15 ? 2 : 1, r() < 0.15 ? 2 : 1); }
  // słońce lub księżyc — wysokość z prawdziwej pozycji słońca
  const nocne = p.kod === "noc" || p.kod === "zmierzch";
  const sx = nocne ? 380 : 120 + (1 - p.slonce) * 160, sy = nocne ? 60 : 210 - Math.max(0, p.slonce) * 170;
  const blask = g.createRadialGradient(sx, sy, 2, sx, sy, nocne ? 50 : 90);
  blask.addColorStop(0, nocne ? "rgba(230,235,255,0.9)" : "rgba(255,244,200,1)"); blask.addColorStop(0.25, nocne ? "rgba(200,210,255,0.25)" : "rgba(255,220,150,0.5)"); blask.addColorStop(1, "rgba(255,255,255,0)");
  if (!pochmurno) { g.fillStyle = blask; g.fillRect(0, 0, 512, 320);
  g.fillStyle = nocne ? "#e9ecf7" : "#fff5d6"; g.beginPath(); g.arc(sx, sy, nocne ? 13 : 17, 0, Math.PI * 2); g.fill(); }
  if (nocne && !pochmurno) { g.fillStyle = p.niebo[0]; g.beginPath(); g.arc(sx + 6, sy - 4, 12, 0, Math.PI * 2); g.fill(); } // sierp
  // fajerwerki (Sylwester / Nowy Rok)
  if (o.fajerwerki) for (let f = 0; f < 4; f++) {
    const fx = 60 + r() * 400, fy = 40 + r() * 90, kol = ["#ffd23f", "#ff5a6e", "#5ad1ff", "#9dff7a"][f];
    g.strokeStyle = kol; g.lineWidth = 1.5;
    for (let a = 0; a < 18; a++) { const k = (a / 18) * Math.PI * 2, d = 14 + r() * 16; g.beginPath(); g.moveTo(fx + Math.cos(k) * 4, fy + Math.sin(k) * 4); g.lineTo(fx + Math.cos(k) * d, fy + Math.sin(k) * d); g.stroke(); }
  }
  // dalekie miasto
  const ciemne = nocne ? "#0b1222" : p.kod === "zachod" || p.kod === "swit" ? "#3a3550" : "#6d7f95";
  g.fillStyle = ciemne;
  for (let x = 0; x < 512;) { const w = 18 + r() * 34, h = 30 + r() * 70; g.fillRect(x, 260 - h, w, h + 60);
    if (p.lampy) for (let wy = 260 - h + 6; wy < 255; wy += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (r() < 0.35) { g.fillStyle = "rgba(255,214,130,0.85)"; g.fillRect(wx, wy, 3, 4); g.fillStyle = ciemne; }
    x += w + 2; }
  // stadion: misa trybun w barwach klubu i cztery maszty
  g.fillStyle = nocne ? "#141b2b" : "#8a96a4"; g.beginPath(); g.moveTo(150, 300); g.lineTo(170, 240); g.quadraticCurveTo(300, 222, 430, 240); g.lineTo(450, 300); g.fill();
  g.fillStyle = k1; g.fillRect(168, 238, 264, 6);
  for (const mx of [175, 230, 370, 425]) {
    g.fillStyle = nocne ? "#1d2333" : "#5b6573"; g.fillRect(mx - 2, 175, 4, 70); g.fillRect(mx - 10, 170, 20, 9);
    if (p.lampy) { const sw = g.createRadialGradient(mx, 174, 1, mx, 174, 46); sw.addColorStop(0, "rgba(255,252,225,0.95)"); sw.addColorStop(0.3, "rgba(255,245,200,0.35)"); sw.addColorStop(1, "rgba(255,245,200,0)"); g.fillStyle = sw; g.fillRect(mx - 46, 128, 92, 92); }
  }
  if (o.snieg) { g.fillStyle = "rgba(240,246,255,0.9)"; g.fillRect(0, 296, 512, 24); }
  else { g.fillStyle = nocne ? "#0d1a10" : "#3f6b33"; g.fillRect(0, 296, 512, 24); }
  return c;
}

/** Ekran monitora: pulpit kariery w barwach klubu. */
function rysujMonitor(klub: Klub, d: ReturnType<typeof danePulpitu>, k1: string, k2: string, herb?: HTMLImageElement, f: { dzisMecz?: boolean; okno?: boolean } = {}): HTMLCanvasElement {
  const [c, g] = plotno(640, 400);
  const gr = g.createLinearGradient(0, 0, 640, 400); gr.addColorStop(0, "#0c1422"); gr.addColorStop(1, "#05080e"); g.fillStyle = gr; g.fillRect(0, 0, 640, 400);
  g.fillStyle = k1; g.fillRect(0, 0, 640, 64); g.fillStyle = k2; g.fillRect(0, 64, 640, 5);
  if (herb) { try { g.drawImage(herb, 14, 6, 52, 52); } catch { /* obraz z innego źródła */ } }
  const jasny = (h: string) => { const n = parseInt(h.replace("#", "").padEnd(6, "0").slice(0, 6), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };
  g.fillStyle = jasny(k1) ? "#111" : "#fff"; g.font = `900 30px ${FONT}`; g.textBaseline = "middle";
  const nazwa = klub.nazwa.length > 26 ? `${klub.nazwa.slice(0, 25)}…` : klub.nazwa; g.fillText(nazwa, herb ? 78 : 18, 33);
  const kafel = (x: number, y: number, w: number, h: number, tytul: string, wartosc: string, pod?: string) => {
    g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(x, y, w, h); g.fillStyle = k1; g.fillRect(x, y, 5, h);
    g.fillStyle = "#8fa3bd"; g.font = `700 17px ${FONT}`; g.fillText(tytul.toUpperCase(), x + 16, y + 22);
    g.fillStyle = "#ffffff"; g.font = `900 34px ${FONT}`; g.fillText(wartosc, x + 16, y + 60);
    if (pod) { g.fillStyle = "#c9d4e3"; g.font = `600 17px ${FONT}`; g.fillText(pod, x + 16, y + 94); }
  };
  kafel(18, 88, 290, 120, "Tabela", d.miejsce ? `${d.miejsce}. miejsce` : "—", d.liga.length > 28 ? `${d.liga.slice(0, 27)}…` : d.liga);
  kafel(330, 88, 292, 120, "Kalendarz", `${d.data.getDate()} ${MIESIACE[d.data.getMonth()]}`, DNI[d.data.getDay()]);
  const ryw = d.rywal ? (d.rywal.length > 30 ? `${d.rywal.slice(0, 29)}…` : d.rywal) : "przerwa w rozgrywkach";
  kafel(18, 226, 604, 120, f.dzisMecz ? "Dziś mecz" : "Najbliższy mecz", ryw, d.rywal ? `${d.uSiebie ? "u siebie" : "na wyjeździe"} · kolejka ${d.kolejka}` : undefined);
  if (f.dzisMecz) { g.fillStyle = "#e53935"; g.beginPath(); g.arc(600, 248, 8, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#ffce47"; g.font = `800 15px ${FONT}`; g.fillText(f.okno ? "OKNO TRANSFEROWE OTWARTE · 3 NOWE OFERTY" : "DZIEWIĄTKA · PULPIT TRENERA", 18, 376);
  return c;
}

/** Okładka programu meczowego w barwach klubu (dzień meczowy). */
function rysujProgram(klub: Klub, d: ReturnType<typeof danePulpitu>, k1: string, k2: string): HTMLCanvasElement {
  const [c, g] = plotno(256, 360);
  g.fillStyle = k1; g.fillRect(0, 0, 256, 360); g.fillStyle = k2; g.fillRect(0, 250, 256, 14);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 264, 256, 96);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 26px ${FONT}`; g.fillText("PROGRAM", 128, 40); g.font = `700 16px ${FONT}`; g.fillText("MECZOWY", 128, 66);
  const sk = (n: string) => (n.length > 16 ? `${n.slice(0, 15)}…` : n);
  g.font = `900 20px ${FONT}`; g.fillText(sk(klub.nazwa), 128, 130); g.font = `700 16px ${FONT}`; g.fillText("—", 128, 158); g.font = `900 20px ${FONT}`; g.fillText(sk(d.rywal ?? "rywal"), 128, 186);
  g.font = `700 15px ${FONT}`; g.fillText(`${d.data.getDate()} ${MIESIACE[d.data.getMonth()]} · kolejka ${d.kolejka}`, 128, 300);
  g.font = `600 13px ${FONT}`; g.fillText("cena 5 zł", 128, 330);
  return c;
}

/** Krople deszczu na szybie: stałe krople + strużki spływające w dół (rysowane ~12 razy na sekundę, tylko w ujęciu z oknem). */
function rysujKrople(g: CanvasRenderingContext2D, t: number, krople: Float32Array) {
  g.clearRect(0, 0, 256, 160);
  for (let i = 0; i < krople.length; i += 4) {
    const x = krople[i], r = krople[i + 2], v = krople[i + 3];
    const y = v > 0 ? (krople[i + 1] + t * v * 30) % 175 - 8 : krople[i + 1];
    if (v > 0) { g.strokeStyle = "rgba(220,230,245,0.22)"; g.lineWidth = r * 0.8; g.beginPath(); g.moveTo(x, Math.max(0, y - 26)); g.lineTo(x + Math.sin(y * 0.1) * 1.5, y); g.stroke(); }
    g.fillStyle = "rgba(10,14,22,0.35)"; g.beginPath(); g.arc(x + 0.6, y + 0.8, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(225,235,250,0.55)"; g.beginPath(); g.arc(x, y, r * 0.8, 0, Math.PI * 2); g.fill();
  }
}

function rysujKalendarz(d: Date): HTMLCanvasElement {
  const [c, g] = plotno(256, 300);
  g.fillStyle = "#f7f4ec"; g.fillRect(0, 0, 256, 300); g.fillStyle = "#c62828"; g.fillRect(0, 0, 256, 70);
  g.fillStyle = "#fff"; g.font = `900 30px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(MIES_M[d.getMonth()], 128, 36);
  g.fillStyle = "#1b1b1b"; g.font = `900 140px ${FONT}`; g.fillText(String(d.getDate()), 128, 175);
  g.fillStyle = "#555"; g.font = `700 26px ${FONT}`; g.fillText(DNI[d.getDay()], 128, 270);
  return c;
}

function rysujTarcze(): HTMLCanvasElement {
  const [c, g] = plotno(256, 256);
  g.fillStyle = "#fbfaf6"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#222"; g.lineWidth = 8; g.stroke();
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, dl = i % 5 ? 8 : 20; g.lineWidth = i % 5 ? 2 : 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); g.lineTo(128 + Math.sin(a) * (112 - dl), 128 - Math.cos(a) * (112 - dl)); g.stroke(); }
  return c;
}

function rysujDeski(): HTMLCanvasElement {
  const [c, g] = plotno(256, 256);
  for (let i = 0; i < 8; i++) { const ton = 92 + ((i * 37) % 23); g.fillStyle = `rgb(${ton + 20},${ton - 18},${ton - 52})`; g.fillRect(0, i * 32, 256, 32); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, i * 32, 256, 2); g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(40,20,5,${0.05 + (i % 7) * 0.01})`; g.fillRect((i * 53) % 256, (i * 29) % 256, 30, 1); }
  return c;
}

export function BiuroTrenera3D({ s, klub }: { s: StanGry; klub: Klub }) {
  const host = useRef<any>(null);
  const [awaria, setAwaria] = useState(false);
  const klKadru = kluczKadruSceny("menu-biuro", klub.id);
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!el || typeof document === "undefined") return;
    const lekka = lekkaGrafika();
    let anul = false, sprzataj: (() => void) | null = null; const ramka: HTMLElement = el;
    uruchomScene(el, { nazwa: "menu-biuro", kadr: klKadru, antialias: !lekka, powerPreference: "low-power", tylkoWebGL: true /* ShaderMaterial — WebGPU nie rysuje (S5) */ })
      .then((sz) => { if (anul) { sz.zwolnij(); return; } sprzataj = buduj(sz); }, () => { if (!anul) setAwaria(true); });
    return () => { anul = true; sprzataj?.(); };
    function buduj(sz: ScenaZywa): () => void {
    const el = ramka, renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 300;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1.25 : 1.75)); renderer.setSize(W(), H());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    let zyje = true;
    renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); zyje = false; setAwaria(true); });

    // zegar urządzenia (studio grafiki może wymusić godzinę: localStorage dz_test_godz — do zrzutów pór dnia)
    const teraz = new Date();
    { const h = window.localStorage?.getItem("dz_test_godz"); if (h !== null && h !== undefined && Number.isFinite(Number(h))) teraz.setHours(Number(h), 0, 0, 0); }
    const pora = poraDnia(teraz, klub.miasto, (klub as { woj?: string }).woj);
    const [k1, k2] = barwyKlubu(klub.nazwa);
    const dane = danePulpitu(s);
    // ——— kontekst ujęć: dzień w kalendarzu gry, pogoda w grze, okno transferowe, szczebel klubu ———
    const war = warunkiWidokuStadionu(s, klub as Klub & { woj?: string }, { teraz });
    const ok0 = okazjeDnia(teraz), ok: Okazje = { ...ok0, snieg: ok0.snieg || war.snieg };
    let typDnia = "", tytulDnia = "";
    try { if (!s.okres) { const d = dzisiaj(s); typDnia = d.typ; tytulDnia = d.tytul ?? ""; } } catch { /* stary zapis */ }
    const dzien: DzienUjec = typDnia === "mecz" || typDnia === "puchar" || typDnia === "europa" ? "meczowy" : typDnia === "odprawa" ? "przedmeczowy"
      : typDnia === "regeneracja" || tytulDnia.startsWith("Odpoczynek po meczu") ? "poMeczu" : typDnia === "wolne" ? "wolny" : "zwykly";
    let oknoTr = false; try { oknoTr = oknoOtwarte(s); } catch { /* brak kalendarza okien */ }
    const mies = dane.data.getMonth();
    const kontekst: KontekstUjec = { pora: pora.kod, dzien, zima: mies === 11 || mies <= 1, przerwaZimowa: s.okres?.rodzaj === "zima", oknoTransferowe: oknoTr,
      deszcz: war.deszcz, snieg: war.snieg, szczebel: szczebelLigi(dane.liga, klub.poziom), oswietlenie: klub.oswietlenie ?? klub.poziom <= 3, lekka };
    let ujecia = planUjec(kontekst);
    const wymus = window.localStorage?.getItem("dz_ujecie") as IdUjecia | null; // studio grafiki: jedno wybrane ujęcie
    if (wymus === "kibice" || wymus === "programMeczowy") kontekst.dzien = "meczowy"; else if (wymus === "pustePoMeczu") kontekst.dzien = "poMeczu";
    if (wymus) { const z = ujecia.find((u) => u.id === wymus); ujecia = [z ?? { id: wymus, scena: UJECIA_BIURA.has(wymus) ? "biuro" : "plener", czas: 12, podpis: wymus }]; }
    el.dataset.ujecia = ujecia.map((u) => u.id).join(",");

    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x120d0a);
    sc.add(new THREE.HemisphereLight(0xfff1dd, 0x3a2a1c, pora.otoczenie));
    const lampa = new THREE.PointLight(0xffd59a, pora.lampy ? 2.4 : 0.8, 7, 1.6); lampa.position.set(-1.35, 1.55, 0.25); sc.add(lampa);
    const sufit = new THREE.PointLight(0xfff0d8, pora.lampy ? 1.1 : 0.35, 10, 1.5); sufit.position.set(0, 2.9, 0.4); sc.add(sufit);
    const okno = new THREE.DirectionalLight(new THREE.Color(pora.swiatlo.kolor), pora.swiatlo.sila); okno.position.set(2.2, 3, -3); sc.add(okno);

    // ——— wspólne materiały i geometrie ———
    const mat = new Map<string, THREE.MeshLambertMaterial>();
    const M = (kolor: number | string, emis?: number | string) => { const k = `${kolor}|${emis ?? ""}`; let m = mat.get(k); if (!m) { m = new THREE.MeshLambertMaterial({ color: kolor, emissive: emis ?? 0x000000 }); mat.set(k, m); } return m; };
    const BOX = new THREE.BoxGeometry(1, 1, 1);
    const g = new THREE.Group(); sc.add(g);
    const box = (w: number, h: number, d: number, kolor: number | string, x: number, y: number, z: number, rodzic: THREE.Object3D = g, emis?: number | string) => {
      const m = new THREE.Mesh(BOX, M(kolor, emis)); m.scale.set(w, h, d); m.position.set(x, y, z); rodzic.add(m); return m;
    };
    const plaszczyzna = (w: number, h: number, mapa: THREE.Texture, x: number, y: number, z: number, swieci = false) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), swieci ? new THREE.MeshBasicMaterial({ map: mapa, toneMapped: false }) : new THREE.MeshLambertMaterial({ map: mapa }));
      m.position.set(x, y, z); g.add(m); return m;
    };

    // ——— pokój ———
    const deski = tekstura(rysujDeski()); deski.wrapS = deski.wrapT = THREE.RepeatWrapping; deski.repeat.set(4, 3);
    const podloga = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshLambertMaterial({ map: deski })); podloga.rotation.x = -Math.PI / 2; g.add(podloga);
    box(8, 3.2, 0.05, 0xdcd4c4, 0, 1.6, -2.5); box(0.05, 3.2, 6, 0xd2cab9, -3.5, 1.6, 0); box(0.05, 3.2, 6, 0xd2cab9, 3.5, 1.6, 0);
    box(8, 0.22, 0.06, k1, 0, 0.95, -2.47); box(8, 0.07, 0.06, k2, 0, 1.1, -2.47); // pas w barwach klubu
    box(8, 0.12, 0.08, 0x6b4a2e, 0, 0.06, -2.46); // listwa

    // ——— okno z widokiem (pora dnia) ———
    const ziarno = teraz.getFullYear() * 400 + teraz.getMonth() * 32 + teraz.getDate();
    plaszczyzna(2.4, 1.5, tekstura(rysujOkno(pora, ok, k1, ziarno, war.deszcz)), 1.8, 1.95, -2.465, true);
    for (const [w, h, x, y] of [[2.55, 0.07, 1.8, 1.2], [2.55, 0.07, 1.8, 2.7], [0.07, 1.55, 0.55, 1.95], [0.07, 1.55, 3.05, 1.95], [0.05, 1.5, 1.8, 1.95]] as const) box(w, h, 0.1, 0xf4f1ea, x, y, -2.43);
    box(2.7, 0.06, 0.25, 0xf4f1ea, 1.8, 1.15, -2.36); // parapet
    // śnieg lub liście przed szybą (cząsteczki — jedna siatka punktów)
    let opad: THREE.Points | null = null;
    if (ok.snieg || ok.liscie) {
      const n = lekka ? 60 : 120, poz = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { poz[i * 3] = 0.65 + Math.random() * 2.3; poz[i * 3 + 1] = 1.2 + Math.random() * 1.5; poz[i * 3 + 2] = -2.455; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(poz, 3));
      opad = new THREE.Points(geo, new THREE.PointsMaterial({ color: ok.snieg ? 0xffffff : 0xd9822b, size: ok.snieg ? 0.03 : 0.045, transparent: true, opacity: 0.9 }));
      g.add(opad);
    }

    // ——— biurko, monitor z pulpitem, klawiatura, kubek, lampka ———
    box(2.8, 0.08, 1.2, 0x4a3020, -0.4, 0.78, 0.2);
    for (const [x, z] of [[-1.7, -0.3], [0.9, -0.3], [-1.7, 0.7], [0.9, 0.7]]) box(0.07, 0.75, 0.07, 0x2e1c10, x, 0.39, z);
    box(0.9, 0.56, 0.04, 0x0d0d0f, -0.35, 1.18, -0.12); box(0.06, 0.28, 0.06, 0x1a1a1a, -0.35, 0.96, -0.14); box(0.32, 0.02, 0.2, 0x1a1a1a, -0.35, 0.83, -0.12);
    let herbObraz: HTMLImageElement | undefined;
    const fMon = { dzisMecz: dzien === "meczowy", okno: oknoTr };
    const monTex = tekstura(rysujMonitor(klub, dane, k1, k2, undefined, fMon));
    plaszczyzna(0.84, 0.525, monTex, -0.35, 1.18, -0.095, true);
    const uri = uriHerbu(klub);
    if (uri) { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { if (!zyje) return; herbObraz = im; const c = rysujMonitor(klub, dane, k1, k2, herbObraz, fMon); monTex.image = c; monTex.needsUpdate = true; }; im.src = uri; }
    const ekranSwiatlo = new THREE.PointLight(new THREE.Color(k1).lerp(new THREE.Color(0xffffff), 0.5), 0.6, 2.2); ekranSwiatlo.position.set(-0.35, 1.18, 0.3); sc.add(ekranSwiatlo);
    box(0.6, 0.02, 0.18, 0x2a2a2a, -0.35, 0.83, 0.32); // klawiatura
    box(0.08, 0.02, 0.12, 0x2a2a2a, 0.1, 0.83, 0.34); // mysz
    const kubek = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 14), M(k1)); kubek.position.set(0.42, 0.88, 0.42); g.add(kubek);
    // lampka biurkowa
    box(0.14, 0.02, 0.14, 0x222222, -1.35, 0.83, 0.05); box(0.02, 0.5, 0.02, 0x222222, -1.35, 1.08, 0.05);
    const klosz = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 16, 1, true), new THREE.MeshLambertMaterial({ color: 0x1f3a2a, side: THREE.DoubleSide, emissive: pora.lampy ? 0x3a2a10 : 0 })); klosz.position.set(-1.35, 1.36, 0.12); g.add(klosz);
    // krople deszczu na szybie (pogoda w grze) — przezroczysta płaszczyzna przed widokiem z okna
    let krople: { g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; dane: Float32Array } | null = null;
    if (war.deszcz) {
      const [kc, kg] = plotno(256, 160); const n = lekka ? 40 : 80, d = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) d.set([Math.random() * 256, Math.random() * 160, 0.8 + Math.random() * 2.2, i % 5 === 0 ? 0.5 + Math.random() : 0], i * 4);
      rysujKrople(kg, 0, d); const tex = tekstura(kc); krople = { g: kg, tex, dane: d };
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); m.position.set(1.8, 1.95, -2.455); g.add(m);
    }
    // telefon na biurku (okno transferowe: miga dioda nowych wiadomości)
    box(0.2, 0.05, 0.16, 0x1d1f22, 0.25, 0.845, 0.12); box(0.21, 0.04, 0.05, 0x2a2d31, 0.25, 0.885, 0.07);
    const dioda = box(0.02, 0.012, 0.02, 0x550000, 0.33, 0.875, 0.17, g, 0x000000);
    const diodaM = dioda.material as THREE.MeshLambertMaterial;
    if (oknoTr) { const nowy = diodaM.clone(); dioda.material = nowy; }
    // program meczowy na biurku (dzień meczowy i odprawa) albo notes z odprawą
    if (dzien === "meczowy" || dzien === "przedmeczowy" || wymus === "programMeczowy") { const pr = plaszczyzna(0.24, 0.34, tekstura(rysujProgram(klub, dane, k1, k2)), 0.32, 0.828, 0.56); pr.rotation.set(-Math.PI / 2, 0, -0.2); }
    // notes z odprawą
    box(0.3, 0.015, 0.22, 0xf4f1e8, 0.55, 0.83, 0.05).rotation.y = 0.2;

    // ——— ściana: tablica taktyczna z formacją, kalendarz gry, zegar ———
    box(1.5, 0.95, 0.04, 0x1f6b3a, -1.6, 2.0, -2.45);
    box(0.008, 0.85, 0.01, 0xffffff, -1.6, 2.0, -2.425); // linia środkowa boiska na tablicy
    const form = (s.taktyka?.formacja ?? "4-4-2").split("-").map((x) => parseInt(x, 10)).filter((x) => x > 0);
    const kropkaG = new THREE.CircleGeometry(0.035, 12);
    const linie = [1, ...form];
    linie.forEach((ile, li) => {
      const x = -1.6 - 0.6 + (li / (linie.length - 1 || 1)) * 1.2;
      for (let j = 0; j < ile; j++) { const y = 2.0 + (ile === 1 ? 0 : (j / (ile - 1) - 0.5) * 0.7); const d = new THREE.Mesh(kropkaG, new THREE.MeshBasicMaterial({ color: li === 0 ? 0xffce47 : 0xffffff })); d.position.set(x, y, -2.42); g.add(d); }
    });
    plaszczyzna(0.42, 0.5, tekstura(rysujKalendarz(dane.data)), 0.0, 2.25, -2.465);
    const tarcza = plaszczyzna(0.46, 0.46, tekstura(rysujTarcze()), -0.62, 2.72, -2.465);
    const wsk = (dl: number, gr: number, kolor: number) => { const p = new THREE.Group(); p.position.set(tarcza.position.x, tarcza.position.y, -2.455); const m = new THREE.Mesh(BOX, M(kolor)); m.scale.set(gr, dl, 0.005); m.position.y = dl / 2 - 0.02; p.add(m); g.add(p); return p; };
    const wGodz = wsk(0.12, 0.018, 0x111111), wMin = wsk(0.18, 0.012, 0x111111), wSek = wsk(0.19, 0.004, 0xc62828);
    const ustawZegar = () => { const d = new Date(); const sek = d.getSeconds(), min = d.getMinutes() + sek / 60, godz = (d.getHours() % 12) + min / 60;
      wSek.rotation.z = -(sek / 60) * Math.PI * 2; wMin.rotation.z = -(min / 60) * Math.PI * 2; wGodz.rotation.z = -(godz / 12) * Math.PI * 2; };
    ustawZegar();
    // szalik w barwach klubu
    for (let i = 0; i < 12; i++) box(0.15, 0.17, 0.02, i % 2 ? k2 : k1, -3.0 + 0.15 * i, 2.82, -2.44);

    // ——— półka z trofeami z historii kariery ———
    box(0.3, 0.05, 1.5, 0x5a3a24, -3.3, 1.5, -1.0);
    const zloto = new THREE.MeshStandardMaterial({ color: 0xd4a72c, metalness: 0.85, roughness: 0.3 });
    const czaszaG = new THREE.CylinderGeometry(0.07, 0.035, 0.12, 14), nogaG = new THREE.CylinderGeometry(0.015, 0.015, 0.08, 8);
    const trofea = Math.min(6, (s.historia ?? []).filter((h) => h.wynik === "mistrz" || h.wynik === "awans" || (h as { puchar?: unknown }).puchar).length);
    for (let i = 0; i < trofea; i++) {
      const p = new THREE.Group(); p.position.set(-3.3, 1.53, -1.6 + i * 0.24); g.add(p);
      const cz = new THREE.Mesh(czaszaG, zloto); cz.position.y = 0.16; p.add(cz); const nz = new THREE.Mesh(nogaG, zloto); nz.position.y = 0.07; p.add(nz);
      box(0.09, 0.04, 0.09, 0x222222, 0, 0.02, 0, p);
    }
    // piłka i krzesło
    const pilka = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), M(0xf3f3f3)); pilka.position.set(1.4, 0.11, 0.9); g.add(pilka);
    box(0.5, 0.06, 0.5, 0x1d1d1d, -0.35, 0.5, 1.0); box(0.5, 0.6, 0.06, 0x1d1d1d, -0.35, 0.82, 1.25);

    // ——— okazje sezonowe ———
    const migajace: THREE.MeshLambertMaterial[] = [];
    const swieczki: THREE.Mesh[] = [];
    if (ok.adwent) { // wieniec adwentowy na biurku: 4 świece, zapalone wg tygodnia Adwentu
      const wien = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 20), M(0x1e5a2a)); wien.rotation.x = -Math.PI / 2; wien.position.set(0.75, 0.85, 0.42); g.add(wien);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const sw = box(0.035, 0.12, 0.035, i === 2 ? 0xd98cb3 : 0x6a3d9a, 0.75 + Math.cos(a) * 0.13, 0.92, 0.42 + Math.sin(a) * 0.13);
        if (i < ok.adwent) { const pl = box(0.018, 0.035, 0.018, 0xffb347, sw.position.x, 1.0, sw.position.z, g, 0xff9a20); swieczki.push(pl); } }
      const blask = new THREE.PointLight(0xffa040, 0.5 * ok.adwent, 1.4); blask.position.set(0.75, 1.1, 0.42); sc.add(blask);
    }
    if (ok.choinka) { // choinka w rogu z bombkami w barwach klubu i migającymi lampkami
      const ch = new THREE.Group(); ch.position.set(2.85, 0, -1.6); g.add(ch);
      box(0.08, 0.25, 0.08, 0x4a2c16, 0, 0.12, 0, ch);
      [[0.55, 0.55, 0.5], [0.44, 0.5, 0.88], [0.32, 0.45, 1.22], [0.2, 0.38, 1.5]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), M(0x1d5e2e)); c.position.y = y; ch.add(c); });
      const bombkaG = new THREE.SphereGeometry(0.035, 10, 8);
      for (let i = 0; i < 18; i++) { const y = 0.4 + (i / 18) * 1.2, r = 0.5 * (1 - (y - 0.3) / 1.45) + 0.03, a = i * 2.4;
        const kol = [k1, k2, 0xd4a72c, 0xffffff][i % 4]; const m = new THREE.MeshLambertMaterial({ color: kol, emissive: i % 3 === 0 ? 0x442200 : 0 }); if (i % 3 === 0) migajace.push(m);
        const b = new THREE.Mesh(bombkaG, m); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); ch.add(b); }
      const gw = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x8a6a00 })); gw.position.y = 1.78; ch.add(gw);
      const sw = new THREE.PointLight(0xffd59a, 0.7, 2.5); sw.position.set(2.7, 1.2, -1.3); sc.add(sw);
    }
    if (ok.mikolajki || ok.wigilia) { // prezenty pod choinką / przy biurku
      [[2.5, -1.25, k1, k2], [2.75, -1.1, 0xc62828, 0xd4a72c], [3.0, -1.3, 0x1565c0, 0xffffff]].forEach(([x, z, a, b], i) => {
        const sz = 0.18 + i * 0.03; box(sz, sz * 0.8, sz, a as number | string, x as number, sz * 0.4, z as number); box(sz + 0.005, sz * 0.8 + 0.005, 0.03, b as number | string, x as number, sz * 0.4, z as number); });
    }
    if (ok.mikolajki) { // czapka Mikołaja na monitorze
      const cz = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 14), M(0xc62828)); cz.position.set(-0.72, 1.55, -0.12); cz.rotation.z = 0.5; g.add(cz);
      const otok = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 16), M(0xffffff)); otok.position.set(-0.68, 1.46, -0.12); otok.rotation.set(Math.PI / 2, 0, 0.5); g.add(otok);
      const pompon = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M(0xffffff)); pompon.position.set(-0.84, 1.62, -0.12); g.add(pompon);
    }
    if (ok.wigilia) { box(0.2, 0.004, 0.12, 0xf8f4e6, 0.6, 0.825, 0.6); } // opłatek na biurku
    if (ok.tlustyCzwartek) { // talerz pączków
      const tal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.015, 20), M(0xffffff)); tal.position.set(0.7, 0.83, 0.5); g.add(tal);
      const pG = new THREE.SphereGeometry(0.045, 12, 8); for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(pG, M(0xb5732f)); p.scale.y = 0.7; p.position.set(0.7 + Math.cos(i * 1.7) * 0.06, 0.865, 0.5 + Math.sin(i * 1.7) * 0.06); g.add(p); }
    }
    if (ok.wielkanoc || ok.palemka) {
      if (ok.palemka) { box(0.04, 0.8, 0.04, 0x8a6a3a, 0.62, 1.2, -0.25); for (let i = 0; i < 5; i++) box(0.08, 0.08, 0.08, [0xc62828, 0xf1c40f, 0x2e7d32, 0x6a1b9a, 0xffffff][i], 0.62, 1.3 + i * 0.08, -0.25); }
      if (ok.wielkanoc) { const kos = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.08, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0x9a6b3a, side: THREE.DoubleSide })); kos.position.set(0.72, 0.87, 0.45); g.add(kos);
        const jG = new THREE.SphereGeometry(0.035, 10, 8); [0xc62828, 0x1565c0, 0xf1c40f, 0x2e7d32].forEach((kol, i) => { const j = new THREE.Mesh(jG, M(kol)); j.scale.y = 1.3; j.position.set(0.72 + Math.cos(i * 1.6) * 0.06, 0.91, 0.45 + Math.sin(i * 1.6) * 0.06); g.add(j); }); }
    }
    const balony: THREE.Mesh[] = [];
    if (ok.dzienDziecka) { const bG = new THREE.SphereGeometry(0.13, 14, 10); [k1, k2, 0xf1c40f, 0x29b6f6, 0xec407a].forEach((kol, i) => { const b = new THREE.Mesh(bG, M(kol)); b.scale.y = 1.2; b.position.set(2.3 + i * 0.22, 2.0 + (i % 2) * 0.25, -1.9 + (i % 3) * 0.15); g.add(b); balony.push(b); box(0.005, 0.9, 0.005, 0xdddddd, b.position.x, b.position.y - 0.6, b.position.z); }); }
    if (ok.flaga) { box(0.02, 1.4, 0.02, 0x8a8a8a, 3.15, 1.6, -1.9); box(0.6, 0.18, 0.01, 0xffffff, 3.45, 2.1, -1.9); box(0.6, 0.18, 0.01, 0xdc143c, 3.45, 1.92, -1.9); }

    // ——— kamera i reżyser ujęć: gabinet ↔ plener (stadion klubu) z przenikaniem przez czerń ———
    const cam = new THREE.PerspectiveCamera(48, W() / H(), 0.05, 50);
    const camP = new THREE.PerspectiveCamera(42, W() / H(), 0.5, 1200);
    let px = 0, py = 0;
    const ruch = (e: PointerEvent) => { const r = el.getBoundingClientRect(); px = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2; py = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2; };
    window.addEventListener("pointermove", ruch, { passive: true });
    let widac = true, ukryte = typeof document !== "undefined" && document.visibilityState === "hidden";
    const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { widac = w[0]?.isIntersecting ?? true; }) : null; obs?.observe(el);
    const widocznosc = () => { ukryte = document.visibilityState === "hidden"; };
    document.addEventListener("visibilitychange", widocznosc);
    // zasłona przenikania: warstwa DOM z przejściem CSS (kompozytor — nie kosztuje klatek WebGL)
    const zaslona = document.createElement("div");
    Object.assign(zaslona.style, { position: "absolute", inset: "0", background: "#05070b", opacity: "0", transition: `opacity ${PRZENIK}ms ease-in-out`, pointerEvents: "none" });
    el.appendChild(zaslona);
    // plener (stadion) wczytywany w tle po pokazaniu gabinetu — osobny kawałek JS, budowa w wolnej chwili przeglądarki
    let plener: Plener | null = null;
    const tablica: [string, string] | undefined = dzien === "meczowy" && dane.rywal ? (dane.uSiebie ? [skrot(klub.nazwa, klub.skrot), skrot(dane.rywal)] : [skrot(dane.rywal), skrot(klub.nazwa, klub.skrot)]) : undefined;
    const czyPlener = ujecia.some((u) => u.scena === "plener");
    const tPlener = czyPlener ? setTimeout(() => {
      const ric = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      const buduj = () => { if (!zyje) return; import("./plenerMenu").then((m) => { if (!zyje) return; const ton = { m: renderer.toneMapping, e: renderer.toneMappingExposure };
        try { plener = m.zbudujPlener({ s, klub, renderer, lekka, k: kontekst, tablica, teraz }); } catch { plener = null; }
        renderer.toneMapping = ton.m; renderer.toneMappingExposure = ton.e; el.dataset.plener = plener ? "1" : "0"; if (plener) el.dataset.diag = plener.diag; }).catch(() => { el.dataset.plener = "0"; }); };
      if (ric) ric(buduj, { timeout: 2500 }); else buduj();
    }, lekka ? 2500 : 1500) : null;
    let nr = 0, tU = 0, zmiana = false;
    const ujecie = () => ujecia[nr % ujecia.length];
    const dostepne = (u: Ujecie) => u.scena === "biuro" || !!plener;
    el.dataset.ujecie = ujecie().id;
    const nastepne = () => {
      for (let i = 1; i <= ujecia.length; i++) { const k = (nr + i) % ujecia.length; if (dostepne(ujecia[k])) { nr = k; break; } }
      tU = 0; el.dataset.ujecie = ujecie().id;
    };
    const kameraBiura = (id: IdUjecia, u: number, t: number, cx: number, cy: number) => {
      const g2 = u * u * (3 - 2 * u); let fov = 48;
      switch (id) {
        case "okno": case "deszczNaSzybie": case "sniegZaOknem":
          cam.position.set(1.0 + g2 * 0.75 + cx * 0.08, 1.72 + g2 * 0.18 - cy * 0.04, 2.2 - g2 * 2.9); cam.lookAt(1.8 + cx * 0.1, 1.95, -2.46); fov = 48 - g2 * 8; break;
        case "telefonOkna": cam.position.set(0.95 - g2 * 0.35, 1.28 - g2 * 0.12, 1.05 - g2 * 0.3); cam.lookAt(0.25 - g2 * 0.6, 0.86 + g2 * 0.3, 0.12 - g2 * 0.22); fov = 44; break;
        case "programMeczowy": cam.position.set(0.5 - g2 * 0.08, 1.32 - g2 * 0.12, 1.05 - g2 * 0.12); cam.lookAt(0.3, 0.83, 0.58); fov = 46; break;
        default: // gabinet: powolny „oddech” kamery + paralaksa od palca / myszy
          cam.position.set(0.9 + Math.sin(t * 0.15) * 0.45 + cx * 0.25, 1.75 + Math.sin(t * 0.23) * 0.05 - cy * 0.1, 2.9);
          cam.lookAt(-0.3 + Math.sin(t * 0.15) * 0.3 + cx * 0.2, 1.38, -1.6);
      }
      if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    };
    const tonBiura = { m: renderer.toneMapping, e: renderer.toneMappingExposure };
    let raf = 0, t = 0, ost = performance.now(), ostKl = 0, ostZeg = 0, ostKr = 0, cx = 0, cy = 0;
    const KROK = 1000 / 30;
    const petla = (n: number) => {
      raf = requestAnimationFrame(petla);
      if (!zyje || !widac || ukryte || n - ostKl < KROK || !sz.czyRysowac(n)) return;
      ostKl = n; const dt = Math.min(0.05, (n - ost) / 1000); ost = n; t += dt; tU += dt;
      cx += (px - cx) * 0.05; cy += (py - cy) * 0.05;
      const uj = ujecie(), u = Math.min(1, tU / uj.czas);
      // przenikanie: zasłona zapada pod koniec ujęcia, po zmianie ujęcia odsłania (jedno ujęcie w pętli = bez cięć)
      if (ujecia.length > 1) {
        if (!zmiana && tU > uj.czas - PRZENIK / 1000) { zmiana = true; zaslona.style.opacity = "1"; }
        if (zmiana && tU >= uj.czas) { zmiana = false; nastepne(); zaslona.style.opacity = "0"; }
      } else if (tU >= uj.czas) tU = 0;
      const akt = ujecie(), ua = Math.min(1, tU / akt.czas);
      if (akt.scena === "plener" && plener) {
        plener.kamera(akt.id, ua, t, camP); plener.aktualizuj(akt.id, ua, t, dt, camP);
        renderer.toneMapping = plener.ton.mapping; renderer.toneMappingExposure = plener.ton.ekspozycja;
        sz.klatka(plener.scena, camP); void u; return;
      }
      renderer.toneMapping = tonBiura.m; renderer.toneMappingExposure = tonBiura.e;
      kameraBiura(akt.id, ua, t, cx, cy);
      pilka.rotation.y += 0.004;
      if (n - ostZeg > 1000) { ostZeg = n; ustawZegar(); }
      if (oknoTr) diodaM.emissive.setHex(Math.sin(t * 6) > 0.2 ? 0xff2020 : 0x000000);
      if (krople && n - ostKr > 80 && (akt.id === "deszczNaSzybie" || akt.id === "okno" || akt.id === "biurko")) { ostKr = n; rysujKrople(krople.g, t, krople.dane); krople.tex.needsUpdate = true; }
      if (migajace.length) migajace.forEach((m, i) => m.emissive.setHex(Math.sin(t * 3 + i * 1.3) > 0 ? 0xffaa33 : 0x220e00));
      swieczki.forEach((p, i) => { p.scale.y = 1 + Math.sin(t * 11 + i * 2) * 0.18; });
      balony.forEach((b, i) => { b.position.y += Math.sin(t * 1.2 + i) * 0.0008; });
      if (opad) { const a = opad.geometry.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (ok.snieg ? 0.12 : 0.2); let x = a.getX(i) + Math.sin(t + i) * dt * 0.05; if (y < 1.22) { y = 2.68; x = 0.65 + ((i * 0.618) % 1) * 2.3; } a.setXY(i, x, y); } a.needsUpdate = true; }
      sz.klatka(sc, cam);
    };
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); cam.aspect = camP.aspect = W() / H(); cam.updateProjectionMatrix(); camP.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); const tr = setTimeout(resize, 60);
    return () => {
      zyje = false; cancelAnimationFrame(raf); clearTimeout(tr); if (tPlener) clearTimeout(tPlener); obs?.disconnect(); zaslona.remove();
      window.removeEventListener("resize", resize); window.removeEventListener("pointermove", ruch); document.removeEventListener("visibilitychange", widocznosc);
      const pl = plener as Plener | null; if (pl) { try { zwolnijScene(pl.scena); } catch { /* nic */ } }
      sz.zwolnij(sc); BOX.dispose(); kropkaG.dispose();
    };
    }
  }, [klub.id]);
  if (awaria) return <TloMenuZKadru klucz={klKadru} />; // P9: bez WebGL — ostatni kadr biura (prerender), pierwszy raz rysunek 2D
  return <View ref={host} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any} />;
}
