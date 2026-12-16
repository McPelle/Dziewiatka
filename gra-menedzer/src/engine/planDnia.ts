import { wynikLiveSparingu, zapiszRelacjeSparingu } from "./sparingRelacja";
// Planowanie dni w kalendarzu (jak w Football Managerze): w każdy dzień bez meczu możesz ustawić zajęcia drużyny —
// trening (temat + intensywność), regeneracja, dzień wolny, analiza wideo rywala, sparing w tygodniu, wyjazd
// integracyjny, spotkanie z zarządem, dzień otwarty dla kibiców, badania medyczne. Szablon tygodnia powiela plan.
import { los, losInt, szansa, wybierz } from "./losuj";
import { zgodaKibicow } from "./kibice";
import { sporzadzRaport } from "./skauting";
import { poziomSztabu } from "./sztab";
import { silaKlubu } from "./swiat";
import { odlegloscDrogowa } from "../data/miasta";
import { badaniaCalejKadry } from "./extranet";
import type { Intensywnosc, StanGry, Trening } from "./types";
import { sparingZagraniczny } from "./poprawkiGracza/sparingZagr";
import { obserwujTestowanych } from "./testy";
import { imieINazwisko } from "./odmiana";
import { czTer } from "./audyt2026/rodzaj";
import { ksieguj } from "./ksiegaFinansow/ksiega"; // łatka 1.6: kategorie księgi (wcześniej „Pozostałe”)
import { generatorTreninguAktywny } from "./generatorTreningu/rozliczenie"; // urazy treningowe liczy generator (na sesję)

export type RodzajAkt = "trening" | "regeneracja" | "wolne" | "wideo" | "sparing" | "integracja" | "zarzad" | "kibice" | "badania";
export interface Aktywnosc { rodzaj: RodzajAkt; fokus?: Trening; intens?: Intensywnosc; rywal?: string; rywalId?: string; uSiebie?: boolean; graja?: "rezerwowi" | "mieszany" | "pierwszy"; oplata?: number; /** rywal zagraniczny (poprawkiGracza/sparingi) */ zagr?: { kraj: string; p: number } }

export const KATALOG: Record<RodzajAkt, { nazwa: string; ikona: string; opis: string; koszt?: (s: StanGry) => number }> = {
  trening: { nazwa: "Trening", ikona: "🏋", opis: "Rozwój umiejętności wg tematu. Mocny = szybszy rozwój, ale zmęczenie i ryzyko urazu." },
  regeneracja: { nazwa: "Regeneracja / odnowa", ikona: "🧊", opis: "Basen, masaże, rozciąganie: kondycja w górę, mniejsze ryzyko urazów." },
  wolne: { nazwa: "Dzień wolny", ikona: "☕", opis: "Odpoczynek: kondycja i morale w górę, brak rozwoju." },
  wideo: { nazwa: "Analiza wideo rywala", ikona: "📺", opis: "Odprawa z nagraniami najbliższego rywala: lepsze przygotowanie taktyczne do meczu." },
  sparing: { nazwa: "Sparing w tygodniu", ikona: "🤝", opis: "Gra kontrolna dla rezerwowych i wracających po urazie: zgranie i forma, lekkie zmęczenie." },
  integracja: { nazwa: "Wyjazd integracyjny", ikona: "🎳", opis: "Kręgle, grill, paintball: morale i zgranie drużyny w górę.", koszt: (s) => [20000, 12000, 6000, 3000, 1500, 800, 500, 300, 200][Math.min(8, s.kluby[s.mojKlub].poziom - 1)] },
  zarzad: { nazwa: "Spotkanie z zarządem", ikona: "🤵", opis: "Rozmowa o celach i budżecie: przy dobrych wynikach zarząd ufa bardziej, przy złych — ostrzega." },
  kibice: { nazwa: "Dzień otwarty dla kibiców", ikona: "🎉", opis: "Autografy, trening otwarty, sklepik: zaufanie kibiców i drobny przychód." },
  badania: { nazwa: "Badania medyczne", ikona: "🩺", opis: "Testy wydolnościowe i profilaktyka: mniejsza podatność na urazy przez kilka tygodni. Odnawia orzeczenia lekarskie kadry (Extranet)." },
};
export const FOKUSY: [Trening, string][] = [["kondycja", "Kondycja"], ["zgranie", "Taktyka i zgranie"], ["stale", "Stałe fragmenty"], ["atak", "Atak"], ["obrona", "Obrona"], ["technika", "Technika"], ["ogolny", "Gra w małych grach"], ["wykonczenie", "Wykończenie"], ["szybkosc", "Szybkość"], ["bramkarski", "Bramkarze"]];
export const INTENSYWNOSCI: [Intensywnosc, string][] = [["lekki", "Lekka"], ["normalny", "Średnia"], ["intensywny", "Mocna"]];

