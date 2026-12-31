// Bezpieczeństwo meczów (wg ustawy o bezpieczeństwie imprez masowych — uproszczone):
// • impreza masowa = stadion udostępnia co najmniej 1000 miejsc → organizator (klub) MUSI zapewnić służbę
//   porządkową i informacyjną: min. 10 osób na każde 300 widzów (mecz podwyższonego ryzyka: 15 na 300),
//   kierownika ds. bezpieczeństwa i zabezpieczenie medyczne — za to płaci KLUB (firma ochroniarska),
// • policja działa z urzędu (bez opłat) — przy meczach podwyższonego ryzyka pododdziały prewencji,
// • poniżej 1000 miejsc to nie impreza masowa — wystarczą porządkowi (wolontariusze klubu).
// Jakość firmy i liczebność obsady decydują o incydentach: race, rzucanie przedmiotów, wtargnięcia, bójki → kary.
import { polowaLigi } from "./kalendarz";
import { karaZaDyskryminacje } from "./generatorDyscypliny/przepisy";
import { opisProcedury, przebiegProcedury } from "./spiker/bezpieczenstwo";
import { los, losInt, szansa, wybierz, zl, odm, losInt as losIntG, szansa as szansaG, wybierz as wybierzG } from "./losuj";
import { dopKlubu, narzKlubu } from "./odmiana";
import type { Klub, StanGry } from "./types";
import { samorzadKlubu } from "./audyt2026/samorzad";
import { wMiejscowosci } from "./audyt2026/miejsce";
import { sluzbyMeczu } from "./kibiceRelacje/mecz";
import { mnoznikRecydywy, zapiszKareKibicow } from "./kibiceRelacje/stan";
import { Los } from "./generatorKibicow/los";
import { losZ, zLosem } from "./generatorTreningu/los";
import { zarejestrujKare, zarejestrujZdarzenie } from "./trybunyKibicow/stan";
import type { TypZdarzenia } from "./trybunyKibicow/typy";

export type FirmaOchrony = "wolontariusze" | "lokalna" | "standard" | "premium";
/** Firmy (fikcyjne nazwy) — stawka za osobę na mecz i jakość (0–1). */
export const FIRMY_OCHRONY: Record<FirmaOchrony, { nazwa: string; stawka: number; jakosc: number; opis: string; licencja: boolean }> = {
  wolontariusze: { nazwa: "Porządkowi klubowi (wolontariusze)", stawka: 40, jakosc: 0.25, opis: "Kibice-wolontariusze w kamizelkach. Tylko gdy to nie jest impreza masowa (do 999 miejsc).", licencja: false },
  lokalna: { nazwa: "„Gród” Ochrona — firma lokalna", stawka: 160, jakosc: 0.45, opis: "Tania, z licencją, ale mało doświadczona przy dużych meczach.", licencja: true },
  standard: { nazwa: "„Bastion Security” — firma regionalna", stawka: 230, jakosc: 0.68, opis: "Solidna obsada imprez masowych, wyszkoleni stewardzi.", licencja: true },
  premium: { nazwa: "„Tarcza Arena Services” — firma stadionowa", stawka: 320, jakosc: 0.88, opis: "Specjaliści od meczów podwyższonego ryzyka: wywiad kibicowski, monitoring, grupy interwencyjne.", licencja: true },
};
export interface UstawieniaOchrony { firma: FirmaOchrony; obsada: number /* 1 = minimum ustawowe */; wsparcieOpraw?: boolean }
export const ustawieniaOchrony = (s: StanGry): UstawieniaOchrony => (s.ochrona ??= { firma: (s.kluby[s.mojKlub]?.pojemnosc ?? 0) < 1000 || (s.kluby[s.mojKlub]?.poziom ?? 1) >= 5 ? "wolontariusze" : "lokalna", obsada: 1.1 }); // małe boiska: porządkowi-wolontariusze (bez imprezy masowej)

export interface Zabezpieczenie {
  masowa: boolean; podwyzszoneRyzyko: boolean; minimum: number; /** łatka 1.17: minimalna liczba członków służby porządkowej (20% / 50%) */ minimumPorzadkowej?: number; ochroniarze: number; koordynatorzy: number;
  policja: number; radiowozy: number; medyczne: number; koszt: number; firma: FirmaOchrony; jakosc: number; zgodne: boolean;
}

/** Łatka 1.17 — ustawa o bezpieczeństwie imprez masowych (rozporządzenie o liczbie służb): zwykła impreza — co najmniej 10 członków
 *  służby porządkowej i informacyjnej na pierwsze 300 osób i 1 na każde kolejne 100 (min. 20% to służba porządkowa); podwyższone
 *  ryzyko — co najmniej 15 na pierwsze 200 osób i 2 na każde kolejne 100 (min. 50% porządkowej). */
export function minimumSluzbUBIM(widzowie: number, ryzyko: boolean): { razem: number; porzadkowa: number } {
  if (widzowie <= 0) return { razem: 0, porzadkowa: 0 };
  const razem = ryzyko ? 15 + 2 * Math.ceil(Math.max(0, widzowie - 200) / 100) : 10 + Math.ceil(Math.max(0, widzowie - 300) / 100);
  return { razem, porzadkowa: Math.ceil(razem * (ryzyko ? 0.5 : 0.2)) };
}

/** Mecz podwyższonego ryzyka: derby albo kosa kibiców pierwszych drużyn (jak w szybkim modelu sezonu). */
export const meczPodwyzszonegoRyzyka = (s: StanGry, kd: Klub, kg: Klub | undefined, derby: boolean): boolean => derby || sluzbyMeczu(s, kd, kg).kosa;
/** Polewaczka policji czeka w gotowości: impreza masowa podwyższonego ryzyka od Ekstraklasy do III ligi (MODEL: granica szczebla;
 *  użycie na meczu III ligi Flota – Elana: tvp.info/92349009, sprawdzone 30.12.2026). */
