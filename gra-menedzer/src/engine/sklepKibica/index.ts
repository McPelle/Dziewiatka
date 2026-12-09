// Sklep kibica (fanshop) — API dla silnika i UI.
//   dzienSklepuKibica(s, data)   — hak dzienny (dzien.ts): dostawy, sprzedaż codzienna, zarządca, koszty, smaczki, raport miesięczny
//   meczSklepuKibica(s, widzowie, derby) — hak meczu u siebie (sezon.ts): stoisko/stolik w dniu meczu
//   decyzje gracza: ceny, przeceny, zamówienia, produkty, kanały, kampanie, konkurs, maskotka, licencje, znak towarowy
//   statystyki: sezon, miesiące (wykres), bestsellery, nazwiska, kanały, magazyn
// README: scripts/sklep-kibica/README.md
import { KATALOG, KOLEJNOSC_KATEGORII, NAZWY_KATEGORII, cenaRef, nakladMin } from "./katalog";
import {
  bazaKibicow, cenaEfektywna, dataZNrD, dostepnosc, kluczMiesiaca, kosztProduktu, maskotkaKlubu, mojKlub, nazwaProduktu, nrDniaD,
  popytRoczny, pozycja, przyjmijDostawy, sezonSklepu, sprzedazDnia, sprzedazMeczu, stanSklepuKibica, szablonPozycji, wiad, wszystkieSzablony,
  zaksieguj, zamow, zdarzenie, zlT,
} from "./rdzen";
import { KOSZT_KARTY, KOSZT_ONLINE_START, kosztyMiesiaca, nastrojeTygodnia, prognoza, przelomSezonu, transferySklepu, zaksiegujKosztyMiesiaca, zarzadzaj } from "./zarzadca";
import { KAMPANIE, edycjeSezonu, kampania, kosztMaskotki, ogloszKonkurs, propozycjaMaskotki, smaczkiDnia, wprowadzMaskotke, zglosPodrobki } from "./smaczki";
import { kontrolaNapisu, kosztLicencjiLigi, kosztZnakuTowarowego, moznaKarteKibica, moznaPunkty, zakazanyProdukt, zasadySklepu } from "./zasady";
import type { KategoriaProduktu, ProduktDynamiczny, RodzajKampanii, StanSklepuKibica, SzablonProduktu } from "./typy";
import type { StanGry } from "../types";

export type { KategoriaProduktu, ProduktDynamiczny, RodzajKampanii, StanSklepuKibica, SzablonProduktu } from "./typy";
export { KATALOG, KOLEJNOSC_KATEGORII, NAZWY_KATEGORII, KAMPANIE, cenaRef, nakladMin, stanSklepuKibica, nazwaProduktu, szablonPozycji, dostepnosc, bazaKibicow, popytRoczny,
  cenaEfektywna, kosztProduktu, kosztyMiesiaca, prognoza, zasadySklepu, kontrolaNapisu, maskotkaKlubu, propozycjaMaskotki, kosztMaskotki, zamow, KOSZT_ONLINE_START,
  kosztLicencjiLigi, kosztZnakuTowarowego, moznaKarteKibica, moznaPunkty, sezonSklepu };

/** Czy sklep kibica działa (klub gracza istnieje). Stary „sklep klubowy” jest wyłączony — wszystko liczy ten moduł. */
export const sklepKibicaAktywny = (s: StanGry) => !!s.mojKlub && !!s.kluby?.[s.mojKlub] && !s.zwolniony && !s.kluby[s.mojKlub].rezerwaDla; // rezerwy: gadżety sprzedaje klub macierzysty (rezerwyKlubu)

