// Osiągnięcia trenera (odblokowywane w trakcie kariery) i poziomy trudności.
import { jestDerby } from "./derby";
import type { StanGry } from "./types";

// Poziomy trudności: engine/trudnosc (#1159). Tu tylko zgodność wsteczna dla starych importów.
import { OPISY, POZIOMY, poziomTrudnosci, type PoziomTrudnosci } from "./trudnosc/poziomy";
import { calaKarieraNa } from "./trudnosc/stan";
export type Trudnosc = PoziomTrudnosci;
export const TRUDNOSCI: Record<Trudnosc, { nazwa: string; opis: string }> = Object.fromEntries(POZIOMY.map((p) => [p, { nazwa: OPISY[p].nazwa, opis: OPISY[p].krotko }])) as Record<Trudnosc, { nazwa: string; opis: string }>;
export const trudnosc = (s: StanGry): Trudnosc => poziomTrudnosci(s);
/** Silnik meczu jest uczciwy na każdym poziomie: trudność NIE zmienia siły drużyn (dawny dodatek ±3 usunięty, #1159). */
export const bonusTrudnosci = (_s: StanGry) => 0;

export interface Osiagniecie { id: string; nazwa: string; opis: string; ikona: string; warunek: (s: StanGry) => boolean }
const arch = (s: StanGry) => s.archiwumMeczow ?? [];
const wygr = (s: StanGry) => arch(s).filter((m) => m.my > m.oni);
const kariera = (s: StanGry) => s.trenerKariera ?? [];
const suma = (s: StanGry, f: "awanse" | "tytuly" | "w" | "mecze") => kariera(s).reduce((a, w) => a + (w[f] ?? 0), 0);
const seriaBezPorazki = (s: StanGry) => { let n = 0, max = 0; for (const m of arch(s)) { if (m.my >= m.oni) { n++; max = Math.max(max, n); } else n = 0; } return max; };
const seriaWygranych = (s: StanGry) => { let n = 0, max = 0; for (const m of arch(s)) { if (m.my > m.oni) { n++; max = Math.max(max, n); } else n = 0; } return max; };

