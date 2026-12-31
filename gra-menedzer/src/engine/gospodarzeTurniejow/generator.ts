// Generator gospodarzy: prawdziwi tam, gdzie znani; dla pozostałych edycji — wybór według zasad federacji, deterministycznie
// z ziarna kariery. Wynik zależy tylko od (ziarno, klucz, rok, wcześniejsze decyzje, dane statyczne) — nie od chwili zapytania,
// więc silnik może zapytać przed ogłoszeniem, a gracz i tak dostanie tę samą decyzję w dniu ogłoszenia.
// Zasady: rotacja konfederacji (MŚ: bez konfederacji dwóch poprzednich edycji; MŚ kobiet i igrzyska — bez poprzedniej),
// zakaz powtórzenia kraju z ostatnich edycji, wymogi infrastruktury (liczba i pojemność stadionów z danych gry), wspólne
// kandydatury sąsiadów, historia (kto organizował niedawno / nigdy), duże federacje z obiektami, czasem niespodzianka.
// Szczegóły federacji: Copa América — kolejka rotacji CONMEBOL; Puchar Azji — naprzemiennie Zachód/Wschód AFC; Złoty
// Puchar — zawsze z USA; Klubowe MŚ — preferowany gospodarz najbliższych MŚ (tradycja Pucharu Konfederacji); finały LM/LE/LK
// w różnych krajach w jednym roku.
import { KRAJE_SWIATA, PO_KODZIE, nazwaKraju, type Konf } from "../generatorSwiataReprezentacji/kraje";
import { rng, type Rng } from "../generatorWydarzen/los";
import { STADIONY_KRAJU } from "./dane/stadiony";
import { AFC_WSCHOD, BEZ_GOSPODARZA, BEZ_WSPOLNEJ, REGIONY, STADIONY_MALE } from "./dane/regiony";
import { HISTORIA, ST_STULECIE, ZNANI } from "./dane/znani";
import { CYKL, type DefCyklu } from "./turnieje";
import type { AutoAwans, Decyzja, KluczT, Stadion } from "./typy";

/** Stadiony kraju (dane Wikidanych + małe obiekty Oceanii/Karaibów), malejąco wg pojemności. */
export function stadionyKraju(kod: string): Stadion[] {
  const a: Stadion[] = (STADIONY_KRAJU[kod] ?? []).map(([n, m, p]) => [n, m, p, kod]), b: Stadion[] = (STADIONY_MALE[kod] ?? []).map(([n, m, p]) => [n, m, p, kod]);
  const widz = new Set<string>(); const out: Stadion[] = [];
  for (const s of [...a, ...b].sort((x, y) => y[2] - x[2])) { const k = s[0].toLowerCase(); if (!widz.has(k)) { widz.add(k); out.push(s); } }
  return out;
}
const ile = (st: Stadion[], min: number) => st.filter((s) => s[2] >= min).length;

/** Lista krajów po polsku: „Hiszpania, Portugalia i Maroko”. */
export function listaKrajow(kraje: string[]): string {
  const n = kraje.map(nazwaKraju);
  return n.length <= 1 ? n[0] ?? "" : `${n.slice(0, -1).join(", ")} i ${n[n.length - 1]}`;
}

/** Data decyzji (RRRR-MM-DD) z danych o różnej dokładności. */
export const dataPelna = (d: string) => (d.length === 4 ? `${d}-06-30` : d.length === 7 ? `${d}-15` : d);

type Pamiec = Record<string, Decyzja>;
interface Ctx { ziarno: string; pam: Pamiec }

/** Gospodarze wcześniejszych edycji (od najnowszej), z danych, historii albo wcześniejszych decyzji gry. */
function poprzednie(c: Ctx, def: DefCyklu, rok: number, n: number): { rok: number; kraje: string[]; glowne?: string[] }[] {
  const out: { rok: number; kraje: string[]; glowne?: string[] }[] = [];
  for (let r = rok - 1; r >= rok - 60 && out.length < n; r--) {
    const h = HISTORIA[def.k]?.find(([x]) => x === r);
    if (h) { out.push({ rok: r, kraje: h[1] }); continue; }
    if (!def.rok(r)) continue;
    const d = decyzja(c, def.k, r);
    if (d && d.kraje.length) out.push({ rok: r, kraje: [...d.kraje, ...(d.otw ?? [])], glowne: d.kraje });
  }
  return out;
}
/** Ile razy kraj gościł turniej (historia + gra) i kiedy ostatnio. */
function dorobek(c: Ctx, def: DefCyklu, rok: number, kod: string): { razy: number; ost: number } {
  let razy = 0, ost = 0;
  for (const p of poprzednie(c, def, rok, 30)) if (p.kraje.includes(kod)) { razy++; ost = Math.max(ost, p.rok); }
  return { razy, ost };
}

