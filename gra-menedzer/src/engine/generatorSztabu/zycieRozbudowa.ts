// Życie rozbudowanego sztabu (#1153) — wołane z dzienSztabu (zycie.ts), deterministycznie z klucza (klub, dzień):
// • staże (klub zagraniczny / Szkoła Trenerów PZPN): nieobecność, powrót z premią do najsłabszego atrybutu;
// • obowiązek zastępstwa (PZPN: 10 dni na osobę z uprawnieniami; UEFA: 60 dni) — Komisja ds. Licencji Klubowych:
//   kara, a przy kryterium A nadzór licencyjny do czasu uzupełnienia; „trener w protokole” na szczeblu centralnym ≤ 30 dni;
// • chemia sztab–trener → morale szatni co tydzień; ankieta szatni o sztabie (co ok. 10 tygodni);
// • drobne nieporozumienia w sztabie, zaproszenia na staż, „wnuk prezesa”, dzień meczowy (kierowca, kucharz, spiker,
//   kitman), wolontariusze niższych lig, pułap płac po spadku.
import { awansZAkademii, dzienKadryAkademii, kadraAkademii, propozycjaAwansu } from "./akademiaKadra";
import { dzienSmaczkow, tydzienSmaczkow } from "./zycieSmaczki";
import { dzienObserwacji, tydzienZlecen } from "../skautingZlecenia/obserwacja";
import { Los } from "../generatorSwiata/los";
import type { StanGry } from "../types";
import { odm } from "../losuj";
import { imieINazwisko } from "../odmiana";
import { placePersonelu, pulapPlac, sportowy } from "./etaty";
import { karaPersonelu, wymogiPersonelu, zasadyZastepstwa } from "./obsada";
import { ATR, DEF, nazwaRoli } from "./role";
import type { CzlonekSztabu, DecyzjaSztabu, StanPersonelu } from "./typy";
import { jakoscRobocza } from "./wplyw";
import { stazeDla, wyslijNaStaz } from "./zarzadzanie";

const LIMIT_TYG = 3;
const kto = (c: CzlonekSztabu) => `${c.imie} ${c.nazwisko}`;
const roli = (c: CzlonekSztabu) => nazwaRoli(c.rola, c.plec).toLowerCase().replace(/ \((.+)\)$/, " – $1");
const a = (c: CzlonekSztabu, m: string, k: string) => (c.plec === "K" ? k : m);

function wpis(s: StanGry, st: StanPersonelu, tekst: string, wazne = false): void {
  const dz = s.licznikDni ?? 0;
  st.dziennik.unshift({ dzien: dz, tekst });
  if (st.dziennik.length > 40) st.dziennik.length = 40;
  const k = `msg:${Math.floor(dz / 7)}`;
  if (!wazne && (st.pamiec[k] ?? 0) >= LIMIT_TYG) return;
  st.pamiec[k] = (st.pamiec[k] ?? 0) + 1;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
}

/** Hak dzienny (z dzienSztabu, po zdarzeniach bazowych). */
export function dzienRozbudowy(s: StanGry, st: StanPersonelu, mecz: boolean): void {
  const dz = s.licznikDni ?? 0;
  const k = s.kluby[s.mojKlub];
  const los = new Los("sztab-v2", k.id, dz);
  // trenerzy grup młodzieżowych (#1157): leniwe utworzenie, kursy licencyjne
  if (!st.kadraAkademii || dz % 7 === 0) kadraAkademii(s, st); // co tydzień: zgranie z modułem licencji akademii i grupami
  dzienKadryAkademii(s, st, (t) => wpis(s, st, t));
  // zlecenia obserwacji zawodników (#1158) i tygodniowe cynki/„raporty” agentów
  dzienObserwacji(s, st, (t) => wpis(s, st, t, true));
  if (dz % 7 === 3) tydzienZlecen(s, (t) => wpis(s, st, t));
  // staże
  for (const c of st.osoby) if (c.staz) {
    c.staz.dniZostalo--;
    if (c.staz.dniZostalo > 0) continue;
    const atr = c.staz.atr;
    c.atr[atr] = Math.min(20, (c.atr[atr] ?? 8) + 2);
    c.staze = (c.staze ?? 0) + 1;
    wpis(s, st, `${kto(c)} ${a(c, "wrócił", "wróciła")} (${c.staz.gdzie}) z notesem pełnym pomysłów — ${ATR[atr] ?? atr}: wyraźny postęp.`);
    c.staz = undefined;
  }
  if (mecz) dzienMeczowy(s, st, los);
  dzienSmaczkow(s, st, mecz, (t, w) => wpis(s, st, t, w)); // etap 2: czerwona kartka trenera → asystent na ławce
  if (dz % 7 === 0) { tydzienRozbudowy(s, st, los); tydzienSmaczkow(s, st, (t, w) => wpis(s, st, t, w)); propozycjaAwansu(s, st, (t) => wpis(s, st, t, true)); }
}

