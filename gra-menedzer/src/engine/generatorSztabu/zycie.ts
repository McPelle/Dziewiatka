// Codzienne życie sztabu (hak `dzienSztabu` w dzien.ts): urodziny, kursy i egzaminy, doszkalanie, odprawa przedmeczowa,
// zakłady wewnętrzne („typer o pączki”), rytuały kitmana i „magiczna gąbka”, asystent kuszony przez inny klub,
// spór lekarza z trenerem o powrót zawodnika, konflikty w sztabie, zadowolenie i odejścia, kontrola licencyjna (kryteria
// personalne), „trener w protokole”. Deterministycznie z klucza (klub, dzień, kod) — żadnego Math.random().
import { FORMY_DOSZKALANIA, type FormaDoszkalania } from "../trenerProfil";
import { Los } from "../generatorSwiata/los";
import { dzisiaj as dzisNr, etapUrazu, nadajUraz } from "../urazy";
import type { StanGry, Zawodnik } from "../types";
import { karaPersonelu, wymogiPersonelu } from "./obsada";
import { charakterCzlonka, kontekstKlubu, poziomZAtr } from "./osoby";
import { DEF, nazwaKw, nazwaRoli } from "./role";
import { jakosc, licencjaWazna, personelAktywny, pierwszy, przelicz, stanPersonelu, synchronizuj, wymaganaTrenera, zLicencjaPierwszego } from "./stan";
import type { CzlonekSztabu, DecyzjaSztabu, StanPersonelu } from "./typy";
import { odprawa } from "./zarzadzanie";
import { dzienRozbudowy, odpowiedzRozbudowy } from "./zycieRozbudowa";
import { imieINazwisko, dopKlubu, zKlubem, zKlubu } from "../odmiana";
import { odm } from "../losuj";

const LIMIT_TYG = 3;
/** Błędy złapane w haku dziennym (dzien.ts) — testery je czytają; gra działa dalej. */
export const BLEDY_SZTABU: string[] = [];
export function zglosBladSztabu(e: unknown): void { if (BLEDY_SZTABU.length < 50) BLEDY_SZTABU.push(e instanceof Error ? `${e.message}\n${e.stack?.split("\n").slice(1, 5).join("\n")}` : String(e)); }
const RANGA: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
const kto = (c: CzlonekSztabu) => `${c.imie} ${c.nazwisko}`;
const roli = (c: CzlonekSztabu) => nazwaRoli(c.rola, c.plec).toLowerCase().replace(/ \((.+)\)$/, " – $1"); // Audyt 2026: bez nawiasu w nawiasie („(greenkeeper (kierownik obiektu))”)
const dd = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;

function wpis(s: StanGry, st: StanPersonelu, tekst: string, wazne = false): void {
  const dz = s.licznikDni ?? 0;
  st.dziennik.unshift({ dzien: dz, tekst });
  if (st.dziennik.length > 40) st.dziennik.length = 40;
  const k = `msg:${Math.floor(dz / 7)}`;
  if (!wazne && (st.pamiec[k] ?? 0) >= LIMIT_TYG) return;
  st.pamiec[k] = (st.pamiec[k] ?? 0) + 1;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
}
function sprzatnijPamiec(st: StanPersonelu, dz: number) {
  for (const k of Object.keys(st.pamiec)) if (k.startsWith("msg:") && Number(k.slice(4)) < Math.floor(dz / 7) - 2) delete st.pamiec[k];
}

/** Ostatni rozegrany mecz ligowy klubu gracza: [gole moje, gole rywala, rywal]. */
function ostatniWynik(s: StanGry): { moje: number; ich: number; rywal: string; kolejka: number } | null {
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[k.poziom - 1];
  const w = liga?.wyniki[s.kolejka - 1]?.find((x) => x.dom === k.id || x.gosc === k.id);
  if (!w) return null;
  const dom = w.dom === k.id;
  return { moje: dom ? w.gd : w.gg, ich: dom ? w.gg : w.gd, rywal: s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "rywal", kolejka: s.kolejka - 1 };
}
function rywalTeraz(s: StanGry): { nazwa: string; dom: boolean } | null {
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[k.poziom - 1];
  const p = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === k.id || b === k.id);
  if (!p) return null;
  return { nazwa: s.kluby[p[0] === k.id ? p[1] : p[0]]?.nazwa ?? "rywal", dom: p[0] === k.id };
}

