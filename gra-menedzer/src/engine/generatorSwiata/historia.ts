// Historia klubu: fakty z danych gry + kronika gry (legendy, rekordziści, sezony symulowane wstecz, anegdoty),
// rywalizacje lokalne, ludzie klubu i tradycje. Deterministyczna z ziarna świata i id klubu — działa dla KAŻDEGO klubu
// każdego województwa (także dodanego w przyszłości), bez list per klub.
//
// Zasada prawdy: fakty (rok założenia, liga, miejscowość, stadion, pojemność, przydomek) pochodzą wyłącznie z danych gry.
// Wszystko wymyślone ma `zrodlo: "kronika"` i jest w UI podpisane jako „kronika gry” (legenda, nie fakt historyczny).
// Kluby szczebla centralnego (udokumentowana prawdziwa historia) NIE dostają zmyślonych legend, rekordów ani sezonów.
import { jestDerby } from "../derby";
import { dorobekWKlubie } from "../muzeum";
import { dopKlubu, dopOsoby, narzKlubu, narzOsoby, zKlubem, zZe, imieINazwisko } from "../odmiana";
import { odm } from "../losuj";
import type { Klub, Pozycja, StanGry } from "../types";
import { wspolrzedneMiasta, odlegloscMiast } from "../../data/miasta";
import { archiwumKlubu, archiwumObejmuje, pucharyKlubu, type GrupaArchiwum } from "../../data/archiwum";
import { branzaRegionu, faktyKlubu, mediaKlubu, nazwaRocznicy, ogolnaNazwaLigi, type FaktyKlubu, type MediaKlubu } from "./fakty";
import { Los } from "./los";
import { indeksImion } from "../osobyGenerowane/indeks";
import { wolneImieWSwiecie } from "../osobyGenerowane/unikalnosc";
import { nowaOsoba, pelne, potocznie, type OsobaSwiata } from "./osoby";
import { poziomStartowy, stanSwiata } from "./stan";
import {
  ANEGDOTY, ATRAKCJE_FESTYNU, ATRAKCJE_MIEJSKIE, MIESIACE, PRZESADY, PRZYDOMKI_LEGEND, PRZYDOMKI_POZ, ROLE_POSTACI, RYWALE_OLDBOJOW,
  SUFIKSY_FIRM, UROCZYSTOSCI, ZAWODY, ZAWODY_REGION, type RolaPostaci,
} from "./slowniki";

/** fakt — dane gry; archiwum — prawdziwe tabele końcowe (src/data/archiwum, 90minut.pl); gra — rozegrane w grze; kronika — fikcja. */
export type Zrodlo = "fakt" | "archiwum" | "gra" | "kronika";

export interface Legenda {
  osoba: OsobaSwiata; poz: Pozycja; przydomek?: string; od: number; do: number; mecze: number; gole: number;
  tytul: string; opis: string; zawod?: string; zrodlo: "kronika";
}
export interface Postac { osoba: OsobaSwiata; rola: RolaPostaci; od: number; opis: string; potocznie: string; zrodlo: "kronika" }
export interface Rywalizacja {
  klubId: string; nazwa: string; etykieta: string; km?: number; zrodloRelacji: "dane" | "odleglosc" | "gracz";
  bilans?: { m: number; w: number; r: number; p: number }; anegdota?: string;
}
export interface Tradycja { ikona: string; nazwa: string; opis: string; zrodlo: "kronika" }
export interface WpisKalendarium { rok: number; tekst: string; zrodlo: Zrodlo }
export interface SezonHistorii {
  sezon: number; liga: string; miejsce: number; druzyn: number; wynik: "awans" | "spadek" | "utrzymanie" | "mistrz"; zrodlo: "archiwum" | "gra" | "kronika";
  /** tylko archiwum: punkty, bramki, mecze, pełna nazwa grupy, nazwa w tabeli źródła, czy wynik (awans/spadek) jest potwierdzony */
  pkt?: number; bz?: number; bs?: number; m?: number; grupa?: string; nazwaWTabeli?: string; wynikPewny?: boolean; poziom?: number; tabela?: GrupaArchiwum;
}
export interface RekordKlubu { etykieta: string; wartosc: string; kto?: string; zrodlo: Zrodlo }

export interface HistoriaKlubu {
  fakty: FaktyKlubu;
  media: MediaKlubu;
  wstep: string;
  kalendarium: WpisKalendarium[];
  sezony: SezonHistorii[];
  legendy: Legenda[];
  rekordy: RekordKlubu[];
  rywalizacje: Rywalizacja[];
  postacie: Postac[];
  tradycje: Tradycja[];
}

/** Dopełniacz nazwy szczebla: „klasy A”, „IV ligi”, „klasy okręgowej”. */
export const dopLigi = (l: string) => l.replace(/^klasa okręgowa$/, "klasy okręgowej").replace(/^klasa /, "klasy ").replace(/ liga$/, " ligi").replace(/^Ekstraklasa$/, "Ekstraklasy");
export const sez = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
const _pamiec = new WeakMap<object, Map<string, HistoriaKlubu>>();

/** Pełna historia klubu (pamięć podręczna per stan, sezon i szczebel). */
export function historiaKlubu(s: StanGry, klubId: string): HistoriaKlubu | null {
  const k = s.kluby[klubId];
  if (!k) return null;
  const st = stanSwiata(s);
  let mapa = _pamiec.get(s);
  if (!mapa) { mapa = new Map(); _pamiec.set(s, mapa); }
  const klucz = `${st.ziarno}|${klubId}|${s.sezon}|${s.kolejka}|${k.poziom}|${k.nazwa}|${st.meta.sez[klubId]?.length ?? 0}`;
  const z = mapa.get(klucz);
  if (z) return z;
  const h = generujHistorie(s, k);
  mapa.set(klucz, h);
  return h;
}

