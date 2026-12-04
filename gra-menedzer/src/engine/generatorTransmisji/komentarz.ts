// Komentarz na żywo: czyta przyrost zdarzeń meczu (gole, kartki, urazy, zmiany, statystyki, wpisy silnika)
// i składa wypowiedzi dwóch głosów w stylu medium. Nie zmienia przebiegu meczu — tylko go opowiada.
import { haszDna } from "../dna";
import { czytajKod } from "../generatorAkcji/tla";
import { przerwa, tekstMinuty, type Komentarz, type MeczLive } from "../meczNaZywo";
import type { StanGry, Zawodnik } from "../types";
import * as F from "./frazy";
import { druzyna, fakty, golePilkarzaWMeczu, krotka, liczbaPl, nazwisko, wynik, wynikPelny, zawodnikZTekstu, type Formy } from "./kontekst";
import { ileGoli, Losownik } from "./los";
import { ekipaMeczu } from "./media";
import { studioPo, studioPrzed } from "./studio";
import { statystykiTV } from "./statystyki";
import type { CharakterE, CharakterS, KontekstMeczu, LiniaTransmisji, PamiecTransmisji, StanTransmisji, TypLinii } from "./typy";
import { wMiejscowosci } from "../audyt2026/miejsce";

const MAX_LINII = 160;

/** Pamięć fraz między meczami (w stanie gry; stare zapisy — tworzona leniwie). */
export function pamiecTransmisji(s: StanGry): PamiecTransmisji {
  const p = (s.transmisja ??= { ostatnie: [], mecze: 0 });
  if (!Array.isArray(p.ostatnie)) p.ostatnie = [];
  return p;
}

const podpisLinii = (l: { tekst: string }) => l.tekst;
const sig = (k: Komentarz | undefined) => (k ? `${k.min}|${k.tekst}` : "");

/** Rozpoczyna transmisję (idempotentnie — przy wznowieniu zapisanego meczu zostawia istniejącą). */
export function startTransmisji(s: StanGry, m: MeczLive, kontekst: KontekstMeczu = {}): StanTransmisji {
  if (m.transmisja?.wersja === 1) return m.transmisja;
  const ziarno = haszDna(`tr:${s.sezon}:${s.kolejka}:${m.dom.klubId}:${m.gosc.klubId}:${pamiecTransmisji(s).mecze}`);
  const t: StanTransmisji = {
    wersja: 1, ziarno, licznik: 0, ekipa: ekipaMeczu(s, m.dom.klubId, m.gosc.klubId, ziarno, kontekst.stacja), linie: [],
    wid: { gole: m.gole.length, kartki: m.kartki.length, urazy: m.urazy.length, zmiany: m.zmianyLog.length, celne: [...m.staty.celne] as [number, number], strz: [...m.staty.strz] as [number, number], slupki: [...m.staty.slupki] as [number, number] },
    ostKom: sig(m.komentarz[0]), ostMin: m.min, ostPolowa: m.polowa, ostWyp: m.min, uzyte: [], hasze: [], fakty: [], kontekst,
  };
  m.transmisja = t;
  t.przed = studioPrzed(s, m, t);
  powitanie(s, m, t);
  return t;
}

// ——— pomocnicze ———
class Pisarz {
  out: LiniaTransmisji[] = [];
  constructor(public s: StanGry, public m: MeczLive, public t: StanTransmisji, public L: Losownik) {}
  /** Dodaje linię — z ochroną przed powtórzeniem całego zdania w meczu. */
  dodaj(kto: "s" | "e", tekst: string, typ: TypLinii, min?: string) {
    tekst = tekst.replace(/\s+/g, " ").replace(/\s([!?.,])/g, "$1").trim();
    if (!tekst) return;
    tekst = tekst[0].toUpperCase() + tekst.slice(1);
    const h = haszDna(tekst);
    if (this.t.hasze.includes(h)) return;
    this.t.hasze.push(h); if (this.t.hasze.length > 400) this.t.hasze.shift();
    this.out.push({ min: min ?? tekstMinuty(this.m), kto, tekst, typ });
  }
  get med() { return this.t.ekipa.medium; }
  get mowa() { return this.med === "tv" || this.med === "region" || this.med === "stream" || this.med === "radio"; }
  dr(klubId: string): Formy { return druzyna(this.s, this.m, this.t.ekipa, klubId, () => this.L.los()); }
  rywalId(klubId: string) { return klubId === this.m.dom.klubId ? this.m.gosc.klubId : this.m.dom.klubId; }
  bramkarz(klubId: string): Zawodnik | undefined { const z = klubId === this.m.dom.klubId ? this.m.dom : this.m.gosc; return z.naBoisku.map((id) => this.s.zawodnicy[id]).find((p) => p?.poz === "BR"); }
  nasz(klubId: string) { return this.t.ekipa.nasz === klubId; }
  /** Ustala sloty zdania i filtr: szablony z {xD}/{xN} tylko wtedy, gdy nazwisko faktycznie się odmienia. */
  slo<T extends Record<string, string | number | undefined>>(sl: T): T {
    this.L.filtr = (tpl) => {
      for (const [, x] of tpl.matchAll(/\{(\w+)\}/g)) if (sl[x] == null && !["jak", "n", "gole", "wiek"].includes(x)) return false;
      for (const [, b, p] of tpl.matchAll(/\{(\w+?)(D|N)\}/g)) {
        if (b === "dr" || b === "rw" || b === "wynik") continue;
        if (sl[b] != null && sl[b + p] === sl[b]) return false;
      }
      return true;
    };
    return sl;
  }
}

