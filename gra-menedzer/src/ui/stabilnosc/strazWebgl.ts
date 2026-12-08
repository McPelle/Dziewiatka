// Strażnik kontekstów WebGL (web: iPhone/Android/komputer).
// iOS Safari trzyma kontekst WebGL (z całą pamięcią GPU) aż do odśmiecenia płótna — scena, która zapomni o `forceContextLoss`,
// zostawia po sobie dziesiątki MB, a po kilku takich ekranach system ubija kartę i gra startuje od nowa („Ładowanie gry…”).
// Strażnik (instalowany raz w App.tsx, przed pierwszą sceną 3D):
//  • liczy żywe konteksty (kto je stworzył — diagnostyka w window.__dzWebgl),
//  • kontekst, którego płótno było na ekranie, a od ponad 20 s jest odpięte (dłużej niż pamięć podręczna renderera 360°: 15 s) od dokumentu, uznaje za porzucony i zwalnia
//    (WEBGL_lose_context) — sceny gry obsługują utratę kontekstu (zapas 2D / ponowna budowa),
//  • przy przekroczeniu limitu jednoczesnych kontekstów (iOS, lekka grafika i telefony ≤ 4 GB: 6, reszta 12) zwalnia najstarsze konteksty niewidoczne
//    (płótna poza dokumentem: wspólne renderery portretów/strojów odbudują się same przy następnym użyciu).
// Płótna renderowane poza ekranem od początku (portrety, stroje, zdjęcie drużyny) nie są ruszane, dopóki mieści się w limicie
// i aplikacja jest na ekranie; po zejściu w tło są oddawane (iOS ubija najpierw duże karty w tle).

type Wpis = { g: WeakRef<WebGLRenderingContext>; c: WeakRef<HTMLCanvasElement>; t: number; byl: boolean; odpiety: number; zrodlo: string };
const jestIOS = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && (navigator as unknown as { maxTouchPoints: number }).maxTouchPoints > 1));

const wpisy: Wpis[] = [];
const diag = { zywe: 0, utworzone: 0, zwolnionePorzucone: 0, zwolnionePonadLimit: 0, zwolnioneWTle: 0, limit: 12 };
let zainstalowano = false;

function zwolnij(w: Wpis): boolean {
  const g = w.g.deref(); if (!g || g.isContextLost()) return false;
  try { (g.getExtension("WEBGL_lose_context") as { loseContext?: () => void } | null)?.loseContext?.(); return true; } catch { return false; }
}

/** Limit jednoczesnych kontekstów: iOS, lekka grafika (średni/słaby Android — auto-jakość) i ≤ 4 GB pamięci → 6, reszta 12. */
function limitKontekstow(): number {
  try {
    if (jestIOS()) return 6;
    if (window.localStorage?.getItem("dz_lekka") === "1") return 6;
    const pam = (navigator as unknown as { deviceMemory?: number }).deviceMemory; if (pam != null && pam <= 4) return 6;
  } catch { /* */ }
  return 12;
}

function przeglad() {
  const t = Date.now(); let zywe: Wpis[] = []; diag.limit = limitKontekstow(); // auto-jakość może przełączyć lekką grafikę w trakcie gry
  for (let i = wpisy.length - 1; i >= 0; i--) {
    const w = wpisy[i]; const g = w.g.deref(); const c = w.c.deref();
    if (!g || !c || g.isContextLost()) { wpisy.splice(i, 1); continue; }
    if (c.isConnected) { w.byl = true; w.odpiety = 0; }
    else if (w.byl) {
      if (!w.odpiety) w.odpiety = t;
      else if (t - w.odpiety > 20000) { if (zwolnij(w)) diag.zwolnionePorzucone++; wpisy.splice(i, 1); continue; }
    }
    zywe.push(w);
  }
  if (zywe.length > diag.limit) {
    // najpierw najstarsze niewidoczne (poza dokumentem), nigdy te na ekranie
    const kandydaci = zywe.filter((w) => !w.c.deref()?.isConnected).sort((a, b) => a.t - b.t);
    for (const w of kandydaci) { if (zywe.length <= diag.limit) break; if (zwolnij(w)) { diag.zwolnionePonadLimit++; zywe = zywe.filter((x) => x !== w); } }
  }
  diag.zywe = zywe.length;
}

/** Instaluje strażnika (tylko web, raz). */
export function zainstalujStrazWebgl() {
  if (zainstalowano || typeof window === "undefined" || typeof HTMLCanvasElement === "undefined" || typeof WeakRef === "undefined") return;
  zainstalowano = true;
  diag.limit = limitKontekstow();
  const proto = HTMLCanvasElement.prototype as unknown as { getContext: (this: HTMLCanvasElement, typ: string, ...r: unknown[]) => unknown };
  const oryg = proto.getContext;
  const znane = new WeakSet<object>();
  proto.getContext = function (this: HTMLCanvasElement, typ: string, ...r: unknown[]) {
    const g = oryg.call(this, typ, ...r) as WebGLRenderingContext | null;
    try {
      if (g && /webgl/i.test(String(typ)) && !znane.has(g)) {
        znane.add(g); diag.utworzone++;
        wpisy.push({ g: new WeakRef(g), c: new WeakRef(this), t: Date.now(), byl: this.isConnected, odpiety: 0, zrodlo: (new Error().stack ?? "").split("\n").slice(2, 4).join(" | ").slice(0, 200) });
        if (wpisy.length > diag.limit) setTimeout(przeglad, 0);
      }
    } catch { /* strażnik nie może zepsuć tworzenia kontekstu */ }
    return g;
  };
  setInterval(przeglad, 3000);
  // aplikacja w tle: iOS ubija w pierwszej kolejności karty w tle, które dużo zajmują — oddajemy konteksty renderowane poza
  // ekranem (portrety, stroje, 360°, zdjęcie drużyny); odbudują się same przy następnym użyciu
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden") return;
    const t = Date.now(); // młodsze niż 15 s pomijamy (render w toku, np. zdjęcie drużyny — nie zapisać pustego obrazu)
    for (const w of [...wpisy]) if (t - w.t > 15000 && !w.c.deref()?.isConnected && zwolnij(w)) diag.zwolnioneWTle++;
    przeglad();
  });
  (window as unknown as { __dzWebgl?: unknown }).__dzWebgl = { diag, wpisy: () => wpisy.map((w) => ({ wiek: Date.now() - w.t, naEkranie: !!w.c.deref()?.isConnected, zrodlo: w.zrodlo })) };
}
