// Sondaże wśród kibiców przed decyzjami klubu: ceny biletów i karnetów, nazwa stadionu (naming rights), herb, barwy
// i komplet strojów, nowy stadion / modernizacja (niżej: trybuna, oświetlenie, zaplecze), kontrowersyjny transfer.
// Wynik liczony z grup kibiców (segmenty.ts): każda grupa ma swoje preferencje (tradycja, ceny, sukces, nowoczesność,
// rodzina), głosuje z inną frekwencją, a niskie zaufanie zamienia część głosów w „głos protestu”. Deterministyczny z ziarna.
// Decyzja zgodna z wynikiem buduje zaufanie („klub słucha trybun”), wbrew wyraźnej większości — kosztuje tym więcej,
// im większa przewaga i frekwencja. Realia: w klubach-stowarzyszeniach herb i barwy są w statucie (zmiana = uchwała
// walnego zebrania członków), w spółkach — decyzja zarządu za zgodą właściciela; znak klubu zgłasza się w Urzędzie
// Patentowym RP; stadiony miejskie należą zwykle do gminy (MOSiR), więc nazwa i budowa idą przez radę miasta,
// konsultacje społeczne, a niżej — budżet obywatelski albo fundusz sołecki. Bilety na imprezy masowe są imienne
// (ustawa o bezpieczeństwie imprez masowych), więc klubowe ankiety w wyższych ligach przypina się do konta kibica.
import { rng, type Rng } from "../generatorWydarzen/los";
import { BILET } from "../swiat";
import { dopKlubu } from "../odmiana";
import type { Klub, StanGry, Zawodnik } from "../types";
import { odrzucOferte } from "../generatorSponsorow/negocjacje";
import { podpiszOferte } from "../generatorSponsorow";
import { generujOferte } from "../generatorSponsorow/oferty";
import { stanSponsoringu } from "../generatorSponsorow/stan";
import { klubRywalaZ, stanZaufania, zapisz, zmienZaufanie } from "./model";
import { bazaKibicow, segmentyKibicow, type Segment } from "./segmenty";
import type { OpcjaSondazu, Sondaz, TematSondazu, WynikGrupy } from "./typy";

const cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const proc = (x: number) => `${Math.round(x * 100)}%`;
const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL").replace(/,/g, " ")} zł`;

export const NAZWA_TEMATU: Record<TematSondazu, string> = {
  bilety: "Ceny biletów", karnety: "Karnety", naming: "Nazwa stadionu", herb: "Herb klubu", barwy: "Barwy i komplet strojów",
  stadion: "Stadion i infrastruktura", transfer: "Kontrowersyjny transfer",
};
export const IKONA_TEMATU: Record<TematSondazu, string> = { bilety: "🎟", karnety: "🎫", naming: "🏟", herb: "🛡", barwy: "🎨", stadion: "🏗", transfer: "🔁" };
/** Waga tematu w reakcji na decyzję wbrew sondażowi (tożsamość boli bardziej niż cennik). */
const WAGA: Record<TematSondazu, number> = { bilety: 0.9, karnety: 0.7, naming: 1.2, herb: 1.4, barwy: 1.0, stadion: 0.9, transfer: 1.2 };
/** Ile sezonów wynik „obowiązuje” (np. zgoda na nazwę stadionu). */
const WAZNOSC: Record<TematSondazu, number> = { bilety: 0, karnety: 0, naming: 2, herb: 3, barwy: 1, stadion: 2, transfer: 0 };

const mojKlub = (s: StanGry): Klub => s.kluby[s.mojKlub];
const wieku = (s: StanGry, k: Klub) => (k.zalozony ? s.sezon - k.zalozony : 0);

