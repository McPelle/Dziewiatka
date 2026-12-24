// Sparingi w trakcie sezonu (planowane w kalendarzu — KartaDnia):
// • ocena terminu: weekendy ligowe zablokowane, dzień po meczu tylko dla rezerwowych, przerwy reprezentacyjne (okna FIFA)
//   i przerwa zimowa oznaczone jako najlepsze terminy, lista wolnych dat na najbliższe tygodnie;
// • zaproszenie rozesłane do wielu klubów naraz (okolica / cały kraj / wszystkie kluby gry + zagraniczni — sąsiedzi zza
//   granicy, a w przerwach także dalsze kraje); odpowiedzi przychodzą po 1–4 dniach (zgody z warunkami, odmowy z powodem,
//   część klubów nie odpisuje), wybierasz jedną zgodę → sparing trafia do planu dnia;
// • mecz z rywalem zagranicznym to mecz międzynarodowy — klub zgłasza go do PZPN (formalność, opisana w UI).
// Wszystko deterministyczne z ziarna kariery (rngP), bez Math.random.
import { kalendarzSzczebla, dateKolejki, oknaFifa, poniedzialekTygodnia, rokJesieni, polowaLigi } from "../kalendarz";
import { kluczDnia, zaplanuj, type Aktywnosc } from "../planDnia";
import { odlegloscDrogowa } from "../../data/miasta";
import { KLUBY_ZAGR, SASIEDZI_WOJ } from "../generatorOkresuPrzygotowawczego/rywaleZagraniczni";
import type { Klub, StanGry } from "../types";
import { dzienGryP, intR, kolejekLigi, rngP, stanPoprawek, wiadomoscP, wybierzR } from "./stan";
import type { OdpowiedzSparingu, ZaproszenieSparingu } from "./typy";

export type ZasiegZaproszenia = "okolica" | "kraj" | "wszystkie";
export const ZASIEGI: [ZasiegZaproszenia, string, string][] = [
  ["okolica", "Okolica", "kluby do ok. 120 km, podobny szczebel"],
  ["kraj", "Cała Polska", "kluby z całego kraju, do 3 szczebli różnicy"],
  ["wszystkie", "Wszystkie kluby", "każdy klub w grze (wyżej notowani mogą żądać gaży)"],
];
const DZ = ["niedz.", "pon.", "wt.", "śr.", "czw.", "pt.", "sob."];
const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;
const dzien0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const dataZKlucza = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const opisDaty = (d: Date) => `${DZ[d.getDay()]} ${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`;

export interface OcenaTerminu { ok: boolean; etykieta: string; dobry?: boolean; przerwa?: "fifa" | "zima"; uwaga?: string }

function kalMojejLigi(s: StanGry) {
  const k = s.kluby[s.mojKlub]; const lg = s.ligi[(k?.poziom ?? 1) - 1];
  return { lg, kal: kalendarzSzczebla(lg?.nazwa ?? "", lg?.poziom ?? 1), n: kolejekLigi(s) };
}
/** Czy data wypada w oknie FIFA (przerwa reprezentacyjna). */
export function wOknieFifa(s: StanGry, d: Date): boolean { return oknaFifa(rokJesieni(s.sezon)).some(([a, b]) => d >= a && d <= b); }
/** Czy data wypada w przerwie zimowej ligi (między ostatnią kolejką jesieni a pierwszą wiosny). */
export function wPrzerwieZimowej(s: StanGry, d: Date): boolean {
  const { kal, n } = kalMojejLigi(s); const half = polowaLigi(s, undefined, n);
  const a = dateKolejki(s.sezon, n, half - 1, kal); a.setDate(a.getDate() + 2);
  const b = dateKolejki(s.sezon, n, half, kal); b.setDate(b.getDate() - 2);
  return d > a && d < b;
}

