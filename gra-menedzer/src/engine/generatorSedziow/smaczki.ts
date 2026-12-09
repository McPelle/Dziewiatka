// Smaczki studia sędziów: ocena obserwatora po Twoim meczu, „sędzia kolejki” w Extranecie kolegium, klasyfikacja
// po rundzie (+ nabór na zimowy kurs sędziowski), debiut w nowej klasie, mecz pożegnalny przed limitem wieku,
// egzaminy kondycyjne (test FIFA) i z Przepisów Gry po sezonie.
//
// Zasada: wszystko dotyczy WYŁĄCZNIE sędziów generowanych (DNA, oznaczonych jako fikcyjni). O prawdziwych osobach
// (listy KS PZPN, publiczne listy kolegiów ZPN, UEFA) gra niczego nie dopowiada: ich oceny to „dokument wewnętrzny”,
// nie wymyślamy im debiutów, pożegnań, wyników testów. Prawdziwy obserwator z publicznej listy nie jest podpisywany
// pod fikcyjną ocenę — w komunikacie pada tylko „obserwator kolegium”.
//
// Limity wieku: Konwencja Sędziowska PZPN § 41 (uchwała Zarządu PZPN nr VII/94 z 23.06.2026): sędziowie TopAmator B i C
// oraz asystenci KS WZPN w III lidze — 45 lat; zawodowi i TopAmator A — 50; VAR/AVAR — 52; międzynarodowi — wg FIFA.
// Uprawnienia wygasają z końcem roku, w którym osiągnięto granicę (gra: z końcem sezonu). Dla klas ZPN poniżej III ligi
// limity ustalają zarządy ZPN — w grze model 50 lat.
// Test kondycyjny FIFA (sędziowie): 6 × 40 m sprintu oraz bieg interwałowy 40 × (75 m biegu / 25 m marszu).
import type { StanGry, Wynik } from "../types";
import { aktywni, daneZpnKadry, kadraSedziow, kolegium, sedziaPoNazwie, wiekSedziego } from "./kadra";
import { ocenaObserwatora, sredniaSezonu, type OcenaObserwatora } from "./oceny";
import { DOP_KLASY, NAZWA_KLASY, type KadraSedziow, type SedziaGen } from "./typy";
import { limitWieku } from "./wiek";
import { odm } from "../losuj";

const wiad = (s: StanGry, tekst: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); };
const przec = (x: number) => x.toFixed(2).replace(".", ",");
const pelne = (o: SedziaGen) => `${o.imie} ${o.nazwisko}`;
const sezonTxt = (sz: number) => `${sz}/${String((sz + 1) % 100).padStart(2, "0")}`;

export { limitWieku } from "./wiek";

const generowany = (o: SedziaGen | undefined): o is SedziaGen => !!o && o.real == null;

