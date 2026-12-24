// „Studio życia klubu” — dzienny hak (dalejDzien), stan w zapisie, decyzje gracza i ich pamięć, wiadomości z limitem
// na tydzień (skrzynka nie jest zalewana: najwyżej LIMIT_TYG wiadomości tygodniowo, w tym „Tydzień w klubie”),
// oraz migawka życia DOWOLNEGO klubu (UI: ludzie, relacje, sprawy dnia, kalendarz).
// Determinizm: wszystko z (klub, sezon, numer dnia, licznik) — żadnego Math.random. Sprawy dnia nie zmieniają stanu gry.
import { zapiszMoment } from "../dziennik";
import { odm } from "../losuj";
import { nrDnia } from "../extranet";
import { Los } from "../generatorSwiata/los";
import type { StanGry } from "../types";
import { SZABLON_ZDARZENIA, SZABLONY_DECYZJI, szablonDecyzji, type Efekty, type X } from "./decyzje";
import { dataSlownie, kalendarzKlubu, nadchodzace, nrIso } from "./kalendarz";
import { kontekstZycia, kwota, skalaKwot, zl } from "./kontekst";
import { osobyKlubu, wiekZyciaZGeneratora, Z_PERSONELU } from "./ludzie";
import { atmosfera, kluczPary, relacjeKlubu, sympatiaDoTrenera } from "./relacje";
import { sprawyDnia } from "./sprawy";
import type { DecyzjaZycia, KontekstZycia, OsobaKlubu, RelacjaOsob, SprawaDnia, StanZyciaKlubu, WpisKroniki, WydarzenieKlubu, ZycieDawne } from "./typy";
import { ustrojKlubu, type Ustroj } from "./ustroj";
import { doKroniki, zdarzeniaDnia } from "./zdarzenia";
import { imieINazwisko } from "../odmiana";
import { rodzajNazwyKlubu } from "../audyt2026/rodzaj";
import { przytnijSkrzynke } from "../skrzynka";

type Z = StanGry & { zycieKlubu?: StanZyciaKlubu };
/** Najwyżej tyle wiadomości Studia życia klubu na tydzień (decyzje, wydarzenia, podsumowanie tygodnia, wieści z okolicy). */
export const LIMIT_TYG = 3;
const MAX_DECYZJI = 1;
let _aktywne = true;
/** Włącz/wyłącz Studio życia klubu (testy porównawcze laboratorium: przed/po). */
export function ustawZycieKlubu(wl: boolean) { _aktywne = wl; }
export const zycieKlubuAktywne = () => _aktywne;