/** Kanał głosowania wg szczebla i modelu klubu. */
export function kanalSondazu(s: StanGry, k: Klub, temat: TematSondazu): string {
  if (k.wlasciciel === "stowarzyszenie" && (temat === "herb" || temat === "barwy")) return "głosowanie członków stowarzyszenia przed walnym zebraniem — zmiana statutu wymaga uchwały walnego";
  if (k.poziom <= 2) return "ankieta w aplikacji klubowej i na stronie, jeden głos na konto kibica";
  if (k.poziom <= 4) return "ankieta na stronie klubu i karty do głosowania przy kasach w dniu meczu";
  if (k.poziom <= 6) return "ankieta na stronie klubu i w klubowej grupie kibiców, karty przy wejściu na mecz";
  return k.poziom >= 8 ? "kartki do urny w klubowym barze i głosowanie na zebraniu w świetlicy" : "kartki do urny przy bufecie i ankieta w klubowej grupie w komunikatorze";
}

// ——— Tematy: pytania i opcje (pierwsza opcja = „zgoda na ruch klubu”) ———

export function przygotujTemat(s: StanGry, temat: TematSondazu, r: Rng, dane: Record<string, string | number> = {}): { pytanie: string; opcje: OpcjaSondazu[]; dane: Record<string, string | number> } {
  const k = mojKlub(s); const p = k.poziom;
  switch (temat) {
    case "bilety": {
      const x = Number(dane.x ?? r.wybierz([10, 15, 20]));
      const bilet = Math.round(BILET[cl(p, 1, BILET.length) - 1] * (s.cenaBiletu ?? 1));
      return { dane: { ...dane, x }, pytanie: `Zarząd rozważa podwyżkę cen biletów o ${x}% (normalny dziś ok. ${bilet} zł). Co o tym myślisz?`, opcje: [
        { id: "podwyzka", t: `Tak — podwyżka o ${x}%`, opis: "więcej na wzmocnienia i stadion" },
        { id: "rodzinne", t: "Tylko normalne — ulgowe i rodzinne bez zmian", opis: `podwyżka o ok. ${Math.round(x / 2)}% średnio` },
        { id: "bez", t: "Ceny bez zmian" },
        { id: "obnizka", t: "Obniżka — pełne trybuny ważniejsze", opis: "ok. −10%" },
      ] };
    }
    case "karnety": {
      const x = Number(dane.x ?? r.wybierz([8, 10, 15]));
      return { dane: { ...dane, x }, pytanie: `Karnety na ${s.okres?.rodzaj === "zima" ? "rundę wiosenną" : "nowy sezon"}: jaki pakiet powinien przygotować klub?`, opcje: [
        { id: "drozej", t: `Karnet droższy o ${x}%, z pierwszeństwem na mecze pucharowe i wyjazdy` },
        { id: "mlodziez", t: "Tańszy karnet młodzieżowy (do 26 lat) i rodzinny" },
        { id: "raty", t: "Karnet w ratach (2–3 płatności), cena bez zmian" },
        { id: "bez", t: "Wszystko jak w zeszłym sezonie" },
      ] };
    }
    case "naming": {
      const firma = String(dane.firma ?? "Partner");
      const kw = Number(dane.kwota ?? 0);
      const stad = k.stadion || "stadion";
      return { dane, pytanie: `Firma ${firma} chce kupić prawa do nazwy obiektu „${stad}”${kw ? ` (${zl(kw)} za sezon)` : ""}. Czy klub powinien się zgodzić?`, opcje: [
        { id: "tak", t: `Tak — „${firma} Arena”, pieniądze na rozwój` },
        { id: "podwojna", t: `Tak, ale z tradycyjnym członem nazwy`, opis: "sponsor zapłaci mniej" },
        { id: "nie", t: "Nie — nazwa stadionu nie jest na sprzedaż" },
      ] };
    }
    case "herb": {
      const jub = wieku(s, k) > 0 && wieku(s, k) % 25 === 0;
      return { dane: { ...dane, jub: jub ? 1 : 0 }, pytanie: `${jub ? `Na ${wieku(s, k)}-lecie klubu` : "Przed nowym sezonem"} zarząd chce odświeżyć herb (strona, media, gadżety). Który kierunek?`, opcje: [
        { id: "nowy", t: "Nowy, nowoczesny znak" },
        { id: "lifting", t: "Lifting — te same symbole, czystsza kreska" },
        { id: "retro", t: "Powrót do historycznego herbu" },
        { id: "bez", t: "Bez zmian — herbu się nie rusza" },
      ] };
    }
    case "barwy": {
      const kolor = String(dane.kolor ?? r.wybierz(["grafitowy", "turkusowy", "pomarańczowy", "fioletowy", "seledynowy"]));
      return { dane: { ...dane, kolor }, pytanie: `Producent strojów proponuje trzeci komplet w kolorze ${kolor}m — spoza barw klubu. Co na to kibice?`, opcje: [
        { id: "tak", t: `Tak — ${kolor} komplet, coś nowego` },
        { id: "barwy", t: "Tylko w barwach klubowych" },
        { id: "retro", t: "Komplet retro z dawnych lat zamiast nowości" },
      ] };
    }
    case "stadion": {
      if (p >= 6) return { dane, pytanie: "Gmina pyta, na co przeznaczyć pieniądze z budżetu obywatelskiego / funduszu sołeckiego na boisko. Co jest najważniejsze?", opcje: [
        { id: "trybuna", t: "Nowa zadaszona trybuna" },
        { id: "oswietlenie", t: "Oświetlenie — treningi i mecze wieczorem" },
        { id: "zaplecze", t: "Szatnie, prysznice i sanitariaty" },
        { id: "nie", t: "Najpierw drużyna — sprzęt i wyjazdy" },
      ] };
      return { dane, pytanie: `Miasto analizuje przyszłość stadionu (${k.pojemnosc.toLocaleString("pl-PL").replace(/,/g, " ")} miejsc). Którą drogę poprzesz w konsultacjach?`, opcje: [
        { id: "nowy", t: "Nowy stadion na obrzeżach — więcej miejsc i parking" },
        { id: "modern", t: "Modernizacja w obecnym, historycznym miejscu" },
        { id: "etap", t: "Etapami: najpierw dach i sanitariaty" },
        { id: "nie", t: "Nie teraz — najpierw drużyna" },
      ] };
    }
    case "transfer": {
      const z = s.zawodnicy[String(dane.zawodnik ?? "")];
      const nazw = z ? `${z.imie} ${z.nazwisko}` : String(dane.nazwisko ?? "zawodnik");
      const skad = String(dane.rywal ?? "klubu rywala");
      return { dane: { ...dane, nazwisko: nazw }, pytanie: `Klub rozmawia z ${nazw} (${z?.poz ?? ""}${z ? `, ${Math.round(z.umiej)} OVR` : ""}) z ${dopKlubu(skad)}. Czy chcesz go w swoich barwach?`, opcje: [
        { id: "tak", t: "Tak — liczy się jakość" },
        { id: "nie", t: "Nie — nie z tamtej strony" },
      ] };
    }
  }
}

