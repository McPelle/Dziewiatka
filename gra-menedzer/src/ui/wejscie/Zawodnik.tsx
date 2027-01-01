// EW1 (2.4.0): zawodnik na tle menu — kapitan klubu gracza w prawdziwym stroju (wejscie/zawodnikMenu.ts), bez kariery „9” w stroju gry. Ostatnie zdjęcie czeka w telefonie i pokazuje się
// od razu przy starcie; nowe (inny klub, kapitan, strój) robi się dopiero w wolnej chwili, gdy menu już widać, i wchodzi płynnie na miejsce poprzedniego.
import { createElement, useEffect, useRef, useState } from "react";
import type { StanGry } from "../../engine/types";
import { parametryAktywne } from "../jakosc4k/profil";
import { grafika3D } from "../leniwe/grafika";
import { uriZasobu } from "../uriZasobu";
import type { Widok360 } from "../stroj360/scena360";
import { OBRAZY, Obrazek, ruchWejscia } from "./wspolne";
import type { UkladMenu } from "./uklad";

const ZAPIS = "dz_wejscie_zawodnik";
/** Ostatnie zdjęcie: czyj klub i klucz w pamięci obrazów (obraz3d/obrazPostaci). */
const zapis = (): { klub: string; k: string } | null => { try { const w = JSON.parse(window.localStorage.getItem(ZAPIS) ?? "null") as { klub?: string; k?: string } | null; return w?.klub && w.k ? { klub: w.klub, k: w.k } : null; } catch { return null; } };
/** Piksele zdjęcia: słaby telefon mniej (to nieruchomy obraz), monitor 4K więcej. */
export const wielkoscZdjecia = (wysPt: number): [number, number] => { const p = parametryAktywne().profil; return p === "slaby" ? [720, 1000] : p === "ultra" && wysPt * (window.devicePixelRatio || 1) > 1900 ? [1620, 2250] : [1080, 1500]; };

/** Praca w wolnej chwili: rusza dopiero, gdy gracz przez `ms` niczego nie dotknął, a karta jest na wierzchu — nigdy nie trafia w dotknięcie „Kontynuuj”. Zwraca odwołanie. */
function poCiszy(ms: number, praca: () => void, moze: () => boolean = () => true): () => void {
  let t: ReturnType<typeof setTimeout>; const zd = ["pointerdown", "keydown", "wheel", "touchmove"] as const, pusc = () => { clearTimeout(t); for (const z of zd) window.removeEventListener(z, odNowa); }, odNowa = () => { clearTimeout(t); t = setTimeout(() => { if (document.hidden || !moze()) { odNowa(); return; } pusc(); praca(); }, ms); };
  for (const z of zd) window.addEventListener(z, odNowa, { passive: true }); odNowa(); return pusc;
}
/** Adres zdjęcia zawodnika klubu albo null (jeszcze go nie ma). `klub` — nazwa klubu z zapisu; `wolno` — menu już widać, można liczyć. */
export function useZawodnikKlubu(stan: StanGry | null, klub: string | null, wysPt: number, wolno: boolean): string | null {
  const [u, setU] = useState<string | null>(null), klucz = useRef<string | null>(null), duze = wielkoscZdjecia(wysPt)[1];
  useEffect(() => { // od razu: zdjęcie z poprzedniego razu
    const z = zapis(); if (!klub || z?.klub !== klub) { klucz.current = null; setU(null); return; }
    let zyje = true; import("../obraz3d/obrazPostaci").then((m) => m.obrazPostaciPoKluczu(z.k)).then((x) => { if (zyje && x && !klucz.current) { klucz.current = z.k; setU(x); } }, () => undefined); return () => { zyje = false; };
  }, [klub]);
  useEffect(() => {
    if (!stan || !klub || !wolno || !grafika3D()) return; let zyje = true;
    const odwolaj = poCiszy(1400, async () => { try {
      const [m, z] = await Promise.all([import("../obraz3d/obrazPostaci"), import("./zawodnikMenu")]); if (!zyje) return;
      const [w, h] = wielkoscZdjecia(wysPt), o = z.opcjeZawodnikaMenu(stan, w, h); if (!o || (klucz.current && klucz.current === m.kluczPostaci(o))) return;
      const x = await m.obrazPostaciSprawdzony(o, { pilne: true, czeka: () => zyje }); if (!x) return; const k = m.kluczPostaci(o);
      try { window.localStorage.setItem(ZAPIS, JSON.stringify({ klub, k })); } catch { /* bez zapisu: policzy się przy następnym starcie */ } if (zyje) { klucz.current = k; setU(x); }
    } catch { /* bez internetu przy pierwszym razie albo bez WebGL: zostaje „9” */ } });
    return () => { zyje = false; odwolaj(); };
  }, [stan, klub, wolno, duze]);
  return u;
}

