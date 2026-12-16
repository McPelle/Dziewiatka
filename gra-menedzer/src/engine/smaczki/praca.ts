// Punkt 11 — praca i studia amatorów (IV liga i niżej; umowy amatorskie wyżej, część zawodników III ligi). Zawód i pracodawca
// (fikcyjny), etat (pełny, pół, zmiany, dorywcza), pensja (nie niżej niż płaca minimalna 2026/2027), staż i urlop wg Kodeksu
// pracy (20/26 dni, 4 dni na żądanie, staż z lat nauki), konflikt grafiku z meczem (urlop, urlop na żądanie, zamiana zmiany,
// opuszczenie meczu), zmęczenie po pracy fizycznej, propozycja awansu, studia (stacjonarne/zaoczne, sesje, dyplom).
// Po maturze młody zawodnik-amator wybiera: studia, praca albo tylko piłka (decyzja).
import type { StanGry, Zawodnik } from "../types";
import { amatorOsoby, cechaOsoby, cl, dzienS, dzisData, logS, losS, niedawno, poziomOsoby } from "./stan";
import { placaMinimalna, URLOP, netto } from "./zasady";
import { hakDecyzji, nowaDecyzja } from "./decyzje";
import { ksiegujS, zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import { KIERUNKI, PRACODAWCY, ZAWODY } from "./nazwy";
import type { OsobaS, PracaS } from "./typy";
import type { Rng } from "../generatorWydarzen/los";

/** Czy osoba łączy piłkę z pracą/nauką (amator albo część III ligi). */
export function laczyZPraca(s: StanGry, z: Zawodnik): boolean {
  return amatorOsoby(s, z) || (poziomOsoby(s, z) === 4 && z.kontraktTyp !== "zawodowy" && cechaOsoby(z, "etatIII") < 0.5);
}
/** Staż do wymiaru urlopu: lata pracy + lata nauki (szkoła średnia 4, studia 8). */
export const stazUrlopowy = (p: PracaS, studiaUkonczone: boolean) => p.stazLat + (studiaUkonczone ? 8 : 4);
export const wymiarUrlopu = (p: PracaS, studiaUkonczone = false) => (stazUrlopowy(p, studiaUkonczone) >= URLOP.stazDlugi ? URLOP.dlugi : URLOP.krotki);
export function firmaZawodu(p: PracaS, z: Zawodnik): string {
  const kod = ZAWODY.find((x) => x.nazwa === p.zawod)?.kod ?? "";
  const l = PRACODAWCY[kod] ?? ["miejscowej firmie"];
  return l[Math.floor(cechaOsoby(z, "firma") * l.length) % l.length];
}

export function nowaPraca(s: StanGry, z: Zawodnik, r: Rng, rok: number, student = false, pierwszyRok = false): PracaS {
  const zaw = r.wazone(ZAWODY, (x) => (x.kod === "informatyk" ? 0.6 : 1)) ?? ZAWODY[0];
  const min = placaMinimalna(rok).mies;
  const etat: PracaS["etat"] = student ? (r.f() < (pierwszyRok ? 0.7 : 0.5) ? "dorywcza" : "brak") : r.f() < zaw.zmiany ? "zmiany" : r.f() < 0.12 ? "pol" : "pelny";
  const pensja = etat === "brak" ? 0 : etat === "dorywcza" ? Math.round(min * 0.4) : etat === "pol" ? Math.max(min / 2, Math.round(zaw.pensja * 0.5)) : Math.max(min, Math.round(zaw.pensja * (0.85 + r.f() * 0.3) / 10) * 10);
  const p: PracaS = { zawod: student ? (etat === "dorywcza" ? "praca dorywcza (kelner, magazyn, korepetycje)" : "student") : zaw.nazwa, etat, fizyczna: student ? false : zaw.fizyczna, pensja, stazLat: Math.max(0, z.wiek - (student ? 99 : 20)), urlop: 0, naZadanie: URLOP.naZadanie, relacja: Math.round(50 + r.f() * 30), rok };
  if (student) p.studia = { kierunek: r.wybierz(KIERUNKI), tryb: r.f() < 0.6 ? "stacjonarne" : "niestacjonarne", rok: pierwszyRok ? 1 : cl(z.wiek - 18, 1, 5), lat: r.f() < 0.5 ? 3 : 5, od: pierwszyRok ? rok : undefined };
  p.urlop = etat === "pelny" || etat === "zmiany" || etat === "pol" ? wymiarUrlopu(p) : 0;
  return p;
}

function initPraca(s: StanGry, z: Zawodnik, o: OsobaS) {
  if (!laczyZPraca(s, z) || z.wiek < 18 || (o.szkola && !o.szkola.ukonczona)) return;
  const r = losS(s, "praca-init", z.id);
  const student = z.wiek <= 24 && r.f() < 0.38;
  o.praca = nowaPraca(s, z, r, dzisData(s).getFullYear(), student);
}

hakDecyzji("poMaturze", (s, z, o, _d, op) => {
  const r = losS(s, "po-maturze", z.id);
  if (op.kod === "studia") o.praca = nowaPraca(s, z, r, dzisData(s).getFullYear(), true, true);
  else if (op.kod === "praca") o.praca = nowaPraca(s, z, r, dzisData(s).getFullYear(), false);
  else o.praca = { zawod: "tylko piłka", etat: "brak", fizyczna: false, pensja: 0, stazLat: 0, urlop: 0, naZadanie: URLOP.naZadanie, relacja: 50, rok: dzisData(s).getFullYear() };
});
hakDecyzji("awans", (_s, _z, o, _d, op) => { if (op.kod === "tak" && o.praca) { o.praca.pensja = Math.round(o.praca.pensja * 1.22 / 10) * 10; o.praca.etat = "pelny"; o.praca.zawod = `${o.praca.zawod} (kierownik zmiany)`; } });

function dzienPracy(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia) {
  // po maturze — wybór drogi (amator, wrzesień)
  if (!o.praca && o.szkola?.ukonczona && c.mmdd === "09-02" && laczyZPraca(s, z) && z.wiek >= 18) {
    nowaDecyzja(s, z, o, { kod: "praca", rodzaj: "poMaturze", tytul: "Co po szkole?", opis: "Szkoła skończona. Piłka na tym szczeblu nie da utrzymania — trzeba zdecydować, co dalej poza boiskiem.", dni: 5, opcje: [
      { kod: "studia", tekst: "Studia (i dorywcza praca)", skutki: { relRodzina: 6, stres: 3 } },
      { kod: "praca", tekst: "Praca na etat", skutki: { morale: 1, stres: 2 } },
      { kod: "pilka", tekst: "Na razie tylko piłka", skutki: { relRodzina: -8, morale: 3 } },
    ] });
    return;
  }
  const p = o.praca; if (!p) return;
  const r = losS(s, "praca", z.id, c.d);
  const firma = firmaZawodu(p, z);
  // nowy rok kalendarzowy: pula urlopu i dni na żądanie od nowa, staż +1
  if (c.nowyRok && p.rok !== c.rok) { p.rok = c.rok; if (p.etat !== "brak" && p.etat !== "dorywcza") { p.stazLat++; p.urlop = wymiarUrlopu(p); p.naZadanie = URLOP.naZadanie; } if (p.pensja && p.pensja < placaMinimalna(c.rok).mies && (p.etat === "pelny" || p.etat === "zmiany")) p.pensja = placaMinimalna(c.rok).mies; }
  // wynagrodzenie (10. dnia miesiąca, netto — uproszczone)
  if (c.dzienMies === 10 && p.pensja > 0) ksiegujS(o, c.iso, "praca", netto(p.pensja, p.etat === "dorywcza" ? "zlecenie" : "oPrace", z.wiek, !!p.studia));
  // zmęczenie po pracy w dni treningowe
  if (c.trening && p.etat !== "brak" && c.dow >= 1 && c.dow <= 5) z.kondycja = cl(Math.round((z.kondycja - (p.fizyczna ? 0.8 : 0.3)) * 10) / 10, 0, 100);
  if (c.trening && p.fizyczna && c.dow === 2 && !niedawno(s, o, "zmeczPraca", 40) && r.f() < 0.3) logS(s, o, "praca", "🦺", tekstS(s, "praca_zmeczenie", `${z.id}|${c.d}`, slotyOsoby(z, { firma })), 1);
  // fizyczna praca — co miesiąc trochę siły (i zmęczenia)
  if (c.nowyMiesiac && p.fizyczna) zastosujSkutki(s, z, o, { atr: { sila: 0.08 } }, c.iso, "praca");
  // konflikt grafiku z meczem (poniedziałek tygodnia meczowego)
  if (c.dow === 1 && !c.okres && (p.etat === "zmiany" || p.etat === "pelny" || p.etat === "pol") && !niedawno(s, o, "grafik", 13, false) && r.f() < (p.etat === "zmiany" ? 0.18 : 0.05)) {
    o.ost.grafik = c.d;
    const dzien1 = Math.round(p.pensja / 21);
    nowaDecyzja(s, z, o, { kod: "praca", rodzaj: "grafik", tytul: "Praca w dniu meczu", opis: tekstS(s, "praca_konflikt", `${z.id}|${c.d}`, slotyOsoby(z, { firma, rywal: "rywalem", urlop: p.urlop })), dni: 3, opcje: [
      { kod: "urlop", tekst: `Biorę dzień urlopu (zostało ${p.urlop})`, skutki: { morale: 1 }, wymaga: "urlop" },
      { kod: "naZadanie", tekst: `Urlop na żądanie (zostało ${p.naZadanie} z 4)`, skutki: { relPraca: -3 }, wymaga: "naZadanie" },
      { kod: "zamiana", tekst: "Zamieniam się zmianą z kolegą (noc przed meczem)", skutki: { relPraca: 1, sen: -2, kondycja: -8 } },
      { kod: "praca", tekst: "Idę do pracy — mecz beze mnie", skutki: { nieobecny: "praca w dniu meczu", relTrener: -4, morale: -3, relPraca: 3, kasa: Math.round(dzien1 * 0.5) } },
    ] });
  }
  // propozycja awansu (raz w roku, wiosną)
  if (c.mmdd === "03-16" && p.etat !== "brak" && p.etat !== "dorywcza" && !p.studia && p.relacja >= 60 && r.f() < 0.25) {
    nowaDecyzja(s, z, o, { kod: "praca", rodzaj: "awans", tytul: "Awans w pracy", opis: tekstS(s, "praca_awans", `${z.id}|${c.rok}`, slotyOsoby(z, { firma })), dni: 5, opcje: [
      { kod: "tak", tekst: "Przyjmuję — więcej pieniędzy, mniej czasu", skutki: { relPraca: 6, stres: 6, morale: 2 } },
      { kod: "nie", tekst: "Odmawiam — piłka potrzebuje popołudni", skutki: { relPraca: -6, relTrener: 2 } },
    ] });
  }
  // studia: sesje (zimowa i letnia), nowy rok akademicki, dyplom
  const st = p.studia;
  if (st) {
    if ((c.mmdd === "01-27" || c.mmdd === "06-12") && !niedawno(s, o, "sesja", 60, false)) {
      o.ost.sesja = c.d;
      nowaDecyzja(s, z, o, { kod: "praca", rodzaj: "sesja", tytul: "Sesja egzaminacyjna", opis: tekstS(s, "praca_sesja", `${z.id}|${c.d}`, slotyOsoby(z, { kierunek: st.kierunek, rok: st.rok })), dni: 3, opcje: [
        { kod: "nauka", tekst: "Dwa tygodnie nauki, treningi na pół gwizdka", skutki: { forma: -0.25, relTrener: -2, stres: -6, relRodzina: 3 } },
        { kod: "oba", tekst: "Godzę jedno z drugim (mniej snu)", skutki: { sen: -4, stres: 8 } },
        { kod: "warunek", tekst: "Biorę warunek — piłka teraz ważniejsza", skutki: { morale: -2, relRodzina: -6, kasa: -400 } },
      ] });
    }
    if (c.mmdd === "10-01") {
      if (st.rok >= st.lat) {
        logS(s, o, "praca", "🎓", `Dyplom ukończenia studiów (${st.kierunek}) — ${st.lat === 3 ? "licencjat" : "magister"}. Teraz praca w zawodzie albo dalej piłka i dorywcze zlecenia.`, 3);
        zastosujSkutki(s, z, o, { morale: 6, relRodzina: 10 }, c.iso, "praca");
        const np = nowaPraca(s, z, losS(s, "po-studiach", z.id, c.rok), c.rok, false); np.urlop = wymiarUrlopu(np, true); o.praca = np;
      } else if ((st.od ?? 0) < c.rok) st.rok++;
    }
  }
  void dzienS;
}

zarejestrujSmaczek({ kod: "praca", nazwa: "Praca i studia", ikona: "🧰", punkt: 11, init: initPraca, dzien: dzienPracy });