/** Hak dzienny (dzien.ts → dalejDzien). Bezpieczny przy wielokrotnym wywołaniu tego samego dnia. */
export function dzienSklepuKibica(s: StanGry, data: Date): void {
  if (!sklepKibicaAktywny(s)) return;
  const st = stanSklepuKibica(s);
  const dzien = nrDniaD(data);
  if (dzien <= st.dzien) return;
  const pierwszy = st.dzien === 0;
  const luka = pierwszy ? 1 : Math.min(10, dzien - st.dzien);
  const out: string[] = [];
  // przełom sezonu (także pierwszy dzień — umowa, asortyment)
  if (st.flagi.sezon !== s.sezon) {
    out.push(...przelomSezonu(s, st, dzien));
    out.push(...edycjeSezonu(s, st, dzien));
  }
  for (let i = luka - 1; i >= 0; i--) {
    const dzI = dzien - i;
    const d = i === 0 ? data : dataZNrD(dzI);
    st.dzien = dzI;
    out.push(...przyjmijDostawy(s, st, dzI));
    const w = sprzedazDnia(s, st, d, dzI);
    zaksieguj(s, st, w, d);
    if (w.braki.length) out.push(`📭 Sklep kibica: wyprzedane — ${w.braki.slice(0, 2).join(", ")}${st.auto ? ". Zarządca zamówił dostawę." : ". Zamów towar, kibice odchodzą z pustymi rękami."}`);
    if (d.getDate() === 1) {
      zaksiegujKosztyMiesiaca(s, st);
      const pm = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      const m = st.miesiace[kluczMiesiaca(pm)];
      if (m && m.przychod > 0) out.push(raportMiesiaca(s, st, pm, m.przychod, m.koszt, m.szt));
    }
  }
  // raz w tygodniu: zarządca, transfery, nastroje
  if (pierwszy || dzien - st.tydzien.od >= 7) {
    st.tydzien = { przychod: 0, koszt: 0, szt: 0, od: dzien };
    out.push(...transferySklepu(s, st, dzien));
    if (st.auto) out.push(...zarzadzaj(s, st, dzien, pierwszy));
    const n = nastrojeTygodnia(s, st, dzien); if (n) out.push(n);
  }
  out.push(...smaczkiDnia(s, st, data, dzien));
  for (const t of out.slice(0, 4)) wiad(s, t);
  for (const t of out) {
    const tekst = t.replace(/^\S+\s/, "");
    // wiadomość o nowej edycji powtarza wpis „Nowość: …” z tego samego dnia — w dzienniku sklepu tylko raz
    if (st.zdarzenia.some((z) => z.dzien === dzien && z.tekst.startsWith("Nowość: ") && tekst.includes(z.tekst.slice(8, z.tekst.lastIndexOf(" ("))))) continue;
    zdarzenie(st, dzien, tekst);
  }
}

const MIESIACE = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
function raportMiesiaca(s: StanGry, st: StanSklepuKibica, d: Date, przychod: number, koszt: number, szt: number): string {
  const top = Object.values(st.magazyn).filter((p) => !p.id.includes("@")).sort((a, b) => b.przychod - a.przychod)[0];
  const sz = top ? szablonPozycji(st, top.id) : undefined;
  return `🛍 Sklep kibica — ${MIESIACE[d.getMonth()]}: ${szt.toLocaleString("pl-PL")} szt., sprzedaż ${zlT(przychod)}, marża ${zlT(przychod - koszt)}.${sz && top ? ` Bestseller sezonu: ${nazwaProduktu(s, sz, top)}.` : ""}`;
}

/** Hak meczu u siebie (sezon.ts): stoisko/stolik przy wejściu. */
export function meczSklepuKibica(s: StanGry, widzowie: number, derby: boolean): void {
  if (!sklepKibicaAktywny(s)) return;
  const st = stanSklepuKibica(s);
  const klucz = `${s.sezon}:${s.kolejka}`;
  if (st.meczDom === klucz) return;
  st.meczDom = klucz;
  const dzien = st.dzien || 1;
  const d = dataZNrD(dzien);
  const w = sprzedazMeczu(s, st, widzowie, derby, d, dzien);
  zaksieguj(s, st, w, d);
  if (derby) st.boom = [dzien + 5, 1.25, "tydzień po derbach"];
}

/** Derby wygrane: boom na szaliki (wołane z meczu, gdy wynik znany). */
export function poDerbach(s: StanGry, wygrana: boolean) {
  const st = stanSklepuKibica(s);
  if (wygrana) st.boom = [st.dzien + 7, 1.5, "wygrane derby"];
}

// ——— decyzje gracza ———

