// „DNA wyglądu” — jedno źródło unikalności KAŻDEJ osoby w grze (zawodnik, junior, trener, sztab, sędzia, prezes,
// rywal z pucharów europejskich, kibic, steward, policjant…). Z DNA liczone są: twarz (kształt), mimika, karnacja,
// włosy/zarost, postura i mechanika ruchu — deterministycznie, więc ta sama osoba wygląda i rusza się tak samo
// na każdym ekranie, w każdej scenie 3D i po wczytaniu zapisu, a z wiekiem tylko się starzeje.
//
// Zasada unikalności: klucz DNA to UNIKALNY identyfikator osoby (id zawodnika / członka sztabu / sędziego itd.),
// nie imię i nazwisko — dwóch „Janów Kowalskich” musi wyglądać inaczej. Osoby bez trwałego id (kibic, steward,
// policjant) dostają klucz z kontekstu: klub + mecz/stadion + numer miejsca.
//
// Nowe województwa / nowe generatory osób NIE muszą nic robić: wystarczy, że osoba ma id (albo podany klucz) —
// wygląd powstaje automatycznie z tego modułu.
import { posturaZWygladu, ruchZWygladu, wygladOsoby, wyborSprzetu } from "./wygladOsoby"; // 2.0.0: wygląd z edytora (kreator zawodnika) — nadpisania na DNA