/** Legendy klubu (tylko z kroniki gry; puste dla klubów centralnych i bardzo młodych). Deterministyczne. */
export function legendyKlubu(s: StanGry, k: Klub, f = faktyKlubu(s, k)): Legenda[] {
  if (f.centralny) return [];
  const st = stanSwiata(s);
  const start = st.startSezon;
  const los = new Los(st.ziarno, "legendy", k.id);
  const najwczesniej = Math.max((f.zalozony ?? 1955) + 3, 1950);
  const najpozniej = start - 10; // kariera legendy zakończona przed startem gry
  if (najpozniej - najwczesniej < 6) return [];
  const pS = poziomStartowy(s, k.id); // liczby legend stałe — awans/spadek klubu ich nie zmienia
  const meczeNaSezon = pS <= 4 ? 30 : pS <= 6 ? 28 : 24;
  const ileLeg = Math.min(5, 2 + Math.floor((najpozniej - najwczesniej) / 15) + (los.szansa(0.5) ? 1 : 0));
  const szablony: { poz: Pozycja; tytul: string }[] = [
    { poz: los.z(["OBR", "POM"] as Pozycja[]), tytul: "rekordzista występów" },
    { poz: "NAP", tytul: "najlepszy strzelec w historii klubu" },
    { poz: "BR", tytul: "legendarny bramkarz" },
    { poz: los.z(["POM", "OBR"] as Pozycja[]), tytul: "wieloletni kapitan" },
    { poz: los.z(["POM", "NAP"] as Pozycja[]), tytul: "wychowanek, który zachwycał całą okolicę" },
  ];
  const out: Legenda[] = [];
  const nazwiska = new Set<string>();
  for (let i = 0; i < ileLeg; i++) {
    const sz = szablony[i];
    const sezonow = i === 0 ? los.int(14, 20) : los.int(8, 16);
    const od = los.int(najwczesniej, Math.max(najwczesniej, najpozniej - sezonow));
    const doR = Math.min(najpozniej, od + sezonow);
    const rokUr = od - los.int(16, 20);
    let osoba = nowaOsoba(los, `${k.id}:legenda:${i}`, { rokUr, woj: f.woj, miasto: f.miasto });
    for (let p = 0; p < 5 && nazwiska.has(osoba.nazwisko); p++) osoba = nowaOsoba(los, `${k.id}:legenda:${i}:${p}`, { rokUr, woj: f.woj, miasto: f.miasto });
    nazwiska.add(osoba.nazwisko);
    const lata = doR - od;
    let mecze = Math.round(lata * meczeNaSezon * (i === 0 ? los.int(84, 95) : los.int(55, 80)) / 100);
    const naMecz = sz.poz === "NAP" ? (pS >= 7 ? los.int(60, 95) : los.int(38, 62)) / 100 : sz.poz === "POM" ? los.int(8, 22) / 100 : sz.poz === "OBR" ? los.int(2, 8) / 100 : 0;
    let gole = Math.round(mecze * naMecz);
    if (i > 0 && out[0] && mecze >= out[0].mecze) mecze = out[0].mecze - los.int(9, 40); // rekordzista jest jeden
    if (sz.poz !== "NAP" && out[1] && gole >= out[1].gole) gole = Math.max(0, out[1].gole - los.int(15, 50));
    const przyd = los.szansa(0.55) ? (los.szansa(0.5) ? los.z(PRZYDOMKI_POZ[sz.poz]) : los.z(PRZYDOMKI_LEGEND)) : undefined;
    const zawod = los.z([...(ZAWODY_REGION[f.woj ?? ""] ?? []), ...ZAWODY]);
    const opis = opisLegendy(los, f, osoba, sz.poz, od, doR, mecze, gole, zawod, przyd);
    out.push({ osoba, poz: sz.poz, przydomek: przyd, od, do: doR, mecze, gole, tytul: sz.tytul, opis, zawod, zrodlo: "kronika" });
  }
  return out;
}

function opisLegendy(los: Los, f: FaktyKlubu, o: OsobaSwiata, poz: Pozycja, od: number, doR: number, mecze: number, gole: number, zawod: string, przyd?: string): string {
  const kto = przyd ? `${o.imie} „${przyd}” ${o.nazwisko}` : pelne(o);
  const lata = `${od}–${doR}`;
  const zdania: string[] = [];
  zdania.push(los.z([
    `${kto} grał w ${dopKlubu(f.nazwa)} w latach ${lata}.`,
    `W barwach klubu w latach ${lata}: ${odm(mecze, "mecz", "mecze", "meczów")}${gole ? `, ${odm(gole, "gol", "gole", "goli")}` : ""}.`,
    `Debiutował jako ${od - o.rokUr}-latek w ${od} roku, ostatni mecz rozegrał w ${doR}.`,
  ]));
  zdania.push(los.z([
    `Na co dzień ${zawod} — na trening przychodził prosto po pracy.`,
    `Z zawodu ${zawod}; w klubie mówiono, że „gra tak, jak pracuje — do końca”.`,
    `Pracował jako ${zawod}, a w niedzielę zakładał koszulkę z numerem ${poz === "BR" ? 1 : los.int(2, 11)}.`,
  ]));
  if (poz === "BR") zdania.push(los.z(["Słynął z obron w sytuacjach sam na sam.", "Kibice twierdzili, że w jego dniu nie było na niego mocnych z jedenastu metrów.", "Grał bez rękawic aż do połowy lat siedemdziesiątych — tak przynajmniej głosi kronika."].filter((t) => !t.includes("siedemdziesiątych") || (od < 1976))));
  else if (poz === "NAP") zdania.push(los.z([`Strzelał lewą, prawą i głową — w kronice zapisano ${Math.max(3, Math.round(gole / 25))} hat-tricki.`, "Obrońcy rywali ustawiali się na nim po dwóch.", "Jego gole z przewrotki do dziś opowiadają starsi kibice."]));
  else zdania.push(los.z(["Nie odpuszczał żadnej piłki — „płuca drużyny”.", "Trenerzy mówili, że jest pierwszym nazwiskiem wpisywanym do protokołu.", "Miał rzut z autu dalszy niż niejeden wykop bramkarza."]));
  return zdania.join(" ");
}