function dzienMeczowy(s: StanGry, st: StanPersonelu, los: Los): void {
  if (!los.szansa(0.22)) return;
  const z = (r: CzlonekSztabu["rola"]) => st.osoby.find((o) => o.rola === r && !o.staz);
  const opcje: string[] = [];
  const kier = z("kierowca"), kuch = z("kucharz"), sp = z("spiker"), kit = z("kitman"), wol = st.osoby.find((o) => o.wolontariusz);
  if (kier) opcje.push(`${kto(kier)} ${a(kier, "podstawił", "podstawiła")} autokar ${los.z(["dziesięć minut przed czasem — jak zawsze", "umyty, z flagą klubu za szybą", "z nowym odświeżaczem o zapachu „sosna”, który zawodnicy już znienawidzili"])}.`);
  if (kuch) opcje.push(`${kto(kuch)}: ${los.z(["rosół i makaron z kurczakiem o 11:30 — „jak zawsze przed meczem”", "drożdżówki na drogę zapakowane w folię z herbem", "zakaz ketchupu w dniu meczu, bo dietetyk patrzy"])}.`);
  if (sp) opcje.push(`${kto(sp)} ${a(sp, "przećwiczył", "przećwiczyła")} wymowę nazwisk rywali — w zeszłym sezonie przekręcił${a(sp, "", "a")} jedno i internet nie zapomniał.`);
  if (kit) opcje.push(`${kto(kit)} ${los.z(["rozłożył komplety w szatni od jedynki do jedenastki, rezerwowi osobno", "zabrał zapasowe wkręty do korków — prognoza mówi o deszczu", "wyprasował opaskę kapitana. Dwa razy."])}.`.replace("rozłożył", a(kit, "rozłożył", "rozłożyła")).replace("zabrał", a(kit, "zabrał", "zabrała")).replace("wyprasował", a(kit, "wyprasował", "wyprasowała")));
  if (wol && los.szansa(0.4)) opcje.push(`${kto(wol)} (${roli(wol)}) dziś nie ${a(wol, "dotarł", "dotarła")} — ${los.z(["zmiana w pracy", "chrzciny w rodzinie", "awaria auta na wjeździe do miasta"])}. Obowiązki przejął kierownik.`);
  if (opcje.length) wpis(s, st, los.z(opcje));
}

