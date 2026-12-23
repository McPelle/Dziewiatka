// FUNDAMENT 4K — budżet pamięci tekstur (bez three.js, czysty — test w scripts/jakosc4k/tester.ts i parytecie 76).
// Każda tekstura z potoku 4K (tekstury3d.ts) rejestruje się tu z szacunkiem bajtów (RGBA 4 B/px + ⅓ na mipmapy; KTX2
// skompresowane 1 B/px ASTC/BC7, 0,5 B/px ETC1/BC1) i nazwą sceny; dispose() tekstury ją wyrejestrowuje (zdarzenie „dispose”).
// rozmiarTekstury() dostaje wolne bajty — nowa tekstura zmniejsza się, zanim przekroczy limit (iOS: niższy sufit, Safari zamyka
// kartę po przekroczeniu pamięci WebContent). zwolnijScene(nazwa) — lista wpisów do zwolnienia przy zmianie sceny.

import { budzetTeksturMB, cechyUrzadzenia, naZmianeProfilu, parametryAktywne } from "./profil";
export interface WpisBudzetu { b: number; nazwa: string; scena: string }

export class BudzetTekstur {
  private wpisy = new Map<number, WpisBudzetu>();
  private nast = 1;
  uzyteB = 0; szczytB = 0; odmowy = 0;
  constructor(public limitB: number) {}
  /** Rejestracja; zwraca id (do zwolnij). Przekroczenie limitu jest liczone (odmowy) — tekstura i tak powstaje (już zmniejszona). */
  zarejestruj(b: number, nazwa: string, scena = "?"): number {
    const id = this.nast++; this.wpisy.set(id, { b, nazwa, scena }); this.uzyteB += b;
    if (this.uzyteB > this.limitB) this.odmowy++;
    this.szczytB = Math.max(this.szczytB, this.uzyteB); return id;
  }
  zwolnij(id: number) { const w = this.wpisy.get(id); if (!w) return; this.wpisy.delete(id); this.uzyteB -= w.b; }
  /** Zmiana rozmiaru zarejestrowanej tekstury (np. płótno stroju przemalowane w innej rozdzielczości). */
  zmien(id: number, b: number) { const w = this.wpisy.get(id); if (!w) return; this.uzyteB += b - w.b; w.b = b; this.szczytB = Math.max(this.szczytB, this.uzyteB); }
  get wolneB() { return Math.max(0, this.limitB - this.uzyteB); }
  /** Id wpisów sceny (wołający zwalnia tekstury — dispose wyrejestrowuje). */
  wpisySceny(scena: string): number[] { return [...this.wpisy].filter(([, w]) => w.scena === scena).map(([id]) => id); }
  /** Usuwa z licznika wszystkie wpisy sceny (gdy tekstury zwolniono poza potokiem). Zwraca zwolnione bajty. */
  zwolnijScene(scena: string): number { let b = 0; for (const id of this.wpisySceny(scena)) { b += this.wpisy.get(id)!.b; this.zwolnij(id); } return b; }
  stan() {
    const sceny: Record<string, number> = {};
    for (const w of this.wpisy.values()) sceny[w.scena] = (sceny[w.scena] ?? 0) + w.b;
    const mb = (b: number) => +(b / 1048576).toFixed(1);
    return { uzyteMB: mb(this.uzyteB), limitMB: mb(this.limitB), szczytMB: mb(this.szczytB), wpisy: this.wpisy.size, odmowy: this.odmowy, sceny: Object.fromEntries(Object.entries(sceny).map(([k, v]) => [k, mb(v)])) };
  }
}

/** Bajty na piksel formatów KTX2 po transkodowaniu (Basis → ASTC/BC7/ETC2 RGBA: 1 B, ETC1/BC1/PVRTC RGB: 0,5 B). */
export const BAJTY_FORMATU: Record<string, number> = { rgba: 4, astc: 1, bc7: 1, etc2: 1, etc1: 0.5, bc1: 0.5, pvrtc: 0.5 };

// ——— budżet tej sesji (limit wg aktywnego profilu; zmiana profilu przelicza limit) ———
let _globalny: BudzetTekstur | null = null;
const limitB = () => budzetTeksturMB(parametryAktywne(), cechyUrzadzenia().ios) * 1048576;
export function budzetSesji(): BudzetTekstur {
  if (_globalny) return _globalny;
  _globalny = new BudzetTekstur(limitB());
  naZmianeProfilu(() => { if (_globalny) _globalny.limitB = limitB(); });
  return _globalny;
}