/** Po meczu Twojej drużyny (wołane z sedziowiePoKolejce, raz na mecz). `o` — sędzia główny z kadry (przed doliczeniem oceny). */
export function smaczkiPoMeczu(s: StanGry, w: Wynik, kolejka: number, oc: OcenaObserwatora, o: SedziaGen | undefined) {
  const k = kadraSedziow(s);
  const glowny = w.sedzia?.glowny ?? "?";
  // 1) obserwator i jego ocena — do skrzynki tylko ocena skrajna (≤ 7,8 / ≥ 8,6) albo mecz z kontrowersją (karny, czerwona, VAR);
  //    pozostałe zostają w historii (k.moje → widok meczu, `kartaObserwatora`)
  const z = w.zdarzenia ?? [];
  const kontrowersja = z.some((e) => e.typ === "karny" || e.typ === "czerwona" || e.typ === "var");
  if (oc.obecny === false) { /* bez obserwatora (obserwacje.ts) — nic do skrzynki */ }
  else if (!kontrowersja && (oc.real || (oc.ocena > 7.8 && oc.ocena < 8.6))) { /* tylko historia */ }
  else if (oc.real) wiad(s, `📋 Obserwator na meczu (${glowny}): ocena to dokument wewnętrzny kolegium — bez komentarza publicznego.`);
  else {
    const obs = oc.obserwator ?? `obserwator kolegium ${daneZpnKadry(k).skrot}`;
    wiad(s, `📋 Ocena obserwatora — ${glowny}: ${String(oc.ocena).replace(".", ",")} (${oc.etykieta}). Obserwował: ${obs}. Uwagi: ${oc.uwagi.join("; ") || "bez uwag"}.`);
  }
  if (!generowany(o)) return;
  // 2) debiut w nowej klasie (pierwszy Twój mecz sędziego w sezonie, w którym zaczął w tej klasie)
  if (o.odSezonu === s.sezon && !o.oc) {
    const h = o.hist?.[o.hist.length - 1];
    if (h?.d === "awans") wiad(s, `🎉 Debiut: ${pelne(o)} (${kolegium(k, o)}) po awansie po raz pierwszy prowadzi mecz w gronie sędziów ${DOP_KLASY[o.klasa]}.`);
    else if (!o.hist?.length && o.klasa === "B") wiad(s, `🎉 Debiut: ${pelne(o)} — absolwent kursu sędziowskiego ${daneZpnKadry(k).dop}, jeden z pierwszych meczów z gwizdkiem.`);
  }
  // 3) mecz pożegnalny: ostatnia kolejka sezonu, sędzia osiąga granicę wieku
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
  const ost = (liga?.terminarz.length ?? 0) - 1;
  const lim = limitWieku(o, k.zpn);
  if (ost >= 0 && kolejka >= ost && lim != null && wiekSedziego(o, s.sezon) >= lim)
    wiad(s, `👋 Mecz pożegnalny: ${pelne(o)} (${NAZWA_KLASY[o.klasa]}, ${odm(wiekSedziego(o, s.sezon), "rok", "lata", "lat")}) kończy karierę — osiąga granicę wieku ${odm(lim, "roku", "lat", "lat")}. Obie drużyny ustawiły szpaler.`);
}

/** Extranet kolegium — „sędzia kolejki”: najwyższa ocena obserwatora wśród generowanych sędziów w kolejce Twojej ligi. */
export function sedziaKolejki(s: StanGry, kolejka: number) {
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
  const wyn = liga?.wyniki?.[kolejka]; if (!wyn?.length) return;
  let best: { o: SedziaGen; oc: OcenaObserwatora; w: Wynik } | undefined;
  for (const w of wyn) {
    if (!w?.sedzia?.glowny || w.walkower) continue;
    const o = sedziaPoNazwie(s, w.sedzia.glowny); if (!generowany(o)) continue;
    let oc: OcenaObserwatora; try { oc = ocenaObserwatora(s, w, kolejka); } catch { continue; }
    if (oc.real || oc.obecny === false) continue;
    if (!best || oc.ocena > best.oc.ocena) best = { o, oc, w };
  }
  if (!best || best.oc.ocena < 8.5) return;
  const m = `${s.kluby[best.w.dom]?.nazwa ?? "?"} – ${s.kluby[best.w.gosc]?.nazwa ?? "?"}`;
  wiad(s, `💻 Extranet kolegium — sędzia ${kolejka + 1}. kolejki (${liga.nazwa}): ${pelne(best.o)} (${kolegium(kadraSedziow(s), best.o)}), mecz ${m}, ocena ${String(best.oc.ocena).replace(".", ",")} — ${best.oc.etykieta}.`);
}

/** Po rundzie (połowa terminarza): wstępna klasyfikacja kolegium (liderzy / zagrożeni spadkiem) i nabór na zimowy kurs. Raz na sezon. */
export function przegladPoRundzie(s: StanGry, kolejka: number) {
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
  const n = liga?.terminarz.length ?? 0; if (n < 4 || kolejka !== Math.floor(n / 2) - 1) return;
  const k = kadraSedziow(s);
  if (k.runda === s.sezon) return;
  k.runda = s.sezon;
  const zpn = daneZpnKadry(k);
  const lista = aktywni(k).filter((o) => o.real == null && o.rola === "glowny" && (o.klasa === "3liga" || o.klasa === "4liga"))
    .map((o) => ({ o, ...sredniaSezonu(o, s.sezon) })).sort((a, b) => b.sr - a.sr);
  if (lista.length >= 4) {
    const fmt = (x: { o: SedziaGen; sr: number }) => `${pelne(x.o)} (${NAZWA_KLASY[x.o.klasa]}, ${przec(x.sr)})`;
    wiad(s, `🧑‍⚖️ Kolegium Sędziów ${zpn.dop} — klasyfikacja po rundzie jesiennej ${sezonTxt(s.sezon)} (sędziowie III i IV ligi, wstępna; decyzje o awansach i spadkach po sezonie). Prowadzą: ${lista.slice(0, 3).map(fmt).join("; ")}. Zagrożeni spadkiem: ${lista.slice(-3).reverse().map(fmt).join("; ")}.`);
  }
  wiad(s, `📣 ${zpn.skrot}: nabór na zimowy kurs sędziowski. Zajęcia z Przepisów Gry, egzamin pisemny i test sprawnościowy; absolwenci zaczynają od klasy B od nowego sezonu. Zgłoszenia — w kolegium sędziów.`);
}