/** Ocena terminu sparingu w trakcie sezonu (kolizje z ligą, przerwy, inne sparingi). */
export function ocenaTerminu(s: StanGry, d: Date, dzis: Date): OcenaTerminu {
  const x = dzien0(d), t = dzien0(dzis);
  if (s.okres) return { ok: true, etykieta: "Okres przygotowawczy — sparingi umawiasz w planie przygotowań." };
  if (s.koniecSezonu) return { ok: false, etykieta: "Sezon zakończony — sparingi zagrasz w okresie przygotowawczym." };
  const dni = Math.round((x.getTime() - t.getTime()) / 864e5);
  if (dni < 2) return { ok: false, etykieta: "Za blisko — rywal potrzebuje co najmniej 2 dni na odpowiedź i organizację meczu." };
  const { kal, n } = kalMojejLigi(s);
  const fifa = !!kal.przerwyFifa && wOknieFifa(s, x);
  for (let k = Math.max(0, s.kolejka - 1); k < n; k++) {
    const dk = dateKolejki(s.sezon, n, k, kal); const pon = poniedzialekTygodnia(dk);
    const roz = Math.round((x.getTime() - dzien0(pon).getTime()) / 864e5);
    if (roz >= 4 && roz <= 6) return { ok: false, etykieta: `Weekend ligowy (${k + 1}. kolejka) — w piątek odprawa, w sobotę/niedzielę mecz.` };
    if (roz === 7) return { ok: true, etykieta: `Dzień po meczu ${k + 1}. kolejki`, uwaga: "Pierwszy skład po meczu odpoczywa — zagrają rezerwowi; rywale chętniej we wtorek–czwartek." };
    if (pon > x) break;
  }
  const blisko = Object.entries(s.planDni ?? {}).find(([kk, a]) => a.rodzaj === "sparing" && kk !== kluczDnia(x) && Math.abs(dataZKlucza(kk).getTime() - x.getTime()) <= 864e5 * 1.5);
  if (blisko) return { ok: false, etykieta: `Za blisko innego sparingu (${opisDaty(dataZKlucza(blisko[0]))}) — min. 2 dni przerwy.` };
  if (fifa) return { ok: true, dobry: true, przerwa: "fifa", etykieta: "Przerwa reprezentacyjna — liga pauzuje: najlepszy termin (także na rywala z zagranicy)." };
  if (wPrzerwieZimowej(s, x)) return { ok: true, dobry: true, przerwa: "zima", etykieta: "Przerwa zimowa — kluby szukają gier kontrolnych." };
  const dt = x.getDay();
  if (dt >= 2 && dt <= 4) return { ok: true, dobry: true, etykieta: "Termin w tygodniu (wt–czw) — standard sparingów w trakcie sezonu." };
  return { ok: true, etykieta: "Termin mniej dogodny dla rywali (poniedziałek/piątek)." };
}

/** Wolne, dogodne terminy na sparing w najbliższych `dni` dniach (do 14 pozycji). */
export function wolneTerminy(s: StanGry, dzis: Date, dni = 42): { data: Date; klucz: string; ocena: OcenaTerminu }[] {
  const out: { data: Date; klucz: string; ocena: OcenaTerminu }[] = [];
  for (let i = 2; i <= dni && out.length < 14; i++) {
    const d = dzien0(dzis); d.setDate(d.getDate() + i);
    const zajety = s.planDni?.[kluczDnia(d)]?.rodzaj === "sparing";
    const o = ocenaTerminu(s, d, dzis);
    if (o.ok && o.dobry && !zajety) out.push({ data: d, klucz: kluczDnia(d), ocena: o });
  }
  return out;
}

// ——— Rozesłanie zaproszeń i odpowiedzi ———
interface Kand { klub?: Klub; nazwa: string; kraj?: string; p: number; km: number }