// ——— Preferencje grup ———

function uzytecznosc(s: StanGry, temat: TematSondazu, op: string, g: Segment, ctx: { zauf: number; tabela: number; kasaMinus: boolean; jakosc: number; jub: boolean; p: number }): number {
  const prot = (50 - ctx.zauf) / 100; // niskie zaufanie: głos protestu przeciw ruchom zarządu
  const { T, C, S, N, R } = g;
  switch (temat) {
    case "bilety":
      return op === "podwyzka" ? S * 0.5 + (ctx.zauf - 50) / 70 + ctx.tabela * 0.4 - C * 1.4 - 0.15
        : op === "rodzinne" ? 0.25 + R * 0.35 + (1 - C) * 0.2 + ctx.tabela * 0.2
        : op === "bez" ? 0.45 + C * 0.35 + T * 0.15 + prot * 0.5
        : C * 0.95 - S * 0.15 + prot * 0.6 - (ctx.kasaMinus ? 0.25 : 0) - 0.1;
    case "karnety":
      return op === "drozej" ? S * 0.6 + T * 0.2 - C * 1.2 + (ctx.zauf - 50) / 70 + ctx.tabela * 0.3
        : op === "mlodziez" ? 0.3 + R * 0.45 + N * 0.15
        : op === "raty" ? 0.25 + C * 0.5
        : 0.4 + T * 0.2 + prot * 0.4;
    case "naming":
      return op === "tak" ? N * 0.9 + S * 0.35 - T * 1.35 + (ctx.kasaMinus ? 0.45 : 0) - prot * 0.4
        : op === "podwojna" ? 0.3 + N * 0.25 + (1 - T) * 0.2 + (ctx.kasaMinus ? 0.25 : 0)
        : T * 1.2 + prot * 0.5 - N * 0.25;
    case "herb":
      return op === "nowy" ? N * 1.0 - T * 1.6 - 0.15 - prot * 0.4
        : op === "lifting" ? 0.35 + N * 0.35 - T * 0.3
        : op === "retro" ? T * 0.85 + (ctx.jub ? 0.35 : 0) + 0.05
        : T * 0.75 + 0.1 + prot * 0.5;
    case "barwy":
      return op === "tak" ? N * 0.95 - T * 1.35 + 0.05 - prot * 0.3
        : op === "barwy" ? T * 1.0 + 0.15 + prot * 0.3
        : T * 0.6 + 0.25;
    case "stadion":
      if (ctx.p >= 6) return op === "trybuna" ? 0.35 + T * 0.2 + R * 0.2 : op === "oswietlenie" ? 0.3 + S * 0.35 + N * 0.15 : op === "zaplecze" ? 0.3 + R * 0.25 + C * 0.1 : S * 0.45 + 0.05 + prot * 0.3;
      return op === "nowy" ? N * 0.85 + S * 0.25 - T * 0.7
        : op === "modern" ? T * 0.65 + 0.3
        : op === "etap" ? C * 0.35 + R * 0.35 + 0.2
        : S * 0.45 - 0.05 + (ctx.kasaMinus ? 0.4 : 0) + prot * 0.4;
    case "transfer":
      return op === "tak" ? S * 1.1 + (1 - T) * 0.35 + ctx.jakosc * 0.6 - 0.45 - (g.id === "mlyn" ? 0.7 : 0)
        : T * 1.15 + (g.id === "mlyn" ? 0.6 : 0) + prot * 0.3 - ctx.jakosc * 0.2;
  }
}