/** Stan studia (tworzony leniwie; po zmianie klubu — nowy stan, pamięć poprzedniego klubu zostaje w historii kariery). */
export function stanZycia(s: StanGry): StanZyciaKlubu {
  const x = s as Z;
  if (!x.zycieKlubu || x.zycieKlubu.wersja !== 1 || x.zycieKlubu.klubId !== s.mojKlub) {
    const stary = x.zycieKlubu;
    if (stary?.wersja === 1 && stary.klubId && stary.klubId !== s.mojKlub && stary.osoby?.length) archiwizujZycie(s, stary); // sesja 7: dawny klub — tożsamości
    x.zycieKlubu = { wersja: 1, klubId: s.mojKlub, ostatniDzien: -1, licznik: 0, tydzien: -1, wiadTydz: 0, decyzje: [], pamiec: [], relacje: {}, sympatia: {}, zaliczone: {}, nastroj: 60, dziennik: [] };
    przywrocZycie(s, x.zycieKlubu);
  }
  const st = x.zycieKlubu;
  st.decyzje ??= []; st.pamiec ??= []; st.relacje ??= {}; st.sympatia ??= {}; st.zaliczone ??= {}; st.dziennik ??= []; st.nastroj ??= 60;
  return st;
}
// ——— sesja 7 (2.1.23, decyzja 24.12): powrót do dawnego klubu — te same osoby, odpowiednio starsze ———
// Przy zmianie klubu gracza tożsamości osób życia klubu (id, imię i nazwisko, rola, DNA, lata nieobecności) trafiają do
// s.zycieDawne[klubId] — bez historii, tekstów i wydarzeń. Po powrocie wracają do s.zycieKlubu.osoby (nowa(), postacie kroniki,
// właściciel i goście biorą stamtąd imię), starsze o lata nieobecności; kto przekroczyłby WIEK_EMERYTURY_ZYCIA, ustępuje następcy
// (nowa osoba z nowym id wg obecnych reguł, przez s.zycieKlubu.zarzad). Stare zapisy bez archiwum — jak dotąd (osoby od nowa).
type Dawne = Record<string, ZycieDawne>;
const WIEK_EMERYTURY_ZYCIA = 76; // MODEL: działacze i społecznicy klubów zostają długo (prezesi stowarzyszeń po 70.)
const MAKS_DAWNYCH = 12; // najwyżej tyle dawnych klubów w zapisie (najstarsze wypadają)
function archiwizujZycie(s: StanGry, st: StanZyciaKlubu): void {
  const d = ((s as { zycieDawne?: Dawne }).zycieDawne ??= {});
  const poprz = d[st.klubId]; // klub prowadzony już wcześniej — osoby, których w tym pobycie nie zbudowano, zostają z poprzedniego archiwum
  const osoby = new Map<string, ZycieDawne["osoby"][number]>((poprz?.osoby ?? []).map((o) => [o.id, { ...o, starszy: (o.starszy ?? 0) + Math.max(0, s.sezon - poprz!.sezon) }]));
  for (const o of st.osoby ?? []) osoby.set(o.id, { id: o.id, imie: o.imie, nazwisko: o.nazwisko, rola: o.rola, dna: o.dna, ...(o.starszy ? { starszy: o.starszy } : {}) });
  d[st.klubId] = { sezon: s.sezon, osoby: [...osoby.values()], ...(st.zarzad && Object.keys(st.zarzad).length ? { zarzad: { ...st.zarzad } } : {}) };
  const klucze = Object.keys(d); if (klucze.length > MAKS_DAWNYCH) for (const k of klucze.sort((a, b) => d[a].sezon - d[b].sezon).slice(0, klucze.length - MAKS_DAWNYCH)) delete d[k];
}
function przywrocZycie(s: StanGry, st: StanZyciaKlubu): void {
  const d = (s as { zycieDawne?: Dawne }).zycieDawne, a = d?.[st.klubId]; if (!a) return;
  const lata = Math.max(0, s.sezon - a.sezon), zarzad: Record<string, string> = { ...(a.zarzad ?? {}) }, osoby: NonNullable<StanZyciaKlubu["osoby"]> = [];
  for (const o of a.osoby) {
    const starszy = (o.starszy ?? 0) + lata;
    const m = /^(.+):zycie:([a-zA-Z]+):(\d+)$/.exec(o.id); // osoby z generatora życia klubu (nowa) — wiek z trwałego klucza
    if (m && !/:gosc:/.test(o.id) && wiekZyciaZGeneratora(o.id, o.rola) + starszy > WIEK_EMERYTURY_ZYCIA) { zarzad[`${m[2]}:${m[3]}`] = `${o.id}#n${s.sezon}`; continue; } // następca
    osoby.push({ id: o.id, imie: o.imie, nazwisko: o.nazwisko, rola: o.rola, dna: o.dna, ...(starszy ? { starszy } : {}) });
  }
  st.osoby = osoby; if (Object.keys(zarzad).length) st.zarzad = zarzad;
  delete d![st.klubId];
}

/** Migracja zapisu (ui/zapis.ts): stare zapisy dostają pusty stan; poprawne pola zostają. */
export function migrujZycieKlubu(s: StanGry): void { if (s.kluby?.[s.mojKlub]) stanZycia(s); }

/** Podsłuch wiadomości (testy). */
export const sluchaczeZycia: ((tekst: string, s: StanGry) => void)[] = [];

function wiad(s: StanGry, st: StanZyciaKlubu, tekst: string, wymus = false): boolean {
  if (!wymus && st.wiadTydz >= LIMIT_TYG) return false;
  st.wiadTydz++;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
  for (const f of sluchaczeZycia) f(tekst, s);
  return true;
}
const budzet = (st: StanZyciaKlubu) => LIMIT_TYG - st.wiadTydz;

