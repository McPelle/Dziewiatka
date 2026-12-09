// Rozliczenie dnia treningowego: rozwój (NEUTRALNY dla tempa rozwoju wg wieku — patrz niżej), urazy zgodne z kalibracją,
// zmęczenie, zdarzenia i raport dnia.
//
// Rozwój — zasada laboratorium: suma rozwoju w tygodniu jest taka sama jak w dotychczasowym modelu (sezon.rozwojTreningowy:
// „tydzień” dzielony na dni treningowe). Generator tylko ROZKŁADA go:
//   • między dni i sesje mikrocyklu (udział dnia/sesji; łącznie 1 tydzień),
//   • między zawodników wg obecności — nieobecny nie trenuje, a obecni dostają udział znormalizowany średnią frekwencją
//     szczebla (regularni rosną szybciej, wagarowicze wolniej; średnio bez zmian),
//   • między umiejętności — część (UDZIAL_CWICZEN) przyrostu trafia w umiejętności ćwiczone tego dnia (rondo → podania
//     i przyjęcie, SFG → rzuty rożne i gra głową…), reszta jak dotąd wg profilu wieku.
// Urazy: szansa na sesję = KALIBRACJA.urazy.treningAINaSesje (ta sama co w klubach AI) × obciążenie, intensywność,
// nawierzchnia, pogoda, fizjoterapeuta, podatność, wiek, nawrót — skalowana tak, by tydzień dawał tyle „sesji ryzyka”,
// ile treningów w tygodniu ma klub (jak u AI).
import type { Dzien } from "../dzien";
import { kluczDnia } from "../planDnia";
import { KALIBRACJA } from "../kalibracja";
import { kontekstTreningu, rozwojTreningowy, treningiMoje } from "../sezon";
import { modKontuzja } from "../sztab";
import { INTENSYWNOSCI, przezGenerator, tempoNauki } from "../trening";
import { mnoznikSesji } from "../treningLive";
import { losujUraz, nadajUraz, ryzykoNawrotu } from "../urazy";
import { ryzykoUrazuBudowy, treningNadwagi } from "../budowaGra";
import { DEF_UM, IDX, KLUCZE_UM, WAGI_POZ, detale, pozSZaw, rozwinUmiejetnosc, type KluczUm } from "../umiejetnosci";
import { rozwinAtrybuty } from "../atrybuty";
import type { StanGry, Zawodnik } from "../types";
import { profilPoza } from "./frekwencja";
import { losZ, pl, zLosem } from "./los";
import { generujDzien } from "./plan";
import type { Blok, DzienTreningu, Sesja } from "./typy";
import { anegdota, gps, konflikt, pamiecTreningu, slabszyDzien, wyroznienie } from "./zdarzenia";
import { dodajObciazenie, jakoscZespolu, obciazenieSesji, poziomMonitoringu, przeciazony, ryzykoObciazen } from "./obciazenia";
import { indywidualneDnia, sesjaMentalna } from "./indywidualne";
import { realiaDnia } from "./realia";
import { acwr, stanTreningu } from "./stan";
import { rozbudowaTreninguAktywna } from "./tydzien";

/** Część rozwoju kierowana w umiejętności ćwiczone danego dnia. */
export const UDZIAL_CWICZEN = 0.35;

let aktywny = true;
/** Włącza/wyłącza generator (laboratorium przed/po; wyłączony = dotychczasowy trening dzienny). */
export function ustawGeneratorTreningu(on: boolean) { aktywny = on; }
export const generatorTreninguAktywny = () => aktywny;

/** Cele szkoleniowe sesji dla zawodnika: wagi umiejętności z bloków (min × waga), bramkarze — głównie blok bramkarski. */
function celeZawodnika(z: Zawodnik, ses: Sesja): Map<KluczUm, number> {
  const m = new Map<KluczUm, number>();
  const br = z.poz === "BR";
  for (const b of ses.bloki) {
    const g = b.grupa === "bramkarze" ? (br ? 2.5 : 0) : br ? 0.25 : 1;
    if (!g) continue;
    for (const [k, w] of Object.entries(b.um) as [KluczUm, number][]) if (w) m.set(k, (m.get(k) ?? 0) + w * b.min * g);
  }
  return m;
}

/** Przyrost `dodatek` (w punktach OVR) rozłożony na ćwiczone umiejętności; to, co nie liczy się do OVR pozycji
 *  (np. rzuty rożne u stopera), rośnie symbolicznie i tylko do pułapu potencjału. */
