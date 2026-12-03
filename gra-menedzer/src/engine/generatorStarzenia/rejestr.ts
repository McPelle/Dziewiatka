// Generator starzenia — rejestr wieku osób (DNA → wiek w bieżącym dniu gry). Portret/scena, która zna wiek osoby, zapisuje go tu,
// a sceny 3D bez stanu gry (konferencja, rozmowa, ceremonie) i modele ciała (pilkarzModel: postawa, chód) odczytują ten sam wiek.
const rejestr = new Map<number, number>();

export function zapamietajWiek(dna: number | undefined, wiek: number | undefined) {
  if (dna == null || wiek == null || !Number.isFinite(wiek)) return;
  const k = dna >>> 0; if (rejestr.get(k) === wiek) return;
  rejestr.delete(k); rejestr.set(k, wiek);
  if (rejestr.size > 6000) rejestr.delete(rejestr.keys().next().value as number);
}
export function wiekZRejestru(dna: number | undefined): number | undefined { return dna == null ? undefined : rejestr.get(dna >>> 0); }