function kandydaci(s: StanGry, zasieg: ZasiegZaproszenia, zagraniczni: boolean, przerwa: boolean): Kand[] {
  const moj = s.kluby[s.mojKlub]; const out: Kand[] = [];
  for (const k of Object.values(s.kluby)) {
    if (!k || k.id === moj.id || k.pozaLiga || k.wycofany || k.pozaPiramida) continue;
    const roz = Math.abs(k.poziom - moj.poziom);
    if (zasieg !== "wszystkie" && roz > (zasieg === "okolica" ? 4 : 3)) continue;
    if (zasieg === "okolica" && k.woj && moj.woj && k.woj !== moj.woj && roz > 1) continue; // szybki filtr przed liczeniem km
    const km = odlegloscDrogowa(moj.miasto, k.miasto, moj.woj, k.woj) || (k.woj === moj.woj ? 60 : 300);
    if (zasieg === "okolica" && km > 120) continue;
    out.push({ klub: k, nazwa: k.nazwa, p: k.poziom, km });
  }
  if (zagraniczni) {
    const sasiedzi = new Set(SASIEDZI_WOJ[moj.woj ?? ""] ?? []);
    for (const z of KLUBY_ZAGR) {
      const blisko = sasiedzi.has(z.kraj);
      if (!blisko && !przerwa) continue; // w tygodniu między kolejkami — tylko sąsiedzi zza granicy
      if (Math.abs(z.p - moj.poziom) > (blisko ? 1.6 : 1.2)) continue;
      out.push({ nazwa: z.n, kraj: z.kraj, p: z.p, km: blisko ? 180 : 900 });
    }
  }
  return out;
}

function odpowiedz(s: StanGry, zap: ZaproszenieSparingu, c: Kand, d: Date, przerwa: "fifa" | "zima" | undefined): OdpowiedzSparingu | null {
  const moj = s.kluby[s.mojKlub];
  const r = rngP(s, "sparingZapr", zap.id, c.klub?.id ?? c.nazwa);
  const roznica = moj.poziom - c.p; // >0: rywal wyżej notowany
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  const dzis = dzienGryP(s);
  const opozn = Math.min(Math.max(1, zap.dzienSparingu - dzis - 1), intR(r, 1, c.p <= 2 ? 4 : 3));
  const base = { klubId: c.klub?.id, nazwa: c.nazwa, kraj: c.kraj, p: c.p, dzien: dzis + opozn };
  // część klubów nie odpowiada wcale (szczególnie daleko / wysoko)
  if (r() < 0.25 + (c.km > 300 ? 0.2 : 0) + Math.max(0, roznica - 2) * 0.08) return null;
  let p = 0.62 - Math.max(0, roznica - 1) * 0.12 + Math.max(0, -roznica) * 0.06 - (c.km > 250 ? 0.22 : c.km > 120 ? 0.08 : 0) + (zap.uSiebie ? -0.04 : 0.06);
  let powod = "";
  if (c.klub) {
    const ichKal = kalendarzSzczebla(s.ligi[c.klub.poziom - 1]?.nazwa ?? "", c.klub.poziom);
    const ichPauza = przerwa === "zima" || (przerwa === "fifa" && !!ichKal.przerwyFifa);
    if (weekend && !ichPauza) { p *= 0.12; powod = "„W weekend gramy ligę — może w tygodniu?”"; }
    if (c.klub.poziom === moj.poziom && s.ligi[moj.poziom - 1]?.kluby.includes(c.klub.id)) { p *= 0.3; powod ||= "„Gramy ze sobą w lidze — nie chcemy odkrywać kart.”"; }
    if (ichPauza) p += 0.12;
  } else {
    p = (przerwa ? 0.45 : 0.3) - Math.max(0, roznica - 1) * 0.1 + (SASIEDZI_WOJ[moj.woj ?? ""]?.includes(c.kraj ?? "") ? 0.1 : 0);
    if (weekend && !przerwa) { p *= 0.2; powod = "„Weekend mamy zajęty meczem ligowym.”"; }
  }
  if (zap.graja === "pierwszy" && roznica <= -2) p += 0.05; // niżej notowani chcą zmierzyć się z pierwszym składem
  if (r() >= Math.max(0.04, Math.min(0.92, p))) {
    const pule = roznica >= 2 ? ["„Termin nam nie pasuje — mamy inne plany na gry kontrolne.”", "„Dziękujemy, w tym okresie nie gramy z niżej notowanymi.”"]
      : c.km > 200 ? [`„Za daleko na mecz w tygodniu (${Math.round(c.km)} km).”`, "„Koszty wyjazdu są dla nas za wysokie.”"]
      : ["„W tym tygodniu mamy pełny kalendarz.”", "„Trener chce w tym tygodniu mocno potrenować.”", "„Mamy kilku kontuzjowanych — nie zbierzemy składu.”", "„Szukamy raczej rywala z wyższej ligi.”"];
    return { ...base, ok: false, powod: powod || wybierzR(r, pule) };
  }
  // zgoda — ewentualna gaża dla wyżej notowanego (szczególnie u Ciebie) albo zwrot kosztów przejazdu dla gościa zagranicznego
  const gaza = roznica >= 2 ? Math.round([0, 0, 2000, 8000, 30000, 80000, 150000][Math.min(6, Math.floor(roznica))] * (c.p <= 2 ? 2 : 1) * (zap.uSiebie ? 1 : 0.5) / 100) * 100 : 0;
  const zwrot = !c.klub && zap.uSiebie ? Math.round(Math.max(800, 12000 / Math.pow(2, moj.poziom - 1)) / 100) * 100 : 0;
  const oplata = gaza + zwrot;
  const zgody = ["„Chętnie zagramy!”", "„Pasuje nam — do zobaczenia na boisku.”", "„Super, potrzebujemy takiego sprawdzianu.”", "„Zagramy, damy mieszany skład.”"];
  return { ...base, ok: true, oplata: oplata || undefined, powod: `${wybierzR(r, zgody)}${gaza ? ` Gaża ${zl(gaza)}.` : ""}${zwrot ? ` Prosimy o zwrot kosztów przejazdu (${zl(zwrot)}).` : ""}` };
}

