// Budowa ciała w stanie gry: wypełnianie wzrostu/wagi (prawdziwe dane → DNA), rozwój juniorów i starzenie,
// waga w czasie (urlop, kontuzja, przygotowania, „po weselu”), ważenie i badania wydolnościowe po urlopie,
// kary z regulaminu wewnętrznego za nadwagę, wpływ nadwagi na formę/kondycję oraz współczynniki dla silnika meczu.
//
// Czysty generator liczb: engine/budowa.ts (bez stanu gry). Prawdziwe dane: data/budowaRealna.ts.
// Podpięcia: swiat.ts (nowa gra), ui/zapis.ts (migracja), dzien.ts (nowe osoby + waga dzień po dniu), okres.ts
// (ważenie po urlopie), sezon.ts (roczny rozwój), generatorTreningu (nadwaga na treningu), mecz.ts (główki/urazy).

import { osobaMeczu, type GrupaMeczu } from "./ludzieMeczu";
import type { Klub, Pracownik, SedziaOsoba, StanGry, Zawodnik } from "./types";
import { budowaOsoby, czynnikiFizyczne, posturaZCiala, wplywBudowy, type BudowaCiala, type RolaBudowy } from "./budowa";
import { budowaRealna, liczbaBudowRealnych } from "../data/budowaRealna";
import { dnaTla, haszDna, losDna, plecZImienia, type RolaOsoby } from "./dna";
import { imieINazwisko } from "./odmiana";
import { lataWidowni, plecTla, ulamekTla, wiekKibicaZUlamka, wiekTla, type RolaTla } from "./generatorStarzenia";
import { osobaSwiata } from "./ludzieSwiata/odczyt"; // łatka 1.6.7: trwali ludzie świata (kibice, stewardzi, policja, dziennikarze)
import type { FunkcjaSwiata } from "./ludzieSwiata/typy"; // generator starzenia: wiek i płeć osób tła z DNA

const pl = (x: number, m = 1) => x.toFixed(m).replace(".", ",");
const klamra = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Poziom ligi zawodnika (1 = Ekstraklasa … 9 = klasa C); wolni — wg umiejętności. */
export function poziomZawodnika(s: Pick<StanGry, "kluby">, z: Zawodnik): number {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (k?.poziom) return k.poziom;
  return klamra(Math.round((68 - (z.umiej ?? 40)) / 5) + 1, 1, 9);
}

/** Budowa zawodnika (prawdziwe/zapisane cm i kg mają pierwszeństwo; reszta z DNA wg pozycji, ligi, wieku i kraju). */
export function budowaZawodnika(z: Zawodnik, poziom?: number): BudowaCiala {
  return budowaOsoby({ id: z.id, dna: z.dna, wzrost: z.wzrost, waga: z.waga }, z.poz === "BR" ? "bramkarz" : "zawodnik",
    { wiek: z.wiek, poziom, pozycja: z.pozS ?? z.poz, kraj: z.kraj, plec: plecZImienia(z.imie) === "K" ? "k" : "m" });
}
/** Wiek z daty „DD.MM.RRRR” w danym sezonie (rok). */
function wiekZDaty(d: string | undefined, sezon: number): number | undefined { const m = d?.match(/(\d{4})$/); return m ? sezon - Number(m[1]) : undefined; }

