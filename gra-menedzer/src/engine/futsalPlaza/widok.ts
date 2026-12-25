// Futsal i piłka plażowa — selektor widoku (UI obu trybów). Zasady bez pól z pochodzeniem.
import type { StanGry } from "../types";
import { czyKarieraZawodnika } from "../smaczkiB/stan";
import { odczytFP, osobaFPOdczyt } from "./stan";
import { tabelaFP } from "./liga";
import { ROZGRYWKI, INNE_ROZGRYWKI, KADRY_FP } from "./rozgrywki";
import { ZASADY_FP, FUTSAL_MLODZIEZ } from "./przepisy";
import { NAZWA_DYSC, NAZWA_KLAUZULI, klauzula, sekcjaFutsalu, sezonDaty, uprawnienie } from "./zgoda";
import { prefHalaPlaza, zapisyZawodnika } from "../kontrakty/zapisy";
import { dataB, maKontrakt } from "../smaczkiB/stan";
import { ocenaDyscypliny } from "./dzien";
import { NAWYKI, LIMIT_SEZON } from "./rozwoj";
import type { Dyscyplina } from "./typy";
import { widokPucharu } from "./puchar";
import { finalyOsoby } from "./finaly";
import { widokMlodziezy } from "./mlodziez";
import { widokSwiata } from "./rejestrSwiata";
import { sekcjaJuniorowFutsalu } from "./akademia";
import { HISTORIA_REPREZENTACJI } from "./reprezentacje";
import { tabelaRankingu } from "./ranking";
import { obsadaFP, sedziowieDoUI } from "./sedziowie";
import { KRYTERIA_LICENCJI, licencjaLigi } from "./licencja";
import { arenaStoi, obiektDruzyny } from "./obiekty";
import { budzetDruzyny } from "./budzet";
import { oknaLigi } from "./okna";
import { frekwencjaDruzyny } from "./frekwencja";
import { glowna } from "./glowna";
import { widokTrenera } from "./trener";
import { statystykiKadry } from "./kadry";
import { programDoUI } from "./trening";
import { przeniesienieNa11 } from "./przeniesienie";
import { prasaDoUI } from "./prasa";
import { relacjaMeczu } from "./relacja";
import { planszaTabeliTV, tablicaTV } from "./grafikaTV";
import { celZarzaduFP } from "./zarzad";
import { kompletyDruzynyFP } from "./komplety";
import { STROJ_FP, KOLORY_FP, strojOsoby } from "./stroje";
import { PRZEPISY_MECZU, imprezaMasowa } from "./przepisyMeczu";
import { profilFP } from "./profil";
import { obozDoUI } from "./oboz";
import { raportTygodniaFP } from "./raportTygodnia";
import { wplywNaWycene } from "./wycena";
import { dlaczegoNieGra } from "./dlaczego";
import { NAZWA_STREFY, piramidaDoUI, strefa } from "./piramida";
import { rozgrywki, isoFP } from "./rozgrywki";
import { umowaButowFP, umowyDruzynyFP } from "./umowy";
import { kronikaFPDoUI } from "./statystykiFP";
import { fairPlayLigiFP, protokolZawodowFP } from "./protokolZawodow";

export const zasadyFPDoUI = () => ZASADY_FP.map((z) => ({ kod: z.kod, tresc: z.tresc, model: z.pewnosc === "model" }));

/** 2.1.20 (sesja 3): ostatni mecz drużyny osoby w dyscyplinie — dla sceny 3D (MeczGrany3D przez mostFP: minuty z minutaFP, obiekt gospodarza). */
export function ostatniMeczFP(s: StanGry, zid: string, d: Dyscyplina) {
  const o = osobaFPOdczyt(s, zid); const st = odczytFP(s); const u = o?.udzial[d]; const L = u?.ostatni ? st?.ligi[u.ligaKey] : undefined;
  if (!L || !u?.ostatni) return null; const kol = u.ostatni.kol;
  const m = L.wyniki[kol]?.find((x) => x.a === u.ostatni!.a && x.b === u.ostatni!.b); if (!m) return null;
  const dom = L.druzyny[m.a]; const obiekt = obiektDruzyny(s, dom.nazwa, dom.miasto ?? "", d, L.poziom);
  return { L, kol, m, obiekt, nazwy: [L.druzyny[m.a].nazwa, L.druzyny[m.b].nazwa] as [string, string] };
}

