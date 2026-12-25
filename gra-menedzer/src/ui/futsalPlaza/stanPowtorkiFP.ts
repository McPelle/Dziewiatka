// 2.1.24 (sesja 3) — stan powtórki meczu hali i plaży wystawiany przez halę (zamiast odpytywania narzędzi sceny co 250 ms).
// Scena 3D (MeczGrany3D sesji 4) w każdej klatce wpisuje do swoich narzędzi pole `powtorka` (ujęcie albo null). Hala zamienia to pole
// na akcesor: zapis przechodzi bez zmian (scena i diagnostyka czytają tę samą wartość), a ZMIANA stanu (początek / koniec powtórki,
// zmiana ujęcia) od razu woła słuchaczy hali. Bez zmian w rdzeniu i scenie — tylko obiekt narzędzi podany przez onGotowe.
// Bez Reacta (kontrola w Node).

export type UjeciePowtorki = string | null;
export type SluchaczPowtorki = (trwa: boolean, ujecie: UjeciePowtorki) => void;

/** Stan powtórki hali: pole `trwa` / `ujecie` i zdarzenie zmiany (sluchaj). */
export class StanPowtorkiFP {
  trwa = false; ujecie: UjeciePowtorki = null;
  private sluchacze = new Set<SluchaczPowtorki>();
  private odlacz: (() => void) | null = null;
  /** Słuchacz zmiany stanu; zwraca odpięcie. */
  sluchaj(f: SluchaczPowtorki) { this.sluchacze.add(f); return () => { this.sluchacze.delete(f); }; }
  /** Zapis ze sceny (przez akcesor narzędzi) — słuchacze tylko przy zmianie. */
  ustaw(u: UjeciePowtorki) {
    const v = u ?? null; if (v === this.ujecie) return;
    this.ujecie = v; this.trwa = v !== null;
    for (const f of [...this.sluchacze]) { try { f(this.trwa, v); } catch { /* słuchacz nie zatrzymuje sceny */ } }
  }
  /** Podpięcie pod narzędzia sceny (obiekt z polem `powtorka`): pole staje się akcesorem; zwraca odpięcie (pole wraca jako zwykła wartość). */
  podepnij(narz: { powtorka?: UjeciePowtorki } | null | undefined) {
    this.odepnij(); if (!narz) return () => {};
    const o = narz as Record<string, unknown>, opis = Object.getOwnPropertyDescriptor(o, "powtorka");
    if (opis && !opis.configurable) return () => {}; // nie da się podpiąć — stan zostaje „bez powtórki”
    this.ustaw((opis?.get ? opis.get.call(o) : opis?.value) as UjeciePowtorki ?? null);
    Object.defineProperty(o, "powtorka", { configurable: true, enumerable: true, get: () => this.ujecie, set: (v: UjeciePowtorki) => this.ustaw(v) });
    this.odlacz = () => { Object.defineProperty(o, "powtorka", { configurable: true, enumerable: true, writable: true, value: this.ujecie }); };
    return () => this.odepnij();
  }
  odepnij() { if (this.odlacz) { const f = this.odlacz; this.odlacz = null; f(); } }
}
