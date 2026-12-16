// Konferencje prasowe — PRZEDMECZOWE i POMECZOWE, po 3–4 pytania zależne od sytuacji.
// Odpowiedzi wpływają na: morale całej szatni, morale konkretnego zawodnika, zaufanie zarządu i kibiców,
// motywację przed najbliższym meczem (±) oraz nagłówki prasy.
// Treść pytań, dziennikarze (fikcyjne redakcje), nagłówki i dopytania: generatorRozmow/konferencja.ts.
import { jestDerby } from "./derby";
import { odm, szansa, tasuj, wybierz } from "./losuj";
import { ostatnioPytane, pytanieWyniku, ubierzKonferencje, watkiDodatkowe, type Dziennikarz, type PytanieKonfG } from "./generatorRozmow/konferencja";
import { tabelaLigi } from "./swiat";
import { tekstRozmowy } from "./generatorRozmow/rejestr"; // łatka 2.0.1: strażnik unikalności konferencji
import { losZ } from "./generatorRozmow/los";
import { popraw } from "./generatorRozmow/gramatyka";
import type { StanGry, Wynik } from "./types";
import { jezykZawodnika, NAZWA_JEZYKA, polski, tlumaczDla } from "./jezyki";

export interface OpcjaKonf { tekst: string; morale: number; zarzad: number; kibice?: number; motywacja?: number; zawodnik?: { id: string; morale: number }; odzew: string; naglowek?: string; unik?: boolean; dopytanie?: PytanieKonf }
export interface PytanieKonf { kontekst: string; pytanie: string; opcje: OpcjaKonf[]; dziennikarz?: Dziennikarz; dopytanieNr?: number; scena?: string; wspomnienie?: string }

/** Pakiet konferencji po „ubraniu” przez generator: redakcja = redakcja pierwszego pytającego (tylko fikcyjne tytuły). */
function pakiet(s: StanGry, typ: "przed" | "po", pyt: PytanieKonf[], d: { rywalId?: string } = {}): { media: string; pytania: PytanieKonf[] } {
  // łatka 2.0.1: konferencję w całości składa generator rozmów (scena, dziennikarze, pytania z faktami, parafrazy odpowiedzi,
  // zamknięcie) z ziarna zapisu; strażnik unikalności odrzuca pełny tekst, który już padł, i losuje kolejny wariant
  let pytania = pyt;
  const ziarno = `konf|${typ}|${s.mojKlub}|${s.sezon}|${(s as { licznikDni?: number }).licznikDni ?? 0}|${s.kolejka}|${d.rywalId ?? ""}`;
  const pelny = (x: PytanieKonf[]) => x.map((p) => [p.scena ?? "", p.pytanie, ...p.opcje.map((o) => `${o.tekst} ${o.odzew ?? ""}`)].join(" ")).join("\n");
  try {
    const w = tekstRozmowy(s, "konferencja", ziarno, (proba) => { pytania = ubierzKonferencje(s, typ, pyt as PytanieKonfG[], d, losZ(`${ziarno}|${proba}`)) as PytanieKonf[]; return pelny(pytania); }, { max: 10 });
    if (w.rama && pytania.length) pytania = [{ ...pytania[0], scena: popraw(`${w.tekst.slice(0, w.tekst.length - pelny(pytania).length).trim()} ${pytania[0].scena ?? ""}`) }, ...pytania.slice(1)];
  } catch (e) { console.warn("Generator konferencji — pomijam", e); pytania = pyt; }
  return { media: pytania[0]?.dziennikarz?.redakcja ?? "prasa", pytania };
}

