// Obrazy 3D — typy wspólne (bez three.js).
import type { Zawodnik } from "../../engine/types";
import type { OpcjeStroju3D } from "../three/wzorStroju";

/** Strój na postaci (zawodnik z DNA albo manekin klubu) — jeden obraz. */
export interface OpcjePostaci3D {
  stroj: OpcjeStroju3D;
  /** zawodnik: twarz, karnacja i sylwetka z DNA (ta sama postać co w meczu) */ zawodnik?: Zawodnik;
  /** poziom ligi klubu (budowa ciała) */ poziom?: number;
  /** trwały klucz postaci bez zawodnika (manekin klubu) */ osoba?: string;
  pogoda?: "lato" | "zima";
  /** obrót postaci (rad), domyślnie lekko z boku */ kat?: number;
  /** wymiary obrazu w pikselach URZĄDZENIA (CSS × DPR) */ szer: number; wys: number;
}
