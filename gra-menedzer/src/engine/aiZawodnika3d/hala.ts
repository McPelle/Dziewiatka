// AI zawodnika 3D — futsal i piłka plażowa: ten sam mechanizm decyzji (decyzje.ts), inny kształt drużyny (5 na 5) i geometria z przepisów.
// • Przepisy Gry w Futsal FIFA 2025/26 (Przepis 1: bramka 3 × 2 m, pole karne ćwiartki r = 6 m, punkt karny 6 m; Przepis 11 — brak
//   spalonego: futsal nie ma przepisu o spalonym) i w Piłkę Plażową FIFA 2024/25 (Przepis 1: bramka 5,5 × 2,2 m, pole karne 9 m przez
//   całą szerokość; brak spalonego) — wymiary w aiSedziow3d/hala (BOISKO_HALI), jedno źródło.
// • Systemy: futsal 3-1, 4-0, 2-2 (1-2-1 = 3-1 w ustawieniu rombu); plaża 1-2-1, 2-2 — powszechnie opisywane ustawienia gry 5 na 5
//   (bramkarz + 4). POZYCJE poniżej (ułamki długości i szerokości, przesunięcie do piłki) to MODEL GRY — luka w README: brak publicznych
//   pomiarów pozycji w futsalu w tej postaci.
// • Lotny bramkarz (Przepis 3/12 futsalu dopuszcza grę bramkarza w polu): przy posiadaniu bramkarz staje w polu jako piąty zawodnik.
import { BOISKO_HALI } from "../aiSedziow3d/hala";
import type { FazaGry, IntencjaZespolu3D, StalyFragment, ZawodnikIntencja } from "../taktykaZespolu/mecz3d";
import { GEO_11, type GeoBramki } from "./model";
import type { MigawkaSwiata, V2 } from "./typy";

const GEO: Record<"futsal" | "plaza", GeoBramki> = {
  futsal: { bramka: 3, poleGl: BOISKO_HALI.futsal.poleKarne, poleSz: BOISKO_HALI.futsal.szerPolaKarnego, bramkoweGl: 0, bramkoweSz: 0, spalony: false },
  plaza: { bramka: 5.5, poleGl: BOISKO_HALI.plaza.poleKarne, poleSz: BOISKO_HALI.plaza.sz, bramkoweGl: 0, bramkoweSz: 0, spalony: false },
};
/** Geometria bramki i pola karnego dla migawki (11-os. bez zmian). */
export const geoMigawki = (m: Pick<MigawkaSwiata, "dyscyplina">): GeoBramki => (m.dyscyplina ? GEO[m.dyscyplina] : GEO_11);

/** Pozycje 4 zawodników z pola: [X/dl w ataku, X/dl w obronie, Y/sz]. MODEL GRY. */
export const SYSTEMY_HALI: Record<string, [number, number, number][]> = {
  "3-1": [[0.3, 0.16, 0.5], [0.5, 0.3, 0.15], [0.5, 0.3, 0.85], [0.78, 0.45, 0.5]],
  "1-2-1": [[0.3, 0.16, 0.5], [0.5, 0.3, 0.15], [0.5, 0.3, 0.85], [0.78, 0.45, 0.5]],
  // 4-0 bez pivota: czterech w jednej linii, rotacje i wolne miejsce za obroną (FIFA Futsal Coaching Manual, rozdz. 11.3.1,
  // „4-0 system: Creating space in behind”) — linia na wysokości ok. połowy, w obronie płasko przed polem karnym (MODEL miejsc)
  "4-0": [[0.5, 0.3, 0.12], [0.5, 0.3, 0.38], [0.5, 0.3, 0.62], [0.5, 0.3, 0.88]],
  // 1-3 (FIFA Futsal Coaching Manual 11.3.1, „1-3 system: Space and verticality”): jeden z tyłu, trzech wysoko — MODEL miejsc
  "1-3": [[0.3, 0.16, 0.5], [0.72, 0.42, 0.15], [0.72, 0.42, 0.5], [0.72, 0.42, 0.85]],
  "2-2": [[0.3, 0.18, 0.3], [0.3, 0.18, 0.7], [0.68, 0.42, 0.3], [0.68, 0.42, 0.7]],
  // plaża (sesja 6, taktykaFP): 2-1-1 — dwóch z tyłu, jeden w środku, napastnik; 1-1-2 — jeden z tyłu, środkowy, dwóch napastników (MODEL miejsc)
  "2-1-1": [[0.3, 0.16, 0.3], [0.3, 0.16, 0.7], [0.55, 0.32, 0.5], [0.8, 0.45, 0.5]],
  "1-1-2": [[0.3, 0.16, 0.5], [0.55, 0.3, 0.5], [0.8, 0.45, 0.3], [0.8, 0.45, 0.7]],
};
export const SYSTEM_DOMYSLNY = { futsal: "3-1", plaza: "1-2-1" } as const;
/** 5 na 4 (lotny bramkarz): [0] bramkarz na szczycie „U” (na połowie rywala — Przepis 12: bramkarz z piłką na własnej połowie
 *  najwyżej 4 s i bez ponownego dotknięcia po podaniu od kolegi), dwóch szeroko, dwóch wysoko przy słupkach. MODEL GRY. */
