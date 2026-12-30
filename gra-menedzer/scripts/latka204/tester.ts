// Tester łatki 2.0.4 „Kadra, media i sponsorzy” — wspólny moduł engine/rozglos w OBU trybach (zasada jednego silnika):
//  A. kariera zawodnika: 3 sezony dzień po dniu — akademia U-17 i amator z klasy A; gracz odpowiada na wywiady (różne tony),
//     publikuje wpisy, przyjmuje i odrzuca oferty sponsorów; inwarianty: popularność 0–100, pieniądze bez NaN i bez minusa,
//     raty i premie trafiają do portfela, umowa steruje butami (edycja sygnowana), 0 powtórzonych tekstów, korektor.
//  B. powołania realistyczne: na koniec każdego sezonu — ilu kandydatów z lig dostało powołanie (nie wszyscy, nie nikt),
//     lepsi częściej (kwartyle ocen), zgrupowania obowiązkowe tylko w oknach FIFA, odmowy klubów tylko poza oknem.
//  C. kariera menedżera: 1 sezon (Ekstraklasa i klasa A) — rozgłos liczy zawodników klubu gracza, AI odpowiada na wywiady
//     i wybiera sponsorów, teksty unikalne i poprawne, zatrzymanie zawodnika w klubie (poza oknem) działa.
//  D. parytet: ten sam świat w obu trybach → te same wyniki funkcji modułu; różni się tylko to, kto decyduje.
//  E. determinizm: dwa przebiegi z tym samym ziarnem → identyczny stan rozgłosu.
//   npx tsx scripts/latka204/tester.ts [--sezony 3] [--ziarno 2026] [--sciezka krakow-i]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, type TypStartu } from "../../src/engine/karieraZawodnika";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { sprawdzTekst } from "../lowca-bledow/korektor";
import {
  stanRozglosu, widokMediow, widokKadry, widokSponsora, rynkoskop, odpowiedzNaWywiad, opublikujWpis, przyjmijOferteSponsora, odrzucOferteSponsora,
  zerwijUmoweSponsora, zatrzymajNaMecze, zwolnijNaKadre, TONY_WYWIADU, skutekTonu, faktyOsoby, kategorieZawodnika, zgrupowaniaZawodnika, type TonWpisu, type OsobaR,
} from "../../src/engine/rozglos";
import { rozglosDnia } from "../../src/engine/rozglos/dzien";
import { osobaR, popBazowa, obserwujacy, decydujeGracz } from "../../src/engine/rozglos/stan";
import { nowaOferta } from "../../src/engine/rozglos/sponsor";
import { wpisKibica } from "../../src/engine/generatorRozmow/rozglos";
import { stanReprezentacji, POWOD_ODMOWY_KLUBU } from "../../src/engine/generatorReprezentacji";
import { kandydaci } from "../../src/engine/generatorReprezentacji/pula";
import { oknaSezonu } from "../../src/engine/generatorReprezentacji/rozgrywki";
import type { Kat } from "../../src/engine/generatorReprezentacji/typy";
import { butyZawodnika } from "../../src/engine/generatorKorkow/buty";
import { licznikSystemow } from "../../src/engine/generatorRozmow/rejestr";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "3"));
const ZIARNO = Number(arg("ziarno", "2026"));
const SCIEZKA = arg("sciezka", "krakow-i");
let bledyRazem = 0;
const ZAKAZANE = /undefined|NaN|null|\[object|\$\{/;

function nowyRaport(nazwa: string) {
  const bledy: string[] = []; const info: string[] = [];
  const dodaj = (o: string) => { if (bledy.length < 40 && !bledy.includes(o)) bledy.push(o); };
  const koniec = () => { console.log(`\n${bledy.length ? "✗" : "✓"} ${nazwa}`); for (const i of info) console.log(`   ${i}`); for (const b of bledy) console.log(`   ✗ ${b}`); bledyRazem += bledy.length; };
  return { bledy, info, dodaj, koniec };
}
type Raport = ReturnType<typeof nowyRaport>;
function sprawdz(et: string, x: string, R: Raport) {
  if (ZAKAZANE.test(x)) R.dodaj(`${et}: pusta wstawka „${x.slice(0, 120)}”`);
  for (const u of sprawdzTekst(x)) if (u.waga === "blad") R.dodaj(`${et}: ${u.opis} — „${u.fragment}” w „${x.slice(0, 100)}”`);
}

/** Zbiera teksty rozgłosu (wpisy, komentarze, wywiady, przyśpiewki, listy sponsorów, wiadomości kadry) — każdy raz (po id). */
class Zbieracz {
  widziane = new Set<string>(); teksty = new Map<string, string>(); powtorki: string[] = []; n = 0; typy: Record<string, number> = {};
  dodaj(klucz: string, rodzaj: string, t: string, R: Raport) {
    if (this.widziane.has(klucz)) return; this.widziane.add(klucz); this.n++; this.typy[rodzaj] = (this.typy[rodzaj] ?? 0) + 1;
    sprawdz(rodzaj, t, R);
    const k = t.trim(); const by = this.teksty.get(k);
    if (by) { if (this.powtorki.length < 10) this.powtorki.push(`${rodzaj} = ${by}: „${k.slice(0, 90)}”`); }
    else this.teksty.set(k, rodzaj);
  }
  osoba(o: OsobaR, R: Raport) {
    for (const w of o.wpisy) { this.dodaj(`w|${w.id}`, `wpis:${w.typ}`, w.tekst, R); w.kom.forEach((k, i) => this.dodaj(`k|${w.id}|${i}`, "komentarz", k.tekst, R)); }
    for (const w of o.wywiady) {
      if (!this.widziane.has(`p|${w.id}`)) for (const op of w.opcje) sprawdz("odpowiedź", op.tekst, R);
      this.dodaj(`p|${w.id}`, "pytanie", w.pytanie, R);
      if (w.wybor) { const op = w.opcje.find((x) => x.ton === w.wybor); if (op) this.dodaj(`o|${w.id}`, "odpowiedź", op.tekst, R); }
    }
    o.przysp.forEach((p) => this.dodaj(`s|${o.zid}|${p}`, "przyśpiewka", p, R));
    for (const of of o.oferty) this.dodaj(`l|${of.id}`, "list sponsora", of.list, R);
    for (const l of o.log) { const key = `g|${o.zid}|${l.d}|${l.tekst}`; if (/^(🇵🇱|📋|🚫|📸|⚠️|✂️)$/.test(l.ikona)) this.dodaj(key, `wiadomość ${l.ikona}`, l.tekst, R); else if (!this.widziane.has(key)) { this.widziane.add(key); sprawdz(`dziennik ${l.ikona}`, l.tekst, R); } }
  }
}
function finanse(s: StanGry, zid: string, o: OsobaR | undefined, et: string, R: Raport) {
  const p = s.kontrakty?.portfele?.[zid];
  if (p && (!Number.isFinite(p.saldo) || p.saldo < -0.5)) R.dodaj(`${et}: saldo portfela ${p.saldo}`);
  if (!o) return;
  if (!Number.isFinite(o.pop) || o.pop < 0 || o.pop > 100) R.dodaj(`${et}: popularność ${o.pop}`);
  if (!Number.isFinite(o.obs) || o.obs < 0) R.dodaj(`${et}: obserwujący ${o.obs}`);
  const u = o.sponsor;
  if (u) for (const [k, v] of Object.entries({ kwota: u.kwotaRok, premiaGol: u.premiaGol, premiaKadra: u.premiaKadra, kara: u.kara, wyplacono: u.wyplacono, premie: u.premie, kary: u.kary })) if (!Number.isFinite(v) || v < 0) R.dodaj(`${et}: umowa ${u.marka} — ${k} = ${v}`);
  for (const w of o.wycena) if (!Number.isFinite(w.zl) || w.zl < 0) R.dodaj(`${et}: wycena ${w.m} = ${w.zl}`);
}

// ——— B. realizm powołań i okna FIFA (cały świat, po sezonie) ———
interface StatPowolan { kand: number; pow: number; kw: [number, number][]; okna: number; poza: number; odmowy: number; odmowyZle: number; zgr: number }
function statPowolan(s: StanGry, rJ: number, R: Raport, et: string): StatPowolan {
  const st = stanReprezentacji(s);
  const okna = [...oknaSezonu(rJ)];
  const wOknie = (od: string, d: string) => okna.some((o) => od >= o.od && d <= o.do);
  const out: StatPowolan = { kand: 0, pow: 0, kw: [[0, 0], [0, 0], [0, 0], [0, 0]], okna: 0, poza: 0, odmowy: 0, odmowyZle: 0, zgr: 0 };
  const zSezonu = st.zgrupowania.filter((z) => z.od >= `${rJ}-07-01` && z.od < `${rJ + 1}-07-01`);
  const powolani = new Map<Kat, Set<string>>();
  for (const zg of zSezonu) {
    out.zgr++;
    // obowiązkowe = mecze w oknie FIFA (zbiórka może ruszyć kilka dni wcześniej) albo turniej finałowy; nieobowiązkowe — żaden mecz w oknie
    const meczeZg = (zg.mecze ?? []).map((id) => st.mecze[id]).filter(Boolean);
    const turniej = meczeZg.some((m) => st.rozgrywki[m.roz]?.typ === "turniej");
    const wOknieM = meczeZg.length > 0 && meczeZg.every((m) => wOknie(m.data, m.data));
    if (zg.obowiazkowe) { out.okna++; if (!wOknieM && !turniej) R.dodaj(`${et}: zgrupowanie obowiązkowe ${zg.id} — mecze poza oknem FIFA i to nie turniej`); }
    else { out.poza++; if (wOknieM) R.dodaj(`${et}: zgrupowanie ${zg.id} z meczami w oknie FIFA oznaczone jako nieobowiązkowe`); }
    for (const mid of zg.mecze ?? []) { const m = st.mecze[mid]; if (m && (m.data < zg.od || m.data > zg.do)) R.dodaj(`${et}: mecz ${m.data} poza terminem zgrupowania ${zg.id}`); }
    for (const p of zg.powolani ?? []) if (!p.rez) { const set = powolani.get(zg.kat) ?? new Set(); set.add(p.id); powolani.set(zg.kat, set); }
    for (const zw of zg.zwolnieni ?? []) if (zw.powod === POWOD_ODMOWY_KLUBU) { out.odmowy++; if (zg.obowiazkowe || zg.kat === "A") { out.odmowyZle++; R.dodaj(`${et}: klub nie zwolnił zawodnika na zgrupowanie w oknie FIFA (${zg.id})`); } }
  }
  for (const kat of ["U17", "U19", "U21", "A"] as Kat[]) {
    const set = powolani.get(kat); if (!set?.size) continue;
    const k = kandydaci(s, st, kat, rJ, `${rJ + 1}-03-01`).filter((x) => x.zrodlo === "liga" && x.klubId);
    if (k.length < 20) continue;
    const posort = [...k].sort((a, b) => a.umiej - b.umiej);
    posort.forEach((x, i) => { const q = Math.min(3, Math.floor((i / posort.length) * 4)); out.kw[q][0]++; if (set.has(x.id)) { out.kw[q][1]++; out.pow++; } out.kand++; });
  }
  return out;
}
function ocenPowolania(st: StatPowolan[], R: Raport, et: string) {
  const s = st.reduce((a, x) => ({ kand: a.kand + x.kand, pow: a.pow + x.pow, kw: a.kw.map((q, i) => [q[0] + x.kw[i][0], q[1] + x.kw[i][1]] as [number, number]), okna: a.okna + x.okna, poza: a.poza + x.poza, odmowy: a.odmowy + x.odmowy, odmowyZle: a.odmowyZle + x.odmowyZle, zgr: a.zgr + x.zgr }));
  const proc = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
  const kw = s.kw.map((q) => proc(q[1], q[0]));
  R.info.push(`powołania (${et}): ${s.pow}/${s.kand} kandydatów z lig (${proc(s.pow, s.kand)}%), kwartyle OVR od najsłabszych: ${kw.join("% · ")}%; zgrupowania ${s.zgr} (w oknach FIFA ${s.okna}, poza oknem ${s.poza}), odmowy klubów ${s.odmowy}`);
  if (!s.kand) { R.dodaj(`${et}: brak kandydatów z lig do oceny powołań`); return; }
  if (s.pow === 0) R.dodaj(`${et}: nikt z lig nie dostał powołania`);
  if (proc(s.pow, s.kand) > 50) R.dodaj(`${et}: powołania dla ${proc(s.pow, s.kand)}% kandydatów — za dużo`);
  if (!(kw[3] > kw[0])) R.dodaj(`${et}: najlepszy kwartyl (${kw[3]}%) nie jest powoływany częściej niż najsłabszy (${kw[0]}%)`);
  if (!s.okna) R.dodaj(`${et}: brak zgrupowań w oknach FIFA`);
}

// ——— A. kariera zawodnika ———
const TONY_WPISU: TonWpisu[] = ["podziekowanie", "praca", "zart", "rodzina", "marka"];
interface WynikKZ { hash: string; info: string }
function karieraZawodnika(nazwa: string, start: TypStartu, dataUr: string, opcje: { ziarno: number; sezony: number; wybor: (kl: ReturnType<typeof klubyStartowe>) => ReturnType<typeof klubyStartowe>[number]; cichy?: boolean }): WynikKZ {
  const R = nowyRaport(nazwa);
  ustawZiarno(opcje.ziarno);
  let s = swiatDlaKreatora(SCIEZKA);
  const kl = opcje.wybor(klubyStartowe(s, start));
  s = stworzKariereZawodnika(s, { imie: "Kamil", nazwisko: "Rozgłośny", dataUr, pozS: "NAP", noga: "prawa", wzrost: 182, start, klubId: kl.klubId, numer: 9 });
  const id = mojZawodnik(s).id;
  const Z = new Zbieracz();
  const L = { dni: 0, wywiady: 0, wpisy: 0, oferty: 0, podpisy: 0, odrzucone: 0, zerwania: 0, raty: 0, sezony: 0, powolania: 0, mecze: 0, raportow: 0, sygnowane: 0, butyMarki: 0, fanklub: "", maxPop: 0, minPop: 100 };
  const statP: StatPowolan[] = [];
  let saldoPrzed = 0; let tonW = 0, tonP = 0;
  const limit = 420 * (opcje.sezony + 1);
  while (L.dni < limit && L.sezony < opcje.sezony) {
    // decyzje gracza
    const w = widokMediow(s, id);
    if (w?.czeka && L.dni % 3 !== 2) { const b = odpowiedzNaWywiad(s, id, w.czeka.id, TONY_WYWIADU[tonW++ % TONY_WYWIADU.length]); if (b) R.dodaj(`wywiad: ${b}`); else L.wywiady++; }
    if (L.dni % 9 === 4) { const t = TONY_WPISU[tonP++ % TONY_WPISU.length]; const b = opublikujWpis(s, id, t); if (!b) L.wpisy++; else if (t !== "marka" && !/wpis już jest/.test(b)) R.dodaj(`wpis (${t}): ${b}`); }
    const sp = widokSponsora(s, id);
    for (const of of sp?.oferty ?? []) {
      L.oferty++;
      if (!sp!.umowa && L.podpisy < 2 && (L.oferty % 3 !== 2)) { const b = przyjmijOferteSponsora(s, id, of.id); if (b) R.dodaj(`podpis: ${b}`); else L.podpisy++; }
      else { const b = odrzucOferteSponsora(s, id, of.id); if (!b) L.odrzucone++; }
      break;
    }
    // drugi sezon: próba zerwania umowy (kara z portfela — nigdy na minus)
    if (L.sezony === 1 && L.dni % 200 === 150 && widokSponsora(s, id)?.umowa) { const b = zerwijUmoweSponsora(s, id); if (!b) L.zerwania++; }
    const o0 = stanRozglosu(s).osoby[id]; const wypl0 = o0?.sponsor?.wyplacono ?? 0;
    saldoPrzed = s.kontrakty?.portfele?.[id]?.saldo ?? 0;
    let r;
    try { r = dalejDzienZawodnika(s); } catch (e) { R.dodaj(`wyjątek dnia ${L.dni}: ${(e as Error).stack?.split("\n").slice(0, 4).join(" ← ")}`); break; }
    L.dni++;
    const o = stanRozglosu(s).osoby[id];
    for (const t of r.wpisy) sprawdz("raport dnia", t, R);
    L.raportow += r.wpisy.filter((t) => /^(🇵🇱|📋|🎤|✉️|✍️|📸|⚠️|🎶|🎉|💰|🗞|📱)/u.test(t)).length;
    if (o) {
      Z.osoba(o, R); finanse(s, id, o, `dzień ${L.dni}`, R);
      L.maxPop = Math.max(L.maxPop, o.pop); L.minPop = Math.min(L.minPop, o.pop);
      if (o.sponsor && o.sponsor.wyplacono > wypl0) { L.raty++; const d = (s.kontrakty?.portfele?.[id]?.saldo ?? 0) - saldoPrzed; if (d < 0 && !/zerw/.test(o.log[0]?.tekst ?? "")) R.dodaj(`dzień ${L.dni}: wypłata od sponsora, a saldo spadło (${d})`); }
      if (o.sponsor) {
        const z = mojZawodnik(s); const k = s.kluby[z.klubId ?? ""];
        const b = butyZawodnika({ id: z.id, dna: z.dna, wiek: z.wiek, imie: z.imie, nazwisko: z.nazwisko, numer: z.numer, umiej: z.umiej, kraj: z.kraj, poz: z.poz, poziom: k?.poziom ?? 9, klubId: z.klubId }, { sezon: s.sezon });
        if (o.sponsor.markaId && b.marka.id === o.sponsor.markaId) L.butyMarki++;
        if (o.sponsor.sygnowana) { if (b.kolorystyka.edycja === "sygnowana") L.sygnowane++; else R.dodaj(`dzień ${L.dni}: umowa z edycją sygnowaną, a buty w edycji ${b.kolorystyka.edycja}`); }
      }
      if (o.fanklub) L.fanklub = o.fanklub.nazwa;
      L.powolania = o.kadra.powolania; L.mecze = o.kadra.mecze.length;
    }
    if (s.koniecSezonu) { statP.push(statPowolan(s, s.sezon, R, `sezon ${s.sezon}`)); nowySezon(s); L.sezony++; }
  }
  // widoki dla ekranu (oba tryby) — bez wyjątków i pustych wstawek
  const wk = widokKadry(s, id, { ranking: true }); const wm = widokMediow(s, id); const ws = widokSponsora(s, id); const rk = rynkoskop(s, id);
  for (const t of [wk?.status.tekst ?? "", wk?.ranking?.opis ?? "", ...(wk?.terminy ?? []).map((t) => t.nazwa), wm?.opisPop ?? "", ...(rk?.rankingi ?? []).map((x) => x.nazwa)]) if (t) sprawdz("widok", t, R);
  if (!wk || !wm || !ws || !rk) R.dodaj("widok kadry / mediów / sponsora / Rynkoskopu pusty");
  if (rk && !(rk.zl > 0)) R.dodaj(`Rynkoskop: wycena ${rk.zl}`);
  const o = stanRozglosu(s).osoby[id];
  if (!o) R.dodaj("brak stanu rozgłosu zawodnika");
  if (Z.powtorki.length) R.dodaj(`powtórzone teksty (${Z.powtorki.length}): ${Z.powtorki.slice(0, 4).join(" | ")}`);
  if (L.wywiady < 5) R.dodaj(`za mało wywiadów (${L.wywiady}) w ${L.sezony} sez.`);
  if (L.wpisy < 10) R.dodaj(`za mało własnych wpisów (${L.wpisy})`);
  if (!Z.typy["wpis:kibic"]) R.dodaj("brak wpisów kibiców po meczach");
  if (L.podpisy && !L.raty) R.dodaj("umowa sponsorska bez żadnej raty");
  if (L.sezony < opcje.sezony) R.dodaj(`rozegrano ${L.sezony}/${opcje.sezony} sezonów w ${L.dni} dniach`);
  ocenPowolania(statP, R, nazwa.split(" — ")[0]);
  R.info.push(`${L.sezony} sez., ${L.dni} dni · ${s.kluby[s.mojKlub]?.nazwa} · OVR ${mojZawodnik(s).umiej.toFixed(1)} · popularność ${L.minPop.toFixed(0)}–${L.maxPop.toFixed(0)} · obserwujący ${o?.obs ?? 0}${L.fanklub ? ` · ${L.fanklub}` : ""}`);
  R.info.push(`kadra: powołania ${L.powolania}, mecze ${L.mecze}${o?.kadra.odmowy ? `, klub nie zwolnił ${o.kadra.odmowy}×` : ""} · wywiady ${L.wywiady}, własne wpisy ${L.wpisy}, wpisów w raportach dnia ${L.raportow}`);
  R.info.push(`sponsor: ofert ${L.oferty}, podpisane ${L.podpisy}, odrzucone ${L.odrzucone}, zerwane ${L.zerwania}, dni z wypłatą ${L.raty}, dni w butach marki ${L.butyMarki}, sygnowane ${L.sygnowane}; saldo ${Math.round(s.kontrakty?.portfele?.[id]?.saldo ?? 0)} zł`);
  R.info.push(`teksty: ${Z.n} (${Object.entries(Z.typy).map(([k, v]) => `${k} ${v}`).join(", ")}), powtórzeń ${Z.powtorki.length}`);
  if (!opcje.cichy) R.koniec(); else bledyRazem += 0;
  const hash = createHash("sha1").update(JSON.stringify(s.rozglos ?? {})).update(String(s.kontrakty?.portfele?.[id]?.saldo ?? 0)).digest("hex").slice(0, 12);
  return { hash, info: R.info.join(" ") };
}

// ——— C. kariera menedżera ———
function karieraMenedzera(poziom: number) {
  const R = nowyRaport(`kariera menedżera — ${SCIEZKA}, poziom ${poziom + 1} (1 sezon)`);
  ustawZiarno(ZIARNO + 11 + poziom);
  const s = nowaGra("Trener Rozgłosu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const kid = s.ligi[Math.min(poziom, s.ligi.length - 1)].kluby[0]; rozpocznijKariere(s, kid); s.taktyka.auto = true;
  const Z = new Zbieracz(); const sez0 = s.sezon; let dni = 0; let zatrzymane = 0, puszczone = 0, probaZatrz = 0;
  const statP: StatPowolan[] = [];
  while (s.sezon === sez0 && dni < 430) {
    if (s.koniecSezonu) { statP.push(statPowolan(s, s.sezon, R, `sezon ${s.sezon}`)); nowySezon(s); break; }
    // menedżer: zawodnika powołanego poza oknem FIFA zatrzymuje w klubie (raz puszcza z powrotem)
    if (dni % 3 === 0) for (const id of s.kluby[s.mojKlub].zawodnicy) {
      const zg = widokKadry(s, id)?.biezace; if (!zg?.mozeZatrzymac) continue;
      probaZatrz++; const b = zatrzymajNaMecze(s, zg.id, id); if (b) R.dodaj(`zatrzymanie: ${b}`); else { zatrzymane++; if (zatrzymane === 1) { const c = zwolnijNaKadre(s, zg.id, id); if (c) R.dodaj(`puszczenie: ${c}`); else puszczone++; } }
    }
    try { dalejDzien(s); } catch (e) { R.dodaj(`wyjątek dnia ${dni}: ${(e as Error).stack?.split("\n").slice(0, 4).join(" ← ")}`); break; }
    dni++;
    const st = stanRozglosu(s);
    const kadra = new Set([...s.kluby[s.mojKlub].zawodnicy, ...(s.kluby[s.mojKlub].juniorzy ?? [])]);
    for (const [zid, o] of Object.entries(st.osoby)) {
      if (!kadra.has(zid)) R.dodaj(`dzień ${dni}: rozgłos liczy zawodnika spoza klubu (${zid})`);
      Z.osoba(o, R); finanse(s, zid, o, `dzień ${dni}`, R);
      if (o.wywiady.some((w) => !w.wybor)) R.dodaj(`dzień ${dni}: wywiad bez odpowiedzi AI (${zid})`);
      if (decydujeGracz(s, zid)) R.dodaj(`dzień ${dni}: w karierze menedżera decyduje gracz (${zid})`);
    }
  }
  const st = stanRozglosu(s); const os = Object.values(st.osoby);
  const sp = os.filter((o) => o.sponsor).length, fk = os.filter((o) => o.fanklub).length, wy = os.reduce((a, o) => a + o.wywiady.length, 0), wp = os.reduce((a, o) => a + o.wpisy.length, 0);
  if (!os.length) R.dodaj("rozgłos nie liczy nikogo w klubie gracza");
  if (!wp) R.dodaj("brak wpisów w serwisie Kibicownik przez cały sezon");
  if (!wy) R.dodaj("brak wywiadów przez cały sezon");
  if (Z.powtorki.length) R.dodaj(`powtórzone teksty (${Z.powtorki.length}): ${Z.powtorki.slice(0, 4).join(" | ")}`);
  ocenPowolania(statP, R, `menedżer, poziom ${poziom + 1}`);
  R.info.push(`${dni} dni · ${s.kluby[s.mojKlub]?.nazwa}: osób ${os.length}, ze sponsorem ${sp}, fan-kluby ${fk}, wywiady ${wy}, wpisy ${wp}; zatrzymania w klubie ${zatrzymane}/${probaZatrz} (cofnięte ${puszczone})`);
  R.info.push(`teksty: ${Z.n} (${Object.entries(Z.typy).map(([k, v]) => `${k} ${v}`).join(", ")}), powtórzeń ${Z.powtorki.length}`);
  R.koniec();
}

// ——— D. parytet ———
function parytet() {
  const R = nowyRaport("parytet: ten sam świat w trybie zawodnika i menedżera → te same wyniki modułu engine/rozglos");
  ustawZiarno(ZIARNO + 31); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = stworzKariereZawodnika(zs, { imie: "Piotr", nazwisko: "Parytetowy", dataUr: "01.03.2006", pozS: "SP", noga: "lewa", wzrost: 180, start: "amator", klubId: kl.klubId });
  const ms = JSON.parse(JSON.stringify(zs)) as StanGry; delete (ms as { karieraZawodnika?: unknown }).karieraZawodnika;
  const id = mojZawodnik(zs).id;
  const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));
  const odc = (s: StanGry) => {
    const z = s.zawodnicy[id] as Zawodnik; const o = osobaR(s, z);
    return {
      pop: popBazowa(s, z), obs: obserwujacy(s, z, 40), oferta: { ...nowaOferta(s, z, o, "parytet"), id: "" },
      tony: TONY_WYWIADU.map((t) => skutekTonu(t, "P", 5.2)), kategorie: kategorieZawodnika(s, z), zgr: zgrupowaniaZawodnika(s, id).map((x) => [x.id, x.rola, x.od]),
      rynek: rynkoskop(s, id), kadra: widokKadry(s, id, { ranking: true })?.ranking ?? null,
      tekst: wpisKibica(s, { ...faktyOsoby(s, z), rywal: "Rywal", wynik: "1:1", rez: "R", nota: 6.4, gole: 0, ziarno: "parytet" }),
    };
  };
  const a = odc(zs), b = odc(ms);
  for (const k of Object.keys(a) as (keyof typeof a)[]) if (r6(a[k]) !== r6(b[k])) R.dodaj(`różnica „${k}”: ${r6(a[k]).slice(0, 100)} ≠ ${r6(b[k]).slice(0, 100)}`);
  if (!decydujeGracz(zs, id) || decydujeGracz(ms, id)) R.dodaj("decyzje: w karierze zawodnika gracz, u menedżera AI — niezgodne");
  // ten sam dzień w obu trybach: zawodnik w klubie gracza menedżera → ten sam stan kadry, popularności i wyceny
  ms.mojKlub = zs.mojKlub;
  // Świat dnia i wyniki meczów każdy tryb rozgrywa własną drogą (mecz na boisku z decyzjami gracza / symulacja), więc gole w dwóch osobno
  // granych światach mogą się różnić (tak samo w 2.1.27: ziarno 2026 gole, 7006 wycena). Parytet modułu sprawdzamy ostrzej: codziennie ten
  // SAM dzień, ten SAM mecz i te same gole dostaje moduł w obu trybach — kadra, wycena, klub i liczniki muszą być identyczne.
  const pola = (o: { kadra: unknown; wycena: unknown; klub: unknown; mk: number; gk: number; jm: number; jg: number }): [string, unknown][] => [["kadra", o.kadra], ["wycena", o.wycena], ["klub", o.klub], ["migawki", [o.mk, o.gk, o.jm, o.jg]]];
  let meczow = 0, goli = 0, dni = 0;
  for (let i = 0; i < 30; i++) {
    const rozPrzed = JSON.stringify(stanRozglosu(zs)); const mk0 = stanRozglosu(zs).osoby[id]?.mk ?? 0, gk0 = stanRozglosu(zs).osoby[id]?.gk ?? 0;
    dalejDzien(zs); dalejDzien(ms);
    const wspolny = JSON.stringify(zs), A = JSON.parse(wspolny) as StanGry, B = JSON.parse(wspolny) as StanGry; delete (B as { karieraZawodnika?: unknown }).karieraZawodnika;
    const meczDzis = (stanRozglosu(zs).osoby[id]?.mk ?? 0) > mk0; // w dniu meczu dopisany gol — ścieżka gola (cieszynka, premia, kibice) też w obu trybach
    for (const s of [A, B]) { (s as unknown as { rozglos: unknown }).rozglos = JSON.parse(rozPrzed); if (meczDzis) (s.zawodnicy[id] as Zawodnik).goleKariera = ((s.zawodnicy[id] as Zawodnik).goleKariera ?? 0) + 1; ustawZiarno(ZIARNO + 700 + i); rozglosDnia(s); }
    const oA = stanRozglosu(A).osoby[id], oB = stanRozglosu(B).osoby[id];
    if (!oA || !oB) { R.dodaj(`dzień ${i + 1}: brak stanu rozgłosu w jednym z trybów`); break; }
    dni++; if (oA.mk > mk0 && mk0 >= 0) meczow += oA.mk - mk0; if (oA.gk > gk0) goli += oA.gk - gk0;
    const pb = pola(oB as never); pola(oA as never).forEach(([k, x], n) => { if (r6(x) !== r6(pb[n][1])) R.dodaj(`dzień ${i + 1}: różnica „${k}” (${r6(x).slice(0, 80)} ≠ ${r6(pb[n][1]).slice(0, 80)})`); });
  }
  if (dni === 30 && (!meczow || !goli)) R.dodaj(`30 dni: meczów ${meczow}, goli ${goli} — parytet liczników niesprawdzony`);
  const oa = stanRozglosu(zs).osoby[id], ob = stanRozglosu(ms).osoby[id];
  if (!oa || !ob) R.dodaj("po 30 dniach brak stanu rozgłosu w jednym z trybów");
  else for (const [k, x, y] of [["kadra", oa.kadra, ob.kadra], ["klub", oa.klub, ob.klub], ["mecze", [oa.mk, oa.jm], [ob.mk, ob.jm]]] as [string, unknown, unknown][]) if (r6(x) !== r6(y)) R.dodaj(`30 dni: różnica „${k}” (${r6(x).slice(0, 80)} ≠ ${r6(y).slice(0, 80)})`);
  R.info.push(`ten sam dzień w obu trybach: ${dni} dni, meczów ${meczow}, goli ${goli}`);
  R.info.push(`porównano: popularność bazowa, obserwujący, oferta sponsora, skutki tonów, kategorie i zgrupowania, Rynkoskop, ranking kadry, tekst kibica; 30 dni świata w obu trybach`);
  R.koniec();
}

// ——— start ———
const akademia = (kl: ReturnType<typeof klubyStartowe>) => kl[0];
if (argv.includes("--odcisk")) { // proces potomny testu determinizmu: 1 sezon i odcisk stanu rozgłosu
  console.log(`ODCISK:${karieraZawodnika("det", "akademiaU17", "14.04.2010", { ziarno: ZIARNO + 5, sezony: 1, wybor: akademia, cichy: true }).hash}`);
  process.exit(0);
}
console.log(`Tester łatki 2.0.4 — ścieżka ${SCIEZKA}, ziarno ${ZIARNO}, sezony ${SEZONY}`);
const klasaA = (kl: ReturnType<typeof klubyStartowe>) => kl.find((k) => /klasa a/i.test(k.liga)) ?? kl[kl.length - 1];
// Licznik systemów rozmów zeruje się przy każdej nowej grze (łatka 1.19, pkt 21: bez pamięci poprzedniej gry) — sumujemy go
// przed każdą kolejną grą, inaczej kontrola „systemy w użyciu” widziała tylko ostatni przebieg (30 dni parytetu).
const SUMA_SYSTEMOW: Record<string, number> = {};
const zbierzSystemy = () => { for (const [k, v] of Object.entries(licznikSystemow() as Record<string, number>)) SUMA_SYSTEMOW[k] = (SUMA_SYSTEMOW[k] ?? 0) + v; };
const a1 = karieraZawodnika(`kariera zawodnika — akademia U-17 (najlepsza akademia), ${SEZONY} sez.`, "akademiaU17", "14.04.2010", { ziarno: ZIARNO, sezony: SEZONY, wybor: akademia });
zbierzSystemy(); karieraZawodnika(`kariera zawodnika — amator z klasy A, ${SEZONY} sez.`, "amator", "20.09.2005", { ziarno: ZIARNO + 1, sezony: SEZONY, wybor: klasaA });
zbierzSystemy(); karieraMenedzera(0);
zbierzSystemy(); karieraMenedzera(6);
zbierzSystemy(); parytet();
zbierzSystemy();
{
  const R = nowyRaport("determinizm: dwa osobne procesy kariery zawodnika (1 sezon, to samo ziarno) → ten sam stan rozgłosu i portfela");
  const odcisk = () => /ODCISK:(\w+)/.exec(execFileSync(process.execPath, [...process.execArgv, __filename, "--odcisk", "--ziarno", String(ZIARNO), "--sciezka", SCIEZKA], { encoding: "utf8", maxBuffer: 64 << 20 }))?.[1] ?? "brak";
  const x = odcisk(), y = odcisk();
  if (x !== y || x === "brak") R.dodaj(`różne odciski: ${x} ≠ ${y}`);
  R.info.push(`odcisk ${x} (przebieg główny akademii: ${a1.hash})`);
  R.koniec();
}
{
  const R = nowyRaport("rejestr rozmów: systemy 2.0.4 w użyciu");
  const l = SUMA_SYSTEMOW;
  for (const k of ["kibice", "media", "kadra", "sponsor"]) if (!(l[k] > 0)) R.dodaj(`system „${k}” bez ani jednego tekstu`);
  R.info.push(Object.entries(l).filter(([k]) => ["kibice", "media", "kadra", "sponsor"].includes(k)).map(([k, v]) => `${k} ${v}`).join(", "));
  R.koniec();
}
console.log(bledyRazem ? `\nBŁĘDY: ${bledyRazem}` : "\nOK — łatka 2.0.4: kadra, media i sponsorzy");
process.exit(bledyRazem ? 1 : 0);
