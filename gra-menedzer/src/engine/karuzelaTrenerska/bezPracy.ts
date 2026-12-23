// #33 Okres „trener bez pracy”. Po zwolnieniu, rezygnacji albo wygaśnięciu umowy trener nie musi od razu brać pierwszego
// klubu: czas płynie tydzień po tygodniu (świat gra dalej — ligi, puchary, karuzela trenerska), a trener:
//  • odpoczywa (świeżość → efekt na start nowej pracy),
//  • jeździ na mecze i obserwuje ligę, robi staż w klubie Ekstraklasy albo za granicą (staże są częścią kursów UEFA A/Pro),
//  • występuje jako ekspert w studiu TV (honorarium, widoczność; ostre słowa potrafią zamknąć drzwi w jakimś klubie),
//  • prowadzi konsultacje kadry wojewódzkiej ZPN (licencja min. UEFA B),
//  • robi kurs licencyjny z własnych oszczędności (UEFA B/A/Pro: czas, koszt, dorobek; na UEFA Pro nabór raz w roku,
//    egzamin wstępny, wymagana licencja UEFA A od min. sezonu) albo doszkalanie przedłużające licencję,
//  • czeka na oferty — przychodzą co kilka tygodni, zależnie od renomy, pory sezonu i obecności w mediach (kluby
//    z trenerem tymczasowym, kluby w kryzysie — rozmowy „za plecami” obecnego szkoleniowca, latem — kluby po sezonie;
//    także oferty „strażaka” do końca sezonu).
// Świat toczy się istniejącą pętlą dnia (dzien.ts → dalejDzien), a klub, z którego trener odszedł, prowadzi trener AI —
// dane trenera gracza (kariera, gablota, zarząd, kurs) są na czas symulacji zabezpieczone i przywracane.
import { dalejDzien } from "../dzien";
import { barazDoRozegrania, nowySezon, przejmijKlub, symulujBarazGracza, wartoscKontraktuTrenera } from "../sezon";
import { GODZINY_DOSZKALANIA, godzinyDoszkalania, oplataKonferencji, stanLicencji, zaliczDoszkalanie } from "../trenerProfil";
import { TYMCZASOWY_TRENER_DNI } from "../uprawnieniaTrenera"; // P112
import { KURSY, nastepnaLicencja, punktyDorobku, tydzienKursu, wymaganaLicencja, type Licencja } from "../licencje";
import { tabelaLigi } from "../swiat";
import { STACJE_TV } from "../generatorTransmisji/media";
import { KLUBY_BAZA } from "../../data/kluby-europejskie/baza";
import { dopKlubu } from "../odmiana";
import { zl } from "../losuj";
import type { StanGry } from "../types";
import { RANGA_LIC, stanKaruzeli, wariant, wiad } from "./stan";
import { najwyzszySzczebel, renomaTrenera } from "./reputacja";
import { wakatPoGraczu } from "./tymczasowi";
import type { AktywnoscBezPracy, OfertaBezPracy, StanBezPracy } from "./typy";
import { ustawHakBezPracy } from "../nadzorFinansowy/trener";

export const AKTYWNOSCI: Record<AktywnoscBezPracy, { ikona: string; nazwa: string; opis: string }> = {
  odpoczynek: { ikona: "🏡", nazwa: "Odpoczynek", opis: "Rodzina, urlop, głowa z dala od piłki — świeżość wraca najszybciej." },
  obserwacje: { ikona: "🔭", nazwa: "Obserwacje", opis: "Mecze z trybun, notes, rozmowy w loży — znasz ligę, a ludzie widzą, że jesteś w obiegu." },
  staz: { ikona: "🧳", nazwa: "Staż w klubie", opis: "Tydzień–trzy przy pierwszym zespole klubu Ekstraklasy albo za granicą. Kosztuje, ale liczy się w dorobku do kursów UEFA." },
  tv: { ikona: "🎙", nazwa: "Ekspert w TV", opis: "Studio po kolejce: honorarium i widoczność. Ostre słowa o czyimś klubie potrafią zamknąć tam drzwi." },
  kadraWoj: { ikona: "🧢", nazwa: "Kadra wojewódzka ZPN", opis: "Konsultacje i turnieje kadr młodzieżowych województwa — skromne pieniądze, kontakt z boiskiem (min. UEFA B)." },
  doszkalanie: { ikona: "📚", nazwa: "Doszkalanie", opis: "Konferencja szkoleniowa trenerów (3 pkt) — 15 pkt w cyklu licencji przedłuża ją o 3 lata (opłaty z własnej kieszeni)." },
};

