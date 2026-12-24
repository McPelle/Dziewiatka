// Zlecenie obserwacji konkretnego zawodnika (#1158). Gracz wskazuje piłkarza → wybierany jest najlepszy wolny skaut
// (personel klubu: skauci z obszarami; sieć skautów z poprawkiGracza; w ostateczności etat Klub.sztab.skaut). Czas zależy
// od odległości (województwo / Polska / zagranica), liczby meczów do obejrzenia (pilne = mniej meczów, szersze widełki)
// i jakości skauta. Po czasie przychodzi raport: przedziały z istniejącego sporzadzRaport (skauting.ts — bez duplikatu),
// a do tego dodatek: dopasowanie do NASZEJ taktyki (role AUTO asystenta z generatorTaktyki), charakter (generatorRozmow
// /osobowosc), koszty (rynekTransferowy/wycena: kwota, klauzula, pensja, prowizja agenta, ekwiwalent za wyszkolenie),
// ryzyka (RSTP art. 19 dla małoletnich, okno, limity kadry, pozwolenie na pracę, urazy) i smaczki z trybun.
// Przepisy (tylko komentarz): FIFA RSTP art. 19 — transfer międzynarodowy małoletniego tylko w wyjątkach (UE/EOG 16–18 lat);
// art. 20 i zał. 4 — rekompensata za wyszkolenie; art. 21 i zał. 5 — mechanizm solidarności 5%; uchwała PZPN o statusie
// zawodnika amatora — ekwiwalent za wyszkolenie do 23 lat; Extranet PZPN — karta zawodnika i potwierdzenie gry.
import { najlepszaRolaNaSlocie, kandydaciRol } from "../generatorTaktyki/przydzial";
import { nazwaRoli as nazwaRoliTakt } from "../generatorTaktyki/role";
import { osobowoscZawodnika } from "../generatorRozmow/osobowosc";
import { Los } from "../generatorSwiata/los";
import { oknoTransferowe } from "../kalendarz";
import { wojKlubu } from "../regiony";
import { wycenaTransferowa } from "../rynekTransferowy/wycena";
import { kosztMisji, sporzadzRaport, wiekMinimalny } from "../skauting";
import { poziomSztabu } from "../sztab";
import { SLOT, siatkaAktualna } from "../taktyka";
import { narodowoscKraju } from "../../data/narodowosci";
import { ETYKIETA_POZ, KAT_POZ } from "../../data/pozycje";
import { pensjaDla } from "../swiat";
import { siecSkautow, poziomSkautaSieci } from "../poprawkiGracza/siecSkautow";
import { imieINazwisko } from "../odmiana";
import type { KontekstRol } from "../generatorTaktyki/przydzial";
import type { PozycjaSzczegolowa, RaportSkauta, StanGry, Zawodnik } from "../types";
import type { CzlonekSztabu, StanPersonelu } from "../generatorSztabu/typy";
import { zarejestrujDodatekWyszukiwania, zarejestrujDopasowanie } from "./filtry";
import { gwiazdkiTekst, ocenaGwiazdek } from "./gwiazdki";
import type { DodatekRaportu, DopasowanieTaktyczne, ZlecenieObserwacji } from "./typy";

const dzis = (s: StanGry) => s.licznikDni ?? 0;
const kl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Zasięg obserwacji: z województwa klubu, z Polski, z zagranicy. */
export function zasiegZawodnika(s: StanGry, z: Zawodnik): ZlecenieObserwacji["zasieg"] {
  const moj = s.kluby[s.mojKlub]; const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k && z.kraj && z.kraj !== "Polska") return "zagranica";
  if (k && moj && (wojKlubu(k) === wojKlubu(moj) || k.miasto === moj.miasto)) return "region";
  return "polska";
}

