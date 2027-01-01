// Strona pomiaru pamięci obrazów 3D (pamiec.mjs): prawdziwe elementy gry — zdjęcia strojów klubu (StrojObraz3D, 320×420 pt jak na karcie klubu), okno 360° i awatary (portret3d).
// Sterowanie z window.pam: ekran(nr) / zamknij() / okno() / zamknijOkno() / awatary(ile, od).
import { createRoot } from "react-dom/client";
import { useState } from "react";
import * as THREE from "three";
import { ScrollView, View } from "react-native";
import stan from "../zdjecie-druzyny/podglad/stan.json";
import { Twarz } from "../../src/ui/Twarz";
import { StrojObraz3D } from "../../src/ui/obraz3d/StrojObraz3D";
import { portret3d } from "../../src/ui/three/twarz3d";
import { stroj3dTeraz } from "../../src/ui/three/stroj3d";
import { diagAwatarow } from "../../src/ui/obraz3d/portret";
import { zwolnijFryzury } from "../../src/ui/three/wlosy/wlosyModelu";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { ScenaNaglowka } from "../../src/ui/tlo3d/ScenaNaglowka";
import { ZdjecieDruzyny } from "../../src/ui/ZdjecieDruzyny";
import { kadrZdjecia, zdjeciaDruzyny } from "../../src/engine/zdjeciaDruzyny";

import { opcjeZawodnikaMenu, zdjecieMenu } from "../../src/ui/wejscie/zawodnikMenu";
import { LOGO_TARCZA_DAWNA as LOGO_TARCZA } from "../../src/ui/zasoby/logoDawne"; // odznaka na stroju „Dziewiątki” zostaje bez zmian
const dataUrl = async (u: string) => { const bl = await (await fetch(u)).blob(); return await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(f.result as string); f.readAsDataURL(bl); }); };
const s: any = (stan as any).stan, klub = s.kluby[s.mojKlub], kadra = (klub.zawodnicy ?? []).map((id: string) => s.zawodnicy[id]).filter(Boolean), pole = kadra.filter((z: any) => z.poz !== "BR"), br = kadra.filter((z: any) => z.poz === "BR");
const BARWY = [["#c8102e", "#ffffff"], ["#0b3d91", "#ffffff"], ["#006b3f", "#ffd400"], ["#111111", "#c8102e"], ["#ffd400", "#111111"], ["#6a1b9a", "#ffffff"], ["#e65100", "#ffffff"], ["#00838f", "#ffffff"]], WZORY = ["jednolity", "pasy", "szarfa", "poziome", "polowki", "rekaw"];
/** Komplety klubu nr n: trzy z pola i bramkarski — jak na karcie klubu. */
const komplety = (n: number) => [0, 1, 2, 3].map((i) => { const [a, b] = BARWY[(n + i * 3) % BARWY.length]; return { etykieta: ["Domowy", "Wyjazdowy", "Trzeci", "Bramkarski"][i], bramkarz: i === 3, numer: i === 3 ? 1 : 10, kit: { nazwa: "k" + i, baza: i === 1 ? "#ffffff" : i === 3 ? "#c6f01a" : a, dodatek: i === 1 ? a : b, wzor: WZORY[(n + i) % WZORY.length], spodenki: i % 2 ? a : b, getry: a } as any }; });
let ustaw: (n: number | null) => void = () => undefined, ustawListe: (n: number) => void = () => undefined, ustawNaglowek: (z: string | null) => void = () => undefined, ustawDruzyne: (t: boolean) => void = () => undefined;
/** Lista osób jak w Składzie: prawdziwe kółka portretów (Twarz), trener na końcu listy zgłoszeń, choć widać go od razu. */
function Lista({ ile }: { ile: number }) { return <ScrollView style={{ flex: 1, backgroundColor: "#0b1320" }}><View style={{ height: 70 }} />{Array.from({ length: ile }, (_x, i) => <View key={i} style={{ height: 64, justifyContent: "center", paddingLeft: 12 }}><Twarz seed={`lista${i}`} dna={Math.imul(i + 1, 2654435761) >>> 0} rola="zawodnik" wiek={18 + ((i * 7) % 16)} kraj={["Polska", "Polska", "Brazylia", "Nigeria"][i % 4]} rozmiar={48} jersey={BARWY[0][0]} dodatek={BARWY[0][1]} /></View>)}
  <View style={{ position: "absolute", top: 8, left: 12 }}><Twarz seed="Trener Listy" dna={77} rola="trener" wiek={51} kraj="Polska" rozmiar={56} jersey="#1f2a44" dodatek="#ffffff" /></View></ScrollView>; }
