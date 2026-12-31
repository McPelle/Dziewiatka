// Zdjęcie drużyny — tło: trybuna główna STADIONU KLUBU (kawałek leniwy, tylko scena3d.ts). Kształt z danych stadionów
// (data/ksztaltyStadionow: prawdziwe obiekty ręcznie i z OSM — poziomy, dach, kolory krzesełek i ich układ, elewacja,
// stara trybuna na słupach), a bez danych — typowa trybuna wg pojemności (data/podzialTrybun) i zadaszenia z rozbudowy.
// Skala: trybuna stoi ~20 m za drużyną, więc krzesełko na płaszczyźnie tła ma ~0,2 m (jak na prawdziwym zdjęciu teleobiektywem).
// Mały obiekt (klasa B, kilkaset miejsc) — kilka rzędów ławek, niebo, drzewa i maszty oświetlenia; Ekstraklasa — dwa poziomy,
// pas lóż, dach z nazwą stadionu na krawędzi.
import type { KsztaltStadionu } from "../../data/ksztaltyStadionow";
import { ksztaltStadionu } from "../../data/ksztaltyStadionow";
import { podzialTrybun } from "../../data/podzialTrybun";
import type { StadionNaZdjeciu } from "./typy";

const hasz = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rgb = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mieszaj = (a: string, b: string, t: number) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`; };

/** Trybuna główna do tła: z prawdziwego kształtu albo typowa wg pojemności. */
export interface TrybunaTla { poziomy: 1 | 2 | 3; dach: boolean; dachTyp: "plaski" | "luk"; dachKolor: string; elewacja: string; krzeselka: string[]; gorne: string[]; wzor: "jednolity" | "sektory" | "mozaika" | "pasy"; stara: boolean; dlugosc: number; rzedy: number; maly: boolean }
export function trybunaTla(st: StadionNaZdjeciu, kolory: [string, string]): TrybunaTla {
  const real: KsztaltStadionu | undefined = ksztaltStadionu(st.klubNazwa);
  const pod = podzialTrybun(st.pojemnosc);
  // trybuna główna: S (strona ławek i kamery) albo ta z największym udziałem
  const tr = real ? (real.trybuny.S ?? Object.values(real.trybuny).sort((a, b) => (b?.u ?? 0) - (a?.u ?? 0))[0]) : undefined;
  const sumaU = real ? Object.values(real.trybuny).reduce((a, t) => a + (t?.u ?? 0), 0) || 1 : 1;
  const miejsca = real && tr ? (st.pojemnosc * tr.u) / sumaU : pod.strony.S ?? st.pojemnosc;
  const poziomy = (tr?.p ?? (st.pojemnosc >= 20000 ? 2 : 1)) as 1 | 2 | 3;
  const dach = !!tr?.dach || st.zadaszenie >= 1;
  const kr = real?.krzeselka?.length ? real.krzeselka : tr?.k?.length ? tr.k : [kolory[0], kolory[0], kolory[1] === "#ffffff" ? kolory[0] : kolory[1]];
  return {
    poziomy, dach, dachTyp: real?.dachTyp === "luk" ? "luk" : "plaski", dachKolor: real?.dachKolor ?? "#c9ccd2", elewacja: real?.elewacja ?? (st.poziom >= 6 ? "#8d8f93" : "#3b4049"),
    krzeselka: tr?.k?.length ? tr.k : kr, gorne: real?.krzeselkaGorne?.length ? real.krzeselkaGorne : tr?.k?.length ? tr.k : kr,
    wzor: real?.wzor ?? (st.pojemnosc < 3000 ? "jednolity" : "sektory"), stara: !!tr?.stara || (!real && st.poziom >= 7),
    dlugosc: Math.max(0.35, Math.min(1, tr?.d ?? (miejsca < 1200 ? 0.35 + miejsca / 2000 : 1))),
    rzedy: Math.max(3, Math.min(40, Math.round(Math.sqrt(miejsca / (poziomy * 2.2))))), maly: st.pojemnosc < 1500 && !dach,
  };
}

/** Rysuje tło na płótnie W×H (piksele), `mPx` — pikseli na metr płaszczyzny tła. Zwraca dolną krawędź baneru (ułamek H), nic nie zmienia w banerze. */
export function rysujTloStadionu(g: CanvasRenderingContext2D, W: number, H: number, mPx: number, st: StadionNaZdjeciu, kolory: [string, string]) {
  const t = trybunaTla(st, kolory);
  const los = ((s) => () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5) >>> 0; return s / 4294967296; })(hasz(st.klubNazwa + "|tlo"));
  // niebo (zawsze pod spodem — widać je nad małą trybuną i obok krótkiej)
  const nb = g.createLinearGradient(0, 0, 0, H); nb.addColorStop(0, "#7fa9d6"); nb.addColorStop(0.6, "#bcd3e8"); nb.addColorStop(1, "#dfe7ee");
  g.fillStyle = nb; g.fillRect(0, 0, W, H);
  const seat = Math.max(6, 0.2 * mPx), rzad = Math.max(5, 0.17 * mPx); // krzesełko ~0,2 m, rząd ~0,17 m (perspektywa: trybuna ~20 m za drużyną)
  const dol = H * 0.97; // podstawa trybuny (bandy zasłaniają dół)
  // wysokość trybuny: rzędy × poziomy (+ pas lóż), ograniczona kadrem
  const wysLoz = t.poziomy >= 2 ? rzad * 3.2 : 0;
  let wysT = Math.min(H * (t.dach ? 0.9 : 0.86), t.rzedy * rzad * t.poziomy + wysLoz * (t.poziomy - 1) + rzad * 2);
  if (t.maly) wysT = Math.min(wysT, rzad * (t.rzedy + 2));
  const gora = dol - wysT;
  const szT = W * t.dlugosc, x0 = (W - szT) / 2, x1 = x0 + szT;
  // tło za krótką/małą trybuną: drzewa i maszty oświetlenia
  if (t.dlugosc < 1 || t.maly || !t.dach) {
    const linia = Math.min(gora + rzad * 2, dol - rzad * 4);
    for (let x = -20; x < W + 40; x += 18 + los() * 30) {
      const r = (28 + los() * 46) * (mPx / 120); g.fillStyle = mieszaj("#2f5a33", "#1d3a22", los());
      g.beginPath(); g.ellipse(x, linia - r * 0.6, r, r * 1.15, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = "#2a4a2c"; g.fillRect(0, linia - 4, W, dol - linia + 4);
    if (st.poziom <= 8) for (const fx of [0.06, 0.94]) { // maszty oświetlenia
      const mx = W * fx, mt = Math.max(H * 0.05, gora - rzad * 12);
      g.fillStyle = "#6b6f76"; g.fillRect(mx - 3, mt, 6, dol - mt);
      g.fillStyle = "#e9edf2"; g.fillRect(mx - 26, mt - 14, 52, 16); g.fillStyle = "rgba(0,0,0,0.25)"; for (let i = 0; i < 4; i++) g.fillRect(mx - 24 + i * 13, mt - 12, 10, 12);
    }
  }
  // konstrukcja: elewacja/tył trybuny
  g.fillStyle = t.stara ? "#9b9b97" : mieszaj(t.elewacja, "#000000", 0.25); g.fillRect(x0, gora, szT, dol - gora);
  const kolor = (pal: string[], rz: number, kol: number, sek: number) => {
    switch (t.wzor) {
      case "jednolity": return pal[0];
      case "pasy": return pal[rz % pal.length];
      case "mozaika": return pal[Math.floor(los() * pal.length)];
      default: return pal[sek % pal.length];
    }
  };
  // rzędy krzesełek od dołu (dolny poziom), potem pas lóż i wyższy poziom
  const sekSz = Math.max(seat * 14, szT / Math.max(3, Math.round(szT / (seat * 22)))); // sektory między schodami
  let y = dol;
  for (let p = 0; p < t.poziomy; p++) {
    const pal = p === 0 ? t.krzeselka : t.gorne, nR = t.maly ? Math.min(t.rzedy, 8) : t.rzedy;
    for (let r = 0; r < nR && y - rzad > gora + (t.dach ? rzad : 0); r++) {
      y -= rzad;
      g.fillStyle = t.stara ? "#a8a8a3" : "#2b2e34"; g.fillRect(x0, y, szT, rzad); // stopień
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x0, y + rzad * 0.82, szT, rzad * 0.18);
      if (t.stara && r % 3 !== 0) continue; // stara trybuna: betonowe stopnie, ławki co kilka rzędów
      for (let x = x0 + seat * 0.15; x < x1 - seat * 0.6; x += seat) {
        const sek = Math.floor((x - x0) / sekSz);
        const wSch = (x - x0) % sekSz; if (wSch < seat * 1.2) continue; // schody
        g.fillStyle = kolor(pal, r + p * 7, Math.floor(x / seat), sek + p);
        if (t.stara) { g.fillRect(x, y + rzad * 0.2, seat * 1.02, rzad * 0.35); continue; } // ławka
        g.fillRect(x + seat * 0.1, y + rzad * 0.05, seat * 0.78, rzad * 0.55); // oparcie
        g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(x + seat * 0.1, y + rzad * 0.45, seat * 0.78, rzad * 0.15);
      }
    }
    if (p < t.poziomy - 1 && y - wysLoz > gora) { // pas lóż / galeria: przeszklenie, światła, reklama LED
      y -= wysLoz;
      g.fillStyle = mieszaj(t.elewacja, "#0b0f16", 0.5); g.fillRect(x0, y, szT, wysLoz);
      g.fillStyle = "rgba(160,200,235,0.35)"; for (let x = x0 + 6; x < x1 - 30; x += 46) g.fillRect(x, y + wysLoz * 0.18, 40, wysLoz * 0.5);
      g.fillStyle = kolory[0]; g.fillRect(x0, y + wysLoz * 0.78, szT, wysLoz * 0.22);
    }
  }
  // dach: spód (cień), krawędź z nazwą stadionu
  if (t.dach) {
    const yd = Math.max(0, gora - rzad * 0.5), gr = Math.max(rzad * 1.4, H * 0.035);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x0, yd, szT, gr * 2.2); // cień dachu na górnych rzędach
    g.fillStyle = mieszaj(t.dachKolor, "#000000", 0.45);
    if (t.dachTyp === "luk") { g.beginPath(); g.moveTo(x0, yd + gr); g.quadraticCurveTo(W / 2, yd - gr * 2.2, x1, yd + gr); g.lineTo(x1, yd); g.quadraticCurveTo(W / 2, yd - gr * 3.2, x0, yd); g.closePath(); g.fill(); }
    g.fillStyle = mieszaj(t.dachKolor, "#ffffff", 0.1); g.fillRect(x0, yd, szT, gr);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x0, yd + gr * 0.85, szT, gr * 0.15);
    if (st.nazwa) {
      g.font = `800 ${Math.round(gr * 0.56)}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      const nap = st.nazwa.toLocaleUpperCase("pl-PL"); const w = g.measureText(nap).width, mx = szT * 0.6;
      g.save(); g.translate(W / 2, yd + gr * 0.47); if (w > mx) g.scale(mx / w, 1); g.fillStyle = "#1c2028"; g.fillText(nap, 0, 0); g.restore();
    }
    for (const sx of [x0 + szT * 0.04, x1 - szT * 0.04]) { g.fillStyle = "#5d6168"; g.fillRect(sx - 3, yd + gr, 6, dol - yd - gr); } // słupy (stara trybuna) / podpory
  }
  // ogrodzenie i pas zieleni przed trybuną
  g.fillStyle = "#2f7d42"; g.fillRect(0, dol, W, H - dol);
  g.strokeStyle = "rgba(220,225,230,0.5)"; g.lineWidth = 1.2; for (let x = 0; x < W; x += 9) { g.beginPath(); g.moveTo(x, dol - rzad * 1.2); g.lineTo(x, dol); g.stroke(); }
}