function wstaw(tpl: string, sl: Record<string, string | number | undefined>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (sl[k] != null ? String(sl[k]) : ""));
}

function slotyZaw(prefix: string, z: Zawodnik | undefined): Record<string, string> {
  if (!z) return {};
  const f = nazwisko(z);
  return { [prefix]: f.M, [`${prefix}D`]: f.D, [`${prefix}N`]: f.N };
}
function slotyDr(P: Pisarz, klubId: string): Record<string, string> {
  const d = P.dr(klubId), r = P.dr(P.rywalId(klubId));
  // nie mów „nasi … nasi” ani „goście … goście” w jednym zdaniu
  if (d.M === r.M) { const k = krotka(P.s, P.m, P.rywalId(klubId)); Object.assign(r, { M: k, D: k, N: k }); }
  return { dr: d.M, drD: d.D, drN: d.N, rw: r.M, rwD: r.D, rwN: r.N, wynik: wynik(P.m), wynikP: wynikPelny(P.s, P.m) };
}

function powitanie(s: StanGry, m: MeczLive, t: StanTransmisji) {
  const P = new Pisarz(s, m, t, new Losownik(t, pamiecTransmisji(s)));
  const ek = t.ekipa, kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const pora = t.kontekst.noc ? "Dobry wieczór" : "Dzień dobry";
  const stadion = kd.stadion ?? `stadion ${wMiejscowosci(kd.miasto)}`;
  const para = `${kd.nazwa} – ${kg.nazwa}`;
  const tpl: Record<string, string[]> = {
    tv: [`${pora} Państwu! ${ek.stacja}, ${stadion}, a przed nami ${para}. Przy mikrofonie ${ek.s.imie} ${ek.s.nazwisko}, obok mnie ${ek.e.imie} ${ek.e.nazwisko}.`,
      `${pora}! Witamy na antenie ${ek.stacja}. ${para} — ${stadion}. Komentują ${ek.s.imie} ${ek.s.nazwisko} i ${ek.e.imie} ${ek.e.nazwisko}.`],
    region: [`${pora}, tu ${ek.stacja}. Transmitujemy mecz ${para} z obiektu: ${stadion}. Komentuje ${ek.s.imie} ${ek.s.nazwisko}, a ekspertem jest ${ek.e.imie} ${ek.e.nazwisko}.`],
    stream: [`Cześć wszystkim, witamy na naszym streamie! ${para}, ${stadion}. Z wami ${ek.s.imie} ${ek.s.nazwisko}, a obok ${ek.e.imie} ${ek.e.nazwisko}. Zostawcie lajka!`,
      `Hej, hej! Kamery włączone, jesteśmy na żywo: ${para}. Komentujemy we dwóch — ${ek.s.imie} i ${ek.e.imie}.`],
    radio: [`${pora} Państwu, ${ek.stacja}, relacja ze stadionu: ${stadion}. ${para}. Przy mikrofonie ${ek.s.imie} ${ek.s.nazwisko}, w studiu meczowym ${ek.e.imie} ${ek.e.nazwisko}.`,
      `Witamy słuchaczy! ${ek.stacja}, transmisja ze stadionu: ${stadion} — ${para}. Mówi ${ek.s.imie} ${ek.s.nazwisko}.`],
    tekst: [`⚽ Zaczynamy relację! ${para}. Odświeżajcie stronę, będziemy na bieżąco!`, `📢 Relacja na żywo: ${para}. Wszystko tutaj, minuta po minucie!`],
    kibic: [`Siema! Nagrywam spod barierki, ${para}. Szwagier ${ek.e.imie} obok, zaczynamy!`, `Elo, jestem na meczu, ${para}. Bateria jest, kiełbasa jest — lecimy!`],
  };
  P.dodaj("s", P.L.wez(`pow.${ek.medium}`, tpl[ek.medium]), "studio", "0'");
  const k = t.kontekst;
  if (k.derby && P.mowa) P.dodaj("e", P.L.wez("derby", F.DERBY), "studio", "0'");
  else if (k.puchar && P.mowa) P.dodaj("e", `${k.puchar} — tu nie ma jutra, trzeba wygrać dziś.`, "studio", "0'");
  if (t.przed?.typ && P.mowa) P.dodaj("e", t.przed.typ, "studio", "0'");
  zapiszLinie(t, P.out);
}

function zapiszLinie(t: StanTransmisji, l: LiniaTransmisji[]) {
  for (const x of l) t.linie.unshift(x);
  if (t.linie.length > MAX_LINII) t.linie.length = MAX_LINII;
}

/** Rodzaj gola z tekstu silnika. */
function rodzajGola(tekst: string | undefined, typ: string, akcja?: string): string {
  if (typ === "karny") return "karny";
  if (typ === "samoboj") return "samoboj";
  if (akcja) { // kod akcji z silnika (generatorAkcji/tla.ts) — pewniejszy niż tekst
    const k = czytajKod(akcja);
    if (k.rodzaj === "karny" || k.rodzaj === "wolny" || k.rodzaj === "rozny") return k.rodzaj;
    return k.finisz === "dalekie" ? "dystans" : k.finisz === "glowka" ? "glowka" : k.finisz === "samnasam" ? "samnasam" : "pole";
  }
  const t = tekst ?? "";
  if (/rzutu wolnego/.test(t)) return "wolny";
  if (/rożnym/.test(t)) return "rozny";
  if (/dystansu/.test(t)) return "dystans";
  if (/sam na sam/.test(t)) return "samnasam";
  if (/główka|głową/.test(t)) return "glowka";
  return "pole";
}

