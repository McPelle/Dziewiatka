// Cykl sędziowski: po meczu (rotacja, bilans, ocena) i po sezonie (ranking kolegium, awanse/spadki, egzaminy,
// koniec kariery, nabór z kursu sędziowskiego). Dotyczy tylko sędziów GENEROWANYCH (realnych list KS PZPN gra nie zmienia).
//
// Realia (regulaminy kolegiów ZPN, zasady awansów i spadków sędziów): o klasyfikacji decyduje średnia ocen
// obserwatorów z rundy/sezonu, testy kondycyjne i egzamin z Przepisów Gry; najlepsi awansują o klasę, najsłabsi spadają;
// najlepsi sędziowie III ligi trafiają na listę kandydatów szczebla centralnego. Liczby awansów/spadków — model gry.
import { Los } from "../generatorSwiata/los";
import { dateKolejki, kalendarzSzczebla } from "../kalendarz";
import { wiadomosciDelegacji } from "./uefa";
import { przerwaPoOcenie } from "./kary";
import type { StanGry, Wynik } from "../types";
import { aktywni, daneZpnKadry, docelowo, perOkreg, kadraSedziow, kolegium, sedziaPoNazwie, uzupelnijKadre, wiekSedziego } from "./kadra";
import { ocenaObserwatora, sredniaSezonu } from "./oceny";
import { stylZDna } from "./styl";
import { komunikatEgzaminow, wyroznienieSezonu, limitWieku, przegladPoRundzie, sedziaKolejki, smaczkiPoMeczu } from "./smaczki";
import { DOP_KLASY, KLASY, NAZWA_KLASY, type KadraSedziow, type SedziaGen } from "./typy";
import { imieINazwisko } from "../odmiana";
import { ocenaLamana } from "./obserwacje";

const wiad = (s: StanGry, tekst: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); };

/** Po meczu Twojej drużyny (pzpnCykl.pzpnPoKolejce): zapis do historii obsad (rotacja, bilans z sędzią) i ocena do rankingu. */
export function sedziowiePoKolejce(s: StanGry, w: Wynik | undefined, kolejka: number) {
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
  if (liga?.terminarz.length) { // polscy sędziowie UEFA w pucharach (wiadomości w dniach meczowych LM/LE/LK)
    const n = liga.terminarz.length;
    wiadomosciDelegacji(s, kadraSedziow(s), dateKolejki(s.sezon, n, Math.min(kolejka, n - 1), kalendarzSzczebla(liga.nazwa, liga.poziom)), kolejka);
  }
  if (!w?.sedzia?.glowny || w.walkower) return;
  const k = kadraSedziow(s);
  if (k.moje.some((m) => m.sezon === s.sezon && m.kolejka === kolejka)) return;
  try { sedziaKolejki(s, kolejka); przegladPoRundzie(s, kolejka); } catch { /* smaczki nie mogą zatrzymać kolejki */ }
  const dom = w.dom === s.mojKlub; const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  const z = w.zdarzenia ?? [];
  const oc = ocenaObserwatora(s, w, kolejka);
  const bezObs = oc.obecny === false; // obserwacje.ts — w klasach A–C większość meczów bez obserwatora
  w.sedzia.obserwacja = bezObs ? "brak" : oc.rodzaj ?? "stadion"; if (!bezObs && oc.obserwator) w.sedzia.obserwator = oc.obserwator; // P47: protokół meczu (obserwator)
  k.moje.push({ sezon: s.sezon, kolejka, glowny: w.sedzia.glowny, rywal: s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "?", ocena: oc.real || bezObs ? undefined : oc.ocena, ...(bezObs ? { bezObs: true } : {}),
    wynik: my > oni ? "W" : my < oni ? "P" : "R", zolte: z.filter((e) => e.typ === "zolta").length, czerwone: z.filter((e) => e.typ === "czerwona").length, karne: z.filter((e) => e.typ === "karny").length,
    mecz: `${w.dom}-${w.gosc}`, etykieta: bezObs ? "bez obserwatora" : oc.etykieta, uwagi: bezObs ? [] : oc.uwagi, obserwator: oc.real || bezObs ? undefined : oc.obserwator, var: z.filter((e) => e.typ === "var").length });
  k.moje = k.moje.slice(-80);
  const o = sedziaPoNazwie(s, w.sedzia.glowny);
  try { smaczkiPoMeczu(s, w, kolejka, oc, o); } catch { /* j.w. */ }
  if (o && !oc.real && !bezObs) {
    // ocena „łamana” (WZPN): 8,3+ z jednym poważnym błędem → do klasyfikacji 8,2, raz w sezonie
    const lam = ocenaLamana(oc.ocena, oc.bezBledu ?? 0, o.lam === s.sezon);
    if (lam != null) { o.lam = s.sezon; wiad(s, `📋 Kolegium: ${imieINazwisko(o)} — mecz prowadzony dobrze, ale z jednym poważnym błędem (7,9). Do klasyfikacji liczy się ocena „łamana” 8,2 — taka ulga przysługuje raz w sezonie.`); }
    o.oc = [(o.oc?.[0] ?? 0) + (lam ?? oc.ocena), (o.oc?.[1] ?? 0) + 1]; przerwaPoOcenie(s, o, oc.ocena, kolejka);
  }
}