function tydzienRozbudowy(s: StanGry, st: StanPersonelu, los: Los): void {
  const k = s.kluby[s.mojKlub];
  const dz = s.licznikDni ?? 0;
  const tydz = Math.floor(dz / 7);
  // 1) chemia → morale szatni
  const m = st.efekty?.morale ?? 0;
  if (m) for (const id of k.zawodnicy) { const zw = s.zawodnicy[id]; if (zw) zw.morale = Math.max(0, Math.min(100, zw.morale + m)); }
  // 2) obowiązek zastępstwa
  const zasady = zasadyZastepstwa(k.poziom);
  if (zasady && !s.okres) {
    const wym = wymogiPersonelu(k.poziom);
    for (const [rola, od] of Object.entries(st.wakaty ?? {})) {
      const w = wym.find((x) => x.rola === rola); if (!w) continue;
      const dni = dz - od;
      if (st.pamiec[`wak0:${rola}`] !== od) { st.pamiec[`wak0:${rola}`] = od; wpis(s, st, `Wakat: ${w.opis}. Przepisy licencyjne dają ${zasady.dniWakatu} dni na zatrudnienie osoby z uprawnieniami (Sztab → Rynek).`, true); continue; }
      if (dni > zasady.dniWakatu && (st.pamiec[`wakK:${rola}`] ?? -99) <= tydz - 4) {
        st.pamiec[`wakK:${rola}`] = tydz;
        const kara = karaPersonelu(k.poziom, w.kat);
        k.kasa -= kara;
        if (w.kat === "A" && !st.nadzor) st.nadzor = { od: dz, powod: w.opis };
        wpis(s, st, `Komisja ds. Licencji Klubowych: od ${odm(dni, "dnia", "dni", "dni")} brak — ${w.opis}. Kara ${kara.toLocaleString("pl")} zł${w.kat === "A" ? " i nadzór licencyjny do czasu uzupełnienia" : ""}.`, true);
      }
    }
    if (st.nadzor && !Object.keys(st.wakaty ?? {}).some((r) => wym.find((x) => x.rola === r)?.kat === "A")) { st.nadzor = undefined; wpis(s, st, "Komisja ds. Licencji Klubowych zdjęła nadzór — wymagane funkcje znów są obsadzone.", true); }
    // trener w protokole: najwyżej 30 dni zastępstwa (szczebel centralny)
    if (st.figurant) {
      st.figurantOd ??= dz;
      if (dz - st.figurantOd > zasady.dniTrenera && (st.pamiec.figK ?? -99) <= tydz - 4) {
        st.pamiec.figK = tydz;
        const kara = karaPersonelu(k.poziom, "A");
        k.kasa -= kara;
        wpis(s, st, `Komisja ds. Licencji Klubowych: I asystent figuruje w protokołach jako trener dłużej niż ${zasady.dniTrenera} dni — kara ${kara.toLocaleString("pl")} zł. Potrzebny trener z wymaganą licencją albo Twój kurs.`, true);
      }
    } else st.figurantOd = undefined;
  }
  // 3) pułap płac (np. po spadku)
  const place = placePersonelu(st), pulap = pulapPlac(s);
  if (place > pulap * 1.15 && (st.pamiec.pulap ?? -99) <= tydz - 6) {
    st.pamiec.pulap = tydz;
    for (const c of st.osoby) if (!c.rdzen && c.pensja > 0) c.zadowolenie = Math.max(0, c.zadowolenie - 2);
    wpis(s, st, `Zarząd: płace personelu (${place.toLocaleString("pl")} zł/tydz.) przekraczają budżet na tym szczeblu (${pulap.toLocaleString("pl")} zł). Prosi o ograniczenie etatów — w sztabie niepokój.`, true);
  }
  // 4) ankieta szatni o sztabie (co ok. 10 tygodni w sezonie)
  if (!s.okres && s.kolejka >= 4 && (!st.ankieta || st.ankieta.sezon !== s.sezon || tydz - st.ankieta.tydzien >= 10) && los.szansa(0.35)) ankieta(s, st, tydz, los);
  // 5) nieporozumienia (bez decyzji — drobne tarcia, chemia)
  const sport = st.osoby.filter((o) => sportowy(o) && !o.staz);
  if (sport.length >= 4 && los.szansa(0.06)) {
    const x = los.z(sport), y = los.z(sport.filter((o) => o !== x));
    if (y) {
      const o = los.z(["kto zamawia busa na sparing", "godzinę odprawy w dniu meczu", "kolejność zajęć na siłowni", "to, czy pokazać zawodnikom klipy po porażce", "ustawienie pachołków na rozgrzewce", "temperaturę wody w wannach z lodem", "kto ma klucze do sali odpraw"]);
      x.relacjaTrener = Math.max(0, x.relacjaTrener - 1); y.relacjaTrener = Math.max(0, y.relacjaTrener - 1);
      wpis(s, st, `Nieporozumienie w sztabie: ${kto(x)} (${roli(x)}) i ${kto(y)} (${roli(y)}) nie zgadzają się co do ${o.replace(/^to, /, "tego, ")}. Skończyło się na wspólnej kawie — ale chłodnej.`);
    }
  }
  // 6) zaproszenie na staż
  if (!st.decyzje.some((d) => d.kod === "staz") && los.szansa(0.03)) {
    const kand = st.osoby.filter((o) => !o.staz && !o.kurs && stazeDla(s, o).length && jakoscRobocza(o) >= 2);
    if (kand.length) {
      const c = los.z(kand); const of = stazeDla(s, c)[0];
      const d: DecyzjaSztabu = {
        id: `staz:${c.id}:${dz}`, kod: "staz", tytul: `${kto(c)} — zaproszenie na staż`,
        tekst: `${kto(c)} (${roli(c)}) ${a(c, "dostał", "dostała")} zaproszenie: ${of.gdzie} (${of.dni} dni). Koszt dla klubu: ${of.koszt.toLocaleString("pl")} zł. Przez ten czas ${a(c, "go", "jej")} nie będzie w klubie.`,
        opcje: [{ kod: "tak", tekst: "Puszczam na staż", skutek: "nieobecność, potem postęp w najsłabszej umiejętności" }, { kod: "nie", tekst: "Nie teraz — sezon trwa", skutek: "lekki zawód" }],
        domyslna: "nie", doDnia: dz + 6, dane: { osoba: c.id, gdzie: of.gdzie },
      };
      st.decyzje.push(d);
      wpis(s, st, `${kto(c)} pyta o zgodę na staż — decyzja w Sztab → Sprawy.`, true);
    }
  }
  // 7) wnuk/wnuczka prezesa w kryzysie
  const wn = st.osoby.find((o) => o.smaczki.some((x) => x.kod === "wnukPrezesa") && jakoscRobocza(o) <= 2 && o.zadowolenie < 55);
  if (wn && !st.decyzje.some((d) => d.kod === "wnuk") && (st.pamiec[`wnuk:${wn.id}`] ?? -99) < s.sezon && los.szansa(0.08)) {
    st.pamiec[`wnuk:${wn.id}`] = s.sezon;
    st.decyzje.push({
      id: `wnuk:${wn.id}:${dz}`, kod: "wnuk", tytul: `Kłopot z ${a(wn, "wnukiem", "wnuczką")} prezesa`,
      tekst: `${kto(wn)} (${roli(wn)}) znowu zapomniał${a(wn, "", "a")} o ${los.z(["zamówieniu obiadu na wyjazd", "kartach zdrowia juniorów", "rezerwacji boiska na trening", "zgłoszeniu zmiany numeru zawodnika"])}. Szatnia szemrze, ale wszyscy wiedzą, czyj to ${a(wn, "wnuk", "wnuczka")}.`,
      opcje: [{ kod: "szansa", tekst: "Rozmowa w cztery oczy i druga szansa", skutek: "zadowolenie w górę, ryzyko kolejnych wpadek" }, { kod: "prezes", tekst: "Delikatna rozmowa z prezesem", skutek: "zaufanie zarządu na próbie, ale porządek w szatni" }],
      domyslna: "szansa", doDnia: dz + 6, dane: { osoba: wn.id },
    });
  }
}