/** Liczy wynik sondażu (mutuje `p`): głosy, frekwencja, wynik ogólny i grup. */
export function policzSondaz(s: StanGry, p: Sondaz): void {
  const k = mojKlub(s);
  const st = stanZaufania(s);
  const r = rng(`sondaz|${s.mojKlub}|${p.id}|${p.start}`);
  const zauf = s.zaufanieKibicow ?? 60;
  const tabela = (st.skladniki.find((x) => x.kat === "tabela")?.v ?? 0) / 26;
  const z: Zawodnik | undefined = p.dane?.zawodnik ? s.zawodnicy[String(p.dane.zawodnik)] : undefined;
  const top = k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 11);
  const sr = top.reduce((a, b) => a + b, 0) / Math.max(1, top.length);
  const ctx = { zauf, tabela, kasaMinus: k.kasa < 0, jakosc: z ? cl((z.umiej - sr) / 8 + 0.5, 0, 1) : 0.5, jub: !!p.dane?.jub, p: k.poziom };
  const seg = segmentyKibicow(s, k);
  const zainteresowanie = { bilety: 1, karnety: 0.8, naming: 1.3, herb: 1.4, barwy: 1.0, stadion: 1.1, transfer: 1.25 }[p.temat];
  const baza = bazaKibicow(k);
  const wynik: Record<string, number> = {}; for (const o of p.opcje) wynik[o.id] = 0;
  const grupy: WynikGrupy[] = [];
  let suma = 0;
  for (const g of seg) {
    const u = p.opcje.map((o) => uzytecznosc(s, p.temat, o.id, g, ctx) + (r.f() - 0.5) * 0.16);
    const mx = Math.max(...u); const e = u.map((x) => Math.exp((x - mx) / 0.3)); const se = e.reduce((a, b) => a + b, 0);
    const frekw = cl(g.frekw * (0.6 + zauf / 250 + Math.abs(zauf - 55) / 200) * zainteresowanie, 0.02, 0.95);
    const glosy = Math.max(0, Math.round(baza * g.udzial * frekw * (0.85 + r.f() * 0.3)));
    const pref: Record<string, number> = {};
    p.opcje.forEach((o, i) => { pref[o.id] = e[i] / se; wynik[o.id] += pref[o.id] * glosy; });
    grupy.push({ g: g.nazwa, udzial: g.udzial, glosy, pref });
    suma += glosy;
  }
  suma = Math.max(1, suma);
  for (const o of p.opcje) wynik[o.id] /= suma;
  const kol = [...p.opcje].sort((a, b) => wynik[b.id] - wynik[a.id]);
  p.wynik = wynik; p.grupy = grupy; p.glosy = suma; p.frekw = suma / Math.max(1, baza);
  p.zwyciezca = kol[0].id; p.przewaga = wynik[kol[0].id] - (wynik[kol[1]?.id] ?? 0);
  void st;
}