/** Lokalne postacie: kierownik, gospodarz obiektu, „pan od linii”, prezes-przedsiębiorca, bufet… */
export function postacieKlubu(s: StanGry, k: Klub, f = faktyKlubu(s, k)): Postac[] {
  const st = stanSwiata(s);
  const los = new Los(st.ziarno, "postacie", k.id);
  const role = ROLE_POSTACI.filter((r) => (r.minPoziom == null || f.poziom >= r.minPoziom) && (r.maxPoziom == null || f.poziom <= r.maxPoziom));
  const obowiazkowe = role.filter((r) => ["kierownik", "gospodarz", "linie", "prezes"].includes(r.kod));
  const reszta = los.kilka(role.filter((r) => !obowiazkowe.includes(r)), f.poziom >= 6 ? 3 : 2);
  const najwczesniej = Math.max(f.zalozony ?? 1975, 1975);
  const out: Postac[] = [];
  for (const r of [...obowiazkowe, ...reszta]) {
    const los = new Los(st.ziarno, "postac", k.id, r.kod); // osoba stała dla roli (niezależnie od szczebla klubu)
    const od = los.int(najwczesniej, Math.max(najwczesniej, st.startSezon - 3));
    const plec = r.plec ?? (los.szansa(r.kod === "kierownik" || r.kod === "kronikarz" ? 0.15 : 0.05) ? "K" : "M");
    const rokUr = Math.min(od - 20, st.startSezon - los.int(45, 74));
    let o = nowaOsoba(los, `${k.id}:postac:${r.kod}`, { rokUr, plec, woj: f.woj, miasto: f.miasto });
    if (k.id === s.mojKlub) o = postacWolna(s, k, o, `${k.id}:postac:${r.kod}`, { rokUr, plec, woj: f.woj, miasto: f.miasto });
    const firma = nazwaFirmy(los, f, o);
    const opis = los.z(r.opisy).replace(/\{rok\}/g, String(od)).replace(/\{firma\}/g, firma).replace(/\{klub\}/g, f.nazwa).replace(/\{zdrob\}/g, potocznie(o));
    const ponizej = r.kod === "prezes" ? "prezes" : r.od;
    out.push({ osoba: o, rola: r, od, opis, potocznie: ponizej === "prezes" ? `prezes ${o.nazwisko}` : ponizej === "kierownik" || ponizej === "spiker" || ponizej === "kronikarz" ? `${potocznie(o)}, ${r.nazwa}` : `${potocznie(o)} ${ponizej}`, zrodlo: "kronika" });
  }
  return out;
}

/** Sesja 7 (audyt 10 sezonów): postać klubu GRACZA (życie klubu — zapisane i widoczne) z imieniem i nazwiskiem jedynym w świecie,
 *  jak nowa() w generatorZyciaKlubu/ludzie.ts: omija osoby z indeksu świata (siebie poznaje po DNA); zapisana już w życiu klubu
 *  zachowuje imię. Wcześniej czysta funkcja klubu — po przejęciu klubu kronikarz „Sławomir Wróbel” był imiennikiem działacza
 *  (człowieka świata od 2028), a przejście unikalności życia klubu nie zmienia. DNA zostaje z trwałego klucza postaci. */
function postacWolna(s: StanGry, k: Klub, o: OsobaSwiata, id: string, op: { rokUr: number; plec?: "M" | "K"; woj?: string; miasto?: string }): OsobaSwiata {
  const ind = indeksImion(s), ja = `d:${o.dna >>> 0}`;
  const zyc = (s as { zycieKlubu?: { klubId?: string; osoby?: { id: string; imie: string; nazwisko: string; dna?: number }[] } }).zycieKlubu;
  const byl = zyc?.klubId === k.id ? zyc.osoby?.find((x) => x.id === id) : undefined;
  if (byl?.imie && byl.nazwisko) { const kto = ind.get(`${byl.imie} ${byl.nazwisko}`); if (kto === undefined || kto === ja || (typeof byl.dna === "number" && kto === `d:${byl.dna >>> 0}`)) return byl.imie === o.imie && byl.nazwisko === o.nazwisko ? o : { ...o, imie: byl.imie, nazwisko: byl.nazwisko, zdrobnienie: undefined }; }
  let x = o;
  for (let p = 0; p < 16; p++) { const kto = ind.get(`${x.imie} ${x.nazwisko}`); if (kto === undefined || kto === ja) break; x = { ...nowaOsoba(new Los("postac-wolne", id, p), `${id}#w${p}`, op), id: o.id, dna: o.dna }; }
  const kto = ind.get(`${x.imie} ${x.nazwisko}`); // ostatni wariant też sprawdzony; pule wyczerpane — wolne imię z pul świata
  if (kto !== undefined && kto !== ja) { const w = wolneImieWSwiecie(s, id, { imie: x.imie, nazwisko: x.nazwisko, plec: x.plec }); if (w) x = { ...x, ...w, zdrobnienie: undefined }; }
  return x;
}

function nazwaFirmy(los: Los, f: FaktyKlubu, o: OsobaSwiata): string {
  const branza = branzaRegionu(los, f);
  const rdzen = o.nazwisko.slice(0, 3) + (o.imie[0] ?? "").toLowerCase();
  return los.z([
    `${branza} „${o.imie.slice(0, 3)}-${los.z(SUFIKSY_FIRM)}”`,
    `${branza} „${rdzen.charAt(0).toUpperCase()}${rdzen.slice(1)}-${los.z(SUFIKSY_FIRM)}”`,
    `${branza} „${o.nazwisko} i Synowie”`,
    `${branza} „${los.z(["Pod Lipą", "Złoty Kłos", "Pod Dębem", "Na Rozstajach", "U Bramy", "Nad Stawem"])}”`,
  ]);
}

