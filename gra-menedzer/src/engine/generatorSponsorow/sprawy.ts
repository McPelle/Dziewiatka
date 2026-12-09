// Sprawy sponsorów — decyzje gracza z realnych sytuacji polskiej piłki: sponsor obrażony po przegranych derbach, prezes
// sponsora chce wybierać skład, konkurencyjna oferta, jubileuszowa umowa, protest kibiców po naming rights, afera w firmie
// sponsora (klauzula etyczna), skandal w klubie, sponsor zagrożony odejściem (niska satysfakcja), oferty nielegalne
// (komitet wyborczy, e-papierosy, bukmacher bez zezwolenia MF) i „sponsor za herbatę” w klasie B. Bez decyzji gracza
// sprawa rozstrzyga się domyślnie po terminie.
import type { Sponsor, StanGry } from "../types";
import { aktywniS, realizacja, umowaS, zmienSat } from "./obsluga";
import { generujOferte } from "./oferty";
import { dzienGry, losS, mojKlub, osobaPoId, stanSponsoringu, szczebelKlubu, wiad, zaokr, zlS } from "./stan";
import type { KodBranzy, SprawaSponsora } from "./typy";
import { imieINazwisko, zKlubem } from "../odmiana";
import { odm } from "../losuj";
import { zFirma } from "../audyt2026/firma";

type Wynik = string;
interface RodzajSprawy {
  kod: string;
  rozstrzygnij: (s: StanGry, sp: SprawaSponsora, opcja: string) => Wynik;
}

const sponsorSprawy = (s: StanGry, x: SprawaSponsora): Sponsor | undefined => aktywniS(s).find((y) => y.nazwa === x.sponsor);
const prezesTxt = (s: StanGry, sp?: Sponsor) => { const o = osobaPoId(s, sp?.umowa?.prezesId); return o ? `${o.imie} ${o.nazwisko}` : "prezes firmy"; };

function nowa(s: StanGry, x: Omit<SprawaSponsora, "id" | "dzien" | "sezon" | "termin"> & { terminDni?: number }): SprawaSponsora {
  const st = stanSponsoringu(s);
  const sp: SprawaSponsora = { ...x, id: `sp${s.sezon}-${++st.licznik}`, dzien: dzienGry(s), sezon: s.sezon, termin: dzienGry(s) + (x.terminDni ?? 7) };
  delete (sp as { terminDni?: number }).terminDni;
  st.sprawy.unshift(sp);
  if (st.sprawy.length > 60) st.sprawy.length = 60;
  wiad(s, `🤝 Sprawa sponsora: ${sp.tytul} — decyzja w zakładce Sponsorzy → Sprawy.`);
  return sp;
}

// ——— tworzenie spraw ———
export function sprawaDerby(s: StanGry, rywal: string): void {
  const kand = aktywniS(s).filter((x) => x.typ === "glowny" || x.patron || x.umowa?.wielkosc === "mikro" || x.umowa?.wielkosc === "mala");
  const sp = kand[0]; if (!sp) return;
  zmienSat(umowaS(s, sp), -8);
  nowa(s, { kod: "derby", sponsor: sp.nazwa, typ: sp.typ, tytul: `${sp.nazwa} obrażony po derbach`,
    tekst: `${prezesTxt(s, sp)} po porażce ${zKlubem(rywal)} nie podał ręki nikomu w loży. „Płacę za to, żebyśmy wygrywali TEN mecz. W poniedziałek cała firma się ze mnie śmieje.” Na razie nie odbiera telefonów.`,
    opcje: [{ id: "loza", etykieta: "Zaproszenie do loży i przeprosiny prezesa klubu", opis: "drobny koszt, zwykle działa" }, { id: "wizyta", etykieta: "Kapitan i trener jadą do firmy", opis: "sponsor docenia gest, drużyna mniej" }, { id: "nic", etykieta: "Przeczekać — emocje opadną", opis: "ryzyko, że zapamięta" }],
    domyslna: "nic", terminDni: 6 });
}

