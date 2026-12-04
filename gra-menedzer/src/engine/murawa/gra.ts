// Murawa w grze: dzień po dniu (hak dalejDzien w dzien.ts), decyzje gracza (koszenie, plan pielęgnacji, zabiegi, sprzęt,
// greenkeeper, podgrzewanie, projekty z przetargiem, imprezy), licencja (protokół podgrzewania, okres obowiązkowy),
// mecze (zużycie, ocena sędziego/delegata, kary, odwołania), UEFA (inspekcja w przeddzień), nagroda za murawę sezonu,
// kibice narzekający na boisko. Pogoda: generator pogody (ta sama aura co w meczu i prognozie).
import type { StanGry } from "../types";
import { okno, nrDaty, dataNr } from "../generatorPogody/przebieg";
import { lokalizacja } from "../generatorPogody/klimat";
import { hashTekstu } from "../generatorPogody/szum";
import { dateKolejki, dzienMeczuTygodnia, kalendarzSzczebla, poniedzialekTygodnia } from "../kalendarz";
import { oprawaSzczebla } from "../realizmMeczu/szczebel";
import { meczUefaDnia } from "../generatorPucharowEuropejskich/most";
import { BUDZET_SZCZEBLA, ZRODLA_CIEPLA, FIRMY_MURAWY, MIES_D, PROJEKTY, SKALA_SZCZEBLA, SPRZET, WZORY, ZABIEGI, powierzchnia, wymogiSzczebla, wysokoscSzczebla } from "./dane";
import { bramkoweMapy, jakoscMurawy, krokDnia, kosztZabiegu, minWysokoscSprzetu, prognozaWzrostu, slowoJakosci, sredniaMapy, u, wykonajZabieg, zuzyj } from "./model";
import { cienTrybun, nowyGreenkeeper, nowyStanMurawy, uzupelnijStan } from "./stan";
import { brakiMurawy, inspekcjaUefa, ocenaPoMeczu, ocenaSezonuAI, wOkresiePodgrzewania } from "./licencja";
import { zarejestrujStanMurawy } from "./hak";
import "./boiskoHak"; // korekta stanu boiska w dniu meczu z murawy klubu gracza (generatorPogody/boisko.ts)
import type { Greenkeeper, KluczSprzetu, KontekstMurawy, PogodaMurawy, RodzajProjektu, RodzajZabiegu, StanMurawy, TrybPodgrzewania, UstawieniaKoszenia, ZdarzenieMurawy } from "./typy";
import { imieINazwisko, zKlubem } from "../odmiana";

const wiad = (s: StanGry, t: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); };
const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const ziarno = (s: StanGry) => hashTekstu(`murawa|${s.ziarnoPogody ?? s.trenerSeed ?? s.slotId ?? s.mojKlub}`);
function ziarnoPog(s: StanGry): number { if (!s.ziarnoPogody) s.ziarnoPogody = s.trenerSeed ?? s.slotId ?? `${s.mojKlub}|${s.sezon}`; return hashTekstu(`pogoda|${s.ziarnoPogody}`); }
const lokKlubu = (s: StanGry) => { const k = s.kluby[s.mojKlub]; return lokalizacja(k.miasto, k.woj); };

/** Pogoda dni (generator pogody — ta sama aura co w meczu). */
export function pogodaMurawy(s: StanGry, od: number, doNr: number): PogodaMurawy[] { return okno(lokKlubu(s), ziarnoPog(s), od, doNr); }

function wymiaryKlubu(s: StanGry): { dl: number; sz: number } {
  try { const o = oprawaSzczebla(s, { domId: s.mojKlub, goscId: s.mojKlub }); return { dl: o.boisko.dl, sz: o.boisko.szer }; } catch { return { dl: 105, sz: 68 }; }
}

/** Stan murawy klubu gracza — tworzony przy pierwszym użyciu albo po zmianie klubu. */
export function zapewnijMurawe(s: StanGry, nr?: number): StanMurawy {
  const k = s.kluby[s.mojKlub];
  const dzis = nr ?? nrDaty(new Date(Date.UTC(s.sezon, 6, 1)));
  if (!s.murawa || s.murawa.klubId !== s.mojKlub) {
    s.murawa = nowyStanMurawy(k, dzis, s.sezon, wymiaryKlubu(s));
    s.murawa.budzet.limit = limitBudzetu(s);
    s.murawa.pamiec.kmSync = k.murawa ?? "";
  } else uzupelnijStan(s.murawa);
  zarejestrujStanMurawy(s);
  return s.murawa;
}

/** Migracja zapisu: stary zapis bez murawy działa bez zmian (stan powstaje w pierwszym dniu); istniejący — uzupełniony. */
export function migrujMurawe(s: StanGry): void {
  if (s.murawa) { if (s.murawa.klubId !== s.mojKlub) s.murawa = undefined; else uzupelnijStan(s.murawa); }
  zarejestrujStanMurawy(s);
}

/** Roczny budżet murawy przyznany przez zarząd (bez podgrzewania i inwestycji). */
export function limitBudzetu(s: StanGry): number {
  const k = s.kluby[s.mojKlub]; const [a, b] = BUDZET_SZCZEBLA[Math.max(0, Math.min(8, k.poziom - 1))];
  return Math.round((a + (b - a) * Math.max(0, Math.min(1, k.renoma ?? 0.4))) / 1000) * 1000;
}

/** Synchronizacja z polem klubu `murawa` (używanym przez mecz, urazy, trening, licencję, 3D) — w obie strony. */
function synchronizuj(s: StanGry, st: StanMurawy): void {
  const k = s.kluby[s.mojKlub]; const ext = k.murawa ?? "";
  if (ext !== (st.pamiec.kmSync ?? ext)) { // zmiana z innego miejsca gry (zakup „podgrzewanej murawy”, licencja po awansie, edytor)
    if (ext === "podgrzewana") st.podgrzewanie.jest = true;
    if (ext === "sztuczna" && st.nawierzchnia !== "sztuczna") { st.nawierzchnia = "sztuczna"; st.polozona = st.pamiec.ostatniNr; st.koszenie.wzor = "brak"; }
    if (ext === "naturalna" && st.nawierzchnia === "sztuczna") st.nawierzchnia = "naturalna";
  }
  k.murawa = st.nawierzchnia === "sztuczna" ? "sztuczna" : st.podgrzewanie.jest ? "podgrzewana" : "naturalna";
  st.pamiec.kmSync = k.murawa;
}

