// Punkt 1 — szkoła i matura młodego zawodnika. Typ szkoły (szkoła mistrzostwa sportowego, liceum z klasą sportową, liceum,
// technikum, branżowa), klasa, średnia, frekwencja, przygotowanie; zwolnienia na mecze; sprawdziany (decyzja: nauka czy
// trening); matura w maju (harmonogram 2027), wyniki w lipcu, poprawka w sierpniu; świadectwo na koniec roku.
// Wpływ: stres i sen (dieta.ts), forma, morale, relacje z rodzicami i trenerem, drobny rozwój techniki w SMS.
import type { StanGry, Zawodnik } from "../types";
import { cechaOsoby, cl, dzienS, logS, losS, niedawno, poziomOsoby } from "./stan";
import { KLAS, MATURA, PRZEDMIOTY_MATURY, ROZSZERZENIA, ROK_SZKOLNY } from "./zasady";
import { nowaDecyzja } from "./decyzje";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS, wMiescieS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import type { OsobaS, SzkolaS, TypSzkoly } from "./typy";
import { um } from "../umiejetnosci";

export const NAZWA_SZKOLY: Record<TypSzkoly, string> = {
  sms: "Szkoła Mistrzostwa Sportowego", liceumSport: "liceum z klasą sportową", liceum: "liceum ogólnokształcące",
  technikum: "technikum", branzowa: "szkoła branżowa", studia: "studia", brak: "—",
};
const MS_SZKOLY: Record<TypSzkoly, string> = { sms: "w szkole mistrzostwa sportowego", liceumSport: "w liceum z klasą sportową", liceum: "w liceum ogólnokształcącym", technikum: "w technikum", branzowa: "w szkole branżowej", studia: "na uczelni", brak: "w szkole" };
const PRZEDMIOTY_SPR = ["matematyki", "polskiego", "angielskiego", "historii", "biologii", "chemii", "fizyki", "geografii"];

/** Czy dziś jest dzień nauki (rok szkolny, bez przerwy świątecznej i ferii — ferie model: 2 tygodnie od połowy stycznia/lutego). */
export function dzienSzkolny(mmdd: string, dow: number): boolean {
  if (dow === 0 || dow === 6) return false;
  if (mmdd > ROK_SZKOLNY.koniec && mmdd < ROK_SZKOLNY.start) return false; // wakacje
  if (mmdd >= "12-22" || mmdd <= "01-01") return false; // przerwa świąteczna
  if (mmdd >= "01-26" && mmdd <= "02-08") return false; // ferie (model: tydzień 26.01–8.02)
  return true;
}

function initSzkola(s: StanGry, z: Zawodnik, o: OsobaS) {
  if (z.wiek > 19) return;
  const r = losS(s, "szkola-init", z.id);
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const akademiaWysoka = !!k && k.poziom <= 3 && (k.juniorzy ?? []).includes(z.id);
  const typ: TypSzkoly = akademiaWysoka ? (r.f() < 0.55 ? "sms" : "liceumSport") : r.wazone(["liceum", "technikum", "branzowa", "liceumSport"] as TypSzkoly[], (t) => ({ liceum: 38, technikum: 34, branzowa: 14, liceumSport: 14 } as Record<string, number>)[t]) ?? "liceum";
  const klasMax = KLAS[typ];
  const klasa = cl(z.wiek - 14, 1, klasMax);
  const gotowy = z.wiek - 14 > klasMax; // już po szkole
  const miasto = k?.miasto ?? "";
  const prof = um(z, "prof") / 100;
  const sz: SzkolaS = {
    typ, klasa, klasMax, nazwa: `${NAZWA_SZKOLY[typ]}${miasto ? ` ${wMiescieS(miasto)}` : ""}`,
    srednia: Math.round((2.8 + prof * 1.8 + r.f() * 0.9) * 100) / 100, frekwencja: Math.round(80 + r.f() * 16), nauka: Math.round(30 + prof * 40 + r.f() * 15),
    rozszerzenie: r.wybierz(ROZSZERZENIA), zwolnienia: 0, ukonczona: gotowy || undefined,
  };
  // szkoła branżowa I stopnia nie kończy się egzaminem maturalnym (ustawa Prawo oświatowe) — absolwent bez wpisu matury
  if (gotowy && typ !== "branzowa") sz.matura = { rok: s.sezon, wyniki: {}, zdana: true };
  o.szkola = sz;
}

