// Sklep kibica — smaczki: edycje okolicznościowe (awans, mistrzostwo, puchar, jubileusz, derby, Święto Niepodległości),
// konkurs kibiców na szalik (zwycięzca z DNA), maskotka klubu (generowana), licytacja koszulki z podpisami na cel
// charytatywny (bez nazw prawdziwych fundacji), pamiątki z przebudowy stadionu (krzesełka, murawa), podróbki z bazaru,
// sesja autografów, dzień otwarty, Mikołajki i Dzień Dziecka, kalendarz klubowy, festyn z loterią fantową,
// kibic pytający o race (odmowa). Wszystko deterministyczne z ziarna kariery i dnia.
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import { haszDna } from "../dna";
import { jestDerby } from "../derby";
import { rokZalozeniaKlubu } from "../generatorBrandinguLig/edycje";
import { tozsamosc } from "../generatorKibicow/tozsamosc";
import { barwyKlubu } from "../../data/barwy";
import { cenaRef } from "./katalog";
import { bazaKibicow, dataZNrD, maskotkaKlubu, mojKlub, nrDniaD, sezonSklepu, wiad, zamow, zdarzenie, zlT } from "./rdzen";
import { kontrolaNapisu } from "./zasady";
import type { ProduktDynamiczny, RodzajKampanii, StanSklepuKibica } from "./typy";
import type { StanGry } from "../types";
import { wMiejscowosci, zMiejscowosci } from "../audyt2026/miejsce";
import { imieINazwisko } from "../odmiana";

const ip = (p: number) => Math.max(0, Math.min(11, p - 1));
const sezTxt = (s: number) => `${s}/${String(s + 1).slice(2)}`;
/** Nakład edycji limitowanej koszulki wg szczebla. */
const LIMIT_KOSZ = [3000, 1200, 600, 250, 120, 80, 60, 40, 30, 30, 30, 30];

function edycja(s: StanGry, st: StanSklepuKibica, p: Omit<ProduktDynamiczny, "od" | "do" | "naklad" | "dostawa" | "meczowy"> & Partial<ProduktDynamiczny>, dzien: number): ProduktDynamiczny | null {
  if (st.dynamiczne[p.id]) return null;
  const k = mojKlub(s);
  const pr: ProduktDynamiczny = { od: 1, do: 12, naklad: Math.max(10, Math.round((p.limit ?? 100) / 4)), dostawa: p.koszulka ? 35 : 21, meczowy: 0.35, ...p };
  st.dynamiczne[pr.id] = pr;
  if (st.auto && pr.limit) zamow(s, pr.id, Math.round(pr.limit * (k.poziom <= 3 ? 0.6 : 0.5)), { auto: true, dzien });
  zdarzenie(st, dzien, `Nowość: ${pr.nazwa} (${pr.powod}).`);
  return pr;
}

