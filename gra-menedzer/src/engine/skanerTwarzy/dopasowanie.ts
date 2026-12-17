// Skaner twarzy — silnik dopasowania: punkty twarzy ze zdjęcia (1–2 widoki: przód + opcjonalnie profil/pół-profil) → wagi
// morfów NASZEJ głowy 3D. Model: punkt_i = s·R·(baza_i + Σ w_k·D_ik) + t (dla każdego widoku osobna poza i mimika), korekta
// perspektywy selfie (zdjęcie z bliska powiększa nos), Levenberg–Marquardt z ograniczeniami zakresów morfów i rozkładem
// a priori (twarz „przeciętna”, gdy zdjęcie czegoś nie pokazuje), odporne wagi (Huber) na pojedyncze złe punkty.
// Mimika (uśmiech, otwarte usta, mrużenie) szacowana jako zakłócenie — nie trafia do wyglądu.
// Czysty TS (bez DOM) — ta sama funkcja dla kreatorów gry i dla przyszłej bazy prawdziwych osób; przenośny pod React Native.
import { JEDN3, katyZObrotu, mnoz3, obrotZWektora, podobienstwo, przekatnaOdwrotnosci, rozwiazSPD, type Mac3 } from "./algebra";
import { modelPunktow, type ModelPunktow } from "./model";
import { jestKonturem, wagaPunktu } from "./punkty";

export interface WidokTwarzy {
  /** 478×3: x, y w pikselach zdjęcia (y w dół), z w pikselach (układ detektora: mniejsze = bliżej aparatu) */
  punkty: ArrayLike<number>;
  szer: number; wys: number;
  /** poziomy kąt widzenia aparatu [rad] (korekta perspektywy). Brak — typowy przedni aparat telefonu (~63°). */
  pole?: number;
  /** współczynniki mimiki z detektora (0..1, nazwy jak w detektorze: mouthSmileLeft, jawOpen, eyeBlinkLeft…) */
  mimika?: Record<string, number>;
}

export interface OpcjeDopasowania {
  /** morfy tożsamości do dopasowania */ morfy: string[];
  /** wagi pozostałych morfów (wiek, pochodzenie, tusza, płeć) — wchodzą do kształtu, ale nie są dopasowywane */ stale?: Record<string, number>;
  /** przyrosty dodawane w grze PO suwakach (generator starzenia) — wynik to wartość suwaka (suma − przyrost) */ przesuniecia?: Record<string, number>;
  /** zakresy wartości suwaków */ zakresy?: Record<string, [number, number]>;
  /** rozrzut a priori (domyślnie 0,4) */ sigma?: Record<string, number>;
  /** wartość suwaka a priori (domyślnie 0; np. średnia populacji twarzy gry) */ srednia?: Record<string, number>;
  /** szum położenia punktów [m] (siła rozkładu a priori); domyślnie 0,0012 */ szum?: number;
  iteracje?: number;
  model?: ModelPunktow;
  /** zwróć reszty punktów w układzie głowy (kalibracja modelu w testerze) */ reszty?: boolean;
}

export interface PozaWidoku { yaw: number; pitch: number; roll: number; /** piksele na metr */ skala: number; R: Mac3; t: [number, number, number] }
export interface WynikDopasowania {
  /** wartości suwaków morfów (m_<morf> bez przedrostka) */ morfy: Record<string, number>;
  /** pewność 0..1 (ile zdjęcie powiedziało o parametrze; 0 = zostaje przeciętna) */ pewnosc: Record<string, number>;
  /** mimika oszacowana na każdym widoku */ mimika: Record<string, number>[];
  pozy: PozaWidoku[];
  /** średni błąd położenia punktów po dopasowaniu [mm na twarzy], zdjęcie z przodu */ rmsMm: number;
  /** wskaźnik dopasowania 0..100 */ zgodnosc: number;
  /** błąd każdego punktu [mm] (widok 0), do podglądu */ bledy: Float64Array;
  /** (opcja `reszty`) dla każdego widoku: zdjęcie − model w układzie głowy [m], n×3 (tylko składowe widoczne na zdjęciu) */ reszty?: Float64Array[];
}

