// P6 (punkt 58): PRAWDZIWE flagi państw w oprawach kibiców rywali reprezentacji — zamiast dwóch pól w barwach (Austria jako
// „czerwony prostokąt z białym”) flaga państwowa z danych gry (engine/reprezentacjeZagraniczne → flagaSvg: wektor flagi
// państwowej, symbol państwowy) rastrowana raz na płótno 128 px i dzielona przez flagi na kijach (shader rekwizytów: kolor z flagi,
// cień i fałdy tkaniny z atlasu masek) i przez tło płótna oprawy. Bez danych flagi — dotychczasowe dwa pola (nic się nie psuje).
import * as THREE from "three";
import { flagaSvg } from "../../../engine/reprezentacjeZagraniczne";

/** Kraj z podpisu oprawy kibiców rywala reprezentacji (`kadra|flagi|sezon|kraj|sektor`, doBojuPolsko.oprawaKadryRywala). */
export function krajZPodpisu(podpis: string | undefined): string | null {
  if (!podpis?.startsWith("kadra|flagi|")) return null;
  const k = podpis.split("|")[3]; return k ? k : null;
}

const obrazy = new Map<string, Promise<HTMLCanvasElement | null>>();
/** Flaga państwa jako płótno (szer. 128 px, proporcja z viewBox). null — brak danych / poza przeglądarką. */
export function obrazFlagiKraju(kraj: string): Promise<HTMLCanvasElement | null> {
  if (typeof document === "undefined" || typeof Image === "undefined") return Promise.resolve(null);
  let p = obrazy.get(kraj);
  if (!p) {
    p = flagaSvg(kraj).then((svg) => new Promise<HTMLCanvasElement | null>((ok) => {
      if (!svg) { ok(null); return; }
      const m = svg.match(/viewBox="\s*[-\d.e]+[ ,]+[-\d.e]+[ ,]+([\d.e]+)[ ,]+([\d.e]+)/), prop = m ? Math.min(2.6, Math.max(0.8, Number(m[1]) / Number(m[2]))) : 1.5;
      const im = new Image();
      im.onload = () => { const c = document.createElement("canvas"); c.width = 128; c.height = Math.round(128 / prop); const g = c.getContext("2d"); if (!g) { ok(null); return; } g.drawImage(im, 0, 0, c.width, c.height); ok(c); };
      im.onerror = () => ok(null);
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(/width=/.test(svg.slice(0, 200)) ? svg : svg.replace("<svg", '<svg width="256" height="171"'));
    })).catch(() => null);
    obrazy.set(kraj, p);
  }
  return p;
}

const tekstury = new Map<string, THREE.CanvasTexture>();
/** Tekstura flagi państwa (wspólna; najpierw neutralna szarość, po wczytaniu — flaga). Ustawia `userData.gotowa`. */
export function teksturaFlagiKraju(kraj: string, zapas?: [string, string], naGotowe?: () => void): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  let t = tekstury.get(kraj);
  if (!t) {
    // do czasu wczytania (i bez danych flagi): dwa poziome pola w barwach kibiców — nigdy gorzej niż przed P6
    const c = document.createElement("canvas"); c.width = 128; c.height = 86; const g = c.getContext("2d")!;
    g.fillStyle = zapas?.[0] ?? "#8a8f98"; g.fillRect(0, 0, 128, 43); g.fillStyle = zapas?.[1] ?? zapas?.[0] ?? "#8a8f98"; g.fillRect(0, 43, 128, 43);
    const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.NoColorSpace; // shader rekwizytów dekoduje sRGB sam (pow 2.2)
      t = tt; tekstury.set(kraj, tt);
    void obrazFlagiKraju(kraj).then((f) => { if (!f) return; c.width = f.width; c.height = f.height; c.getContext("2d")!.drawImage(f, 0, 0); tt.needsUpdate = true; tt.userData.gotowa = true; naGotowe?.(); });
  } else if (naGotowe) { if (t.userData.gotowa) naGotowe(); else void obrazFlagiKraju(kraj).then(() => naGotowe()); }
  return t ?? null;
}