/** Konferencja PRZED meczem gracza (nie zawsze — częściej przed derbami, hitami i w kryzysie). */
export function konferencjaPrzed(s: StanGry, rywalId: string, puchar: boolean): { media: string; pytania: PytanieKonf[] } | null {
  const moj = s.kluby[s.mojKlub], ryw = s.kluby[rywalId];
  if (!moj || !ryw) return null;
  const derby = jestDerby(s, s.mojKlub, rywalId);
  const tab = tabelaLigi(s, s.ligi[moj.poziom - 1]);
  const mPoz = tab.findIndex((w) => w.klubId === s.mojKlub) + 1, rPoz = tab.findIndex((w) => w.klubId === rywalId) + 1;
  const n = tab.length;
  const seria = moj.seria ?? 0;
  const waga = derby || puchar || (rPoz > 0 && rPoz <= 3) || Math.abs(seria) >= 3 || mPoz >= n - 2;
  if (!waga && !szansa(0.25)) return null;
  const pyt: PytanieKonf[] = [];
  const R = ryw.nazwa;
  if (derby) pyt.push({ kontekst: "Przed derbami", pytanie: `${derby}! ${moj.miasto === ryw.miasto ? "Całe miasto żyje tym meczem" : /^Kosa/.test(derby) ? "Kibice obu klubów żyją tym meczem od tygodni" : "Cały region żyje tym meczem"}. Co powiesz kibicom?`, opcje: [
    { tekst: "To najważniejszy mecz sezonu — zostawimy na boisku serce.", morale: 3, zarzad: 1, kibice: 4, motywacja: 0.02, odzew: "Kibice wniebowzięci, szatnia nakręcona." },
    { tekst: "Traktujemy to jak każdy inny mecz.", morale: 0, zarzad: 1, kibice: -2, motywacja: 0, odzew: "Chłodny przekaz — trybuny liczyły na więcej emocji." },
    { tekst: `${R}? Pokażemy im, kto rządzi w regionie.`, morale: 4, zarzad: -1, kibice: 3, motywacja: 0.03, odzew: "Prowokacja! Rywal przyklei to w szatni — będzie gorąco." } ] });
  if (rPoz > 0 && mPoz > 0 && rPoz < mPoz - 3) pyt.push({ kontekst: "Przed meczem z faworytem", pytanie: `${R} jest wyżej w tabeli (${rPoz}. miejsce). Macie szanse?`, opcje: [
    { tekst: "Nie boimy się nikogo — gramy o zwycięstwo.", morale: 3, zarzad: 1, motywacja: 0.02, odzew: "Odważnie — zespół wyjdzie bez kompleksów." },
    { tekst: "Oni są faworytem, my nie mamy nic do stracenia.", morale: 2, zarzad: 0, motywacja: 0.01, odzew: "Presja zdjęta z drużyny." },
    { tekst: "Remis będzie dobrym wynikiem.", morale: -1, zarzad: -1, motywacja: -0.01, odzew: "Defensywne nastawienie — część kibiców kręci nosem." } ] });
  else if (rPoz > mPoz + 3 && mPoz > 0) pyt.push({ kontekst: "Przed meczem z outsiderem", pytanie: `Jesteście faworytem z ${R}. Trzy punkty to obowiązek?`, opcje: [
    { tekst: "Szanujemy rywala — każdy mecz trzeba wygrać na boisku.", morale: 2, zarzad: 2, motywacja: 0.01, odzew: "Pokora — zespół nie zlekceważy rywala." },
    { tekst: "Tak, każdy wynik poza zwycięstwem to porażka.", morale: 0, zarzad: 3, motywacja: 0, odzew: "Wysoko zawieszona poprzeczka — zarząd zadowolony, presja rośnie." },
    { tekst: "Wygramy pewnie, bez dwóch zdań.", morale: 1, zarzad: 0, motywacja: -0.02, odzew: "Pewność siebie graniczy z lekceważeniem — uwaga na wpadkę." } ] });
  if (seria >= 3) pyt.push({ kontekst: "Seria zwycięstw", pytanie: `${odm(seria, "wygrana", "wygrane", "wygranych")} z rzędu. Co jest receptą na taką formę?`, opcje: [
    { tekst: "Ciężka praca całej drużyny.", morale: 3, zarzad: 1, odzew: "Szatnia doceniona." },
    { tekst: "Nie liczę zwycięstw — liczy się następny mecz.", morale: 1, zarzad: 2, motywacja: 0.01, odzew: "Koncentracja utrzymana." },
    { tekst: "Mamy najlepszy skład w lidze.", morale: 2, zarzad: 0, kibice: 2, motywacja: -0.01, odzew: "Buta — rywale się zmobilizują." } ] });
  if (seria <= -3) pyt.push({ kontekst: "Kryzys", pytanie: `${odm(-seria, "porażka", "porażki", "porażek")} z rzędu. Czujesz, że tracisz szatnię?`, opcje: [
    { tekst: "Szatnia jest ze mną. Przełamiemy się razem.", morale: 3, zarzad: 1, motywacja: 0.02, odzew: "Wotum zaufania podbudowało zespół." },
    { tekst: "Każdy musi spojrzeć w lustro, ja też.", morale: 0, zarzad: 2, odzew: "Uczciwe słowa — zarząd docenił." },
    { tekst: "Niektórzy zawodnicy grają poniżej poziomu.", morale: -4, zarzad: 1, motywacja: -0.01, odzew: "Szukanie winnych zmroziło szatnię." } ] });
  if (mPoz >= n - 2 && mPoz > 0) pyt.push({ kontekst: "Walka o utrzymanie", pytanie: "Jesteście w strefie spadkowej. Ten mecz to finał?", opcje: [
    { tekst: "Każdy mecz to teraz finał — gramy o życie.", morale: 2, zarzad: 2, kibice: 2, motywacja: 0.02, odzew: "Mobilizacja na maksa." },
    { tekst: "Bez paniki — zostało dużo meczów.", morale: 2, zarzad: 0, odzew: "Spokój udzielił się drużynie." },
    { tekst: "Jeśli przegramy, sezon jest stracony.", morale: -3, zarzad: -1, odzew: "Presja sparaliżowała część zawodników." } ] });
  if (puchar) pyt.push({ kontekst: "Przed meczem pucharowym", pytanie: "Puchar Polski — dacie szansę rezerwowym czy gracie najmocniejszym składem?", opcje: [
    { tekst: "Najmocniejszy skład — chcemy zajść daleko.", morale: 2, zarzad: 2, kibice: 2, motywacja: 0.01, odzew: "Ambicje pucharowe zauważone." },
    { tekst: "Rotacja — liga jest priorytetem.", morale: 1, zarzad: 1, kibice: -1, odzew: "Rezerwowi zadowoleni, kibice mniej." } ] });
  const kontuzjowani = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja > 0).sort((a, b) => b.umiej - a.umiej);
  if (kontuzjowani[0]) { const z = kontuzjowani[0]; pyt.push({ kontekst: "Kontuzje", pytanie: `Brakuje ${z.imie} ${z.nazwisko}. Jak sobie poradzicie?`, opcje: [
    { tekst: "Mamy szeroką kadrę — ktoś wykorzysta szansę.", morale: 2, zarzad: 1, odzew: "Rezerwowi poczuli zaufanie." },
    { tekst: "To ogromna strata, nie da się go zastąpić.", morale: -1, zarzad: 0, zawodnik: { id: z.id, morale: 4 }, odzew: `${z.nazwisko} docenił słowa, reszta mniej.` } ] }); }
  // cudzoziemiec bez polskiego w kadrze
  const obcy = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z && polski(z) < 40 && s.taktyka.sklad.includes(z.id));
  if (obcy && szansa(0.5)) pyt.push({ kontekst: "Język w szatni", pytanie: `${obcy.imie} ${obcy.nazwisko} wciąż nie mówi po polsku (${NAZWA_JEZYKA[jezykZawodnika(obcy)]}). Jak się z nim dogadujecie?`, opcje: [
    { tekst: tlumaczDla(s, jezykZawodnika(obcy)) ? "Mamy tłumacza, a on ciężko pracuje nad polskim." : "Uczy się — zapisaliśmy go na kurs, reszta pomaga.", morale: 1, zarzad: 1, zawodnik: { id: obcy.id, morale: 4 }, odzew: `${obcy.nazwisko} docenił wsparcie.` },
    { tekst: "Piłka nożna ma jeden język — boisko.", morale: 2, zarzad: 0, odzew: "Zgrabna odpowiedź, media kupiły." },
    { tekst: "Musi się szybciej uczyć, inaczej będzie problem.", morale: -1, zarzad: 1, zawodnik: { id: obcy.id, morale: -5 }, odzew: `Presja na ${obcy.nazwisko} — w szatni cisza.` } ] });
  // trener rywala z zagranicy
  const rk = s.kluby[rywalId];
  if (rk?.trenerKraj && szansa(0.4)) pyt.push({ kontekst: "Trener rywala", pytanie: `Trener drużyny ${R}, ${rk.trenerImie} ${rk.trenerNazwisko} (${rk.trenerKraj}), mówi, że polska liga jest „fizyczna i chaotyczna”. Co na to?`, opcje: [
    { tekst: "Zapraszam na boisko — sprawdzimy, kto jest chaotyczny.", morale: 2, zarzad: 0, kibice: 2, motywacja: 0.02, odzew: "Wojna słowna! Nagłówki gotowe." },
    { tekst: "Każdy ma prawo do opinii. My robimy swoje.", morale: 1, zarzad: 1, odzew: "Spokój i klasa." } ] });
  // Ogólne — zawsze coś na koniec
  pyt.push(wybierz([
    { kontekst: "Cel sezonu", pytanie: `Cel zarządu na sezon: „${s.cel}”. Realne?`, opcje: [
      { tekst: "Zrobimy to — i więcej.", morale: 2, zarzad: 3, odzew: "Ambitna deklaracja zapisana przez zarząd." },
      { tekst: "Krok po kroku, nie składam obietnic.", morale: 1, zarzad: 0, odzew: "Ostrożnie." } ] },
    { kontekst: "Kibice", pytanie: "Kibice apelują o więcej ofensywnej gry. Słyszysz ich?", opcje: [
      { tekst: "Słyszę — dziś zagramy odważnie.", morale: 1, zarzad: 0, kibice: 3, motywacja: 0.01, odzew: "Trybuny zachwycone zapowiedzią." },
      { tekst: "Najważniejszy jest wynik, nie styl.", morale: 0, zarzad: 2, kibice: -2, odzew: "Pragmatyzm nie porwał kibiców." } ] },
    { kontekst: "Rywal", pytanie: `Trener drużyny ${R} mówi, że jesteście w ich zasięgu. Komentarz?`, opcje: [
      { tekst: "Szanujemy rywala, odpowiemy na boisku.", morale: 1, zarzad: 1, motywacja: 0.01, odzew: "Klasa." },
      { tekst: "Niech mówią — my gramy swoje.", morale: 2, zarzad: 0, motywacja: 0.01, odzew: "Pewność siebie udzieliła się szatni." },
      { tekst: "Zobaczymy, czy będzie taki pewny po meczu.", morale: 2, zarzad: -1, kibice: 2, motywacja: 0.02, odzew: "Wojna słowna! Media mają nagłówek." } ] },
  ] as PytanieKonf[]));
  return pakiet(s, "przed", mieszajWatki(s, tasuj(pyt), watki(s, "przed", { rywalId }), moj.poziom), { rywalId });
}