export const OSIAGNIECIA: Osiagniecie[] = [
  { id: "pierwsza", nazwa: "Pierwsze koty za płoty", opis: "Wygraj pierwszy mecz w karierze.", ikona: "🥇", warunek: (s) => wygr(s).length >= 1 },
  { id: "w10", nazwa: "Dziesiątka", opis: "10 zwycięstw w karierze.", ikona: "🔟", warunek: (s) => wygr(s).length >= 10 },
  { id: "w50", nazwa: "Pół setki", opis: "50 zwycięstw w karierze.", ikona: "5️⃣", warunek: (s) => wygr(s).length >= 50 },
  { id: "w100", nazwa: "Setka", opis: "100 zwycięstw w karierze.", ikona: "💯", warunek: (s) => wygr(s).length >= 100 },
  { id: "pogrom", nazwa: "Pogrom", opis: "Wygraj mecz różnicą 5 goli.", ikona: "💥", warunek: (s) => arch(s).some((m) => m.my - m.oni >= 5) },
  { id: "dwucyfrowka", nazwa: "Dwucyfrówka", opis: "Strzel 10 goli w jednym meczu.", ikona: "🔥", warunek: (s) => arch(s).some((m) => m.my >= 10) },
  { id: "czyste5", nazwa: "Zamurowana bramka", opis: "5 meczów z rzędu bez straconego gola.", ikona: "🧱", warunek: (s) => { let n = 0; for (const m of arch(s)) { n = m.oni === 0 ? n + 1 : 0; if (n >= 5) return true; } return false; } },
  { id: "seria5", nazwa: "Seria", opis: "5 zwycięstw z rzędu.", ikona: "📈", warunek: (s) => seriaWygranych(s) >= 5 },
  { id: "seria10", nazwa: "Maszyna", opis: "10 zwycięstw z rzędu.", ikona: "⚙️", warunek: (s) => seriaWygranych(s) >= 10 },
  { id: "bez15", nazwa: "Niepokonani", opis: "15 meczów z rzędu bez porażki.", ikona: "🛡", warunek: (s) => seriaBezPorazki(s) >= 15 },
  { id: "awans1", nazwa: "W górę!", opis: "Pierwszy awans w karierze.", ikona: "⬆️", warunek: (s) => suma(s, "awanse") >= 1 },
  { id: "awans3", nazwa: "Winda w górę", opis: "Trzy awanse w karierze.", ikona: "🚀", warunek: (s) => suma(s, "awanse") >= 3 },
  { id: "tytul", nazwa: "Mistrz ligi", opis: "Wygraj ligę.", ikona: "🏆", warunek: (s) => suma(s, "tytuly") >= 1 },
  { id: "esa", nazwa: "Ekstraklasa!", opis: "Poprowadź klub w PKO BP Ekstraklasie.", ikona: "⭐", warunek: (s) => s.kluby[s.mojKlub]?.poziom === 1 },
  { id: "odBklasy", nazwa: "Od B-klasy na szczyt", opis: "Zacznij od najniższego szczebla i dojdź do ligi centralnej.", ikona: "🧗", warunek: (s) => kariera(s).some((w) => w.od === kariera(s)[0]?.od) && (s.kluby[s.mojKlub]?.poziom ?? 9) <= 4 && (s.startPoziom ?? 0) >= 8 },
  { id: "derby", nazwa: "Pan miasta", opis: "Wygraj derby.", ikona: "⚔️", warunek: (s) => { const wygrane = arch(s).filter((m) => m.my > m.oni); if (!wygrane.length) return false; // SIL-024: mapa nazwa→kluby budowana raz
    const rywale = new Set(wygrane.map((m) => m.rywal)); for (const k of Object.values(s.kluby)) if (rywale.has(k.nazwa) && jestDerby(s, s.mojKlub, k.id)) return true; return false; } },
  { id: "karne", nazwa: "Nerwy ze stali", opis: "Wygraj serię rzutów karnych w pucharze.", ikona: "🎯", warunek: (s) => (s.puchar?.sciezka ?? []).some((r) => r.awans && r.wynik.includes("k.")) },
  { id: "pucharRunda", nazwa: "Pucharowicz", opis: "Przejdź 3 rundy pucharu w jednym sezonie.", ikona: "🏅", warunek: (s) => (s.puchar?.sciezka ?? []).filter((r) => r.awans).length >= 3 },
  { id: "dawid", nazwa: "Dawid i Goliat", opis: "Wyeliminuj w pucharze drużynę z wyższej ligi.", ikona: "🪨", warunek: (s) => (s.puchar?.sciezka ?? []).some((r) => r.awans && (s.kluby[r.przeciwnik]?.poziom ?? 99) < (s.kluby[s.mojKlub]?.poziom ?? 0)) },
  { id: "jezyk", nazwa: "Poliglota", opis: "Naucz się języka obcego do poziomu B2 (60%).", ikona: "🗣", warunek: (s) => Object.values(s.jezykiTrenera ?? {}).some((v) => (v ?? 0) >= 60) },
  { id: "jezyki3", nazwa: "Wieża Babel", opis: "Trzy języki obce na poziomie co najmniej B1.", ikona: "🌍", warunek: (s) => Object.values(s.jezykiTrenera ?? {}).filter((v) => (v ?? 0) >= 30).length >= 3 },
  { id: "tlumacz", nazwa: "Bez barier", opis: "Zatrudnij tłumacza klubowego.", ikona: "👥", warunek: (s) => (s.tlumacze ?? []).length >= 1 },
  { id: "obcy5", nazwa: "Międzynarodowa szatnia", opis: "Pięciu obcokrajowców w kadrze.", ikona: "🌐", warunek: (s) => (s.kluby[s.mojKlub]?.zawodnicy ?? []).filter((id) => s.zawodnicy[id]?.kraj && s.zawodnicy[id]?.kraj !== "Polska").length >= 5 },
  { id: "oprawy10", nazwa: "Trybuna marzeń", opis: "Kibice Twojego klubu pokazali 10 opraw (każda inna).", ikona: "🎆", warunek: (s) => (s.oprawyUzyte?.[s.kluby[s.mojKlub]?.nazwa ?? ""] ?? []).length >= 10 },
  { id: "flagi", nazwa: "Płot pełen flag", opis: "Na płocie Twojego klubu zawisła nowa flaga.", ikona: "🚩", warunek: (s) => (s.noweFlagi?.[s.kluby[s.mojKlub]?.nazwa ?? ""] ?? []).length >= 1 },
  { id: "spokojnie", nazwa: "Spokojna kadencja", opis: "Opinia policji o organizacji meczów co najmniej 80/100.", ikona: "👮", warunek: (s) => (s.opiniaPolicji ?? 0) >= 80 },
  { id: "komplet", nazwa: "Komplet!", opis: "Rekord frekwencji klubu.", ikona: "🏟", warunek: (s) => (s.rekordy?.rekordFrekwencji?.widzowie ?? 0) > 0 && (s.rekordy?.rekordFrekwencji?.widzowie ?? 0) >= (s.kluby[s.mojKlub]?.pojemnosc ?? 1e9) * 0.95 },
  { id: "mecze100", nazwa: "Setka na ławce", opis: "100 meczów w roli trenera.", ikona: "🪑", warunek: (s) => arch(s).length >= 100 },
  { id: "sezon3", nazwa: "Wierny klubowi", opis: "Trzy pełne sezony w jednym klubie.", ikona: "🤝", warunek: (s) => kariera(s).some((w) => (w.do ?? s.sezon) - w.od >= 3) },
  { id: "trening", nazwa: "Na murawie", opis: "Poprowadź trening na żywo.", ikona: "🏋", warunek: (s) => !!s.osiagnieciaFlagi?.trening },
  { id: "rozgrzewka", nazwa: "Szatnia to świętość", opis: "Wygłoś mowę w szatni przed meczem.", ikona: "🗣", warunek: (s) => !!s.osiagnieciaFlagi?.mowa },
  { id: "budowa", nazwa: "Inwestor", opis: "Zakończ budowę na stadionie.", ikona: "🏗", warunek: (s) => (s.budowy ?? []).some((b) => b.dniMinelo >= b.dniRazem + b.opoznienie) || (s.wiadomosci ?? []).some((w) => /Odbiór|zakończon/i.test(w.tekst) && /budow/i.test(w.tekst)) },
  { id: "bogaty", nazwa: "Skarbnik", opis: "Miej na koncie klubu 1 000 000 zł.", ikona: "💰", warunek: (s) => (s.kluby[s.mojKlub]?.kasa ?? 0) >= 1_000_000 },
  { id: "ratownik", nazwa: "Ratownik", opis: "Zalicz wyzwanie ratunkowe („Strażak” albo „Dziesięć punktów w plecy”).", ikona: "🚒", warunek: (s) => !!(s.osiagnieciaFlagi?.wyz_strazak || s.osiagnieciaFlagi?.wyz_minus10) },
  { id: "wyzwania3", nazwa: "Człowiek do zadań specjalnych", opis: "Zalicz trzy różne wyzwania.", ikona: "🎯", warunek: (s) => Object.keys(s.osiagnieciaFlagi ?? {}).filter((k) => k.startsWith("wyz_")).length >= 3 },
  { id: "legenda", nazwa: "Legenda", opis: "Zdobądź mistrzostwo na poziomie Legendarnym.", ikona: "👑", warunek: (s) => calaKarieraNa(s, "legendarny") && suma(s, "tytuly") >= 1 },
  { id: "twardaSzkola", nazwa: "Twarda szkoła", opis: "Awansuj, prowadząc całą karierę co najmniej na poziomie Trudnym.", ikona: "🛡", warunek: (s) => calaKarieraNa(s, "trudny") && suma(s, "awanse") >= 1 },
  { id: "bezTaryfy", nazwa: "Bez taryfy ulgowej", opis: "Awansuj, prowadząc całą karierę na poziomie Bardzo trudnym lub wyższym.", ikona: "🔥", warunek: (s) => calaKarieraNa(s, "bardzoTrudny") && suma(s, "awanse") >= 1 },
  { id: "legendaAwans", nazwa: "Droga legendy", opis: "Awansuj na poziomie Legendarnym (bez obniżania poziomu).", ikona: "👑", warunek: (s) => calaKarieraNa(s, "legendarny") && suma(s, "awanse") >= 1 },
  { id: "jedenZapis", nazwa: "Bez cofania czasu", opis: "Rozegraj pełny sezon na Legendarnym w trybie „jeden zapis”.", ikona: "💾", warunek: (s) => !!(s as { trudnoscKariery?: { jedenZapis?: boolean; sezony?: Record<string, number> } }).trudnoscKariery?.jedenZapis && ((s as { trudnoscKariery?: { sezony?: Record<string, number> } }).trudnoscKariery?.sezony?.legendarny ?? 0) >= 1 },
];