const r01 = Math.random;
const pick = <T,>(t: readonly T[]) => t[Math.floor(r01() * t.length)];
const typUmowy = (p: number) => (p <= 3 ? "zawodowy" : p <= 5 ? "polprofesjonalny" : "amator");

/** Odprawa przy zwolnieniu (umowa zawodowa: wypłata części kontraktu przy rozwiązaniu, półzawodowa: 1–3 pensje, amator: nic). */
function odprawaZwolnienia(s: StanGry, poziom: number): number {
  const pensja = s.trenerPensja ?? 0; if (!pensja) return 0;
  const n = s.ligi[poziom - 1]?.terminarz.length || 30;
  const pozostalo = Math.max(0, (s.trenerKontraktDo ?? s.sezon) - s.sezon) + Math.max(0, 1 - s.kolejka / n);
  const t = typUmowy(poziom);
  if (t === "amator") return 0;
  if (t === "polprofesjonalny") return Math.round(pensja / 10 * (1 + Math.floor(r01() * 3)) / 100) * 100;
  return Math.round(pensja * pozostalo * (0.5 + r01() * 0.4) / 100) * 100; // zwykle ugoda poniżej pełnej kwoty kontraktu
}

/** Tworzy stan „bez pracy” (leniwie — przy pierwszym wejściu na ekran albo po rozstaniu). */
export function zapewnijBezPracy(s: StanGry, powod?: StanBezPracy["powod"], odprawa?: number): StanBezPracy | null {
  if (!s.zwolniony) return null;
  const K = stanKaruzeli(s);
  if (K.bezPracy) return K.bezPracy;
  const stary = s.kluby[s.mojKlub];
  const pw = powod ?? (s.powodWolny === "zwolniony" ? "zwolniony" : "wygasl");
  const odpr = odprawa ?? (pw === "zwolniony" && stary ? odprawaZwolnienia(s, stary.poziom) : 0);
  if (odpr > 0 && stary) stary.kasa -= odpr;
  const oszcz = Math.max(1500, Math.round((s.trenerPensja ?? 0) * 0.35 / 100) * 100);
  const bp: StanBezPracy = {
    sezon: s.sezon, kolejka: s.kolejka, tygodnie: 0, portfel: oszcz + odpr, swiezosc: pw === "zwolniony" ? 30 + Math.floor(r01() * 20) : 50 + Math.floor(r01() * 20),
    klub: stary?.nazwa ?? "", poziom: stary?.poziom ?? 6, powod: pw, plan: "odpoczynek", oferty: [], odrzucone: [], urazeni: [], wpisy: [],
    wystepyTV: 0, staze: 0, tygodnieKadry: 0,
  };
  K.bezPracy = bp;
  if (pw === "zwolniony") K.rozstania.push({ sezon: s.sezon, kolejka: s.kolejka, klub: bp.klub, typ: "zwolnienie", kwota: odpr, opis: odpr ? `Zwolniony; odprawa ${zl(odpr)}.` : "Zwolniony bez odprawy (umowa amatorska)." });
  if (odpr > 0) wpis(s, bp, "💼", `${stary?.nazwa ?? "Klub"} wypłaca odprawę: ${zl(odpr)} (rozliczenie umowy).`);
  wpis(s, bp, "🚪", `Początek przerwy. Oszczędności: ${zl(bp.portfel)}.`);
  // klub, z którego odchodzisz, dostaje trenera (tymczasowego albo od razu następcę)
  if (stary) { const t = wakatPoGraczu(s, stary.id, s.trener); if (t) wpis(s, bp, "🪑", t); }
  s.propozycjaTrenera = undefined;
  return bp;
}

function wpis(s: StanGry, bp: StanBezPracy, ikona: string, tekst: string) {
  bp.wpisy.unshift({ sezon: s.sezon, kolejka: s.kolejka, tydzien: bp.tygodnie, ikona, tekst });
  if (bp.wpisy.length > 60) bp.wpisy.length = 60;
}

