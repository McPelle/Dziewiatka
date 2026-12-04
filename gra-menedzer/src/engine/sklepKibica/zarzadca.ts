// Sklep kibica — zarządca (tryb automatyczny), koszty stałe, umowa z producentem/drukarnią, przełom sezonu,
// transfery (efekt gwiazdy, wyprzedaż nadruków po odejściu), nastroje kupujących.
import { Los } from "../generatorSwiata/los";
import { firmaRoli } from "../generatorFinansow/firmy";
import { budzetKlubu } from "../generatorFinansow/budzet";
import { cenaRef, nakladMin } from "./katalog";
import {
  bazaKibicow, cenaEfektywna, dataZNrD, dostepnosc, kanalyCodzienne, kosztProduktu, mnoznikDnia, mnoznikProduktu, mojKlub, nadruk,
  nazwaProduktu, pozycja, sezonSklepu, szablonPozycji, wiad, wszystkieSzablony, zamow, zdarzenie, zlT,
} from "./rdzen";
import { podatekSklepu } from "./zasady";
import type { PozycjaMagazynu, StanSklepuKibica, SzablonProduktu, UmowaProducenta } from "./typy";
import type { StanGry, Zawodnik } from "../types";
import { imieINazwisko } from "../odmiana";

const ip = (p: number) => Math.max(0, Math.min(11, p - 1));

// ——— prognoza i automatyczne zamówienia ———

/** Oczekiwana sprzedaż pozycji w najbliższych `dni` dniach (próbkowanie co 7 dni, bez losu). */
export function prognoza(s: StanGry, st: StanSklepuKibica, sz: SzablonProduktu, p: PozycjaMagazynu, od: number, dni: number): number {
  const k = mojKlub(s);
  const kan = kanalyCodzienne(s, st);
  const sumaKan = Math.min(1.35, Object.values(kan).reduce((a, x) => a + (x ?? 0), 0));
  const stoisko = (k.obiekty.sklep ?? 0) > 0 ? 1 + 0.25 * (k.obiekty.sklep ?? 0) : 0.85;
  const baza = bazaKibicow(s, st) / 1000 * sz.popyt / 365;
  let suma = 0;
  const krok = 7;
  for (let i = 0; i < dni; i += krok) {
    const d = dataZNrD(od + i);
    const mies = d.getMonth() + 1;
    const sezonGry = mies === 6 || mies === 7 && d.getDate() < 15 || mies === 1 ? 0.3 : 1; // przerwy w rozgrywkach — mniej meczów u siebie
    const lam = baza * ((1 - sz.meczowy) * sumaKan + sz.meczowy * stoisko * sezonGry) * mnoznikDnia(s, st, od) * mnoznikProduktu(s, st, sz, p, d, od);
    suma += lam * Math.min(krok, dni - i);
  }
  if (sz.id === "program" || sz.id === "gazetka") suma = dni / 14 * (k.poziom <= 3 ? 0.07 : 0.2) * Math.max(30, bazaKibicow(s, st) / (k.poziom <= 3 ? 8 : 3.5));
  return suma;
}

const LIMIT_POZYCJI = [70, 55, 42, 30, 20, 14, 11, 9, 8, 8, 8, 8];
const PROG_ZYSKU = [4000, 1500, 700, 300, 120, 60, 40, 25, 20, 20, 20, 20];

/** Oczekiwany roczny zysk z produktu (do wyboru asortymentu przez zarządcę). */
export function zyskRoczny(s: StanGry, st: StanSklepuKibica, sz: SzablonProduktu): number {
  const k = mojKlub(s);
  const p = st.magazyn[sz.id] ?? { id: sz.id, stan: 0, wkladka: 0, dostawy: [], cena: cenaRef(sz, k.poziom), przecena: 0, aktywny: false, brakDni: 0, szt: 0, przychod: 0 };
  const dzien = st.dzien;
  const szt = prognoza(s, st, sz, p, dzien, 364);
  const marza = cenaEfektywna(p) - kosztProduktu(s, sz, st) + (sz.personalizacja ? nadruk(k.poziom).udzial * (nadruk(k.poziom).cena - nadruk(k.poziom).koszt) : 0);
  return szt * marza;
}

