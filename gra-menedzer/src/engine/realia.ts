// Realia polskiej piłki — partia urealnień (lista 100 propozycji): przepisy ZPN, życie niższych lig, kalendarz
// wiejski i szkolny, zebrania stowarzyszeń, bufet meczowy, kierownik ds. bezpieczeństwa, prąd przy oświetleniu,
// obowiązek drużyn młodzieżowych, powroty z emigracji, turniej o Puchar Wójta, dni miasta. Wołane z sezon.ts.
import { polowaLigi } from "./kalendarz";
import { nagrodyZpnGracza, trofeumPucharu } from "./nagrody";
import { los, losInt, szansa, wybierz, zl, odm } from "./losuj";
import { dopKlubu, narzKlubu, zKlubem, imieINazwisko, bierOsoby } from "./odmiana";
import { nowyZawodnik, KADRA, tabelaLigi, silaKlubu } from "./swiat";
import { mediaRegionu } from "./region";
import { karaLicencyjnaSztabu } from "./sztab";
import { RELACJE_KIBICOW } from "../data/relacjeKibicow";
import { NARODOWOSCI } from "../data/narodowosci";
import { zpnGracza } from "./zpn";
import { typLigi } from "./regulyZpn";
import { ksieguj } from "./ksiegaFinansow/ksiega";
import { KADRA_MECZOWA_PREMII, PREMIA_ZWYCIESTWA_AMATOROW } from "./generatorFinansow/stawki";
import type { StanGry, Zawodnik } from "./types";
import { LIMIT_JUNIOROW } from "./juniorzy";
import { proceduraLicencyjna } from "./licencjaKlubu";
import { zezwolenieNaImprezy } from "./bezpieczenstwo";

import { GWARA_GEN } from "../data/wojewodztwaGen";
import { doMiejscowosci, zMiejscowosci } from "./audyt2026/miejsce";
import { czKlubu } from "./audyt2026/rodzaj";
import { notujPremie } from "./kontrakty/premieMeczu"; // punkt 41: premie meczu w raporcie
const moj = (s: StanGry) => s.kluby[s.mojKlub];
const kadra = (s: StanGry): Zawodnik[] => moj(s).zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
/** Typ mojej ligi wg nazwy (numer szczebla różni się między województwami — np. w MZPN okręgówka to poziom 7). */
const typMojejLigi = (s: StanGry) => { const k = moj(s); const l = s.ligi.find((x) => x.kluby.includes(k.id)); return l ? typLigi(l.nazwa) : null; };
const klasaAC = (s: StanGry) => { const t = typMojejLigi(s); return t === "A" || t === "B" || t === "C"; };
const wiejski = (s: StanGry) => { const k = moj(s); return klasaAC(s) || (k.pojemnosc ?? 0) < 600; };

/** Nieobecności kalendarzowe (dopisywane do losowych przed każdą kolejką): żniwa, matura, wesela, praca sezonowa. */
/** Łowca N31: zasięg skrótu meczu wg szczebla (klasa C to nie kilkadziesiąt tysięcy wyświetleń). */
const zasiegSkrotu = (s: StanGry) => { const p = s.kluby[s.mojKlub]?.poziom ?? 9; return p <= 2 ? "kilkaset tysięcy" : p <= 4 ? "kilkadziesiąt tysięcy" : p <= 6 ? "kilkanaście tysięcy" : "kilka tysięcy"; };
export function sezonoweNieobecnosci(s: StanGry, n: number): void {
  const k = moj(s); if (!k || k.poziom < 6) return;
  const r = s.kolejka, pol = polowaLigi(s, undefined, n);
  const z = kadra(s).filter((x) => !s.niedostepni[x.id]);
  const dodaj = (lista: Zawodnik[], ile: number, powod: string) => { for (const x of lista.sort(() => Math.random() - 0.5).slice(0, ile)) s.niedostepni[x.id] = powod; };
  // żniwa (sierpień — pierwsze kolejki jesieni) i wykopki (koniec września) w klubach wiejskich
  if (wiejski(s) && (r <= 1 || r === 6) && szansa(0.7)) dodaj(z.filter((x) => x.wiek >= 20), losInt(1, 2), r <= 1 ? "żniwa w gospodarstwie rodziców" : "wykopki — pomaga w polu");
  // matura i sesja (maj): juniorzy i studenci
  if (r >= n - 5 && r <= n - 4) dodaj(z.filter((x) => x.wiek <= 19), losInt(1, 2), "matura — egzaminy");
  if (r === n - 3) dodaj(z.filter((x) => x.wiek >= 20 && x.wiek <= 24), 1, "sesja na studiach");
  // wesela (czerwiec/wrzesień — sobotnie mecze), komunie (maj)
  if ((r === 2 || r === 4 || r === n - 2) && szansa(0.5)) dodaj(z.filter((x) => x.wiek >= 22), 1, wybierz(["wesele brata", "wesele kolegi z drużyny (świadek)", "wesele w rodzinie"]));
  if (r === n - 6 && szansa(0.4)) dodaj(z.filter((x) => x.wiek >= 28), 1, "komunia dziecka");
  // praca sezonowa za granicą (wyjazd zimą/latem) — niższe klasy
  if (k.poziom >= 7 && (r === pol || r === pol + 1) && szansa(0.35)) dodaj(z.filter((x) => x.wiek >= 21 && x.wiek <= 32), 1, "wyjazd na tydzień do pracy w Niemczech");
}