// ——— symulacja świata bez klubu gracza ———
const ZABEZP = ["zarzad", "zaufanieKibicow", "powodWolny", "propozycjaTrenera", "ofertyTrenera", "trenerKontraktDo", "trenerPensja", "kursLicencji",
  "trenerLicencja", "trenerLicencjaOd", "trenerDoszkalanie", "historia", "trenerKariera", "trofeaTrenera", "nagrodyTrenera", "osiagniecia", "dziennik", "cel", "celDlugo", "wyzwanie"] as const;

/** Jeden tydzień świata (7 dni pętlą dalejDzien). Klub, z którego trener odszedł, prowadzi AI; wiadomości o nim są pomijane. */
export function tydzienSwiata(s: StanGry): string[] {
  const kopia: Record<string, string | undefined> = {};
  const rec = s as unknown as Record<string, unknown>;
  for (const k of ZABEZP) kopia[k] = rec[k] === undefined ? undefined : JSON.stringify(rec[k]);
  const auto = s.taktyka.auto;
  const znane = new Set(s.wiadomosci);
  const ligaPrzed = s.kluby[s.mojKlub]?.poziom;
  const wazne: string[] = [];
  try {
    s.taktyka.auto = true;
    s.kursLicencji = undefined; s.trenerLicencja = "PRO"; s.trenerLicencjaOd = s.sezon; // klub AI: bez kar licencyjnych „za gracza”
    s.trenerKontraktDo = s.sezon + 5; s.propozycjaTrenera = undefined; s.zarzad = 60;
    s.zwolniony = false;
    for (let d = 0; d < 7; d++) {
      if (s.koniecSezonu) {
        for (let i = 0; i < 6 && barazDoRozegrania(s); i++) symulujBarazGracza(s);
        s.zwolniony = true; nowySezon(s); s.zwolniony = false;
        wazne.push(`🗓 Nowy sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")} — rusza bez Ciebie na ławce.`);
        continue;
      }
      dalejDzien(s);
      s.konferencja = undefined;
      s.zarzad = 60; s.zwolniony = false;
    }
  } finally {
    s.zwolniony = true; s.taktyka.auto = auto;
    for (const k of ZABEZP) rec[k] = kopia[k] === undefined ? undefined : JSON.parse(kopia[k]!);
    s.trenerKontraktDo = undefined;
    // wiadomości dnia dotyczyły „klubu gracza” (prowadzonego przez AI) — zostawiamy tylko sprawy świata trenerskiego
    s.wiadomosci = s.wiadomosci.filter((w) => znane.has(w) || /^(🔴|🆕|✅|⚖️ .*Komisja ds\. Licencji Klubowych)/.test(w.tekst));
  }
  if (ligaPrzed && s.kluby[s.mojKlub] && s.kluby[s.mojKlub].poziom !== ligaPrzed) wazne.push(`${s.kluby[s.mojKlub].nazwa} zmienia ligę — ${s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa ?? ""}.`);
  return wazne;
}

// ——— oferty ———
function zasieg(s: StanGry, renoma: number, bp: StanBezPracy): [number, number] {
  const ost = bp.poziom; const naj = najwyzszySzczebel(s);
  let od = ost - (renoma >= 60 ? 2 : renoma >= 35 ? 1 : 0);
  od = Math.max(od, naj - 1, 1);
  if (ost >= 5 && od <= 3) od = 4; // z ligi okręgowej / IV ligi nikt nie dzwoni z II ligi
  if (ost >= 4 && od <= 1) od = 2;
  return [od, Math.min(s.ligi.length, ost + 2)];
}
function warunekLicencji(s: StanGry, poziom: number, nazwaLigi: string | undefined, tymczasowy: boolean): { ok: boolean; warunkowo?: string } {
  const wym = wymaganaLicencja(poziom, nazwaLigi, s.sciezka); const ma = (s.trenerLicencja ?? "C") as Licencja;
  const roz = RANGA_LIC[wym] - RANGA_LIC[ma];
  if (roz <= 0) return { ok: true };
  if (roz > 1) return { ok: false };
  // P112: P.21 podręcznika licencyjnego I ligi — przejściowo trener pierwszego zespołu najwyżej 30 dni (wcześniej w grze: 60)
  if (poziom <= 2) return tymczasowy ? { ok: true, warunkowo: `bez UEFA ${wym} najwyżej ${TYMCZASOWY_TRENER_DNI} dni — klub do tego czasu musi zatrudnić trenera z pełnymi uprawnieniami` } : { ok: false };
  return { ok: true, warunkowo: `zgoda warunkowa związku — licencja UEFA ${ma} zamiast ${wym}, pod warunkiem zapisu na kurs UEFA ${wym}` };
}