export const kluczDnia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const planNa = (s: StanGry, d: Date): Aktywnosc | undefined => s.planDni?.[kluczDnia(d)];

export function zaplanuj(s: StanGry, d: Date, a: Aktywnosc | null, dzisiajData: Date): string | null {
  if (d < new Date(dzisiajData.getFullYear(), dzisiajData.getMonth(), dzisiajData.getDate())) return "Nie można planować przeszłości.";
  const k = kluczDnia(d);
  // odwołany/nadpisany sparing z gażą — klub rywala zwraca pieniądze
  const stary = s.planDni?.[k];
  const dzis = kluczDnia(dzisiajData) === k; // dzisiejszy sparing mógł się już odbyć — bez zwrotu
  const zwrot = () => { if (stary?.oplata && !dzis) { s.kluby[s.mojKlub].kasa += stary.oplata; stary.oplata = 0; } };
  if (!a) { zwrot(); if (s.planDni) delete s.planDni[k]; return null; }
  if (a.rodzaj === "kibice") {
    const mies = `${d.getFullYear()}-${d.getMonth()}`;
    if (Object.entries(s.planDni ?? {}).some(([kk, x]) => x.rodzaj === "kibice" && kk !== k && kk.startsWith(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`))) return "Dzień otwarty — najwyżej raz w miesiącu.";
    void mies;
  }
  if (stary !== a) zwrot();
  (s.planDni ??= {})[k] = a;
  { const graniczna = kluczDnia(new Date(dzisiajData.getFullYear(), dzisiajData.getMonth(), dzisiajData.getDate() - 14)); for (const kk of Object.keys(s.planDni)) if (kk < graniczna) delete s.planDni[kk]; } // stare dni z planu
  return null;
}
/** Powiel plan dnia na ten sam dzień tygodnia przez kolejne `tygodni` tygodni (szablon tygodnia). */
export function powielTygodniowo(s: StanGry, d: Date, tygodni: number) {
  const a = planNa(s, d); if (!a) return 0;
  if (a.rodzaj === "sparing" && (a.oplata || a.rywalId)) return 0; // sparing z konkretnym klubem umawia się osobno (rywal musi się zgodzić)
  if (a.rodzaj === "kibice") return 0; // dzień otwarty — najwyżej raz w miesiącu // sparing z gażą umawiasz osobno (rywal chce zapłaty za każdy mecz)
  let n = 0;
  for (let i = 1; i <= tygodni; i++) { const x = new Date(d); x.setDate(x.getDate() + i * 7); if (!s.planDni![kluczDnia(x)]) { s.planDni![kluczDnia(x)] = { ...a, oplata: undefined }; n++; } }
  return n;
}
export function opisAkt(a: Aktywnosc): string {
  const k = KATALOG[a.rodzaj];
  if (a.rodzaj === "trening") return `${k.ikona} Trening: ${FOKUSY.find(([f]) => f === a.fokus)?.[1] ?? "ogólny"} · ${INTENSYWNOSCI.find(([i]) => i === a.intens)?.[1] ?? "Średnia"}`;
  if (a.rodzaj === "sparing" && a.rywal) return `${k.ikona} Sparing: ${a.rywal}`;
  return `${k.ikona} ${k.nazwa}`;
}

/** Wykonanie zaplanowanej aktywności (dzień kalendarza). `trening` — funkcja treningu dnia z kalendarza. */
export function wykonajAktywnosc(s: StanGry, a: Aktywnosc, trening: () => string[]): string[] {
  const k = s.kluby[s.mojKlub];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const zdrowi = kadra.filter((z) => z.kontuzja === 0);
  const wp: string[] = [];
  switch (a.rodzaj) {
    case "trening": {
      const stFok = s.trening, stInt = s.treningIntensywnosc;
      s.trening = a.fokus ?? s.trening; s.treningIntensywnosc = a.intens ?? "normalny";
      const w = trening();
      s.trening = stFok; s.treningIntensywnosc = stInt;
      // intensywność: zmęczenie i ryzyko urazu na zajęciach
      const zm = a.intens === "intensywny" ? 5 : a.intens === "lekki" ? 0 : 2;
      for (const z of zdrowi) z.kondycja = Math.max(35, z.kondycja - zm);
      if (a.intens === "intensywny" && !generatorTreninguAktywny()) for (const z of zdrowi) if (szansa(0.008 * (z.podatnosc ?? 1))) { z.kontuzja = losInt(1, 2); w.push(`🤕 Mocny trening: ${imieINazwisko(z)} naciągnął mięsień — ${z.kontuzja} kol. przerwy.`); }
      if (a.intens === "lekki") w.push("Lekkie zajęcia — mniejszy przyrost, ale świeże nogi.");
      return w;
    }
    case "regeneracja":
      for (const z of kadra) z.kondycja = Math.min(100, z.kondycja + 10);
      for (const z of kadra) if (z.kontuzja > 0 && szansa(0.12)) z.kontuzja = Math.max(0, z.kontuzja - 1);
      return ["🧊 Odnowa biologiczna: kondycja całej kadry +10%.", "Fizjoterapeuci przyspieszyli powrót części kontuzjowanych."];
    case "wolne":
      for (const z of kadra) { z.kondycja = Math.min(100, z.kondycja + 7); z.morale = Math.min(100, z.morale + 2); }
      return ["☕ Dzień wolny: zawodnicy odpoczęli (kondycja +7%, morale +2)."];
    case "wideo": {
      s.motywacjaMeczu = Math.min(0.06, (s.motywacjaMeczu ?? 0) + 0.025);
      return ["📺 Analiza wideo rywala: drużyna zna jego słabe punkty i schematy — lepsze przygotowanie do najbliższego meczu."];
    }
    case "sparing": {
      if (a.zagr) return [...sparingZagraniczny(s, a), ...obserwujTestowanych(s, 1)]; // poprawkiGracza: rywal z zagranicy
      if (a.rywalId && s.kluby[a.rywalId]) return [...sparingZKlubem(s, a), ...obserwujTestowanych(s, 1)]; // testowani grają w sparingu — pełna obserwacja
      const graja = zdrowi.filter((z) => !s.taktyka.sklad.includes(z.id)).slice(0, 14);
      for (const z of graja) { z.forma = Math.min(5, z.forma + 0.4); z.kondycja = Math.max(45, z.kondycja - 6); z.zgranie = Math.min(100, (z.zgranie ?? 80) + 2); }
      const gs = losInt(0, 4), gr = losInt(0, 3);
      const strz = graja.filter((z) => z.poz !== "BR");
      return [`🤝 Sparing z ${a.rywal ?? "rywalem z niższej ligi"}: ${gs}:${gr}${gs && strz.length ? ` (gole: ${Array.from({ length: gs }, () => wybierz(strz).nazwisko).join(", ")})` : ""}.`, `Zagrali głównie rezerwowi (${graja.length}) — lepsza forma i zgranie, lekkie zmęczenie.`];
    }
    case "integracja": {
      const koszt = KATALOG.integracja.koszt!(s); k.kasa -= koszt; ksieguj(s, k.id, -koszt, "premie");
      for (const z of kadra) { z.morale = Math.min(100, z.morale + 5); z.zgranie = Math.min(100, (z.zgranie ?? 80) + 4); z.relacja = Math.min(100, (z.relacja ?? 60) + 2); }
      return [`🎳 Wyjazd integracyjny (${wybierz(["kręgle i pizza", "paintball", "grill nad jeziorem", "kajaki", "escape room"])}): morale +5, zgranie +4. Koszt ${koszt.toLocaleString("pl")} zł.`];
    }
    case "zarzad": {
      const liga = s.ligi[k.poziom - 1];
      const tab = liga ? [...liga.kluby] : [];
      void tab;
      const forma = (k.seria ?? 0);
      if (forma >= 0) { s.zarzad = Math.min(100, s.zarzad + 3); return ["🤵 Spotkanie z zarządem: prezes zadowolony z kierunku — zaufanie zarządu +3."]; }
      s.zarzad = Math.max(0, s.zarzad - 1); return ["🤵 Spotkanie z zarządem: prezes oczekuje poprawy wyników — „Liczymy na punkty w najbliższych meczach.”"];
    }
    case "kibice": {
      const przych = Math.round([30000, 15000, 8000, 4000, 2000, 1000, 600, 400, 300][Math.min(8, k.poziom - 1)] * (0.7 + Math.random() * 0.6));
      k.kasa += przych; ksieguj(s, k.id, przych, "dzienMeczowy"); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 4);
      return [`🎉 Dzień otwarty: kibice na treningu, autografy, zdjęcia, sklepik. Zaufanie kibiców +4, przychód ${przych.toLocaleString("pl")} zł.`];
    }
    case "badania":
      for (const z of kadra) z.podatnosc = Math.max(0.7, (z.podatnosc ?? 1) * 0.96);
      return ["🩺 Badania i profilaktyka: wykryto drobne przeciążenia, zalecono indywidualne ćwiczenia — mniejsze ryzyko urazów.", badaniaCalejKadry(s)].filter(Boolean); // + odnowienie orzeczeń w Extranecie
  }
  return wp;
}

// ——— Sparingi w trakcie sezonu z DOWOLNYM klubem gry ———
/** Odpowiedź klubu na propozycję sparingu w danym dniu: zgoda albo odmowa z powodem (terminarz, poziom, odległość, koszty). */
export function propozycjaSparingu(s: StanGry, rywalId: string, d: Date, uSiebie: boolean): { ok: boolean; powod: string; oplata: number } {
  const moj = s.kluby[s.mojKlub], r = s.kluby[rywalId];
  if (!r || r.id === moj.id) return { ok: false, powod: "Nie można zagrać z samym sobą.", oplata: 0 };
  const roznica = moj.poziom - r.poziom; // >0: rywal wyżej
  const km = odlegloscDrogowa(uSiebie ? r.miasto : moj.miasto, uSiebie ? moj.miasto : r.miasto) || 50;
  const dzien = d.getDay();
  // Kluby grają ligę w weekend — sparing w tygodniu (wt–czw) to norma, w weekend rzadko.
  if ((dzien === 0 || dzien === 6) && szansa(0.75)) return { ok: false, powod: `${r.nazwa}: „W weekend gramy ligę — może w tygodniu?”`, oplata: 0 };
  // Duże kluby grają z dużo niższymi tylko za opłatą (gaża) albo u siebie; mniejsze chętnie zagrają z wyżej notowanym.
  const oplata = roznica >= 2 ? Math.round([0, 0, 2000, 8000, 30000, 80000, 150000][Math.min(6, roznica)] * (r.poziom <= 2 ? 2 : 1) / 100) * 100 : 0;
  let p = 0.75 - Math.max(0, roznica - 1) * 0.12 + Math.max(0, -roznica) * 0.05 - (km > 250 ? 0.25 : km > 120 ? 0.1 : 0) + (uSiebie ? -0.05 : 0.05);
  if (r.poziom <= 1 && roznica >= 3) p -= 0.2;
  if (!szansa(Math.max(0.05, Math.min(0.95, p)))) {
    const pow = roznica >= 2 ? `${r.nazwa}: „Termin nam nie pasuje, mamy inne plany na gry kontrolne.”` : km > 120 ? `${r.nazwa}: „Za daleko na mecz w tygodniu (${Math.round(km)} km).”` : `${r.nazwa}: „W tym tygodniu mamy pełny kalendarz.”`;
    return { ok: false, powod: pow, oplata: 0 };
  }
  return { ok: true, powod: `${r.nazwa} ${czTer(r.nazwa, "przyjmuje", "przyjmują")} zaproszenie${oplata ? ` — gaża za przyjazd ${oplata.toLocaleString("pl")} zł` : ""} (${uSiebie ? "u Ciebie" : "na wyjeździe"}, ${Math.round(km)} km).`, oplata };
}
/** Rozegranie sparingu z prawdziwym klubem: wynik wg siły (rotacja składu), zgranie/forma, zmęczenie, rzadki uraz, wpływy/koszty. */
function sparingZKlubem(s: StanGry, a: Aktywnosc): string[] {
  const k = s.kluby[s.mojKlub], r = s.kluby[a.rywalId!];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0 && z.zawieszenie === 0);
  const pierwsi = new Set(s.taktyka.sklad);
  const graja = a.graja === "pierwszy" ? kadra.filter((z) => pierwsi.has(z.id)).concat(kadra.filter((z) => !pierwsi.has(z.id)).slice(0, 5))
    : a.graja === "mieszany" ? kadra.slice(0, 18) : kadra.filter((z) => !pierwsi.has(z.id)).concat(kadra.filter((z) => pierwsi.has(z.id)).slice(0, 3));
  const sm = silaKlubu(s, k.id) * (a.graja === "pierwszy" ? 1 : a.graja === "mieszany" ? 0.95 : 0.88);
  const sr = silaKlubu(s, r.id) * los(0.85, 1); // rywal też rotuje
  const dom = a.uSiebie !== false ? 0.15 : -0.1;
  const l = (x: number) => { let n = 0, p = Math.exp(-x), q = p, u = Math.random(); while (u > q && n < 10) { n++; p *= x / n; q += p; } return n; };
  const live = wynikLiveSparingu(s, r.id);
  const gm = live ? live[0] : l(Math.max(0.2, 1.4 * Math.exp((sm - sr) / 12 + dom))), gr = live ? live[1] : l(Math.max(0.2, 1.3 * Math.exp((sr - sm) / 12 - dom)));
  const wp: string[] = [`🤝 Sparing: ${a.uSiebie !== false ? `${k.nazwa} — ${r.nazwa}` : `${r.nazwa} — ${k.nazwa}`} ${a.uSiebie !== false ? `${gm}:${gr}` : `${gr}:${gm}`}`];
  const strz = graja.filter((z) => z.poz !== "BR");
  const strzelcy = gm && strz.length ? Array.from({ length: gm }, () => wybierz(strz).id) : [];
  if (strzelcy.length) wp.push(`⚽ Gole: ${strzelcy.map((id) => s.zawodnicy[id].nazwisko).join(", ")}`);
  if (live) wp.push("📺 Sparing obejrzany na żywo.");
  zapiszRelacjeSparingu(s, r.id, a.uSiebie !== false, gm, gr, strzelcy, "Sparing", graja.map((z) => z.id));
  for (const z of graja) {
    z.zgranie = Math.min(100, (z.zgranie ?? 70) + 2); z.forma = Math.max(-5, Math.min(5, z.forma + (gm > gr ? 0.4 : gm === gr ? 0.2 : -0.1)));
    z.kondycja = Math.max(45, z.kondycja - (a.graja === "pierwszy" ? 12 : 8));
    if (szansa(0.01)) { z.kontuzja = losInt(1, 2); wp.push(`🤕 ${imieINazwisko(z)} doznał urazu w sparingu (${z.kontuzja} kol.).`); }
  }
  // Pieniądze: gospodarz ma drobne wpływy z biletów, gość płaci za dojazd; gaża dla wyżej notowanego rywala.
  if (a.uSiebie !== false) { const wplyw = Math.round(Math.max(200, 20000 / Math.pow(2, k.poziom - 1)) * (r.poziom < k.poziom ? 1.6 : 1) / 100) * 100; k.kasa += wplyw; ksieguj(s, k.id, wplyw, "bilety"); wp.push(`🎟 Bilety na sparing: +${wplyw.toLocaleString("pl")} zł.`); }
  else { const koszt = Math.round((odlegloscDrogowa(k.miasto, r.miasto, k.woj, r.woj) || 60) * 6 / 10) * 10; k.kasa -= koszt; ksieguj(s, k.id, -koszt, "wyjazdy"); wp.push(`🚌 Wyjazd na sparing: −${koszt.toLocaleString("pl")} zł.`); }
  // Mecz przyjaźni: sparing z klubem, z którym kibice mają zgodę/układ — wspólna oprawa, wymiana szalików, kibice zadowoleni.
  { const zg = zgodaKibicow(s, k, r); if (zg) { s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2); if (a.uSiebie !== false) { const kw = Math.round(Math.max(300, 6000 / Math.pow(2, k.poziom - 1)) / 100) * 100; k.kasa += kw; ksieguj(s, k.id, kw, "bilety"); } wp.push(`🤝 Mecz przyjaźni (${zg}) — kibice obu klubów razem na trybunie, wymiana szalików i wspólna oprawa. Zaufanie kibiców w górę.`); } }
  // Wypatrzeni u rywala: 1–2 wyróżniających się zawodników trafia do raportów (z obserwacji na żywo — dokładniej niż „na oko").
  {
    const ich = r.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0).sort((x, y) => (y.umiej + (y.wiek <= 21 ? (y.potencjal - y.umiej) * 0.6 : 0) + los(-6, 6)) - (x.umiej + (x.wiek <= 21 ? (x.potencjal - x.umiej) * 0.6 : 0) + los(-6, 6)));
    const ile = szansa(0.5) ? 2 : 1, lvl = Math.max(1, poziomSztabu(s, "skaut"));
    s.raportySkauta ??= {};
    const wyr = ich.slice(0, ile);
    for (const z of wyr) s.raportySkauta[z.id] = sporzadzRaport(s, z, lvl, 1, (s.raportySkauta[z.id]?.obs ?? 0) + 1);
    if (wyr.length) wp.push(`👀 U rywala wyróżnili się: ${wyr.map((z) => `${imieINazwisko(z)} (${z.pozS ?? z.poz}, ${z.wiek} l.)`).join(", ")} — raport w Sztab → Raporty skautów (oferta / umowa wstępna).`);
  }
  wp.push(`Zagrali: ${a.graja === "pierwszy" ? "podstawowy skład" : a.graja === "mieszany" ? "skład mieszany (po połowie)" : "głównie rezerwowi"} (${graja.length} zawodników) — mecz nie liczy się do statystyk ligowych.`);
  return wp;
}