interface InfoMeczu { dzis: boolean; za: number; wielki: boolean; uefa: boolean; rywal?: string; nr: number }
/** Najbliższy mecz na płycie (liga u siebie albo UEFA u siebie) — w dniach od `nr`. */
function najblizszyMecz(s: StanGry, nr: number, data: Date): InfoMeczu {
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
  const n = Math.max(1, lg?.terminarz.length ?? 30);
  const kal = kalendarzSzczebla(lg?.nazwa ?? "", lg?.poziom ?? 1);
  let best: InfoMeczu = { dzis: false, za: 99, wielki: false, uefa: false, nr: nr + 99 };
  if (!s.okres && !s.koniecSezonu && lg) {
    for (let kk = s.kolejka; kk < Math.min(n, s.kolejka + 3); kk++) {
      const para = lg.terminarz[kk]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
      if (!para || para[0] !== s.mojKlub) continue;
      const pon = poniedzialekTygodnia(dateKolejki(s.sezon, n, kk, kal));
      const dzien = kk === s.kolejka ? dzienMeczuTygodnia(s) : 5;
      const d = new Date(pon); d.setDate(d.getDate() + dzien + (kk === s.kolejka ? 7 * Math.max(0, s.tydzienPrzerwy ?? 0) : 0));
      const nrM = nrDaty(d); if (nrM < nr) continue;
      const rywal = s.kluby[para[1]];
      const wielki = !!rywal && (rywal.renoma ?? 0) >= 0.8;
      best = { dzis: nrM === nr, za: nrM - nr, wielki, uefa: false, rywal: rywal?.nazwa, nr: nrM }; break;
    }
  }
  try { for (let i = 0; i <= 2; i++) { const d = new Date(data); d.setDate(d.getDate() + i); const m = meczUefaDnia(s, d); if (m?.uSiebie && i < best.za) { best = { dzis: i === 0, za: i, wielki: true, uefa: true, rywal: m.rywal, nr: nr + i }; break; } } } catch { /* UEFA ładowane leniwie */ }
  return best;
}

/** Liczba rozegranych meczów ligowych u siebie w sezonie + UEFA u siebie. */
function meczeUSiebie(s: StanGry): { liga: number; uefa: number; ostatniRywal?: string } {
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
  let liga = 0, ostatniRywal: string | undefined;
  for (const kol of lg?.wyniki ?? []) for (const w of kol ?? []) if (w?.dom === s.mojKlub && !w.anulowany) { liga++; ostatniRywal = s.kluby[w.gosc]?.nazwa; }
  let uefa = 0; const sz = s.uefa as { mojKlub?: string; mecze?: Record<string, { d: string; gd?: number | null }> } | undefined;
  if (sz?.mojKlub && sz.mecze) for (const m of Object.values(sz.mecze)) if (m.d === sz.mojKlub && m.gd != null) uefa++;
  return { liga, uefa, ostatniRywal };
}

function kontekst(s: StanGry, st: StanMurawy): KontekstMurawy {
  const k = s.kluby[s.mojKlub];
  return { poziom: k.poziom, pojemnosc: k.pojemnosc, zadaszenie: k.obiekty?.zadaszenie ?? 0, cien: cienTrybun(k), mecz: 0, trening: 0, ziarno: ziarno(s) ^ hashTekstu(st.klubId) };
}

/** Jednostki treningu na płycie głównej dziś. */
function treningNaGlownej(s: StanGry, st: StanMurawy, data: Date, mecz: InfoMeczu): number {
  if (st.plan.trening === "zakaz") return 0;
  const dow = (data.getDay() + 6) % 7; // 0 = poniedziałek
  if (mecz.dzis || dow === 0) return 0;
  if (st.plan.trening === "rozruch") return mecz.za === 1 ? 0.35 : 0;
  const zastepcze = st.boiskoTreningoweSztuczne || (s.kluby[s.mojKlub].obiekty?.baza ?? 0) >= 1;
  if (zastepcze) return mecz.za === 1 ? 0.35 : 0;
  const k = s.kluby[s.mojKlub];
  const dniTr = k.poziom <= 4 ? [1, 2, 3, 4] : k.poziom <= 6 ? [1, 3, 4] : [2, 4];
  return dniTr.includes(dow) ? (mecz.za === 1 ? 0.35 : 1) : 0;
}

/** Dzień murawy (hak w dalejDzien). Zwraca wiadomości dodane do skrzynki. */
export function dzienMurawy(s: StanGry, data: Date): void {
  const k = s.kluby[s.mojKlub]; if (!k) return;
  const nr = nrDaty(data);
  const st = zapewnijMurawe(s, nr);
  synchronizuj(s, st);
  if (st.pamiec.ostatniNr >= nr) return;
  const z = kontekst(s, st);
  // zaległe dni (przerwa między sezonami, wczytanie starego zapisu) — po cichu, do 120 dni
  const od = Math.max(st.pamiec.ostatniNr + 1, nr - 120);
  const dni = pogodaMurawy(s, od, nr);
  const mecz = najblizszyMecz(s, nr, data);
  st.nastepnyMecz = mecz.za < 99 ? { nr: mecz.nr, wielki: mecz.wielki, uefa: mecz.uefa, rywal: mecz.rywal } : undefined;
  nowySezonBudzetu(s, st);
  for (const p of dni) {
    const dzis = p.nr === nr;
    const r = krokDnia(st, p, { ...z, trening: dzis ? treningNaGlownej(s, st, data, mecz) : 0 }, dzis ? mecz.za : 9);
    if (dzis) {
      const tr = treningNaGlownej(s, st, data, mecz);
      if (tr > 0) zuzyj(st, tr, "trening", p, z.ziarno);
    }
    rozlicz(s, st, r.koszt, r.pozycje, r.podgrzewanie);
    st.sezonStat.mmOpadu += p.opad;
    if (dzis) for (const e of r.zd) if ((e.waga ?? 0) >= 2) wiad(s, e.tekst);
    if (dzis) dziennik(st, r.zd);
    if (p.nr % 3 === 0) { st.historia.push({ nr: p.nr, j: jakoscMurawy(st, k.poziom), h: Math.round(st.wysokosc), g: Math.round(st.gestosc * 100) / 100, z: Math.round(sredniaMapy(st.mapa) * 100) / 100 }); if (st.historia.length > 260) st.historia.splice(0, st.historia.length - 260); }
    if (wOkresiePodgrzewania(k.poziom, p.nr) && st.podgrzewanie.jest && st.podgrzewanie.tryb === "wyl") st.podgrzewanie.dniWylWOkresie++;
  }
  const p = dni[dni.length - 1];
  poMeczu(s, st, p);
  przedMeczem(s, st, p, mecz);
  licencjaDnia(s, st, p);
  projektyDnia(s, st, p);
  imprezyDnia(s, st, p);
  ludzieDnia(s, st, p, data);
  smaczki(s, st, p, mecz);
  synchronizuj(s, st);
}

