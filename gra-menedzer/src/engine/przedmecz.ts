// Przed meczem: szatnia (przebranie, rozmowy zawodników), rozgrzewka na boisku i ostatnie słowa trenera.
// Wszystko wpływa na mecz: mowa → motywacja na cały mecz, rozgrzewka → kondycja, „wejście w mecz" i ryzyko urazu.
import { los, losInt, szansa, wybierz } from "./losuj";
import type { MeczLive } from "./meczNaZywo";
import { opaskaNaBoisku } from "./kapitanowie";
import type { StanGry, Zawodnik } from "./types";
import { jezykZawodnika, PO_JEZYKU, polski, rozumienie, type Kat } from "./jezyki";
import { imieINazwisko } from "./odmiana";
import { czKlubu } from "./audyt2026/rodzaj";
import { przemowaTrenera, reakcjaSzatni } from "./generatorRozmow/przemowy"; // łatka 2.0.1: mowa i reakcje z generatora rozmów (oba tryby)
import { tekstRozmowy } from "./generatorRozmow/rejestr";
import { tekstZnany, zapamietajTekst } from "./generatorRozmow/unikat"; // G21 (2.1.27): ślad zdań osoby z poprzedniego meczu
import { kontrolaOchraniaczy } from "./kompletMeczowy/kontrolaOchraniaczy"; // łatka 1.4: kontrola ochraniaczy przed meczem

export type MowaPrzed = "motywacja" | "spokoj" | "taktyka" | "kibice" | "presja" | "kapitan";
export type Rozgrzewka = "lekka" | "normalna" | "intensywna";
/** Kwestia w szatni: `id` zawodnika albo "trener" / "asystent" / "kitman". */
export interface Kwestia { id: string; tekst: string; kat?: Kat }

export const ROZGRZEWKI: Record<Rozgrzewka, { nazwa: string; ikona: string; opis: string }> = {
  lekka: { nazwa: "Lekka", ikona: "🚶", opis: "Trucht, rozciąganie, kilka podań. Oszczędza siły (−1% kondycji), ale drużyna wolniej wchodzi w mecz (pierwsze 15 min słabiej)." },
  normalna: { nazwa: "Normalna", ikona: "🏃", opis: "Klasyczne 25 minut: rozruch, dziadek, podania w parach, sprinty, strzały na bramkarza (−2% kondycji)." },
  intensywna: { nazwa: "Intensywna", ikona: "⚡", opis: "Wysokie tempo, sprinty i gierka. Mocne wejście w mecz (pierwsze 15 min lepiej), ale −4% kondycji i ryzyko naciągnięcia mięśnia." },
};

export const MOWY_PRZED: Record<MowaPrzed, { nazwa: string; ikona: string; opis: string }> = {
  motywacja: { nazwa: "Zostawcie serce na boisku", ikona: "🔥", opis: "Mowa motywacyjna. Najlepiej działa, gdy jesteście underdogiem." },
  spokoj: { nazwa: "Spokojnie, róbmy swoje", ikona: "🧘", opis: "Zdejmuje presję. Dobra, gdy jesteście faworytem albo w drużynie są nerwowi." },
  taktyka: { nazwa: "Ostatnie wskazówki taktyczne", ikona: "📋", opis: "Przypomnienie planu na mecz — pewny, umiarkowany efekt." },
  kibice: { nazwa: "Grajcie dla kibiców", ikona: "📣", opis: "Najmocniej u siebie i w derbach, na wyjeździe słabiej." },
  presja: { nazwa: "Dziś nie ma wymówek", ikona: "😤", opis: "Ostra mowa. Przy wysokim morale nakręca, przy niskim — może zdołować." },
  kapitan: { nazwa: "Niech mówi kapitan", ikona: "©️", opis: "Głos oddajesz kapitanowi — efekt zależy od jego przywództwa." },
};

const nzw = (s: StanGry, id?: string) => (id && s.zawodnicy[id] ? s.zawodnicy[id].nazwisko : "");
const moj = (m: MeczLive) => (m.moja === "dom" ? m.dom : m.gosc);
const rywal = (m: MeczLive) => (m.moja === "dom" ? m.gosc : m.dom);