export const polewaczkaNaMeczu = (kd: Pick<Klub, "poziom" | "pojemnosc"> | undefined, widzowie: number, ryzyko: boolean): boolean => !!kd && ryzyko && widzowie > 0 && kd.pojemnosc >= 1000 && kd.poziom <= 4;

/** Plan zabezpieczenia meczu u siebie: ile osób wymaga ustawa, ile wystawia firma, ile policji, koszt.
 *  `kg` (łatka 1.9) — gość: relacja kibiców pierwszych drużyn zmienia obsadę (zgoda: mniej policji i ochrony ponad minimum,
 *  kosa: więcej policji i stewardów); minimum ustawowe zostaje nienaruszone. */
export function planZabezpieczenia(s: StanGry, kd: Klub, widzowie: number, ryzyko: boolean, kg?: Klub): Zabezpieczenie {
  const u = ustawieniaOchrony(s);
  const sl = sluzbyMeczu(s, kd, kg);
  // Łatka 1.3: od IV ligi w dół klub, który nie spodziewa się tysiąca widzów, udostępnia najwyżej 999 miejsc (częsta praktyka
  // klubów amatorskich na dawnych dużych stadionach) — mecz nie jest wtedy imprezą masową; wcześniej okręgówka na stadionie
  // na 1000+ miejsc płaciła licencjonowanej ochronie ~3 tys. zł za mecz przy 80 widzach.
  const masowa = kd.pojemnosc >= 1000 && widzowie > 0 && (kd.poziom <= 4 || widzowie >= 1000);
  const ms = minimumSluzbUBIM(widzowie, ryzyko);
  const minimum = masowa ? ms.razem : Math.max(widzowie > 0 ? 4 : 0, Math.ceil(widzowie / 120));
  let firma = u.firma;
  if (masowa && firma === "wolontariusze") firma = "lokalna"; // przy imprezie masowej wymagana licencjonowana służba
  const bazaOchr = Math.round(minimum * Math.max(0.6, u.obsada));
  const ochroniarze = Math.max(Math.min(bazaOchr, minimum), Math.round(bazaOchr * sl.stewardzi));
  const koordynatorzy = masowa ? Math.max(1, Math.ceil(ochroniarze / 25)) : 0;
  const policja = !masowa ? (ryzyko ? 4 : 0) : Math.round((ryzyko ? 60 : 8) + widzowie / (ryzyko ? 40 : 600)) * (kd.poziom <= 2 ? 1.6 : kd.poziom <= 4 ? 1 : 0.6) * sl.policja;
  const radiowozy = Math.max(policja > 0 ? 1 : 0, Math.round(policja / 9));
  const medyczne = masowa ? (widzowie > 5000 ? 2400 : 1200) : 0;
  const f = FIRMY_OCHRONY[firma];
  const koszt = Math.round((ochroniarze + koordynatorzy * 1.6) * f.stawka + medyczne + (u.wsparcieOpraw && widzowie > 0 ? Math.min(15000, 300 + widzowie * 0.4) : 0));
  return { masowa, podwyzszoneRyzyko: ryzyko, minimum, ochroniarze, koordynatorzy, policja: Math.round(policja), radiowozy, medyczne, koszt, firma, jakosc: f.jakosc, zgodne: !masowa || u.obsada >= 1, ...(masowa ? { minimumPorzadkowej: ms.porzadkowa } : {}) };
}

export type TypIncydentu = "race" | "przedmioty" | "wtargniecie" | "bojka" | "transparent" | "oprawa";
export interface Incydent { typ: TypIncydentu; min: number; sektor: "gospodarzy" | "gosci"; opis: string; opanowany: boolean; /** 2.4.0: minuty przerwy w grze przez dym (podnoszą karę) */ przerwa?: number; /** łatka 1.10: zdarzenie w rejestrze (s.trybunyKibicow) */ id?: string; /** łatka 1.17: transparent / okrzyki o treści dyskryminacyjnej (RD art. 67) */ dyskryminacja?: boolean }

/** Prawdopodobieństwo incydentu w minucie meczu (dla meczu na żywo) i w całym meczu (symulacja). */
export function ryzykoIncydentow(s: StanGry, kd: Klub, kg: Klub, widzowie: number, derby: boolean, z?: Zabezpieczenie): number {
  if (widzowie <= 0) return 0;
  const kibice = (k: Klub) => (k.poziom <= 2 ? 1.3 : k.poziom <= 4 ? 1 : k.poziom <= 6 ? 0.55 : 0.25) * (0.6 + (k.renoma ?? 0.5) * 0.8);
  const wyp = Math.min(1, widzowie / Math.max(1, kd.pojemnosc || widzowie)); // łatka 1.10: frekwencja — pełny stadion ×1,15, pustawy ×0,55
  const baza = (derby ? 0.42 : 0.08) * (kibice(kd) * 0.6 + kibice(kg) * 0.4) * sluzbyMeczu(s, kd, kg).ryzyko * (0.55 + 0.6 * wyp); // łatka 1.9: zgoda ×0,35, kosa ×1,6
  const ochr = z ? (1.35 - z.jakosc * 0.75) * (z.zgodne ? Math.max(0.65, 1.3 - (ustawieniaOchrony(s).obsada - 1) * 0.9) : 1.9) : 1;
  return Math.min(0.85, baza * ochr); // łatka 1.10: nawet mecz z kosą nie zawsze kończy się zdarzeniem
}

