// FUNDAMENT 4K — rozgrzewka profilu w przeglądarce (bez three.js): gdy na ekranie jest duże płótno 3D, mierzymy klatki
// (pierwsze ~5 s sceny = rozgrzewka, potem próbki co 20 s) i podajemy je do czystego krokRozgrzewki (profil.ts). Tylko „Auto”:
// obniżenie/podniesienie zapisuje korektę (dz_profil_korekta) — następne sceny startują z nowym profilem (bieżący mecz ma
// własną auto-jakość w locie). Wybór gracza jest nietykalny. Instalacja: ds/autoJakosc.ts (raz, przy starcie gry na webie).
import { krokRozgrzewki, nowaRozgrzewka, profilAktywny, zapiszKorekte, type StanRozgrzewki } from "./profil";

let zainstalowano = false;
export const diagRozgrzewki: { pomiary: number; zmiany: string[]; medianaMs?: number } = { pomiary: 0, zmiany: [] };

function duzePlotno(): boolean {
  return [...document.querySelectorAll("canvas")].some((c) => { const r = c.getBoundingClientRect(); return r.width * r.height > 200 * 150 && r.bottom > 0 && r.top < innerHeight; });
}

export function zainstalujRozgrzewkeProfilu() {
  if (zainstalowano || typeof window === "undefined" || typeof document === "undefined" || typeof requestAnimationFrame === "undefined") return;
  zainstalowano = true;
  (window as unknown as { __dzRozgrzewka?: unknown }).__dzRozgrzewka = diagRozgrzewki;
  let st: StanRozgrzewki | null = null, trwa = false, bylo = false;
  const pomiar = (ms: number) => {
    if (trwa || document.hidden || !duzePlotno()) { if (!duzePlotno()) bylo = false; return; }
    const a = profilAktywny(); if (a.reczny) return;
    if (!st || st.profil !== a.profil) st = nowaRozgrzewka(a.profil, a.wykryty, performance.now() - 60000);
    trwa = true; diagRozgrzewki.pomiary++;
    let o = performance.now(); const t0 = o, czasy: number[] = [];
    const f = (n: number) => {
      const d = n - o; o = n; czasy.push(d);
      const z = st ? krokRozgrzewki(st, d, n) : null;
      if (z) { diagRozgrzewki.zmiany.push(`${a.profil}→${z}`); zapiszKorekte(z); }
      if (n - t0 < ms && !document.hidden && !z) requestAnimationFrame(f);
      else { trwa = false; const s = [...czasy].sort((x, y) => x - y); diagRozgrzewki.medianaMs = +(s[Math.floor(s.length / 2)] ?? 0).toFixed(1); }
    };
    requestAnimationFrame(f);
  };
  // nowa scena 3D na ekranie = rozgrzewka 5 s; potem próbki 3 s co 20 s
  setInterval(() => { if (!bylo && duzePlotno()) { bylo = true; pomiar(5000); } }, 1500);
  setInterval(() => pomiar(3000), 20000);
}