function okrzyk(P: Pisarz, klubId: string): string {
  const ch = P.t.ekipa.s.charakter as CharakterS;
  if (P.med === "stream") return P.nasz(klubId) ? P.L.wez("okr.sn", F.OKRZYK_STREAM_NASI) : P.L.wez("okr.so", F.OKRZYK_STREAM_ONI);
  if (P.med === "radio" && P.L.szansa(0.45)) return P.L.wez("okr.radio", F.OKRZYK_RADIO);
  if (ch === "emocjonalny" && P.L.szansa(0.3)) return `GO${"O".repeat(P.L.int(2, 9))}L!`;
  return P.L.wez(`okr.${ch}`, F.OKRZYK[ch]);
}

function kontekstWyniku(P: Pisarz, klubId: string, minuta: number): string {
  const m = P.m, dom = klubId === m.dom.klubId;
  const my = dom ? m.gd : m.gg, oni = dom ? m.gg : m.gd, roz = my - oni;
  let k: string;
  if (my + oni === 1) k = "otwarcie";
  else if (roz === 0) k = "wyrownanie";
  else if (roz > 0) k = roz >= 4 ? "pogrom" : roz === 1 && minuta >= 80 ? "zwyciezki" : roz === 1 ? "ponownie" : "podwyzszenie";
  else k = roz === -1 ? "kontakt" : "odrabianie";
  return P.L.wez(`kw.${k}`, F.KONTEKST_WYNIKU[k]);
}

function kontekstZawodnika(P: Pisarz, z: Zawodnik, klubId: string, minuta: number, typ: string): { tekst: string; sl: Record<string, string | number> } | null {
  if (typ === "samoboj") return null;
  const wMeczu = golePilkarzaWMeczu(P.m, z.id);
  const sezon = (z.gole ?? 0) + wMeczu;
  const kar = (z.goleKariera ?? 0) + wMeczu;
  const k = P.s.kluby[klubId];
  const zm = P.m.zmianyLog.find((x) => x.wchodzi === z.id);
  const opcje: [string, number, Record<string, string | number>][] = [];
  if (wMeczu >= 4) opcje.push(["wiecej", 10, { n: wMeczu }]);
  else if (wMeczu === 3) opcje.push(["hattrick", 10, {}]);
  else if (wMeczu === 2) opcje.push(["dublet", 8, {}]);
  if (sezon === 1) opcje.push((z.mecze ?? 0) >= 4 ? ["pierwszy", 5, {}] : ["premiera", 1, {}]); // „wreszcie” tylko po kilku meczach bez gola
  if (kar >= 50 && kar % 50 === 0) opcje.push(["jubileusz", 7, { n: kar }]);
  if (zm) opcje.push(["zmiennik", 5, { n: zm.min }]);
  if (z.wiek <= 19) opcje.push(["mlody", 4, { wiek: z.wiek }]);
  if (z.wychowanek && (z.wychowanek === k.nazwa || z.wychowanek === k.id)) opcje.push(["wychowanek", 3, {}]);
  if (P.s.kluby[klubId] && klubId === P.s.mojKlub && P.s.kapitan === z.id) opcje.push(["kapitan", 3, {}]);
  if (z.poz === "OBR") opcje.push(["obronca", 3, {}]);
  if (sezon >= 3 && wMeczu === 1) opcje.push(["sezon", 2, { n: sezon, gole: ileGoli(sezon) }]);
  if (!opcje.length) return null;
  opcje.sort((a, b) => b[1] - a[1] + (P.L.los() - 0.5) * 2);
  const [key, , sl] = opcje[0];
  void minuta;
  return { tekst: P.L.wez(`kz.${key}`, F.KONTEKST_ZAWODNIKA[key]), sl };
}

function kontekstMinuty(P: Pisarz, minuta: number): string | null {
  const m = P.m;
  const k = minuta <= 3 ? "start" : m.polowa === 1 && minuta >= 43 ? "doPrzerwy" : minuta >= 46 && minuta <= 48 && m.polowa === 2 ? "poPrzerwie" : minuta > 90 && m.polowa === 2 ? "doliczony" : minuta >= 85 && m.polowa === 2 ? "koncowka" : null;
  return k ? P.L.wez(`km.${k}`, F.KONTEKST_MINUTY[k]) : null;
}

