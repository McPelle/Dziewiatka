// Uczciwość rozgrywek (audyt r9, pkt 23) — szablony reżysera wydarzeń (generatorWydarzen): łańcuchy z decyzjami gracza,
// skutki w Wydziale Dyscypliny (orzeczenieSpecjalne), kasie, zaufaniu, pauzach zawodników i zakazie ławki trenera.
// Zasady treści: bez prawdziwych osób i firm (zawodnicy wyłącznie generowani — realnym nie przypisujemy afer), bez nazw
// bukmacherów, bez zachęty do hazardu: hazard i ustawianie meczów zawsze kończą się źle, a uczciwe zgłoszenie — dobrze.
import type { StanGry, Zawodnik } from "../types";
import type { Kontekst, Szablon, Lancuch } from "../generatorWydarzen/typy";
import type { Rng } from "../generatorWydarzen/los";
import { kibice, morale, moraleDruzyny, relacja, skutki, zarzad } from "../generatorWydarzen/efekty";
import { pelne, dop, zaw } from "../generatorWydarzen/pomoc";
import { kwota, media, zl } from "../generatorWydarzen/teksty";
import { orzeczenieSpecjalne, stanDyscypliny } from "../generatorDyscypliny";
import { KANAL, KARA, PODSTAWA, POSREDNICY, ZAMOWIENIA, meczeZaMiesiace } from "./przepisy";
import { stanUczciwosci, wpisz } from "./stan";
import { zKlubem } from "../odmiana";
// wpłata/wydatek klubu — do czasu wejścia księgi finansów (ksiegaFinansow/ksiega.wplac, ta sama sygnatura)
const wplac = (s: StanGry, klubId: string, kwota: number, _kat: string): void => { const k = s.kluby[klubId]; if (k && kwota && Number.isFinite(kwota)) k.kasa += kwota; };

const generowani = (c: Kontekst) => c.kadra.filter((z) => !z.realny && z.wiek >= 17);
const meczeMian = (n: number) => (n === 1 ? "1 mecz" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? `${n} mecze` : `${n} meczów`);
const miesMian = (n: number) => (n === 1 ? "1 miesiąc" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? `${n} miesiące` : `${n} miesięcy`);
const kwotaPropozycji = (c: Kontekst, r: Rng) => kwota(c.szczebel === "amatorski" ? r.int(1500, 6000) : c.szczebel === "polzawodowy" ? r.int(8000, 30000) : r.int(40000, 150000));
/** „Mecz o nic” pod koniec sezonu: środek tabeli, bez szans na awans i bez strachu o spadek — tu najczęściej ktoś „dzwoni”. */
const meczONic = (c: Kontekst) => c.frac > 0.7 && c.miejsce > 3 && c.miejsce < c.druzyn - 3;
const przeszkoleni = (c: Kontekst) => stanUczciwosci(c.s).szkolenie === c.s.sezon;
const sid = (l: Lancuch) => `uczc:${l.id}`;

/** Odsunięcie zawodnika na N meczów (pauza dyscyplinarna — silnik pilnuje `zawieszenie`). */
function pauza(z: Zawodnik, mecze: number): void { z.zawieszenie = Math.max(z.zawieszenie ?? 0, mecze); }
/** Zakaz ławki trenera gracza (mecze z trybun — Wydział Dyscypliny odlicza po kolejce). */
function zakazTrenera(c: Kontekst, mecze: number): void { const D = stanDyscypliny(c.s); D.trener.zakaz += mecze; D.trener.odKolejki = c.s.kolejka; }

