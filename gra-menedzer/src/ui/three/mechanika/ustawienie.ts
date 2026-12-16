// Zachowanie zawodników bez piłki (łatka 1.11.1): ustawienie w formacji, blok w obronie (linia obrony, kompaktowość,
// przesuw do strony piłki), pressing wg intensywności z taktyki (1–3 pressujących, kontrpressing po stracie), asekuracja
// za pressującym, krycie strefą albo indywidualne, pułapka ofsajdowa (linia wychodzi przy podaniu rywala do przodu),
// powrót po stracie (sprint do bloku), w ataku: szerokość, styl (kontra / posiadanie / długie / skrzydła), wybieganie na pozycję
// (tempo), wsparcie dla prowadzącego, wyjście do kontry po odbiorze.
// Współrzędne silnika meczu: x 0–100 (gospodarze atakują w stronę 100), y 0–100 w poprzek; d/l — układ drużyny (0 = własna
// bramka). Moduł czysty, bez three i bez losowania — ten sam stan daje to samo ustawienie (determinizm, tester w Node).
import type { ProfilTaktyki } from "./taktyka";

export type Sd = "dom" | "gosc";
export interface ZawodnikUkladu { id: string; sd: Sd; /** slot formacji: głębokość i bok (0–100, układ drużyny) */ d: number; l: number; br: boolean }
export type RolaBezPilki = "blok" | "atak" | "pressing" | "asekuracja" | "krycie" | "wybieg" | "powrot" | "wsparcie" | "pulapka";
export interface CelUstawienia { x: number; y: number; rola: RolaBezPilki; /** mnożnik prędkości (sprint w pressingu / powrocie) */ tempo: number }
export interface FazaGry {
  /** drużyna przy piłce */ atakuje: Sd;
  /** sekundy od zmiany posiadania (dla atakujących: po odbiorze, dla broniących: po stracie) */ odZmiany: number;
  /** rywal właśnie zagrywa do przodu (start podania) — sygnał do wyjścia linii (pułapka) */ podanieWPrzod: boolean;
  /** zegar gry [s] — rytm wybiegania napastników */ czas: number;
}

const MX = 1.05, MY = 0.68; // jednostka silnika → metry (105 × 68)
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Stan pamięci ustawiacza między klatkami: przydział krycia indywidualnego (liczony raz na zmianę posiadania). */
export interface Ustawiacz {
  klatka(uklad: readonly ZawodnikUkladu[], poz: (id: string) => { x: number; y: number } | undefined, pilka: { x: number; y: number },
    nosnik: string | undefined, prof: Record<Sd, ProfilTaktyki>, faza: FazaGry, wyj: Map<string, CelUstawienia>): { pressujacy: string[] };
}