/** 32-bitowy hasz FNV-1a z mieszaniem (bez znaku — zawsze >= 0). */
export function haszDna(klucz: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < klucz.length; i++) { h ^= klucz.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

/** Deterministyczny generator liczb [0,1) z DNA (mulberry32). */
export function losDna(dna: number): () => number {
  let a = dna >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export type RolaOsoby = "zawodnik" | "bramkarz" | "junior" | "trener" | "sztab" | "sedzia" | "prezes" | "kibic" | "steward" | "policjant" | "dziennikarz" | "inna";

/** Klucz DNA osoby — zawsze z trwałego identyfikatora. */
export function kluczDna(rola: RolaOsoby, id: string): string { return `${rola === "bramkarz" || rola === "junior" ? "zawodnik" : rola}:${id}`; }

/** DNA osoby o trwałym id (zawodnik/junior: id zawodnika; trener: id trenera; sztab: id członka; sędzia: id lub „Imię Nazwisko|region”). */
export function dnaOsoby(rola: RolaOsoby, id: string, zapisane?: number): number { return zapisane != null ? zapisane >>> 0 : haszDna(kluczDna(rola, id)); }

/** DNA sędziego z puli świata (s.sedziowie) — trwały klucz imię+nazwisko+okręg (kolegium/klasa); centralni jak w generatorSedziow/obsada. */
export function dnaSedziego(o: { imie: string; nazwisko: string; region?: string; klasa?: string }): number {
  return dnaOsoby("sedzia", `${o.imie} ${o.nazwisko}|${o.region === "centralny" ? "centralny" : o.klasa ?? o.region ?? ""}`);
}

/** DNA postaci bez trwałego id (kibic, steward, policjant, osoba w tle) — z kontekstu sceny. */
export function dnaTla(rola: RolaOsoby, kontekst: string, nr: number): number { return haszDna(`${rola}:${kontekst}:${nr}`); }

/** Nowe, losowe DNA do zapisania przy tworzeniu osoby (gwarantuje unikalność także przy powtórzonych id po migracjach). */
export function noweDna(): number { return (Math.random() * 4294967296) >>> 0; }

export interface ProfilWygladu {
  /** 32 ciągłe parametry kształtu twarzy 0..1 (nos, szczęka, oczy, kości policzkowe, czoło, uszy, usta, proporcje). */
  twarz: number[];
  /** Mimika: intensywność, asymetria uśmiechu, neutralna mina (−1 ponura … +1 pogodna), uniesienie brwi, tempo mrugania (1/s). */
  mimika: { intensywnosc: number; asymetria: number; neutralna: number; brwi: number; mruganie: number };
  /** Postura: wzrost (mnożnik), budowa/tusza, długość nóg, szerokość barków, pochylenie tułowia (rad), garbienie, przechył głowy, rozstaw stóp. */
  postura: { wzrost: number; budowa: number; nogi: number; barki: number; pochylenie: number; garb: number; glowa: number; rozstaw: number };
  /** Ruch: długość i częstotliwość kroku, wymach rąk, kołysanie bioder/barków, podskok głowy, pochylenie w biegu, tempo animacji, nerwowość (mikroruchy), lewonożność. */
  ruch: { krok: number; kadencja: number; rece: number; biodra: number; barki: number; podskok: number; pochylenieBieg: number; tempo: number; nerwowosc: number; lewonozny: boolean };
  /** Smaczki: piegi, pieprzyki, blizna, złamany nos, okulary (dla ról nie-grających), kolczyk, opaska, styl zarostu/fryzury (indeksy). */
  detale: { piegi: number; pieprzyki: number; blizna: number; nosLamany: boolean; okulary: boolean; kolczyk: boolean; opaska: boolean; fryzura: number; zarost: number; lysienieGen: number };
  /** Płeć (opcjonalnie; brak = mężczyzna). Ustawiana z danych osoby albo plecZImienia(). */
  plec?: "M" | "K";
  /** Zwyczaje (sceny 3D): cieszynka, rytuał, reakcja na kartkę, sposób stania. */
  zwyczaje: { cieszynka: number; rytual: number; reakcja: number; stanie: number; getry: number; rekawy: number };
}

/** Pełny profil wyglądu i zachowania z DNA (stały dla osoby; wiek zmienia go tylko poprzez starzenie w rendererach). */
/** Płeć z imienia (polskie i częste zagraniczne): żeńskie zwykle kończą się na „-a” (wyjątki: Kuba, Barnaba, Luca, Nikola…). */
const MESKIE_NA_A = new Set(["kuba", "barnaba", "bonawentura", "kosma", "jarema", "zawisza", "luca", "luka", "andrea", "nikola", "joshua", "ilja", "ilia", "mustafa", "musa", "sasa", "nemanja", "isa", "juma", "mika", "jona", "kostya", "dima", "misha", "sasha", "vanja", "nikita",
  // imiona męskie na -a spoza Polski (Afryka Zach., świat arabski, Bałkany, Włochy, Japonia, Węgry) — były piłkarz-trener nie może „zmienić płci” po karierze
  "ibrahima", "moussa", "issa", "aboubacar", "hamza", "mirza", "ilija", "andrija", "elia", "nicola", "gianluca", "attila", "honza", "jirka", "akira",
  "emeka", "obinna", "ikenna", "uchenna", "chukwuka", "okocha", "kenta", "yuta", "shota", "sota", "kota", "ryota", "takuya", "tetsuya", "kazuya", "naoya", "tatsuya", "yuya", "kuya", "seydina", "ansumana", "lamina", "aliyu"]);
const ZENSKIE_INNE = new Set(["inez", "ines", "ingrid", "carmen", "miriam", "noemi", "beatrycze", "rut", "nicole", "michelle", "agnes", "doris", "karin", "kim", "elif", "lili", "abigail"]);
export function plecZImienia(imie: string): "M" | "K" {
  const n = (imie || "").trim().split(/\s+/)[0].toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  if (!n) return "M";
  if (ZENSKIE_INNE.has(n)) return "K";
  if (n.endsWith("a") && !MESKIE_NA_A.has(n)) return "K";
  return "M";
}

/**
 * `cialo` (opcjonalnie) — mnożniki postury z prawdziwej/generowanej budowy ciała (engine/budowa.ts: posturaZCiala(budowaOsoby(...))):
 * nadpisują postura.wzrost i postura.budowa, żeby 3D i statystyki (cm/kg) wynikały z tych samych liczb.
 */
export function profilWygladu(dna: number, rola: RolaOsoby = "zawodnik", plec?: "M" | "K", cialo?: { wzrost: number; budowa: number }): ProfilWygladu {
  const r = losDna(dna);
  const g = () => (r() + r() + r()) / 3; // rozkład zbliżony do normalnego (większość osób „przeciętna”, skrajności rzadkie)
  const w = (a: number, b: number) => a + (b - a) * g();
  const twarz = Array.from({ length: 32 }, () => g());
  const sportowiec = rola === "zawodnik" || rola === "bramkarz" || rola === "junior" || rola === "sedzia";
  const grajacy = rola === "zawodnik" || rola === "bramkarz" || rola === "junior";
  const p: ProfilWygladu = {
    twarz, plec,
    mimika: { intensywnosc: w(0.5, 1.3), asymetria: w(-0.35, 0.35), neutralna: w(-0.6, 0.6), brwi: w(-0.4, 0.4), mruganie: w(0.15, 0.45) },
    postura: {
      wzrost: rola === "bramkarz" ? w(1.0, 1.08) : w(0.93, 1.06),
      budowa: sportowiec ? w(0.9, 1.1) : w(0.88, 1.3),
      nogi: w(0.96, 1.04), barki: w(0.94, 1.08),
      pochylenie: w(-0.06, 0.1), garb: sportowiec ? w(0, 0.08) : w(0, 0.18), glowa: w(-0.08, 0.08), rozstaw: w(0.85, 1.2),
    },
    ruch: {
      krok: w(0.9, 1.1), kadencja: w(0.92, 1.08), rece: w(0.7, 1.3), biodra: w(0.6, 1.4), barki: w(0.6, 1.4), podskok: w(0.6, 1.4),
      pochylenieBieg: w(0.85, 1.2), tempo: w(0.9, 1.12), nerwowosc: w(0.2, 1), lewonozny: r() < 0.22,
    },
    detale: {
      piegi: r() < 0.18 ? r() : 0, pieprzyki: Math.floor(r() * 4), blizna: r() < 0.07 ? r() : 0, nosLamany: r() < (sportowiec ? 0.08 : 0.04),
      // ten sam strumień losowań dla każdej roli (piłkarz → trener/działacz to ta sama osoba: fryzura, zarost i geny łysienia bez zmian);
      // okulary z osobnego strumienia DNA (generator starzenia: spójna osoba przez całe życie)
      okulary: !grajacy && losDna(((dna >>> 0) ^ 0x0c0ffee1) >>> 0)() < (rola === "trener" || rola === "prezes" || rola === "dziennikarz" ? 0.35 : 0.15),
      kolczyk: r() < 0.08 && grajacy, opaska: r() < 0.06 && grajacy,
      fryzura: Math.floor(r() * 12), zarost: Math.floor(r() * 6), lysienieGen: r(),
    },
    zwyczaje: { cieszynka: Math.floor(r() * 8), rytual: Math.floor(r() * 6), reakcja: Math.floor(r() * 4), stanie: Math.floor(r() * 5), getry: r() < 0.25 ? 1 : 0, rekawy: r() < 0.2 ? 1 : 0 },
  };
  if (cialo) { p.postura.wzrost = cialo.wzrost; p.postura.budowa = cialo.budowa; }
  // 2.0.0: wygląd ustawiony w edytorze (engine/wygladOsoby) — po wszystkich losowaniach (strumień DNA bez zmian)
  const wy = wygladOsoby(dna);
  if (wy) {
    const v = wy.v, j = (k: string) => typeof v[k] === "number" && Number.isFinite(v[k]);
    Object.assign(p.postura, posturaZWygladu(wy)); Object.assign(p.ruch, ruchZWygladu(wy));
    if (j("piegi")) p.detale.piegi = v.piegi; if (j("pieprzyki")) p.detale.pieprzyki = Math.round(v.pieprzyki);
    if (j("blizna")) p.detale.blizna = [0, 0.1, 0.45, 0.8][Math.round(v.blizna)] ?? 0; if (j("nosLamany")) p.detale.nosLamany = v.nosLamany >= 0.5;
    if (j("bizuteria")) p.detale.kolczyk = v.bizuteria === 1 || v.bizuteria === 2; if (j("opaskaWlosy")) p.detale.opaska = v.opaskaWlosy >= 1;
    if (j("lysienie")) p.detale.lysienieGen = 1 - v.lysienie;
    if (j("cieszynka")) p.zwyczaje.cieszynka = Math.round(v.cieszynka); { const g = wyborSprzetu(dna).getry; if (g) p.zwyczaje.getry = g === "zrolowane" ? 1 : 0; } // P21: nad kolano / do kolana / opuszczone
    if (j("rekaw")) p.zwyczaje.rekawy = Math.round(v.rekaw) === 2 ? 1 : 0; // P21: tylko „długi” (termo pod krótkim to krótki rękaw)
    if (j("noga")) p.ruch.lewonozny = v.noga === 1;
  }
  return p;
}

// Szybkie sprawdzenie strażnika: DNA wszystkich pilnowanych osób do tablicy liczb, sortowanie i porównanie sąsiadów.
// Brak osoby bez DNA i brak duplikatu = pełny przebieg niczego by nie zmienił (wynik identyczny, bez budowy zbioru).
// Działa także, gdy generatory co dzień odtwarzają obiekty osób z tym samym DNA (ludzie klubu, kadra sędziów, składy orzekające).
let _bufDna = new Float64Array(8192);
// Sesja 7: przy tym samym przejściu strażnik DNA zbiera skrót „imię+nazwisko (32 bity) · prawdziwa (1 bit) · DNA (20 młodszych bitów)” — po sortowaniu
// sąsiednie wpisy z tym samym skrótem imienia i innym DNA = możliwy imiennik. Brak takich par → strażnik imion (strazImion)
// nie musi chodzić po stanie drugi raz (szybka ścieżka dnia). Fałszywy alarm (kolizja skrótu) = tylko pełne sprawdzenie.
let _bufIm = new Float64Array(8192);
let _bezImiennikow: object | null = null;
const skrotImienia = (i: string, n: string) => { let h = 2166136261; const t = i.trim() + "\u0001" + n.trim(); for (let k = 0; k < t.length; k++) h = Math.imul(h ^ t.charCodeAt(k), 16777619); return h >>> 0; };
/** Czy ostatni strażnik DNA na tym stanie stwierdził na pewno brak imienników (wołać zaraz po zapewnijDna). */
export function pewnyBrakImiennikow(s: object): boolean { const b = _bezImiennikow === s; _bezImiennikow = null; return b; }

/** Osoby pilnowane przez strażnika: faza A — zawodnicy, sztaby, juniorzy; faza B (po sędziach puli) — kadra sędziów, organy,
 *  ludzie klubu. Kolejność jak w pełnym przebiegu (od niej zależy, kto przy duplikacie dostaje nowe DNA). */
function odwiedzOsoby(s: object, lista: ({ dna?: number } | undefined)[] | undefined, f: (o: { dna?: number }) => boolean, faza: "A" | "B" | "AB"): boolean {
  const st = s as { zawodnicy?: Record<string, { dna?: number }>; kluby?: Record<string, { sztab?: Record<string, { dna?: number } | undefined> }>; juniorzy?: unknown; kadraSedziow?: unknown; dyscyplina?: { osoby?: unknown }; zycieKlubu?: { osoby?: unknown }; lista2Reszta?: { akademia?: { trenerzy?: unknown } }; akademiaKlubu?: { osoby?: unknown; agenci?: unknown }; poprawki?: { siecSkautow?: unknown; rynekSkautow?: unknown }; personel?: { osoby?: unknown; rynek?: unknown; kadraAkademii?: unknown } };
  // juniorzy akademii (różne struktury w zapisie) — każdy obiekt z imieniem i nazwiskiem dostaje DNA
  const odwiedz = (x: unknown, gl: number): boolean => {
    if (!x || typeof x !== "object" || gl > 4) return true;
    if (Array.isArray(x)) { for (const e of x) if (!odwiedz(e, gl + 1)) return false; return true; }
    const o = x as Record<string, unknown>;
    if (typeof o.imie === "string" && typeof o.nazwisko === "string" && !f(o as { dna?: number })) return false;
    for (const v of Object.values(o)) if (v && typeof v === "object" && !odwiedz(v, gl + 1)) return false;
    return true;
  };
  if (faza !== "B") {
    for (const z of lista ?? Object.values(st.zawodnicy ?? {})) if (z && !f(z)) return false;
    for (const k of Object.values(st.kluby ?? {})) for (const p of Object.values(k?.sztab ?? {})) if (p && !f(p)) return false;
    if (!odwiedz(st.juniorzy, 0)) return false;
  }
  return faza === "A" || (odwiedz(st.kadraSedziow, 0) // sędziowie kolegium ZPN (engine/generatorSedziow) — DNA z ziarna, tu tylko pilnowanie unikalności
    && odwiedz(st.dyscyplina?.osoby, 0) // składy orzekające (generatorDyscypliny) — DNA z trwałego id
    && odwiedz(st.zycieKlubu?.osoby, 0) // ludzie klubu gracza (generatorZyciaKlubu) — DNA z trwałego id
    && odwiedz(st.lista2Reszta?.akademia?.trenerzy, 0) // trenerzy akademii (lista2Reszta, licencje #161) — DNA z nowaTozsamosc
    && odwiedz(st.akademiaKlubu?.osoby, 0) && odwiedz(st.akademiaKlubu?.agenci, 0) // akademia klubu (engine/akademia): legendarny trener juniorów, agenci juniorów — DNA z nowaTozsamosc
    && odwiedz(st.personel?.osoby, 0) && odwiedz(st.personel?.rynek, 0) && odwiedz(st.personel?.kadraAkademii, 0) // sztab i personel klubu gracza (generatorSztabu) — DNA z trwałego klucza
    && odwiedz(st.poprawki?.siecSkautow, 0) && odwiedz(st.poprawki?.rynekSkautow, 0) // sieć skautów klubu gracza i rynek skautów (poprawkiGracza) — DNA z trwałego id
    && odwiedz((st as { sponsoring?: { osoby?: unknown } }).sponsoring?.osoby, 0) // prezesi i właściciele firm sponsorskich (generatorSponsorow) — DNA z trwałego id
    && odwiedz((st as { ludzieSwiata?: { osoby?: unknown } }).ludzieSwiata?.osoby, 0) // łatka 1.6.7: ludzie świata (kibice, ultrasi, stewardzi, policja, dziennikarze, prezesi) — DNA z trwałego klucza
    && odwiedz((st as { murawa?: { greenkeeper?: unknown; ludzie?: unknown } }).murawa?.greenkeeper, 0) && odwiedz((st as { murawa?: { ludzie?: unknown } }).murawa?.ludzie, 0)); // greenkeeper i pomocnicy (engine/murawa) — DNA z trwałego id // sieć skautów klubu gracza i rynek skautów (poprawkiGracza) — DNA z trwałego id
}

/**
 * Strażnik unikalności: nadaje DNA każdej osobie w stanie gry, która go jeszcze nie ma (stare zapisy, nowe województwa,
 * nowe generatory, juniorzy z akademii, wolni zawodnicy, sztaby, trener gracza). Woła się go przy wczytaniu gry
 * i przy przejściu dnia — dzięki temu KAŻDA nowa osoba automatycznie dostaje własny wygląd i ruch.
 * Koszt: zwykły dzień = jedno przejście zbierające DNA do tablicy + sortowanie liczb; pełny przebieg (zbiór, nowe DNA) tylko,
 * gdy jest osoba bez DNA albo duplikat. `lista` = gotowe Object.values(s.zawodnicy) (dzień liczy je raz dla strażników).
 */
/** DNA wszystkich osób świata gry (zawodnicy, juniorzy, sztaby, sędziowie, …) — dla generatorów, które nadają DNA z ziarna i muszą
 *  ominąć zajęte (inaczej zapewnijDna musiałoby je potem podmieniać). */
export function zajeteDna(s: object): Set<number> {
  const z = new Set<number>();
  odwiedzOsoby(s, undefined, (o) => { if (typeof o.dna === "number") z.add(o.dna); return true; }, "AB");
  return z;
}

/** Sesja 7: każda osoba w stanie gry (te same struktury co strażnik DNA), z nazwą grupy — dla strażnika imion i testów. */
export function kazdaOsoba(s: object, f: (o: { dna?: number; imie?: string; nazwisko?: string }) => void) { odwiedzOsoby(s, undefined, (o) => { f(o); return true; }, "AB"); }
/** Sesja 7: klucz imienia i nazwiska (jak w tozsamoscDna) — ta sama para znaczy dla strażnika DNA „ta sama osoba”. */
export function kluczImienia(o: object): string | null {
  const x = o as { imie?: unknown; nazwisko?: unknown };
  return typeof x.imie === "string" && typeof x.nazwisko === "string" ? `${x.imie.trim()}\u0001${x.nazwisko.trim()}` : null;
}

/** Tożsamość osoby dla strażnika DNA: imię + nazwisko (ta sama osoba w kilku strukturach stanu), inaczej sam obiekt. */
function tozsamoscDna(o: { dna?: number }): unknown {
  const x = o as { imie?: unknown; nazwisko?: unknown };
  return typeof x.imie === "string" && typeof x.nazwisko === "string" ? `${x.imie.trim()}\u0001${x.nazwisko.trim()}` : o;
}

export function zapewnijDna(s: { zawodnicy?: Record<string, { dna?: number }>; kluby?: Record<string, { sztab?: Record<string, { dna?: number } | undefined> }>; trenerDna?: number; juniorzy?: unknown }, lista?: ({ dna?: number } | undefined)[]): number {
  let n = 0;
  let ile = 0;
  // Ta sama osoba bywa w kilku strukturach naraz (Klub.sztab ↔ s.personel ↔ życie klubu ↔ murawa, legenda klubu jako trener
  // bramkarzy) — z tym samym DNA. To NIE jest duplikat: duplikat = to samo DNA u osób o różnej tożsamości (imię+nazwisko).
  // Bez tego strażnik co dzień losował im nowe DNA (twarze zmieniały się z dnia na dzień, rozjeżdżał się determinizm).
  _bezImiennikow = null; let ileIm = 0;
  const bezZmian = odwiedzOsoby(s, lista, (o) => {
    const d = o.dna;
    if (typeof d !== "number" || d !== d) return false; // brak DNA (albo nietypowa wartość ze starego zapisu) — pełny przebieg
    if (ile === _bufDna.length) { const b = new Float64Array(ile * 2); b.set(_bufDna); _bufDna = b; }
    _bufDna[ile++] = d;
    const x = o as { imie?: unknown; nazwisko?: unknown; realny?: unknown; real?: unknown };
    if (typeof x.imie === "string" && typeof x.nazwisko === "string") {
      if (ileIm === _bufIm.length) { const b = new Float64Array(ileIm * 2); b.set(_bufIm); _bufIm = b; }
      _bufIm[ileIm++] = skrotImienia(x.imie, x.nazwisko) * 2097152 + (x.realny || x.real ? 1048576 : 0) + ((d >>> 0) & 0xfffff);
    }
    return true;
  }, "AB") && (() => {
    const t = _bufDna.subarray(0, ile).sort(); let pow: Set<number> | null = null;
    for (let i = 1; i < ile; i++) if (t[i] === t[i - 1]) (pow ??= new Set()).add(t[i]);
    if (!pow) return true;
    // powtórzone DNA — sprawdzamy tylko je: wolno, jeśli to ta sama osoba w kilku strukturach
    const m = new Map<number, unknown>();
    return odwiedzOsoby(s, lista, (o) => { const d = o.dna as number; if (!pow!.has(d)) return true; const k = tozsamoscDna(o); if (m.has(d) && m.get(d) !== k) return false; m.set(d, k); return true; }, "AB");
  })();
  const sedziowiePuli = () => { // sędziowie puli świata: DNA z trwałego klucza (imię+nazwisko+okręg) — stare zapisy bez pola dna
    for (const grupa of Object.values((s as { sedziowie?: Record<string, { imie: string; nazwisko: string; region?: string; klasa?: string; dna?: number }[]> }).sedziowie ?? {}))
      for (const o of Array.isArray(grupa) ? grupa : []) if (o && o.dna == null) { o.dna = dnaSedziego(o); n++; }
  };
  if (bezZmian) { // imiennicy: ta sama para imię+nazwisko (skrót) przy różnym DNA; trener gracza (s.trener) też zajmuje imię
    const tr = (s as { trener?: unknown }).trener;
    if (typeof tr === "string" && /\S\s+\S/.test(tr.trim()) && typeof s.trenerDna === "number") {
      const m = tr.trim().match(/^(.*\S)\s+(\S+)$/)!;
      if (ileIm === _bufIm.length) { const b = new Float64Array(ileIm * 2); b.set(_bufIm); _bufIm = b; }
      _bufIm[ileIm++] = skrotImienia(m[1], m[2]) * 2097152 + ((s.trenerDna >>> 0) & 0xfffff);
    }
    // w grupie jednego skrótu: ≥2 różne DNA, z czego co najmniej jedno nie jest prawdziwą osobą → możliwy imiennik
    // (dwie prawdziwe osoby o tym samym imieniu i nazwisku to fakt z danych; tę samą osobę w kilku strukturach łączy DNA)
    const t = _bufIm.subarray(0, ileIm).sort(); let brak = true;
    for (let i = 0; i < ileIm && brak;) {
      const h = Math.floor(t[i] / 2097152); let j = i + 1;
      while (j < ileIm && Math.floor(t[j] / 2097152) === h) j++;
      if (j - i > 1) { // rzadkie: ta sama osoba w kilku strukturach albo imiennik — różne DNA wśród wpisów grupy
        const dna = new Map<number, boolean>(); // DNA → prawdziwa osoba (jeśli którakolwiek kopia ma znacznik)
        for (let k = i; k < j; k++) { const r = t[k] % 2097152, d = r % 1048576; dna.set(d, (dna.get(d) ?? false) || r >= 1048576); }
        if (dna.size > 1 && [...dna.values()].some((r) => !r)) brak = false;
      }
      i = j;
    }
    if (brak) _bezImiennikow = s;
  }
  if (bezZmian) sedziowiePuli(); // osoby A/B mają DNA, więc sędziowie puli (tylko bez DNA) ich nie dotyczą
  else {
    const uzyte = new Map<number, unknown>(); // DNA → tożsamość (ta sama osoba w kilku strukturach zachowuje DNA)
    let zmiana = 0;
    // 2.1.27: DNA nowego zawodnika jest losowe (swiat.nowyZawodnik) i bywa równe DNA kogoś, kto już pracuje (sztab, sędzia, ludzie klubu).
    // Ustępuje wtedy zawodnik — wcześniej nowe DNA (inną twarz) dostawał wieloletni pracownik, bo zawodnicy są odwiedzani pierwsi.
    // Zawodnik prawdziwy i zawodnik gracza (kariera zawodnika) zachowują DNA jak dotąd.
    const wszyscyZ = lista ?? Object.values(s.zawodnicy ?? {}), zawodnicy = new Set<object>(); for (const z of wszyscyZ) if (z) zawodnicy.add(z);
    const pozostali = new Map<number, unknown>(); // DNA osób spoza listy zawodników → tożsamość
    odwiedzOsoby(s, lista, (o) => { if (typeof o.dna === "number" && !zawodnicy.has(o) && !pozostali.has(o.dna)) pozostali.set(o.dna, tozsamoscDna(o)); return true; }, "AB");
    const zGracza = (s as { karieraZawodnika?: { zawodnikId?: string } }).karieraZawodnika?.zawodnikId;
    const ustepuje = (o: { dna?: number }, k: unknown) => {
      if (!zawodnicy.has(o) || !pozostali.has(o.dna!) || pozostali.get(o.dna!) === k) return false;
      const z = o as { id?: string; realny?: unknown; real?: unknown }; return !z.realny && !z.real && !(zGracza && z.id === zGracza);
    };
    const nadaj = (o: { dna?: number }) => {
      const k = tozsamoscDna(o);
      if (o.dna == null || (uzyte.has(o.dna) && uzyte.get(o.dna) !== k) || ustepuje(o, k)) { let d = noweDna(); while (uzyte.has(d) || pozostali.has(d)) d = noweDna(); o.dna = d; zmiana++; }
      uzyte.set(o.dna, k);
      return true;
    };
    odwiedzOsoby(s, lista, nadaj, "A");
    sedziowiePuli();
    odwiedzOsoby(s, lista, nadaj, "B");
    n += zmiana;
  }
  if (s.trenerDna == null) { s.trenerDna = noweDna(); n++; }
  // trenerzy klubów (AI): trwałe id osoby + DNA z niego — nowy trener w klubie = nowa twarz, chód i charakter
  for (const k of Object.values(s.kluby ?? {}) as { trenerImie?: string; trenerNazwisko?: string; trenerKraj?: string; trenerId?: string; trenerDna?: number }[]) {
    if (!k?.trenerNazwisko) continue;
    const id = `${(k.trenerImie ?? "").trim()} ${k.trenerNazwisko.trim()}`.trim() + (k.trenerKraj && k.trenerKraj !== "Polska" ? `|${k.trenerKraj}` : "");
    if (k.trenerId !== id || k.trenerDna == null) { k.trenerId = id; k.trenerDna = haszDna(kluczDna("trener", id)); n++; }
  }
  n += rozdzielPozostaleDna(s);
  return n;
}

/** Łatka 1.6.6 — osoby spoza głównego strażnika (trener gracza, trenerzy klubów AI, sędziowie puli świata): ich DNA (= twarz)
 *  też musi być unikalne względem WSZYSTKICH osób świata. Przy kolizji DNA osoby o innej tożsamości dostaje DETERMINISTYCZNE
 *  przesunięcie (hasz jej trwałego klucza + „#u1”, „#u2”…), zapisane w stanie — raz nadane już się nie zmienia (bez dryfu twarzy
 *  z dnia na dzień). Szybka ścieżka: zwykły dzień = jedno przejście zbierające DNA, bez zmian. */
function rozdzielPozostaleDna(s: object): number {
  const st = s as { trenerDna?: number; trener?: string; kluby?: Record<string, { trenerId?: string; trenerDna?: number }>; sedziowie?: Record<string, unknown> };
  const wlasciciel = new Map<number, unknown>(); // DNA → tożsamość
  odwiedzOsoby(s, undefined, (o) => { if (typeof o.dna === "number" && !wlasciciel.has(o.dna)) wlasciciel.set(o.dna, tozsamoscDna(o)); return true; }, "AB");
  let n = 0;
  const przydziel = (dna: number | undefined, tozs: string, klucz: string): number | undefined => {
    if (dna == null) return dna;
    let d = dna, i = 0;
    while (wlasciciel.has(d) && wlasciciel.get(d) !== tozs) d = haszDna(`${klucz}#u${++i}`);
    wlasciciel.set(d, tozs); if (d !== dna) n++;
    return d;
  };
  // tożsamość jak w tozsamoscDna (imię\u0001nazwisko) — te same osoby jako kopie w życiu klubu (generatorZyciaKlubu/ludzie) nie są kolizją
  const [ti, ...tn] = ((st as { trener?: string }).trener || "Trener").split(" ");
  st.trenerDna = przydziel(st.trenerDna, `${ti.trim()}\u0001${(tn.join(" ") || ti).trim()}`, "trener:trener-moj");
  for (const id of Object.keys(st.kluby ?? {}).sort()) {
    const k = st.kluby![id] as { trenerId?: string; trenerDna?: number; trenerImie?: string; trenerNazwisko?: string };
    if (k?.trenerDna != null && k.trenerId && k.trenerNazwisko) k.trenerDna = przydziel(k.trenerDna, `${(k.trenerImie ?? "").trim()}\u0001${k.trenerNazwisko.trim()}`, kluczDna("trener", k.trenerId));
  }
  for (const grupa of Object.values(st.sedziowie ?? {})) for (const o of Array.isArray(grupa) ? grupa as { imie?: string; nazwisko?: string; region?: string; klasa?: string; dna?: number }[] : [])
    if (o && typeof o.dna === "number" && o.imie && o.nazwisko) o.dna = przydziel(o.dna, `${o.imie.trim()}\u0001${o.nazwisko.trim()}`, `sedzia:${o.imie} ${o.nazwisko}|${o.region ?? ""}|${o.klasa ?? ""}`);
  return n;
}

/** Spis osób świata gry z DNA (tożsamość, DNA, DNA pierwotne z trwałego klucza — tylko trenerzy i sędziowie puli) — testy unikalności
 *  twarzy (scripts/latka166/test_unikalnosc.ts): kolizje przed i po strażniku. */
export function spisOsobDna(s: object): { tozsamosc: string; dna: number; pierwotne: number; rola: RolaOsoby }[] {
  const out: { tozsamosc: string; dna: number; pierwotne: number; rola: RolaOsoby }[] = [];
  const st = s as { trenerDna?: number; trener?: string; kluby?: Record<string, { trenerId?: string; trenerDna?: number; trenerImie?: string; trenerNazwisko?: string }>; sedziowie?: Record<string, unknown> };
  odwiedzOsoby(s, undefined, (o) => { if (typeof o.dna === "number") { const t = tozsamoscDna(o); out.push({ tozsamosc: typeof t === "string" ? t : `obj#${out.length}`, dna: o.dna, pierwotne: o.dna, rola: "inna" }); } return true; }, "AB");
  if (st.trenerDna != null) { const [ti, ...tn] = (st.trener || "Trener").split(" "); out.push({ tozsamosc: `${ti.trim()}\u0001${(tn.join(" ") || ti).trim()}`, dna: st.trenerDna, pierwotne: st.trenerDna, rola: "trener" }); }
  for (const k of Object.values(st.kluby ?? {})) if (k?.trenerDna != null && k.trenerId && k.trenerNazwisko) out.push({ tozsamosc: `${(k.trenerImie ?? "").trim()}\u0001${k.trenerNazwisko.trim()}`, dna: k.trenerDna, pierwotne: haszDna(kluczDna("trener", k.trenerId)), rola: "trener" });
  for (const grupa of Object.values(st.sedziowie ?? {})) for (const o of Array.isArray(grupa) ? grupa as { imie?: string; nazwisko?: string; region?: string; klasa?: string; dna?: number }[] : [])
    if (o && typeof o.dna === "number" && o.imie && o.nazwisko) out.push({ tozsamosc: `${o.imie.trim()}\u0001${o.nazwisko.trim()}`, dna: o.dna, pierwotne: dnaSedziego(o as { imie: string; nazwisko: string }), rola: "sedzia" });
  return out;
}
