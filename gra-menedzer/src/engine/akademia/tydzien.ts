// Tydzień akademii (wołany z juniorzy.naborUlicy, raz na tydzień gry): finanse miesięczne, agenci, kontuzje wzrostowe,
// szkoła (semestr, matura, świadectwa), rodzice, Puchar im. Deyny / Górskiego, wizyty monitorujące certyfikacji,
// transze dotacji, granty. Komunikaty z umiarem (najwyżej jeden „szkolny” i jeden „rodzicielski” co kilka tygodni).
import { haszDna, losDna } from "../dna";
import { dataGry } from "../extranet";
import { wojKlubu } from "../regiony";
import { zpnGracza } from "../zpn";
import type { StanGry, Zawodnik } from "../types";
import { GRUPY_KADR, NAZWA_CERT, NAZWA_ZPN_WOJ, URAZY_WZROSTOWE, wojKanon } from "./realia";
import { kronika, ksiega, stanAkademii } from "./stan";
import type { PucharKadr, StanAkademii } from "./typy";
import { miesiacFinansow } from "./finanse";
import { tydzienAgentow } from "./umowy";
import { dotacjaCertyfikatu } from "./certyfikacja";
import { rodzinaJuniora, szkolaJuniora, wiekBiologiczny } from "./zawodnik";
import { mnoznikAkademii, treningEtapu } from "./rozwoj";
import { dopOsoby, imieINazwisko } from "../odmiana";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