/** Tekst wyników (wiadomość i karta decyzji). */
export function opisWynikow(s: StanGry, p: Sondaz): string {
  if (!p.wynik) return "";
  const kol = [...p.opcje].sort((a, b) => (p.wynik![b.id] ?? 0) - (p.wynik![a.id] ?? 0));
  const linie = kol.map((o) => `${proc(p.wynik![o.id])} — ${o.t}`).join("; ");
  const gr = (p.grupy ?? []).filter((g) => g.glosy >= 3).sort((a, b) => b.glosy - a.glosy).slice(0, 4).map((g) => {
    const naj = Object.entries(g.pref).sort((a, b) => b[1] - a[1])[0];
    const op = p.opcje.find((o) => o.id === naj[0]);
    return `${g.g.toLowerCase()}: ${proc(naj[1])} „${(op?.t ?? "").split(" — ")[0].replace(/^Tak, ale/, "tak, ale")}”`;
  }).join("; ");
  const wyrazny = (p.przewaga ?? 0) >= 0.2 ? "wyraźna większość" : (p.przewaga ?? 0) >= 0.08 ? "przewaga" : "niemal remis";
  return `Głosów: ${(p.glosy ?? 0).toLocaleString("pl-PL").replace(/,/g, " ")} (${p.kanal}). Wyniki: ${linie}. ${wyrazny[0].toUpperCase() + wyrazny.slice(1)}. Grupy: ${gr}.`;
}

// ——— Tworzenie, wyniki, decyzja ———

export function nowySondaz(s: StanGry, temat: TematSondazu, dane: Record<string, string | number> = {}): Sondaz {
  const st = stanZaufania(s); const k = mojKlub(s);
  st.licznik++;
  const r = rng(`sondaz-nowy|${s.mojKlub}|${s.sezon}|${st.licznik}|${temat}`);
  const t = przygotujTemat(s, temat, r, dane);
  const dzien = s.licznikDni ?? 0;
  const dni = k.poziom <= 4 ? r.int(4, 6) : r.int(5, 9); // niżej: do najbliższego meczu / zebrania
  const p: Sondaz = { id: `S${s.sezon}-${st.licznik}`, temat, pytanie: t.pytanie, opcje: t.opcje, kanal: kanalSondazu(s, k, temat), start: dzien, koniec: dzien + dni, sezon: s.sezon, dane: t.dane };
  st.sondaze.unshift(p); if (st.sondaze.length > 16) st.sondaze.length = 16;
  if (!dane.szkic) zapisz(s, st, 0, "sondaz", `Sondaż: ${NAZWA_TEMATU[temat].toLowerCase()} — głosowanie trwa`);
  return p;
}

export function sondaz(s: StanGry, id: string): Sondaz | undefined { return stanZaufania(s).sondaze.find((x) => x.id === id); }