/** Edycje po sezonie i na nowy sezon (wołane na przełomie sezonu). */
export function edycjeSezonu(s: StanGry, st: StanSklepuKibica, dzien: number): string[] {
  const out: string[] = [];
  const k = mojKlub(s), i = ip(k.poziom);
  const pop = s.historia.find((h) => h.sezon === s.sezon - 1);
  const rok = s.sezon;
  const lk = LIMIT_KOSZ[i];
  if (pop?.wynik === "awans" || pop?.wynik === "mistrz") {
    const m = pop.wynik === "mistrz";
    const a = edycja(s, st, { id: `ed-${pop.wynik}-${rok}`, kat: "limitowane", nazwa: m ? `Koszulka mistrzowska ${sezTxt(rok - 1)} — edycja limitowana` : `Koszulka „Awans ${rok}” — edycja limitowana`,
      opis: m ? "Złote detale, data zdobycia tytułu na karku, numerowany certyfikat." : "Upamiętnia awans — wynik decydującego meczu na karku, numerowany certyfikat.",
      koszt: 135, cena: 349, popyt: m ? 22 : 16, koszulka: "edycja", edycja: m ? "retro" : "jubileusz", limit: lk, doDnia: dzien + 240, powod: m ? "mistrzostwo" : "awans", personalizacja: true,
      projekt: m ? { kolnierz: "polo", kolorKolnierza: "#c9a227", mankiety: ["#c9a227"], napisKark: `MISTRZ ${rok}` } : { mankiety: ["#ffffff"], napisKark: `AWANS ${rok}` } }, dzien);
    const b = edycja(s, st, { id: `ed-szal-${pop.wynik}-${rok}`, kat: "limitowane", nazwa: m ? `Szalik mistrzowski ${sezTxt(rok - 1)}` : `Szalik „Awans ${rok}”`,
      opis: "Szalik okolicznościowy z datą i wynikiem — rozchodzi się na fecie i pierwszych meczach.", koszt: 18, cena: 69, popyt: m ? 40 : 30, limit: lk * 2, doDnia: dzien + 300, powod: m ? "mistrzostwo" : "awans" }, dzien);
    if (a || b) out.push(`⭐ Sklep kibica: edycja limitowana na ${m ? "mistrzostwo" : "awans"} — ${[a?.nazwa, b?.nazwa].filter(Boolean).join(" i ")}.`);
    st.boom = [dzien + 30, 1.35, m ? "euforia po mistrzostwie" : "euforia po awansie"];
  }
  if (pop?.puchar) {
    const c = edycja(s, st, { id: `ed-puchar-${rok}`, kat: "limitowane", nazwa: `Szalik „Zdobywcy Pucharu ${rok}”`, opis: "Pamiątka triumfu w pucharze — z miniaturą trofeum na końcówce.", koszt: 18, cena: 69, popyt: 22, limit: lk * 2, doDnia: dzien + 300, powod: "zdobycie pucharu" }, dzien);
    if (c) out.push(`🏆 Sklep kibica: ${c.nazwa} w sprzedaży.`);
  }
  // jubileusz klubu (co 25 lat, a od 50 — także „okrągłe” dziesiątki)
  const zal = rokZalozeniaKlubu(k);
  if (zal) {
    const lat = rok + 1 - zal;
    if (lat > 0 && (lat % 25 === 0 || lat >= 50 && lat % 10 === 0)) {
      const j1 = edycja(s, st, { id: `ed-jub-${lat}`, kat: "limitowane", nazwa: `Koszulka jubileuszowa ${lat}-lecia ${k.nazwa}`, opis: `Herb w złotym wieńcu z latami ${zal}–${rok + 1}, krój z kołnierzykiem.`,
        koszt: 130, cena: 329, popyt: 14, koszulka: "edycja", edycja: "jubileusz", limit: lk, doDnia: dzien + 365, powod: `${lat} lat klubu`, personalizacja: true,
        projekt: { kolnierz: "polo", herbJubileuszowy: { od: zal, do: rok + 1, kolor: "#c9a227" }, napisKark: `${zal}–${rok + 1}` } }, dzien);
      edycja(s, st, { id: `ed-jub-album-${lat}`, kat: "limitowane", nazwa: `Album „${lat} lat ${k.nazwa}”`, opis: "Księga jubileuszowa — wszystkie sezony, legendy i zdjęcia z archiwum kibiców.", koszt: 40, cena: 149, popyt: 8, limit: lk, doDnia: dzien + 365, powod: "jubileusz", meczowy: 0.2 }, dzien);
      edycja(s, st, { id: `ed-jub-szal-${lat}`, kat: "limitowane", nazwa: `Szalik ${lat}-lecia`, opis: `Lata ${zal}–${rok + 1} i herb jubileuszowy.`, koszt: 18, cena: 69, popyt: 20, limit: lk * 2, doDnia: dzien + 365, powod: "jubileusz" }, dzien);
      if (j1) out.push(`🎂 ${lat} lat klubu! Sklep kibica przygotował kolekcję jubileuszową: koszulka, szalik i album.`);
    }
  }
  // szalik derbowy (bez obrażania rywala: nazwa derbów i sezon)
  const lg = s.ligi[k.poziom - 1];
  for (const r of lg?.kluby ?? []) {
    if (r === k.id) continue;
    const d = jestDerby(s, k.id, r);
    if (!d || !/^(Wielkie |Małe )?Derby/.test(d)) continue;
    const id = `ed-derby-${rok}`;
    const e = edycja(s, st, { id, kat: "limitowane", nazwa: `Szalik „${d} ${sezTxt(rok)}”`, opis: `Szalik meczowy na derby z ${s.kluby[r]?.nazwa ?? "sąsiadem"} — nazwa derbów i sezon, bez obrażania rywala.`, koszt: 17, cena: 69, popyt: 18, limit: lk * 2, doDnia: dzien + 300, powod: "derby w lidze", meczowy: 0.6 }, dzien);
    if (e) out.push(`🧣 ${e.nazwa} w sprzedaży — derby w terminarzu.`);
    break;
  }
  return out;
}

