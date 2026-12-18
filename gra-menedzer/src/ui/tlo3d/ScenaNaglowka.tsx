// Scena 3D w pasku nagłówka kariery: JEDEN renderer (WebGPU/WebGL z fabryki) na całą karierę (zostaje między zakładkami), scena zmieniana
// z zakładką (scenyNaglowka.ts) z krótkim przenikaniem CSS. Wydajność:
//  • 20 kl./s przez 3 s po zmianie sceny (najazd kamery), potem 8 kl./s (flaga, dryf kamery); tryb lekki: jedna klatka na zmianę,
//  • pauza w tle, przy przewijaniu list (zdarzenie scroll), gdy pasek jest poza ekranem i w trakcie pracy GPU portretów/herbów (2.1.8),
//  • stara scena zwalniana od razu (geometrie, materiały, tekstury), utrata kontekstu → pasek bez sceny (gradient jak dawniej).
// Ładowane leniwie (three.js w osobnym kawałku) — w App przez leniwy().
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import * as THREE from "three";
import { barwyKlubu } from "../../data/barwy";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { mojaLiga, strefyTabeli } from "../../engine/sezon";
import { KOLOR_STREFY, strefaMiejsca } from "../WierszTabeli";
import { tabelaLigi } from "../../engine/swiat";
import type { StanGry } from "../../engine/types";
import { lekkaGrafika } from "../leniwe/grafika";
import { gpuObrazowZajete, poPracyObrazow } from "../obraz3d/gpu";
import { poraDnia } from "../menu/poraDnia";
import { utworzRenderer } from "../three/renderer/utworzRenderer";
import { zwolnijScene } from "../three/sprzatanie";
import { zbudujScene, type DaneSceny, type IdSceny, type ScenaNaglowka as Scena } from "./scenyNaglowka";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

function dane(s: StanGry, id: IdSceny): DaneSceny {
  const klub = s.kluby[s.mojKlub]; const [k1, k2] = barwyKlubu(klub.nazwa);
  const p = poraDnia(new Date(), klub.miasto);
  const d: DaneSceny = { k1, k2, klub: klub.nazwa, skrot: klub.skrot, niebo: p.niebo, noc: p.lampy, koszulki: [], tabela: [], liga: "", finanse: [], kasa: zl(klub.kasa ?? 0) };
  if (id === "sklad") d.koszulki = klub.zawodnicy.map((z) => s.zawodnicy[z]).filter(Boolean).sort((a, b) => (a.numer ?? 99) - (b.numer ?? 99)).slice(0, 7).map((z) => ({ numer: z.numer ?? 0, nazwisko: z.nazwisko ?? "" }));
  if (id === "tabela") { try { const l = mojaLiga(s); d.liga = nazwaLigi(l.nazwa); const t = tabelaLigi(s, l), z = strefyTabeli(s, klub.poziom, t.length); const kolS = (i: number) => { const v = strefaMiejsca(i, t.length, z) ?? (klub.poziom === 1 && i < 4 ? (i < 2 ? "lm" : "lk") : null); return v ? KOLOR_STREFY[v] : undefined; }; d.tabela = t.slice(0, 6).map((w, i) => ({ poz: i + 1, nazwa: s.kluby[w.klubId]?.nazwa ?? "", pkt: w.pkt, moj: w.klubId === s.mojKlub, strefa: kolS(i) })); } catch { /* tabela niedostępna */ } }
  return d;
}