/** Zarządca sklepu: dobór asortymentu, zamówienia uzupełniające, przeceny starych roczników. Raz w tygodniu. */
export function zarzadzaj(s: StanGry, st: StanSklepuKibica, dzien: number, start = false): string[] {
  const out: string[] = [];
  const k = mojKlub(s);
  const lim = LIMIT_POZYCJI[ip(k.poziom)], prog = PROG_ZYSKU[ip(k.poziom)];
  // asortyment: najlepsze produkty, w limicie pozycji (niższe ligi — stolik, kilka rzeczy)
  const kand = wszystkieSzablony(st)
    .filter((sz) => dostepnosc(s, sz, st).ok)
    .map((sz) => ({ sz, z: zyskRoczny(s, st, sz) }))
    .sort((a, b) => b.z - a.z);
  const aktywne = new Set(kand.filter((x, i) => i < lim && (x.z >= prog || x.sz.kat === "limitowane" || x.sz.wsparcie && x.z > 0)).map((x) => x.sz.id));
  for (const { sz } of kand) {
    const p = st.magazyn[sz.id];
    if (aktywne.has(sz.id)) { if (p?.reczny) continue; const q = pozycja(s, sz.id, st); if (!q.aktywny) q.aktywny = true; }
    else if (p && p.aktywny && !p.reczny) p.aktywny = false;
  }
  // zamówienia
  for (const p of Object.values(st.magazyn)) {
    if (!p.aktywny || p.zawodnikId || p.id.includes("@")) continue;
    const sz = szablonPozycji(st, p.id); if (!sz || !dostepnosc(s, sz, st).ok) continue;
    const wDrodze = p.dostawy.reduce((a, x) => a + x.szt, 0);
    const lead = Math.max(1, sz.dostawa);
    const potrzeba = prognoza(s, st, sz, p, dzien, lead + 21);
    if (p.stan + wDrodze >= potrzeba) continue;
    const horyzont = k.poziom <= 3 ? 70 : 110;
    let ile = Math.ceil(prognoza(s, st, sz, p, dzien, lead + horyzont) - p.stan - wDrodze);
    const min = nakladMin(sz, k.poziom);
    if (ile < min) {
      if (min > prognoza(s, st, sz, p, dzien, 300) * 1.3 && sz.kat !== "limitowane") continue; // za mały popyt na minimalny nakład
      ile = min;
    }
    if (ile <= 0) continue;
    if (start) { // pierwszy dzień kariery: towar już leży w magazynie klubu (zapas z poprzedniego sezonu, opłacony wcześniej)
      const zapas = Math.max(min, Math.round(prognoza(s, st, sz, p, dzien, lead + 45)));
      p.wkladka = kosztProduktu(s, sz, st); p.stan += zapas; if (sz.sezonowy) p.rocznik = s.sezon;
      continue;
    }
    const blad = zamow(s, p.id, ile, { auto: true, dzien });
    if (!blad && ile * kosztProduktu(s, sz, st) > (k.poziom <= 2 ? 150_000 : 20_000)) out.push(`📦 Zarządca sklepu zamówił ${ile} szt.: ${nazwaProduktu(s, sz)} (${zlT(ile * kosztProduktu(s, sz, st))}).`);
  }
  // przeceny starych roczników i nadruków odchodzących zawodników
  for (const p of Object.values(st.magazyn)) {
    if (p.stan <= 0) continue;
    if (p.id.includes("@")) p.przecena = Math.max(p.przecena, dzien - (st.flagi[`wyprzedaz:${p.id}`] ?? dzien) > 60 ? 0.5 : 0.3);
    if (p.zawodnikId && s.zawodnicy[p.zawodnikId]?.klubId !== s.mojKlub) p.przecena = Math.max(p.przecena, 0.6);
  }
  return out;
}

// ——— umowa z producentem ———

const DRUKARNIE = ["Drukarnia", "Sitodruk", "Nadruki i Hafty", "Pracownia Reklamy", "Haft-Druk", "Zakład Poligraficzny"];
const DRUK_NAZWY = ["Iskra", "Kolor", "Tęcza", "Grafit", "Promyk", "Pod Lipą", "Druk-Pol", "Odbitka", "Sztanca", "Raster"];
const NAZWISKA_DR = ["Nowak", "Wróbel", "Mazur", "Pawlak", "Kubiak", "Sowa", "Jabłoński", "Wieczorek", "Dudek", "Zając"];