function sprawaSklad(s: StanGry): boolean {
  const k = mojKlub(s)!; const sp = aktywniS(s).find((x) => (x.typ === "glowny" || x.typ === "tytularny") && x.umowa?.prezesId); if (!sp) return false;
  const lawka = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !s.taktyka?.sklad?.includes(z.id) && z.poz !== "BR");
  const los = losS(s, "sklad", dzienGry(s)); if (!lawka.length) return false;
  const z = los.z(lawka);
  const powod = los.z(["„to syn mojego wspólnika”", "„chłopak z naszego osiedla, ma serce do gry”", "„widziałem go w sparingu, robi różnicę”", "„kibice o niego pytają”", "„jego ojciec pracuje u mnie od dwudziestu lat”"]);
  nowa(s, { kod: "sklad", sponsor: sp.nazwa, typ: sp.typ, tytul: `Prezes sponsora chce ${z.nazwisko} w składzie`,
    tekst: `${prezesTxt(s, sp)} (${sp.nazwa}) dzwoni wieczorem: „W sobotę ma grać ${imieINazwisko(z)}, ${powod}. Chyba się rozumiemy?”`,
    opcje: [{ id: "odmowa", etykieta: "Grzecznie odmówić — skład ustala trener", opis: "sponsor może to zapamiętać przy przedłużeniu" }, { id: "obietnica", etykieta: "Obiecać mu „szansę w najbliższych meczach”", opis: "szatnia szybko się dowie" }, { id: "rozmowa", etykieta: "Zaprosić prezesa na trening i wytłumaczyć", opis: "pół na pół" }],
    domyslna: "odmowa", terminDni: 4, dane: { zawodnik: z.id } });
  return true;
}

function sprawaKonkurencja(s: StanGry): boolean {
  const kand = aktywniS(s).filter((x) => ["glowny", "rekaw", "plecy", "techniczny", "bukmacher", "finansowy", "motoryzacyjny"].includes(x.typ) && x.wartosc > 0);
  const los = losS(s, "konkurencja", dzienGry(s)); if (!kand.length) return false;
  const sp = los.z(kand); const u = umowaS(s, sp);
  const of = generujOferte(s, sp.typ, `konk|${dzienGry(s)}`, { konkurencja: true, branza: u.branza === "samorzad" ? undefined : u.branza, mnoznik: 1.15 + los.f() * 0.25 });
  of.sponsor.wartosc = Math.max(of.sponsor.wartosc, zaokr(sp.wartosc * (1.15 + los.f() * 0.3))); of.sponsor.umowa.kwotaStala = of.sponsor.wartosc; of.kwotaWyjsciowa = of.sponsor.wartosc;
  stanSponsoringu(s).oferty.unshift(of);
  nowa(s, { kod: "konkurencja", sponsor: sp.nazwa, typ: sp.typ, tytul: `Konkurencja ${zFirma(sp.nazwa, "dop")} chce przejąć miejsce`,
    tekst: `${of.sponsor.nazwa} (${u.branza === of.sponsor.umowa.branza ? "ta sama branża co obecny partner" : "inna branża"}) oferuje ${zlS(of.sponsor.wartosc)} za sezon zamiast obecnych ${zlS(sp.wartosc)} od ${zFirma(sp.nazwa, "dop")}. Zmiana oznacza karę za zerwanie umowy; oferta czeka w zakładce Oferty.`,
    opcje: [{ id: "lojalnosc", etykieta: "Zostać przy obecnym partnerze", opis: "lojalność się opłaca" }, { id: "renegocjacja", etykieta: "Pokazać ofertę obecnemu sponsorowi", opis: "może dołoży, może się obrazi" }, { id: "rozwaz", etykieta: "Rozważyć zmianę (oferta w zakładce Oferty)" }],
    domyslna: "rozwaz", terminDni: 8, dane: { oferta: of.id } });
  return true;
}

