// Skaner twarzy — ocena zdjęcia przed dopasowaniem: wielkość twarzy, ustawienie głowy, oczy/usta, ostrość, światło.
// Komunikaty po polsku dla gracza; „blad” = zdjęcie nie nadaje się (zostaje zwykły kreator), „uwaga” = da się, ale gorzej.
import { OKO_L, OKO_P, P } from "./punkty";
import type { ObrazRGBA } from "./kolory";

export interface Uwaga { poziom: "blad" | "uwaga"; tekst: string }

const pkt = (p: ArrayLike<number>, i: number): [number, number] => [p[i * 3], p[i * 3 + 1]];
const sr = (p: ArrayLike<number>, ids: number[]): [number, number] => [ids.reduce((s, i) => s + p[i * 3], 0) / ids.length, ids.reduce((s, i) => s + p[i * 3 + 1], 0) / ids.length];

/** Szybkie odchylenie głowy z punktów (bez dopasowania): asymetria nosa względem oczu, −1..1 (≈ sin kąta). */
export function odchylenieZPunktow(p: ArrayLike<number>): number {
  const oL = sr(p, OKO_L), oP = sr(p, OKO_P), nos = pkt(p, P.nosCzubek);
  const c = [(oL[0] + oP[0]) / 2, (oL[1] + oP[1]) / 2]; const ro = Math.hypot(oL[0] - oP[0], oL[1] - oP[1]);
  const ux = (oL[0] - oP[0]) / ro, uy = (oL[1] - oP[1]) / ro;
  return Math.max(-1, Math.min(1, ((nos[0] - c[0]) * ux + (nos[1] - c[1]) * uy) / (ro * 0.55)));
}

/** Ostrość: wariancja laplasjanu jasności w prostokącie twarzy (przeskalowana do rozstawu oczu). */
function ostrosc(o: ObrazRGBA, p: ArrayLike<number>): number {
  const oL = sr(p, OKO_L), oP = sr(p, OKO_P); const ro = Math.hypot(oL[0] - oP[0], oL[1] - oP[1]);
  const c = pkt(p, P.nosGrzbiet); const r = ro * 0.9; const krok = Math.max(1, Math.round(ro / 60)); // ok. 60 px na rozstaw oczu
  const L = (x: number, y: number) => { const i = (Math.round(y) * o.szer + Math.round(x)) * 4; return 0.3 * o.dane[i] + 0.59 * o.dane[i + 1] + 0.11 * o.dane[i + 2]; };
  let s = 0, s2 = 0, n = 0;
  for (let y = Math.max(krok, c[1] - r); y < Math.min(o.wys - krok - 1, c[1] + r); y += krok) for (let x = Math.max(krok, c[0] - r); x < Math.min(o.szer - krok - 1, c[0] + r); x += krok) {
    const l = 4 * L(x, y) - L(x - krok, y) - L(x + krok, y) - L(x, y - krok) - L(x, y + krok); s += l; s2 += l * l; n++;
  }
  return n ? s2 / n - (s / n) ** 2 : 0;
}

/** Ocena zdjęcia z przodu (rodzaj „przod”) albo z boku („bok”). */
export function ocenZdjecie(o: ObrazRGBA | null, p: ArrayLike<number>, rodzaj: "przod" | "bok", mimika?: Record<string, number>, ileTwarzy = 1): Uwaga[] {
  const u: Uwaga[] = [];
  const oL = sr(p, OKO_L), oP = sr(p, OKO_P); const ro = Math.hypot(oL[0] - oP[0], oL[1] - oP[1]);
  const yaw = odchylenieZPunktow(p);
  if (ileTwarzy > 1) u.push({ poziom: "uwaga", tekst: "Na zdjęciu jest kilka twarzy — biorę największą." });
  if (rodzaj === "przod") {
    if (ro < 28) u.push({ poziom: "blad", tekst: "Twarz jest za mała. Zrób zdjęcie z bliska albo wykadruj samą twarz." });
    else if (ro < 55) u.push({ poziom: "uwaga", tekst: "Twarz jest dość mała — zdjęcie z bliższej odległości da dokładniejszy wynik." });
    if (Math.abs(yaw) > 0.6) u.push({ poziom: "blad", tekst: "Głowa jest mocno obrócona. Na pierwszym zdjęciu patrz prosto w obiektyw." });
    else if (Math.abs(yaw) > 0.3) u.push({ poziom: "uwaga", tekst: "Głowa jest lekko obrócona — najlepiej patrz prosto w obiektyw." });
    const czolo = pkt(p, P.czolo), broda = pkt(p, P.broda); const kat = Math.atan2(broda[0] - czolo[0], broda[1] - czolo[1]);
    if (Math.abs(kat) > 0.35) u.push({ poziom: "uwaga", tekst: "Głowa jest przechylona na bok — wyprostuj ją do zdjęcia." });
  } else {
    if (ro < 18) u.push({ poziom: "blad", tekst: "Twarz na zdjęciu z boku jest za mała." });
    if (Math.abs(yaw) < 0.25) u.push({ poziom: "blad", tekst: "Drugie zdjęcie ma być z boku — obróć głowę o mniej więcej pół obrotu (ok. 45°)." });
  }
  const m = mimika ?? {};
  if (((m.eyeBlinkLeft ?? 0) + (m.eyeBlinkRight ?? 0)) / 2 > 0.55) u.push({ poziom: "uwaga", tekst: "Oczy są przymknięte — kształt i kolor oczu mogą być mniej dokładne." });
  if ((m.jawOpen ?? 0) > 0.35) u.push({ poziom: "uwaga", tekst: "Usta są otwarte — najlepiej zamknięte usta i spokojna mina." });
  else if (((m.mouthSmileLeft ?? 0) + (m.mouthSmileRight ?? 0)) / 2 > 0.5) u.push({ poziom: "uwaga", tekst: "Szeroki uśmiech — skaner go odejmuje, ale spokojna mina daje dokładniejsze usta." });
  if (o) {
    const ost = ostrosc(o, p);
    if (ost < 25) u.push({ poziom: "uwaga", tekst: "Zdjęcie jest nieostre — kolory i szczegóły mogą być mniej dokładne." });
    // światło: prześwietlenie/niedoświetlenie twarzy
    const c = pkt(p, P.nosGrzbiet); let jasne = 0, ciemne = 0, n = 0; const r = ro;
    for (let y = Math.max(0, c[1] - r); y < Math.min(o.wys, c[1] + r); y += Math.max(1, r / 25)) for (let x = Math.max(0, c[0] - r); x < Math.min(o.szer, c[0] + r); x += Math.max(1, r / 25)) {
      const i = (Math.floor(y) * o.szer + Math.floor(x)) * 4; const l = 0.3 * o.dane[i] + 0.59 * o.dane[i + 1] + 0.11 * o.dane[i + 2]; n++;
      if (l > 247) jasne++; if (l < 22) ciemne++;
    }
    if (n && jasne / n > 0.12) u.push({ poziom: "uwaga", tekst: "Twarz jest prześwietlona — kolor skóry może wyjść za jasny." });
    if (n && ciemne / n > 0.25) u.push({ poziom: "uwaga", tekst: "Twarz jest za ciemna — zrób zdjęcie przy lepszym świetle." });
  }
  return u;
}