/** Kontekst meczu: faworyt (renoma), derby, puchar, u siebie, pogoda. */
function kontekst(s: StanGry, m: MeczLive) {
  const ja = s.kluby[moj(m).klubId], on = s.kluby[rywal(m).klubId];
  const roznica = (ja.renoma ?? 0.5) - (on.renoma ?? 0.5);
  return { ja, on, faworyt: roznica > 0.12, underdog: roznica < -0.12, uSiebie: m.moja === "dom", puchar: !!m.puchar };
}

/** G21 (2.1.26): stałe kwestie szatni (kitman, asystent, kapitan, bramkarz…) — wariant kolejny w każdym meczu, przesunięty o osobę.
 *  Dotąd te same osoby mówiły co tydzień to samo zdanie słowo w słowo (pomiar: scripts/glosy/glosy_scen.ts). Bez losowania. */
const nrMeczu = (s: StanGry, m: MeczLive) => s.sezon * 64 + s.kolejka + (m.puchar ? 32 : 0);
const hasz = (t: string) => { let h = 0; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0; return h >>> 0; };
const rot = <T>(s: StanGry, m: MeczLive, kto: string, w: T[]): T => w[(nrMeczu(s, m) + hasz(kto)) % w.length];

/** Rozmowy w szatni (przebranie przed rozgrzewką albo tuż przed wyjściem). */
export function rozmowySzatni(s: StanGry, m: MeczLive, etap: "przebranie" | "wyjscie", opcje?: { derby?: boolean; deszcz?: boolean }): Kwestia[] {
  const k = kontekst(s, m);
  const xi = moj(m).naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const law = moj(m).lawka.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const kap = s.zawodnicy[moj(m).opaska ?? opaskaNaBoisku(s, moj(m).klubId, moj(m).naBoisku) ?? ""] ?? [...xi].sort((a, b) => (b.atrybuty?.prz ?? b.umiej) - (a.atrybuty?.prz ?? a.umiej))[0]; // opaska: hierarchia kapitanów (engine/kapitanowie)
  const br = xi.find((z) => z.poz === "BR");
  const mlody = [...xi, ...law].filter((z) => z.wiek <= 20).sort((a, b) => a.wiek - b.wiek)[0];
  const weteran = [...xi].filter((z) => z.wiek >= 30 || z.cechy?.includes("weteran")).sort((a, b) => b.wiek - a.wiek)[0];
  const snajper = [...xi].filter((z) => z.poz === "NAP" || z.poz === "POM").sort((a, b) => b.gole - a.gole)[0];
  const nerwowy = xi.find((z) => z.cechy?.includes("nerwowy"));
  const lawkowy = law.find((z) => z.poz !== "BR" && z.umiej >= (xi.reduce((a, z) => a + z.umiej, 0) / Math.max(1, xi.length)) - 2);
  const gwiazdaRywala = rywal(m).naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => (b!.gole * 2 + b!.umiej / 10) - (a!.gole * 2 + a!.umiej / 10))[0];
  const out: Kwestia[] = [];
  const dodaj = (z: Zawodnik | undefined | string, tekst: string) => { if (!z) return; out.push({ id: typeof z === "string" ? z : z.id, tekst }); };
  if (etap === "przebranie") {
    const W = <T>(kto: string, w: T[]) => rot(s, m, kto, w);
    dodaj("kitman", W("kitman", ["Stroje wiszą, getry poukładane, korki wyczyszczone. Kto nie ma kompletu, ręka w górę!", "Panowie, koszulki meczowe na haczykach. Treningowe zostawiacie w koszu, nie na podłodze!", "Sprzęt gotowy: komplety na haczykach, bidony napełnione. Brakuje czegoś — mówcie teraz, nie na rozgrzewce!"]));
    if (nerwowy) { const [pyt, odp] = W(`nerw|${nerwowy.id}`, [["Kto widział moje getry?! Kitman!", "Wiszą na twoim haczyku. Jak co tydzień."], ["Gdzie są moje nagolenniki? Przed chwilą tu leżały…", "W twojej torbie, w bocznej kieszeni. Sprawdzałem przed wyjazdem."], ["Kitman, nie mogę znaleźć korków! Kto je przestawił?", "Pod twoją ławką, wyczyszczone. Tam, gdzie zawsze."]]); dodaj(nerwowy, pyt); dodaj("kitman", odp); }
    if (opcje?.deszcz) dodaj(br ?? kap, W(`deszcz|${(br ?? kap)?.id}`, ["Murawa mokra — wkręcane korki dziś, panowie. Piłka będzie śliska.", "Pada od rana — korki wkręcane, a przy podaniach po ziemi piłka przyspieszy.", "Mokro jak w basenie. Wkręty w korki i uwaga na odbicia przed bramką."]));
    if (mlody) dodaj(mlody, W(`mlody|${mlody.id}`, ["Ale mam motyle w brzuchu… pełne trybuny dziś?", "Pierwszy raz w tej koszulce w takim meczu. Ręce mi się trzęsą.", "Rodzina siedzi na trybunie. Nie mogę ich dziś zawieść."]));
    if (mlody && weteran && weteran.id !== mlody.id) dodaj(weteran, W(`weteran|${weteran.id}`, ["Spokojnie, młody. Pierwsze podanie do najbliższego i od razu wejdziesz w mecz.", "Oddychaj, młody. Pierwszy kontakt prosto, bez fajerwerków — reszta przyjdzie sama.", "Młody, każdy z nas kiedyś tak miał. Graj swoje, my cię asekurujemy."]));
    if (gwiazdaRywala) { const n = gwiazdaRywala.nazwisko; dodaj(kap, W(`gwiazda|${kap?.id}`, [`Uważajmy na ich ${n}. Ostatnio strzela jak na zawołanie — nie dajemy mu się obrócić.`, `${n} to ich największa broń. Blisko przy nim, zero miejsca na przyjęcie.`, `Ich ${n} czeka na jeden nasz błąd. Jak dostanie piłkę — od razu podwajamy.`])); }
    if (snajper && snajper.gole > 0) dodaj(snajper, W(`snajper|${snajper.id}`, ["Dajcie mi dziś jedną piłkę w szesnastkę, resztę zrobię sam.", "Ktoś dziś stawia pizzę po meczu?", "Czuję dziś bramkę. Szukajcie mnie przy dalszym słupku."]));
    if (snajper) dodaj(wybierz(xi.filter((z) => z.id !== snajper.id)) ?? kap, W("stawia", ["Stawia ten, kto strzeli! Czyli pewnie ty…", "Ty strzelasz, ty stawiasz — taka zasada.", "Jak trafisz, to zamawiamy podwójną porcję."]));
    if (opcje?.derby) dodaj(weteran ?? kap, W(`derby|${(weteran ?? kap)?.id}`, ["To są derby, panowie. Tego się nie przegrywa — całe miasto na to patrzy.", "Derby gra się dla ludzi z tego miasta. Oni będą to pamiętać latami.", "W derbach forma się nie liczy. Liczy się, kto bardziej chce."]));
    if (k.puchar) dodaj(kap, W(`puchar|${kap?.id}`, ["Puchar rządzi się swoimi prawami. Dziś nie ma jutra — wygrany idzie dalej.", "W pucharze nie ma rewanżu. Jeden mecz, jedna szansa.", "Przegrany odpada, proste. Dziś gramy jak o wszystko."]));
    if (lawkowy) dodaj(lawkowy, W(`lawka|${lawkowy.id}`, ["Znowu ławka… Nic, będę gotowy, jak trener zawoła.", "Dziś zaczynam z ławki. Trudno — wejdę i pokażę, że na więcej zasługuję.", "Ławka, ale rozgrzewam się jak do pierwszego składu. Każda minuta się liczy."]));
    const nowy = [...xi, ...law].find((z) => polski(z) < 25);
    if (nowy) {
      const polak = xi.find((z) => polski(z) >= 100 && z.id !== nowy.id);
      dodaj("kitman", `(kitman pokazuje ${nowy.nazwisko} na migi, gdzie wisi jego koszulka z numerem ${nowy.numer ?? ""})`);
      if (polak) dodaj(polak, W(`polak|${polak.id}`, [`${nowy.imie}, ready? Gotowy? No, gotowy… ready!`, `${nowy.imie}, all good? Wszystko dobrze? No… all good?`, `${nowy.imie}, come on, together! Razem, rozumiesz? Razem!`]));
      out.push({ id: nowy.id, tekst: W(`gotowy|${nowy.id}`, ["Jestem gotowy, trenerze!", "Gotowy do gry, trenerze!", "Jestem gotów. Możemy zaczynać!"]), kat: "gotowy" });
    }
    const uczy = [...xi, ...law].find((z) => polski(z) >= 25 && polski(z) < 55);
    if (uczy) out.push({ id: uczy.id, tekst: W(`pizza|${uczy.id}`, ["Kto stawia pizzę po meczu?", "Po meczu pizza? Kto stawia?", "Pizza po meczu? Ja wybieram!"]), kat: "pizza" });
    dodaj("asystent", `${W("asystent", ["Panowie, za pięć minut wychodzimy na rozgrzewkę.", "Pięć minut i wychodzimy na rozgrzewkę, panowie.", "Za pięć minut rozgrzewka. Zbierajcie się powoli."])} ${br ? W("asystent|br", [`${br.nazwisko} — ty wcześniej, z trenerem bramkarzy.`, `${br.nazwisko}, ty idziesz pierwszy — trener bramkarzy już czeka.`, `${br.nazwisko} — wychodzisz wcześniej, bramkarze mają swoją rozgrzewkę.`]) : ""}`.trim());
  } else {
    // kontrola sprzętu przed wyjściem: ochraniacze (obowiązkowe, zakryte getrem) — deterministyczne smaczki, bez kar w meczu
    for (const q of kontrolaOchraniaczy(xi.map((z) => ({ id: z.id, nazwisko: z.nazwisko, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR" })), { poziom: k.ja.poziom, klucz: `${s.sezon}:${k.ja.id}:${k.on.id}:${m.moja}`, wariant: nrMeczu(s, m) }).slice(0, 2)) // G21: wariant zdania z numeru meczu
      dodaj(q.kto === "trener" ? "trener" : q.kto === "sedzia" ? "asystent" : "kitman", q.tekst);
    const W = <T>(kto: string, w: T[]) => rot(s, m, kto, w);
    if (br) dodaj(br, W(`br|${br.id}`, ["Obrona, gadamy ze sobą przy stałych fragmentach. Każdy ma swojego!", "Przy rożnych krzyczę ja — słuchajcie mnie i nikt nie zostaje sam.", "Stałe fragmenty: każdy pilnuje swojego, nie patrzymy tylko na piłkę!"]));
    if (weteran && weteran.id !== kap?.id) dodaj(weteran, W(`wet|${weteran.id}`, ["Pierwsze piętnaście minut — pełna koncentracja. Zero głupich strat.", "Początek spokojnie, bez prezentów. Pierwszy kwadrans gramy prosto.", "Pierwsze minuty na zero z tyłu, potem nasza gra przyjdzie."]));
    if (k.underdog) dodaj(kap, W(`ud|${kap?.id}`, [`Nikt na nas nie stawia. I bardzo dobrze — niech ${k.on.nazwa} się zdziwi.`, "Wszyscy już nas skreślili. Pokażmy, że niesłusznie.", "Oni są faworytem, nie my. Zero presji — gramy odważnie."]));
    else if (k.faworyt) dodaj(kap, W(`fw|${kap?.id}`, ["Wszyscy myślą, że to będzie spacer. Nie będzie — szanujemy rywala i robimy swoje.", "Jesteśmy faworytem, ale punkty trzeba wywalczyć. Pełna koncentracja od pierwszej minuty.", "Na papierze jesteśmy lepsi. Na boisku trzeba to udowodnić."]));
    if (mlody) dodaj(mlody, W(`ml|${mlody.id}`, ["Dam z siebie wszystko.", "Zostawię dziś serce na boisku.", "Nie zawiodę was, obiecuję."]));
  }
  // łatka 2.0.1: pełna rozmowa w szatni unikalna w zapisie — przy kolizji didaskalia z ramą kontekstową (miejsce, pora, tabela)
  try {
    const pelny = out.map((q) => q.tekst).join("\n");
    const w = tekstRozmowy(s, "przemowaPrzed", `szatnia|${etap}|${s.sezon}|${s.kolejka}|${moj(m).klubId}`, pelny);
    if (w.rama && out[0]) out.unshift({ id: out[0].id, tekst: `(${w.tekst.slice(0, w.tekst.length - pelny.length).trim()})` });
  } catch { /* bez strażnika */ }
  return out;
}

/** Mowa trenera tuż przed wyjściem. Zwraca reakcje zawodników i opis efektu. Ustawia motywację na cały mecz. */
export function mowaPrzedMeczem(s: StanGry, m: MeczLive, t: MowaPrzed, opcje?: { derby?: boolean }): { efekt: number; opis: string; tekst: string; reakcje: Kwestia[] } {
  const k = kontekst(s, m);
  const xi = moj(m).naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const morale = xi.reduce((a, z) => a + z.morale, 0) / Math.max(1, xi.length);
  const nerwowi = xi.filter((z) => z.cechy?.includes("nerwowy")).length;
  const kap = s.zawodnicy[moj(m).opaska ?? opaskaNaBoisku(s, moj(m).klubId, moj(m).naBoisku) ?? ""] ?? s.zawodnicy[s.kapitan ?? ""] ?? [...xi].sort((a, b) => (b.atrybuty?.prz ?? b.umiej) - (a.atrybuty?.prz ?? a.umiej))[0];
  let e = 0, tekst = "";
  switch (t) {
    case "motywacja": e = k.underdog ? 0.05 : k.faworyt ? 0.01 : 0.03; tekst = `Panowie! ${k.underdog ? `Nikt w nas nie wierzy — ${k.on.nazwa} ${czKlubu(k.on.nazwa, "przyjechał", "przyjechali")} po trzy punkty. ` : ""}Zostawcie dziś serce na tym boisku. Każdy pojedynek, każda piłka — nasza!`; break;
    case "spokoj": e = (k.faworyt ? 0.035 : 0.015) + nerwowi * 0.008; tekst = "Spokojnie. Jesteśmy dobrze przygotowani. Róbcie to, co na treningach — krótko, prosto, cierpliwie. Wynik przyjdzie sam."; break;
    case "taktyka": e = 0.025; tekst = `Przypominam: ${s.taktyka.formacja}, ${s.taktyka.pressing === "wysoki" ? "wysoki pressing od pierwszej minuty" : s.taktyka.pressing === "niski" ? "cofamy się i czekamy na kontrę" : "zwarta linia i doskok"}. Stałe fragmenty — każdy pilnuje swojego. Do roboty!`; break;
    case "kibice": e = k.uSiebie ? (opcje?.derby ? 0.06 : 0.04) : 0.012; tekst = k.uSiebie ? "Słyszycie ich? Oni przyszli tu dla was. Grajcie dla nich — niech dziś wyjdą z tego stadionu dumni!" : "Nasi kibice przejechali kawał drogi. Zasłużyli na walkę do ostatniej minuty."; break;
    case "presja": e = morale >= 65 ? 0.045 : morale >= 45 ? 0.0 : -0.04; tekst = "Dziś nie ma wymówek. Ani murawa, ani sędzia, ani pogoda. Jeśli ktoś nie jest gotowy zostawić zdrowia na boisku — niech zostanie w szatni."; break;
    case "kapitan": { const prz = kap?.atrybuty?.prz ?? kap?.umiej ?? 50; e = -0.01 + (prz / 100) * 0.06 + (kap?.cechy?.includes("lider") ? 0.015 : 0); tekst = `Kapitanie, twoje słowa. — ${kap?.nazwisko ?? ""}: „Panowie, w kółko! Gramy jeden za drugiego. Kto upadnie — podnosimy. Na trzy!”`; break; }
  }
  e += los(-0.012, 0.012);
  // cudzoziemcy bez polskiego rozumieją mowę słabiej (chyba że jest tłumacz albo rodak tłumaczy)
  const roz = xi.map((z) => rozumienie(s, z, xi));
  const srRoz = roz.reduce((a, r) => a + r, 0) / Math.max(1, roz.length);
  if (e > 0) e *= srRoz;
  m.motMoj = Math.max(0.94, Math.min(1.08, 1 + e));
  xi.forEach((z, i) => { z.morale = Math.max(0, Math.min(100, z.morale + e * 60 * roz[i])); });
  const pozytywne = ["Tak jest, trenerze!", "Dawaj, panowie, idziemy po to!", "Zrobimy to!", "Jesteśmy gotowi!", "Do końca, razem!"];
  const neutralne = ["Dobra, słyszeliśmy.", "Jasne…", "Okej."];
  const negatywne = ["Znowu to samo…", "Łatwo powiedzieć.", "(cisza — kilku zawodników patrzy w podłogę)"];
  const pula = e >= 0.03 ? pozytywne : e >= 0 ? neutralne : negatywne;
  const reakcje: Kwestia[] = [];
  const mowiacy = [...xi].sort(() => Math.random() - 0.5).slice(0, 3);
  for (const z of mowiacy) reakcje.push({ id: z.id, tekst: wybierz(pula) });
  // ktoś nie zrozumiał? (cudzoziemiec bez polskiego, bez tłumacza)
  const zagubiony = xi.find((z, i) => roz[i] < 0.5);
  if (zagubiony) {
    reakcje.unshift({ id: zagubiony.id, tekst: rot(s, m, `nr|${zagubiony.id}`, ["Przepraszam… nie rozumiem.", "Przepraszam, nie wszystko zrozumiałem…", "Sorry… nie rozumiem dobrze."]), kat: "nierozumiem" });
    const rodak = xi.find((x) => x.id !== zagubiony.id && jezykZawodnika(x) === jezykZawodnika(zagubiony) && polski(x) >= 55);
    if (rodak) reakcje.splice(1, 0, { id: rodak.id, tekst: `(${rodak.nazwisko} po cichu tłumaczy koledze ${PO_JEZYKU[jezykZawodnika(rodak)]})`, kat: "ok" });
  }
  if (e >= 0.02 && kap) reakcje.push({ id: kap.id, tekst: `Na trzy! Raz, dwa, trzy — ${s.kluby[moj(m).klubId].nazwa.split(" ").slice(-1)[0]}!` });
  const opisRoz = srRoz < 0.85 ? ` (część obcokrajowców zrozumiała tylko część — ${(s.tlumacze ?? []).length ? "tłumacze pomagali, ale nie przy każdym języku" : "przydałby się tłumacz albo kurs polskiego"})` : "";
  const opis0 = e >= 0.04 ? "Zawodnicy wychodzą nakręceni — w szatni aż zahuczało!" : e >= 0.02 ? "Mowa trafiła — drużyna skoncentrowana." : e >= 0 ? "Spokojnie przyjęte, bez wielkich emocji." : "Mowa nie trafiła — część zawodników zwiesiła głowy.";
  const opis = opis0 + opisRoz;
  m.komentarz.unshift({ min: "0'", typ: "taktyka", tekst: `🗣 Szatnia przed meczem: „${MOWY_PRZED[t].nazwa}”. ${opis}` });
  m.przedmecz = { ...(m.przedmecz ?? {}), mowa: t };
  // łatka 2.0.1: słowa trenera i reakcje szatni składa wspólny generator rozmów (unikalne w zapisie); skutki bez zmian
  try {
    // G21 (2.1.27): ta sama osoba nie powtarza zdania z poprzedniego meczu — zdania z mowy i reakcji zapisane w pamięci tekstów
    // rozmów (generatorRozmow/unikat: ślad „osoba|mecz|zdanie”), przy powtórce kolejny wariant z tego samego generatora (bez losowania)
    const nr = nrMeczu(s, m);
    const slad = (kto: string, n: number, z: string) => `g21|${kto}|${n}|${z}`;
    const zdaniaT = (x: string) => x.split(/(?<=[.!?…])\s+/).map((z) => z.replace(/[„”"]/g, "").trim()).filter((z) => z.length >= 12 && !z.startsWith("("));
    const bylo = (kto: string, x: string) => zdaniaT(x).some((z) => tekstZnany(s, slad(kto, nr - 1, z)));
    const zapamietaj = (kto: string, x: string) => { for (const z of zdaniaT(x)) zapamietajTekst(s, slad(kto, nr, z)); };
    const dP = { rodzaj: "przed" as const, typ: t, klubId: moj(m).klubId, rywalId: rywal(m).klubId, uSiebie: k.uSiebie, derby: opcje?.derby, underdog: k.underdog, faworyt: k.faworyt, formacja: s.taktyka.formacja, pressing: s.taktyka.pressing, kapitan: kap };
    let ziarnoP: string | undefined;
    for (let p = 0; p < 8; p++) { const zp = p ? `${dP.klubId}|${s.sezon}|${s.kolejka}|${t}|g21|${p}` : undefined; if (!bylo("trener", przemowaTrenera(s, { ...dP, ziarno: zp }, { zapisz: false }))) { ziarnoP = zp; break; } }
    tekst = przemowaTrenera(s, { ...dP, ziarno: ziarnoP });
    zapamietaj("trener", tekst);
    const nastr = e >= 0.03 ? "plus" : e >= 0 ? "zero" : "minus";
    // G21 (2.1.26): dwie osoby w jednej szatni nie odpowiadają tym samym zdaniem (dotąd każda reakcja z osobnej pamięci fraz)
    const uzyte = new Set<string>();
    reakcje.forEach((r, i) => { if (!r.kat && !r.tekst.startsWith("Na trzy!")) { let t = ""; for (let p = 0; p < 8; p++) { t = reakcjaSzatni(s, nastr, `${tekst.length}|${r.id}|${i}|${s.kolejka}|${s.sezon}${p ? `|${p}` : ""}`); if (!uzyte.has(t) && !bylo(r.id, t)) break; } uzyte.add(t); r.tekst = t; zapamietaj(r.id, t); } });
  } catch { /* zostaje tekst bazowy */ }
  return { efekt: e, opis, tekst, reakcje };
}

/** Rozgrzewka: kondycja, „wejście w mecz" (pierwsze 15 min) i ryzyko urazu (zmiana w składzie przed meczem). */
export function zastosujRozgrzewke(s: StanGry, m: MeczLive, r: Rozgrzewka): string[] {
  const zesp = moj(m), wp: string[] = [];
  const spadek = r === "lekka" ? 1 : r === "normalna" ? 2 : 4;
  for (const id of [...zesp.naBoisku, ...zesp.lawka]) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(40, z.kondycja - spadek * (zesp.naBoisku.includes(id) ? 1 : 0.5)); }
  // rywal rozgrzewa się normalnie
  for (const id of rywal(m).naBoisku) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(40, z.kondycja - 2); }
  m.rozruch = r === "lekka" ? { do: 15, mn: 0.94 } : r === "intensywna" ? { do: 15, mn: 1.06 } : undefined;
  const ryzyko = r === "intensywna" ? 0.07 : r === "normalna" ? 0.015 : 0.004;
  if (szansa(ryzyko)) {
    const pole = zesp.naBoisku.filter((id) => s.zawodnicy[id]?.poz !== "BR");
    const ofiara = s.zawodnicy[wybierz(pole) ?? ""];
    if (ofiara) {
      const zast = zesp.lawka.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR").sort((a, b) => (b!.poz === ofiara.poz ? 10 : 0) + b!.umiej - ((a!.poz === ofiara.poz ? 10 : 0) + a!.umiej))[0];
      ofiara.kontuzja = Math.max(ofiara.kontuzja, losInt(1, 2)); ofiara.urazy = (ofiara.urazy ?? 0) + 1;
      if (zast) {
        const zam = (l: string[]) => { const i = l.indexOf(ofiara.id); if (i >= 0) l[i] = zast.id; };
        zam(zesp.naBoisku); zam(zesp.start); zam(zesp.zagrali); zesp.lawka = zesp.lawka.filter((id) => id !== zast.id);
        wp.push(`🚑 Pech na rozgrzewce: ${imieINazwisko(ofiara)} naciągnął mięsień (pauza ${ofiara.kontuzja} kol.). Do składu wskakuje ${imieINazwisko(zast)} — zgłoszona zmiana w protokole przed meczem.`);
        m.komentarz.unshift({ min: "0'", typ: "uraz", tekst: wp[wp.length - 1] });
      }
    }
  }
  wp.unshift(r === "intensywna" ? "⚡ Intensywna rozgrzewka — zawodnicy rozgrzani do czerwoności, gotowi od pierwszego gwizdka." : r === "lekka" ? "🚶 Lekka rozgrzewka — siły oszczędzone, ale nogi jeszcze trochę „zaspane”." : "🏃 Rozgrzewka według planu — rozruch, dziadek, podania, sprinty i strzały na bramkarza.");
  m.przedmecz = { ...(m.przedmecz ?? {}), rozgrzewka: r };
  return wp;
}
