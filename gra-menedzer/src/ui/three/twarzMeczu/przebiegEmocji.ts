// PRZEBIEG EMOCJI W CZASIE (E5, ujęcia W1/W2/W4) — czysta logika (bez three.js), jedno źródło dla symulacji i meczu na żywo.
// Zdarzenie meczu (Mecz3D → zawodnik3d.emocja: „gol”, „krzyk”, „frustracja”, „rozpacz”, „bol”) nie ustawia już jednej stałej
// miny, tylko uruchamia przebieg: narastanie → szczyt → wygaszenie, z mikroruchami (pulsy krzyku w rytmie oddechu, fale bólu,
// wydech po pudle, drżenie szczęki). Po ostatnim kluczu mina zostaje (aż do następnej emocji), więc przejście jest bez skoku.
// Składowe spoza portretu (ból, wydech, nozdrza, szyja) idą na morfy postaci 4K (e_mrug/e_mruz, e_wargaGora, e_rozciag,
// e_nosZmarszcz, e_ustaSciag, e_nozdrza, e_szyjaNap — scripts/postac4k/generuj.py) — bez nowych morfów i atrybutów.
// Wszystko deterministyczne z ziarna osoby i czasu od zdarzenia (bez Math.random).
import type { EmocjaZywa } from "./emocjeMeczu";

/** Klucz przebiegu: czas od zdarzenia [s] i mina w tej chwili (między kluczami — gładkie przejście). */
export interface KluczEmocji { t: number; e: EmocjaZywa }

/** Składowe liczbowe miny, które przebieg interpoluje (pozostałe pola — z ostatniego klucza). */
const POLA = ["radosc", "zlosc", "smutek", "zdziwienie", "zmeczenie", "krzyk", "skupienie", "bol", "rumieniec", "wzrokDol", "wpatrzenie", "wydech"] as const;
type Pole = (typeof POLA)[number];

/**
 * Przebiegi zdarzeń meczowych (czasy z filmów referencyjnych gracza — tylko poziom jakości: zbliżenie strzelca po golu trwa
 * ~2–4 s, rozczarowanie po pudle ~3 s, kontuzja ~2 s zbliżenia twarzy, potem plan średni).
 */
export const PRZEBIEGI: Record<string, KluczEmocji[]> = {
  /** strzelec po golu (W1/W2): ułamek sekundy niedowierzania (oczy szeroko, brwi w górę) → krzyk radości (szeroko otwarte usta,
   *  zęby, zmrużone oczy z kurzymi łapkami, napięta szyja, wzrok w górę na trybuny) → szeroki uśmiech z otwartymi ustami */
  gol: [
    { t: 0, e: { zdziwienie: 0.7, radosc: 0.25, krzyk: 0.15, bezPilki: true } },
    { t: 0.3, e: { zdziwienie: 0.45, radosc: 0.8, krzyk: 0.9, rumieniec: 0.4, wzrokDol: -0.2, bezPilki: true } },
    { t: 0.7, e: { radosc: 1, krzyk: 1, rumieniec: 0.6, wzrokDol: -0.3, bezPilki: true } },
    { t: 2.6, e: { radosc: 1, krzyk: 0.85, rumieniec: 0.7, wzrokDol: -0.2, bezPilki: true } },
    { t: 3.6, e: { radosc: 1, krzyk: 0.3, rumieniec: 0.6, bezPilki: true } },
    { t: 6, e: { radosc: 0.85, krzyk: 0.1, rumieniec: 0.45, bezPilki: true } },
  ],
  /** cieszynka z krzykiem do trybun (W2): od razu krzyk, dłuższy szczyt, wzrok w górę */
  krzyk: [
    { t: 0, e: { radosc: 0.5, krzyk: 0.6, zdziwienie: 0.3, bezPilki: true } },
    { t: 0.4, e: { zlosc: 0.25, krzyk: 1, radosc: 0.4, rumieniec: 0.7, wzrokDol: -0.35, bezPilki: true } },
    { t: 3.2, e: { zlosc: 0.15, krzyk: 0.9, radosc: 0.5, rumieniec: 0.75, wzrokDol: -0.25, bezPilki: true } },
    { t: 4.5, e: { radosc: 0.9, krzyk: 0.25, rumieniec: 0.6, bezPilki: true } },
  ],
  /** pudło (W1, film 12 — rozczarowany z rękami na biodrach): niedowierzanie z okrzykiem → grymas złości na siebie (zaciśnięte
   *  usta, zmarszczone brwi) → wydech przez usta (ściągnięte wargi, rozszerzone nozdrza) → rozczarowanie: opuszczone kąciki,
   *  brwi do środka w górę, wzrok w dół */
  frustracja: [
    { t: 0, e: { zdziwienie: 0.8, krzyk: 0.35, smutek: 0.2, bezPilki: true } },
    { t: 0.45, e: { zdziwienie: 0.4, zlosc: 0.7, smutek: 0.35, krzyk: 0.2, rumieniec: 0.3, bezPilki: true } },
    { t: 1.1, e: { zlosc: 0.55, smutek: 0.5, rumieniec: 0.35, wydech: 0.2, bezPilki: true } },
    { t: 1.6, e: { zlosc: 0.3, smutek: 0.6, wydech: 1, wzrokDol: 0.3, rumieniec: 0.3, bezPilki: true } },
    { t: 2.4, e: { zlosc: 0.25, smutek: 0.85, zdziwienie: 0.15, wydech: 0.1, wzrokDol: 0.65, rumieniec: 0.25, bezPilki: true } },
    { t: 5, e: { zlosc: 0.2, smutek: 0.7, zmeczenie: 0.2, wzrokDol: 0.4, bezPilki: true } },
  ],
  /** stracony gol: szok → rozpacz (wzrok w murawę), wydech */
  rozpacz: [
    { t: 0, e: { zdziwienie: 0.6, smutek: 0.4, bezPilki: true } },
    { t: 0.6, e: { smutek: 1, zmeczenie: 0.3, zdziwienie: 0.25, krzyk: 0.12, wzrokDol: 0.6, bezPilki: true } },
    { t: 1.5, e: { smutek: 1, zmeczenie: 0.35, wydech: 0.8, wzrokDol: 0.8, bezPilki: true } },
    { t: 2.4, e: { smutek: 1, zmeczenie: 0.35, zdziwienie: 0.2, krzyk: 0.12, wzrokDol: 0.8, bezPilki: true } },
  ],
  /** kontuzja: okrzyk bólu (otwarte usta, zaciśnięte oczy) → grymas z zaciśniętymi zębami w falach (pulsy niżej) */
  bol: [
    { t: 0, e: { bol: 0.6, krzyk: 0.5, zdziwienie: 0.3, bezPilki: true } },
    { t: 0.25, e: { bol: 1, krzyk: 0.65, zlosc: 0.3, smutek: 0.3, bezPilki: true } },
    { t: 1.3, e: { bol: 1, krzyk: 0.15, zlosc: 0.35, smutek: 0.45, bezPilki: true } },
    { t: 4, e: { bol: 0.8, krzyk: 0.1, zlosc: 0.25, smutek: 0.55, bezPilki: true } },
  ],
};

