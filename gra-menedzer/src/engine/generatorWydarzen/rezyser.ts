// „Reżyser” (storyteller): śledzi napięcie i nudę kariery, codziennie decyduje, czy i co się wydarzy, prowadzi
// wieloetapowe łańcuchy z decyzjami gracza, pamięcią i cooldownami. Deterministyczny z ziarna (sezon, dzień, licznik).
import type { StanGry } from "../types";
import { zapiszMoment } from "../dziennik";
import { dataGry } from "../extranet";
import { kontekst } from "./kontekst";
import { rng } from "./los";
import { SZABLONY } from "./szablony";
import { dataTxt } from "./teksty";
import { kronikaSwiata } from "./wiesci";
import type { Decyzja, Kontekst, Lancuch, StanRezysera, Szablon, WynikEtapu } from "./typy";
import { zKlubem } from "../odmiana";
import { czTer } from "../audyt2026/rodzaj";
import { przytnijSkrzynke } from "../skrzynka";

type Z = StanGry & { rezyser?: StanRezysera };
export const MAX_DECYZJI = 2;

/** Stan reżysera (tworzony leniwie — stare zapisy go nie mają). */
export function stanRezysera(s: StanGry): StanRezysera {
  const x = s as Z;
  if (!x.rezyser || x.rezyser.wersja !== 1) x.rezyser = { wersja: 1, napiecie: 20, ostatniDzien: -1, ostatnieWydarzenie: s.licznikDni ?? 0, licznik: 0, cooldown: {}, pamiec: {}, aktywne: [], historia: [] };
  const r = x.rezyser; r.cooldown ??= {}; r.pamiec ??= {}; r.aktywne ??= []; r.historia ??= [];
  return r;
}
const szablon = (id: string): Szablon | undefined => SZABLONY.find((t) => t.id === id);
/** Podsłuch wiadomości reżysera (testy, statystyki) — nie zapisuje się w stanie gry. */
export const sluchaczeWiadomosci: ((tekst: string, s: StanGry) => void)[] = [];
const wiad = (s: StanGry, t: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); przytnijSkrzynke(s); for (const f of sluchaczeWiadomosci) f(t, s); };
const losDnia = (s: StanGry, st: StanRezysera, co: string) => rng(`rez|${s.mojKlub}|${s.sezon}|${s.licznikDni ?? 0}|${st.licznik}|${co}`);

/** Bazowa dzienna szansa na nowe wydarzenie klubowe wg szczebla (kalibrowane testem scripts/wydarzenia). */
const BAZA = { zawodowy: 1 / 9, polzawodowy: 1 / 10, amatorski: 1 / 11 } as const;

/** Wołane raz dziennie z dalejDzien (idempotentne w obrębie dnia). */
export function rezyserDnia(s: StanGry): void {
  const st = stanRezysera(s); const dzien = s.licznikDni ?? 0;
  if (st.ostatniDzien === dzien) return;
  st.ostatniDzien = dzien;
  if (s.zwolniony || s.koniecSezonu || !s.kluby[s.mojKlub]) return;
  const c = kontekst(s); if (!c) return;
  st.napiecie = Math.max(0, st.napiecie * 0.965);
  obserwacje(c, st);
  kronikaSwiata(c, st, (t) => wiad(s, t)); // wiadomości z innych lig (centralnych i regionu)
  // 1) decyzje po terminie → odpowiedź domyślna
  for (const l of [...st.aktywne]) if (l.decyzja && l.decyzja.termin <= dzien) odpowiedz(s, l, l.decyzja.domyslna, true);
  // 2) zaplanowane etapy łańcuchów
  for (const l of [...st.aktywne]) if (!l.decyzja && l.zaplanowane && l.zaplanowane.dzien <= dzien) { const e = l.zaplanowane.etap; l.zaplanowane = undefined; uruchom(c, st, l, e); }
  st.aktywne = st.aktywne.filter((l) => !l.koniec);
  // 3) nowe wydarzenie klubowe
  const oczekujace = st.aktywne.filter((l) => l.decyzja).length;
  const nuda = dzien - st.ostatnieWydarzenie;
  const r = losDnia(s, st, "nowe");
  if (oczekujace < MAX_DECYZJI && nuda >= 2) {
    const kryzys = c.seria <= -3 || c.zarzad < 25 || c.kasa < 0 ? 1.25 : 1;
    const p = BAZA[c.szczebel] * (0.35 + Math.min(2.2, nuda / 12)) * Math.pow(1 - st.napiecie / 100, 1.6) * (c.okres ? 0.5 : 1) * (c.dniDoMeczu === 0 ? 0.4 : 1) * kryzys;
    if (r.szansa(p)) nowyLancuch(c, st, false);
  }
  // 4) świat (osobna, rzadsza pula — nie zabiera miejsca dramatom klubu)
  const rs = losDnia(s, st, "swiat");
  if (!c.okres && rs.szansa(1 / 24)) nowyLancuch(c, st, true);
}