const OPIS: Record<TypIncydentu, (sek: string) => string> = {
  race: (sk) => `W sektorze ${sk} odpalono race — odpalający w czarnych pelerynach i kominiarkach, zasłonięci flagami. Dym zasnuwa boisko, sędzia przerywa grę.`,
  przedmioty: (sk) => `Z sektora ${sk} lecą na murawę zapalniczki i kubki. Sędzia zatrzymuje mecz, spiker apeluje o spokój.`,
  wtargniecie: (sk) => `Kibic z sektora ${sk} wbiega na murawę! Stewardzi ruszają w pogoń.`,
  bojka: (sk) => `Przepychanki w sektorze ${sk} — grupa interwencyjna ochrony i policja wchodzą na trybunę.`,
  transparent: (sk) => `W sektorze ${sk} zawisł obraźliwy transparent — delegat odnotowuje w protokole.`,
  oprawa: (sk) => `Sektor ${sk} prezentuje wielką oprawę — sektorówka na całą trybunę, flagi i doping!`,
};
/** Losuje incydent (mecz na żywo / symulacja). `opanowany` — czy ochrona szybko zareagowała. */
export function losujIncydent(min: number, z: Zabezpieczenie | undefined, derby: boolean, L?: Los, gosciObecni = true): Incydent {
  const pula: TypIncydentu[] = derby ? ["race", "race", "przedmioty", "wtargniecie", "bojka", "transparent"] : ["race", "przedmioty", "wtargniecie", "wtargniecie", "transparent"];
  const typ: TypIncydentu = L ? L.jeden(pula) : wybierz(pula)!;
  const sektor: "gospodarzy" | "gosci" = gosciObecni && (L ? L.szansa(derby ? 0.5 : 0.6) : szansa(derby ? 0.5 : 0.6)) ? "gosci" : "gospodarzy";
  const sk = sektor === "gosci" ? "gości" : "gospodarzy";
  const p = z ? 0.25 + z.jakosc * 0.7 : 0.5;
  const dysk = typ === "transparent" && min % 3 === 0; // łatka 1.17: część transparentów ma treści dyskryminacyjne (bez dodatkowego losowania)
  return { typ, min, sektor, opis: dysk ? `W sektorze ${sk} pojawia się transparent o treści dyskryminacyjnej i słychać rasistowskie okrzyki — delegat odnotowuje w protokole, spiker apeluje o ich zaprzestanie.` : OPIS[typ](sk), opanowany: L ? L.szansa(p) : szansa(p), ...(dysk ? { dyskryminacja: true } : {}) };
}

/** Łatka 1.10: incydenty meczu — deterministycznie (ziarno: sezon, kolejka, kluby), zależne od relacji (kosa ×1,6, zgoda ×0,35),
 *  kategorii meczu, frekwencji i ochrony. Wspólne dla meczów klubu gracza i meczów świata (oba tryby). */
export function incydentyMeczu(s: StanGry, kd: Klub, kg: Klub, widzowie: number, derby: boolean, z?: Zabezpieczenie, gosciObecni = true): Incydent[] {
  if (widzowie <= 0) return [];
  const L = new Los(`rozroby|${s.sezon}|${s.kolejka}|${kd.id}|${kg.id}`);
  const r = ryzykoIncydentow(s, kd, kg, widzowie, derby, z);
  const inc: Incydent[] = [];
  if (L.szansa(r)) inc.push(losujIncydent(L.int(5, 88), z, derby, L, gosciObecni));
  if (derby && L.szansa(r * 0.4)) inc.push(losujIncydent(L.int(5, 88), z, derby, L, gosciObecni));
  return inc.sort((a, b) => a.min - b.min);
}

const TYP_ZDARZENIA: Record<TypIncydentu, TypZdarzenia | null> = { race: "pirotechnika", przedmioty: "przedmioty", wtargniecie: "wtargniecie", bojka: "bojka", transparent: "zakazane_zachowanie", oprawa: null };
/** Organ dyscyplinarny wg szczebla gospodarza (R065): Komisja Ligi Ekstraklasy, Komisja Dyscyplinarna PZPN (I–III liga),
 *  wydział dyscypliny wojewódzkiego ZPN (IV liga i niżej). */
export const organDyscyplinarny = (poziom: number) => (poziom <= 1 ? "Komisja Ligi Ekstraklasy" : poziom <= 4 ? "Komisja Dyscyplinarna PZPN" : "Wydział Dyscypliny ZPN");
/** Łatka 1.10: zdarzenie incydentu w rejestrze (raz na incydent) — kary wskazują na nie (kary tylko za zdarzenia). */
export function zdarzenieIncydentu(s: StanGry, kd: Klub, kg: Klub, i: Incydent, winny: Klub): string | undefined {
  if (i.id) return i.id;
  const typ = TYP_ZDARZENIA[i.typ]; if (!typ) return undefined;
  i.id = zarejestrujZdarzenie(s, { rozgrywki: "liga", mecz: `${kd.id}|${kg.id}`, klubId: winny.id, typ, sektor: i.sektor, opanowany: i.opanowany, min: i.min });
  return i.id;
}

/** Kara (Komisja Ligi / Wydział Dyscypliny) za incydent — skala wg szczebla, dwa razy więcej, gdy ochrona nie opanowała;
 *  łatka 1.9: recydywa kibiców klubu w sezonie podnosi karę (+25% za każde wcześniejsze zdarzenie, najwyżej ×2). */