/** Mimika szacowana jako zakłócenie: morf → [klucze detektora (średnia)]. */
export const MIMIKA: [string, string[], number][] = [
  ["e_usmL", ["mouthSmileLeft", "mouthSmileRight"], 1], ["e_usmP", ["mouthSmileRight", "mouthSmileLeft"], 1],
  ["e_szczeka", ["jawOpen"], 0.8], ["e_mrugL", ["eyeBlinkLeft", "eyeBlinkRight"], 0.9], ["e_mrugP", ["eyeBlinkRight", "eyeBlinkLeft"], 0.9],
  ["e_szerOczy", ["eyeWideLeft", "eyeWideRight"], 1], ["e_brwiWew", ["browInnerUp"], 1], ["e_brwiDL", ["browDownLeft", "browDownRight"], 1], ["e_brwiDP", ["browDownRight", "browDownLeft"], 1],
  ["e_rozciag", ["mouthStretchLeft", "mouthStretchRight"], 1], ["e_dziobek", ["mouthPucker"], 1], ["e_mruzL", ["eyeSquintLeft", "eyeSquintRight"], 1], ["e_mruzP", ["eyeSquintRight", "eyeSquintLeft"], 1],
];

const kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export function dopasujKsztalt(widoki: WidokTwarzy[], o: OpcjeDopasowania): WynikDopasowania {
  const M = o.model ?? modelPunktow();
  const n = M.n, N3 = n * 3;
  const ks = o.morfy.filter((m) => M.indeks.has(m)); const K = ks.length;
  const ex = MIMIKA.filter(([m]) => M.indeks.has(m)); const E = ex.length;
  const V = widoki.length; const PV = 7 + E; const P = K + V * PV;
  const szum = o.szum ?? 0.0012;
  // kształt stały: baza + morfy stałe + przyrosty dopasowywanych
  const B0 = new Float64Array(M.baza);
  const dodaj = (m: string, w: number) => { const j = M.indeks.get(m); if (j == null || !w) return; for (let i = 0; i < N3; i++) B0[i] += M.D[j * N3 + i] * w; };
  for (const [m, w] of Object.entries(o.stale ?? {})) if (!ks.includes(m)) dodaj(m, w);
  for (const [m, w] of Object.entries(o.przesuniecia ?? {})) if (ks.includes(m)) dodaj(m, w);
  const Dk = ks.map((m) => M.D.subarray(M.indeks.get(m)! * N3, (M.indeks.get(m)! + 1) * N3));
  const De = ex.map(([m]) => M.D.subarray(M.indeks.get(m)! * N3, (M.indeks.get(m)! + 1) * N3));
  const zakres = ks.map((m) => { const z = o.zakresy?.[m] ?? [-1, 1.2]; const p = o.przesuniecia?.[m] ?? 0; return [z[0] + p, z[1] + p] as [number, number]; }); // zakres sumy
  const sig = ks.map((m) => o.sigma?.[m] ?? 0.4);
  const prior = ks.map((m) => (o.srednia?.[m] ?? 0) + (o.przesuniecia?.[m] ?? 0)); // a priori: suwak przeciętny
  // obserwacje w układzie „kamery”: x w prawo, y w górę, z do aparatu (piksele)
  const obs0 = widoki.map((w) => { const p = new Float64Array(N3); for (let i = 0; i < n; i++) { const id = M.ids[i]; p[i * 3] = w.punkty[id * 3]; p[i * 3 + 1] = -w.punkty[id * 3 + 1]; p[i * 3 + 2] = -w.punkty[id * 3 + 2]; } return p; });
  const wBaz = new Float64Array(n); for (let i = 0; i < n; i++) wBaz[i] = wagaPunktu(M.ids[i]) * M.wagi[i];
  // stan
  const ws = new Float64Array(K); for (let k = 0; k < K; k++) ws[k] = kl(prior[k], zakres[k][0], zakres[k][1]);
  const we = widoki.map((w) => Float64Array.from(ex.map(([, klucze, sk]) => kl(sk * klucze.reduce((a, c) => a + (w.mimika?.[c] ?? 0), 0) / klucze.length, 0, 1))));
  const we0 = we.map((x) => Float64Array.from(x)); // mimika a priori = odczyt detektora
  const pozy = widoki.map((_, v) => { const p = podobienstwo(B0, obs0[v], wBaz, n); return { s: p.s, R: p.R, t: p.t }; });
  const huber = widoki.map(() => new Float64Array(n).fill(1));
  const X = new Float64Array(N3);
  const ksztalt = (v: number) => { X.set(B0); for (let k = 0; k < K; k++) { const w = ws[k]; if (w) { const d = Dk[k]; for (let i = 0; i < N3; i++) X[i] += d[i] * w; } } for (let e = 0; e < E; e++) { const w = we[v][e]; if (w) { const d = De[e]; for (let i = 0; i < N3; i++) X[i] += d[i] * w; } } return X; };
  // korekta perspektywy: obserwacja przeliczona do rzutu „ze stałą głębią” (odległość z bieżącej skali)
  const obs = widoki.map((w, v) => {
    const f = (w.szer / 2) / Math.tan((w.pole ?? 1.1) / 2), cx = w.szer / 2, cy = -w.wys / 2;
    return () => {
      const { s, R } = pozy[v]; const Xs = ksztalt(v); const d = f / s; // odległość twarzy [m]
      const o2 = new Float64Array(obs0[v]);
      for (let i = 0; i < n; i++) {
        const zc = R[6] * Xs[i * 3] + R[7] * Xs[i * 3 + 1] + R[8] * Xs[i * 3 + 2]; // głębia punktu względem środka głowy [m], + do aparatu
        const k = (d - zc) / d;
        o2[i * 3] = cx + (obs0[v][i * 3] - cx) * k; o2[i * 3 + 1] = cy + (obs0[v][i * 3 + 1] - cy) * k;
      }
      return o2;
    };
  });
  const WZ = 0.2; // głębia z detektora (szacowana przez sieć, nie zmierzona) — słabo
  const koszt = (ob: Float64Array[]) => {
    let c = 0;
    for (let v = 0; v < V; v++) {
      const { s, R, t } = pozy[v]; const Xs = ksztalt(v);
      for (let i = 0; i < n; i++) {
        const w = wBaz[i] * huber[v][i] / (s * s);
        for (let j = 0; j < 3; j++) { const p = s * (R[j * 3] * Xs[i * 3] + R[j * 3 + 1] * Xs[i * 3 + 1] + R[j * 3 + 2] * Xs[i * 3 + 2]) + t[j]; const r = ob[v][i * 3 + j] - p; c += w * (j === 2 ? WZ : 1) * r * r; }
      }
      for (let e = 0; e < E; e++) c += szum * szum * ((we[v][e] - we0[v][e]) / 0.35) ** 2;
    }
    for (let k = 0; k < K; k++) c += szum * szum * ((ws[k] - prior[k]) / sig[k]) ** 2;
    return c;
  };
  let mu = 1e-3; const iter = o.iteracje ?? 30;
  let ob = obs.map((f) => f());
  let c0 = koszt(ob);
  const H = new Float64Array(P * P), g = new Float64Array(P), J = new Float64Array(3 * P);
  for (let it = 0; it < iter; it++) {
    H.fill(0); g.fill(0);
    for (let v = 0; v < V; v++) {
      const { s, R, t } = pozy[v]; const Xs = ksztalt(v); const o0 = K + v * PV;
      for (let i = 0; i < n; i++) {
        const x = Xs[i * 3], y = Xs[i * 3 + 1], z = Xs[i * 3 + 2];
        const RX = [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z];
        J.fill(0);
        for (let j = 0; j < 3; j++) {
          const row = j * P;
          for (let k = 0; k < K; k++) { const d = Dk[k]; J[row + k] = s * (R[j * 3] * d[i * 3] + R[j * 3 + 1] * d[i * 3 + 1] + R[j * 3 + 2] * d[i * 3 + 2]); }
          // obrót: s·R·(e_a × X)
          const ex_ = [0, -z, y], ey = [z, 0, -x], ez = [-y, x, 0];
          J[row + o0] = s * (R[j * 3] * ex_[0] + R[j * 3 + 1] * ex_[1] + R[j * 3 + 2] * ex_[2]);
          J[row + o0 + 1] = s * (R[j * 3] * ey[0] + R[j * 3 + 1] * ey[1] + R[j * 3 + 2] * ey[2]);
          J[row + o0 + 2] = s * (R[j * 3] * ez[0] + R[j * 3 + 1] * ez[1] + R[j * 3 + 2] * ez[2]);
          J[row + o0 + 3] = s * RX[j];
          J[row + o0 + 4 + j] = 1;
          for (let e = 0; e < E; e++) { const d = De[e]; J[row + o0 + 7 + e] = s * (R[j * 3] * d[i * 3] + R[j * 3 + 1] * d[i * 3 + 1] + R[j * 3 + 2] * d[i * 3 + 2]); }
        }
        const wi = wBaz[i] * huber[v][i] / (s * s);
        for (let j = 0; j < 3; j++) {
          const r = ob[v][i * 3 + j] - (s * RX[j] + t[j]); const w = wi * (j === 2 ? WZ : 1); const row = j * P;
          for (let a = 0; a < P; a++) { const Ja = J[row + a]; if (!Ja) continue; g[a] += w * Ja * r; const wa = w * Ja; for (let b = a; b < P; b++) { const Jb = J[row + b]; if (Jb) H[a * P + b] += wa * Jb; } }
        }
      }
      for (let e = 0; e < E; e++) { const a = o0 + 7 + e, lam = (szum / 0.35) ** 2; H[a * P + a] += lam; g[a] -= lam * (we[v][e] - we0[v][e]); }
    }
    for (let k = 0; k < K; k++) { const lam = (szum / sig[k]) ** 2; H[k * P + k] += lam; g[k] -= lam * (ws[k] - prior[k]); }
    for (let a = 0; a < P; a++) for (let b = 0; b < a; b++) H[a * P + b] = H[b * P + a];
    // krok LM z ograniczeniami (rzut na zakresy); przy wzroście kosztu — większe tłumienie
    let ok = false;
    for (let proba = 0; proba < 8 && !ok; proba++) {
      const Hd = new Float64Array(H); for (let a = 0; a < P; a++) Hd[a * P + a] += mu * (H[a * P + a] + 1e-12);
      const dx = rozwiazSPD(Hd, g, P); if (!dx) { mu *= 10; continue; }
      const stWs = Float64Array.from(ws), stWe = we.map((x) => Float64Array.from(x)), stP = pozy.map((p) => ({ s: p.s, R: p.R.slice() as Mac3, t: p.t.slice() as [number, number, number] }));
      for (let k = 0; k < K; k++) ws[k] = kl(ws[k] + dx[k], zakres[k][0], zakres[k][1]);
      for (let v = 0; v < V; v++) {
        const o0 = K + v * PV, p = pozy[v];
        p.R = mnoz3(p.R, obrotZWektora(dx[o0], dx[o0 + 1], dx[o0 + 2]));
        p.s *= Math.exp(kl(dx[o0 + 3], -0.5, 0.5)); p.t = [p.t[0] + dx[o0 + 4], p.t[1] + dx[o0 + 5], p.t[2] + dx[o0 + 6]];
        for (let e = 0; e < E; e++) we[v][e] = kl(we[v][e] + dx[o0 + 7 + e], 0, 1);
      }
      const ob2 = obs.map((f) => f()); const c1 = koszt(ob2);
      if (c1 <= c0) { ok = true; c0 = c1; ob = ob2; mu = Math.max(1e-7, mu * 0.3); }
      else { ws.set(stWs); we.forEach((x, v) => x.set(stWe[v])); stP.forEach((p, v) => { pozy[v] = p; }); mu *= 8; }
    }
    if (!ok) break;
    // odporność: po kilku krokach punkty z dużym błędem (zasłonięte, źle wykryte) ważą mniej
    if (it >= 3) for (let v = 0; v < V; v++) {
      const { s, R, t } = pozy[v]; const Xs = ksztalt(v); const e2: number[] = [];
      const r = new Float64Array(n);
      for (let i = 0; i < n; i++) { let q = 0; for (let j = 0; j < 2; j++) { const p = s * (R[j * 3] * Xs[i * 3] + R[j * 3 + 1] * Xs[i * 3 + 1] + R[j * 3 + 2] * Xs[i * 3 + 2]) + t[j]; q += (ob[v][i * 3 + j] - p) ** 2; } r[i] = Math.sqrt(q) / s; e2.push(r[i]); }
      e2.sort((a, b) => a - b); const c = Math.max(0.0008, 2.5 * e2[Math.floor(n / 2)]);
      for (let i = 0; i < n; i++) huber[v][i] = r[i] <= c ? 1 : c / r[i];
      c0 = koszt(ob);
    }
  }
  // wynik
  const morfy: Record<string, number> = {}; const pewnosc: Record<string, number> = {};
  const varPost = przekatnaOdwrotnosci((() => { const Hs = new Float64Array(K * K); for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) Hs[a * K + b] = H[a * P + b]; return Hs; })(), K);
  ks.forEach((m, k) => {
    morfy[m] = Math.round((ws[k] - (o.przesuniecia?.[m] ?? 0)) * 1000) / 1000;
    const vp = (szum / sig[k]) ** 2; pewnosc[m] = kl(1 - varPost[k] * vp, 0, 1);
  });
  const mimika = we.map((x) => Object.fromEntries(ex.map(([m], e) => [m, Math.round(x[e] * 1000) / 1000])));
  // błąd punktów (widok 0, tylko x,y — to, co naprawdę widać na zdjęciu)
  const bledy = new Float64Array(n); let suma = 0, wsum = 0;
  for (let v = 0; v < V; v++) {
    const { s, R, t } = pozy[v]; const Xs = ksztalt(v);
    for (let i = 0; i < n; i++) {
      let q = 0; for (let j = 0; j < 2; j++) { const p = s * (R[j * 3] * Xs[i * 3] + R[j * 3 + 1] * Xs[i * 3 + 1] + R[j * 3 + 2] * Xs[i * 3 + 2]) + t[j]; q += (ob[v][i * 3 + j] - p) ** 2; }
      const e = Math.sqrt(q) / s * 1000; if (v > 0) continue; // wskaźnik: zdjęcie z przodu (profil ma z natury większy błąd)
      bledy[i] = e; const w = jestKonturem(M.ids[i]) ? 0.5 : wBaz[i]; suma += w * e * e; wsum += w;
    }
  }
  const rmsMm = Math.sqrt(suma / Math.max(1e-9, wsum));
  const reszty = o.reszty ? pozy.map(({ s, R, t }, v) => { const Xs = ksztalt(v); const out = new Float64Array(N3);
    for (let i = 0; i < n; i++) { const r = [0, 1].map((j) => (ob[v][i * 3 + j] - (s * (R[j * 3] * Xs[i * 3] + R[j * 3 + 1] * Xs[i * 3 + 1] + R[j * 3 + 2] * Xs[i * 3 + 2]) + t[j])) / s);
      for (let j = 0; j < 3; j++) out[i * 3 + j] = R[j] * r[0] + R[3 + j] * r[1]; } // Rᵀ·(rx, ry, 0)
    return out; }) : undefined;
  const pz = pozy.map((p) => { const k = katyZObrotu(p.R); return { ...k, skala: p.s, R: p.R, t: p.t }; });
  return { morfy, pewnosc, mimika, pozy: pz, rmsMm, zgodnosc: zgodnoscZBledu(rmsMm), bledy, reszty };
}

/** Wskaźnik dopasowania 0..100 z błędu punktów [mm] (tester scripts/latka1171: render naszej głowy ≈ 1,1 mm → ~96%;
 *  zła perspektywa albo inna twarz na drugim zdjęciu ≈ 3–4 mm → poniżej 50%). */
export function zgodnoscZBledu(rmsMm: number): number { return Math.round(100 * Math.exp(-((Math.max(0, rmsMm - 0.6) / 3) ** 2))); }

export { JEDN3 };