export function ustawAuto(s: StanGry, auto: boolean) { stanSklepuKibica(s).auto = auto; }
export function wlaczProdukt(s: StanGry, id: string, wl: boolean): string | null {
  const st = stanSklepuKibica(s);
  const sz = szablonPozycji(st, id); if (!sz) return "Nie ma takiego produktu.";
  if (wl) { const d = dostepnosc(s, sz, st); if (!d.ok) return d.powod ?? "Niedostępny."; }
  const p = pozycja(s, id, st); p.aktywny = wl; p.reczny = true;
  return null;
}
export function ustawCene(s: StanGry, id: string, cena: number) {
  const st = stanSklepuKibica(s); const sz = szablonPozycji(st, id); if (!sz) return;
  const ref = cenaRef(sz, mojKlub(s).poziom);
  pozycja(s, id, st).cena = Math.round(Math.max(ref * 0.4, Math.min(ref * 2.5, cena)));
}
export function ustawPrzecene(s: StanGry, id: string, przecena: number) { pozycja(s, id).przecena = Math.max(0, Math.min(0.7, przecena)); }

export function uruchomOnline(s: StanGry): string | null {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  if (st.online) return "Sklep internetowy już działa.";
  const koszt = KOSZT_ONLINE_START[Math.min(11, k.poziom - 1)];
  if (k.kasa < koszt) return `Brakuje środków (${zlT(koszt)}).`;
  k.kasa -= koszt; sezonSklepu(st, s.sezon).stale += koszt;
  st.online = true; st.onlineOd = st.dzien;
  zdarzenie(st, st.dzien, `Ruszył sklep internetowy (wdrożenie ${zlT(koszt)}) — wysyłka w całej Polsce i do kibiców za granicą.`);
  return null;
}
export function zamknijOnline(s: StanGry) { stanSklepuKibica(s).online = false; }
export function ustawPunkty(s: StanGry, wl: boolean): string | null {
  if (wl && !moznaPunkty(mojKlub(s))) return "Punkty partnerskie w mieście mają sens od II ligi wzwyż.";
  stanSklepuKibica(s).punkty = wl; return null;
}
export function ustawRabatKarnet(s: StanGry, r: number) { stanSklepuKibica(s).rabatKarnet = [0, 0.05, 0.1, 0.15].reduce((a, x) => (Math.abs(x - r) < Math.abs(a - r) ? x : a), 0); }
export function ustawKarteKibica(s: StanGry, wl: boolean): string | null {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  if (wl && !moznaKarteKibica(k)) return "Klubowa karta kibica funkcjonuje w ligach centralnych.";
  if (wl && !st.kartaKibica) {
    const koszt = KOSZT_KARTY[Math.min(2, k.poziom - 1)] * 3;
    if (k.kasa < koszt) return `Brakuje środków na wdrożenie (${zlT(koszt)}).`;
    k.kasa -= koszt; sezonSklepu(st, s.sezon).stale += koszt;
  }
  st.kartaKibica = wl; return null;
}
export function zarejestrujZnak(s: StanGry): string | null {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  if (st.znakTowarowy != null) return "Herb jest już zarejestrowany.";
  const koszt = kosztZnakuTowarowego(k);
  if (k.kasa < koszt) return `Brakuje środków (${zlT(koszt)}).`;
  k.kasa -= koszt; sezonSklepu(st, s.sezon).stale += koszt; st.znakTowarowy = s.sezon;
  zdarzenie(st, st.dzien, `Herb zgłoszony w Urzędzie Patentowym jako znak towarowy (opłaty i rzecznik: ${zlT(koszt)}).`);
  return null;
}
export function kupLicencjeLigi(s: StanGry): string | null {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  const koszt = kosztLicencjiLigi(k);
  if (!koszt) return "Na tym szczeblu nie ma licencji na logo ligi.";
  if (st.licencjaLigi === s.sezon) return "Licencja na ten sezon już wykupiona.";
  if (k.kasa < koszt) return `Brakuje środków (${zlT(koszt)}).`;
  k.kasa -= koszt; sezonSklepu(st, s.sezon).stale += koszt; st.licencjaLigi = s.sezon;
  zdarzenie(st, st.dzien, `Licencja na logo ligi (sezon ${s.sezon}/${String(s.sezon + 1).slice(2)}): ${zlT(koszt)} — repliki z oficjalną naszywką.`);
  return null;
}
export const uruchomKampanie = (s: StanGry, r: RodzajKampanii) => { stanSklepuKibica(s); return kampania(s, r, s.sklepKibica!.dzien); };
export const konkursNaSzalik = (s: StanGry) => { stanSklepuKibica(s); return ogloszKonkurs(s, s.sklepKibica!.dzien); };
export const maskotka = (s: StanGry) => { stanSklepuKibica(s); return wprowadzMaskotke(s, s.sklepKibica!.dzien); };
export const podrobkiZglos = (s: StanGry) => { stanSklepuKibica(s); return zglosPodrobki(s, s.sklepKibica!.dzien); };

