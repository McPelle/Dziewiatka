// Kibice z charakterem — zwłaszcza na derbach i meczach podwyższonego ryzyka: graffiti na sektorze gości,
// transparenty z docinkami, przyśpiewki, skradziona flaga wywieszona do góry nogami, protest milczenia,
// pociąg specjalny pod eskortą, szarpanina przy płocie „klatki" — z karami i wpływem na doping.
// Sektor gości wg przepisów PZPN: co najmniej 5% udostępnionych miejsc dla zorganizowanej grupy gości
// (uchwała PZPN II/85), wydzielony sektor z trwałym ogrodzeniem min. 2,2 m (podręczniki licencyjne I–II ligi).
import { losInt, szansa, wybierz } from "./losuj";
import { dopKlubu, narzKlubu } from "./odmiana";
import type { Klub, StanGry } from "./types";
import { kulturaTrybun } from "./flagi";
import { losujAkcje, type Ctx } from "./akcjeKatalog";
import { jestPrzyjazn } from "./derby";
import { druzynaKibicow } from "./kibiceRelacje/druzyna";
import { GRUPY_KIBICOW } from "../data/grupyKibicow";
import { wyjazdKibicow } from "./generatorKibicow";
import { Los } from "./generatorKibicow/los";
import { faktyRywala, pokazaneZaczepki, zaczepkaNaRywala, zapamietajZaczepke } from "./generatorKibicow/zaczepki";
import { wMiejscowosci } from "./generatorKarier/miejsca";

export interface AkcjaKibicow { min: number; tekst: string; sektor: "gospodarzy" | "gosci"; transparent?: string; /** PK35: napis namalowany na ścianie sektora gości (widać go cały mecz) */ graffiti?: string; kara?: number; doping?: number; szkody?: number; opoznienie?: number; zatrzymani?: number; wizual?: import("./akcjeKatalog").Wizual }

/** Sektor gości wg przepisów PZPN: co najmniej 5% udostępnionych miejsc na każdym meczu, także na derbach (podręczniki licencyjne I ligi 2026/27 i II ligi 2025/26;
 *  uchwała Zarządu PZPN II/85), w III lidze nie mniej niż 50 miejsc (przepisy licencyjne III ligi 2022/23) — sprawdzone 30.12.2026. Kluby gry trzymają się
 *  minimum; gracz może dać więcej. IV liga i niżej: ta sama zasada przy ogrodzonym sektorze (MODEL). */
export const MIN_SEKTOR_GOSCI = 0.05, MIN_MIEJSC_GOSCI = 50;
export function sektorGosci(s: StanGry, k: Klub, _derby?: boolean): { miejsca: number; procent: number; klatka: boolean; zamkniety: boolean } {
  const procent = k.id === s.mojKlub ? s.sektorGosciProcent ?? MIN_SEKTOR_GOSCI : MIN_SEKTOR_GOSCI;
  const zamkniety = k.id === s.mojKlub && procent <= 0;
  const klatka = k.poziom <= 4 || k.pojemnosc >= 1000; // liga centralna lub impreza masowa — wydzielony, ogrodzony sektor
  const miejsca = Math.round(k.pojemnosc * Math.max(0, procent));
  return { miejsca: zamkniety || !klatka ? miejsca : Math.max(miejsca, Math.min(MIN_MIEJSC_GOSCI, k.pojemnosc)), procent, klatka, zamkniety };
}

/** Wspólna „ziemia" derbów — do graffiti i transparentów (np. Trójmiasto dla Gdańska i Gdyni). */
function teren(kd: Klub, kg: Klub): string {
  const m = [kd.miasto, kg.miasto];
  if (m.some((x) => /Gdańsk|Gdynia|Sopot/.test(x)) && m.some((x) => /Gdańsk|Gdynia|Sopot/.test(x)) && kd.miasto !== kg.miasto) return "Trójmiasto";
  if (kd.miasto === kg.miasto) return kd.miasto;
  return kd.miasto; // transparent gospodarzy: „KRAKÓW – TWIERDZA” (mianownik, prawdziwa miejscowość klubu)
}
/** Okolicznik miejsca stadionu gospodarzy z adresu klubu: „przy ul. Sportowej” (ulica w dopełniaczu/miejscowniku — przymiotnik
 *  -a → -ej, nazwisko w dopełniaczu bez zmian: „przy ul. Mickiewicza”), a gdy adres to sama wieś z numerem — „w Ujanowicach”. */
