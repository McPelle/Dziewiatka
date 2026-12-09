// Teksty epoki: wpisy kroniki świata (typ „epoka”, wyświetlane w kronice klubu) i wiadomości dla gracza.
// Kompozycja z klocków (założyciele × obiekt × barwy × ambicje; sponsor × branża; stadion × źródło finansowania…),
// deterministycznie z ziarna świata i danych wpisu — ten sam wpis zawsze daje ten sam tekst.
import { bierKlubu, bierOsoby, dopKlubu, dopOsoby, narzKlubu, zKlubem } from "../odmiana";
import { czKlubu } from "../audyt2026/rodzaj";
import { odm } from "../losuj";
import type { StanGry } from "../types";
import { faktyKlubu, mediaKlubu } from "../generatorSwiata/fakty";
import { haszTekstu, Los } from "../generatorSwiata/los";
import { stanSwiata, type WpisKroniki } from "../generatorSwiata/stan";
import type { TekstWpisu } from "../generatorSwiata/teksty";

const sez = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;

/** Polska nazwa barwy z koloru (do opisów: „zielono-białe”). */
export function nazwaBarwy(hex: string): string {
  const h = hex.replace("#", "").toLowerCase();
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx > 215 && mn > 200) return "biał";
  if (mx < 50) return "czarn";
  if (mx - mn < 30) return "szar";
  if (r > 200 && g > 150 && b < 80) return r > 230 && g < 140 ? "pomarańczow" : "żółt";
  if (r > 200 && g > 90 && b < 60) return "pomarańczow";
  if (r > 150 && g < 80 && b < 90) return r < 160 ? "bordow" : "czerwon";
  if (r > 140 && b > 70 && g < 60) return "malinow";
  if (g > r && g > b) return "zielon";
  if (b > r && b > g) return b < 110 && r < 40 ? "granatow" : g > 140 ? "błękitn" : "niebiesk";
  if (r > b && g < 80 && b > 120) return "fioletow";
  if (r > g && g > b) return "brązow";
  return "niebiesk";
}
const LACZNIK: Record<string, string> = { biał: "biało", czarn: "czarno", szar: "szaro", żółt: "żółto", pomarańczow: "pomarańczowo", bordow: "bordowo", czerwon: "czerwono", malinow: "malinowo", zielon: "zielono", granatow: "granatowo", błękitn: "błękitno", niebiesk: "niebiesko", fioletow: "fioletowo", brązow: "brązowo" };
/** „zielono-białe” (barwy klubu, rodzaj nijaki l.mn.). */
export const opisBarw = (a: string, b: string) => { const x = nazwaBarwy(a), y = nazwaBarwy(b); return x === y ? `${y === "niebiesk" ? "niebieskie" : y + "e"}` : `${LACZNIK[x]}-${y === "niebiesk" ? "niebieskie" : y + "e"}`; };

const ZALOZYCIELE = ["rodzice młodych piłkarzy", "nauczyciel wychowania fizycznego z miejscowej szkoły", "sołtys z grupą radnych", "byli zawodnicy okolicznych klubów", "miejscowi przedsiębiorcy", "druhowie z OSP", "grupa przyjaciół z osiedla", "absolwenci kursu trenerskiego UEFA C"];
const OBIEKTY = ["na gminnym boisku", "na Orliku przy szkole", "na boisku przy remizie", "na wynajętym stadionie miejskim", "na boisku przy ośrodku kultury", "na odnowionym boisku po dawnym LZS-ie"];
const CELE = ["Na razie cel to zebrać jedenastkę na każdy mecz", "Chcemy, żeby dzieciaki miały gdzie grać po lekcjach", "Za trzy lata chcemy być klasę wyżej", "Najważniejsze, żeby młodzi nie wyjeżdżali grać do sąsiadów", "Liczymy na kibiców z całej gminy", "Zaczynamy od zera, ale z głową"];