/** Smaczki dnia (daty, przebudowy, podróbki, licytacje). */
export function smaczkiDnia(s: StanGry, st: StanSklepuKibica, d: Date, dzien: number): string[] {
  const out: string[] = [];
  const k = mojKlub(s), i = ip(k.poziom);
  const m = d.getMonth() + 1, dz = d.getDate();
  const rok = s.sezon;
  const los = new Los("sklep-smaczek", s.trenerDna ?? 0, k.id, dzien);
  // Święto Niepodległości — szalik biało-czerwony (tradycja wielu klubów)
  if (m === 10 && dz >= 20 && !st.dynamiczne[`ed-11-${rok}`] && k.poziom <= 7) {
    const e = edycja(s, st, { id: `ed-11-${rok}`, kat: "limitowane", nazwa: `Szalik biało-czerwony „${k.nazwa}” — 11 listopada ${d.getFullYear()}`, opis: "Biało-czerwony szalik z herbem klubu na mecz w okolicy Święta Niepodległości.", koszt: 16, cena: 59, popyt: 14, limit: LIMIT_KOSZ[i] * 2, doDnia: nrDniaD(new Date(d.getFullYear(), 10, 20)), powod: "Święto Niepodległości", okazje: ["zima"] }, dzien);
    if (e) out.push(`🇵🇱 Sklep kibica: ${e.nazwa} — w sprzedaży do połowy listopada.`);
  }
  // licytacja koszulki z podpisami (styczniowa zbiórka charytatywna w mieście)
  if (m === 1 && dz >= 10 && dz <= 25 && st.flagi[`licytacja-${rok}`] == null) {
    st.flagi[`licytacja-${rok}`] = dzien;
    const baza = bazaKibicow(s, st);
    const kwota = Math.round(Math.max(150, baza * (k.poziom <= 2 ? 0.35 : 0.5) * (0.6 + los.f() * 0.9)) / 10) * 10;
    const cel = los.z(["oddziału dziecięcego szpitala powiatowego", "hospicjum dziecięcego w regionie", "leczenia chorej na serce dziewczynki z miasta", "rehabilitacji juniora klubu po wypadku", "świetlicy środowiskowej przy szkole", "zakupu sprzętu dla miejskiego pogotowia"]);
    sezonSklepu(st, rok).charytatywnie += kwota;
    if (s.zaufanieKibicow != null) s.zaufanieKibicow = Math.min(100, s.zaufanieKibicow + 1.5);
    k.renoma = Math.min(1, k.renoma + 0.002);
    out.push(`❤️ Koszulka meczowa z podpisami całej drużyny wylicytowana na styczniowej zbiórce charytatywnej za ${zlT(kwota)} — pieniądze trafią na rzecz ${cel}.`);
  }
  // Mikołajki z klubem i Dzień Dziecka (zarządca planuje akcje)
  if (st.auto && m === 11 && dz === 25 && !st.kampanie.some((c) => c.rodzaj === "mikolajki" && c.od > dzien - 30)) out.push(...(kampania(s, "mikolajki", dzien) ? [] : ["🎅 Sklep kibica: rusza akcja „Mikołajki z klubem” — rabaty na gadżety dla dzieci, maskotka w sklepie, paczki dla akademii."]));
  if (st.auto && m === 5 && dz === 25 && !st.kampanie.some((c) => c.rodzaj === "dzienDziecka" && c.od > dzien - 30)) out.push(...(kampania(s, "dzienDziecka", dzien) ? [] : ["🧒 Sklep kibica: Dzień Dziecka z klubem — mini komplety taniej, malowanie twarzy w barwach, zdjęcia z drużyną."]));
  // pamiątki z przebudowy stadionu
  if (st.pojemnosc != null && k.pojemnosc > st.pojemnosc * 1.08 && st.pojemnosc > 0) {
    const ile = Math.max(30, Math.min(800, Math.round((k.pojemnosc - st.pojemnosc) * 0.1)));
    const e = edycja(s, st, { id: `ed-krzeslo-${rok}-${k.pojemnosc}`, kat: "limitowane", nazwa: "Krzesełko z dawnej trybuny", opis: "Oryginalne krzesełko zdemontowane przy rozbudowie stadionu — umyte, z tabliczką i numerem rzędu.", koszt: 18, cena: 199, popyt: 6, limit: ile, doDnia: dzien + 365, powod: "rozbudowa stadionu", dostawa: 7, naklad: 10, meczowy: 0.3 }, dzien);
    if (e) out.push(`🪑 Po rozbudowie stadionu klub sprzedaje ${ile} krzesełek ze starej trybuny — kibice ustawiają się w kolejce.`);
  }
  st.pojemnosc = k.pojemnosc;
  if (st.murawa != null && k.murawa && st.murawa !== k.murawa) {
    const e = edycja(s, st, { id: `ed-murawa-${rok}`, kat: "limitowane", nazwa: "Kawałek starej murawy w ramce", opis: "Fragment murawy, na której grały kolejne pokolenia — w drewnianej ramce z datą wymiany.", koszt: 12, cena: 89, popyt: 5, limit: k.poziom <= 3 ? 600 : 120, doDnia: dzien + 240, powod: "wymiana murawy", dostawa: 10, naklad: 10, meczowy: 0.3 }, dzien);
    if (e) out.push(`🌱 Wymiana murawy — klub sprzedaje „kawałki historii” w ramkach.`);
  }
  if (k.murawa) st.murawa = k.murawa;
  // festyn z loterią fantową (niższe ligi, czerwiec/lipiec)
  if (k.poziom >= 5 && (m === 6 && dz === 20) && st.flagi[`festyn-${rok}`] == null) {
    st.flagi[`festyn-${rok}`] = dzien;
    const losy = Math.round(bazaKibicow(s, st) * (0.6 + los.f() * 0.6));
    const zysk = losy * 5 - Math.round(losy * 0.8);
    k.kasa += zysk; { const ss = sezonSklepu(st, rok); ss.przychod += losy * 5; ss.koszt += Math.round(losy * 0.8); ss.kanaly.stoisko = (ss.kanaly.stoisko ?? 0) + losy * 5; const kat = (ss.kategorie.wsparcie ??= { szt: 0, przychod: 0 }); kat.szt += losy; kat.przychod += losy * 5; }
    out.push(`🎪 Festyn klubowy: loteria fantowa (zgłoszona w urzędzie skarbowym) — ${losy} losów, fanty od sponsorów i kibiców, na czysto ${zlT(zysk)} na sprzęt dla juniorów.`);
  }
  // kibic pyta o race — raz na karierę
  if (st.flagi.race == null && k.poziom <= 5 && los.szansa(0.004)) {
    st.flagi.race = dzien;
    out.push("🚫 Kibic zapytał w sklepie klubowym, czy można u nas kupić „race na oprawę”. Sprzedawca odesłał go do regulaminu: pirotechniki klub nie sprzedaje i nie pozwala wnosić — kary płaci klub, a wnoszącemu grozi zakaz stadionowy.");
  }
  // podróbki z bazaru (szczebel centralny i III liga — tam jest na czym zarobić)
  if (dz % 7 === 3 && k.poziom <= 4) {
    const nasycenie = Math.min(1, bazaKibicow(s, st) / 40000);
    const szansa = 0.012 + 0.05 * nasycenie;
    if (st.podrobki.nasilenie < 0.2 && los.szansa(szansa)) {
      st.podrobki.nasilenie = Math.min(1, st.podrobki.nasilenie + 0.35 + los.f() * 0.25);
      const cena = Math.round(cenaRef({ id: "x", kat: "koszulki", nazwa: "", opis: "", koszt: 0, cena: 299, popyt: 0, od: 1, do: 12, naklad: 1, dostawa: 1, meczowy: 0 }, k.poziom) * 0.25 / 5) * 5;
      out.push(`🕵️ Na bazarze ${wMiejscowosci(k.miasto)} i w internecie pojawiły się podróbki koszulek i szalików z herbem ${k.nazwa} — po ${cena} zł. Sprzedaż oryginałów spada; rozważ zgłoszenie i rejestrację herbu jako znaku towarowego.`);
    }
    st.podrobki.nasilenie *= st.znakTowarowy != null ? 0.9 : 0.97;
    if (st.podrobki.nasilenie < 0.02) st.podrobki.nasilenie = 0;
  }
  // konkurs kibiców na szalik — rozstrzygnięcie
  if (st.konkurs && !st.konkurs.zwyciezca && dzien >= st.konkurs.do) out.push(...rozstrzygnijKonkurs(s, st, dzien));
  // limitowane po terminie — resztki na wyprzedaż
  for (const p of Object.values(st.dynamiczne)) {
    if (p.doDnia != null && p.doDnia < dzien) {
      const q = st.magazyn[p.id];
      if (q && q.aktywny && !q.reczny) { q.aktywny = false; if (q.stan > 0) q.przecena = Math.max(q.przecena, 0.3); }
    }
  }
  return out;
}