/** Własny projekt szalika (trener/prezes) — kontrola treści. */
export function szalikAutorski(s: StanGry, p: { kolor1: string; kolor2: string; wzor: string; napis: string }): string | null {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  const rywale = (s.ligi[k.poziom - 1]?.kluby ?? []).filter((x) => x !== k.id).map((x) => s.kluby[x]?.nazwa).filter(Boolean) as string[];
  const blad = kontrolaNapisu(p.napis, rywale); if (blad) return blad;
  const zl = zakazanyProdukt(p.napis); if (zl) return zl;
  const opl = [12000, 4000, 1500, 600, 300, 200, 150, 150, 150, 150, 150, 150][Math.min(11, k.poziom - 1)];
  const stary = st.dynamiczne["szal-autorski"];
  const zmiana = !stary?.szalik || JSON.stringify(stary.szalik) !== JSON.stringify(p);
  if (zmiana && k.kasa < opl) return `Brakuje środków na wzornik i próbną serię (${zlT(opl)}).`;
  if (zmiana) { k.kasa -= opl; sezonSklepu(st, s.sezon).stale += opl; }
  st.dynamiczne["szal-autorski"] = {
    id: "szal-autorski", kat: "szaliki", nazwa: `Szalik autorski „${p.napis.trim() || k.nazwa}”`, opis: "Projekt sztabu klubu — własny wzór, kolory i napis.",
    koszt: 17, cena: 69, popyt: 18, od: 1, do: 12, naklad: 100, dostawa: 30, meczowy: 0.6, okazje: ["zima", "swieta"], powod: "projekt klubu", szalik: { ...p, napis: p.napis.trim().toUpperCase() },
  };
  pozycja(s, "szal-autorski", st).aktywny = true;
  return null;
}

/** Nowy produkt zaproponowany przez gracza (gadżet z herbem) — z kontrolą zakazów. */
export function nowyProdukt(s: StanGry, nazwa: string, kat: KategoriaProduktu): string | null {
  const st = stanSklepuKibica(s);
  const t = nazwa.trim();
  if (t.length < 3) return "Podaj nazwę produktu.";
  const z = zakazanyProdukt(t); if (z) return z;
  const n = kontrolaNapisu(t); if (n) return n;
  const wz = KATALOG.filter((p) => p.kat === kat);
  const sr = (f: (p: SzablonProduktu) => number) => (wz.length ? wz.reduce((a, p) => a + f(p), 0) / wz.length : 10);
  const id = `wlasny-${Object.keys(st.dynamiczne).filter((x) => x.startsWith("wlasny-")).length + 1}`;
  st.dynamiczne[id] = { id, kat, nazwa: `${t.charAt(0).toUpperCase()}${t.slice(1)} z herbem`, opis: "Nowość wymyślona w klubie.", koszt: Math.round(sr((p) => p.koszt)), cena: Math.round(sr((p) => p.cena)),
    popyt: Math.max(2, Math.round(sr((p) => p.popyt) * 0.5)), od: 1, do: 12, naklad: 50, dostawa: 30, meczowy: 0.3, powod: "pomysł klubu" };
  pozycja(s, id, st).aktywny = true; pozycja(s, id, st).reczny = true;
  return null;
}

// ——— statystyki ———

export interface WierszProduktu { id: string; sz: SzablonProduktu; nazwa: string; dostepny: boolean; powod?: string; aktywny: boolean; stan: number; wDrodze: number; cena: number; cenaRef: number; koszt: number; przecena: number; szt: number; przychod: number; prognozaMies: number; rocznik?: number; nazwisko?: string }

