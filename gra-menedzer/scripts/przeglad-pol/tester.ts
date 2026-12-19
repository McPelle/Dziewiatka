// Przegląd pól (łatka 2.1.11): automatyczny przegląd działania CAŁEJ gry poza grafiką 3D i strojami — „na każdych polach
// wszystko działa”. Obie kariery (menedżer, zawodnik), każdy poziom trudności, próbka województw i szczebli (Ekstraklasa →
// najniższa klasa, akademie U-17/U-19, amator, sekcja kobiet), ≥ 1 pełny sezon dzień po dniu (okienka, okres przygotowawczy,
// przełom sezonu) na prawdziwym silniku. Przy okazji woła akcje gracza i sprawdza, że każda coś robi albo zwraca powód.
//   npx tsx scripts/przeglad-pol/tester.ts            # pełny przebieg (≤ 8 min, procesy równolegle)
//   npx tsx scripts/przeglad-pol/tester.ts --szybko   # skrócony (parytet-trybow, sekcja 58): 2 kariery × ~120 dni
//   npx tsx scripts/przeglad-pol/tester.ts --jeden N  # jeden scenariusz w tym procesie (odtworzenie)
// Wykrywa: wyjątki, NaN/undefined/Infinity w danych ekranów (tabele, statystyki, finanse, OVR, wiek, daty), niespójności
// (zawodnik w dwóch klubach, drużyna bez bramkarza, tabela z różną liczbą meczów na koniec sezonu, kasa nieskończona), akcje
// bez efektu, teksty z dziurami („undefined”, „[object Object]”, puste wstawki) w wiadomościach, raportach, konferencjach,
// relacjach i całym stanie. Kod wyjścia ≠ 0 przy jakimkolwiek błędzie.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";
import type { StanGry, Trening } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import { INWARIANTY, migawka, zlePola, type Moment } from "../testy-gry/inwarianty";
import type { Scenariusz } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import {
  nowySezon, kup, rynek, przedluzKontrakt, ofertySponsorow, podpiszSponsora, SPONSOR_GRUPY, rozbudujAkademie, kosztAkademii, poziomAkademii, rozbudujStadion,
  generujKonferencje, odpowiedzKonferencja, bilansKolejki, oknoOtwarte, cenaKupna,
} from "../../src/engine/sezon";
import { autoSklad, dostepny, FORMACJE } from "../../src/engine/mecz";
import { tabelaLigi } from "../../src/engine/swiat";
import { dataGry } from "../../src/engine/extranet";
import { ustawFokus, ustawIntensywnosc } from "../../src/engine/trening";
import { zalozSekcje, sezonSekcji, stanKobiecy } from "../../src/engine/pilkaKobieca";
import { ustawPoziomStart } from "../../src/engine/trudnosc/stan";
import { POZIOMY, poziomTrudnosci, type PoziomTrudnosci } from "../../src/engine/trudnosc/poziomy";
import {
  swiatDlaKreatora, klubyStartowe, propozycjeTwarzy, walidujKreator, stworzKariereZawodnika, dalejDzienZawodnika, profilZawodnika,
  statystykiSezonu, statystykiKariery, ostatnieMecze, najblizszeMecze, kalendarzTygodnia, postepCelow, decyzjaTrenera, naglowek,
  ustawAktywnosc, mojZawodnik, type TypStartu, type DaneKreatora,
} from "../../src/engine/karieraZawodnika";
import { zapisz, wczytaj, zapisZTekstu, zapiszSlot, wczytajSlot, usunSlot, wczytajKarieraZawodnika } from "../../src/ui/zapis";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const argv = process.argv.slice(2);
const SZYBKO = argv.includes("--szybko");
const JEDEN = argv.includes("--jeden") ? Number(argv[argv.indexOf("--jeden") + 1]) : null;