function komentujGol(P: Pisarz, idx: number, tekstSilnika: string | undefined, minTxt: string) {
  const g = P.m.gole[idx]; const z = P.s.zawodnicy[g.strzelec];
  const rodz = rodzajGola(tekstSilnika, g.typ, g.akcja);
  const kod = g.akcja ? czytajKod(g.akcja) : null;
  const budowa = kod && F.BUDOWA_GOLA[kod.rodzaj] ? kod.rodzaj : null; // jak powstała akcja (kontra, skrzydło, pressing…)
  const strzKlub = g.typ === "samoboj" ? P.rywalId(g.klubId) : g.klubId;
  const sl: Record<string, string | number | undefined> = P.slo({
    ...slotyDr(P, g.klubId), ...slotyZaw("zaw", z), ...slotyZaw("asy", g.asysta ? P.s.zawodnicy[g.asysta] : undefined),
    ...slotyZaw("br", P.bramkarz(P.rywalId(g.klubId))),
  });
  void strzKlub;
  const minuta = g.min;
  const nasi = P.nasz(g.klubId);
  if (P.mowa) {
    let l1 = `${okrzyk(P, g.klubId)} ${P.L.wez(`og.${rodz}`, F.OPIS_GOLA[rodz])}`;
    if (g.asysta && rodz !== "karny" && P.L.szansa(0.7)) l1 += ` ${P.L.wez("asysta", F.ASYSTA)}`;
    P.dodaj("s", wstaw(l1, sl), "gol", minTxt);
    if (budowa && P.L.szansa(0.8)) P.dodaj(P.L.szansa(0.4) ? "e" : "s", wstaw(P.L.wez(`bg.${budowa}`, F.BUDOWA_GOLA[budowa]), sl), "gol", minTxt);
    if (kod?.blad && P.L.szansa(0.75)) P.dodaj("e", wstaw(P.L.wez("bg.blad", F.BLAD_BRAMKARZA_GOL), sl), "gol", minTxt);
    const cz: string[] = [kontekstWyniku(P, g.klubId, minuta)];
    const km = kontekstMinuty(P, minuta); if (km && P.L.szansa(0.7)) cz.push(km);
    const kz = z ? kontekstZawodnika(P, z, g.klubId, minuta, g.typ) : null;
    if (kz) { cz.push(kz.tekst); Object.assign(sl, kz.sl); }
    if (P.med === "stream") cz.push(P.L.wez(nasi ? "st.ng" : "st.og", nasi ? F.STREAM_NASI_GOL : F.STREAM_ONI_GOL));
    P.dodaj("s", wstaw(cz.join(" "), sl), "gol", minTxt);
    if (P.L.szansa(0.85)) {
      const ch = P.t.ekipa.e.charakter as CharakterE;
      const pula = g.typ === "karny" ? F.EKSPERT_KARNY_GOL : g.typ === "samoboj" ? F.EKSPERT_SAMOBOJ : F.EKSPERT_GOL[ch];
      // zgodność z kodem akcji: „pressing się opłacił” tylko po odbiorze pressingiem, nie po rzucie wolnym itd.
      const zgodne = kod ? pula.filter((l) => F.EKSPERT_BUDOWA.every(([re, b]) => !re.test(l) || b.includes(kod.rodzaj))) : pula;
      let e = P.L.wez(`eg.${g.typ === "gol" ? ch : g.typ}`, zgodne.length ? zgodne : pula);
      if (!P.L.uzyty("powiedzonko:e") && P.L.szansa(0.2)) { P.L.zapamietaj("powiedzonko:e"); e = `${P.t.ekipa.e.powiedzonko} ${e}`; }
      P.dodaj("e", wstaw(e, sl), "gol", minTxt);
    }
    if (P.t.ekipa.s.charakter !== "rzeczowy" && !P.L.uzyty("powiedzonko:s") && P.L.szansa(0.18)) { P.L.zapamietaj("powiedzonko:s"); P.dodaj("s", P.t.ekipa.s.powiedzonko, "gol", minTxt); }
    return;
  }
  const jak = P.L.wez(`jak.${rodz}`, F.JAK_GOL[rodz]) + (budowa && rodz !== "karny" && rodz !== "wolny" && rodz !== "rozny" && P.L.szansa(0.6) ? ` (${F.JAK_BUDOWA[budowa]})` : "");
  if (P.med === "tekst") {
    let l = P.L.wez(nasi ? "tg.n" : "tg.o", nasi ? F.TEKST_GOL_NASI : F.TEKST_GOL_ONI);
    const kz = z && nasi ? kontekstZawodnika(P, z, g.klubId, minuta, g.typ) : null;
    if (kz) { l += ` ${kz.tekst}`; Object.assign(sl, kz.sl); }
    P.dodaj("s", wstaw(l, { ...sl, jak }), "gol", minTxt);
    if (P.L.szansa(0.75)) P.dodaj("e", wstaw(P.L.wez(nasi ? "kg.n" : "kg.o", nasi ? F.KOMENTARZE_GOL_NASI : F.KOMENTARZE_GOL_ONI), sl), "gol", minTxt);
    return;
  }
  P.dodaj("s", wstaw(P.L.wez(nasi ? "kib.n" : "kib.o", nasi ? F.KIBIC_GOL_NASI : F.KIBIC_GOL_ONI), sl), "gol", minTxt);
  if (P.L.szansa(0.6)) P.dodaj("e", wstaw(P.L.wez(nasi ? "sz.n" : "sz.o", nasi ? F.SZWAGIER_GOL_NASI : F.SZWAGIER_GOL_ONI), sl), "gol", minTxt);
}