/** Lista pozycji do UI (katalog dostępny na szczeblu + produkty dynamiczne + wyprzedaże). */
export function listaProduktow(s: StanGry, kat?: KategoriaProduktu): WierszProduktu[] {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  const ids = new Set<string>();
  for (const sz of wszystkieSzablony(st)) if (k.poziom >= sz.od - 1 && k.poziom <= sz.do + 1 || st.magazyn[sz.id]) ids.add(sz.id);
  for (const id of Object.keys(st.magazyn)) if (st.magazyn[id].stan > 0 || st.magazyn[id].aktywny) ids.add(id);
  const out: WierszProduktu[] = [];
  for (const id of ids) {
    const sz = szablonPozycji(st, id); if (!sz) continue;
    if (kat && sz.kat !== kat && !(kat === "koszulki" && id.includes("#"))) continue;
    const p = st.magazyn[id];
    const d = dostepnosc(s, sz, st);
    const poz = p ?? { id, stan: 0, wkladka: 0, dostawy: [], cena: cenaRef(sz, k.poziom), przecena: 0, aktywny: false, brakDni: 0, szt: 0, przychod: 0 };
    let nazwa = nazwaProduktu(s, sz, poz);
    if (poz.nazwisko) nazwa = `${nazwa.replace(/ — replika$/, "")} — ${poz.nazwisko}${poz.numer ? ` #${poz.numer}` : ""}`;
    if (id.includes("@")) nazwa += " (wyprzedaż)";
    out.push({ id, sz, nazwa, dostepny: d.ok, powod: d.powod, aktywny: poz.aktywny, stan: poz.stan, wDrodze: poz.dostawy.reduce((a, x) => a + x.szt, 0), cena: poz.cena, cenaRef: cenaRef(sz, k.poziom),
      koszt: kosztProduktu(s, sz, st), przecena: poz.przecena, szt: poz.szt, przychod: poz.przychod, prognozaMies: d.ok ? prognoza(s, st, sz, poz, st.dzien || 1, 30) : 0, rocznik: poz.rocznik, nazwisko: poz.nazwisko });
  }
  return out.sort((a, b) => Number(b.aktywny) - Number(a.aktywny) || Number(b.dostepny) - Number(a.dostepny) || b.przychod - a.przychod || b.prognozaMies * b.cena - a.prognozaMies * a.cena);
}

export function statystykiSklepu(s: StanGry) {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  const ss = sezonSklepu(st, s.sezon);
  const miesiace = Object.entries(st.miesiace).sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([m, v]) => ({ m, ...v }));
  const nazwiska = Object.entries(ss.nazwiska).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.szt - a.szt).slice(0, 8);
  const wartoscMagazynu = Object.values(st.magazyn).reduce((a, p) => a + p.stan * p.wkladka, 0);
  const wDrodze = Object.values(st.magazyn).reduce((a, p) => a + p.dostawy.reduce((b, x) => b + x.szt * x.koszt, 0), 0);
  const historia = Object.entries(st.sezony).map(([sez, v]) => ({ sezon: Number(sez), ...v, zysk: v.przychod - v.koszt - v.stale - v.podatek })).sort((a, b) => b.sezon - a.sezon);
  return {
    sezon: ss, zysk: ss.przychod - ss.koszt - ss.stale - ss.podatek, miesiace, nazwiska, wartoscMagazynu, wDrodze, historia,
    baza: Math.round(bazaKibicow(s, st)), nastroj: Math.round(st.nastroj), kosztyMies: kosztyMiesiaca(s, st), producent: st.producent,
    aktywnych: Object.values(st.magazyn).filter((p) => p.aktywny).length, maskotka: maskotkaKlubu(s, st), poziom: k.poziom,
  };
}

/** Przychody sklepu w sezonie (dla ekranu finansów). */
export function finanseSklepu(s: StanGry): { przychod: number; koszt: number; stale: number; zysk: number } | null {
  const st = s.sklepKibica; if (!st) return null;
  const ss = st.sezony[String(s.sezon)]; if (!ss) return null;
  return { przychod: ss.przychod, koszt: ss.koszt, stale: ss.stale, zysk: ss.przychod - ss.koszt - ss.stale - ss.podatek };
}

/** Migracja zapisu (zapis.ts): stary sklep → nowy, uzupełnienie pól. */
export function migrujSklepKibica(s: StanGry) { if (s.mojKlub && s.kluby?.[s.mojKlub]) stanSklepuKibica(s); }

export { nrDniaD, kluczMiesiaca };