/** Tydzień realiów (po kolejce r z n). */
export function tydzienRealiow(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = moj(s); if (!k) return out;
  const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === k.id || b === k.id);
  const uSiebie = !!para && para[0] === k.id;

  // Mecz u siebie w niższych ligach: bufet/grill (przychód), kierownik ds. bezpieczeństwa i służba porządkowa (koszt), prąd.
  if (uSiebie && k.poziom >= 5) {
    const wo = s.widzowieOstatniDom; // SIL-091: rzeczywista frekwencja meczu (gdy znana)
    const widz = wo && wo.sezon === s.sezon && wo.kolejka === s.kolejka ? wo.widzowie : Math.round((k.poziom >= 8 ? 60 : k.poziom >= 7 ? 110 : k.poziom >= 6 ? 220 : 400) * los(0.7, 1.4) * (0.6 + (s.zaufanieKibicow ?? 60) / 100));
    // grill i bufet wolontariuszy: 4–9 zł/widz; przy dużych tłumach (powyżej ~600) obsługę przejmuje dzierżawca — klubowi zostaje
    // czynsz ok. 0,5–1 zł/widz (równowaga gracz–AI: wcześniej Unia Tarnów w IV lidze miała ~0,9 mln zł z samego grilla)
    const bufet = Math.round((Math.min(widz, 600) * los(4, 9) + Math.max(0, widz - 600) * los(0.5, 1)) / 10) * 10;
    const ochrona = k.poziom <= 5 ? 900 : k.poziom === 6 ? 450 : 0; // służba porządkowa i kierownik ds. bezpieczeństwa — wymóg regulaminów rozgrywek ZPN (IV liga, okręgówka)
    const prad = k.oswietlenie && r % 2 === 0 && (r < 4 || r >= pol - 3) ? (k.poziom <= 5 ? 600 : 250) : 0; // mecze wieczorne jesienią/wiosną
    k.kasa += bufet - ochrona - prad; ksieguj(s, k.id, bufet, "dzienMeczowy"); ksieguj(s, k.id, -ochrona, "kosztyMeczowe"); ksieguj(s, k.id, -prad, "obiekt"); // księga (łatka 1.6): wcześniej „Pozostałe”
    if (r % 5 === 2) out.push(`🌭 Dzień meczowy u siebie: bufet i grill +${zl(bufet)}${ochrona ? `, służba porządkowa i kierownik ds. bezpieczeństwa −${zl(ochrona)}` : ""}${prad ? `, prąd przy oświetleniu −${zl(prad)}` : ""}.`);
  }

  // Obowiązek drużyn młodzieżowych (licencja/regulamin ZPN od IV ligi w górę) — sprawdzane na starcie sezonu.
  if (r === 1 && k.poziom <= 5) {
    const jun = (k.juniorzy ?? []).length;
    const druzyn = k.poziom <= 2 ? 4 : k.poziom <= 4 ? 2 : 1; // kryteria licencyjne: Ekstraklasa/I liga ok. 4 drużyny młodzieżowe, II/III liga 2, IV liga 1
    if (jun < 11 * Math.min(2, druzyn)) {
      const kara = k.poziom <= 3 ? 20000 : k.poziom === 4 ? 6000 : 2500;
      k.kasa -= kara; ksieguj(s, k.id, -kara, "kary"); out.push(`📑 ${k.poziom <= 4 ? "Licencja PZPN" : `Regulamin ${z.dop}`}: wymagane drużyny młodzieżowe w rozgrywkach (min. ${druzyn}) — w akademii tylko ${jun} zawodników. Kara/licencja z nadzorem: −${zl(kara)}. Rozbuduj akademię.`);
    }
  }

  // Turniej o Puchar Wójta/Burmistrza (przed sezonem, kluby lokalne) — morale, zgranie, prestiż w gminie.
  if (r === 1 && k.poziom >= 6) {
    const miejsce = losInt(1, 4); const wygr = miejsce === 1;
    for (const x of kadra(s)) { x.zgranie = Math.min(100, (x.zgranie ?? 70) + 2); if (wygr) x.morale = Math.min(100, x.morale + 3); }
    out.push(`🏆 Turniej o Puchar ${k.poziom >= 7 ? "Wójta Gminy" : "Burmistrza"} ${k.miasto}: ${miejsce}. miejsce${wygr ? " — puchar trafia do klubowej gabloty, gmina przychylniej patrzy na dotację" : ""}.`);
    if (wygr) s.zarzad = Math.min(100, s.zarzad + 1);
  }

  // Dni miasta / dożynki (lato): mecz pokazowy, festyn, wpływy.
  if (r === 2 && k.poziom >= 5 && szansa(0.6)) {
    const kw = Math.round((k.poziom >= 7 ? losInt(400, 1500) : losInt(1000, 4000)) / 100) * 100;
    k.kasa += kw; ksieguj(s, k.id, kw, "dzienMeczowy"); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2);
    out.push(`🎪 ${k.poziom >= 7 ? "Dożynki gminne" : `Dni ${k.miasto}`}: klub prowadzi stoisko i rozgrywa mecz pokazowy z oldbojami — +${zl(kw)}, nowi kibice.`);
  }

  // Powrót z emigracji: latem do niższych lig wraca zawodnik, który grał w klubie przed wyjazdem do pracy.
  if (r === 1 && k.poziom >= 6 && szansa(0.45)) {
    const x = nowyZawodnik(s, Math.min(12, k.poziom), wybierz(KADRA), { wiek: losInt(24, 31) });
    x.klubId = null; x.kontraktTyp = "amator"; x.pensja = 0; x.kariera = [];
    x.wychowanek = k.nazwa; s.wolni.push(x.id);
    const kraj = wybierz(["Niemiec", "Holandii", "Anglii", "Norwegii", "Irlandii"]);
    out.push(`✈️ Wraca z ${kraj}: ${imieINazwisko(x)} (${x.poz}, ${x.wiek} l., OVR ~${Math.floor(x.umiej)}) — wychowanek, przed wyjazdem do pracy grał u Was. Jest wolnym zawodnikiem — możesz go podpisać (Transfery → Wolni).`);
  }

  // Walne zebranie członków stowarzyszenia (co 4 lata): absolutorium dla zarządu, czasem zmiana prezesa.
  if (r === pol - 2 && k.poziom >= 5 && (k.wlasciciel === "stowarzyszenie" || k.wlasciciel === undefined) && s.sezon % 4 === 0) {
    const nowyPrezes = s.zarzad < 45 && szansa(0.6);
    if (nowyPrezes) { s.zarzad = 55; out.push(`🗳 Walne zebranie członków stowarzyszenia: nowy prezes klubu. Zaufanie zarządu wraca do neutralnego poziomu — nowy zarząd daje Ci kredyt zaufania.`); }
    else { s.zarzad = Math.min(100, s.zarzad + 3); out.push(`🗳 Walne zebranie członków stowarzyszenia: absolutorium dla zarządu i wybór na kolejną kadencję. Kierunek klubu bez zmian.`); }
  }

  // Szkolne Ligi Sportowe / UKS: jesienią trener szkolnej drużyny poleca talent do akademii.
  if (r === 5 && (k.juniorzy?.length ?? 0) < LIMIT_JUNIOROW && szansa(0.35)) { // SIL-090: limit miejsc w akademii
    const x = nowyZawodnik(s, Math.min(12, k.poziom + 1), wybierz(KADRA), { mlody: true });
    x.wiek = losInt(14, 16); x.potencjal = Math.min(90, Math.max(x.potencjal, Math.round(x.umiej + los(18, 30))));
    x.klubId = k.id; x.kontraktTyp = "amator"; x.pensja = 0; x.kariera = []; x.wychowanek = k.nazwa; x.pochodzenie = k.miasto;
    k.juniorzy = [...(k.juniorzy ?? []), x.id];
    out.push(`🏫 Szkolny Związek Sportowy: nauczyciel WF ${zMiejscowosci(k.miasto)} poleca ${bierOsoby(x)} (${x.wiek} l., ${x.poz}, pot. ~${Math.floor(x.potencjal)}) — dołącza do akademii.`);
  }

  // Sezon turystyczny (wybrzeże i góry): lipiec/sierpień — więcej turystów na meczach u siebie.
  if (uSiebie && r <= 3 && k.poziom >= 5) {
    const turyst = (z.kod === "POM" || z.kod === "ZZPN" || z.kod === "WM") || (z.kod === "MZPN" && /Zakopane|Nowy Targ|Szczawnica|Krynica|Rabka|Limanowa|Nowy Sącz/.test(k.miasto)) || (z.kod === "DOL" && /Karpacz|Szklarska|Jelenia Góra|Kudowa|Polanica|Duszniki|Świeradów/.test(k.miasto));
    if (turyst) { const kw = Math.round(los(300, 1200) / 50) * 50; k.kasa += kw; ksieguj(s, k.id, kw, "dzienMeczowy"); if (r === 1) out.push(`🏖 Sezon turystyczny: na trybunach letnicy i wczasowicze — dodatkowe bilety i bufet +${zl(kw)}.`); }
  }

  void NARODOWOSCI;
  return out;
}