/** Dzienny hak — wołany z dalejDzien (idempotentny w obrębie dnia). */
export function zycieKlubuDnia(s: StanGry): void {
  if (!_aktywne || s.zwolniony || !s.kluby[s.mojKlub]) return;
  const st = stanZycia(s); const dzien = s.licznikDni ?? 0;
  if (st.ostatniDzien === dzien) return;
  st.ostatniDzien = dzien;
  const tydz = Math.floor(dzien / 7);
  if (st.tydzien !== tydz) { st.tydzien = tydz; st.wiadTydz = 0; }
  if (s.koniecSezonu) return;
  const c = kontekstZycia(s, s.mojKlub); if (!c) return;
  const osoby = osobyKlubu(s, s.mojKlub, st);
  const k = s.kluby[s.mojKlub];
  const x: X = { s, c, k, osoby, st };
  // 1) sprawy dnia (tło) → dziennik studia
  const wczoraj = st.dziennik[0]?.kody ?? [];
  const sprawy = sprawyDnia(s, c, osoby, st, wczoraj);
  const naj = [...sprawy].sort((a, b) => b.waga - a.waga)[0];
  st.dziennik.unshift({ d: dzien, data: `${c.data.getFullYear()}-${String(c.data.getMonth() + 1).padStart(2, "0")}-${String(c.data.getDate()).padStart(2, "0")}`, kody: sprawy.map((p) => p.kod), ...(naj ? { t: naj.tekst } : {}) });
  // migawka ludzi z DNA (strażnik unikalności zapewnijDna) — tylko osoby tworzone przez studio/rozmowy/kronikę
  // Osoby, które ma już personel klubu (generatorSztabu: s.personel.osoby — ten sam id i DNA), pilnuje tam strażnik — tu ich nie
  // dublujemy (ta sama osoba w dwóch listach = „duplikat DNA” → zapewnijDna losowałby nowe DNA → dryf symulacji).
  // Role personelu (kierownik, lekarz, kitman, gospodarz, rzecznik…) przejmuje generatorSztabu od pierwszego dnia kariery.
  const uPersonelu = new Set(s.personel?.klubId === s.mojKlub ? (s.personel.osoby ?? []).map((p) => p.id) : []);
  const rolePersonelu = new Set<string>(Object.values(Z_PERSONELU));
  const wlasne = osoby.filter((o) => (o.zrodlo === "zycie" || o.zrodlo === "rozmowy" || o.zrodlo === "kronika" || o.zrodlo === "finanse") && !uPersonelu.has(o.id) && !rolePersonelu.has(o.rola));
  // goście zdarzeń (sołtys, radny, legenda, malarz muralu…) — też pod strażnikiem unikalności DNA (zapewnijDna odwiedza st.osoby)
  const lista = [...wlasne.map((o) => ({ id: o.id, imie: o.imie, nazwisko: o.nazwisko, rola: o.rola as string, dna: o.dna }))];
  for (const g of st.goscie ?? []) if (!lista.some((o) => o.id === g.id)) lista.push({ id: g.id, imie: g.imie, nazwisko: g.nazwisko, rola: g.rola, dna: g.dna });
  if (!st.osoby || st.osoby.length !== lista.length || st.osoby.some((o, i) => o.id !== lista[i].id)) {
    const dnaPop = new Map((st.osoby ?? []).map((o) => [o.id, o.dna])); // DNA poprawione przez strażnika zostaje
    // sesja 7 (24.12): goście — także imię poprawione przez strażnika unikalności (ta sama osoba nie wraca do dawnego imienia)
    const imPop = new Map((st.osoby ?? []).filter((o) => /:gosc:/.test(o.id)).map((o) => [o.id, o]));
    const starPop = new Map((st.osoby ?? []).filter((o) => o.starszy).map((o) => [o.id, o.starszy!])); // sesja 7: osoby po powrocie do dawnego klubu
    st.osoby = lista.map((o) => { const p = imPop.get(o.id), ss = starPop.get(o.id); return { ...o, ...(p ? { imie: p.imie, nazwisko: p.nazwisko } : {}), dna: dnaPop.get(o.id) ?? o.dna, ...(ss ? { starszy: ss } : {}) }; }) as typeof st.osoby;
  }
  st.dziennik = st.dziennik.slice(0, 21);
  // 2) decyzje po terminie → wariant domyślny
  for (const d of [...st.decyzje]) if (d.termin <= dzien) rozstrzygnij(s, st, d, d.domyslna, true);
  // 3) nastrój klubu wolno dąży do celu (wyniki, kasa)
  const cel = Math.max(25, Math.min(90, 60 + c.seria * 3 + (c.kasa < 0 ? -10 : 0)));
  st.nastroj = Math.round((st.nastroj + (cel - st.nastroj) * 0.04) * 10) / 10;
  // 4) wydarzenia z kalendarza (okno 10 dni — przewijanie, przerwy)
  for (const w of [...kalendarzKlubu(s, s.mojKlub, s.sezon), ...kalendarzKlubu(s, s.mojKlub, s.sezon - 1)]) {
    const nr = nrIso(w.data); const klucz = `w:${w.data}:${w.kod}`;
    if (st.zaliczone[klucz] != null || nr > c.nr || c.nr - nr > 10) continue;
    if (!obsluzWydarzenie(x, w)) continue; // brak miejsca w skrzynce — spróbuj jutro
    st.zaliczone[klucz] = dzien;
  }
  // 4b) zdarzenia klubowe: łańcuchy, święta i terminy, zdarzenie dnia (zdarzenia/*) — kronika sezonu
  zdarzeniaDnia(x, { wiad: (t, w) => wiad(s, st, t, w), budzet: () => budzet(st), zastosuj: (ef, dom) => zastosuj(s, st, ef, dom) });
  // 5) kryzys finansowy (dynamiczny)
  if (c.kasa < 0 && (st.zaliczone["kryzys"] ?? -999) + 60 <= dzien && st.decyzje.length < MAX_DECYZJI && budzet(st) >= 1) {
    if (nowaDecyzja(x, "kryzys")) st.zaliczone["kryzys"] = dzien;
  }
  // 6) decyzja z codzienności (~co 2 tygodnie)
  const ostD = st.zaliczone["decyzja"] ?? -999;
  const los = new Los("zycie-dec", s.mojKlub, s.sezon, dzien, st.licznik);
  if (st.decyzje.length < MAX_DECYZJI && dzien - ostD >= 9 && budzet(st) >= 2 && c.dniDoMeczu !== 0 && los.szansa(1 / 6)) {
    const pula = SZABLONY_DECYZJI.filter((t) => !t.zdarzenie && t.kod !== "kryzys" && (st.zaliczone[`cd:${t.kod}`] ?? -999) + 120 <= dzien);
    for (let p = 0; p < 3 && pula.length; p++) {
      const t = los.wazone(pula, (q) => { try { return q.waga(x); } catch { return 0; } });
      if (!t || t.waga(x) <= 0) break;
      if (nowaDecyzja(x, t.kod)) { st.zaliczone["decyzja"] = dzien; st.zaliczone[`cd:${t.kod}`] = dzien; break; }
      pula.splice(pula.indexOf(t), 1);
    }
  }
  // 7) „Tydzień w klubie” — w poniedziałek, gdy jest miejsce w skrzynce (1 wiadomość tygodniowo)
  if (c.dzienTyg === 0 && budzet(st) >= 2 && st.dziennik.length >= 4) {
    const t = podsumowanieTygodnia(st); if (t) wiad(s, st, t);
  }
  // 8) wieści z okolicy (co ≥ 2 tygodnie, w czwartek, tylko gdy zostało miejsce)
  if (c.dzienTyg === 3 && budzet(st) >= 2 && dzien - (st.ostatnieWiesci ?? -999) >= 14) {
    const t = wiesciZOkolicy(s, c); if (t) { wiad(s, st, t); st.ostatnieWiesci = dzien; }
  }
  // porządki pamięci
  if (st.pamiec.length > 80) st.pamiec = st.pamiec.slice(0, 80);
  for (const [kk, v] of Object.entries(st.zaliczone)) if (kk.startsWith("w:") && dzien - v > 400) delete st.zaliczone[kk];
}