// ——— scenariusze ———
interface ScenM { typ: "menedzer"; nazwa: string; trudnosc: PoziomTrudnosci; sciezka: string; poziom: number; kobiety?: boolean; ziarno: number }
interface ScenZ { typ: "zawodnik"; nazwa: string; trudnosc: PoziomTrudnosci; sciezka: string; start: TypStartu; pozS: DaneKreatora["pozS"]; dataUr: string; ziarno: number }
type Scen = ScenM | ScenZ;
const SCEN: Scen[] = [
  { typ: "menedzer", nazwa: "menedżer · łatwy · Ekstraklasa · Mazowieckie", trudnosc: "latwy", sciezka: "mazowieckie-ciechanow", poziom: 1, ziarno: 211101 },
  { typ: "menedzer", nazwa: "menedżer · średni · II liga · Śląskie + sekcja kobiet", trudnosc: "sredni", sciezka: "slaskie-b-bytom", poziom: 3, kobiety: true, ziarno: 211102 },
  { typ: "menedzer", nazwa: "menedżer · trudny · IV liga · Pomorskie", trudnosc: "trudny", sciezka: "pomorskie-gdansk", poziom: 5, ziarno: 211103 },
  { typ: "menedzer", nazwa: "menedżer · bardzo trudny · klasa A · Podkarpackie", trudnosc: "bardzoTrudny", sciezka: "podkarpackie-debica-i", poziom: 7, ziarno: 211104 },
  { typ: "menedzer", nazwa: "menedżer · legendarny · najniższa klasa · Wielkopolskie", trudnosc: "legendarny", sciezka: "wielkopolskie-pila-klasa-b-gr-i", poziom: 99, ziarno: 211105 },
  { typ: "zawodnik", nazwa: "zawodnik · łatwy · akademia U-17 · Lubelskie", trudnosc: "latwy", sciezka: "lubelskie-biala-podlaska-i", start: "akademiaU17", pozS: "NAP", dataUr: "14.03.2011", ziarno: 211106 },
  { typ: "zawodnik", nazwa: "zawodnik · trudny · akademia U-19 · Małopolska", trudnosc: "trudny", sciezka: "krakow-i", start: "akademiaU19", pozS: "BR", dataUr: "02.11.2008", ziarno: 211107 },
  { typ: "zawodnik", nazwa: "zawodnik · legendarny · amator · Dolnośląskie", trudnosc: "legendarny", sciezka: "dolnoslaskie-b-wroclaw1", start: "amator", pozS: "SO", dataUr: "21.05.2007", ziarno: 211108 },
];
// poziomy trudności: każdy pokryty w pełnym przebiegu
if (POZIOMY.some((p) => !SCEN.some((x) => x.trudnosc === p))) throw new Error("przegląd pól: nie każdy poziom trudności ma scenariusz");
const SZYBKIE = [1, 5]; // --szybko: menedżer (sekcja kobiet) + zawodnik

interface Wynik { nr: number; nazwa: string; dni: number; sezony: number; akcje: Record<string, number>; bledy: { typ: string; opis: string; ile: number }[]; ms: number; opis: string }

// ——— kontrole wspólne ———
const ZLY = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b|Infinity|\$\{|„\s*”|\(\s*\)/;
/** PRZEGLAD_ZRZUT=katalog: przy pierwszym błędzie danego typu zapisz stan (JSON) do odtworzenia. */
const zrzucone = new Set<string>();
function zrzut(s: StanGry, typ: string) { const kat = process.env.PRZEGLAD_ZRZUT; if (!kat || zrzucone.has(typ)) return; zrzucone.add(typ); const fs = require("node:fs") as typeof import("node:fs"); fs.mkdirSync(kat, { recursive: true }); fs.writeFileSync(`${kat}/${typ}.json`, JSON.stringify(s)); }
class Zbior {
  m = new Map<string, { typ: string; opis: string; ile: number }>();
  dodaj(typ: string, opis: string) { const k = `${typ}|${opis}`; const e = this.m.get(k); if (e) { e.ile++; return; } if ([...this.m.values()].filter((x) => x.typ === typ).length < 25) this.m.set(k, { typ, opis: opis.slice(0, 400), ile: 1 }); }
}
function tekst(B: Zbior, gdzie: string, t: unknown) {
  if (typeof t !== "string") { if (t != null) B.dodaj("tekst", `${gdzie}: oczekiwano tekstu, jest ${typeof t} (${String(t).slice(0, 60)})`); return; }
  if (!t.trim()) { B.dodaj("tekst", `${gdzie}: pusty tekst`); return; }
  if (ZLY.test(t)) B.dodaj("tekst", `${gdzie}: „${t.slice(0, 160)}”`);
  for (const u of sprawdzTekst(t)) if (u.waga === "blad") B.dodaj("tekst", `${gdzie}: ${u.opis} — „${u.fragment}” w „${t.slice(0, 120)}”`);
}
/** Wszystkie teksty w stanie (wiadomości, raporty, relacje, kroniki, maile…): dziury po wstawkach. */
function tekstyStanu(B: Zbior, s: StanGry) {
  const widz = new Set<unknown>(); let n = 0;
  const idz = (v: unknown, p: string) => {
    if (typeof v === "string") { if (v.length > 3 && ZLY.test(v) && !/^data:|^https?:/.test(v)) B.dodaj("tekst-stanu", `${p}: „${v.slice(0, 160)}”`); return; }
    if (!v || typeof v !== "object" || widz.has(v) || ++n > 3_000_000) return; widz.add(v);
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) idz(v[i], `${p}[${i}]`); return; }
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) idz(x, p ? `${p}.${k}` : k);
  };
  idz(s, "");
}
const liczba = (B: Zbior, gdzie: string, v: unknown, od = -Infinity, doo = Infinity) => { if (typeof v !== "number" || !Number.isFinite(v) || v < od || v > doo) B.dodaj("dane-ekranu", `${gdzie} = ${String(v)}${od > -Infinity || doo < Infinity ? ` (oczekiwano ${od}…${doo})` : ""}`); };