function komentujKartke(P: Pisarz, idx: number) {
  const k = P.m.kartki[idx]; const z = P.s.zawodnicy[k.id];
  const sl = P.slo({ ...slotyDr(P, k.klubId), ...slotyZaw("zaw", z), powod: F.powodKartki(k.opis) });
  const min = `${k.min}'`;
  const druga = k.typ === "czerwona" && k.opis === "druga żółta";
  if (P.med === "kibic") {
    P.dodaj("s", wstaw(k.typ === "zolta" ? P.L.wez("kib.zolta", F.KIBIC_ZOLTA) : P.L.wez("kib.czerw", F.KIBIC_CZERWONA), sl), "kartka", min);
    return;
  }
  if (P.med === "tekst") {
    P.dodaj("s", wstaw(k.typ === "zolta" ? P.L.wez("tx.zolta", ["🟨 {zaw} z żółtą kartką.", "🟨 Kartka dla {zawD} ({powod}).", "🟨 Żółta: {zaw}."]) : P.L.wez("tx.czerw", ["🟥 Czerwona kartka: {zaw}!", "🟥 {zaw} wyrzucony z boiska!", "🟥 Gramy w dziesiątkę… {zaw} z czerwoną."]), sl), "kartka", min);
    return;
  }
  const pula = k.typ === "zolta" ? F.ZOLTA : druga ? F.DRUGA_ZOLTA : F.CZERWONA;
  P.dodaj("s", wstaw(P.L.wez(`k.${k.typ}${druga ? "2" : ""}`, pula), sl), "kartka", min);
  if (P.L.szansa(k.typ === "zolta" ? 0.35 : 0.85)) P.dodaj("e", P.L.wez(`ek.${k.typ}`, k.typ === "zolta" ? F.EKSPERT_ZOLTA : F.EKSPERT_CZERWONA), "kartka", min);
}

function komentujUraz(P: Pisarz, idx: number) {
  const u = P.m.urazy[idx]; const z = P.s.zawodnicy[u.id];
  const sl = P.slo({ ...slotyDr(P, u.klubId), ...slotyZaw("zaw", z) });
  const min = `${u.min}'`;
  if (P.med === "tekst") { P.dodaj("s", wstaw(P.L.wez("tx.uraz", ["🚑 {zaw} z urazem, wbiega masażysta.", "🚑 Kłopoty {zawD}, gra przerwana.", "🤕 {zaw} kontuzjowany, oby nic poważnego."]), sl), "uraz", min); return; }
  if (P.med === "kibic") { P.dodaj("s", wstaw(P.L.wez("kib.uraz", ["{zaw} leży, wbiega pan Staszek z apteczką.", "Ojej, {zaw} się zwija, chyba coś z nogą.", "Ktoś leci z wodą, {zaw} leży."]), sl), "uraz", min); return; }
  P.dodaj("s", wstaw(P.L.wez("uraz", F.URAZ), sl), "uraz", min);
  if (P.L.szansa(0.5)) P.dodaj("e", P.L.wez("e.uraz", F.EKSPERT_URAZ), "uraz", min);
}

function komentujZmiane(P: Pisarz, idx: number) {
  const zm = P.m.zmianyLog[idx]; const we = P.s.zawodnicy[zm.wchodzi], sch = P.s.zawodnicy[zm.schodzi];
  const sl = P.slo({ ...slotyDr(P, zm.klubId), ...slotyZaw("we", we), ...slotyZaw("sch", sch) });
  const min = `${zm.min}'`;
  if (P.med === "tekst") { P.dodaj("s", wstaw(P.L.wez("tx.zm", ["🔄 Zmiana: {we} za {schD}.", "🔄 Na boisku {we}, schodzi {sch}.", "🔄 {sch} ⬇️ {we} ⬆️"]), sl), "zmiana", min); return; }
  if (P.med === "kibic") { if (P.L.szansa(0.5)) P.dodaj("s", wstaw(P.L.wez("kib.zm", F.KIBIC_ZMIANA), sl), "zmiana", min); return; }
  P.dodaj("s", wstaw(P.L.wez("zm", F.ZMIANA), sl), "zmiana", min);
  if (P.L.szansa(0.35)) { const k = zm.powod === "kontuzja" ? "uraz" : we?.poz ?? "POM"; P.dodaj("e", P.L.wez(`e.zm.${k}`, F.EKSPERT_ZMIANA[k] ?? F.EKSPERT_ZMIANA.POM), "zmiana", min); }
}