function wolne(st: StanRezysera, klucz: string, dzien: number) { return (st.cooldown[klucz] ?? -1) <= dzien; }

function nowyLancuch(c: Kontekst, st: StanRezysera, swiat: boolean): Lancuch | null {
  const r = losDnia(c.s, st, swiat ? "wybor-swiat" : "wybor");
  let pula = SZABLONY.filter((t) => !!t.swiat === swiat && wolne(st, `sz:${t.id}`, c.dzien) && wolne(st, `kat:${t.kategoria}`, c.dzien) && !st.aktywne.some((l) => l.szablon === t.id));
  for (let proba = 0; proba < 4 && pula.length; proba++) {
    const t = r.wazone(pula, (x) => x.waga(c)); if (!t) return null;
    const dane = t.obsada(c, r);
    if (!dane || Object.entries(dane).some(([k, v]) => /^z\d$/.test(k) && !wolne(st, `os:${v}`, c.dzien))) { pula = pula.filter((x) => x !== t); continue; }
    st.licznik++;
    const l: Lancuch = { id: `L${c.s.sezon}-${st.licznik}`, szablon: t.id, kategoria: t.kategoria, start: c.dzien, sezon: c.s.sezon, etap: "start", dane };
    st.aktywne.push(l);
    st.cooldown[`sz:${t.id}`] = c.dzien + t.cooldownDni;
    st.cooldown[`kat:${t.kategoria}`] = c.dzien + (swiat ? 10 : 6);
    for (const [k, v] of Object.entries(dane)) if (/^z\d$/.test(k)) st.cooldown[`os:${v}`] = c.dzien + 30;
    if (!swiat) { st.napiecie = Math.min(100, st.napiecie + t.ciezar); st.ostatnieWydarzenie = c.dzien; }
    uruchom(c, st, l, "start");
    if (!l.koniec || st.historia[0]?.szablon !== t.id) st.historia.unshift({ dzien: c.dzien, sezon: c.s.sezon, kolejka: c.s.kolejka, szablon: t.id, kategoria: t.kategoria, tytul: l.decyzja?.tytul ?? t.id });
    st.historia = st.historia.slice(0, 150);
    st.aktywne = st.aktywne.filter((x) => !x.koniec);
    return l;
  }
  return null;
}

function uruchom(c: Kontekst, st: StanRezysera, l: Lancuch, etap: string, opcja?: string, brakDecyzji = false) {
  const t = szablon(l.szablon); const f = t?.etapy[etap];
  if (!t || !f) { l.koniec = true; return; }
  l.etap = etap;
  let w: WynikEtapu;
  try { w = f(c, l, rng(`rez|${l.id}|${etap}|${opcja ?? ""}|${c.dzien}`), opcja); } catch (e) { console.warn(`Reżyser: błąd etapu ${l.szablon}/${etap}`, e); l.koniec = true; return; }
  zastosuj(c, st, l, t, w, brakDecyzji);
}