/** Dane pokazywane na ekranach: tabele lig, kadra (OVR, wiek, pensja, wartość), finanse, data gry. */
function daneEkranow(B: Zbior, s: StanGry) {
  try { const d = dataGry(s); if (isNaN(+d)) B.dodaj("dane-ekranu", `data gry: ${String(d)}`); } catch (e) { B.dodaj("wyjatek", `dataGry: ${(e as Error).message}`); }
  for (const l of s.ligi) {
    let t; try { t = tabelaLigi(s, l); } catch (e) { B.dodaj("wyjatek", `tabelaLigi(${l.nazwa}): ${(e as Error).message}`); continue; }
    const ids = new Set(t.map((w) => w.klubId));
    if (ids.size !== l.kluby.length) B.dodaj("niespojnosc", `tabela ${l.nazwa}: ${ids.size} wierszy, w lidze ${l.kluby.length} klubów`);
    for (const w of t) for (const [k, v] of Object.entries(w)) if (typeof v === "number" && !Number.isFinite(v)) B.dodaj("dane-ekranu", `tabela ${l.nazwa}, ${s.kluby[w.klubId]?.nazwa}: ${k} = ${v}`);
    for (const id of l.kluby) { const kp = s.kluby[id]?.karaPunktowa ?? 0; if (kp < 0 || kp > 60) B.dodaj("dane-ekranu", `tabela ${l.nazwa}, ${s.kluby[id]?.nazwa}: kara punktowa ${kp} pkt (ekran pokazuje „−${kp} pkt”)`); }
  }
  const k = s.kluby[s.mojKlub]; if (!k) return;
  liczba(B, `kasa ${k.nazwa}`, k.kasa);
  for (const id of [...k.zawodnicy, ...(k.juniorzy ?? [])]) {
    const z = s.zawodnicy[id]; if (!z) { B.dodaj("niespojnosc", `${k.nazwa}: w kadrze nieistniejący zawodnik ${id}`); continue; }
    const kto = `${z.imie} ${z.nazwisko}`;
    liczba(B, `${kto}: OVR`, z.umiej, 1, 99); liczba(B, `${kto}: wiek`, z.wiek, 12, 48); liczba(B, `${kto}: pensja`, z.pensja, 0);
liczba(B, `${kto}: kondycja`, z.kondycja, 0, 100); liczba(B, `${kto}: morale`, z.morale, 0, 100);
    tekst(B, `${kto}: nazwisko`, z.nazwisko); liczba(B, `${kto}: kontrakt do`, z.kontraktDo, 1900, 2200);
  }
  try { const b = bilansKolejki(s) as unknown as Record<string, unknown>; for (const [kk, v] of Object.entries(b)) if (typeof v === "number") liczba(B, `finanse (bilans kolejki): ${kk}`, v); } catch (e) { B.dodaj("wyjatek", `bilansKolejki: ${(e as Error).message}`); }
}
/** Każda drużyna ligowa ma bramkarza w kadrze i automatyczny skład z bramkarzem (mecz bez bramkarza = błąd). */
function bramkarze(B: Zbior, s: StanGry) {
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k) continue;
    const br = k.zawodnicy.filter((x) => s.zawodnicy[x]?.poz === "BR");
    if (!br.length) { B.dodaj("niespojnosc", `${k.nazwa} (${l.nazwa}): brak bramkarza w kadrze (${k.zawodnicy.length} zawodników)`); continue; }
    if (id !== s.mojKlub) continue;
    const xi = autoSklad(s, id, s.taktyka?.formacja ?? "4-4-2");
    if (!xi.some((x) => s.zawodnicy[x]?.poz === "BR") && br.some((x) => dostepny(s, s.zawodnicy[x]))) zrzut(s, "bez-bramkarza"), B.dodaj("niespojnosc", `${k.nazwa}: automatyczny skład bez bramkarza, choć dostępny bramkarz jest w kadrze`);
  }
}
/** Na koniec sezonu: w każdej lidze z rozegranym terminarzem każdy klub ma tyle samo meczów. */
function tabeleKoniec(B: Zbior, s: StanGry) {
  for (const l of s.ligi) {
    if (!l.terminarz.length || !l.terminarz.every((_, r) => !!l.wyniki[r])) continue;
    // drużyna wycofana / skreślona w rundzie jesiennej: wyniki anulowane (regulamin ZPN) — w tabeli z 0 meczów na ostatnim miejscu
    const wycofane = new Set<string>(); for (const kol of l.wyniki) for (const w of kol ?? []) if (w.anulowany) for (const id of [w.dom, w.gosc]) if (s.kluby[id]?.wycofanaZRozgrywek != null || s.kluby[id]?.wycofany) wycofane.add(id);
    const t = tabelaLigi(s, l).filter((w) => !wycofane.has(w.klubId)); const m = new Set(t.map((w) => w.m));
    if (wycofane.size && tabelaLigi(s, l).slice(-wycofane.size).some((w) => !wycofane.has(w.klubId))) B.dodaj("niespojnosc", `${l.nazwa}: drużyna wycofana nie jest na końcu tabeli`);
    if (m.size > 1) zrzut(s, "tabela"), B.dodaj("niespojnosc", `koniec sezonu ${s.sezon}, ${l.nazwa}: różna liczba meczów w tabeli (${[...m].sort((a, b) => a - b).join("/")})`);
  }
}
function inwarianty(B: Zbior, s: StanGry, moment: Moment, pamiec: Record<string, Record<string, unknown>>, przed?: ReturnType<typeof migawka>) {
  for (const inw of INWARIANTY) {
    if (!inw.kiedy.includes(moment) || inw.waga !== "blad") continue;
    try { for (const o of inw.sprawdz({ s, przed, start: { rozmiary: [] }, pamiec: (pamiec[inw.id] ??= {}), tryb: "kariera" })) if (!o.startsWith("[ostrzeżenie]")) B.dodaj(`inwariant:${inw.id}`, o); }
    catch (e) { B.dodaj("wyjatek", `inwariant ${inw.id}: ${(e as Error).message}`); }
  }
}
/** Akcja gracza: wynik null = musi zmienić stan; tekst = powód odmowy (czytelny); wyjątek = błąd gry. */
function akcja(B: Zbior, licz: Record<string, number>, nazwa: string, f: () => string | null | void, efekt: () => unknown) {
  const przed = JSON.stringify(efekt());
  let r: string | null | void;
  try { r = f(); } catch (e) { B.dodaj("wyjatek", `akcja ${nazwa}: ${(e as Error).message} ${(e as Error).stack?.split("\n").slice(1, 3).join(" ← ") ?? ""}`); return; }
  licz[nazwa] = (licz[nazwa] ?? 0) + 1;
  if (typeof r === "string") { tekst(B, `odmowa akcji ${nazwa}`, r); licz[`${nazwa}:odmowa`] = (licz[`${nazwa}:odmowa`] ?? 0) + 1; return; }
  if (JSON.stringify(efekt()) === przed) B.dodaj("akcja-bez-efektu", `${nazwa}: zwróciła sukces, ale stan się nie zmienił`);
}
async function zapisWczytaj(B: Zbior, s: StanGry, licz: Record<string, number>, kz: boolean): Promise<StanGry> {
  const przed = { kluby: Object.keys(s.kluby).length, zaw: Object.keys(s.zawodnicy).length, kasa: s.kluby[s.mojKlub]?.kasa, data: String(s.data), sezon: s.sezon, moj: s.mojKlub, tr: poziomTrudnosci(s) };
  const por = (w: StanGry | null, jak: string) => {
    if (!w) { B.dodaj("zapis", `${jak}: wczytanie zwróciło pusty stan`); return; }
    const po = { kluby: Object.keys(w.kluby).length, zaw: Object.keys(w.zawodnicy).length, kasa: w.kluby[w.mojKlub]?.kasa, data: String(w.data), sezon: w.sezon, moj: w.mojKlub, tr: poziomTrudnosci(w) };
    if (JSON.stringify(po) !== JSON.stringify(przed)) B.dodaj("zapis", `${jak}: stan po wczytaniu inny: ${JSON.stringify(przed)} → ${JSON.stringify(po)}`);
  };
  try {
    await zapisz(s); const w1 = kz ? await wczytajKarieraZawodnika() : await wczytaj(); por(w1, "autozapis");
    if (!kz) { const meta = await zapiszSlot(s, { nowy: true }); const w2 = await wczytajSlot(meta.id); por(w2, "slot"); await usunSlot(meta.id); }
    const w = zapisZTekstu(JSON.stringify(s)); por(w, "zapis z tekstu"); licz["zapis+wczytanie"] = (licz["zapis+wczytanie"] ?? 0) + 1;
    return w;
  } catch (e) { B.dodaj("wyjatek", `zapis/wczytanie: ${(e as Error).message}`); return s; }
}