export function gdzieStadion(k: Pick<Klub, "adres" | "miasto">): string {
  const seg0 = (k.adres ?? "").split(",")[0].replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const prefiks = /^(al\.|aleja)\s+/i.test(seg0) ? "al." : "ul.";
  const nazwa = seg0.replace(/^(ul\.|al\.|aleja|ulica)\s*/i, "").replace(/(\s+\d+[a-zA-Z]?(\/\d+)?)+$/, "").trim();
  const wies = !nazwa || nazwa === k.miasto || /^(pl\.|plac|os\.|osiedle)\b/i.test(nazwa) || (!/^(ul\.|al\.)/i.test(seg0) && !(k.adres ?? "").includes(","));
  if (wies) return wMiejscowosci(k.miasto);
  // jednowyrazowe przymiotnikowe nazwy ulic: Sportowa → Sportowej, Długa → Długiej, Zakopiańska → Zakopiańskiej;
  // dopełniacze (Mickiewicza, Chopina, Kościuszki) i nazwy wielowyrazowe (Wojska Polskiego) — bez zmian
  if (!nazwa.includes(" ")) return `przy ${prefiks} ${/(ga|ka)$/.test(nazwa) ? nazwa.slice(0, -1) + "iej" : /(owa|ewa|[^i]na|ła|wa)$/.test(nazwa) ? nazwa.slice(0, -1) + "ej" : nazwa}`;
  return `przy ${prefiks} ${nazwa}`;
}
const krotko = (k: Klub) => k.nazwa.split(" ").filter((w) => w.length > 2 && !/^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|MZKS|ZKS|FC|II|III)$/.test(w))[0] ?? k.nazwa;