/** Stosuje decyzję klubu po sondażu (lub bez niego, gdy `p.wynik` brak). Zwraca opis skutków. */
export function zastosujDecyzje(s: StanGry, p: Sondaz, opcja: string): string {
  const k = mojKlub(s); const st = stanZaufania(s);
  p.decyzja = opcja;
  const op = p.opcje.find((o) => o.id === opcja) ?? p.opcje[0];
  const out: string[] = [];
  // reakcja na samo „wysłuchanie” trybun
  if (p.wynik && p.zwyciezca) {
    p.zgodna = opcja === p.zwyciezca || (p.wynik[opcja] ?? 0) >= (p.wynik[p.zwyciezca] ?? 0) - 0.03;
    const frekwF = cl(0.7 + (p.frekw ?? 0.1) * 2, 0.7, 1.3);
    // „sondażoza”: kolejne ankiety w krótkim czasie cieszą coraz mniej, a przy nadmiarze męczą trybuny
    const dz = s.licznikDni ?? 0;
    const ile = st.sondaze.filter((x) => x !== p && x.wynik && x.decyzja && dz - x.koniec < 60).length;
    if (p.zgodna) {
      const ef = zmienZaufanie(s, (1.5 * WAGA[p.temat]) / (1 + 0.7 * ile), "sondaz", `${NAZWA_TEMATU[p.temat]}: decyzja zgodna z sondażem`);
      st.pamiec.sondaze = cl(st.pamiec.sondaze + 1.5 / (1 + ile), -8, 5);
      out.push(`Decyzja zgodna z głosem kibiców — „klub nas słucha” (${ef >= 0 ? "+" : "−"}${Math.abs(ef).toFixed(1).replace(".", ",")}).`);
      if (ile >= 3) { zmienZaufanie(s, -1, "sondaz", "za dużo ankiet — „ile można pytać, decydujcie”"); out.push("Część kibiców narzeka na kolejną ankietę: „od decyzji jest zarząd”."); }
    } else {
      const roznica = (p.wynik[p.zwyciezca] ?? 0) - (p.wynik[opcja] ?? 0);
      const d = -Math.min(10, (2 + roznica * 9) * WAGA[p.temat] * frekwF);
      st.pamiec.sondaze = cl(st.pamiec.sondaze - 2 - roznica * 5, -8, 6);
      zmienZaufanie(s, d, "sondaz", `${NAZWA_TEMATU[p.temat]}: decyzja WBREW sondażowi (${proc(p.wynik[p.zwyciezca])} było za inną opcją)`, true);
      out.push(`Decyzja wbrew sondażowi — ${roznica >= 0.25 ? "na trybunach zawisł transparent „Po co pytaliście?”" : "w sieci i na trybunach pomruk niezadowolenia"} (zaufanie ${Math.round(d)}).`);
    }
    p.wazneDo = p.sezon + WAZNOSC[p.temat];
  } else if (WAGA[p.temat] >= 1 && opcja !== "bez" && opcja !== "nie" && opcja !== "barwy") {
    const d = -1.5 * WAGA[p.temat];
    zmienZaufanie(s, d, "zarzad", `${NAZWA_TEMATU[p.temat]}: decyzja bez pytania kibiców`);
    out.push("Kibice dowiedzieli się z komunikatu — bez konsultacji.");
  }
  // skutki w grze
  const x = Number(p.dane?.x ?? 10) / 100;
  const st0 = stanZaufania(s);
  switch (p.temat) {
    case "bilety": {
      const c = s.cenaBiletu ?? 1;
      const nc = opcja === "podwyzka" ? c + x : opcja === "rodzinne" ? c + x / 2 : opcja === "obnizka" ? c - 0.1 : c;
      s.cenaBiletu = Math.round(cl(nc, 0.7, 1.7) * 100) / 100; st0.cena = s.cenaBiletu; // równowaga liczy nowy poziom; bez podwójnego wstrząsu
      if (opcja === "rodzinne") out.push("Ulgowe (dzieci, młodzież szkolna, seniorzy) i bilet rodzinny bez zmian; Karta Dużej Rodziny nadal honorowana.");
      out.push(opcja === "bez" ? "Ceny biletów bez zmian." : `Nowa cena biletów: ×${s.cenaBiletu.toFixed(2).replace(".", ",")} ceny bazowej (od najbliższego meczu u siebie).`);
      break;
    }
    case "karnety": {
      const kar = s.karnety ?? 0; const p0 = k.poziom;
      const domowe = Math.ceil((s.ligi[p0 - 1]?.terminarz.length ?? 30) / 2);
      const wplyw = Math.round(kar * k.pojemnosc * BILET[cl(p0, 1, BILET.length) - 1] * (s.cenaBiletu ?? 1) * domowe * 0.8);
      if (opcja === "drozej") { const kw = Math.round(wplyw * x * 0.8 / 100) * 100; k.kasa += kw; s.karnety = cl(kar - 0.02, 0, 0.5); out.push(`Karnety droższe — dodatkowo ok. ${zl(kw)}, ale część karnetowiczów rezygnuje.`); }
      else if (opcja === "mlodziez") { const kw = Math.round(wplyw * 0.06 / 100) * 100; k.kasa -= kw; s.karnety = cl(kar + 0.03, 0, 0.5); out.push(`Karnet młodzieżowy i rodzinny — więcej młodych na trybunach (koszt ulgi ok. ${zl(kw)}).`); }
      else if (opcja === "raty") { s.karnety = cl(kar + 0.02, 0, 0.5); out.push("Karnet w ratach — więcej osób stać na cały sezon."); }
      else out.push("Karnety jak w zeszłym sezonie.");
      st0.karnety = s.karnety ?? 0;
      break;
    }
    case "naming": out.push(...hakNaming(s, p, opcja)); break;
    case "herb":
      if (opcja === "bez") out.push("Herb zostaje bez zmian.");
      else {
        st.pamiec.zarzad += opcja === "retro" ? 1.5 : opcja === "lifting" ? 0.5 : -1;
        out.push(`${op.t}. ${k.wlasciciel === "stowarzyszenie" ? "Projekt trafi pod obrady walnego zebrania członków (herb jest w statucie)." : "Zarząd zleca projekt; nowy znak klub zgłosi w Urzędzie Patentowym RP."}${opcja === "retro" ? " Sklep kibica szykuje kolekcję retro." : ""}`);
      }
      break;
    case "barwy":
      out.push(opcja === "tak" ? "Trzeci komplet w nowym kolorze — producent szyje pierwszą serię." : opcja === "retro" ? "Komplet retro na mecze specjalne — w sklepie kibica przedsprzedaż." : "Stroje tylko w barwach klubowych.");
      break;
    case "stadion":
      if (opcja === "nie") out.push("Klub nie zabiega teraz o inwestycję — pieniądze idą na drużynę.");
      else { st.pamiec.zarzad += 1.5; out.push(`Stanowisko klubu w konsultacjach: ${op.t.toLowerCase()}. ${k.poziom >= 6 ? "Wniosek trafia do gminy (budżet obywatelski / fundusz sołecki)." : "Decyzję i finansowanie podejmie rada miasta — klub może też ruszyć z budową sam (zakładka Budowy)."}`); }
      break;
    case "transfer":
      out.push(opcja === "tak" ? "Klub nie rezygnuje z rozmów — przy podpisie kibice „wiedzą, że pytano”." : "Klub zapowiada, że nie sprowadzi zawodnika z tamtego obozu.");
      break;
  }
  return out.join(" ");
}