/** Hak dzienny (dzien.ts). `mecz` — dziś mecz ligowy klubu gracza (przed rozegraniem). */
export function dzienSztabu(s: StanGry, data: Date, mecz = false): void {
  if (!personelAktywny() || s.zwolniony || !s.kluby[s.mojKlub]) return;
  const st = stanPersonelu(s);
  synchronizuj(s);
  const dz = s.licznikDni ?? 0;
  const k = s.kluby[s.mojKlub];
  const los = new Los("sztab-dzien", k.id, dz);
  sprzatnijPamiec(st, dz);
  // decyzje bez odpowiedzi → domyślna
  for (const d of [...st.decyzje]) if (dz >= d.doDnia) odpowiedzSztabu(s, d.id, d.domyslna);
  // 2.1.20 [sztab]: 30 dni przed końcem umów (30.06) — lista wygasających i kto o nich zdecyduje
  if (data.getMonth() === 5 && st.pamiec[`wyg30:${s.sezon}`] == null && !s.karieraZawodnika) {
    st.pamiec[`wyg30:${s.sezon}`] = s.sezon;
    const etaty = Object.values(k.sztab ?? {}).filter((p) => p && p.kontraktDo != null && p.kontraktDo <= s.sezon).map((p) => imieINazwisko(p!));
    const osoby = st.osoby.filter((c) => !c.rdzen && c.umowaDo != null && c.umowaDo <= s.sezon).map((c) => kto(c));
    const lista = [...etaty, ...osoby];
    if (lista.length) wpis(s, st, `📄 Za 30 dni (30.06) wygasają umowy: ${lista.join(", ")}. ${s.kadrySam ? "Kadry prowadzisz sam — przedłuż albo zatrudnij następców (Sztab)." : "Dyrektor sportowy przedłuży je albo znajdzie następców; możesz przejąć kadry (Sztab → prowadzę kadry sam)."}`, true);
  }
  // urodziny
  const dzis = dd(data);
  for (const c of st.osoby) if (c.urodziny === dzis && st.pamiec[`ur:${c.id}`] !== s.sezon) {
    st.pamiec[`ur:${c.id}`] = s.sezon;
    if (!c.rdzen) c.wiek++;
    const wiek = c.rdzen ? c.wiek + 1 : c.wiek;
    const okragle = wiek % 10 === 0;
    const tort = new Los("tort", c.id, s.sezon).z(["sernik od mamy kierownika", "tort z herbem klubu z cukierni na rynku", "drożdżowe z kruszonką", "pączki z pobliskiej piekarni", "tort bezowy, który rozjechał się w autokarze"]);
    c.zadowolenie = Math.min(100, c.zadowolenie + 5);
    wpis(s, st, `🎂 ${kto(c)} (${roli(c)}) kończy ${odm(wiek, "rok", "lata", "lat")}${okragle ? " — okrągła rocznica, drużyna odśpiewała „Sto lat” w szatni" : ""}. Na stole: ${tort}.`, okragle);
    if (okragle) for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.morale = Math.min(100, z.morale + 1); }
  }
  // kursy i egzaminy
  for (const c of st.osoby) if (c.kurs) {
    c.kurs.dniZostalo--;
    if (c.kurs.dniZostalo > 0) { if (c.kurs.dniZostalo % c.kurs.zjazdyDni === 0 && los.szansa(0.15)) wpis(s, st, `📚 ${kto(c)} na zjeździe kursu (${c.kurs.nazwa}) — dziś bez ${c.plec === "K" ? "niej" : "niego"} w klubie.`); continue; }
    const szansa = 0.65 + (poziomZAtr(c.atr) - 2) * 0.08 + (c.kw >= 3 ? -0.05 : 0);
    if (new Los("egzamin", c.id, c.kurs.cel, dz).szansa(szansa)) {
      c.kw = c.kurs.cel; for (const a of Object.keys(c.atr)) c.atr[a] = Math.min(20, c.atr[a] + 1);
      if (DEF[c.rola].trener) { c.licencjaOd = s.sezon; c.doszkalanie = 0; }
      wpis(s, st, `🎓 ${kto(c)} zdał${c.plec === "K" ? "a" : ""} egzamin — ${nazwaKw(c.rola, c.kw)}! Gratulacje od zarządu i pączki w biurze.`, true);
      c.kurs = undefined; c.zadowolenie = Math.min(100, c.zadowolenie + 10);
    } else { c.kurs.dniZostalo = 28; wpis(s, st, `📝 ${kto(c)} nie zdał${c.plec === "K" ? "a" : ""} egzaminu (${c.kurs.nazwa}) — poprawka za 4 tygodnie.`, true); }
  }
  // dzień meczowy: odprawa + typer
  if (mecz && st.pamiec.odprawa !== s.kolejka + s.sezon * 100) { st.pamiec.odprawa = s.kolejka + s.sezon * 100; odprawaPrzedmeczowa(s, st); typyKolejki(s, st); }
  // dzień po meczu: rozliczenie typera, gąbka, rytuały
  if (st.typyKolejki && st.typyKolejki.sezon === s.sezon && st.typyKolejki.kolejka < s.kolejka) rozliczTypera(s, st);
  // spór lekarza z trenerem o powrót zawodnika + nawroty po przyspieszonym powrocie
  sporOPowrot(s, st);
  nawroty(s, st);
  // tygodniowo
  if (dz % 7 === 0) tydzien(s, st, los);
  dzienRozbudowy(s, st, mecz); // rozbudowa #1153: staże, obowiązek zastępstwa, chemia → morale, ankieta szatni, dzień meczowy
  // kontrola licencyjna kryteriów personalnych (raz w sezonie, po 3. kolejce — jak sztab.ts → karaLicencyjnaSztabu)
  if (!s.okres && s.kolejka >= 3 && st.kontrolaSezon !== s.sezon) kontrolaLicencyjna(s, st);
  przelicz(s, st);
}