// ═══════════ Partia 2 urealnień (lista 100): kibice, finanse klubu, kadra, sztab, media ═══════════

/** Tydzień — partia 2 (po kolejce r z n). */
export function tydzienRealiow2(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = moj(s); if (!k) return out;
  const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[s.kolejka]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  const moje = wynik ? (uSiebie ? wynik.gd : wynik.gg) : 0, ich = wynik ? (uSiebie ? wynik.gg : wynik.gd) : 0;
  const kib = s.zaufanieKibicow ?? 60;
  const zmienKib = (d: number) => { s.zaufanieKibicow = Math.max(0, Math.min(100, kib + d)); };

  // #9 Niesportowa postawa drużyny: kilka czerwonych kartek w meczu = kara finansowa dla klubu (taryfikator Komisji Dyscyplinarnej).
  if (wynik?.zdarzenia && wynik.zdarzenia.filter((e) => e.typ === "czerwona" && e.klubId === k.id).length >= 2) {
    const kara = k.poziom <= 3 ? 5000 : k.poziom <= 5 ? 800 : 300;
    k.kasa -= kara; ksieguj(s, k.id, -kara, "kary"); s.zarzad = Math.max(0, s.zarzad - 2);
    out.push(`⚖️ Komisja Dyscyplinarna ${k.poziom <= 4 ? "PZPN" : z.dop}: dwie czerwone kartki w jednym meczu — kara finansowa dla klubu za niesportową postawę drużyny: ${zl(kara)}.`);
  }
  // #19 Sędzia „z łapanki": w klasach A–C delegowany arbiter czasem nie dojeżdża — mecz prowadzi sędzia rezerwowy z okręgu.
  if (wynik && klasaAC(s) && szansa(0.04)) out.push(`🧑‍⚖️ Delegowany sędzia nie dojechał (awaria auta) — Kolegium Sędziów ${z.skrot} przysłało arbitra z rezerwy, mecz zaczął się z 30-minutowym opóźnieniem.`);
  // #26 Klub Kibica (stowarzyszenie): składki i gadżety, gdy kibice ufają klubowi.
  if (r % 6 === 3 && kib >= 65 && k.poziom <= 6) { const kw = Math.round((k.poziom <= 3 ? 6000 : k.poziom <= 5 ? 1200 : 400) * (kib / 70) / 50) * 50; k.kasa += kw; ksieguj(s, k.id, kw, "sklep"); out.push(`🧣 Stowarzyszenie Klub Kibica przekazuje klubowi ${zl(kw)} ze składek członkowskich i sprzedaży gadżetów.`); }
  // #28 Zakaz wyjazdowy (decyzja wojewody/policji) przed meczem podwyższonego ryzyka z „kosą" — szczebel centralny i IV liga.
  const nast = liga?.terminarz[s.kolejka + 1]?.find(([a, b]) => a === k.id || b === k.id);
  if (nast && k.poziom <= 5) {
    const ryw = s.kluby[nast[0] === k.id ? nast[1] : nast[0]];
    const kosa = ryw && RELACJE_KIBICOW.some((x) => x.typ === "kosa" && ((x.a === k.nazwa && x.b === ryw.nazwa) || (x.b === k.nazwa && x.a === ryw.nazwa)));
    if (kosa && szansa(0.35)) out.push(`🚓 Mecz podwyższonego ryzyka ${zKlubem(ryw.nazwa)}: decyzją wojewody (na wniosek policji) kibice gości nie zostaną wpuszczeni — sektor gości zamknięty.`);
  }
  // #31 Bojkot dopingu po fatalnej serii.
  const gw = k as { _bojkot?: number; _ultimatum?: number };
  if ((k.seria ?? 0) >= 0) { gw._bojkot = undefined; gw._ultimatum = undefined; } // seria przerwana — znów możliwe
  if ((k.seria ?? 0) <= -4 && kib < 45 && gw._bojkot == null && szansa(0.5)) { gw._bojkot = r; zmienKib(-2); out.push(`🤐 Kibice ogłaszają bojkot dopingu na najbliższym meczu: „Za postawę drużyny w ostatnich meczach”. Na trybunach cisza, transparent na płocie.`); }
  // #32 Dzień Dziecka (czerwiec) i Mikołajki z akademią (grudzień).
  if (r === n - 2 || r === pol - 2) { zmienKib(2); out.push(r === n - 2 ? `🎈 Dzień Dziecka na stadionie: turniej żaków, dmuchańce, autografy piłkarzy — nowe zapisy do akademii.` : `🎅 Mikołajki z akademią: piłkarze pierwszego zespołu rozdają prezenty najmłodszym adeptom.`); }
  // #37 Pożyczka od prezesa / sponsora przy zatorze płatniczym (zamiast zaległości wobec zawodników).
  if (k.kasa < 0 && k.poziom >= 4 && szansa(0.35) && (k as { _pozyczka?: number })._pozyczka !== s.sezon) {
    (k as { _pozyczka?: number })._pozyczka = s.sezon; // najwyżej jedna pożyczka prezesa na sezon
    // łatka 1.6: prezes pożycza tyle, ile brakuje (jak dopłata właściciela AI — tylko do faktycznego deficytu); wcześniej min. 3 tys. zł
    //   — w klasie A to ~7% budżetu wpływu, którego kluby AI nie miały
    const kw = Math.ceil(Math.min(60000, -k.kasa) / 100) * 100;
    k.kasa += kw; ksieguj(s, k.id, kw, "wlasciciel"); k.raty = [...(k.raty ?? []), { kwota: Math.round(kw / 2 / 100) * 100, sezonow: 2 }];
    out.push(`💼 Zator płatniczy: prezes klubu pożycza ${zl(kw)} z prywatnych środków — spłata w dwóch ratach w kolejnych sezonach (zawodnicy dostają wypłaty na czas).`);
  }
  // #40 Zbiórka internetowa kibiców (np. na nowe bramki, siatki, autokar).
  if (r === 7 && k.poziom >= 5 && szansa(0.5)) { const kw = Math.round((k.poziom >= 7 ? losInt(800, 3000) : losInt(2000, 8000)) * (kib / 60) / 100) * 100; k.kasa += kw; ksieguj(s, k.id, kw, "sponsorzy"); out.push(`💻 Zbiórka internetowa „${wybierz(["Nowe bramki dla klubu", "Autokar na wyjazdy", "Siatki i piłki dla juniorów", "Kontener-szatnia"])}” — kibice i mieszkańcy zebrali ${zl(kw)}.`); }
  // #41 Wynajem obiektu od MOSiR/gminy (klub nie jest właścicielem boiska).
  if (uSiebie && k.poziom >= 5 && k.wlasciciel !== "samorzad") { const kw = k.poziom <= 5 ? 700 : k.poziom === 6 ? 350 : 150; k.kasa -= kw; ksieguj(s, k.id, -kw, "obiekt"); if (r % 7 === 4) out.push(`🏟 Opłata za wynajem obiektu (MOSiR/gmina) za mecz u siebie: ${zl(kw)}.`); }
  // #49 Futsal zimą: część zawodników gra w lidze futsalu ZPN — rytm meczowy, ale ryzyko urazu.
  if (r === pol - 1 && k.poziom >= 5) {
    const gr = kadra(s).filter((x) => x.poz !== "BR" && x.wiek <= 28).slice(0, losInt(2, 4));
    for (const x of gr) { x.kondycja = Math.min(100, x.kondycja + 5); if (szansa(0.08)) x.kontuzja = Math.max(x.kontuzja, losInt(1, 2)); }
    if (gr.length) out.push(`🏐 Przerwa zimowa: ${gr.map((x) => x.nazwisko).join(", ")} grają w lidze futsalu ${z.skrot} — trzymają formę, ale trener drży o kontuzje.`);
  }
  // #54 Mentor: weteran z cechą lidera opiekuje się młodym zawodnikiem tej samej formacji (raz na sezon).
  if (r === 3) {
    const wet = kadra(s).find((x) => x.wiek >= 30 && (x.cechy?.includes("lider") || (x.atrybuty?.prz ?? 0) >= 70));
    const mlody = wet && kadra(s).filter((x) => x.wiek <= 20 && x.poz === wet.poz).sort((a, b) => b.potencjal - a.potencjal)[0];
    if (wet && mlody) { mlody.potencjal = Math.min(99, mlody.potencjal + 1); mlody.morale = Math.min(100, mlody.morale + 5); out.push(`🧓 ${imieINazwisko(wet)} bierze pod opiekę ${bierOsoby(mlody)} — dodatkowe treningi po zajęciach, rady na boisku i w szatni.`); }
  }
  // #55 Wychowanek wraca na koniec kariery do macierzystego klubu (wolny zawodnik po wygaśnięciu kontraktu).
  if (r === 1) {
    const wr = Object.values(s.zawodnicy).find((x) => x.wychowanek === k.nazwa && x.klubId === null && x.wiek >= 31 && s.wolni.includes(x.id));
    if (wr) out.push(`🏠 ${imieINazwisko(wr)} (${wr.wiek} l.), wychowanek klubu, jest bez kontraktu i chce zakończyć karierę „u siebie” — oczekuje skromnych warunków (Transfery → Wolni).`);
  }
  // #65 Premie za zwycięstwa w klasach A–C (zamiast pensji): zarząd wypłaca „za wygraną".
  if (wynik && klasaAC(s) && moje > ich && !wynik.walkower) { const kw = KADRA_MECZOWA_PREMII * PREMIA_ZWYCIESTWA_AMATOROW[typMojejLigi(s) as "A" | "B" | "C"]; k.kasa -= kw; ksieguj(s, k.id, -kw, "premie"); notujPremie(s, k.id, "zwyciestwo", kw); /* łatka 1.6: te same stawki płacą kluby AI (generatorFinansow premieZwyciestwAmatorow) */ for (const id of s.taktyka.sklad) { const x = s.zawodnicy[id]; if (x) x.morale = Math.min(100, x.morale + 1); } if (r % 5 === 0) out.push(`💵 Premia za zwycięstwo dla zespołu: ${zl(kw)} (w klasach A–C zawodnicy grają za premie meczowe).`); }
  // #68 Konflikt z prezesem: ultimatum po serii porażek.
  if ((k.seria ?? 0) <= -5 && s.zarzad < 40 && gw._ultimatum == null && szansa(0.6)) { gw._ultimatum = r; s.zarzad = Math.max(0, s.zarzad - 3); out.push(`📞 Prezes stawia ultimatum: „Dwa najbliższe mecze muszą przynieść punkty, inaczej rozmawiamy o przyszłości trenera.”`); }
  // #73 Zebranie z rodzicami juniorów (jesień): zaangażowanie albo rezygnacje.
  if (r === 4 && (k.juniorzy ?? []).length) {
    const zly = (k.juniorzy ?? []).length > 22 && szansa(0.4);
    if (zly) { const odch = (k.juniorzy ?? []).slice(-1)[0]; const x = s.zawodnicy[odch]; k.juniorzy = (k.juniorzy ?? []).filter((id) => id !== odch); if (x) delete s.zawodnicy[x.id]; out.push(`👪 Zebranie z rodzicami juniorów: za mało minut dla wszystkich — ${x ? `${imieINazwisko(x)} odchodzi do innego klubu` : "jeden junior rezygnuje"}.`); }
    else out.push(`👪 Zebranie z rodzicami juniorów: plan treningów, wyjazdy na turnieje, składki — rodzice zadowoleni, deklarują pomoc przy dowozach.`);
  }
  // #82 Media społecznościowe po derbach / efektownym zwycięstwie.
  if (wynik && moje - ich >= 3) { zmienKib(2); out.push(`📱 Skrót meczu (${moje}:${ich}) krąży po lokalnych grupach — ${zasiegSkrotu(s)} wyświetleń, memy z rywala, nowi obserwujący profil klubu.`); }
  // #94 Ranking trenerów województwa (koniec sezonu).
  if (r === n - 1 && liga && k.poziom >= 4) {
    const t = tabelaLigi(s, liga); const poz = t.findIndex((w) => w.klubId === k.id) + 1;
    const miejsceRank = Math.max(1, Math.round(poz * (k.poziom >= 6 ? 3 : 1.5) + los(-2, 2)));
    out.push(`📊 Ranking trenerów ${z.dop} (wg punktów i stylu gry): ${miejsceRank}. miejsce${miejsceRank <= 3 ? " — w czołówce regionu, pojawią się oferty" : ""}.`);
  }
  return out;
}