function sprawaJubileusz(s: StanGry): boolean {
  const k = mojKlub(s)!;
  const sp = aktywniS(s).find((x) => s.sezon - umowaS(s, x).odSezonu >= 5) ?? (k.zalozony && (s.sezon - k.zalozony) % 25 === 0 ? aktywniS(s).find((x) => x.typ === "glowny") : undefined);
  if (!sp) return false;
  const lata = s.sezon - umowaS(s, sp).odSezonu; const jubKlubu = k.zalozony && (s.sezon - k.zalozony) % 25 === 0 ? s.sezon - k.zalozony : 0;
  nowa(s, { kod: "jubileusz", sponsor: sp.nazwa, typ: sp.typ, tytul: jubKlubu ? `Jubileuszowa umowa na ${jubKlubu}-lecie klubu` : `${odm(lata, "rok", "lata", "lat")} współpracy z firmą ${sp.nazwa}` /* Audyt 2026: liczebnik + nazwa firmy w mianowniku po „z firmą” */,
    tekst: jubKlubu ? `${sp.nazwa} proponuje umowę jubileuszową na ${jubKlubu}-lecie: +2 sezony, wyższa kwota i koszulka okolicznościowa z rocznicowym logo.` : `${prezesTxt(s, sp)}: „${odm(lata, "rok", "lata", "lat")} to kawał historii. Przedłużmy na dwa sezony — z podwyżką, a na jubileuszowy mecz zróbmy specjalną koszulkę.”`,
    opcje: [{ id: "tak", etykieta: "Podpisać umowę jubileuszową (+2 sezony, +10%)" }, { id: "nie", etykieta: "Podziękować — wolimy wolną rękę" }],
    domyslna: "tak", terminDni: 10 });
  stanSponsoringu(s).flagi[`jub:${sp.nazwa}`] = s.sezon;
  return true;
}

function sprawaSkandalSponsora(s: StanGry): boolean {
  const los = losS(s, "afera", dzienGry(s));
  const kand = aktywniS(s).filter((x) => x.umowa && x.umowa.branza !== "samorzad"); if (!kand.length) return false;
  const sp = los.z(kand); const u = umowaS(s, sp);
  const co = los.z(["prokuratura bada zamówienia publiczne firmy", "pracownicy skarżą się na niewypłacone pensje", "firma zatruła rzekę — kontrola inspekcji środowiska", "zarzuty wyłudzenia VAT wobec zarządu", "afera z oszukanymi klientami na pierwszych stronach gazet"]);
  nowa(s, { kod: "skandalSponsora", sponsor: sp.nazwa, typ: sp.typ, tytul: `Afera w ${zFirma(sp.nazwa, "miejsc")}`,
    tekst: `Głośno o ${sp.nazwa}: ${co}. Kibice pytają, czy klub dalej będzie nosił to logo.${u.klauzule.skandal ? " Umowa ma klauzulę etyczną — rozwiązanie bez kary jest możliwe." : " Umowa nie ma klauzuli etycznej — zerwanie oznacza karę."}`,
    opcje: [{ id: "rozwiaz", etykieta: u.klauzule.skandal ? "Rozwiązać umowę z klauzuli etycznej" : "Zerwać mimo kary" }, { id: "czekaj", etykieta: "Poczekać na wyjaśnienia" }],
    domyslna: "czekaj", terminDni: 7 });
  return true;
}

function sprawaZagrozony(s: StanGry, sp: Sponsor): void {
  nowa(s, { kod: "zagrozony", sponsor: sp.nazwa, typ: sp.typ, tytul: `${sp.nazwa} rozważa odejście`,
    tekst: `${prezesTxt(s, sp)} jest rozczarowany współpracą (satysfakcja ${Math.round(umowaS(s, sp).satysfakcja)}/100): „Logo mamy, ale co z tego mamy? Wyniki, frekwencja, kontakt z klubem — wszystko kuleje.”`,
    opcje: [{ id: "spotkanie", etykieta: "Spotkanie i plan aktywacji (event + posty)", opis: "kosztuje, ale ratuje relację" }, { id: "obnizka", etykieta: "Zaproponować obniżkę kwoty o 15%", opis: "zostaje na pewno" }, { id: "nic", etykieta: "Nic nie robić", opis: "nie przedłuży, wstrzyma barter" }],
    domyslna: "nic", terminDni: 7 });
}