export function nowyUstawiacz(): Ustawiacz {
  let kluczKrycia = "", krycie = new Map<string, string>();
  const tmp: { id: string; dd: number }[] = [];
  return {
    klatka(uklad, poz, pilka, nosnik, prof, faza, wyj) {
      const { atakuje } = faza; const broni: Sd = atakuje === "dom" ? "gosc" : "dom";
      const tD = (sd: Sd, x: number) => (sd === "dom" ? x : 100 - x); // x silnika → głębokość w układzie drużyny
      const doX = (sd: Sd, d: number) => (sd === "dom" ? d : 100 - d);
      // ——— przydział krycia indywidualnego: przy każdej zmianie posiadania (zachłannie, w kolejności slotów — deterministycznie)
      const klucz = atakuje + uklad.length;
      if (klucz !== kluczKrycia || faza.odZmiany < 0.05) {
        kluczKrycia = klucz; krycie = new Map(); const wolni = new Set(uklad.filter((u) => u.sd === atakuje && !u.br).map((u) => u.id));
        for (const u of uklad) { if (u.sd !== broni || u.br) continue;
          let best: string | undefined, bd = 1e9; const zx = doX(broni, u.d), zy = broni === "dom" ? u.l : 100 - u.l;
          for (const id of wolni) { const p = poz(id); if (!p) continue; const dd = ((p.x - zx) * MX) ** 2 + ((p.y - zy) * MY) ** 2; if (dd < bd) { bd = dd; best = id; } }
          if (best && bd < 30 * 30) { krycie.set(u.id, best); wolni.delete(best); } }
      }
      const pA = prof[atakuje], pB = prof[broni];
      // ——— BRONIĄCY: blok
      const bProg = tD(broni, pilka.x), bLat = broni === "dom" ? pilka.y : 100 - pilka.y;
      const linia0 = pB.linia / MX, dl = pB.dlugosc / MX, presL = pB.pressing / MX;
      let linia = Math.min(linia0 + Math.max(0, bProg - 60) * 0.15 * (0.5 + pB.intens), Math.max(5.5, bProg - 5)); // linia za piłką; przy piłce daleko — wyżej
      const pulapka = pB.pulapka && faza.podanieWPrzod && bProg > linia + 8;
      if (pulapka) linia += 3.5;
      const srodek = 50 + (bLat - 50) * 0.45, szer = (pB.szerokosc / 68) * 100;
      // pressing: ilu doskakuje (intensywność z taktyki), kontrpressing tuż po stracie
      // piłka przed pierwszą linią (rozegranie rywala): doskakują tylko drużyny pressingu; między liniami: 1–2; w strefie obrony: doskok
      let n = bProg > presL - 5 ? (pB.intens >= 0.55 ? 1 + Math.round((pB.intens - 0.4) * 4) : pB.intens >= 0.35 ? 1 : 0)
        : bProg >= linia + 4 ? (pB.intens > 0.3 ? 2 : 1) : 1 + (pB.intens > 0.5 ? 1 : 0);
      if (faza.odZmiany < 3 && pB.intens > 0.35) n = Math.max(n, 2);
      tmp.length = 0;
      for (const u of uklad) if (u.sd === broni && !u.br) { const p = poz(u.id); if (p) tmp.push({ id: u.id, dd: ((p.x - pilka.x) * MX) ** 2 + ((p.y - pilka.y) * MY) ** 2 }); }
      tmp.sort((a, b) => a.dd - b.dd || (a.id < b.id ? -1 : 1));
      const press = tmp.slice(0, n).map((t) => t.id);
      const bramkaB = { x: doX(broni, 0), y: 50 };
      const kx = bramkaB.x - pilka.x, ky = bramkaB.y - pilka.y, kl = Math.hypot(kx * MX, ky * MY) || 1; // kierunek piłka → własna bramka (m)
      const ux = (kx * MX) / kl, uy = (ky * MY) / kl;
      const tempoPress = 1 + pB.intens * 0.25;
      let asek: string | undefined;
      if (press.length) { // asekuracja: najbliższy pressującemu obrońca z niższej linii
        const p0 = poz(press[0]); let bd = 1e9;
        if (p0) for (const u of uklad) if (u.sd === broni && !u.br && !press.includes(u.id) && u.d < 40) { const p = poz(u.id); if (!p) continue; const dd = ((p.x - p0.x) * MX) ** 2 + ((p.y - p0.y) * MY) ** 2; if (dd < bd) { bd = dd; asek = u.id; } }
      }
      for (const u of uklad) {
        if (u.br) continue;
        if (u.sd === broni) {
          const t = clamp((u.d - 20) / 54, -0.2, 1.2);
          let d = linia + t * dl, l = srodek + (u.l - 50) * (szer / 100), rola: RolaBezPilki = pulapka && u.d < 30 ? "pulapka" : "blok", tempo = pulapka && u.d < 30 ? 1.2 : 1;
          let x = doX(broni, d), y = broni === "dom" ? l : 100 - l;
          const ip = press.indexOf(u.id);
          if (ip === 0) { x = pilka.x + (ux * 1.6) / MX; y = pilka.y + (uy * 1.6) / MY; rola = "pressing"; tempo = tempoPress; }
          else if (ip === 1) { const bok = pilka.y > 50 ? -1 : 1; x = pilka.x + (ux * 2.5) / MX; y = pilka.y + (bok * 6) / MY; rola = "pressing"; tempo = tempoPress; } // odcina podanie do środka
          else if (ip >= 2) { // trzeci: na najbliższego rywala bez piłki (pressing na całym boisku)
            let bd = 1e9, cel: { x: number; y: number } | undefined;
            for (const v of uklad) if (v.sd === atakuje && !v.br && v.id !== nosnik) { const p = poz(v.id); if (!p) continue; const dd = ((p.x - pilka.x) * MX) ** 2 + ((p.y - pilka.y) * MY) ** 2; if (dd < bd) { bd = dd; cel = p; } }
            if (cel) { x = cel.x + (ux * 1.4) / MX; y = cel.y + (uy * 1.4) / MY; } rola = "pressing"; tempo = tempoPress;
          } else if (u.id === asek) { x = pilka.x + (ux * 8.6) / MX; y = pilka.y + (uy * 8.6) / MY; rola = "asekuracja"; } // ~7 m za pressującym
          else {
            // krycie: indywidualne — za „swoim” rywalem od strony bramki; strefa — przesunięcie ku rywalowi w strefie
            const r = pB.krycie === "indywidualne" ? krycie.get(u.id) : undefined, pr = r ? poz(r) : undefined;
            if (pr && tD(broni, pr.x) < linia + dl + 12) { const w = Math.hypot((pr.x - x) * MX, (pr.y - y) * MY) < 25 ? 0.75 : 0.3; x += (pr.x + (ux * 1.5) / MX - x) * w; y += (pr.y + (uy * 1.5) / MY - y) * w; rola = "krycie"; }
            else if (pB.krycie === "strefa") { let bd = 81, cel: { x: number; y: number } | undefined;
              for (const v of uklad) if (v.sd === atakuje && !v.br) { const p = poz(v.id); if (!p) continue; const dd = ((p.x - x) * MX) ** 2 + ((p.y - y) * MY) ** 2; if (dd < bd) { bd = dd; cel = p; } }
              if (cel) { x += (cel.x + (ux * 1.5) / MX - x) * 0.35; y += (cel.y + (uy * 1.5) / MY - y) * 0.35; rola = "krycie"; } }
            // powrót po stracie: sprint do bloku, gdy daleko od miejsca
            const p = poz(u.id);
            if (p && faza.odZmiany < 6 && tD(broni, p.x) > tD(broni, x) + 12) { rola = "powrot"; tempo = 1.25; }
            // obrońca zawsze od strony bramki względem piłki, gdy ta jest w polu karnym (nie wybiega za plecy)
            if (u.d < 30 && bProg < 20) x = broni === "dom" ? Math.min(x, pilka.x - 0.5) : Math.max(x, pilka.x + 0.5);
          }
          wyj.set(u.id, { x: clamp(x, 1, 99), y: clamp(y, 2, 98), rola, tempo });
        } else {
          // ——— ATAKUJĄCY: kształt z piłką
          const aProg = tD(atakuje, pilka.x), aLat = atakuje === "dom" ? pilka.y : 100 - pilka.y;
          let d = u.d * 0.62 + 16 + (aProg - 50) * 0.42, rola: RolaBezPilki = "atak", tempo = 1;
          const napastnik = u.d >= 60, obronca = u.d < 35, skrzydlo = Math.abs(u.l - 50) > 30;
          if (pA.styl === "kontra") { if (napastnik) d += 5; if (obronca) d -= 5; }
          else if (pA.styl === "posiadanie") { d += (aProg - d) * 0.12; if (obronca) d += 3; }
          else if (pA.styl === "dlugie") { if (napastnik) d += 6; else if (!obronca) d -= 2; }
          else if (pA.styl === "skrzydla" && skrzydlo) d += 4;
          // wybieganie na pozycję: napastnicy w rytmie (tempo gry) ruszają za linię obrony
          if (napastnik && aProg > 45 && Math.sin(faza.czas * (0.5 + pA.tempo * 0.6) + u.l * 0.07) > 0.45) { d += 3 + pA.tempo * 6; rola = "wybieg"; tempo = 1.1 + pA.tempo * 0.2; }
          // po odbiorze: kontra — sprint do przodu
          if (faza.odZmiany < 4 && (pA.przejscie === "kontra" || pA.styl === "kontra") && !obronca) { d += napastnik ? 10 : 5; rola = "wybieg"; tempo = 1.25; }
          const l = 50 + (u.l - 50) * (pA.szerAtak / 56) + (aLat - 50) * 0.33;
          let x = doX(atakuje, clamp(d, 2, 97)), y = atakuje === "dom" ? clamp(l, 3, 97) : 100 - clamp(l, 3, 97);
          wyj.set(u.id, { x, y, rola, tempo });
        }
      }
      // wsparcie: najbliższy prowadzącemu kolega oferuje podanie (pod kątem, ~8 m za piłką)
      if (nosnik) { const pn = poz(nosnik); let bd = 1e9, wsp: string | undefined;
        if (pn) for (const u of uklad) if (u.sd === atakuje && !u.br && u.id !== nosnik) { const p = poz(u.id); if (!p) continue; const dd = ((p.x - pn.x) * MX) ** 2 + ((p.y - pn.y) * MY) ** 2; if (dd < bd) { bd = dd; wsp = u.id; } }
        if (wsp && pn) { const kier = atakuje === "dom" ? -1 : 1, bok = pn.y > 50 ? -1 : 1; wyj.set(wsp, { x: clamp(pn.x + (kier * 7) / MX, 1, 99), y: clamp(pn.y + (bok * 8) / MY, 3, 97), rola: "wsparcie", tempo: 1.05 }); } }
      return { pressujacy: press };
    },
  };
}