function kara(s: StanGry, kd: Klub, kg: Klub, i: Incydent, winny: Klub): number {
  const zid = zdarzenieIncydentu(s, kd, kg, i, winny); if (!zid) return 0; // bez zdarzenia nie ma kary
  // 2.1.18: kwota bazowa z ziarna zdarzenia (mecz, winny, typ, minuta), nie z globalnego strumienia losowań — w meczu klubu gracza
  // kariera zawodnika i menedżer zużywają losowania w innej kolejności (trening 1:1, asystent), a kara ma wyjść ta sama (latka110).
  // Jedno losowanie ze strumienia zużyte jak dotąd (dawny los(0.8, 1.25)) — reszta gry losuje dalej bez przesunięcia.
  Math.random();
  const k = zLosem(losZ("kara", s.sezon, s.kolejka, kd.id, kg.id, winny.id, i.typ, i.min), () => karaBazowa(kd, i)) * mnoznikRecydywy(s, winny.id);
  const r = Math.round((k * (1 + 0.2 * (i.przerwa ?? 0))) / 100) * 100; zapiszKareKibicow(s, winny.id, r); // G38: dłuższa przerwa = wyższa kara
  if (i.sektor === "gosci" && (i.przerwa ?? 0) >= 4) { const x = (winny.sankcje ??= {}); x.zakazWyjazdowy = Math.max(x.zakazWyjazdowy ?? 0, 1); zarejestrujKare(s, { zdarzenie: zid, klubId: winny.id, organ: organDyscyplinarny(kd.poziom), sankcja: "zakaz_wyjazdowy", kwota: 0, ile: 1 }); }
  zarejestrujKare(s, { zdarzenie: zid, klubId: winny.id, organ: organDyscyplinarny(kd.poziom), sankcja: "grzywna", kwota: r });
  return r;
}
function karaBazowa(kd: Klub, i: Incydent): number {
  const skala = [40000, 20000, 9000, 4000, 2000, 1200, 700, 500, 400][Math.min(8, kd.poziom - 1)];
  const w = { race: 1, przedmioty: 0.7, wtargniecie: 0.5, bojka: 1.4, transparent: 0.6, oprawa: 0 }[i.typ];
  const k = Math.round((skala * w * (i.opanowany ? 0.6 : 1.2) * los(0.8, 1.25)) / 100) * 100;
  return i.dyskryminacja ? karaZaDyskryminacje(k) : k; // RD art. 67: treści dyskryminacyjne — klub min. 5 000 zł
}

/**
 * Rozliczenie bezpieczeństwa meczu u siebie: koszt ochrony (płaci klub), incydenty i kary, opinia policji.
 * `incydentyLive` — gdy mecz był oglądany na żywo (wtedy nie losujemy drugi raz).
 */
export function rozliczBezpieczenstwo(s: StanGry, kd: Klub, kg: Klub, widzowie: number, derby: boolean, incydentyLive?: Incydent[]): string[] {
  const wp: string[] = [];
  const z = planZabezpieczenia(s, kd, widzowie, derby, kg);
  kd.kasa -= z.koszt;
  s.ostatnieZabezpieczenie = { ...z, widzowie, rywal: kg.nazwa, incydenty: [] };
  if (widzowie <= 0) return wp;
  let inc: Incydent[] = incydentyLive ?? incydentyMeczu(s, kd, kg, widzowie, derby, z); // łatka 1.10: deterministycznie, wspólnie ze światem
  const opisZab = z.masowa
    ? `🛡 Zabezpieczenie: ${z.ochroniarze} stewardów (${FIRMY_OCHRONY[z.firma].nazwa}${z.zgodne ? "" : " — PONIŻEJ minimum ustawowego!"}), ${z.koordynatorzy} koord., policja z urzędu: ${z.policja} funkcjonariuszy, ${z.radiowozy} radiowozów${polewaczkaNaMeczu(kd, widzowie, derby) ? ", armatka wodna w gotowości" : ""}. Koszt dla klubu: ${zl(z.koszt)}.`
    : `🛡 Porządek: ${z.ochroniarze} porządkowych (${FIRMY_OCHRONY[z.firma].nazwa}). Koszt: ${zl(z.koszt)}.`;
  if (derby || !z.zgodne || inc.some((i) => i.typ !== "oprawa")) wp.push(opisZab); // zwykłe mecze bez zdarzeń — tylko w panelu Bezpieczeństwo
  let suma = 0;
  for (const i of inc) {
    if (i.typ === "oprawa") { wp.push(`🎆 ${i.opis}`); continue; }
    const k = kara(s, kd, kg, i, i.sektor === "gosci" ? kg : kd);
    if (i.sektor === "gosci" && !i.opanowany && i.id) zarejestrujKare(s, { zdarzenie: i.id, klubId: kd.id, organ: organDyscyplinarny(kd.poziom), sankcja: "grzywna", kwota: Math.round(k * 0.4 / 100) * 100 }); // organizator współodpowiada
    // kibice gości: karę płaci klub gości; gospodarz — tylko gdy jego ochrona zawiodła (organizator imprezy)
    if (i.sektor === "gosci" && i.opanowany) { kg.kasa = Math.max(0, kg.kasa - k); wp.push(`🚨 ${i.min}' ${i.opis} Ochrona szybko opanowała sytuację. Kara dla ${dopKlubu(kg.nazwa)}: ${zl(k)}.`); continue; }
    if (i.sektor === "gosci") kg.kasa = Math.max(0, kg.kasa - k);
    suma += i.sektor === "gosci" ? Math.round(k * 0.4 / 100) * 100 : k;
    wp.push(`🚨 ${i.min}' ${i.opis} ${i.opanowany ? "Ochrona szybko opanowała sytuację." : kd.poziom >= 7 ? "Gospodarz zawodów i porządkowi rozdzielili awanturników, sędzia opisał zajście w sprawozdaniu." : derby && i.typ === "bojka" && kd.poziom <= 4 ? "Ochrona nie dała rady — policja użyła armatki wodnej, są zatrzymani." : "Ochrona nie dała rady — interweniowała policja."} Kara dla ${i.sektor === "gosci" ? `${kg.nazwa} (i dla nas jako organizatora — ${zl(Math.round(k * 0.4 / 100) * 100)})` : "naszego klubu"}: ${zl(k)}.`);
  }
  if (suma) kd.kasa = Math.max(0, kd.kasa - suma);
  // 2.1.18 (S4): procedura przeciw rasizmowi — ten sam opis dla meczu symulowanego i rozegranego na żywo (spiker/bezpieczenstwo)
  for (const p of przebiegProcedury(s, { poziom: kd.poziom, dom: kd.id, gosc: kg.id }, inc)) wp.push(opisProcedury(p)); // spiker/bezpieczenstwo: kroki procedury po kolei (liga: najwyżej krok 2)
  // zniszczenia i sankcje: osobno dla kibiców gospodarzy i gości (każdy odpowiada za swoich)
  const powazne = inc.filter((i) => !i.opanowany && (i.typ === "bojka" || i.typ === "race" || i.typ === "przedmioty")).length;
  wp.push(...nalozSankcje(s, kd, kd, inc.filter((i) => i.sektor === "gospodarzy"), derby));
  wp.push(...nalozSankcje(s, kg, kd, inc.filter((i) => i.sektor === "gosci"), derby));
  if (!z.zgodne && new Los(`obsada|${s.sezon}|${s.kolejka}|${kd.id}`).szansa(0.5)) {
    const zid = zarejestrujZdarzenie(s, { rozgrywki: "liga", mecz: `${kd.id}|${kg.id}`, klubId: kd.id, typ: "obsada_ponizej_minimum", sektor: "organizator", opanowany: true });
    zarejestrujKare(s, { zdarzenie: zid, klubId: kd.id, organ: "Wojewoda (kontrola służb)", sankcja: "bez_publicznosci", kwota: 0, ile: 1 });
    s.zakazTrybun = (s.zakazTrybun ?? 0) + 1; wp.push("⚖️ Kontrola wojewody: za mało służby porządkowej względem ustawy — najbliższy mecz u siebie bez publiczności.");
  }
  s.opiniaPolicji = Math.max(0, Math.min(100, (s.opiniaPolicji ?? 60) + (inc.length ? -4 * powazne - 1 : 1.5)));
  if (!inc.length && z.masowa && derby) wp.push("✅ Derby bez incydentów — policja chwali organizację meczu.");
  s.ostatnieZabezpieczenie.incydenty = inc;
  return wp;
}