export function widokFP(s: StanGry, zid: string) {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const o = osobaFPOdczyt(s, zid); const st = odczytFP(s);
  const dysc = (d: Dyscyplina) => {
    const u = o?.udzial[d]; const L = u ? st?.ligi[u.ligaKey] : undefined;
    const tab = L ? tabelaFP(L) : [];
    const idx = L && u ? L.druzyny.findIndex((x) => x.nazwa === u.druzyna) : -1;
    const nast = L ? L.terminy.map((t, k) => ({ t, k })).find(({ k }) => !L.wyniki[k]) : undefined;
    const para = L && nast ? L.terminarz[nast.k].find(([a, b]) => a === idx || b === idx) : undefined;
    return {
      nazwa: NAZWA_DYSC[d], uprawnienie: uprawnienie(s, z, d), zgoda: o?.zgody[d], udzial: u, ocena: ocenaDyscypliny(z, d), rating: o?.rating[d] ?? 0,
      liga: L ? { nazwa: L.nazwa, sezon: L.sezon, poziom: L.poziom, tabela: tab.map((w, i) => { const sf = strefa(L.kod, i + 1, tab.length); return { ...w, poz: i + 1, moja: w.i === idx, strefa: sf ? NAZWA_STREFY[sf] : undefined, kodStrefy: sf }; }), nastepny: nast && para ? { data: nast.t, rywal: L.druzyny[para[0] === idx ? para[1] : para[0]].nazwa, sedziowie: (st as { sedziowie?: { sezon: number } } | undefined)?.sedziowie?.sezon === L.sezon ? obsadaFP(s, L, nast.k, para[0], para[1]) : undefined } : undefined, rozegrane: L.wyniki.filter(Boolean).length, kolejek: L.terminarz.length } : undefined,
      // 2.1.18: piramida (szczeble, awanse, spadki) i drużyna osoby w następnym sezonie
      piramida: piramidaDoUI(d), sedziowie: L ? sedziowieDoUI(s, L.sezon, d) : undefined, /* 2.1.19 (H27) */ licencja: d === "futsal" ? licencjaLigi(s, L, u?.druzyna) : undefined, /* H29 */
      obiekt: L && u ? (() => { const dr = L.druzyny.find((x) => x.nazwa === u.druzyna); const ob = obiektDruzyny(s, u.druzyna, dr?.miasto ?? "", d, L.poziom); const fr = frekwencjaDruzyny(s, L, u.druzyna); return { ...ob, stoi: arenaStoi(ob, isoFP(dataB(s))), impreza: imprezaMasowa(d, ob.pojemnosc), /* zapełnienie trybun 3D — średnia frekwencja H35 (futsal) */ zapelnienie: fr && fr.mecze ? Math.min(1, fr.srednia / Math.max(1, ob.pojemnosc)) : undefined }; })() : undefined, /* H30/H31 */ budzet: L && u ? budzetDruzyny(s, L, u.druzyna, u.zwrot) : undefined, /* H32 */ okna: L ? oknaLigi(L) : undefined, /* H33 */ frekwencja: L && u ? frekwencjaDruzyny(s, L, u.druzyna) : undefined, /* H35 */ nastepny: o?.nastepny?.[d] ? { ...o.nastepny[d]!, liga: rozgrywki(o.nastepny[d]!.kod).nazwa } : undefined,
      trening: programDoUI(o, d), // H41
      dlaczego: dlaczegoNieGra(s, zid, d), // P150
      tv: L && u?.ostatni ? { tabela: planszaTabeliTV(L), tablica: (n: number, w: ReturnType<typeof relacjaMeczu>) => tablicaTV(L, u.ostatni!.a, u.ostatni!.b, w, n) } : undefined, // H47
      relacja: L && u?.ostatni ? (() => { const m = L.wyniki[u.ostatni!.kol]?.find((x) => x.a === u.ostatni!.a && x.b === u.ostatni!.b); return m ? relacjaMeczu(s, L, u.ostatni!.kol, m, idx, `${z.imie} ${z.nazwisko}`) : undefined; })() : undefined, // H46
      // 2.1.20: kontrakty strojowe i sponsorzy drużyny + umowa butów osoby — wspólny kod piłki 11-osobowej (umowy.ts)
      // P122 / P140: protokół zawodów meczów drużyny (ostatni pierwszy; liczony przy odczycie) i P128: klasyfikacja Fair Play drużyn ligi
      meczeProtokolu: L && idx >= 0 ? L.wyniki.flatMap((w, k) => (w ?? []).filter((m) => m.a === idx || m.b === idx).map((m) => ({ kol: k, a: m.a, b: m.b, opis: `${k + 1}. kolejka: ${L.druzyny[m.a].nazwa} — ${L.druzyny[m.b].nazwa} ${m.ga}:${m.gb}` }))).reverse() : [],
      protokolZawodow: L ? (kol: number, a: number, b: number) => { const m = L.wyniki[kol]?.find((x) => x.a === a && x.b === b); return m ? protokolZawodowFP(s, L, kol, m) : undefined; } : undefined,
      fairPlay: L ? fairPlayLigiFP(L) : undefined,
      zarzad: L && u ? celZarzaduFP(L, u.druzyna) : undefined,
      komplety: L && u ? kompletyDruzynyFP(s, L, u.druzyna) : undefined, // 2.1.20: komplety (dane i ekonomia, komplety.ts) // 2.1.20: cel zarządu sekcji (zarzad.ts, zasada zarządu 11 × 11)
      umowy: L && u ? { ...umowyDruzynyFP(s, L, u.druzyna), buty: umowaButowFP(s, zid)?.marka } : undefined,
      nawyki: NAWYKI[d].map((n) => ({ ...n, ma: !!o?.nawyki.includes(n.nazwa), licz: o?.licz[d] ?? 0 })),
    };
  };
  return {
    menedzerDecyduje: !czyKarieraZawodnika(s) && z.klubId === s.mojKlub,
    // 2.1.19 (H37): dyscyplina główna (stałe przejście do futsalu / na plażę) i kariera dwutorowa
    trener: widokTrenera(s, czyKarieraZawodnika(s) ? zid : "menedzer"), kluczTrenera: czyKarieraZawodnika(s) ? zid : "menedzer", // H38
    statKadry: statystykiKadry(o), // H39
    przeniesienie: przeniesienieNa11(z, o), // H42
    prasa: prasaDoUI(o), // H45
    oboz: obozDoUI(o), // P144
    tydzien: raportTygodniaFP(s, zid), // P148
    wycena: wplywNaWycene(z, o), // P149
    profil: { futsal: profilFP(o, "futsal"), plaza: profilFP(o, "plaza") }, // P130
    urazy: (o as { urazyFP?: { d: number; typ: string; dni: number; dysc: Dyscyplina }[] } | undefined)?.urazyFP ?? [], uraz: z.uraz ? { typ: z.uraz.typ, doDnia: z.uraz.do } : undefined, // P132
    stroj: { wybrany: strojOsoby(o), opcje: STROJ_FP, kolory: KOLORY_FP }, // H49
    glowna: glowna(o), bezKlubu: !z.klubId || !s.kluby[z.klubId], kariera11: { mecze: z.meczeKariera ?? z.mecze ?? 0, gole: z.goleKariera ?? z.gole ?? 0 },
    klauzula: NAZWA_KLAUZULI[klauzula(s, z)], kodKlauzuli: klauzula(s, z), sekcjaFutsalu: sekcjaFutsalu(s, z.klubId),
    futsal: dysc("futsal"), plaza: dysc("plaza"),
    oferty: o?.oferty ?? [], historia: o?.historia ?? [], turnieje: o?.turnieje ?? [], kadry: o?.kadry ?? [], nagrody: o?.nagrody ?? [],
    boost: o?.boost ?? {}, limitBoost: LIMIT_SEZON,
    // 2.1.17: Puchar Polski w futsalu i w piłce plażowej — najnowszy puchar każdej dyscypliny (drużyna osoby, jeśli w nim gra)
    puchary: (["futsal", "plaza"] as Dyscyplina[]).map((d) => {
      const P = Object.values(st?.puchary ?? {}).filter((x) => x.dysc === d).sort((a, b) => b.sezon - a.sezon)[0];
      const druz = o?.udzial[d]?.druzyna ?? o?.historia.find((h) => h.dysc === d && P && h.sezon === P.sezon)?.druzyna;
      return widokPucharu(P, druz);
    }).filter((x): x is NonNullable<ReturnType<typeof widokPucharu>> => !!x),
    // 2.1.18: play-off o mistrzostwo, Superpuchar, turniej finałowy MP, baraże — rozgrywki z udziałem drużyny osoby
    finaly: finalyOsoby(st?.finaly, o),
    // 2.1.18: CLJ U-19 i MMP w futsalu (U-19, U-17, U-15, U-13) — tabele, etapy, drużyna osoby
    mlodziez: widokMlodziezy(st?.mlodziez, zid),
    // 2.1.19 (sesja 3): rozgrywki w tle — turnieje zimowe, kobiety, puchary europejskie, turnieje reprezentacji
    swiat: widokSwiata(s, zid),
    // 2.1.23 (c): historia mistrzów, królowie strzelców i najlepsi zawodnicy rozgrywek (wspólny kod statystyk)
    kronika: kronikaFPDoUI(s, zid),
    // 2.1.19 (H15): sekcja futsalu juniorów klubu zawodnika (kategorie MMP, kadra 14, kryterium licencyjne S.01)
    akademia: sekcjaJuniorowFutsalu(s, z.klubId),
    // 2.1.19 (H24): ranking reprezentacji (model Elo jak ranking FIFA) — czołówka i Polska
    ranking: (["futsal", "plaza"] as Dyscyplina[]).map((d) => { const t = tabelaRankingu(s, d); return { dysc: d, top: t.slice(0, 10), polska: t.find((x) => x.kraj === "Polska") }; }),
    wnioski: (st?.wnioski ?? []).filter((w) => w.zid === zid),
    // 2.1.9: zapis pochodzi z umowy (negocjacje / aneks) albo — umowy sprzed 2.1.9 — z zasad klubu; prośba o aneks; jak bardzo zależy zawodnikowi
    zapisZUmowy: !!zapisyZawodnika(z)?.halaPlaza, aneksCzeka: (st?.aneksy ?? []).some((a) => a.zid === zid), aneksWSezonie: o?.aneks === sezonDaty(dataB(s)),
    zalezy: prefHalaPlaza(s, z) >= 0.6, maKontrakt: maKontrakt(z),
    katalog: { przepisyMeczu: PRZEPISY_MECZU, kryteriaLicencji: KRYTERIA_LICENCJI, historiaRepr: HISTORIA_REPREZENTACJI, mlodziez: FUTSAL_MLODZIEZ, rozgrywki: ROZGRYWKI.map((r) => ({ nazwa: r.nazwa, dysc: NAZWA_DYSC[r.dysc], opis: r.opis })), inne: INNE_ROZGRYWKI, kadry: KADRY_FP },
    zasady: zasadyFPDoUI(),
  };
}
export type WidokFP = NonNullable<ReturnType<typeof widokFP>>;