// ——— konkurs na szalik ———

const WZORY = ["pasy", "bloki", "szachownica", "polszalik", "jodelka", "gladki"];
const HASLA = ["Zawsze wierni", "Jedno miasto, jeden klub", "Duma {M}", "Od pokoleń", "Razem na dobre i złe", "Nasze barwy, nasza duma", "Sercem z {K}", "Na zawsze {P}"];

export function ogloszKonkurs(s: StanGry, dzien: number): string | null {
  const st = s.sklepKibica!;
  const k = mojKlub(s);
  if (st.konkurs && !st.konkurs.zwyciezca) return "Konkurs już trwa.";
  if (st.konkurs && dzien - st.konkurs.ogloszony < 300) return "Kolejny konkurs najwcześniej w przyszłym sezonie.";
  const nagroda = [8000, 3000, 1500, 800, 400, 300, 200, 200, 150, 150, 150, 150][ip(k.poziom)];
  if (k.kasa < nagroda) return `Brakuje środków na nagrody (${zlT(nagroda)}).`;
  k.kasa -= nagroda;
  sezonSklepu(st, s.sezon).stale += nagroda;
  st.konkurs = { ogloszony: dzien, do: dzien + 21 };
  st.kampanie.push({ rodzaj: "konkursSzalika", od: dzien, do: dzien + 21, koszt: nagroda, opis: "Konkurs kibiców na projekt szalika" });
  zdarzenie(st, dzien, `Ogłoszono konkurs kibiców na projekt szalika (nagrody: ${zlT(nagroda)} w gadżetach i karnet).`);
  return null;
}