export function ScenaNaglowka({ s, zakladka }: { s: StanGry; zakladka: string }) {
  const host = useRef<any>(null);
  const silnik = useRef<{ ustaw: (id: IdSceny) => void } | null>(null);
  const [awaria, setAwaria] = useState(false);
  const id: IdSceny = (["pulpit", "sklad", "tabela", "mecze", "transfery", "wiecej"] as const).includes(zakladka as IdSceny) ? (zakladka as IdSceny) : "pulpit";
  const sRef = useRef(s); sRef.current = s;
  const idRef = useRef<IdSceny>("pulpit");

  useEffect(() => {
    const el = host.current as HTMLElement | null; if (!el || typeof document === "undefined") return;
    const lekka = lekkaGrafika();
    // P6: wspólna fabryka renderera — WebGPU tam, gdzie jest sprzętowe, inaczej WebGL; na słabych telefonach (lekka grafika) od razu WebGL
    let anul = false, sprzataj: (() => void) | null = null;
    utworzRenderer({ nazwa: "naglowek", antialias: !lekka, powerPreference: "low-power", alpha: false, tylkoWebGL: lekka }).then((u) => {
      if (anul) { u.zwolnij(); return; }
      const r = u.renderer;
      const W = () => el.clientWidth || 390, H = () => el.clientHeight || 110;
      u.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : 1.5)); u.setSize(W(), H()); r.outputColorSpace = THREE.SRGBColorSpace;
      const plotno = () => u.domElement;
      Object.assign(plotno().style, { width: "100%", height: "100%", display: "block", opacity: "0", transition: "opacity 220ms ease-out" });
      el.appendChild(plotno());
      let zyje = true;
      plotno().addEventListener("webglcontextlost", (e) => { e.preventDefault(); zyje = false; setAwaria(true); });
      const cam = new THREE.PerspectiveCamera(34, W() / H(), 0.1, 200);
      let scena: Scena | null = null, t = 0, ost = performance.now(), ostKl = 0, od = 0, raf = 0, przew = 0;
      const klatka = () => { if (!scena || !zyje) return; scena.kamera(cam, t); scena.aktualizuj(t); try { u.render(scena.scena, cam); } catch { zyje = false; setAwaria(true); } };
      const ustaw = (nid: IdSceny) => {
        plotno().style.opacity = "0";
        setTimeout(() => {
          if (!zyje) return;
          const stara = scena; scena = null; if (stara) zwolnijScene(stara.scena);
          try { scena = zbudujScene(nid, dane(sRef.current, nid)); } catch { scena = null; return; }
          // 2.1.8: pierwsza klatka nowej sceny dopiero po pracy GPU portretów/herbów (inaczej odczyt płótna przez kompozytor czeka
          // za nią — sekundowe zacięcie przy wejściu w Skład/Klub); do tego czasu pasek pokazuje gradient (płótno przezroczyste)
          const sc = scena;
          poPracyObrazow().then(() => { if (!zyje || scena !== sc) return; od = t; klatka(); plotno().style.opacity = "1"; });
        }, scena ? 200 : 0);
      };
      silnik.current = { ustaw };
      ustaw(idRef.current);
      const scroll = () => { przew = performance.now(); };
      document.addEventListener("scroll", scroll, { capture: true, passive: true });
      const petla = (n: number) => {
        raf = requestAnimationFrame(petla);
        const dt = Math.min(0.1, (n - ost) / 1000); ost = n;
        if (lekka || !scena || document.hidden || n - przew < 300 || gpuObrazowZajete()) return; // 2.1.8: bez klatek w trakcie pracy GPU obrazów
        t += dt;
        const krok = t - od < 3 ? 1000 / 20 : 1000 / 8;
        if (n - ostKl < krok) return; ostKl = n; klatka();
      };
      raf = requestAnimationFrame(petla);
      const resize = () => { u.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); klatka(); };
      window.addEventListener("resize", resize);
      sprzataj = () => {
        zyje = false; cancelAnimationFrame(raf); window.removeEventListener("resize", resize); document.removeEventListener("scroll", scroll, { capture: true });
        const sc = scena?.scena; scena = null; silnik.current = null;
        try { u.zwolnij(sc); } catch { /* nic */ }
        try { plotno().remove(); } catch { /* nic */ }
      };
    }).catch(() => { if (!anul) setAwaria(true); });
    return () => { anul = true; sprzataj?.(); };
  }, []);
  // zmiana zakładki albo dnia (np. tabela po kolejce) → nowa scena
  idRef.current = id;
  useEffect(() => { silnik.current?.ustaw(id); }, [id, s.kolejka, s.dzien]);
  if (awaria) return null;
  return <View ref={host} pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any} />;
}