function dziennik(st: StanMurawy, zd: ZdarzenieMurawy[]) { void st; void zd; }

function rozlicz(s: StanGry, st: StanMurawy, koszt: number, pozycje: Record<string, number>, podgrzewanie: number) {
  if (koszt <= 0) return;
  s.kluby[s.mojKlub].kasa -= koszt;
  st.budzet.wydano += koszt - podgrzewanie; st.budzet.podgrzewanie += podgrzewanie;
  for (const [x, v] of Object.entries(pozycje)) st.budzet.pozycje[x] = (st.budzet.pozycje[x] ?? 0) + v;
}
function wydaj(s: StanGry, st: StanMurawy, klucz: string, kwota: number) { rozlicz(s, st, kwota, { [klucz]: kwota }, 0); }

function nowySezonBudzetu(s: StanGry, st: StanMurawy) {
  if (st.budzet.sezon === s.sezon) return;
  // nagroda za murawę sezonu (rozliczenie poprzedniego) i statystyki
  rozstrzygnijNagrode(s, st);
  st.budzet = { sezon: s.sezon, limit: limitBudzetu(s), wydano: 0, pozycje: {}, podgrzewanie: 0, kary: 0 };
  st.sezonStat = { sezon: s.sezon, mecze: 0, odwolane: 0, kary: 0, sumaOcen: 0, ileOcen: 0, minOcena: 6, dniPodgrzewania: 0, mmOpadu: 0 };
  st.podgrzewanie.dniWylWOkresie = 0;
  st.wymiary = wymiaryKlubu(s);
}

function rozstrzygnijNagrode(s: StanGry, st: StanMurawy) {
  const ss = st.sezonStat; if (!ss || ss.ileOcen < 5) return;
  const k = s.kluby[s.mojKlub]; const lg = s.ligi[k.poziom - 1]; if (!lg) return;
  const moja = ss.sumaOcen / ss.ileOcen;
  const z = ziarno(s) ^ ss.sezon;
  const ranking = lg.kluby.filter((id) => id !== s.mojKlub).map((id) => ocenaSezonuAI(id, k.poziom, s.kluby[id]?.murawa === "podgrzewana", z)).sort((a, b) => b - a);
  const miejsce = 1 + ranking.filter((x) => x > moja).length;
  const nazwa = k.poziom <= 3 ? "Najlepiej przygotowane boisko sezonu (ranking ocen sędziów)" : "Najlepsze boisko w lidze (ankieta sędziów ZPN)";
  if (miejsce <= 3) {
    st.nagrody.push({ sezon: ss.sezon, miejsce, nazwa });
    k.renoma = Math.min(1, (k.renoma ?? 0.5) + (miejsce === 1 ? 0.01 : 0.004));
    wiad(s, miejsce === 1 ? `🏆 ${nazwa}: pierwsze miejsce w lidze (średnia ${moja.toFixed(2).replace(".", ",")} w skali 1–6)!${st.greenkeeper ? ` Wyróżnienie dla greenkeepera — ${imieINazwisko(st.greenkeeper)}.` : ""}`
      : `🥈 Murawa sezonu: ${miejsce}. miejsce w lidze (średnia ocen ${moja.toFixed(2).replace(".", ",")}).`);
  }
}