function rozstrzygnijKonkurs(s: StanGry, st: StanSklepuKibica, dzien: number): string[] {
  const k = mojKlub(s);
  const los = new Los("sklep-konkurs", s.trenerDna ?? 0, k.id, st.konkurs!.ogloszony);
  const rokUr = s.sezon - los.int(12, 58);
  const id = `kibic:szalik:${k.id}:${st.konkurs!.ogloszony}`;
  const o = nowaOsoba(los, id, { rokUr, plec: los.szansa(0.22) ? "K" : "M", woj: k.woj, miasto: k.miasto });
  const zw = { id, imie: o.imie, nazwisko: o.nazwisko, dna: o.dna ?? haszDna(`kibic:${id}`), wiek: s.sezon - rokUr, miasto: k.miasto };
  st.konkurs!.zwyciezca = zw;
  const [b1, b2] = k.barwyWlasne ?? barwyKlubu(k.nazwa);
  const tz = (() => { try { return tozsamosc(s, k); } catch { return null; } })();
  let napis = los.z(HASLA).replace("{M}", k.miasto).replace("{K}", k.nazwa).replace("{P}", tz?.przydomek ?? k.skrot);
  if (kontrolaNapisu(napis)) napis = k.nazwa;
  const p: ProduktDynamiczny = {
    id: `szal-konkurs-${st.konkurs!.ogloszony}`, kat: "szaliki", nazwa: `Szalik z konkursu kibiców „${napis}”`, opis: `Zwycięski projekt: ${imieINazwisko(zw)} (${zw.wiek} l.) ${zMiejscowosci(k.miasto)}. Wybrany w głosowaniu kibiców.`,
    koszt: 17, cena: 69, popyt: 26, od: 1, do: 12, naklad: 100, dostawa: 30, meczowy: 0.6, okazje: ["zima", "swieta"], powod: "konkurs kibiców",
    szalik: { kolor1: b1, kolor2: b2, wzor: los.z(WZORY), napis: napis.toUpperCase() }, autor: zw, doDnia: dzien + 365,
  };
  st.dynamiczne[p.id] = p;
  if (st.auto) zamow(s, p.id, Math.max(50, Math.round(bazaKibicow(s, st) / 1000 * 8)), { auto: true, dzien });
  if (s.zaufanieKibicow != null) s.zaufanieKibicow = Math.min(100, s.zaufanieKibicow + 2);
  zdarzenie(st, dzien, `Konkurs na szalik wygrał(a) ${imieINazwisko(zw)} — projekt „${napis}”.`);
  return [`🧣 Rozstrzygnięto konkurs kibiców na szalik: wygrywa projekt „${napis}” — ${imieINazwisko(zw)} (${zw.wiek} l.). Szalik trafi do sprzedaży za miesiąc, a autor dostaje karnet i pierwszy egzemplarz z rąk kapitana.`];
}