function rozwinCele(z: Zawodnik, cele: Map<KluczUm, number>, dodatek: number) {
  if (dodatek <= 1e-6) return;
  const w = WAGI_POZ[pozSZaw(z)];
  let E = 0, T = 0;
  for (const [k, t] of cele) { E += w[IDX[k]] * t; T += t; }
  if (E <= 1e-6 || T <= 0) { rozwinAtrybuty(z, dodatek); return; }
  const c = dodatek / E;
  let reszta = dodatek;
  const a = detale(z);
  for (const [k, t] of cele) {
    const wk = w[IDX[k]];
    if (wk > 0) {
      const d = Math.min(c * t, 1.2);
      const przed = z.umiej;
      rozwinUmiejetnosc(z, k, d);
      reszta -= z.umiej - przed;
    } else if (DEF_UM[k].grupa !== "ukr" && a[IDX[k]] < z.potencjal) rozwinUmiejetnosc(z, k, Math.min(0.12, (dodatek * t) / T * 0.6));
  }
  if (reszta > 1e-4) rozwinAtrybuty(z, reszta);
}

export const skrot = (z: Zawodnik) => (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko);
const NAZWA_UM = (k: string) => DEF_UM[k as KluczUm]?.nazwa ?? k;
const mnUrazNaw = (n: string | undefined) => (n === "sztuczna" ? 1.1 : n === "parkiet" ? 1.15 : 1);

/** Linia raportu zaczyna się wielką literą (po ikonie, wcięciu i punktorze): „🗓 Okres przygotowawczy — siła…”.
 *  Linie zaczynające się godziną albo liczbą zostają bez zmian. */
export function zWielkiej(linia: string): string {
  const m = /^([^\p{L}\p{N}]*)(\p{Ll})/u.exec(linia);
  return m ? m[1] + m[2].toLocaleUpperCase("pl-PL") + linia.slice(m[0].length) : linia;
}

/** Lista sesji i ćwiczeń planu (do raportu dnia). */
export function linieSesji(plan: DzienTreningu): string[] {
  const w: string[] = [];
  for (const ses of plan.sesje) {
    const sr = ses.obc * 100 / Math.max(1, ses.min);
    w.push(`⏰ ${ses.godz} · ${ses.typ === "silownia" ? "siłownia" : ses.typ === "wideo" ? (ses.bloki[0]?.rodzina === "trening_mentalny" ? "trening mentalny" : "odprawa wideo") : ses.typ === "odnowa" ? "odnowa" : "trening"} — ${ses.miejsce.nazwa} · ${ses.min} min${ses.typ === "boisko" || ses.typ === "sala" ? ` · obciążenie ${sr >= 6.3 ? "wysokie" : sr >= 4.5 ? "średnie" : "niskie"}` : ""}`);
    for (const b of ses.bloki) w.push(`   • ${b.nazwa} (${b.min}′)${b.grupa === "bramkarze" ? "" : ` — ${b.cel}`}`);
  }
  return w.map(zWielkiej);
}

/** Opis dnia okresu przygotowawczego (tylko tekst — rozwój i urazy w okresie liczy okres.ts jak dotąd). */
export function opisDniaPrzygotowan(s: StanGry, data: Date, oboz?: string): string[] {
  const idx = (data.getDay() + 6) % 7;
  const d: Dzien = { idx, nazwa: "", data, typ: "trening", tytul: "", ikona: "" };
  const plan = generujDzien(s, d, [d], { przygotowania: true, oboz });
  const pogT = `${plan.pogoda.ikona} ${plan.pogoda.nazwa}, ${plan.pogoda.temp}°C`;
  if (!plan.sesje.length) return [`🗓 Przygotowania: ${plan.brakZajec ?? "dzień bez zajęć"} (${pogT})`];
  const w = [`🗓 ${plan.faza} · ${pogT}`];
  if (plan.przeniesienie) w.push(`🔁 ${plan.przeniesienie[0].toUpperCase()}${plan.przeniesienie.slice(1)}.`);
  w.push(...linieSesji(plan));
  const zdr = plan.obecni.length + plan.nieobecni.length;
  w.push(plan.nieobecni.length ? `👥 Na zajęciach ${plan.obecni.length}/${zdr} · nieobecni: ${plan.nieobecni.slice(0, 5).map((n) => `${s.zawodnicy[n.id] ? skrot(s.zawodnicy[n.id]) : "?"} (${n.powod})`).join(", ")}.` : `👥 Komplet: ${plan.obecni.length} zawodników.`);
  return w.map(zWielkiej);
}