/** Rozesłanie zaproszenia na sparing (dzień `d`) do wielu klubów. Zwraca tekst błędu albo null. */
export function rozeslijZaproszenia(s: StanGry, d: Date, dzis: Date, o: { uSiebie: boolean; graja: "rezerwowi" | "mieszany" | "pierwszy"; zasieg: ZasiegZaproszenia; zagraniczni: boolean }): string | null {
  const ocena = ocenaTerminu(s, d, dzis); if (!ocena.ok) return ocena.etykieta;
  if (s.okres) return "W okresie przygotowawczym sparingi umawiasz w planie przygotowań.";
  const st = stanPoprawek(s); const klucz = kluczDnia(d);
  const otwarte = st.zaproszenia.filter((z) => !z.zamkniete);
  if (otwarte.some((z) => z.data === klucz)) return "Na ten dzień zaproszenie już rozesłano — poczekaj na odpowiedzi.";
  if (otwarte.length >= 3) return "Masz już 3 otwarte zaproszenia — wybierz rywala albo zamknij któreś.";
  st.licznik++;
  const zap: ZaproszenieSparingu = { id: `zs${s.sezon}_${st.licznik}`, data: klucz, uSiebie: o.uSiebie, graja: o.graja, zasieg: o.zasieg, zagraniczni: o.zagraniczni, wyslano: dzienGryP(s), dzienSparingu: dzienGryP(s) + Math.round((dzien0(d).getTime() - dzien0(dzis).getTime()) / 864e5), odpowiedzi: [] };
  const kand = kandydaci(s, o.zasieg, o.zagraniczni, !!ocena.przerwa);
  const wszystkie = kand.map((c) => odpowiedz(s, zap, c, d, ocena.przerwa)).filter((x): x is OdpowiedzSparingu => !!x);
  const moj = s.kluby[s.mojKlub];
  // zgody: najciekawsze sportowo (podobny lub wyższy szczebel), maks. 15; odmowy z powodem: maks. 10; reszta — brak odpowiedzi
  const zgody = wszystkie.filter((x) => x.ok).sort((a, b) => Math.abs((a.p ?? 9) - moj.poziom + 0.5) - Math.abs((b.p ?? 9) - moj.poziom + 0.5)).slice(0, 15);
  const odmowy = wszystkie.filter((x) => !x.ok).slice(0, 10);
  zap.odpowiedzi = [...zgody, ...odmowy].sort((a, b) => a.dzien - b.dzien);
  zap.rozeslano = kand.length; zap.bezOdpowiedzi = kand.length - wszystkie.length;
  st.zaproszenia.push(zap); st.zaproszenia = st.zaproszenia.slice(-8);
  wiadomoscP(s, `📨 Zaproszenie na sparing (${opisDaty(d)}, ${o.uSiebie ? "u siebie" : "na wyjeździe"}) rozesłane do ${kand.length} klubów${o.zagraniczni ? " (także zagranicznych)" : ""}. Odpowiedzi w ciągu kilku dni.`);
  return null;
}