// ——— sankcje (realia polskich stadionów) ———
const WAGA: Record<TypIncydentu, number> = { race: 2, przedmioty: 1.5, wtargniecie: 1, bojka: 3, transparent: 1, oprawa: 0 };
const nazwaS = (k: Klub) => k.nazwa;
/**
 * Konsekwencje dla klubu, którego KIBICE rozrabiali (`kibiceKlubu`) na stadionie `gospodarz`:
 * zniszczenia (rachunek za krzesełka, toalety, płot), regres od zidentyfikowanych sprawców, zakazy stadionowe,
 * Komisja Ligi (zakaz wyjazdowy / zamknięta trybuna), wojewoda (zamknięty sektor gości / mecz bez publiczności).
 */
export function nalozSankcje(s: StanGry, kibiceKlubu: Klub, gospodarz: Klub, inc: Incydent[], derby: boolean, L?: Los): string[] {
  const wp: string[] = []; if (!inc.length) return wp;
  // łatka 1.10: w meczach świata losowanie deterministyczne (Los z ziarna meczu); w meczu gracza — dotychczasowe losowanie
  const szansa = (p: number) => (L ? L.szansa(p) : szansaG(p)), losInt = (a: number, b: number) => (L ? L.int(a, b) : losIntG(a, b)), wybierz = <T,>(x: T[]) => (L ? L.jeden(x) : wybierzG(x));
  const goscie = kibiceKlubu.id !== gospodarz.id;
  const moi = kibiceKlubu.id === s.mojKlub;
  const pkt = inc.reduce((a, i) => a + WAGA[i.typ] * (i.opanowany ? 0.6 : 1.3), 0) * (derby ? 1.3 : 1);
  const skala = [1, 0.6, 0.3, 0.15, 0.08, 0.05, 0.03, 0.02, 0.015][Math.min(8, gospodarz.poziom - 1)];
  const sk = (kibiceKlubu.sankcje ??= {});
  // łatka 1.10: każda sankcja w rejestrze wskazuje zdarzenie (pierwszy incydent kibiców tego klubu w meczu)
  const zid = inc.map((i) => zdarzenieIncydentu(s, gospodarz, goscie ? kibiceKlubu : gospodarz, i, kibiceKlubu)).find(Boolean);
  const rej = (sankcja: Parameters<typeof zarejestrujKare>[1]["sankcja"], organ: string, kwota: number, ile?: number, klub: Klub = kibiceKlubu) => { if (zid) zarejestrujKare(s, { zdarzenie: zid, klubId: klub.id, organ, sankcja, kwota, ile }); };
  // zniszczenia infrastruktury — rachunek od gospodarza obiektu dla klubu, którego kibice niszczyli
  if (inc.some((i) => i.typ === "bojka" || (i.typ === "race" && !i.opanowany)) && szansa(0.75)) {
    const szkody = Math.round(losInt(8000, 90000) * skala * (derby ? 1.5 : 1) / 100) * 100;
    if (szkody >= 300) {
      kibiceKlubu.kasa = Math.max(0, kibiceKlubu.kasa - szkody); rej("rachunek_za_zniszczenia", `gospodarz obiektu (${nazwaS(gospodarz)})`, szkody);
      const co = wybierz(["połamane krzesełka", "zdemolowane toalety", "wyrwane bramki sektora i uszkodzony płot", "spalone siedziska i zniszczony monitoring", "zniszczona siatka klatki i bramka ewakuacyjna"]);
      wp.push(`🧾 Zniszczenia w sektorze ${goscie ? "gości" : "gospodarzy"} na stadionie ${nazwaS(gospodarz)}: ${co} — rachunek dla ${nazwaS(kibiceKlubu)}: ${zl(szkody)}.`);
      if (moi && szansa(0.5)) { const zwrot = Math.round(szkody * (0.2 + Math.random() * 0.3) / 100) * 100; kibiceKlubu.kasa += zwrot; wp.push(`⚖️ Regres: klub odzyskał ${zl(zwrot)} od zidentyfikowanych sprawców (monitoring, bilety imienne).`); }
    }
  }
  // zakazy stadionowe (sąd / klub) dla zidentyfikowanych
  if (pkt >= 2.5) {
    // zamaskowani (peleryny, kominiarki, zasłony z flag) — monitoring często nie daje rady; lepsza ochrona/monitoring = większa szansa
    const pirot = inc.some((i) => i.typ === "race");
    const jakoscMon = gospodarz.id === s.mojKlub ? FIRMY_OCHRONY[ustawieniaOchrony(s).firma].jakosc : 0.5;
    const szansaId = pirot ? 0.03 + jakoscMon * 0.07 : 0.35 + jakoscMon * 0.35; // zamaskowanych pirotechników niemal nigdy nie udaje się ustalić
    const n = Math.round(Math.max(1, pkt * losInt(1, 4)) * (szansa(szansaId) ? (pirot ? 0.4 : 1) : 0));
    if (n > 0) { sk.zakazyStadionowe = (sk.zakazyStadionowe ?? 0) + n; rej("zakazy_stadionowe", "sąd i klub (wnioski policji)", 0, n); if (moi || gospodarz.id === s.mojKlub) wp.push(`👮 Policja zidentyfikowała ${n} ${n === 1 ? "osobę" : "osób"} z monitoringu — wnioski o zakazy stadionowe (do 6 lat) i zarzuty.`); }
    else if (moi || gospodarz.id === s.mojKlub) wp.push(`🥷 Sprawcy byli zamaskowani (peleryny, kominiarki, parasole, zasłony z flag) — monitoring nikogo nie rozpoznał. Kara spada na klub.`);
  }
  // R065: właściwy organ wg szczebla gospodarza — Komisja Ligi Ekstraklasy (ESA), Komisja Dyscyplinarna PZPN (I–III liga),
  // wydział dyscypliny wojewódzkiego ZPN (IV liga i niżej)
  const organ = gospodarz.poziom <= 1 ? "Komisja Ligi Ekstraklasy" : gospodarz.poziom <= 4 ? "Komisja Dyscyplinarna PZPN" : "Wydział Dyscypliny ZPN";
  if (pkt >= 4) {
    if (goscie) { const m = pkt >= 7 ? losInt(2, 4) : 1; sk.zakazWyjazdowy = Math.max(sk.zakazWyjazdowy ?? 0, m); rej("zakaz_wyjazdowy", organ, 0, m); wp.push(`⚖️ ${organ}: kibice ${nazwaS(kibiceKlubu)} z zakazem wyjazdowym na ${m} ${m === 1 ? "mecz" : "mecze"} — klub nie dostanie biletów do sektora gości.`); }
    else { const m = pkt >= 7 ? 2 : 1; sk.trybunaZamknieta = Math.max(sk.trybunaZamknieta ?? 0, m); rej("zamknieta_trybuna", organ, 0, m); wp.push(`⚖️ ${organ}: zamknięta trybuna z gniazdem dopingu na stadionie ${nazwaS(kibiceKlubu)} na ${m} ${m === 1 ? "mecz" : "mecze"} (sektor gospodarzy).`); }
  }
  // Wojewoda (decyzja administracyjna po wniosku policji)
  // wojewoda decyduje o imprezach masowych (stadion od 1000 miejsc); cały stadion bez publiczności — tylko przy najcięższych zajściach
  const masowa = gospodarz.pojemnosc >= 1000;
  const ciezkie = (goscie ? pkt >= 8 : pkt >= 10) || (derby && pkt >= 6 && inc.some((i) => i.typ === "bojka" && !i.opanowany));
  const dw = decyzjaWojewody({ masowa, goscie, pkt, derby });
  if (dw === "zamkniete_sektory") { // łatka 1.17 (UBIM): wojewoda może zakazać imprezy z udziałem publiczności na części obiektu
    const m = 1; sk.trybunaZamknieta = Math.max(sk.trybunaZamknieta ?? 0, m); rej("zamknieta_trybuna", "Wojewoda (wniosek policji)", 0, m);
    wp.push(`🏛 Wojewoda na wniosek policji: najbliższy mecz ${nazwaS(kibiceKlubu)} u siebie z zamkniętymi sektorami gospodarzy.`);
  }
  if (masowa && ciezkie) {
    if (goscie) { const gs = (gospodarz.sankcje ??= {}); const m = losInt(1, 3); gs.sektorGosciZamkniety = Math.max(gs.sektorGosciZamkniety ?? 0, m); rej("zamkniety_sektor_gosci", "Wojewoda (wniosek policji)", 0, m, gospodarz); wp.push(`🏛 Wojewoda na wniosek policji: sektor gości na stadionie ${nazwaS(gospodarz)} zamknięty na ${m} ${m === 1 ? "mecz" : "mecze"}.`); }
    else { sk.stadionZamkniety = Math.max(sk.stadionZamkniety ?? 0, 1); rej("bez_publicznosci", "Wojewoda (wniosek policji)", 0, 1); if (kibiceKlubu.id === s.mojKlub) s.zakazTrybun = Math.max(s.zakazTrybun ?? 0, 1); wp.push(`🏛 Wojewoda: najbliższy mecz na stadionie ${nazwaS(kibiceKlubu)} bez udziału publiczności (zakaz imprezy masowej).`); }
  }
  return wp;
}