interface Oferta { kraje: string[]; st: Stadion[]; ocena: number; budowa?: boolean }

/** Główna funkcja: decyzja dla edycji (albo null — brak edycji w tym roku). */
export function decyzja(c: Ctx, k: KluczT, rok: number): Decyzja | null {
  const def = CYKL[k]; if (!def || !def.rok(rok)) return null;
  const klucz = `${k}|${rok}`;
  if (c.pam[klucz]) return c.pam[klucz];
  const z = ZNANI[k]?.[rok];
  let d: Decyzja | null = null;
  if (z && z.kraje.length) {
    d = { k, rok, kraje: z.kraje, data: dataPelna(z.decyzja), real: 1, miasto: z.miasto, st: z.stadiony ?? zestawStadionow(def, z.kraje, rng(`st|${c.ziarno}|${klucz}`)), auto: z.auto ?? autoDla(def, z.kraje), otw: z.otwarcie, uw: z.uwaga };
  } else if (def.blok && rok > def.od && (rok - def.od) % def.blok !== 0) {
    const b = decyzja(c, k, def.od + Math.floor((rok - def.od) / def.blok) * def.blok);
    if (b) d = { ...b, rok, uw: `Kolejna edycja w bloku ${b.rok}–${b.rok + def.blok - 1}.` };
  } else if (rok < def.od && !z) {
    return null; // przed okresem generowania i bez danych — edycja poza grą
  } else {
    // wcześniejsze edycje po kolei od najstarszej brakującej (wybór zależy od poprzednich gospodarzy): bez zagnieżdżania wywołań rok po
    // roku, które dla odległych lat przepełniało stos — kariera nie ma granicy lat. Wynik ten sam, bo każda decyzja ma własny los.
    let p = rok - 1; while (p >= def.od && !c.pam[`${k}|${p}`]) p--;
    for (let r = Math.max(p + 1, def.od); r < rok; r++) if (def.rok(r)) decyzja(c, k, r);
    d = generuj(c, def, rok, z?.kandydaci, z ? dataPelna(z.decyzja) : undefined);
  }
  if (d) c.pam[klucz] = d;
  return d;
}

function autoDla(def: DefCyklu, kraje: string[]): AutoAwans {
  if (def.auto !== "wszyscy") return def.auto;
  return def.k === "euro" && kraje.length > 2 ? "max2" : "wszyscy";
}

/** Stadiony turnieju: łącznie co najmniej `n` (najwięksi gospodarze pierwsi), każdy współgospodarz ma swoje mecze. */
export function zestawStadionow(def: DefCyklu, kraje: string[], r: Rng): Stadion[] {
  if (def.jeden) { const st = kraje.flatMap(stadionyKraju).filter((s) => s[2] >= def.min); return st.length ? [r.wybierz(st.slice(0, 4))] : kraje.flatMap(stadionyKraju).slice(0, 1); }
  const cel = Math.max(def.n, def.grupy ? 1 : Math.min(def.n + 2, def.n * 1.25));
  const listy = kraje.map((k) => stadionyKraju(k).filter((s) => s[2] >= def.min * 0.8));
  const out: Stadion[] = [];
  const naKraj = Math.max(1, Math.floor(cel / kraje.length * 0.6));
  listy.forEach((l) => out.push(...l.slice(0, naKraj)));
  const reszta = listy.flatMap((l) => l.slice(naKraj)).sort((a, b) => b[2] - a[2]);
  for (const s of reszta) { if (out.length >= cel) break; out.push(s); }
  if (!out.length) out.push(...kraje.flatMap(stadionyKraju).slice(0, Math.max(1, def.n)));
  return out.sort((a, b) => b[2] - a[2]).slice(0, Math.ceil(cel));
}

/** Kraje, które mogą kandydować (konfederacje, bez zakazów). */
function pula(def: DefCyklu, konfy: Konf[]): string[] {
  return KRAJE_SWIATA.filter((k) => konfy.includes(k.konf) && (!def.tylko || def.tylko.includes(k.kod)) && !k.zawieszony && !BEZ_GOSPODARZA.has(k.kod)).map((k) => k.kod);
}