/** Rywalizacje lokalne: znane derby z danych gry, rywal wskazany przez gracza, sąsiedzi wg odległości. */
export function rywalizacjeKlubu(s: StanGry, k: Klub, f = faktyKlubu(s, k)): Rywalizacja[] {
  const st = stanSwiata(s);
  const los = new Los(st.ziarno, "rywale", k.id);
  const moje = wspolrzedneMiasta(k.miasto, f.woj);
  const kand: { kl: Klub; pkt: number; km?: number; derby?: string | null; gracz?: boolean }[] = [];
  for (const o of Object.values(s.kluby)) {
    if (o.id === k.id || o.pozaLiga || o.polaczonyZ || o.wycofany) continue;
    if (o.rezerwaDla === k.id || k.rezerwaDla === o.id || o.rezerwaId === k.id || k.rezerwaId === o.id || (k.rezerwaDla && k.rezerwaDla === o.rezerwaDla)) continue;
    if (o.rezerwaDla) continue; // rezerwy innych klubów to nie rywal historyczny
    const gracz = !!k.tozsamosc?.rywal && o.nazwa === k.tozsamosc.rywal;
    const derby = jestDerby(s, k.id, o.id);
    const wsp = wspolrzedneMiasta(o.miasto, o.woj);
    const km = moje && wsp ? odlegloscMiast(k.miasto, o.miasto, f.woj, o.woj) : undefined;
    if (!gracz && !derby && (km == null || km > 45)) continue;
    const roznicaPoz = Math.abs(o.poziom - k.poziom);
    const pkt = (gracz ? 1000 : 0) + (derby ? 300 : 0) + (km != null ? Math.max(0, 60 - km) * 2 : 0) - roznicaPoz * 12 + los.f();
    kand.push({ kl: o, pkt, km, derby, gracz });
  }
  kand.sort((a, b) => b.pkt - a.pkt);
  return kand.slice(0, 3).map(({ kl, km, derby, gracz }) => {
    const geo = kl.miasto === k.miasto ? `derby ${k.miasto}` : km != null && km <= 8 ? "sąsiedzi zza miedzy" : km != null && km <= 22 ? "derby okolicy" : "rywalizacja regionalna";
    const etykieta = gracz ? "odwieczny rywal (wg klubu)" : derby && /^Derby/.test(derby) && !/^Derby miasta/.test(derby) ? derby
      : derby && km != null && km > 45 ? "rywalizacja kibicowska" : derby && !/^Derby/.test(derby) ? `${geo}, rywalizacja kibicowska` : kl.miasto === k.miasto ? `derby ${k.miasto}` : km != null && km <= 8 ? "sąsiedzi zza miedzy" : km != null && km <= 22 ? "derby okolicy" : "rywalizacja regionalna";
    const r: Rywalizacja = { klubId: kl.id, nazwa: kl.nazwa, etykieta, km, zrodloRelacji: gracz ? "gracz" : derby ? "dane" : "odleglosc" };
    if (k.id === s.mojKlub) {
      const m = (s.archiwumMeczow ?? []).filter((x) => x.rywal === kl.nazwa);
      if (m.length) r.bilans = { m: m.length, w: m.filter((x) => x.my > x.oni).length, r: m.filter((x) => x.my === x.oni).length, p: m.filter((x) => x.my < x.oni).length };
    }
    if (!f.centralny) {
      const l2 = new Los(st.ziarno, "anegdota-rywal", [k.id, kl.id].sort().join("-"));
      const rok = l2.int(Math.max((f.zalozony ?? 1965) + 5, 1965), st.startSezon - 3);
      r.anegdota = `${sez(rok)}: ${l2.z([
        `mecz przerwany przy stanie ${l2.int(1, 3)}:${l2.int(1, 3)} przez ulewę — powtórkę obejrzało dwa razy więcej kibiców`,
        `${l2.int(3, 6)}:${l2.int(3, 5)} po dogrywce w gminnym pucharze — mecz pamiętany do dziś`,
        "spór o wypożyczonego bramkarza, który zagrał przeciwko swojemu klubowi",
        `gol w ${l2.int(88, 94)}. minucie zdecydował o awansie — kibice wbiegli na boisko`,
        "obie drużyny zagrały w strojach w tym samym kolorze, bo gospodarze zapomnieli kompletu",
        `zwycięstwo ${l2.int(4, 7)}:0 na wyjeździe, o którym kronikarz napisał „dzień, w którym okolica zmieniła barwy”`,
      ])} (kronika gry)`;
    }
    return r;
  });
}