export function nowaUmowa(s: StanGry, st: StanSklepuKibica): UmowaProducenta {
  const k = mojKlub(s);
  const los = new Los("sklep-producent", s.trenerDna ?? 0, k.id, s.sezon);
  const spons = (s.sponsorzy ?? []).find((x) => x.typ === "producent" && x.sezonDo >= s.sezon)?.nazwa;
  if (k.poziom <= 3) {
    const nazwa = spons ?? firmaRoli("partner techniczny", k.id, Math.floor(s.sezon / 3)).nazwa;
    const hurt = [0.42, 0.45, 0.5][k.poziom - 1];
    return { nazwa, rodzaj: "producent", hurt, minimum: [2500, 800, 300][k.poziom - 1], od: s.sezon, do: s.sezon + 2, premia: [200_000, 60_000, 20_000][k.poziom - 1],
      opis: `Partner techniczny: komplety meczowe dla drużyny, repliki po ${Math.round(hurt * 100)}% ceny sklepowej, minimum ${[2500, 800, 300][k.poziom - 1]} koszulek w sezonie, premia za sukces sportowy.` };
  }
  if (k.poziom <= 5) {
    const nazwa = spons ?? `${firmaRoli("partner techniczny", k.id, "hurt").nazwa} Teamwear`.replace(/ (Sport|Pro|Team) Teamwear$/, " Teamwear");
    return { nazwa, rodzaj: "hurtownia", hurt: 0.55, minimum: 0, od: s.sezon, do: s.sezon + 1, premia: 0, opis: "Hurtownia odzieży drużynowej: koszulki z katalogu z nadrukiem herbu, rabat klubowy, bez minimum." };
  }
  const nazwa = los.szansa(0.5) ? `${los.z(DRUKARNIE)} „${los.z(DRUK_NAZWY)}”` : `${los.z(DRUKARNIE)} ${los.z(NAZWISKA_DR)}`;
  void st;
  return { nazwa, rodzaj: "drukarnia", hurt: 0.6, minimum: 0, od: s.sezon, do: s.sezon + 1, premia: 0, opis: `Lokalna drukarnia z okolicy — koszulki i kalendarze na zamówienie, małe nakłady, płatność przy odbiorze.` };
}

// ——— koszty stałe ———

const PERSONEL = [32_000, 9_000, 3_500, 1_500, 0, 0, 0, 0, 0, 0, 0, 0];
const PLATFORMA = [4_000, 1_500, 800, 400, 150, 100, 80, 60, 60, 60, 60, 60];
export const KOSZT_ONLINE_START = [40_000, 15_000, 8_000, 3_000, 1_500, 600, 400, 300, 300, 300, 300, 300];
export const KOSZT_KARTY = [3_000, 1_200, 600];

export function kosztyMiesiaca(s: StanGry, st: StanSklepuKibica): { personel: number; platforma: number; magazyn: number; karta: number; razem: number } {
  const k = mojKlub(s), i = ip(k.poziom);
  const lv = k.obiekty.sklep ?? 0;
  const ruch = Object.values(st.magazyn).some((p) => p.aktywny);
  const personel = ruch ? Math.round(PERSONEL[i] * (lv > 0 ? 1 + 0.15 * (lv - 1) : 0.35)) : 0;
  const platforma = st.online ? PLATFORMA[i] : 0;
  const wartosc = Object.values(st.magazyn).reduce((a, p) => a + p.stan * p.wkladka, 0);
  const magazyn = k.poziom <= 3 ? Math.round(wartosc * 0.008) : 0; // niżej: towar w klubowym kontenerze / garażu prezesa
  const karta = st.kartaKibica ? KOSZT_KARTY[Math.min(2, i)] : 0;
  return { personel, platforma, magazyn, karta, razem: personel + platforma + magazyn + karta };
}

export function zaksiegujKosztyMiesiaca(s: StanGry, st: StanSklepuKibica) {
  const c = kosztyMiesiaca(s, st);
  if (c.razem <= 0) return;
  mojKlub(s).kasa -= c.razem;
  sezonSklepu(st, s.sezon).stale += c.razem;
}

// ——— przełom sezonu ———