/** Łatka 1.17 — decyzje wojewody (ustawa o bezpieczeństwie imprez masowych): przy negatywnej ocenie bezpieczeństwa wojewoda może
 *  zakazać imprezy z udziałem publiczności na całym obiekcie albo na jego części (sektory). Tylko impreza masowa. */
export type DecyzjaWojewody = "sektor_gosci" | "bez_publicznosci" | "zamkniete_sektory" | null;
export function decyzjaWojewody(o: { masowa: boolean; goscie: boolean; pkt: number; derby: boolean }): DecyzjaWojewody {
  if (!o.masowa) return null;
  if (o.goscie) return o.pkt >= 8 ? "sektor_gosci" : null;
  if (o.pkt >= 10) return "bez_publicznosci";
  return o.pkt >= 7 ? "zamkniete_sektory" : null;
}

/** Mecz wyjazdowy Twojego klubu: Twoi kibice w klatce gości (derby / mecze podwyższonego ryzyka) — konsekwencje dla Ciebie. */
export function rozliczWyjazd(s: StanGry, gospodarz: Klub, moj: Klub, gosci: number, derby: boolean): string[] {
  const wp: string[] = []; if (gosci <= 0) return wp;
  const L = new Los(`wyjazd|${s.sezon}|${s.kolejka}|${gospodarz.id}|${moj.id}`); // łatka 1.10: deterministycznie
  const r = ryzykoIncydentow(s, gospodarz, moj, gosci * 10, derby) * 0.6;
  if (!L.szansa(r)) return wp;
  const i = losujIncydent(L.int(5, 88), undefined, derby, L); i.sektor = "gosci";
  i.opis = OPIS[i.typ]("gości (nasi kibice)");
  const k = kara(s, gospodarz, moj, i, moj); moj.kasa = Math.max(0, moj.kasa - k);
  wp.push(`🚨 Na wyjeździe ${wMiejscowosci(gospodarz.miasto)}: ${i.opis} Kara dla naszego klubu: ${zl(k)}.`);
  wp.push(...nalozSankcje(s, moj, gospodarz, [i], derby));
  return wp;
}