/** Stan przebiegu jednej osoby (czas od zdarzenia, faza mikroruchów z ziarna). */
export interface StanPrzebiegu { klucze: KluczEmocji[] | null; t: number; faza: number; wynik: EmocjaZywa }
export function nowyPrzebieg(ziarno: number): StanPrzebiegu { return { klucze: null, t: 0, faza: (ziarno * 7.31) % 1 * 6.2832, wynik: {} }; }

const ss = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * Mina w chwili `t` przebiegu (do `s.wynik` — bez alokacji). Mikroruchy: krzyk w pulsach oddechu (~0,8 Hz, z nabraniem
 * powietrza ~0,4 s), fale bólu (~0,35 Hz) z oddechem przez zęby, drżenie szczęki w krzyku. Zwraca `s.wynik`.
 */
export function minaPrzebiegu(s: StanPrzebiegu): EmocjaZywa {
  const k = s.klucze!, t = s.t, w = s.wynik as Record<string, number | boolean | undefined>;
  let i = 0; while (i < k.length - 1 && k[i + 1].t <= t) i++;
  const a = k[i], b = k[Math.min(i + 1, k.length - 1)], u = b === a ? 0 : ss((t - a.t) / Math.max(1e-3, b.t - a.t));
  for (const p of POLA as readonly Pole[]) { const va = a.e[p] ?? 0, vb = b.e[p] ?? 0; const v = va + (vb - va) * u; w[p] = v !== 0 ? v : undefined; }
  w.bezPilki = (u < 0.5 ? a.e : b.e).bezPilki;
  // mikroruchy (tylko w trakcie — po ostatnim kluczu mina spokojnieje, zostaje drobny puls)
  const f = s.faza, kr = (w.krzyk as number | undefined) ?? 0, bl = (w.bol as number | undefined) ?? 0;
  if (kr > 0.4) { // krzyk: nabieranie powietrza co ~1,2 s (usta przymykają się na ~0,25 s) i drżenie szczęki
    const c = ((t * 0.82 + f) % 1), wdech = c > 0.65 ? Math.sin(((c - 0.65) / 0.35) * Math.PI) : 0;
    w.krzyk = kr * (1 - 0.38 * wdech) + 0.025 * Math.sin(t * 31 + f) * kr;
  }
  if (bl > 0.3) { // ból w falach: skurcz co ~2,8 s, między skurczami lżej i oddech przez zęby
    const fala = 0.5 + 0.5 * Math.sin(t * 2.25 + f);
    w.bol = Math.min(1, bl * (0.78 + 0.22 * fala));
    w.wydech = Math.max((w.wydech as number | undefined) ?? 0, (1 - fala) * 0.25 * bl);
  }
  return s.wynik;
}

