// Głos komentatora meczu 3D (łatka 1.8): najlepszy polski głos urządzenia (wyborGlosu), tempo i wysokość z emocji, KOLEJKA
// BEZ NAKŁADANIA SIĘ — jedno zdanie naraz; ważne (gol, karny, czerwona) przerywa drobiazg, nieaktualne zdania wypadają
// z kolejki (po golu nikt nie chce słyszeć o podaniu sprzed 4 s). Trybuny przyciszają się pod głos (dźwięk przestrzenny).
// Pobrane „Głosy gry” (neuronowe, src/ui/glosy) mają pierwszeństwo przed głosem systemowym.
import { mowienieKomentatora } from "../leniwe/dzwiekPrzestrzenny";
import { glosyAktywne } from "../glosy/stan";
import { mow } from "../three/glos";
import { czyWyciszony } from "../three/dzwiek";
import { wyciszonyMecz } from "../dzwiek/dzwiekMeczu";
import type { Wypowiedz } from "./komentator";
import { tempoKomentarza } from "./ustawienia";
import { parametryWypowiedzi, wybierzGlos, type OcenaGlosu } from "./wyborGlosu";

let ocena: OcenaGlosu<SpeechSynthesisVoice> | null | undefined;
const synteza = () => (typeof window !== "undefined" ? window.speechSynthesis : undefined);

/** Najlepszy polski głos systemowy (null — brak; undefined — lista głosów jeszcze się nie wczytała). */
export function glosKomentatora(): OcenaGlosu<SpeechSynthesisVoice> | null | undefined {
  const sy = synteza(); if (!sy) return null;
  const lista = sy.getVoices();
  if (!lista.length) return undefined;
  if (ocena === undefined || (ocena && !lista.includes(ocena.glos))) ocena = wybierzGlos(lista);
  return ocena;
}
if (typeof window !== "undefined" && window.speechSynthesis) { try { window.speechSynthesis.addEventListener?.("voiceschanged", () => { ocena = undefined; }); } catch { /* */ } }
/** Czy jest czym mówić: głos systemowy po polsku albo pobrane głosy neuronowe. */
export const glosKomentatoraDostepny = () => glosyAktywne() || !!glosKomentatora() || glosKomentatora() === undefined && !!synteza();
/** Opis do ustawień: nazwa i ocena głosu. */
export function opisGlosu(): string {
  if (glosyAktywne()) return "Głosy gry (neuronowe, pobrane) — brzmią naturalnie.";
  const o = glosKomentatora();
  if (o === undefined) return "Szukam polskiego głosu w urządzeniu…";
  if (!o) return "Brak polskiego głosu w urządzeniu — tylko napisy.";
  return `${o.glos.name} — ${o.jakosc === "dobra" ? "brzmi naturalnie" : o.jakosc === "srednia" ? "czytelny, ale płaski" : "brzmi sztucznie (dlatego domyślnie napisy)"}.`;
}

class KolejkaGlosu {
  private mowi: Wypowiedz | null = null; private kolejka: Wypowiedz[] = []; private straznik: ReturnType<typeof setTimeout> | null = null;
  private teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  powiedz(w: Wypowiedz) {
    if (czyWyciszony() || wyciszonyMecz()) return;
    if (this.mowi && w.prio >= 9 && this.mowi.prio < w.prio) this.przerwij(); // gol przerywa drobiazg
    this.kolejka.push(w); this.kolejka.sort((a, b) => b.prio - a.prio || a.t - b.t);
    if (this.kolejka.length > 2) this.kolejka.length = 2; // dwie czekające — reszta i tak byłaby spóźniona
    this.dalej();
  }
  private dalej() {
    if (this.mowi) return;
    let w: Wypowiedz | undefined;
    while ((w = this.kolejka.shift())) if (this.teraz() - w.t <= w.wazna) break; // nieaktualne wypadają
    if (!w) { mowienieKomentatora(false); return; }
    this.mowi = w; mowienieKomentatora(true);
    const koniec = () => { if (this.mowi !== w) return; this.mowi = null; if (this.straznik) clearTimeout(this.straznik); this.straznik = null; this.dalej(); };
    // strażnik: Chrome/Android potrafi nie wysłać onend — koniec po szacowanym czasie wypowiedzi
    const p = parametryWypowiedzi(glosKomentatora() ?? null, w.emocja, tempoKomentarza());
    this.straznik = setTimeout(koniec, 900 + (w.tekst.length * 72) / p.rate);
    if (glosyAktywne()) { mow(w.tekst, "komentator", { kto: "komentator-meczu", plec: "M", emocje: w.emocja, przerwij: false, intonacja: { tempo: (p.rate - 1) * 0.5 } }); return; }
    const sy = synteza(), g = glosKomentatora();
    if (!sy || !g) { koniec(); return; }
    try {
      const u = new SpeechSynthesisUtterance(w.tekst);
      u.voice = g.glos; u.lang = g.glos.lang || "pl-PL"; u.rate = p.rate; u.pitch = p.pitch; u.volume = 1;
      u.onend = koniec; u.onerror = koniec;
      sy.speak(u);
    } catch { koniec(); }
  }
  przerwij() {
    this.mowi = null; if (this.straznik) clearTimeout(this.straznik); this.straznik = null;
    try { synteza()?.cancel(); } catch { /* */ }
  }
  zatrzymaj() { this.kolejka = []; this.przerwij(); mowienieKomentatora(false); }
}
export const glosMeczu = new KolejkaGlosu();
