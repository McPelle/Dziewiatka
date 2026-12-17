// #32 Rozstanie trenera gracza z klubem z własnej inicjatywy:
//  • rozwiązanie umowy za porozumieniem stron — odprawa negocjowana z zarządem (zarząd, który traci cierpliwość, chętnie
//    zapłaci część kontraktu, by mieć spokój; zarząd, który Cię ceni, puści Cię tylko bez odprawy),
//  • rezygnacja (jednostronne rozwiązanie): przy umowie zawodowej — kara umowna/odszkodowanie z kontraktu (spór może trafić
//    do Piłkarskiego Sądu Polubownego PZPN), przy półzawodowej — miesiąc wypowiedzenia, przy amatorskiej — bez kosztów,
//  • zapowiedź odejścia z końcem sezonu (umowa nie zostanie przedłużona; szatnia i zarząd wiedzą, że to ostatnie miesiące).
// Skutki: pieniądze (portfel trenera / kasa klubu), renoma, reakcja zarządu i kibiców (zależna od miejsca w tabeli),
// wpis w historii kariery i dzienniku, klub dostaje trenera tymczasowego, a trener przechodzi w okres „bez pracy”.
import { tabelaLigi } from "../swiat";
import { zapiszMoment } from "../dziennik";
import { zKlubem, zKlubu } from "../odmiana";
import { zl } from "../losuj";
import type { StanGry } from "../types";
import { stanKaruzeli, wariant, wiad } from "./stan";
import { zapewnijBezPracy } from "./bezPracy";

export type TypRozstania = "porozumienie" | "rezygnacja" | "zapowiedz";

export interface OpcjeRozstania {
  typUmowy: "zawodowy" | "polprofesjonalny" | "amator";
  pozostaloSezonow: number;
  wartoscPozostala: number;
  odprawa: number;
  /** zarząd zgadza się na porozumienie? (przy wysokim zaufaniu — tylko bez odprawy) */
  postawaZarzadu: "zatrzymuje" | "obojetny" | "chetnie";
  karaRezygnacji: number;
  miejsce: number; druzyn: number;
  strefaSpadku: boolean; czolowka: boolean;
  reakcjaKibicow: string;
  mozliwaZapowiedz: boolean;
}

const typUmowy = (p: number) => (p <= 3 ? "zawodowy" : p <= 5 ? "polprofesjonalny" : "amator") as OpcjeRozstania["typUmowy"];

export function opcjeRozstania(s: StanGry): OpcjeRozstania | null {
  const k = s.kluby[s.mojKlub]; if (!k || s.zwolniony) return null;
  const l = s.ligi[k.poziom - 1]; const n = l?.terminarz.length || 30;
  const tab = l ? tabelaLigi(s, l) : []; const m = tab.findIndex((w) => w.klubId === k.id) + 1; const z = tab.length || 1;
  const pozostalo = Math.max(0, (s.trenerKontraktDo ?? s.sezon) - s.sezon) + Math.max(0, 1 - s.kolejka / n);
  const pensja = s.trenerPensja ?? 0; const t = typUmowy(k.poziom);
  const wartosc = Math.round(pensja * pozostalo / 100) * 100;
  const postawa = s.zarzad >= 70 ? "zatrzymuje" : s.zarzad >= 40 ? "obojetny" : "chetnie";
  const odprawa = t === "amator" ? 0 : postawa === "zatrzymuje" ? 0 : Math.round(wartosc * (postawa === "chetnie" ? 0.55 : 0.3) / 100) * 100;
  const kara = t === "zawodowy" ? Math.round(wartosc * 0.35 / 100) * 100 : t === "polprofesjonalny" ? Math.round(pensja / 10 / 100) * 100 : 0;
  const strefa = m > 0 && m > z - Math.max(2, Math.round(z * 0.17)); const czolo = m > 0 && m <= Math.max(2, Math.ceil(z * 0.2));
  const reakcja = czolo ? "kibice będą wściekli — drużyna walczy o najwyższe cele" : strefa ? (s.zarzad < 40 ? "część kibiców odetchnie z ulgą, część powie, że uciekasz z tonącego okrętu" : "kibice uznają, że zostawiasz drużynę w potrzebie")
    : (s.zaufanieKibicow ?? 60) >= 65 ? "trybuny będą żałować — lubią Cię" : "przyjmą to spokojnie";
  return { typUmowy: t, pozostaloSezonow: Math.round(pozostalo * 10) / 10, wartoscPozostala: wartosc, odprawa, postawaZarzadu: postawa, karaRezygnacji: kara,
    miejsce: m, druzyn: z, strefaSpadku: strefa, czolowka: czolo, reakcjaKibicow: reakcja, mozliwaZapowiedz: !s.koniecSezonu && (s.trenerKontraktDo ?? s.sezon) >= s.sezon && stanKaruzeli(s).zapowiedz?.sezon !== s.sezon };
}