function nowaOferta(s: StanGry, bp: StanBezPracy, renoma: number): OfertaBezPracy | null {
  const K = stanKaruzeli(s);
  const [od, doP] = zasieg(s, renoma, bp);
  const lato = !!s.koniecSezonu || s.kolejka === 0 || s.okres?.rodzaj === "lato";
  const kand: { id: string; w: number; tym: boolean; zaPlecami: boolean; powod: string }[] = [];
  for (let p = od; p <= doP; p++) {
    const l = s.ligi[p - 1]; if (!l) continue;
    const tab = tabelaLigi(s, l); const n = tab.length || 1; const frac = s.kolejka / (l.terminarz.length || 30);
    tab.forEach((w, i) => {
      const k = s.kluby[w.klubId];
      if (!k || k.id === s.mojKlub || k.rezerwaDla || k.pozaLiga || k.pozaPiramida || k.wycofany) return;
      if (bp.urazeni.includes(k.id) || bp.odrzucone.includes(k.id) || bp.oferty.some((o) => o.klubId === k.id)) return;
      const tym = K.tymczasowi[k.id];
      if (tym) { kand.push({ id: k.id, w: 5, tym: true, zaPlecami: false, powod: `po zwolnieniu trenera drużynę prowadzi tymczasowo ${tym.imie} ${tym.nazwisko}` }); return; }
      if (lato) { if (r01() < 0.08) kand.push({ id: k.id, w: 1, tym: false, zaPlecami: false, powod: "zarząd po sezonie postanowił zmienić trenera" }); return; }
      if (frac > 0.2 && frac < 0.88 && i >= n * 0.6) kand.push({ id: k.id, w: 0.6 + (i / n), tym: frac > 0.6 && r01() < 0.5, zaPlecami: true, powod: `${i + 1}. miejsce na ${n} — zarząd za plecami trenera szuka ratunku` });
    });
  }
  if (!kand.length) return null;
  const suma = kand.reduce((a, c) => a + c.w, 0); let x = r01() * suma; let c = kand[0];
  for (const q of kand) { x -= q.w; if (x <= 0) { c = q; break; } }
  const k = s.kluby[c.id]; const l = s.ligi[k.poziom - 1];
  const lic = warunekLicencji(s, k.poziom, l?.nazwa, c.tym);
  if (!lic.ok) return null;
  const tab = tabelaLigi(s, l); const m = tab.findIndex((w) => w.klubId === k.id) + 1;
  const cel = m && m > tab.length * 0.7 ? "utrzymanie" : m && m <= Math.max(2, tab.length * 0.2) ? "awans" : "miejsce w górnej połowie tabeli";
  let pensja = Math.round(wartoscKontraktuTrenera(k.poziom, k.renoma) * (0.85 + renoma / 200) / 100) * 100;
  if (c.tym) pensja = Math.round(pensja * 0.8 / 100) * 100;
  const o: OfertaBezPracy = {
    klubId: k.id, pensja, lata: c.tym ? 0 : k.poziom <= 3 ? 1 + Math.floor(r01() * 3) : 1 + Math.floor(r01() * 2), tymczasowy: c.tym || undefined, cel,
    premia: c.tym ? Math.round(pensja * 0.3 / 100) * 100 : undefined, wazneTygodni: 2, warunkowo: lic.warunkowo, zaPlecami: c.zaPlecami || undefined, powod: c.powod,
  };
  if (K.tymczasowi[k.id]) K.tymczasowi[k.id].czekaNaGracza = true;
  return o;
}

