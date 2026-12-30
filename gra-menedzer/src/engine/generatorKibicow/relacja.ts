// Wpisy kibicowskie do relacji na żywo i transmisji: przed meczem (atmosfera, pogoda, wyjazd, relacja kibiców,
// oprawy), w trakcie (reakcje na gole, przerwa, końcówka, protest, doping z danych lub szablonów), po meczu
// (podziękowania pod sektorem albo gwizdy). Bezstanowe: decyzje z ziarna (mecz + minuta + liczba goli).
import { relacjaKlubow } from "../kibiceRelacje/siec";
import type { MeczLive } from "../meczNaZywo";
import type { Klub, StanGry } from "../types";
import { atmosferaMeczu } from "./atmosfera";
import { doping } from "./doping";
import { slotyKlubu } from "./hasla";
import { hasz, Los } from "./los";
import { relacjaMeczu } from "./relacje";
import { czysc, D } from "./tekst";
import { tozsamosc } from "./tozsamosc";
import type { OprawaGen, PokazOprawyGen, WpisKibicow } from "./typy";
import { wyjazdKibicow } from "./wyjazd";

/** Pogoda meczu z prognozy (jeśli dotyczy tego miasta) — kod jak w pogoda.ts. */
export function pogodaZeStanu(s: StanGry, miasto: string): string | undefined {
  const p = s.prognoza; if (!p || p.miasto !== miasto || p.sezon !== s.sezon || p.kolejka !== s.kolejka) return undefined;
  return (p.final ?? p.p).kod;
}

/** Wpisy przed pierwszym gwizdkiem. */
export function wpisyPrzedmeczowe(s: StanGry, kd: Klub, kg: Klub, o: { widzowie: number; pogoda?: string; oprawy?: PokazOprawyGen[]; miejscaGosci?: number; puchar?: boolean }): WpisKibicow[] {
  const out: WpisKibicow[] = [];
  if (o.widzowie <= 0) return [{ min: 0, sektor: "oba", rodzaj: "atmosfera", tekst: "🔇 Mecz bez publiczności — słychać tylko piłkarzy, trenerów i odbijaną piłkę." }];
  const rel = relacjaMeczu(s, kd, kg);
  const atm = atmosferaMeczu(s, kd, kg, { widzowie: o.widzowie, pogoda: o.pogoda, relacja: rel });
  out.push({ min: 0, sektor: "oba", rodzaj: "atmosfera", tekst: `🏟 ${atm.opis}` });
  const wy = wyjazdKibicow(s, kg, kd, { miejsca: o.miejscaGosci, pogoda: o.pogoda, puchar: o.puchar });
  if (wy.liczba > 0 || wy.zakaz) out.push({ min: 0, sektor: "gosci", rodzaj: "wyjazd", tekst: wy.opis });
  for (const p of (o.oprawy ?? []).filter((x) => x.min <= 1)) out.push({ min: 0, sektor: p.sektor, rodzaj: "oprawa", tekst: `🎆 ${p.sektor === "gosci" ? "Klatka gości" : "Trybuna gospodarzy"}: ${p.o.opis}`, transparent: p.o.pasDolny });
  return out;
}

/** Jedno zdanie komentatora o oprawie (do generatora transmisji). */
export function linijkaKomentatora(o: OprawaGen, sektor: "gospodarzy" | "gosci", ziarno = 0): string {
  const L = new Los(`kom:${o.id}:${ziarno}`);
  const gdzie = sektor === "gosci" ? "w sektorze gości" : "na trybunie za bramką";
  return czysc(L.jeden([
    `Proszę spojrzeć ${gdzie} — ${o.opis.charAt(0).toLowerCase()}${o.opis.slice(1)}`,
    `Piękny obrazek ${gdzie}: ${o.haslo ? `„${o.haslo}”` : "oprawa w barwach klubu"}.`,
    `Kibice przygotowali oprawę — ${o.render.warstwy.some((w) => w.typ === "kartony") ? "kartoniada" : o.rodzaj === "sektorowka" ? "sektorówka" : "transparent"} z hasłem „${o.haslo}”. Brawo za pracę!`,
    `Takie obrazki zostają w pamięci — ${o.haslo ? `„${o.haslo}”` : "trybuna w barwach"}.`,
  ]));
}

