// Smaczki (łatka 2.0.6) — publiczne API modułu (UI obu trybów, testy, kolejne części łatki).
// Silnik: dzien.ts (hak dnia) + rejestr podmodułów (rejestr.ts, moduly.ts). Opis i zasady: README.md.
import { widocznyWynik } from "../antydoping"; // P61
import type { StanGry } from "../types";
import { czyKZ, decydujeGracz, dzisData, klubS, odczytSmaczkow } from "./stan";
import { mozeWybrac, rozstrzygnij } from "./decyzje";
import { ustawDiete, PLANY_DIETY, potrzebaSnu } from "./dieta";
import { ustawSrodek as ustawSrodekO, NAZWA_SRODKA, kosztDojazdu } from "./dojazdy";
import { NAZWA_SZKOLY } from "./szkola";
import { PROGRAMY, placaMinimalna } from "./zasady";
import { NAZWA_MIESZKANIA, KOSZT_MIESZKANIA, KOSZT_AUTA } from "./prywatne";
import { NAZWA_FORMY } from "./pieniadze";
import { maAgenta } from "./bliscy";
import { dniOrzeczenia } from "./badania";
import { firmaZawodu, wymiarUrlopu } from "./praca";
import { mediaKlubu } from "./nazwy";
import { osobaS } from "./dzien";
import type { DecyzjaS, DietaS, KlubS, OsobaS, PlanDiety, SrodekDojazdu, WynikPlebiscytu } from "./typy";

export { smaczkiDnia, osobaS, nowaOsobaS } from "./dzien";
export { stanSmaczkow, odczytSmaczkow, odbierzNoweSmaczkow, osobySmaczkow, decydujeGracz, decydujeGraczKlub } from "./stan";
export { zarejestrujSmaczek, modulySmaczkow, type ModulSmaczku, type KontekstDnia, type KontekstOsoby } from "./rejestr";
export { hakDecyzji, nowaDecyzja, mozeWybrac } from "./decyzje";
export { dopiszGramatyke, tekstS, slotyOsoby } from "./rozmowy";
export { zastosujSkutki, ksiegujS, opisSkutkow } from "./wplyw";
export { PLANY_DIETY, NAZWA_SRODKA };
export type * from "./typy";

/** Osoba (tylko odczyt — bez tworzenia). */
export const osobaOdczyt = (s: StanGry, zid: string): OsobaS | undefined => odczytSmaczkow(s)?.osoby[zid];

/** Wybór gracza w decyzji. Zwraca komunikat błędu albo null. */
export function wybierzDecyzje(s: StanGry, zid: string, decId: string, kod: string): string | null {
  const z = s.zawodnicy[zid]; const o = osobaOdczyt(s, zid); if (!z || !o) return "Brak danych zawodnika.";
  const d = o.decyzje.find((x) => x.id === decId); if (!d) return "Ta sprawa jest już zamknięta.";
  if (!mozeWybrac(s, zid, d)) return "Tę decyzję zawodnik podejmuje sam.";
  return rozstrzygnij(s, z, o, d, kod, false);
}
export const decyzjeOsoby = (s: StanGry, zid: string): DecyzjaS[] => osobaOdczyt(s, zid)?.decyzje ?? [];

/** Plan diety / sen / suplementy (gracz: postać; menedżer: zawodnik kadry). */
export function ustawDieteOsoby(s: StanGry, zid: string, x: { plan?: PlanDiety; sen?: number; suple?: DietaS["suple"] }): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika."; return ustawDiete(s, osobaS(s, z), zid, x);
}
/** Środek dojazdu (sprawa osobista — tylko postać gracza w karierze zawodnika). */
export function ustawSrodekOsoby(s: StanGry, zid: string, sr: SrodekDojazdu): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  if (!decydujeGracz(s, zid)) return "Sposób dojazdu zawodnik wybiera sam.";
  return ustawSrodekO(osobaS(s, z), sr);
}

export interface SekcjaS { kod: string; tytul: string; ikona: string; wiersze: [string, string][] }
const zl = (v: number) => `${Math.round(v).toLocaleString("pl-PL")} zł`;