// ——— działania tygodnia ———
const TV_PROGRAM = ["Studio po kolejce", "Liga od kuchni", "Analiza z tablicą", "Dogrywka", "Szatnia", "Kawa na ławę", "Sobotni przegląd", "Taktyczny poniedziałek"];
const TV_TEMAT = ["analiza pressingu lidera", "kryzys {klub}", "młodzieżowcy w lidze", "stałe fragmenty w ostatniej kolejce", "rotacja bramkarzy", "przepis o młodzieżowcu", "karuzela trenerska", "gra w przewadze"];
const TV_OSTRO = [
  "Twoja uwaga o „braku pomysłu na grę” w {klub} rozeszła się po sieci — w gabinecie prezesa nie było do śmiechu.",
  "Skrytykowałeś na wizji zarząd {klub} — tamtejsi działacze zapamiętają to nazwisko.",
  "Ostra ocena treningów w {klub} („tak się pracowało 20 lat temu”) zrobiła furorę wśród kibiców, ale nie w klubie.",
];
const OBS = [
  "Trzy mecze w tygodniu, notes pełen uwag o {klub}.", "Loża prasowa w {klub} — kilka rozmów z działaczami przy kawie.",
  "Wieczór z analizą nagrań ligi — wnioski o pressingu rywali.", "Mecz rezerw i juniorów — kilka nazwisk na przyszłość.",
  "Odprawa z dawnym asystentem — wymiana pomysłów na trening.", "Konferencja trenerów w ZPN — rozmowy w kuluarach.",
];
const ODP = ["Weekend z rodziną nad jeziorem — telefon wyłączony.", "Tydzień bez telewizora z piłką — głowa odpoczywa.", "Krótki urlop w górach.",
  "Remont w domu, który czekał trzy sezony.", "Bieganie, rower, sen — forma wraca.", "Spotkanie z dawnymi zawodnikami przy grillu."];

function stazKlub(s: StanGry, renoma: number): { klub: string; kraj?: string; koszt: number; tyg: number } {
  if (r01() < 0.45 || renoma < 20) {
    const l = s.ligi[0]; const id = pick(l?.kluby ?? Object.keys(s.kluby)); return { klub: s.kluby[id]?.nazwa ?? "klub Ekstraklasy", koszt: 1500 + Math.floor(r01() * 1500), tyg: 1 + Math.floor(r01() * 2) };
  }
  const prog = renoma >= 60 ? 0 : renoma >= 35 ? 84 : 78; // do topowych klubów Europy trudno się dostać bez nazwiska
  const pula = KLUBY_BAZA.filter((w) => w[5] < (prog || 100) && w[5] >= 60);
  const w = pick(pula.length ? pula : KLUBY_BAZA);
  const KRAJ: Record<string, string> = { GER: "Niemcy", ESP: "Hiszpania", ITA: "Włochy", ENG: "Anglia", FRA: "Francja", NED: "Holandia", POR: "Portugalia", BEL: "Belgia", AUT: "Austria", CZE: "Czechy", DEN: "Dania", SUI: "Szwajcaria", CRO: "Chorwacja", SCO: "Szkocja", TUR: "Turcja" };
  return { klub: w[1], kraj: KRAJ[w[3]] ?? w[3], koszt: 5000 + Math.floor(r01() * 7000), tyg: 2 + Math.floor(r01() * 2) };
}

/** Wybór planu na tydzień. */
export function ustawPlan(s: StanGry, plan: AktywnoscBezPracy): string | null {
  const bp = zapewnijBezPracy(s); if (!bp) return "Masz klub.";
  if (bp.staz && plan !== "staz") return `Trwa staż w ${bp.staz.klub} — jeszcze ${bp.staz.tygodnie} tyg.`;
  if (plan === "kadraWoj" && RANGA_LIC[(s.trenerLicencja ?? "C") as Licencja] < RANGA_LIC.B) return "Konsultacje kadry wojewódzkiej ZPN wymagają licencji min. UEFA B.";
  if (plan === "doszkalanie") {
    // ten sam rdzeń co w klubie (trenerProfil.zaliczDoszkalanie): 15 pkt w cyklu licencji, przedłużenie w ostatnim roku
    const st = stanLicencji(s), h = godzinyDoszkalania(s);
    if (h >= GODZINY_DOSZKALANIA && st.waznaDo - s.sezon > 1) return `Masz komplet ${h} pkt doszkalania — licencję (ważna do 31.12.${st.waznaDo} r.) przedłużysz w ostatnim roku ważności.`;
    const koszt = oplataKonferencji((s.trenerLicencja ?? "C") as Licencja); if (bp.portfel < koszt) return `Brakuje ${zl(koszt - bp.portfel)} na opłatę konferencji.`;
  }
  bp.plan = plan; return null;
}