/** Po meczu na płycie: zużycie, ocena sędziego/delegata, kara, odwołanie. */
function poMeczu(s: StanGry, st: StanMurawy, p: PogodaMurawy) {
  const k = s.kluby[s.mojKlub];
  const m = meczeUSiebie(s);
  const zal = s.zaleglosc ?? 0;
  if (st.pamiec.meczeLigi < 0 || m.liga < st.pamiec.meczeLigi) { st.pamiec.meczeLigi = m.liga; st.pamiec.meczeIn = m.uefa; (st.pamiec as { zal?: number }).zal = zal; return; }
  const nowe = m.liga - st.pamiec.meczeLigi, noweU = Math.max(0, m.uefa - st.pamiec.meczeIn);
  const pz = st.pamiec as { zal?: number };
  if (zal > (pz.zal ?? zal) && nowe > 0) { st.sezonStat.odwolane++; if (st.podgrzewanie.jest && st.podgrzewanie.tryb === "wyl" && k.poziom <= 2) { const kara = 25_000; wydaj(s, st, "kary", kara); st.budzet.kary += kara; st.sezonStat.kary += kara; wiad(s, `⚖️ Mecz u siebie nie odbył się, a instalacja podgrzewania była wyłączona — kara organizacyjna ${zl(kara)} i koszty zwrotu biletów.`); } }
  pz.zal = zal;
  for (let i = 0; i < nowe + noweU; i++) {
    const uefa = i >= nowe;
    zuzyj(st, uefa ? 1.05 : 1, "mecz", p, ziarno(s) + i);
    const o = ocenaPoMeczu(st, k.poziom, p.nr + i, ziarno(s), uefa);
    st.oceny.unshift({ nr: p.nr, ocena: o.ocena, kto: o.kto, uwagi: o.uwagi.join(", "), rywal: uefa ? undefined : m.ostatniRywal });
    if (st.oceny.length > 60) st.oceny.length = 60;
    st.sezonStat.mecze++; st.sezonStat.sumaOcen += o.ocena; st.sezonStat.ileOcen++; st.sezonStat.minOcena = Math.min(st.sezonStat.minOcena, o.ocena);
    if (o.kara > 0) { wydaj(s, st, "kary", o.kara); st.budzet.kary += o.kara; st.sezonStat.kary += o.kara; wiad(s, `⚖️ ${k.poziom <= 1 ? "Komisja Ligi" : k.poziom <= 3 ? "Wydział Dyscypliny PZPN" : "Wydział Dyscypliny ZPN"}: kara ${zl(o.kara)} za nienależyte przygotowanie boiska (${o.uwagi.join(", ") || "zła murawa"}).`); }
    else if (o.ocena <= 3 || o.ocena >= 5.5 || u(ziarno(s), p.nr, 3) < 0.25) wiad(s, `🌱 ${o.tekst}`);
    const j = jakoscMurawy(st, k.poziom);
    if (j < 48 && u(ziarno(s), p.nr, 5) < 0.45) wiad(s, `💬 Kibice po meczu: ${["„kartoflisko, nie boisko — piłka skacze jak na polu ziemniaków”", "„za co płacimy za bilety, skoro pole karne wygląda jak plaża?”", "„niech prezes sam tu pogra w korkach”", "„u sąsiadów na orliku równiej”"][Math.floor(u(ziarno(s), p.nr, 6) * 4)]}.`);
  }
  st.pamiec.meczeLigi = m.liga; st.pamiec.meczeIn = m.uefa;
}

/** Przed meczem: herb w kole przy wielkim meczu, polewanie, inspekcja UEFA w przeddzień (wymiana darni). */
function przedMeczem(s: StanGry, st: StanMurawy, p: PogodaMurawy, mecz: InfoMeczu) {
  const k = s.kluby[s.mojKlub];
  if (mecz.za === 1 && mecz.wielki && st.plan.logoNaWielkieMecze && st.nawierzchnia !== "sztuczna" && !st.koszenie.logo && st.snieg < 1) {
    const c = kosztZabiegu(st, "logo", k.poziom); wydaj(s, st, "logo", c); st.zabiegi.unshift({ nr: p.nr, rodzaj: "logo", koszt: c, opis: wykonajZabieg(st, "logo", p, k.poziom) });
    wiad(s, `🎯 Przed meczem ${mecz.rywal ? zKlubem(mecz.rywal) : "z rywalem"} greenkeeper wyciął w kole środkowym herb klubu — szablon, ręczna kosiarka i cała noc pracy.`);
  }
  if (mecz.uefa && mecz.za === 1 && st.pamiec.uefaInsp !== p.nr) {
    st.pamiec.uefaInsp = p.nr;
    const i = inspekcjaUefa(st, k.poziom);
    if (i.ok) wiad(s, "🇪🇺 Delegat UEFA obejrzał płytę w przeddzień meczu (oficjalny trening): równa, gęsta, skoszona — bez zastrzeżeń.");
    else {
      wiad(s, `🇪🇺 Inspekcja UEFA w przeddzień meczu — zalecenia: ${i.zadania.join("; ")}.`);
      if (i.zadania.some((x) => /pola(ch)? bramkow/.test(x)) && st.plan.auto) { const c = kosztZabiegu(st, "wymianaBramkowe", k.poziom); wydaj(s, st, "wymianaBramkowe", c); wykonajZabieg(st, "wymianaBramkowe", p, k.poziom); st.zabiegi.unshift({ nr: p.nr, rodzaj: "wymianaBramkowe", koszt: c, opis: "wymiana darni przed meczem europejskim" }); wiad(s, `🧻 Nocą wymieniono darń w polach bramkowych i na środku (${zl(c)}) — wymóg delegata UEFA.`); }
      if (i.zadania.some((x) => /30 mm/.test(x))) st.koszenie.wysokoscMm = Math.min(st.koszenie.wysokoscMm, 28);
    }
  }
}

/** Licencja: protokół sprawności podgrzewania (jesień), obowiązek stałego podgrzewania, przypomnienia. */
function licencjaDnia(s: StanGry, st: StanMurawy, p: PogodaMurawy) {
  const k = s.kluby[s.mojKlub]; const w = wymogiSzczebla(k.poziom);
  const d = dataNr(p.nr), m = d.getMonth(), dz = d.getDate();
  if (w.podgrzewanie === "A" && st.podgrzewanie.jest && m === 9 && dz === (k.poziom <= 1 ? 12 : 20) && (st.podgrzewanie.protokol == null || p.nr - st.podgrzewanie.protokol > 200)) {
    const c = Math.round(6_500 * (SKALA_SZCZEBLA[k.poziom - 1] ?? 1) / 100) * 100; wydaj(s, st, "protokol", c); st.podgrzewanie.protokol = p.nr;
    wiad(s, `🌡 Pomiary sprawności podgrzewania murawy wykonane przez uprawnioną firmę (${zl(c)}) — protokół trafi do licencjodawcy przed terminem (${k.poziom <= 1 ? "31 października" : "10 listopada"}).`);
  }
  if (w.podgrzewanie === "A" && st.podgrzewanie.jest && st.podgrzewanie.tryb === "wyl" && wOkresiePodgrzewania(k.poziom, p.nr) && st.podgrzewanie.dniWylWOkresie > 0 && st.podgrzewanie.dniWylWOkresie % 7 === 0) {
    const kara = k.poziom <= 1 ? 20_000 : 10_000; wydaj(s, st, "kary", kara); st.budzet.kary += kara; st.sezonStat.kary += kara;
    wiad(s, `⚖️ Licencjodawca: obowiązek stałego podgrzewania murawy w okresie zimowym — instalacja wyłączona od ${st.podgrzewanie.dniWylWOkresie} dni. Kara ${zl(kara)}; dalsze naruszenia — nadzór infrastrukturalny.`);
  }
  if (w.podgrzewanie === "A" && !st.podgrzewanie.jest && m === 6 && dz === 2) wiad(s, `📋 Licencja: na tym szczeblu podgrzewana murawa jest obowiązkowa. Bez instalacji potrzebny jest plan prac (koniec przed startem rozgrywek) albo umowa na stadion zastępczy na okres od listopada do marca. Ogłoś przetarg w zakładce Murawa → Projekty.`);
}