/** 2.1.14: historia i trofea w hali i na plaży (tylko dodatek — z danych, które gra już zbiera: sezony w drużynach,
 *  turnieje/miejsca, powołania). Kariera w liczbach osobno dla futsalu i piłki plażowej; gablota = miejsca 1–3. */
export function historiaFP(w: Pick<WidokFP, "historia" | "turnieje" | "kadry" | "futsal" | "plaza"> & { nagrody?: WidokFP["nagrody"] }) {
  const bilans = (d: Dyscyplina) => {
    const sez = [...w.historia.filter((h) => h.dysc === d), ...(w[d].udzial ? [w[d].udzial!] : [])];
    const sum = (k: "mecze" | "gole" | "asysty" | "mvp" | "zolte" | "czerwone" | "oceny") => sez.reduce((a, h) => a + (h[k] ?? 0), 0);
    const mecze = sum("mecze"); const kad = w.kadry.filter((k) => k.dysc === d);
    return {
      sezony: sez.length, druzyny: new Set(sez.map((h) => h.druzyna)).size, mecze, gole: sum("gole"), asysty: sum("asysty"), mvp: sum("mvp"),
      kartki: sum("zolte") + sum("czerwone"), srOcena: mecze ? sum("oceny") / mecze : 0,
      nagrody: (w.nagrody ?? []).filter((n) => n.dysc === d).length,
      powolania: kad.length, wKadrze: kad.filter((k) => k.zagral).length, goleKadra: kad.reduce((a, k) => a + (k.gole || 0), 0),
    };
  };
  const MED = ["🥇", "🥈", "🥉"];
  const gablota = w.turnieje.filter((t) => t.miejsce >= 1 && t.miejsce <= 3).map((t) => ({ znak: MED[t.miejsce - 1], nazwa: t.nazwa, miejsce: t.miejsce, dysc: t.dysc }));
  const sezony = w.historia.map((h) => ({ dysc: h.dysc, tekst: `${h.druzyna} · ${h.ligaNazwa}`, wart: `${h.miejsce ? `${h.miejsce}. miejsce · ` : ""}${h.mecze} m., ${h.gole} g., ${h.asysty} as.${h.mvp ? ` · najlepszy zawodnik ×${h.mvp}` : ""}` }));
  // 2.1.15: nagrody indywidualne (król strzelców, najlepszy zawodnik, drużyna sezonu)
  const nagrody = (w.nagrody ?? []).map((n) => ({ znak: "🏅", nazwa: n.nazwa, opis: `${n.dysc === "futsal" ? "Futsal" : "Plaża"} · ${n.liga} ${n.sezon}`, wart: n.wart ?? "", dysc: n.dysc }));
  return { futsal: bilans("futsal"), plaza: bilans("plaza"), gablota, nagrody, sezony, tytuly: gablota.filter((g) => g.miejsce === 1).length };
}