// ——— maskotka ———

const ZWIERZETA_REG: Record<string, string[]> = {
  podlaskie: ["Żubr", "Bóbr", "Bocian"], "warmińsko-mazurskie": ["Łoś", "Bocian", "Sum"], pomorskie: ["Mewa", "Foka", "Gryf"], "zachodniopomorskie": ["Gryf", "Foka"],
  małopolskie: ["Smok", "Niedźwiadek", "Baca-Owieczka"], śląskie: ["Kogut", "Górnik-Kret", "Lis"], podkarpackie: ["Ryś", "Niedźwiadek"], lubelskie: ["Koziołek", "Bocian"],
  wielkopolskie: ["Koziołek", "Bocian"], dolnośląskie: ["Krasnal", "Lis"], opolskie: ["Kogut", "Lis"], łódzkie: ["Lis", "Jeżyk"], świętokrzyskie: ["Kozioł", "Borsuk"],
  mazowieckie: ["Syrenek", "Lis", "Wilczek"], "kujawsko-pomorskie": ["Pierniczek", "Bocian"], lubuskie: ["Winogronek", "Lis"],
};
const IMIONA_MASKOTEK = ["Bolek", "Kazik", "Franek", "Gucio", "Tadzik", "Józek", "Stefek", "Maniek", "Zbyszek", "Kuba", "Florek", "Gienek", "Heniek", "Antoś", "Wiktorek", "Bartuś", "Leoś", "Felek"];
export const kosztMaskotki = (poziom: number) => [18000, 9000, 5000, 3000, 1800, 900, 900, 900, 900, 900, 900, 900][ip(poziom)];