function juniorzyMoi(s: StanGry): Zawodnik[] {
  return (s.kluby[s.mojKlub]?.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
}

/** Tydzień akademii klubu gracza. */
export function tydzienAkademii(s: StanGry): void {
  const st = stanAkademii(s); if (!st) return;
  const k = s.kluby[s.mojKlub];
  st.tyg++;
  const d = dataGry(s); const mies = d.getMonth() + 1;
  const r = losDna(haszDna(`akad|${k.id}|${s.sezon}|${st.tyg}`));
  const jun = juniorzyMoi(s);

  if (st.tyg % 4 === 0) miesiacFinansow(s, st);
  tydzienAgentow(s, st, r);
  urazyWzrostowe(s, st, jun, r);

  // szkoła: semestr (styczeń), matury (maj), świadectwa (czerwiec)
  const kodSzk = s.sezon * 100 + mies;
  if ((mies === 1 || mies === 5 || mies === 6) && st.ostSzkola !== kodSzk && jun.length && r() < 0.5) { st.ostSzkola = kodSzk; szkola(s, st, jun, mies); }
  // rodzice
  if ((st.ostRodzice == null || st.tyg - st.ostRodzice >= 7) && jun.length && r() < 0.16) { st.ostRodzice = st.tyg; rodzice(s, st, jun, r); }
  // Puchar im. Deyny (U-14) i Górskiego (U-13) — runda jesienna (X) i wiosenna z finałem (VI)
  if ((mies === 10 || mies === 6) && r() < 0.5) pucharKadr(s, st, mies);
  // wizyty monitorujące Programu Certyfikacji (jesień, wiosna) i transze dotacji
  if (st.cert.poziom !== "brak" && (mies === 11 || mies === 3) && st.cert.wizyty < (mies === 11 ? 1 : 2) && r() < 0.4) {
    st.cert.wizyty++;
    const ok = r() < 0.75;
    kronika(s, st, "📋", `Wizyta monitorująca Programu Certyfikacji: ${ok ? "konspekty, listy obecności i umowy trenerów w porządku" : "zastrzeżenia do dokumentacji — brak aktualnych zaświadczeń o niekaralności u dwóch trenerów, do uzupełnienia w 14 dni"}.`, !ok);
    if (!ok) st.cert.wizyty = Math.max(0, st.cert.wizyty - 1);
  }
  if ((mies === 10 || mies === 4) && !st.kronika.some((w) => w.sezon === s.sezon && w.tekst.startsWith(`Transza dotacji (${mies === 10 ? "jesień" : "wiosna"})`))) {
    const dot = dotacjaCertyfikatu(s, st);
    if (dot.kwota > 0) {
      const t = Math.round(dot.kwota / 2 / 100) * 100;
      k.kasa += t; ksiega(st, s.sezon).certyfikat += t;
      kronika(s, st, "💶", `Transza dotacji (${mies === 10 ? "jesień" : "wiosna"}) z Programu Certyfikacji — ${NAZWA_CERT[st.cert.poziom]}: ${zl(t)} na ${dot.druzyny} drużyn dziecięcych (wkład własny klubu ok. ${zl(dot.wklad / 2)}).`, false);
    }
  }
  // granty (raz w sezonie, zima/wiosna)
  if ((mies === 2 || mies === 3) && !st.kronika.some((w) => w.sezon === s.sezon && w.ikona === "🏛️") && r() < 0.3) grant(s, st, r);

  // rozwój: trening wg etapu PZPN (mnożnik akademii)
  for (const z of jun) if (z.kontuzja <= 0) treningEtapu(z, r, mnoznikAkademii(s, z, st, mies));
}

function urazyWzrostowe(s: StanGry, st: StanAkademii, jun: Zawodnik[], r: () => number): void {
  st.wzrostowe ??= {};
  for (const id of Object.keys(st.wzrostowe)) if (!s.zawodnicy[id]) delete st.wzrostowe[id];
  if (Object.values(st.wzrostowe).filter(([, koniec]) => koniec > st.tyg).length >= 2) return; // wpisy zostają do końca sezonu: jeden uraz wzrostowy na zawodnika w sezonie
  for (const z of jun) {
    if (z.kontuzja > 0 || st.wzrostowe[z.id]) continue;
    const bio = wiekBiologiczny(z);
    if (bio.faza !== "w skoku wzrostowym") continue;
    if (r() > 0.012) continue;
    const pasujace = URAZY_WZROSTOWE.filter(([, a, b]) => z.wiek >= a && z.wiek <= b);
    if (!pasujace.length) continue;
    const [nazwa, , , tMin, tMax] = pasujace[Math.floor(r() * pasujace.length)];
    const tyg = tMin + Math.floor(r() * (tMax - tMin + 1));
    z.kontuzja = Math.max(z.kontuzja, tyg);
    st.wzrostowe[z.id] = [nazwa, st.tyg + tyg];
    kronika(s, st, "🩹", `${imieINazwisko(z)} (${z.wiek} l.) — ${nazwa}. Typowe w okresie skoku wzrostowego: ${tyg} ${tyg < 5 ? "tygodnie" : "tygodni"} bez skoków i sprintów, ćwiczenia rozciągające i chłodzenie. Fizjoterapeuta: „Rośnie szybciej, niż nadążają ścięgna”.`);
    return;
  }
}

function szkola(s: StanGry, st: StanAkademii, jun: Zawodnik[], mies: number): void {
  const oceny = jun.map((z) => ({ z, sz: szkolaJuniora(s, z, st) }));
  if (mies === 5) {
    const mat = oceny.filter((x) => x.sz.matura && x.sz.matura.rok === s.sezon + 1);
    if (!mat.length) return;
    for (const x of mat) x.z.morale = Math.max(0, Math.min(100, (x.z.morale ?? 60) + (x.sz.matura!.zdana ? 4 : -8)));
    const zd = mat.filter((x) => x.sz.matura!.zdana);
    kronika(s, st, "📚", `Matury w akademii: ${mat.map((x) => `${imieINazwisko(x.z)} — ${x.sz.matura!.wynik}`).join("; ")}. ${zd.length === mat.length ? "Wszyscy zdali — trener juniorów zwalniał ich w tym tygodniu z treningów." : "Część czeka poprawka w sierpniu — w okresie przygotowawczym będzie mniej czasu."}`);
    return;
  }
  const naj = [...oceny].sort((a, b) => b.sz.srednia - a.sz.srednia)[0];
  const zagr = oceny.filter((x) => x.sz.srednia < 3.0);
  for (const x of zagr) x.z.morale = Math.max(0, (x.z.morale ?? 60) - 3);
  const pasek = oceny.filter((x) => x.sz.srednia >= 4.75).length;
  const f = (n: number) => n.toFixed(2).replace(".", ",");
  if (mies === 1) kronika(s, st, "📒", `Koniec semestru w akademii: najlepsza średnia — ${imieINazwisko(naj.z)} (${f(naj.sz.srednia)}).${zagr.length ? ` Zagrożeni: ${zagr.slice(0, 3).map((x) => `${x.z.nazwisko} (${f(x.sz.srednia)})`).join(", ")} — koordynator ustala korepetycje i zwolnienia z jednego treningu w tygodniu.` : " Nikt nie jest zagrożony."}`);
  else kronika(s, st, "🎓", `Koniec roku szkolnego: ${pasek ? `${pasek} ${pasek === 1 ? "junior ma" : "juniorów ma"} świadectwo z czerwonym paskiem` : "bez czerwonych pasków"}${zagr.length ? `, ${zagr.length} z zaległościami` : ""}. Klub wyróżnia najlepszego ucznia akademii — ${imieINazwisko(naj.z)} dostaje nagrodę z rąk prezesa przed meczem pierwszej drużyny.`, pasek > 0 || zagr.length > 0);
}

function rodzice(s: StanGry, st: StanAkademii, jun: Zawodnik[], r: () => number): void {
  const z = jun[Math.floor(r() * jun.length)];
  const rod = rodzinaJuniora(s, z, st);
  const ro = `${rod.ojciec.imie} ${rod.ojciec.nazwisko}`;
  let t: string;
  switch (rod.typ) {
    case "ambitny ojciec": t = `${ro}, ojciec ${dopOsoby(z)}, po meczu juniorów domagał się rozmowy z trenerem: „Mój syn ma grać w podstawie, a nie wchodzić na dziesięć minut”. Koordynator przypomniał o zasadach zachowania rodziców na trybunach.`; z.morale = Math.max(0, (z.morale ?? 60) - 4); break;
    case "nadopiekuńcza mama": t = `${imieINazwisko(rod.matka)} zadzwoniła do koordynatora: ${z.imie} ma kartkówki i na tydzień zostaje w domu. Trener: „Szkoła jest ważna, ale przed derbami rocznika?”`; z.morale = Math.max(0, (z.morale ?? 60) - 2); break;
    case "rodzice za granicą": t = `${imieINazwisko(z)} mieszka z dziadkami — rodzice pracują za granicą. Kierownik grupy załatwił mu dowóz z kolegą z rocznika, żeby nie opuszczał treningów.`; break;
    case "rodzic-działacz": t = `${ro} znów pożyczył firmowego busa na wyjazd rocznika ${z.tal?.r ?? ""} — w podziękowaniu klub zaprosił go na mecz pierwszej drużyny do strefy VIP.`.replace(" rocznika  —", " rocznika —"); z.morale = Math.min(100, (z.morale ?? 60) + 2); break;
    case "były piłkarz": t = `${ro}, ojciec ${dopOsoby(z)}, sam grał w okręgówce — po każdym meczu syna robi mu w samochodzie „analizę wideo”. Psycholog akademii poprosił o trochę luzu.`; break;
    default: t = `Rodzice ${dopOsoby(z)} przywieźli na trening ${r() < 0.5 ? "ciasto dla całej grupy" : "nowe znaczniki i piłki dla rocznika"} — w szatni akademii takich ludzi szanuje się najbardziej.`; z.morale = Math.min(100, (z.morale ?? 60) + 2);
  }
  kronika(s, st, "👪", t, rod.typ === "ambitny ojciec" || rod.typ === "nadopiekuńcza mama");
}

/** Puchar im. K. Deyny (U-14) i im. K. Górskiego (U-13): reprezentacja ZPN gracza w grupie makroregionalnej i finał. */
function pucharKadr(s: StanGry, st: StanAkademii, mies: number): void {
  const woj = wojKanon(wojKlubu(s.kluby[s.mojKlub])) ?? wojKanon(zpnGracza(s).woj);
  if (!woj) return;
  const grupa = GRUPY_KADR.find((g) => g.woj.includes(woj)); if (!grupa) return;
  let p: PucharKadr | undefined = st.puchary.find((x) => x.sezon === s.sezon);
  if (!p) { p = { sezon: s.sezon, powolani: [] }; st.puchary.unshift(p); if (st.puchary.length > 6) st.puchary.length = 6; }
  const zpn = NAZWA_ZPN_WOJ[woj];
  const rocznikD = s.sezon + 1 - 14, rocznikG = s.sezon + 1 - 13;
  // powołani z akademii gracza: wyróżniający się juniorzy rocznika U-14 (kadra wojewódzka — generatorTalentow „kw”)
  const k = s.kluby[s.mojKlub];
  const powolani = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.wiek <= 14 && !!z.tal?.e?.some((w) => w[1] === "kw"));
  for (const z of powolani) if (!p.powolani.includes(z.id)) p.powolani.push(z.id);
  const rr = losDna(haszDna(`deyna|${s.sezon}|${woj}`));
  const miejscaD = [1, 2, 3, 4].sort(() => rr() - 0.5); const msc = miejscaD.indexOf(1) + 1; // pozycja ZPN gracza w grupie
  const mscG = 1 + Math.floor(rr() * 4);
  const rywale = grupa.woj.filter((w) => w !== woj).map((w) => NAZWA_ZPN_WOJ[w]);
  const nazwiska = powolani.map((z) => `${z.imie} ${z.nazwisko}`);
  if (mies === 10 && !p.deyna) {
    p.deyna = `jesień: ${msc}. miejsce w grupie ${grupa.nr}`;
    kronika(s, st, "🎽", `Puchar im. Kazimierza Deyny (rocznik ${rocznikD}): ${zpn} po rundzie jesiennej grupy ${grupa.nr} na ${msc}. miejscu (rywale: ${rywale.join(", ")}). ${nazwiska.length ? `W kadrze z naszej akademii: ${nazwiska.join(", ")}.` : "Z naszej akademii nikt nie dostał powołania — selekcjoner kadry był na dwóch meczach rocznika."}`, nazwiska.length > 0);
  } else if (mies === 6 && !p.gorski) {
    const final = msc <= 2;
    const wynikFin = final ? ["1. miejsce — Puchar im. Kazimierza Deyny zostaje w województwie!", "2. miejsce w turnieju finałowym", "3. miejsce w turnieju finałowym", "4. miejsce w grupie finałowej"][Math.floor(rr() * 4)] : `${msc}. miejsce w grupie — bez awansu do finału`;
    p.deyna = final ? `finał: ${wynikFin}` : wynikFin;
    p.gorski = `${mscG}. miejsce w zgrupowaniu makroregionalnym`;
    kronika(s, st, "🏆", `Kadry wojewódzkie: Puchar im. Deyny (U-14) — ${zpn}: ${final ? `awans do 6-dniowego turnieju finałowego ośmiu najlepszych reprezentacji, ${wynikFin}` : wynikFin}. Puchar im. Górskiego (U-13, rocznik ${rocznikG}, piłka nr 4, zmiany powrotne) — ${mscG}. miejsce na wiosennym zgrupowaniu.${nazwiska.length ? ` Nasi: ${nazwiska.join(", ")}.` : ""}`, nazwiska.length > 0 || (final && wynikFin.startsWith("1.")));
  }
}

