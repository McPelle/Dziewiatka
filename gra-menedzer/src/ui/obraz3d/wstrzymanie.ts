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
export async function czekajNaObrazy3D(): Promise<void> { while (okna > 0) await new Promise<void>((ok) => { czekajacy.push(ok); }); }