function obsluzWydarzenie(x: X, w: WydarzenieKlubu): boolean {
  const { s, st } = x;
  const kodSz = SZABLON_ZDARZENIA[w.kod];
  if (kodSz) {
    if (st.decyzje.length >= MAX_DECYZJI + 1 || budzet(st) < 1) return false; // wydarzenie może dołożyć 2. decyzję
    doKroniki(st, s, { kod: w.kod, kat: "wladze", ikona: w.ikona, tekst: `${w.tytul}. ${w.opis}`, waga: w.waga, data: w.data });
    return nowaDecyzja({ ...x, w }, kodSz) || wiad(s, st, `📅 ${w.tytul}. ${w.opis}`);
  }
  // wydarzenia bez decyzji — komunikat (z pamięcią decyzji)
  const t = tekstWydarzenia(x, w); if (!t) return true;
  if (budzet(st) < 1) return w.waga < 2; // drobne przepadają, ważne czekają na miejsce
  const ef = t.ef; if (ef) zastosuj(s, st, ef, false);
  doKroniki(st, s, { kod: w.kod, kat: "wladze", ikona: w.ikona, tekst: t.tekst.replace(/^\S+\s/, ""), waga: w.waga, data: w.data });
  wiad(s, st, t.tekst);
  return true;
}

