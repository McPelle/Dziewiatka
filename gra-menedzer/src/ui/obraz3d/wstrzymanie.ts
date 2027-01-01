// Okno 360° na pierwszym planie: obrazy 3D liczone w tle (miniatury, pozostałe komplety) czekają na jego zamknięcie.
// Bez three.js (importuje to też część startowa Stroj360). Powód (2.1.22, iPhone): druga postać w drugim kontekście WebGL to
// +200 MB pamięci GPU i ponowne wgrywanie wspólnych tekstur do okna — Safari zamykało kartę.
let okna = 0;
let czekajacy: (() => void)[] = [];
export const obrazyWstrzymane = () => okna > 0;
/** 2.3.0: kto trzyma kontekst obrazów, oddaje go od razu, gdy otwiera się okno (dotąd czekał do końca pracy albo 2,5 s — telefon miał wtedy na karcie obie postacie naraz). */
const przyWstrzymaniu = new Set<() => void>();
export function naWstrzymanie(f: () => void): void { przyWstrzymaniu.add(f); }
/** Wstrzymuje prace w tle; zwraca jednorazowe zwolnienie. */
export function wstrzymajObrazy3D(): () => void {
  okna++; let raz = false; for (const f of przyWstrzymaniu) { try { f(); } catch { /* */ } }
  return () => { if (raz) return; raz = true; okna--; if (!okna) { const c = czekajacy; czekajacy = []; for (const f of c) f(); } };
}
/** 2.1.23: żywa scena 3D (gablota, biuro, szatnia…) właśnie startuje — obrazy i portrety liczone w tle czekają na jej pierwsze klatki.
 *  Wcześniej kolejka obrazów poprzedniego ekranu zajmowała kartę graficzną i pierwsza klatka sceny blokowała ekran na 1–2 s.
 *  Renderer obrazów zostaje (inaczej niż przy oknie 360°). Zwolnienie jednorazowe; po `maks` ms zwalnia się samo. */
let starty = 0;
export const scenaStartuje = () => starty > 0;
const puscCzekajacych = () => { if (okna || starty) return; const c = czekajacy; czekajacy = []; for (const f of c) f(); };
export function startSceny3D(maks = 5000): () => void {
  starty++; let raz = false;
  const pusc = () => { if (raz) return; raz = true; clearTimeout(t); starty--; puscCzekajacych(); };
  const t = setTimeout(pusc, maks); return pusc;
}
/** Z18 (2.1.26): przewijanie (lista piłkarzy, tabela, kadra) — obrazy i portrety 3D liczone w tle czekają, aż przewijanie ustanie
 *  (CISZA_PRZEWIJANIA ms bez zdarzenia „scroll”). Dotąd każdy nowy wiersz listy zlecał portret 3D w trakcie ruchu palca: na słabym
 *  telefonie (profil android, CPU ×6) „Transfery → Z klubów” stawało na 2,1 s, średnio 31 klatek/s. Obraz po zatrzymaniu — ten sam. */
export const CISZA_PRZEWIJANIA = 220;
let przewija = false, zegarPrzewijania: ReturnType<typeof setTimeout> | null = null;
export const trwaPrzewijanie = () => przewija;
export function przewijanieListy(): void {
  if (!przewija) { przewija = true; starty++; }
  if (zegarPrzewijania) clearTimeout(zegarPrzewijania);
  zegarPrzewijania = setTimeout(() => { zegarPrzewijania = null; if (!przewija) return; przewija = false; starty--; puscCzekajacych(); }, CISZA_PRZEWIJANIA);
}
// jedno nasłuchiwanie na cały dokument (zdarzenie „scroll” nie bąbelkuje — faza przechwytywania łapie każdą przewijaną listę)
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  try { document.addEventListener("scroll", przewijanieListy, { capture: true, passive: true }); } catch { /* środowisko bez DOM */ }
}
/** 2.3.0: iPhone — dopóki mecz 3D trzyma kartę graficzną, obok niego nie powstaje druga pełna postać: portret jest lekki (awatar zrobi się po meczu),
 *  a renderery miniatur i portretów oddają pamięć zaraz po pracy. Zwraca jednorazowe zwolnienie. */
let mecze = 0; const poMeczu = new Set<() => void>();
export const meczTrzymaKarte = () => mecze > 0;
export function naKoniecMeczu(f: () => void): void { poMeczu.add(f); }
export function zajmijKarteMeczem(): () => void { mecze++; let raz = false; return () => { if (raz) return; raz = true; mecze--; if (!mecze) for (const f of poMeczu) { try { f(); } catch { /* */ } } }; }
export async function czekajNaObrazy3D(): Promise<void> { while (okna > 0 || starty > 0) await new Promise<void>((ok) => { czekajacy.push(ok); }); }