interface Obserwator { id: string; nazwa: string; lvl: number; obszar?: string }
/** Skauci, którzy mogą obserwować: personel (z premią za swój obszar), sieć, etat sztabu. */
export function obserwatorzy(s: StanGry, zasieg?: ZlecenieObserwacji["zasieg"]): Obserwator[] {
  const out: Obserwator[] = [];
  const st = s.personel?.klubId === s.mojKlub ? s.personel : undefined;
  for (const c of st?.osoby ?? []) if (c.rola === "skaut" && !c.staz) {
    const q = jakosc(c);
    const pasuje = zasieg && (c.zadanie === zasieg || (zasieg === "region" && c.zadanie === "mlodziez"));
    out.push({ id: c.id, nazwa: `${c.imie} ${c.nazwisko}`, lvl: kl(q + (pasuje ? 0.6 : 0), 0.5, 5.5), obszar: c.zadanie });
  }
  for (const sk of siecSkautow(s)) out.push({ id: sk.id, nazwa: imieINazwisko(sk), lvl: kl(poziomSkautaSieci(sk) + (zasieg === "zagranica" && sk.kraj && sk.kraj !== "Polska" ? 0.5 : 0), 0.5, 5.5), obszar: sk.region });
  const lvl = poziomSztabu(s, "skaut");
  if (!out.length && lvl > 0) { const sk = s.kluby[s.mojKlub]?.sztab?.skaut; out.push({ id: "sztab", nazwa: sk ? imieINazwisko(sk) : "skaut klubu", lvl }); }
  if (!out.length) out.push({ id: "trener", nazwa: "Ty sam (z trybun)", lvl: 0.8 }); // bez skauta — trener jedzie sam, ocena „na oko”
  return out.sort((a, b) => b.lvl - a.lvl);
}
function jakosc(c: CzlonekSztabu): number {
  const a = c.atr ?? {}; const v = Object.values(a) as number[];
  const sr = v.length ? v.reduce((x, y) => x + y, 0) / v.length : 10;
  return kl((sr - 2) / 3.6, 1, 5) * (c.tylkoMecze ? 0.6 : 1) * (c.wolontariusz ? 0.85 : 1);
}

const ZASIEG_DNI = { region: 3, polska: 6, zagranica: 11 } as const;

/** Plan zlecenia (do UI przed potwierdzeniem): czas, mecze, koszt, kto pojedzie. */
export function planObserwacji(s: StanGry, zId: string, priorytet: ZlecenieObserwacji["priorytet"] = "zwykly", skautId?: string): { dni: number; mecze: number; koszt: number; skaut: Obserwator; zasieg: ZlecenieObserwacji["zasieg"] } | null {
  const z = s.zawodnicy[zId]; if (!z) return null;
  const zasieg = zasiegZawodnika(s, z);
  const zajeci = new Set((s.personel?.obserwacje ?? []).map((o) => o.skautId));
  const lista = obserwatorzy(s, zasieg);
  const sk = (skautId && lista.find((o) => o.id === skautId)) || lista.find((o) => !zajeci.has(o.id)) || lista[0];
  const mecze = priorytet === "pilny" ? 1 : z.klubId ? 3 : 2; // wolny zawodnik: trening testowy zamiast meczów
  const dniNaMecz = z.klubId ? 7 : 3;
  const dni = Math.max(2, Math.round(ZASIEG_DNI[zasieg] + (mecze - 1) * dniNaMecz - sk.lvl * 0.8 + (zajeci.has(sk.id) ? 4 : 0)));
  const region = zasieg === "region" ? "Moje województwo" : zasieg === "polska" ? "Polska" : z.kraj && narodowoscKraju(z.kraj)?.ue ? "Europa Zachodnia" : "Ameryka Płd.";
  const koszt = Math.max(150, Math.round((kosztMisji(s, region) * (0.25 + mecze * 0.12)) / 50) * 50);
  return { dni, mecze, koszt, skaut: sk, zasieg };
}