/** Projekty murawy: postęp, utrudnienia zimowe, odbiór i efekt. */
function projektyDnia(s: StanGry, st: StanMurawy, p: PogodaMurawy) {
  if (st.przetarg && st.przetarg.waznyDo < p.nr) st.przetarg = undefined;
  for (const pr of [...st.projekty]) {
    const zima = PROJEKTY[pr.rodzaj].lato && (p.tMax < 3 || p.mrozGleby < -3);
    if (!zima) pr.dniMinelo++;
    if (pr.dniMinelo < pr.dniRazem) continue;
    const reszta = pr.koszt - pr.zaplacono; s.kluby[s.mojKlub].kasa -= reszta; pr.zaplacono = pr.koszt;
    zakonczProjekt(s, st, pr.rodzaj, pr.opcja, p.nr, pr.jakosc);
    st.projekty = st.projekty.filter((x) => x !== pr);
    wiad(s, `🏗 ${pr.nazwa} — odbiór prac (${pr.firma}). Rozliczenie: ${zl(reszta)}.`);
  }
}
function zakonczProjekt(s: StanGry, st: StanMurawy, r: RodzajProjektu, opcja: string | undefined, nr: number, jakosc: number) {
  const nowaDarn = () => { st.mapa = st.mapa.map(() => 0.96); st.gestosc = 0.9 + 0.08 * jakosc; st.korzenie = 20; st.darn = nr; st.rownosc = 0.88 + 0.1 * jakosc; st.zbicie = 0.05; st.filc = 2; st.choroba = undefined; st.mrozUszk = 0; st.chwasty = 0; st.kretowiska = 0; st.polozona = nr; st.ostatniaWymiana = nr; st.podloze.piasek = Math.max(st.podloze.piasek, 0.9); st.podloze.drenaz = Math.max(st.podloze.drenaz, 0.85 + 0.1 * jakosc); };
  switch (r) {
    case "podgrzewanie": st.podgrzewanie.jest = true; st.podgrzewanie.zrodlo = (opcja as StanMurawy["podgrzewanie"]["zrodlo"]) ?? "gaz"; st.podgrzewanie.rozgrzewka = s.kluby[s.mojKlub].poziom <= 2; nowaDarn(); if (st.nawierzchnia === "sztuczna") st.nawierzchnia = "naturalna"; break;
    case "hybryda": st.nawierzchnia = "hybrydowa"; st.hybryda = (opcja as StanMurawy["hybryda"]) ?? "wszywana"; st.mieszanka = "stadionowa"; nowaDarn(); break;
    case "naturalna": st.nawierzchnia = "naturalna"; st.hybryda = undefined; st.mieszanka = "stadionowa"; nowaDarn(); break;
    case "sztuczna": st.nawierzchnia = "sztuczna"; st.hybryda = undefined; st.polozona = nr; st.rownosc = 0.95; st.certyfikat = { klasa: opcja === "Quality" ? "Quality" : "QualityPro", doNr: nr + 365 }; st.koszenie.wzor = "brak"; st.mapa = st.mapa.map(() => 0.98); break;
    case "drenaz": st.podloze.drenaz = Math.max(st.podloze.drenaz, 0.88 + 0.08 * jakosc); st.podloze.piasek = Math.max(st.podloze.piasek, 0.75); break;
    case "nawadnianie": st.podloze.nawadnianie = "automatyczne"; st.sprzet.deszczownie = 1; break;
    case "lampy": st.lampy = Math.min(8, st.lampy + 4); break;
    case "plandeki": st.plandeki = true; break;
    case "przebudowaWymiarow": st.wymiary = { dl: 105, sz: 68 }; nowaDarn(); break;
    case "boiskoTreningoweSztuczne": st.boiskoTreningoweSztuczne = true; break;
  }
  synchronizuj(s, st);
}

/** Imprezy na stadionie (koncert, festyn): przychód i zniszczona płyta; regeneracja po imprezie. */
function imprezyDnia(s: StanGry, st: StanMurawy, p: PogodaMurawy) {
  for (const im of st.imprezy) if (im.nr === p.nr && !im.rozliczona) {
    im.rozliczona = true;
    s.kluby[s.mojKlub].kasa += im.przychod;
    const ub = zuzyj(st, 1, "impreza", p, ziarno(s), im.ochrona);
    wiad(s, `🎤 ${im.nazwa} na stadionie: ${zl(im.przychod)} dla klubu. Płyta ${im.ochrona ? "pod podłogami ochronnymi — przygniecona i pożółkła" : "bez ochrony — wydeptana do ziemi przed sceną"} (ubytek darni ok. ${Math.round(ub * 100)}%). ${st.plan.auto ? "Greenkeeper od jutra regeneruje płytę." : "Zaplanuj regenerację."}`);
    if (st.plan.auto) st.kalendarz.push({ nr: p.nr + 1, rodzaj: "regeneracja", auto: true });
  }
  st.imprezy = st.imprezy.filter((x) => x.nr > p.nr - 400);
}

