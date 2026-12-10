// Żywa tarcza logo „Dziewiątki” w menu: wnętrze tarczy to prawdziwe boisko (trawa z pasami koszenia i ziarnem, białe linie,
// koło środkowe, pola karne) z delikatnym ruchem — snop światła jupiterów nocą albo cień chmury w dzień (pora z zegara
// urządzenia i miasta klubu), falowanie trawy na wietrze (przesuwający się połysk), obracająca się piłka. Na wierzchu
// nieruchoma rama: złota obwódka i duża „9” (src/ui/menu/tarczaRama.ts, ładowana leniwie).
// Wydajność: zwykły canvas 2D (bez dodatkowego kontekstu WebGL), statyczna warstwa trawy i linii malowana RAZ do bufora,
// w klatce tylko drawImage + 2–3 gradienty; 30 kl./s, w trybie lekkim 12 kl./s; pauza poza ekranem i w tle karty.
// Paralaksa od pochylenia telefonu tylko tam, gdzie czujnik działa bez pytania o zgodę (Android) i poza trybem lekkim.
// Poza webem / bez canvasa — dawny, statyczny obraz tarczy.
import { useEffect, useRef, useState } from "react";
import { Image, Platform, View } from "react-native";
import { LOGO_TARCZA, LOGO_TARCZA_3D, LOGO_TARCZA_WH } from "../zasoby/logo";
import { HerbZywy } from "./HerbZywy";
import { lekkaGrafika } from "../leniwe/grafika";
import { poraDnia } from "./poraDnia";

// kształt tarczy w układzie 1024×1024 źródła SVG i wycięcie rastra (ten sam co LOGO_TARCZA i rama)
const CIECIE = { x: 102, y: 32, w: 820, h: 983 };
const TARCZA = "M512 70 L870 160 Q880 520 512 950 Q144 520 154 160 Z";