/** Plan akcji kibiców na mecz (oba sektory). Na zwykłych meczach rzadko i grzecznie, na derbach — z pazurem. */
export function akcjeKibicow(s: StanGry, kd: Klub, kg: Klub, derby: boolean, ryzyko: boolean, gosciWidzow: number): AkcjaKibicow[] {
  const out: AkcjaKibicow[] = [];
  const goscie = gosciWidzow > 0;
  const T = teren(kd, kg), D = krotko(kd), G = krotko(kg);
  // oflagowanie płotu: flagi dzielnic, fanklubów, grup; młyn z gniazdowym
  const kd0 = kulturaTrybun(s, kd), kg0 = kulturaTrybun(s, kg);
  if (kd0.flagi.length >= 3) out.push({ min: 0, sektor: "gospodarzy", tekst: `🚩 Płot obwieszony flagami (${kd0.flagi.length}): ${kd0.flagi.slice(1, 5).map((f) => `„${f.tekst}”`).join(", ")}… ${kd0.gniazdowy ? `W ${kd0.mlyn.toLowerCase()} gniazdowy z megafonem i bęben.` : ""}` });
  // Skala wyjazdu: „klatka” (wydzielony, ogrodzony sektor) jest na stadionach lig centralnych i imprez masowych; w klasie B
  // kilku kibiców gości stoi za barierką przy linii — bez sektora, sektorówek i krzesełek do wyrywania.
  const sk = sektorGosci(s, kd, derby);
  const malaGrupa = gosciWidzow < 40, bezKlatki = !sk.klatka;
  const amatorskie = kd.poziom >= 7 || (kd.pojemnosc ?? 0) < 800; // klasy A–C / kameralne obiekty
  if (goscie && kg0.flagi.length >= 1) {
    const ek = kg0.flagi.filter((f) => f.typ === "ekipa"); const fl = [...ek, ...kg0.flagi.filter((f) => f.typ !== "ekipa").slice(0, Math.max(1, 3 - ek.length))];
    if (malaGrupa || bezKlatki) {
      const ilu = gosciWidzow <= 4 ? "Garstka kibiców" : gosciWidzow < 10 ? "Kilku kibiców" : gosciWidzow < 20 ? "Kilkunastu kibiców" : gosciWidzow < 30 ? "Dwudziestu kilku kibiców" : gosciWidzow < 100 ? "Kilkudziesięciu kibiców" : `Ok. ${Math.round(gosciWidzow / 10) * 10} kibiców`;
      const garstka = gosciWidzow <= 4; // „garstka” — rodzaj żeński; liczebniki („kilku”, „kilkunastu”) — forma nijaka
      const gdzie = bezKlatki ? wybierz(["stoi za barierką przy linii", garstka ? "zajęła miejsce przy płocie za bramką" : "zajęło miejsce przy płocie za bramką", garstka ? "stanęła przy barierce obok ławki gości" : "stanęło przy barierce obok ławki gości", "stoi w rogu przy chorągiewce, z dala od miejscowych"]) : garstka ? "zajęła skrawek pustego sektora gości" : "zajęło skrawek pustego sektora gości";
      // smaczki niższych lig: kto i jak przyjechał na mecz „za wsią” (realia klas A–C)
      const smaczek = bezKlatki && szansa(0.6) ? wybierz([
        " Przyjechali busem prezesa, kierowca został na meczu",
        " Część dojechała rowerami polną drogą",
        " Znają wszystkich zawodników, więc dopingują ich po imieniu",
        " Z termosem herbaty i kiełbasą z przyklubowego grilla",
        " Jeden przyniósł bęben, pozostali klaszczą do rytmu",
        " Wśród nich ojcowie i dziewczyny zawodników — najgłośniej przy każdym rzucie rożnym",
      ]) + "." : "";
      out.push({ min: 0, sektor: "gosci", tekst: `🚩 ${ilu} ${dopKlubu(kg.nazwa)} ${gdzie}${fl.length ? `; na barierce zawisła flaga „${fl[0].tekst}”` : ""}.${smaczek}` });
    } else out.push({ min: 0, sektor: "gosci", tekst: `🚩 W klatce gości zawisły flagi ${dopKlubu(kg.nazwa)}: ${fl.map((f) => `„${f.tekst}”`).join(", ")}${ek.length ? " — ekipa jak zawsze na wyjeździe" : ""}.` });
  }
  if (derby && !bezKlatki && !malaGrupa && szansa(0.12)) {
    const kto = szansa(0.5) ? "gosci" : "gospodarzy";
    const fl = (kto === "gosci" ? kd0 : kg0).flagi.find((f) => f.typ === "dzielnica" || f.typ === "fanklub") ?? (kto === "gosci" ? kd0 : kg0).flagi[0];
    out.push({ min: losInt(10, 40), sektor: kto, tekst: `🚩 Sensacja na trybunach: w sektorze ${kto === "gosci" ? "gości" : "gospodarzy"} wywieszono do góry nogami flagę „${fl.tekst}”, skradzioną kibicom ${kto === "gosci" ? kd.nazwa : kg.nazwa}. Drugi sektor wrze — według niepisanych zasad grupa, która straciła flagę, musi ją zwinąć na zawsze.`, transparent: `${fl.tekst} — DO GÓRY NOGAMI`, doping: kto === "gospodarzy" ? 2 : -2 });
  }
  // duży katalog zachowań kibiców (przed meczem, w trakcie, po; trybuna, klatka, dach, murawa, parking, miasto, dworzec)
  const ctx: Ctx = { D, G, miastoD: kd.miasto, miastoG: kg.miasto, teren: T, flagaD: kd0.flagi.find((f) => f.typ === "dzielnica" || f.typ === "fanklub")?.tekst ?? D, flagaG: kg0.flagi.find((f) => f.typ === "dzielnica" || f.typ === "fanklub")?.tekst ?? G, mlyn: kd0.mlyn, gdzie: gdzieStadion(kd) };
  // PW1: na derbach i przy kosie młyn (a potem klatka gości) wywiesza zaczepkę ułożoną pod dzisiejszego rywala; wulgarna — wykropkowana i karana.
  // Własne ziarno meczu: losowania pozostałych akcji i silnika bez zmian.
  const LZ = new Los(`zaczepki|${s.sezon}|${s.kolejka}|${kd.id}|${kg.id}`), uz = new Set<string>(), fD = faktyRywala(s, kd, kg, derby, sk.miejsca > 0 ? gosciWidzow / sk.miejsca : undefined), fG = faktyRywala(s, kg, kd, derby, undefined, kd), nrM = `${s.sezon}|${s.kolejka}|${kd.id}|${kg.id}`, swoj = kd.id === s.mojKlub || kg.id === s.mojKlub, bylyD = pokazaneZaczepki(s, kd.nazwa, nrM), bylyG = pokazaneZaczepki(s, kg.nazwa, nrM);
  ctx.docD = zaczepkaNaRywala(LZ.pod("katalogD"), fD, { bezWulgarnych: true, uzyte: bylyD }).tekst; ctx.docG = zaczepkaNaRywala(LZ.pod("katalogG"), fG, { goscie: true, bezWulgarnych: true, uzyte: bylyG }).tekst; uz.add(ctx.docD); uz.add(ctx.docG);
  if (ryzyko && !amatorskie && !zgodaKibicow(s, kd, kg)) {
    const zacz = (sektor: "gospodarzy" | "gosci", L: Los, min: number) => { const z = zaczepkaNaRywala(L, sektor === "gosci" ? fG : fD, { goscie: sektor === "gosci", uzyte: new Set([...uz, ...(sektor === "gosci" ? bylyG : bylyD)]) }); uz.add(z.tekst); if (swoj) zapamietajZaczepke(s, sektor === "gosci" ? kg.nazwa : kd.nazwa, nrM, z.tekst);
      out.push({ min, sektor, tekst: `😏 ${sektor === "gosci" ? "Klatka gości odpowiada transparentem" : `${kd0.mlyn}: nad głowami rozwija się transparent do rywala`}: „${z.tekst}”.${z.wulgarna ? " Delegat notuje treść — klubowi grozi kara." : ""}`, transparent: z.tekst.toUpperCase(), doping: 1, kara: z.wulgarna ? 2 : 0 }); };
    if (kd0.pirotechnika >= 0.3) { const m1 = LZ.int(6, 32); zacz("gospodarzy", LZ.pod("dom"), m1); if (goscie && !bezKlatki && !malaGrupa && kg0.pirotechnika >= 0.3) zacz("gosci", LZ.pod("gosc"), m1 + LZ.int(5, 24)); }
  }
  for (const { wzor, min, sektor } of losujAkcje({ dom: Math.min(1, kd0.pirotechnika / 0.9), gosc: Math.min(1, kg0.pirotechnika / 0.9) }, derby, ryzyko, goscie, ctx)) {
    // bez ogrodzonego sektora albo z garstką gości: odpadają akcje „klatki” i sektora gości (sektorówka, krzesełka, siatka…)
    if ((bezKlatki || malaGrupa) && (wzor.miejsce === "klatka" || /klatk|sektor\S* gości/i.test(wzor.tekst(ctx)))) continue;
    if (malaGrupa && sektor === "gosci" && (wzor.miejsce === "dworzec" || wzor.miejsce === "miasto")) continue; // garstka nie oblepia miasta i nie jedzie „specjalem”
    // klasy A–C i małe boiska: co najwyżej drobne incydenty — bez starć z policją, zniszczeń i „zamieszek w mieście” (skala do frekwencji)
    if (amatorskie && ((wzor.szkody ?? 0) > 0 || (wzor.kara ?? 0) >= 3 || (wzor.zatrzymani?.[0] ?? 0) >= 3 || ((wzor.miejsce === "miasto" || wzor.miejsce === "dworzec" || wzor.miejsce === "okolice") && (wzor.kara ?? 0) >= 2))) continue;
    out.push({ min, sektor, tekst: wzor.tekst(ctx), transparent: wzor.wizual === "graffiti" ? undefined : wzor.transparent?.(ctx) /* napis na murze to nie płótno na trybunie */, ...(wzor.id === "graffiti_sektor_gosci" ? { graffiti: wzor.transparent?.(ctx) } : {}), kara: wzor.kara, szkody: wzor.szkody, opoznienie: wzor.opoznienie, doping: wzor.doping,
      ...(swoj && /^transparent_docinek/.test(wzor.id) ? (zapamietajZaczepke(s, sektor === "gosci" ? kg.nazwa : kd.nazwa, nrM, sektor === "gosci" ? ctx.docG! : ctx.docD!), {}) : {}),
      zatrzymani: wzor.zatrzymani ? losInt(wzor.zatrzymani[0], wzor.zatrzymani[1]) : undefined, wizual: wzor.wizual });
  }
  if (!out.some((a) => a.min > 0) && (kd.poziom <= 5 || derby) && szansa(0.35)) out.push({ min: losInt(15, 70), sektor: "gospodarzy", tekst: `🥁 Gniazdo dopingu nie odpuszcza: bęben, gardła i „${D}, ${D}, ${D}!” przez cały mecz.`, doping: 1 });
  return out.sort((a, b) => a.min - b.min);
}

