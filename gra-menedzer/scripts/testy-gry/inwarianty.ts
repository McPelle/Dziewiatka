// Inwarianty stanu gry — sprawdzane przez przebieg testowy (uruchom.ts → kariera.ts).
// DOPISYWANIE: dodaj obiekt do tablicy INWARIANTY (id, opis, waga, kiedy, sprawdz). `sprawdz` zwraca listę opisów naruszeń
// (pusta = OK). Kontekst daje stan (`s`), migawkę sprzed przejścia sezonu (`przed`) i prywatną pamięć inwariantu (`pamiec`).
//   kiedy: "dzien"   — po każdym dniu (tanie kontrole!),
//          "tydzien" — co 7 dni i na koniec sezonu (kontrole całego stanu),
//          "koniec"  — gdy sezon się skończył (przed nowySezon),
//          "przejscie" — po nowySezon (z migawką `przed`),
//          "wczytanie" — po zapisie i wczytaniu przez src/ui/zapis.ts (z migawką `przed` = stan przed zapisem).
import { PAUZA, tabelaLigi } from "../../src/engine/swiat";
import { strefyTabeli } from "../../src/engine/sezon";
import { regulaGranicy, typLigi } from "../../src/engine/regulyZpn";
import { dataBiezaca } from "../../src/engine/dzien";
import { AWANSE_SPOZA_STREFY } from "../../src/engine/generatorAwansowSpadkow/awanseSpozaStrefy";
import type { StanGry } from "../../src/engine/types";

export type Waga = "blad" | "ostrzezenie";
export type Moment = "dzien" | "tydzien" | "koniec" | "przejscie" | "wczytanie";

/** Migawka stanu (przed nowySezon albo przed zapisem) — tylko to, czego potrzebują inwarianty. */
export interface Migawka {
  sezon: number; kolejka: number; dzien: number; mojKlub: string; zwolniony: boolean;
  ligi: { nazwa: string; kluby: string[]; tabela: string[]; kompletna: boolean; strefy: ReturnType<typeof strefyTabeli> }[];
  poziomKlubu: Record<string, number>;
  kluby: Set<string>; zawodnikow: number; historia: number;
  kasa: Record<string, number>;
  klubZawodnika: Record<string, string | null>;
  rozmiaryStart: number[];
}
export interface Kontekst {
  s: StanGry;
  przed?: Migawka;
  start: { rozmiary: number[] }; // liczebności lig na starcie kariery
  pamiec: Record<string, unknown>; // pamięć danego inwariantu między wywołaniami
  tryb: string;
}
export interface Inwariant { id: string; opis: string; waga: Waga; kiedy: Moment[]; sprawdz: (k: Kontekst) => string[] }

const nazwaK = (s: StanGry, id: string) => `${s.kluby[id]?.nazwa ?? "?"} [${id}]`;
const klasaZmienna = (n: string) => /klasa (a|b|c)\b/i.test(n) && !/okręgow/i.test(n);
const centralna = (i: number) => i < 4;
/** Klub legalnie poza ligami gry (poza piramidą, wycofany, po fuzji, drużyna pucharowa spoza lig). */
const legalniePoza = (s: StanGry, id: string) => { const k = s.kluby[id]; return !!(k && (k.pozaPiramida || k.wycofany || k.polaczonyZ || k.pozaLiga)); };

export function migawka(s: StanGry): Migawka {
  return {
    sezon: s.sezon, kolejka: s.kolejka, dzien: s.dzien ?? 0, mojKlub: s.mojKlub, zwolniony: !!s.zwolniony,
    ligi: s.ligi.map((l, i) => { const tabela = tabelaLigi(s, l).map((w) => w.klubId); return { nazwa: l.nazwa, kluby: [...l.kluby], tabela, kompletna: l.terminarz.every((_, r) => !!l.wyniki[r]), strefy: strefyTabeli(s, i + 1, tabela.length) }; }),
    poziomKlubu: Object.fromEntries(Object.values(s.kluby).map((k) => [k.id, k.poziom])),
    kluby: new Set(Object.keys(s.kluby)), zawodnikow: Object.keys(s.zawodnicy).length, historia: s.historia?.length ?? 0,
    kasa: Object.fromEntries(Object.values(s.kluby).map((k) => [k.id, k.kasa])),
    klubZawodnika: Object.fromEntries(Object.values(s.zawodnicy).map((z) => [z.id, z.klubId ?? null])),
    rozmiaryStart: [...(s.rozmiaryStart ?? [])],
  };
}