/** Trening dnia w kalendarzu (zastępuje dawny treningDnia w dzien.ts). Zwraca wpisy raportu dnia. */
export function dzienTreningowy(s: StanGry, d: Dzien, tydzien: Dzien[]): string[] {
  const klucz = kluczDnia(d.data);
  const live = s.treningLive && s.treningLive.klucz === klucz ? s.treningLive : undefined;
  s.treningLive = undefined;
  const plan = generujDzien(s, d, tydzien, { wymus: !!live || d.akt?.rodzaj === "trening", live: live?.klucz });
  const wpisy: string[] = [];
  const k = s.kluby[s.mojKlub];
  const pogT = `${plan.pogoda.ikona} ${plan.pogoda.nazwa}, ${plan.pogoda.temp}°C`;
  if (!plan.sesje.length) {
    wpisy.push(`🗓 ${plan.brakZajec ?? "Dzień bez zajęć."} (${pogT})`);
    for (const t of plan.rehabilitacja) wpisy.push(`🩹 ${t}`);
    return wpisy.map(zWielkiej);
  }
  const r = losZ("rozliczenie", s.mojKlub, s.sezon, klucz);
  return zLosem(r, () => rozlicz(s, d, plan, live, wpisy, pogT, k.poziom)).map(zWielkiej);
}