export const SYSTEM_5NA4: [number, number, number][] = [[0.6, 0.6, 0.5], [0.7, 0.7, 0.12], [0.7, 0.7, 0.88], [0.86, 0.86, 0.3], [0.86, 0.86, 0.7]];

/** Kiedy trener wycofuje bramkarza (gra 5 na 4) — futsal. Przegrywając 1–2 golami w ostatnich 5 min, 3+ golami w ostatnich 8 min
 *  (MODEL progów; dane: FIFA TSG, Futsal World Cup 2024 — 4,2% akcji 5 na 4 kończy się golem, 6,5% golem straconym, liczba akcji
 *  +38,1% względem 2021; Méndez-Domínguez i in. 2021, Apunts: 582 gole z 11 446 sytuacji z lotnym bramkarzem w lidze hiszpańskiej). */
export function uzyjLotnegoBramkarza(min: number, dlMeczu: number, roznica: number): boolean {
  const zostalo = dlMeczu - min;
  return roznica < 0 && ((roznica >= -2 && zostalo <= 5) || (roznica <= -3 && zostalo <= 8));
}

const kl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Kształt drużyny 5 na 5 w tej samej postaci co intencjaTaktyczna3D (decyzje.ts go czyta bez zmian). */
export function intencjaHali(dysc: "futsal" | "plaza", d: { klubId: string; formacja: string }, zaw: { id: string; p: V2; bramkarz: boolean }[], faza: FazaGry, pil: V2, B: { dl: number; sz: number }, lotny: boolean, sfg?: StalyFragment): IntencjaZespolu3D {
  const { dl, sz } = B; const sys = SYSTEMY_HALI[d.formacja] ?? SYSTEMY_HALI[SYSTEM_DOMYSLNY[dysc]];
  const atak = faza === "atak" || faza === "budowanie" || faza === "przejscieDoAtaku";
  // blok przesuwa się do piłki: 35% w poprzek, 25% wzdłuż (MODEL)
  const dy = (pil[1] - sz / 2) * 0.35, dx = (pil[0] - dl / 2) * 0.25;
  const br = zaw.find((z) => z.bramkarz); const pole = zaw.filter((z) => z !== br);
  // przydział: kolejność wg pozycji wzdłuż i w poprzek (deterministycznie) → najbliższy slot
  // gra 5 na 4 z lotnym bramkarzem (przy posiadaniu): czterech z pola w „U” wokół bloku rywala, bramkarz jako piąty na szczycie U
  const sysPole = lotny && atak ? SYSTEM_5NA4.slice(1) : sys;
  const sloty = sysPole.map(([xa, xo, y]) => [kl((atak ? xa : xo) * dl + dx, 2, dl - 2), kl(y * sz + dy, 1.5, sz - 1.5)] as V2);
  const wolne = new Set(sloty.map((_, i) => i)); const przyp = new Map<string, V2>();
  for (const z of [...pole].sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1] || (a.id < b.id ? -1 : 1))) {
    let bi = -1, bd = 1e9; for (const i of wolne) { const s0 = sloty[i]; const dd = Math.hypot(s0[0] - z.p[0], s0[1] - z.p[1]); if (dd < bd) { bd = dd; bi = i; } }
    if (bi >= 0) { wolne.delete(bi); przyp.set(z.id, sloty[bi]); }
  }
  const naj = !atak ? [...pole].sort((a, b) => Math.hypot(a.p[0] - pil[0], a.p[1] - pil[1]) - Math.hypot(b.p[0] - pil[0], b.p[1] - pil[1]))[0]?.id : undefined;
  const zawodnicy: ZawodnikIntencja[] = zaw.map((z) => {
    if (z === br) {
      const c: V2 = lotny ? [kl(SYSTEM_5NA4[0][0] * dl + dx, dl / 2 + 1, dl - 2), kl(sz / 2 + dy * 0.5, 2, sz - 2)] : [1, sz / 2]; // lotny: zawsze na połowie rywala
      return { id: z.id, slot: "BR", slotSiatki: "BR", instrukcje: [], cel: { x: c[0], y: c[1] }, zadanie: lotny ? "pozycja" : "bramka" } as ZawodnikIntencja;
    }
    const c = przyp.get(z.id) ?? z.p;
    return { id: z.id, slot: "SP", slotSiatki: "SP", instrukcje: [], cel: { x: c[0], y: c[1] }, zadanie: z.id === naj ? "pressing" : "pozycja" } as ZawodnikIntencja;
  });
  if (sfg) ustawSfgHali(dysc, sfg, zawodnicy, B);
  const linia = Math.min(...zawodnicy.filter((z) => z.slot !== "BR").map((z) => z.cel.x));
  return {
    klubId: d.klubId, formacja: d.formacja, faza,
    blok: { liniaObrony: linia, dlugosc: Math.max(...zawodnicy.map((z) => z.cel.x)) - linia, szerokosc: sz * 0.7, przesuniecieDoPilki: 0.35 },
    pressing: { intensywnosc: 0.6, zasieg: 6, wyzwalacze: [], naciskajacy: naj ? [naj] : [] },
    pulapkaOfsajdowa: false, tempo: 0.6, rozegranie: "krotkie", kanal: "mieszany", zawodnicy,
  } as IntencjaZespolu3D;
}

