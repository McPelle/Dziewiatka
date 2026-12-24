// Okno 360° na pierwszym planie: obrazy 3D liczone w tle (miniatury, pozostałe komplety) czekają na jego zamknięcie.
// Bez three.js (importuje to też część startowa Stroj360). Powód (2.1.22, iPhone): druga postać w drugim kontekście WebGL to
// +200 MB pamięci GPU i ponowne wgrywanie wspólnych tekstur do okna — Safari zamykało kartę.
let okna = 0;
let czekajacy: (() => void)[] = [];
export const obrazyWstrzymane = () => okna > 0;
/** Wstrzymuje prace w tle; zwraca jednorazowe zwolnienie. */
export function wstrzymajObrazy3D(): () => void {
  okna++; let raz = false;
  return () => { if (raz) return; raz = true; okna--; if (!okna) { const c = czekajacy; czekajacy = []; for (const f of c) f(); } };
}
/** 2.1.23: żywa scena 3D (gablota, biuro, szatnia…) właśnie startuje — obrazy i portrety liczone w tle czekają na jej pierwsze klatki.
 *  Wcześniej kolejka obrazów poprzedniego ekranu zajmowała kartę graficzną i pierwsza klatka sceny blokowała ekran na 1–2 s.
 *  Renderer obrazów zostaje (inaczej niż przy oknie 360°). Zwolnienie jednorazowe; po `maks` ms zwalnia się samo. */
let starty = 0;
export const scenaStartuje = () => starty > 0;
export function startSceny3D(maks = 5000): () => void {
  starty++; let raz = false;
  const pusc = () => { if (raz) return; raz = true; clearTimeout(t); starty--; if (!starty) { const c = czekajacy; czekajacy = []; for (const f of c) f(); } };
  const t = setTimeout(pusc, maks); return pusc;
}
export async function czekajNaObrazy3D(): Promise<void> { while (okna > 0 || starty > 0) await new Promise<void>((ok) => { czekajacy.push(ok); }); }