function tekstWydarzenia(x: X, w: WydarzenieKlubu): { tekst: string; ef?: Efekty } | null {
  const { s, c, st, osoby } = x; const los = new Los("zycie-wyd", s.mojKlub, w.data, w.kod);
  const rola = (r: OsobaKlubu["rola"]) => osoby.find((o) => o.rola === r);
  switch (w.kod) {
    case "dotacjaWynik": {
      const p = st.pamiec.find((m) => m.kod === "dotacja" && m.sezon === s.sezon);
      const plus = p && p.opcja !== "std" && !p.domyslna ? Number(st.zaliczone["dotacjaPlus"] ?? 0) : 0;
      if (plus > 0) {
        const radni = st.zaliczone["dotacjaRadni"] === 1;
        const ok = los.f() < (radni ? 0.7 : 0.5);
        const kw = ok ? kwota(plus * (radni ? 1.3 : 1)) : kwota(plus * 0.35);
        return { tekst: `💶 Wyniki konkursu ofert (${c.gmina}): oprócz stałej dotacji klub dostał ${zl(kw)} na dodatkowe zadanie${ok ? "" : " (komisja obcięła kosztorys)"}.`, ef: { kasa: kw } };
      }
      return { tekst: `💶 Wyniki konkursu ofert (${c.gmina}): dotacja dla klubu na poziomie ubiegłego roku — zgodnie z budżetem.` };
    }
    case "dotacjaRozliczenie": { const sk = rola("skarbnik"); return { tekst: `🧾 Rozliczenie dotacji: ${sk ? sk.potocznie : "skarbnik"} ${sk?.plec === "K" ? "zebrała" : "zebrał"} faktury i listy obecności — sprawozdanie dla ${c.gmina.replace(/^Gmina i Miasto /, "gminy i miasta ").replace(/^Gmina /, "gminy ").replace(/^Miasto /, "miasta ")} gotowe przed terminem.` }; }
    case "czynSpoleczny": { const lud = osoby.filter((o) => o.grupa === "dzialacze" || o.grupa === "wolontariusze").slice(0, 3); return { tekst: `🧹 ${w.tytul}: ${lud.map((o) => o.potocznie).join(", ") || "członkowie"}, rodzice juniorów i część drużyny — grabienie, malowanie, sprzątanie trybuny. ${los.z(["Na koniec kiełbaski z grilla.", "Prezes postawił kawę i drożdżówki.", "Wywieziono dwie przyczepy liści i gałęzi."])}`, ef: { nastroj: 2 } }; }
    case "zakonczenieSezonu": {
      const kad = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
      const krol = [...kad].sort((a, b) => b.gole - a.gole)[0];
      return { tekst: `🏁 ${w.tytul}: ${krol && krol.gole > 0 ? `statuetka dla najlepszego strzelca (${imieINazwisko(krol)}, ${odm(krol.gole, "gol", "gole", "goli")}), ` : ""}podziękowania dla ${los.z(["pań z bufetu", "gospodarza obiektu", "wolontariuszy", "sponsorów"])} i wspólne zdjęcie.`, ef: { nastroj: 2 } };
    }
    case "zgromadzenie": case "audyt": return { tekst: `📑 ${w.tytul}: ${w.opis}` };
    default: return null;
  }
}