/** Łatka 1.10: rozróby w meczach świata bez klubu gracza (oba tryby, ten sam silnik): incydenty zależne od kosy, kategorii
 *  i frekwencji; kara dla klubu, którego kibice zawinili (organizator współodpowiada, gdy ochrona nie opanowała zdarzenia),
 *  sankcje Komisji Ligi / KD PZPN / wydziału dyscypliny i wojewody. Zwraca liczbę incydentów. */
export function rozrobySwiata(s: StanGry, kd: Klub, kg: Klub, widzowie: number, gosci: number, derby: boolean): number {
  const inc = incydentyMeczu(s, kd, kg, widzowie, derby, undefined, gosci > 0);
  for (const i of inc) {
    const winny = i.sektor === "gosci" ? kg : kd;
    const k = kara(s, kd, kg, i, winny); winny.kasa = Math.max(0, winny.kasa - k);
    if (i.sektor === "gosci" && !i.opanowany && i.id) { const czesc = Math.round(k * 0.4 / 100) * 100; kd.kasa = Math.max(0, kd.kasa - czesc); zarejestrujKare(s, { zdarzenie: i.id, klubId: kd.id, organ: organDyscyplinarny(kd.poziom), sankcja: "grzywna", kwota: czesc }); }
  }
  if (inc.length) { const L = new Los(`sankcje|${s.sezon}|${s.kolejka}|${kd.id}|${kg.id}`); nalozSankcje(s, kd, kd, inc.filter((i) => i.sektor === "gospodarzy"), derby, L); nalozSankcje(s, kg, kd, inc.filter((i) => i.sektor === "gosci"), derby, L); }
  return inc.length;
}