// ═══════════ Partia 3: boisko, przygotowania, region, amatorzy ═══════════
/** Okrzyki i powiedzonka kibiców wg regionu (koloryt relacji po wygranej). */
const GWARA: Record<string, string[]> = {
  ...GWARA_GEN, // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  SLA: ["„Ale to była gra, pieronie!”", "„Grubo zagrali, jak na grubie!”"],
  MZPN: ["„Ale bajtle dziś pograły!”", "„Hej, górale, jak żeście grali!”"],
  POM: ["„Ale to było tęgie granie!”", "„Kaszuby górą!”"],
  ZZPN: ["„Pomorze Zachodnie walczy do końca!”"],
  POD: ["„Ot, jak nasze zagrali!”"],
  WM: ["„Mazury górą!”"],
  KP: ["„Kujawy grają, Kujawy wygrywają!”"],
  LUB: ["„Lubuskie się nie poddaje!”"],
  OPO: ["„Opolanie, nie odpuszczajcie!”"],
  DOL: ["„Dolny Śląsk na tak!”"],
};
export function tydzienRealiow3(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = moj(s); if (!k) return out;
  const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[s.kolejka]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const moje = wynik ? (wynik.dom === k.id ? wynik.gd : wynik.gg) : 0, ich = wynik ? (wynik.dom === k.id ? wynik.gg : wynik.gd) : 0;
  // #75 Gwara/koloryt regionu po zwycięstwie u siebie (rzadko, by nie nużyło).
  if (wynik && wynik.dom === k.id && moje > ich && szansa(0.12)) out.push(`🗣 Z trybun po końcowym gwizdku: ${wybierz(GWARA[z.kod] ?? ["„Brawo!”"])}`);
  // #16 Stan murawy: naturalna trawa jesienią grząska, wczesną wiosną nierówna — więcej urazów, gra „po ziemi" trudniejsza.
  if (k.murawa === "naturalna" && (r === pol - 2 || r === pol + 1)) {
    const x = kadra(s).filter((y) => y.kontuzja === 0)[0];
    if (x && szansa(0.25)) { x.kontuzja = 1; out.push(`🌧 Grząskie, rozjeżdżone boisko — ${imieINazwisko(x)} skręcił kostkę na nierównej murawie (1 kol.). Zarząd myśli o drenażu albo sztucznej nawierzchni.`); }
    else out.push(`🌧 ${r < pol ? "Jesienne deszcze" : "Roztopy"}: murawa grząska i nierówna — trudniej o szybką grę po ziemi.`);
  }
  // #76 Boisko przy remizie i szatnia w kontenerze (klasy B/C): drobne naprawy po sezonie zimowym.
  if ((typMojejLigi(s) === "B" || typMojejLigi(s) === "C") && r === pol) { const kw = losInt(300, 1200); k.kasa -= kw; ksieguj(s, k.id, -kw, "obiekt"); out.push(`🔧 Wiosenne porządki: naprawa siatek, malowanie linii i nowe zamki w kontenerze-szatni przy boisku — ${zl(kw)} (pomagają strażacy z OSP i rodzice).`); }
  // #50 Badania wydolnościowe na starcie przygotowań (od IV ligi w górę): plan indywidualny, mniej urazów przeciążeniowych.
  if (r === 0 && k.poziom <= 5) { const kw = kadra(s).length * (k.poziom <= 3 ? 400 : 120); k.kasa -= kw; ksieguj(s, k.id, -kw, "sztab"); for (const x of kadra(s)) x.kondycja = Math.min(100, x.kondycja + 2); out.push(`🧪 Badania wydolnościowe (VO2max, test szybkościowy) dla całej kadry — ${zl(kw)}. Sztab ustawia indywidualne obciążenia.`); }
  // #1 Amatorzy (klasy A–C): po sezonie część zawodników odchodzi do innych klubów (deklaracja gry amatora — bez kwoty odstępnego).
  if (r === n - 1 && klasaAC(s) && k.zawodnicy.length > 18) {
    const odch = kadra(s).filter((x) => x.kontraktTyp === "amator" && x.wiek >= 24 && x.morale < 45 && x.id !== s.kapitan && x.id !== s.karieraZawodnika?.zawodnikId).slice(0, 1); // 2.0.0: o odejściu zawodnika gracza decyduje gracz (2.0.2)
    for (const x of odch) { k.zawodnicy = k.zawodnicy.filter((id) => id !== x.id); s.taktyka.sklad = s.taktyka.sklad.filter((id) => id !== x.id); x.klubId = null; if (!s.wolni.includes(x.id)) s.wolni.push(x.id); out.push(`👋 ${imieINazwisko(x)} (amator, mało grał) zgłasza odejście po sezonie — jako amator może zmienić klub bez kwoty odstępnego.`); }
  }
  return out;
}

