// KRONIKA ŻYWEGO ŚWIATA (łatka 1.13) — media o tym, co kluby, zawodnicy i trenerzy AI robią sami, w OBU trybach (kariera
// menedżera i kariera zawodnika — wołane z engine/dzien.ts: dalejDzien i sezon.ts: nowySezon; ten sam świat, ta sama skrzynka).
// Nic tu się nie dzieje „na niby”: kronika tylko CZYTA to, co zrobiły istniejące moduły świata —
//   • transfery i wypożyczenia klubów AI w oknach (sezon.ts: rynekAI, wypozyczenieAI, wypożyczenia młodzieżowców, powroty
//     weteranów; okna wg szczebla — generatorRynku/okna, rynekTransferowy/przepisy) → rejestr transferów (rejestrTransferow.ts);
//   • karuzela trenerska (sezon.ts: trenerzyWTrakcie, data/trenerzy.ts: zwolnijTreneraAI / trenerzyNowySezon) → notatki stan.ts;
//   • urazy czołowych zawodników (engine/urazy.ts), rozwój młodych (sezon.ts: rozwój i spadek wiekowy), końce karier
//     (koniecKariery/swiat.ts: emeryturaSwiata) → notatki stan.ts.
// Wynik: raz w tygodniu „🌍 Żywy świat — …” w skrzynce (a w karierze zawodnika także w dzienniku), po przełomie sezonu
// „🌍 Żywy świat — lato …”. Deterministycznie (bez losowania).
import type { StanGry } from "../types";
import { wpisyTransferow, type TypTransferu, type WpisTransferu } from "../rejestrTransferow";
import { stanKroniki } from "./stan";
import { klubP, osobaZNapisuP, zZe } from "../generatorRozmow/odmiana"; // pkt 47: przypadki po przyimkach (LanguageTool)

export { stanKroniki, notujZmianeTrenera, notujEmeryture, type StanKroniki, type ZmianaTreneraK, type EmeryturaK } from "./stan";

/** Prefiks wiadomości kroniki (dziennik kariery zawodnika rozpoznaje po nim wpisy świata). */
export const PREFIKS_KRONIKI = "🌍 Żywy świat";
/** Typy z rejestru, które są ruchem między klubami (bez akademii, testów, naborów i końców umów). */
const RUCH: TypTransferu[] = ["kupno", "wypozyczenie", "wolny", "transfer", "zgoda", "wymiana", "klauzula", "ekwiwalent", "odkup"];
const POWOD: Record<string, string> = { wyniki: "po słabych wynikach", umowa: "koniec umowy", emerytura: "emerytura", zarzad: "decyzja zarządu" };

const kwota = (k?: number) => !k ? "" : k >= 1e6 ? ` za ${(Math.round(k / 1e5) / 10).toString().replace(".", ",")} mln zł` : k >= 1000 ? ` za ${Math.round(k / 1000)} tys. zł` : "";
const ile = (n: number, a: string, b: string, c: string) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;

/** Ruchy między klubami świata (bez klubu gracza — o nim mówią jego własne wiadomości). */
function ruchySwiata(s: StanGry, wpisy: WpisTransferu[]): WpisTransferu[] {
  const moj = s.kluby[s.mojKlub]?.nazwa;
  return wpisy.filter((w) => !!w.od && !!w.do && w.od !== w.do && w.od !== moj && w.do !== moj && RUCH.includes(w.t));
}
const poziomKlubu = (s: StanGry, nazwa?: string) => { for (const k of Object.values(s.kluby)) if (k.nazwa === nazwa) return k.poziom; return 99; };

/** Podsumowanie żywego świata w sezonie (tester, ekran „Świat”): ruchy klubów AI wg okna, karuzela trenerska, końce karier. */
export function przegladSwiata(s: StanGry, sezon = s.sezon) {
  const r = ruchySwiata(s, wpisyTransferow(s).filter((w) => w.s === sezon));
  const k = stanKroniki(s);
  return {
    transferyLato: r.filter((w) => w.o === "L" && w.t !== "wypozyczenie").length,
    transferyZima: r.filter((w) => w.o === "Z" && w.t !== "wypozyczenie").length,
    wypozyczeniaLato: r.filter((w) => w.o === "L" && w.t === "wypozyczenie").length,
    wypozyczeniaZima: r.filter((w) => w.o === "Z" && w.t === "wypozyczenie").length,
    wTrakcieSezonu: r.filter((w) => /kolejka/.test(w.d ?? "")).length,
    zmianyTrenerow: k.trenerzy.filter((t) => t.s === sezon),
    emerytury: k.emerytury.filter((e) => e.s === sezon || e.s === sezon + 1),
    wydania: k.wydania,
  };
}

/** Czołowi zawodnicy świata (urazy w kronice): najlepsi z dwóch najwyższych szczebli. */
function czolowi(s: StanGry) {
  return Object.values(s.zawodnicy).filter((z) => z.klubId && z.klubId !== s.mojKlub && (s.kluby[z.klubId]?.poziom ?? 9) <= 2).sort((a, b) => b.umiej - a.umiej || a.id.localeCompare(b.id)).slice(0, 40);
}