/** Bilans Twojej drużyny z danym sędzią (zapowiedź meczu, relacja). */
export function bilansZSedzia(s: StanGry, glowny: string): { mecze: number; w: number; r: number; p: number; zolte: number } {
  const t = kadraSedziow(s).moje.filter((m) => m.glowny === glowny);
  return { mecze: t.length, w: t.filter((m) => m.wynik === "W").length, r: t.filter((m) => m.wynik === "R").length, p: t.filter((m) => m.wynik === "P").length, zolte: t.reduce((a, m) => a + m.zolte, 0) };
}

const grupaRankingu = (o: SedziaGen) => o.klasa === "3liga" || o.klasa === "4liga" ? `${o.klasa}|${o.rola}` : `${o.klasa}|${o.rola}|${o.okreg}`;

/** Koniec sezonu (przed nowySezon): ranking, awanse/spadki, egzaminy, koniec kariery, nabór. Idempotentne per sezon. */
export function rozliczSezonSedziow(s: StanGry): KadraSedziow["komunikat"] | undefined {
  const k = kadraSedziow(s);
  if (k.rozliczono === s.sezon) return k.komunikat;
  k.rozliczono = s.sezon;
  const sezon = s.sezon;
  const awanse: string[] = [], spadki: string[] = [], koniec: string[] = [];
  // 1) średnie sezonu i egzaminy
  const wyniki = new Map<string, { sr: number; m: number; test: boolean; egz: boolean }>();
  for (const o of aktywni(k)) {
    const { sr, m } = sredniaSezonu(o, sezon);
    const st = stylZDna(o.dna);
    const los = new Los(o.dna, "egzaminy", sezon);
    const wiek = wiekSedziego(o, sezon);
    // test kondycyjny i egzamin z Przepisów Gry — z poprawką (oblewa ten, kto nie zda dwa razy)
    const test = los.f() >= (0.06 - st.kondycja * 0.05 + Math.max(0, wiek - 38) * 0.015) * 0.6;
    const egz = los.f() >= (0.06 - st.konsekwencja * 0.05) * 0.5;
    wyniki.set(o.id, { sr, m, test, egz });
  }
  komunikatEgzaminow(s, k, wyniki, sezon); wyroznienieSezonu(s, k, wyniki, sezon);
  // 2) ranking w grupach (klasa × rola, w niższych klasach — w kolegium)
  const grupy = new Map<string, SedziaGen[]>();
  // prawdziwi sędziowie z list kolegiów (realniZpn.ts) — klasa wg listy; gra nie decyduje o ich awansach/spadkach
  for (const o of aktywni(k)) { if (o.real != null) continue; const g = grupaRankingu(o); (grupy.get(g) ?? grupy.set(g, []).get(g)!).push(o); }
  const zmiany: { o: SedziaGen; d: "awans" | "spadek" | "centralny" | "koniec"; powod?: string }[] = [];
  for (const lista of grupy.values()) {
    const kl = lista[0].klasa; const idx = KLASY.indexOf(kl);
    const ranking = [...lista].filter((o) => (wyniki.get(o.id)?.m ?? 0) >= 6).sort((a, b) => wyniki.get(b.id)!.sr - wyniki.get(a.id)!.sr);
    const n = Math.max(1, Math.round(ranking.length * 0.12));
    const ruchomi = new Set<string>();
    // awanse (o klasę; z III ligi — na listę szczebla centralnego, wtedy odchodzi z kadry ZPN)
    for (const o of ranking.slice(0, n)) {
      const w = wyniki.get(o.id)!;
      if (!w.test || !w.egz || w.sr < 8.25) continue;
      if (kl === "3liga") { if (o.rola === "glowny" && wiekSedziego(o, sezon) <= 36 && w.sr >= 8.45) { zmiany.push({ o, d: "centralny" }); ruchomi.add(o.id); } continue; }
      // klasa wyżej wypełniona prawdziwymi z listy kolegium — brak wolnego miejsca (awans tylko na wakat)
      const wyzej = KLASY[idx - 1], zpnA = daneZpnKadry(k), okrA = perOkreg(wyzej) ? o.okreg : undefined;
      const realWyzej = aktywni(k).filter((x) => x.real != null && x.klasa === wyzej && x.rola === o.rola && (!okrA || x.okreg === okrA || x.okreg === "")).length;
      if (realWyzej >= docelowo(zpnA, wyzej, o.rola, okrA)) continue;
      zmiany.push({ o, d: "awans" }); ruchomi.add(o.id);
    }
    // spadki (najsłabsza średnia albo niezaliczony test / egzamin); klasa B — bez spadku
    if (idx < KLASY.length - 1) {
      for (const o of ranking.slice(-n).reverse()) if (!ruchomi.has(o.id) && wyniki.get(o.id)!.sr < 8.15) { zmiany.push({ o, d: "spadek", powod: "najniższa średnia ocen" }); ruchomi.add(o.id); }
      for (const o of lista) { const w = wyniki.get(o.id)!; if (ruchomi.has(o.id) || (w.test && w.egz)) continue; zmiany.push({ o, d: "spadek", powod: !w.test ? "niezaliczony test kondycyjny" : "niezdany egzamin z Przepisów Gry" }); ruchomi.add(o.id); }
    }
    // koniec kariery: wiek, rezygnacje młodych (klasa B — duża rotacja), praca/rodzina
    for (const o of lista) {
      if (ruchomi.has(o.id)) continue;
      const wiek = wiekSedziego(o, sezon); const los = new Los(o.dna, "koniec", sezon);
      const lim = limitWieku(o, k.zpn); // III liga: Konwencja § 41; klasy ZPN — uchwały ZPN (smaczki.ts LIMITY_ZPN); null = bez granicy
      const p = lim == null ? (wiek >= 60 ? 0.5 : wiek >= 50 ? 0.15 : kl === "B" && wiek < 25 ? 0.12 : 0.04) : wiek >= lim ? 1 : wiek >= lim - 3 ? 0.3 : kl === "B" && wiek < 25 ? 0.12 : 0.04;
      if (los.f() < p) { zmiany.push({ o, d: "koniec", powod: lim != null && wiek >= lim ? `granica wieku (${lim} lat)` : wiek >= (lim ?? 50) - 3 ? "wiek" : los.z(["praca zawodowa", "sprawy rodzinne", "przeprowadzka", "kontuzja"]) }); ruchomi.add(o.id); }
    }
  }
  // 3) zastosuj decyzje
  for (const z of zmiany) {
    const o = z.o; const w = wyniki.get(o.id)!; const kl = o.klasa;
    (o.hist ??= []).push({ s: sezon, k: kl, sr: w.sr, m: w.m, d: z.d });
    const nazwa = `${imieINazwisko(o)} (${kolegium(k, o)}, śr. ${w.sr.toFixed(2).replace(".", ",")})`;
    if (z.d === "awans") { o.klasa = KLASY[KLASY.indexOf(kl) - 1]; o.odSezonu = sezon + 1; awanse.push(`${nazwa}: ${NAZWA_KLASY[kl]} → ${NAZWA_KLASY[o.klasa]}`); }
    else if (z.d === "spadek") { o.klasa = KLASY[KLASY.indexOf(kl) + 1]; o.odSezonu = sezon + 1; spadki.push(`${nazwa}: ${NAZWA_KLASY[kl]} → ${NAZWA_KLASY[o.klasa]}${z.powod && z.powod !== "najniższa średnia ocen" ? ` — ${z.powod}` : ""}`); }
    else if (z.d === "centralny") { o.koniec = sezon; awanse.push(`${nazwa}: z III ligi na listę kandydatów szczebla centralnego (II liga) — odchodzi z kadry ${daneZpnKadry(k).skrot}`); }
    else { o.koniec = sezon; o.obserwator = wiekSedziego(o, sezon) >= 40 && KLASY.indexOf(kl) <= 2; koniec.push(`${imieINazwisko(o)} (${DOP_KLASY[kl]}) — ${z.powod}${o.obserwator ? "; zostaje obserwatorem kolegium" : ""}`); }
  }
  // 3b) limit miejsc w klasie (III/IV liga — województwo, niżej — kolegium): nadmiar po awansach z niższej klasy
  //     schodzi niżej (najsłabsze średnie); w klasie B nadmiar = rezygnacje (najsłabiej oceniani kończą z gwizdkiem)
  const zpnD = daneZpnKadry(k);
  // asystent spadający do klasy bez miejsc dla asystentów (A, B — tam asystenci klubowi) zostaje sędzią głównym tej klasy;
  // bez tego „asystenci klasy A” odkładali się co sezon poza limitem (spadli w tym sezonie nie podlegają 3b) — naprawia też stare zapisy
  for (const o of aktywni(k)) if (o.real == null && o.rola === "asystent" && docelowo(zpnD, o.klasa, "asystent", perOkreg(o.klasa) ? o.okreg : undefined) === 0) o.rola = "glowny";
  for (const kl of KLASY) for (const rola of ["glowny", "asystent"] as const) for (const okreg of perOkreg(kl) ? zpnD.okregi : [undefined]) {
    const cel = docelowo(zpnD, kl, rola, okreg);
    const wKlasie = aktywni(k).filter((o) => o.klasa === kl && o.rola === rola && (!okreg || o.okreg === okreg));
    // prawdziwi z list bez kolegium (okreg "") liczą się proporcjonalnie do każdego kolegium — tak samo jak w uzupelnijKadre
    const bezOkr = okreg ? aktywni(k).filter((o) => o.klasa === kl && o.rola === rola && o.okreg === "").length : 0;
    const nadmiar = wKlasie.length + Math.floor(bezOkr / Math.max(1, zpnD.okregi.length)) - cel; if (nadmiar <= 0) continue;
    const kand = wKlasie.filter((o) => o.odSezonu <= sezon && o.real == null).sort((a, b) => (wyniki.get(a.id)?.sr ?? 8.2) - (wyniki.get(b.id)?.sr ?? 8.2)).slice(0, nadmiar);
    for (const o of kand) {
      const sr = wyniki.get(o.id)?.sr ?? 8.2; const m = wyniki.get(o.id)?.m ?? 0;
      const h = o.hist?.[o.hist.length - 1];
      if (kl === "B") {
        o.koniec = sezon; if (h && h.s === sezon) h.d = "koniec"; else (o.hist ??= []).push({ s: sezon, k: kl, sr, m, d: "koniec" });
        zmiany.push({ o, d: "koniec" }); koniec.push(`${imieINazwisko(o)} (${DOP_KLASY[kl]}) — rezygnacja z sędziowania`); continue;
      }
      o.klasa = KLASY[KLASY.indexOf(kl) + 1]; o.odSezonu = sezon + 1;
      if (o.rola === "asystent" && docelowo(zpnD, o.klasa, "asystent", perOkreg(o.klasa) ? o.okreg : undefined) === 0) o.rola = "glowny";
      if (h && h.s === sezon) h.d = "spadek"; else (o.hist ??= []).push({ s: sezon, k: kl, sr, m, d: "spadek" });
      zmiany.push({ o, d: "spadek" });
      spadki.push(`${imieINazwisko(o)} (${kolegium(k, o)}, śr. ${sr.toFixed(2).replace(".", ",")}): ${NAZWA_KLASY[kl]} → ${NAZWA_KLASY[o.klasa]}`);
    }
  }
  for (const o of aktywni(k)) if (o.real == null && !zmiany.some((z) => z.o === o)) { const w = wyniki.get(o.id)!; (o.hist ??= []).push({ s: sezon, k: o.klasa, sr: w.sr, m: w.m, d: "utrzymanie" }); }
  for (const o of Object.values(k.osoby)) { o.oc = undefined; if (o.hist && o.hist.length > 3) o.hist = o.hist.slice(-3); }
  // 4) porządki w zapisie: byli sędziowie (nie-obserwatorzy) po 2 sezonach znikają; obserwatorów najwyżej 30
  for (const o of Object.values(k.osoby)) if (o.koniec != null && !o.obserwator && sezon - o.koniec > 1) delete k.osoby[o.id];
  const obs = Object.values(k.osoby).filter((o) => o.obserwator).sort((a, b) => (b.koniec ?? 0) - (a.koniec ?? 0));
  for (const o of obs.slice(30)) delete k.osoby[o.id];
  // 5) nabór: kurs sędziowski (klasa B) + uzupełnienie wyższych klas najlepszymi z niższych
  const nowi = uzupelnijKadre(s, k, sezon + 1, false);
  k.komunikat = { sezon, awanse, spadki, koniec, nowi };
  // komunikat dla gracza (tylko generowani sędziowie; z wyróżnieniem tych, którzy prowadzili Twoje mecze)
  const moi = new Set(k.moje.filter((m) => m.sezon === sezon).map((m) => m.glowny));
  const wyr = (t: string) => [...moi].some((n) => t.startsWith(n)) ? `${t} — prowadził(a) Wasz mecz` : t;
  const zpn = daneZpnKadry(k);
  if (awanse.length || spadki.length) {
    const lista = (a: string[], ile: number) => a.slice(0, ile).map(wyr).join("; ") + (a.length > ile ? ` i ${a.length - ile} innych` : "");
    wiad(s, `🧑‍⚖️ Kolegium Sędziów ${zpn.dop} — klasyfikacja po sezonie ${sezon}/${String((sezon + 1) % 100).padStart(2, "0")}. Awanse: ${awanse.length ? lista(awanse, 4) : "brak"}. Spadki: ${spadki.length ? lista(spadki, 3) : "brak"}. Kurs sędziowski ukończyło ${nowi} nowych sędziów (klasa B).`);
  }
  return k.komunikat;
}