/** Kara za akcję (gospodarz odpowiada za swój stadion; za sektor gości kara idzie do gości — tu liczymy tylko Twój klub). */
export function karaZaAkcje(k: Klub, a: AkcjaKibicow): number {
  if (!a.kara) return 0;
  return Math.round(([30000, 15000, 7000, 3000, 1500, 900, 500, 400, 300][Math.min(8, k.poziom - 1)] * a.kara) / 100) * 100;
}
/** Rachunek za zniszczenia (płaci klub, którego kibice niszczyli). */
export function szkodyZaAkcje(gospodarz: Klub, a: AkcjaKibicow): number {
  if (!a.szkody) return 0;
  return Math.round(([25000, 12000, 6000, 3000, 1500, 900, 500, 350, 250][Math.min(8, gospodarz.poziom - 1)] * a.szkody * (0.7 + Math.random() * 0.6)) / 100) * 100;
}

/** Zgoda kibicowska między klubami (lista przyjaźni gry + potwierdzone zgody z danych o grupach). */
export function zgodaKibicow(s: StanGry, a0: Klub, b0: Klub): string | null {
  const z = jestPrzyjazn(s, a0.id, b0.id); if (z) return z;
  const a = druzynaKibicow(s, a0), b = druzynaKibicow(s, b0); if (a.id === b.id) return null; // rezerwy = kibice 1. drużyny
  const za = GRUPY_KIBICOW[a.nazwa]?.zgody ?? [], zb = GRUPY_KIBICOW[b.nazwa]?.zgody ?? [];
  const pasuje = (lista: string[], k: Klub) => lista.some((x) => k.nazwa.includes(x) || x.includes(krotko(k)));
  return pasuje(za, b) || pasuje(zb, a) ? `Zgoda ${krotko(a)} – ${krotko(b)}` : null;
}