// ——— 1. Podejście do zawodnika: propozycja „sprzedania” zdarzenia w meczu ———
export const propozycjaUstawienia: Szablon = {
  id: "propozycjaUstawienia", kategoria: "szatnia", ikona: "🕵️", cooldownDni: 240, ciezar: 22,
  waga: (c) => {
    if (c.okres || c.dniDoMeczu == null || c.dniDoMeczu < 1 || c.dniDoMeczu > 4 || !c.rywalId || generowani(c).length < 5) return 0;
    let w = 0.08 * (c.szczebel === "amatorski" ? 1.6 : c.szczebel === "polzawodowy" ? 1.3 : 0.7);
    if (meczONic(c)) w *= 2.2;
    if (c.kasa < 0) w *= 1.6; // zaległości w klubie — łatwiej o „pożyczkę”
    if (przeszkoleni(c)) w *= 0.7;
    return w;
  },
  obsada: (c, r) => {
    const z = r.wazone(generowani(c), (x) => 1 + (x.poz === "BR" ? 2 : x.poz === "OBR" ? 1.2 : 0.6) + Math.max(0, 60 - x.morale) / 15 + (x.pensja < 300 ? 1 : 0) + (x.wiek <= 21 ? 0.8 : 0));
    if (!z) return null;
    const uczciwy = z.cechy?.includes("lider") || z.cechy?.includes("weteran") || r.szansa(przeszkoleni(c) ? 0.85 : 0.7);
    return { z1: z.id, co: r.wybierz(ZAMOWIENIA), kto: r.wybierz(POSREDNICY), jak: r.wybierz(KANAL), kw: kwotaPropozycji(c, r), uczciwy: uczciwy ? 1 : 0, rywal: c.rywalId ?? "" };
  },
  etapy: {
    start: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const ryw = c.s.kluby[String(l.dane.rywal)]?.nazwa ?? "rywalem";
      if (!l.dane.uczciwy) { wpisz(c.s, c.data, sid(l), `Cisza wokół ${dop(z)}`, "przemilczana", "Zawodnik nie zgłosił propozycji."); return { dalej: { etap: "cisza", zaDni: 3 } }; }
      wpisz(c.s, c.data, sid(l), `Podejście do zawodnika: ${pelne(z)}`, "w toku", `Propozycja: ${l.dane.co} (${zl(Number(l.dane.kw))}).`);
      return {
        decyzja: {
          tytul: `${pelne(z)} zgłasza propozycję ustawienia`, etap: "reakcja",
          tekst: `${pelne(z)} poprosił o rozmowę w cztery oczy. Przed meczem ${zKlubem(ryw)} odezwał się do niego ${l.dane.kto} (${l.dane.jak}): ${zl(Number(l.dane.kw))} za „${l.dane.co}”. Nie przyjął pieniędzy, ale jest roztrzęsiony. Przepisy PZPN każą zawiadomić organ dyscyplinarny o każdej takiej propozycji — za przemilczenie grozi dyskwalifikacja. Kto sam zawiadomi policję lub prokuraturę, zanim śledczy się dowiedzą, nie odpowiada karnie.`,
          opcje: [
            { id: "zglos", etykieta: "Zgłosić: oficer ds. integralności, rzecznik PZPN i policja", opis: "Zgodnie z przepisami. Zawodnik może zostać świadkiem, a pośrednik — zatrzymany." },
            { id: "wewnatrz", etykieta: "Załatwić w szatni, bez zgłaszania", opis: "Spokój przed meczem. Jeśli sprawa wyjdzie — kara dla Ciebie i zawodnika." },
            { id: "zbagatelizuj", etykieta: "Uznać za żart i zapomnieć", opis: "Najmniej zachodu. Ryzyko, że następnym razem nie odmówi." },
          ], domyslna: "zglos", terminDni: 2,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const st = stanUczciwosci(c.s);
      if (o === "zglos") {
        st.zgloszenia = (st.zgloszenia ?? 0) + 1;
        wpisz(c.s, c.data, sid(l), `Podejście do zawodnika: ${pelne(z)}`, "zgloszona", `Zgłoszone (rzecznik dyscyplinarny PZPN, policja). Propozycja: ${l.dane.co}.`);
        return { tekst: `📨 Zgłoszone: oficer ds. integralności przyjął relację ${dop(z)}, rzecznik dyscyplinarny PZPN wszczął postępowanie wyjaśniające, a zawodnik złożył zawiadomienie na policji. Zarząd: „Dobrze, że u nas nikt nie zamiata pod dywan”.${skutki(zarzad(c.s, 3), morale(z, 4), relacja(z, 6))}`, dalej: { etap: "sledztwo", zaDni: r.int(18, 45) } };
      }
      st.przemilczenia = (st.przemilczenia ?? 0) + 1;
      if (o === "wewnatrz") {
        wpisz(c.s, c.data, sid(l), `Podejście do zawodnika: ${pelne(z)}`, "przemilczana", "Załatwione w szatni, bez zawiadomienia.");
        return { tekst: `🤐 Rozmowa w szatni: „Nikt z nas nie bierze”. Temat zamknięty — oficjalnie nic się nie stało.${skutki(moraleDruzyny(c.s, 1))}`, dalej: r.szansa(0.4) ? { etap: "wykrycie", zaDni: r.int(20, 70) } : undefined, koniec: undefined };
      }
      wpisz(c.s, c.data, sid(l), `Podejście do zawodnika: ${pelne(z)}`, "przemilczana", "Zbagatelizowane.");
      return { tekst: `🙄 Uznałeś to za głupi żart. ${pelne(z)} wyszedł z gabinetu bez słowa.${skutki(relacja(z, -4), morale(z, -3))}`, dalej: r.szansa(0.5) ? { etap: "ulegl", zaDni: r.int(5, 20) } : undefined };
    },
    sledztwo: (c, l, r) => {
      const z = zaw(c, l);
      const zatrzymany = r.szansa(0.55);
      wpisz(c.s, c.data, sid(l), `Podejście do zawodnika${z ? `: ${pelne(z)}` : ""}`, "zamknieta", zatrzymany ? "Pośrednik zatrzymany, zawodnik świadkiem." : "Śledztwo trwa, zawodnik bez zarzutów.");
      return {
        tekst: zatrzymany
          ? `🚔 Po zawiadomieniu ${z ? dop(z) : "naszego zawodnika"}: zatrzymano pośrednika (${l.dane.kto}), zabezpieczono telefony. Prokuratura bada kontakty z innymi klubami ligi. ${media(c.szczebel, r)[0].toUpperCase() + media(c.szczebel, r).slice(1)} pisze o „zawodniku, który powiedział nie”. Komisja Dyscyplinarna PZPN: zawodnik bez zarzutów, klub z podziękowaniem.${skutki(kibice(c.s, 4), zarzad(c.s, 2), z ? morale(z, 5) : "")}`
          : `📁 Postępowanie w sprawie propozycji dla ${z ? dop(z) : "zawodnika"} trwa — pośrednik korzystał z karty na „słupa”. Rzecznik PZPN dziękuje za zgłoszenie, zawodnik bez zarzutów.${skutki(z ? morale(z, 2) : "")}`,
        moment: { tytul: "Zgłoszona próba ustawienia meczu", waga: 2, ikona: "🕵️" },
        koniec: true,
      };
    },
    wykrycie: (c, l, r) => {
      const z = zaw(c, l);
      const mies = r.int(KARA.zaniechanie.miesiace[0], KARA.zaniechanie.miesiace[1]);
      const m = meczeZaMiesiace(mies, c.poziom);
      const kw = kwota(KARA.zaniechanie.kwotaMin * (c.szczebel === "zawodowy" ? 4 : c.szczebel === "polzawodowy" ? 2 : 1) * (0.8 + r.f() * 0.6));
      zakazTrenera(c, m); wplac(c.s, c.s.mojKlub, -kw, "kary");
      orzeczenieSpecjalne(c.s, { organ: "KD", podmiot: "trener", klubId: c.k.id, moje: true, pewne: true, wymiar: m, kwota: kw, tresc: `dyskwalifikacja ${miesMian(mies)} (${meczeMian(m)} bez ławki) i kara pieniężna ${zl(kw)} — zaniechanie zawiadomienia o propozycji ustawienia meczu`, podstawa: PODSTAWA.zaniechanie });
      if (z) { pauza(z, Math.max(2, Math.round(m / 2))); orzeczenieSpecjalne(c.s, { organ: "KD", podmiot: "zawodnik", klubId: c.k.id, osobaId: z.id, osoba: pelne(z), moje: true, pewne: true, wymiar: Math.max(2, Math.round(m / 2)), tresc: "dyskwalifikacja — niezawiadomienie o propozycji korupcyjnej", podstawa: PODSTAWA.zaniechanie }); }
      wpisz(c.s, c.data, sid(l), `Podejście do zawodnika${z ? `: ${pelne(z)}` : ""}`, "ukarana", `Sprawa wyszła przy śledztwie w innym klubie. Kara: ${meczeMian(m)} bez ławki, ${zl(kw)}.`);
      return { tekst: `⚖️ Sprawa wróciła: przy zatrzymaniu siatki ustawiającej mecze w lidze śledczy znaleźli wiadomości do ${z ? dop(z) : "naszego zawodnika"}. Komisja Dyscyplinarna PZPN: trener wiedział i nie zawiadomił. Dyskwalifikacja ${miesMian(mies)} — ${meczeMian(m)} z trybun — i ${zl(kw)} kary. Media o „zmowie milczenia”.${skutki(zarzad(c.s, -12), kibice(c.s, -8), z ? morale(z, -10) : "")}`, moment: { tytul: "Kara za przemilczenie propozycji ustawienia", waga: 3, ikona: "⚖️" }, koniec: true };
    },
    ulegl: (c, l, r) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      // drugie podejście — tym razem bez rozmowy z trenerem; system monitoringu zakładów wyłapuje anomalie
      return { dalej: { etap: "anomalia", zaDni: r.int(7, 21) }, tekst: undefined };
    },
    cisza: (c, l, r) => (r.szansa(0.55) ? { koniec: true } : { dalej: { etap: "anomalia", zaDni: r.int(6, 20) } }),
    anomalia: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      wpisz(c.s, c.data, sid(l), `Anomalie w zakładach: ${pelne(z)}`, "w toku", "Postępowanie rzecznika dyscyplinarnego PZPN.");
      return {
        decyzja: {
          tytul: `Rzecznik PZPN: postępowanie wobec ${dop(z)}`, etap: "werdykt",
          tekst: `System monitorowania zakładów wychwycił nienaturalne stawki na „${l.dane.co}” w naszym meczu, a w protokole wszystko się zgadza. Rzecznik dyscyplinarny PZPN wszczął postępowanie wyjaśniające wobec ${dop(z)} i prosi klub o współpracę. Środek zapobiegawczy: zawodnik może zostać odsunięty od gry do czasu decyzji.`,
          opcje: [
            { id: "wspolpraca", etykieta: "Pełna współpraca i odsunięcie zawodnika", opis: "Klub przekazuje wszystko, co wie. Wizerunek ocalony, szatnia traci zawodnika." },
            { id: "obrona", etykieta: "Bronić zawodnika publicznie", opis: "Lojalność wobec swoich — ryzykowne, jeśli dowody są mocne." },
          ], domyslna: "wspolpraca", terminDni: 3,
        },
      };
    },
    werdykt: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const winny = r.szansa(0.75);
      if (!winny) {
        wpisz(c.s, c.data, sid(l), `Anomalie w zakładach: ${pelne(z)}`, "zamknieta", "Umorzone — brak dowodów udziału zawodnika.");
        return { tekst: `🟢 Postępowanie wobec ${dop(z)} umorzone: stawki obstawiał ktoś z zewnątrz, bez kontaktu z zawodnikiem.${skutki(o === "obrona" ? zarzad(c.s, 2) : "", morale(z, o === "obrona" ? 6 : -2), relacja(z, o === "obrona" ? 8 : -4))}`, koniec: true };
      }
      const mies = r.int(KARA.matchFixing.miesiace[0], KARA.matchFixing.miesiace[1]);
      const m = meczeZaMiesiace(mies, c.poziom);
      const kwZ = kwota(Math.max(KARA.matchFixing.kwotaMin, Number(l.dane.kw)));
      const kwK = kwota(r.int(KARA.matchFixing.klub[0], KARA.matchFixing.klub[1]) * (c.szczebel === "amatorski" ? 0.2 : c.szczebel === "polzawodowy" ? 0.5 : 1) * (o === "wspolpraca" ? 0.5 : 1.3));
      pauza(z, m); wplac(c.s, c.s.mojKlub, -kwK, "kary");
      orzeczenieSpecjalne(c.s, { organ: "KD", podmiot: "zawodnik", klubId: c.k.id, osobaId: z.id, osoba: pelne(z), moje: true, pewne: true, wymiar: m, kwota: kwZ, tresc: `zakaz udziału w działalności piłkarskiej na ${miesMian(mies)} i kara pieniężna ${zl(kwZ)} — udział w ustawieniu zdarzenia meczowego`, podstawa: PODSTAWA.korupcja });
      orzeczenieSpecjalne(c.s, { organ: "KD", podmiot: "klub", klubId: c.k.id, moje: true, pewne: true, kwota: kwK, tresc: `kara pieniężna ${zl(kwK)} — odpowiedzialność klubu za przewinienie zawodnika${o === "wspolpraca" ? " (złagodzona: współpraca z rzecznikiem)" : ""}`, podstawa: PODSTAWA.korupcja });
      wpisz(c.s, c.data, sid(l), `Anomalie w zakładach: ${pelne(z)}`, "ukarana", `Zakaz ${miesMian(mies)}; klub ${zl(kwK)}.`);
      return { tekst: `⚖️ Komisja Dyscyplinarna PZPN: ${pelne(z)} przyznał się do przyjęcia pieniędzy za „${l.dane.co}”. Zakaz gry ${miesMian(mies)} (${meczeMian(m)}), kara ${zl(kwZ)}; klub zapłaci ${zl(kwK)}. Sprawa trafiła też do prokuratury — korupcja w sporcie to przestępstwo, a w sporcie nie ulega przedawnieniu. Sponsorzy pytają o klauzule etyczne.${skutki(zarzad(c.s, o === "wspolpraca" ? -6 : -14), kibice(c.s, o === "wspolpraca" ? -5 : -12), moraleDruzyny(c.s, -4, [z.id]))}`, moment: { tytul: "Afera korupcyjna w klubie", waga: 3, ikona: "⚖️" }, koniec: true };
    },
  },
};