// ——— kariera menedżera ———
async function menedzer(sc: ScenM, B: Zbior, licz: Record<string, number>, limitDni: number): Promise<{ dni: number; sezony: number; opis: string; s: StanGry }> {
  const sc2: Scenariusz = { nr: 0, ziarno: sc.ziarno, woj: sc.sciezka.split("-")[0], sciezkaId: sc.sciezka, poziom: sc.poziom, typ: "istniejacy", tryb: "kariera", klubIdx: sc.ziarno % 7 } as Scenariusz;
  let s = startKariery(sc2);
  ustawPoziomStart(s, sc.trudnosc);
  if (poziomTrudnosci(s) !== sc.trudnosc) B.dodaj("akcja-bez-efektu", `ustawPoziomStart(${sc.trudnosc}) — poziom gry ${poziomTrudnosci(s)}`);
  const k0 = s.kluby[s.mojKlub]; const opis = `${k0.nazwa} (${s.ligi[k0.poziom - 1].nazwa})`;
  if (sc.kobiety) akcja(B, licz, "sekcja kobiet", () => zalozSekcje(s), () => stanKobiecy(s).sekcja);
  const bot = new Bot(sc.ziarno); const pam: Record<string, Record<string, unknown>> = {};
  inwarianty(B, s, "przejscie", pam); daneEkranow(B, s); bramkarze(B, s);
  let dni = 0, sezony = 0, okna = 0, okresy = 0, wczytano = false;
  const sezon0 = s.sezon;
  while (dni < limitDni) {
    if (s.koniecSezonu) {
      tabeleKoniec(B, s); inwarianty(B, s, "koniec", pam); tekstyStanu(B, s);
      if (sc.kobiety) { try { const q = sezonSekcji(s, new Date(s.data as unknown as string)); if (stanKobiecy(s).sekcja && stanKobiecy(s).sekcja!.od <= s.sezon && !q) B.dodaj("niespojnosc", "sekcja kobiet założona, ale brak sezonu sekcji"); } catch (e) { B.dodaj("wyjatek", `sezonSekcji: ${(e as Error).message}`); } }
      bot.koniecSezonu(s);
      const przed = migawka(s);
      try { nowySezon(s); } catch (e) { B.dodaj("wyjatek", `nowySezon: ${(e as Error).message} ${(e as Error).stack?.split("\n").slice(1, 4).join(" ← ")}`); break; }
      sezony++; inwarianty(B, s, "przejscie", pam, przed);
      s = await zapisWczytaj(B, s, licz, false); inwarianty(B, s, "wczytanie", pam);
      if (sezony >= 1 && s.sezon > sezon0) { // po przełomie: jeszcze tydzień nowego sezonu (okres przygotowawczy)
        for (let i = 0; i < 7; i++) { bot.dzien(s); dalejDzien(s); dni++; }
        break;
      }
      continue;
    }
    bot.dzien(s);
    for (const b of bot.bledy.splice(0)) B.dodaj("wyjatek", `bot ${b.akcja}: ${b.komunikat} ${b.stos?.split("\n").slice(1, 3).join(" ← ") ?? ""}`);
    for (const [n, c] of Object.entries(bot.licznik)) licz[`bot:${n}`] = c;
    if (oknoOtwarte(s)) okna++; if (s.okres) okresy++;
    // akcje gracza (co 30 dni, z kontrolą efektu)
    if (dni % 30 === 3 && !s.zwolniony) akcjeMenedzera(B, s, licz, dni);
    const nWiad = s.wiadomosci[0];
    try { dalejDzien(s); } catch (e) { B.dodaj("wyjatek", `dalejDzien: ${(e as Error).message} ${(e as Error).stack?.split("\n").slice(1, 4).join(" ← ")}`); s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
    dni++;
    for (const w of s.wiadomosci) { if (w === nWiad) break; tekst(B, "wiadomość", w.tekst); }
    const r = s.raportyDni?.[0]; if (r && r !== pam.__r?.r) { (pam.__r ??= {}).r = r; for (const t of [r.tytul, ...r.wpisy]) tekst(B, "raport dnia", t); }
    if (s.konferencja) { tekst(B, "konferencja: pytanie", s.konferencja.pytanie); for (const o of s.konferencja.opcje) tekst(B, "konferencja: odpowiedź", o.tekst); }
    if (s.raportRywala) for (const t of s.raportRywala.tekst) tekst(B, "raport rywala", t);
    if (dni % 14 === 0) { inwarianty(B, s, "tydzien", pam); for (const o of zlePola(s, 10)) B.dodaj("nan-undefined", o); daneEkranow(B, s); bramkarze(B, s); }
    if (!wczytano && dni === 150) { s = await zapisWczytaj(B, s, licz, false); wczytano = true; inwarianty(B, s, "wczytanie", pam); }
  }
  if (!SZYBKO && sezony < 1) B.dodaj("niespojnosc", `sezon nie skończył się w ${dni} dniach`);
  if (!SZYBKO && (!okna || !okresy)) B.dodaj("niespojnosc", `w sezonie nie było ${!okna ? "otwartego okna transferowego" : "okresu przygotowawczego"}`);
  licz["dni okna"] = okna; licz["dni okresu przygotowawczego"] = okresy;
  return { dni, sezony, opis, s };
}
function akcjeMenedzera(B: Zbior, s: StanGry, licz: Record<string, number>, dni: number) {
  const k = s.kluby[s.mojKlub];
  // skład i taktyka
  const form = FORMACJE[(dni / 30) % FORMACJE.length | 0] ?? "4-4-2";
  s.taktyka = { ...s.taktyka, sklad: [] }; // ekran Skład: „wyczyść” → „auto”
  akcja(B, licz, "skład (auto)", () => { const xi = autoSklad(s, k.id, form); s.taktyka = { ...s.taktyka, formacja: form, sklad: xi }; if (new Set(xi).size !== xi.length || xi.length > 11 || xi.some((x) => s.zawodnicy[x]?.klubId !== k.id)) B.dodaj("niespojnosc", `autoSklad ${form}: ${xi.length} / unikalnych ${new Set(xi).size} / spoza klubu ${xi.filter((x) => s.zawodnicy[x]?.klubId !== k.id).length}`); }, () => [s.taktyka.formacja, s.taktyka.sklad]);
  const nast = s.taktyka.nastawienie === "ofensywne" ? "obronne" : "ofensywne";
  akcja(B, licz, "taktyka (nastawienie)", () => { s.taktyka = { ...s.taktyka, nastawienie: nast }; }, () => s.taktyka.nastawienie);
  // trening
  const tr = (["kondycja", "technika", "zgranie", "obrona", "atak"] as Trening[]).find((x) => x !== s.trening) ?? s.trening;
  akcja(B, licz, "trening (fokus)", () => ustawFokus(s, tr), () => s.trening);
  akcja(B, licz, "trening (intensywność)", () => ustawIntensywnosc(s, s.treningIntensywnosc === "intensywny" ? "lekki" : "intensywny"), () => s.treningIntensywnosc);
  // transfer: najtańszy dostępny zawodnik z rynku
  try {
    const r0 = rynek(s); const lista = [...r0.wolni, ...r0.zKlubow].filter((z) => z.klubId !== k.id).map((z) => ({ z, c: cenaKupna(s, z.id) })).filter((x) => x.c < k.kasa * 0.3).sort((a, b) => a.c - b.c);
    const x = lista[0];
    if (x) akcja(B, licz, "transfer (kup)", () => kup(s, x.z.id), () => [s.zawodnicy[x.z.id].klubId, k.zawodnicy.length, (s.negocjacje ?? []).length]);
  } catch (e) { B.dodaj("wyjatek", `rynek: ${(e as Error).message} ${(e as Error).stack?.split("\n").slice(1, 4).join(" ← ")}`); }
  // kontrakt: przedłużenie zawodnika z najkrótszą umową
  const zk = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty).sort((a, b) => a.kontraktDo - b.kontraktDo)[0];
  if (zk) akcja(B, licz, "kontrakt (przedłuż)", () => przedluzKontrakt(s, zk.id), () => [zk.kontraktDo, zk.pensja, zk.morale, k.kasa, (s.negocjacje ?? []).length]);
  // akademia, stadion
  akcja(B, licz, "akademia (rozbudowa)", () => rozbudujAkademie(s), () => [k.akademia, k.kasa]);
  // udana ścieżka (zwykły klub zwykle odmawia z braku pieniędzy): bogaty klub na KOPII stanu — poziom +1, koszt pobrany co do złotówki, wiadomość
  try {
    const c = structuredClone(s); const kc = c.kluby[c.mojKlub]; if (poziomAkademii(kc) >= 5) kc.akademia = 3;
    const pp = poziomAkademii(kc), koszt = kosztAkademii(c); kc.kasa = Math.max(kc.kasa, 0) + koszt * 3; const kasa0 = kc.kasa;
    const r = rozbudujAkademie(c); licz["akademia (rozbudowa, bogaty klub)"] = (licz["akademia (rozbudowa, bogaty klub)"] ?? 0) + 1;
    if (r !== null) B.dodaj("akcja-bez-efektu", `akademia (bogaty klub, kasa ${kasa0}, koszt ${koszt}): odmowa „${r}”`);
    else if (poziomAkademii(kc) !== pp + 1 || kc.kasa !== kasa0 - koszt || !/Rozbudowano akademię/.test(c.wiadomosci[0]?.tekst ?? "") || !(koszt > 0)) B.dodaj("niespojnosc", `akademia (bogaty klub): poziom ${pp}→${poziomAkademii(kc)}, kasa ${kasa0}→${kc.kasa} (koszt ${koszt}), wiadomość „${(c.wiadomosci[0]?.tekst ?? "").slice(0, 60)}”`);
  } catch (e) { B.dodaj("wyjatek", `akademia (bogaty klub): ${(e as Error).message}`); }
  akcja(B, licz, "stadion (rozbudowa)", () => rozbudujStadion(s, 1), () => [k.pojemnosc, k.kasa]);
  // sponsor
  const typ = SPONSOR_GRUPY[(dni / 30 | 0) % SPONSOR_GRUPY.length].typy[0];
  try { const o = ofertySponsorow(s, typ)[0]; for (const t of ofertySponsorow(s, typ)) tekst(B, "oferta sponsora", t.nazwa); if (o) akcja(B, licz, "sponsor (podpisz)", () => podpiszSponsora(s, o), () => s.sponsorzy.map((x) => x.nazwa)); } catch (e) { B.dodaj("wyjatek", `sponsorzy: ${(e as Error).message}`); }
  // konferencja
  if (!s.konferencja) akcja(B, licz, "konferencja (zwołaj)", () => { generujKonferencje(s, 3, 0, true); }, () => !!s.konferencja);
  if (s.konferencja) akcja(B, licz, "konferencja (odpowiedz)", () => { odpowiedzKonferencja(s, 0); }, () => [s.konferencja?.pytanie, s.konferencja?.opcje.length]);
}

