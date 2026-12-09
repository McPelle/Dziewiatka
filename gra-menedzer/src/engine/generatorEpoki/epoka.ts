// Generator historii alternatywnej świata — przejście sezonu. W długiej grze (10–30+ sezonów) świat zmienia się sam:
// nowe kluby i ich tożsamość, upadki/reaktywacje/fuzje (silnik: sezon.ts, realia5.ts — tu rejestr i opowieść),
// sponsorzy tytularni lig i klubów, decyzje ZPN o grupach, stadiony, karuzela trenerska, sędziowie, legendy,
// rekordy i pokolenia. Na końcu strażnik stabilności piramidy. Wszystkie decyzje deterministyczne z ziarna świata.
import type { StanGry } from "../types";
import { zrobMigawke, type Migawka } from "./migawka";
import { wykryjZmianyKlubow, nazwyKlubow } from "./kluby";
import { liczebnoscGrup, odtworzNazwyLig, rodzinaSponsorska, sponsorzyLig } from "./ligi";
import { legendyDoNazw, panteonSezonu } from "./panteon";
import { sedziowieEpoki } from "./sedziowie";
import { stadionyEpoki } from "./stadiony";
import { stanEpoki, zapiszZmiane, ziarnoEpoki, type RodzajZmiany, type StanEpoki } from "./stan";
import { strazEpoki, type RaportStrazy } from "./straz";
import { dodajWpisEpoki, opisBarw, wiadomoscEpoki } from "./teksty";
import { karuzelaTrenerska, rejestrKarier } from "./trenerzy";
import { rejestrujKlub } from "./tozsamosc";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import type { WpisKroniki } from "../generatorSwiata/stan";
import { przytnijSkrzynke } from "../skrzynka";

export interface PrzejscieEpoki { sezon: number; zmiany: Partial<Record<RodzajZmiany, number>>; straz: RaportStrazy; wiadomosci: string[] }

/** Hook 1 (sezon.ts, nowySezonWlasciwy — tuż po wyliczeniu tabel końcowych). */
export function migawkaEpoki(s: StanGry, tabele: string[][]): Migawka | null {
  try { return zrobMigawke(s, tabele); } catch (err) { console.warn("generatorEpoki: migawka", err); return null; }
}

/** Migracja / wczytanie zapisu: stan epoki + rejestr nazw handlowych lig + barwy/przydomki klubów epoki. */
export function zapewnijEpoke(s: StanGry): void {
  const e = stanEpoki(s);
  odtworzNazwyLig(s);
  for (const id of Object.keys(e.znane)) { const k = s.kluby[id]; if (k?.barwyWlasne && !k.wlasny) rejestrujKlub(k); }
  for (const k of Object.values(s.kluby)) if (k.adresUrzedowy && !e.znane[k.id]) rejestrujKlub(k); // #1160: nowe kluby z puli (także wycofane)
}

const wiadomosc = (s: StanGry, tekst: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); przytnijSkrzynke(s); };

/** Hook 2 (sezon.ts, koniec nowySezonWlasciwy — po s.sezon++, trenerzyNowySezon, nowych ligach). Nigdy nie przerywa gry. */
export function epokaPoSezonie(s: StanGry, m: Migawka | null): PrzejscieEpoki | null {
  if (!m) return null;
  try { return przejscie(s, m); } catch (err) { console.warn("generatorEpoki: przejście sezonu", err); return null; }
}

