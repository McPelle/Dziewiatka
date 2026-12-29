import { wplywStylu } from "./kreatorMenedzera";
import { wynikLiveSparingu, zapiszRelacjeSparingu } from "./sparingRelacja";
import { ksieguj } from "./ksiegaFinansow/ksiega";
import { uzupelnijNumery } from "./swiat";
// Okresy przygotowawcze: LATO (po sezonie) i ZIMA (po rundzie jesiennej) — urlop, przygotowania, sparingi, obozy, mecze testowe.
// Długości zależą od szczebla (KALENDARZ_SZCZEBLI w kalendarz.ts). Urlop można skrócić (dłuższe przygotowania, ale zawodnicy
// niezadowoleni). Obozy tylko w okresie przygotowawczym. Sparingi: kluby z różnych lig, zagraniczne, a w klasach B–okręgowej
// także ekipy orlikowe / „znajomych" (wyróżnieni do pozyskania za darmo); mecze testowe (nabór wolnych zawodników).
import { los, losInt, poisson, szansa, tasuj, wybierz, zl } from "./losuj";
import { zlozOferte } from "./transfery";
import { autoSklad, silaSkladu } from "./mecz";
import { kontekstTreningu, rozwojPrzygotowanAI, rozwojTreningowy } from "./sezon";
import { blokadaZgloszenia } from "./kadryLimity/zgloszenie";
import { generujKariere, kontraktTyp, dlugoscKontraktu, nowyZawodnik, pensjaDla, przejscieDoKlubu, KADRA } from "./swiat";
import { okresyDlaPoziomu } from "./kalendarz";
import { ostatniKlub, zapiszTransfer } from "./rejestrTransferow";
import { mozeTesty, obserwujTestowanych, odswiezRynekTestow, wezNaTesty, odrzucKandydata as odrzucNaTesty } from "./testy";
import type { StanGry, Zawodnik } from "./types";
import { wazeniePoUrlopie } from "./budowaGra";
import { um } from "./umiejetnosci";
import { opisAkt, planNa, wykonajAktywnosc } from "./planDnia";
import { rozwinAtrybuty } from "./atrybuty";
import { generatorTreninguAktywny, opisDniaPrzygotowan } from "./generatorTreningu/rozliczenie";
import { dataDniaOkresu, dzienPrzygotowanGen, dzienUrlopuGen, genOkresu, odwolanieSparingu, profilObozu, propozycja, sprawdzTerminSparingu, wpisDziennika, wybierzObozGen, zakonczOkresGen } from "./generatorOkresuPrzygotowawczego/gra";
import { opisZmian, widowniaSparingu } from "./generatorOkresuPrzygotowawczego/sparingi";
import { rng as rngOkresu, ziarnoKariery } from "./generatorOkresuPrzygotowawczego/los";
import type { StanOkresuGen, TypSparingu } from "./generatorOkresuPrzygotowawczego/typy";
import { imieINazwisko, zKlubem } from "./odmiana";
import { kondycjaWOkresie, zaliczDzienObozu } from "./generatorOkresuPrzygotowawczego/przygotowanie";

export type FazaOkresu = "urlop" | "przygotowania";
export interface Sparing {
  dzien: number; rywal: string; typ: TypSparingu; wynik?: string; wyroznieni?: string[];
  // generator okresu przygotowawczego (opcjonalne — stare zapisy bez nich)
  rywalId?: string; poziom?: number; kraj?: string; format?: string; miejsce?: string; uSiebie?: boolean; naObozie?: boolean;
  widzowie?: number; transmisja?: boolean; dwaSklady?: boolean; odwolany?: string; zmiany?: string; opisWidowni?: string;
}
export interface Okres {
  rodzaj: "lato" | "zima"; faza: FazaOkresu; dzien: number; dniUrlopu: number; dniPrzygotowan: number; start: string;
  oboz?: { id: string; od: number; dni: number }; sparingi: Sparing[]; skroconyUrlop?: number; kandydaci?: string[];
  najwczesniej?: string; // G136: pierwszy dzień po starym sezonie (lato) — ramy okresu klubu gracza liczone od niego (stare zapisy: brak)
  gen?: StanOkresuGen; // generator okresu przygotowawczego (engine/generatorOkresuPrzygotowawczego) — tworzony leniwie
}