/** Zamknięcie sezonu sklepu i otwarcie nowego: podatek, premie/kary producenta, wyprzedaż starych roczników. */
export function przelomSezonu(s: StanGry, st: StanSklepuKibica, dzien: number): string[] {
  const out: string[] = [];
  const k = mojKlub(s);
  const poprz = st.flagi.sezon;
  st.flagi.sezon = s.sezon;
  if (poprz != null && poprz < s.sezon) {
    const ss = sezonSklepu(st, poprz);
    const zysk = ss.przychod - ss.koszt - ss.stale;
    let przych = 1_000_000;
    try { przych = budzetKlubu(s, k).przychodyRazem; } catch { /* szacunek */ }
    const pod = podatekSklepu(k, przych);
    if (zysk > 0 && pod.stawka > 0) { ss.podatek = Math.round(zysk * pod.stawka); k.kasa -= ss.podatek; }
    // umowa producenta: kara za niewykonane minimum, premia za sukces
    if (st.producent && st.producent.minimum > 0) {
      const zam = st.flagi[`zam-kosz-${poprz}`] ?? 0;
      if (zam < st.producent.minimum) {
        const kara = Math.round((st.producent.minimum - zam) * 15);
        k.kasa -= kara; ss.stale += kara;
        out.push(`📄 ${st.producent.nazwa}: klub zamówił ${zam} z ${st.producent.minimum} koszulek przewidzianych umową — kara umowna ${zlT(kara)}.`);
      }
      const h = s.historia.find((x) => x.sezon === poprz);
      if (h && (h.wynik === "awans" || h.wynik === "mistrz") && st.producent.premia > 0) {
        const pr = h.wynik === "mistrz" ? st.producent.premia : Math.round(st.producent.premia * 0.6);
        k.kasa += pr;
        out.push(`🎉 ${st.producent.nazwa} wypłaca premię za ${h.wynik === "mistrz" ? "mistrzostwo" : "awans"}: ${zlT(pr)}.`);
      }
    }
    const best = Object.values(ss.nazwiska).sort((a, b) => b.szt - a.szt)[0];
    out.push(`🛍 Sklep kibica — podsumowanie sezonu ${poprz}/${String(poprz + 1).slice(2)}: sprzedaż ${zlT(ss.przychod)} (${ss.szt.toLocaleString("pl-PL")} szt.), towar i obsługa ${zlT(ss.koszt)}, koszty stałe ${zlT(ss.stale)}, ${zysk >= 0 ? "zysk" : "strata"} ${zlT(Math.abs(zysk))}${ss.podatek ? `, podatek ${zlT(ss.podatek)}` : ""}.${best ? ` Najchętniej kupowane nazwisko: ${best.n} (${best.szt} koszulek).` : ""}`);
  }
  // umowa
  if (!st.producent || st.producent.do < s.sezon || (k.poziom <= 3) !== (st.producent.rodzaj === "producent") || (k.poziom >= 6) !== (st.producent.rodzaj === "drukarnia")) {
    st.producent = nowaUmowa(s, st);
    out.push(`🤝 Sklep kibica: umowa na towar — ${st.producent.nazwa}. ${st.producent.opis}`);
  }
  // stare roczniki → wyprzedaż
  for (const p of Object.values(st.magazyn)) {
    p.szt = 0; p.przychod = 0;
    const sz = szablonPozycji(st, p.id);
    if (!sz?.sezonowy || p.zawodnikId || p.id.includes("@")) continue;
    if (p.stan > 0 && p.rocznik != null && p.rocznik < s.sezon) {
      const kl = `${p.id}@${p.rocznik}`;
      const w = (st.magazyn[kl] ??= { ...p, id: kl, dostawy: [], stan: 0, aktywny: false, przecena: 0.3, brakDni: 0, szt: 0, przychod: 0 });
      w.wkladka = (w.wkladka * w.stan + p.wkladka * p.stan) / Math.max(1, w.stan + p.stan);
      w.stan += p.stan; w.rocznik = p.rocznik; w.przecena = Math.max(w.przecena, 0.3);
      st.flagi[`wyprzedaz:${kl}`] = dzien;
      out.push(`🏷 Nowy komplet na sezon ${s.sezon}/${String(s.sezon + 1).slice(2)} — ${w.stan} szt. „${nazwaProduktu(s, sz, w)}” z zeszłego rocznika idzie na wyprzedaż (−30%).`);
      p.stan = 0; p.rocznik = undefined;
    }
  }
  // premiera kompletu: kampania 3 tygodnie (zarządca)
  if (st.auto && k.poziom <= 6) st.kampanie.push({ rodzaj: "premieraKompletu", od: dzien, do: dzien + 21, koszt: 0, opis: "Premiera nowego kompletu" });
  st.kampanie = st.kampanie.filter((c) => c.do >= dzien - 400);
  return out.slice(0, 6);
}

// ——— transfery: efekt gwiazdy ———

function silaGwiazdy(s: StanGry, z: Zawodnik, sr: number): number {
  let w = 0;
  if (z.reprezentant) w += 0.45;
  if (z.umiej >= sr + 10) w += 0.35; else if (z.umiej >= sr + 5) w += 0.15;
  if ((z.meczeKariera ?? 0) > 150 && z.umiej >= sr) w += 0.1;
  if (z.kraj && z.kraj !== "Polska" && z.umiej >= sr + 8) w += 0.1; // zagraniczna gwiazda
  return Math.min(0.9, w);
}