const _uzyte = new WeakMap<object, Set<string>>();
const uzyteMeczu = (m: MeczLive) => { let u = _uzyte.get(m); if (!u) { u = new Set(); _uzyte.set(m, u); } return u; };

/** Wpisy kibicowskie w danej minucie meczu na żywo (wołane z krokMinuty — po rozegraniu minuty). */
export function kibiceNaMinute(s: StanGry, m: MeczLive): WpisKibicow[] {
  if (!m.bezp || m.bezp.widzowie <= 0 || m.karne) return [];
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return [];
  const L = new Los(`min:${kd.id}:${kg.id}:${s.sezon}:${s.kolejka}:${m.polowa}:${m.min}:${m.gole.length}:${m.koniec ? 1 : 0}`);
  const out: WpisKibicow[] = [];
  const w = m.gd - m.gg, rel = m.zgodaMecz ? "zgoda" : m.bezp.derby ? "derby" : "neutralna";
  const u = uzyteMeczu(m);
  // szybkie wyjście: nic się nie dzieje na trybunach w tej minucie (bez liczenia tożsamości klubów)
  const minKonc = 76 + (hasz(`konc:${kd.id}:${kg.id}:${s.kolejka}`) % 10);
  const losDop = L.los();
  const cos = (m.min === 1 && m.polowa === 1) || m.gole.some((_, i) => !u.has(`gol#${i}`)) || (m.polowa === 2 && (m.min === 46 || m.min === minKonc || (m.min === 70 && w <= -3))) || losDop < 0.035 || m.koniec;
  if (!cos) return [];
  const tzD = tozsamosc(s, kd), tzG = tozsamosc(s, kg);
  const slD = slotyKlubu(s, kd, tzD, kg, tzG), slG = slotyKlubu(s, kg, tzG, kd, tzD);
  const gosci = m.sektorGosci ?? 0;
  const pogoda = pogodaZeStanu(s, kd.miasto);
  const minZ = m.polowa === 1 ? Math.min(45, m.min) : m.min;
  // 1') atmosfera na starcie (raz)
  if (m.min === 1 && m.polowa === 1) {
    const a = atmosferaMeczu(s, kd, kg, { widzowie: m.bezp.widzowie, pogoda, wynik: 0, min: 1 });
    out.push({ min: 1, sektor: "oba", rodzaj: "atmosfera", tekst: `📣 Pierwszy gwizdek — ${a.glosnosc >= 70 ? "stadion huczy" : a.glosnosc >= 40 ? "trybuny ruszają z dopingiem" : "spokojny początek na trybunach"} (głośność ${a.glosnosc}/100).` });
  }
  // gol w tej minucie: reakcja trybun (oba sektory)
  for (const [gi, g] of m.gole.entries()) {
    if (u.has(`gol#${gi}`) || g.min < minZ - 1) continue; // każdy gol raz (także w doliczonym czasie 1. połowy)
    u.add(`gol#${gi}`);
    const domGol = g.klubId === kd.id;
    const nazw = s.zawodnicy[g.strzelec]?.nazwisko;
    const k = domGol ? kd : kg, r = domGol ? kg : kd;
    if (!domGol && gosci <= 0 && !m.zgodaMecz) { out.push({ min: minZ, sektor: "gospodarzy", rodzaj: "reakcja", tekst: L.jeden(["😶 Cisza na trybunach — gości nie ma komu fetować.", "😶 Na stadionie zrobiło się cicho jak w kościele."]) }); continue; }
    const z = doping(L.pod(`gol${g.min}${g.klubId}`), k, r, domGol ? slD : slG, (domGol ? tzD : tzG).rodzaj, { wynik: domGol ? w : -w, min: minZ, derby: !!m.bezp.derby, zgoda: !!m.zgodaMecz, gol: true, strzelec: nazw }, u);
    const ktoD = domGol ? (tzD.sila < 0.1 ? "Kibice przy barierce" : "Młyn") : "Klatka gości";
    const reakcjaDrugiej = m.zgodaMecz ? " Kibice drugiej drużyny biją brawo — zgoda to zgoda." : domGol ? (gosci > 0 ? L.jeden([" W klatce gości zwieszone głowy.", " Goście odpowiadają jeszcze głośniejszym dopingiem.", ""]) : "") : L.jeden([" Gospodarze gwiżdżą.", " Na reszcie stadionu cisza.", " Młyn odpowiada: „Walczyć do końca!”"]);
    out.push({ min: minZ, sektor: domGol ? "gospodarzy" : "gosci", rodzaj: z.realny ? "przyspiewka" : "doping", tekst: czysc(`${domGol ? "🎉" : "🎊"} ${ktoD} szaleje: „${z.tekst}”${reakcjaDrugiej}`) });
  }
  // przerwa (46' w 2. połowie — wpis o zejściu do szatni)
  if (m.polowa === 2 && m.min === 46) {
    const t = w > 0 ? L.jeden(["Do szatni piłkarze schodzili przy brawach.", "Przerwa przy oklaskach — trybuny zadowolone."]) : w < 0 ? L.jeden(["Na przerwę piłkarze gospodarzy schodzili przy gwizdach.", "Do szatni przy pomrukach niezadowolenia — kibice oczekują więcej."]) : L.jeden(["W przerwie młyn nie przestaje śpiewać.", "Przerwa: kolejki do bufetu, a w młynie zbiórka na kolejną oprawę."]);
    out.push({ min: 46, sektor: "gospodarzy", rodzaj: "atmosfera", tekst: `☕ ${t}` });
  }
  // końcówka: jedna minuta 76–86 z nerwami/presją
  if (m.polowa === 2 && m.min === minKonc) {
    const a = atmosferaMeczu(s, kd, kg, { widzowie: m.bezp.widzowie, pogoda, wynik: w, min: m.min });
    const t = a.nastroj === "nerwy" ? L.jeden(["Końcówka i nerwy — cały stadion na nogach.", "Kibice nie siedzą, wszyscy zerkają na zegar."]) : a.nastroj === "euforia" ? L.jeden(["Trybuny bawią się — meksykańska fala obiega stadion.", "„Ole!” przy każdym podaniu gospodarzy."]) : a.nastroj === "gwizdy" || a.nastroj === "protest" ? L.jeden(["Pierwsi kibice wychodzą przed końcem.", "Gwizdy po każdej stracie — cierpliwość się skończyła."]) : L.jeden(["Młyn podkręca tempo: „Jeszcze jeden zryw!”", "Trybuny pchają drużynę do przodu."]);
    out.push({ min: m.min, sektor: "oba", rodzaj: "atmosfera", tekst: `⏳ ${t}` });
  }
  // protest przy wysokiej porażce u siebie (raz)
  if (m.polowa === 2 && w <= -3 && m.min === 70 && tzD.sila > 0.15) {
    out.push({ min: 70, sektor: "gospodarzy", rodzaj: "atmosfera", tekst: L.jeden(["🙅 Młyn odwraca się plecami do boiska i zwija flagi — protest przeciw grze drużyny.", "🙅 Na płocie zawisa szybko namalowany transparent: „Ambicji!” — doping milknie na dziesięć minut.", "🙅 Kibice skandują: „Grać, a nie spacerować!”"]) });
  }
  // zwykły doping (rzadko, żeby nie zagłuszyć relacji; na zmianę z gośćmi)
  if (!m.koniec && losDop < (tzD.sila > 0.3 ? 0.035 : 0.02)) {
    const goscie = gosci > 0 && L.szansa(m.zgodaMecz ? 0.5 : 0.3);
    const k = goscie ? kg : kd, r = goscie ? kd : kg;
    const z = doping(L.pod("dop"), k, r, goscie ? slG : slD, (goscie ? tzG : tzD).rodzaj, { wynik: goscie ? -w : w, min: m.min, derby: rel === "derby", zgoda: rel === "zgoda", kosa: relacjaKlubow(s, k.id, r.id)?.typ === "kosa" }, u);
    const kto = m.zgodaMecz ? `Wspólna trybuna (dla ${D(k)})` : goscie ? "Klatka gości" : tzD.sila < 0.1 ? "Kibice przy barierce" : "Młyn";
    out.push({ min: m.min, sektor: goscie ? "gosci" : "gospodarzy", rodzaj: z.realny ? "przyspiewka" : "doping", tekst: `🎵 ${kto}: „${z.tekst}”` });
  }
  if (m.koniec) out.push(...kibicePoMeczu(s, m));
  return out;
}