export const OBOZY_PRZYG = [
  { id: "wlasne", nazwa: "Zgrupowanie na własnych obiektach", dni: 5, kosztF: 0, rozwoj: 0.15, zgranie: 2, kondycja: 1, morale: 0, opis: "Tanio, na miejscu — praca nad zgraniem, bez rewelacji." },
  { id: "morze", nazwa: "Obóz krajowy nad morzem", dni: 7, kosztF: 0.08, rozwoj: 0.25, zgranie: 3, kondycja: 1.5, morale: 1, opis: "Dobry balans: wydolność, zgranie, integracja." },
  { id: "gory", nazwa: "Obóz kondycyjny w górach", dni: 8, kosztF: 0.11, rozwoj: 0.3, zgranie: 2, kondycja: 2.5, morale: 0, opis: "Ciężka praca — najlepsza kondycja na sezon, zawodnicy narzekają na wysiłek." },
  { id: "zagr", nazwa: "Obóz zagraniczny (Turcja / Hiszpania)", dni: 10, kosztF: 0.25, rozwoj: 0.4, zgranie: 4, kondycja: 2, morale: 2, opis: "Najdroższy — ciepło, idealne boiska, sparingi z zagranicznymi rywalami. Zimą — ogromna przewaga." },
] as const;

const ZAGRANICZNI = ["FK Teplice", "Baník Ostrawa B", "MFK Karviná", "Spartak Trnawa B", "FK Sūduva", "Žalgiris Kowno B", "Energie Cottbus II", "Hansa Rostock II", "FC Erzgebirge Aue II", "Dynamo Kijów U-21", "Antalyaspor B", "Alanyaspor U-21", "CD Marbella", "UD Ibiza B", "SK Poprad", "FK Senica", "Tatran Prešov", "1. FC Slovácko B"];
const ORLIKOWE = ["Orlik Team", "Ekipa znajomych z osiedla", "Szóstka Orlikowa", "Podwórkowi All-Stars", "Liga Szóstek — wybrańcy", "Dzikie Orły (orlik)", "Oldboje i przyjaciele", "Drużyna z hali sportowej"];
const DNI = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];

/** Czy w tej klasie dostępne są sparingi z ekipami orlikowymi i mecze testowe (klasa B → V liga / okręgowa). */
export function niskiSzczebel(s: StanGry): boolean {
  const n = (s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa ?? "").toLowerCase();
  return /klasa (a|b|c)|okręgow|v liga/.test(n) && !/iv liga/.test(n);
}
/** Mecze testowe i zawodnicy na testach: klasa B → IV liga (w III lidze i wyżej się tego nie praktykuje). */
export function testySzczebel(s: StanGry): boolean { return (s.kluby[s.mojKlub]?.poziom ?? 1) >= 5; }
/** G136: `ostatniDzien` — ostatni dzień starego sezonu (lato po przełomie): okres rusza najwcześniej dzień później
 *  (krótszy urlop / przygotowania, start ligi bez zmian — kalendarz.okresyDlaPoziomu). */
export function rozpocznijOkres(s: StanGry, rodzaj: "lato" | "zima", ostatniDzien?: Date) {
  const najw = rodzaj === "lato" && ostatniDzien ? new Date(ostatniDzien.getFullYear(), ostatniDzien.getMonth(), ostatniDzien.getDate() + 1) : undefined;
  const o = okresyDlaPoziomu(s, s.kluby[s.mojKlub].poziom, rodzaj, najw);
  s.okres = { rodzaj, faza: "urlop", dzien: 0, dniUrlopu: o.urlop, dniPrzygotowan: o.przygotowania, start: o.start.toISOString(), sparingi: [] };
  if (najw) s.okres.najwczesniej = najw.toISOString(); // terminy generatora okresu (urlop, badania) z tych samych ram
  for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.min(100, z.kondycja + 10); }
}
export function dataOkresu(s: StanGry, dzien?: number): Date {
  const o = s.okres!; const d = new Date(o.start); d.setDate(d.getDate() + (dzien ?? o.dzien)); return d;
}
export const nazwaDnia = (d: Date) => DNI[(d.getDay() + 6) % 7];
export function dniRazem(o: Okres) { return o.dniUrlopu + o.dniPrzygotowan; }