// ——— wsparcie zgód, układów i obozu na meczu ———
import { RELACJE_KIBICOW } from "../data/relacjeKibicow";
import { AFILIACJE_DODATKOWE, ZGODNE_OBOZY } from "../data/obozy";
import { AFILIACJE } from "../data/derby";
import { odlegloscDrogowa } from "../data/miasta";
import { najblizejStadionu } from "./mapaKibicow";
/** Kto przyjedzie wesprzeć daną drużynę: zgody/układy (bliskie lub na derby z daleka) i lokalne kluby z obozu (na derby). */
export function wsparcieKibicow(s: StanGry, klub0: Klub, miastoMeczu: string, derby: boolean, rywal0?: Klub): Klub[] {
  const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
  const out = new Map<string, Klub>();
  // rezerwy (II, III): wspierają je zgody pierwszej drużyny (kibiceRelacje/druzyna.ts); własny klub nie „wspiera”
  const klub = druzynaKibicow(s, klub0), rywal = rywal0 ? druzynaKibicow(s, rywal0) : undefined;
  const dodaj = (n: string | undefined) => { const k = n ? poNazwie.get(n) : undefined; if (k && k.id !== klub.id && k.id !== klub0.id && !k.rezerwaDla) out.set(k.nazwa, k); };
  // zgody i układy
  for (const r of RELACJE_KIBICOW) if (r.typ !== "kosa" && (r.a === klub.nazwa || r.b === klub.nazwa)) {
    const inny = poNazwie.get(r.a === klub.nazwa ? r.b : r.a); if (!inny) continue;
    const d = odlegloscDrogowa(inny.miasto, miastoMeczu);
    // „rywal przyjaciela jest rywalem" — zgoda przyjeżdża z daleka, gdy partner gra z jej wrogiem
    const wrogPartnera = !!rywal && RELACJE_KIBICOW.some((x) => x.typ === "kosa" && ((x.a === inny.nazwa && x.b === rywal.nazwa) || (x.b === inny.nazwa && x.a === rywal.nazwa)));
    if (d <= (derby || wrogPartnera ? 500 : r.typ === "zgoda" ? 320 : 160) || (r.typ === "zgoda" && (derby || wrogPartnera))) dodaj(inny.nazwa); // zgody jeżdżą daleko
    else { const bl = najblizejStadionu(inny.nazwa, miastoMeczu); if (bl && bl.km <= 60) dodaj(inny.nazwa); } // KM1: klub jest daleko, ale jego kibice mieszkają pod stadionem
  }
  // zgodne obozy (np. Arka–Lech–Cracovia)
  for (const [a, b] of ZGODNE_OBOZY) if (a === klub.nazwa || b === klub.nazwa) { const inny = poNazwie.get(a === klub.nazwa ? b : a); if (inny && (derby || odlegloscDrogowa(inny.miasto, miastoMeczu) <= 160)) dodaj(inny.nazwa); }
  // obóz: lokalne kluby sympatyzujące (na derby przyjeżdżają tłumnie)
  if (derby) for (const [n, patron] of [...Object.entries(AFILIACJE), ...Object.entries(AFILIACJE_DODATKOWE)]) if (patron === klub.nazwa) dodaj(n);
  return [...out.values()].slice(0, 12);
}