/** Zleć obserwację (zwraca komunikat błędu albo null). */
export function zlecObserwacje(s: StanGry, zId: string, priorytet: ZlecenieObserwacji["priorytet"] = "zwykly", skautId?: string): string | null {
  const st = s.personel?.klubId === s.mojKlub ? s.personel : undefined;
  if (!st) return "Sztab klubu nie jest jeszcze gotowy.";
  const z = s.zawodnicy[zId]; if (!z) return "Nie ma takiego zawodnika.";
  if (z.klubId === s.mojKlub) return "To nasz zawodnik — opinię da asystent.";
  st.obserwacje ??= [];
  if (st.obserwacje.some((o) => o.zId === zId)) return "Ten zawodnik jest już obserwowany.";
  const limit = Math.max(1, obserwatorzy(s).filter((o) => o.id !== "trener").length) + 1;
  if (st.obserwacje.length >= limit) return `Skauci mają pełne ręce roboty (${st.obserwacje.length}/${limit}) — poczekaj na raport albo zatrudnij kolejnego skauta.`;
  const p = planObserwacji(s, zId, priorytet, skautId)!;
  const k = s.kluby[s.mojKlub];
  if (k.kasa < p.koszt) return `Brakuje pieniędzy na wyjazd (${p.koszt.toLocaleString("pl")} zł).`;
  k.kasa -= p.koszt;
  st.obserwacje.push({ id: `obs:${zId}:${dzis(s)}`, zId, skautId: p.skaut.id, skaut: p.skaut.nazwa, lvl: p.skaut.lvl, od: dzis(s), dzienDo: dzis(s) + p.dni, mecze: p.mecze, koszt: p.koszt, zasieg: p.zasieg, priorytet });
  s.obserwowani ??= []; if (!s.obserwowani.includes(zId)) s.obserwowani.push(zId);
  return null;
}
export function odwolajObserwacje(s: StanGry, id: string): void {
  const st = s.personel; if (st?.obserwacje) st.obserwacje = st.obserwacje.filter((o) => o.id !== id);
}

/** Dzień: obserwacje, które dobiegły końca → raport (hak z generatorSztabu/zycieRozbudowa.dzienRozbudowy). */
export function dzienObserwacji(s: StanGry, st: StanPersonelu, wiadomosc: (t: string) => void): void {
  if (!st.obserwacje?.length) return;
  for (const o of [...st.obserwacje]) {
    if (dzis(s) < o.dzienDo) continue;
    st.obserwacje = st.obserwacje.filter((x) => x !== o);
    const z = s.zawodnicy[o.zId]; if (!z) continue;
    const r = raportObserwacji(s, z, o);
    s.raportySkauta ??= {}; s.raportySkauta[z.id] = r;
    const g = ocenaGwiazdek(s, r, z);
    wiadomosc(`Raport z obserwacji: ${imieINazwisko(z)} (${(z.pozS ? ETYKIETA_POZ[z.pozS] : z.poz)}, ${z.wiek} l.) — ${gwiazdkiTekst(g.teraz)} teraz, ${gwiazdkiTekst(g.potencjal)} potencjał, „${g.rekomendacja}”. Obserwował${/a$/.test(o.skaut.split(" ")[0]) ? "a" : ""} ${o.skaut}. Sztab → Skauting → Raporty.`);
  }
}

/** Raport z obserwacji: przedziały (skauting.sporzadzRaport) + dodatek. */
export function raportObserwacji(s: StanGry, z: Zawodnik, o: Pick<ZlecenieObserwacji, "lvl" | "mecze" | "skaut" | "od" | "dzienDo">): RaportSkauta {
  const poprz = s.raportySkauta?.[z.id];
  const obs = Math.min(5, (poprz?.obs ?? 0) + Math.max(1, Math.round(o.mecze / 1.5)));
  const r = sporzadzRaport(s, z, Math.round(kl(o.lvl, 0, 5)), 0, obs);
  r.zl = dodatekRaportu(s, z, r, { lvl: o.lvl, mecze: o.mecze, skaut: o.skaut, dni: o.dzienDo - o.od, zrodlo: "obserwacja" });
  return r;
}