function ludzieDnia(s: StanGry, st: StanMurawy, p: PogodaMurawy, data: Date) {
  if (data.getDate() !== 1) return;
  const pz = s.kluby[s.mojKlub].poziom; const pensje = (st.greenkeeper?.pensja ?? 0) + st.ludzie.length * (pz <= 2 ? 5_200 : pz <= 3 ? 4_600 : pz <= 4 ? 2_600 : 0);
  if (pensje > 0) wydaj(s, st, "pensje", pensje);
  // przegląd sprzętu: zużycie maszyn
  for (const kl of Object.keys(st.sprzet) as KluczSprzetu[]) st.sprzet[kl] = Math.max(0.05, (st.sprzet[kl] ?? 1) - 0.012);
  if (st.budzet.limit > 0 && st.budzet.wydano > st.budzet.limit * 1.15 && st.pamiec.skarga !== s.sezon) { st.pamiec.skarga = s.sezon; wiad(s, `💼 Zarząd: wydatki na murawę (${zl(st.budzet.wydano)}) przekroczyły roczny budżet (${zl(st.budzet.limit)}). Prezes prosi o oszczędności.`); }
  void p;
}

function smaczki(s: StanGry, st: StanMurawy, p: PogodaMurawy, mecz: InfoMeczu) {
  const k = s.kluby[s.mojKlub]; const d = dataNr(p.nr);
  if (d.getMonth() === 10 && st.pamiec.listopad !== s.sezon && st.nawierzchnia !== "sztuczna" && bramkoweMapy(st.mapa) < 0.55) {
    st.pamiec.listopad = s.sezon; wiad(s, `🍂 Listopad: pola bramkowe łyse jak kolano — w bramkach sama ziemia i piasek. ${st.podgrzewanie.jest ? "Pod lampami i z podgrzewaniem trawa jeszcze odbije." : "Do wiosny trawa już nie odrośnie — można tylko łatać darnią z rolek."}`);
  }
  if (mecz.za === 2 && k.poziom <= 2 && st.koszenie.wzor === "brak" && st.nawierzchnia !== "sztuczna" && u(ziarno(s), p.nr, 9) < 0.3) wiad(s, "📺 Realizator transmisji pyta o pasy na murawie — bez nich obraz z kamery głównej jest „płaski”, trudniej ocenić spalonego. Wybierz wzór koszenia w zakładce Murawa.");
  if (st.choroba?.rodzaj === "plesnSniegowa" && d.getMonth() === 2 && st.pamiec.protokolMies !== p.nr - (p.nr % 30)) { st.pamiec.protokolMies = p.nr - (p.nr % 30); wiad(s, "❄️ Po zejściu śniegu na płycie różowe placki pleśni śniegowej — greenkeeper zaleca oprysk i wertykulację."); }
}

// ——————————————————— decyzje gracza ———————————————————

/** Poziom sprzętu do wzorów: 0 brak, 1 traktorek/rotacyjna z wałkiem, 2 kosiarka bębnowa. */
export function poziomSprzetuKoszenia(st: StanMurawy): number { return st.sprzet.bebnowaTrojka != null || st.sprzet.bebnowaReczna != null ? 2 : st.sprzet.traktorek != null ? 1 : st.sprzet.rotacyjna != null ? 0.5 : 0; }

export function ustawKoszenie(s: StanGry, zm: Partial<UstawieniaKoszenia>): string | null {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  if (st.nawierzchnia === "sztuczna" && zm.wzor && zm.wzor !== "brak") return "Sztucznej trawy się nie kosi — wzór na sztucznej nawierzchni dają tylko rolki w dwóch odcieniach.";
  if (zm.wzor && WZORY[zm.wzor].minPoziomSprzetu > poziomSprzetuKoszenia(st)) return `Wzór „${WZORY[zm.wzor].nazwa}” wymaga ${WZORY[zm.wzor].minPoziomSprzetu >= 2 ? "kosiarki bębnowej z wałkiem" : "traktorka albo kosiarki z wałkiem"} — kup sprzęt w zakładce Sprzęt.`;
  if (zm.wysokoscMm != null) {
    const min = minWysokoscSprzetu(st);
    if (zm.wysokoscMm < min) return `Tym sprzętem nie zejdziesz poniżej ${min} mm (kosiarka ${min <= 20 ? "bębnowa" : "rotacyjna"} rwie źdźbła).`;
    if (zm.wysokoscMm < 18 || zm.wysokoscMm > 80) return "Wysokość koszenia: 18–80 mm.";
  }
  if (zm.pasy != null && (zm.pasy < 6 || zm.pasy > 30)) return "Liczba pasów: 6–30.";
  if (zm.naTydzien != null) { zm.naTydzien = Math.max(0.5, Math.min(7, zm.naTydzien)); }
  Object.assign(st.koszenie, zm);
  void k; return null;
}
export function ustawPlan(s: StanGry, zm: Partial<StanMurawy["plan"]>): void { Object.assign(zapewnijMurawe(s).plan, zm); }
export function ustawPodgrzewanie(s: StanGry, tryb: TrybPodgrzewania): string | null {
  const st = zapewnijMurawe(s); if (!st.podgrzewanie.jest) return "Stadion nie ma instalacji podgrzewania.";
  st.podgrzewanie.tryb = tryb; return null;
}