/** Stałe fragmenty 5 na 5 wg Przepisów FIFA (ramka drużyny: atakujemy w stronę x = dl, własna bramka x = 0):
 *  • odległość rywali od piłki ≥ 5 m przy rzucie wolnym, wprowadzeniu (kick-in) i rożnym (od łuku) — Futsal Laws 2025/26, Przepis 13
 *    (s. 94), 15, 17; Beach Soccer Laws 2024/25, Przepis 13 (s. 89), 15, 17;
 *  • futsal: mur dozwolony (atakujący ≥ 1 m od muru, Przepis 13 s. 94) — tu 2 zawodników przy wolnym < 15 m od własnej bramki (MODEL);
 *  • plaża: muru nie ma („The players may not form a wall”, Przepis 13 s. 89); wolny na połowie faulujących — wszyscy poza wykonawcą
 *    i bramkarzem za linią piłki (równoległą do linii bramkowej), wolny z własnej połowy — wolny obszar piłka–chorągiewki (tu: także
 *    za linią piłki, co spełnia oba warunki);
 *  • karny: pozostali na boisku, poza polem karnym, ≥ 5 m od punktu karnego, za punktem (futsal Przepis 14; plaża Przepis 14: ≥ 5 m,
 *    poza polem karnym).
 *  Rozmieszczenie w tych granicach (wachlarz, zawodnicy przy słupkach, opcja krótka przy rożnym) — MODEL. */