/** Dopasowanie do naszej formacji: najlepszy slot i rola (z szumem zależnym od jakości skauta). */
export function dopasowanieTaktyczne(s: StanGry, z: Zawodnik, lvl = 3, los?: Los): DopasowanieTaktyczne | undefined {
  let sloty: PozycjaSzczegolowa[] = [];
  try { sloty = siatkaAktualna(s).map((id) => SLOT[id]?.poz).filter(Boolean) as PozycjaSzczegolowa[]; } catch { return undefined; }
  if (!sloty.length) return undefined;
  const t = s.taktyka;
  const kr: KontekstRol = { formacja: t?.formacja ?? "", sloty, nastawienie: t?.nastawienie ?? "zrownowazone", wysokaLinia: t?.liniaObrony === "wysoka" };
  const szum = los ? (los.f() - 0.5) * (5 - kl(lvl, 0, 5)) * 0.06 : 0;
  let best: { slot: PozycjaSzczegolowa; w: number } | undefined;
  // tylko sloty jego formacji (kategoria pozycji), premia za nominalną i dodatkowe pozycje — kara za grę „nie u siebie”
  const swoje = [...new Set(sloty)].filter((p) => KAT_POZ[p] === z.poz);
  for (const slot of swoje.length ? swoje : [...new Set(sloty)]) {
    const w = najlepszaRolaNaSlocie(z, slot, kr) + (slot === z.pozS ? 0.08 : (z.pozycjeDodatkowe ?? []).includes(slot) ? 0.03 : -0.12);
    if (!best || w > best.w) best = { slot, w };
  }
  if (!best) return undefined;
  const kand = kandydaciRol(z, best.slot, kr).sort((a, b) => b.w - a.w)[0];
  const proc = Math.round(kl((best.w + szum - 0.35) * 95, 5, 99)); // waga roli 0,4–1,4 → ok. 5–99%
  // obecny podstawowy na tym slocie (sklad = kolejność slotów)
  const idx = siatkaAktualna(s).findIndex((id) => SLOT[id]?.poz === best!.slot);
  const obecny = idx >= 0 ? s.zawodnicy[t?.sklad?.[idx] ?? ""] : undefined;
  return { slot: ETYKIETA_POZ[best.slot] ?? best.slot, rola: kand ? nazwaRoliTakt(z, kand.kod) : "—", proc, vsObecny: obecny ? imieINazwisko(obecny) : undefined };
}

const POGODA = ["w ulewie, na grząskim boisku", "w porywistym wietrze", "przy sztucznym świetle i mrozie", "w upale, przy pełnych trybunach", "na sztucznej murawie z kauczukiem", "w mżawce, przy kilkudziesięciu widzach"];