/** Skrócenie urlopu o `dni` (max połowa): dłuższe przygotowania, ale zawodnicy niezadowoleni (morale, relacja z trenerem). */
export function skrocUrlop(s: StanGry, dni: number): string | null {
  const o = s.okres; if (!o || o.faza !== "urlop") return "Urlop już się skończył.";
  const max = Math.floor(o.dniUrlopu / 2) - (o.skroconyUrlop ?? 0);
  const d = Math.min(dni, max);
  if (d <= 0) return "Nie można bardziej skrócić urlopu (maksymalnie o połowę).";
  o.dniUrlopu -= d; o.dniPrzygotowan += d; o.skroconyUrlop = (o.skroconyUrlop ?? 0) + d;
  for (const id of s.kluby[s.mojKlub].zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const kara = d * (z.cechy?.includes("profesjonalista") ? 0.3 : z.wiek >= 30 ? 1 : 0.7);
    z.morale = Math.max(0, z.morale - kara); z.relacja = Math.max(0, (z.relacja ?? 60) - d * 0.5);
  }
  return null;
}
/** Wybór obozu (jeden na okres przygotowawczy). */
export function wybierzOboz(s: StanGry, id: string): string | null {
  const o = s.okres; if (!o) return "Obozy tylko w okresie przygotowawczym.";
  if (o.oboz) return "Obóz już zaplanowany w tym okresie.";
  if (id.startsWith("gen:")) return wybierzObozGen(s, id); // oferty z generatora (miejsca, koszty, terminy)
  const ob = OBOZY_PRZYG.find((x) => x.id === id)!;
  const k = s.kluby[s.mojKlub];
  const koszt = kosztObozuPrzyg(s, id);
  if (k.kasa < koszt) return `Brakuje ${zl(koszt - k.kasa)}.`;
  const od = Math.max(o.dzien + 1, o.dniUrlopu + 3);
  if (od + ob.dni > dniRazem(o)) return "Za mało dni do końca przygotowań na ten obóz.";
  k.kasa -= koszt; ksieguj(s, k.id, -koszt, "wyjazdy"); // księga (1.4.2): obóz przygotowawczy
  o.oboz = { id, od, dni: ob.dni };
  return null;
}
export function kosztObozuPrzyg(s: StanGry, id: string): number {
  const ob = OBOZY_PRZYG.find((x) => x.id === id)!;
  const k = s.kluby[s.mojKlub];
  const baza = [8_000_000, 2_000_000, 600_000, 200_000, 80_000, 35_000, 15_000, 7_000, 3_000][Math.min(8, k.poziom - 1)];
  return Math.round((baza * ob.kosztF) / 100) * 100;
}
/** Propozycje rywali sparingowych (różne typy). */
export function rywaleSparingowi(s: StanGry): { nazwa: string; typ: Sparing["typ"]; opis: string; propozycjaId?: string; dzien?: number; od?: "rywal" | "klub"; format?: string; miejsce?: string }[] {
  const k = s.kluby[s.mojKlub];
  const g = s.okres ? genOkresu(s) : null;
  if (g) { // generator: realni rywale (kraj, rezerwy, juniorzy, zagraniczni na obozie / przy granicy) z terminami bez kolizji
    const out: ReturnType<typeof rywaleSparingowi> = g.propozycje.map((p) => ({ nazwa: p.rywal, typ: p.typ, opis: p.opis, propozycjaId: p.id, dzien: p.dzien, od: p.od, format: p.format, miejsce: p.miejsce }));
    if (niskiSzczebel(s)) out.push(...tasuj(ORLIKOWE).slice(0, 2).map((n) => ({ nazwa: n, typ: "orlik" as const, opis: "15–16 chłopaków spoza lig — wyróżnionych można pozyskać" })));
    if (testySzczebel(s)) out.push({ nazwa: "Mecz testowy — nabór wolnych zawodników", typ: "test", opis: "ok. 22 zawodników bez klubu; wybierasz, kogo podpisać (za darmo)" });
    return out;
  }
  const pula = Object.values(s.kluby).filter((x) => !x.pozaLiga && !x.pozaPiramida && x.id !== k.id && Math.abs(x.poziom - k.poziom) <= 2);
  const out: { nazwa: string; typ: Sparing["typ"]; opis: string }[] = tasuj(pula).slice(0, 5).map((x) => ({ nazwa: x.nazwa, typ: "klub", opis: s.ligi[x.poziom - 1]?.nazwa ?? "" }));
  out.push(...tasuj(ZAGRANICZNI).slice(0, 2).map((n) => ({ nazwa: n, typ: "zagraniczny" as const, opis: "rywal zagraniczny" })));
  if (niskiSzczebel(s)) out.push(...tasuj(ORLIKOWE).slice(0, 2).map((n) => ({ nazwa: n, typ: "orlik" as const, opis: "15–16 chłopaków spoza lig — wyróżnionych można pozyskać" })));
  if (testySzczebel(s)) out.push({ nazwa: "Mecz testowy — nabór wolnych zawodników", typ: "test", opis: "ok. 22 zawodników bez klubu; wybierasz, kogo podpisać (za darmo)" });
  return out;
}
export function zaplanujSparing(s: StanGry, rywal: string, typ: Sparing["typ"], dzien: number, extra: Partial<Sparing> = {}): string | null {
  const o = s.okres; if (!o) return "Sparingi planujesz w okresie przygotowawczym.";
  if (dzien < o.dniUrlopu) return "W trakcie urlopu nie gramy sparingów.";
  if (o.sparingi.some((x) => Math.abs(x.dzien - dzien) < 2 && !x.odwolany)) return "Za blisko innego sparingu (min. 2 dni przerwy).";
  if (dzien >= dniRazem(o)) return "Ten termin wypada już po okresie przygotowawczym.";
  const k = s.kluby[s.mojKlub];
  const rk = extra.rywalId ? s.kluby[extra.rywalId] : Object.values(s.kluby).find((x) => x.nazwa === rywal && x.id !== k.id);
  const blad = sprawdzTerminSparingu(s, dzien, rk?.id); if (blad) return blad;
  const g = genOkresu(s); const naObozie = !!g?.oboz?.dni && dzien >= g.oboz.od && dzien < g.oboz.od + g.oboz.dni;
  const r = rngOkresu(ziarnoKariery(s), "sparing", s.sezon, o.rodzaj, dzien, rywal);
  const uSiebie = extra.uSiebie ?? (!naObozie && r() < 0.5);
  const wid = widowniaSparingu(k.poziom, r, naObozie, o.rodzaj === "zima");
  const sp: Sparing = { dzien, rywal, typ, rywalId: rk?.id, poziom: rk?.poziom, naObozie, uSiebie, format: extra.format ?? (k.poziom <= 3 ? "2×45 min" : "2×45 min"), zmiany: opisZmian(k.poziom),
    miejsce: extra.miejsce ?? (naObozie ? `boisko przy hotelu (${g?.oboz?.miasto})` : uSiebie ? "u siebie" : `na wyjeździe${rk ? ` (${rk.miasto})` : ""}`), widzowie: uSiebie || naObozie ? wid.widzowie : undefined, transmisja: wid.transmisja, opisWidowni: wid.opis, ...extra };
  o.sparingi.push(sp);
  if (g) wpisDziennika(s, "🤝", `Umówiony sparing: ${rywal} — ${nazwaDnia(dataOkresu(s, dzien)).toLowerCase()} ${dataDniaOkresu(o, dzien).getDate()}.${String(dataDniaOkresu(o, dzien).getMonth() + 1).padStart(2, "0")}, ${sp.miejsce}, ${sp.format}.`, "sparing");
  o.sparingi.sort((a, b) => a.dzien - b.dzien);
  return null;
}