/** Kapitan na żywo (oddech, mruganie, wzrok): nie na „Słabym”, nie przy „ogranicz ruch” ani oszczędzaniu baterii — tam zostaje nieruchome zdjęcie. */
const naZywo = (): boolean => { try { return ruchWejscia() && grafika3D() && window.localStorage.getItem("dz_bateria") !== "1"; } catch { return false; } };
/** Żywa postać w miejscu zdjęcia: ten sam silnik co okno strojów 360° (jeden kontekst graficzny, oddawany po zamknięciu menu). Zwraca true, gdy już ją widać. */
function useZywy(host: { current: HTMLDivElement | null }, stan: StanGry | null, jestZdjecie: boolean, wolno: boolean, wstrzymany: boolean): boolean {
  const [widac, setWidac] = useState(false), widok = useRef<Widok360 | null>(null), stoi = useRef(wstrzymany); stoi.current = wstrzymany;
  useEffect(() => {
    if (!stan || !jestZdjecie || !wolno || !naZywo()) return; let zyje = true;
    const odwolaj = poCiszy(3500, async () => { try {
      const [m, z] = await Promise.all([import("../stroj360/scena360"), import("./zawodnikMenu")]), o = z.opcjeZawodnikaMenu(stan, 1080, 1500); if (!zyje || !host.current || !o || !m.webgl360()) return;
      const w = (widok.current = new m.Widok360(host.current, { pelny: false, ujecie: "menu" })); w.onGotowy = (ok) => { if (!zyje) return; if (ok) setTimeout(() => { if (zyje) setWidac(true); }, 420); else setWidac(false); if (ok && stoi.current) w.wstrzymaj(true); };
      await w.ustawKomplet({ stroj: o.stroj, tryb: "postac", pogoda: "lato", zawodnik: o.zawodnik, poziom: o.poziom });
    } catch { /* bez WebGL albo bez internetu przy pierwszym razie: zostaje zdjęcie */ } }, () => !stoi.current);
    return () => { zyje = false; odwolaj(); widok.current?.zniszcz(); widok.current = null; setWidac(false); };
  }, [stan, jestZdjecie, wolno]);
  useEffect(() => { widok.current?.wstrzymaj(wstrzymany); }, [wstrzymany]);
  return widac;
}

/** Sylwetka od ud w górę, przyklejona do dołu kadru; poprzednie zdjęcie zostaje pod spodem, aż nowe się narysuje. `wstrzymany` — nad menu leży okno. */
export function ZawodnikMenu({ adres, uklad: z, ruch, stan, wolno, wstrzymany }: { adres: string | null; uklad: UkladMenu["zawodnik"]; ruch: boolean; stan: StanGry | null; wolno: boolean; wstrzymany: boolean }) {
  const host = useRef<HTMLDivElement | null>(null), zywy = useZywy(host, stan, !!adres, wolno, wstrzymany);
  const biezacy = adres ?? uriZasobu(OBRAZY.dziewiatka), [stary, setStary] = useState<string | undefined>(undefined), ostatni = useRef(biezacy);
  useEffect(() => { if (ostatni.current === biezacy) return; setStary(ostatni.current); ostatni.current = biezacy; }, [biezacy]);
  const styl = { objectFit: "contain" as const, objectPosition: "50% 100%" };
  return createElement("div", { "data-dzw": "zawodnik", style: { position: "absolute", left: z.srodek - z.szer / 2, bottom: z.dol, width: z.szer, height: z.wys, pointerEvents: "none" } },
    createElement("div", { className: ruch ? "dzw-ruch" : undefined, style: { position: "absolute", inset: 0, transformOrigin: "50% 100%", visibility: zywy ? "hidden" : "visible", ...(ruch && !zywy ? { animation: "dzw-oddech 4.6s ease-in-out infinite", willChange: "transform" } : {}) } },
      stary && stary !== biezacy ? <Obrazek key={stary} src={stary} styl={styl} /> : null,
      <Obrazek key={biezacy} src={biezacy} styl={styl} naGotowe={() => setTimeout(() => setStary(undefined), 380)} />),
    createElement("div", { ref: host, "data-dzw": "zywy", style: { position: "absolute", inset: 0 } }));
}