function sprawaZakazana(s: StanGry, branza: KodBranzy): boolean {
  const typ = branza === "bukmacherNielegalny" ? "bukmacher" : "glowny";
  const of = generujOferte(s, typ, `zak|${branza}|${dzienGry(s)}`, { branza, mnoznik: 1.6 });
  of.sponsor.wartosc = zaokr(of.sponsor.wartosc * 1.5); of.kwotaWyjsciowa = of.sponsor.wartosc;
  stanSponsoringu(s).oferty.unshift(of);
  const tekst: Record<string, string> = {
    polityka: `Lokalny komitet wyborczy chce logo na koszulce przed wyborami — ${zlS(of.sponsor.wartosc)} „na cele statutowe”. Przepisy gry i regulaminy nie dopuszczają treści politycznych na strojach.`,
    tyton: `Producent e-papierosów ${of.sponsor.nazwa} oferuje ${zlS(of.sponsor.wartosc)} za logo na koszulce. Reklama wyrobów tytoniowych i e-papierosów jest w Polsce zakazana.`,
    alkoholMocny: `${of.sponsor.nazwa} chce „po cichu” baner przy ławkach za ${zlS(of.sponsor.wartosc)}. Reklama alkoholu innego niż piwo jest zakazana.`,
    bukmacherNielegalny: `Zagraniczna strona zakładów ${of.sponsor.nazwa} kusi ${zlS(of.sponsor.wartosc)} — dużo więcej niż legalni bukmacherzy. Firmy nie ma w rejestrze podmiotów z zezwoleniem Ministra Finansów.`,
  };
  nowa(s, { kod: "zakazana", sponsor: of.sponsor.nazwa, tytul: `Kusząca, ale niedozwolona oferta: ${of.sponsor.nazwa}`, tekst: tekst[branza] ?? "",
    opcje: [{ id: "odmowa", etykieta: "Odmówić" }, { id: "sprawdz", etykieta: "Poprosić prawnika / ZPN o opinię" }], domyslna: "odmowa", terminDni: 5, dane: { oferta: of.id } });
  return true;
}

function sprawaHerbata(s: StanGry): boolean {
  const los = losS(s, "herbata", dzienGry(s));
  const kto = los.z(["Pan Heniek z warzywniaka", "właścicielka baru przy rynku", "sołtys z kołem gospodyń", "Pani Krysia z piekarni", "brat bramkarza, który ma masarnię"]);
  const co = los.z(["termos herbaty i drożdżówki po każdym meczu", "kiełbaski z grilla po meczach u siebie", "zgrzewkę wody na każdy mecz", "ciasto po zwycięstwach"]);
  nowa(s, { kod: "herbata", tytul: "Sponsor „za herbatę”", tekst: `${kto} proponuje ${co} w zamian za mały baner na ogrodzeniu i podziękowanie przez spikera. Pieniędzy z tego nie będzie, ale chłopaki się ucieszą.`,
    opcje: [{ id: "tak", etykieta: "Przyjąć z podziękowaniem" }, { id: "nie", etykieta: "Podziękować" }], domyslna: "tak", terminDni: 5, dane: { kto, co } });
  return true;
}

function sprawaProsbaEvent(s: StanGry): boolean {
  const kand = aktywniS(s).filter((x) => x.umowa && (x.umowa.wymogi.wizytySezon > 0 || x.typ === "glowny")); if (!kand.length) return false;
  const sp = losS(s, "prosba", dzienGry(s)).z(kand);
  // Audyt r9 pkt 9: tytuł z osobnej krótkiej etykiety (dawniej dwa pierwsze słowa: „…na festyn dla”).
  const [co, krotko] = losS(s, "prosba2", dzienGry(s)).z<[string, string]>([["dzień otwarty firmy w sobotę", "dzień otwarty firmy"], ["festyn dla rodzin pracowników", "festyn rodzinny"], ["otwarcie nowego salonu", "otwarcie salonu"], ["piknik firmowy z konkursem rzutów karnych", "piknik firmowy"], ["turniej firmowy na orliku", "turniej firmowy"], ["jubileusz firmy w hali", "jubileusz firmy"]]);
  nowa(s, { kod: "prosbaEvent", sponsor: sp.nazwa, typ: sp.typ, tytul: `${sp.nazwa} prosi o zawodników na ${krotko}`,
    tekst: `${sp.nazwa} prosi, żeby dwóch–trzech zawodników przyjechało na ${co} (autografy, zdjęcia). Termin wypada dzień po treningu siłowym.`,
    opcje: [{ id: "tak", etykieta: "Wysłać zawodników" }, { id: "nie", etykieta: "Odmówić — regeneracja ważniejsza" }], domyslna: "tak", terminDni: 4 });
  return true;
}

