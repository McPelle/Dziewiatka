// Piłka meczu hali i plaży (2.3.0): ligi z katalogu, mecze kadr — piłka edycji turnieju (pilkaWpisu, ta sama co na ekranach). Rozmiar 4 w hali, 5 na plaży.
import type { StanGry } from "../types";
import { gospodarzeR, type RozgrywkaR } from "../naszywkiReprezentacji";
import { PILKI } from "./katalog";
import { markaPilki } from "./marki";
import { pilkaWpisu } from "./edycje";
import type { PilkaMeczu } from "./index";

/** Edycja rozgrywek kadr: wpis katalogu naszywek, rok i etap („półfinał” — wersja finałowa piłki). */
export interface EdycjaKadr { wpis: RozgrywkaR; rok: number; etap?: string }

/** Piłka ligi hali (poziom 1 — najwyższa) albo plaży; `kadry` — mecz reprezentacji. */
export function pilkaHaliPlazy(dysc: "futsal" | "plaza", poziom = 1, kadry?: { s?: StanGry; e: EdycjaKadr }): PilkaMeczu {
  if (kadry) return { ...pilkaWpisu(kadry.s, kadry.e.wpis, kadry.e.rok, gospodarzeR(kadry.e.wpis, kadry.e.rok, kadry.s), kadry.e.etap), rozmiar: dysc === "futsal" ? 4 : 5 };
  const d = PILKI[dysc === "plaza" ? "plaza" : poziom <= 1 ? "futsal" : "futsalOrg"], m = markaPilki(d.producent);
  const opis = dysc === "plaza" ? "piłka organizatora (plaża, rozmiar 5)" : poziom <= 1 ? "piłka ligi (hala, rozmiar 4)" : "piłka organizatora (hala, rozmiar 4)";
  return { id: d.id, nazwa: `${m.nazwa} ${d.model} — ${opis}`, marka: { id: m.id, nazwa: m.nazwa }, model: d.model, wzor: d.wzor, barwy: d.barwy, zimowa: d.barwy, zimowaProducenta: false, oficjalna: d.pewnosc !== "niepotwierdzone", pewnosc: d.pewnosc,
    rozmiar: dysc === "plaza" ? 5 : 4, baza: d.barwy.baza, pas1: d.barwy.p1, pas2: d.barwy.p2, szwy: d.barwy.linia };
}
