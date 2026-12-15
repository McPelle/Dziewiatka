// Generator starzenia — ciało i ruch: postawa (kifoza, głowa wysunięta do przodu), wolniejszy i krótszy krok u starszych
// cywilów/trenerów/działaczy (studio ruchu: domieszka klipów „@zmeczony” = cięższy chód), przybieranie na wadze po karierze.
// Dojrzewanie juniorów (wzrost i masa 14→21) liczy engine/budowa.ts (ulamekWzrostu, bmiWiekZawodnika) — tu tylko ruch/postawa.
// Realia: prędkość chodu spada po 60 r.ż. o ok. 1–1,5%/rok, długość kroku maleje szybciej niż kadencja (Hollman i in. 2011);
// kąt kifozy piersiowej rośnie z ~20–30° (młodzi) do 40–50° po 70 r.ż.; byli piłkarze po zakończeniu kariery przybierają
// średnio kilka kg w pierwszej dekadzie (mniej treningu, ta sama dieta).
import { genyStarzenia } from "./geny";
import { ss } from "./twarz";

export interface StarzenieCiala {
  /** dodatkowe zgarbienie (rad, kość spine_03) */ garb: number;
  /** dodatkowe pochylenie tułowia (rad) */ pochylenie: number;
  /** głowa wysunięta/pochylona (rad) */ glowa: number;
  /** mnożniki ruchu */ tempo: number; krok: number; wymach: number; podskok: number;
  /** domieszka cięższego chodu (studio ruchu: klipy @zmeczony) 0..0.7 */ ciezkosc: number;
  /** przyrost BMI po zakończeniu kariery sportowej (kg/m²) */ deltaBmi: number;
  /** 2.0.0: masa mięśniowa (mnożnik; 1 = szczyt ok. 25–30 l.; czynni sportowcy tracą wolniej, po 60 r.ż. szybciej — sarkopenia) */ miesnie: number;
  /** 2.0.0: brzuch po karierze (geny „tycie”) 0..1 */ brzuch: number;
}

export interface KontekstCiala { plec?: "M" | "K"; rola?: string; /** wiek zakończenia kariery (byli zawodnicy) */ koniecKariery?: number; bylyZawodnik?: boolean }

const GRAJACE = new Set(["zawodnik", "bramkarz", "junior"]);

export function starzenieCiala(dna: number, wiek: number, k: KontekstCiala = {}): StarzenieCiala {
  const g = genyStarzenia(dna, { plec: k.plec });
  const aktywny = GRAJACE.has(k.rola ?? "") || k.rola === "sedzia"; // czynni sportowcy — bez zmian postawy (wiek ≤ ~45)
  const st = ss(52, 86, wiek) * g.postawa * (aktywny ? 0.3 : 1);
  const ch = ss(58, 88, wiek) * g.postawa * (aktywny ? 0.2 : 1);
  const koniec = k.koniecKariery ?? 34;
  const deltaBmi = k.bylyZawodnik || k.rola === "trener" || k.rola === "sztab" ? g.tycie * ss(0, 12, wiek - koniec) * 4 : 0;
  return {
    garb: st * 0.11, pochylenie: st * 0.03, glowa: st * 0.06, // „lekki garb” — bez karykatury
    tempo: 1 - ch * 0.16, krok: 1 - ch * 0.22, wymach: 1 - ch * 0.35, podskok: 1 - ch * 0.5,
    ciezkosc: Math.min(0.7, ch * 0.55 + Math.max(0, deltaBmi - 2) * 0.03),
    deltaBmi,
    miesnie: Math.max(0.62, 1 - (Math.max(0, wiek - 30) * (aktywny && wiek < koniec ? 0.002 : 0.005) + Math.max(0, wiek - 60) * 0.008) * g.sarkopenia),
    brzuch: Math.min(1, deltaBmi / 4 * 0.9),
  };
}