function odprawaPrzedmeczowa(s: StanGry, st: StanPersonelu): void {
  const r = rywalTeraz(s); if (!r) return;
  const k = s.kluby[s.mojKlub];
  const los = new Los("odprawa", k.id, s.sezon, s.kolejka);
  const t: string[] = [];
  const an = pierwszy(st, "analityk"), as = pierwszy(st, "asystent"), br = pierwszy(st, "bramkarzy"), kier = pierwszy(st, "kierownik"), kit = pierwszy(st, "kitman"), ps = pierwszy(st, "psycholog"), sk = st.osoby.find((o) => (o.rola === "skaut" || o.rola === "szefSkautingu") && o.zadanie === "rywale");
  const godz = los.z(["11:00", "12:30", "13:00", "14:30", "16:00"]);
  t.push(`📋 Odprawa przed meczem ${zKlubem(r.nazwa)}${r.dom ? " (u siebie)" : " (na wyjeździe)"} — ${los.z(k.poziom <= 2 ? ["w sali odpraw ośrodka treningowego", "w szatni, przy ekranie", r.dom ? "w sali konferencyjnej stadionu" : "w hotelowej sali konferencyjnej"] : k.poziom <= 4 ? ["w szatni, przy tablicy magnetycznej", "w sali klubowej", r.dom ? "w szatni" : "w autokarze, na tablecie"] : ["w szatni, przy tablicy magnetycznej", "w świetlicy klubowej, na rzutniku pożyczonym ze szkoły", "w szatni — trener rysuje markerem na drzwiach", r.dom ? "przy bufecie, na serwetce" : "na parkingu przy busie"])}.`);
  if (an) t.push(`🎞 ${kto(an)} pokazał${an.plec === "K" ? "a" : ""} ${4 + Math.round(jakosc(an) * 2.5 + los.f() * 4)} klipów: ${los.z(["pressing rywala po stracie piłki", "dwa warianty rzutów rożnych rywala", "lewa strona rywala — tam są dziury", "bramkarz rywala źle wychodzi do dośrodkowań", "rywal gra długim podaniem na wysokiego napastnika", "ich środkowi obrońcy wolno się odwracają"])}${an.zadanie === "dron" ? " — plus nagrania z drona z wczorajszego treningu" : ""}.`);
  else if (k.poziom <= 6) t.push(`📱 Analizy nie ma — ${los.z(["ktoś z kibiców nagrał telefonem ich ostatni mecz", "kierownik zna rywala „od zawsze”", "jedyna wiedza to wynik z tabeli"])}.`);
  if (as) t.push(`🗒 ${kto(as)}: ${as.zadanie === "sfg" ? `stałe fragmenty — ${los.int(2, 4)} warianty rożnych i ustawienie muru` : los.z(["kto kogo kryje przy stałych fragmentach", "plan na pierwsze 15 minut", "zmiany po przerwie — dwa warianty", "jak wychodzimy spod pressingu"])}.`);
  if (sk) t.push(`🔭 ${kto(sk)} był${sk.plec === "K" ? "a" : ""} na ich ostatnim meczu: ${los.z(["ich „dziesiątka” gra z urazem", "trener rywala zmienia ustawienie po godzinie gry", "rywal słabnie fizycznie w końcówkach"])}.`);
  if (br) t.push(`🧤 ${kto(br)} z bramkarzami: ${los.z(["kto u rywala strzela karne i w który róg", "rożne rywala — zawsze na krótki słupek", "ich napastnik uderza z pierwszej piłki"])}.`);
  if (kier) t.push(`🧺 ${kto(kier)}: ${r.dom ? `zbiórka o ${godz}` : (k.poziom >= 6 ? `zbiórka pod klubem o ${godz}, jedziemy busem i prywatnymi autami — ${los.z(["kto ma wolne miejsce, niech da znać", "paliwo zwraca klub po meczu", "kanapki od pani z bufetu"])}` : `autokar odjeżdża o ${godz}, ${los.z(k.poziom <= 3 ? ["obiad w hotelu po drodze", "makaron i kurczak o 13:00", "posiłek przedmeczowy w zajeździe"] : ["kanapki od pani z bufetu", "obiad w zajeździe po drodze", "banany i woda w autokarze"])}`)}; ${los.z(["dowody osobiste i karty zawodników sprawdzone", "badania wszystkich ważne", "stroje w barwach podstawowych"])}.`);
  const rytual = kit?.smaczki.find((x) => x.kod.startsWith("rytual"));
  if (kit && rytual) t.push(`👕 ${kto(kit)}: ${rytual.kod === "rytual-pilka" ? "„szczęśliwa piłka” w torbie" : rytual.kod === "rytual-kawa" ? "kawa ze starego kubka wypita" : rytual.kod === "rytual-getry" ? "czapka nieprana — seria trwa" : rytual.kod === "rytual-korki" ? "wkręty policzone dwa razy" : "koszulki rozwieszone od jedynki do jedenastki"}.`);
  if (ps) t.push(`🧠 ${kto(ps)}: ${los.z(["trzy oddechy i jedno zdanie na kartce", "minuta ciszy przed wyjściem z szatni", "każdy mówi, co zrobi w pierwszej akcji"])}.`);
  st.odprawaOstatnia = { sezon: s.sezon, kolejka: s.kolejka, tekst: t };
  wpis(s, st, t.slice(0, 3).join(" "));
}