/** Łatka 1.10: pirotechnika w oprawie = kara (zdarzenie „pirotechnika” w rejestrze, recydywa w sezonie, organ wg szczebla). */
export function karaZaOprawe(s: StanGry, kd: Klub, kg: Klub, winny: Klub, min: number, przerwa?: number): number {
  const i: Incydent = { typ: "race", min, ...(przerwa ? { przerwa } : {}), sektor: winny.id === kd.id ? "gospodarzy" : "gosci", opis: "", opanowany: true };
  const k = kara(s, kd, kg, i, winny); winny.kasa = Math.max(0, winny.kasa - k);
  return k;
}
/** Łatka 1.10: akcja kibiców z karą lub rachunkiem (engine/kibice.akcjeKibicow) — zdarzenie i kara w rejestrze. */
export function zarejestrujAkcje(s: StanGry, kd: Klub, kg: Klub, winny: Klub, sektor: "gospodarzy" | "gosci", min: number, kwotaKary: number, szkody: number): void {
  if (!(kwotaKary > 0) && !(szkody > 0)) return;
  const zid = zarejestrujZdarzenie(s, { rozgrywki: "liga", mecz: `${kd.id}|${kg.id}`, klubId: winny.id, typ: kwotaKary > 0 ? "zakazane_zachowanie" : "zniszczenia", sektor, opanowany: true, min });
  if (kwotaKary > 0) { zapiszKareKibicow(s, winny.id, kwotaKary); zarejestrujKare(s, { zdarzenie: zid, klubId: winny.id, organ: organDyscyplinarny(kd.poziom), sankcja: "grzywna", kwota: kwotaKary }); }
  if (szkody > 0) zarejestrujKare(s, { zdarzenie: zid, klubId: winny.id, organ: `gospodarz obiektu (${kd.nazwa})`, sankcja: "rachunek_za_zniszczenia", kwota: szkody });
}
/** Łatka 1.10: zamknięty sektor gości bez decyzji służb (wymóg licencyjny PZPN) — zdarzenie organizacyjne i kara. */
export function karaZaSektorGosci(s: StanGry, kd: Klub, kg: Klub, kwota: number): void {
  const zid = zarejestrujZdarzenie(s, { rozgrywki: "liga", mecz: `${kd.id}|${kg.id}`, klubId: kd.id, typ: "sektor_gosci_zamkniety", sektor: "organizator", opanowany: true });
  zarejestrujKare(s, { zdarzenie: zid, klubId: kd.id, organ: "Komisja Licencyjna PZPN", sankcja: "grzywna", kwota });
}

/** Zużycie sankcji po rozegranym meczu (wołane po każdym meczu klubu). */
export function zuzyjSankcje(dom: Klub, gosc: Klub) {
  const d = dom.sankcje, g = gosc.sankcje;
  if (d?.stadionZamkniety) d.stadionZamkniety--; if (d?.trybunaZamknieta) d.trybunaZamknieta--; if (d?.sektorGosciZamkniety) d.sektorGosciZamkniety--;
  if (g?.zakazWyjazdowy) g.zakazWyjazdowy--;
}
/** Opis aktywnych sankcji klubu (UI). */
export function opisSankcji(k: Klub): string[] {
  const x = k.sankcje ?? {}, o: string[] = [];
  if (x.zakazWyjazdowy) o.push(`🚫 zakaz wyjazdowy kibiców: ${x.zakazWyjazdowy} mecz(e)`);
  if (x.sektorGosciZamkniety) o.push(`🧱 sektor gości zamknięty decyzją wojewody: ${x.sektorGosciZamkniety} mecz(e)`);
  if (x.trybunaZamknieta) o.push(`🚷 zamknięta trybuna gospodarzy: ${x.trybunaZamknieta} mecz(e)`);
  if (x.stadionZamkniety) o.push(`🏛 stadion bez publiczności: ${x.stadionZamkniety} mecz(e)`);
  if (x.zakazyStadionowe) o.push(`👮 zakazy stadionowe kibiców klubu (łącznie): ${x.zakazyStadionowe}`);
  return o;
}

/** R115: zezwolenie na imprezy masowe (ustawa o bezpieczeństwie imprez masowych, rozdz. 5): wydaje wójt/burmistrz/prezydent
 *  miasta; wniosek najpóźniej 30 dni przed imprezą (z opiniami Policji, PSP, pogotowia ratunkowego i sanepidu), decyzja
 *  najpóźniej 7 dni przed; dla meczów wg terminarza zezwolenie może objąć wskazaną liczbę imprez — tu: mecze u siebie rundy.
 *  Brak zezwolenia = mecz bez publiczności (w grze: kara wojewody / kontrola służby porządkowej). Komunikat na start rundy. */
export function zezwolenieNaImprezy(s: StanGry, r: number, n: number): string | null {
  const k = s.kluby[s.mojKlub]; if (!k || (k.pojemnosc ?? 0) < 1000) return null; // impreza masowa: stadion od 1000 miejsc
  const pol = polowaLigi(s, undefined, n); if (r !== 0 && r !== pol) return null;
  // organ wg rodzaju gminy, w której leży stadion (TERYT/TERC; art. 25 ust. 1 ustawy z 20.03.2009 o bezpieczeństwie imprez masowych:
  // „wójt, burmistrz lub prezydent miasta właściwy ze względu na miejsce przeprowadzenia imprezy masowej”)
  const g = samorzadKlubu(k);
  const organ = !g ? `wójt, burmistrz lub prezydent miasta właściwy dla miejsca imprezy (${k.miasto})`
    : g.rodzaj === "wiejska" ? `wójt gminy ${g.gmina}` : g.rodzaj === "miejsko-wiejska" ? `burmistrz gminy ${g.gmina}` : `burmistrz (prezydent) miasta ${g.gmina}`;
  const z = k.poziom <= 4 ? "terminarza PZPN" : "terminarza ZPN";
  return `📝 Impreza masowa (stadion na ${odm(k.pojemnosc, "miejsce", "miejsca", "miejsc")}): klub złożył wniosek o zezwolenie na mecze u siebie w rundzie ${r === 0 ? "jesiennej" : "wiosennej"} (wg ${z}) — najpóźniej 30 dni przed 1. meczem, z opiniami Policji, Państwowej Straży Pożarnej, pogotowia i sanepidu. Zezwolenie wydaje ${organ} (decyzja najpóźniej 7 dni przed imprezą). Bez zezwolenia lub przy zbyt małej służbie porządkowej mecz odbędzie się bez publiczności.`;
}