/** Naming: oferta z generatora sponsorów — podpis (z tradycyjnym członem: niższa kwota) albo odrzucenie. */
function hakNaming(s: StanGry, p: Sondaz, opcja: string): string[] {
  const id = String(p.dane?.oferta ?? "");
  const of = id ? stanSponsoringu(s).oferty.find((x) => x.id === id && (x.status === "otwarta" || x.status === "kontra")) : undefined;
  if (!of) return [opcja === "nie" ? "Nazwa stadionu zostaje." : "Oferta sponsora wygasła — klub poszuka partnera na nazwę stadionu (zakładka Sponsorzy)."];
  if (opcja === "nie") { odrzucOferte(s, id); return [`Oferta ${of.sponsor.nazwa} odrzucona — nazwa stadionu zostaje.`]; }
  if (opcja === "podwojna") { of.sponsor.wartosc = Math.round(of.sponsor.wartosc * 0.85 / 100) * 100; }
  const b = podpiszOferte(s, id);
  return [b ? `Nie udało się podpisać: ${b}` : opcja === "podwojna" ? `Umowa z ${of.sponsor.nazwa} podpisana — w nazwie zostaje tradycyjny człon (kwota ${zl(of.sponsor.wartosc)}/sezon, −15%).` : `Umowa z ${of.sponsor.nazwa} podpisana (${zl(of.sponsor.wartosc)}/sezon).`];
}

