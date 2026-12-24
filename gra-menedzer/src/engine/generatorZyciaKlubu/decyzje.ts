// Decyzje dla gracza: wiadomości z wyborem i skutkami. Część wynika z kalendarza klubu (walne, wybory, jubileusz, remont,
// kontrola licencyjna, konkurs dotacji), część z codzienności (konflikt w zarządzie, prośba gospodarza, zawodnicy pracujący
// na zmiany, festyn gminny, zbiórka, media, akademia, syn sponsora) i z kryzysu (zaległe rachunki).
// Każda decyzja trafia do pamięci klubu (s.zycieKlubu.pamiec) i wraca w kolejnych sprawach („rok temu obiecał Pan…”).
// Zasada: opcja domyślna (brak odpowiedzi) zmienia TYLKO relacje i nastrój w klubie — nigdy kasy, zarządu, kibiców ani morale.
import { firmaLokalna } from "../generatorFinansow";
import { Los } from "../generatorSwiata/los";
import { profilPoza } from "../generatorTreningu/frekwencja";
import type { Klub, StanGry, Zawodnik } from "../types";
import { dataSlownie } from "./kalendarz";
import { kwota, skalaKwot, zl } from "./kontekst";
import { pelneImie } from "./ludzie";
import { kluczPary, najostrzejszyKonflikt } from "./relacje";
import { cz } from "./sprawy";
import { kwestiaOsoby } from "../generatorRozmow/kwestiaOsoby";

const SLOWA_OJCA = ["a mój syn mógłby z wami potrenować?", "dajcie chłopakowi spróbować z seniorami", "syn marzy o treningu z pierwszą drużyną",
  "może jednak syn potrenowałby z wami?", "wesprzemy klub, jeśli syn dostanie szansę", "pytam znowu — chłopak dalej czeka na trening",
  "syn ćwiczy codziennie, niech pokaże się trenerowi", "ostatni raz proszę o szansę dla syna"] as const;
import type { DecyzjaZycia, KodWydarzenia, KontekstZycia, OpcjaZycia, OsobaKlubu, StanZyciaKlubu, WydarzenieKlubu } from "./typy";

export interface Efekty {
  kasa?: number; zarzad?: number; kibice?: number; morale?: number; moraleIds?: string[];
  nastroj?: number; relacje?: [string, string, number][]; sympatia?: [string, number][];
  zarzadZmiana?: Record<string, string>; pamiec?: Record<string, string | number>;
  /** mierniki wewnętrzne studia (wizerunek w mieście, relacje z samorządem, klimat z kibicami) — bez wpływu na silnik */
  wiz?: number; gmina?: number; trybuny?: number;
}
export interface X { s: StanGry; c: KontekstZycia; k: Klub; osoby: OsobaKlubu[]; st: StanZyciaKlubu; w?: WydarzenieKlubu }
interface Zalozenie { tytul: string; tekst: string; opcje: OpcjaZycia[]; domyslna: string; osoby: OsobaKlubu[]; dane?: Record<string, string | number>; terminDni?: number }
export interface SzablonDecyzji {
  kod: string; ikona: string; zdarzenie?: KodWydarzenia;
  waga: (x: X) => number;
  zbuduj: (x: X, los: Los) => Zalozenie | null;
  skutek: (x: X, d: DecyzjaZycia, opcja: string, los: Los) => { tekst: string; ef: Efekty };
}