/** Zabieg teraz (dziś) — koszt od razu. */
export function wykonajTeraz(s: StanGry, r: RodzajZabiegu): string | null {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  const bl = brakDoZabiegu(st, r); if (bl) return bl;
  const c = kosztZabiegu(st, r, k.poziom);
  if (k.kasa < c) return `Brakuje ${zl(c - k.kasa)}.`;
  const nr = st.pamiec.ostatniNr;
  const p = pogodaMurawy(s, nr, nr)[0];
  const opis = wykonajZabieg(st, r, p, k.poziom);
  wydaj(s, st, r, c); st.zabiegi.unshift({ nr, rodzaj: r, koszt: c, opis });
  return null;
}
export function brakDoZabiegu(st: StanMurawy, r: RodzajZabiegu): string | null {
  const z = ZABIEGI[r];
  if (st.nawierzchnia === "sztuczna" && ["koszenie", "nawozenie", "wertykulacja", "dosiewka", "wymianaDarni", "wymianaBramkowe", "oprysk", "logo", "regeneracja"].includes(r)) return "Na sztucznej trawie ten zabieg nie ma sensu.";
  if (z.sprzet && !z.sprzet.some((x) => st.sprzet[x] != null) && !["dosiewka", "nawozenie"].includes(r)) return `Potrzebny sprzęt: ${z.sprzet.map((x) => SPRZET[x].nazwa).join(" albo ")}.`;
  if (r === "plandeka" && !st.plandeki) return "Klub nie ma plandek — kup je w Projektach.";
  if (r === "doswietlanie" && st.lampy <= 0) return "Klub nie ma lamp doświetlających.";
  return null;
}
export function zaplanujZabieg(s: StanGry, r: RodzajZabiegu, nr: number): string | null {
  const st = zapewnijMurawe(s); const bl = brakDoZabiegu(st, r); if (bl) return bl;
  if (nr <= st.pamiec.ostatniNr) return "Wybierz dzień w przyszłości.";
  if (st.kalendarz.some((z) => z.nr === nr && z.rodzaj === r)) return "Ten zabieg jest już zaplanowany na ten dzień.";
  st.kalendarz.push({ nr, rodzaj: r }); st.kalendarz.sort((a, b) => a.nr - b.nr); return null;
}
export function usunZabieg(s: StanGry, nr: number, r: RodzajZabiegu): void { const st = zapewnijMurawe(s); st.kalendarz = st.kalendarz.filter((z) => !(z.nr === nr && z.rodzaj === r && !z.zrobiony)); }

export function cenaSprzetu(s: StanGry, kl: KluczSprzetu): number { const k = s.kluby[s.mojKlub]; return Math.round(SPRZET[kl].cena * (k.poziom >= 6 ? 0.85 : 1) / 100) * 100; }
export function kupSprzet(s: StanGry, kl: KluczSprzetu, uzywany = false): string | null {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  if (st.sprzet[kl] != null && (st.sprzet[kl] ?? 0) > 0.5) return "Ten sprzęt już jest w garażu.";
  const c = Math.round(cenaSprzetu(s, kl) * (uzywany ? 0.45 : 1));
  if (k.kasa < c) return `Brakuje ${zl(c - k.kasa)}.`;
  k.kasa -= c; st.budzet.pozycje.sprzet = (st.budzet.pozycje.sprzet ?? 0) + c; st.sprzet[kl] = uzywany ? 0.55 : 1;
  wiad(s, `🚜 Zakupiono: ${SPRZET[kl].nazwa}${uzywany ? " (używany, z ogłoszenia)" : ""} — ${zl(c)}.`); return null;
}

/** Kandydaci na greenkeepera (3 osoby, zmieniają się co sezon). */
export function kandydaciGreenkeepera(s: StanGry): Greenkeeper[] {
  const k = s.kluby[s.mojKlub];
  return [0, 1, 2].map((i) => nowyGreenkeeper(k.id, Math.max(1, k.poziom - (i === 2 ? 2 : i === 1 ? 1 : 0)), 0, s.sezon * 10 + i + 1)).filter((x): x is Greenkeeper => !!x)
    .map((g, i) => ({ ...g, pensja: g.etat === "spoleczny" && i > 0 ? Math.round(2_800 + i * 1_200) : g.pensja, etat: g.etat === "spoleczny" && i > 0 ? "pol" : g.etat }));
}
export function zatrudnijGreenkeepera(s: StanGry, g: Greenkeeper): string | null {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  const odstepne = st.greenkeeper && st.greenkeeper.etat === "etat" ? st.greenkeeper.pensja * 2 : 0;
  if (k.kasa < odstepne + g.pensja) return `Brakuje pieniędzy (odprawa dotychczasowego + pierwsza pensja: ${zl(odstepne + g.pensja)}).`;
  k.kasa -= odstepne; st.greenkeeper = g;
  wiad(s, `🧑‍🌾 Nowy greenkeeper: ${imieINazwisko(g)} (${g.wiek} l.) — ${g.opis}.${odstepne ? ` Odprawa dla poprzednika: ${zl(odstepne)}.` : ""}`); return null;
}

/** Przetarg na projekt murawy — oferty fikcyjnych firm. */
export function oglosPrzetargMurawy(s: StanGry, r: RodzajProjektu, opcja?: string): string | null {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  if (st.projekty.some((x) => x.rodzaj === r)) return "Ten projekt jest już w realizacji.";
  if (st.projekty.length >= 2) return "Naraz można prowadzić najwyżej dwa projekty na płycie.";
  if (r === "podgrzewanie" && st.podgrzewanie.jest) return "Stadion ma już podgrzewanie.";
  if (r === "plandeki" && st.plandeki) return "Klub ma już plandeki.";
  if (r === "boiskoTreningoweSztuczne" && st.boiskoTreningoweSztuczne) return "Klub ma już boisko treningowe ze sztuczną trawą.";
  if (r === "przebudowaWymiarow" && st.wymiary.dl === 105 && st.wymiary.sz === 68) return "Boisko ma już wymiary 105 × 68 m.";
  const pr = PROJEKTY[r];
  const skal = (r === "lampy" || r === "plandeki" || r === "boiskoTreningoweSztuczne" ? 1 : powierzchnia(st.wymiary.dl, st.wymiary.sz) / 8030) * (SKALA_SZCZEBLA[k.poziom - 1] ?? 0.5) * (r === "hybryda" && opcja === "wlokna" ? 0.78 : r === "hybryda" && opcja === "mata" ? 0.88 : 1) * (r === "podgrzewanie" && opcja === "prad" ? 0.8 : r === "podgrzewanie" && opcja === "pompa" ? 1.15 : 1);
  const z = ziarno(s) ^ hashTekstu(`${r}|${s.sezon}|${st.pamiec.ostatniNr >> 4}`);
  const firmy = FIRMY_MURAWY.filter((f) => f.spec === "wszystko" || f.spec.includes(r));
  const oferty = firmy.slice(0, 4).map((f, i) => ({ firma: f.nazwa, koszt: Math.round(pr.koszt * skal * f.cena * (0.92 + u(z, i, 1) * 0.16) / 1000) * 1000, dni: Math.round(pr.dni * f.tempo * (0.9 + u(z, i, 2) * 0.25)), gwarancja: 2 + Math.floor(u(z, i, 3) * 4), jakosc: Math.min(1, f.jakosc + (u(z, i, 4) - 0.5) * 0.08) }));
  st.przetarg = { rodzaj: r, opcja, nazwa: pr.nazwa, oferty, waznyDo: st.pamiec.ostatniNr + 21 };
  return null;
}
export function wybierzOferteMurawy(s: StanGry, i: number): string | null {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub]; const pt = st.przetarg; if (!pt) return "Brak otwartego przetargu.";
  const o = pt.oferty[i]; if (!o) return "Nie ma takiej oferty.";
  const zaliczka = Math.round(o.koszt * 0.3);
  if (k.kasa < zaliczka) return `Na zaliczkę (30%) brakuje ${zl(zaliczka - k.kasa)}.`;
  k.kasa -= zaliczka; st.budzet.pozycje.inwestycje = (st.budzet.pozycje.inwestycje ?? 0) + o.koszt;
  st.projekty.push({ id: `pm${st.pamiec.ostatniNr}-${pt.rodzaj}`, rodzaj: pt.rodzaj, nazwa: pt.nazwa, firma: o.firma, koszt: o.koszt, zaplacono: zaliczka, dniRazem: o.dni, dniMinelo: 0, jakosc: o.jakosc, opcja: pt.opcja, start: st.pamiec.ostatniNr });
  st.przetarg = undefined;
  const lato = PROJEKTY[pt.rodzaj].lato;
  wiad(s, `📝 Umowa podpisana: ${pt.nazwa} — ${o.firma}, ${zl(o.koszt)}, ok. ${o.dni} dni.${lato ? " Przy mrozie prace stoją (darń i podbudowa wymagają dodatniej temperatury)." : ""}${lato && ["podgrzewanie", "hybryda", "naturalna", "przebudowaWymiarow"].includes(pt.rodzaj) ? " W trakcie prac mecze trzeba rozgrywać na boisku zastępczym albo na płycie w budowie — planuj na przerwę letnią." : ""}`);
  return null;
}