function typyKolejki(s: StanGry, st: StanPersonelu): void {
  const typy = st.osoby.slice(0, 10).map((c) => {
    const l = new Los("typ", c.id, s.sezon, s.kolejka);
    const opt = charakterCzlonka(s, c, s.kluby[s.mojKlub].poziom).humor; // weseli typują odważnie
    return { osobaId: c.id, dom: Math.min(5, Math.floor(l.f() * 2.4 + opt * 1.3)), wyjazd: Math.min(4, Math.floor(l.f() * 2.1)), trafien: 0 };
  });
  st.typyKolejki = { sezon: s.sezon, kolejka: s.kolejka, typy };
}
function rozliczTypera(s: StanGry, st: StanPersonelu): void {
  const tk = st.typyKolejki!; st.typyKolejki = undefined;
  const w = ostatniWynik(s); if (!w || w.kolejka !== tk.kolejka) return;
  // typ zapisany jako [my, oni]
  let najlepszy: CzlonekSztabu | undefined; let ileDokl = 0;
  for (const t of tk.typy) {
    const c = st.osoby.find((o) => o.id === t.osobaId); if (!c) continue;
    const e = st.typer[t.osobaId] ??= { pkt: 0, trafione: 0 };
    const dokl = t.dom === w.moje && t.wyjazd === w.ich;
    const tend = Math.sign(t.dom - t.wyjazd) === Math.sign(w.moje - w.ich);
    if (dokl) { e.pkt += 3; e.trafione++; ileDokl++; najlepszy = c; } else if (tend) e.pkt += 1;
  }
  const los = new Los("typer", s.mojKlub, s.sezon, tk.kolejka);
  if (najlepszy && los.szansa(0.6)) wpis(s, st, `🎯 Typer sztabu: ${kto(najlepszy)} trafił${najlepszy.plec === "K" ? "a" : ""} dokładny wynik (${w.moje}:${w.ich})${ileDokl > 1 ? ` — razem z ${ileDokl === 2 ? "jeszcze jedną osobą" : `${ileDokl - 1} innymi osobami`}` : ""}. ${los.z(["Przegrani stawiają pączki.", "Stawka: kawa dla całego biura.", "Kierownik prowadzi tabelę w zeszycie w kratkę.", "Kto ostatni — myje termosy po meczu."])}`);
  // gąbka i rytuały po meczu
  const gabka = st.osoby.find((o) => o.smaczki.some((x) => x.kod === "gabka"));
  if (gabka && los.szansa(0.25)) wpis(s, st, `🧽 ${kto(gabka)} i „magiczna gąbka” znów w akcji — ${los.z(["zawodnik po faulu zwijał się z bólu, po gąbce wstał i dograł do końca", "sędzia tylko pokręcił głową, gdy kolejny „ciężko kontuzjowany” wstał po zimnej wodzie", "kibice nagrodzili wbiegnięcie z wiadrem brawami"])}.`);
  const kit = st.osoby.find((o) => o.rola === "kitman" && o.smaczki.some((x) => x.kod === "rytual-getry"));
  if (kit && w.moje < w.ich) { if (los.szansa(0.5)) wpis(s, st, `🧢 Seria przerwana — ${kto(kit)} oddał czapkę do prania. Pierwszy raz od ${st.pamiec.czapka ? `${st.pamiec.czapka} kolejek` : "dawna"}.`); st.pamiec.czapka = 0; }
  else if (kit) st.pamiec.czapka = (st.pamiec.czapka ?? 0) + 1;
}

/** Spór lekarza z trenerem: ważny zawodnik w etapie „pełny trening” przed meczem — lekarz chce czekać, trener go potrzebuje. */
function sporOPowrot(s: StanGry, st: StanPersonelu): void {
  const lek = pierwszy(st, "lekarz") ?? pierwszy(st, "fizjo");
  if (!lek || st.decyzje.some((d) => d.kod === "sporPowrot")) return;
  const k = s.kluby[s.mojKlub];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  const sr = kadra.reduce((a, z) => a + z.umiej, 0) / Math.max(1, kadra.length);
  for (const z of kadra) {
    if (!z.uraz || z.umiej < sr + 3) continue;
    const e = etapUrazu(s, z); if (!e || e.etap !== "pełny trening" || e.dni < 3 || e.dni > 12) continue;
    if (st.pamiec[`spor:${z.id}`] === z.uraz.od) continue;
    st.pamiec[`spor:${z.id}`] = z.uraz.od;
    const ostr = lek.atr.ostr ?? lek.atr.reh ?? 10;
    const d: DecyzjaSztabu = {
      id: `spor:${z.id}:${z.uraz.od}`, kod: "sporPowrot", tytul: `Spór o powrót: ${imieINazwisko(z)}`,
      tekst: `${kto(lek)} (${roli(lek)}): „${z.nazwisko} trenuje już z grupą, ale ${ostr >= 13 ? "tkanka potrzebuje jeszcze " + e.dni + " dni. Jak wejdzie teraz, wróci do gabinetu na miesiąc" : "wolał" + (lek.plec === "K" ? "abym" : "bym") + " poczekać jeszcze kilka dni"}”. Zawodnik chce grać, a Ty potrzebujesz go w najbliższym meczu.`,
      opcje: [
        { kod: "czekaj", tekst: "Słucham lekarza — czekamy", skutek: `${z.nazwisko} wraca zgodnie z planem (za ${e.dni} dni)` },
        { kod: "gra", tekst: "Wystawiam — biorę to na siebie", skutek: "zawodnik dostępny od jutra, ale wyraźnie większe ryzyko nawrotu; lekarz urażony" },
      ],
      domyslna: "czekaj", doDnia: (s.licznikDni ?? 0) + 2, dane: { zawodnik: z.id, lekarz: lek.id },
    };
    st.decyzje.push(d);
    wpis(s, st, `🩺 ${d.tytul} — decyzja w Sztab → Sprawy.`, true);
    return;
  }
}
function nawroty(s: StanGry, st: StanPersonelu): void {
  const dzis = dzisNr(s);
  for (const kl of Object.keys(st.pamiec)) {
    if (!kl.startsWith("nawrot:")) continue;
    const id = kl.slice(7), od = st.pamiec[kl];
    const z = s.zawodnicy[id];
    if (!z || dzis - od > 21) { delete st.pamiec[kl]; continue; }
    if (z.uraz) continue;
    if (new Los("nawrot", id, dzis).szansa(0.035)) {
      delete st.pamiec[kl];
      nadajUraz(s, z, "nawrót urazu po przyspieszonym powrocie", 14 + new Los("nawrot-d", id).int(0, 21));
      const lek = pierwszy(st, "lekarz") ?? pierwszy(st, "fizjo");
      wpis(s, st, `🚑 ${imieINazwisko(z)} — nawrót urazu po przyspieszonym powrocie.${lek ? ` ${kto(lek)} nic nie mówi, ale wszyscy wiedzą, co myśli.` : ""}`, true);
      if (lek) lek.relacjaTrener = Math.max(0, lek.relacjaTrener - 5);
    }
  }
}