function nowaDecyzja(x: X, kod: string): boolean {
  const { s, st } = x; const t = szablonDecyzji(kod); if (!t) return false;
  const dzien = s.licznikDni ?? 0;
  st.licznik++;
  const id = `ZK${s.sezon}-${st.licznik}`;
  let z: ReturnType<typeof t.zbuduj> = null;
  try { z = t.zbuduj(x, new Los("zycie-zb", s.mojKlub, id)); } catch (e) { console.warn("Studio życia klubu: błąd decyzji", kod, e); z = null; }
  if (!z) return false;
  const d: DecyzjaZycia = { id, kod, tytul: z.tytul, tekst: z.tekst, ikona: t.ikona, opcje: z.opcje, domyslna: z.domyslna, termin: dzien + Math.max(2, z.terminDni ?? 4), osoby: z.osoby.map((o) => o.id), dane: { ...(z.dane ?? {}), ...(x.w ? { wyd: x.w.kod, wydData: x.w.data } : {}) }, start: dzien };
  st.decyzje.push(d);
  wiad(s, st, `📌 ${d.tytul} — czeka na Twoją decyzję (Więcej → Życie klubu).`, true);
  return true;
}

function zastosuj(s: StanGry, st: StanZyciaKlubu, ef: Efekty, domyslna: boolean) {
  const k = s.kluby[s.mojKlub];
  if (!domyslna) { // wariant domyślny nie rusza wspólnego stanu gry (brak dryfu symulacji)
    if (ef.kasa) k.kasa += Math.round(ef.kasa);
    if (ef.zarzad) s.zarzad = Math.max(0, Math.min(100, s.zarzad + ef.zarzad));
    if (ef.kibice) s.zaufanieKibicow = Math.max(0, Math.min(100, (s.zaufanieKibicow ?? 60) + ef.kibice));
    if (ef.morale) for (const id of ef.moraleIds ?? k.zawodnicy) { const z = s.zawodnicy[id]; if (z && z.klubId === k.id) z.morale = Math.max(0, Math.min(100, z.morale + ef.morale)); }
  }
  if (ef.nastroj) st.nastroj = Math.max(0, Math.min(100, st.nastroj + ef.nastroj));
  if (ef.wiz || ef.gmina || ef.trybuny) {
    const m = (st.mier ??= { wiz: 50, gmina: 50, trybuny: 50 }); const c = (v: number) => Math.max(0, Math.min(100, Math.round(v * 10) / 10));
    m.wiz = c(m.wiz + (ef.wiz ?? 0)); m.gmina = c(m.gmina + (ef.gmina ?? 0)); m.trybuny = c(m.trybuny + (ef.trybuny ?? 0));
  }
  for (const [a, b, d] of ef.relacje ?? []) { const kk = kluczPary(a, b); st.relacje[kk] = Math.max(-80, Math.min(80, (st.relacje[kk] ?? 0) + d)); }
  for (const [id, d] of ef.sympatia ?? []) st.sympatia[id] = Math.max(-60, Math.min(60, (st.sympatia[id] ?? 0) + d));
  if (ef.zarzadZmiana) { st.zarzad = { ...(st.zarzad ?? {}), ...ef.zarzadZmiana }; st.kadencja = (st.kadencja ?? 1) + 1; }
  if (ef.pamiec) for (const [kk, v] of Object.entries(ef.pamiec)) st.zaliczone[kk] = typeof v === "number" ? v : Number(v) || 0;
}

const opisSkutkow = (ef: Efekty, domyslna: boolean): string => {
  const t: string[] = [];
  if (!domyslna) {
    if (ef.kasa) t.push(`kasa ${ef.kasa > 0 ? "+" : "−"}${zl(Math.abs(ef.kasa))}`);
    if (ef.zarzad) t.push(`zaufanie zarządu ${ef.zarzad > 0 ? "+" : ""}${ef.zarzad}`);
    if (ef.kibice) t.push(`zaufanie kibiców ${ef.kibice > 0 ? "+" : ""}${ef.kibice}`);
    if (ef.morale) t.push(`morale ${ef.moraleIds ? "zainteresowanych" : "drużyny"} ${ef.morale > 0 ? "+" : ""}${ef.morale}`);
  }
  if (ef.nastroj) t.push(`atmosfera w klubie ${ef.nastroj > 0 ? "+" : ""}${ef.nastroj}`);
  if (ef.wiz) t.push(`wizerunek w mieście ${ef.wiz > 0 ? "+" : ""}${ef.wiz}`);
  if (ef.gmina) t.push(`relacje z samorządem ${ef.gmina > 0 ? "+" : ""}${ef.gmina}`);
  if (ef.trybuny) t.push(`klimat z kibicami ${ef.trybuny > 0 ? "+" : ""}${ef.trybuny}`);
  return t.length ? ` Skutki: ${t.join(", ")}.` : "";
};