/** Rekurencyjny przegląd stanu: NaN/Infinity, undefined w tablicach, null w listach id. */
export function zlePola(o: unknown, limit = 25): string[] {
  const out: string[] = [];
  const widziane = new Set<unknown>();
  const idz = (v: unknown, sciezka: string) => {
    if (out.length >= limit) return;
    if (typeof v === "number") { if (!Number.isFinite(v)) out.push(`${sciezka} = ${v}`); return; }
    if (!v || typeof v !== "object") return;
    if (widziane.has(v)) return; widziane.add(v);
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { if (v[i] === undefined) { out.push(`${sciezka}[${i}] = undefined (w tablicy)`); continue; } idz(v[i], `${sciezka}[${i}]`); } return; }
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) idz(x, sciezka ? `${sciezka}.${k}` : k);
  };
  idz(o, "");
  return out;
}

const ZLY_TEKST = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull zł|Infinity/;

export const INWARIANTY: Inwariant[] = [
  {
    id: "nan-undefined", opis: "Brak NaN/Infinity i undefined w tablicach stanu", waga: "blad", kiedy: ["tydzien", "przejscie", "wczytanie"],
    sprawdz: ({ s }) => zlePola(s),
  },
  {
    id: "teksty-z-dziura", opis: "Wiadomości i raporty dnia bez „undefined”/„NaN”/„[object Object]”", waga: "ostrzezenie", kiedy: ["dzien"],
    sprawdz: ({ s, pamiec }) => {
      const out: string[] = [];
      const ostatnia = pamiec.ostatnia as unknown;
      for (const w of s.wiadomosci) { if (w === ostatnia) break; if (ZLY_TEKST.test(w.tekst)) out.push(`wiadomość: ${w.tekst.slice(0, 160)}`); }
      pamiec.ostatnia = s.wiadomosci[0];
      const r = s.raportyDni?.[0]; if (r && r !== pamiec.raport) { pamiec.raport = r; for (const t of [r.tytul, ...r.wpisy]) if (ZLY_TEKST.test(t)) out.push(`raport dnia: ${t.slice(0, 160)}`); }
      const k = s.konferencja; if (k && k !== pamiec.konf) { pamiec.konf = k; for (const t of [k.pytanie, ...k.opcje.map((o) => o.tekst)]) if (ZLY_TEKST.test(t)) out.push(`konferencja: ${t.slice(0, 160)}`); }
      return out;
    },
  },
  {
    id: "zawodnik-w-dwoch-klubach", opis: "Każdy zawodnik w co najwyżej jednej kadrze, zgodny klubId, istnieje w s.zawodnicy", waga: "blad", kiedy: ["tydzien", "przejscie", "wczytanie"],
    sprawdz: ({ s }) => {
      const out: string[] = []; const gdzie = new Map<string, string>();
      for (const k of Object.values(s.kluby)) for (const id of k.zawodnicy) {
        const z = s.zawodnicy[id];
        if (!z) { out.push(`${nazwaK(s, k.id)} ma w kadrze nieistniejącego zawodnika ${id}`); continue; }
        if (gdzie.has(id)) out.push(`${z.imie} ${z.nazwisko} [${id}] w dwóch kadrach: ${nazwaK(s, gdzie.get(id)!)} i ${nazwaK(s, k.id)}`);
        gdzie.set(id, k.id);
        if (z.klubId !== k.id) out.push(`${z.imie} ${z.nazwisko} [${id}] w kadrze ${nazwaK(s, k.id)}, ale klubId = ${z.klubId}`);
      }
      for (const id of s.wolni) { const z = s.zawodnicy[id]; if (z && z.klubId && gdzie.get(id)) out.push(`${z.imie} ${z.nazwisko} [${id}] na liście wolnych, a gra w ${nazwaK(s, z.klubId)}`); }
      for (const z of Object.values(s.zawodnicy)) if (z.klubId && s.kluby[z.klubId] && !gdzie.has(z.id) && !(s.kluby[z.klubId].juniorzy ?? []).includes(z.id) && !(s.kluby[z.klubId].testowani ?? []).includes(z.id))
        out.push(`${z.imie} ${z.nazwisko} [${z.id}] ma klubId ${nazwaK(s, z.klubId)}, ale nie ma go w kadrze (ani w akademii/testach)`);
      return out.slice(0, 30);
    },
  },
  {
    id: "kluby-bez-ligi", opis: "Każdy klub w dokładnie jednej lidze (zgodny poziom) albo legalnie poza piramidą", waga: "blad", kiedy: ["tydzien", "przejscie", "wczytanie"],
    sprawdz: ({ s }) => {
      const out: string[] = []; const liga = new Map<string, number>();
      s.ligi.forEach((l, i) => { for (const id of l.kluby) {
        if (!s.kluby[id]) { out.push(`liga ${l.nazwa}: nieistniejący klub ${id}`); continue; }
        if (liga.has(id)) out.push(`${nazwaK(s, id)} w dwóch ligach: ${s.ligi[liga.get(id)!].nazwa} i ${l.nazwa}`);
        liga.set(id, i);
        if (s.kluby[id].poziom !== i + 1) out.push(`${nazwaK(s, id)} w ${l.nazwa} (poziom ${i + 1}), a klub.poziom = ${s.kluby[id].poziom}`);
        if (s.kluby[id].pozaPiramida && id !== s.mojKlub) out.push(`${nazwaK(s, id)} oznaczony „poza piramidą”, a gra w ${l.nazwa}`);
      } });
      for (const k of Object.values(s.kluby)) if (!liga.has(k.id) && !legalniePoza(s, k.id) && !(k.id === s.mojKlub && (s.zwolniony || s.wypadlZPiramidy)))
        out.push(`${nazwaK(s, k.id)} (poziom ${k.poziom}) nie należy do żadnej ligi i nie jest oznaczony jako poza piramidą`);
      if (!s.zwolniony && !liga.has(s.mojKlub) && !s.wypadlZPiramidy) out.push(`Twój klub ${nazwaK(s, s.mojKlub)} nie gra w żadnej lidze`);
      return out.slice(0, 30);
    },
  },
  {
    id: "liczba-druzyn", opis: "Liczba drużyn: ligi centralne 18, regionalne ±1 od startu, klasy A/B/C w rozsądnych granicach", waga: "blad", kiedy: ["przejscie", "wczytanie"],
    sprawdz: ({ s, start, tryb }) => {
      const out: string[] = [];
      s.ligi.forEach((l, i) => {
        // zmiana struktury (reforma ZPN, np. V liga na Podkarpaciu od 2027/28 — engine/przepisyPzpn/reformaPkr.ts): liczebności wg ZPN
        const n = l.kluby.length, st = start.rozmiary.length === s.ligi.length ? start.rozmiary[i] ?? n : s.rozmiaryStart?.[i] ?? n;
        if (n < 4) out.push(`${l.nazwa}: tylko ${n} drużyn`);
        else if (centralna(i) && /Ekstraklasa|Liga/.test(l.nazwa) && n !== 18 && tryb !== "runda") out.push(`${l.nazwa}: ${n} drużyn (liga centralna PZPN — 18)`);
        else if (!centralna(i) && !klasaZmienna(l.nazwa) && Math.abs(n - st) > 1) out.push(`${l.nazwa}: ${n} drużyn (na starcie ${st}; liga o stałej liczebności)`);
        else if (klasaZmienna(l.nazwa)) {
          // Typowa liczebność klas A/B/C może się zmienić decyzją ZPN (generatorEpoki → s.rozmiaryStart) — wtedy liczy się nowa.
          const typ = s.rozmiaryStart?.[i] ?? st, lo = Math.min(st, typ), hi = Math.max(st, typ);
          if (n < Math.max(6, lo - 4) || n > hi + 4) out.push(`${l.nazwa}: ${n} drużyn (na starcie ${st}, typowa wg ZPN ${typ})`);
        }
      });
      return out;
    },
  },
  {
    id: "reguly-zpn", opis: "Każda granica lig regionalnych ma regułę ZPN, a strefy mieszczą się w tabeli", waga: "ostrzezenie", kiedy: ["przejscie"],
    sprawdz: ({ s }) => {
      const out: string[] = [];
      for (let i = 4; i < s.ligi.length - 1; i++) {
        const g = typLigi(s.ligi[i].nazwa), d = typLigi(s.ligi[i + 1].nazwa);
        const r = regulaGranicy(s, i);
        if (g && d && !r) out.push(`brak reguły ZPN dla granicy ${s.ligi[i].nazwa} > ${s.ligi[i + 1].nazwa} (ścieżka ${s.sciezka})`);
        const n = s.ligi[i + 1].kluby.length;
        if (r && r.awans + (r.baraz ? Math.max(0, r.baraz.do - r.baraz.od + 1) : 0) >= n) out.push(`${s.ligi[i + 1].nazwa}: strefa awansu (${r.awans}+baraż) ≥ liczba drużyn ${n}`);
        const n2 = s.ligi[i].kluby.length;
        if (r && r.spadekMin >= n2 - 1) out.push(`${s.ligi[i].nazwa}: spadek min. ${r.spadekMin} przy ${n2} drużynach`);
      }
      return out;
    },
  },
  {
    id: "terminarz", opis: "Terminarz: kluby ligi, nikt dwa razy w kolejce, każda para gospodarz–gość raz", waga: "blad", kiedy: ["przejscie", "wczytanie"],
    sprawdz: ({ s }) => {
      const out: string[] = [];
      for (const l of s.ligi) {
        const wLidze = new Set(l.kluby); const gra = new Set<string>(); const pary = new Set<string>();
        l.terminarz.forEach((runda, r) => {
          const wKolejce = new Set<string>();
          for (const [a, b] of runda) for (const x of [a, b]) {
            if (x === PAUZA) continue;
            if (!wLidze.has(x)) out.push(`${l.nazwa} kolejka ${r + 1}: ${nazwaK(s, x)} spoza ligi`);
            if (wKolejce.has(x)) out.push(`${l.nazwa} kolejka ${r + 1}: ${nazwaK(s, x)} gra dwa razy`);
            wKolejce.add(x); gra.add(x);
          }
          for (const [a, b] of runda) { const p = `${a}>${b}`; if (pary.has(p)) out.push(`${l.nazwa}: para ${nazwaK(s, a)} – ${nazwaK(s, b)} dwa razy u tego samego gospodarza`); pary.add(p); }
        });
        for (const id of l.kluby) if (!gra.has(id)) out.push(`${l.nazwa}: ${nazwaK(s, id)} nie ma żadnego meczu w terminarzu`);
        const n = l.kluby.length, oczek = (n % 2 ? n : n - 1);
        if (l.terminarz.length && l.terminarz.length !== oczek && l.terminarz.length !== 2 * oczek) out.push(`${l.nazwa}: ${l.terminarz.length} kolejek przy ${n} drużynach (oczekiwane ${oczek} albo ${2 * oczek})`);
      }
      return out.slice(0, 30);
    },
  },
  {
    id: "mecze-bez-wyniku", opis: "Rozegrane kolejki mają wynik każdego meczu (liczby całkowite ≥ 0)", waga: "blad", kiedy: ["tydzien", "koniec"],
    sprawdz: ({ s }) => {
      const out: string[] = [];
      for (const l of s.ligi) {
        const do_ = Math.min(s.kolejka, l.terminarz.length);
        for (let r = 0; r < do_; r++) {
          const w = l.wyniki[r]; const pary = l.terminarz[r].filter(([a, b]) => a !== PAUZA && b !== PAUZA);
          if (!w) { out.push(`${l.nazwa}: brak wyników kolejki ${r + 1} (rozegrano już ${s.kolejka})`); continue; }
          for (const [a, b] of pary) {
            const m = w.find((x) => x.dom === a && x.gosc === b);
            // 2.1.22: mecz odwołany przez sędziego (zaległy, s.zalegle) nie ma wyniku do terminu zastępczego — nie jest błędem
            const zal = (s as { zalegle?: { liga: string; kolejka: number; dom: string; gosc: string; sezon: number }[] }).zalegle?.some((z) => z.sezon === s.sezon && z.liga === l.nazwa && z.kolejka === r && z.dom === a && z.gosc === b);
            if (!m) { if (!zal) out.push(`${l.nazwa} kolejka ${r + 1}: brak wyniku ${nazwaK(s, a)} – ${nazwaK(s, b)}`); }
            else if (!Number.isInteger(m.gd) || !Number.isInteger(m.gg) || m.gd < 0 || m.gg < 0) out.push(`${l.nazwa} kolejka ${r + 1}: wynik ${m.gd}:${m.gg} (${nazwaK(s, a)} – ${nazwaK(s, b)})`);
          }
        }
      }
      return out.slice(0, 30);
    },
  },
  {
    id: "koniec-sezonu-kompletny", opis: "Na koniec sezonu wszystkie kolejki Twojej ligi rozegrane", waga: "blad", kiedy: ["koniec"],
    sprawdz: ({ s }) => {
      const l = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; if (!l || s.zwolniony) return [];
      const brak = l.terminarz.map((_, r) => r).filter((r) => !l.wyniki[r]);
      return brak.length ? [`${l.nazwa}: koniec sezonu, a nierozegrane kolejki ${brak.map((r) => r + 1).join(", ")}`] : [];
    },
  },
  {
    id: "kalendarz", opis: "Data gry rośnie dzień po dniu (bez cofania i dziur > 3 dni w sezonie)", waga: "blad", kiedy: ["dzien"],
    sprawdz: ({ s, pamiec }) => {
      const out: string[] = [];
      let d: Date;
      try { d = dataBiezaca(s); } catch (e) { return [`dataBiezaca rzuca wyjątek: ${(e as Error).message}`]; }
      const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
      const pop = pamiec.t as number | undefined, popSezon = pamiec.sezon as number | undefined, popOkres = pamiec.okres as boolean | undefined;
      if (!Number.isFinite(t)) out.push(`niepoprawna data gry (sezon ${s.sezon}, kolejka ${s.kolejka}, dzień ${s.dzien})`);
      else if (pop !== undefined && popSezon === s.sezon && !s.koniecSezonu) {
        const roznica = t - pop;
        const iso = d.toISOString().slice(0, 10);
        if (roznica < 0) out.push(`kalendarz cofa się o ${-roznica} dni (→ ${iso}, kolejka ${s.kolejka}, okres: ${s.okres?.rodzaj ?? "-"})`);
        else if (roznica > 3 && !(popOkres && !s.okres)) {
          // między tygodniami kolejek (przerwa reprezentacyjna, terminarz szczebla) dni nie są symulowane — ostrzeżenie; w środku tygodnia — błąd
          const miedzyKolejkami = pamiec.kolejka !== s.kolejka || pamiec.klub !== s.mojKlub; // także zmiana klubu przez trenera (nowy klub startuje od przygotowań, bez urlopu)
          out.push(`${miedzyKolejkami ? "[ostrzeżenie] przerwa między kolejkami bez symulowanych dni" : "dziura w kalendarzu"}: ${roznica} dni (→ ${iso}, kolejka ${s.kolejka}, okres: ${s.okres?.rodzaj ?? "-"})`);
        }
      }
      pamiec.t = t; pamiec.sezon = s.sezon; pamiec.okres = !!s.okres; pamiec.kolejka = s.kolejka; pamiec.klub = s.mojKlub;
      return out;
    },
  },
  {
    id: "kolejka-monotoniczna", opis: "Numer kolejki nie maleje w trakcie sezonu", waga: "blad", kiedy: ["dzien"],
    sprawdz: ({ s, pamiec }) => {
      const out: string[] = [];
      if (pamiec.sezon === s.sezon && (pamiec.kolejka as number) > s.kolejka) out.push(`kolejka spadła z ${pamiec.kolejka} do ${s.kolejka}`);
      pamiec.sezon = s.sezon; pamiec.kolejka = s.kolejka;
      return out;
    },
  },
  {
    id: "sklad", opis: "Skład meczowy: unikalni zawodnicy Twojego klubu, maks. 11", waga: "ostrzezenie", kiedy: ["tydzien"],
    sprawdz: ({ s }) => {
      if (s.zwolniony) return [];
      const k = s.kluby[s.mojKlub]; const out: string[] = [];
      const sk = s.taktyka?.sklad ?? [];
      if (new Set(sk).size !== sk.length) out.push(`skład z duplikatami: ${sk.join(",")}`);
      if (sk.length > 11) out.push(`skład ma ${sk.length} zawodników`);
      // powołani z innego zespołu klubu na najbliższy mecz (PZPN IX/140 §4 — np. bramkarz z rezerw, gdy w kadrze brak
      // dostępnego) legalnie stoją w składzie do meczu; po meczu wracają (przygotujKolejke czyści s.powolaniKlubowi)
      const powolani = new Set(s.powolaniKlubowi ?? []);
      for (const id of sk) if (!k?.zawodnicy.includes(id) && !(powolani.has(id) && s.zawodnicy[id])) out.push(`w składzie zawodnik spoza kadry: ${s.zawodnicy[id] ? `${s.zawodnicy[id].nazwisko} (${s.zawodnicy[id].klubId})` : id}`);
      if (k && k.zawodnicy.length < 11) out.push(`kadra ma tylko ${k.zawodnicy.length} zawodników`);
      return out;
    },
  },
  {
    id: "awanse-spadki", opis: "Awanse/spadki zgodne z tabelą i strefami (regulyZpn/strefyTabeli)", waga: "blad", kiedy: ["przejscie"],
    sprawdz: ({ s, przed }) => {
      if (!przed) return [];
      const out: string[] = [];
      // Tabele końcowe: liga dłuższa niż Twoja dogrywa kolejki w nowySezon — wtedy migawka jest nieaktualna. Dla lig 1–3
      // silnik zapamiętuje tabele końcowe (_ppPoprz), pozostałe niekompletne ligi pomijamy.
      const pp = (s as unknown as { _ppPoprz?: { e: string[]; l1: string[]; l2: string[]; sezon: number } })._ppPoprz;
      const koncowa = (i: number): Migawka["ligi"][number] | null => {
        const l = przed.ligi[i];
        if (l.kompletna) return l;
        const t = pp && pp.sezon === przed.sezon ? [pp.e, pp.l1, pp.l2][i] : undefined;
        return t?.length ? { ...l, tabela: t } : null;
      };
      for (let i = 0; i < przed.ligi.length - 1; i++) {
        const g0 = koncowa(i), d0 = koncowa(i + 1); if (!g0 || !d0) continue;
        const g: Migawka["ligi"][number] = g0, d: Migawka["ligi"][number] = d0;
        const nG = g.tabela.length, nD = d.tabela.length;
        // Po zmianie struktury (wstawiony szczebel — reforma ZPN) poziom liczony w starej strukturze: liga o tej samej nazwie
        // albo tym samym typie (okręgówka zmieniła nazwę), nowy szczebel — pomiędzy (np. V liga = 5,5)
        const zmiana = przed.ligi.length !== s.ligi.length;
        const poz = (id: string): number | undefined => {
          const p = s.kluby[id]?.poziom; if (!zmiana || !p) return p;
          if (!s.ligi[p - 1]?.kluby.includes(id)) return p; // poza piramidą — poziom sprzed zmiany (bez przeliczenia)
          const nz = s.ligi[p - 1]?.nazwa ?? ""; let j = przed.ligi.findIndex((l) => l.nazwa === nz);
          if (j < 0) { const ty = typLigi(nz); j = ty ? przed.ligi.findIndex((l) => typLigi(l.nazwa) === ty) : -1; }
          return j >= 0 ? j + 1 : p - 0.5;
        };
        // awansowali z ligi niżej (i+1) do i
        for (const [p0, id] of d.tabela.entries()) {
          const p = p0 + 1;
          if (poz(id) !== i + 1) continue;
          const strefa = Math.max(d.strefy.awans, d.strefy.barazA?.[1] ?? 0);
          // Awans spoza strefy zgodny z regulaminem (generatorAwansowSpadkow/awanseSpozaStrefy): rezerwy wyżej w tabeli bez prawa
          // awansu (prawo przechodzi na kolejne drużyny) albo uzupełnienie wolnych miejsc po spadkach zależnych — nie błąd, o ile
          // miejsce po pominięciu rezerw mieści się w strefie i gracz grający w tej lidze dostał wyjaśnienie.
          const wpis = AWANSE_SPOZA_STREFY.sezon === przed.sezon ? AWANSE_SPOZA_STREFY.wpisy.find((w) => w.id === id && w.liga === d.nazwa) : undefined;
          if (wpis && p > strefa) {
            const efekt = p - wpis.pominieteRezerwy.length;
            if (wpis.powod === "rezerwy" && efekt > Math.max(strefa, wpis.strefa)) out.push(`AWANS spoza strefy mimo pominięcia rezerw: ${nazwaK(s, id)} z ${p}. miejsca (${d.nazwa}; po pominięciu ${wpis.pominieteRezerwy.length} drużyn rezerw ${efekt}. miejsce, strefa do ${Math.max(strefa, wpis.strefa)})`);
            const gracz = przed.mojKlub && (d.kluby.includes(przed.mojKlub) || g.kluby.includes(przed.mojKlub));
            if (gracz && !wpis.wyjasnienie) out.push(`brak wiadomości dla gracza o awansie spoza strefy: ${nazwaK(s, id)} z ${p}. miejsca (${d.nazwa}, przyczyna: ${wpis.powod})`);
            continue;
          }
          if (p > Math.ceil(nD / 2)) out.push(`AWANS z dolnej połowy: ${nazwaK(s, id)} z ${p}. miejsca (${d.nazwa}, ${nD} drużyn, strefa awansu do ${strefa}) → ${g.nazwa}`);
          else if (p > strefa + 3) out.push(`[ostrzeżenie] awans spoza strefy: ${nazwaK(s, id)} z ${p}. miejsca (${d.nazwa}, strefa do ${strefa})`);
        }
        // spadli z ligi i do i+1 lub niżej
        for (const [p0, id] of g.tabela.entries()) {
          const p = p0 + 1; const k = s.kluby[id];
          if (!k || k.polaczonyZ || k.wycofany) continue;
          if ((poz(id) ?? 0) <= i + 1) continue;
          const strefaOd = nG - g.strefy.spadek + 1 - (g.strefy.barazU ? g.strefy.barazU[1] - g.strefy.barazU[0] + 1 : 0);
          if (p <= Math.floor(nG / 2) && !k.rezerwaDla) out.push(`SPADEK z górnej połowy: ${nazwaK(s, id)} z ${p}. miejsca (${g.nazwa}, ${nG} drużyn, strefa spadku od ${strefaOd})`);
          else if (p < strefaOd - 3 && !k.rezerwaDla) out.push(`[ostrzeżenie] spadek spoza strefy: ${nazwaK(s, id)} z ${p}. miejsca (${g.nazwa}, strefa od ${strefaOd})`);
        }
        // mistrz ligi niżej powinien awansować (wyjątek: rezerwy, brak licencji Twojego klubu)
        const mistrz = d.tabela[0];
        if (mistrz && d.strefy.awans > 0 && poz(mistrz) === i + 2 && !s.kluby[mistrz]?.rezerwaDla && !(mistrz === s.mojKlub && s.licencjaAwans?.przyznana === false))
          out.push(`[ostrzeżenie] mistrz ${d.nazwa} ${nazwaK(s, mistrz)} nie awansował`);
      }
      return out;
    },
  },
  {
    id: "przejscie-sezonu", opis: "Przejście sezonu nie gubi klubów i zeruje sezon (kolejka 0, nowy rok, historia)", waga: "blad", kiedy: ["przejscie"],
    sprawdz: ({ s, przed }) => {
      if (!przed) return [];
      const out: string[] = [];
      if (s.sezon !== przed.sezon + 1) out.push(`sezon ${przed.sezon} → ${s.sezon}`);
      if (s.kolejka !== 0) out.push(`po przejściu kolejka = ${s.kolejka}`);
      if (s.koniecSezonu) out.push("po przejściu nadal koniecSezonu");
      if (!przed.zwolniony && (s.historia?.length ?? 0) !== przed.historia + 1) out.push(`historia trenera: ${przed.historia} → ${s.historia?.length ?? 0} wpisów`);
      const wLigach = new Set(s.ligi.flatMap((l) => l.kluby));
      for (const l of przed.ligi) for (const id of l.kluby) {
        if (!s.kluby[id]) out.push(`klub ${id} z ${l.nazwa} zniknął ze stanu gry`);
        else if (!wLigach.has(id) && !legalniePoza(s, id) && !(id === s.mojKlub && (s.zwolniony || s.wypadlZPiramidy))) out.push(`${nazwaK(s, id)} (${l.nazwa}) zgubiony: poza ligami i bez oznaczenia`);
      }
      const z = Object.keys(s.zawodnicy).length;
      if (z < przed.zawodnikow * 0.6) out.push(`[ostrzeżenie] liczba zawodników spadła z ${przed.zawodnikow} do ${z}`);
      return out;
    },
  },
  {
    id: "zapis-wczytanie", opis: "Zapis → wczytanie (migracje src/ui/zapis.ts) zachowuje kluby, ligi, kadry, kasę i datę", waga: "blad", kiedy: ["wczytanie"],
    sprawdz: ({ s, przed }) => {
      if (!przed) return [];
      const out: string[] = [];
      if (s.sezon !== przed.sezon || s.kolejka !== przed.kolejka || (s.dzien ?? 0) !== przed.dzien) out.push(`data: ${przed.sezon}/${przed.kolejka}/${przed.dzien} → ${s.sezon}/${s.kolejka}/${s.dzien}`);
      if (s.mojKlub !== przed.mojKlub) out.push(`mojKlub ${przed.mojKlub} → ${s.mojKlub}`);
      for (const id of przed.kluby) if (!s.kluby[id]) out.push(`zniknął klub ${id}`);
      s.ligi.forEach((l, i) => { const p = przed.ligi[i]; if (!p || p.kluby.join() !== l.kluby.join()) out.push(`skład ligi ${l.nazwa} zmienił się po wczytaniu`); });
      for (const [id, kasa] of Object.entries(przed.kasa)) if (s.kluby[id] && Math.abs(s.kluby[id].kasa - kasa) > 0.5) out.push(`kasa ${nazwaK(s, id)}: ${kasa} → ${s.kluby[id].kasa}`);
      let zmian = 0;
      for (const [id, kl] of Object.entries(przed.klubZawodnika)) { const z = s.zawodnicy[id]; if (!z || (z.klubId ?? null) !== kl) { if (++zmian <= 5) out.push(`zawodnik ${id}: klub ${kl} → ${z ? z.klubId : "usunięty"}`); } }
      if (zmian > 5) out.push(`… łącznie ${zmian} zawodników zmieniło klub/zniknęło po wczytaniu`);
      return out.slice(0, 30);
    },
  },
  {
    id: "finanse", opis: "Kasa klubów skończona; Twój klub bez absurdalnych kwot", waga: "ostrzezenie", kiedy: ["tydzien"],
    sprawdz: ({ s }) => {
      const out: string[] = [];
      const k = s.kluby[s.mojKlub];
      if (k && Math.abs(k.kasa) > 5e9) out.push(`kasa Twojego klubu ${Math.round(k.kasa)} zł`);
      return out;
    },
  },
];
