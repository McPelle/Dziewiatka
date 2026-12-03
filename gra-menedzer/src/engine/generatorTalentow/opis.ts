// Opis talentu: historia sprzed gry (od pierwszych treningów do akademii — deterministycznie z ziarna), profil, cechy
// mentalne, kategoria i statusy, wydarzenia z gry. Używane w biografii (generatorKarier → sekcja „Juniorzy”) i w UI akademii.
import { ETYKIETA_POZ } from "../../data/pozycje";
import { zpnGracza } from "../zpn";
import { wMiejscowosci } from "../generatorKarier/miejsca";
import type { Klub, StanGry, Zawodnik } from "../types";
import { indeksTalentow, losT, szkolaPodstawowa, wez, zakres } from "./pochodzenie";
import { cechyMentalne, mozliwaZmianaPozycji, opisProfilu, prognozaTrenera } from "./profil";
import { kategoriaRocznika, statusMlodego, uRocznika, KATEGORIE } from "./kategorie";
import { opisWpisu } from "./wydarzenia";
import { licznoscRocznika, rocznikKlubu, widocznosc, zostaloWRoczniku, zuzyciZRocznika } from "./roczniki";
import type { DzieckoRocznika, KategoriaWiekowa } from "./typy";

/** Historia sprzed wejścia do gry: [rok, tekst]. */
export function historiaTalentu(s: StanGry, z: Zawodnik): [number, string][] {
  const t = z.tal; if (!t) return [];
  const r = losT(t.x, "hist");
  const out: [number, string][] = [];
  const rok = (wiek: number) => t.r + wiek;
  const ix = indeksTalentow(s);
  const dom = t.m ? ix.poNazwie.get(t.m) : undefined;
  const sp = szkolaPodstawowa(s, dom, losT(t.x, "sp"));
  const a0 = t.k === "wies" ? zakres(r, 6, 9) : zakres(r, 5, 8);
  const sz = t.sz ?? "miejscowym klubie";
  const kl = t.kl;
  const start: Record<string, string> = {
    orlik: `Pierwsze treningi na orliku przy szkole (${sp}) — zajęcia prowadził animator, potem zapisał się do klubu ${sz}.`,
    uks: `Pierwsze treningi w ${sz} — klubie działającym przy szkole (${sp}).`,
    szkola: `Nauczyciel WF z ${sp.replace(/^Szkoła Podstawowa/, "podstawówki")} zauważył, że „ma nogę”, i wysłał go na trening do ${sz}.`,
    wies: `Zaczynał w ${sz}${t.m ? ` ${wMiejscowosci(t.m)}` : ""} — na treningi woził go tata, bo w wiosce grali wszyscy chłopcy.`,
    turniej: `Grał w szkolnej drużynie (${sp}); na turnieju gminnym wypatrzył go trener z ${sz}.`,
    polecenie: `Na podwórku i w szkole był najlepszy — trener szkolnej drużyny polecił go do ${sz}.`,
    brat: `Na pierwszy trening w ${sz} poszedł za starszym bratem — miał wtedy ${a0} lat i buty o dwa numery za duże.`,
    nabor: `Rodzice zapisali go na nabór${kl ? ` do akademii ${kl}` : ""} — z kilkudziesięciu dzieci przyjęto kilkanaście, w tym jego.`,
    skaut: `Grał w ${sz}; ${zakres(r, 0, 1) ? "skauci zwrócili na niego uwagę na turnieju rocznikowym" : "o chłopaku z dobrą techniką usłyszeli skauci"}.`,
  };
  out.push([rok(a0), start[t.k] ?? start.uks]);
  // profil w dzieciństwie
  if (t.rw === "w" && t.w0 >= 12) out.push([rok(zakres(r, 10, 12)), wez(r, ["W młodzikach przerastał rówieśników o głowę — strzelał po kilka goli na mecz.", "Jako młodzik grał rocznik wyżej — fizycznie nie odstawał od starszych.", "W orlikach był najszybszy w drużynie; rodzice rywali pytali o jego metrykę."])]);
  if (t.rw === "p" && t.w0 >= 13) out.push([rok(zakres(r, 12, 14)), wez(r, ["W trampkarzach często siedział na ławce — najmniejszy w drużynie, ale „z głową do gry”.", "Długo przegrywał pojedynki fizyczne; trener powtarzał, że jego czas przyjdzie później.", "Myślał o zmianie sportu — był niższy od kolegów o głowę."])]);
  // turniej
  if (t.w0 >= 11 && r() < 0.35 + (t.pr ? 0.4 : 0)) {
    const u = zakres(r, 10, 13);
    const nagroda = z.poz === "BR" ? "najlepszy bramkarz" : wez(r, ["król strzelców", "najlepszy zawodnik", "najlepszy zawodnik"]);
    const miejsce = wez(r, [t.m ?? "", s.kluby[s.mojKlub]?.miasto ?? "", t.m ?? ""]).trim() || "regionie";
    out.push([rok(u), `${nagroda[0].toUpperCase() + nagroda.slice(1)} turnieju ${wez(r, ["halowego", "rocznikowego", "gminnego", "mikołajkowego"])} ${wMiejscowosci(miejsce)} (${kategoriaRocznika(t.r + u - 1, t.r).nazwa.toLowerCase()}).`]);
  }
  // przejście do akademii klubu
  if (kl && t.k !== "nabor" && kl !== t.sz) {
    const aw = Math.min(t.w0, zakres(r, 10, 15));
    if (aw < t.w0 || t.s0 > rok(aw)) out.push([rok(aw), `Przeszedł do ${kl} (${kategoriaRocznika(t.r + aw, t.r).nazwa.toLowerCase()}).`]);
  }
  // wcześniejsza zmiana pozycji (gdy nie zaplanowano późniejszej)
  if (!t.zp && z.pozS && z.poz !== "BR" && r() < 0.15) {
    const dawna = mozliwaZmianaPozycji(z.pozS, r);
    if (dawna) out.push([rok(zakres(r, 11, Math.max(11, Math.min(14, t.w0)))), `Do tego czasu grał jako ${ETYKIETA_POZ[dawna].toLowerCase()} — trener przestawił go na pozycję: ${ETYKIETA_POZ[z.pozS].toLowerCase()}.`]);
  }
  if (z.poz === "BR" && r() < 0.4) out.push([rok(zakres(r, 8, 11)), wez(r, ["Na bramkę trafił przypadkiem — zastąpił chorego kolegę i już został między słupkami.", "Grał w polu, ale na treningach najchętniej bronił — w końcu trener dał mu rękawice."])]);
  // kontuzja wzrostowa
  if (t.w0 >= 13 && r() < 0.1) out.push([rok(zakres(r, 12, Math.min(15, t.w0))), "Kilka miesięcy przerwy — bóle kolan typowe dla szybko rosnących nastolatków."]);
  // kadra wojewódzka przed grą
  if (t.w0 >= 14 && z.potencjal >= 58 && r() < (t.pr ? 0.9 : 0.4)) out.push([rok(Math.min(t.w0, 14)), `Powołanie do kadry ${zpnGracza(s).dop} U-${uRocznika(t.r + 14 - 1, t.r)}.`]);
  if (t.pr) out.push([rok(zakres(r, 11, 13)), "O jego talencie mówiło się w całym powiecie — na mecze młodzików przyjeżdżali obserwatorzy."]);
  return out.filter(([y]) => y <= t.s0 && y - t.r <= t.w0).sort((a, b) => a[0] - b[0]);
}

