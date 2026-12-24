// Głos komentatora meczu 3D (łatka 1.8): najlepszy polski głos urządzenia (wyborGlosu), tempo i wysokość z emocji, KOLEJKA
// BEZ NAKŁADANIA SIĘ — jedno zdanie naraz; ważne (gol, karny, czerwona) przerywa drobiazg, nieaktualne zdania wypadają
// z kolejki (po golu nikt nie chce słyszeć o podaniu sprzed 4 s). Trybuny przyciszają się pod głos (dźwięk przestrzenny).
// Pobrane „Głosy gry” (neuronowe, src/ui/glosy) mają pierwszeństwo przed głosem systemowym.
import { mowienieKomentatora } from "../leniwe/dzwiekPrzestrzenny";
import { glosyAktywne, glosnoscGlosow, silnikGlosow } from "../glosy/stan";
import { neuronowoWTrybie, trybGlosuB, urzadzenie, type TrybGlosuB } from "./etapGlosuB";
import { mow } from "../three/glos";
import { tekstZAliasami } from "../../data/aliasyNazwKlubow";
import { czyWyciszony } from "../three/dzwiek";
import { wyciszonyMecz } from "../dzwiek/dzwiekMeczu";
import type { Wypowiedz } from "./komentator";
import { tempoKomentarza } from "./ustawienia";
import { glosDlaOsoby, parametryWypowiedzi, wybierzGlos, type OcenaGlosu } from "./wyborGlosu";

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
/** Głos systemowy mówiącego z duetu (K1): sprawozdawca — najlepszy, ekspert — drugi równie dobry albo ten sam. */
function glosMowcy(w: Wypowiedz): OcenaGlosu<SpeechSynthesisVoice> | null {
  const sy = synteza(); if (!sy) return null;
  // K11: głos zgodny z płcią osoby (komentatorka — kobiecy, jeśli urządzenie ma taki sam dobry); druga osoba — drugi głos
  return glosDlaOsoby(sy.getVoices(), { plec: w.osoba?.plec, nr: w.osoba?.mowa.glos === 1 ? 1 : 0 }) ?? glosKomentatora() ?? null;
}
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

  /** K12: tryb głosu neuronowego wg szybkości urządzenia (pełny / oszczędny / systemowy) — odświeżany z pomiarów silnika */
  private trybB: TrybGlosuB = "pelny";
  /** K12: przed meczem — rozgrzanie modeli (pierwsza kwestia bez czekania na załadowanie) i tryb z ostatnich pomiarów. */
  przygotujMecz() {
    if (!glosyAktywne()) return;
    this.trybB = trybGlosuB([], urzadzenie());
    void silnikGlosow().then((m) => { m.rozgrzej(); this.trybB = trybGlosuB(m.pomiary.pierwszaFrazaMs, urzadzenie()); }).catch(() => undefined);
  }
  private odswiezTrybB() { if (glosyAktywne()) void silnikGlosow().then((m) => { this.trybB = trybGlosuB(m.pomiary.pierwszaFrazaMs, urzadzenie()); }).catch(() => undefined); }
  powiedz(w: Wypowiedz) {
    if (czyWyciszony() || wyciszonyMecz()) return;
    if (this.mowi && w.prio >= 9 && this.mowi.prio < w.prio) this.przerwij(); // gol przerywa drobiazg
    // K1: rozmowa duetu idzie w kolejności czasu (pytanie przed odpowiedzią); tylko najważniejsze chwile (≥ 9) wskakują na początek
    this.kolejka.push(w); this.kolejka.sort((a, b) => Number(b.prio >= 9) - Number(a.prio >= 9) || a.t - b.t);
    while (this.kolejka.length > 3) { // trzy czekające — reszta i tak byłaby spóźniona; wypada najmniej ważna
      let min = 0; this.kolejka.forEach((x, i) => { if (x.prio < this.kolejka[min].prio) min = i; }); this.kolejka.splice(min, 1);
    }
    this.dalej();
  }
  private dalej() {
    if (this.mowi) return;
    let w: Wypowiedz | undefined;
    while ((w = this.kolejka.shift())) if (this.teraz() - w.t <= w.wazna) break; // nieaktualne wypadają
    if (!w) { mowienieKomentatora(false); return; }
    this.mowi = w; mowienieKomentatora(true);
    if (w.prio >= 9) this.odswiezTrybB();
    const koniec = () => { if (this.mowi !== w) return; this.mowi = null; if (this.straznik) clearTimeout(this.straznik); this.straznik = null;
      // K11: krótki oddech między wypowiedziami (zmiana mówiącego jak w studiu), gol i karny bez czekania
      const nast = this.kolejka[0]; if (!nast || nast.prio >= 9) this.dalej(); else setTimeout(() => this.dalej(), nast.mowca !== w.mowca ? 260 : 140); };
    // strażnik: Chrome/Android potrafi nie wysłać onend — koniec po szacowanym czasie wypowiedzi
    const g = glosMowcy(w), mowa = w.osoba?.mowa;
    const p = parametryWypowiedzi(g, w.emocja, tempoKomentarza(), mowa, w.kat);
    this.straznik = setTimeout(koniec, 900 + (w.tekst.length * 72) / p.rate);
    // głosy neuronowe: stały profil osoby z jej id i DNA (dwie osoby duetu — dwa różne głosy generatora)
    if (glosyAktywne() && neuronowoWTrybie(this.trybB, w.prio)) { mow(w.wymowa ?? w.tekst, "komentator", { kto: w.osoba?.id ?? "komentator-meczu", dna: w.osoba?.dna, wiek: w.osoba?.wiek, plec: w.osoba?.plec ?? "M", emocje: w.emocja, przerwij: false, intonacja: { tempo: (p.rate - 1) * 0.5 } }); return; }
    const sy = synteza();
    if (!sy || !g) { koniec(); return; }
    try {
      const u = new SpeechSynthesisUtterance(tekstZAliasami(w.wymowa ?? w.tekst));
      u.voice = g.glos; u.lang = g.glos.lang || "pl-PL"; u.rate = p.rate; u.pitch = p.pitch; u.volume = glosnoscGlosow();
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