/** Pytania POMECZOWE: wynik (z puli szablonów) + sędzia + zawodnik meczu / najsłabszy + kibice. */
export function konferencjaPo(s: StanGry, w: Wynik, moje: number, ich: number, pytanieWynikuSzablon: PytanieKonf): { media: string; pytania: PytanieKonf[] } {
  let wynikP = pytanieWynikuSzablon;
  if (szansa(0.55)) { try { const rywalId = w.dom === s.mojKlub ? w.gosc : w.dom; const g = pytanieWyniku(s, moje, ich, !!jestDerby(s, w.dom, w.gosc), rywalId); if (g && g.opcje.length >= 2) wynikP = g as PytanieKonf; } catch { /* zostaje szablon */ } }
  const pyt: PytanieKonf[] = [wynikP];
  const ryw = s.kluby[w.dom === s.mojKlub ? w.gosc : w.dom];
  const czerwMoje = (w.zdarzenia ?? []).filter((e) => e.typ === "czerwona" && e.klubId === s.mojKlub).length;
  const czerwIch = (w.zdarzenia ?? []).filter((e) => e.typ === "czerwona" && e.klubId !== s.mojKlub).length;
  if (czerwMoje || czerwIch) pyt.push({ kontekst: "Sędzia", pytanie: czerwMoje ? "Czerwona kartka dla waszego zawodnika. Sędzia przesadził?" : `${ryw?.nazwa} kończył w osłabieniu. Słuszna decyzja?`, opcje: [
    { tekst: "Nie komentuję pracy sędziów.", morale: 0, zarzad: 1, odzew: "Dyplomatycznie — bez kłopotów z komisją." },
    { tekst: czerwMoje ? "Skandaliczna decyzja, wypaczyła mecz!" : "Sędzia miał rację, to był brutalny faul.", morale: czerwMoje ? 2 : 0, zarzad: czerwMoje ? -2 : 0, kibice: czerwMoje ? 3 : 0, odzew: czerwMoje ? "Ostre słowa — kibice z Tobą, ale komisja może się przyjrzeć." : "Rzeczowa ocena." },
    { tekst: "Musimy kontrolować emocje — to nasza lekcja.", morale: -1, zarzad: 2, odzew: "Dojrzała postawa doceniona przez zarząd." } ] });
  const oceny = (s.ostatnieOceny ?? []).filter((o) => o.ocena > 0).sort((a, b) => b.ocena - a.ocena);
  const best = oceny[0] && s.zawodnicy[oceny[0].id], worst = oceny[oceny.length - 1] && s.zawodnicy[oceny[oceny.length - 1].id];
  if (best && oceny[0].ocena >= 7.2) pyt.push({ kontekst: "Zawodnik meczu", pytanie: `${best.imie} ${best.nazwisko} był dziś najlepszy na boisku (${oceny[0].ocena.toFixed(1).replace(".", ",")}). Pochwalisz go?`, opcje: [
    { tekst: `${best.nazwisko} był fenomenalny — to zawodnik na wyższą ligę.`, morale: 1, zarzad: 0, zawodnik: { id: best.id, morale: 7 }, odzew: `${best.nazwisko} uskrzydlony. Media już pytają o jego przyszłość.` },
    { tekst: "Wygrywa zespół, nie wyróżniam pojedynczych graczy.", morale: 2, zarzad: 1, zawodnik: { id: best.id, morale: -2 }, odzew: "Kolektyw ponad gwiazdy — choć bohater meczu liczył na więcej." } ] });
  if (worst && oceny.length > 5 && oceny[oceny.length - 1].ocena < 5.5 && moje <= ich) pyt.push({ kontekst: "Słaby występ", pytanie: `${worst.imie} ${worst.nazwisko} miał bardzo słaby dzień. Straci miejsce w składzie?`, opcje: [
    { tekst: "Każdy ma gorszy mecz — dalej w niego wierzę.", morale: 1, zarzad: 0, zawodnik: { id: worst.id, morale: 6 }, odzew: `${worst.nazwisko} poczuł wsparcie.` },
    { tekst: "Porozmawiamy w cztery oczy, nie przez media.", morale: 1, zarzad: 1, odzew: "Profesjonalnie." },
    { tekst: "Tak grać nie można. Wyciągnę konsekwencje.", morale: -1, zarzad: 1, zawodnik: { id: worst.id, morale: -8 }, odzew: `Publiczna krytyka — ${worst.nazwisko} wyszedł z sali ze spuszczoną głową.` } ] });
  // zadymy / oprawy po meczu u siebie
  const zab = s.ostatnieZabezpieczenie;
  const zadyma = zab?.incydenty?.find((i) => i.typ !== "oprawa");
  if (zadyma && szansa(0.7)) pyt.push({ kontekst: "Incydenty na trybunach", pytanie: `Race, przerwa w grze, interwencja policji… Klub znów zapłaci karę. Co powie Pan kibicom?`, opcje: [
    { tekst: "Kocham ten doping, ale pirotechnika kosztuje klub i drużynę. Apeluję o rozsądek.", morale: 0, zarzad: 2, kibice: -1, odzew: "Zarząd zadowolony, młyn trochę mniej." },
    { tekst: "To sprawa klubu i ochrony, ja odpowiadam za boisko.", morale: 1, zarzad: 0, odzew: "Unik — ale bez wpadki." },
    { tekst: "Kibice robią atmosferę, której zazdrości cała liga.", morale: 1, zarzad: -2, kibice: 3, odzew: "Młyn skanduje Twoje nazwisko, zarząd marszczy brwi." } ] });
  else if (zab?.incydenty?.some((i) => i.typ === "oprawa") && szansa(0.6)) pyt.push({ kontekst: "Oprawa", pytanie: "Kibice przygotowali dziś piękną oprawę. Widział Pan z ławki?", opcje: [
    { tekst: "Ciarki! Dziękujemy — graliśmy także dla nich.", morale: 1, zarzad: 0, kibice: 4, odzew: "Kibice wrzucili cytat na profil grupy." },
    { tekst: "Skupiałem się na meczu, ale słyszałem doping.", morale: 0, zarzad: 1, kibice: 1, odzew: "Profesjonalnie." } ] });
  pyt.push(wybierz([
    { kontekst: "Kibice", pytanie: "Jak oceniasz doping kibiców?", opcje: [
      { tekst: "Byli naszym dwunastym zawodnikiem — dziękujemy!", morale: 1, zarzad: 0, kibice: 4, odzew: "Kibice docenieni — frekwencja w górę." },
      { tekst: "Potrzebujemy ich jeszcze bardziej.", morale: 0, zarzad: 0, kibice: 1, odzew: "Apel o wsparcie." } ] },
    { kontekst: "Następny mecz", pytanie: "Co dalej? Za tydzień kolejne wyzwanie.", opcje: [
      { tekst: "Regeneracja i pełna koncentracja na następnym rywalu.", morale: 1, zarzad: 1, motywacja: 0.01, odzew: "Profesjonalizm." },
      { tekst: "Najpierw chwila radości / oddechu — potem praca.", morale: 2, zarzad: 0, odzew: "Szatnia złapała oddech." } ] },
  ] as PytanieKonf[]));
  const [pierwsze, ...reszta] = pyt;
  return pakiet(s, "po", [pierwsze, ...mieszajWatki(s, reszta, watki(s, "po", { rywalId: w.dom === s.mojKlub ? w.gosc : w.dom }), s.kluby[s.mojKlub]?.poziom ?? 6, 1)], { rywalId: w.dom === s.mojKlub ? w.gosc : w.dom });
}