/** Zapis na kurs licencyjny z własnych pieniędzy (bez klubu). */
export function kursBezKlubu(s: StanGry): string | null {
  const bp = zapewnijBezPracy(s); if (!bp) return "Masz klub — kurs opłaca klub (Sztab → Licencja).";
  const cel = nastepnaLicencja(s); if (!cel) return "Masz już najwyższą licencję UEFA Pro.";
  if (s.kursLicencji) return `Już jesteś na kursie UEFA ${s.kursLicencji.cel} (${s.kursLicencji.pozostalo} tyg. do egzaminu).`;
  const k = KURSY[cel]; const pkt = punktyDorobku(s) + bp.staze + Math.floor(bp.tygodnieKadry / 6);
  if (pkt < k.pkt) return `Za mały dorobek do kursu UEFA ${cel}: ${pkt}/${k.pkt} pkt (sezony, awanse, tytuły; staże i praca z kadrą wojewódzką też się liczą).`;
  if (cel === "PRO") {
    if ((s.trenerLicencjaOd ?? s.sezon) >= s.sezon) return "Na kurs UEFA Pro przyjmowani są trenerzy z licencją UEFA A od co najmniej sezonu (praktyka z licencją A).";
    if (bp.naborProOdrzucony === s.sezon) return "W tym roku nabór na kurs UEFA Pro już się dla Ciebie zamknął — spróbuj w następnym.";
    const r = renomaTrenera(s);
    if (r01() > Math.min(0.92, 0.25 + r / 100)) { bp.naborProOdrzucony = s.sezon; wpis(s, bp, "📝", "Egzamin wstępny na kurs UEFA Pro: zabrakło punktów w rankingu kandydatów (limit miejsc). Nabór raz w roku."); return "Nie dostałeś się na kurs UEFA Pro — limit miejsc, ranking kandydatów. Kolejny nabór za rok."; }
  }
  if (bp.portfel < k.koszt) return `Kurs UEFA ${cel} kosztuje ${zl(k.koszt)}, a masz ${zl(bp.portfel)}.`;
  bp.portfel -= k.koszt; s.kursLicencji = { cel, pozostalo: k.tygodnie };
  wpis(s, bp, "🎓", `Zapis na kurs UEFA ${cel}: ${zl(k.koszt)} z własnej kieszeni, ${k.tygodnie} tyg. zajęć. ${k.opis}`);
  return null;
}