/** Trener klubu AI (prawdziwy: dane z budowa-realna/trenerzy.json; inaczej DNA). */
export function budowaTreneraKlubu(k: Klub): BudowaCiala {
  return budowaOsoby({ id: k.trenerId ?? `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim(), dna: k.trenerDna, wzrost: k.trenerWzrost, waga: k.trenerWaga }, "trener",
    { wiek: k.trenerWiek, kraj: k.trenerKraj, plec: plecZImienia(k.trenerImie ?? "") === "K" ? "k" : "m" });
}
/** Trener gracza. */
export function budowaTreneraGracza(s: StanGry): BudowaCiala {
  const imie = (s.trener ?? "").split(" ")[0] ?? "";
  return budowaOsoby({ id: s.trenerSeed ?? s.trener ?? "trener", dna: s.trenerDna, wzrost: s.trenerWzrost, waga: s.trenerWaga }, "trener",
    { wiek: wiekZDaty(s.trenerDataUr, s.sezon) ?? 42, kraj: s.trenerNarodowosc, plec: plecZImienia(imie) === "K" ? "k" : "m" });
}
/** Członek sztabu (fizjoterapeuta, trener przygotowania fizycznego — sprawniejsi; kierownik, skaut — przeciętni). */
export function budowaPracownika(p: Pracownik): BudowaCiala {
  const sportowy = p.rola === "kondycja" || p.rola === "fizjo" || p.rola === "bramkarzy" || p.rola === "asystent";
  return budowaOsoby({ id: p.id ?? `${p.imie} ${p.nazwisko}`, dna: p.dna, wzrost: p.wzrost, waga: p.waga }, sportowy ? "trener" : "sztab",
    { wiek: p.wiek, kraj: p.kraj, plec: plecZImienia(p.imie) === "K" ? "k" : "m" });
}
/** Sędzia (pula świata, kolegium ZPN, obsada meczu) — prawdziwy „Imię Nazwisko|sedzia” albo DNA. */
export function budowaSedziego(o: { imie: string; nazwisko: string; dna?: number; plec?: "M" | "K"; wiek?: number; rokUr?: number; wzrost?: number; waga?: number }, sezon?: number): BudowaCiala {
  const real = o.wzrost == null ? budowaRealna(o.imie, o.nazwisko, { sedzia: true }) : undefined;
  const wiek = o.wiek ?? (o.rokUr && sezon ? sezon - o.rokUr : undefined);
  return budowaOsoby({ id: `${o.imie} ${o.nazwisko}|sedzia`, dna: o.dna, wzrost: o.wzrost ?? real?.w, waga: o.waga ?? real?.k }, "sedzia",
    { wiek, plec: (o.plec ?? plecZImienia(o.imie)) === "K" ? "k" : "m" });
}

/** Sędzia po imieniu i nazwisku (pula świata → kolegium ZPN → prawdziwe dane/DNA z nazwy) — karty ocen, obsada. */
export function budowaSedziegoPoNazwie(s: StanGry, nazwa: string): BudowaCiala {
  const [imie, ...r] = nazwa.trim().split(/\s+/); const nazwisko = r.join(" ");
  for (const grupa of Object.values((s.sedziowie ?? {}) as Record<string, SedziaOsoba[]>))
    for (const o of Array.isArray(grupa) ? grupa : []) if (o && o.imie === imie && o.nazwisko === nazwisko) return budowaSedziego(o, s.sezon);
  const kad = (s as { kadraSedziow?: { osoby?: Record<string, { imie: string; nazwisko: string; dna: number; plec: "M" | "K"; rokUr: number; wzrost?: number; waga?: number }> } }).kadraSedziow;
  for (const o of Object.values(kad?.osoby ?? {})) if (o && o.imie === imie && o.nazwisko === nazwisko) return budowaSedziego(o, s.sezon);
  return budowaSedziego({ imie: imie ?? "", nazwisko }, s.sezon);
}

/** Osoba tła (kibic, steward/ochrona, policjant) bez trwałego id — płeć, wiek i budowa z DNA sceny. */
export function osobaTla(rola: "kibic" | "porzadkowy" | "policja", kontekst: string, nr: number): { dna: number; plec: "m" | "k"; wiek: number; budowa: BudowaCiala } {
  const rolaDna: RolaOsoby = rola === "kibic" ? "kibic" : rola === "porzadkowy" ? "steward" : "policjant";
  const dna = dnaTla(rolaDna, kontekst, nr);
  const plec: "m" | "k" = plecTla(dna, rolaDna as RolaTla) === "K" ? "k" : "m";
  // generator starzenia (wiekTla): kibice 11% dzieci (6–14), 9% młodzież, dorośli do 78; służby 21–57 — ten sam wiek co twarz
  // (twarzParametry) i tłum na trybunach (kibic3d), bo liczony z tego samego DNA
  const wiek = wiekTla(dna, rolaDna as RolaTla);
  const budowa = budowaOsoby({ id: `${kontekst}:${nr}`, dna }, rola, { wiek, plec });
  if (rola === "kibic" && wiek >= 18) { // dorośli na trybunach: najniższy 1% (mężczyzna poniżej 165 cm, kobieta poniżej 152) ściśnięty przy dolnej granicy — obok siedzących dzieci wyglądali jak dzieci
    const d = plec === "k" ? 152 : 165, w0 = budowa.wzrost; if (w0 < d + 3) { const w = Math.round(d + Math.max(0, Math.min(3, ((w0 - (d - 9)) / 12) * 3))); return { dna, plec, wiek, budowa: { ...budowa, wzrost: w, waga: Math.round((budowa.bmi * w * w) / 1e3) / 10 } }; } }
  return { dna, plec, wiek, budowa };
}

/** 2.2.0: numer osoby na miejscu w młynie. Młyn i sektor gości są młodsze niż reszta stadionu: ok. 85% ma 16–35 lat, siwi pojedynczo, dzieci brak, a dziewczyn i kobiet jest ok. 30% (MODEL —
 *  kluby nie publikują składu sektorów). Ten sam wynik przy każdej budowie sceny; podać go do dnaTla i osobaTla zamiast numeru miejsca. */
export function nrKibicaMlyna(kontekst: string, nr: number): number {
  for (let p = 0; p < 80; p++) { const q = nr + p * 1000003, d = dnaTla("kibic", kontekst, q), w = wiekKibicaZUlamka(ulamekTla(d), lataWidowni() - (lataWidowni() % 6)) /* ST2: skład młyna zmienia się co sześć sezonów, w tym czasie to te same, coraz starsze osoby */, l = ((d >>> 9) % 1000) / 1000; if (w < 16 || (w > 35 && l > (w > 60 ? 0.02 : w > 45 ? 0.07 : 0.22))) continue; if (plecTla(d, "kibic") === "M" && ((d >>> 17) % 100) / 100 < 0.26) continue; return q; }
  return nr;
}

/** LMC1: osoba przy boisku spoza rejestru ludzi świata — ta sama na każdym meczu na tym stadionie (engine/ludzieMeczu). */
export function postacMeczu(s: StanGry | undefined, klubId: string, g: GrupaMeczu, nr: number): { dna: number; osoba: string; budowa: BudowaCiala; wiek: number } {
  const o = osobaMeczu(s, klubId, g, nr), rb: RolaBudowy = g === "policjant" || g === "konny" ? "policja" : g === "ratownik" ? "porzadkowy" : "kibic";
  return { dna: o.dna, osoba: o.id, budowa: budowaOsoby({ id: o.id, dna: o.dna }, rb, { wiek: o.wiek, plec: o.plec === "K" ? "k" : "m" }), wiek: o.wiek };
}

/**
 * Łatka 1.6.7 — postać sceny z rejestru ludzi świata (stały kibic, gniazdowy, ultras, steward, kierownik ochrony, policjant,
 * fotoreporter): ta sama osoba (id, DNA) co sezon, wiek z rejestru (+1 co sezon) — twarz i ciało starzeją się przez wspólny
 * generator. Gdy stanowisko nie ma trwałej osoby (więcej postaci niż etatów), osoba tła z DNA sceny jak dotąd (osobaTla).
 */
export function postacSwiata(s: StanGry | undefined, klubId: string, f: FunkcjaSwiata, nr: number, tlo: { rola: "kibic" | "porzadkowy" | "policja"; kontekst: string; nr: number; osoba: string; rolaDna?: RolaOsoby }): { dna: number; osoba: string; budowa: BudowaCiala; wiek: number; trwala: boolean } {
  const o = s ? osobaSwiata(s, klubId, f, nr) : undefined;
  if (o) {
    const plec: "m" | "k" = o.plec === "K" ? "k" : "m";
    const rb: RolaBudowy = f === "policjant" || f === "rzecznikPolicji" ? "policja" : f === "steward" || f === "kierownikOchrony" ? "porzadkowy" : "kibic";
    return { dna: o.dna, osoba: o.id, budowa: budowaOsoby({ id: o.id, dna: o.dna }, rb, { wiek: o.wiek, plec }), wiek: o.wiek, trwala: true };
  }
  if (tlo.rolaDna && tlo.rolaDna !== "kibic" && tlo.rolaDna !== "steward" && tlo.rolaDna !== "policjant") {
    const dna = dnaTla(tlo.rolaDna, tlo.kontekst, tlo.nr); const t = osobaTla(tlo.rola, tlo.kontekst, tlo.nr);
    return { dna, osoba: tlo.osoba, budowa: t.budowa, wiek: t.wiek, trwala: false };
  }
  const t = osobaTla(tlo.rola, tlo.kontekst, tlo.nr);
  return { dna: t.dna, osoba: tlo.osoba, budowa: t.budowa, wiek: t.wiek, trwala: false };
}

/** Mnożniki postury do profilWygladu(dna, rola, plec, cialo) — 3D zgodne ze statystykami. */
export function posturaZawodnika(z: Zawodnik, poziom?: number) { const b = budowaZawodnika(z, poziom); return posturaZCiala(b, plecZImienia(z.imie) === "K" ? "k" : "m"); }

// ─────────────────────────────────────────────── wypełnianie stanu ───────────────────────────────────────────────

/** Prawdziwe dane zawodnika z plików budowa-realna (data urodzenia → klub). */
function realnyZawodnik(s: StanGry, z: Zawodnik) {
  if (!z.realny) return undefined;
  const klub = z.klubId ? s.kluby[z.klubId]?.nazwa : undefined;
  return budowaRealna(z.imie, z.nazwisko, { dataUr: z.dataUr, klub });
}

/**
 * Każda osoba w stanie gry dostaje wzrost i wagę: zawodnicy (wszystkie ligi, juniorzy, rezerwy, wolni), trenerzy klubów
 * (także AI — nowy trener = nowe liczby), trener gracza, sztaby, rynek sztabu, sędziowie puli świata i kolegium ZPN.
 * Prawdziwe dane (assets/budowa-realna) nadpisują wygenerowane, gdy pliki się powiększą (wersja = liczba wpisów).
 * Wołane: nowa gra, wczytanie zapisu (migracja), co dzień (nowe osoby). Zwraca liczbę uzupełnionych osób.
 */
export function zapewnijBudowe(s: StanGry, o: { przelicz?: boolean; lista?: (Zawodnik | undefined)[] } = {}): number {
  if (!wplywBudowy()) return 0; // laboratorium „przed”
  let n = 0;
  const wersja = liczbaBudowRealnych();
  const nowaWersja = (s.budowaWersja ?? -1) !== wersja;
  // Nowe osoby (nowa gra, juniorzy, regeny, wolni) mają umiejętności wyliczone jeszcze bez budowy (wartość rynkowa przy
  // tworzeniu) — po nadaniu wzrostu/wagi wyprowadzamy je ponownie (OVR i atrybuty grup bez zmian). Stare zapisy (pierwsza
  // migracja: brak budowaWersja) zachowują swoje wytrenowane umiejętności.
  const przelicz = o.przelicz ?? s.budowaWersja != null;
  for (const z of o.lista ?? Object.values(s.zawodnicy ?? {})) { // lista: gotowe Object.values(s.zawodnicy) z dalejDzien
    if (!z) continue;
    if (z.wzrost != null && z.waga != null && z.wagaMeczowa != null && !(nowaWersja && z.realny)) continue;
    const real = realnyZawodnik(s, z);
    if (real?.w && z.wzrost !== real.w && (z.wiek >= 21 || z.wzrost == null || z.wzrost < real.w)) z.wzrost = real.w; // junior, który już urósł w grze, nie „maleje” do danych ze startu
    if (real?.k && (z.wagaMeczowa == null || nowaWersja)) { const d = (z.waga ?? real.k) - (z.wagaMeczowa ?? real.k); z.wagaMeczowa = real.k; z.waga = Math.round((real.k + d) * 10) / 10; }
    if (z.wzrost != null && z.waga != null && z.wagaMeczowa != null) continue;
    const swiezy = z.wzrost == null || z.waga == null;
    const b = budowaZawodnika(z, poziomZawodnika(s, z));
    z.wzrost ??= b.wzrost; z.waga ??= b.waga; z.wagaMeczowa ??= z.waga; n++;
    if (swiezy && przelicz && z.at && (o.przelicz || !(z.meczeKariera ?? 0))) delete z.at; // umiejętności z budową (leniwie: umiejetnosci.detale)
  }
  for (const k of Object.values(s.kluby ?? {})) {
    if (!k) continue;
    if (k.trenerNazwisko) {
      const id = k.trenerId ?? `${k.trenerImie ?? ""} ${k.trenerNazwisko}`.trim();
      if (k.trenerCialoId !== id || (nowaWersja && k.trenerReal)) {
        const real = k.trenerReal ? budowaRealna(k.trenerImie ?? "", k.trenerNazwisko, { klub: k.nazwa }) : undefined;
        k.trenerWzrost = real?.w; k.trenerWaga = real?.k;
        const b = budowaTreneraKlubu(k);
        k.trenerWzrost = b.wzrost; k.trenerWaga = b.waga; k.trenerCialoId = id; n++;
      }
    }
    for (const p of Object.values(k.sztab ?? {})) if (p && (p.wzrost == null || p.waga == null)) { const b = budowaPracownika(p); p.wzrost ??= b.wzrost; p.waga ??= b.waga; n++; }
  }
  for (const p of s.sztabWolni ?? []) if (p && (p.wzrost == null || p.waga == null)) { const b = budowaPracownika(p); p.wzrost ??= b.wzrost; p.waga ??= b.waga; n++; }
  if (s.trenerWzrost == null || s.trenerWaga == null) { const b = budowaTreneraGracza(s); s.trenerWzrost ??= b.wzrost; s.trenerWaga ??= b.waga; n++; }
  // sędziowie puli świata (realni centralni + regionalni)
  for (const grupa of Object.values((s.sedziowie ?? {}) as Record<string, SedziaOsoba[]>))
    for (const o of Array.isArray(grupa) ? grupa : []) {
      if (!o || (o.wzrost != null && o.waga != null && !nowaWersja)) continue;
      const real = budowaRealna(o.imie, o.nazwisko, { sedzia: true });
      const b = budowaSedziego({ ...o, wzrost: real?.w ?? o.wzrost, waga: real?.k ?? o.waga });
      o.wzrost = b.wzrost; o.waga = b.waga; n++;
    }
  // kolegium ZPN (generatorSedziow)
  const kad = (s as { kadraSedziow?: { osoby?: Record<string, { imie: string; nazwisko: string; dna: number; plec: "M" | "K"; rokUr: number; wzrost?: number; waga?: number }> } }).kadraSedziow;
  for (const o of Object.values(kad?.osoby ?? {})) if (o && (o.wzrost == null || o.waga == null)) { const b = budowaSedziego(o, s.sezon); o.wzrost = b.wzrost; o.waga = b.waga; n++; }
  s.budowaWersja = wersja;
  return n;
}

// ─────────────────────────────────────────────── rozwój roczny ───────────────────────────────────────────────

/** Wzrost/waga „z generatora” w danym wieku (bez prawdziwych danych) — do przyrostów rocznych. */
function genW(z: Zawodnik, wiek: number, poziom: number, wzrost?: number): BudowaCiala {
  return budowaOsoby({ id: z.id, dna: z.dna, wzrost }, z.poz === "BR" ? "bramkarz" : "zawodnik", { wiek, poziom, pozycja: z.pozS ?? z.poz, kraj: z.kraj, plec: plecZImienia(z.imie) === "K" ? "k" : "m" });
}

/**
 * Po starzeniu (start sezonu): juniorzy rosną (krzywa wzrostu z DNA + „skok wzrostowy” z generatora talentów),
 * waga meczowa idzie za wiekiem (juniorzy nabierają masy, weterani lekko tyją). Zwraca liczbę zmienionych osób.
 */
export function rocznyRozwojCiala(s: StanGry): number {
  if (!wplywBudowy()) return 0;
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) {
    if (!z || z.wzrost == null) continue;
    const pz = poziomZawodnika(s, z);
    if (z.wiek <= 21) {
      let dh = genW(z, z.wiek, pz).wzrost - genW(z, z.wiek - 1, pz).wzrost;
      const skok = z.tal?.e?.find((e) => e[0] === s.sezon && e[1] === "skok");
      if (skok) dh = Math.max(dh, Number(skok[2]) || 0);
      if (dh > 0) { z.wzrost += dh; n++; }
    }
    if (z.wiek <= 24 || z.wiek >= 30) {
      const dk = genW(z, z.wiek, pz, z.wzrost).waga - genW(z, z.wiek - 1, pz, z.wzrost).waga;
      if (Math.abs(dk) >= 0.05) {
        z.wagaMeczowa = Math.round(((z.wagaMeczowa ?? z.waga ?? 75) + dk) * 10) / 10;
        z.waga = Math.round(((z.waga ?? z.wagaMeczowa) + dk) * 10) / 10; n++;
      }
    }
  }
  return n;
}

// ─────────────────────────────────────────────── waga w czasie ───────────────────────────────────────────────

/** Nadwaga względem wagi meczowej (kg; 0 = w normie). */
export function nadwaga(z: Zawodnik): number { return Math.max(0, (z.waga ?? 0) - (z.wagaMeczowa ?? z.waga ?? 0)); }

/** Skłonność do tycia (0,2–1,6): DNA + profesjonalizm (ukryta umiejętność „prof” — bez importu, z pola `at` niezależnie). */
function sklonnosc(z: Zawodnik): number {
  const r = losDna(haszDna(`tycie:${z.id}`));
  const pro = z.cechy?.includes("profesjonalista") ? -0.35 : 0;
  return klamra(0.25 + r() * 1.1 + (z.wiek >= 30 ? 0.2 : 0) + pro, 0.15, 1.6);
}

/**
 * Jeden dzień „wagi” klubu gracza: urlop (przybieranie), uraz (bez treningu = tyje), trening/przygotowania (zrzucanie),
 * „po weselu” w niższych ligach (rzadko, latem). Nadwaga lekko obniża formę i sufit kondycji. Zwraca wiadomości.
 */
export function dzienBudowy(s: StanGry, data: Date): string[] {
  const k = s.kluby[s.mojKlub]; if (!k || !wplywBudowy()) return [];
  const out: string[] = [];
  const o = s.okres;
  const urlop = !!o && o.dzien < o.dniUrlopu;
  const przyg = !!o && !urlop;
  const dzien = s.licznikDni ?? 0;
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z || z.waga == null || z.wagaMeczowa == null) continue;
    const nad0 = z.waga - z.wagaMeczowa;
    if (urlop) z.waga += (sklonnosc(z) * (o!.rodzaj === "zima" ? 2.2 : 2.6)) / Math.max(5, o!.dniUrlopu); // zima: święta, lato: dłużej, ale grill
    else if (z.kontuzja > 0) { if (nad0 < 4.5) z.waga += 0.035 * sklonnosc(z); }
    else if (nad0 > 0.05) z.waga -= Math.min(nad0, przyg ? 0.11 : 0.07);
    else if (nad0 < -0.6) z.waga += 0.05; // niedowaga po chorobie/okresie — wraca do normy
    z.waga = Math.round(z.waga * 100) / 100;
    const nad = z.waga - z.wagaMeczowa;
    if (!urlop && nad > 1.5) { z.forma = Math.max(-5, z.forma - 0.012 * (nad - 1.5)); z.kondycja = Math.min(z.kondycja, 100 - 2.5 * (nad - 1.5)); }
  }
  // „po weselu” — niższe ligi, sezon wesel (maj–wrzesień), weekendy; z umiarem (max raz na ~3 tygodnie)
  const mies = data.getMonth() + 1, dzT = data.getDay();
  if (k.poziom >= 6 && mies >= 5 && mies <= 9 && (dzT === 0 || dzT === 1) && dzien - (s.budowaWesele ?? -99) > 20) {
    const r = losDna(haszDna(`wesele:${s.mojKlub}:${dzien}`));
    if (r() < 0.12) {
      const kand = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.wiek >= 20 && z.wiek <= 36 && z.kontuzja === 0 && z.waga != null);
      const z = kand[Math.floor(r() * kand.length)];
      if (z) {
        const kg = Math.round((1.2 + r() * 1.3) * 10) / 10;
        z.waga = Math.round(((z.waga ?? 0) + kg) * 100) / 100; z.forma = Math.max(-5, z.forma - 0.3); s.budowaWesele = dzien;
        const kto = ["kuzyna", "brata", "kolegi z pracy", "siostry", "szwagra", "przyjaciela z liceum"][Math.floor(r() * 6)];
        out.push(r() < 0.5
          ? `💒 ${imieINazwisko(z)} wrócił z wesela ${kto} — dwa dni stołu, poprawiny i +${pl(kg)} kg. Trener po rozruchu: „Dziś biegasz z nami, jutro biegasz za nas”.`
          : `💒 Po weselu ${kto} ${imieINazwisko(z)} na treningu wyraźnie cięższy (+${pl(kg)} kg). Koledzy w szatni nie mieli litości, trener dorzucił mu dodatkowe kółka.`);
      }
    }
  }
  return out;
}

/** Stawka kary za kg ponad normę (regulamin wewnętrzny drużyny, wg szczebla). */
function karaZaKg(poziom: number): string {
  return poziom <= 1 ? "1000 zł" : poziom === 2 ? "500 zł" : poziom === 3 ? "300 zł" : poziom <= 5 ? "100 zł" : "20 zł do skarbonki drużyny";
}

/**
 * Ważenie i badania wydolnościowe po urlopie (pierwszy dzień przygotowań): wyniki wagi, test wydolnościowy (szacowane VO₂max
 * z wytrzymałości i masy), kary za nadwagę wg regulaminu wewnętrznego. Zwraca wpisy raportu dnia.
 */
export function wazeniePoUrlopie(s: StanGry, wytrz: (z: Zawodnik) => number): string[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.waga != null && z.wagaMeczowa != null);
  if (!kadra.length) return [];
  const wp: string[] = [];
  const roz = kadra.map((z) => ({ z, d: (z.waga ?? 0) - (z.wagaMeczowa ?? 0) })).sort((a, b) => b.d - a.d);
  const sr = roz.reduce((a, x) => a + x.d, 0) / roz.length;
  const ciezcy = roz.filter((x) => x.d >= 2);
  if (Math.abs(sr) >= 0.25 || ciezcy.length) wp.push(`⚖ Ważenie po urlopie: średnio ${sr >= 0 ? "+" : ""}${pl(sr)} kg względem wagi meczowej.${ciezcy.length ? ` Najwięcej przywieźli: ${ciezcy.slice(0, 4).map((x) => `${x.z.nazwisko} +${pl(x.d)} kg`).join(", ")}.` : " Nikt nie przesadził — szatnia w formie."}`);
  const wzorowi = roz.filter((x) => x.d <= 0.3);
  if (wp.length && wzorowi.length >= 3) wp.push(`   Wzorowo: ${wzorowi.slice(-3).map((x) => x.z.nazwisko).join(", ")} — waga meczowa trzymana także na wakacjach.`);
  if (ciezcy.length) {
    const kara = karaZaKg(k.poziom);
    wp.push(`   Regulamin wewnętrzny: ${kara.includes("skarbonki") ? kara : `${kara} kary`} za każdy kilogram ponad normę (próg 2 kg)${k.poziom >= 6 ? " — kapitan już liczy, na ile starczy na wspólną kolację" : ""}. Dieta i dodatkowe zajęcia u trenera przygotowania fizycznego.`);
  }
  // test wydolnościowy (szacunkowe VO₂max, ml/kg/min): wytrzymałość, nadwaga, BMI
  const vo2 = kadra.map((z) => {
    const b = budowaZawodnika(z, k.poziom);
    // Ekstraklasa ~56–60, II liga ~53, okręgówka ~49, klasa B ~46 (amatorzy po pracy); wytrzymałość, nadwaga, BMI, wiek
    const v = 59 - (k.poziom - 1) * 1.35 + (wytrz(z) - 50) * 0.12 - nadwaga(z) * 0.9 - Math.max(0, b.bmi - 24.5) * 1.1 - Math.max(0, z.wiek - 30) * 0.3;
    return { z, v: klamra(v, 36, 67) };
  }).sort((a, b) => b.v - a.v);
  const srV = vo2.reduce((a, x) => a + x.v, 0) / vo2.length;
  wp.push(`🫁 Badania wydolnościowe (bieżnia, VO₂max): średnio ${pl(srV)} ml/kg/min · najlepszy ${vo2[0].z.nazwisko} (${pl(vo2[0].v)}), najsłabszy ${vo2[vo2.length - 1].z.nazwisko} (${pl(vo2[vo2.length - 1].v)}).`);
  return wp;
}

/** Nadwaga na treningu: dodatkowe zmęczenie i komentarz trenera (generatorTreningu). Zwraca wpisy. */
export function treningNadwagi(s: StanGry, obecni: Zawodnik[], obciazenie: number): string[] {
  const wp: string[] = [];
  const ciezcy = obecni.filter((z) => nadwaga(z) >= 2);
  for (const z of ciezcy) z.kondycja = Math.max(40, z.kondycja - Math.min(2, (nadwaga(z) - 1.5) * 0.25 * Math.max(0.5, obciazenie / 6)));
  const dzien = s.licznikDni ?? 0;
  if (ciezcy.length && dzien - (s.budowaUwaga ?? -99) >= 10) { // komentarz w raporcie najwyżej co ~1,5 tygodnia (bez spamu)
    s.budowaUwaga = dzien;
    const z = ciezcy.sort((a, b) => nadwaga(b) - nadwaga(a))[0];
    wp.push(`⚖ ${z.imie ? z.imie[0] + ". " : ""}${z.nazwisko} wciąż ${pl(nadwaga(z))} kg ponad wagę meczową — po zajęciach dodatkowe bieganie i rozmowa z dietetykiem.`);
  }
  return wp;
}

/** Mnożnik ryzyka urazu z budowy (wysokie BMI, duża masa) — do wyboru, KTO doznaje urazu (średnio ~1). */
export function ryzykoUrazuBudowy(z: Zawodnik): number {
  if (!wplywBudowy() || z.wzrost == null || z.waga == null) return 1;
  const bmi = z.waga / ((z.wzrost / 100) ** 2);
  return czynnikiFizyczne({ wzrost: z.wzrost, waga: z.waga, bmi }, z.poz === "BR").ryzykoUrazu * (1 + nadwaga(z) * 0.03);
}

/** Waga wyboru strzelca głową (wysocy stoperzy i „wieże” częściej w polu karnym rywala) — średnio ~1, bez dryfu goli. */
export function wagaGlowkiBudowy(z: Zawodnik, rozny: boolean): number {
  if (!wplywBudowy() || !z.wzrost) return 1;
  const h = (z.wzrost - 181) / 6.5;
  return klamra(1 + h * (rozny ? 0.16 : 0.11), 0.6, 1.5);
}

export type { RolaBudowy };
