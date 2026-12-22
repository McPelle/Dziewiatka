// P106 (2.1.22) — rozmowa zawodnika kariery z selekcjonerem po pominięciu w powołaniach: dlaczego go nie ma i co poprawić.
// Treść liczy ta sama ocena sztabu co wybór kadry (szansePowolania.ts → powolania.ts); słowa idą przez wspólny mechanizm
// rozmów (generatorRozmow/rejestr → linieRozmowy, system „kadra”: unikalne w zapisie, ta sama pamięć tekstów w obu trybach).
// Rozmowa nie zmienia hierarchii ani powołań — selekcjoner AI wybiera kadrę wyłącznie z oceny (jak dla każdego zawodnika).
import type { StanGry } from "../types";
import { dataGry } from "../extranet";
import { KADRY } from "../generatorReprezentacji/dane";
import type { Kat, StanReprezentacji, ZgrupowanieR } from "../generatorReprezentacji/typy";
import { linieRozmowy } from "../generatorRozmow/rejestr";
import type { LiniaRozmowy } from "../generatorRozmow/szatnia";
import { rng } from "../generatorWydarzen/los";
import { szansePowolania, type SzansaPowolania } from "./szansePowolania";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const rokSezonu = (t: string) => { const r = Number(t.slice(0, 4)), m = Number(t.slice(5, 7)); return m >= 7 ? r : r - 1; };
const stanR = (s: StanGry) => { const st = (s as StanGry & { reprezentacjePZPN?: StanReprezentacji }).reprezentacjePZPN; return st?.wersja === 1 && Array.isArray(st.zgrupowania) ? st : undefined; };
const pam = (s: StanGry) => ((s as unknown as { rozmowySelekcjonera?: Record<string, string> }).rozmowySelekcjonera ??= {});
const NAZWA_POZ = { BR: "bramkarzy", OBR: "obrońców", POM: "pomocników", NAP: "napastników" } as const;

/** Ostatnie ogłoszone zgrupowanie, na które zawodnik nie dostał powołania, a jest w puli sztabu (z jego miejscem). */
export function sprawaSelekcjonera(s: StanGry, zid: string): { zg: ZgrupowanieR; x: SzansaPowolania; selekcjoner: string } | null {
  const st = stanR(s); if (!st) return null;
  const dzis = iso(dataGry(s));
  const zgs = st.zgrupowania.filter((zg) => zg.powolani && zg.ogloszenie <= dzis && !zg.powolani.some((p) => p.id === zid)).sort((a, b) => b.ogloszenie.localeCompare(a.ogloszenie));
  for (const zg of zgs.slice(0, 6)) {
    const x = szansePowolania(s, st, zg.kat, rokSezonu(zg.od), zg.od, zid);
    if (x) return { zg, x, selekcjoner: `Selekcjoner (${KADRY[zg.kat as Kat].nazwa})` }; // rola, nie nazwisko — słowa rozmowy są z generatora gry
  }
  return null;
}

/** Rozmowa (raz na zgrupowanie). Zwraca linie dla widoku rozmowy albo powód, dla którego rozmowy nie ma. */
export function rozmowaZSelekcjonerem(s: StanGry, zid: string): { linie: LiniaRozmowy[]; selekcjoner: string } | string {
  const sp = sprawaSelekcjonera(s, zid); if (!sp) return "Selekcjoner nie ma powodu do rozmowy — nie jesteś w szerokiej puli żadnej kadry po ostatnich powołaniach.";
  const { zg, x, selekcjoner } = sp;
  if (pam(s)[zid] === zg.id) return "Z selekcjonerem rozmawiałeś już po tych powołaniach — następna okazja po kolejnym zgrupowaniu.";
  const r = rng(`selekcjoner|${zid}|${zg.id}`);
  const kadra = KADRY[zg.kat].nazwa, poz = NAZWA_POZ[x.poz];
  const blisko = x.miejsce <= x.limit + 2;
  const linie: LiniaRozmowy[] = [
    { kto: "narracja", tekst: r.wybierz([`Telefon od sztabu ${kadra} — selekcjoner ma kilka minut.`, `Po ogłoszeniu powołań ${kadra} selekcjoner oddzwania.`, `Krótka rozmowa z selekcjonerem ${kadra} przy okazji obserwacji meczu.`]) },
    { kto: "zawodnik", tekst: r.wybierz(["Trenerze, dlaczego nie ma mnie w kadrze?", "Chciałem zapytać, czego brakuje, żebym dostał powołanie.", "Co muszę zrobić, żeby znaleźć się na liście?"]) },
    { kto: "rozmowca", mowca: selekcjoner, tekst: `${blisko ? r.wybierz(["Jesteś blisko.", "Obserwujemy cię."]) : r.wybierz(["Na razie są przed tobą inni.", "Szczerze — dziś nie jesteś w pierwszej grupie."])} Wśród ${poz} jesteś u nas ${x.miejsce}., a powołuję ${x.limit}.` },
    { kto: "rozmowca", mowca: selekcjoner, tekst: x.braki.length ? `Co poprawić: ${x.braki.join(", ")}.` : r.wybierz(["Nic ci nie brakuje — o miejsce decydują detale i forma innych.", "Rób swoje, przy kolejnym zgrupowaniu ocena zacznie się od nowa."]) },
    { kto: "zawodnik", tekst: r.wybierz(["Rozumiem. Popracuję nad tym.", "Dziękuję za szczerość.", "Dobrze, pokażę to na boisku."]) },
  ];
  pam(s)[zid] = zg.id;
  return { linie: linieRozmowy(s, "kadra", `selekcjoner|${zid}|${zg.id}`, linie), selekcjoner };
}