/** Impreza na stadionie (koncert / festyn) — przychód kontra zniszczona płyta. */
export function zaplanujImpreze(s: StanGry, rodzaj: "koncert" | "festyn", ochrona: boolean): string | null {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  const nr = st.pamiec.ostatniNr + 21;
  if (st.imprezy.some((x) => !x.rozliczona)) return "Jedna impreza jest już w kalendarzu.";
  const przychod = Math.round((rodzaj === "koncert" ? Math.min(900_000, k.pojemnosc * 22) : Math.min(60_000, k.pojemnosc * 3 + 4_000)) / 1000) * 1000 - (ochrona ? Math.round(Math.min(180_000, powierzchnia(st.wymiary.dl, st.wymiary.sz) * 14) / 1000) * 1000 : 0);
  const artysta = ["zespół rockowy z lat 90.", "gwiazda disco polo", "raper z Trójmiasta", "festiwal muzyki elektronicznej", "orkiestra z chórem"][Math.floor(u(ziarno(s), nr, 1) * 5)];
  st.imprezy.push({ nr, nazwa: rodzaj === "koncert" ? `Koncert (${artysta})` : "Festyn miejski z wesołym miasteczkiem", rodzaj, ochrona, przychod });
  return null;
}

// ——————————————————— dane do UI ———————————————————

export interface RaportMurawy {
  jakosc: number; slowo: string; ocenaSr: number | null; ostatniaOcena: number | null; pokrycie: number; bramkowe: number;
  wysokosc: number; cel: number; zakres: [number, number, number]; wiekLat: number; ostatniaWymianaNr?: number;
  budzet: StanMurawy["budzet"]; braki: string[]; prognoza: ReturnType<typeof prognozaWzrostu>; kosztPodgrzewaniaDoba: number;
}
export function raportMurawy(s: StanGry): RaportMurawy {
  const st = zapewnijMurawe(s); const k = s.kluby[s.mojKlub];
  const nr = st.pamiec.ostatniNr > 0 ? st.pamiec.ostatniNr : nrDaty(new Date());
  const ss = st.sezonStat;
  let prog: ReturnType<typeof prognozaWzrostu> = [];
  try { prog = prognozaWzrostu(st, pogodaMurawy(s, nr + 1, nr + 14), kontekst(s, st)); } catch { /* */ }
  const zakres = wysokoscSzczebla(k.poziom);
  return {
    jakosc: jakoscMurawy(st, k.poziom), slowo: slowoJakosci(jakoscMurawy(st, k.poziom)), ocenaSr: ss.ileOcen ? Math.round((ss.sumaOcen / ss.ileOcen) * 100) / 100 : null,
    ostatniaOcena: st.oceny[0]?.ocena ?? null, pokrycie: Math.round(sredniaMapy(st.mapa) * st.gestosc * 100), bramkowe: Math.round(bramkoweMapy(st.mapa) * 100),
    wysokosc: Math.round(st.wysokosc), cel: Math.max(st.koszenie.wysokoscMm, minWysokoscSprzetu(st)), zakres, wiekLat: Math.round(((nr - st.polozona) / 365) * 10) / 10, ostatniaWymianaNr: st.ostatniaWymiana,
    budzet: st.budzet, braki: brakiMurawy(st, k.poziom, nr), prognoza: prog,
    kosztPodgrzewaniaDoba: prog.length ? Math.round(prog.reduce((a, x) => a + x.podgrzewanie, 0) / prog.length) : 0,
  };
}
export const fmtNrMurawy = (nr: number) => { const d = dataNr(nr); return `${d.getDate()} ${MIES_D[d.getMonth()]}`; };
/** Opis instalacji grzewczej murawy (nazwa i opis rodzaju ogrzewania) do UI. */
export function ogrzewanieMurawy(st: StanMurawy): { nazwa: string; opis: string } { const z = ZRODLA_CIEPLA[st.podgrzewanie.zrodlo] ?? ZRODLA_CIEPLA.gaz; return { nazwa: z.nazwa, opis: z.opis }; }