/** Wynik oferty: obiekty, wielkość federacji, historia, zasady szczególne federacji, los (niespodzianka). */
function ocena(c: Ctx, def: DefCyklu, rok: number, kraje: string[], st: Stadion[], r: Rng, kontekst: { ostZachod?: boolean; kolejka?: string[]; msNast?: string[] }): number {
  const top = st.slice(0, Math.max(1, def.n)).reduce((s, x) => s + x[2], 0) / Math.max(1, def.n);
  let o = Math.log(Math.max(1000, top) / Math.max(1000, def.min)) * 1.2;
  const sila = kraje.reduce((s, k) => s + (PO_KODZIE[k]?.pkt0 ?? 1000), 0) / kraje.length;
  o += def.wagaDuzych * (sila - 1400) / 220;
  for (const k of kraje) {
    const d = dorobek(c, def, rok, k);
    if (d.razy === 0) o += def.wagaDuzych > 0.5 ? 0.45 : 0.35; // „pierwszy raz” — argument kandydatury
    else o -= 0.35 * d.razy + (d.ost && rok - d.ost < 20 ? 0.6 : 0);
  }
  if (kraje.length > 1) o += Math.log(def.wspolna / (1 - def.wspolna + 1e-6) + 1e-6) * 0.35 - 0.1 * (kraje.length - 2);
  if (def.k === "copa" && kontekst.kolejka) { const i = kontekst.kolejka.findIndex((x) => kraje.includes(x)); if (i >= 0) o += Math.max(0, 2.4 - 0.6 * i); }
  if (def.k === "pa" && kontekst.ostZachod != null) { const wsch = kraje.some((x) => AFC_WSCHOD.has(x)); if (wsch === kontekst.ostZachod) o += 1.8; else o -= 1.2; }
  if (def.k === "kms" && kontekst.msNast?.some((x) => kraje.includes(x))) o += 1.6;
  if (def.k === "gc" && !kraje.includes("USA")) o -= 99;
  // niespodzianka: los Gumbela (temperatura 0,55) — faworyt wygrywa zwykle, nie zawsze
  o += -Math.log(-Math.log(Math.max(1e-9, r.f()))) * 0.55;
  return o;
}