/** Oferta naming rights do sondażu: otwarta z generatora sponsorów albo nowa (generujOferte) dopisana do ofert klubu. */
export function ofertaNaming(s: StanGry): { oferta: string; firma: string; kwota: number } | null {
  const st = stanSponsoringu(s);
  let of = st.oferty.find((x) => x.sponsor.typ === "stadionowy" && (x.status === "otwarta" || x.status === "kontra"));
  if (!of) {
    try { of = generujOferte(s, "stadionowy", `sondaz|${s.licznikDni ?? 0}`); } catch { return null; }
    if (!of || of.blokada) return null;
    of.wazna = Math.max(of.wazna, (s.licznikDni ?? 0) + 30);
    st.oferty.unshift(of);
  }
  return { oferta: of.id, firma: of.sponsor.nazwa, kwota: of.sponsor.wartosc };
}

// ——— Dostępność tematów (UI i reżyser) ———

export interface TematDostepny { temat: TematSondazu; ok: boolean; powod?: string; dane?: Record<string, string | number> }

/** Kandydat do „kontrowersyjnego transferu”: negocjacje lub obserwowani z klubu rywala. */
export function kandydatRywala(s: StanGry): { z: Zawodnik; rywal: string } | null {
  const k = mojKlub(s);
  const ids = [...(s.negocjacje ?? []).map((n) => (n as { zawodnikId?: string }).zawodnikId), ...(s.obserwowani ?? [])].filter(Boolean) as string[];
  for (const id of ids) {
    const z = s.zawodnicy[id]; if (!z || z.klubId === k.id) continue;
    const ryw = z.klubId ? s.kluby[z.klubId] : undefined;
    if (ryw) {
      const zKar = klubRywalaZ(s, k, { ...z, kariera: [...(z.kariera ?? []), { klub: ryw.nazwa } as never] });
      if (zKar) return { z, rywal: zKar };
    }
  }
  return null;
}

export function tematyDostepne(s: StanGry): TematDostepny[] {
  const st = stanZaufania(s); const k = mojKlub(s);
  const aktywny = (t: TematSondazu) => st.sondaze.some((x) => x.temat === t && !x.decyzja);
  const niedawno = (t: TematSondazu, sez: number) => st.sondaze.some((x) => x.temat === t && x.decyzja && s.sezon - x.sezon < sez);
  const out: TematDostepny[] = [];
  const dodaj = (temat: TematSondazu, ok: boolean, powod?: string, dane?: Record<string, string | number>) =>
    out.push({ temat, ok: ok && !aktywny(temat), powod: aktywny(temat) ? "głosowanie trwa" : powod, dane });
  dodaj("bilety", true);
  dodaj("karnety", !!s.okres, s.okres ? undefined : "karnety sprzedaje się przed rundą (okres przygotowawczy)");
  dodaj("naming", k.poziom <= 6 && !(s.sponsorzy ?? []).some((x) => x.typ === "stadionowy"), k.poziom > 6 ? "na tym szczeblu nikt nie kupi nazwy boiska" : "stadion ma już sponsora w nazwie");
  dodaj("herb", !niedawno("herb", 3), "herb był niedawno tematem — kibice nie chcą wracać do sprawy");
  dodaj("barwy", !niedawno("barwy", 1), "w tym sezonie już pytano o stroje");
  dodaj("stadion", !niedawno("stadion", 2), "konsultacje w sprawie stadionu były niedawno");
  const kand = kandydatRywala(s);
  dodaj("transfer", !!kand, "brak rozmów z zawodnikiem z klubu rywala (negocjacje lub obserwowani)", kand ? { zawodnik: kand.z.id, rywal: kand.rywal } : undefined);
  return out;
}

export function wielkoscBazy(s: StanGry): number { return bazaKibicow(mojKlub(s)); }