/** Tydzień bez pracy: świat gra dalej, plan tygodnia, kurs, oferty. Zwraca podsumowanie (linie). */
export function czekajTydzien(s: StanGry): string[] {
  const bp = zapewnijBezPracy(s); if (!bp) return [];
  const K = stanKaruzeli(s);
  const out: string[] = [];
  const kursPrzed = s.kursLicencji ? { ...s.kursLicencji } : undefined;
  out.push(...tydzienSwiata(s));
  s.kursLicencji = kursPrzed; // (przywrócony i tak — dla jasności)
  bp.tygodnie++;
  const renoma = renomaTrenera(s);
  const d = (t: string) => t.replace(/\{klub\}/g, () => { const id = pick(s.ligi[Math.min(s.ligi.length, bp.poziom) - 1]?.kluby ?? []); return s.kluby[id] ? dopKlubu(s.kluby[id].nazwa) : "lidera"; });
  // plan tygodnia
  if (bp.staz) {
    bp.staz.tygodnie--; bp.swiezosc = Math.max(0, bp.swiezosc - 2);
    if (bp.staz.tygodnie <= 0) { bp.staze++; K.renomaMod += 1.5; wpis(s, bp, "🧳", `Koniec stażu w ${bp.staz.klub}${bp.staz.kraj ? ` (${bp.staz.kraj})` : ""} — zeszyt pełen ćwiczeń, zaświadczenie do kursu UEFA w teczce.`); out.push(`Staż w ${bp.staz.klub} zakończony.`); bp.staz = undefined; bp.plan = "obserwacje"; }
  } else switch (bp.plan) {
    case "odpoczynek": bp.swiezosc = Math.min(100, bp.swiezosc + 20); wpis(s, bp, "🏡", wariant(s, "bp.odp", ODP)); break;
    case "obserwacje": bp.swiezosc = Math.min(100, bp.swiezosc + 6); bp.portfel -= 200; K.renomaMod += 0.3; wpis(s, bp, "🔭", d(wariant(s, "bp.obs", OBS))); break;
    case "staz": {
      const st = stazKlub(s, renoma);
      if (bp.portfel < st.koszt) { wpis(s, bp, "💸", `Staż w ${st.klub} kosztowałby ${zl(st.koszt)} — za mało oszczędności.`); bp.plan = "obserwacje"; break; }
      bp.portfel -= st.koszt; bp.staz = { klub: st.klub, kraj: st.kraj, tygodnie: st.tyg, koszt: st.koszt };
      wpis(s, bp, "✈️", `Wyjazd na staż: ${st.klub}${st.kraj ? ` (${st.kraj})` : ""}, ${st.tyg} tyg., koszt ${zl(st.koszt)} (podróż, hotel, tłumacz).`); break;
    }
    case "tv": {
      const stacja = pick(STACJE_TV); const honor = Math.round((300 + renoma * 30) / 50) * 50;
      bp.portfel += honor; bp.wystepyTV++; bp.ostatnieTV = bp.tygodnie; K.renomaMod += 0.6; bp.swiezosc = Math.min(100, bp.swiezosc + 4);
      wpis(s, bp, "🎙", `${stacja}, „${wariant(s, "bp.tvp", TV_PROGRAM)}” — temat: ${d(wariant(s, "bp.tvt", TV_TEMAT))}. Honorarium ${zl(honor)}.`);
      if (r01() < 0.15) { const l = s.ligi[Math.min(s.ligi.length, bp.poziom) - 1]; const id = pick(l?.kluby ?? []); const k = s.kluby[id];
        if (k && id !== s.mojKlub) { bp.urazeni.push(id); wpis(s, bp, "🌶", wariant(s, "bp.ostro", TV_OSTRO).replace(/\{klub\}/g, dopKlubu(k.nazwa))); } }
      break;
    }
    case "kadraWoj": { const z = 250 + Math.floor(r01() * 350); bp.portfel += z; bp.tygodnieKadry++; K.renomaMod += 0.25; bp.swiezosc = Math.min(100, bp.swiezosc + 5);
      wpis(s, bp, "🧢", `Konsultacja kadry wojewódzkiej (rocznik U-${13 + Math.floor(r01() * 3)}) — ${zl(z)}, kilku chłopaków z talentem.`); break; }
    case "doszkalanie": { const w: { tekst?: string } = {};
      const blad = zaliczDoszkalanie(s, "konferencja", { ile: () => bp.portfel, zaplac: (z) => { bp.portfel -= z; } }, w);
      wpis(s, bp, "📚", blad ?? (w.tekst ?? "Konferencja szkoleniowa zaliczona.").replace(/^🎓\s*/, ""));
      bp.plan = "obserwacje"; break; }
  }
  // kurs licencyjny (z własnych pieniędzy) — tydzień zajęć
  if (s.kursLicencji) { const t = tydzienKursu(s); if (t) { wpis(s, bp, "🎓", t); out.push(t); } }
  // oferty: wygasanie i nowe
  for (const o of bp.oferty) o.wazneTygodni--;
  const wygasle = bp.oferty.filter((o) => o.wazneTygodni <= 0);
  for (const o of wygasle) { const k = s.kluby[o.klubId]; wpis(s, bp, "⌛", `${k?.nazwa ?? "Klub"} nie czekał dłużej — oferta wygasła.`); if (K.tymczasowi[o.klubId]) K.tymczasowi[o.klubId].czekaNaGracza = false; }
  bp.oferty = bp.oferty.filter((o) => o.wazneTygodni > 0);
  const lato = !!s.koniecSezonu || s.kolejka <= 1 || s.okres?.rodzaj === "lato";
  const p = 0.06 + renoma * 0.004 + (bp.ostatnieTV != null && bp.tygodnie - bp.ostatnieTV <= 3 ? 0.05 : 0) + (lato ? 0.08 : 0) + (bp.plan === "obserwacje" ? 0.03 : 0) - (bp.tygodnie > 30 ? 0.04 : 0);
  if (bp.oferty.length < 3 && r01() < p) {
    const o = nowaOferta(s, bp, renoma);
    if (o) { bp.oferty.push(o); const k = s.kluby[o.klubId]; const t = `📨 ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa ?? ""}) dzwoni z ofertą${o.tymczasowy ? " — na „strażaka” do końca sezonu" : ""}: ${zl(o.pensja)}/sezon. Cel: ${o.cel}.`; wpis(s, bp, "📨", t); out.push(t); }
  }
  if (bp.tygodnie === 26) wpis(s, bp, "📉", "Pół roku bez pracy — środowisko zaczyna zapominać nazwisko. Media, staże i kurs pomagają wrócić do obiegu.");
  if (bp.portfel < 0) bp.portfel = 0;
  return out;
}