export function propozycjaMaskotki(s: StanGry): { imie: string; zwierze: string; dna: number } {
  const k = mojKlub(s);
  const los = new Los("sklep-maskotka", k.id, k.nazwa);
  let zw: string | undefined;
  try { zw = tozsamosc(s, k).motywy.find((m) => m.ksztalt === "zwierze")?.opis.replace(/^maskotka klubu: /, ""); } catch { /* bez tożsamości */ }
  if (zw) zw = zw.charAt(0).toUpperCase() + zw.slice(1);
  if (!zw || zw.length > 14) zw = los.z(ZWIERZETA_REG[k.woj ?? ""] ?? ["Lis", "Niedźwiadek", "Wilczek", "Borsuk", "Jeżyk", "Bocian"]);
  return { imie: los.z(IMIONA_MASKOTEK), zwierze: zw, dna: haszDna(`maskotka:${k.id}`) };
}
export function wprowadzMaskotke(s: StanGry, dzien: number): string | null {
  const st = s.sklepKibica!, k = mojKlub(s);
  if (maskotkaKlubu(s, st)) return "Klub ma już maskotkę.";
  const koszt = kosztMaskotki(k.poziom);
  if (k.kasa < koszt) return `Brakuje środków na strój maskotki (${zlT(koszt)}).`;
  k.kasa -= koszt; sezonSklepu(st, s.sezon).stale += koszt;
  st.maskotka = { ...propozycjaMaskotki(s), od: dzien };
  if (s.zaufanieKibicow != null) s.zaufanieKibicow = Math.min(100, s.zaufanieKibicow + 1);
  zdarzenie(st, dzien, `Klub ma maskotkę: ${st.maskotka.zwierze} ${st.maskotka.imie}. Pluszaki trafią do sklepu.`);
  wiad(s, `🧸 Przedstawiamy maskotkę klubu: ${st.maskotka.zwierze} ${st.maskotka.imie}! Strój ${k.poziom >= 5 ? "uszyła krawcowa z miasta" : "wykonała pracownia kostiumów"} (${zlT(koszt)}) — będzie witać dzieci w sektorze rodzinnym, a pluszowa wersja trafi do sklepu.`);
  return null;
}

// ——— kampanie ———