/** Sekcja biografii „Juniorzy” dla talentu z akademii (zastępuje ogólną, gdy zawodnik ma kotwicę talentu). */
export function sekcjaTalentu(s: StanGry, z: Zawodnik): { klucz: string; ikona: string; tytul: string; tekst: string[] } | null {
  const t = z.tal; if (!t) return null;
  const tekst: string[] = [];
  for (const [y, h] of historiaTalentu(s, z)) tekst.push(`${y} — ${h}`);
  for (const w of t.e ?? []) tekst.push(opisWpisu(z, w));
  if (z.wiek <= 21) {
    tekst.push(`Profil rozwoju: ${opisProfilu(t)}.`);
    const m = cechyMentalne(s, z);
    if (m.length) tekst.push(`Głowa: ${m.map((c) => `${c.nazwa} — ${c.opis[0].toLowerCase()}${c.opis.slice(1)}`).join(" ")}`);
    if (t.zp && !t.e?.some((w) => w[1] === "zp")) tekst.push(`Trenerzy widzą go w przyszłości na innej pozycji: ${ETYKIETA_POZ[t.zp[0]].toLowerCase()}.`);
  }
  if (z.wiek <= 19) tekst.push(...statusMlodego(s, z).opis);
  if (t.pr) tekst.push("W klubie mówią o nim „perełka” — talent, jaki zdarza się raz na kilka roczników.");
  return { klucz: "juniorzy", ikona: "🧒", tytul: "Droga przez akademię", tekst };
}

// ——— Roczniki akademii (UI) ———
export interface WierszRocznika {
  rocznik: number;
  kategoria: KategoriaWiekowa;
  /** Wirtualny rocznik (najmłodsze kategorie): liczba dzieci i wyróżniający się. */
  dzieci?: number;
  wyroznieni?: { imie: string; nazwisko: string; poz: string; m: string; sz: string; uwaga: string; pr: boolean }[];
  /** Zawodnicy akademii w świecie gry (U-14 i starsi). */
  zawodnicy?: string[];
  wSwiecie?: number;
  trener?: string;
}