/** Odpowiedź na decyzję sztabu. */
export function odpowiedzSztabu(s: StanGry, id: string, opcja: string): string | null {
  const st = stanPersonelu(s);
  const d = st.decyzje.find((x) => x.id === id); if (!d) return "Decyzja nieaktualna.";
  st.decyzje = st.decyzje.filter((x) => x !== d);
  const k = s.kluby[s.mojKlub];
  const osoba = (kl: string) => st.osoby.find((o) => o.id === String(d.dane[kl]));
  if (d.kod === "sporPowrot") {
    const z = s.zawodnicy[String(d.dane.zawodnik)], lek = osoba("lekarz");
    if (opcja === "gra" && z?.uraz) {
      const dzis = dzisNr(s);
      z.uraz.do = dzis + 1; z.kontuzja = 1; z.uraz.kol = 1;
      st.pamiec[`nawrot:${z.id}`] = dzis + 1;
      if (lek) { lek.relacjaTrener = Math.max(0, lek.relacjaTrener - 15); lek.zadowolenie = Math.max(0, lek.zadowolenie - 10); }
      wpis(s, st, `⚠️ ${imieINazwisko(z)} wraca szybciej, wbrew opinii ${lek ? kto(lek) : "sztabu medycznego"}. Ryzyko nawrotu przez 3 tygodnie.`, true);
    } else if (z && lek) { lek.relacjaTrener = Math.min(100, lek.relacjaTrener + 6); wpis(s, st, `🩺 Czekamy na ${z.nazwisko} — ${kto(lek)} docenia zaufanie.`); }
  } else if (d.kod === "kuszenie") {
    const c = osoba("osoba"); if (!c) return null;
    const ofer = Number(d.dane.pensja);
    if (opcja === "podwyzka") {
      const nowa = Math.round((ofer * 0.95) / 10) * 10;
      c.pensja = nowa; c.zadowolenie = Math.min(100, c.zadowolenie + 15); c.relacjaTrener = Math.min(100, c.relacjaTrener + 8); c.kuszony = undefined;
      c.umowaDo = Math.max(c.umowaDo ?? s.sezon, s.sezon) + 1;
      if (c.rdzen && k.sztab?.[c.rdzen]) { k.sztab[c.rdzen]!.pensja = nowa; k.sztab[c.rdzen]!.kontraktDo = c.umowaDo; }
      wpis(s, st, `🤝 ${kto(c)} zostaje — podwyżka do ${nowa.toLocaleString("pl")} zł/tydz. i umowa o rok dłuższa. ${d.dane.klub} musi szukać gdzie indziej.`, true);
    } else if (opcja === "pusc") {
      const komp = Math.round(c.pensja * 12);
      k.kasa += komp;
      st.osoby = st.osoby.filter((o) => o !== c); st.pamiec[`out:${c.id}`] = s.sezon;
      if (c.rdzen && k.sztab?.[c.rdzen]?.id === c.id) delete k.sztab[c.rdzen];
      wpis(s, st, `👋 ${kto(c)} przechodzi do ${dopKlubu(String(d.dane.klub))} (${d.dane.liga}). Klub dostaje ${komp.toLocaleString("pl")} zł rekompensaty. Pora szukać następcy (Sztab → Rynek).`, true);
    } else {
      const ch = charakterCzlonka(s, c, k.poziom);
      if (new Los("kusz-dec", c.id, s.sezon).szansa(0.35 + ch.lojalnosc * 0.5)) { c.kuszony = undefined; c.zadowolenie = Math.max(0, c.zadowolenie - 6); wpis(s, st, `${kto(c)} odrzucił${c.plec === "K" ? "a" : ""} ofertę ${d.dane.klub} — „tu mam niedokończoną robotę”. Ale zapamięta, że klub nie walczył.`); }
      else { st.osoby = st.osoby.filter((o) => o !== c); st.pamiec[`out:${c.id}`] = s.sezon; if (c.rdzen && k.sztab?.[c.rdzen]?.id === c.id) delete k.sztab[c.rdzen]; wpis(s, st, `👋 ${kto(c)} odchodzi do ${dopKlubu(String(d.dane.klub))} — bez walki klubu nie było powodu zostać.`, true); }
    }
  } else if (d.kod === "konflikt") {
    const a = osoba("a"), b = osoba("b"); if (!a || !b) return null;
    if (opcja === "a") { a.zadowolenie = Math.min(100, a.zadowolenie + 8); b.zadowolenie = Math.max(0, b.zadowolenie - 14); b.relacjaTrener = Math.max(0, b.relacjaTrener - 8); }
    else if (opcja === "b") { b.zadowolenie = Math.min(100, b.zadowolenie + 8); a.zadowolenie = Math.max(0, a.zadowolenie - 14); a.relacjaTrener = Math.max(0, a.relacjaTrener - 8); }
    else { a.zadowolenie = Math.max(0, a.zadowolenie - 3); b.zadowolenie = Math.max(0, b.zadowolenie - 3); a.relacjaTrener = Math.min(100, a.relacjaTrener + 3); b.relacjaTrener = Math.min(100, b.relacjaTrener + 3); }
    wpis(s, st, opcja === "m" ? `☕ Mediacja przy kawie: ${a.nazwisko} i ${b.nazwisko} podali sobie ręce. Na razie.` : `⚖️ Rozstrzygnąłeś spór w sztabie na korzyść: ${opcja === "a" ? kto(a) : kto(b)}.`);
  } else if (d.kod === "zTrenerem") {
    if (opcja === "tak") {
      const o = JSON.parse(String(d.dane.osoba)) as CzlonekSztabu;
      const obecny = st.osoby.find((x) => x.rola === o.rola);
      if (obecny) { k.kasa -= odprawa(s, obecny); st.osoby = st.osoby.filter((x) => x !== obecny); st.pamiec[`out:${obecny.id}`] = s.sezon; if (obecny.rdzen && k.sztab?.[obecny.rdzen]) delete k.sztab[obecny.rdzen]; }
      const c: CzlonekSztabu = { ...o, zTrenerem: true, od: s.sezon, relacjaTrener: Math.max(80, o.relacjaTrener), umowaDo: s.sezon + 1, smaczki: [...o.smaczki.filter((x) => x.kod !== "zTrenerem"), { kod: "zTrenerem", opis: "Przyszedł razem z Tobą z poprzedniego klubu — Twój zaufany człowiek." }] };
      const rd = ({ asystent: "asystent", bramkarzy: "bramkarzy", kondycja: "kondycja", analityk: "analityk" } as const)[o.rola as "asystent"];
      if (rd) { c.rdzen = rd; k.sztab ??= {}; k.sztab[rd] = { id: c.id, dna: c.dna, imie: c.imie, nazwisko: c.nazwisko, rola: rd, poziom: poziomZAtr(c.atr), pensja: c.pensja, wiek: c.wiek, kontraktTyp: "zawodowy", kontraktDo: c.umowaDo }; }
      st.osoby.push(c);
      wpis(s, st, `🤝 ${kto(c)} przechodzi z Tobą do ${dopKlubu(k.nazwa)}${obecny ? ` — ${kto(obecny)} odchodzi z odprawą` : ""}.`, true);
    }
  } else if (d.kod === "figurant") {
    if (opcja === "tak") { const c = osoba("osoba"); if (c) { st.figurant = c.id; wpis(s, st, `📝 W protokołach jako pierwszy trener: ${kto(c)}.`); } }
  } else if (d.kod === "staz" || d.kod === "wnuk" || d.kod === "awansAkad") {
    odpowiedzRozbudowy(s, st, d, opcja);
  } else if (d.kod === "podwyzka") {
    const c = osoba("osoba"); if (!c) return null;
    if (opcja === "tak") { const n = Math.round((c.pensja * 1.15) / 10) * 10; c.pensja = n; c.zadowolenie = Math.min(100, c.zadowolenie + 18); if (c.rdzen && k.sztab?.[c.rdzen]) k.sztab[c.rdzen]!.pensja = n; wpis(s, st, `💰 ${kto(c)} dostaje podwyżkę do ${n.toLocaleString("pl")} zł/tydz.`); }
    else { c.zadowolenie = Math.max(0, c.zadowolenie - 10); }
  }
  przelicz(s, st);
  return null;
}