const u = (x: X, baza: number) => kwota(baza * skalaKwot(x.c.poziom) / 0.6); // baza = kwota w klasie A
const os = (x: X, id: string | number | undefined) => x.osoby.find((o) => o.id === id);
const rola = (x: X, r: OsobaKlubu["rola"]) => x.osoby.find((o) => o.rola === r);
const dol = (x: X) => x.c.szczebel === "gminny" || x.c.szczebel === "regionalny";
const gora = (x: X) => x.c.szczebel === "elita" || x.c.szczebel === "centralny";
const duza = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const ost = (x: X, kod: string) => x.st.pamiec.find((p) => p.kod === kod);
const kadra = (x: X) => x.k.zawodnicy.map((id) => x.s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
/** Biernik osoby do zwrotów „poprzeć X” — bez odmiany nazwiska (pełne imię i nazwisko w nawiasie dla jasności). */
const ktoB = (o: OsobaKlubu) => o.potocznie;

export const SZABLONY_DECYZJI: SzablonDecyzji[] = [
  // ——— KONFLIKT W KLUBIE ———
  { kod: "konflikt", ikona: "dymek", waga: (x) => (najostrzejszyKonflikt(x.osoby, x.st) ? 1.4 : 0),
    zbuduj: (x, los) => {
      const r = najostrzejszyKonflikt(x.osoby, x.st); if (!r) return null;
      const a = os(x, r.a), b = os(x, r.b); if (!a || !b || a.rola === "trener" || b.rola === "trener") return null;
      const echo = ost(x, "konflikt");
      return {
        tytul: `Spór: ${a.potocznie} kontra ${b.potocznie}`,
        tekst: `${los.z(["Sprawa wyszła na zebraniu zarządu", "Obie strony przyszły z tym do Pana osobno", "Atmosfera w biurze klubu gęstnieje"])}: ${r.powod}. ${duza(a.potocznie)} (${a.charakter.cechy[0]}) i ${b.potocznie} (${b.charakter.cechy[0]}) oczekują, że trener zajmie stanowisko.${echo ? ` Wszyscy pamiętają, jak w sporze „${echo.tytul.replace(/^Spór: /, "")}” wybrał Pan — „${echo.etykieta}”.` : ""}`,
        opcje: [
          { id: "a", etykieta: `Stanąć po stronie: ${pelneImie(a)}`, opis: `${a.funkcja}` },
          { id: "b", etykieta: `Stanąć po stronie: ${pelneImie(b)}`, opis: `${b.funkcja}` },
          { id: "mediacja", etykieta: "Zaprosić oboje na rozmowę i szukać kompromisu", opis: "wymaga cierpliwości — nie zawsze się udaje" },
          { id: "nic", etykieta: "Nie mieszać się — to sprawa zarządu" },
        ],
        domyslna: "nic", osoby: [a, b], dane: { a: a.id, b: b.id }, terminDni: 5,
      };
    },
    skutek: (x, d, o, los) => {
      const a = os(x, d.dane.a), b = os(x, d.dane.b); if (!a || !b) return { tekst: "Spór wygasł sam — jedna ze stron odeszła z klubu.", ef: {} };
      const [wyg, prz] = o === "a" ? [a, b] : [b, a];
      if (o === "a" || o === "b") {
        const zarzad = prz.rola === "prezes" || prz.rola === "wlasciciel" ? -4 : wyg.rola === "prezes" ? 2 : 0;
        return { tekst: `Stanął Pan po stronie: ${wyg.potocznie}. ${duza(prz.potocznie)} ${cz(prz, "przyjął", "przyjęła")} to ${prz.charakter.temperament > 0.6 ? "z trzaśnięciem drzwiami" : "chłodno"} i — jak mówią w klubie — „zapamięta”.`, ef: { sympatia: [[wyg.id, 12], [prz.id, -16]], relacje: [[a.id, b.id, -6]], zarzad, nastroj: -1 } };
      }
      if (o === "mediacja") {
        const ok = los.f() < (a.charakter.ugodowosc + b.charakter.ugodowosc) / 2 + 0.25;
        return ok ? { tekst: `Rozmowa przy kawie trwała dwie godziny, ale się opłaciła: ${a.potocznie} i ${b.potocznie} podali sobie ręce. W klubie mówią, że trener „ma dar”.`, ef: { relacje: [[a.id, b.id, 24]], sympatia: [[a.id, 5], [b.id, 5]], nastroj: 4 } }
          : { tekst: `Mediacja nie wyszła — po kwadransie ${a.potocznie} i ${b.potocznie} znów podnieśli głos. Przynajmniej obie strony widzą, że trener próbował.`, ef: { relacje: [[a.id, b.id, 4]], sympatia: [[a.id, 2], [b.id, 2]] } };
      }
      return { tekst: `Trener się nie wtrącił. Spór ${a.potocznie} – ${b.potocznie} tli się dalej i odbija się na atmosferze w klubie.`, ef: { relacje: [[a.id, b.id, -5]], nastroj: -2 } };
    } },
  // ——— PROŚBA GOSPODARZA / SPRZĘT ———
  { kod: "sprzetObiekt", ikona: "zebatka", waga: (x) => (x.c.szczebel === "elita" ? 0.4 : 1.2),
    zbuduj: (x, los) => {
      const g = rola(x, "gospodarz"); if (!g) return null;
      const [rzecz, baza] = los.z<[string, number]>(gora(x)
        ? [["nowe lampy doświetlające murawę", 9000], ["robot do malowania linii", 2500], ["system nawadniania murawy", 7000], ["nowa kosiarka bębnowa z koszem", 3000]]
        : [["nowa kosiarka (traktorek)", 8000], ["nowy bojler do szatni", 2500], ["wyższy piłkochwyt od strony drogi", 6000], ["agregat prądotwórczy na mecze", 4000], ["nowe siatki i haczyki do bramek", 900], ["kontener na sprzęt", 5000]]);
      const nowa = u(x, baza), lata = kwota(nowa * (0.18 + los.f() * 0.12));
      return {
        tytul: `${duza(g.potocznie)} prosi: ${rzecz}`,
        tekst: `${duza(g.potocznie)} ${cz(g, "przyszedł", "przyszła")} do Pana z prośbą: ${rzecz}. „${los.z(["Stara ledwo zipie, w sobotę może nie odpalić", "Bez tego nie przygotuję boiska jak trzeba", "Łatam to od trzech lat — już nie ma czego łatać", "Inne kluby w okolicy dawno mają"])}”. Zakup nowego sprzętu to ok. ${zl(nowa)}, prowizoryczna naprawa — ok. ${zl(lata)}.`,
        opcje: [
          { id: "kup", etykieta: `Kupić nowe (${zl(nowa)})` },
          { id: "napraw", etykieta: `Naprawić prowizorycznie (${zl(lata)})` },
          { id: "sponsor", etykieta: "Poprosić lokalnego sponsora o pomoc", opis: "może się udać, może nie" },
          { id: "odloz", etykieta: "Odłożyć do przyszłej rundy" },
        ],
        domyslna: "odloz", osoby: [g], dane: { g: g.id, rzecz, nowa, lata }, terminDni: 5,
      };
    },
    skutek: (x, d, o, los) => {
      const g = os(x, d.dane.g); const rzecz = String(d.dane.rzecz);
      if (o === "kup") return { tekst: `Zakup zatwierdzony: ${rzecz}. ${g ? `${duza(g.potocznie)} ${cz(g, "chodzi", "chodzi")} dumny jak paw.` : ""}`.trim(), ef: { kasa: -Number(d.dane.nowa), sympatia: g ? [[g.id, 15]] : [], nastroj: 3 } };
      if (o === "napraw") return { tekst: `Naprawa „na teraz”: ${rzecz} jakoś posłuży do końca rundy. ${g ? `${duza(g.potocznie)}: „Do wiosny wytrzyma. Chyba.”` : ""}`.trim(), ef: { kasa: -Number(d.dane.lata), sympatia: g ? [[g.id, 4]] : [] } };
      if (o === "sponsor") {
        const f = firmaLokalna(x.k.id, "pomoc", d.id);
        return los.f() < 0.55 ? { tekst: `${f.nazwa} (${f.branza}) pokryje koszt — w zamian baner przy boisku i podziękowanie przez spikera.`, ef: { kibice: 1, sympatia: g ? [[g.id, 10]] : [], nastroj: 2 } }
          : { tekst: `Sponsor odmówił („w tym kwartale nie damy rady”). Sprawa wraca na stół w przyszłej rundzie.`, ef: { sympatia: g ? [[g.id, -4]] : [] } };
      }
      return { tekst: `Decyzja odłożona. ${g ? `${duza(g.potocznie)} ${cz(g, "machnął", "machnęła")} ręką: „jak zawsze”.` : ""}`.trim(), ef: { sympatia: g ? [[g.id, -8]] : [], nastroj: -1 } };
    } },
  // ——— ZAWODNICY PRACUJĄCY NA ZMIANY ———
  { kod: "treningPraca", ikona: "zegar", waga: (x) => (x.c.poziom >= 4 && !x.c.okres ? (dol(x) ? 1.3 : 0.7) : 0),
    zbuduj: (x, los) => {
      const pracujacy: Zawodnik[] = [];
      for (const z of los.kilka(kadra(x), 14)) { try { const p = profilPoza(x.s, z, x.c.data); if (p.zmiany || (p.praca && los.szansa(0.3))) pracujacy.push(z); } catch { /* bez biografii */ } if (pracujacy.length >= 4) break; }
      if (pracujacy.length < 2) return null;
      const lider = pracujacy[0];
      const g = rola(x, "gospodarz");
      return {
        tytul: "Treningi później? Prośba pracujących zawodników",
        tekst: `${pelneImie(lider)} w imieniu ${pracujacy.length - 1 === 1 ? "kolegi" : "kolegów"} (${pracujacy.slice(1).map((z) => z.nazwisko).join(", ")}): „Trenerze, zmiany w zakładzie przesunęli na później — na 17:30 nie zdążymy. Może treningi od 19:00?” Później to światło przy boisku (prąd) i ${g ? `${g.potocznie}, który` : "gospodarz, który"} musi zostać do 21:00.`,
        opcje: [
          { id: "19", etykieta: "Przesunąć treningi na 19:00", opis: "pracujący zadowoleni, rachunki za prąd w górę" },
          { id: "indyw", etykieta: "Indywidualny plan dla pracujących (siłownia, bieganie)" },
          { id: "nie", etykieta: "Godziny zostają — kto chce grać, ten zdąży" },
        ],
        domyslna: "nie", osoby: g ? [g] : [], dane: { ids: pracujacy.map((z) => z.id).join(","), g: g?.id ?? "", lider: pelneImie(lider) }, terminDni: 4,
      };
    },
    skutek: (x, d, o) => {
      const ids = String(d.dane.ids).split(",").filter(Boolean); const g = os(x, d.dane.g);
      if (o === "19") return { tekst: `Od przyszłego tygodnia treningi o 19:00. ${d.dane.lider} dziękuje w imieniu chłopaków; ${g ? `${g.potocznie} trochę marudzi o późne zamykanie` : "gospodarz marudzi"}.`, ef: { kasa: -u(x, 150), morale: 3, moraleIds: ids, sympatia: g ? [[g.id, -6]] : [] } };
      if (o === "indyw") return { tekst: `Pracujący dostali rozpiskę na siłownię i bieganie — w tygodniu jeden wspólny trening, reszta „na własną rękę”. Zobaczymy, kto się przyłoży.`, ef: { morale: 2, moraleIds: ids } };
      return { tekst: `Godziny bez zmian. ${d.dane.lider} pokiwał głową, ale w szatni szemrają, że „trener nie rozumie, jak się żyje z pensji”.`, ef: { nastroj: -2 } };
    } },
  // ——— FESTYN / DOŻYNKI W GMINIE ———
  { kod: "festynGminny", ikona: "flaga", waga: (x) => (dol(x) && x.c.miesiac >= 5 && x.c.miesiac <= 9 ? 1.2 : x.c.szczebel === "trzecia" && x.c.miesiac >= 5 && x.c.miesiac <= 9 ? 0.5 : 0),
    zbuduj: (x, los) => {
      const co = x.c.miesiac >= 8 ? "dożynki gminne" : x.c.miesiac === 6 ? "gminny Dzień Dziecka" : "festyn w gminie";
      const d = x.osoby.find((o) => o.rola === "dzialacz") ?? rola(x, "prezes");
      const koszt = u(x, 900), zysk = u(x, 900 + los.int(200, 1600));
      return {
        tytul: `${duza(co)}: ${x.c.samorzad} prosi klub o pomoc`,
        tekst: `${duza(x.c.samorzad)} zaprasza klub na ${co}: stoisko, mecz pokazowy, coś dla dzieci. ${d ? `${duza(d.potocznie)} już ${cz(d, "zapalił", "zapaliła")} się do pomysłu.` : ""} Koszt organizacji ok. ${zl(koszt)}, a z grilla i loterii może wpaść ok. ${zl(zysk)}.${ost(x, "festynGminny")?.opcja === "nie" ? " W gminie pamiętają, że rok temu klubu zabrakło." : ""}`,
        opcje: [
          { id: "pelny", etykieta: "Stoisko z grillem + mecz kawalerowie kontra żonaci" },
          { id: "mecz", etykieta: "Tylko mecz pokazowy z udziałem drużyny" },
          { id: "nie", etykieta: "Odmówić — skupiamy się na lidze" },
        ],
        domyslna: "nie", osoby: d ? [d] : [], dane: { co, koszt, zysk, d: d?.id ?? "" }, terminDni: 5,
      };
    },
    skutek: (x, d, o, los) => {
      const dz = os(x, d.dane.d);
      if (o === "pelny") { const bilans = Number(d.dane.zysk) - Number(d.dane.koszt); return { tekst: `${duza(String(d.dane.co))} z klubem w roli głównej: ${los.z(["kawalerowie wygrali po karnych", "żonaci wygrali 4:3 po golu sołtysa", "remis i dogrywka przy grillu"])}, kolejka do kiełbasy na pół placu. Bilans ${bilans >= 0 ? "+" : ""}${zl(bilans)}.`, ef: { kasa: bilans, kibice: 3, sympatia: dz ? [[dz.id, 8]] : [], nastroj: 3 } }; }
      if (o === "mecz") return { tekst: `Drużyna zagrała pokazowy mecz na ${d.dane.co} — dzieci zbierały autografy, ${x.c.samorzad} ${x.c.samorzad === "wójt" ? "dziękował" : "dziękował"} ze sceny.`, ef: { kasa: -kwota(Number(d.dane.koszt) / 4), kibice: 2 } };
      return { tekst: `Klub odmówił udziału w ${({ "dożynki gminne": "dożynkach gminnych", "gminny Dzień Dziecka": "gminnym Dniu Dziecka", "festyn w gminie": "festynie w gminie" } as Record<string, string>)[String(d.dane.co)] ?? String(d.dane.co)}. W gminie zapamiętali.`, ef: { nastroj: -1, sympatia: dz ? [[dz.id, -5]] : [] } };
    } },
  // ——— ZBIÓRKA NA WYJAZD ———
  { kod: "zbiorkaWyjazd", ikona: "autobus", waga: (x) => (dol(x) || x.c.szczebel === "trzecia" ? (x.c.kasa < u(x, 4000) ? 1.6 : 0.4) : 0),
    zbuduj: (x, los) => {
      const d = x.osoby.find((o) => o.rola === "dzialacz" || o.rola === "wolontariusz"); const p = rola(x, "prezes");
      const koszt = u(x, los.int(9, 18) * 100);
      return {
        tytul: "Nie ma za co wynająć autokaru",
        tekst: `Na najbliższy daleki wyjazd potrzeba ${zl(koszt)} na autokar, a na koncie pusto. ${d ? `${duza(d.potocznie)} ${cz(d, "proponuje", "proponuje")} zbiórkę wśród kibiców i cegiełki.` : ""} ${p ? `${duza(p.potocznie)} ${p.charakter.oszczednosc > 0.6 ? "wolałby nie dokładać z własnej kieszeni" : "mówi, że w ostateczności dołoży"}.` : ""}`.trim(),
        opcje: [
          { id: "zbiorka", etykieta: "Zbiórka wśród kibiców i cegiełki" },
          { id: "prezes", etykieta: "Poprosić prezesa o pożyczkę dla klubu" },
          { id: "budzet", etykieta: `Zapłacić z budżetu klubu (${zl(koszt)})` },
          { id: "auta", etykieta: "Jedziemy autami prywatnymi" },
        ],
        domyslna: "auta", osoby: [d, p].filter(Boolean) as OsobaKlubu[], dane: { koszt, d: d?.id ?? "", p: p?.id ?? "" }, terminDni: 3,
      };
    },
    skutek: (x, d, o, los) => {
      const k = Number(d.dane.koszt); const p = os(x, d.dane.p), dz = os(x, d.dane.d);
      if (o === "zbiorka") { const zebrano = kwota(k * (0.6 + los.f() * 0.6)); return { tekst: `Zbiórka: ${zl(zebrano)} w trzy dni (${zebrano >= k ? "starczyło z naddatkiem" : "brakującą resztę dołożył zarząd"}). Kibice dopisali się na liście „na autokar”.`, ef: { kasa: zebrano - k, kibice: 2, sympatia: dz ? [[dz.id, 8]] : [], nastroj: 2 } }; }
      if (o === "prezes") return { tekst: `${p ? duza(p.potocznie) : "Prezes"} ${cz(p, "pożyczył", "pożyczyła")} klubowi na autokar — „oddacie, jak wpłynie dotacja”. Dług zapisany w zeszycie skarbnika.`, ef: { sympatia: p ? [[p.id, -4]] : [], pamiec: { dlugPrezesa: k } } };
      if (o === "budzet") return { tekst: `Autokar opłacony z budżetu klubu (${zl(k)}).`, ef: { kasa: -k } };
      return { tekst: `Jedziemy autami — ${los.szansa(0.5) ? "cztery samochody" : "pięć samochodów"}, zwrot za paliwo „jak będzie”. Kierowcy marudzą, ale wszyscy dojadą.`, ef: { nastroj: -2 } };
    } },
  // ——— MEDIA (wyższe szczeble) ———
  { kod: "media", ikona: "aparat", waga: (x) => (gora(x) ? 1.1 : x.c.szczebel === "trzecia" ? 0.5 : 0),
    zbuduj: (x, los) => {
      const r = rola(x, "rzecznik");
      const co = los.z(["cykl wideo „za kulisami” — kamera w szatni przed i po meczu", "reportaż o drużynie do magazynu sportowego", "transmisja na żywo z treningu w sieci klubu", "dzień z życia zawodnika — nagranie u jednego z piłkarzy w domu"]);
      return {
        tytul: "Kamera w klubie?",
        tekst: `${r ? duza(r.potocznie) : "Dział mediów"} ${r ? cz(r, "proponuje", "proponuje") : "proponuje"}: ${co}. „Kibice to kochają, sponsorzy też — liczby w sieci poszłyby w górę.” Część zawodników woli, żeby szatnia została szatnią.`,
        opcje: [{ id: "tak", etykieta: "Zgoda — pełny dostęp" }, { id: "czesc", etykieta: "Tylko trening i rozgrzewka, szatnia zamknięta" }, { id: "nie", etykieta: "Nie — szatnia to świętość" }],
        domyslna: "nie", osoby: r ? [r] : [], dane: { r: r?.id ?? "" }, terminDni: 4,
      };
    },
    skutek: (x, d, o) => {
      const r = os(x, d.dane.r);
      if (o === "tak") return { tekst: "Pierwszy odcinek „za kulisami” ma rekordowe wyświetlenia. W szatni kilku starszych zawodników mówi, że czują się „jak w akwarium”.", ef: { kibice: 4, morale: -1, sympatia: r ? [[r.id, 12]] : [] } };
      if (o === "czesc") return { tekst: "Kamera na treningu i rozgrzewce — kibice zadowoleni, szatnia nienaruszona.", ef: { kibice: 2, sympatia: r ? [[r.id, 5]] : [] } };
      return { tekst: "Szatnia zostaje zamknięta dla kamer. Biuro mediów wróci z pomysłem za jakiś czas.", ef: { sympatia: r ? [[r.id, -6]] : [] } };
    } },
  // ——— AKADEMIA ———
  { kod: "akademia", ikona: "czapka", waga: (x) => (x.osoby.some((o) => o.rola === "dyrektorAkademii" || o.rola === "trenerMlodziezy") ? 0.9 : 0),
    zbuduj: (x, los) => {
      const a = rola(x, "dyrektorAkademii") ?? rola(x, "trenerMlodziezy"); if (!a) return null;
      const g = rola(x, "gospodarz"); const ile = u(x, 400);
      return {
        tytul: "Młodzież bez boiska",
        tekst: `${duza(a.potocznie)}: „Rodzice pytają, czemu ich dzieci trenują ${los.z(["na pół boiska bocznego", "na orliku przy szkole", "o 20:00, bo wcześniej boisko zajęte"])}. Potrzebujemy głównej płyty raz w tygodniu albo pieniędzy na trenera dla drugiej grupy (ok. ${zl(ile)} miesięcznie).”${g ? ` ${duza(g.potocznie)} kręci nosem — „dzieciaki zniszczą murawę”.` : ""}`,
        opcje: [{ id: "boisko", etykieta: "Oddać młodzieży główną płytę we wtorki" }, { id: "trener", etykieta: `Dofinansować trenera drugiej grupy (${zl(ile)}/mies.)` }, { id: "nie", etykieta: "Na razie bez zmian" }],
        domyslna: "nie", osoby: [a, g].filter(Boolean) as OsobaKlubu[], dane: { a: a.id, g: g?.id ?? "", ile }, terminDni: 5,
      };
    },
    skutek: (x, d, o) => {
      const a = os(x, d.dane.a), g = os(x, d.dane.g);
      if (o === "boisko") return { tekst: "Wtorki główna płyta należy do młodzieży. Rodzice zachwyceni, gospodarz liczy dziury w murawie.", ef: { kibice: 2, sympatia: [...(a ? [[a.id, 10]] : []), ...(g ? [[g.id, -7]] : [])] as [string, number][] } };
      if (o === "trener") return { tekst: `Druga grupa ma trenera — na pierwszym treningu ${new Los("ak", d.id).int(12, 28)} dzieci.`, ef: { kasa: -Number(d.dane.ile) * 3, kibice: 3, sympatia: a ? [[a.id, 12]] : [], nastroj: 2 } };
      return { tekst: "Młodzież trenuje po staremu. Rodzice mówią, że „klub pamięta o dzieciach tylko w statucie”.", ef: { sympatia: a ? [[a.id, -6]] : [], nastroj: -1 } };
    } },
  // ——— SYN SPONSORA ———
  { kod: "synSponsora", ikona: "umowa", waga: (x) => (x.c.poziom >= 3 ? 0.6 : 0),
    zbuduj: (x, los) => {
      const f = firmaLokalna(x.k.id, "syn", x.s.sezon);
      const kw = u(x, los.int(15, 40) * 100);
      return {
        tytul: `${f.nazwa}: „${kwestiaOsoby(x.s, `ojciecSponsor|${f.nazwa}`, SLOWA_OJCA)}”`, // pkt 47: ten sam ojciec nie pyta w kółko tymi samymi słowami
        tekst: `Właściciel firmy ${f.nazwa} (${f.branza}) dorzuci ${zl(kw)} do budżetu, jeśli jego ${los.int(17, 20)}-letni syn będzie trenował z seniorami. Chłopak „biega dużo, ale z piłką różnie”. Szatnia na pewno zauważy.`,
        opcje: [{ id: "tak", etykieta: "Przyjąć na treningi z seniorami" }, { id: "juniorzy", etykieta: "Zaproponować treningi z juniorami starszymi" }, { id: "nie", etykieta: "Grzecznie odmówić" }],
        domyslna: "nie", osoby: [], dane: { f: f.nazwa, kw }, terminDni: 4,
      };
    },
    skutek: (x, d, o) => {
      const kw = Number(d.dane.kw);
      if (o === "tak") return { tekst: `Syn sponsora trenuje z seniorami. Pieniądze (${zl(kw)}) wpłynęły, a w szatni żartują o „transferze z działu handlowego”.`, ef: { kasa: kw, morale: -2 } };
      if (o === "juniorzy") return { tekst: `Kompromis: chłopak trenuje z juniorami, ${d.dane.f} dokłada połowę kwoty (${zl(kwota(kw / 2))}).`, ef: { kasa: kwota(kw / 2) } };
      return { tekst: `Odmowa. ${d.dane.f} „rozumie”, ale baner przy boisku może w przyszłym sezonie zniknąć.`, ef: { nastroj: -1 } };
    } },

  // ——— WYDARZENIA Z KALENDARZA ———
  { kod: "walne", ikona: "schowek", zdarzenie: "walne", waga: () => 0,
    zbuduj: (x, los) => {
      const p = rola(x, "prezes"); const h = (x.s.historia ?? []).filter((y) => y.sezon < x.s.sezon).at(-1);
      const echo = ost(x, "walne") ?? ost(x, "wybory");
      let ocena = "";
      if (echo && echo.opcja === "awans") ocena = h?.wynik === "awans" || h?.wynik === "mistrz" ? " Rok temu obiecał Pan awans — i słowo dotrzymane. Sala bije brawo, zanim zdąży Pan wstać." : " Rok temu obiecał Pan awans. Ktoś z sali głośno o tym przypomina.";
      else if (echo && echo.opcja === "realny") ocena = " Rok temu mówił Pan o „spokojnym, realnym celu” — sala to pamięta.";
      return {
        tytul: `${x.w?.tytul ?? "Walne zebranie"} (${x.w ? dataSlownie(x.w.data) : ""})`.replace(" ()", ""),
        tekst: `${los.z(["W świetlicy", "W sali gminnego ośrodka kultury", "W klubowej sali", "W remizie OSP"]).replace(/^W świetlicy/, x.c.szczebel === "gminny" ? "W świetlicy wiejskiej" : gora(x) ? "W sali konferencyjnej" : "W świetlicy")} zebrało się ${odmL(los.int(gora(x) ? 40 : 14, gora(x) ? 120 : 45), "członek", "członków", "członków")}. ${p ? `${duza(p.potocznie)} ${cz(p, "przedstawił", "przedstawiła")} sprawozdanie` : "Zarząd przedstawił sprawozdanie"}${h ? ` (ubiegły sezon: ${h.miejsce}. miejsce, ${h.wynik})` : ""}. Teraz głos ma trener — członkowie chcą usłyszeć cel na kolejny rok.${ocena}`,
        opcje: [{ id: "awans", etykieta: "Zapowiedzieć walkę o awans" }, { id: "realny", etykieta: "Realnie: górna połowa tabeli i rozwój młodzieży" }, { id: "budowa", etykieta: "Mówić o budowie drużyny na lata" }, { id: "nieobecny", etykieta: "Nie iść — sprawozdanie przedstawi zarząd" }],
        domyslna: "nieobecny", osoby: p ? [p] : [], dane: { p: p?.id ?? "", poziom: x.k.poziom }, terminDni: 3,
      };
    },
    skutek: (x, d, o) => {
      const p = os(x, d.dane.p);
      if (o === "awans") return { tekst: "Zapowiedź awansu przyjęta oklaskami — i zapisana w protokole. Za rok ktoś na pewno ją odczyta.", ef: { zarzad: 4, kibice: 3, sympatia: p ? [[p.id, 6]] : [], nastroj: 3 } };
      if (o === "realny") return { tekst: "Spokojne, rzeczowe wystąpienie. Starsi członkowie kiwają głowami: „tak trzeba”.", ef: { zarzad: 2, sympatia: p ? [[p.id, 4]] : [] } };
      if (o === "budowa") return { tekst: "Mowa o budowie drużyny na lata. Część sali przekonana, część mruczy, że „na lata to my już czekamy od dawna”.", ef: { zarzad: 1, kibice: -1 } };
      return { tekst: "Trenera nie było na walnym — sprawozdanie sportowe przeczytał prezes. Kilka osób zapytało, „czy trener w ogóle wie, że jest walne”.", ef: { sympatia: p ? [[p.id, -6]] : [], nastroj: -1 } };
    } },
  { kod: "wybory", ikona: "osoby", zdarzenie: "wybory", waga: () => 0,
    zbuduj: (x, los) => {
      const p = rola(x, "prezes"); const w = rola(x, "wiceprezes"); if (!p || !w) return null;
      const nowyId = `${x.k.id}:zycie:wiceprezes:k${(x.st.kadencja ?? 1) + 1}`;
      const kand = new Los("zycie", nowyId);
      const ml = kand.z(["młody przedsiębiorca", "trener dzieci z sąsiedniej wsi", "były zawodnik klubu", "radny z ambicjami", "właścicielka biura rachunkowego", "nauczyciel WF-u"]);
      return {
        tytul: `${x.w?.tytul ?? "Wybory zarządu"} — kogo poprzeć?`,
        tekst: `Walne sprawozdawczo-wyborcze. ${duza(p.potocznie)} kandyduje ponownie. O fotel wiceprezesa walczą ${w.potocznie} (${w.charakter.cechy[0]}) i nowa twarz — ${ml}. Głos trenera ma w sali swoją wagę.${ost(x, "wybory") ? " Poprzednie wybory też nie obyły się bez emocji." : ""}`,
        opcje: [{ id: "stary", etykieta: `Poprzeć dotychczasowego wiceprezesa (${ktoB(w)})` }, { id: "nowy", etykieta: `Poprzeć nową osobę (${ml})` }, { id: "nic", etykieta: "Nie mieszać się w wybory" }],
        domyslna: "nic", osoby: [p, w], dane: { p: p.id, w: w.id, nowyId, ml }, terminDni: 3,
      };
    },
    skutek: (x, d, o, los) => {
      const p = os(x, d.dane.p), w = os(x, d.dane.w);
      const glosy = 50 + (x.c.seria * 3) + (o === "stary" ? 14 : o === "nowy" ? -14 : 0) + Math.round((los.f() - 0.5) * 30);
      const staryWygral = glosy >= 50;
      const procP = Math.max(55, Math.min(96, 72 + x.c.seria * 3 + Math.round(los.f() * 16)));
      const ef: Efekty = { nastroj: 2 };
      const zm: Record<string, string> = {};
      if (!staryWygral) { zm["wiceprezes:0"] = String(d.dane.nowyId); ef.zarzadZmiana = zm; }
      ef.sympatia = [];
      if (o === "stary" && w) ef.sympatia.push([w.id, staryWygral ? 14 : 6]);
      if (o === "nowy" && w) ef.sympatia.push([w.id, -12]);
      if (o === "stary" && !staryWygral) ef.zarzad = -2;
      if (o === "nowy" && !staryWygral) ef.zarzad = 2;
      const tekst = `${p ? duza(p.potocznie) : "Prezes"} ${cz(p, "wybrany", "wybrana")} ponownie (${procP}% głosów). Wiceprezes: ${staryWygral ? `${w ? w.potocznie : "dotychczasowy"} zostaje na kolejną kadencję` : `nowa osoba — ${d.dane.ml}`}.${o === "nic" ? " Trener w wyborach się nie wychylał." : staryWygral === (o === "stary") ? " Pański kandydat wygrał." : " Pański kandydat przegrał — to też zostanie zapamiętane."}`;
      return { tekst, ef };
    } },
  { kod: "jubileusz", ikona: "medal", zdarzenie: "jubileusz", waga: () => 0,
    zbuduj: (x, los) => {
      const kr = rola(x, "kronikarz") ?? x.osoby.find((o) => o.rola === "dzialacz"); const p = rola(x, "prezes");
      const gala = u(x, los.int(25, 50) * 100);
      return {
        tytul: x.w?.tytul ?? "Jubileusz klubu",
        tekst: `${x.w?.opis ?? ""} ${p ? `${duza(p.potocznie)} pyta, jak klub ma uczcić rocznicę.` : ""} ${kr ? `${duza(kr.potocznie)} ${cz(kr, "przygotował", "przygotowała")} już wystawę starych zdjęć.` : ""} Mecz z legendami i gala to ok. ${zl(gala)}.`.replace(/\s+/g, " ").trim(),
        opcje: [{ id: "gala", etykieta: `Mecz z legendami i gala (${zl(gala)})` }, { id: "koszulki", etykieta: `Okolicznościowe koszulki na jeden mecz (${zl(kwota(gala / 3))})` }, { id: "skromnie", etykieta: `Skromnie: wystawa zdjęć i tort w klubie (${zl(kwota(gala / 8))})` }, { id: "zarzad", etykieta: "Zostawić organizację zarządowi" }],
        domyslna: "zarzad", osoby: [p, kr].filter(Boolean) as OsobaKlubu[], dane: { gala, kr: kr?.id ?? "" }, terminDni: 6,
      };
    },
    skutek: (x, d, o, los) => {
      const g = Number(d.dane.gala); const kr = os(x, d.dane.kr);
      if (o === "gala") return { tekst: `Jubileusz z rozmachem: mecz legend (${los.z(["oldboje wygrali 3:2", "remis 2:2 i łzy wzruszenia", "seniorzy dali legendom wygrać 4:3"])}), gala, okolicznościowy tort w barwach klubu. O obchodach mówi cała okolica.`, ef: { kasa: -g, kibice: 5, nastroj: 6, sympatia: kr ? [[kr.id, 10]] : [] } };
      if (o === "koszulki") return { tekst: "Okolicznościowe koszulki z rokiem założenia na jubileuszowy mecz — kibice wykupili repliki w jeden dzień.", ef: { kasa: -kwota(g / 3) + kwota(g / 5), kibice: 4, nastroj: 3 } };
      if (o === "skromnie") return { tekst: "Skromnie, ale od serca: wystawa zdjęć w klubie, tort, wspomnienia najstarszych członków.", ef: { kasa: -kwota(g / 8), kibice: 2, nastroj: 3, sympatia: kr ? [[kr.id, 8]] : [] } };
      return { tekst: "Jubileusz przygotował zarząd — oficjalnie, z dyplomami i przemówieniami.", ef: { nastroj: 1 } };
    } },
  { kod: "remont", ikona: "zebatka", zdarzenie: "remont", waga: () => 0,
    zbuduj: (x, los) => {
      const g = rola(x, "gospodarz");
      const [co, baza] = los.z<[string, number]>(gora(x) ? [["modernizacja szatni i odnowy biologicznej", 30000], ["wymiana murawy na hybrydową", 90000], ["remont trybuny i krzesełek", 40000], ["nowe oświetlenie LED", 60000]]
        : [["remont szatni (płytki, prysznice, ławki)", 14000], ["odwodnienie boiska przy narożniku", 9000], ["nowe ogrodzenie płyty", 12000], ["dach na wiacie dla kibiców", 7000], ["malowanie trybuny i barierek", 4000]]);
      const pelny = u(x, baza);
      return {
        tytul: `${x.w?.tytul ?? "Remont"}: ${co}`,
        tekst: `${g ? `${duza(g.potocznie)} ${cz(g, "przygotował", "przygotowała")} listę` : "Zarząd przygotował listę"}: ${co}. Pełny zakres to ok. ${zl(pelny)}. Można też tylko najpilniejsze albo zrobić to czynem społecznym — materiały klub, robota członkowie i zawodnicy.${ost(x, "remont")?.opcja === "przesun" ? " Remont już raz przesunięto — w klubie słychać, że „znowu będzie jak zawsze”." : ""}`,
        opcje: [{ id: "pelny", etykieta: `Pełny zakres (${zl(pelny)})` }, { id: "pilne", etykieta: `Tylko najpilniejsze (${zl(kwota(pelny / 3))})` }, { id: "czyn", etykieta: `Czyn społeczny (materiały ${zl(kwota(pelny / 5))})` }, { id: "przesun", etykieta: "Przesunąć na przyszły rok" }],
        domyslna: "przesun", osoby: g ? [g] : [], dane: { co, pelny, g: g?.id ?? "" }, terminDni: 6,
      };
    },
    skutek: (x, d, o) => {
      const p = Number(d.dane.pelny); const g = os(x, d.dane.g);
      const spol = x.osoby.filter((o2) => o2.grupa === "dzialacze" || o2.grupa === "wolontariusze").slice(0, 3);
      if (o === "pelny") return { tekst: `Remont ruszył: ${d.dane.co}. Firma weszła od razu, termin — przed rundą.`, ef: { kasa: -p, nastroj: 4, sympatia: g ? [[g.id, 10]] : [] } };
      if (o === "pilne") return { tekst: `Zrobione tylko najpilniejsze: ${d.dane.co} — w okrojonym zakresie.`, ef: { kasa: -kwota(p / 3), sympatia: g ? [[g.id, 3]] : [] } };
      if (o === "czyn") return { tekst: `Czyn społeczny: w sobotę na obiekcie ${spol.map((o2) => o2.potocznie).join(", ") || "członkowie"} i pół drużyny. Grill na koniec, robota zrobiona.`, ef: { kasa: -kwota(p / 5), nastroj: 5, sympatia: [...spol.map((o2) => [o2.id, 6] as [string, number]), ...(g ? [[g.id, 6]] : [])] as [string, number][] } };
      return { tekst: `Remont przesunięty na przyszły rok. ${g ? `${duza(g.potocznie)} ${cz(g, "dokręcił", "dokręciła")} kran kombinerkami i bez słowa ${cz(g, "wyszedł", "wyszła")}.` : ""}`.trim(), ef: { nastroj: -2, sympatia: g ? [[g.id, -6]] : [] } };
    } },
  { kod: "kontrola", ikona: "tarcza", zdarzenie: "kontrolaLicencyjna", waga: () => 0,
    zbuduj: (x, los) => {
      const o = rola(x, "sekretarz") ?? rola(x, "kierownik"); const kosz = u(x, los.int(8, 20) * 100);
      return {
        tytul: x.w?.tytul ?? "Kontrola obiektu",
        tekst: `${x.w?.opis ?? ""} ${o ? `${duza(o.potocznie)} pyta, czy przed wizytą odświeżyć obiekt: oznakowanie dróg ewakuacyjnych, malowanie, porządek w szatniach (ok. ${zl(kosz)}).` : ""} Uwagi z protokołu wracają przy kolejnej procedurze.`.replace(/\s+/g, " ").trim(),
        opcje: [{ id: "przygotuj", etykieta: `Przygotować obiekt (${zl(kosz)})` }, { id: "jak", etykieta: "Pokazać obiekt takim, jaki jest" }],
        domyslna: "jak", osoby: o ? [o] : [], dane: { kosz, o: o?.id ?? "" }, terminDni: 4,
      };
    },
    skutek: (x, d, o, los) => {
      if (o === "przygotuj") return { tekst: `Wizytacja bez uwag do porządku i oznakowania — w protokole „obiekt utrzymany wzorowo”.`, ef: { kasa: -Number(d.dane.kosz), zarzad: 2 } };
      return { tekst: `W protokole ${odmL(los.int(1, 4), "uwaga", "uwagi", "uwag")} (${los.z(["oznakowanie dróg ewakuacyjnych", "stan sanitariatów", "piłkochwyty", "apteczka i nosze", "ogrodzenie płyty"])}) — do usunięcia przed kolejną procedurą.`, ef: { nastroj: -1 } };
    } },
  { kod: "dotacja", ikona: "dokument", zdarzenie: "dotacjaKonkurs", waga: () => 0,
    zbuduj: (x) => {
      const sk = rola(x, "skarbnik"); const kw = u(x, 3000);
      const echo = ost(x, "festynGminny");
      return {
        tytul: `Konkurs ofert: ${x.c.gmina}`,
        tekst: `${sk ? `${duza(sk.potocznie)} ${cz(sk, "przygotowuje", "przygotowuje")}` : "Zarząd przygotowuje"} wniosek do otwartego konkursu ofert na wspieranie sportu. Standardowy wniosek (szkolenie dzieci i młodzieży, udział w rozgrywkach) jest już w budżecie. Można dopisać dodatkowe zadanie (sprzęt dla młodzieży, ok. ${zl(kw)}) albo „porozmawiać” z radnymi.${echo ? (echo.opcja === "nie" ? " Ktoś w urzędzie przypomina, że klubu nie było na gminnym festynie." : " W urzędzie dobrze pamiętają pomoc klubu przy festynie.") : ""}`,
        opcje: [{ id: "std", etykieta: "Standardowy wniosek (jak co roku)" }, { id: "sprzet", etykieta: "Dopisać zadanie: sprzęt dla młodzieży" }, { id: "radni", etykieta: "Rozmowy z radnymi i dodatkowe zadanie" }],
        domyslna: "std", osoby: sk ? [sk] : [], dane: { kw }, terminDni: 6,
      };
    },
    skutek: (x, d, o) => {
      if (o === "std") return { tekst: "Wniosek złożony w terminie — jak co roku.", ef: {} };
      return { tekst: o === "sprzet" ? "Wniosek z dodatkowym zadaniem (sprzęt dla młodzieży) złożony. Wynik konkursu — w marcu." : "Wniosek z dodatkowym zadaniem złożony, prezes odbył „kilka rozmów” z radnymi. Wynik konkursu — w marcu.", ef: { pamiec: { dotacjaPlus: Number(d.dane.kw), dotacjaRadni: o === "radni" ? 1 : 0 } } };
    } },
  // ——— KRYZYS FINANSOWY (dynamiczny) ———
  { kod: "kryzys", ikona: "ostrzezenie", waga: () => 0,
    zbuduj: (x, los) => {
      const sk = rola(x, "skarbnik"); const p = rola(x, "prezes");
      const co = los.z(gora(x) ? ["faktury za ochronę i catering", "rata za autokar i leasing sprzętu", "zaległości wobec miejskiej spółki za stadion"] : ["rachunki za prąd i wodę", "faktura za autokar z poprzedniej rundy", "opłaty za sędziów z kilku kolejek", "wynajem hali z zimy"]);
      const kw = kwota(Math.max(u(x, 2500), Math.abs(x.c.kasa) * 0.4));
      return {
        tytul: "Kryzys: zaległe rachunki",
        tekst: `${sk ? duza(sk.potocznie) : "Skarbnik"} ${cz(sk, "położył", "położyła")} na stole listę: ${co} — razem ok. ${zl(kw)}. Konto na minusie. ${p ? `${duza(p.potocznie)} ${p.charakter.oszczednosc > 0.6 ? "nie chce słyszeć o własnych pieniądzach" : "deklaruje pożyczkę „na chwilę”"}.` : ""} Trzeba coś postanowić.`,
        opcje: [{ id: "pozyczka", etykieta: `Pożyczka od prezesa (${zl(kw)}, zwrot w rundzie)` }, { id: "gmina", etykieta: "Apel do gminy o wsparcie" }, { id: "ciecia", etykieta: "Cięcia: bez autokaru, tańsze stroje, mniej sprzętu" }, { id: "czekac", etykieta: "Przeczekać — może coś wpłynie" }],
        domyslna: "czekac", osoby: [sk, p].filter(Boolean) as OsobaKlubu[], dane: { kw, p: p?.id ?? "" }, terminDni: 5,
      };
    },
    skutek: (x, d, o, los) => {
      const kw = Number(d.dane.kw); const p = os(x, d.dane.p);
      if (o === "pozyczka") return { tekst: `${p ? duza(p.potocznie) : "Prezes"} ${cz(p, "pożyczył", "pożyczyła")} klubowi ${zl(kw)}. Rachunki zapłacone, dług zapisany.`, ef: { kasa: kw, sympatia: p ? [[p.id, -3]] : [], pamiec: { dlugPrezesa: kw } } };
      if (o === "gmina") return los.f() < 0.5 ? { tekst: `${duza(x.c.samorzad)} znalazł środki w rezerwie budżetu: ${zl(kwota(kw * 0.6))} dla klubu „ostatni raz w tym roku”.`, ef: { kasa: kwota(kw * 0.6), zarzad: 1 } } : { tekst: `Gmina odmówiła — „budżet zamknięty”. Rachunki dalej czekają.`, ef: { nastroj: -2 } };
      if (o === "ciecia") return { tekst: "Cięcia: wyjazdy autami, stroje z poprzedniego sezonu, piłki „do zdarcia”. Kasa odetchnęła, szatnia mniej.", ef: { kasa: kwota(kw * 0.45), morale: -2, nastroj: -2 } };
      return { tekst: "Zarząd postanowił przeczekać. Telefon skarbnika dzwoni coraz częściej.", ef: { nastroj: -4 } };
    } },
];

/** Polska liczba mnoga (z liczbą). */
export function odmL(n: number, a: string, b: string, c: string): string { const m10 = n % 10, m100 = n % 100; return `${n} ${n === 1 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c}`; }

export const SZABLON_ZDARZENIA: Partial<Record<KodWydarzenia, string>> = Object.fromEntries(SZABLONY_DECYZJI.filter((t) => t.zdarzenie).map((t) => [t.zdarzenie!, t.kod]));
/** Szablony dokładane przez inne pliki studia (zdarzenia klubowe: kod „zd:<zdarzenie>” → szablon „zd”). */
export const DODATKOWE_DECYZJE: SzablonDecyzji[] = [];
export const szablonDecyzji = (kod: string) => SZABLONY_DECYZJI.find((t) => t.kod === kod) ?? DODATKOWE_DECYZJE.find((t) => kod === t.kod || kod.startsWith(`${t.kod}:`));
export const kluczRelacji = kluczPary;