/** Opis stanu osoby dla UI — te same sekcje w profilu zawodnika (menedżer) i w zakładce „Życie” (kariera zawodnika). */
export function sekcjeOsoby(s: StanGry, zid: string): SekcjaS[] {
  const z = s.zawodnicy[zid]; const o = osobaOdczyt(s, zid); if (!z || !o) return [];
  const out: SekcjaS[] = [];
  const sz = o.szkola;
  if (sz) out.push({ kod: "szkola", tytul: "Szkoła", ikona: "🎓", wiersze: [
    ["Szkoła", sz.nazwa || NAZWA_SZKOLY[sz.typ]],
    ...(sz.ukonczona ? [["Status", "ukończona"] as [string, string]] : [["Klasa", `${sz.klasa} z ${sz.klasMax}`] as [string, string]]),
    ["Średnia ocen", sz.srednia.toFixed(2).replace(".", ",")], ["Frekwencja", `${Math.round(sz.frekwencja)}%`],
    ["Przygotowanie do matury", `${Math.round(sz.nauka)}/100`], ["Rozszerzenie", sz.rozszerzenie], ["Zwolnienia na mecze", String(sz.zwolnienia)],
    ...(sz.matura ? [["Matura " + sz.matura.rok, `${sz.matura.zdana ? "zdana" : "niezdana"} — ${Object.entries(sz.matura.wyniki).map(([p, w]) => `${p} ${w}%`).join(", ")}`] as [string, string]] : []),
  ] });
  const dt = o.dieta;
  out.push({ kod: "dieta", tytul: "Dieta i sen", ikona: "🥗", wiersze: [
    ["Plan żywienia", PLANY_DIETY[dt.plan]?.nazwa ?? dt.plan], ["Sen (cel)", `${dt.sen} h (zalecane ok. ${potrzebaSnu(z.wiek)} h)`],
    ["Sen (średnio 7 dni)", `${dt.senOst.toFixed(1).replace(".", ",")} h`], ["Dług snu", `${Math.round(dt.dlugSnu)} h`],
    ["Nawyki", `${Math.round(dt.jakosc)}/100`], ["Suplementy", dt.suple === "brak" ? "brak" : dt.suple === "certyfikowane" ? "z certyfikatem badań partii" : "niepewnego pochodzenia"],
  ] });
  const zd = o.zdrowie;
  out.push({ kod: "zdrowie", tytul: "Zdrowie", ikona: "🩺", wiersze: [
    ["Uraz", z.uraz ? z.uraz.typ : "brak"],
    ...(zd.program ? [["Rehabilitacja", PROGRAMY[zd.program]?.nazwa ?? zd.program] as [string, string]] : []),
    ["Sesje fizjoterapii", String(zd.sesje)], ["Prewencja", `${Math.round(zd.prewencja)}/100`],
    ["Badania lekarskie", (() => { const d = dniOrzeczenia(s, z); return d == null ? "—" : d < 0 ? "nieważne" : `ważne jeszcze ${d} dni`; })()],
    // P61: ochrona danych (Międzynarodowy Standard Ochrony Prywatności — WADA): wyniki i TUE widzą zawodnik i jego klub;
    // inni — tylko prawomocną karę (zawieszenie)
    ...(widocznyWynik(s, z, false) ? [["Kontrole antydopingowe", `${o.badania.kontrole.length}${o.badania.zawieszenieDo ? " · zawieszenie" : ""}`] as [string, string]] : o.badania.zawieszenieDo ? [["Antydoping", "zawieszenie"] as [string, string]] : []),
    ...(o.badania.tue && widocznyWynik(s, z, false) ? [["Wyłączenie terapeutyczne", o.badania.tue.lek] as [string, string]] : []),
    ["Historia urazów", zd.historia.length ? zd.historia.slice(-4).map((h) => `${h.typ} (${h.dni} dni)`).join(", ") : "—"],
  ] });
  const b = o.bliscy;
  out.push({ kod: "bliscy", tytul: "Bliscy", ikona: "👨‍👩‍👦", wiersze: [
    ["Wsparcie rodziców", `${Math.round(b.rodzice)}/100`], ["Presja z domu", `${Math.round(b.presja)}/100`],
    ["Partner(ka)", b.partner < 0 ? "—" : `relacja ${Math.round(b.partner)}/100`],
    ["Agent", maAgenta(z) && b.agent >= 0 ? `zaufanie ${Math.round(b.agent)}/100` : "brak"], ["Mecze z rodzicami na trybunach", String(b.meczeRodzicow)],
  ] });
  const p = o.prywatne;
  out.push({ kod: "prywatne", tytul: "Życie prywatne", ikona: "🏠", wiersze: [
    ["Mieszkanie", `${NAZWA_MIESZKANIA[p.mieszkanie]} (${zl(KOSZT_MIESZKANIA[p.mieszkanie])}/mies.)`],
    ["Auto", p.auto === "brak" ? "brak" : `${p.auto === "nowe" ? "nowe" : "używane"} (${zl(KOSZT_AUTA[p.auto])}/mies.)`],
    ["Hobby", p.hobby || "—"], ["Przyjaciele", `${Math.round(p.przyjaciele)}/100`], ["Stres", `${Math.round(o.stres)}/100`],
  ] });
  const pr = o.praca;
  if (pr) out.push({ kod: "praca", tytul: "Praca i studia", ikona: "🧰", wiersze: [
    ["Praca", pr.etat === "brak" ? "—" : `${pr.zawod} — ${firmaZawodu(pr, z)}`],
    ...(pr.etat !== "brak" ? [["Wymiar", pr.etat === "pelny" ? "pełny etat" : pr.etat === "pol" ? "pół etatu" : pr.etat === "zmiany" ? "praca zmianowa" : "dorywczo"], ["Pensja brutto", zl(pr.pensja)],
      ["Urlop (pozostało)", `${pr.urlop} z ${wymiarUrlopu(pr)} dni · na żądanie ${pr.naZadanie}`], ["Relacja z szefem", `${Math.round(pr.relacja)}/100`]] as [string, string][] : []),
    ...(pr.studia ? [["Studia", `${pr.studia.kierunek} (${pr.studia.tryb}), rok ${pr.studia.rok}/${pr.studia.lat}`] as [string, string]] : []),
    ["Płaca minimalna w kraju", zl(placaMinimalna(dzisData(s).getFullYear()).mies)],
  ] });
  const dj = o.dojazd;
  out.push({ kod: "dojazdy", tytul: "Dojazdy", ikona: "🚗", wiersze: [
    ["Odległość", `${Math.round(dj.km)} km`], ["Środek", NAZWA_SRODKA[dj.srodek]], ["Czas w jedną stronę", `${dj.minuty} min`],
    ["Koszt na trening (tam i z powrotem)", zl(kosztDojazdu(dj) * 2)], ["Zwrot od klubu", dj.zwrot ? `${dj.zwrot.toFixed(2).replace(".", ",")} zł/km` : "brak"],
    ["Spóźnienia", String(dj.spoznienia)],
  ] });
  const pf = o.portfel; const m = pf.mies[0];
  out.push({ kod: "pieniadze", tytul: "Portfel", ikona: "💰", wiersze: [
    ["Saldo", zl(pf.saldo)], ["Forma umowy z klubem", NAZWA_FORMY[pf.forma]],
    ...(pf.stypendium ? [["Stypendium sportowe gminy", `${zl(pf.stypendium)}/mies.`] as [string, string]] : []),
    ...(pf.premiaWygrana ? [["Premia za zwycięstwo", zl(pf.premiaWygrana)] as [string, string]] : []),
    ...(m ? [["Ten miesiąc: wpływy", zl(Object.values(m.przychody).reduce((a, x) => a + x, 0))], ["Ten miesiąc: wydatki", zl(Object.values(m.wydatki).reduce((a, x) => a + x, 0))]] as [string, string][] : []),
  ] });
  const md = o.media;
  out.push({ kod: "media", tytul: "Media i wyróżnienia", ikona: "📰", wiersze: [
    ["Artykuły", String(md.artykuly.length)], ["Jedenastki kolejki", String(md.jedenastki)], ["Zawodnik meczu (kibice)", String(md.zawodnikMeczu)],
    ["Wyróżnienia", o.wyroznienia.length ? o.wyroznienia.slice(0, 4).map((w) => `${w.nazwa} ${w.sezon} — ${w.kategoria} (${w.miejsce}. miejsce)`).join("; ") : "—"],
    ["Rekordy osobiste", `gole w meczu ${o.rekordy.goleMecz} · seria z golem ${o.rekordy.serieGol} · hat-tricki ${o.rekordy.hatTricki}`],
  ] });
  const l = o.lokalnie;
  out.push({ kod: "lokalnie", tytul: "Życie lokalne", ikona: "🎪", wiersze: [
    ["Wydarzenia", String(l.udzial.length)], ["Kampy dla dzieci", String(l.kampy)], ["Turnieje Orlików", String(l.turnieje)],
    ["Ostatnio", l.udzial.length ? l.udzial.slice(-3).map((u) => u.nazwa).join("; ") : "—"],
  ] });
  return out;
}

export interface WidokKlubuS { ks: KlubS | undefined; media: ReturnType<typeof mediaKlubu> | null; plebiscyty: WynikPlebiscytu[] }
/** Galeria Sław, rekordy, media, kalendarz, plebiscyty — dla klubu gracza (oba tryby). */
export function widokKlubuS(s: StanGry, klubId: string): WidokKlubuS {
  const st = odczytSmaczkow(s); const k = s.kluby[klubId];
  return { ks: st?.kluby[klubId], media: k ? st?.kluby[klubId]?.media ?? mediaKlubu(k) : null, plebiscyty: (st?.plebiscyty ?? []).filter((p) => p.klubId === klubId) };
}
export { klubS, czyKZ };
