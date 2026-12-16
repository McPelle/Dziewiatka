// Automatyczne obniżanie jakości scen rozmów i konferencji 3D (łatka 1.15) — wspólne dla Konferencja3D, Rozmowa3D
// i wywiadu 3D kariery zawodnika. Słabszy telefon (Android/iOS) nie „klatkuje”: scena mierzy czas klatek i schodzi
// o poziom (rozdzielczość → limit 30 kl./s → bez cieni → mniej postaci w tle), a gdy jest zapas — wraca w górę
// (z blokadą, żeby nie skakać). Logika czysta (bez three.js) — testowana w scripts/latka115/tester.ts.
export interface PoziomJakosci { /** maks. gęstość pikseli */ piksele: number; /** limit klatek */ fps: number; cienie: boolean; /** udział postaci tła (sala) */ tlo: number }
export const POZIOMY_JAKOSCI: readonly PoziomJakosci[] = [
  { piksele: 2, fps: 60, cienie: true, tlo: 1 },
  { piksele: 1.5, fps: 60, cienie: true, tlo: 1 },
  { piksele: 1.25, fps: 30, cienie: true, tlo: 0.8 },
  { piksele: 1, fps: 30, cienie: false, tlo: 0.6 },
  { piksele: 1, fps: 30, cienie: false, tlo: 0.4 }, // nie niżej niż 1 piksel na punkt — poniżej postacie robią się rozmyte
];
export interface StanAutoJakosci { poziom: number; probki: number[]; ostZmiana: number; min: number }
const OKNO = 40;          // klatek w oknie pomiaru
const BLOKADA_MS = 3000;  // po zmianie — czekamy, aż scena się ustabilizuje
const POWROT_MS = 12000;  // w górę dopiero po dłuższym zapasie

/** Poziom startowy: komputer 0, telefon 1, lekka grafika (iOS domyślnie, ustawienie gracza) 3. */
export function nowaAutoJakosc(o: { telefon: boolean; lekka: boolean }, teraz = 0): StanAutoJakosci {
  const p = o.lekka ? 3 : o.telefon ? 1 : 0;
  return { poziom: p, probki: [], ostZmiana: teraz, min: p };
}
export const poziomJakosci = (st: StanAutoJakosci): PoziomJakosci => POZIOMY_JAKOSCI[st.poziom];

/** Czy narysować klatkę teraz (limit klatek poziomu). */
export function czasNaKlatke(st: StanAutoJakosci, odOstatniej: number): boolean {
  return odOstatniej >= 1000 / poziomJakosci(st).fps - 4;
}

/** Pomiar jednej narysowanej klatki (ms od poprzedniej). Zwraca nowy poziom, gdy się zmienił, inaczej null. */
export function krokAutoJakosci(st: StanAutoJakosci, msKlatki: number, teraz: number): number | null {
  const g = globalThis as { __dzJakosc?: { poziom: number; klatki: number } }; // diagnostyka (pomiar wydajności: scripts/latka115/pomiarJakosci.mjs)
  g.__dzJakosc = { poziom: st.poziom, klatki: (g.__dzJakosc?.klatki ?? 0) + 1 };
  if (!(msKlatki > 0) || msKlatki > 1000) return null; // karta w tle / pauza — nie liczymy
  st.probki.push(msKlatki); if (st.probki.length > OKNO) st.probki.shift();
  if (st.probki.length < OKNO || teraz - st.ostZmiana < BLOKADA_MS) return null;
  const sr = [...st.probki].sort((a, b) => a - b)[Math.floor(OKNO * 0.5)]; // mediana — pojedyncze przycięcia nie zmieniają poziomu
  const cel = 1000 / poziomJakosci(st).fps;
  let nowy = st.poziom;
  if (sr > cel * 1.3 && st.poziom < POZIOMY_JAKOSCI.length - 1) nowy = st.poziom + 1;
  else if (sr < cel * 0.7 && st.poziom > st.min && teraz - st.ostZmiana >= POWROT_MS) nowy = st.poziom - 1;
  if (nowy === st.poziom) return null;
  st.poziom = nowy; st.probki = []; st.ostZmiana = teraz;
  return nowy;
}

/** Zastosowanie poziomu w scenie (renderer three.js i postacie tła) — bez importu three.js. */
//  Cienie: zamrożenie mapy cieni (autoUpdate = false) zamiast wyłączenia — bez ponownej kompilacji shaderów (przycięcie
//  na telefonie), cień zostaje z ostatniej klatki; postacie przy stole ruszają się niewiele.
export function zastosujJakosc(p: PoziomJakosci, r: { setPixelRatio: (n: number) => void; shadowMap: { autoUpdate: boolean; needsUpdate: boolean } }, dpr: number, tlo: { visible: boolean }[] = []) {
  r.setPixelRatio(Math.min(dpr || 1, p.piksele));
  r.shadowMap.autoUpdate = p.cienie; r.shadowMap.needsUpdate = true;
  const ile = Math.ceil(tlo.length * p.tlo);
  tlo.forEach((o, i) => { o.visible = i < ile; });
}