function zastosuj(c: Kontekst, st: StanRezysera, l: Lancuch, t: Szablon, w: WynikEtapu, brakDecyzji: boolean) {
  const s = c.s;
  if (w.tekst) wiad(s, w.tekst + (brakDecyzji ? " (⏳ brak odpowiedzi w terminie — przyjęto wariant domyślny)" : ""));
  if (w.pamiec) Object.assign(st.pamiec, w.pamiec);
  if (w.cooldown) for (const [k, d] of Object.entries(w.cooldown)) st.cooldown[k] = c.dzien + d;
  if (w.moment) zapiszMoment(s, { klucz: `rezyser|${l.id}|${l.etap}`, typ: "inne", ikona: w.moment.ikona ?? t.ikona, tytul: w.moment.tytul, opis: w.moment.opis, waga: w.moment.waga ?? 1 });
  l.decyzja = undefined;
  if (w.decyzja) {
    const d: Decyzja = { tytul: w.decyzja.tytul, tekst: w.decyzja.tekst, ikona: w.decyzja.ikona ?? t.ikona, opcje: w.decyzja.opcje, domyslna: w.decyzja.domyslna, etap: w.decyzja.etap, termin: c.dzien + Math.max(1, w.decyzja.terminDni ?? 3) };
    l.decyzja = d;
    wiad(s, `${d.ikona} ${d.tytul} — czeka na Twoją decyzję (karta „Do decyzji” w zakładce Klub).`);
    return;
  }
  if (w.dalej) { l.zaplanowane = { dzien: c.dzien + Math.max(1, w.dalej.zaDni), etap: w.dalej.etap }; return; }
  l.koniec = true;
}

/** Łańcuch konkretnego szablonu na żądanie innego modułu (np. sondaż kibiców zlecony przez gracza — zaufanieKibicow). */
export function rozpocznijLancuch(s: StanGry, szablonId: string, dane: Record<string, string | number>): Lancuch | null {
  const st = stanRezysera(s); const c = kontekst(s); const t = szablon(szablonId);
  if (!c || !t) return null;
  st.licznik++;
  const l: Lancuch = { id: `L${s.sezon}-${st.licznik}`, szablon: t.id, kategoria: t.kategoria, start: c.dzien, sezon: s.sezon, etap: "start", dane };
  st.aktywne.push(l);
  uruchom(c, st, l, "start");
  st.aktywne = st.aktywne.filter((x) => !x.koniec);
  return l;
}

/** Odpowiedź gracza na decyzję. Zwraca tekst skutku (do okna) albo komunikat błędu. */
export function odpowiedz(s: StanGry, l: Lancuch | string, opcja: string, brakDecyzji = false): string {
  const st = stanRezysera(s);
  const ln = typeof l === "string" ? st.aktywne.find((x) => x.id === l) : l;
  if (!ln?.decyzja) return "Ta sprawa jest już zamknięta.";
  const c = kontekst(s); if (!c) return "";
  const d = ln.decyzja; const op = d.opcje.find((o) => o.id === opcja) ?? d.opcje.find((o) => o.id === d.domyslna)!;
  const przed = s.wiadomosci[0];
  ln.decyzja = undefined;
  const h = st.historia.find((x) => x.szablon === ln.szablon && x.dzien === ln.start); if (h && !h.decyzja) h.decyzja = op.etykieta;
  uruchom(c, st, ln, d.etap, op.id, brakDecyzji);
  st.aktywne = st.aktywne.filter((x) => !x.koniec);
  const i = przed ? s.wiadomosci.indexOf(przed) : s.wiadomosci.length;
  return s.wiadomosci.slice(0, i < 0 ? 1 : i).map((w) => w.tekst).reverse().join("\n\n") || `Decyzja: ${op.etykieta}.`;
}

