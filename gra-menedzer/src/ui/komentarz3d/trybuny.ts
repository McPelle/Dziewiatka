// K13: emocje komentarza zsynchronizowane z trybunami. Trybuny reagują na zdarzenia silnika 3D (dzwiek/most3d.ts →
// scenariusze przestrzen/reakcje.ts); tu to SAMO odwzorowanie zdarzenie → reakcja i ten sam scenariusz (czyste dane),
// więc komentarz wie, co w tej chwili słychać: wybuch radości gospodarzy, pomruk zawodu po golu gości, gwizdy na przerwę.
// Komentator nie twierdzi niczego, czego nie ma w dźwięku — zdania o trybunach tylko, gdy scenariusz ma ten krok.
import { kategoriaTlumu, reakcjaNaAkcje, type RodzajAkcji } from "../dzwiek/przestrzen/reakcje";
import type { Zdarzenie3D } from "../three/zdarzenia3d";

/** Zdarzenie 3D → rodzaj reakcji trybun i strona (`nasi` = gospodarze) — jak w dzwiek/most3d.ts. */
export function rodzajReakcji(e: Zdarzenie3D): { rodzaj: RodzajAkcji; nasi: boolean } | undefined {
  switch (e.typ) {
    case "minuta": return e.wazne === "przerwa" ? { rodzaj: "przerwa", nasi: true } : e.wazne === "koniec" ? { rodzaj: "koniec", nasi: true } : undefined;
    case "okazja": return { rodzaj: "okazja", nasi: e.strona === "dom" };
    case "odcinek": {
      const nasi = e.strona === "dom";
      const r: Partial<Record<typeof e.zd, RodzajAkcji>> = { strzal: "strzalObok", obrona: "obrona", slupek: "slupek", faul: "faul", rozny: "rozny", karny: "karny" };
      return r[e.zd] ? { rodzaj: r[e.zd]!, nasi } : undefined;
    }
    case "gol": return { rodzaj: e.karny ? "karnyGol" : "gol", nasi: e.strona === "dom" };
    case "kartka": return e.sztab ? undefined : { rodzaj: e.kolor === "czerwona" ? "czerwona" : "zolta", nasi: e.strona === "dom" };
    case "zmiana": return { rodzaj: e.kontuzja ? "kontuzja" : "zmiana", nasi: e.strona === "dom" };
    default: return undefined;
  }
}
export interface Trybuny {
  /** emocja trybun 0–1 ze scenariusza reakcji */
  emocja: number;
  /** pełny stadion (kategoria „tłum” / „ściana”) — dopiero wtedy reakcja całych trybun jest słyszalna jako całość */
  tlum: boolean;
  wybuch: boolean; zawod: boolean; gwizdy: boolean;
}
/** Reakcja trybun na zdarzenie (ten sam scenariusz co dźwięk meczu); `wynik` — z perspektywy gospodarzy. */
export function reakcjaTrybun(e: Zdarzenie3D, k: { widzow: number; wynik: number; min: number; derby?: boolean }): Trybuny | undefined {
  const r = rodzajReakcji(e); if (!r || k.widzow <= 0) return undefined;
  const sc = reakcjaNaAkcje(r.rodzaj, { nasi: r.nasi, widzow: k.widzow, gosci: 0, wynik: k.wynik, min: k.min, derby: !!k.derby }, "komentarz");
  const kat = kategoriaTlumu(k.widzow), tlum = kat === "tlum" || kat === "sciana";
  const em = sc.emocja ?? 0.4;
  return {
    emocja: em, tlum,
    wybuch: tlum && em >= 0.9 && sc.kroki.some((x) => x.skad === "dom" || x.skad === "wszyscy"),
    zawod: tlum && !r.nasi && (r.rodzaj === "gol" || r.rodzaj === "karnyGol") && sc.kroki.some((x) => x.typ === "buczenie" && x.skad === "dom"),
    gwizdy: tlum && sc.kroki.some((x) => x.typ === "gwizdy" && x.skad === "dom"),
  };
}
/** Emocja zdania dostrojona do trybun (do 4 s po reakcji): głośne trybuny — żywiej, cisza — spokojniej. */
export const emocjaZTrybunami = (em: number, tr: number) => Math.max(0, Math.min(1, em + (tr - 0.6) * 0.25));