export const KAMPANIE: Record<RodzajKampanii, { nazwa: string; opis: string; dni: number; koszt: number[] }> = {
  przecenaSezonu: { nazwa: "Wyprzedaż końca sezonu", opis: "Przecena starych roczników i odzieży — czyści magazyn przed nowym kompletem.", dni: 21, koszt: [5000, 1500, 600, 200, 0, 0, 0, 0, 0, 0, 0, 0] },
  mikolajki: { nazwa: "Mikołajki z klubem", opis: "Maskotka i zawodnicy w sklepie, rabaty na rzeczy dla dzieci, paczki dla akademii.", dni: 14, koszt: [15000, 5000, 2000, 800, 400, 200, 150, 100, 100, 100, 100, 100] },
  dzienDziecka: { nazwa: "Dzień Dziecka z klubem", opis: "Mini komplety taniej, malowanie twarzy w barwach, zdjęcia z drużyną.", dni: 10, koszt: [12000, 4000, 1500, 600, 300, 150, 100, 100, 100, 100, 100, 100] },
  czarnyPiatek: { nazwa: "Czarny piątek online", opis: "Kody rabatowe w sklepie internetowym — ruch jak przed świętami.", dni: 4, koszt: [8000, 2500, 900, 300, 150, 100, 100, 100, 100, 100, 100, 100] },
  premieraKompletu: { nazwa: "Premiera nowego kompletu", opis: "Prezentacja koszulek z zawodnikami, sesja zdjęciowa i film w mediach klubu.", dni: 21, koszt: [40000, 12000, 4000, 1200, 400, 200, 100, 100, 100, 100, 100, 100] },
  dzienOtwarty: { nazwa: "Dzień otwarty stadionu", opis: "Zwiedzanie szatni i tunelu, trening otwarty, podpisy zawodników — sklep pęka w szwach.", dni: 1, koszt: [25000, 8000, 3000, 1000, 500, 300, 200, 200, 200, 200, 200, 200] },
  konkursSzalika: { nazwa: "Konkurs kibiców na szalik", opis: "Kibice projektują szalik, najlepszy trafia do sprzedaży.", dni: 21, koszt: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  autografy: { nazwa: "Sesja autografów w sklepie", opis: "Trzech zawodników podpisuje koszulki, piłki i pocztówki przez dwie godziny.", dni: 1, koszt: [3000, 1000, 400, 150, 0, 0, 0, 0, 0, 0, 0, 0] },
  rodzinna: { nazwa: "Weekend rodzinny", opis: "Rabaty rodzinne, kącik dla dzieci, maskotka przy kasie.", dni: 3, koszt: [6000, 2000, 700, 250, 100, 0, 0, 0, 0, 0, 0, 0] },
};

/** Uruchom kampanię (zwraca komunikat błędu albo null). */
export function kampania(s: StanGry, rodzaj: RodzajKampanii, dzien: number): string | null {
  const st = s.sklepKibica!, k = mojKlub(s);
  const def = KAMPANIE[rodzaj];
  if (st.kampanie.some((c) => c.rodzaj === rodzaj && c.do >= dzien)) return "Ta akcja już trwa.";
  if (rodzaj === "czarnyPiatek" && !st.online) return "Czarny piątek ma sens tylko ze sklepem internetowym.";
  if (rodzaj === "dzienOtwarty" && st.kampanie.some((c) => c.rodzaj === rodzaj && dzien - c.od < 300)) return "Dzień otwarty — raz w sezonie.";
  const koszt = def.koszt[ip(k.poziom)];
  if (k.kasa < koszt) return `Brakuje środków (${zlT(koszt)}).`;
  k.kasa -= koszt; sezonSklepu(st, s.sezon).stale += koszt;
  st.kampanie.push({ rodzaj, od: dzien, do: dzien + def.dni - 1, koszt, opis: def.nazwa });
  if (rodzaj === "przecenaSezonu") for (const p of Object.values(st.magazyn)) if (p.id.includes("@") || p.zawodnikId) p.przecena = Math.max(p.przecena, 0.5);
  if (rodzaj === "dzienOtwarty" || rodzaj === "mikolajki" || rodzaj === "dzienDziecka") { if (s.zaufanieKibicow != null) s.zaufanieKibicow = Math.min(100, s.zaufanieKibicow + 1); }
  zdarzenie(st, dzien, `${def.nazwa}${koszt ? ` (koszt ${zlT(koszt)})` : ""}.`);
  return null;
}

/** Zgłoszenie podróbek (policja, administracja skarbowa) — skuteczne, gdy herb jest zarejestrowany. */
export function zglosPodrobki(s: StanGry, dzien: number): string {
  const st = s.sklepKibica!, k = mojKlub(s);
  if (st.podrobki.nasilenie <= 0.02) return "Nie ma zgłoszonych podróbek.";
  if (st.podrobki.zgloszono != null && dzien - st.podrobki.zgloszono < 30) return "Zgłoszenie już leży w prokuraturze — trzeba poczekać.";
  st.podrobki.zgloszono = dzien;
  const koszt = k.poziom <= 2 ? 4000 : 1200; // kancelaria
  k.kasa -= koszt; sezonSklepu(st, s.sezon).stale += koszt;
  if (st.znakTowarowy != null) {
    st.podrobki.nasilenie *= 0.3;
    return `Policja i celnicy zabezpieczyli towar na bazarze — herb jest zarejestrowanym znakiem, więc sprawa jest prosta. Podróbek ubyło (koszt kancelarii ${zlT(koszt)}).`;
  }
  st.podrobki.nasilenie *= 0.8;
  return `Zgłoszenie złożone, ale bez zarejestrowanego znaku towarowego trudno udowodnić naruszenie — handlarze tylko przenieśli stragan (koszt kancelarii ${zlT(koszt)}).`;
}

export { dataZNrD };