/** Zdarzenia z wpisów silnika, których nie ma w tablicach (karne, VAR, słupki, obrony). */
function komentujWpis(P: Pisarz, c: Komentarz) {
  const z = zawodnikZTekstu(P.s, P.m, c.tekst);
  const strona = c.strona ? (c.strona === "dom" ? P.m.dom.klubId : P.m.gosc.klubId) : z?.klubId ?? P.m.dom.klubId;
  const sl: Record<string, string> = P.slo({ ...slotyDr(P, strona), ...slotyZaw("zaw", z), ...slotyZaw("br", P.bramkarz(P.rywalId(strona))) });
  if (c.min.startsWith("K")) { // seria rzutów karnych
    const gol = c.tekst.startsWith("✅");
    P.dodaj("s", wstaw(gol ? P.L.wez("sk.gol", ["{zaw} — trafia!", "{zaw} pewnie, gol.", "{zaw} nie zadrżał — siatka!", "Gol! {zaw} wykorzystuje swoją szansę.", "{zaw} — w róg, bramkarz bez szans."]) : P.L.wez("sk.pud", ["{zaw} — nie trafia!", "Pudło {zawD}!", "{zaw} — obronione!", "Ojej, {zaw} zawodzi!", "{zaw} — i tu jest dramat!"]), sl), "karny", c.min);
    return;
  }
  if (c.typ === "karny" && c.tekst.startsWith("❗")) {
    const zaw = P.L.wez(`karny.${P.mowa ? "m" : P.med}`, P.mowa ? F.KARNY_PODYKTOWANY : P.med === "tekst" ? F.TEKST_KARNY : F.KIBIC_KARNY);
    P.dodaj("s", wstaw(zaw, sl), "karny", c.min);
    if (P.mowa && P.L.szansa(0.7)) P.dodaj("e", P.L.wez("e.karny", F.EKSPERT_KARNY), "karny", c.min);
    return;
  }
  if (c.typ === "karny" && c.tekst.startsWith("🧤")) { const br = P.bramkarz(P.rywalId(strona)); Object.assign(sl, slotyZaw("br", br)); P.dodaj("s", wstaw(P.L.wez("k.obr", F.KARNY_OBRONIONY), sl), "karny", c.min); return; }
  if (c.typ === "karny" && c.tekst.startsWith("😱")) { P.dodaj("s", wstaw(P.L.wez("k.pud", F.KARNY_PUDLO), sl), "karny", c.min); return; }
  if (c.typ === "var" && /ANULOWANY|nieuznany/.test(c.tekst)) {
    P.dodaj("s", P.L.wez(P.m.var ? "nu.var" : "nu", P.m.var ? F.NIEUZNANY_VAR : F.NIEUZNANY), "var", c.min);
    return;
  }
  if (c.tekst.includes("SŁUPEK") && P.mowa) { P.dodaj("s", wstaw(P.L.wez("slupek", F.SLUPEK), sl), "akcja", c.min); return; }
  // budowanie akcji (linia „🔁” silnika z kodem budowy) — gdy akcja nie skończyła się golem (gol ma własny opis budowy)
  if (c.tekst.startsWith("🔁") && c.akcja && P.mowa && !P.m.komentarz.some((k) => k.typ === "gol" && k.min === c.min) && P.L.szansa(0.35)) {
    const pula = F.BUDOWA_AKCJI[c.akcja]; if (pula) P.dodaj("s", wstaw(P.L.wez(`ba.${c.akcja}`, pula), sl), "akcja", c.min);
  }
}

function wypelniacz(P: Pisarz) {
  const m = P.m, t = P.t, k = t.kontekst;
  const atak = m.momentum > 0.6 ? m.dom.klubId : m.momentum < -0.6 ? m.gosc.klubId : m.pilka.strona === "dom" ? m.dom.klubId : m.gosc.klubId;
  const sl: Record<string, string | number> = P.slo({ ...slotyDr(P, atak) });
  if (P.med === "tekst") {
    if (P.L.szansa(0.6)) P.dodaj("s", wstaw(`${P.L.wez("tx.wyp", F.TEKST_WYP_A)}${P.L.szansa(0.5) ? " " + P.L.wez("tx.wyp2", F.TEKST_WYP2) : ""}`, sl), "info");
    else P.dodaj("e", P.L.wez("tx.kom", F.KOMENTARZE_A), "info");
    return;
  }
  if (P.med === "kibic") {
    if (P.L.szansa(0.6)) P.dodaj("s", wstaw(`${P.L.wez("kib.wyp", F.KIBIC_WYP_A)}${P.L.szansa(0.4) ? " " + P.L.wez("kib.wyp2", F.KIBIC_WYP2) : ""}`, sl), "info");
    else P.dodaj("e", P.L.wez("sz.wyp", F.SZWAGIER_A), "info");
    return;
  }
  // mowa: wybór tematu z wagami — gra, presja, pogoda, frekwencja, derby, statystyki, ciekawostka, ekspert
  const tematy: [string, number][] = [["gra", 4], ["ekspert", 3], ["ciekawostka", 2.5], ["staty", m.min >= 15 ? 2 : 0]];
  if (Math.abs(m.momentum) > 0.6) tematy.push(["presja", 3]);
  if (k.pogoda && F.POGODA[k.pogoda] && P.L.swieze(`pog.${k.pogoda}`, F.POGODA[k.pogoda]) && !P.L.uzyty(`pogm:${Math.floor(m.min / 25)}`)) tematy.push(["pogoda", 1.2]);
  if (k.widzowie != null && !P.L.uzyty("frek:1")) tematy.push(["frek", 2]);
  if (k.derby && P.L.swieze("derby", F.DERBY)) tematy.push(["derby", 1]);
  const suma = tematy.reduce((a, [, w]) => a + w, 0); let r = P.L.los() * suma; let temat = "gra";
  for (const [n, w] of tematy) { r -= w; if (r <= 0) { temat = n; break; } }
  switch (temat) {
    case "presja": P.dodaj("s", wstaw(P.L.wez("presja", F.PRESJA), sl), "akcja"); break;
    case "pogoda": P.L.zapamietaj(`pogm:${Math.floor(m.min / 25)}`); P.dodaj("s", P.L.wez(`pog.${k.pogoda}`, F.POGODA[k.pogoda!]), "info"); break;
    case "derby": P.dodaj("e", P.L.wez("derby", F.DERBY), "info"); break;
    case "frek": {
      P.L.zapamietaj("frek:1");
      const kd = P.s.kluby[m.dom.klubId]; const w = k.widzowie ?? 0; const proc = kd.pojemnosc ? Math.round((w / kd.pojemnosc) * 100) : 0;
      const kl = w === 0 ? null : m.poziom >= 7 ? "wies" : proc >= 95 ? "komplet" : proc < 25 ? "malo" : "duzo";
      if (kl) { const sf = P.slo({ widzowie: liczbaPl(w), proc }); P.dodaj("s", wstaw(P.L.wez(`frek.${kl}`, F.FREKWENCJA[kl]), sf), "info"); }
      else P.dodaj("s", "Mecz przy pustych trybunach — słychać każde słowo z ławki.", "info");
      break;
    }
    case "staty": { const st = statystykiTV(P.s, m, t.ekipa.medium, P.L); if (st) P.dodaj("s", st, "staty"); break; }
    case "ciekawostka": {
      const f = fakty(P.s, m).filter((x) => !t.fakty.includes(x.id) && !t.fakty.includes(x.id.split(":")[0]));
      if (f.length) { f.sort((a, b) => b.waga - a.waga + (P.L.los() - 0.5) * 3); t.fakty.push(f[0].id, f[0].id.split(":")[0]); P.dodaj(P.L.szansa(0.5) ? "s" : "e", f[0].tekst, "ciekawostka"); }
      else P.dodaj("s", wstaw(P.L.wez("gra", F.GRA), sl), "akcja");
      break;
    }
    case "ekspert": { const ch = t.ekipa.e.charakter; P.dodaj("e", wstaw(P.L.wez(`ew.${ch}`, F.EKSPERT_WYP[ch]), sl), "info"); break; }
    default: P.dodaj("s", wstaw(`${P.L.wez("gra", F.GRA)} ${P.L.szansa(0.35) ? P.L.wez("gra2", F.GRA2) : ""}`, sl), "akcja");
  }
}