function przejscie(s: StanGry, m: Migawka): PrzejscieEpoki {
  const e = stanEpoki(s);
  const ziarno = ziarnoEpoki(s);
  const licz: Partial<Record<RodzajZmiany, number>> = {};
  const plus = (r: RodzajZmiany, n = 1) => { if (n) licz[r] = (licz[r] ?? 0) + n; };
  const wpisy: { w: WpisKroniki; waznosc: number }[] = [];
  const moj = s.kluby[s.mojKlub];
  const blisko = (klubId?: string) => { const k = klubId ? s.kluby[klubId] : undefined; return !!k && !!moj && (k.id === moj.id || Math.abs(k.poziom - moj.poziom) <= 1); };
  const wpis = (klubId: string | undefined, d: Record<string, string | number>, waga: 1 | 2 | 3, waznosc: number) => {
    if (!klubId) return; const w = dodajWpisEpoki(s, klubId, d, waga); if (w) wpisy.push({ w, waznosc: waznosc + (blisko(klubId) ? 10 : 0) + (klubId === s.mojKlub ? 20 : 0) });
  };

  // 1) kluby: nowe, upadki, reaktywacje, fuzje, wyjścia z piramidy
  for (const z of wykryjZmianyKlubow(s, e, m)) {
    const k = s.kluby[z.id];
    plus(z.r);
    if (z.r === "nowyKlub") wpis(z.id, { e: "nowyKlub", a: k?.miasto ?? "", b: nazwaLigi(z.liga), c: k?.barwyWlasne ? opisBarw(k.barwyWlasne[0], k.barwyWlasne[1]) : "" }, 2, 3);
    else if (z.r === "reaktywacja") wpis(z.id, { e: "reaktywacja", a: m.wycofaneOd[z.id] ? String(m.wycofaneOd[z.id]) : "", b: nazwaLigi(z.liga) }, 2, 4);
    else if (z.r === "upadek") wpis(z.id, { e: "upadek", b: nazwaLigi(z.liga) }, 2, 4);
    else if (z.r === "fuzja" && z.inny) wpis(z.id, { e: "fuzja", a: z.inny }, 2, 4);
  }
  // 2) ligi: sponsorzy tytularni, liczebność grup, reorganizacje ZPN (zmiana liczby awansów — silnik: reorganizacja.ts)
  for (const x of sponsorzyLig(s, e, ziarno)) {
    plus("sponsorLigi");
    if (moj && rodzinaSponsorska(s, moj.poziom - 1) === x.rodzina) wpis(s.mojKlub, { e: "sponsorLigi", a: x.z, b: nazwaLigi(s.ligi[moj.poziom - 1].nazwa) }, 1, 25);
  }
  plus("rozmiarGrup", liczebnoscGrup(s, e, ziarno).length);
  m.wymiana.forEach((w, i) => { if (s.wymiana[i] !== w) { plus("reorganizacja"); zapiszZmiane(e, { s: s.sezon, r: "reorganizacja", t: `${nazwaLigi(s.ligi[i + 1]?.nazwa)} → ${nazwaLigi(s.ligi[i]?.nazwa)}: awansów ${w} → ${s.wymiana[i]}` }); } });
  // 3) nazwy klubów epoki (sponsorzy tytularni, UKS → KS)
  for (const x of nazwyKlubow(s, e, ziarno)) {
    const r: RodzajZmiany = x.powod === "sponsor" ? "sponsorKlubu" : x.powod === "koniecSponsora" ? "koniecSponsoraKlubu" : "zmianaNazwy";
    plus(r);
    const sp = e.sponsorzyKlubow[x.id];
    wpis(x.id, { e: r, a: x.z, c: sp?.sponsor ?? "", l: sp ? sp.do - sp.od + 1 : 0 }, 1, 2);
  }
  // 4) panteon (przed stadionami — nazwy obiektów po legendach)
  const p = panteonSezonu(s, e, m);
  const idPoNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k.id]));
  for (const l of p.legendy) { plus("legenda"); wpis(idPoNazwie.get(l.klub), { e: "legenda", a: l.kto, b: l.opis }, 3, 6); }
  for (const r of p.rekordy) { plus("rekord"); const kl = r.kto.match(/\(([^,)]+)/)?.[1] ?? r.kto; wpis(idPoNazwie.get(kl) ?? idPoNazwie.get(r.kto), { e: "rekord", a: r.etykieta, b: r.kto.replace(/\s*\(.*$/, ""), c: String(r.wartosc) }, 2, 3); }
  for (const g of p.pokolenia) { plus("zlotePokolenie"); wpis(g.klubId, { e: "zlotePokolenie", a: g.ile, b: g.najlepszy }, 2, 2); }
  // 5) stadiony
  for (const x of stadionyEpoki(s, e, ziarno, legendyDoNazw(s, e), m.poziomy)) {
    plus(x.r);
    if (x.r === "stadionNowy") wpis(x.id, { e: "stadionNowy", a: x.stadion, b: x.na ?? 0, c: x.z ?? 0 }, 2, 4);
    else if (x.r === "stadionRozbudowa") wpis(x.id, { e: "stadionRozbudowa", a: x.stadion, b: x.na ?? 0, c: x.z ?? 0, l: x.opis }, 1, 2);
    else wpis(x.id, { e: x.r, a: x.opis }, 1, 1);
  }
  // 6) trenerzy: rejestr karier, karuzela, licencje
  const rk = rejestrKarier(s, e, m);
  for (const g of rk.slawy) { e.galeria.push(g); plus("legenda"); }
  plus("trenerEmerytura", rk.emeryci.length);
  for (const x of karuzelaTrenerska(s, e, m, ziarno)) {
    plus(x.r);
    if (x.r === "trenerAwans") wpis(x.klubId, { e: "trenerAwans", a: x.kto, b: x.z ?? "", c: x.opis }, 2, 3);
  }
  // 7) sędziowie
  const sd = sedziowieEpoki(s, e, ziarno);
  plus("sedziaKoniec", sd.koniec + sd.centralneOdejscia.length); plus("sedziaAwans", sd.awanse + sd.centralneAwanse.length); plus("sedziaNowy", sd.nowi);
  // 8) strażnik stabilności + statystyki sezonu
  const straz = strazEpoki(s, e);
  plus("korekta", straz.korekty.length);
  const ubyli = [...m.zawKlub].filter(([zid, kid]) => !s.zawodnicy[zid] && s.ligi.some((l) => l.kluby.includes(kid))).length;
  const wPir = new Set(s.ligi.flatMap((l) => l.kluby));
  let debiuty = 0; for (const kid of wPir) for (const zid of s.kluby[kid]?.zawodnicy ?? []) if (!m.zawodnicy.has(zid)) debiuty++;
  e.stat.push({ s: m.sezon, kluby: Object.keys(s.kluby).length, wPiramidzie: wPir.size, rozmiary: s.ligi.map((l) => l.kluby.length), zawodnicy: Object.keys(s.zawodnicy).length,
    sredniWiek: m.wiek.n ? Math.round((m.wiek.suma / m.wiek.n) * 10) / 10 : 0, u21: m.wiek.n ? Math.round((m.wiek.u21 / m.wiek.n) * 1000) / 10 : 0,
    emerytury: ubyli, debiuty, wychowankowie: m.wiek.n ? Math.round((m.wiek.wych / m.wiek.n) * 1000) / 10 : 0, zmiany: licz });
  if (e.stat.length > 80) e.stat = e.stat.slice(-80);
  e.ost = s.sezon;
  // 9) wiadomości dla gracza: najważniejsze zmiany w jego otoczeniu (bez zalewu skrzynki)
  const wiad = wpisy.filter((x) => x.waznosc >= 10).sort((a, b) => b.waznosc - a.waznosc).slice(0, 6).map((x) => wiadomoscEpoki(s, x.w));
  for (const t of wiad.reverse()) wiadomosc(s, t);
  return { sezon: s.sezon, zmiany: licz, straz, wiadomosci: wiad };
}

/** Podsumowanie epoki (UI / tester): liczniki zmian od startu, Galeria Sław, rekordy, kronika sezonów, statystyki. */
export function raportEpoki(s: StanGry): { e: StanEpoki; suma: Partial<Record<RodzajZmiany, number>> } {
  const e = stanEpoki(s);
  const suma: Partial<Record<RodzajZmiany, number>> = {};
  for (const st of e.stat) for (const [r, n] of Object.entries(st.zmiany)) suma[r as RodzajZmiany] = (suma[r as RodzajZmiany] ?? 0) + (n ?? 0);
  return { e, suma };
}