/** Wyniki matury — przygotowanie, średnia, stres i los osoby; ≥ 30% z każdego przedmiotu obowiązkowego. */
export function wynikiMatury(s: StanGry, z: Zawodnik, o: OsobaS, rok: number): { wyniki: Record<string, number>; zdana: boolean } {
  const sz = o.szkola!; const r = losS(s, "matura", z.id, rok);
  const baza = sz.nauka * 0.55 + (sz.srednia - 2) * 9 - o.stres * 0.15 + (sz.typ === "branzowa" ? -8 : sz.typ === "technikum" ? -2 : 0);
  const wyniki: Record<string, number> = {};
  for (const p of PRZEDMIOTY_MATURY) wyniki[p] = Math.round(cl(baza + (r.f() - 0.4) * 30 + (p === "angielski" ? 8 : p === "matematyka" ? -6 : 2), 2, 100));
  wyniki[sz.rozszerzenie] = Math.round(cl(baza - 12 + (r.f() - 0.4) * 30, 0, 100));
  return { wyniki, zdana: PRZEDMIOTY_MATURY.every((p) => wyniki[p] >= MATURA.prog) };
}

function dzienSzkoly(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia) {
  const sz = o.szkola; if (!sz || sz.ukonczona) return;
  const prof = um(z, "prof") / 100;
  const sl = () => slotyOsoby(z, { wSzkole: MS_SZKOLY[sz.typ], przedmiot: "", rozszerzenie: sz.rozszerzenie });
  const maturzysta = sz.klasa >= sz.klasMax && sz.typ !== "branzowa";
  // tydzień nauki: przygotowanie rośnie z profesjonalizmem, spada przy obciążeniu (szczebel seniorski, dług snu, zwolnienia)
  if (c.tydzien && dzienSzkolny(c.mmdd, 2)) {
    const r = losS(s, "szkola-tydz", z.id, c.d);
    const obc = poziomOsoby(s, z) <= 4 ? 1.2 : 0.7;
    const d = prof * 3 - obc * 1.6 - (o.dieta.dlugSnu > 6 ? 1 : 0) + (sz.typ === "sms" ? 0.6 : 0) + (r.f() - 0.5) * 2 + (maturzysta && c.mies >= 2 && c.mies <= 4 ? 1.2 : 0);
    sz.nauka = cl(Math.round((sz.nauka + d) * 10) / 10, 0, 100);
    sz.srednia = Math.round(cl(sz.srednia + ((2 + sz.nauka / 100 * 4) - sz.srednia) * 0.04, 1, 6) * 100) / 100;
    if (sz.typ === "sms") zastosujSkutki(s, z, o, { atr: { tech: 0.04, przyj: 0.03 } }, c.iso, "szkola");
    if (maturzysta && c.mies >= 3 && c.mies <= 5) o.stres = cl(o.stres + 2.5, 0, 100);
  }
  // zwolnienie na mecz wyjazdowy w dniu nauki
  if (dzienSzkolny(c.mmdd, c.dow) && c.dow === 5 && poziomOsoby(s, z) <= 6 && !niedawno(s, o, "zwolnienie", 21, false) && losS(s, "zwol", z.id, c.d).szansa(0.15)) {
    o.ost.zwolnienie = c.d; sz.zwolnienia++; sz.frekwencja = cl(sz.frekwencja - 0.6, 40, 100);
    logS(s, o, "szkola", "📝", tekstS(s, "szkola_zwolnienie", `${z.id}|${c.d}`, sl()), 1);
  }
  // sprawdzian — decyzja: nauka czy trening (co ok. 4 tygodnie)
  if (dzienSzkolny(c.mmdd, c.dow) && c.dow === 2 && !niedawno(s, o, "sprawdzian", 24, false) && losS(s, "spr", z.id, c.d).szansa(0.35)) {
    o.ost.sprawdzian = c.d;
    const przedmiot = losS(s, "spr-p", z.id, c.d).wybierz(PRZEDMIOTY_SPR);
    nowaDecyzja(s, z, o, { kod: "szkola", rodzaj: "sprawdzian", tytul: `Sprawdzian z ${przedmiot}`, opis: tekstS(s, "szkola_sprawdzian", `${z.id}|${c.d}`, { ...sl(), przedmiot, przedmiotD: przedmiot }), opcje: [
      { kod: "nauka", tekst: "Odpuszczam zajęcia dodatkowe i się uczę", skutki: { nauka: 7, forma: -0.1, relTrener: -1, relRodzina: 2 } },
      { kod: "oba", tekst: "Trening, a nauka w nocy", skutki: { nauka: 3, sen: -1.5, stres: 5 } },
      { kod: "trening", tekst: "Trening ważniejszy — idę na żywioł", skutki: { nauka: -4, forma: 0.1, relRodzina: -3, relTrener: 1 } },
    ] });
  }
  // matura: zapowiedź na miesiąc przed i decyzja o tygodniu wolnym od klubu
  if (maturzysta && c.mmdd === "04-06") {
    const dni = Math.round((Date.UTC(c.rok, 4, 4) - Date.UTC(c.rok, 3, 6)) / 86400000);
    nowaDecyzja(s, z, o, { kod: "szkola", rodzaj: "matura", kto: "osoba", dni: 3, tytul: "Matura za miesiąc", opis: tekstS(s, "szkola_matura_przed", `${z.id}|${c.rok}`, { ...sl(), dni }), opcje: [
      { kod: "wolne", tekst: "Proszę klub o tydzień wolnego na egzaminy", skutki: { nauka: 14, forma: -0.3, kondycja: -6, relTrener: -2, stres: -8 } },
      { kod: "dniEgz", tekst: "Zwolnienia tylko w dni egzaminów", skutki: { nauka: 7, stres: -3 } },
      { kod: "gram", tekst: "Gram normalnie, piszę z marszu", skutki: { nauka: -2, stres: 10, relTrener: 2 } },
    ] });
  }
  if (maturzysta && c.mmdd === MATURA.wyniki && !sz.matura) {
    const w = wynikiMatury(s, z, o, c.rok);
    sz.matura = { rok: c.rok, wyniki: w.wyniki, zdana: w.zdana };
    const werdykt = w.zdana ? "Matura zdana!" : "Jeden przedmiot poniżej 30% — w sierpniu poprawka.";
    logS(s, o, "szkola", w.zdana ? "🎓" : "📚", tekstS(s, "szkola_matura_wynik", `${z.id}|${c.rok}`, { ...sl(), ...Object.fromEntries(PRZEDMIOTY_MATURY.map((p) => [p, w.wyniki[p]])), roz: w.wyniki[sz.rozszerzenie], werdykt }), 3);
    zastosujSkutki(s, z, o, w.zdana ? { morale: 6, relRodzina: 10, stres: -25 } : { morale: -8, relRodzina: -6, stres: 5 }, c.iso, "szkola");
    if (w.zdana) sz.ukonczona = true; else sz.matura.poprawka = true;
  }
  if (sz.matura?.poprawka && c.mmdd === "09-10") {
    const zd = losS(s, "poprawka", z.id, c.rok).f() < 0.55 + sz.nauka / 250;
    sz.matura = { ...sz.matura, zdana: zd, poprawka: false }; sz.ukonczona = true;
    logS(s, o, "szkola", zd ? "🎓" : "📚", zd ? "Poprawka matury zdana — świadectwo dojrzałości w ręku." : "Poprawka nieudana. Świadectwo ukończenia szkoły jest, matura do powtórki za rok — na razie liczy się piłka i praca.", 2);
    zastosujSkutki(s, z, o, zd ? { morale: 5, relRodzina: 6, stres: -15 } : { morale: -4, stres: -10 }, c.iso, "szkola");
  }
  // koniec roku szkolnego: świadectwo, promocja do następnej klasy
  if (c.mmdd === ROK_SZKOLNY.koniec) {
    const pasek = sz.srednia >= 4.75 && sz.frekwencja >= 80;
    const nieZdaje = sz.srednia < 2;
    const komentarz = pasek ? "Świadectwo z biało-czerwonym paskiem!" : nieZdaje ? "Rada pedagogiczna: klasa do powtórzenia." : sz.srednia >= 4 ? "Solidny rok mimo treningów." : "Rodzice wzdychają, ale promocja jest.";
    logS(s, o, "szkola", pasek ? "🏅" : "📄", tekstS(s, "szkola_swiadectwo", `${z.id}|${c.rok}`, { ...sl(), srednia: sz.srednia.toFixed(2).replace(".", ","), frekwencja: Math.round(sz.frekwencja), komentarz }), pasek ? 2 : 1);
    zastosujSkutki(s, z, o, pasek ? { morale: 3, relRodzina: 5 } : nieZdaje ? { morale: -6, relRodzina: -15, stres: 8 } : {}, c.iso, "szkola");
    if (!nieZdaje && sz.klasa < sz.klasMax) sz.klasa++;
    else if (!nieZdaje && sz.typ === "branzowa") sz.ukonczona = true;
    sz.frekwencja = Math.round(82 + cechaOsoby(z, "frekw") * 14); sz.zwolnienia = 0;
  }
  void dzienS;
}

zarejestrujSmaczek({ kod: "szkola", nazwa: "Szkoła i matura", ikona: "🎓", punkt: 1, init: initSzkola, dzien: dzienSzkoly });