/** Po ostatnim gwizdku: podziękowania pod sektorem, fetowanie, gwizdy albo protest. */
export function kibicePoMeczu(s: StanGry, m: MeczLive): WpisKibicow[] {
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg || !m.bezp || m.bezp.widzowie <= 0) return [];
  const L = new Los(`po:${kd.id}:${kg.id}:${s.sezon}:${s.kolejka}:${m.gd}:${m.gg}`);
  const w = m.gd - m.gg, out: WpisKibicow[] = [];
  const tzD = tozsamosc(s, kd), tzG = tozsamosc(s, kg);
  const z = doping(L.pod("kon"), kd, kg, slotyKlubu(s, kd, tzD, kg, tzG), tzD.rodzaj, { wynik: w, min: 90, derby: !!m.bezp.derby, zgoda: !!m.zgodaMecz, koniec: true }, uzyteMeczu(m));
  const pod = w > 0 ? L.jeden([`Piłkarze ${D(kd)} pod młynem — wspólne „${z.tekst}”`, `Drużyna dziękuje kibicom, trybuny odpowiadają: „${z.tekst}”`, `Zawodnicy skaczą razem z młynem — „${z.tekst}”`])
    : w === 0 ? L.jeden([`Brawa za walkę, choć niedosyt — z trybun słychać: „${z.tekst}”`, `Piłkarze podchodzą pod sektor, kibice biją brawo — remis szanują`])
    : w >= -2 ? L.jeden([`Piłkarze podchodzą pod sektor ze spuszczonymi głowami; młyn: „${z.tekst}”`, `Część kibiców bije brawo, część gwiżdże — „${z.tekst}”`])
    : L.jeden([`Kibice nie chcą rozmawiać z piłkarzami — młyn skanduje: „${z.tekst}”`, `Drużyna schodzi przy gwizdach, na płocie transparent: „Wstydu oszczędźcie”`]);
  out.push({ min: 90, sektor: "gospodarzy", rodzaj: "po_meczu", tekst: `👏 ${czysc(pod)}.`.replace(/\.\.$/, ".") });
  if ((m.sektorGosci ?? 0) > 0 && !m.zgodaMecz) out.push({ min: 90, sektor: "gosci", rodzaj: "po_meczu", tekst: w < 0 ? `🎊 Goście świętują w klatce — piłkarze ${D(kg)} podbiegają pod sektor.` : L.jeden([`🚌 Kibice ${D(kg)} czekają w klatce, aż policja wypuści ich do autokarów.`, `🚌 Klatka gości zostaje na trybunie jeszcze kwadrans po meczu — taka procedura.`]) });
  if (m.zgodaMecz) out.push({ min: 90, sektor: "oba", rodzaj: "po_meczu", tekst: "🤝 Po meczu wspólne zdjęcie obu grup przy płocie i wymiana szalików." });
  return out;
}