function rozlicz(s: StanGry, d: Dzien, plan: DzienTreningu, live: StanGry["treningLive"], wpisy: string[], pogT: string, poziom: number): string[] {
  const r = Math.random; // strumień z ziarna dnia (zLosem)
  const zdjeci = new Set(live?.zdjeci ?? []);
  const obecni = plan.obecni.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.kontuzja === 0);
  // —— udział dnia w tygodniu (licznik s.treningiDni: 3 = pełny tydzień; reszta dolicza się w tygodniowym rozliczeniu) ——
  const juz = s.treningiDni ?? 0;
  const udzial = Math.max(0, Math.min(plan.udzial || 1 / 3, 1 - juz / 3));
  s.treningiDni = Math.min(3, juz + udzial * 3);
  const mnLive = live ? mnoznikSesji(s, live) : 1;
  const stara = s.treningIntensywnosc; if (live) s.treningIntensywnosc = live.intens;
  const intens = INTENSYWNOSCI.find((i) => i.klucz === (live?.intens ?? plan.intens)) ?? INTENSYWNOSCI[1];
  const przed = new Map(obecni.map((z) => [z.id, { u: z.umiej, a: Float64Array.from(detale(z)) }]));
  const komunikaty: string[] = [];
  const kontuzjowani: { z: Zawodnik; typ: string; dni: number; blok: Blok }[] = [];
  // ryzyko tygodnia: tyle „sesji ryzyka”, ile treningów ma klub w tygodniu (jak AI w sezon.ts), rozłożone wg obciążenia sesji
  const freq = treningiMoje(s);
  const obcDnia = plan.sesje.reduce((a, x) => a + x.ryzyko * x.obc, 0);
  const obcSr = plan.szczebel === "pro" ? 7.2 : 6.6; // typowe obciążenie sesji boiskowej (sRPE/100)
  const sesjiRyzykaDzis = udzial * freq; // część tygodniowych sesji ryzyka przypadająca na ten dzień
  const sesjiBoisk = plan.sesje.reduce((a, x) => a + x.ryzyko, 0) || 1;
  const obciazenieDnia = Math.max(0.6, Math.min(1.5, obcDnia / (obcSr * sesjiBoisk))); // ciężki dzień (MD-4) ryzykowniejszy niż rozruch
  // rozbudowa: jakość treningu (osobowość, wellness, warunki), monitoring obciążeń (ACWR) i modyfikacja obciążenia przeciążonych
  const roz = rozbudowaTreninguAktywna();
  const jakosc = roz ? jakoscZespolu(s, obecni, plan) : new Map<string, number>();
  const przec = new Set(roz ? obecni.filter((z) => przeciazony(s, z)).map((z) => z.id) : []);
  const ryzO = new Map(obecni.map((z) => [z.id, roz ? ryzykoObciazen(s, z) : 1]));
  const auDnia = new Map<string, number>();
  for (const ses of plan.sesje) {
    if (ses.udzial <= 0 && ses.ryzyko <= 0) continue;
    for (const z of obecni) {
      if (zdjeci.has(z.id) || z.kontuzja > 0) continue;
      if (ses.typ === "odnowa") continue;
      // rozwój: udział sesji × normalizacja frekwencji × trening na żywo
      const frac = udzial * ses.udzial / plan.sredniaObecnosc * mnLive * (live?.wyroznieni.includes(z.id) ? 1.4 : 1) * (jakosc.get(z.id) ?? 1) * (przec.has(z.id) ? 0.85 : 1);
      if (roz) { const au = obciazenieSesji(ses, z) * (przec.has(z.id) ? 0.6 : 1); dodajObciazenie(s, z, au); auDnia.set(z.id, (auDnia.get(z.id) ?? 0) + au); }
      if (frac > 0) {
        const u0 = z.umiej;
        przezGenerator(() => rozwojTreningowy(s, z, frac * (1 - UDZIAL_CWICZEN), kontekstTreningu(s, z), (m) => komunikaty.push(m)));
        const g = z.umiej - u0;
        if (g > 0) rozwinCele(z, celeZawodnika(z, ses), g * UDZIAL_CWICZEN / (1 - UDZIAL_CWICZEN));
        if (z.naukaPozycji) z.naukaPozycji.postep += tempoNauki(s, z) * frac * UDZIAL_CWICZEN; // nauka pozycji w pełnym wymiarze
      }
      // uraz treningowy
      if (ses.ryzyko > 0 && obcDnia > 0) {
        const p = KALIBRACJA.urazy.treningAINaSesje * sesjiRyzykaDzis * (ses.ryzyko * ses.obc / obcDnia) * obciazenieDnia
          * intens.kontuzja * mnUrazNaw(ses.miejsce.nawierzchnia) * (plan.boisko.kod === "zmrozony" || plan.boisko.kod === "twardy" ? 1.25 : plan.boisko.kod === "grzaski" ? 1.1 : 1)
          * (plan.pogoda.temp <= 0 ? 1.15 : 1) * modKontuzja(s) * (z.podatnosc ?? 1) * (z.wiek >= 30 ? 1.3 : 1) * ryzykoNawrotu(s, z) * (z.kondycja < 55 ? 1.3 : 1) * ryzykoUrazuBudowy(z)
          * (przec.has(z.id) ? Math.min(1.25, ryzO.get(z.id) ?? 1) : (ryzO.get(z.id) ?? 1)); // ACWR + wellness (monitoring obciążeń)
        if (r() < p) {
          const ur = losujUraz(s, z, { lekki: r() < 0.75, murawa: ses.miejsce.nawierzchnia === "sztuczna" ? "sztuczna" : ses.miejsce.nawierzchnia === "podgrzewana" ? "podgrzewana" : "naturalna" });
          nadajUraz(s, z, ur.typ, ur.dni, ur.ciezki); z.urazy = (z.urazy ?? 0) + 1;
          const bl = ses.bloki.filter((b) => b.rpe >= 5 && (z.poz === "BR") === (b.grupa === "bramkarze"));
          kontuzjowani.push({ z, typ: ur.typ, dni: ur.dni, blok: bl.length ? bl[Math.floor(r() * bl.length)] : ses.bloki[0] });
        }
      }
    }
  }
  if (live) s.treningIntensywnosc = stara;
  // —— zmęczenie (≈ dawne −1/−2 na dzień, rozłożone wg obciążenia sesji) ——
  const obcSuma = plan.sesje.reduce((a, x) => a + x.obc * (x.typ === "silownia" ? 0.7 : x.typ === "boisko" || x.typ === "sala" ? 1 : 0), 0);
  for (const z of obecni) if (!zdjeci.has(z.id)) z.kondycja = Math.max(40, z.kondycja - Math.min(4, obcSuma / 6) * (intens.zmeczenie * 0.6 + 0.4));
  const nadw = treningNadwagi(s, obecni.filter((z) => !zdjeci.has(z.id)), obcSuma); // budowa: nadwaga męczy bardziej (engine/budowaGra.ts)
  // —— raport ——
  const naglowek = `🗓 ${plan.faza} · ${pogT}${plan.ciemno ? " · po zmroku, przy sztucznym świetle" : ""}${(plan.boisko.kod !== "dobry" || plan.boisko.opis.includes("odśnież")) && !plan.przeniesienie ? ` · ${plan.boisko.opis}` : ""}`;
  wpisy.push(naglowek);
  if (plan.przeniesienie) wpisy.push(`🔁 ${plan.przeniesienie[0].toUpperCase()}${plan.przeniesienie.slice(1)}.`);
  for (const u of plan.uwagi) wpisy.push(`ℹ ${u}`);
  if (live) wpisy.push(`📺 Byłeś na zajęciach: intensywność ${live.intens} · rozwój ×${mnLive.toFixed(2).replace(".", ",")}${live.wyroznieni.length ? ` · indywidualnie: ${live.wyroznieni.map((id) => s.zawodnicy[id]?.nazwisko).join(", ")}` : ""}`, ...live.wpisy);
  wpisy.push(...linieSesji(plan));
  // frekwencja
  const kadraZdrowa = plan.obecni.length + plan.nieobecni.length;
  if (plan.nieobecni.length) {
    const lista = plan.nieobecni.slice(0, 6).map((n) => `${s.zawodnicy[n.id] ? skrot(s.zawodnicy[n.id]) : "?"} (${n.powod})`).join(", ");
    wpisy.push(`👥 Na zajęciach ${plan.obecni.length}/${kadraZdrowa} zdrowych · nieobecni: ${lista}${plan.nieobecni.length > 6 ? ` i ${plan.nieobecni.length - 6} innych` : ""}.`);
  } else wpisy.push(`👥 Komplet: ${plan.obecni.length} zawodników na zajęciach.`);
  for (const sp of plan.spoznieni.slice(0, 2)) wpisy.push(`⏱ ${s.zawodnicy[sp.id] ? skrot(s.zawodnicy[sp.id]) : "?"} spóźniony ${sp.min} min — ${sp.powod}.`);
  for (const t of plan.rehabilitacja) wpisy.push(`🩹 ${t}`);
  wpisy.push(...nadw);
  const g = gps(plan, obecni, r); if (g) wpisy.push(g);
  if (roz && przec.size && poziomMonitoringu(s) >= 2) {
    const st0 = stanTreningu(s);
    wpisy.push(`📡 ${poziomMonitoringu(s) >= 3 ? "GPS i pulsometry" : "Pulsometry i ankieta"}: ${[...przec].slice(0, 3).map((id) => { const z = s.zawodnicy[id]; return `${z ? skrot(z) : "?"} (obciążenie ${pl(acwr(st0.obc[id]), 2)}× normy, wellness ${st0.obc[id]?.w ?? "?"})`; }).join(", ")} — zdjęci z najcięższej części zajęć.`);
  }
  // zdarzenia
  const zdrowiObecni = obecni.filter((z) => z.kontuzja === 0 && !zdjeci.has(z.id));
  const wyr = wyroznienie(s, plan, zdrowiObecni, r);
  const pam = pamiecTreningu(s);
  if (wyr && roz) { const tw = stanTreningu(s).tydz.wyr; tw[wyr.z.id] = (tw[wyr.z.id] ?? 0) + 1; }
  if (wyr) { wpisy.push(wyr.tekst); wyr.z.morale = Math.min(100, wyr.z.morale + 2); wyr.z.forma = Math.min(5, wyr.z.forma + 0.1); pam.wyr[wyr.z.id] = (pam.wyr[wyr.z.id] ?? 0) + 1; }
  const sl = slabszyDzien(plan, zdrowiObecni, wyr?.z.id, r, (z) => profilPoza(s, z, d.data)); if (sl) wpisy.push(sl);
  const kf = konflikt(s, plan, zdrowiObecni, r);
  if (kf) {
    wpisy.push(kf.tekst);
    const dm = kf.st === 1 ? 1 : kf.st === 2 ? 2 : 4;
    for (const z of [kf.a, kf.b]) { z.morale = Math.max(0, z.morale - dm); if (kf.st >= 2) z.zgranie = Math.max(0, (z.zgranie ?? 80) - (kf.st === 3 ? 1 : 0.5)); }
    pam.konf.push({ a: kf.a.id, b: kf.b.id, d: plan.klucz, st: kf.st }); if (pam.konf.length > 12) pam.konf.shift();
    if (kf.st === 3) wpisy.push(`   Trener po zajęciach: ${r() < 0.5 ? "„Takie rzeczy załatwiamy w szatni, nie na boisku. Kara finansowa dla obu.”" : "„Jeszcze raz i obaj siadają na trybunie.”"}`);
  }
  const an = anegdota(plan, plan.obecni.length, r, obecni.map((z) => z.nazwisko)); if (an) wpisy.push(an);
  for (const u of kontuzjowani) wpisy.push(`🤕 Uraz na treningu: ${[u.z.imie, u.z.nazwisko].filter(Boolean).join(" ")} — ${u.typ} (${u.blok.nazwa.split(/ — |: | \(/)[0].toLowerCase()}), przerwa ok. ${u.dni} ${u.dni === 1 ? "dzień" : "dni"}.`);
  // postęp w umiejętnościach (szczegółowych) — kto i w czym poprawił się dziś
  const zmiany = obecni.map((z) => {
    const p = przed.get(z.id)!; const a = detale(z);
    const atr: { k: string; d: number }[] = [];
    for (let i = 0; i < KLUCZE_UM.length; i++) { const k = KLUCZE_UM[i]; if (DEF_UM[k].grupa === "ukr") continue; const dd = a[i] - p.a[i]; if (dd >= 0.12) atr.push({ k, d: dd }); }
    atr.sort((x, y) => y.d - x.d);
    return { z, du: z.umiej - p.u, atr };
  }).filter((x) => x.du > 0.01 || x.atr.length).sort((a, b) => b.du - a.du || (b.atr[0]?.d ?? 0) - (a.atr[0]?.d ?? 0));
  for (const x of zmiany.slice(0, 5)) {
    const atr = x.atr.slice(0, 3).map((a) => `${NAZWA_UM(a.k)} +${pl(a.d)}`).join(", ");
    wpisy.push(`📈 ${skrot(x.z)}: OVR ${pl(x.z.umiej)} (+${pl(Math.max(0, x.du), 2)})${atr ? ` · ${atr}` : ""}`);
  }
  if (!zmiany.length) wpisy.push("📈 Bez wyraźnych postępów — zawodnicy blisko swojego sufitu albo za krótki trening.");
  for (const m of komunikaty) wpisy.push(m);
  if (roz) wpisy.push(...rozbudowaDnia(s, plan, obecni.filter((z) => !zdjeci.has(z.id)), udzial, auDnia, kontuzjowani.length));
  void poziom;
  return wpisy;
}