function ankieta(s: StanGry, st: StanPersonelu, tydz: number, los: Los): void {
  const os = st.osoby.filter((o) => sportowy(o) && !o.staz && o.rola !== "kierowca");
  if (os.length < 2) return;
  const oceny: Record<string, number> = {};
  for (const c of os) oceny[c.id] = Math.max(1, Math.min(10, Math.round(3 + jakoscRobocza(c) * 0.9 + (c.zadowolenie - 50) / 25 + (new Los("ank", c.id, tydz).f() - 0.5) * 2.4 + (c.smaczki.some((x) => x.kod === "zlotaReka" || x.kod === "legenda") ? 1 : 0))));
  const lista = [...os].sort((x, y) => oceny[y.id] - oceny[x.id]);
  const naj = lista[0], naj2 = lista[lista.length - 1];
  naj.zadowolenie = Math.min(100, naj.zadowolenie + 6);
  if (oceny[naj2.id] <= 4) naj2.zadowolenie = Math.max(0, naj2.zadowolenie - 5);
  const sr = Object.values(oceny).reduce((x, y) => x + y, 0) / os.length;
  const komentarz = sr >= 7 ? los.z(["„Sztab robi robotę — wiemy, po co jest każde ćwiczenie.”", "„Odprawy krótkie i konkretne, fizjo zawsze ma czas.”"]) : sr >= 5 ? los.z(["„Ogólnie dobrze, ale treningi bywają za długie.”", "„Brakuje rozmów indywidualnych z rezerwowymi.”"]) : los.z(["„Za dużo krzyku, za mało konkretów.”", "„Nie wiemy, kto w sztabie za co odpowiada.”"]);
  st.ankieta = { sezon: s.sezon, tydzien: tydz, oceny, komentarz };
  wpis(s, st, `Anonimowa ankieta w szatni o sztabie: średnia ${sr.toFixed(1).replace(".", ",")}/10. Najwyżej ${kto(naj)} (${roli(naj)}, ${oceny[naj.id]}/10)${oceny[naj2.id] <= 4 ? `, najniżej ${kto(naj2)} (${oceny[naj2.id]}/10)` : ""}. Z uwag: ${komentarz}`);
}

