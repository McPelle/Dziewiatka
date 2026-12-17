// Mały, czysto TypeScriptowy odczyt słownika Hunspell pl_PL (.dic + .aff, ISO-8859-2) — tylko do wyłapywania literówek.
// Obsługa: jednopoziomowe przyrostki (SFX) i przedrostki (PFX, np. „nie-”) z iloczynem krzyżowym. Bez złożeń.
// Słownik NIE jest w repo (≈5 MB, licencja LGPL/GPL/MPL): pobranie opisane w README.md (pakiet hunspell-pl).
import fs from "node:fs";

interface Regula { flaga: string; strip: string; add: string; warunek: RegExp; krzyz: boolean }
export interface Slownik { zna(w: string): boolean }

export function wczytajSlownik(sciezka: string): Slownik | null {
  const dic = `${sciezka}.dic`, aff = `${sciezka}.aff`;
  if (!fs.existsSync(dic) || !fs.existsSync(aff)) return null;
  const dek = new TextDecoder("iso-8859-2");
  const affT = dek.decode(fs.readFileSync(aff)).split("\n");
  const sfx: Regula[] = [], pfx: Regula[] = [];
  const krzyz = new Map<string, boolean>();
  for (const l of affT) {
    const c = l.trim().split(/\s+/);
    if ((c[0] === "SFX" || c[0] === "PFX") && c.length === 4 && /^[YN]$/.test(c[2])) { krzyz.set(c[0] + c[1], c[2] === "Y"); continue; }
    if ((c[0] === "SFX" || c[0] === "PFX") && c.length >= 5) {
      const strip = c[2] === "0" ? "" : c[2], add = (c[3] === "0" ? "" : c[3]).split("/")[0], war = c[4] ?? ".";
      const r: Regula = { flaga: c[1], strip, add, warunek: new RegExp(c[0] === "SFX" ? `${war === "." ? "" : war}$` : `^${war === "." ? "" : war}`), krzyz: krzyz.get(c[0] + c[1]) ?? false };
      (c[0] === "SFX" ? sfx : pfx).push(r);
    }
  }
  const slowa = new Map<string, string>();
  const dicT = dek.decode(fs.readFileSync(dic)).split("\n");
  for (let i = 1; i < dicT.length; i++) { const l = dicT[i]; if (!l) continue; const k = l.indexOf("/"); const w = k < 0 ? l.trim() : l.slice(0, k); const f = k < 0 ? "" : l.slice(k + 1).trim(); slowa.set(w, (slowa.get(w) ?? "") + f); }
  const sfxWg = new Map<string, Regula[]>(); // wg ostatniej litery dopisku — szybciej
  for (const r of sfx) { const k = r.add.slice(-1); (sfxWg.get(k) ?? sfxWg.set(k, []).get(k)!).push(r); }
  const bezSfx = (w: string, wymagajKrzyz: boolean, flagaP?: string): boolean => {
    const f = slowa.get(w); if (f !== undefined && !wymagajKrzyz) return true;
    if (f !== undefined && flagaP && f.includes(flagaP)) return true;
    for (const r of [...(sfxWg.get(w.slice(-1)) ?? []), ...(sfxWg.get("") ?? [])]) {
      if (!w.endsWith(r.add)) continue;
      const rdzen = w.slice(0, w.length - r.add.length) + r.strip;
      if (!r.warunek.test(rdzen)) continue;
      const fl = slowa.get(rdzen); if (fl === undefined || !fl.includes(r.flaga)) continue;
      if (!wymagajKrzyz) return true;
      if (r.krzyz && flagaP && fl.includes(flagaP)) return true;
    }
    return false;
  };
  const zna1 = (w: string): boolean => {
    if (bezSfx(w, false)) return true;
    for (const p of pfx) {
      if (!w.startsWith(p.add)) continue;
      const reszta = p.strip + w.slice(p.add.length);
      if (!p.warunek.test(reszta)) continue;
      if (bezSfx(reszta, true, p.flaga)) return true;
    }
    return false;
  };
  return {
    zna(w: string) {
      if (zna1(w)) return true;
      const m = w.toLowerCase(); if (m !== w && zna1(m)) return true;
      const d = m.charAt(0).toUpperCase() + m.slice(1); return d !== w && zna1(d);
    },
  };
}