/** v2: wątki dodatkowe z generatora (transfery, sytuacja klubu, sprawy lokalne, skład, młodzież, forma). */
function watki(s: StanGry, typ: "przed" | "po", d: { rywalId?: string }): PytanieKonf[] {
  try { return watkiDodatkowe(s, typ, d) as PytanieKonf[]; } catch (e) { console.warn("Wątki konferencji — pomijam", e); return []; }
}
/** v2: kilka różnych wątków na konferencję (bez dwóch pytań o to samo), 3–6 pytań zależnie od szczebla. */
function mieszajWatki(s: StanGry, baza: PytanieKonf[], dodatkowe: PytanieKonf[], poziom: number, juz = 0): PytanieKonf[] {
  const ile = (poziom <= 3 ? 5 : poziom <= 5 ? 4 : 3) + (szansa(0.5) ? 1 : 0) - juz;
  const wybrane: PytanieKonf[] = [];
  const watek = (p: PytanieKonf) => p.kontekst.replace(/^(Przed|Po) /, "").replace(/ (z faworytem|z outsiderem)$/, "");
  const ogolne = new Set(["Cel sezonu", "Kibice", "Rywal", "Następny mecz"]);
  let swieze: Set<string> = new Set(); try { swieze = ostatnioPytane(s); } catch { /* */ }
  const nowe = (p: PytanieKonf) => !swieze.has(p.kontekst);
  const pula0 = [...baza.filter((p) => !ogolne.has(p.kontekst)), ...tasuj(dodatkowe), ...baza.filter((p) => ogolne.has(p.kontekst))];
  const pula = [...pula0.filter(nowe), ...pula0.filter((p) => !nowe(p))]; // o to samo co tydzień nie pytają
  for (const p of pula) { if (wybrane.length >= ile) break; if (!wybrane.some((x) => watek(x) === watek(p))) wybrane.push(p); }
  return tasuj(wybrane.slice(0, -1)).concat(wybrane.slice(-1));
}