// ——— 2. Zawodnik obstawiał mecze (zakaz dotyczy wszystkich meczów piłkarskich, nie tylko własnych) ———
export const zawodnikObstawial: Szablon = {
  id: "zawodnikObstawial", kategoria: "szatnia", ikona: "🎰", cooldownDni: 300, ciezar: 16,
  waga: (c) => (generowani(c).length < 5 ? 0 : 0.05 * (c.szczebel === "amatorski" ? 1.5 : 1) * (przeszkoleni(c) ? 0.6 : 1) * (c.okres ? 0.5 : 1)),
  obsada: (c, r) => {
    const z = r.wazone(generowani(c).filter((x) => x.wiek >= 18), (x) => 1 + (x.cechy?.includes("niespokojny") ? 2 : 0) + (x.wiek <= 25 ? 1 : 0)); if (!z) return null;
    return { z1: z.id, kupony: r.int(6, 420), wlasne: r.szansa(0.12) ? 1 : 0, skad: r.wybierz(["kontrola legalnego operatora, który sam zgłasza konta osób z licencją zawodnika", "zrzut ekranu z kuponem, który ktoś wrzucił do sieci", "anonimowe zgłoszenie do związku", "kolega z drużyny, któremu „nie spodobało się, że obstawia ligę”"]) };
  },
  etapy: {
    start: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const n = Number(l.dane.kupony);
      wpisz(c.s, c.data, sid(l), `Zakłady: ${pelne(z)}`, "w toku", `${n} kuponów; skąd wiadomo: ${l.dane.skad}.`);
      return {
        decyzja: {
          tytul: `${pelne(z)} obstawiał mecze`, etap: "klub",
          tekst: `Rzecznik dyscyplinarny PZPN zawiadamia klub o postępowaniu wobec ${dop(z)}: ${n} ${n === 1 ? "kupon" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "kupony" : "kuponów"} na mecze piłkarskie${Number(l.dane.wlasne) ? ", w tym na mecze ligi, w której gramy" : " (ligi zagraniczne i Ekstraklasa)"}. Skąd wiadomo: ${l.dane.skad}. Zawodnik tłumaczy, że „to były drobne kwoty, dla zabawy”. Przepisy nie znają wyjątków: zawodnik, trener i działacz nie mogą obstawiać żadnego meczu piłkarskiego — także u sponsora klubu.`,
          opcje: [
            { id: "kara", etykieta: "Kara klubowa i współpraca z rzecznikiem", opis: "Zawodnik płaci karę wewnętrzną, klub pokazuje, że traktuje to poważnie. Szansa na łagodniejszy wymiar." },
            { id: "terapia", etykieta: "Wsparcie: rozmowa z psychologiem i zgłoszenie do poradni", opis: "Jeśli to uzależnienie — pomoc. Związek bierze to pod uwagę." },
            { id: "bronic", etykieta: "Bronić zawodnika — „to tylko zabawa”", opis: "Szatnia doceni, związek raczej nie." },
          ], domyslna: "kara", terminDni: 3,
        },
      };
    },
    klub: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      l.dane.odp = o ?? "kara";
      if (o === "kara") { const k = kwota(Math.max(200, z.pensja * (c.szczebel === "amatorski" ? 0.5 : 2))); return { tekst: `📋 ${pelne(z)}: kara wewnętrzna ${zl(k)} (na rzecz klubowej akademii). Klub przekazał rzecznikowi PZPN wyjaśnienia.${skutki(morale(z, -6), zarzad(c.s, 1))}`, dalej: { etap: "orzeczenie", zaDni: r.int(14, 35) } }; }
      if (o === "terapia") return { tekst: `🧠 ${pelne(z)} zgodził się na spotkania z psychologiem sportowym i terapię w poradni leczenia uzależnień. Klub poinformował o tym rzecznika PZPN.${skutki(morale(z, 2), relacja(z, 6))}`, dalej: { etap: "orzeczenie", zaDni: r.int(14, 35) } };
      return { tekst: `🗣 Publicznie stanąłeś za ${pelne(z)}: „Kto z nas nigdy nie typował wyniku?”. W szatni — oklaski, w związku — zmarszczone brwi.${skutki(relacja(z, 6), zarzad(c.s, -3))}`, dalej: { etap: "orzeczenie", zaDni: r.int(14, 35) } };
    },
    orzeczenie: (c, l, r) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const wlasne = !!Number(l.dane.wlasne); const def = wlasne ? KARA.obstawianieWlasnych : KARA.obstawianie;
      const odp = String(l.dane.odp ?? ""); // decyzja klubu w tej sprawie
      const lagodniej = odp === "kara" || odp === "terapia";
      const n = Number(l.dane.kupony);
      let mies = Math.round(def.miesiace[0] + (def.miesiace[1] - def.miesiace[0]) * Math.min(1, n / 400));
      if (lagodniej) mies = Math.max(def.miesiace[0], Math.round(mies * 0.7));
      const m = meczeZaMiesiace(mies, c.poziom);
      const kw = kwota(def.kwotaMin * (1 + n / 150) * (c.szczebel === "zawodowy" ? 3 : 1));
      pauza(z, m);
      orzeczenieSpecjalne(c.s, { organ: "KD", podmiot: "zawodnik", klubId: c.k.id, osobaId: z.id, osoba: pelne(z), moje: true, pewne: true, wymiar: m, kwota: kw, tresc: `zakaz udziału w działalności piłkarskiej na ${miesMian(mies)} i kara pieniężna ${zl(kw)} — udział w zakładach na mecze piłkarskie${wlasne ? " (także rozgrywek z udziałem własnej drużyny)" : ""}${lagodniej ? "; złagodzenie — postawa klubu i zawodnika" : ""}`, podstawa: PODSTAWA.zaklady });
      wpisz(c.s, c.data, sid(l), `Zakłady: ${pelne(z)}`, "ukarana", `Zakaz ${miesMian(mies)}, ${zl(kw)}.`);
      return { tekst: `⚖️ Komisja Dyscyplinarna PZPN: ${pelne(z)} — zakaz gry ${miesMian(mies)} (${meczeMian(m)}) i ${zl(kw)} kary za udział w zakładach${wlasne ? " — także na mecze naszej ligi, dlatego surowo" : ""}. Przepisy nie rozróżniają „dla zabawy” i „na poważnie”.${skutki(morale(z, -8), moraleDruzyny(c.s, -1, [z.id]))}`, koniec: true };
    },
  },
};