function boiskoStatyczne(W: number, H: number, sx: number, sy: number): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.setTransform(sx, 0, 0, sy, -CIECIE.x * sx, -CIECIE.y * sy);
  // trawa: pasy koszenia (jasny / ciemny), z delikatnym gradientem od góry
  const pas = 82;
  for (let i = 0, x = 100; x < 930; i++, x += pas) { g.fillStyle = i % 2 ? "#2f8a45" : "#27783b"; g.fillRect(x, 40, pas, 980); }
  const gr = g.createLinearGradient(0, 70, 0, 950); gr.addColorStop(0, "rgba(0,0,0,0.28)"); gr.addColorStop(0.45, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.22)");
  g.fillStyle = gr; g.fillRect(100, 40, 830, 980);
  // ziarno trawy (losowe źdźbła — deterministyczne, by kadr był zawsze ten sam)
  let z = 1234567; const los = () => ((z = (z * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < 4200; i++) {
    const x = 110 + los() * 810, y = 50 + los() * 960, d = 3 + los() * 6;
    g.strokeStyle = los() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (los() - 0.5) * 2, y - d); g.stroke();
  }
  // linie boiska (kreda): linia środkowa, koło środkowe z punktem, pole karne i bramkowe u góry, łuk
  g.strokeStyle = "rgba(255,255,255,0.82)"; g.lineWidth = 9; g.lineCap = "round";
  g.beginPath(); g.moveTo(100, 640); g.lineTo(930, 640); g.stroke();
  g.beginPath(); g.arc(512, 640, 150, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.arc(512, 640, 11, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(300, 70); g.lineTo(300, 262); g.lineTo(724, 262); g.lineTo(724, 70); g.stroke();
  g.beginPath(); g.moveTo(410, 70); g.lineTo(410, 140); g.lineTo(614, 140); g.lineTo(614, 70); g.stroke();
  g.beginPath(); g.arc(512, 200, 115, 0.3 * Math.PI, 0.7 * Math.PI); g.stroke();
  g.beginPath(); g.arc(512, 200, 9, 0, Math.PI * 2); g.fill();
  return c;
}

/** Piłka (biała z czarnymi łatami) obrócona o kąt `a` — rysowana w układzie źródła SVG. */
function pilka(g: CanvasRenderingContext2D, a: number) {
  g.save(); g.translate(512, 770);
  g.fillStyle = "rgba(0,0,0,0.28)"; g.beginPath(); g.ellipse(6, 72, 64, 14, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f4f4f4"; g.strokeStyle = "#1d2536"; g.lineWidth = 7;
  g.beginPath(); g.arc(0, 0, 78, 0, Math.PI * 2); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.arc(0, 0, 74, 0, Math.PI * 2); g.clip(); g.rotate(a);
  g.fillStyle = "#1d2536";
  const pent = (cx: number, cy: number, r: number, obr: number) => { g.beginPath(); for (let i = 0; i < 5; i++) { const k = obr + (i * 2 * Math.PI) / 5 - Math.PI / 2; g[i ? "lineTo" : "moveTo"](cx + Math.cos(k) * r, cy + Math.sin(k) * r); } g.closePath(); g.fill(); };
  pent(0, 0, 30, 0);
  for (let i = 0; i < 5; i++) { const k = (i * 2 * Math.PI) / 5 - Math.PI / 2; g.beginPath(); g.moveTo(Math.cos(k) * 30, Math.sin(k) * 30); g.lineTo(Math.cos(k) * 62, Math.sin(k) * 62); g.stroke(); pent(Math.cos(k) * 80, Math.sin(k) * 80, 26, Math.PI / 5); }
  g.restore();
  // połysk
  const p = g.createRadialGradient(-26, -30, 4, -20, -24, 70); p.addColorStop(0, "rgba(255,255,255,0.55)"); p.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = p; g.beginPath(); g.arc(0, 0, 76, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** Logo gry w menu i na ekranie ładowania: herb 3D ze studia grafiki (LOGO_TARCZA_3D) albo dawna tarcza z żywym boiskiem. */
export function TarczaZywa({ szer = 132, miasto }: { szer?: number; miasto?: string }) {
  return LOGO_TARCZA_3D ? <HerbZywy szer={szer} /> : <TarczaBoisko szer={szer} miasto={miasto} />;
}

function TarczaBoisko({ szer = 132, miasto }: { szer?: number; miasto?: string }) {
  const wys = szer * LOGO_TARCZA_WH[1] / LOGO_TARCZA_WH[0];
  const [rama, setRama] = useState<string | null>(null);
  const host = useRef<any>(null);
  const web = Platform.OS === "web" && typeof document !== "undefined";
  useEffect(() => { if (!web) return; let k = false; import("./tarczaRama").then((m) => { if (!k) setRama(m.RAMA_TARCZY); }, () => {}); return () => { k = true; }; }, []);
  useEffect(() => {
    if (!web || !rama) return;
    const el = host.current as unknown as HTMLElement | null; if (!el) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(szer * dpr), H = Math.round(wys * dpr);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: `${szer}px`, height: `${wys}px`, pointerEvents: "none" });
    const g = cv.getContext("2d"); if (!g) return;
    el.prepend(cv);
    const sx = W / CIECIE.w, sy = H / CIECIE.h; // piksele bufora na jednostkę SVG (raster tarczy ma minimalnie inne proporcje niż wycięcie)
    const baza = boiskoStatyczne(W, H, sx, sy);
    const ksztalt = new Path2D(TARCZA);
    const lekka = lekkaGrafika();
    const pora = poraDnia(new Date(), miasto);
    const noc = pora.kod === "noc" || pora.kod === "zmierzch" || pora.kod === "swit";
    const fps = lekka ? 12 : 30;
    // paralaksa: tylko czujnik bez pytania o zgodę (iOS wymaga requestPermission → pomijamy)
    let px = 0, py = 0;
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: unknown } }).DeviceOrientationEvent;
    const czujnik = !lekka && !!DOE && typeof DOE.requestPermission !== "function";
    const naPochyl = (e: DeviceOrientationEvent) => { px = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 30)); py = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 30)); };
    if (czujnik) window.addEventListener("deviceorientation", naPochyl, { passive: true });
    let widac = true, raf = 0, ost = 0, zyje = true;
    const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { widac = w[0]?.isIntersecting ?? true; }) : null;
    obs?.observe(el);
    const klatka = (t: number) => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      g.setTransform(sx, 0, 0, sy, -CIECIE.x * sx, -CIECIE.y * sy);
      g.save(); g.clip(ksztalt);
      // trawa + linie (bufor) z delikatną paralaksą
      g.save(); g.setTransform(1, 0, 0, 1, px * 3 * dpr, py * 3 * dpr); g.drawImage(baza, 0, 0); g.restore();
      // wiatr: połysk przesuwający się po trawie
      const wx = 100 + ((t * 60) % 1100) - 150;
      const wg = g.createLinearGradient(wx - 160, 0, wx + 160, 120); wg.addColorStop(0, "rgba(255,255,255,0)"); wg.addColorStop(0.5, `rgba(220,255,200,${0.11 + Math.sin(t * 1.7) * 0.03})`); wg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = wg; g.fillRect(100, 40, 830, 980);
      if (noc) {
        // jupitery: ciepły snop światła wędrujący po murawie + jaśniejsze narożniki od masztów
        const jx = 512 + Math.sin(t * 0.35) * 230, jy = 470 + Math.sin(t * 0.23) * 220;
        const j = g.createRadialGradient(jx, jy, 20, jx, jy, 300); j.addColorStop(0, "rgba(255,248,220,0.42)"); j.addColorStop(1, "rgba(255,248,220,0)");
        g.fillStyle = "rgba(4,10,30,0.42)"; g.fillRect(100, 40, 830, 980);
        g.fillStyle = j; g.fillRect(100, 40, 830, 980);
        for (const [x, y] of [[150, 120], [874, 120]]) { const k = g.createRadialGradient(x, y, 0, x, y, 260); k.addColorStop(0, "rgba(255,250,230,0.22)"); k.addColorStop(1, "rgba(255,250,230,0)"); g.fillStyle = k; g.fillRect(100, 40, 830, 980); }
      } else {
        // słońce i cień chmury przesuwający się nad stadionem
        const cx = ((t * 34) % 1500) - 250, cy = 300 + Math.sin(t * 0.2) * 160;
        const c = g.createRadialGradient(cx, cy, 40, cx, cy, 300); c.addColorStop(0, "rgba(0,20,10,0.38)"); c.addColorStop(1, "rgba(0,20,10,0)");
        g.fillStyle = c; g.fillRect(100, 40, 830, 980);
        const sl = g.createLinearGradient(870, 60, 300, 700); sl.addColorStop(0, `rgba(255,236,170,${pora.kod === "zachod" ? 0.22 : 0.12})`); sl.addColorStop(1, "rgba(255,236,170,0)");
        g.fillStyle = sl; g.fillRect(100, 40, 830, 980);
      }
      pilka(g, t * 0.6);
      g.restore();
    };
    const petla = (n: number) => {
      raf = requestAnimationFrame(petla);
      if (!zyje || !widac || document.hidden || n - ost < 1000 / fps - 1) return;
      ost = n; klatka(n / 1000);
    };
    klatka(performance.now() / 1000);
    raf = requestAnimationFrame(petla);
    return () => { zyje = false; cancelAnimationFrame(raf); obs?.disconnect(); if (czujnik) window.removeEventListener("deviceorientation", naPochyl); cv.remove(); };
  }, [rama, szer, miasto]);
  if (!web || !rama) return <Image source={{ uri: LOGO_TARCZA }} style={{ width: szer, height: wys }} resizeMode="contain" />;
  return (
    <View ref={host} style={{ width: szer, height: wys }} accessibilityRole="image" accessibilityLabel="Logo Dziewiątka">
      <Image source={{ uri: rama }} style={{ position: "absolute", left: 0, top: 0, width: szer, height: wys }} resizeMode="stretch" />
    </View>
  );
}