const UWAGI_W = ["fizycznie wyprzedza rówieśników", "najszybszy w roczniku", "strzela najwięcej goli"];
const UWAGI_P = ["drobny, ale świetnie czyta grę", "technika ponad wiek — czeka na siłę", "spokojny, dojrzewa powoli"];
const UWAGI_N = ["lewa noga jak u starszych", "nie boi się gry jeden na jeden", "zawsze chce piłkę", "dobrze gra głową jak na wiek", "pracowity, słucha trenera", "kapitan rocznika", "świetnie podaje"];
const UWAGI_BR = ["odważnie wychodzi do dośrodkowań", "świetny refleks", "dobrze gra nogami"];
const TRENERZY_IM = ["Paweł", "Tomasz", "Marcin", "Krzysztof", "Łukasz", "Piotr", "Michał", "Grzegorz", "Rafał", "Adam", "Bartosz", "Dariusz"];
const TRENERZY_NAZ = ["Wójcik", "Kamiński", "Lewandowski", "Zieliński", "Szymański", "Woźniak", "Dąbrowski", "Kozłowski", "Jankowski", "Mazur", "Krawczyk", "Piotrowski", "Grabowski", "Pawłowski", "Michalski", "Król", "Wieczorek", "Jabłoński"];

function uwaga(d: DzieckoRocznika, u: number): string {
  const r = losT(d.x, `uwaga${u}`);
  if (d.pr) return "„perełka” — wyróżnia się na tle całego regionu";
  if (d.poz === "BR") return wez(r, UWAGI_BR);
  return d.rw === "w" && u <= 14 ? wez(r, UWAGI_W) : d.rw === "p" ? wez(r, UWAGI_P) : wez(r, UWAGI_N);
}

/** Roczniki akademii klubu od U-19 do U-7: realni juniorzy (U-14+) i wirtualne roczniki dzieci (U-13 i młodsze). */
export function rocznikiAkademii(s: StanGry, k: Klub): WierszRocznika[] {
  const out: WierszRocznika[] = [];
  const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
  for (const kat of KATEGORIE) {
    const rocznik = s.sezon + 1 - kat.u;
    const rt = losT(haszR(`${k.nazwa}|${k.miasto}`, rocznik), "trener");
    const trener = `${wez(rt, TRENERZY_IM)} ${wez(rt, TRENERZY_NAZ)}`;
    if (kat.u >= 14) {
      const zaw = jun.filter((z) => (z.tal?.r ?? s.sezon - z.wiek) === rocznik || (!z.tal && s.sezon + 1 - (s.sezon - z.wiek) === kat.u)).sort((a, b) => b.potencjal - a.potencjal).map((z) => z.id);
      out.push({ rocznik, kategoria: kat, zawodnicy: zaw, wSwiecie: zuzyciZRocznika(s, k, rocznik).size, trener, dzieci: zostaloWRoczniku(k, kat.u) });
      continue;
    }
    const rok = rocznikKlubu(s, k, rocznik);
    const top = [...rok].sort((a, b) => widocznosc(b, kat.u) - widocznosc(a, kat.u)).slice(0, kat.u >= 10 ? 3 : 2);
    out.push({ rocznik, kategoria: kat, dzieci: Math.min(rok.length, zostaloWRoczniku(k, kat.u)), trener, wyroznieni: top.map((d) => ({ imie: d.imie, nazwisko: d.nazwisko, poz: d.poz, m: d.m, sz: d.sz, uwaga: uwaga(d, kat.u), pr: d.pr })) });
  }
  void licznoscRocznika;
  return out;
}
const haszR = (id: string, rocznik: number) => { let h = 2166136261; for (const c of `${id}|${rocznik}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Krótki opis talentu do karty/profilu (UI). */
export function kartaTalentu(s: StanGry, z: Zawodnik): { naglowek: string; linie: string[] } | null {
  const t = z.tal; if (!t) return null;
  const st = statusMlodego(s, z);
  const linie = [
    `${t.m ? `Z miejscowości ${t.m}` : "Wychowanek"}${t.sz ? `; zaczynał w: ${t.sz}` : ""}.`,
    `Profil: ${opisProfilu(t)}.`,
    `Trener akademii: ${prognozaTrenera(z)}`,
    ...cechyMentalne(s, z).map((c) => `${c.nazwa}: ${c.opis}`),
  ];
  return { naglowek: `${t.pr ? "💎 Perełka · " : ""}${st.kategoria.kod === "S" ? "Senior" : `${st.kategoria.nazwa} ${st.kategoria.kod}`} · rocznik ${st.rocznik}${st.mlodziezowiec ? " · młodzieżowiec" : ""}`, linie };
}