function podsumowaniePolowy(P: Pisarz, koniec: boolean) {
  const etyk = koniec ? "FT" : "45'";
  const m = P.m; const st = m.staty;
  const pos = st.posN ? Math.round((st.posD / st.posN) * 100) : 50;
  const lepszy = st.strz[0] + st.celne[0] * 2 > st.strz[1] + st.celne[1] * 2 + 3 ? m.dom.klubId : st.strz[1] + st.celne[1] * 2 > st.strz[0] + st.celne[0] * 2 + 3 ? m.gosc.klubId : null;
  const sl = P.slo(lepszy ? slotyDr(P, lepszy) : slotyDr(P, m.dom.klubId));
  const lepszyGole = lepszy ? (lepszy === m.dom.klubId ? m.gd - m.gg : m.gg - m.gd) : 0;
  let pula: string[];
  if (!lepszy) pula = koniec ? ["Wyrównany mecz, wynik oddaje przebieg gry.", "Żadna z drużyn nie zdominowała rywala. Sprawiedliwie.", "Mecz walki — trudno komuś odmówić zaangażowania."] : ["Wyrównana połowa, mało klarownych sytuacji.", "Szachy w środku pola — nikt nie chciał zaryzykować.", "Obie drużyny jeszcze się badają."];
  else if (lepszyGole > 0) pula = koniec ? ["Zasłużone zwycięstwo {drD} — więcej sytuacji, więcej strzałów.", "{dr} — lepsza drużyna i to widać w wyniku.", "Wygrała drużyna, która bardziej chciała. Brawa dla {drD}."] : ["Pierwsza połowa pod dyktando {drD}.", "Przewaga {drD} i to widać na tablicy wyników.", "{dr} — pełna kontrola nad spotkaniem."];
  else pula = koniec ? ["Przewaga {drD} w statystykach, ale wynik mówi co innego. Piłka bywa okrutna.", "Statystyki po stronie {drD}, punkty — nie. Skuteczność decyduje.", "{dr} — więcej z gry, mniej z wyniku. Tak bywa."] : ["{dr} — więcej strzałów, ale wynik mówi co innego.", "Optycznie przewaga {drD}, tylko bramek brak.", "Brakuje skuteczności — przewaga {drD} nie przekłada się na gole."];
  P.dodaj("e", wstaw(P.L.wez(koniec ? "pod.k" : "pod.p", pula), sl), "studio", etyk);
  if (P.mowa) P.dodaj("s", `Posiadanie ${pos}% – ${100 - pos}%, strzały ${st.strz[0]}–${st.strz[1]} (celne ${st.celne[0]}–${st.celne[1]}).`, "staty", etyk);
}

/**
 * Krok transmisji — wołać po każdym krokMinuty (albo po dograniu meczu). Zwraca nowe linie (już dopisane do m.transmisja.linie).
 * Przy dograniu wielu minut naraz komentuje tylko najważniejsze zdarzenia.
 */