// ═══════════ Partia 4: przepisy, zdrowie, finanse meczowe, media ═══════════

export function tydzienRealiow4(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = moj(s); if (!k) return out;
  const z = zpnGracza(s); const pol = polowaLigi(s, undefined, n);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const wynik = liga?.wyniki[s.kolejka]?.find((w) => w.dom === k.id || w.gosc === k.id);
  const uSiebie = !!wynik && wynik.dom === k.id;
  // #7 Nieodbyty mecz w niższych ligach: drużyna nie przyjechała — weryfikacja walkowerem 3:0, grzywna i zwrot kosztów (Wydział Gier ZPN).
  if (liga && klasaAC(s) && szansa(0.05)) {
    const cudze = (liga.wyniki[s.kolejka] ?? []).filter((w) => w.dom !== k.id && w.gosc !== k.id && !w.walkower);
    const w = cudze.length ? wybierz(cudze) : null;
    if (w) { w.gd = 3; w.gg = 0; w.walkower = true; const g = s.kluby[w.gosc]; if (g) g.kasa -= k.poziom >= 8 ? 400 : 600;
      out.push(`📋 Wydział Gier ${z.skrot}: ${g?.nazwa} ${czKlubu(g?.nazwa ?? "", "nie przyjechał", "nie przyjechali")} na mecz ${doMiejscowosci(s.kluby[w.dom]?.miasto ?? "")} (brak składu) — walkower 3:0, grzywna i zwrot kosztów organizacji meczu gospodarzowi.`); }
  }
  // #11 Superpuchar regionu (zdobywca pucharu ZPN vs mistrz IV ligi) — tylko tam, gdzie ZPN go realnie organizuje (data/nagrodyZpn.ts:
  // np. Superpuchar Dolnego Śląska — patera i medale; nagród pieniężnych nie potwierdzono). Na otwarcie sezonu.
  if (r === 0 && s.kwalifikacjaPP === s.sezon && k.poziom >= 5) {
    const sp = nagrodyZpnGracza(s)?.superpuchar;
    if (sp) {
      const wygr = Math.random() < 0.45 + (silaKlubu(s, k.id) - 50) / 200;
      out.push(`🏆 ${sp.nazwa}: zdobywca pucharu ${z.dop} kontra mistrz IV ligi — ${wygr ? "WYGRANA! Patera do gabloty i medale dla zawodników" : "porażka po zaciętym meczu"}.`);
      if (wygr) { s.zarzad = Math.min(100, s.zarzad + 2); trofeumPucharu(s, "superpucharRegionu", k.id); }
    }
  }
  // #13 Procedura licencyjna (III liga i wyżej): termin złożenia wniosku zimą, decyzja wiosną.
  { const zz = zezwolenieNaImprezy(s, r, n); if (zz) out.push(zz); } // R115: zezwolenie na imprezy masowe
  out.push(...proceduraLicencyjna(s, r, n)); // R101/R102: licencja na wyższy szczebel (stadion, stadion zastępczy, brak awansu)
  if (k.poziom <= 4 && r === pol - 1) out.push(`📑 Termin złożenia wniosku licencyjnego na kolejny sezon (${k.poziom <= 3 ? "Komisja ds. Licencji Klubowych PZPN" : "Komisja Licencyjna ZPN"}): dokumenty prawne, finansowe, stadion i sztab — uzupełnij braki przed decyzją wiosną.`);
  // Decyzja licencyjna na obecny szczebel (poziomy 1–4): pełna procedura z terminami — przepisyPzpn/licencjaCykl.ts.
  // #18 Burza w trakcie meczu: sędzia przerywa grę na 30 minut (decyzja sędziego wg przepisów gry), potem mecz dokończony.
  if (wynik && (r <= 3 || r >= n - 4) && szansa(0.03)) { for (const id of s.taktyka.sklad) { const x = s.zawodnicy[id]; if (x) x.kondycja = Math.max(40, x.kondycja - 3); } out.push(`⛈ Burza nad stadionem — sędzia przerwał mecz na 30 minut i sprowadził zespoły do szatni. Po przerwie spotkanie dokończono.`); }
  // #23 Sztuczna murawa: częstsze urazy stawu skokowego i otarcia.
  if (k.murawa === "sztuczna" && wynik && uSiebie && szansa(0.05)) { const x = kadra(s).filter((y) => y.kontuzja === 0 && s.taktyka.sklad.includes(y.id))[0]; if (x) { x.kontuzja = losInt(1, 2); out.push(`🩹 Sztuczna murawa daje się we znaki: ${imieINazwisko(x)} — uraz stawu skokowego (${x.kontuzja} kol.).`); } }
  // #24 Spóźnienie przed meczem (praca na zmianie) — niższe ligi: zawodnik dojeżdża na drugą połowę.
  if (wynik && klasaAC(s) && szansa(0.08)) { const x = kadra(s).find((y) => s.taktyka.sklad.includes(y.id) && y.poz !== "BR"); if (x) { x.morale = Math.max(0, x.morale - 2); out.push(`⏰ ${imieINazwisko(x)} dojechał prosto z nocnej zmiany — rozgrzewka w biegu, trener przesunął go na drugą połowę.`); } }
  // #29 Identyfikacja kibiców (karta kibica / bilety imienne) na stadionach Ekstraklasy i I ligi — mniej spontanicznych widzów.
  if (r === 0 && k.poziom <= 2) out.push(`🎫 Bilety imienne i identyfikacja kibiców (ustawa o bezpieczeństwie imprez masowych): sprzedaż przez system klubowy — kibice muszą mieć kartę/konto, część spontanicznych widzów odpada.`);
  // #33 Sektor rodzinny i bilety ulgowe (dzieci, emeryci): więcej rodzin, mniejsza średnia cena.
  if (r === 1 && k.poziom <= 6) { s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2); out.push(`👨‍👩‍👧 Sektor rodzinny i bilety ulgowe (dzieci do lat 16, emeryci, kobiety w dniu meczu) — więcej rodzin na trybunach.`); }
  // #45 Sponsor tytularny w nazwie drużyny (realia klas A–C, np. „LKS Firma Wieś") — tylko w nazwie marketingowej.
  if (r === 2 && klasaAC(s) && !(k as { sponsorTytularny?: string }).sponsorTytularny && szansa(0.3)) {
    const firma = wybierz(["Agro", "Bud-Mar", "Trans-Pol", "Drewmax", "Elektro-Serwis", "Piekarnia Kłos"]);
    (k as { sponsorTytularny?: string }).sponsorTytularny = firma; const kw = losInt(3, 8) * 500; k.kasa += kw; ksieguj(s, k.id, kw, "sponsorzy");
    out.push(`🏷 Sponsor tytularny: firma „${firma}” dopisuje się do nazwy drużyny w rozgrywkach (${firma} ${k.nazwa}) — ${zl(kw)} za sezon. Nazwa klubu w KRS bez zmian.`);
  }
  // #51 Długa kontuzja (zerwane więzadło): etapy — operacja, rehabilitacja, trening indywidualny, powrót.
  for (const x of kadra(s)) {
    const dl = (x as { urazDlugi?: number }).urazDlugi;
    if (x.kontuzja >= 15 && !dl) { (x as { urazDlugi?: number }).urazDlugi = x.kontuzja; out.push(`🏥 ${imieINazwisko(x)}: zerwane więzadło krzyżowe — operacja rekonstrukcji, przerwa ok. ${odm(x.kontuzja, "tydzień", "tygodnie", "tygodni")}. Plan: rehabilitacja → trening indywidualny → powrót do gry.`); }
    else if (dl && x.kontuzja === Math.round(dl / 2)) out.push(`🏥 ${imieINazwisko(x)}: półmetek rehabilitacji — biega, pracuje na siłowni, bez kontaktu z piłką.`);
    else if (dl && x.kontuzja === 2) out.push(`🏥 ${imieINazwisko(x)}: trening indywidualny z piłką — powrót do składu za 2 tygodnie.`);
    else if (dl && x.kontuzja === 0) { (x as { urazDlugi?: number }).urazDlugi = undefined; x.forma = Math.max(-5, x.forma - 2); out.push(`🏥 ${imieINazwisko(x)} wraca po długiej kontuzji — potrzebuje kilku meczów, by odzyskać rytm.`); }
  }
  // #53 Nawyki pozaboiskowe: impreza w tygodniu przed meczem — kara regulaminowa klubu, spadek formy.
  if (szansa(k.poziom >= 6 ? 0.05 : 0.025)) { const x = kadra(s).filter((y) => y.wiek >= 19 && y.wiek <= 30).sort(() => Math.random() - 0.5)[0]; if (x) { x.forma = Math.max(-5, x.forma - 1.5); x.morale = Math.max(0, x.morale - 4); out.push(`🍻 ${imieINazwisko(x)} widziany na imprezie dwa dni przed meczem — kara z regulaminu wewnętrznego drużyny, spadek formy.`); } }
  // #67 Kurs trenerski (zjazdy weekendowe) koliduje z zajęciami — trener opuszcza trening w tygodniu zjazdu.
  if (s.kursLicencji && r % 3 === 1) { for (const x of kadra(s)) x.zgranie = Math.max(0, (x.zgranie ?? 70) - 1); out.push(`🎓 Zjazd kursu UEFA ${s.kursLicencji.cel} — trening prowadzi asystent, zespół traci trochę na zgraniu.`); }
  // #71 Lekarz i zabezpieczenie medyczne meczu (wymóg od III ligi; niżej ratownik) — koszt meczu u siebie.
  if (uSiebie) { const kw = k.poziom <= 2 ? 3000 : k.poziom <= 4 ? 800 : k.poziom <= 6 ? 250 : 0; if (kw) { k.kasa -= kw; ksieguj(s, k.id, -kw, "kosztyMeczowe"); if (r % 8 === 1) out.push(`🚑 Zabezpieczenie medyczne meczu (${k.poziom <= 4 ? "lekarz i karetka" : "ratownik medyczny"}): ${zl(kw)}.`); } }
  // Kryteria personalne licencji (sztab) sprawdzane po kilku kolejkach — jest czas na uzupełnienie sztabu po wygasłych umowach.
  if (r === 3) karaLicencyjnaSztabu(s);
  // #93 Wywiad pomeczowy dla radia regionalnego (po meczu na szczycie lub derbach).
  if (wynik && k.poziom >= 4 && szansa(0.12)) { const moje = uSiebie ? wynik.gd : wynik.gg, ich = uSiebie ? wynik.gg : wynik.gd; s.zaufanieKibicow = Math.max(0, Math.min(100, (s.zaufanieKibicow ?? 60) + (moje >= ich ? 1 : -1))); out.push(`🎙 Pomeczowy wywiad dla ${mediaRegionu(s).radio}: ${moje > ich ? "trener chwali charakter drużyny" : moje === ich ? "„punkt szanujemy, ale chcieliśmy więcej”" : "„musimy przeanalizować błędy i wziąć się do pracy”"}.`); }
  return out;
}