/** Tradycje i zwyczaje klubu. */
export function tradycjeKlubu(s: StanGry, k: Klub, f = faktyKlubu(s, k), legendy = legendyKlubu(s, k, f)): Tradycja[] {
  const st = stanSwiata(s);
  const los = new Los(st.ziarno, "tradycje", k.id);
  const out: Tradycja[] = [];
  const wies = f.typMiejscowosci === "wies";
  const atr = los.kilka(f.poziom <= 3 ? ATRAKCJE_MIEJSKIE : wies ? ATRAKCJE_FESTYNU : [...ATRAKCJE_FESTYNU.slice(0, 6), ...ATRAKCJE_MIEJSKIE], 3);
  const mies = los.z([5, 6, 7, 8]);
  out.push({ ikona: "🎪", nazwa: f.poziom <= 3 ? "Dzień Kibica" : los.z(["Festyn klubowy", "Piknik rodzinny na boisku", "Święto Klubu", wies ? "Festyn gminny przy boisku" : "Rodzinny Dzień Sportu"]),
    opis: `Co roku ${MIESIACE[mies]}: ${atr.join(", ")}.${f.zalozony ? ` W okrągłe rocznice założenia (${f.zalozony}) — z wystawą starych zdjęć i pucharów.` : ""}`, zrodlo: "kronika" });
  const patron = legendy[0];
  out.push({ ikona: "👴", nazwa: patron ? `Mecz oldbojów — Memoriał ${dopOsoby(patron.osoba)}` : "Mecz oldbojów",
    opis: `Byli zawodnicy ${dopKlubu(f.nazwa)} grają raz w roku z drużyną: ${los.z(RYWALE_OLDBOJOW).replace("urzędu gminy", f.typMiejscowosci === "wies" ? "urzędu gminy" : "urzędu miasta").replace("miejscowej szkoły", f.typMiejscowosci === "miasto" ? "szkół sportowych" : "miejscowej szkoły")}. ${los.z(["Wynik się nie liczy, liczy się grill po meczu.", "Sędziuje zawsze ten sam emerytowany arbiter z okręgu.", "Najstarszy uczestnik dostaje pamiątkową koszulkę."])}`, zrodlo: "kronika" });
  if (f.poziom >= 4) out.push({ ikona: "🏆", nazwa: `Turniej o Puchar ${f.samorzad === "wójt" ? "Wójta" : f.samorzad === "burmistrz" ? "Burmistrza" : "Prezydenta Miasta"}`,
    opis: `${los.z(["Letni", "Przedsezonowy", "Zimowy halowy"])} turniej z udziałem ${los.int(4, 8)} drużyn z okolicy — ${los.z(["puchar wręcza osobiście włodarz", "zwycięzca zabiera puchar przechodni", "nagrodą jest komplet piłek meczowych"])}.`, zrodlo: "kronika" });
  out.push({ ikona: "🕯", nazwa: "Uroczystość klubowa", opis: los.z(UROCZYSTOSCI), zrodlo: "kronika" });
  out.push({ ikona: "🍀", nazwa: "Zwyczaj z szatni", opis: los.z(PRZESADY).replace(/^./, (c) => c.toUpperCase()) + ".", zrodlo: "kronika" });
  return out;
}

/** Sezony w kronice: rozegrane w grze (zapis zakończonych sezonów) + symulacja wsteczna sprzed startu (tylko niższe ligi). */
export function sezonyKlubu(s: StanGry, k: Klub, f = faktyKlubu(s, k)): SezonHistorii[] {
  const st = stanSwiata(s);
  const out: SezonHistorii[] = [];
  // 1) rozegrane w grze — z pamięci kroniki (wszystkie kluby) i historii gracza
  const zGry = (st.meta.sez[k.id] ?? []);
  for (const [se, poz, m, n, wyn] of zGry) out.push({ sezon: se, liga: ogolnaNazwaLigi(s.ligi[poz - 1]?.nazwa, poz), miejsce: m, druzyn: n, wynik: (["utrzymanie", "awans", "spadek", "mistrz"] as const)[wyn ?? 0], zrodlo: "gra" });
  if (k.id === s.mojKlub) for (const h of s.historia ?? []) {
    if (out.some((x) => x.sezon === h.sezon)) continue;
    if (!(s.trenerKariera ?? []).some((e) => e.klub === k.nazwa && e.od <= h.sezon && (e.do == null || e.do >= h.sezon))) continue;
    out.push({ sezon: h.sezon, liga: ogolnaNazwaLigi(h.liga, k.poziom), miejsce: h.miejsce, druzyn: 0, wynik: h.wynik, zrodlo: "gra" });
  }
  // 2) prawdziwe sezony sprzed startu gry (archiwum tabel końcowych) — także kluby centralne
  const pStart = poziomStartowy(s, k.id);
  const real = f.wlasny ? new Map<number, SezonHistorii>() : sezonyArchiwum(k, f.woj, st.startSezon, pStart);
  for (const x of real.values()) if (!out.some((y) => y.sezon === x.sezon)) out.push(x);
  const lataReal = [...real.keys()];
  const najstarszy = lataReal.length ? Math.min(...lataReal) : Infinity;
  // 3) symulacja wsteczna (kronika gry) — tylko kluby niższych lig, nigdy szczebel centralny; fikcja tylko tam, gdzie brak
  //    danych: nie w sezonach z archiwum klubu ani w lukach między nimi; starsze sezony startują z prawdziwego szczebla
  const maxPoz = s.ligi.length;
  if (!f.centralny && !f.wlasny && pStart >= 5) {
    const los = new Los(st.ziarno, "sezony", k.id);
    const od = Math.max((f.zalozony ?? st.startSezon - 30) + 1, st.startSezon - los.int(8, 14));
    let poz = pStart;
    for (let se = st.startSezon - 1; se >= od; se--) {
      const r = real.get(se);
      if (r) { poz = Math.min(maxPoz, Math.max(5, r.poziom ?? poz)); continue; }
      if (se > najstarszy) continue; // luka w archiwum klubu (liga poza źródłem / brak gry) — nie zmyślamy
      if (!lataReal.length && archiwumObejmuje(f.woj, se) && pStart <= 6) continue; // IV liga / okręgówka są w źródle w całości — brak klubu = nie grał tam; nie zmyślamy
      // poz = poziom w sezonie se+1; losujemy, co wydarzyło się w sezonie se
      const n = poz >= 7 ? los.int(11, 14) : los.int(14, 16);
      const rr = los.f();
      let wynik: SezonHistorii["wynik"] = "utrzymanie", miejsce: number, pozSe = poz;
      if (rr < 0.13 && poz + 1 <= maxPoz) { pozSe = poz + 1; wynik = los.szansa(0.6) ? "mistrz" : "awans"; miejsce = wynik === "mistrz" ? 1 : 2; }
      else if (rr < 0.24 && poz - 1 >= 5) { pozSe = poz - 1; wynik = "spadek"; miejsce = n - los.int(0, 1); }
      else miejsce = los.int(3, n - 2);
      out.push({ sezon: se, liga: ogolnaNazwaLigi(s.ligi[pozSe - 1]?.nazwa, pozSe), miejsce, druzyn: n, wynik, zrodlo: "kronika" });
      poz = pozSe;
    }
  }
  return out.sort((a, b) => b.sezon - a.sezon);
}

