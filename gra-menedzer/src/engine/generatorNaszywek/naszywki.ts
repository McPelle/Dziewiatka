// Generator naszywek rozgrywek: dla KAŻDEGO meczu i KAŻDEGO zawodnika (także bramkarza) — zestaw naszywek na koszulce
// zależny od rozgrywek TEGO meczu (liga klubu w bieżącym sezonie, STS PP, PP ZPN, Superpuchar, LM/LE/LK od eliminacji,
// reprezentacja, sparing). Kolejność i miejsca wg regulaminów (README: tabela rozgrywka → naszywka → źródło).
// Integracja z brandingiem lig (sponsor tytularny: śliniak, pole pod naszywką w 1. Lidze) i smaczkami (mistrz, jubileusz).
import type { StanGry } from "../types";
import { naszywkiSponsoraLigi } from "../generatorBrandinguLig/sponsorLigi";
import { naszywkiOkolicznosciowe } from "../generatorBrandinguLig/smaczki";
import { rozgrywkiMeczu } from "./rozgrywki";
import type { MeczOpis, Naszywka, NaszywkiMeczu, PucharUefa, Rozgrywki, WersjaStroju } from "./typy";
import { zrodlo } from "./zrodla";
import { naszywkiReprezentacji, type StanRepr } from "./reprezentacje";
import { wojLigi } from "../regiony";
import { honorowaLM, klubowyMistrzSwiata, obroncaUefa, skrotZpnKlubu, triumfyUefa, wojZwiazkuKlubu } from "./kluby";
import { naszywkiLigiZagranicznej } from "./zagraniczne";

export type StanNaszywek = Pick<StanGry, "ligi" | "kluby" | "sezon"> & { trofeaKlubow?: StanGry["trofeaKlubow"]; historia?: StanGry["historia"]; mojKlub?: string } & StanRepr;
export interface OpcjeNaszywek { /** zawodnik niepełnoletni (bez logotypu sponsora tytularnego-bukmachera) */ niepelnoletni?: boolean; /** data meczu (okolicznościowe) */ data?: Date; /** obrońca tytułu UEFA (odznaka titleholder) */ obroncaUefa?: boolean;
  /** finał UEFA: miasto finału i skróty obu drużyn (opis meczu na piersi — UEFA Equipment Regulations 2026 art. 34.01) */ miastoFinalu?: string; druzynyFinalu?: [string, string];
  /** paczka P3: zawodnik debiutuje w Lidze Mistrzów (engine/debiutLM) — odznaka LM z elementem „debiut” (od fazy ligowej 2026/27) */ debiutLM?: boolean;
 }

const BETCLIC = { obwodka: "#9d0f1b", promien: 0.5 };

