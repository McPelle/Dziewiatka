// 25 — Transfer definitywny vs wypożyczenie z perspektywy piłkarza (2.0.6 B). Podpięte do rynku kontraktów 2.0.2
// (engine/kontrakty: oferty zawodnika, okna transferowe szczebla, ekwiwalent za wyszkolenie) — bez własnych reguł
// rynku. Tu: porównanie ofert wiersz po wierszu (szansa gry, szczebel, pensja, długość, powrót, ekwiwalent, okno),
// procedura w Extranecie krok po kroku (karta zawodnika, zgody, uprawnienie), rada agenta / rodziny.
import { zlMies } from "../przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import type { StanGry, Zawodnik } from "../types";
import { ofertyZawodnika, oknoKlubu, ekwiwalentDla, NAZWA_OFERTY } from "../kontrakty";
import type { OfertaZawodnika } from "../kontrakty/typy";
import { zl, odm } from "../losuj";
import { pelne } from "./stan";
import { tekstB } from "./rozmowy";

export interface AnalizaOferty { id: string; klub: string; typ: string; rola: string; szansaGry: number; poziom: number; zmianaPoziomu: number; pensja: number; lata: number; powrot?: string; ekwiwalent: number; okno: boolean; kroki: string[]; plusy: string[]; minusy: string[]; wynik: number }

/** Rola w drużynie: ilu zawodników tej pozycji jest lepszych (podstawowy / rotacja / rezerwowy). */
export function rolaWKlubie(s: StanGry, z: Zawodnik, klubId: string): { rola: string; szansa: number } {
  const k = s.kluby[klubId]; if (!k) return { rola: "—", szansa: 0 };
  const limit = z.poz === "BR" ? 1 : z.poz === "OBR" ? 4 : z.poz === "POM" ? 4 : 2;
  const lepsi = k.zawodnicy.filter((id) => id !== z.id && s.zawodnicy[id]?.poz === z.poz && s.zawodnicy[id].umiej > z.umiej).length;
  const szansa = Math.max(0, Math.min(1, 1 - lepsi / (limit * 1.6)));
  return { rola: lepsi < limit ? "podstawowy skład" : lepsi < limit * 1.6 ? "rotacja" : "rezerwowy", szansa: Math.round(szansa * 100) / 100 };
}

/** Kroki w Extranecie (karta zawodnika i uprawnienie) — transfer definitywny i wypożyczenie. */
export function krokiExtranetu(typ: OfertaZawodnika["typ"]): string[] {
  if (typ === "wypozyczenie") return ["umowa wypożyczenia: klub macierzysty, klub wypożyczający i zawodnik", "wniosek o zmianę przynależności na czas wypożyczenia w Extranecie", "badania i karta zdrowia w nowym klubie", "uprawnienie do gry w nowym klubie (w oknie transferowym szczebla)", "po terminie — powrót do klubu macierzystego bez nowego okna"];
  if (typ === "wolny") return ["podpis umowy z nowym klubem", "rejestracja w Extranecie (zawodnik bez klubu — także poza oknem)", "badania i uprawnienie do gry"];
  return ["porozumienie klubów (kwota transferu)", "kontrakt z nowym klubem", "wniosek transferowy i zgoda klubu w Extranecie", "badania i karta zdrowia", "uprawnienie do gry w nowym klubie (w oknie transferowym)"];
}

export function analizaOferty(s: StanGry, z: Zawodnik, of: OfertaZawodnika): AnalizaOferty {
  const k = s.kluby[of.klubId]; const teraz = z.klubId ? s.kluby[z.klubId] : undefined;
  const { rola, szansa } = rolaWKlubie(s, z, of.klubId); const obecna = z.klubId ? rolaWKlubie(s, z, z.klubId) : { rola: "bez klubu", szansa: 0 };
  const poziom = k?.poziom ?? 9; const zmiana = (teraz?.poziom ?? 10) - poziom;
  const pensja = of.typ === "wypozyczenie" ? z.pensja : of.warunki.pensja;
  const ekw = of.typ === "transfer" || of.typ === "wolny" ? (() => { try { return ekwiwalentDla(s, z, of.klubId); } catch { return 0; } })() : 0;
  const plusy: string[] = [], minusy: string[] = [];
  if (szansa > obecna.szansa + 0.15) plusy.push(`więcej grania (${rola}, teraz: ${obecna.rola})`); else if (szansa < obecna.szansa - 0.15) minusy.push(`mniej grania (${rola})`);
  if (zmiana > 0) plusy.push(`wyższa liga (o ${odm(zmiana, "szczebel", "szczeble", "szczebli")})`); else if (zmiana < 0) minusy.push("niższa liga");
  if (pensja > z.pensja * 1.1) plusy.push(`wyższa pensja (${zlMies(s, pensja)})`); else if (pensja < z.pensja * 0.9) minusy.push(`niższa pensja (${zl(pensja)})`);
  if (of.typ === "wypozyczenie") { plusy.push("powrót do klubu macierzystego — kontrakt zostaje"); minusy.push("po wypożyczeniu decyduje klub macierzysty"); }
  if (of.typ === "transfer") { plusy.push(`nowy kontrakt na ${odm(of.warunki.lata, "rok", "lata", "lat")}`); if (ekw > 0) minusy.push(`nowy klub płaci ekwiwalent ${zl(ekw)} — może to hamować rozmowy`); }
  const okno = oknoKlubu(s, of.klubId);
  if (!okno && of.typ !== "wolny") minusy.push("okno transferowe szczebla zamknięte — przejście dopiero w oknie");
  const wynik = Math.round((szansa * 50 + zmiana * 8 + Math.min(20, (pensja - z.pensja) / Math.max(200, z.pensja) * 20) + (of.typ === "wypozyczenie" && z.wiek <= 22 ? 8 : 0)) * 10) / 10;
  return { id: of.id, klub: k?.nazwa ?? "?", typ: NAZWA_OFERTY[of.typ] ?? of.typ, rola, szansaGry: szansa, poziom, zmianaPoziomu: zmiana, pensja, lata: of.warunki.lata, powrot: of.typ === "wypozyczenie" ? `po sezonie ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}` : undefined, ekwiwalent: ekw, okno, kroki: krokiExtranetu(of.typ), plusy, minusy, wynik };
}

/** Porównanie otwartych ofert transferu i wypożyczenia (najlepsza pierwsza) + rada (generator rozmów). */
export function porownanieOfert(s: StanGry, zid: string): { analizy: AnalizaOferty[]; rada?: string } {
  const z = s.zawodnicy[zid]; if (!z) return { analizy: [] };
  const of = ofertyZawodnika(s, zid, false).filter((x) => x.typ === "transfer" || x.typ === "wypozyczenie" || x.typ === "wolny");
  const analizy = of.map((x) => analizaOferty(s, z, x)).sort((a, b) => b.wynik - a.wynik);
  if (!analizy.length) return { analizy };
  const n = analizy[0];
  const opis = analizy.length > 1 ? `${n.typ} do klubu ${n.klub} (${n.rola}) wygrywa z ofertą: ${analizy[1].typ.toLowerCase()} — ${analizy[1].klub} (${analizy[1].rola})` : `${n.typ} do klubu ${n.klub}: ${n.rola}${n.plusy.length ? `, ${n.plusy[0]}` : ""}`;
  return { analizy, rada: tekstB(s, "porownanie", `por|${zid}|${of.map((x) => x.id).join(",")}`, { opis, imie: pelne(z) }, { zapisz: false }) };
}