/** Prawdziwe sezony klubu (archiwum) przed startem gry: rok → wpis. Wynik: awans/spadek z szczebla w sezonie następnym
 *  (archiwum), dla ostatniego sezonu — z szczebla klubu na starcie gry; „mistrz” = 1. miejsce w tabeli końcowej. */
export function sezonyArchiwum(k: Pick<Klub, "nazwa">, woj: string | undefined, startSezon: number, pStart?: number): Map<number, SezonHistorii> {
  const out = new Map<number, SezonHistorii>();
  for (const a of archiwumKlubu(k.nazwa, woj)) {
    if (a.rok >= startSezon) continue;
    let w: "A" | "S" | "U" | "" = a.wynik === "?" ? "" : a.wynik;
    // skok o więcej niż szczebel (wycofanie, fuzja, reforma) to nie zwykły awans/spadek — wynik zostaje nieznany
    if (a.wynik === "?" && pStart != null && a.rok === startSezon - 1 && Math.abs(pStart - a.poziom) <= 1) w = pStart < a.poziom ? "A" : pStart > a.poziom ? "S" : "U";
    const wynik: SezonHistorii["wynik"] = a.miejsce === 1 && (w === "A" || a.poziom === 1 || a.strefa === "awans") ? "mistrz" : w === "A" ? "awans" : w === "S" ? "spadek" : "utrzymanie";
    out.set(a.rok, { sezon: a.rok, liga: a.liga.replace(/^Klasa /, "klasa ").replace(/^Liga okręgowa$/, "liga okręgowa"), miejsce: a.miejsce, druzyn: a.druzyn, wynik, zrodlo: "archiwum",
      pkt: a.pkt, bz: a.bz, bs: a.bs, m: a.m, grupa: a.nazwaPelna, nazwaWTabeli: a.nazwaWTabeli, wynikPewny: w !== "" || a.miejsce === 1, poziom: a.poziom, tabela: a.grupa });
  }
  return out;
}

const dopArch = (l: string) => (/^liga okręgowa$/i.test(l) ? "ligi okręgowej" : dopLigi(l));
/** Wpis kalendarium dla prawdziwego sezonu: mistrzostwo, awans, spadek, 1. miejsce. */
function tekstSezonuArchiwum(x: SezonHistorii): string {
  const gr = x.tabela?.grupa ? ` (gr. ${x.tabela.grupa.replace(/\s*\((.+)\)$/, " – $1")})` : "";
  const bil = x.bz != null ? `, bramki ${x.bz}:${x.bs}` : "";
  if (x.wynik === "mistrz") return `Mistrzostwo ${dopArch(x.liga)}${gr} w sezonie ${sez(x.sezon)} — ${odm(x.pkt ?? 0, "punkt", "punkty", "punktów")}${bil}.`;
  if (x.wynik === "awans") return `Awans z ${dopArch(x.liga)}${gr} — ${x.miejsce}. miejsce w sezonie ${sez(x.sezon)}${x.pkt != null ? ` (${odm(x.pkt, "punkt", "punkty", "punktów")})` : ""}.`;
  if (x.wynik === "spadek") return `Spadek z ${dopArch(x.liga)}${gr} — ${x.miejsce}. miejsce na ${x.druzyn} drużyn w sezonie ${sez(x.sezon)}.`;
  return `1. miejsce w tabeli ${dopArch(x.liga)}${gr} w sezonie ${sez(x.sezon)}${x.pkt != null ? ` (${odm(x.pkt, "punkt", "punkty", "punktów")})` : ""}.`;
}

/** Rekordy klubu z archiwum prawdziwych tabel (najwyższe miejsce/szczebel, najwięcej punktów i goli w sezonie). */
export function rekordyArchiwum(lista: SezonHistorii[]): RekordKlubu[] {
  const r = lista.filter((x) => x.zrodlo === "archiwum");
  if (!r.length) return [];
  const out: RekordKlubu[] = [];
  const od = Math.min(...r.map((x) => x.sezon));
  const naj = [...r].sort((a, b) => (a.poziom ?? 9) - (b.poziom ?? 9) || a.miejsce - b.miejsce || b.sezon - a.sezon)[0];
  out.push({ etykieta: `Najlepszy wynik ligowy (archiwum od ${sez(od)})`, wartosc: `${naj.miejsce}. miejsce`, kto: `${naj.grupa ?? naj.liga}`, zrodlo: "archiwum" });
  const pk = r.filter((x) => x.pkt != null).sort((a, b) => b.pkt! - a.pkt! || b.sezon - a.sezon)[0];
  if (pk) out.push({ etykieta: "Najwięcej punktów w sezonie", wartosc: String(pk.pkt), kto: `${pk.grupa ?? pk.liga}${pk.m ? `, ${odm(pk.m, "mecz", "mecze", "meczów")}` : ""}`, zrodlo: "archiwum" });
  const gl = r.filter((x) => x.bz != null).sort((a, b) => b.bz! - a.bz! || b.sezon - a.sezon)[0];
  if (gl) out.push({ etykieta: "Najwięcej goli w sezonie", wartosc: String(gl.bz), kto: `${gl.grupa ?? gl.liga} (bilans ${gl.bz}:${gl.bs})`, zrodlo: "archiwum" });
  const bil = r.filter((x) => x.bz != null && x.bs != null).sort((a, b) => (b.bz! - b.bs!) - (a.bz! - a.bs!) || b.sezon - a.sezon)[0];
  if (bil && bil !== gl) out.push({ etykieta: "Najlepszy bilans bramek", wartosc: `${bil.bz! - bil.bs! > 0 ? "+" : ""}${bil.bz! - bil.bs!}`, kto: `${bil.grupa ?? bil.liga} (${bil.bz}:${bil.bs})`, zrodlo: "archiwum" });
  return out;
}