/** Decyzje czekające na gracza (dla UI). */
export function decyzjeRezysera(s: StanGry): { id: string; decyzja: Decyzja; dniDoTerminu: number }[] {
  const st = (s as Z).rezyser; if (!st) return [];
  return st.aktywne.filter((l) => l.decyzja).map((l) => ({ id: l.id, decyzja: l.decyzja!, dniDoTerminu: Math.max(0, l.decyzja!.termin - (s.licznikDni ?? 0)) }));
}

// ——— Obserwacje świata: reakcje na zdarzenia z innych systemów (bez dublowania ich komunikatów) ———
function obserwacje(c: Kontekst, st: StanRezysera) {
  const s = c.s; const liga = s.ligi.find((l) => l.kluby.includes(c.k.id));
  const nowySezon = st.sezonObs !== s.sezon;
  // Nowa miotła: zmiana trenera u klubu z Twojej ligi → zapowiedź przed meczem z nim
  if (liga) {
    const teraz: Record<string, string> = {};
    for (const id of liga.kluby) { const k = s.kluby[id]; if (k && id !== c.k.id) teraz[id] = `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim(); }
    if (st.trenerzy && !nowySezon) for (const [id, t] of Object.entries(teraz)) if (st.trenerzy[id] != null && st.trenerzy[id] !== t && t) st.pamiec[`miotla:${id}`] = c.dzien;
    st.trenerzy = teraz;
  }
  if (c.rywalId && c.dniDoMeczu != null && c.dniDoMeczu <= 2) {
    const kiedy = st.pamiec[`miotla:${c.rywalId}`]; const klucz = `miotlaOgl:${c.rywalId}:${s.sezon}`;
    if (kiedy != null && c.dzien - kiedy <= 28 && !st.pamiec[klucz]) {
      st.pamiec[klucz] = 1; const k = s.kluby[c.rywalId];
      wiad(s, `🧹 Nowa miotła u rywala: ${k.nazwa} ${czTer(k.nazwa, "prowadzi", "prowadzą")} od niedawna ${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}. Mało materiałów do analizy — drużyny po zmianie trenera często grają na zwiększonej ambicji.`);
    }
  }
  // Termin zastępczy po przełożeniu meczu (sezon.ts: aura, naturalna murawa) — konkretna data od Wydziału Gier
  const zal = s.zaleglosc ?? 0;
  if (st.zaleglosc != null && zal > st.zaleglosc && !nowySezon) {
    const d = dataGry(s); const sr = new Date(d); sr.setDate(d.getDate() + ((3 - d.getDay() + 7) % 7 || 7));
    wiad(s, `🗓 Wydział Gier wyznaczył termin zastępczy przełożonego meczu: ${dataTxt(sr)}, godz. ${c.poziom <= 4 ? "18:00" : "16:00"}${c.poziom >= 6 ? " (lub inny termin uzgodniony przez kluby w ciągu 7 dni)" : ""}. Dwa mecze w tygodniu — rotacja składu wskazana.`);
  }
  st.zaleglosc = zal;
  // Nowy sezon: rywal po fuzji w Twojej lidze
  if (nowySezon) {
    st.sezonObs = s.sezon;
    if (liga) for (const k of Object.values(s.kluby)) if (k.polaczonyZ && k.wycofany?.sezon === s.sezon - 1 && liga.kluby.includes(k.polaczonyZ) && k.polaczonyZ !== c.k.id) {
      const a = s.kluby[k.polaczonyZ];
      wiad(s, `🤝 W lidze nowy-stary rywal: ${a.nazwa} po fuzji ${zKlubem(k.nazwa)} — szersza kadra i dwa zaplecza kibiców. Przed meczem z nimi warto zajrzeć do raportu skauta.`);
    }
    for (const kk of Object.keys(st.pamiec)) if (/^(miotla|miotlaOgl):/.test(kk)) delete st.pamiec[kk];
  }
}