function ustawSfgHali(dysc: "futsal" | "plaza", sf: StalyFragment, zaw: ZawodnikIntencja[], B: { dl: number; sz: number }) {
  const { dl, sz } = B, M: V2 = [sf.miejsce.x, sf.miejsce.y], H = BOISKO_HALI[dysc], R5 = H.linia5 + 0.3;
  const pole = zaw.filter((z) => z.slot !== "BR").sort((a, b) => (a.id < b.id ? -1 : 1));
  const ustaw = (z: ZawodnikIntencja, c: V2, zad: ZawodnikIntencja["zadanie"] = "pozycja") => { z.cel = { x: kl(c[0], 0.5, dl - 0.5), y: kl(c[1], 0.5, sz - 0.5) }; z.zadanie = zad; };
  const wachlarz = (x: number, n: number, i: number): V2 => [x, sz / 2 + (i - (n - 1) / 2) * Math.min(4, (sz - 4) / Math.max(1, n))];
  if (sf.rodzaj === "karny") {
    // punkt karny przy bramce rywala (atak) albo przy naszej (obrona); pozostali za punktem, ≥ 5 m od niego i poza polem karnym
    const xp = sf.atakujemy ? dl - H.karny : H.karny, kierunek = sf.atakujemy ? -1 : 1;
    const x = sf.atakujemy ? Math.min(xp - R5, dl - H.poleKarne - 0.5) : Math.max(xp + R5, H.poleKarne + 0.5);
    pole.forEach((z, i) => ustaw(z, [x + kierunek * (i % 2) * 2, wachlarz(0, pole.length, i)[1]], "pozycja"));
    return;
  }
  if (sf.rodzaj === "dfksaf") {
    // DFKSAF (futsal, Przepis 13 s. 96): bez muru; pozostali (poza wykonawcą i bramkarzem broniących) na boisku, ≥ 5 m od piłki,
    // za piłką (dalej od bramki broniących niż linia piłki) i poza polem karnym; bramkarz broniących ≥ 5 m od piłki (decyzja bramkarza)
    const xb = sf.atakujemy ? M[0] : M[0], zaPilka = (x: number) => sf.atakujemy ? Math.min(x, xb - 0.5, dl - H.poleKarne - 0.5) : Math.max(x, xb + 0.5, H.poleKarne + 0.5);
    pole.forEach((z, i) => ustaw(z, [zaPilka(sf.atakujemy ? xb - R5 - (i % 2) * 2 : xb + R5 + (i % 2) * 2), wachlarz(0, pole.length, i)[1]], "pozycja"));
    return;
  }
  if (sf.rodzaj === "rzutOdBramki") {
    // wprowadzenie piłki przez bramkarza (futsal: goal clearance ręką, Przepis 16; plaża: Przepis 16) — przeciwnicy poza polem karnym
    if (!sf.atakujemy) for (const z of pole) if (z.cel.x > dl - H.poleKarne - 0.5 && Math.abs(z.cel.y - sz / 2) < H.szerPolaKarnego / 2 + 0.5) ustaw(z, [dl - H.poleKarne - 0.5, z.cel.y]);
    return;
  }
  if (sf.rodzaj === "rozny") {
    if (sf.atakujemy) { // dwóch przed bramką, jeden na skraju pola, jeden krótko przy rogu
      const plan: V2[] = [[dl - 3, sz / 2 - 2], [dl - 3, sz / 2 + 2], [dl - H.poleKarne - 2, sz / 2], [dl - 3, M[1] < sz / 2 ? 4 : sz - 4]];
      pole.forEach((z, i) => ustaw(z, plan[i % plan.length], i === 3 ? "pozycja" : "naGlowki"));
    } else { // strefa przy słupkach i przed bramką (≥ 5 m od łuku rożnego — pilnuje odsun5)
      const plan: V2[] = [[1, sz / 2 - 2.2], [1, sz / 2 + 2.2], [3.5, sz / 2], [H.poleKarne + 1, sz / 2]];
      pole.forEach((z, i) => ustaw(z, plan[i % plan.length], "pozycja"));
    }
  } else if (sf.rodzaj === "wolny") {
    const zaLinia = dysc === "plaza"; // plaża: wszyscy (poza wykonawcą i bramkarzem) za linią piłki
    if (!sf.atakujemy) {
      const blisko = M[0] < 15;
      pole.forEach((z, i) => {
        if (dysc === "futsal" && blisko && i < 2) { // mur 2 zawodników na linii piłka–środek bramki, 5 m od piłki
          const dx = 0 - M[0], dy = sz / 2 - M[1], n = Math.hypot(dx, dy) || 1, pp = (i - 0.5) * 0.7;
          ustaw(z, [M[0] + dx / n * R5 - dy / n * pp, M[1] + dy / n * R5 + dx / n * pp], "mur"); return; }
        ustaw(z, zaLinia ? [Math.max(z.cel.x, M[0] + 0.5), z.cel.y] : [z.cel.x, z.cel.y], "pozycja");
      });
    } else if (zaLinia) pole.forEach((z) => ustaw(z, [Math.min(z.cel.x, M[0] - 0.5), z.cel.y], "pozycja"));
  }
  // rywale wykonującego: ≥ 5 m od piłki (rożny — od łuku w rogu; tu od miejsca piłki w rogu)
  if (!sf.atakujemy) for (const z of pole) {
    const dx = z.cel.x - M[0], dy = z.cel.y - M[1], d = Math.hypot(dx, dy);
    if (d < R5) { const k = R5 / Math.max(0.1, d); ustaw(z, d < 0.1 ? [M[0] + (M[0] < dl / 2 ? R5 : -R5), M[1]] : [M[0] + dx * k, M[1] + dy * k], z.zadanie); }
  }
}

/** System hali wybrany przez asystenta AUTO (5×5). FIFA Futsal Coaching Manual (FIFA GFD, rozdz. 11.3.1 „Playing systems –
 *  formations”, s. 154–155): „Several different formations are used in futsal nowadays, depending on the players on the pitch,
 *  the opponents and the circumstances of the match”; 3-1 opiera się na pivocie („3-1 system: Role of the pivot”), 4-0 gra bez
 *  pivota, z rotacjami i miejscem za obroną. Reguła: jest wyraźny pivot (siła + wzrost zawodnika z pola o ≥ 8 pkt nad średnią
 *  pozostałych — MODEL progu) → 3-1, inaczej 4-0; bez profili — system domyślny dyscypliny. Lotny bramkarz osobno
 *  (uzyjLotnegoBramkarza). */
export function systemHaliAuto(dysc: "futsal" | "plaza", pole: { sila: number; wzrost: number }[]): string {
  if (pole.length < 4) return SYSTEM_DOMYSLNY[dysc];
  const w = pole.map((z) => z.sila + (z.wzrost - 170) / 2), max = Math.max(...w), i = w.indexOf(max), resz = w.filter((_, k) => k !== i);
  return max - resz.reduce((a, b) => a + b, 0) / resz.length >= 8 ? (dysc === "plaza" ? "1-2-1" : "3-1") : "4-0";
}