/** Komunikat po egzaminach sezonu: test kondycyjny FIFA i egzamin z Przepisów Gry (sędziowie generowani). */
export function komunikatEgzaminow(s: StanGry, k: KadraSedziow, wyniki: Map<string, { test: boolean; egz: boolean }>, sezon: number) {
  const gen = aktywni(k).filter((o) => o.real == null && wyniki.has(o.id));
  if (!gen.length) return;
  const test = gen.filter((o) => !wyniki.get(o.id)!.test), egz = gen.filter((o) => !wyniki.get(o.id)!.egz);
  const imiona = (a: SedziaGen[]) => a.slice(0, 3).map(pelne).join(", ") + (a.length > 3 ? ` i ${a.length - 3} innych` : "");
  wiad(s, `🏃 Kolegium Sędziów ${daneZpnKadry(k).dop} — egzaminy po sezonie ${sezonTxt(sezon)}: test kondycyjny wg FIFA (6 × 40 m sprintu, bieg interwałowy 40 × 75 m biegu / 25 m marszu) i egzamin z Przepisów Gry. Przystąpiło ${gen.length}. Test niezaliczony (także w poprawce): ${test.length ? imiona(test) : "nikt"}. Egzamin niezdany: ${egz.length ? imiona(egz) : "nikt"}.`);
}

/** Karta obserwatora z historii (widok meczu): ocena, opis, uwagi — dla Twoich meczów z obsadą kolegium. */
export function kartaObserwatora(s: StanGry, w: Pick<Wynik, "dom" | "gosc" | "sedzia">): string | undefined {
  const g = w.sedzia?.glowny; if (!g) return undefined;
  const klucz = `${w.dom}-${w.gosc}`;
  const moje = (s as unknown as { kadraSedziow?: KadraSedziow }).kadraSedziow?.moje ?? []; // tylko odczyt (render)
  const m = [...moje].reverse().find((x) => x.mecz === klucz && x.glowny === g);
  if (!m) return undefined;
  if (m.bezObs) return "📋 Na meczu nie było obserwatora kolegium";
  if (m.ocena == null) return "📋 Obserwator: ocena — dokument wewnętrzny kolegium";
  return `📋 Obserwator${m.obserwator ? ` (${m.obserwator})` : ""}: ${String(m.ocena).replace(".", ",")} — ${m.etykieta ?? ""}${m.uwagi?.length ? `. ${m.uwagi.join("; ")}` : ""}`;
}

/** Wyróżnienie kolegium po sezonie: najwyższa średnia ocen wśród generowanych sędziów III/IV ligi (min. 8 meczów). */
export function wyroznienieSezonu(s: StanGry, k: KadraSedziow, wyniki: Map<string, { sr: number; m: number }>, sezon: number) {
  const kand = aktywni(k).filter((o) => o.real == null && o.rola === "glowny" && (o.klasa === "3liga" || o.klasa === "4liga") && (wyniki.get(o.id)?.m ?? 0) >= 8)
    .sort((a, b) => wyniki.get(b.id)!.sr - wyniki.get(a.id)!.sr);
  const o = kand[0]; if (!o) return;
  wiad(s, `🏅 Kolegium Sędziów ${daneZpnKadry(k).dop} — wyróżnienie za sezon ${sezonTxt(sezon)}: ${pelne(o)} (${kolegium(k, o)}, ${NAZWA_KLASY[o.klasa]}) — najwyższa średnia ocen obserwatorów: ${przec(wyniki.get(o.id)!.sr)}.`);
}