const PRASA_PORO = [
  "„Rozstajemy się w zgodzie” — wspólny komunikat klubu i trenera.", "Klub dziękuje za współpracę i życzy powodzenia — strony nie ujawniają szczegółów porozumienia.",
  "Prezes na konferencji: „Trener sam przyszedł z inicjatywą, uszanowaliśmy to.”", "Komunikat w mediach klubowych: umowa rozwiązana za porozumieniem stron.",
];
const PRASA_REZ = [
  "Rezygnacja zaskoczyła zarząd — klub zapowiada wyciągnięcie konsekwencji finansowych z umowy.", "„Dowiedzieliśmy się z mediów” — chłodny komunikat klubu po Twojej rezygnacji.",
  "Prezes: „Umowy trzeba szanować.” Prawnicy klubu analizują zapisy kontraktu.", "Rezygnacja z dnia na dzień — szatnia dowiaduje się na porannym treningu.",
];
const KIBICE: Record<string, string[]> = {
  czolo: ["Na forum kibiców burza: „Zostawił nas w walce o awans!”", "Transparent na płocie ośrodka treningowego: „Kapitan nie schodzi z mostka”."],
  strefa: ["Kibice podzieleni: jedni dziękują za pracę, inni piszą o ucieczce z tonącego okrętu.", "Na trybunach ulga i złość naraz — „może nowy coś zmieni”."],
  spokoj: ["Kibice przyjmują decyzję spokojnie — „dziękujemy za pracę”.", "Krótkie podziękowania w mediach społecznościowych kibiców."],
};