/** Odpowiedzi, które już nadeszły (UI). */
export function odpowiedziWidoczne(s: StanGry, zap: ZaproszenieSparingu): OdpowiedzSparingu[] {
  const dzis = dzienGryP(s); return zap.odpowiedzi.filter((o) => o.dzien <= dzis);
}
export function zaproszeniaOtwarte(s: StanGry): ZaproszenieSparingu[] { return stanPoprawek(s).zaproszenia.filter((z) => !z.zamkniete); }

/** Wybór rywala spośród zgód → sparing w planie dnia (gaża/zwrot kosztów z kasy). */
export function przyjmijOdpowiedz(s: StanGry, zapId: string, nazwa: string, dzis: Date): string | null {
  const zap = stanPoprawek(s).zaproszenia.find((z) => z.id === zapId); if (!zap || zap.zamkniete) return "Zaproszenie nieaktualne.";
  const o = odpowiedziWidoczne(s, zap).find((x) => x.nazwa === nazwa && x.ok); if (!o) return "Ten klub nie potwierdził udziału.";
  const moj = s.kluby[s.mojKlub]; const d = dataZKlucza(zap.data);
  if (o.oplata && moj.kasa < o.oplata) return `Brakuje pieniędzy na gażę/koszty (${zl(o.oplata)}).`;
  const a: Aktywnosc = { rodzaj: "sparing", rywal: o.nazwa, rywalId: o.klubId, uSiebie: zap.uSiebie, graja: zap.graja, oplata: o.oplata, ...(o.kraj ? { zagr: { kraj: o.kraj, p: o.p ?? moj.poziom } } : {}) };
  const b = zaplanuj(s, d, a, dzis); if (b) return b;
  if (o.oplata) moj.kasa -= o.oplata;
  zap.wybrany = o.nazwa; zap.zamkniete = true;
  wiadomoscP(s, `🤝 Umówiony sparing: ${o.nazwa}${o.kraj ? ` (${o.kraj})` : ""} — ${opisDaty(d)}, ${zap.uSiebie ? "u siebie" : "na wyjeździe"}${o.oplata ? `, koszt ${zl(o.oplata)}` : ""}.${o.kraj ? " Mecz międzynarodowy — klub zgłosił go do PZPN." : ""} Pozostałym klubom podziękowano.`);
  return null;
}
export function zamknijZaproszenie(s: StanGry, zapId: string): void { const z = stanPoprawek(s).zaproszenia.find((x) => x.id === zapId); if (z) z.zamkniete = true; }

/** Codziennie: ogłoszenie nadchodzących odpowiedzi, wygaszenie zaproszeń po terminie. */
export function dzienSparingow(s: StanGry): void {
  const dzis = dzienGryP(s);
  for (const z of stanPoprawek(s).zaproszenia) {
    if (z.zamkniete) continue;
    if (dzis >= z.dzienSparingu) { z.zamkniete = true; if (!z.wybrany) wiadomoscP(s, `📨 Zaproszenie na sparing (${opisDaty(dataZKlucza(z.data))}) wygasło — nie wybrano rywala.`); continue; }
    const nowe = z.odpowiedzi.filter((o) => o.dzien <= dzis && !o.ogloszona);
    if (!nowe.length) continue;
    for (const o of nowe) o.ogloszona = true;
    const tak = nowe.filter((o) => o.ok).length, nie = nowe.length - tak;
    wiadomoscP(s, `📨 Sparing ${opisDaty(dataZKlucza(z.data))}: nowe odpowiedzi — ${tak} zgód${nie ? `, ${nie} odmów` : ""}. Wybierz rywala w kalendarzu (karta dnia).`);
  }
}
