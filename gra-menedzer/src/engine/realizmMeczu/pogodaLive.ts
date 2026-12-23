// Pogoda w meczu na żywo — ta sama aura, co w prognozie, scenie 3D i wyniku (pogoda.ts → generatorPogody), teraz także
// z WPŁYWEM na symulację minuta po minucie (dotąd działała tylko w szybkiej symulacji kolejki: zagrajMecz({ pogoda })):
// • mnożnik goli i atutu gospodarza z Pogoda.gole / Pogoda.atut — identyczny jak w sezon.ts → zagrajMecz (spójność trybów);
// • wiatr: drużyna grająca z wiatrem ma lekką przewagę (długie piłki, strzały z dystansu), po przerwie strony się zmieniają;
//   stronę z wiatrem wybiera kapitan, który wygrał losowanie i wybrał bramkę (Przepis 8.1 — engine/kapitanowie);
// • śnieg: piłka zimowa wg decyzji sędziego (pilkaRozgrywek/zima: tylko płyta pokryta śniegiem), odśnieżanie linii
//   w przerwie; mróz: twarda murawa, ławki pod kocami;
// • mgła: sędzia sprawdza widoczność (zwyczaj: z jednej bramki musi być widać drugą), przy gęstnieniu — przerwa w grze;
// • deszcz: śliska murawa, kałuże zatrzymujące piłkę, mokra piłka wypadająca bramkarzom z rąk;
// • upał: nawadnianie przy linii (przerwy na schłodzenie robi już silnik — protokół FIFA, meczNaZywo.ts).
// Wszystko deterministyczne z ziarna meczu (Los) — po wczytaniu zapisu te same wydarzenia.
import { pogodaWDniuMeczu } from "../pogoda";
import { decyzjaPilkiZimowej, pilkaDlaMeczu } from "../pilki";
import { Los } from "../generatorSwiata/los";
import type { Komentarz, MeczLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import type { OprawaSzczebla, PogodaLive, StanRealizmu } from "./typy";
import { dopKlubu } from "../odmiana";

/** Ustala pogodę meczu (raz; przechowywana w m.realizm.pogoda). */
export function pogodaLive(s: StanGry, m: MeczLive, R: StanRealizmu): PogodaLive | undefined {
  if (R.pogoda) return R.pogoda;
  const kd = s.kluby[m.dom.klubId]; if (!kd) return undefined;
  let p;
  try { p = pogodaWDniuMeczu(s, kd.miasto, s.kolejka, s.ligi[kd.poziom - 1]?.terminarz.length ?? 30); } catch { return undefined; }
  if (!p) return undefined;
  const kod = p.kod ?? "pochmurno";
  const L = new Los("pogodaLive", m.dom.klubId, m.gosc.klubId, s.sezon, s.kolejka);
  const pw: PogodaLive = { kod, nazwa: p.nazwa, temp: p.temp, gole: p.gole ?? 1, atut: p.atut ?? 1, kontuzje: p.kontuzje ?? 1 };
  if (kod === "wiatr" || kod === "sztorm") {
    const los = m.losowanie;
    const zWiatrem1 = los && los.wybor === "bramka" ? los.wygral : L.szansa(0.5) ? "dom" : "gosc";
    pw.wiatr = { zWiatrem1, sila: kod === "sztorm" ? 1 : 0.55 + L.f() * 0.25 };
  }
  // piłka zimowa: decyzja sędziego z warunków meczu (łatka 1.11.3 — ta sama funkcja w kolejce, scenie 3D i obu karierach)
  const dz = decyzjaPilkiZimowej({ kod, kodBoiska: p.kodBoiska, odbywa: p.odbywa, naSztucznej: p.naSztucznej, widok3d: p.widok3d });
  pw.zimowa = dz.zimowa; pw.zimowaPowod = dz.powod;
  if (dz.zimowa) {
    try {
      const pm = pilkaDlaMeczu(s, m); // jak w Mecz3D (łatka 1.11.2: oficjalna piłka rozgrywek 2026/27)
      pw.pilkaZimowa = pm.zimowaProducenta ? `${pm.nazwa} w wersji zimowej` : `${pm.marka.nazwa} ${pm.model} w zimowym kolorze`;
    } catch { pw.pilkaZimowa = "piłka w zimowym kolorze"; }
  }
  R.pogoda = pw;
  return pw;
}

/** Mnożniki tempa goli [gospodarz, gość] od pogody w tej minucie. */
export function mnoznikPogody(m: MeczLive, pw: PogodaLive | undefined): [number, number] {
  if (!pw) return [1, 1];
  let d = pw.gole * pw.atut, g = pw.gole;
  if (pw.wiatr) {
    const druga = m.polowa === 2 || m.polowa === 4;
    const zW = druga ? (pw.wiatr.zWiatrem1 === "dom" ? "gosc" : "dom") : pw.wiatr.zWiatrem1;
    const plus = 1 + 0.06 * pw.wiatr.sila, minus = 1 - 0.05 * pw.wiatr.sila;
    if (zW === "dom") { d *= plus; g *= minus; } else { g *= plus; d *= minus; }
  }
  return [d, g];
}

const nazwaKl = (s: StanGry, m: MeczLive, st: "dom" | "gosc") => s.kluby[(st === "dom" ? m.dom : m.gosc).klubId]?.nazwa ?? "";

/** Wpisy pogodowe do relacji w bieżącej minucie (rzadkie, max ok. 5 na mecz). */
export function wpisyPogody(s: StanGry, m: MeczLive, R: StanRealizmu, minTxt: string, op?: OprawaSzczebla): Komentarz[] {
  const pw = R.pogoda; if (!pw || m.karne) return [];
  const out: Komentarz[] = [];
  const raz = (k: string) => { if (R.uzyte.includes(k)) return false; R.uzyte.push(k); return true; };
  const L = new Los("pogodaMin", m.dom.klubId, m.gosc.klubId, s.sezon, s.kolejka, m.polowa, m.min);
  const dodaj = (tekst: string) => { out.push({ min: minTxt, typ: "info", tekst }); R.ilePogody++; };
  const t = pw.temp != null ? ` (${pw.temp}°C)` : "";
  // pierwsza minuta: opis warunków
  if (m.polowa === 1 && m.min === 1 && raz("pog:start")) {
    const opis: Record<string, string[]> = {
      deszcz: [`🌧 Pada od rana${t} — murawa ciężka i śliska, piłka przyspiesza na mokrej trawie, w polu karnym stoją kałuże.`, `🌧 Deszcz${t}: obsługa zdążyła tylko wygrabić wodę spod bramek — będzie ślisko.`],
      sztorm: [`🌊 Wichura${t} — chorągiewki przy narożnikach wygięte, piłka po wybiciu bramkarza potrafi wrócić na połowę.`],
      wiatr: [`🌬 Mocno wieje${t} — długie piłki i dośrodkowania będą loterią.`, `🌬 Silny wiatr wzdłuż boiska${t}; flagi na masztach prosto jak deska.`],
      snieg: pw.zimowa === false
        ? [`❄️ Pada śnieg${t}, ale płyta zostaje zielona — sędzia po kontroli boiska zostawił zwykłą piłkę; kolorowa zlewałaby się z trawą.`]
        : [`❄️ Śnieg${t}: linie odśnieżone i podmalowane, w grze ${pw.pilkaZimowa ?? "piłka w zimowym kolorze"} — biała zginęłaby na tle zaśnieżonej murawy.`],
      mroz: [`🥶 Mróz${t} — twarda murawa, rezerwowi pod kocami i w puchowych kurtkach, zawodnicy w rękawiczkach i termice.`],
      mgla: [`🌫 Mgła${t} — przed meczem sędzia stanął na linii bramkowej i sprawdził, czy widać drugą bramkę. Widać — gramy.`],
      upal: [`🥵 Upał${t} — przy liniach stoją skrzynki z wodą, zawodnicy piją przy każdej przerwie w grze.`],
    };
    const w = opis[pw.kod]; if (w) dodaj(L.z(w));
    // śnieg leży na płycie, choć już nie pada (mróz, pochmurno…): decyzja sędziego o piłce zimowej
    if (pw.zimowa && pw.kod !== "snieg") dodaj(`❄️ Na płycie leży śnieg — sędzia przy kontroli boiska zarządził grę piłką zimową: ${pw.pilkaZimowa ?? "piłka w zimowym kolorze"}.`);
    if (pw.wiatr) dodaj(`🌬 W 1. połowie z wiatrem gra ${nazwaKl(s, m, pw.wiatr.zWiatrem1)}${m.losowanie?.wybor === "bramka" ? " — kapitan wybrał tę stronę po wygranym losowaniu" : ""}.`);
  }
  if (R.ilePogody >= 6) return out;
  // przerwa (46' 2. połowy): zmiana stron przy wietrze, odśnieżanie, zmiana piłki
  if (m.polowa === 2 && m.min === 46) {
    if (pw.wiatr && raz("pog:wiatr2")) dodaj(`🌬 Zmiana stron — teraz z wiatrem gra ${nazwaKl(s, m, pw.wiatr.zWiatrem1 === "dom" ? "gosc" : "dom")}.`);
    if (pw.kod === "snieg" && raz("pog:odsniez")) dodaj(L.z(["❄️ W przerwie obsługa z łopatami odśnieżała pola karne i linie bramkowe.", "❄️ Przerwa na odśnieżanie: dmuchawy i łopaty przy liniach, sędzia sprawdza narożniki."]));
    if (pw.kod === "deszcz" && raz("pog:przerwaDeszcz")) dodaj("🌧 W przerwie kilku zawodników zmieniło korki na wkręty — przy takiej murawie lanki się nie sprawdzają.");
  }
  // w trakcie: rzadkie migawki (szansa na minutę) — tylko w czasie gry
  if (m.min > 3 && !m.koniec && L.szansa(0.035)) {
    const st: "dom" | "gosc" = L.szansa(0.5) ? "dom" : "gosc";
    const klub = dopKlubu(nazwaKl(s, m, st)); // dopełniacz: „obrońca Jagiellonii”, „podanie Avii”
    const tv = op ? op.grafika === "pelna" || op.grafika === "regionalna" || op.grafika === "stream" : true;
    const ev: Record<string, string[]> = {
      deszcz: [`💦 Piłka staje w kałuży przed polem karnym — obrońca ${klub} ratuje się wybiciem na aut.`, `💦 Poślizg przy wślizgu — zawodnik ${klub} sunie dwa metry po mokrej trawie.`, `💦 Mokra piłka wyślizguje się bramkarzowi z rąk, na szczęście dla niego do boku.`],
      sztorm: [`🌊 Podmuch zatrzymuje wybicie bramkarza w powietrzu — piłka spada na 30. metrze.`, `🌊 Wiatr porywa reklamę zza bramki, porządkowi gonią ją po bieżni.`],
      wiatr: [`🌬 Dośrodkowanie ${klub} zniesione przez wiatr — piłka ląduje za linią końcową.`, `🌬 Strzał z dystansu z wiatrem — piłka nabiera dziwnej rotacji, bramkarz broni na raty.`],
      snieg: [`❄️ Sypie coraz mocniej — gospodarze odśnieżają pole karne łopatami w trakcie przerwy w grze.`, `❄️ Piłka hamuje w śniegu, podanie ${klub} nie dochodzi do adresata.`],
      mroz: [`🥶 Twarda murawa — piłka odbija się wysoko, trudno ją opanować.`],
      mgla: [`🌫 Mgła gęstnieje — z trybuny ledwo widać bramkę po drugiej stronie.`, tv ? `🌫 Komentator przyznaje, że akcję pod drugą bramką widzi tylko na monitorze.` : `🌫 Kibice przy barierce dopytują się nawzajem, co się dzieje pod drugą bramką.`],
      upal: [`🥵 Krótka przerwa w grze — zawodnicy ${klub} łapią bidony przy linii.`, `🥵 Tempo wyraźnie spadło, w słońcu nikt nie ma siły na pressing.`],
    };
    const w = ev[pw.kod];
    if (w && R.ilePogody < 6) { const i = L.int(0, w.length - 1); if (raz(`pog:ev:${pw.kod}:${i}`)) dodaj(w[i]); } // każda migawka raz na mecz
    // mgła: przy gęstnieniu sędzia przerywa grę na kilka minut (zwyczajowy test widoczności między bramkami)
    if (pw.kod === "mgla" && m.min >= 15 && L.szansa(0.25) && raz("pog:mglaStop")) {
      const ile = L.int(3, 7);
      m.dolicz[m.polowa >= 2 ? 1 : 0] += ile;
      dodaj(`🌫 Sędzia przerywa grę — z linii bramkowej nie widać drugiej bramki. Po ${ile} minutach mgła się podnosi i gra toczy się dalej; czas zostanie doliczony.`);
    }
  }
  return out;
}