/** Dodatek raportu (wspólny dla obserwacji i wyszukiwania): dopasowanie, charakter, koszty, ryzyka, smaczki. */
export function dodatekRaportu(s: StanGry, z: Zawodnik, r: RaportSkauta, o: { lvl: number; mecze: number; skaut?: string; dni?: number; zrodlo: DodatekRaportu["zrodlo"] }): DodatekRaportu {
  const los = new Los("raport-zl", z.id, s.sezon, dzis(s));
  const moj = s.kluby[s.mojKlub];
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  // charakter — lepszy skaut i więcej meczów = więcej cech, słabszy myli się częściej
  const os = osobowoscZawodnika(s, z);
  const cechy: [number, string, string][] = [
    [os.profesjonalizm, "profesjonalista — sam zostaje po treningach", "lubi skrócić trening i późno wraca do domu"],
    [os.ambicja, "głodny gry, chce iść wyżej", "zadowolony z tego, co ma — ambicja raczej niska"],
    [os.lojalnosc, "przywiązany do klubu — tak łatwo nie odejdzie", "pierwszy wyciąga telefon, gdy dzwoni agent"],
    [1 - os.ego, "drużynowy, cieszy się z cudzych goli", "duże ego — w szatni bywa ciężki"],
    [1 - os.temperament, "spokojny, nie łapie głupich kartek", "w nerwach dyskutuje z sędzią — kartki w pakiecie"],
  ];
  const ileCech = kl(Math.round(1 + o.lvl * 0.6 + o.mecze * 0.3), 1, 5);
  const charakter: string[] = [];
  for (const [v, plus, minus] of cechy.sort((a, b) => Math.abs(b[0] - 0.5) - Math.abs(a[0] - 0.5)).slice(0, ileCech)) {
    const myli = los.szansa(Math.max(0, 0.25 - o.lvl * 0.05));
    charakter.push((v >= 0.5) !== myli ? plus : minus);
  }
  // koszty
  const kwota = z.klubId ? Math.round(wycenaTransferowa(s, z) / 1000) * 1000 : 0;
  const pensja = pensjaDla(z.umiej, moj.poziom, s);
  const agent = z.agent ? Math.round(Math.max(pensja * 4, kwota * 0.08) / 100) * 100 : 0;
  const klauzula = z.klauzula;
  const ekw = z.wiek <= 23 && z.kariera?.length ? Math.round(Math.max(0, (23 - z.wiek) * (moj.poziom <= 3 ? 9000 : 2500) + 3000) / 500) * 500 : undefined;
  const wyp = z.klubId && z.wiek <= 23 && kwota > 0 ? Math.round(kwota * 0.1 / 100) * 100 : undefined;
  // ryzyka
  const ryzyka: string[] = [];
  const minW = wiekMinimalny(z);
  if (z.wiek < 18 && z.kraj && z.kraj !== "Polska") ryzyka.push(narodowoscKraju(z.kraj)?.ue && z.wiek >= 16 ? "Małoletni z UE (16–18 lat) — transfer możliwy, ale klub musi zapewnić szkołę, opiekę i zakwaterowanie (przepisy FIFA o transferach małoletnich)." : "Małoletni spoza wyjątków — transfer międzynarodowy praktycznie zablokowany (przepisy FIFA o transferach małoletnich).");
  else if (z.wiek < minW) ryzyka.push(`Za młody na kontrakt (od ${minW} lat) — na razie tylko akademia.`);
  if (z.kraj && z.kraj !== "Polska" && !narodowoscKraju(z.kraj)?.ue) ryzyka.push("Spoza UE — zezwolenie na pracę i limit zawodników spoza UE.");
  if ((z.urazy ?? 0) >= 3) ryzyka.push(`Historia urazów (${z.urazy}) — badania przed podpisem obowiązkowe.`);
  if (z.wiek >= 31) ryzyka.push("Wiek — w ciągu dwóch sezonów zacznie tracić szybkość i wytrzymałość.");
  if (pensja > 0 && moj.kasa < pensja * 30) ryzyka.push("Pensja mocno obciąży budżet płac.");
  if (z.kraj && z.kraj !== "Polska" && o.lvl >= 2) ryzyka.push("Adaptacja: język i klimat — pierwsze pół roku bywa stracone.");
  try {
    const liga = s.ligi?.[moj.poziom - 1];
    const ok = oknoTransferowe(s.sezon, (liga?.terminarz?.length ?? 30), s.kolejka, !!s.koniecSezonu, moj.poziom);
    if (!ok.otwarte && z.klubId) ryzyka.push("Okno transferowe zamknięte — podpisanie dopiero w następnym oknie (wolnego można od razu).");
  } catch { /* brak kalendarza */ }
  if (moj.zawodnicy.length >= 30) ryzyka.push("Kadra jest pełna — trzeba będzie kogoś oddać, by go zgłosić do rozgrywek.");
  if ((z.kontraktDo ?? 0) > s.sezon + 2 && z.klubId) ryzyka.push("Długi kontrakt — klub nie musi sprzedawać.");
  // smaczki
  const smaczki: string[] = [];
  if (o.zrodlo === "obserwacja") {
    smaczki.push(`Obejrzane ${o.mecze === 1 ? "jeden mecz" : `${o.mecze} mecze`}${z.klubId ? "" : " i trening testowy"}, ostatni ${los.z(POGODA)}.`);
    if (k && k.poziom >= 8 && z.potencjal >= (moj.poziom <= 4 ? 70 : 55) && los.szansa(0.6)) smaczki.push(`Perełka z ${k.poziom === 9 ? "klasy B" : "A-klasy"}: po meczu w szatni-kontenerze nikt nie wiedział, że na trybunie siedział skaut.`);
    if (z.wiek <= 21 && z.potencjal >= 70 && los.szansa(0.35)) { const kon = Object.values(s.kluby).filter((x) => x.poziom <= moj.poziom && x.id !== moj.id && !x.pozaLiga); if (kon.length) smaczki.push(`Na trybunie siedział też skaut ${los.z(kon).nazwa} — notował przy każdym kontakcie z piłką.`); }
    if (z.agent && los.szansa(0.4)) smaczki.push(`Agent zawodnika (${z.agent}) sam podszedł z teczką: „Panie, za rok będzie w reprezentacji”.`);
    if (los.szansa(0.25)) smaczki.push(los.z(["Rozgrzewał się z kolegami w czapce z pomponem, choć było 12 stopni.", "Po meczu jako jedyny podziękował kibicom.", "Ojciec przy ogrodzeniu krzyczał wskazówki przez cały mecz.", "Przed meczem zjadł kebab pod stadionem — skaut widział.", "Grał z obandażowanym nadgarstkiem, ani razu nie odpuścił.", "Kapitan mówi o nim: „najlepszy w szatni, nawet gdy siedzi na ławce”."]));
  } else if (o.zrodlo === "agent") smaczki.push("Raport przysłał agent zawodnika — liczby wyglądają podejrzanie dobrze. Warto to sprawdzić własnym okiem.");
  return {
    skaut: o.skaut, mecze: o.mecze, dni: o.dni,
    dopasowanie: dopasowanieTaktyczne(s, z, o.lvl, los), charakter,
    koszty: { kwota, pensja, agent, klauzula, wypozyczenie: wyp, ekwiwalent: ekw },
    ryzyka, smaczki, zrodlo: o.zrodlo,
  };
}