/** Protest kibiców po podpisaniu naming rights stadionu (wołane przy podpisie). */
export function sprawaNaming(s: StanGry, sp: Sponsor): void {
  const k = mojKlub(s)!;
  nowa(s, { kod: "naming", sponsor: sp.nazwa, typ: sp.typ, tytul: `Kibice przeciw nazwie „${sp.nazwa} Arena”`,
    tekst: `Na płocie zawisł transparent „${k.stadion ?? "Nasz stadion"} — tej nazwy się nie sprzedaje”. Stowarzyszenie kibiców zapowiada bojkot nowej nazwy w dopingu i mediach społecznościowych.`,
    opcje: [{ id: "zostaw", etykieta: "Zostawić — pieniądze są potrzebne" }, { id: "kompromis", etykieta: "Kompromis: tradycyjna nazwa w komunikacji klubu", opis: "sponsor mniej zadowolony" }, { id: "wycofaj", etykieta: "Rozwiązać umowę za porozumieniem (bez kary)" }],
    domyslna: "zostaw", terminDni: 7 });
}

/** Skandal po stronie klubu (wykryty w wiadomościach): sponsorzy z klauzulą etyczną mogą odejść. */
export function sprawaSkandalKlubu(s: StanGry, opis: string): void {
  const st = stanSponsoringu(s); st.flagi.skandal = Math.min(30, (st.flagi.skandal ?? 0) + 8);
  const sp = aktywniS(s).find((x) => x.umowa?.klauzule.skandal && x.umowa.wielkosc !== "mikro"); if (!sp) return;
  zmienSat(umowaS(s, sp), -10);
  nowa(s, { kod: "skandalKlubu", sponsor: sp.nazwa, typ: sp.typ, tytul: `${sp.nazwa} grozi klauzulą etyczną`,
    tekst: `Po ostatnich wydarzeniach (${opis}) dział prawny ${sp.nazwa} przysłał pismo: „Rozważamy rozwiązanie umowy z klauzuli wizerunkowej”.`,
    opcje: [{ id: "akcja", etykieta: "Przeprosiny + akcja społeczna z partnerem", opis: "kosztuje, ratuje umowę" }, { id: "prawnik", etykieta: "Odpisać przez prawnika: zdarzenie poza kontrolą klubu" }],
    domyslna: "prawnik", terminDni: 6 });
}

// ——— losowanie spraw (raz w tygodniu) ———
export function tydzienSpraw(s: StanGry): void {
  if (mojKlub(s)?.rezerwaDla) return; // sekcja rezerw: umowy sponsorskie zawiera klub macierzysty (rezerwyKlubu/sekcja.ts)
  const st = stanSponsoringu(s); const sz = szczebelKlubu(s); const d = dzienGry(s);
  const otwarte = st.sprawy.filter((x) => !x.rozstrzygnieta).length; if (otwarte >= 3) return;
  const los = losS(s, "tydzien-spraw", d);
  const cd = (kod: string, dni: number) => (st.flagi[`cd:${kod}`] ?? -999) <= d - dni;
  const zrob = (kod: string, dni: number, p: number, f: () => boolean) => { if (cd(kod, dni) && los.szansa(p) && f()) { st.flagi[`cd:${kod}`] = d; return true; } return false; };
  // sponsor zagrożony odejściem
  if (cd("zagrozony", 30)) for (const sp of aktywniS(s).sort((a, b) => b.wartosc - a.wartosc)) {
    const u = umowaS(s, sp); if (sp.wartosc <= 0 || u.wielkosc === "mikro" || u.nieprzedluzy || u.branza === "samorzad") continue;
    if (u.satysfakcja < 25 && (st.flagi[`zag:${u.id}`] ?? -999) <= d - 120) { st.flagi[`zag:${u.id}`] = d; st.flagi["cd:zagrozony"] = d; sprawaZagrozony(s, sp); return; }
  }
  if (zrob("sklad", 120, 0.05, () => sprawaSklad(s))) return;
  if (zrob("konkurencja", 90, 0.06, () => sprawaKonkurencja(s))) return;
  if (zrob("jubileusz", 300, 0.04, () => sprawaJubileusz(s))) return;
  if (zrob("afera", 200, 0.025, () => sprawaSkandalSponsora(s))) return;
  if (zrob("prosba", 45, 0.08, () => sprawaProsbaEvent(s))) return;
  if ((sz === "klasaB" || sz === "klasaA" || sz === "okregowa") && zrob("herbata", 150, 0.06, () => sprawaHerbata(s))) return;
  const zak: KodBranzy = los.z(sz === "ekstraklasa" || sz === "liga1" || sz === "liga2" ? ["bukmacherNielegalny", "tyton", "alkoholMocny"] : ["polityka", "tyton", "alkoholMocny", "bukmacherNielegalny"]);
  zrob("zakazana", 160, 0.035, () => sprawaZakazana(s, zak));
}