/** Czekaj do pierwszej oferty (najwyżej `maks` tygodni). */
export function czekajDoOferty(s: StanGry, maks = 6): string[] {
  const bp = zapewnijBezPracy(s); if (!bp) return [];
  const przed = bp.oferty.length; const out: string[] = [];
  for (let i = 0; i < maks; i++) { out.push(...czekajTydzien(s)); if ((stanKaruzeli(s).bezPracy?.oferty.length ?? 0) > przed) break; }
  return out;
}

/** Przyjęcie oferty — nowy klub (przejmijKlub), warunki z oferty. */
export function przyjmijOferteBezPracy(s: StanGry, idx: number): string | null {
  const K = stanKaruzeli(s); const bp = K.bezPracy; const o = bp?.oferty[idx]; if (!bp || !o) return "Oferta już nieaktualna.";
  const k = s.kluby[o.klubId]; if (!k) return "Klub niedostępny.";
  const stary = k.trenerNazwisko && !K.tymczasowi[k.id] ? `${k.trenerImie ?? ""} ${k.trenerNazwisko}`.trim() : null;
  przejmijKlub(s, k.id);
  s.trenerPensja = o.pensja;
  s.trenerKontraktDo = o.tymczasowy ? s.sezon : s.sezon + Math.max(1, o.lata) - 1;
  const msg = [`✍️ Podpisujesz umowę z ${k.nazwa}${o.tymczasowy ? " — do końca sezonu, „strażak” z zadaniem: " + o.cel : `: ${zl(o.pensja)}/sezon na ${o.lata} ${o.lata === 1 ? "sezon" : "sezony"}`}.`];
  if (stary && o.zaPlecami) msg.push(`Zarząd ${dopKlubu(k.nazwa)} rozwiązał umowę z ${stary} — dowiedział się z mediów.`);
  if (o.warunkowo) msg.push(`⚠ ${o.warunkowo[0].toUpperCase()}${o.warunkowo.slice(1)}.`);
  if (o.premia) msg.push(`Premia za cel (${o.cel}): ${zl(o.premia)}, a przy jego realizacji zarząd chce rozmawiać o dłuższej umowie.`);
  for (const t of msg) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
  return null;
}
export function odrzucOferteBezPracy(s: StanGry, idx: number): string | null {
  const K = stanKaruzeli(s); const bp = K.bezPracy; const o = bp?.oferty[idx]; if (!bp || !o) return "Oferta już nieaktualna.";
  bp.oferty.splice(idx, 1); bp.odrzucone.push(o.klubId); if (bp.odrzucone.length > 30) bp.odrzucone.shift();
  if (K.tymczasowi[o.klubId]) K.tymczasowi[o.klubId].czekaNaGracza = false;
  wpis(s, bp, "🙅", `Odmówiłeś ${dopKlubu(s.kluby[o.klubId]?.nazwa ?? "klubu")}.`);
  return null;
}

ustawHakBezPracy(zapewnijBezPracy); // 2.1.19: trener po upadłości klubu (nadzorFinansowy/trener.ts)