// ——— dojazdy na wyjazdy i życie zgód ———
/** Opis wyjazdu kibiców (środek transportu, eskorta, spotkania ze zgodami na trasie). */
export function dojazdKibicow(s: StanGry, gosc: Klub, gospodarz: Klub, ilu: number, derby: boolean): string | null {
  if (ilu <= 0) return null; void derby;
  // opis wyjazdu składa generator kibiców (odległość, liga, zgody/kosy, transport, eskorta) — engine/generatorKibicow/wyjazd.ts
  return wyjazdKibicow(s, gosc, gospodarz, { liczba: ilu }).opis;
}

/** Tydzień życia zgód: jubileusze, wspólne akcje, rzadko zerwanie zgody lub zawarcie nowej (dynamiczne relacje). */
export function tydzienZgod(s: StanGry, mojKlub: Klub): string | null {
  const moje = RELACJE_KIBICOW.filter((r) => r.typ !== "kosa" && (r.a === mojKlub.nazwa || r.b === mojKlub.nazwa));
  const dyn = (s.relacjeDyn ??= []);
  const r = Math.random();
  if (moje.length && r < 0.04) { const z = moje[Math.floor(Math.random() * moje.length)]; const inny = z.a === mojKlub.nazwa ? z.b : z.a;
    return `🎉 ${["Jubileusz zgody", "Wspólny turniej halowy", "Wspólna zbiórka charytatywna", "Wspólny wyjazd na mecz reprezentacji"][Math.floor(Math.random() * 4)]}: kibice ${dopKlubu(mojKlub.nazwa)} i ${dopKlubu(inny)}${Math.random() < 0.5 ? " — wymiana szalików i wspólna flaga „Zgoda na zawsze”" : ""}.`; }
  if (moje.length && r < 0.045) { const z = moje[Math.floor(Math.random() * moje.length)]; const inny = z.a === mojKlub.nazwa ? z.b : z.a;
    if (!dyn.some((x) => x.b === inny)) { dyn.push({ a: mojKlub.nazwa, b: inny, typ: "kosa", od: s.sezon }); return `💔 Zgoda zerwana! Kibice ${dopKlubu(mojKlub.nazwa)} wydają oświadczenie: ${inny} ${["zbliżył się z naszym wrogiem", "nie stanął po naszej stronie na wyjeździe", "zawarł układ z ekipą, z którą mamy kosę"][Math.floor(Math.random() * 3)]} — koniec przyjaźni, od teraz to kosa.`; } }
  if (r > 0.993) { // nowa zgoda: klub, który ma wspólnego wroga
    const wrogowie = new Set(RELACJE_KIBICOW.filter((x) => x.typ === "kosa" && (x.a === mojKlub.nazwa || x.b === mojKlub.nazwa)).map((x) => (x.a === mojKlub.nazwa ? x.b : x.a)));
    const kand = RELACJE_KIBICOW.filter((x) => x.typ === "kosa" && (wrogowie.has(x.a) || wrogowie.has(x.b))).map((x) => (wrogowie.has(x.a) ? x.b : x.a)).filter((n) => n !== mojKlub.nazwa && !moje.some((m) => m.a === n || m.b === n));
    const n = kand[Math.floor(Math.random() * kand.length)];
    if (n && !dyn.some((x) => x.b === n)) { dyn.push({ a: mojKlub.nazwa, b: n, typ: "uklad", od: s.sezon }); return `🤝 Nowy układ kibicowski: ${mojKlub.nazwa} i ${n} — „wróg mojego wroga”. Pierwsze wspólne flagi na trybunach.`; }
  }
  return null;
}