function rozstrzygnij(s: StanGry, st: StanZyciaKlubu, d: DecyzjaZycia, opcja: string, brak: boolean): string {
  const t = szablonDecyzji(d.kod); st.decyzje = st.decyzje.filter((x) => x.id !== d.id);
  const c = kontekstZycia(s, s.mojKlub); if (!t || !c) return "";
  const op = d.opcje.find((o) => o.id === opcja) ?? d.opcje.find((o) => o.id === d.domyslna)!;
  const dom = brak || op.id === d.domyslna;
  const x: X = { s, c, k: s.kluby[s.mojKlub], osoby: osobyKlubu(s, s.mojKlub, st), st };
  let w: ReturnType<typeof t.skutek>;
  try { w = t.skutek(x, d, op.id, new Los("zycie-sk", s.mojKlub, d.id, op.id)); } catch (e) { console.warn("Studio życia klubu: błąd skutku", d.kod, e); w = { tekst: "", ef: {} }; }
  zastosuj(s, st, w.ef, brak);
  st.pamiec.unshift({ d: s.licznikDni ?? 0, sezon: s.sezon, kod: d.kod, opcja: op.id, etykieta: op.etykieta, tytul: d.tytul, skutek: w.tekst, osoby: d.osoby, ...(brak ? { domyslna: true } : {}) });
  doKroniki(st, s, { kod: d.kod, kat: "decyzja", ikona: d.ikona, tekst: `${d.tytul}: ${brak ? "bez odpowiedzi — decyzja zarządu" : op.etykieta}. ${w.tekst}`, waga: 2, decyzja: true });
  const tekst = `${t.ikona === "medal" ? "🏅" : "📌"} ${d.tytul} — ${brak ? "bez odpowiedzi w terminie (decyzja zarządu)" : `Twoja decyzja: ${op.etykieta.charAt(0).toLowerCase()}${op.etykieta.slice(1)}`}. ${w.tekst}${opisSkutkow(w.ef, brak)}`;
  wiad(s, st, tekst, true);
  if (["wybory", "jubileusz"].includes(d.kod) || (!dom && Math.abs(w.ef.kasa ?? 0) > 20000 * skalaKwot(c.poziom))) {
    zapiszMoment(s, { klucz: `zycie|${d.id}`, typ: "inne", ikona: d.kod === "jubileusz" ? "🏅" : "👥", tytul: d.tytul, opis: w.tekst, waga: d.kod === "jubileusz" ? 2 : 1 });
  }
  return tekst;
}

/** Odpowiedź gracza na decyzję (UI). Zwraca opis skutków. */
export function odpowiedzZycia(s: StanGry, id: string, opcja: string): string {
  const st = stanZycia(s); const d = st.decyzje.find((x) => x.id === id);
  if (!d) return "Ta sprawa jest już zamknięta.";
  return rozstrzygnij(s, st, d, opcja, false);
}
/** Decyzje czekające na gracza (UI, przewijanie kalendarza). */
export function decyzjeZycia(s: StanGry): { id: string; decyzja: DecyzjaZycia; dniDoTerminu: number }[] {
  const st = (s as Z).zycieKlubu; if (!st || st.klubId !== s.mojKlub) return [];
  return st.decyzje.map((d) => ({ id: d.id, decyzja: d, dniDoTerminu: Math.max(0, d.termin - (s.licznikDni ?? 0)) }));
}