// ——— kariera zawodnika ———
async function zawodnik(sc: ScenZ, B: Zbior, licz: Record<string, number>, limitDni: number): Promise<{ dni: number; sezony: number; opis: string; s: StanGry }> {
  ustawZiarno(sc.ziarno);
  let s = swiatDlaKreatora(sc.sciezka);
  ustawPoziomStart(s, sc.trudnosc);
  const kl = klubyStartowe(s, sc.start); if (!kl.length) { B.dodaj("niespojnosc", `brak klubów startowych ${sc.start} w ${sc.sciezka}`); return { dni: 0, sezony: 0, opis: "", s }; }
  const klub = kl[sc.ziarno % kl.length];
  const d: DaneKreatora = { imie: "Piotr", nazwisko: "Przeglądowy", dataUr: sc.dataUr, pozS: sc.pozS, noga: "prawa", wzrost: 182, dna: propozycjeTwarzy(s, 1, "pp")[0], start: sc.start, klubId: klub.klubId, numer: 10 };
  const w = walidujKreator(s, d); if (w.length) { B.dodaj("niespojnosc", `kreator odrzucił poprawne dane: ${w.join(" | ")}`); return { dni: 0, sezony: 0, opis: "", s }; }
  s = stworzKariereZawodnika(s, d);
  if (poziomTrudnosci(s) !== sc.trudnosc) B.dodaj("akcja-bez-efektu", `kariera zawodnika: poziom ${sc.trudnosc} z kreatora → w grze ${poziomTrudnosci(s)}`);
  const opis = `${klub.nazwa} (${klub.liga})`;
  const pam: Record<string, Record<string, unknown>> = {};
  let dni = 0, sezony = 0;
  while (dni < limitDni) {
    let r;
    try { r = dalejDzienZawodnika(s); } catch (e) { B.dodaj("wyjatek", `dalejDzienZawodnika: ${(e as Error).message} ${(e as Error).stack?.split("\n").slice(1, 4).join(" ← ")}`); break; }
    dni++;
    tekst(B, "raport dnia zawodnika: tytuł", r.tytul); for (const t of r.wpisy) tekst(B, "raport dnia zawodnika", t);
    if (r.typ === "nowySezon") { sezony++; tekstyStanu(B, s); s = await zapisWczytaj(B, s, licz, true); inwarianty(B, s, "wczytanie", pam); if (!SZYBKO) { for (let i = 0; i < 7; i++) { dalejDzienZawodnika(s); dni++; } break; } }
    if (dni % 14 === 0) {
      try {
        const ekr = { profil: profilZawodnika(s), sezon: statystykiSezonu(s), kariera: statystykiKariery(s), ostatnie: ostatnieMecze(s), najblizsze: najblizszeMecze(s), kalendarz: kalendarzTygodnia(s), cele: postepCelow(s), decyzja: decyzjaTrenera(s), naglowek: naglowek(s) };
        for (const o of zlePola(ekr, 8)) B.dodaj("dane-ekranu", `ekran zawodnika: ${o}`);
        const p = ekr.profil as unknown as Record<string, unknown>;
        for (const [kk, v] of Object.entries(p)) if (typeof v === "string") tekst(B, `profil zawodnika: ${kk}`, v);
        tekst(B, "nagłówek zawodnika", ekr.naglowek); for (const c of ekr.cele) tekst(B, "cel kariery", `${c.tekst} ${c.stan}`); for (const t of ekr.decyzja.powody) tekst(B, "decyzja trenera", t);
        const z = mojZawodnik(s); liczba(B, "zawodnik: OVR", z.umiej, 1, 99); liczba(B, "zawodnik: wiek", z.wiek, 12, 45);
      } catch (e) { B.dodaj("wyjatek", `ekrany zawodnika: ${(e as Error).message}`); }
      inwarianty(B, s, "tydzien", pam); for (const o of zlePola(s, 10)) B.dodaj("nan-undefined", o); daneEkranow(B, s); bramkarze(B, s);
      // akcje zawodnika: trening indywidualny / odpoczynek
      const akt = dni % 28 === 0 ? { rodzaj: "trening1na1" as const, fokus: { umiej: "wyk" as const }, intensywnosc: "mocna" as const } : { rodzaj: "trening1na1" as const, fokus: { grupa: "szy" as const }, intensywnosc: "normalna" as const };
      akcja(B, licz, "zawodnik: trening indywidualny", () => { ustawAktywnosc(s, akt); }, () => s.karieraZawodnika?.aktywnosc);
    }
    if (dni === 120) { s = await zapisWczytaj(B, s, licz, true); inwarianty(B, s, "wczytanie", pam); }
  }
  if (!SZYBKO && sezony < 1) B.dodaj("niespojnosc", `kariera zawodnika: sezon nie skończył się w ${dni} dniach`);
  return { dni, sezony, opis, s };
}