/** Decyzje rozbudowy (z odpowiedzSztabu). */
export function odpowiedzRozbudowy(s: StanGry, st: StanPersonelu, d: DecyzjaSztabu, opcja: string): void {
  if (d.kod === "awansAkad") { awansZAkademii(s, st, d, opcja, (t) => wpis(s, st, t, true)); return; }
  const c = st.osoby.find((o) => o.id === String(d.dane.osoba)); if (!c) return;
  if (d.kod === "staz") {
    if (opcja === "tak") { const b = wyslijNaStaz(s, c.id, String(d.dane.gdzie)); if (b) wpis(s, st, b); }
    else { c.zadowolenie = Math.max(0, c.zadowolenie - 4); wpis(s, st, `${kto(c)} przyjmuje odmowę, ale widać zawód — „może latem”.`); }
  } else if (d.kod === "wnuk") {
    if (opcja === "szansa") { c.zadowolenie = Math.min(100, c.zadowolenie + 10); c.relacjaTrener = Math.min(100, c.relacjaTrener + 5); wpis(s, st, `${kto(c)} ${a(c, "obiecał", "obiecała")} poprawę. Prezes podobno o niczym nie wie.`); }
    else { c.zadowolenie = Math.max(0, c.zadowolenie - 6); for (const x of st.osoby) if (x !== c) x.relacjaTrener = Math.min(100, x.relacjaTrener + 1); wpis(s, st, `Rozmowa z prezesem była krótka. ${kto(c)} dostaje do pomocy doświadczoną osobę z biura, a szatnia docenia, że sprawy nie zamieciono pod dywan.`); }
  }
}

/** Do testerów: liczba osób w działach i średnia jakość (sanity). */
export function przegladSztabu(st: StanPersonelu): { grupa: string; osob: number; jakosc: number }[] {
  const g = new Map<string, number[]>();
  for (const c of st.osoby) { const k = DEF[c.rola].grupa; (g.get(k) ?? g.set(k, []).get(k)!).push(jakoscRobocza(c)); }
  return [...g.entries()].map(([grupa, q]) => ({ grupa, osob: q.length, jakosc: Math.round((q.reduce((x, y) => x + y, 0) / q.length) * 10) / 10 }));
}