function podsumowanieTygodnia(st: StanZyciaKlubu): string | null {
  const dni = st.dziennik.slice(0, 7).filter((d) => d.t);
  if (dni.length < 3) return null;
  const los = new Los("zycie-tydz", st.klubId, st.tydzien);
  const od = (st.dziennik[0]?.d ?? 0) - 7;
  const zd = (st.kronika ?? []).filter((w) => w.d > od && !w.decyzja && w.waga <= 2).slice(0, 2).map((w) => ({ d: w.d, t: w.tekst }));
  const wyb = [...zd, ...los.kilka(dni, 3 - zd.length)].sort((a, b) => a.d - b.d).map((d) => `• ${(d.t ?? "").charAt(0).toUpperCase()}${(d.t ?? "").slice(1)}`);
  return `🗓 Tydzień w klubie:\n${wyb.join("\n")}`;
}

function wiesciZOkolicy(s: StanGry, c: KontekstZycia): string | null {
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub)); if (!liga) return null;
  const los = new Los("zycie-okolica", s.mojKlub, c.nr);
  for (const id of los.kilka(liga.kluby.filter((x) => x !== s.mojKlub), 8)) {
    const k = s.kluby[id]; if (!k) continue;
    const w = kalendarzKlubu(s, id, s.sezon).concat(kalendarzKlubu(s, id, s.sezon - 1)).find((e) => { const n = nrIso(e.data); return n <= c.nr && c.nr - n <= 7 && (e.kod === "jubileusz" || (!k.prawdziwy && (e.kod === "wybory" || e.kod === "remont"))); });
    if (!w) continue;
    if (w.kod === "jubileusz") return `🎉 W lidze: ${k.nazwa} ${rodzajNazwyKlubu(k.nazwa) === "mn" ? "świętują" : "świętuje"} — ${w.tytul.replace(/^Jubileusz /, "").replace(/ klubu/, "")}. ${los.z(["Okolicznościowy mecz i gala.", "Kibice przygotowują oprawę z rokiem założenia.", "Klub zaprasza na wystawę pamiątek."])}`;
    const os = osobyKlubu(s, id);
    const p = os.find((o) => o.rola === "prezes");
    if (w.kod === "wybory") return `🗳 W lidze: ${k.nazwa} po walnym sprawozdawczo-wyborczym — ${p ? `${imieINazwisko(p)} nadal prezesem` : "zarząd wybrany ponownie"}, ${los.z(["w zarządzie dwie nowe osoby", "skarbnik zrezygnował po 12 latach", "frekwencja na walnym rekordowa"])}.`;
    return `🛠 W lidze: ${k.nazwa} ${los.z(["remontuje szatnie w przerwie", "kładzie nowe ogrodzenie płyty", "odnawia trybunę"])} — ${los.z(["robotę robią sami członkowie", "pomogła gmina", "za pieniądze sponsora"])}.`;
  }
  return null;
}

// ——— MIGAWKA DLA UI (dowolny klub) ———
export interface MigawkaZycia {
  klubId: string; szczebel: string; data: Date;
  osoby: (OsobaKlubu & { sympatia?: number })[];
  relacje: RelacjaOsob[];
  sprawy: SprawaDnia[];
  kalendarz: WydarzenieKlubu[];
  atmosfera: number;
  decyzje: DecyzjaZycia[];
  pamiec: StanZyciaKlubu["pamiec"];
  ustroj: Ustroj | null;
  kronika: WpisKroniki[];
  mier: { wiz: number; gmina: number; trybuny: number } | null;
}
export function migawkaZycia(s: StanGry, klubId: string): MigawkaZycia | null {
  const c = kontekstZycia(s, klubId); if (!c) return null;
  const moj = klubId === s.mojKlub;
  const st = moj ? stanZycia(s) : null;
  const osoby = osobyKlubu(s, klubId, st);
  return {
    klubId, szczebel: c.szczebel, data: c.data,
    osoby: osoby.map((o) => (moj && o.rola !== "trener" ? { ...o, sympatia: sympatiaDoTrenera(o, st) } : o)),
    relacje: relacjeKlubu(osoby, st),
    sprawy: sprawyDnia(s, c, osoby, st, moj ? st!.dziennik[1]?.kody ?? [] : []),
    kalendarz: nadchodzace(s, klubId, c.nr, 5),
    atmosfera: atmosfera(osoby, st),
    decyzje: st?.decyzje ?? [], pamiec: st?.pamiec ?? [],
    ustroj: ustrojKlubu(s, klubId), kronika: st?.kronika ?? [], mier: st?.mier ?? null,
  };
}
export { dataSlownie, nrDnia };