// Osiągnięcia osoby gracza w karierze zawodnika — ten sam mechanizm (s.osiagniecia, komunikat, sezon odblokowania),
// zestaw dla roli zawodnika: występy, gole, debiuty, nagrody, kadra (dane silnika: liczniki kariery, z.nagrody, z.kadry).
const mojZ = (s: StanGry) => (s.karieraZawodnika ? s.zawodnicy[s.karieraZawodnika.zawodnikId] : undefined);
export const OSIAGNIECIA_ZAWODNIKA: Osiagniecie[] = [
  { id: "z_debiut", nazwa: "Debiut w seniorach", opis: "Zagraj pierwszy mecz w drużynie seniorów.", ikona: "🌟", warunek: (s) => !!s.karieraZawodnika?.debiutSeniorzy },
  { id: "z_m50", nazwa: "Pół setki występów", opis: "50 meczów w karierze.", ikona: "5️⃣", warunek: (s) => (mojZ(s)?.meczeKariera ?? 0) >= 50 },
  { id: "z_m100", nazwa: "Setka występów", opis: "100 meczów w karierze.", ikona: "💯", warunek: (s) => (mojZ(s)?.meczeKariera ?? 0) >= 100 },
  { id: "z_m300", nazwa: "Weteran boisk", opis: "300 meczów w karierze.", ikona: "🎖", warunek: (s) => (mojZ(s)?.meczeKariera ?? 0) >= 300 },
  { id: "z_g1", nazwa: "Pierwszy gol", opis: "Strzel pierwszego gola w karierze.", ikona: "⚽", warunek: (s) => (mojZ(s)?.goleKariera ?? 0) >= 1 },
  { id: "z_g25", nazwa: "Snajper", opis: "25 goli w karierze.", ikona: "🎯", warunek: (s) => (mojZ(s)?.goleKariera ?? 0) >= 25 },
  { id: "z_g100", nazwa: "Klub stu", opis: "100 goli w karierze.", ikona: "👑", warunek: (s) => (mojZ(s)?.goleKariera ?? 0) >= 100 },
  { id: "z_nagroda", nazwa: "Wyróżniony", opis: "Zdobądź nagrodę indywidualną.", ikona: "🏅", warunek: (s) => (mojZ(s)?.nagrody?.length ?? 0) >= 1 },
  { id: "z_kadra", nazwa: "Z orzełkiem na piersi", opis: "Zagraj w reprezentacji.", ikona: "🇵🇱", warunek: (s) => (mojZ(s)?.kadry ?? []).some((k) => k.mecze > 0) },
];

/** Sprawdza i odblokowuje nowe osiągnięcia osoby gracza (trener albo — w karierze zawodnika — zawodnik). Zwraca komunikaty. */
export function sprawdzOsiagniecia(s: StanGry): string[] {
  const ma = (s.osiagniecia ??= {});
  const out: string[] = [];
  for (const o of s.karieraZawodnika ? OSIAGNIECIA_ZAWODNIKA : OSIAGNIECIA) {
    if (ma[o.id]) continue;
    let ok = false; try { ok = o.warunek(s); } catch { ok = false; }
    if (ok) { ma[o.id] = s.sezon; out.push(`🏅 Osiągnięcie odblokowane: ${o.ikona} „${o.nazwa}” — ${o.opis}`); }
  }
  return out;
}