function grant(s: StanGry, st: StanAkademii, r: () => number): void {
  const k = s.kluby[s.mojKlub];
  const clj = (k.juniorPoziom ?? k.poziom) <= 2;
  let kwota: number, tekst: string;
  if (clj) { kwota = Math.round((40_000 + r() * 60_000) / 1000) * 1000; tekst = `Ministerialny program wsparcia drużyn Centralnej Ligi Juniorów: ${zl(kwota)} na obozy, sprzęt i badania zawodników CLJ.`; }
  // Łatka 1.3: od IV ligi w dół Program „KLUB” (MSiT) obsługuje region.ts (wniosek zimą, decyzja wiosną) — tu był drugi raz
  // (+10–15 tys. zł, czyli do 1/3 budżetu klasy A). Niżej akademia dostaje tylko mały grant lokalny (fundacja, LGD, gmina).
  else if (k.poziom >= 5) { const sk = k.poziom === 5 ? 1.6 : k.poziom === 6 ? 1 : 0.6; kwota = r() < 0.5 ? Math.round(((1500 + r() * 3500) * sk) / 100) * 100 : 0; tekst = kwota ? `Grant lokalnej fundacji na zajęcia dla dzieci: ${zl(kwota)} na piłki, znaczniki i stroje roczników. Rozliczenie fakturami do końca roku.` : "Wniosek o grant lokalnej fundacji na zajęcia dla dzieci odrzucony — w tym roku pieniądze poszły do szkółki z sąsiedniej gminy."; }
  else if (k.poziom >= 4) { kwota = r() < 0.6 ? (r() < 0.5 ? 10_000 : 15_000) : 0; tekst = kwota ? `Ministerialny program dla małych klubów przyznał ${zl(kwota)} na wynagrodzenia trenerów dzieci i sprzęt. Rozliczenie do końca roku — faktury zbiera skarbnik.` : "Wniosek do ministerialnego programu dla małych klubów odrzucony — zabrakło kilku punktów (rok wcześniej klub dostał pieniądze)."; }
  else { kwota = Math.round((8_000 + r() * 22_000) / 1000) * 1000; tekst = `Fundacja lokalnego biznesu ufundowała ${zl(kwota)} na stypendia sportowe dla najzdolniejszych juniorów z mniej zamożnych rodzin.`; }
  if (kwota) { k.kasa += kwota; ksiega(st, s.sezon).granty += kwota; }
  kronika(s, st, "🏛️", tekst, kwota > 0);
}