// Część stała historii (media, legendy, ludzie klubu, tradycje, sezony, puchary i rekordy z archiwum) zależy tylko od faktów
// klubu, ziarna świata, szczebla startowego, rozegranych sezonów (i dla klubu gracza — jego historii i kariery trenera),
// a nie od kolejki: liczona raz na taki zestaw danych. Co kolejkę przeliczane jest tylko to, co naprawdę się zmienia
// (rywalizacje z bilansem, rekordy obecnej kadry, rekord wygranej, trofea, wstęp) — treść identyczna jak przy pełnym liczeniu.
interface CzescStala { media: MediaKlubu; legendy: Legenda[]; postacie: Postac[]; tradycje: Tradycja[]; sezony: SezonHistorii[]; puchary: ReturnType<typeof pucharyKlubu>; rekordyArch: RekordKlubu[] }
const _stale = new WeakMap<object, Map<string, CzescStala>>();
function czescStala(s: StanGry, k: Klub, f: FaktyKlubu): CzescStala {
  const st = stanSwiata(s);
  const moj = k.id === s.mojKlub;
  const klucz = [st.ziarno, st.startSezon, k.id, k.poziom, poziomStartowy(s, k.id), s.sezon, JSON.stringify(st.meta.sez[k.id] ?? null), s.ligi.map((l) => l.nazwa).join("/"),
    JSON.stringify(f), moj ? JSON.stringify([s.historia ?? null, s.trenerKariera ?? null]) : ""].join("\u0001");
  let mapa = _stale.get(s);
  if (!mapa) { mapa = new Map(); _stale.set(s, mapa); }
  const z = mapa.get(klucz);
  if (z) return z;
  const media = mediaKlubu(s, f);
  const legendy = legendyKlubu(s, k, f);
  const postacie = postacieKlubu(s, k, f);
  const tradycje = tradycjeKlubu(s, k, f, legendy);
  const sezony = sezonyKlubu(s, k, f);
  const c: CzescStala = { media, legendy, postacie, tradycje, sezony, puchary: f.wlasny ? [] : pucharyKlubu(k.nazwa, f.woj), rekordyArch: rekordyArchiwum(sezony) };
  mapa.set(klucz, c);
  return c;
}

function generujHistorie(s: StanGry, k: Klub): HistoriaKlubu {
  const st = stanSwiata(s);
  const f = faktyKlubu(s, k);
  const { media, legendy, postacie, tradycje, sezony, puchary, rekordyArch } = czescStala(s, k, f);
  const los = new Los(st.ziarno, "historia", k.id);
  const rywalizacje = rywalizacjeKlubu(s, k, f);

  // ——— Kalendarium ———
  const kal: WpisKalendarium[] = [];
  if (f.zalozony) kal.push({ rok: f.zalozony, tekst: `Założenie klubu${f.pelnaNazwa ? ` (${f.pelnaNazwa})` : ""}.`, zrodlo: "fakt" });
  for (const l of legendy) kal.push({ rok: l.od, tekst: `Debiut ${dopOsoby(l.osoba)} (${l.tytul}).`, zrodlo: "kronika" });
  for (const x of sezony.filter((x) => x.zrodlo === "kronika" && x.wynik !== "utrzymanie")) kal.push({ rok: x.sezon + 1, tekst: x.wynik === "spadek" ? `Spadek z ${dopLigi(x.liga)} (sezon ${sez(x.sezon)}).` : x.wynik === "mistrz" ? `Mistrzostwo ${dopLigi(x.liga)} i awans (sezon ${sez(x.sezon)}).` : `Awans z ${dopLigi(x.liga)} z ${x.miejsce}. miejsca (sezon ${sez(x.sezon)}).`, zrodlo: "kronika" });
  if (!f.centralny) {
    const ile = los.int(1, 3);
    const zakres: [number, number] = [Math.max((f.zalozony ?? 1965) + 2, 1960), st.startSezon - 2];
    if (zakres[1] > zakres[0]) for (const a of los.kilka(ANEGDOTY, ile)) {
      const leg = legendy.length ? los.z(legendy) : null;
      const rok = leg ? los.int(leg.od, leg.do) : los.int(zakres[0], zakres[1]);
      const tekst = a.replace("{wynik}", `${los.int(1, 4)}:${los.int(0, 3)}`).replace("{nazwisko}", leg ? leg.osoba.nazwisko : nowaOsoba(los, `${k.id}:anegdota:${rok}`, { rokUr: rok - 25, woj: f.woj }).nazwisko);
      kal.push({ rok, tekst: tekst.charAt(0).toUpperCase() + tekst.slice(1) + ".", zrodlo: "kronika" });
    }
  }
  for (const x of sezony.filter((x) => x.zrodlo === "archiwum" && (x.wynik !== "utrzymanie" || x.miejsce === 1))) kal.push({ rok: x.sezon + 1, tekst: tekstSezonuArchiwum(x), zrodlo: "archiwum" });
  for (const p of puchary) if (p.rok < st.startSezon) kal.push({ rok: p.rok + 1, tekst: `Puchar Polski na szczeblu ${p.woj === "centralne" ? "centralnym" : "ZPN"} (sezon ${sez(p.rok)}) — w finale ${p.wynik.replace(/(\d+)-(\d+)/g, "$1:$2")} ${zKlubem(p.finalista)}.`, zrodlo: "archiwum" });
  for (const t of s.trofeaKlubow?.[k.id] ?? []) if (!t.juniorzy) kal.push({ rok: t.sezon + 1, tekst: `${t.nazwa} (${t.rozgrywki}).`, zrodlo: "gra" });
  for (const x of sezony.filter((x) => x.zrodlo === "gra" && x.wynik !== "utrzymanie")) kal.push({ rok: x.sezon + 1, tekst: `${x.wynik === "mistrz" ? `Mistrzostwo ${dopLigi(x.liga)}` : x.wynik === "awans" ? `Awans z ${dopLigi(x.liga)}` : `Spadek z ${dopLigi(x.liga)}`} — ${x.miejsce}. miejsce (sezon ${sez(x.sezon)}).`, zrodlo: "gra" });
  if (f.zalozony) {
    const lat = s.sezon - f.zalozony;
    const nast = Math.ceil((lat + 1) / 25) * 25;
    if (nast - lat <= 6) kal.push({ rok: f.zalozony + nast, tekst: `${nazwaRocznicy(nast)} klubu — jubileusz w przygotowaniu.`, zrodlo: "fakt" });
  }
  kal.sort((a, b) => a.rok - b.rok);
  const bylo = new Set<string>(); // pierwsze wystąpienie pary (rok, tekst) — jak findIndex, bez przeglądu kwadratowego
  const kalU = kal.filter((x) => { if (x.rok !== x.rok) return false; /* NaN: findIndex nie znajdował nawet siebie */ const kl = `${x.rok}\n${x.tekst}`; if (bylo.has(kl)) return false; bylo.add(kl); return true; });

  // ——— Rekordy ———
  const rekordy: RekordKlubu[] = [...rekordyArch];
  const rekM = legendy.find((l) => l.tytul === "rekordzista występów");
  const rekG = [...legendy].sort((a, b) => b.gole - a.gole)[0];
  if (rekM) rekordy.push({ etykieta: "Najwięcej występów", wartosc: String(rekM.mecze), kto: pelne(rekM.osoba), zrodlo: "kronika" });
  if (rekG && rekG.gole > 0) rekordy.push({ etykieta: "Najwięcej goli", wartosc: String(rekG.gole), kto: pelne(rekG.osoba), zrodlo: "kronika" });
  const rekW = rekordWygranej(s, k, f);
  if (rekW) rekordy.push({ etykieta: "Najwyższe zwycięstwo", wartosc: rekW.wynik, kto: rekW.kiedy, zrodlo: rekW.zrodlo });
  // aktualni zawodnicy: najwięcej meczów / goli w barwach klubu (fakty gry)
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => ({ z, d: dorobekWKlubie(z, k.nazwa) }));
  const najM = kadra.sort((a, b) => b.d.mecze - a.d.mecze)[0];
  if (najM && najM.d.mecze > 0) rekordy.push({ etykieta: "Najwięcej meczów w obecnej kadrze", wartosc: String(najM.d.mecze), kto: `${najM.z.imie} ${najM.z.nazwisko}`, zrodlo: "gra" });
  const najG = [...kadra].sort((a, b) => b.d.gole - a.d.gole)[0];
  if (najG && najG.d.gole > 0) rekordy.push({ etykieta: "Najwięcej goli w obecnej kadrze", wartosc: String(najG.d.gole), kto: `${najG.z.imie} ${najG.z.nazwisko}`, zrodlo: "gra" });

  // ——— Wstęp ———
  const wstep = wstepKlubu(los, f, legendy, rywalizacje);
  return { fakty: f, media, wstep, kalendarium: kalU, sezony, legendy, rekordy, rywalizacje, postacie, tradycje };
}