/** Wykonanie rozstania. Zwraca błąd albo null. */
export function rozstanieZKlubem(s: StanGry, typ: TypRozstania): string | null {
  const o = opcjeRozstania(s); const k = s.kluby[s.mojKlub];
  if (!o || !k) return "Nie prowadzisz klubu.";
  if (s.meczLive && !s.meczLive.koniec) return "Najpierw dokończ mecz.";
  const K = stanKaruzeli(s);
  if (typ === "zapowiedz") {
    if (!o.mozliwaZapowiedz) return "Odejście z końcem sezonu już zapowiedziane (albo sezon się kończy).";
    s.trenerKontraktDo = s.sezon;
    s.propozycjaTrenera = { pensja: s.trenerPensja ?? 0, lata: 1, rundy: 3, status: "odrzucona" };
    K.zapowiedz = { sezon: s.sezon, klub: k.nazwa };
    s.zarzad = Math.max(0, s.zarzad - 4);
    for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.morale = Math.max(0, z.morale - 2); }
    K.rozstania.push({ sezon: s.sezon, kolejka: s.kolejka, klub: k.nazwa, typ: "zapowiedz", kwota: 0, opis: "Zapowiedź odejścia z końcem sezonu." });
    wiad(s, `📣 Ogłaszasz, że po sezonie odchodzisz ${zKlubu(k.nazwa)}. Zarząd przyjmuje to chłodno (zaufanie −4), w szatni pytania o przyszłość. Umowa wygaśnie po ostatniej kolejce — do tego czasu walczysz o cel.`);
    zapiszMoment(s, { klucz: `zapowiedz|${k.nazwa}|${s.sezon}`, typ: "kontrakt", ikona: "📣", tytul: `Zapowiedź odejścia ${zKlubem(k.nazwa)}`, opis: "Odejście z końcem sezonu." });
    return null;
  }
  let kwota = 0; let opis = "";
  const bpPowod = typ === "porozumienie" ? "porozumienie" : "rezygnacja";
  let portfelZmiana = 0;
  if (typ === "porozumienie") {
    kwota = o.odprawa; k.kasa -= kwota; portfelZmiana = kwota;
    K.renomaMod -= 0.5;
    opis = kwota ? `Porozumienie stron, odprawa ${zl(kwota)}.` : "Porozumienie stron bez odprawy.";
    wiad(s, `🤝 Umowa ${zKlubem(k.nazwa)} rozwiązana za porozumieniem stron${kwota ? ` — odprawa ${zl(kwota)} (${Math.round(kwota / Math.max(1, o.wartoscPozostala) * 100)}% wartości pozostałej części kontraktu)` : o.postawaZarzadu === "zatrzymuje" ? " — zarząd chciał Cię zatrzymać, zgodził się tylko bez odprawy" : ""}. ${wariant(s, "roz.poro", PRASA_PORO)}`);
  } else {
    kwota = o.karaRezygnacji; portfelZmiana = -kwota; k.kasa += kwota;
    K.renomaMod -= 2 + (o.strefaSpadku ? 2 : 0) + (o.czolowka ? 1 : 0);
    opis = kwota ? `Rezygnacja, kara umowna ${zl(kwota)}.` : "Rezygnacja (umowa amatorska, bez kosztów).";
    wiad(s, `🚪 Rezygnujesz z pracy w klubie ${k.nazwa}. ${wariant(s, "roz.rez", PRASA_REZ)}${kwota ? ` Kara umowna z kontraktu: ${zl(kwota)} — płacisz z własnej kieszeni${o.typUmowy === "zawodowy" ? "; przy sporze sprawa trafiłaby do Piłkarskiego Sądu Polubownego PZPN" : " (miesiąc wypowiedzenia)"}.` : ""}`);
  }
  wiad(s, `📣 ${wariant(s, `roz.kib.${o.czolowka ? "czolo" : o.strefaSpadku ? "strefa" : "spokoj"}`, KIBICE[o.czolowka ? "czolo" : o.strefaSpadku ? "strefa" : "spokoj"])}`);
  // zamknięcie etapu kariery
  const kar = s.trenerKariera ?? []; const ost = kar[kar.length - 1]; if (ost && ost.do === null) ost.do = s.sezon;
  K.rozstania.push({ sezon: s.sezon, kolejka: s.kolejka, klub: k.nazwa, typ: typ === "porozumienie" ? "porozumienie" : "rezygnacja", kwota, opis });
  zapiszMoment(s, { klucz: `rozstanie|${k.nazwa}|${s.sezon}|${s.kolejka}`, typ: "odejscie", ikona: typ === "porozumienie" ? "🤝" : "🚪", tytul: typ === "porozumienie" ? `Rozstanie ${zKlubem(k.nazwa)} za porozumieniem` : `Rezygnacja z pracy w klubie ${k.nazwa}`, opis, waga: 2 });
  s.zwolniony = true; s.powodWolny = "wygasl"; s.propozycjaTrenera = undefined;
  s.ofertyTrenera = (s.ofertyTrenera ?? []).filter((x) => !x.obecny).map((x) => ({ ...x, odstepne: 0 }));
  const bp = zapewnijBezPracy(s, bpPowod, 0);
  if (bp) { bp.portfel = Math.max(0, bp.portfel + portfelZmiana); bp.swiezosc = Math.max(bp.swiezosc, 45); }
  return null;
}