// ——— 3. Szkolenie z integralności (raz w sezonie, okres przygotowawczy) ———
export const szkolenieIntegralnosci: Szablon = {
  id: "szkolenieIntegralnosci", kategoria: "szatnia", ikona: "🎓", cooldownDni: 200, ciezar: 1,
  waga: (c) => (c.okres && !przeszkoleni(c) && c.kadra.length >= 11 ? (c.szczebel === "amatorski" ? 0.6 : 2) : 0),
  obsada: (c, r) => ({ prowadzi: c.szczebel === "amatorski" ? r.wybierz(["delegat związku", "sędzia z kolegium", "przedstawiciel wydziału gier"]) : r.wybierz(["oficer ds. integralności PZPN", "przedstawiciel ligi i oficer ds. integralności", "były policjant z wydziału do walki z korupcją"]) }),
  etapy: {
    start: (c, l) => {
      const st = stanUczciwosci(c.s); st.szkolenie = c.s.sezon;
      wpisz(c.s, c.data, `uczc:szk:${c.s.sezon}`, `Szkolenie z integralności ${c.s.sezon}/${String((c.s.sezon + 1) % 100).padStart(2, "0")}`, "zamknieta", `Prowadził ${l.dane.prowadzi}.`);
      return { tekst: `🎓 Szkolenie z uczciwości rozgrywek (${l.dane.prowadzi}): zawodnik, trener i działacz nie obstawiają żadnych meczów piłkarskich — w kraju i za granicą, także u sponsora klubu; nie przekazują nikomu informacji o składzie, urazach i taktyce; każdą propozycję „ustawienia” trzeba zgłosić — przemilczenie też jest przewinieniem, a korupcja w piłce nie ulega przedawnieniu. Kto sam zawiadomi śledczych pierwszy, nie odpowiada karnie. Zawodnicy dostali kontakt do kanału zgłoszeń.${skutki(moraleDruzyny(c.s, 0))}`, koniec: true };
    },
  },
};