/** Przegląd tygodnia (dalejDzien, oba tryby). Zwraca tekst wysłanej wiadomości albo null (nic się nie wydarzyło / nie czas). */
export function kronikaDnia(s: StanGry): string | null {
  const k = stanKroniki(s); const dzis = s.licznikDni ?? 0;
  const wszystkie = wpisyTransferow(s);
  if (k.tr < 0 || k.tr > wszystkie.length) { k.tr = wszystkie.length; k.dzien = dzis; k.urazy = czolowi(s).filter((z) => z.kontuzja > 0).map((z) => z.id); return null; }
  if (dzis - k.dzien < 7 || s.koniecSezonu) return null;
  const nowe = ruchySwiata(s, wszystkie.slice(k.tr));
  const trenerzy = k.trenerzy.filter((t) => t.l > k.dzien && t.l <= dzis);
  const czol = czolowi(s); const ranni = czol.filter((z) => z.kontuzja > 0 && !k.urazy.includes(z.id));
  k.tr = wszystkie.length; k.dzien = dzis; k.urazy = czol.filter((z) => z.kontuzja > 0).map((z) => z.id);
  if (!nowe.length && !trenerzy.length && !ranni.length) return null;
  const czesci: string[] = [];
  const miasto = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k.miasto]));
  const klubD = (n: string) => klubP(n, miasto.get(n), "D", false) ?? n; // „z Górnika Łęczna do Sokoła Kleczew”
  if (nowe.length) {
    const wyp = nowe.filter((w) => w.t === "wypozyczenie").length, tr = nowe.length - wyp;
    const glosne = [...nowe].sort((a, b) => poziomKlubu(s, a.do) - poziomKlubu(s, b.do) || (b.k ?? 0) - (a.k ?? 0) || b.u - a.u || a.z.localeCompare(b.z)).slice(0, 3);
    czesci.push(`${[tr ? ile(tr, "transfer", "transfery", "transferów") : "", wyp ? ile(wyp, "wypożyczenie", "wypożyczenia", "wypożyczeń") : ""].filter(Boolean).join(" i ")} między klubami. ${glosne.map((w) => { const od = klubD(w.od!), dd = klubD(w.do!); return `${w.n} (${w.p}, ${w.w} l.) ${zZe(od)} ${od} do ${dd}${w.t === "wypozyczenie" ? " — wypożyczenie" : kwota(w.k)}`; }).join("; ")}.`);
  }
  if (trenerzy.length) czesci.push(`Ławki trenerskie: ${trenerzy.slice(0, 3).map((t) => `${t.klub} — ${t.nowy} zastępuje ${osobaZNapisuP(t.stary, "B")} (${POWOD[t.powod] ?? "zmiana"})`).join("; ")}.`);
  if (ranni.length) czesci.push(`Urazy: ${ranni.slice(0, 3).map((z) => `${z.imie} ${z.nazwisko} (${s.kluby[z.klubId!]?.nazwa ?? "—"}) — przerwa ok. ${ile(Math.max(1, z.kontuzja), "tydzień", "tygodnie", "tygodni")}`).join("; ")}.`);
  const tekst = `${PREFIKS_KRONIKI} — przegląd tygodnia: ${czesci.join(" ")}`;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  k.wydania++;
  return tekst;
}

/** Przełom sezonu (sezon.ts: nowySezon — po awansach, spadkach, emeryturach i nowych terminarzach): końce karier, rozwój
 *  młodych, karuzela trenerska minionego sezonu. Zapamiętuje młodych na start nowego sezonu. */
export function kronikaSezonu(s: StanGry): string | null {
  const k = stanKroniki(s); const stary = s.sezon - 1;
  const czesci: string[] = [];
  const em = k.emerytury.filter((e) => e.s === s.sezon || e.s === stary);
  if (em.length) {
    const znani = [...em].sort((a, b) => a.poziom - b.poziom || b.wiek - a.wiek || a.n.localeCompare(b.n)).slice(0, 3);
    czesci.push(`Karierę kończy ${ile(em.length, "zawodnik", "zawodników", "zawodników")}, m.in. ${znani.map((e) => `${e.n} (${e.wiek} l., ${e.klub})`).join(", ")}.`);
  }
  if (k.ovr0 && k.ovr0.sezon === stary) {
    const wzrost = Object.entries(k.ovr0.m).map(([id, o]) => ({ z: s.zawodnicy[id], d: (s.zawodnicy[id]?.umiej ?? o) - o })).filter((x) => x.z && x.d >= 2).sort((a, b) => b.d - a.d || a.z.id.localeCompare(b.z.id)).slice(0, 3);
    if (wzrost.length) czesci.push(`Najszybciej rozwijają się: ${wzrost.map((x) => `${x.z.imie} ${x.z.nazwisko} (${x.z.wiek} l., ${x.z.klubId ? s.kluby[x.z.klubId]?.nazwa ?? "bez klubu" : "bez klubu"}, +${Math.round(x.d)})`).join(", ")}.`);
  }
  const tr = k.trenerzy.filter((t) => t.s === stary || t.s === s.sezon);
  if (tr.length) czesci.push(`Karuzela trenerska: ${ile(tr.length, "zmiana", "zmiany", "zmian")} na ławkach (${tr.filter((t) => t.powod === "wyniki").length} za wyniki).`);
  // młodzi na start nowego sezonu (do rozwoju w następnym podsumowaniu)
  const mlodzi = Object.values(s.zawodnicy).filter((z) => z.klubId && z.wiek <= 21 && (s.kluby[z.klubId]?.poziom ?? 9) <= 3).sort((a, b) => b.potencjal - a.potencjal || a.id.localeCompare(b.id)).slice(0, 60);
  k.ovr0 = { sezon: s.sezon, m: Object.fromEntries(mlodzi.map((z) => [z.id, Math.round(z.umiej * 10) / 10])) };
  k.tr = -1; // nowy sezon: przegląd tygodnia startuje od bieżącego stanu rejestru
  if (!czesci.length) return null;
  const tekst = `${PREFIKS_KRONIKI} — lato ${s.sezon}: ${czesci.join(" ")}`;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst, wazna: true });
  k.wydania++;
  return tekst;
}