async function jeden(nr: number): Promise<Wynik> {
  const t0 = performance.now(); const sc = SCEN[nr]; const B = new Zbior(); const licz: Record<string, number> = {};
  ustawZiarno(sc.ziarno);
  const stareKons = { log: console.log, warn: console.warn };
  console.log = () => {}; console.warn = () => {};
  let r = { dni: 0, sezony: 0, opis: "" };
  try { r = sc.typ === "menedzer" ? await menedzer(sc, B, licz, SZYBKO ? 120 : 520) : await zawodnik(sc, B, licz, SZYBKO ? 120 : 520); }
  catch (e) { B.dodaj("wyjatek", `testera: ${(e as Error).message} ${(e as Error).stack?.split("\n").slice(1, 4).join(" ← ")}`); }
  finally { Object.assign(console, stareKons); }
  return { nr, nazwa: sc.nazwa, dni: r.dni, sezony: r.sezony, akcje: licz, bledy: [...B.m.values()], ms: Math.round(performance.now() - t0), opis: r.opis };
}

async function main() {
  if (JEDEN != null) { const w = await jeden(JEDEN); process.stdout.write("@@" + JSON.stringify(w) + "\n"); process.exit(0); }
  const t0 = performance.now();
  const lista = SZYBKO ? SZYBKIE : SCEN.map((_, i) => i);
  const rown = Math.max(1, Math.min(4, Number(process.env.PRZEGLAD_ROWNOLEGLE ?? 4)));
  const wyniki: Wynik[] = []; const awarie: string[] = [];
  let i = 0;
  const pracownik = async () => {
    while (i < lista.length) {
      const nr = lista[i++];
      await new Promise<void>((ok) => {
        const p = spawn(process.execPath, [...process.execArgv, __filename, "--jeden", String(nr), ...(SZYBKO ? ["--szybko"] : [])], { stdio: ["ignore", "pipe", "pipe"] });
        let out = "", err = "";
        const stop = setTimeout(() => { awarie.push(`#${nr} ${SCEN[nr].nazwa}: przekroczony czas (7 min)`); p.kill("SIGKILL"); }, 7 * 60_000);
        p.stdout.on("data", (d) => { out += d; }); p.stderr.on("data", (d) => { err += d; if (err.length > 20000) err = err.slice(-10000); });
        p.on("close", (code) => {
          clearTimeout(stop);
          const l = out.split("\n").find((x) => x.startsWith("@@"));
          if (l) wyniki.push(JSON.parse(l.slice(2))); else awarie.push(`#${nr} ${SCEN[nr].nazwa}: proces zakończył się kodem ${code} bez wyniku\n${err.slice(-1500)}`);
          ok();
        });
      });
    }
  };
  await Promise.all(Array.from({ length: rown }, pracownik));
  wyniki.sort((a, b) => a.nr - b.nr);
  let bledow = 0; const akcjeRazem: Record<string, number> = {}; let dniRazem = 0;
  for (const w of wyniki) {
    dniRazem += w.dni; for (const [k, v] of Object.entries(w.akcje)) akcjeRazem[k] = (akcjeRazem[k] ?? 0) + v;
    console.log(`${w.bledy.length ? "✗" : "✓"} #${w.nr} ${w.nazwa} — ${w.opis}: ${w.dni} dni, ${w.sezony} sezon(y), ${Object.values(w.akcje).reduce((a, b) => a + b, 0)} akcji, ${(w.ms / 1000).toFixed(0)} s`);
    for (const b of w.bledy) { bledow++; console.log(`    [${b.typ}] ${b.opis}${b.ile > 1 ? ` (×${b.ile})` : ""}`); }
  }
  for (const a of awarie) { bledow++; console.log(`✗ ${a}`); }
  const akcjeGracza = Object.entries(akcjeRazem).filter(([k]) => !k.startsWith("bot:") && !k.startsWith("dni "));
  console.log(`\nAkcje gracza (z kontrolą efektu): ${akcjeGracza.map(([k, v]) => `${k} ${v}`).join(", ")}`);
  console.log(`Akcje bota: ${Object.entries(akcjeRazem).filter(([k]) => k.startsWith("bot:")).reduce((a, [, v]) => a + v, 0)}; dni gry razem: ${dniRazem}; gier: ${wyniki.length}; czas ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  if (!SZYBKO) {
    const wymagane = ["skład (auto)", "taktyka (nastawienie)", "trening (fokus)", "transfer (kup)", "kontrakt (przedłuż)", "akademia (rozbudowa)", "akademia (rozbudowa, bogaty klub)", "stadion (rozbudowa)", "sponsor (podpisz)", "konferencja (odpowiedz)", "zapis+wczytanie", "sekcja kobiet", "zawodnik: trening indywidualny"];
    for (const n of wymagane) if (!akcjeRazem[n]) { bledow++; console.log(`✗ akcja „${n}” ani razu nie wywołana`); }
  }
  if (bledow) { console.log(`\nPRZEGLĄD PÓL: ${bledow} błędów`); process.exit(1); }
  console.log("\nOK — przegląd pól: wszystko działa");
  process.exit(0);
}
void main();