// ——— 4. Propozycja dla trenera: „zgoda” w meczu o wszystko dla rywala (koniec sezonu) ———
export const propozycjaDlaTrenera: Szablon = {
  id: "propozycjaDlaTrenera", kategoria: "zarzad", ikona: "🤝", cooldownDni: 330, ciezar: 18,
  waga: (c) => (!c.okres && c.frac > 0.8 && meczONic(c) && c.dniDoMeczu != null && c.dniDoMeczu >= 1 && c.dniDoMeczu <= 3 && c.rywalId && c.szczebel !== "zawodowy" ? 0.12 : 0),
  obsada: (c, r) => ({ rywal: c.rywalId ?? "", kto: r.wybierz(["działacz rywala", "kierownik drużyny rywala", "„przyjaciel” prezesa rywala"]), co: r.wybierz(["remis „bez spiny”", "„żeby chłopaki nie biegali za mocno”", "przegraną „po sportowemu, bez kartek”"]), kw: kwotaPropozycji(c, r) }),
  etapy: {
    start: (c, l) => {
      const ryw = c.s.kluby[String(l.dane.rywal)]; if (!ryw) return { koniec: true };
      wpisz(c.s, c.data, sid(l), `Propozycja dla trenera przed meczem ${zKlubem(ryw.nazwa)}`, "w toku", `${l.dane.kto}: ${l.dane.co}.`);
      return {
        decyzja: {
          tytul: `Telefon przed meczem ${zKlubem(ryw.nazwa)}`, etap: "odp",
          tekst: `Dzwoni ${l.dane.kto}: „U nas walka o życie, u was już nic się nie zmieni. Może ${l.dane.co}? Przy grillu się rozliczymy” — padła kwota ${zl(Number(l.dane.kw))}. Rozmowa nagrała się w telefonie.`,
          opcje: [
            { id: "zglos", etykieta: "Odmówić i zgłosić z nagraniem", opis: "Zgodnie z przepisami — rozmowa trafia do rzecznika PZPN i na policję." },
            { id: "odmow", etykieta: "Odmówić, ale nie zgłaszać", opis: "„Nie róbmy ludziom krzywdy”. Przemilczenie też jest przewinieniem." },
          ], domyslna: "zglos", terminDni: 1,
        },
      };
    },
    odp: (c, l, r, o) => {
      const ryw = c.s.kluby[String(l.dane.rywal)];
      if (o === "zglos") {
        wpisz(c.s, c.data, sid(l), `Propozycja dla trenera przed meczem ${ryw ? zKlubem(ryw.nazwa) : ""}`, "zgloszona", "Nagranie przekazane rzecznikowi PZPN i policji.");
        return { tekst: `📨 Nagranie trafiło do rzecznika dyscyplinarnego PZPN i na policję. Mecz odbędzie się normalnie — z obserwatorem związku na trybunie.${skutki(zarzad(c.s, 3), kibice(c.s, 2), moraleDruzyny(c.s, 1))}`, dalej: { etap: "final", zaDni: r.int(20, 50) } };
      }
      stanUczciwosci(c.s).przemilczenia = (stanUczciwosci(c.s).przemilczenia ?? 0) + 1;
      wpisz(c.s, c.data, sid(l), `Propozycja dla trenera przed meczem ${ryw ? zKlubem(ryw.nazwa) : ""}`, "przemilczana", "Odmowa bez zgłoszenia.");
      return { tekst: `☎️ Odmówiłeś i rozłączyłeś się. Nikomu nic nie mówisz.`, dalej: r.szansa(0.3) ? { etap: "wykrycieT", zaDni: r.int(25, 80) } : undefined };
    },
    final: (c, l, r) => {
      const ryw = c.s.kluby[String(l.dane.rywal)];
      // realnym klubom nie przypisujemy afer: dla klubów prawdziwych — anonimowo
      const kto = ryw && (!ryw.prawdziwy || ryw.wlasny) ? `działacza ${ryw.nazwa}` : "działacza jednego z klubów ligi";
      wpisz(c.s, c.data, sid(l), "Propozycja dla trenera", "zamknieta", "Sprawa w prokuraturze i KD PZPN.");
      return { tekst: `⚖️ Po naszym zgłoszeniu: zarzuty z ustawy o sporcie dla ${kto}, a Komisja Dyscyplinarna PZPN zawiesiła go w prawach członka. Twoje nagranie było kluczowym dowodem.${skutki(zarzad(c.s, 2), kibice(c.s, 3))}`, moment: { tytul: "Zgłoszona propozycja „zgody”", waga: 2, ikona: "🤝" }, koniec: true };
    },
    wykrycieT: (c, l, r) => {
      const mies = KARA.zaniechanie.miesiace[0]; const m = meczeZaMiesiace(mies, c.poziom);
      const kw = kwota(KARA.zaniechanie.kwotaMin * (0.8 + r.f() * 0.6));
      zakazTrenera(c, m); wplac(c.s, c.s.mojKlub, -kw, "kary");
      orzeczenieSpecjalne(c.s, { organ: "KD", podmiot: "trener", klubId: c.k.id, moje: true, pewne: true, wymiar: m, kwota: kw, tresc: `dyskwalifikacja ${miesMian(mies)} (${meczeMian(m)} bez ławki) i kara pieniężna ${zl(kw)} — zaniechanie zawiadomienia o propozycji korupcyjnej`, podstawa: PODSTAWA.zaniechanie });
      wpisz(c.s, c.data, sid(l), "Propozycja dla trenera", "ukarana", `${meczeMian(m)} bez ławki, ${zl(kw)}.`);
      return { tekst: `⚖️ Billingi działacza rywala wyszły w śledztwie: dzwonił też do Ciebie. Komisja Dyscyplinarna PZPN — dyskwalifikacja ${miesMian(mies)} za niezawiadomienie (${meczeMian(m)} z trybun) i ${zl(kw)}.${skutki(zarzad(c.s, -8), kibice(c.s, -4))}`, koniec: true };
    },
  },
};