function generuj(c: Ctx, def: DefCyklu, rok: number, kandydaci?: string[][], dataZ?: string): Decyzja {
  const r = rng(`gospodarz|${c.ziarno}|${def.k}|${rok}`);
  const data = dataZ ?? `${rok - def.decyzja[0]}-${def.decyzja[1]}`;
  const wszystkieKonf: Konf[] = ["UEFA", "CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"];
  let konfy = def.konf ?? wszystkieKonf;
  const prev = poprzednie(c, def, rok, Math.max(def.bezPowt, def.rotKonf ?? 0, 4));
  const zakazKraj = new Set(prev.slice(0, def.bezPowt).flatMap((p) => p.kraje));
  let rotWyl: Konf[] = [];
  if (def.rotKonf) { rotWyl = [...new Set(prev.slice(0, def.rotKonf).flatMap((p) => p.kraje.map((k) => PO_KODZIE[k]?.konf).filter(Boolean) as Konf[]))]; }
  // Wyjątek od rotacji (decyzja gracza 9.12, MŚ 2038): gdy żadna konfederacja uprawniona nie ma kandydatury z obiektami, FIFA
  // najpierw dopuszcza konfederację wykluczoną „najsłabiej” — taką, która w oknie rotacji miała tylko mecze otwarcia (CONMEBOL
  // w 2030) — potem konfederacje gospodarzy najdawniejszej edycji okna, na końcu najnowszej; dopiero gdy i to nie daje oferty,
  // turniej wraca do niedawnego gospodarza. Kolejne progi są kumulatywne: [konfederacje dopuszczone, uzasadnienie].
  const progiRot: [Konf[], string][] = [];
  if (def.rotKonf && rotWyl.length) {
    const okno = prev.slice(0, def.rotKonf);
    const konfKraju = (k: string) => PO_KODZIE[k]?.konf as Konf | undefined;
    const glowneK = new Set(okno.flatMap((p) => (p.glowne ?? p.kraje).map(konfKraju).filter(Boolean) as Konf[]));
    const dop: Konf[] = [];
    const tylkoOtw = rotWyl.filter((x) => !glowneK.has(x));
    if (tylkoOtw.length) { dop.push(...tylkoOtw); progiRot.push([[...dop], `wyjątek dla ${tylkoOtw.join(" i ")}, ${tylkoOtw.length > 1 ? "które" : "która"} w ${okno.find((p) => p.kraje.some((k) => tylkoOtw.includes(konfKraju(k)!)))?.rok ?? "poprzedniej edycji"} ${tylkoOtw.length > 1 ? "miały" : "miała"} tylko mecze otwarcia`]); }
    for (const p of [...okno].reverse()) {
      const nowe = [...new Set((p.glowne ?? p.kraje).map(konfKraju).filter((x): x is Konf => !!x && !dop.includes(x)))];
      if (!nowe.length) continue;
      dop.push(...nowe); progiRot.push([[...dop], `wyjątek dla ${nowe.join(" i ")} — ${nowe.length > 1 ? "gospodarzy" : "gospodarza"} z ${p.rok}, najdawniej w oknie rotacji`]);
    }
  }
  // kontekst federacji
  const kont: { ostZachod?: boolean; kolejka?: string[]; msNast?: string[] } = {};
  if (def.k === "pa" && prev[0]) kont.ostZachod = !prev[0].kraje.some((x) => AFC_WSCHOD.has(x));
  if (def.k === "copa") { const kol = ["ECU", "PAR", "PER", "URU", "VEN", "BOL", "ARG", "COL", "CHI", "BRA"]; const ost = new Set(prev.slice(0, 9).flatMap((p) => p.kraje)); kont.kolejka = [...kol.filter((x) => !ost.has(x)), ...kol.filter((x) => ost.has(x))]; }
  if (def.k === "kms") { for (let m = rok; m <= rok + 4; m++) { const d = CYKL.ms.rok(m) ? decyzja(c, "ms", m) : null; if (d) { kont.msNast = d.kraje; break; } } }
  // finały UEFA w jednym roku — różne kraje
  const wykluczRok: string[] = [];
  if (def.k === "fle") wykluczRok.push(...(decyzja(c, "flm", rok)?.kraje ?? []));
  if (def.k === "flk") wykluczRok.push(...(decyzja(c, "flm", rok)?.kraje ?? []), ...(decyzja(c, "fle", rok)?.kraje ?? []));

  const oferty: Oferta[] = [];
  const sprawdz = (kraje: string[], budowa = false): Stadion[] | null => {
    const st = kraje.flatMap(stadionyKraju).sort((a, b) => b[2] - a[2]);
    const dosc = ile(st, def.min) >= def.n && (st[0]?.[2] ?? 0) >= def.duzy;
    if (dosc) return st;
    // duże federacje mogą obiecać nowe obiekty (np. Arabia Saudyjska 2034): brakuje najwyżej 35% stadionów, a jest finałowy
    if (budowa && !def.jeden && ile(st, def.min) >= Math.ceil(def.n * 0.65) && (st[0]?.[2] ?? 0) >= def.duzy * 0.85) return st;
    return null;
  };
  const zbuduj = (proba: number, zwol: Konf[] = []) => {
    oferty.length = 0;
    // łagodzenie: 1 — budowa stadionów, 3 — wyjątek od rotacji (progi `zwol`, przed powrotem gospodarza), 2 — powrót niedawnego
    // gospodarza (rotacja ścisła), 4 — wszystkie konfederacje
    const powrot = proba === 2 || proba >= 4;
    const konfOk = konfy.filter((x) => proba >= 4 || zwol.includes(x) || !rotWyl.includes(x));
    const kraje = pula(def, konfOk).filter((x) => (powrot || !zakazKraj.has(x)) && !wykluczRok.includes(x));
    if (kandydaci?.length && proba === 0) {
      for (const kk of kandydaci) { const st = sprawdz(kk, true) ?? kk.flatMap(stadionyKraju); oferty.push({ kraje: kk, st, ocena: ocena(c, def, rok, kk, st, r, kont) + (sprawdz(kk) ? 0.8 : -0.8) }); }
      return;
    }
    if (def.grupy) return;
    if (def.jeden) {
      for (const kod of kraje) for (const s of stadionyKraju(kod).filter((x) => x[2] >= def.min && x[1]).slice(0, 3)) { // finał: obiekt w znanym mieście
        if (!powrot && prev.slice(0, def.bezPowt).some((p) => p.kraje.includes(kod))) continue;
        oferty.push({ kraje: [kod], st: [s], ocena: ocena(c, def, rok, [kod], [s], r, kont) });
      }
      return;
    }
    for (const kod of kraje) { const st = sprawdz([kod], proba >= 1); if (st) oferty.push({ kraje: [kod], st, ocena: ocena(c, def, rok, [kod], st, r, kont) }); }
    if (def.maxGosp > 1) for (const reg of REGIONY) {
      const czl = reg.filter((x) => kraje.includes(x)).sort((a, b) => (stadionyKraju(b)[0]?.[2] ?? 0) - (stadionyKraju(a)[0]?.[2] ?? 0));
      for (let i = 0; i < czl.length; i++) for (let j = i + 1; j < czl.length; j++) {
        const zest = [czl[i], czl[j]];
        const dod = czl.filter((x) => !zest.includes(x));
        for (let n = 0; n <= Math.min(def.maxGosp - 2, dod.length); n++) {
          const kk = [...zest, ...dod.slice(0, n)];
          if (oferty.some((o) => o.kraje.length === kk.length && o.kraje.every((x) => kk.includes(x)))) continue;
          if (BEZ_WSPOLNEJ.some(([a, b]) => kk.includes(a) && kk.includes(b))) continue;
          const st = sprawdz(kk, proba >= 1);
          // wspólna oferta ma sens, gdy każdy wnosi obiekty
          if (st && kk.every((x) => ile(stadionyKraju(x), def.min * 0.8) >= 1)) oferty.push({ kraje: kk, st, ocena: ocena(c, def, rok, kk, st, r, kont) });
        }
      }
    }
  };
  if (def.grupy) {
    // gospodarze grup turnieju w kilku krajach (eliminacje CONCACAF U-17): kraje z obiektem, bez powtórki z ubiegłego roku
    const kraje = pula(def, konfy).filter((x) => stadionyKraju(x).length);
    const ost = new Set(prev[0]?.kraje ?? []);
    const wyb: string[] = []; const kand = r.tasuj(kraje);
    while (wyb.length < def.grupy && kand.length) {
      const x = r.wazone(kand, (k) => (ost.has(k) ? 0.25 : 1) * (1 + Math.log(1 + (stadionyKraju(k)[0]?.[2] ?? 3000) / 5000)))!; wyb.push(x); kand.splice(kand.indexOf(x), 1);
    }
    return { k: def.k, rok, kraje: wyb, data, real: 0, st: wyb.map((x) => stadionyKraju(x)[0]).filter(Boolean), auto: "brak", uw: "Turnieje grupowe w kilku krajach (gospodarz każdej grupy)." };
  }
  let uzyta = 0, powodRot = "";
  const kroki: [number, Konf[], string][] = [...(kandydaci?.length ? [[0, [], ""] as [number, Konf[], string]] : []), [1, [], ""], ...progiRot.map(([z, pw]) => [3, z, pw] as [number, Konf[], string]), [2, [], ""], [4, [], ""]];
  for (const [proba, zwol, pw] of kroki) { if (oferty.length) break; if (proba === 4) konfy = wszystkieKonf; zbuduj(proba, zwol); uzyta = proba; powodRot = pw; }
  if (!oferty.length) { // ostateczność — najwięksi w konfederacji (nie powinno się zdarzyć)
    const k0 = pula(def, konfy).sort((a, b) => (stadionyKraju(b)[0]?.[2] ?? 0) - (stadionyKraju(a)[0]?.[2] ?? 0))[0];
    oferty.push({ kraje: [k0], st: stadionyKraju(k0), ocena: 0, budowa: true });
  }
  oferty.sort((a, b) => b.ocena - a.ocena);
  const zw = oferty[0];
  const kraje = zw.kraje;
  const st = def.jeden ? zw.st.slice(0, 1) : zestawStadionow(def, kraje, r);
  const kand = oferty.slice(1).filter((o) => !o.kraje.some((x) => kraje.includes(x))).slice(0, def.jeden ? 2 : 3).map((o) => listaKrajow(o.kraje));
  const budowa = !def.jeden && ile(kraje.flatMap(stadionyKraju), def.min) < def.n;
  return { k: def.k, rok, kraje, data, real: 0, miasto: def.jeden || def.k === "io" ? st.find((x) => x[1])?.[1] : undefined, st, auto: autoDla(def, kraje), kand, uw: [uzyta === 2 && !def.grupy ? "Żaden kraj z kolejki nie spełnił wymogów — turniej wraca do niedawnego gospodarza." : uzyta === 3 && powodRot ? `Żadna kandydatura z konfederacji uprawnionych w rotacji nie spełniła wymogów stadionowych — ${powodRot}.` : uzyta >= 3 ? "Żadna kandydatura z konfederacji uprawnionych w rotacji nie spełniła wymogów — wyjątek od zasady rotacji." : "",
    budowa ? "Kandydatura obejmuje budowę i rozbudowę stadionów." : ""].filter(Boolean).join(" ") || undefined, lag: uzyta >= 2 ? uzyta : undefined };
}

// ——— API bez stanu gry (tester, symulacja) ———
export function nowyCtx(ziarno: string, pam: Pamiec = {}): Ctx { return { ziarno, pam }; }
export type { Ctx as CtxGosp };

/** Stadion meczu otwarcia MŚ 2030 (stulecie) dla drużyny Urugwaju, Argentyny, Paragwaju. */
export const stadionStulecia = (kod: string): Stadion | undefined => ST_STULECIE[kod];