/** Rozbudowa treningu po zajęciach: liczniki tygodnia (SFG, rywal, taktyka, mental, umiejętności), plany indywidualne,
 *  mentorzy, psycholog, słabsza noga, koszty obiektów, kary regulaminowe, testowani, otwarty trening. */
function rozbudowaDnia(s: StanGry, plan: DzienTreningu, obecni: Zawodnik[], udzial: number, auDnia: Map<string, number>, urazy: number): string[] {
  const st = stanTreningu(s);
  const t = st.tydz;
  let slabaNoga = 0, mental = 0;
  for (const ses of plan.sesje) {
    if (ses.typ === "odnowa") continue;
    if (ses.typ === "boisko" || ses.typ === "sala") t.sesje++;
    t.min += ses.min;
    for (const b of ses.bloki) {
      if (b.grupa === "bramkarze") { for (const [k, w] of Object.entries(b.um)) if (w) t.um[k] = (t.um[k] ?? 0) + b.min * w * 0.15; continue; }
      if (b.kat === "sfg") t.sfg += b.min;
      if (b.rodzina === "wideo_rywal") t.rywal += b.min;
      else if (plan.jednostka === "rywal" && (b.kat === "taktyka" || b.kat === "sfg")) t.rywal += b.min * 0.5;
      if (b.kat === "taktyka") t.takt += b.min;
      if (b.rodzina === "trening_mentalny") { t.mental += b.min; mental += b.min; }
      if (b.rodzina === "slaba_noga") slabaNoga += b.min;
      for (const [k, w] of Object.entries(b.um)) if (w) t.um[k] = (t.um[k] ?? 0) + b.min * w;
    }
  }
  t.obecni += plan.obecni.length; t.zdrowi += plan.obecni.length + plan.nieobecni.length; t.urazy += urazy;
  if (auDnia.size) t.au += [...auDnia.values()].reduce((a, b) => a + b, 0) / auDnia.size;
  const w = indywidualneDnia(s, obecni, udzial, slabaNoga, plan.klucz);
  if (mental > 0 && st.psycholog) sesjaMentalna(s, obecni, mental);
  w.push(...realiaDnia(s, plan, obecni, plan.klucz));
  return w;
}