/** Tydzień: agent „podsuwa” klienta (zawyżony raport — fałszywy trop) albo cynk od znajomego trenera z niższej ligi. */
export function tydzienZlecen(s: StanGry, wiadomosc: (t: string) => void): void {
  const moj = s.kluby[s.mojKlub]; if (!moj) return;
  const los = new Los("zl-tydz", moj.id, s.sezon, dzis(s));
  if (!los.szansa(0.12)) return;
  s.raportySkauta ??= {};
  const agentowy = los.szansa(0.55);
  const pula = Object.values(s.kluby).filter((k) => !k.pozaLiga && k.id !== moj.id && Math.abs(k.poziom - moj.poziom) <= (agentowy ? 1 : 3) && (agentowy || k.poziom > moj.poziom))
    .flatMap((k) => k.zawodnicy).map((id) => s.zawodnicy[id]).filter((z) => z && !s.raportySkauta![z.id] && (agentowy ? !!z.agent : z.wiek <= 22));
  if (!pula.length) return;
  const z = agentowy ? los.z(pula) : pula.sort((a, b) => b.potencjal - a.potencjal)[Math.min(pula.length - 1, los.int(0, 4))];
  const r = sporzadzRaport(s, z, agentowy ? 1 : 2, 0, 1);
  if (agentowy) { const d = los.int(4, 9); r.ovrMin += d; r.ovrMax += d; r.potMin += d + 2; r.potMax += d + 2; }
  r.zl = dodatekRaportu(s, z, r, { lvl: agentowy ? 1 : 2, mecze: agentowy ? 0 : 1, zrodlo: agentowy ? "agent" : "cynk" });
  if (agentowy) r.zl.zawyzony = true;
  else r.zl.smaczki.push(`Cynk od znajomego trenera z ${s.kluby[z.klubId!]?.nazwa ?? "niższej ligi"}: „Mam chłopaka, który robi różnicę — przyjedź zobaczyć, zanim go ktoś zgarnie”.`);
  s.raportySkauta[z.id] = r;
  wiadomosc(agentowy
    ? `Agent ${z.agent} przysłał „raport” o swoim kliencie: ${imieINazwisko(z)} (${z.wiek} l.). Same superlatywy — warto zlecić własną obserwację.`
    : `Cynk z niższej ligi: ${imieINazwisko(z)} (${z.wiek} l., ${s.kluby[z.klubId!]?.nazwa}). Wstępna notatka w raportach skautów.`);
}

// rejestracja haków dla misji wyszukiwania (skauting.ts → filtry.ts, bez cyklu importów)
zarejestrujDopasowanie((s, z) => dopasowanieTaktyczne(s, z, 5)?.proc ?? 50);
zarejestrujDodatekWyszukiwania((s, z, r, lvl, mecze) => { r.zl = dodatekRaportu(s, z, r, { lvl, mecze, zrodlo: "wyszukiwanie" }); });