// ——— 5. Świat: afera w innej lidze (anonimowo — bez nazw prawdziwych klubów) ———
export const aferaWLidze: Szablon = {
  id: "aferaWLidze", kategoria: "swiat", ikona: "📰", cooldownDni: 220, ciezar: 3, swiat: true,
  waga: (c) => (c.okres ? 0.1 : 0.25),
  obsada: (c, r) => ({ ile: r.int(3, 14), klasa: r.wybierz(["w klasie okręgowej", "w IV lidze", "w klasie A", "w lidze juniorów", "w lidze halowej", "w rozgrywkach regionalnego pucharu"]), watek: r.wybierz(["zakłady na żółte kartki", "ustawione wyniki do przerwy", "mecze „kupowane” na koniec sezonu", "zakłady na rzuty rożne", "kontakty z zagraniczną grupą obstawiającą"]), pierwszy: r.szansa(0.45) ? 1 : 0 }),
  etapy: {
    start: (c, l) => ({ tekst: `📰 Z kraju: prokuratura postawiła zarzuty ${l.dane.ile} osobom w sprawie ustawiania meczów ${l.dane.klasa} (${l.dane.watek}). Komisja Dyscyplinarna PZPN zawiesza podejrzanych do czasu wyjaśnienia sprawy.${Number(l.dane.pierwszy) ? " Jeden z zawodników sam zgłosił się do śledczych jako pierwszy — zgodnie z ustawą o sporcie nie poniesie kary." : ""}`, koniec: true }),
  },
};

export const SZABLONY_UCZCIWOSCI: Szablon[] = [propozycjaUstawienia, zawodnikObstawial, szkolenieIntegralnosci, propozycjaDlaTrenera, aferaWLidze];