/** Wagi morfów 4K z składowych spoza portretu (ból, wydech, krzyk) — dodawane do wag mimiki przed rzutem na model.
 *  `w` — wagi portretu (zmieniane w miejscu). Wartości dobrane na zrzutach 1600×1600 (scratchpad/mimika). */
export function warstwaZywa(w: Record<string, number>, e: EmocjaZywa): void {
  const b = e.bol ?? 0, wy = e.wydech ?? 0, kr = e.krzyk ?? 0, r = e.radosc ?? 0, d = e.zdziwienie ?? 0;
  const g = (n: string) => w[n] ?? 0, add = (n: string, v: number, max = 1) => { w[n] = Math.min(max, g(n) + v); };
  if (b > 0) { // grymas bólu: zaciśnięte powieki i brwi (skośne: w dół i do środka w górę), zmarszczony nos, warga górna w górę
    //            i dolna w dół — zaciśnięte zęby widoczne (szczęka prawie zamknięta), kąciki cofnięte, uniesione policzki
    add("e_mruzL", 0.7 * b); add("e_mruzP", 0.7 * b); add("e_mrugL", 0.45 * b); add("e_mrugP", 0.45 * b);
    add("e_brwiDL", 0.55 * b); add("e_brwiDP", 0.55 * b); add("e_brwiWew", 0.45 * b);
    add("e_nosZmarszcz", 0.8 * b); add("e_wargaGora", 0.9 * b); add("e_warDolDol", 0.6 * b); add("e_rozciag", 0.5 * b); add("e_policzkiUn", 0.5 * b);
    w.e_usmL = g("e_usmL") * (1 - 0.5 * b) + 0.15 * b; w.e_usmP = g("e_usmP") * (1 - 0.5 * b) + 0.15 * b;
    w.e_szczeka = Math.min(g("e_szczeka"), 0.06 + 0.5 * kr); // zęby zaciśnięte; okrzyk bólu otwiera usta
    w.e_zacisk = g("e_zacisk") * (1 - b); add("e_szyjaNap", 0.6 * b);
  }
  if (wy > 0) { // wydech przez ściągnięte wargi (po pudle): usta w „o”, lekko rozchylone, rozszerzone nozdrza
    add("e_ustaSciag", 0.75 * wy); add("e_ustaDziob", 0.35 * wy); add("e_szczeka", 0.1 * wy); add("e_nozdrza", 0.6 * wy);
    w.e_zacisk = g("e_zacisk") * (1 - 0.8 * wy); w.e_rozciag = g("e_rozciag") * (1 - 0.7 * wy); w.e_smutek = g("e_smutek") * (1 - 0.4 * wy);
  }
  if (kr > 0) { add("e_nozdrza", 0.55 * kr); add("e_szyjaNap", 0.5 * kr); add("e_mruzL", 0.25 * kr * (0.5 + r)); add("e_mruzP", 0.25 * kr * (0.5 + r)); }
  if (d > 0.3 && kr < 0.5) add("e_szerOczy", 0.2 * d); // niedowierzanie: oczy szerzej
  const sm = Math.min(1, r) * (1 - Math.min(1, kr)) * (1 - b);
  if (sm > 0) { // uśmiech (radość bez krzyku): górne zęby odsłania warga górna, nie opuszczona żuchwa (bez języka w kadrze);
    //             kąciki w górę prawie symetrycznie (naturalna asymetria osoby ×0,25), policzki unoszą dolne powieki
    w.e_szczeka = Math.max(0, g("e_szczeka") - 0.2 * sm); add("e_wargaGora", Math.max(0, 0.7 * sm - g("e_wargaGora")));
    w.e_warDolDol = Math.min(g("e_warDolDol"), 0.15 + 0.85 * (1 - sm)); add("e_policzkiUn", Math.max(0, 0.85 * sm - g("e_policzkiUn")));
    const m = (g("e_usmL") + g("e_usmP")) / 2; w.e_usmL += (m - g("e_usmL")) * 0.75 * sm; w.e_usmP += (m - g("e_usmP")) * 0.75 * sm;
    add("e_mruzL", Math.max(0, 0.45 * sm - g("e_mruzL"))); add("e_mruzP", Math.max(0, 0.45 * sm - g("e_mruzP")));
  }
  if (kr > 0.3) { // krzyk: kąciki nie ciągną szeroko przy otwartej żuchwie (bez rozdartych kącików ust z boku zębów)
    const o = Math.min(1, kr * g("e_szczeka") * 1.4); w.e_usmL = g("e_usmL") * (1 - 0.45 * o); w.e_usmP = g("e_usmP") * (1 - 0.45 * o); w.e_rozciag = g("e_rozciag") * (1 - 0.5 * o);
  }
}
