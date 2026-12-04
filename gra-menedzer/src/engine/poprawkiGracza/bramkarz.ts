// Zasada bramkarza w ręcznym ustawianiu składu (edytor boiska, zamiany): bramkarz (BR) gra tylko w bramce, a zawodnik
// z pola staje między słupkami wyłącznie wtedy, gdy gracz świadomie wybierze go awaryjnie (albo w kadrze nie ma
// żadnego dostępnego bramkarza). Bez importu mecz.ts (taktyka.ts ⇄ mecz.ts już są w cyklu).
import type { StanGry, Zawodnik } from "../types";
import { imieINazwisko } from "../odmiana";

/** Prefiks odpowiedzi, przy której UI pyta gracza o świadomą decyzję („awaryjnie w bramce”). */
export const PYTANIE_AWARYJNY = "❓";

const dostepnyBR = (s: StanGry, z: Zawodnik | undefined) => !!z && z.poz === "BR" && z.wiek >= 16 && z.kontuzja === 0 && z.zawieszenie === 0 && !s.niedostepni?.[z.id];

/** Czy kadra ma dostępnego bramkarza (poza podanym składem). */
export function maDostepnegoBramkarza(s: StanGry): boolean {
  const k = s.kluby[s.mojKlub]; if (!k) return false;
  return [...k.zawodnicy, ...(s.powolaniKlubowi ?? [])].some((id) => dostepnyBR(s, s.zawodnicy[id]));
}

/** Kontrola docelowego układu (sloty siatki + id zawodników). null = w porządku; tekst = błąd albo pytanie (PYTANIE_AWARYJNY…).
 *  `awaryjnie` — gracz potwierdził zawodnika z pola w bramce. */
export function kontrolaBramkarza(s: StanGry, sloty: string[], ids: (string | null)[], awaryjnie = false): string | null {
  for (let i = 0; i < sloty.length; i++) {
    const z = ids[i] ? s.zawodnicy[ids[i]!] : undefined; if (!z) continue;
    if (z.poz === "BR" && sloty[i] !== "BR") return `🧤 ${imieINazwisko(z)} jest bramkarzem — gra tylko w bramce. Przeciągnij go na pozycję bramkarza albo na ławkę.`;
  }
  const iBR = sloty.indexOf("BR"); const wBramce = iBR >= 0 && ids[iBR] ? s.zawodnicy[ids[iBR]!] : undefined;
  if (wBramce && wBramce.poz !== "BR") {
    if (s.taktyka.awaryjnyBR === wBramce.id) return null;
    if (!maDostepnegoBramkarza(s)) { s.taktyka.awaryjnyBR = wBramce.id; return null; } // nie ma kogo postawić — awaryjnie bez pytania
    if (!awaryjnie) return `${PYTANIE_AWARYJNY} ${imieINazwisko(wBramce)} nie jest bramkarzem. Postawić go w bramce awaryjnie (straci większość umiejętności), choć w kadrze jest dostępny bramkarz?`;
    s.taktyka.awaryjnyBR = wBramce.id;
  } else if (wBramce) s.taktyka.awaryjnyBR = undefined;
  return null;
}