/** Rekord najwyższej wygranej: z gry (gdy padł) albo z kroniki (fikcja, bez nazwy rywala). */
export function rekordWygranej(s: StanGry, k: Klub, f = faktyKlubu(s, k)): { roznica: number; wynik: string; kiedy: string; zrodlo: Zrodlo } | null {
  const st = stanSwiata(s);
  const gra = st.meta.rek[k.id]?.[2];
  const graOpis = st.meta.rekW[k.id];
  let kron: { roznica: number; wynik: string; kiedy: string; zrodlo: Zrodlo } | null = null;
  if (!f.centralny && legendyKlubu(s, k, f).length) {
    const los = new Los(st.ziarno, "rekordW", k.id);
    const a = poziomStartowy(s, k.id) >= 7 ? los.int(8, 14) : los.int(6, 10), b = los.int(0, 1);
    const rok = los.int(Math.max((f.zalozony ?? 1965) + 3, 1960), st.startSezon - 2);
    kron = { roznica: a - b, wynik: `${a}:${b}`, kiedy: `mecz ligowy, sezon ${sez(rok)} (kronika gry)`, zrodlo: "kronika" };
  }
  if (gra && graOpis && (!kron || gra > kron.roznica)) return { roznica: gra, wynik: graOpis.split("|")[0], kiedy: graOpis.split("|")[1] ?? "", zrodlo: "gra" };
  return kron;
}

function wstepKlubu(los: Los, f: FaktyKlubu, legendy: Legenda[], ryw: Rywalizacja[]): string {
  const zd: string[] = [];
  const gdzie = f.typMiejscowosci === "wies" ? `z miejscowości ${f.miasto}` : `z miasta ${f.miasto}`;
  zd.push(`${f.nazwa}${f.przydomek ? ` („${f.przydomek}”)` : ""} — klub ${gdzie}${f.zalozony ? `, założony w ${f.zalozony} roku` : ""}. Obecnie: ${f.liga || f.ligaOgolna}.`);
  zd.push(`Mecze u siebie: ${f.stadion}${f.pojemnosc ? ` (${odm(f.pojemnosc, "miejsce", "miejsca", "miejsc")})` : ""}.`);
  if (legendy.length) zd.push(los.z([
    `Kronika gry pamięta ${legendy.length === 1 ? "jedną legendę" : odm(legendy.length, "legendę", "legendy", "legend")} — na czele ${zZe(narzOsoby(legendy[0].osoba))}${legendy[0].przydomek ? ` „${legendy[0].przydomek}”` : ""}.`,
    `Najstarsi kibice wciąż wspominają czasy, gdy w drużynie grał ${imieINazwisko(legendy[0].osoba)} (kronika gry).`,
  ]));
  if (ryw[0]) zd.push(`Najbardziej elektryzują mecze ${zKlubem(ryw[0].nazwa)} — ${ryw[0].etykieta}${ryw[0].km != null ? `, ${ryw[0].km} km` : ""}.`);
  return zd.join(" ");
}