/** Przyjęcie propozycji sparingu z generatora (rywal, termin, format, miejsce). */
export function akceptujPropozycjeSparingu(s: StanGry, id: string): string | null {
  const p = propozycja(s, id); if (!p) return "Propozycja nieaktualna.";
  const b = zaplanujSparing(s, p.rywal, p.typ, p.dzien, { rywalId: p.rywalId, poziom: p.poziom, kraj: p.kraj, format: p.format, miejsce: p.miejsce, uSiebie: p.uSiebie, dwaSklady: p.dwaSklady });
  const g = genOkresu(s); if (!b && g) g.propozycje = g.propozycje.filter((x) => x.id !== id && x.dzien !== p.dzien);
  return b;
}
/** Trener AI planuje sparingi okresu przygotowawczego (kariera zawodnika: klub gracza prowadzi trener AI). Te same propozycje,
 *  terminy i reguły co u menedżera (rywaleSparingowi → akceptujPropozycjeSparingu / zaplanujSparing); różni się tylko to, kto
 *  wybiera. Liczba sparingów jak w planach klubów AI: niższe szczeble mniej. Zwraca liczbę nowych sparingów. */
export function planujSparingiTreneraAI(s: StanGry): number {
  const o = s.okres; if (!o) return 0;
  const cel = niskiSzczebel(s) ? 3 : 5;
  let n = 0;
  const ile = () => o.sparingi.filter((x) => !x.odwolany).length;
  for (const p of rywaleSparingowi(s)) {
    if (ile() >= cel) break;
    if (p.typ === "orlik" || p.typ === "test") continue;
    if (p.propozycjaId) { if (!akceptujPropozycjeSparingu(s, p.propozycjaId)) n++; continue; }
    for (let d = Math.max(o.dzien + 2, o.dniUrlopu + 3); d < dniRazem(o) - 1; d += 3) if (!zaplanujSparing(s, p.nazwa, p.typ, d)) { n++; break; }
  }
  return n;
}
/** Odwołanie zaplanowanego sparingu (przed jego terminem). */
export function odwolajSparing(s: StanGry, dzien: number): string | null {
  const o = s.okres; const sp = o?.sparingi.find((x) => x.dzien === dzien && !x.wynik && !x.odwolany); if (!o || !sp) return "Brak takiego sparingu.";
  if (dzien <= o.dzien) return "Za późno — rywal już przyjechał.";
  sp.odwolany = "odwołany przez nas"; if (genOkresu(s)) wpisDziennika(s, "❌", `Odwołany sparing ${zKlubem(sp.rywal)}.`, "sparing");
  return null;
}