function tydzien(s: StanGry, st: StanPersonelu, los: Los): void {
  const k = s.kluby[s.mojKlub];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  const forma = (() => { const h = s.ligi[k.poziom - 1]?.wyniki ?? []; let pkt = 0, n = 0; for (let i = Math.max(0, s.kolejka - 4); i < s.kolejka; i++) { const w = h[i]?.find((x) => x.dom === k.id || x.gosc === k.id); if (!w) continue; const dom = w.dom === k.id; const a = dom ? w.gd : w.gg, b = dom ? w.gg : w.gd; pkt += a > b ? 3 : a === b ? 1 : 0; n++; } return n ? pkt / n : 1.4; })();
  // zadowolenie: wyniki, relacja z trenerem, kursy, obciążenie (funkcje łączone)
  for (const c of st.osoby) {
    const d = (forma - 1.4) * 1.2 + (c.relacjaTrener - 50) / 40 - (c.funkcje?.length ?? 0) * 0.6 + (c.kurs ? 0.5 : 0);
    c.zadowolenie = Math.max(0, Math.min(100, Math.round(c.zadowolenie + d)));
    c.relacjaTrener = Math.max(0, Math.min(100, c.relacjaTrener + (c.zadowolenie > 70 ? 0.5 : c.zadowolenie < 30 ? -1 : 0)));
  }
  // zadania: rozmowy z zawodnikami (morale niezadowolonych), porządek w szatni
  const rozm = st.osoby.find((o) => (o.rola === "asystent" || o.rola === "asystent2" || o.rola === "psycholog") && (o.zadanie === "rozmowy" || o.zadanie === "indywidualne"));
  if (rozm) for (const z of kadra) if (z.morale < 45) z.morale = Math.min(100, z.morale + 0.4 + jakosc(rozm) * 0.15);
  // doszkalanie trenerów: szkolenia uzupełniające ZPN/PZPN — punkty wg Konwencji Trenerskiej PZPN 2025 (zał. 4, ta sama tabela
  // co u menedżera: trenerProfil.FORMY_DOSZKALANIA); 15 pkt w cyklu → przedłużenie licencji
  for (const c of st.osoby) if (DEF[c.rola].trener && c.licencjaOd != null && (c.kw ?? 0) > 0 /* łowca N18: bez uprawnień — nie ma czego przedłużać */ && new Los("doszk", c.id, s.sezon, s.licznikDni).szansa(0.08)) {
    const h = FORMY_DOSZKALANIA[new Los("doszk-h", c.id, s.licznikDni).z(["konferencja", "konferencja", "warsztaty", "konferencjaOnline", "webinar", "kursokonferencja"] as FormaDoszkalania[])].pkt;
    c.doszkalanie = (c.doszkalanie ?? 0) + h; k.kasa -= 150 + (6 - k.poziom) * 40;
    if (c.doszkalanie >= 15 && s.sezon >= (c.licencjaOd ?? s.sezon) + 2) { c.licencjaOd = s.sezon; c.doszkalanie = 0; wpis(s, st, `🪪 ${kto(c)} zaliczył${c.plec === "K" ? "a" : ""} doszkalanie (15 pkt szkoleń uzupełniających) — licencja ${nazwaKw(c.rola, c.kw)} przedłużona na 3 lata.`); }
  }
  // asystent kuszony przez inny klub
  if (!st.decyzje.some((d) => d.kod === "kuszenie") && los.szansa(0.04)) {
    const kand = st.osoby.filter((o) => ["asystent", "asystent2", "bramkarzy", "kondycja", "analityk", "fizjo", "szefSkautingu"].includes(o.rola) && jakosc(o) >= 3 && !o.kuszony);
    const c = kand.length ? los.z(kand) : undefined;
    const wyzsze = Object.values(s.kluby).filter((x) => x.id !== k.id && x.poziom <= k.poziom && x.poziom >= Math.max(1, k.poziom - 2));
    if (c && wyzsze.length) {
      const kl = los.z(wyzsze);
      const pensja = Math.round((c.pensja * (1.25 + los.f() * 0.5) + 200) / 10) * 10;
      c.kuszony = { klub: kl.nazwa, liga: s.ligi[kl.poziom - 1]?.nazwa ?? "", pensja, do: (s.licznikDni ?? 0) + 6 };
      st.decyzje.push({
        id: `kusz:${c.id}:${s.licznikDni}`, kod: "kuszenie", tytul: `${kto(c)} kuszony przez ${kl.nazwa}`,
        tekst: `${kl.nazwa} (${c.kuszony.liga}) proponuje ${kto(c)} (${roli(c)}) ${pensja.toLocaleString("pl")} zł tygodniowo${kl.poziom < k.poziom ? " i pracę szczebel wyżej" : ""}. ${c.plec === "K" ? "Ona" : "On"} przyszedł${c.plec === "K" ? "a" : ""} z tym do Ciebie — czeka na Twój ruch.`,
        opcje: [
          { kod: "podwyzka", tekst: "Walczę: podwyżka i dłuższa umowa", skutek: `ok. ${Math.round(pensja * 0.95).toLocaleString("pl")} zł/tydz.` },
          { kod: "pusc", tekst: "Puszczam za rekompensatę", skutek: "odchodzi, klub dostaje rekompensatę" },
          { kod: "nic", tekst: "Nie reaguję", skutek: "zależy od lojalności — może zostać, może odejść" },
        ],
        domyslna: "nic", doDnia: (s.licznikDni ?? 0) + 6, dane: { osoba: c.id, klub: kl.nazwa, liga: c.kuszony.liga, pensja },
      });
      wpis(s, st, `📞 ${kto(c)} dostał${c.plec === "K" ? "a" : ""} ofertę ${zKlubu(kl.nazwa)} — decyzja w Sztab → Sprawy.`, true);
    }
  }
  // konflikty w sztabie (z charakterów)
  if (!st.decyzje.some((d) => d.kod === "konflikt") && st.osoby.length >= 3 && los.szansa(0.035)) {
    const PARY: [string, string, string][] = [
      ["kondycja", "fizjo", "o obciążenia — jeden chce dociskać, drugi chroni mięśnie"], ["asystent", "analityk", "o to, czy rywal gra wysokim pressingiem"],
      ["kierownik", "kitman", "o klucze do magazynu i komplety getrów"], ["lekarz", "kondycja", "o termin powrotu kontuzjowanych do treningu z piłką"],
      ["asystent", "asystent2", "o skład na sparing"], ["greenkeeper", "kondycja", "o trening na głównej płycie w deszczu"], ["rzecznik", "kierownik", "o zdjęcia z szatni w mediach klubu"],
      ["dietetyk", "kitman", "o słodycze w autokarze"], ["szefSkautingu", "dyrektorSportowy", "o kandydata na lewą obronę"], ["bramkarzy", "asystent", "o to, kto broni w pucharze"],
    ];
    const ok = PARY.map(([a, b, o]) => ({ a: pierwszy(st, a as CzlonekSztabu["rola"]), b: pierwszy(st, b as CzlonekSztabu["rola"]), o })).filter((p) => p.a && p.b && p.a !== p.b);
    if (ok.length) {
      const p = los.z(ok); const a = p.a!, b = p.b!;
      const cha = charakterCzlonka(s, a, k.poziom), chb = charakterCzlonka(s, b, k.poziom);
      if (cha.temperament + chb.temperament - cha.ugodowosc - chb.ugodowosc > -0.6) {
        st.decyzje.push({
          id: `konf:${a.id}:${b.id}:${s.licznikDni}`, kod: "konflikt", tytul: `Spór w sztabie: ${a.nazwisko} – ${b.nazwisko}`,
          tekst: `${kto(a)} (${roli(a)}) i ${kto(b)} (${roli(b)}) pokłócili się ${p.o}. ${cha.temperament > 0.6 || chb.temperament > 0.6 ? "Trzasnęły drzwi od gabinetu." : "Na razie tylko chłodne „dzień dobry”."}`,
          opcje: [{ kod: "a", tekst: `Racja: ${a.nazwisko}`, skutek: `${b.nazwisko} urażony` }, { kod: "b", tekst: `Racja: ${b.nazwisko}`, skutek: `${a.nazwisko} urażony` }, { kod: "m", tekst: "Mediacja przy kawie", skutek: "obaj trochę niezadowoleni, ale szanują trenera" }],
          domyslna: "m", doDnia: (s.licznikDni ?? 0) + 5, dane: { a: a.id, b: b.id },
        });
        wpis(s, st, `💢 Spór w sztabie: ${a.nazwisko} – ${b.nazwisko}. Decyzja w Sztab → Sprawy.`);
      }
    }
  }
  // niezadowolony prosi o podwyżkę
  const biedny = st.osoby.find((o) => o.zadowolenie < 28 && o.forma !== "spolecznie" && !st.decyzje.some((d) => d.dane.osoba === o.id) && (s.licznikDni ?? 0) - (st.pamiec[`podw:${o.id}`] ?? -999) > 90);
  if (biedny && los.szansa(0.3)) {
    st.pamiec[`podw:${biedny.id}`] = s.licznikDni ?? 0; // ta sama osoba prosi najwyżej raz na ~3 miesiące
    st.decyzje.push({ id: `podw:${biedny.id}:${s.licznikDni}`, kod: "podwyzka", tytul: `${kto(biedny)} prosi o rozmowę`, tekst: `${kto(biedny)} (${roli(biedny)}) jest niezadowolon${biedny.plec === "K" ? "a" : "y"} i prosi o podwyżkę o 15%. Bez niej zaczyna rozglądać się za inną pracą.`, opcje: [{ kod: "tak", tekst: "Daję podwyżkę", skutek: "+15% pensji" }, { kod: "nie", tekst: "Nie stać nas", skutek: "spadek zadowolenia" }], domyslna: "nie", doDnia: (s.licznikDni ?? 0) + 5, dane: { osoba: biedny.id } });
  }
  // figurant: ryzyko kontroli Komisji
  if (st.figurant) {
    const ma = RANGA[s.trenerLicencja ?? "C"] ?? 0;
    if (ma >= RANGA[wymaganaTrenera(s)]) { st.figurant = undefined; wpis(s, st, "📝 Masz już wymaganą licencję — w protokołach znów figurujesz jako pierwszy trener."); }
    else if (los.szansa(0.02)) {
      const kara = [30000, 15000, 8000, 4000, 2000, 1000, 600, 400, 300][Math.min(8, k.poziom - 1)];
      k.kasa -= kara; st.figurant = undefined;
      wpis(s, st, `⚖️ Komisja ustaliła, że faktycznie prowadzisz zespół bez wymaganej licencji, a w protokole wpisywano asystenta — kara ${kara.toLocaleString("pl")} zł. Zapisz się na kurs (Sztab → Licencja).`, true);
    }
  } else {
    const ma = RANGA[s.trenerLicencja ?? "C"] ?? 0;
    const kandydaci = zLicencjaPierwszego(s, st);
    if (ma < RANGA[wymaganaTrenera(s)] && !s.kursLicencji && kandydaci.length && !st.decyzje.some((d) => d.kod === "figurant") && st.pamiec.figurantSezon !== s.sezon) {
      st.pamiec.figurantSezon = s.sezon;
      const c = kandydaci[0];
      st.decyzje.push({ id: `fig:${s.sezon}`, kod: "figurant", tytul: "Trener w protokole?", tekst: `Liga wymaga licencji UEFA ${wymaganaTrenera(s) === "PRO" ? "Pro" : wymaganaTrenera(s)}, a Ty jej nie masz. ${kto(c)} (${nazwaKw(c.rola, c.kw)}) może figurować w protokołach jako pierwszy trener. To częsta praktyka, ale Komisja potrafi to wykryć — wtedy kara.`, opcje: [{ kod: "tak", tekst: `Wpisujemy ${c.nazwisko}`, skutek: "bez kar za brak licencji, ryzyko kontroli" }, { kod: "nie", tekst: "Nie — zapiszę się na kurs", skutek: "kary Komisji do czasu kursu" }], domyslna: "nie", doDnia: (s.licznikDni ?? 0) + 7, dane: { osoba: c.id } });
    }
  }
  // gospodarz w mediach — rzecznik gasi pożar (smaczek)
  const rz = pierwszy(st, "rzecznik");
  if (rz && los.szansa(0.05)) wpis(s, st, `🎙 ${kto(rz)}: ${los.z(["sprostowanie do lokalnego portalu w sprawie „konfliktu w szatni” — wywiad z kapitanem zamknął temat", "zdjęcie z treningu z drona zebrało rekordowe zasięgi w mediach klubu", "zawodnik wrzucił za dużo do sieci — rozmowa i usunięty wpis w 20 minut", "przygotował(a) dzień otwarty dla dzieci z okolicznych szkół"])}.`);
}

/** Kontrola kryteriów personalnych licencji (raz w sezonie) — kara za braki kat. A/B. */
function kontrolaLicencyjna(s: StanGry, st: StanPersonelu): void {
  st.kontrolaSezon = s.sezon;
  const k = s.kluby[s.mojKlub];
  let kara = 0; const opisy: string[] = [];
  for (const w of wymogiPersonelu(k.poziom)) {
    if (w.kat === "C") continue;
    const kand = st.osoby.filter((o) => o.rola === w.rola || (w.zamienniki ?? []).includes(o.rola) || o.funkcje?.includes(w.rola));
    if (kand.some((o) => o.kw >= w.minKw && licencjaWazna(o, s.sezon))) continue;
    kara += karaPersonelu(k.poziom, w.kat); opisy.push(w.opis);
  }
  if (!opisy.length) return;
  k.kasa -= kara;
  wpis(s, st, `📑 Kontrola kryteriów personalnych: brak — ${opisy.join("; ")}. ${kara ? `Kara ${kara.toLocaleString("pl")} zł. ` : ""}Uzupełnij personel (Sztab → Rynek), inaczej przy procedurze licencyjnej grozi nadzór.`, true);
}
export { kontekstKlubu };