/** Dodaje wpis epoki do kroniki świata (z unikalnym nagłówkiem). Zwraca wpis albo null (klub nie istnieje). */
export function dodajWpisEpoki(s: StanGry, klubId: string, d: Record<string, string | number>, waga: 1 | 2 | 3 = 2): WpisKroniki | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const st = stanSwiata(s);
  if (d.m == null) { const m = mediaKlubu(s, faktyKlubu(s, k)); d.m = new Los(st.ziarno, "epokaMedium", klubId, s.sezon, String(d.e)).z([m.gazeta, m.portal, m.radio]); }
  d.kn ??= k.nazwa;
  const w: WpisKroniki = { k: klubId, s: s.sezon, kol: 0, t: "epoka", d, n: 0, w: waga };
  const uzyte = new Set(st.meta.uzyte);
  for (; w.n < 12; w.n++) { const h = haszTekstu(tekstEpoki(s, w).naglowek); if (!uzyte.has(h)) { st.meta.uzyte.push(h); break; } }
  if (st.meta.uzyte.length > 3000) st.meta.uzyte = st.meta.uzyte.slice(-3000);
  st.wpisy.push(w);
  return w;
}

/** Tekst wpisu epoki (nagłówek, lead) — wołany przez generatorSwiata/teksty.ts dla wpisów typu „epoka”. */
export function tekstEpoki(s: StanGry, w: WpisKroniki): TekstWpisu {
  const st = stanSwiata(s);
  const los = new Los(st.ziarno, "epokaTekst", w.k, w.s, JSON.stringify(w.d), w.n);
  const d = w.d as Record<string, string | number | undefined>;
  const K = String(d.kn ?? s.kluby[w.k]?.nazwa ?? "Klub"), Kd = dopKlubu(K), Kn = narzKlubu(K);
  const A = String(d.a ?? ""), B = String(d.b ?? ""), C = String(d.c ?? "");
  const medium = String(d.m ?? "Kronika regionu");
  let ikona = "📜", nag = "", lead = "";
  switch (d.e) {
    case "nowyKlub": {
      ikona = "🆕";
      nag = los.z([`Nowy klub na piłkarskiej mapie: ${K}`, `${A} ma swoją drużynę. ${K} zgłoszony do rozgrywek`, `Powstał ${K}. Start od ${B}`, `Narodziny klubu: ${K}`, `${K} — pierwszy sezon w historii`, `Zarejestrowany w KRS, zgłoszony do ZPN: ${K}`]);
      lead = `Założyciele — ${los.z(ZALOZYCIELE)} — zarejestrowali stowarzyszenie i zgłosili drużynę do rozgrywek (${B}). Mecze ${los.z(OBIEKTY)}, barwy ${C || "jeszcze bez stroju meczowego"}. „${los.z(CELE)}” — mówi jeden z inicjatorów.`;
      break;
    }
    case "reaktywacja":
      ikona = "🔁";
      nag = los.z([`${K} wraca do gry!`, `Reaktywacja ${Kd}`, `Po przerwie ${K} znów w rozgrywkach`, `Długi spłacone, ${K} znowu gra`]);
      lead = `Klub, który ${A ? `w ${A}` : "przed laty"} wycofał się z rozgrywek, wraca od najniższej klasy (${B}). ${los.z(["Ci sami ludzie, te same barwy, nowa energia.", "Na pierwszy trening przyszło kilkudziesięciu chętnych.", "Pomogła gmina i dawni zawodnicy."])}`;
      break;
    case "upadek":
      ikona = "📉";
      nag = los.z([`${K} wycofany z rozgrywek`, `Koniec drogi ${Kd}?`, `Kłopoty finansowe: ${K} bez drużyny seniorów`, `Smutny komunikat ${Kd}`]);
      lead = `${K} nie przystąpi do rozgrywek ${B ? `(${B})` : ""}. Zaległości wobec zawodników i ZPN przerosły zarząd; najlepsi piłkarze dostali wolne karty. Działacze zapowiadają, że klub spróbuje się odrodzić od najniższej klasy.`;
      break;
    case "fuzja":
      ikona = "🤝";
      nag = los.z([`Fuzja: ${K} łączy siły ${zKlubem(A)}`, `${K} i ${A} — jeden klub`, `Połączenie klubów zatwierdzone`]);
      lead = `Walne zebrania obu stowarzyszeń przegłosowały połączenie. Zawodnicy ${Kd} przechodzą do ${dopKlubu(A)}, który zachowuje miejsce w wyższej klasie.`;
      break;
    case "zmianaNazwy": case "sponsorKlubu": case "koniecSponsoraKlubu": {
      ikona = "🏷";
      if (d.e === "sponsorKlubu") {
        nag = los.z([`${A} zmienia nazwę: teraz ${K}`, `Sponsor tytularny w nazwie: ${K}`, `${C} sponsorem tytularnym. Klub gra jako ${K}`]);
        lead = `Firma ${C} (${los.z(["branża budowlana", "transport", "przetwórstwo rolne", "instalacje", "handel hurtowy", "usługi komunalne"])}) została sponsorem tytularnym — umowa na ${odm(Number(d.l ?? 2), "sezon", "sezony", "sezonów")}. Herb i barwy bez zmian, zmienia się nazwa w rozgrywkach: ${K}.`;
      } else if (d.e === "koniecSponsoraKlubu") {
        nag = los.z([`Powrót do starej nazwy: ${K}`, `${K} — bez sponsora w nazwie`, `Koniec umowy, ${K} wraca do korzeni`]);
        lead = `Wygasła umowa sponsora tytularnego. Klub, który grał jako ${A}, wraca do nazwy ${K}.`;
      } else {
        nag = los.z([`${A} to już ${K}`, `Nowy status, nowa nazwa: ${K}`, `Uczniowski klub dorósł — teraz ${K}`]);
        lead = `Po awansie do seniorskiej piłki uczniowski klub sportowy zmienił statut i nazwę: ${A} → ${K}. Barwy i herb zostają.`;
      }
      break;
    }
    case "stadionNowy":
      ikona = "🏟";
      nag = los.z([`Nowy stadion ${Kd}: ${A}`, `${K} ma nowy dom — ${A}`, `Otwarcie obiektu: ${A}`, `Przeprowadzka ${Kd} na nowy stadion`]);
      lead = `Inwestycja ${los.z(["gminy z dofinansowaniem z programu rządowego", "miasta i urzędu marszałkowskiego", "samorządu, klubu i sponsorów"])}: ${odm(Number(d.b ?? 0), "miejsce", "miejsca", "miejsc")} (wcześniej ${C}). ${los.z(["Szatnie z prawdziwego zdarzenia, oświetlenie i trybuna kryta.", "Pierwszy mecz przy komplecie publiczności.", "Działacze nie kryją wzruszenia — na starym boisku przebierano się w kontenerach."])}`;
      break;
    case "stadionRozbudowa":
      ikona = "🏗";
      nag = los.z([`${K} rozbudowuje trybuny`, `Więcej miejsc na stadionie ${Kd}`, `${A}: nowa trybuna oddana do użytku`]);
      lead = `Pojemność obiektu wzrosła z ${C} do ${B} miejsc${d.l === "licencja" ? " — wymóg licencyjny przed grą na wyższym szczeblu" : ""}.`;
      break;
    case "oswietlenie":
      ikona = "💡"; nag = los.z([`Maszty oświetleniowe na stadionie ${Kd}`, `${K} zagra pod światłami`, `Światło na ${A}`]);
      lead = `Klub zamontował oświetlenie spełniające wymogi licencyjne — wieczorne mecze i transmisje stają się możliwe.`; break;
    case "murawa":
      ikona = "🌱"; nag = A === "podgrzewana" ? los.z([`Podgrzewana murawa: ${K}`, `${K} z podgrzewaną murawą`]) : los.z([`Sztuczna nawierzchnia dla ${Kd}`, `${K} z nowym boiskiem ze sztuczną trawą`]);
      lead = A === "podgrzewana" ? `Instalacja podgrzewania murawy — wymóg licencyjny na najwyższych szczeblach.` : `Boisko ze sztuczną nawierzchnią z programu dofinansowania — koniec odwoływanych meczów jesienią i wiosną.`; break;
    case "trenerAwans":
      ikona = "🧢";
      { // audyt r8: „Błękitni sięga po Kowalczyk”, „poprowadził Kania Gostyń”, „Zastępuje Michał Nowicki” → liczba klubu i biernik
        const os = (x: string) => { const c = x.trim().split(/\s+/); return { imie: c.slice(0, -1).join(" "), nazwisko: c[c.length - 1] ?? "" }; };
        nag = los.z([`${A} nowym trenerem ${Kd}`, `Awans trenera: ${A} przechodzi do ${dopKlubu(K)}`, `${K} ${czKlubu(K, "sięga", "sięgają")} po ${bierOsoby(os(A))}`]);
        lead = `Szkoleniowiec, który poprowadził ${B ? bierKlubu(B) : "poprzedni klub"} do sukcesu, dostał angaż piętro wyżej. Zastępuje ${C ? bierOsoby(os(C)) : "poprzednika"}.`;
      }
      break;
    case "legenda":
      ikona = "⭐";
      nag = los.z([`Legenda ${Kd} kończy karierę: ${A}`, `${A} zawiesza buty na kołku`, `Pożegnanie ${dopOsoby({ imie: A.split(" ").slice(0, -1).join(" "), nazwisko: A.split(" ").slice(-1)[0] })}`, `Koniec pięknej kariery — ${A}`]);
      lead = `${los.z(["W dorobku:", "Bilans kariery:"])} ${B}. ${los.z(["Kibice przygotowali oprawę na ostatni mecz.", "Mecz pożegnalny z udziałem dawnych kolegów z boiska.", "Na trybunach pojawił się transparent z podziękowaniem."])}`;
      break;
    case "rekord":
      ikona = "🏅"; nag = los.z([`Rekord pobity: ${A}`, `Nowy rekord — ${A}`]); lead = `${B}: ${C}.`; break;
    case "zlotePokolenie":
      ikona = "🌟";
      nag = los.z([`Złote pokolenie ${Kd}?`, `${K} stawia na wychowanków`, `Młodzież ${Kd} puka do drzwi`]);
      lead = `W kadrze ${A} wychowanków do 21 lat — najbardziej utalentowany to ${B}. ${los.z(["Akademia zaczyna procentować.", "Trenerzy grup młodzieżowych zbierają gratulacje.", "Skauci z większych klubów już się pojawiają."])}`;
      break;
    case "sponsorLigi":
      ikona = "📣"; nag = los.z([`Nowa nazwa rozgrywek: ${B}`, `${B} — od tego sezonu`, `Rozgrywki z nowym sponsorem: ${B}`]);
      lead = `Dotychczasowa nazwa: ${A}. ${los.z(["Umowa obejmuje nagrody dla najlepszych drużyn i transmisje skrótów.", "Związek zapowiada wyższe premie za awans.", "Kluby dostaną piłki meczowe od sponsora."])}`; break;
    case "gospodarz": // wybór gospodarza wielkiego turnieju (engine/gospodarzeTurniejow) — nagłówek i lead gotowe w danych
      ikona = "🌍"; nag = A; lead = B; break;
    default:
      nag = `${K}: zmiany w klubie`; lead = A;
  }
  return { ikona, medium, naglowek: nag, lead, kiedy: `${sez(w.s)} · przerwa letnia` };
}

/** Krótka wiadomość dla gracza (skrzynka) z wpisu epoki. */
export function wiadomoscEpoki(s: StanGry, w: WpisKroniki): string {
  const t = tekstEpoki(s, w);
  return `${t.ikona} ${t.naglowek}${/[.!?…]$/.test(t.naglowek) ? "" : "."} ${t.lead}`; // audyt r8: lead to osobne zdanie (było „… — Szkoleniowiec, który…”)
}