/** Wykrywa przyjścia i odejścia (porównanie z poprzednim składem). */
export function transferySklepu(s: StanGry, st: StanSklepuKibica, dzien: number): string[] {
  const out: string[] = [];
  const k = mojKlub(s);
  const teraz = new Set(k.zawodnicy);
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  const sr = kadra.reduce((a, z) => a + z.umiej, 0) / Math.max(1, kadra.length);
  const bylo = new Set(st.kadra);
  if (st.kadra.length) {
    for (const z of kadra) {
      if (bylo.has(z.id)) continue;
      const sila = silaGwiazdy(s, z, sr);
      if (sila < 0.3) continue;
      st.gwiazdy[z.id] = [dzien, sila];
      out.push(`🔥 Transfer ${imieINazwisko(z)} rozgrzał sklep kibica — koszulki z jego nazwiskiem i numerem ${z.numer || ""} schodzą od pierwszego dnia.`.replace(" numerem  schodzą", " numerem schodzą"));
      if (k.poziom <= 2 && st.auto) {
        const id = `kosz-dom#${z.id}`;
        const baza = st.magazyn["kosz-dom"];
        const p = pozycja(s, id, st);
        p.zawodnikId = z.id; p.nazwisko = `${z.imie} ${z.nazwisko}`; p.numer = z.numer;
        p.cena = (baza?.cena ?? cenaRef(szablonPozycji(st, "kosz-dom")!, k.poziom)) + nadruk(k.poziom).cena;
        const ile = Math.round(bazaKibicow(s, st) / 1000 * 6 * sila);
        if (ile >= 50) zamow(s, id, ile, { auto: true, dzien });
      }
    }
    for (const id of st.kadra) {
      if (teraz.has(id)) continue;
      const z = s.zawodnicy[id];
      const p = st.magazyn[`kosz-dom#${id}`];
      if (p && p.stan > 0) {
        p.przecena = 0.6; p.aktywny = false;
        out.push(`🏷 ${z ? `${z.imie} ${z.nazwisko}` : p.nazwisko} odszedł z klubu — ${p.stan} koszulek z jego nazwiskiem idzie na wyprzedaż (−60%). Nowych nadruków już nie będzie: umowa o wizerunku wygasła.`);
      } else if (z && (sezonSklepu(st, s.sezon).nazwiska[id]?.szt ?? 0) >= 40) {
        out.push(`😢 Kibice, którzy kupili koszulki z nazwiskiem ${z.nazwisko}, mają pamiątkę — w sklepie nadruk z jego nazwiskiem jest już niedostępny.`);
      }
      delete st.gwiazdy[id];
    }
  }
  st.kadra = [...k.zawodnicy];
  return out;
}

// ——— nastroje kupujących ———

export function nastrojeTygodnia(s: StanGry, st: StanSklepuKibica, dzien: number): string | null {
  const k = mojKlub(s);
  const akt = Object.values(st.magazyn).filter((p) => p.aktywny && !p.id.includes("@") && !p.zawodnikId);
  let suma = 0, n = 0, braki = 0;
  for (const p of akt) {
    const sz = szablonPozycji(st, p.id); if (!sz || sz.wsparcie) continue;
    const w = Math.max(1, sz.popyt);
    suma += (cenaEfektywna(p) / cenaRef(sz, k.poziom)) * w; n += w;
    if (p.brakDni >= 5 && sz.popyt >= 15) braki++;
  }
  const indeks = n ? suma / n : 1;
  const akcje = st.kampanie.filter((c) => c.do >= dzien - 30 && ["mikolajki", "dzienDziecka", "dzienOtwarty", "konkursSzalika", "rodzinna", "autografy"].includes(c.rodzaj)).length;
  const cel = Math.max(15, Math.min(95, 68 - (indeks - 1) * 70 - braki * 4 + akcje * 4 + (st.rabatKarnet > 0 ? 3 : 0) + (st.kartaKibica ? 2 : 0)));
  const przed = st.nastroj;
  st.nastroj += (cel - st.nastroj) * 0.2;
  if (s.zaufanieKibicow != null) s.zaufanieKibicow = Math.max(0, Math.min(100, s.zaufanieKibicow + Math.max(-0.35, Math.min(0.25, (st.nastroj - 60) / 120))));
  if (przed >= 40 && st.nastroj < 40) return `😠 Kibice narzekają na ceny w sklepie klubowym („${indeks > 1.3 ? "koszulka za pół pensji" : "nic nie ma na półkach"}”) — zadowolenie spada.`;
  if (przed < 75 && st.nastroj >= 75) return "😊 Kibice chwalą sklep klubowy: rozsądne ceny, pełne półki i akcje dla dzieci.";
  return null;
}