function Strona() {
  const [n, setN] = useState<number | null>(null), [l, setL] = useState(0), [z, setZ] = useState<string | null>(null), [dr, setDr] = useState(false); ustaw = setN; ustawDruzyne = setDr; ustawListe = setL; ustawNaglowek = setZ; if (l) return <Lista ile={l} />;
  if (dr) { const zd = zdjeciaDruzyny(s).filter((q) => q.klubId === s.mojKlub).pop() ?? kadrZdjecia(s); return <View style={{ padding: 18 }}>{zd ? <ZdjecieDruzyny s={s} zdjecie={zd} szerokosc={404} /> : null}</View>; }
  if (z) return <View style={{ height: 205, backgroundColor: "#0b1320" }}><ScenaNaglowka s={s} zakladka={z} /></View>;
  return <ScrollView style={{ flex: 1, backgroundColor: "#0b1320" }}>{n == null ? <View style={{ height: 400 }} /> : <StrojObraz3D key={n} komplety={komplety(n)} modele={{ pole: pole[n % pole.length], bramkarz: br[n % br.length] }} szer={320} wys={420} poziom={klub.poziom} osoba={"manekin:" + n} tytul="Stroje" />}</ScrollView>;
}
createRoot(document.getElementById("root")!).render(<Strona />);
(window as any).THREE = THREE; // --sterta: przegląd obiektów three.js na stercie
const W = window as any, czekaj = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** Zdjęcie na zawodniku (proporcje 320×420), nie miniatura samego stroju, która stoi w tym miejscu, dopóki zdjęcie się nie zrobi. */
const obraz = () => [...document.querySelectorAll<HTMLImageElement>('[aria-label*="obrócić o 360"] img')].find((o) => o.naturalWidth > 0 && Math.abs(o.naturalHeight / o.naturalWidth - 420 / 320) < 0.08) ?? null;
W.pam = {
  lista: (n: number) => ustawListe(n), /** pasek kariery z żywą sceną zakładki; null = wyjście z kariery */ naglowek: (z: string | null) => ustawNaglowek(z),
  /** pierwsze 16 awatarów (dataURL) — arkusz przed/po */ obrazki: [] as string[],
  ekran: async (n: number, limitMs = 120000) => { ustaw(n); const t0 = performance.now(); while (performance.now() - t0 < limitMs) { await czekaj(100); if (obraz()) return Math.round(performance.now() - t0); } return -1; },
  /** zdjęcie drużyny jak w galerii klubu (ok. 25 osób w jednej scenie); zwraca ms do pełnego obrazu */
  druzyna: async (limitMs = 240000) => { ustawDruzyne(true); const t0 = performance.now(), duzy = () => [...document.querySelectorAll<HTMLImageElement>("img")].find((o) => o.src.startsWith("blob:") && o.naturalWidth > 700); while (performance.now() - t0 < limitMs) { await czekaj(150); const o = duzy(); if (o) { W.pam.obrazDruzyny = o.src; return { ms: Math.round(performance.now() - t0), wymiary: `${o.naturalWidth}×${o.naturalHeight}` }; } } return null; }, zamknijDruzyne: () => ustawDruzyne(false),
  /** miniatury strojów (jak w tabelach i na listach) w podanej szerokości; dataURL do porównania przed/po */
  miniatury: async (ile: number, piksele: number) => { const w: string[] = []; for (let i = 0; i < ile; i++) { const k = komplety(i)[i % 4].kit; const u = await stroj3dTeraz({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry, numer: 9 + i, nazwisko: "KOWALSKI", tyl: i % 2 === 1, bramkarz: i % 4 === 3, piksele } as any); if (u) w.push(u); } return w; },
  /** zawodnik klubu gracza z menu głównego (EW1) w podanej pozie; dataURL */
  zawodnikMenu: async (poza: any, szer = 1080, wys = 1500) => { const o = opcjeZawodnikaMenu(s, szer, wys, poza); if (!o) return null; const u = await zdjecieMenu(o, () => true); return u ? await dataUrl(u) : null; },
  /** „9” w stroju gry (menu bez kariery): biel, czerwień i granatowy numer z herbu, na plecach DZIEWIĄTKA; osoba wymyślona (dna). Wynik trafia do assets/wejscie/dziewiatka.webp; z pustym napisem — do ikony aplikacji (studio-grafiki/generatory/logoGry/ikonaEw1Sklad.py) */
  dziewiatka: async (poza: any, kat: number, szer = 1080, wys = 1500, dna = 90909, herb = LOGO_TARCZA, napis = "Dziewiątka", baza = "#f3f4f6", numer: number | string = 9) => { const u = await zdjecieMenu({ stroj: { baza, dodatek: "#c4303a", wzor: "jednolity", spodenki: "#c4303a", getry: "#f3f4f6", kolnierz: "okragly", numer: numer as number, nazwisko: napis, herb, sponsorzy: {}, wyglad: { kolorNumerow: "#1d3c86" } as any },
    zawodnik: { id: "dziewiatka-" + dna + numer, dna, imie: "", nazwisko: napis, wiek: 24, wzrost: 185, waga: 80, poz: "N", numer: numer as number, kraj: "Polska" } as any, poziom: 1, szer, wys, ujecie: "menu", poza, kat }, () => true); return u ? await dataUrl(u) : null; },
  zamknij: () => { ustaw(null); }, obraz: () => obraz()?.src ?? null, wymiary: () => { const o = obraz(); return o ? `${o.naturalWidth}×${o.naturalHeight}` : null; },
  okno: async () => { (document.querySelector('[aria-label*="obrócić o 360"]') as HTMLElement).click(); const t0 = performance.now(); while (performance.now() - t0 < 120000) { await czekaj(100); if (W.__stroj360?.staty?.gotowy && W.__stroj360.staty.widoki > 0) return Math.round(performance.now() - t0); } return -1; },
  zamknijOkno: () => { const p = [...document.querySelectorAll('[role="button"],button')].find((b) => /Zamknij/.test(b.textContent ?? "") || /Zamknij/.test(b.getAttribute("aria-label") ?? "")) as HTMLElement | undefined; p?.click(); return !!p; },
  awatary: async (ile: number, od = 0) => { let ok = 0; const czasy: number[] = [], t0 = performance.now(); await Promise.all(Array.from({ length: ile }, (_x, i) => portret3d({ seed: `pam${od + i}`, dna: Math.imul(od + i + 1, 2654435761) >>> 0, rola: "zawodnik", wiek: 18 + ((i * 7) % 16), kraj: ["Polska", "Polska", "Brazylia", "Nigeria"][i % 4], stroj: { baza: BARWY[Math.floor((od + i) / 20) % 8][0], dodatek: BARWY[Math.floor((od + i) / 20) % 8][1] } } as any).then((u) => { if (u) { ok++; czasy.push(Math.round(performance.now() - t0)); if (od + i < 16) W.pam.obrazki[od + i] = u; } }))); return { ok, pierwszy: czasy[0], ostatni: czasy[czasy.length - 1], osiemnasty: czasy[17] }; },
  /** jak wyjście z meczu w chwili, gdy menu liczy awatary: co `ms` znikają fryzury i kopie głów */
  przeszkadzaj: (ms: number) => { const t = setInterval(zwolnijFryzury, ms); W.pam.spokoj = () => clearInterval(t); },
  model: () => ladujModelPilkarza().then(() => new Promise((ok) => setTimeout(ok, 1500))),
  czasyAwatara: () => ({ ile: diagAwatarow.ile, sredniaMs: Math.round(diagAwatarow.ms / Math.max(1, diagAwatarow.ile)), ostatni: diagAwatarow.ostatni }),
  prace: () => W.__dzObraz3d?.stan?.() ?? null,
};