/** Rozegranie sparingu (bez wpływu na tabele i statystyki): zgranie/forma, zmęczenie, rzadko uraz; orlik/test — kandydaci do pozyskania. */
function rozegrajSparing(s: StanGry, sp: Sparing): string[] {
  const k = s.kluby[s.mojKlub];
  const sklad = autoSklad(s, k.id, s.taktyka.formacja);
  const sila = silaSkladu(s, sklad, s.taktyka.formacja);
  const moja = (sila.atak + sila.obrona) / 2;
  const ryw = sp.poziom != null && sp.typ !== "orlik" && sp.typ !== "test" ? moja + (k.poziom - sp.poziom) * 4 + los(-3, 3) // generator: poziom rywala (także zagraniczni, rezerwy, juniorzy)
    : sp.typ === "zagraniczny" ? moja + los(-4, 8) : sp.typ === "orlik" ? moja - los(4, 14) : sp.typ === "test" ? moja - los(8, 16)
    : (() => { const r = Object.values(s.kluby).find((x) => x.nazwa === sp.rywal); return r ? moja + (k.poziom - r.poziom) * 4 + los(-3, 3) : moja; })();
  const rk = Object.values(s.kluby).find((x) => x.nazwa === sp.rywal && x.id !== k.id);
  const live = rk ? wynikLiveSparingu(s, rk.id) : null;
  const gd = live ? live[0] : poisson(Math.max(0.3, 1.4 * Math.exp((moja - ryw) / 12))), gg = live ? live[1] : poisson(Math.max(0.2, 1.3 * Math.exp((ryw - moja) / 12)));
  if (rk) { const pole = sklad.filter((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR"); zapiszRelacjeSparingu(s, rk.id, true, gd, gg, Array.from({ length: gd }, () => wybierz(pole)), sp.typ === "zagraniczny" ? "Sparing międzynarodowy" : "Sparing kontrolny", [...sklad, ...k.zawodnicy.filter((id) => !sklad.includes(id) && s.zawodnicy[id] && !(s.zawodnicy[id].kontuzja > 0)).sort((a, b) => s.zawodnicy[b].umiej - s.zawodnicy[a].umiej).slice(0, 7)]); /* XI + zmiennicy (w sparingu gra cała kadra) */ }
  sp.wynik = `${gd}:${gg}`;
  const szczeg = [sp.format, sp.miejsce, sp.opisWidowni, sp.transmisja ? "transmisja w klubowych mediach" : ""].filter(Boolean).join(" · ");
  const wp: string[] = [`🤝 Sparing: ${k.nazwa} — ${sp.rywal}${sp.kraj ? ` (${sp.kraj})` : ""} ${gd}:${gg}${szczeg ? ` (${szczeg})` : ""}`];
  // rotacja: w sparingach grają (prawie) wszyscy — przy dwóch składach / formacie 3×30 i 4×30 minuty dzielone na całą kadrę
  const rotacja = sp.dwaSklady || /3×30|4×30/.test(sp.format ?? "");
  const grali = rotacja ? k.zawodnicy.filter((id) => s.zawodnicy[id]?.kontuzja === 0) : sklad;
  if (sp.zmiany) wp.push(`   ${rotacja ? "Dwa zestawy zawodników" : "W przerwie i po godzinie gry zmiany"} — ${sp.zmiany}. Wynik nie wchodzi do oficjalnych statystyk.`);
  if (genOkresu(s)) wpisDziennika(s, gd > gg ? "✅" : gd === gg ? "🟰" : "❌", `Sparing: ${k.nazwa} — ${sp.rywal} ${gd}:${gg}${sp.format ? ` (${sp.format})` : ""}.`, "sparing");
  for (const id of grali) {
    const z = s.zawodnicy[id]; if (!z) continue;
    z.zgranie = Math.min(100, (z.zgranie ?? 70) + (rotacja ? 2 : 3));
    z.forma = Math.max(-5, Math.min(5, z.forma + (gd > gg ? 0.4 : gd === gg ? 0.2 : -0.1)));
    z.kondycja = Math.max(45, z.kondycja - (rotacja ? 4 : 6)); // sparing w przygotowaniach — krótsze minuty, wiele zmian
    if (z.kontuzja === 0 && szansa(0.012)) { z.kontuzja = losInt(1, 2); wp.push(`🤕 ${imieINazwisko(z)} doznał urazu w sparingu (${z.kontuzja} kol.).`); }
  }
  if (sp.typ === "orlik" || sp.typ === "test") {
    const ile = sp.typ === "test" ? losInt(3, 5) : losInt(1, 2);
    const nowi: string[] = [];
    for (let i = 0; i < ile; i++) {
      const z = nowyZawodnik(s, Math.min(12, k.poziom + (sp.typ === "test" ? 0 : 1)), wybierz(KADRA), { wiek: losInt(18, 30) });
      if (szansa(0.3)) rozwinAtrybuty(z, los(2, 6)); // SIL-016: przez atrybuty // ktoś naprawdę się wyróżnił
      z.klubId = null; z.kontraktTyp = "amator";
      s.wolni.push(z.id); nowi.push(z.id);
    }
    sp.wyroznieni = nowi;
    s.okres!.kandydaci = [...(s.okres!.kandydaci ?? []), ...nowi];
    wp.push(`👀 Wyróżnili się: ${nowi.map((id) => `${imieINazwisko(s.zawodnicy[id])} (${s.zawodnicy[id].poz}, ${Math.floor(s.zawodnicy[id].umiej)})`).join(", ")} — możesz ich pozyskać za darmo (bez klubu).`);
  }
  return wp;
}
/** Pozyskanie wyróżnionego (orlik / mecz testowy) — pełne negocjacje kontraktu jak z wolnym zawodnikiem (bez kwoty odstępnego). */
export function pozyskajKandydata(s: StanGry, id: string): string | null {
  const z = s.zawodnicy[id]; const moj = s.kluby[s.mojKlub];
  if (!z || z.klubId) return "Zawodnik niedostępny.";
  { const bl = blokadaZgloszenia(s, moj.id, z); if (bl) return bl; } // kadryLimity: limit zgłoszeń szczebla
  const b = zlozOferte(s, id, { kwota: 0, pensja: pensjaDla(z.umiej, moj.poziom, s), lata: Math.min(z.wiek < 18 ? 3 : 5, dlugoscKontraktu(moj.poziom, false, z.wiek)) }, { zrodlo: "wyroznienie" });
  if (b) return b;
  if (s.okres) s.okres.kandydaci = (s.okres.kandydaci ?? []).filter((x) => x !== id);
  return null;
}
void kontraktTyp; void generujKariere; void przejscieDoKlubu; void zapiszTransfer; void ostatniKlub;

/** Odrzucenie wyróżnionego — znika z listy (zostaje wolnym zawodnikiem na rynku; może go podpisać inny klub). */
export function odrzucKandydata(s: StanGry, id: string): void {
  odrzucNaTesty(s, id); // zapamiętany jako odrzucony — nie wraca też na listę „Dostępni na testy”
}
/** Odrzucenie wszystkich wyróżnionych naraz. */
export function odrzucWszystkichKandydatow(s: StanGry): number {
  const ids = (s.okres?.kandydaci ?? []).filter((id) => s.zawodnicy[id] && !s.zawodnicy[id].klubId);
  for (const id of [...(s.okres?.kandydaci ?? [])]) odrzucNaTesty(s, id);
  if (s.okres) s.okres.kandydaci = [];
  return ids.length;
}
/** Wyróżniony na testy (IV liga i niżej, otwarte okno) — zamiast podpisywać od razu, sprawdzasz go na treningach. */
export function kandydatNaTesty(s: StanGry, id: string): string | null {
  if (!mozeTesty(s)) return "Testy są możliwe w trakcie sezonu i okresu przygotowawczego (nie po zakończeniu rozgrywek).";
  s.testRynek = [...new Set([...(s.testRynek ?? []), id])];
  const b = wezNaTesty(s, id);
  if (b) { s.testRynek = (s.testRynek ?? []).filter((x) => x !== id); return b; }
  if (s.okres) s.okres.kandydaci = (s.okres.kandydaci ?? []).filter((x) => x !== id); // wzięty na testy — tylko znika z listy wyróżnionych
  return null;
}

/** Jeden dzień okresu: urlop (odpoczynek) / przygotowania (trening, obóz, sparing). Zwraca wpisy raportu; null = koniec okresu. */
export function dzienOkresu(s: StanGry): { tytul: string; ikona: string; wpisy: string[] } | null {
  { const mk = s.kluby[s.mojKlub]; if (mk) uzupelnijNumery(s, mk); } // nowi zawodnicy z okna transferowego dostają numery
  const o = s.okres; if (!o) return null;
  if (o.dzien >= dniRazem(o)) { s.okres = undefined; return null; }
  const kadra = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  let wynik: { tytul: string; ikona: string; wpisy: string[] } | undefined;
  if (o.dzien < o.dniUrlopu) {
    o.faza = "urlop";
    for (const z of kadra) { z.kondycja = Math.max(55, z.kondycja - 0.8); z.forma = z.forma * 0.97; z.morale = Math.min(100, z.morale + 0.3); }
    let gw: string[] = []; try { gw = dzienUrlopuGen(s); } catch { /* generator okresu — tylko opis */ }
    wynik = { tytul: `Urlop zawodników (dzień ${o.dzien + 1}/${o.dniUrlopu})`, ikona: "🏖", wpisy: gw.length ? gw : o.dzien === 0 ? ["Zawodnicy rozjechali się na urlopy. Kondycja powoli spada, głowy odpoczywają."] : [] };
  } else {
    o.faza = "przygotowania";
    const ob0 = o.oboz && o.dzien >= o.oboz.od && o.dzien < o.oboz.od + o.oboz.dni ? (OBOZY_PRZYG.find((x) => x.id === o.oboz!.id) ?? profilObozu(s, o.oboz.id)) : undefined;
    const ob = ob0 && ob0.rozwoj + ob0.kondycja > 0 ? ob0 : undefined; // „bez obozu” z generatora = zwykłe przygotowania
    const sp = o.sparingi.find((x) => x.dzien === o.dzien && !x.wynik && !x.odwolany);
    const wpisy: string[] = [];
    // generator okresu: plan dnia wg szczebla (wolne dni amatorów, 1–2 treningi zawodowców), badania i testy, pogoda, urazy z przeciążenia,
    // kadrowicze z dłuższym urlopem, skład na obóz, dzień medialny, prezentacja, wieści o rywalach
    let gen: ReturnType<typeof dzienPrzygotowanGen> | null = null;
    try { gen = dzienPrzygotowanGen(s, kadra); wpisy.push(...gen.wpisy); } catch { gen = null; }
    const kadraPelna = kadra; const kadraTren = gen ? kadra.filter((z) => !gen!.nieobecni.has(z.id)) : kadra;
    if (sp && !sp.naObozie) { const pw = odwolanieSparingu(s, o.dzien, sp.uSiebie ?? true, sp.rywalId ? s.kluby[sp.rywalId]?.miasto : undefined);
      if (pw) { sp.odwolany = pw; wpisy.push(`❄️ Sparing ${zKlubem(sp.rywal)} odwołany: ${pw}.${o.rodzaj === "zima" ? " Zamiast meczu — gierka wewnętrzna w hali." : ""}`); if (genOkresu(s)) wpisDziennika(s, "🚫", `Sparing ${zKlubem(sp.rywal)} odwołany: ${pw}.`, "pogoda"); } }
    const spGrany = sp && !sp.odwolany ? sp : undefined;
    if (o.dzien === o.dniUrlopu) { wpisy.push("Powrót z urlopu — testy wydolnościowe, pierwsze zajęcia."); for (const z of kadra) z.kondycja = Math.min(z.kondycja, 72); wpisy.push(...wazeniePoUrlopie(s, (z) => um(z, "wytrz"))); } // ważenie, VO₂max, regulamin wewnętrzny (engine/budowaGra.ts)
    if (testySzczebel(s) && o.dzien === o.dniUrlopu) {
      odswiezRynekTestow(s);
      const n = (s.testRynek ?? []).length;
      if (n) wpisy.push(`🧪 Na testy zgłosiło się ${n} zawodników bez klubu — weź ich na testy (Transfery → Testy). Będą trenować i grać sparingi z drużyną.`);
    }
    if (spGrany) { wpisy.push(...rozegrajSparing(s, spGrany)); wpisy.push(...obserwujTestowanych(s, 1)); }
    else if (!ob && planNa(s, dataOkresu(s)) && planNa(s, dataOkresu(s))!.rodzaj !== "sparing") {
      const akt = planNa(s, dataOkresu(s))!;
      wpisy.push(...obserwujTestowanych(s, 0.5));
      wpisy.push(...wykonajAktywnosc(s, akt, () => { const w: string[] = []; for (const z of kadraTren) { if (z.kontuzja === 0) rozwojTreningowy(s, z, 0.1, kontekstTreningu(s, z), (m) => w.push(m)); z.kondycja = kondycjaWOkresie(s, z, z.kondycja + 1.5); } return w; })); // sesja 5 (L1): sufit z przygotowania
      wynik = { tytul: `Plan dnia: ${opisAkt(akt).replace(/^\S+\s/, "")}`, ikona: "📝", wpisy };
    }
    else if (gen && !gen.trening && !ob) {
      // dzień wolny / regeneracja (amatorzy pracują, zawodowcy mają niedzielę wolną) — kondycja tylko lekko w górę
      for (const z of kadraTren) { z.kondycja = kondycjaWOkresie(s, z, z.kondycja + 1.5 * gen.mnKondycja); z.morale = Math.min(100, z.morale + 0.2); }
    }
    else {
      wpisy.push(...obserwujTestowanych(s, 0.5));
      const mnR = gen ? gen.mnRozwoj : 1, mnK = gen ? gen.mnKondycja : 1;
      const obZ = (z: Zawodnik) => (gen?.pozaObozem.has(z.id) ? undefined : ob); // kto nie pojechał na obóz — trenuje w domu z rezerwami
      for (const z of kadraTren) { if (z.kontuzja === 0) rozwojTreningowy(s, z, (0.1 + (obZ(z)?.rozwoj ?? 0) * 0.1) * mnR, kontekstTreningu(s, z), (m) => wpisy.push(m)); }
      const wsZ = wplywStylu(s, "zgranie"), wsM = wplywStylu(s, "morale"), wsK = wplywStylu(s, "kondycja"); // łatka 1.12: styl pracy trenera (kreator menedżera)
      for (const z of kadraTren) { const b = obZ(z); if (b) zaliczDzienObozu(s, z, b.kondycja * mnK); z.kondycja = kondycjaWOkresie(s, z, z.kondycja + (1.5 + (b?.kondycja ?? 0)) * mnK * wsK); z.zgranie = Math.min(100, (z.zgranie ?? 70) + (b?.zgranie ?? 0) * 0.3 * wsZ); z.morale = Math.min(100, z.morale + (b?.morale ?? 0) * 0.2 * wsM); }
      let opis: string[] = []; if (generatorTreninguAktywny()) { try { opis = opisDniaPrzygotowan(s, dataOkresu(s), ob?.nazwa); } catch { /* opis zajęć (generator treningów) — tylko tekst */ } }
      wpisy.push(ob ? `${ob.nazwa}: dzień ${o.dzien - o.oboz!.od + 1}/${o.oboz!.dni} — ${ob.opis}` : opis.length ? "Trening przygotowawczy:" : gen ? "" : "Trening przygotowawczy: wytrzymałość, siła, gierki.", ...opis);
    }
    void kadraPelna;
    if ((o.dzien + 1) % 7 === 0) wpisy.push(`📊 Kondycja drużyny: ${Math.round(kadra.reduce((a, z) => a + z.kondycja, 0) / Math.max(1, kadra.length))}% · zgranie ${Math.round(kadra.reduce((a, z) => a + (z.zgranie ?? 70), 0) / Math.max(1, kadra.length))}%`);
    for (let i = wpisy.length - 1; i >= 0; i--) if (!wpisy[i]) wpisy.splice(i, 1);
    wynik ??= { tytul: spGrany ? `Sparing: ${spGrany.rywal}` : ob ? `Obóz — ${ob.nazwa}` : `Przygotowania (dzień ${o.dzien - o.dniUrlopu + 1}/${o.dniPrzygotowan})`, ikona: spGrany ? "🤝" : ob ? "⛺" : "🏃", wpisy };
  }
  o.dzien++;
  if (o.dzien >= dniRazem(o)) {
    try { const t = zakonczOkresGen(s); wynik!.wpisy.push(...t); for (const x of t) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: x }); } catch { /* podsumowanie i AI — generator okresu */ }
    rozwojPrzygotowanAI(s, o.dniPrzygotowan); // równowaga rozwoju: kluby AI też trenują w okresie przygotowawczym (engine/rownowaga/rozwoj)
    wynik!.wpisy.push(`✅ Koniec okresu przygotowawczego — ${o.rodzaj === "lato" ? "start nowego sezonu" : "start rundy wiosennej"}!`); s.okres = undefined;
  }
  return wynik!;
}