/** Liczebność delegacji zgody (wg źródeł: derby/mecz z wrogiem 50–300, mecz przyjaźni 800–1300, zwykły mecz 20–80). */
export function liczbaDelegacji(rodzaj: "derby" | "przyjazn" | "zwykly", silaKlubu: number): number {
  const [a, b] = rodzaj === "przyjazn" ? [800, 1300] : rodzaj === "derby" ? [50, 300] : [20, 80];
  return Math.round((a + Math.random() * (b - a)) * Math.max(0.15, Math.min(1, silaKlubu)));
}
/** Pozdrowienia dla zgód grających w tym samym czasie (młyn pozdrawia przyjaciół). */
export function pozdrowieniaZgod(s: StanGry, klub: Klub, kolejka: number): string | null {
  const zg = RELACJE_KIBICOW.filter((r) => r.typ === "zgoda" && (r.a === klub.nazwa || r.b === klub.nazwa)).map((r) => (r.a === klub.nazwa ? r.b : r.a));
  const graja = Object.values(s.kluby).filter((k) => zg.includes(k.nazwa) && s.ligi[k.poziom - 1]?.terminarz[kolejka]?.some(([a, b]) => a === k.id || b === k.id));
  if (!graja.length) return null;
  const x = graja[Math.floor(Math.random() * graja.length)];
  return `📣 Młyn pozdrawia przyjaciół: „Pozdrawiamy ${x.nazwa}!” — zgoda gra dziś swój mecz, kibice sprawdzają wynik w telefonach.`;
}