/** Sezon jubileuszowy Ekstraklasy (100. sezon, 2026/27 — StanGry.sezon = rok startu). */
export const SEZON_JUBILEUSZU_EKSTRAKLASY = 2026;
/** Naszywka ligi na prawym rękawie dla szczebla (1–4: centralne; 5+: emblemat ZPN/podokręgu). */
function naszywkaLigowa(r: Rozgrywki): Naszywka | null {
  const p = r.poziom;
  // łatka 1.6.6: znak ligi Z NAZWĄ SPONSORA TYTULARNEGO (PKO Bank Polski, 2026/27 — nie LOTTO), bez tła — jak Betclic w 1.–3. Lidze
  // 1.6.6: 100. sezon Ekstraklasy (2026/27) — jubileuszowe logo ligi (złota piłka z „100”, ekstraklasa.org) TYLKO w tym sezonie;
  // od 2027/28 zwykła naszywka PKO BP Ekstraklasy
  const jub = r.sezon === SEZON_JUBILEUSZU_EKSTRAKLASY;
  if (p === 1) return { id: "ekstraklasa", nazwa: jub ? "Naszywka PKO Bank Polski Ekstraklasy — 100. sezon" : "Naszywka PKO Bank Polski Ekstraklasy", emblemat: { typ: "zasob", klucz: jub ? "ekstraklasaRekaw100" : "ekstraklasaRekaw" }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#0e1d45", obwodka: "#c3c8d0", promien: 1.6 }, pewnosc: "V2", zrodla: [zrodlo("pkoEkstra2627"), zrodlo("wikiEkstra"), zrodlo("regEkstra2627")], uwaga: "Regulamin Strojów Meczowych Ekstraklasy S.A. niepubliczny — miejsce i wymiar jak w ligach PZPN (81 cm²)" };
  if (p >= 2 && p <= 4) { const k = p === 2 ? "l1" : p === 3 ? "l2" : "l3"; return { id: k, nazwa: `Naszywka Betclic ${p - 1}. Ligi`, emblemat: { typ: "zasob", klucz: k }, miejsce: "rekawPrawy", maxCm2: 81, styl: BETCLIC, pewnosc: "V", zrodla: [zrodlo("pmBetclic2526")], uwaga: "zewnętrzna część prawego rękawka, ≤81 cm² (np. 90×90 mm); termotransfer dostarcza PZPN/PLP" }; }
  if (!r.nazwaLigi) return null;
  return { id: `zpn:${r.nazwaLigi}`, nazwa: "Logo ligi (albo wojewódzkiego ZPN)", emblemat: { typ: "liga", nazwaLigi: r.nazwaLigi, poziom: p }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#ffffff", obwodka: "#1d3d8f", promien: 1.2 }, pewnosc: "gra", zrodla: [zrodlo("ix140")], uwaga: "W realu ligi ZPN (IV liga → klasa C) nie mają obowiązkowej naszywki — gra naszywa oryginalny emblemat ligi/podokręgu albo herb ZPN województwa (konwencja gry)" };
}

/** 2.2.0: województwo znaku ligi — jedno dla WSZYSTKICH drużyn ligi. Liga bez województwa w nazwie (ścieżka domyślna: kluby z kilku związków)
 *  dawała sąsiadom różne znaki; tam jedyne znane województwo klubów, a przy kilku — brak (znak PZPN). */
function wojLigiMieszanej(s: StanNaszywek, liga: string | undefined, klubId: string): string | undefined {
  const wk = (id: string) => { const k = s.kluby[id]; return k?.przynaleznosc?.woj ?? k?.woj; };
  if (!liga || wojLigi(liga)) return wk(klubId);
  const l = s.ligi.find((x) => x.nazwa === liga && x.kluby.includes(klubId)); if (!l) return wk(klubId);
  const w = new Set(l.kluby.map(wk).filter(Boolean)); return w.size === 1 ? [...w][0] : undefined;
}

/** Pełny zestaw naszywek meczu dla klubu. */
export function naszywkiDlaRozgrywek(s: StanNaszywek, r: Rozgrywki, klubId: string, o: OpcjeNaszywek = {}): NaszywkiMeczu {
  const out: Naszywka[] = []; let brak: string | undefined; let wersja: WersjaStroju = "ligowa";
  // klub zagraniczny w lidze / pucharze SWOJEGO kraju: naszywka jego ligi (tylko oryginał) — nigdy polska (#84, łatka 1.7)
  const zagr = r.krajKlubu && r.rodzaj !== "uefa" && r.rodzaj !== "reprezentacja" && r.rodzaj !== "sparing" ? naszywkiLigiZagranicznej(r, r.krajKlubu) : null;
  if (zagr) { out.push(...zagr.naszywki); brak = zagr.brak; if (r.rodzaj !== "liga" && r.rodzaj !== "baraz") wersja = "pucharowa"; }
  else switch (r.rodzaj) {
    case "liga": case "baraz": {
      const n = naszywkaLigowa(r);
      // województwo klubu: liga bez własnego emblematu w zasobach (np. ścieżka domyślna) → znak wojewódzkiego ZPN (naszywkiObraz)
      if (n && n.emblemat.typ === "liga") { const k = s.kluby[klubId]; const jun = /Juniorów/.test(r.nazwaLigi ?? "");
        const woj = r.organizator === "PZPN" ? undefined : jun ? wojZwiazkuKlubu(s, klubId) : wojLigiMieszanej(s, r.nazwaLigi, klubId) ?? undefined; if (woj) n.emblemat = { ...n.emblemat, woj };
        if (jun) n.emblemat = { ...n.emblemat, nazwaLigi: "Juniorzy" }; } // „I Liga Okręgowa Juniorów” nie może trafić w logo 1. Ligi seniorów
      if (n) out.push(n);
      out.push(...naszywkiSponsoraLigi(r, o).naszywki);
      break;
    }
    case "pucharPolski": {
      // STS Puchar Polski (od 2025/26): odświeżony LOGOTYP ROZGRYWEK na rękawku ORAZ na przodzie koszulki (śliniak) — komunikat
      // PZPN 19.08.2025: „odświeżone logotypy, które trafią na koszulki każdego z klubów (rękawek oraz tzw. śliniak)”, w wersji
      // angielskiej „updated logos … on the sleeve and front of the shirt”. Na przodzie jest więc logo STS Pucharu Polski (tarcza
      // z sygnetem piłki), a nie sam znak bukmachera (zgłoszenie gracza 1.6). Rękaw prawy jak w regulaminie strojów PZPN (logo
      // rozgrywek, ≤81 cm²); 7×7 cm w połowie wysokości rękawa (dokument PP 2012/13). Logo zawiera znak STS (bukmacher) — na
      // przodzie nie u niepełnoletnich (ustawa o grach hazardowych).
      wersja = "pucharowa";
      const z = [zrodlo("stsPzpn2025"), zrodlo("pp1213"), zrodlo("regPP2627")];
      out.push({ id: "pp:sts", nazwa: "Logo STS Pucharu Polski (rękaw)", emblemat: { typ: "odznaka", wzor: "pp" }, miejsce: "rekawPrawy", maxCm2: 49, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: z, uwaga: "logotyp rozgrywek na rękawku (STS Puchar Polski, od 2025/26)" });
      if (!o.niepelnoletni) out.push({ id: "pp:sliniak", nazwa: "Logo STS Pucharu Polski (przód)", emblemat: { typ: "odznaka", wzor: "pp" }, miejsce: "sliniak", maxCm2: 96, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: z, uwaga: "logotyp rozgrywek na przodzie pod kołnierzykiem (śliniak); nie u zawodników niepełnoletnich" });
      break;
    }
    case "pucharZPN": {
      wersja = "pucharowa";
      const zpn = skrotZpnKlubu(s, klubId);
      // prawdziwy znak organizatora: logo wojewódzkiego ZPN (Warmińsko-Mazurski — logo własnego pucharu WPP); województwo klubu,
      // bo liga centralna (np. III liga w PP ZPN) nie wskazuje związku. Brak logo w zasobach → odznaka PP ZPN gry (naszywkiObraz).
      const woj = wojZwiazkuKlubu(s, klubId);
      out.push({ id: `ppzpn:${zpn ?? r.nazwaLigi ?? ""}`, nazwa: `Logo ${zpn ?? "ZPN"} — Puchar Polski na szczeblu ZPN`, emblemat: { typ: "liga", nazwaLigi: r.nazwaLigi ?? "", poziom: r.poziom, zpn: true, woj, podpis: zpn ?? "ZPN" }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#ffffff", obwodka: "#1d3d8f", promien: 1.2 }, pewnosc: "gra", zrodla: [zrodlo("ix140")], uwaga: "PP na szczeblu ZPN/podokręgu: brak obowiązku naszywki — gra naszywa znak związku-organizatora (logo wojewódzkiego ZPN)" });
      break;
    }
    case "superpuchar": {
      // STS Superpuchar Polski (od 2025): jak STS PP — logotyp rozgrywek na rękawku i na przodzie (śliniak) (PZPN 19.08.2025)
      wersja = "pucharowa";
      const z = [zrodlo("stsPzpn2025"), zrodlo("regPP2627")];
      out.push({ id: "superpuchar", nazwa: "Logo STS Superpucharu Polski (rękaw)", emblemat: { typ: "odznaka", wzor: "superpuchar" }, miejsce: "rekawPrawy", maxCm2: 81, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: z, uwaga: "logotyp rozgrywek na rękawku (STS Superpuchar Polski)" });
      if (!o.niepelnoletni) out.push({ id: "superpuchar:sliniak", nazwa: "Logo STS Superpucharu Polski (przód)", emblemat: { typ: "odznaka", wzor: "superpuchar" }, miejsce: "sliniak", maxCm2: 96, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: z, uwaga: "logotyp rozgrywek na przodzie pod kołnierzykiem (śliniak); nie u zawodników niepełnoletnich" });
      break;
    }
    case "superpucharZPN": wersja = "pucharowa"; brak = "Regionalne superpuchary ZPN — bez naszywek (brak przepisów)."; break;
    case "uefa": {
      // Regulaminy LM/LE/LK 2026/27 art. 43: odznaka LM od PLAY-OFFÓW (I–III runda eliminacji bez odznak UEFA), LE i LK od fazy
      // ligowej. Obrońca trofeum — odznaka obrońcy zamiast zwykłej; obrońca LE w LM / LK w LE — odznaka obrońcy (wydanie danych
      // rozgrywek). Wielokrotny zwycięzca (3 z rzędu / 5 razy) — wydanie z liczbą triumfów. Kampania UEFA (UEFA Foundation for
      // Children, od 2021/22 zamiast RESPECT) na prawym rękawie pod odznaką — od tego samego etapu.
      wersja = "uefa";
      const u = r.uefa ?? "LM", f = r.fazaUefa;
      // paczka P3 — Superpuchar UEFA (Regulamin Superpucharu UEFA 2026 art. 30): obrońca LM nosi odznakę obrońcy LM (albo
      // wielokrotnego zwycięzcy, z liczbą triumfów), obrońca LE — odznakę obrońcy LE; obie na wolnej strefie prawego rękawa,
      // pod nią odznaka kampanii UEFA (30.02). Bez opisu meczu na piersi (regulamin go nie przewiduje).
      if (f === "superpuchar") {
        const k = u === "LE" ? "le" : "lm"; const t = triumfyUefa(s, klubId, u) || 1;
        out.push({ id: `uefa:${k}:obronca:sup`, nazwa: `Odznaka obrońcy trofeum — ${u === "LE" ? "Ligi Europy" : "Ligi Mistrzów"} (Superpuchar UEFA, ${t}×)`, emblemat: { typ: "odznaka", wzor: k, wariant: "obronca", liczba: t }, miejsce: "rekawPrawy", maxCm2: 50, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V", zrodla: [zrodlo("usc2026art30")], uwaga: "wolna strefa prawego rękawa (Regulamin Superpucharu UEFA 2026 art. 30.01)" });
        out.push({ id: "uefa:kampania", nazwa: "Odznaka kampanii UEFA (UEFA Foundation for Children)", emblemat: { typ: "odznaka", wzor: "uefaFundacja" }, miejsce: "rekawPrawyPod", maxCm2: 31, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V", zrodla: [zrodlo("usc2026art30"), zrodlo("fundacjaUcl2122")], uwaga: "prawy rękaw pod odznaką obrońcy (art. 30.02)" });
        break;
      }
      const odFazy = u === "LM" ? f !== "eliminacje" : f !== "eliminacje" && f !== "playoff";
      if (!odFazy) { brak = `${u === "LM" ? "Eliminacje Ligi Mistrzów (do III rundy)" : u === "LE" ? "Eliminacje i play-off Ligi Europy" : "Eliminacje i play-off Ligi Konferencji"} — bez odznak UEFA: odznaka rozgrywek i kampanii obowiązują od ${u === "LM" ? "play-offów" : "fazy ligowej"}. Prawy rękaw zostaje pusty — naszywki ligi krajowej w meczach UEFA nie wolno nosić.`; break; }
      // (UEFA Equipment Regulations 2026 art. 7.01c: w pucharach klubowych strefa prawego rękawa tylko na odznaki UEFA z rozdz. IX,
      // także w eliminacjach — logo ligi krajowej / Mistrz Polski nie wchodzą; lewy rękaw — sponsor albo logo charytatywne)
      // obrońca trofeum „niższych” rozgrywek grający wyżej (LE → LM, LK → LE)
      const nizsze: PucharUefa | null = u === "LM" ? "LE" : u === "LE" ? "LK" : null;
      const obrNizszych = nizsze && obroncaUefa(s, klubId, nizsze) && !obroncaUefa(s, klubId, u) ? nizsze : null;
      const cel = obrNizszych ?? u, k = cel === "LE" ? "le" : cel === "LK" ? "lk" : "lm";
      const nazwa = { LM: "Ligi Mistrzów", LE: "Ligi Europy", LK: "Ligi Konferencji" }[cel]; // dopełniacz
      // odznaka obrońcy we WŁASNYCH rozgrywkach istnieje tylko w LM (43.02); regulaminy LE i LK 2026/27 art. 43 nie przewidują
      // odznaki obrońcy LE w LE ani LK w LK (zwycięzca LE gra w LM, zwycięzca LK — w LE) — wtedy zwykła odznaka rozgrywek
      const obr = !!obrNizszych || (u === "LM" && (!!o.obroncaUefa || obroncaUefa(s, klubId, u)));
      const t = triumfyUefa(s, klubId, cel), wielokr = t >= 5 || (cel === "LM" && honorowaLM(s, klubId));
      const liczba = t || (obr ? 1 : undefined);
      const wariant = obr ? ("obronca" as const) : wielokr ? ("honor" as const) : undefined;
      const wyd = obrNizszych ? ` (wydanie ${u === "LM" ? "Ligi Mistrzów" : "Ligi Europy"})` : "";
      // paczka P3: element „debiut” w odznace Ligi Mistrzów (pierwszy występ zawodnika w LM — od 1. kolejki fazy ligowej 2026/27)
      const debiut = !!o.debiutLM && u === "LM" && cel === "LM" && (f === "ligowa" || f === "pucharowa" || f === "final") && r.sezon >= 2026;
      out.push({ id: `uefa:${k}${wariant ? `:${wariant}` : ""}${obrNizszych ? `:w${u}` : ""}${debiut ? ":debiut" : ""}`, nazwa: `Odznaka ${obr ? "obrońcy trofeum — " : wielokr ? "wielokrotnego zwycięzcy — " : ""}${nazwa}${wyd}${wariant && liczba ? ` (${liczba}×)` : ""}${debiut ? " z elementem „debiut”" : ""}`, emblemat: { typ: "odznaka", wzor: k, wariant, liczba: wariant ? liczba : undefined, ...(debiut ? { debiut: true } : {}) }, miejsce: "rekawPrawy", maxCm2: 50, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V", zrodla: [zrodlo(u === "LM" ? "ucl2627art43" : u === "LE" ? "uel2627art43" : "uecl2627art43"), zrodlo("uefaArt37"), zrodlo("fundacjaUcl2122"), ...(debiut ? [zrodlo("uclDebiut2627")] : [])], uwaga: debiut ? "odznaka LM z niebieskim elementem „debiut” — tylko w meczu pierwszego występu zawodnika w LM" : "wyśrodkowana w strefie wolnej prawego rękawa, ≤50 cm²" });
      // finał (UEFA Equipment Regulations 2026 art. 34.01–34.02): opis meczu na piersi — data, miasto i oznaczenia obu drużyn,
      // ≤50 cm², litery ≤2 cm; w pozostałych fazach nie wolno (34.03). Wzór opisu jak w regulaminie: „18 JUNE 2016 · MARSEILLE”.
      if (f === "final") {
        const d = o.data, dz = d ? `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}` : "";
        const tekst = ["FINAŁ", o.miastoFinalu?.toUpperCase(), dz, o.druzynyFinalu?.join(" – ")].filter(Boolean).join(" · ");
        out.push({ id: "uefa:final", nazwa: "Opis meczu finałowego (data, miasto, drużyny)", emblemat: { typ: "tekst", tekst, tlo: "transparent", kolor: "#c9a227" }, miejsce: "piersNadHerbem", maxCm2: 50, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V", zrodla: [zrodlo("uefaEq2026art34")], uwaga: "na wysokości piersi, ≤50 cm², litery ≤2 cm — tylko w finale" });
      }
      out.push({ id: "uefa:kampania", nazwa: "Odznaka kampanii UEFA (UEFA Foundation for Children)", emblemat: { typ: "odznaka", wzor: "uefaFundacja" }, miejsce: "rekawPrawyPod", maxCm2: 31, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: [zrodlo(u === "LM" ? "ucl2627art43" : u === "LE" ? "uel2627art43" : "uecl2627art43"), zrodlo("uefaEq2026"), zrodlo("fundacjaUcl2122")], uwaga: "pod odznaką rozgrywek na prawym rękawie (UEFA Equipment Regulations 36.01b)" });
      break;
    }
    case "reprezentacja": {
      wersja = "reprezentacja";
      const w = naszywkiReprezentacji(s, r, { data: o.data }); out.push(...w.naszywki); brak = w.brak;
      break;
    }
    case "sparing": wersja = "sparingowa"; brak = "Sparing: naszywki rozgrywek obowiązują tylko w meczach danych rozgrywek — strój bez naszywki."; break;
  }
  // Klubowy Mistrz Świata FIFA: złota odznaka na piersi we wszystkich meczach o punkty i trofea (do następnej edycji)
  const kms = r.rodzaj !== "reprezentacja" && r.rodzaj !== "sparing" ? klubowyMistrzSwiata(s, klubId) : null;
  if (kms) out.push({ id: "klubowyMS", nazwa: `Złota odznaka Klubowego Mistrza Świata ${kms}`, emblemat: { typ: "odznaka", wzor: "klubowyMS", rok: kms }, miejsce: "piersNadHerbem", maxCm2: 40, styl: { obwodka: "transparent", promien: 0, zlota: true }, pewnosc: "V2", zrodla: [zrodlo("fifaChampionsBadge")], uwaga: "FIFA: odznaka zwycięzcy Klubowych MŚ 2025 noszona do kolejnej edycji (2029)" });
  // smaczki: mistrz Polski (złota naszywka ZAMIAST zwykłej), jubileusz, 11 listopada
  // okolicznościowe (mistrz Polski, jubileusz, 11.11) — tylko kluby polskie
  for (const n of r.krajKlubu ? [] : naszywkiOkolicznosciowe(s, r, klubId, o.data)) {
    if (n.id === "mistrz") { const i = out.findIndex((x) => x.id === "ekstraklasa"); if (i >= 0) out[i] = n; else if (!out.some((x) => x.miejsce === "rekawPrawy")) out.unshift(n); } // Superpuchar: zostaje jego odznaka
    else out.push(n);
  }
  const jedno = deduplikujNaszywki(out);
  if (!jedno.length && !brak) brak = r.poziom >= 5 ? "Brak emblematu rozgrywek w zasobach gry." : "Brak naszywki.";
  return { rozgrywki: r, wersja, naszywki: jedno, brak, klucz: [r.rodzaj, ...jedno.map((n) => n.id)].join("|") };
}

/** Pojemność miejsc na koszulce: każde miejsce przyjmuje najwyżej tyle elementów (rękawy, śliniak, plecy — jeden; nad herbem
 *  — dwa różne znaki, np. jubileusz i 11.11). */
export const POJEMNOSC_MIEJSC: Record<Naszywka["miejsce"], number> = { rekawPrawy: 1, rekawPrawyPod: 1, rekawLewy: 1, sliniak: 1, piersSrodek: 1, plecyNadNazwiskiem: 1, piersNadHerbem: 2 };
/** Klucz obrazu naszywki (ten sam znak = duplikat, nawet pod innym id). */
export function kluczObrazuNaszywki(n: Pick<Naszywka, "emblemat">): string {
  const e = n.emblemat; return e.typ === "zasob" ? `z:${e.klucz}` : e.typ === "liga" ? `l:${e.nazwaLigi}` : e.typ === "sponsor" ? `s:${e.nazwa}` : e.typ === "odznaka" ? `o:${e.wzor}:${e.wariant ?? ""}:${e.rok ?? ""}:${e.liczba ?? ""}:${e.podpis ?? ""}` : `t:${e.tekst}`;
}
/** JEDNO miejsce deduplikacji naszywek w całej grze: pierwszy element wygrywa; to samo id nigdy dwa razy; w każdym miejscu
 *  najwyżej POJEMNOSC_MIEJSC; ten sam znak nie może się powtórzyć na tym samym rękawie (prawy + pod nim) ani na piersi.
 *  (Dawny wyjątek „logo PP na OBU rękawach” — dokument 2012/13 — od STS PP 2025/26 nie obowiązuje: logo na rękawku + na przodzie.) */
export function deduplikujNaszywki(lista: Naszywka[]): Naszywka[] {
  const ids = new Set<string>(), ile = new Map<string, number>(), znakiStrefy = new Map<string, Set<string>>();
  const strefa = (m: Naszywka["miejsce"]) => (m === "rekawPrawy" || m === "rekawPrawyPod" ? "rekawPrawy" : m);
  const out: Naszywka[] = [];
  for (const n of lista) {
    if (ids.has(n.id)) continue;
    const zajete = ile.get(n.miejsce) ?? 0; if (zajete >= (POJEMNOSC_MIEJSC[n.miejsce] ?? 1)) continue;
    const st = strefa(n.miejsce), zn = kluczObrazuNaszywki(n), zbior = znakiStrefy.get(st) ?? new Set<string>();
    if (zbior.has(zn)) continue;
    ids.add(n.id); ile.set(n.miejsce, zajete + 1); zbior.add(zn); znakiStrefy.set(st, zbior); out.push(n);
  }
  return out;
}

/** API dla meczu (MeczLive, nazwa rozgrywek albo opis jawny) — naszywki klubu `klubId` w TYM meczu. */
export function naszywkaMeczu(s: StanNaszywek, mecz: MeczOpis, klubId: string, o: OpcjeNaszywek = {}): NaszywkiMeczu {
  // finał UEFA: miasto z opisu meczu (generator pucharów: obiekt „stadion, miasto”), data z opisu, gdy nie podano jawnie
  const m = mecz && typeof mecz === "object" ? (mecz as { obiekt?: string; miasto?: string; data?: string; puchar?: { obiekt?: string }; dom?: { klubId?: string }; gosc?: { klubId?: string } }) : {};
  const ob = m.obiekt ?? m.puchar?.obiekt;
  const miasto = o.miastoFinalu ?? m.miasto ?? (typeof ob === "string" && ob.includes(",") ? ob.split(",").pop()!.trim() : undefined);
  // P3: oznaczenia obu drużyn finału (art. 34.01) — skróty klubów z meczu, gdy nie podano jawnie
  const kd = m.dom?.klubId ? s.kluby[m.dom.klubId] : undefined, kg = m.gosc?.klubId ? s.kluby[m.gosc.klubId] : undefined;
  const druzyny: [string, string] | undefined = o.druzynyFinalu ?? (kd && kg ? [(kd.skrot || kd.nazwa).toUpperCase(), (kg.skrot || kg.nazwa).toUpperCase()] : undefined);
  const data = o.data ?? (typeof m.data === "string" && /^\d{4}-\d{2}-\d{2}/.test(m.data) ? new Date(`${m.data.slice(0, 10)}T12:00:00`) : undefined);
  const r = rozgrywkiMeczu(s, mecz, klubId), opc = { ...o, ...(miasto ? { miastoFinalu: miasto } : {}), ...(data ? { data } : {}), ...(druzyny ? { druzynyFinalu: druzyny } : {}) };
  // szybki mecz towarzyski: naszywki i znak partnera ligi tylko w meczach ligi (PK101) — sam strój jak w sparingu, opaska i reszta oprawy dalej z rozgrywek meczu
  return (m as { towarzyski?: boolean }).towarzyski && r.rodzaj === "liga" ? { ...naszywkiDlaRozgrywek(s, { ...r, rodzaj: "sparing" }, klubId, opc), rozgrywki: r } : naszywkiDlaRozgrywek(s, r, klubId, opc);
}

/** Naszywka główna (prawy rękaw) — skrót dla list i podglądów. */
export function naszywkaRekawa(nm: NaszywkiMeczu): Naszywka | undefined { return nm.naszywki.find((n) => n.miejsce === "rekawPrawy"); }