// ——— rozstrzyganie ———
const RODZAJE: RodzajSprawy[] = [
  { kod: "derby", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma w klubie."; const u = umowaS(s, sp); const k = mojKlub(s)!;
    if (o === "loza") { const kw = zaokr(Math.max(200, sp.wartosc * 0.01)); k.kasa -= kw; zmienSat(u, 10); return `Kolacja i loża (${zlS(kw)}) — prezes sponsora mięknie: „Ale rewanż musicie wygrać.”`; }
    if (o === "wizyta") { zmienSat(u, 14); realizacja(s, sp).wizyty++; for (const id of k.zawodnicy.slice(0, 2)) { const z = s.zawodnicy[id]; if (z) z.morale = Math.max(0, z.morale - 2); } return "Kapitan i trener w siedzibie sponsora — gest doceniony, w szatni żarty o „delegacji przeprosinowej”."; }
    zmienSat(u, -6); return "Prezes sponsora zapamiętał. Na kolejny mecz nie przyszedł.";
  } },
  { kod: "sklad", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma."; const u = umowaS(s, sp); const z = s.zawodnicy[String(x.dane?.zawodnik)];
    const k = mojKlub(s)!;
    if (o === "odmowa") { zmienSat(u, -12); s.zarzad = Math.min(100, (s.zarzad ?? 50) + 1); if (losS(s, "sklad-odm", x.id).szansa(0.45)) { u.nieprzedluzy = true; return "Odmowa przyjęta chłodno. Z kuluarów: sponsor nie przedłuży umowy, „skoro nie ma wpływu na nic”."; } return "Odmowa przyjęta chłodno, ale z szacunkiem — „trener to trener”."; }
    if (o === "obietnica") { zmienSat(u, 8); if (z) z.morale = Math.min(100, z.morale + 8); for (const id of k.zawodnicy) { const y = s.zawodnicy[id]; if (y && y !== z) y.morale = Math.max(0, y.morale - 2); } s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 2); return `Obietnica złożona. ${z ? `${z.nazwisko} promienieje, ` : ""}szatnia szepcze o „składzie z działu marketingu”.`; }
    if (losS(s, "sklad-roz", x.id).szansa(0.5)) { zmienSat(u, 2); return "Prezes sponsora obejrzał trening, posłuchał trenera i wyszedł przekonany: „Dobra, wy się znacie.”"; }
    zmienSat(u, -7); return "Rozmowa na treningu nic nie dała — „to po co ja płacę?”.";
  } },
  { kod: "konkurencja", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); const st = stanSponsoringu(s); const of = st.oferty.find((y) => y.id === x.dane?.oferta);
    if (o === "lojalnosc") { if (of && of.status !== "podpisana") of.status = "odrzucona"; if (sp) zmienSat(umowaS(s, sp), 6); return "Zostajemy przy obecnym partnerze — docenił lojalność."; }
    if (o === "renegocjacja" && sp) {
      const u = umowaS(s, sp);
      if (losS(s, "renego", x.id).szansa(0.35 + u.satysfakcja / 200)) { const stara = sp.wartosc; sp.wartosc = zaokr(sp.wartosc * 1.12); u.kwotaStala = sp.wartosc; if (of && of.status !== "podpisana") of.status = "odrzucona"; return `${sp.nazwa} dorzuca: ${zlS(stara)} → ${zlS(sp.wartosc)} za sezon (aneks). Konkurencja odprawiona.`; }
      zmienSat(u, -10); return `${sp.nazwa} obrażony: „Szantażu nie będzie.” Kwota bez zmian, relacja chłodniejsza.`;
    }
    return "Oferta konkurencji czeka w zakładce Oferty — decyzja o zmianie należy do Ciebie.";
  } },
  { kod: "jubileusz", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma.";
    if (o === "tak") { sp.sezonDo = Math.max(sp.sezonDo, s.sezon) + 2; sp.wartosc = zaokr(sp.wartosc * 1.1); umowaS(s, sp).kwotaStala = sp.wartosc; zmienSat(umowaS(s, sp), 10); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1); return `Umowa jubileuszowa podpisana: ${zlS(sp.wartosc)}/sezon do ${sp.sezonDo}. Na najbliższy mecz u siebie — koszulka okolicznościowa.`; }
    zmienSat(umowaS(s, sp), -4); return "Podziękowaliśmy — sponsor trochę zawiedziony.";
  } },
  { kod: "skandalSponsora", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma."; const u = umowaS(s, sp); const k = mojKlub(s)!;
    if (o === "rozwiaz") {
      const kara = u.klauzule.skandal ? 0 : zaokr(sp.wartosc * Math.max(1, sp.sezonDo - s.sezon + 1) * 0.5);
      k.kasa -= kara; s.sponsorzy = s.sponsorzy.filter((y) => y !== sp); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2);
      stanSponsoringu(s).historia.unshift({ nazwa: sp.nazwa, typ: sp.typ, branza: u.branza, od: u.odSezonu, do: s.sezon, wartosc: sp.wartosc, powod: "afera w firmie sponsora", satysfakcja: Math.round(u.satysfakcja) });
      return kara ? `Umowa zerwana — kara ${zlS(kara)}. Kibice doceniają.` : "Umowa rozwiązana z klauzuli etycznej, bez kary. Kibice doceniają.";
    }
    s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 3); stanSponsoringu(s).flagi.skandal = (stanSponsoringu(s).flagi.skandal ?? 0) + 4;
    return "Czekamy na wyjaśnienia. Na trybunach pojawia się transparent z pytaniem o logo na koszulce.";
  } },
  { kod: "zagrozony", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma."; const u = umowaS(s, sp); const k = mojKlub(s)!;
    if (o === "spotkanie") { const kw = zaokr(Math.max(300, sp.wartosc * 0.03)); k.kasa -= kw; zmienSat(u, 20); realizacja(s, sp).eventy++; realizacja(s, sp).posty += 4; u.wstrzymanyBarter = false; return `Plan aktywacji (${zlS(kw)}): event, seria postów, zawodnicy w kampanii. Sponsor daje drugą szansę.`; }
    if (o === "obnizka") { sp.wartosc = zaokr(sp.wartosc * 0.85); u.kwotaStala = sp.wartosc; zmienSat(u, 15); return `Aneks: ${zlS(sp.wartosc)}/sezon. Sponsor zostaje.`; }
    u.nieprzedluzy = true; u.wstrzymanyBarter = true; return `${sp.nazwa} wstrzymuje świadczenia rzeczowe i zapowiada, że nie przedłuży umowy.`;
  } },
  { kod: "zakazana", rozstrzygnij: (s, x, o) => {
    const of = stanSponsoringu(s).oferty.find((y) => y.id === x.dane?.oferta); if (of) of.status = "odrzucona";
    if (o === "sprawdz") { s.zarzad = Math.min(100, (s.zarzad ?? 50) + 1); return `Opinia prawna potwierdza: ${of?.blokada ?? "umowa niedozwolona"}. Zarząd chwali ostrożność.`; }
    return "Odmówiliśmy — z takimi pieniędzmi same kłopoty.";
  } },
  { kod: "herbata", rozstrzygnij: (s, x, o) => {
    if (o !== "tak") return "Podziękowaliśmy grzecznie.";
    const nazwa = String(x.dane?.kto ?? "Lokalny przyjaciel klubu");
    const st = stanSponsoringu(s);
    const wartosc = 300 + losS(s, "herbata-w", x.id).int(0, 6) * 100;
    s.sponsorzy.push({ nazwa: `Przyjaciel klubu: ${nazwa}`, wartosc: 0, typ: "napoje", sezonDo: s.sezon, patron: true,
      umowa: { id: `u${s.sezon}-${++st.licznik}`, branza: "gastronomia", wielkosc: "mikro", kwotaStala: 0, premie: {}, klauzule: {}, barter: { rodzaj: "herbata", wartoscRoczna: wartosc, opis: String(x.dane?.co ?? "herbata po meczu") },
        wymogi: { bandy: true, program: false, socialMies: 1, eventySezon: 0, wizytySezon: 0, lozaVip: 0 }, zrodlo: "barter", podpisano: { sezon: s.sezon, dzien: dzienGry(s) }, satysfakcja: 85, odSezonu: s.sezon } });
    s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1);
    return "Umowa „na słowo”: baner na ogrodzeniu, podziękowanie przez spikera, a po meczu ciepło w szatni.";
  } },
  { kod: "prosbaEvent", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma."; const u = umowaS(s, sp); const k = mojKlub(s)!;
    if (o === "tak") { realizacja(s, sp).wizyty++; zmienSat(u, 8); for (const id of k.zawodnicy.slice(0, 3)) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(30, (z.kondycja ?? 100) - 3); } return "Zawodnicy pojechali — zdjęcia z dziećmi pracowników krążą po sieci."; }
    zmienSat(u, -5); return "Odmówiliśmy — sponsor rozumie, ale „następnym razem liczymy na was”.";
  } },
  { kod: "naming", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma."; const u = umowaS(s, sp);
    if (o === "zostaw") { s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 3); return "Nazwa zostaje. Na trybunie domowej przez kilka meczów skandowana będzie tylko stara."; }
    if (o === "kompromis") { zmienSat(u, -10); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 3); return "Kompromis: w komunikacji klubu tradycyjna nazwa, w mediach i na biletach — komercyjna. Sponsor kręci nosem."; }
    s.sponsorzy = s.sponsorzy.filter((y) => y !== sp); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 5);
    stanSponsoringu(s).historia.unshift({ nazwa: sp.nazwa, typ: sp.typ, branza: u.branza, od: u.odSezonu, do: s.sezon, wartosc: sp.wartosc, powod: "protest kibiców (naming)", satysfakcja: Math.round(u.satysfakcja) });
    return "Umowa rozwiązana za porozumieniem. Kibice świętują, księgowa mniej.";
  } },
  { kod: "skandalKlubu", rozstrzygnij: (s, x, o) => {
    const sp = sponsorSprawy(s, x); if (!sp) return "Sponsora już nie ma."; const u = umowaS(s, sp); const k = mojKlub(s)!;
    if (o === "akcja") { const kw = zaokr(Math.max(300, sp.wartosc * 0.02)); k.kasa -= kw; zmienSat(u, 12); stanSponsoringu(s).flagi.skandal = Math.max(0, (stanSponsoringu(s).flagi.skandal ?? 0) - 6); return `Przeprosiny i wspólna akcja społeczna (${zlS(kw)}) — sponsor zostaje.`; }
    if (losS(s, "skandal-k", x.id).szansa(0.35)) {
      s.sponsorzy = s.sponsorzy.filter((y) => y !== sp);
      stanSponsoringu(s).historia.unshift({ nazwa: sp.nazwa, typ: sp.typ, branza: u.branza, od: u.odSezonu, do: s.sezon, wartosc: sp.wartosc, powod: "klauzula etyczna (skandal w klubie)", satysfakcja: Math.round(u.satysfakcja) });
      return `${sp.nazwa} rozwiązuje umowę z klauzuli etycznej — bez kary dla sponsora.`;
    }
    zmienSat(u, -6); return "Prawnicy przekonali sponsora — umowa trwa, ale zaufanie nadszarpnięte.";
  } },
];

export function rozstrzygnijSprawe(s: StanGry, id: string, opcja: string): string {
  const st = stanSponsoringu(s); const x = st.sprawy.find((y) => y.id === id);
  if (!x || x.rozstrzygnieta) return "Sprawa już zamknięta.";
  const r = RODZAJE.find((y) => y.kod === x.kod);
  const tekst = r ? r.rozstrzygnij(s, x, opcja) : "Załatwione.";
  x.rozstrzygnieta = { opcja, tekst };
  wiad(s, `🤝 ${x.tytul}: ${tekst}`);
  return tekst;
}

/** Sprawy po terminie — rozstrzygnięcie domyślne. */
export function terminySpraw(s: StanGry): void {
  const d = dzienGry(s);
  for (const x of stanSponsoringu(s).sprawy) if (!x.rozstrzygnieta && x.termin <= d) rozstrzygnijSprawe(s, x.id, x.domyslna);
}