export function krokTransmisji(s: StanGry, m: MeczLive): LiniaTransmisji[] {
  const t = m.transmisja; if (!t) return [];
  const P = new Pisarz(s, m, t, new Losownik(t, pamiecTransmisji(s)));
  const hurt = m.min - t.ostMin > 4;
  // nowe wpisy silnika (najnowsze na początku tablicy)
  const nowe: Komentarz[] = [];
  for (const c of m.komentarz) { if (sig(c) === t.ostKom || nowe.length > 40) break; nowe.push(c); }
  nowe.reverse();
  t.ostKom = sig(m.komentarz[0]);
  const wpisyGoli = nowe.filter((c) => c.typ === "gol");
  // podyktowany karny poprzedza gola z karnego
  if (!hurt) for (const c of nowe) if (c.typ === "karny" && c.tekst.startsWith("❗")) komentujWpis(P, c);
  // zdarzenia w kolejności: gole, kartki, urazy, zmiany (każde ze swoją minutą)
  for (let i = t.wid.gole, j = wpisyGoli.length - (m.gole.length - t.wid.gole); i < m.gole.length; i++, j++) komentujGol(P, i, wpisyGoli[j]?.tekst, wpisyGoli[j]?.min ?? `${m.gole[i].min}'`);
  for (let i = t.wid.kartki; i < m.kartki.length; i++) if (!hurt || m.kartki[i].typ === "czerwona") komentujKartke(P, i);
  for (let i = t.wid.urazy; i < m.urazy.length; i++) if (!hurt) komentujUraz(P, i);
  for (let i = t.wid.zmiany; i < m.zmianyLog.length; i++) if (!hurt) komentujZmiane(P, i);
  if (!hurt) for (const c of nowe) if (!(c.typ === "karny" && c.tekst.startsWith("❗"))) komentujWpis(P, c);
  else for (const c of nowe) if (c.min.startsWith("K")) komentujWpis(P, c);
  // obrony i pudła ze statystyk
  if (!hurt) for (const i of [0, 1] as const) {
    const celne = m.staty.celne[i] - t.wid.celne[i], strz = m.staty.strz[i] - t.wid.strz[i], slup = m.staty.slupki[i] - t.wid.slupki[i];
    const goleTeraz = m.gole.slice(t.wid.gole).filter((g) => g.klubId === (i ? m.gosc : m.dom).klubId).length;
    const klub = (i ? m.gosc : m.dom).klubId;
    const strzelecWpis = nowe.map((c) => zawodnikZTekstu(s, m, c.tekst)).find((z) => z && z.klubId === klub);
    const sl = P.slo({ ...slotyDr(P, klub), ...slotyZaw("zaw", strzelecWpis), ...slotyZaw("br", P.bramkarz(P.rywalId(klub))) });
    if (celne - goleTeraz > 0 && P.L.szansa(P.mowa ? 0.75 : 0.3)) {
      if (P.mowa) {
        P.dodaj("s", wstaw(strzelecWpis && P.L.szansa(0.5) ? P.L.wez("obr.s", F.OBRONA_STRZELEC) : P.L.wez("obr", F.OBRONA), sl), "akcja");
        if (P.L.szansa(0.3)) P.dodaj("e", P.L.wez("e.obr", F.EKSPERT_OBRONA), "akcja");
      } else if (P.med === "tekst") P.dodaj("s", wstaw(P.L.wez("tx.obr", F.TEKST_OBRONA), sl), "akcja");
      else P.dodaj("s", wstaw(P.L.wez("kib.obr", F.KIBIC_OBRONA), sl), "akcja");
    } else if (strz - celne - slup > 0 && P.L.szansa(P.mowa ? 0.22 : 0.1)) {
      P.dodaj("s", wstaw(`${P.L.wez("pudlo", F.PUDLO_A)} ${P.L.wez("pudlo2", F.PUDLO_B)}`, sl), "akcja");
    }
  }
  t.wid = { gole: m.gole.length, kartki: m.kartki.length, urazy: m.urazy.length, zmiany: m.zmianyLog.length, celne: [...m.staty.celne] as [number, number], strz: [...m.staty.strz] as [number, number], slupki: [...m.staty.slupki] as [number, number] };
  // przerwa / druga połowa / koniec
  if (przerwa(m) && !P.L.uzyty("ev:przerwa")) {
    P.L.zapamietaj("ev:przerwa");
    const sl = P.slo(slotyDr(P, m.dom.klubId));
    P.dodaj("s", wstaw(P.L.wez(`przerwa.${P.med}`, P.med === "tekst" ? F.TEKST_PRZERWA : P.med === "kibic" ? F.KIBIC_PRZERWA : F.PRZERWA), sl), "info", "45'");
    podsumowaniePolowy(P, false);
  } else if (m.polowa === 2 && m.min > 45 && !P.L.uzyty("ev:druga") && !m.koniec) {
    P.L.zapamietaj("ev:druga");
    P.dodaj("s", P.L.wez(`druga.${P.med}`, P.med === "tekst" ? F.TEKST_DRUGA : P.med === "kibic" ? F.KIBIC_DRUGA : F.DRUGA_POLOWA), "info", "46'");
  }
  if (m.koniec && !t.zakonczona) {
    t.zakonczona = true;
    const sl = P.slo(slotyDr(P, m.dom.klubId));
    P.dodaj("s", wstaw(P.L.wez(`koniec.${P.med}`, P.med === "tekst" ? F.TEKST_KONIEC : P.med === "kibic" ? F.KIBIC_KONIEC : F.KONIEC), sl), "info", "FT");
    podsumowaniePolowy(P, true);
    t.po = studioPo(s, m, t, P.L);
    const p = pamiecTransmisji(s); p.mecze++;
  }
  // wypełniacz, gdy nic się nie działo
  const odstep = { tv: 3, region: 3, stream: 4, radio: 3, tekst: 7, kibic: 6 }[t.ekipa.medium];
  if (!hurt && !P.out.length && !m.koniec && !przerwa(m) && m.min - t.ostWyp >= odstep && P.L.szansa(0.7)) { wypelniacz(P); t.ostWyp = m.min; }
  if (P.out.length) t.ostWyp = Math.max(t.ostWyp, m.min - 1);
  t.ostMin = m.min; t.ostPolowa = m.polowa;
  zapiszLinie(t, P.out);
  void podpisLinii;
  return P.out;
}
