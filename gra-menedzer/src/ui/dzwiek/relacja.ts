// Most między silnikiem meczu na żywo (engine/meczNaZywo) a dźwiękiem: z toru piłki minuty (sekwencja punktów
// akcji) i ważnych zdarzeń (gol, kartka, przerwa, koniec) układa dźwięki na osi czasu minuty — podania, strzały,
// słupek, siatka, gwizdki, reakcje trybun, wołanie zawodników (głos z DNA zawodnika, wołają nazwisko kolegi)
// i trenera. Bez dźwięków z boiska (gdy dźwięk piłki daje widok 3D) — tylko trybuny i sędzia przy ważnych chwilach.
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { Los } from "./dsp";
import { dzwiekMeczu } from "./dzwiekMeczu";
import type { StartDzwieku } from "./dzwiekMeczu";
import type { KodPogody, WymiaryHali } from "./profil";
import { zdarzenia3DZywe } from "../three/zdarzenia3d";
import { atmosferaMeczu } from "./atmosfera";

/** Parametry startu dźwięku z klubu gospodarza i warunków meczu. */
export function startZMeczu(s: StanGry, domId: string, goscId: string, widzow: number, pogoda?: KodPogody | string, noc?: boolean, o: { uefa?: boolean; derby?: boolean } = {}): StartDzwieku {
  const k = s.kluby[domId], g = s.kluby[goscId];
  const tr = k.trybuny ?? [];
  const zad = tr.length ? (tr.some((t) => t.zadaszenie === "pelne") ? "pelne" : tr.some((t) => t.zadaszenie !== "brak") ? "czesciowe" : "brak") : undefined;
  const kon = tr.length ? tr[tr.length - 1].konstrukcja : undefined;
  const kp = ["slonce", "pochmurno", "wiatr", "deszcz", "sztorm", "snieg", "mroz", "mgla", "upal"].includes(String(pogoda)) ? (pogoda as KodPogody) : undefined;
  return {
    klucz: `${k.id}:${k.stadion ?? k.nazwa}`, pojemnosc: k.pojemnosc, poziom: k.poziom, zadaszenie: zad, konstrukcja: kon,
    nazwaKlubu: k.nazwa, miasto: k.miasto, noc, miesiac: undefined, widzow, pogoda: kp,
    gospodarz: k.nazwa, gosc: g?.nazwa, sedzia: `sedzia:${s.sezon}:${s.kolejka}:${domId}`,
    // łatka 1.8: atmosfera wg szczebla, frekwencji i rangi (klasa C kameralnie … Ekstraklasa przy komplecie, pucharowy wieczór UEFA)
    ...(() => { const a = atmosferaMeczu({ poziom: k.poziom, pojemnosc: k.pojemnosc, widzow, uefa: o.uefa, derby: o.derby }); return { mlyn: a.mlyn || undefined, zapal: a.zapal, emocja: a.emocja }; })(),
  };
}

/** pkt 42 (sesja 7): start dźwięku meczu w hali (futsal) — pogłos z kubatury i pochłaniania (Sabine), echo trzepoczące
 *  między ścianami, spiker i doping w tym samym pogłosie. Pojemność hali domyślnie 1500 (typowa hala miejska), klucz osobny
 *  od stadionu klubu (inna akustyka, inna odpowiedź impulsowa). Bez pogody — wnętrze. */
export function startZHali(s: StanGry, domId: string, goscId: string, widzow: number, o: { hala?: WymiaryHali; pojemnosc?: number; nazwaHali?: string } = {}): StartDzwieku {
  const b = startZMeczu(s, domId, goscId, widzow, undefined, false), poj = Math.max(widzow, o.pojemnosc ?? 1500);
  return { ...b, mlyn: false, klucz: `${domId}:hala:${o.nazwaHali ?? ""}`, pojemnosc: poj, zadaszenie: "pelne", hala: o.hala ?? {}, pogoda: undefined, noc: undefined };
}

/** Sesja 7: start dźwięku meczu piłki plażowej — plener na piasku (krótki pogłos, ptaki, gwar promenady, wiatr z pogody),
 *  trybuna z rusztowania. `morze: false` — boisko plażowe w głębi lądu (mniej ptaków). Pojemność domyślnie 800 (typowa arena). */
export function startZPlazy(s: StanGry, domId: string, goscId: string, widzow: number, pogoda?: KodPogody | string, o: { pojemnosc?: number; nazwa?: string; morze?: boolean } = {}): StartDzwieku {
  const b = startZMeczu(s, domId, goscId, widzow, pogoda, false), poj = Math.max(widzow, o.pojemnosc ?? 800);
  return { ...b, mlyn: false, klucz: `${domId}:plaza:${o.nazwa ?? ""}`, pojemnosc: poj, zadaszenie: "brak", konstrukcja: "modulowa", plaza: { morze: o.morze }, noc: undefined };
}

/** Sesja 7: start dźwięku hali (futsal) albo plaży z samego obiektu — dla drużyn, które nie są klubami świata (ligi hali i plaży
 *  sesji 3). Futsal: pogłos z wymiarów hali (Sabine, echo trzepoczące), plaża: plener na piasku (`plaza`). Atmosfera wg szczebla. */
export function startZObiektuFP(o: {
  dysc: "futsal" | "plaza"; gospodarz: string; gosc: string; poziom: number; widzow: number; pojemnosc: number;
  hala?: WymiaryHali; nazwaHali?: string; pogoda?: KodPogody | string; morze?: boolean; sedzia?: string; klucz?: string; uefa?: boolean; derby?: boolean;
}): StartDzwieku {
  const fut = o.dysc === "futsal", poj = Math.max(o.widzow, o.pojemnosc || 0, 50);
  const kp = ["slonce", "pochmurno", "wiatr", "deszcz", "sztorm", "snieg", "mroz", "mgla", "upal"].includes(String(o.pogoda)) ? (o.pogoda as KodPogody) : undefined;
  const a = atmosferaMeczu({ poziom: o.poziom, pojemnosc: poj, widzow: o.widzow, uefa: o.uefa, derby: o.derby });
  return {
    klucz: o.klucz ?? `fp:${o.dysc}:${o.gospodarz}:${o.nazwaHali ?? ""}`, pojemnosc: poj, poziom: o.poziom, zadaszenie: fut ? "pelne" : "brak",
    konstrukcja: fut ? undefined : "modulowa", nazwaKlubu: o.gospodarz, gospodarz: o.gospodarz, gosc: o.gosc, widzow: o.widzow,
    sedzia: o.sedzia ?? `sedziaFP:${o.dysc}:${o.gospodarz}:${o.gosc}`, mlyn: false /* KS5: hala i plaża bez młyna i bębnów */, zapal: a.zapal, emocja: a.emocja,
    ...(fut ? { hala: o.hala ?? {} } : { plaza: { morze: o.morze }, pogoda: kp }),
  };
}

/** Dźwięki jednej minuty meczu (wołać po krokMinuty). `czasMs` — ile trwa minuta na ekranie. */
export function dzwiekMinuty(s: StanGry, m: MeczLive, czasMs: number, o: { boisko: boolean; pozniej: (f: () => void, ms: number) => void }) {
  if (!dzwiekMeczu.aktywny) return;
  dzwiekMeczu.ustawMinute(m.min);
  const sek = m.sekwencja ?? [], los = new Los(`${m.dom.klubId}|${m.min}|${m.polowa}|${m.gd}:${m.gg}`);
  const krok = sek.length > 1 ? Math.min(900, (czasMs * 0.85) / (sek.length - 1)) : 0;
  const pan = (x: number) => Math.max(-0.9, Math.min(0.9, (x - 50) / 55));
  const domZaw = new Set([...m.dom.naBoisku, ...m.dom.zagrali]);
  const nazw = (id?: string) => (id && s.zawodnicy[id]?.nazwisko) || "";
  let napiecie = 0.15;
  // łatka 1.8: gdy widok 3D nadaje zdarzenia, reakcje na akcje grają w chwili zdarzenia 3D (dzwiek/most3d) — tu tylko tło
  const z3d = !o.boisko && zdarzenia3DZywe();
  const wynik = m.gd - m.gg, ak = (r: Parameters<typeof dzwiekMeczu.akcja>[0], nasi: boolean) => { if (!z3d) dzwiekMeczu.akcja(r, { nasi, wynik, min: m.min, derby: !!m.bezp?.derby }); };
  const STRZALY = new Set(["strzal", "obrona", "slupek", "gol"]);
  sek.forEach((p, i) => {
    const t = i * krok, x = pan(p.x), blisko = Math.abs(p.x - 50) / 50;
    napiecie = Math.max(napiecie, blisko > 0.6 ? (blisko - 0.6) * 2 : 0);
    const z = p.zdarzenie, poKarnym = sek[i - 1]?.zdarzenie === "karny", nasi = p.x > 50;
    o.pozniej(() => {
      // okazja: piłka tuż przed strzałem pod bramką — trybuny się podrywają („uuu” / „ooo”)
      if (i > 0 && !z && STRZALY.has(sek[i + 1]?.zdarzenie ?? "") && Math.abs(p.x - 50) > 30) ak("okazja", nasi);
      if (o.boisko) {
        if (i > 0 && (!z || z === "aut")) dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: (p.h ?? 0) > 1.6 ? "glowka" : los.szansa(0.15) ? "wybicie" : "podanie", sila: 0.35 + los.f() * 0.4, x, odleglosc: 18 + los.f() * 20 });
        if ((p.hk ?? 0) > 1 && !z && los.szansa(0.5)) o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "murawa", sila: 0.4, x }), krok * 0.6);
        // wołanie o piłkę: zawodnik (głos z DNA) woła nazwisko kolegi z piłką lub krótkie „graj!”
        if (i > 0 && !z && los.szansa(0.12)) dzwiekMeczu.zdarzenie("okrzykZawodnika", { klucz: sek[i + 1]?.nosnik ?? p.nosnik, tekst: los.szansa(0.4) && nazw(p.nosnik) ? nazw(p.nosnik) : undefined, x });
      }
      switch (z) {
        case "strzal": if (o.boisko) dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 0.9 + los.f() * 0.3, x }); if (!poKarnym) o.pozniej(() => ak("strzalObok", nasi), 450); break;
        case "obrona": if (o.boisko) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 1, x }); o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "rekawice", sila: 0.9, x, odleglosc: 45 }), 260); } if (!poKarnym) o.pozniej(() => ak("obrona", nasi), 300); break;
        case "slupek": if (o.boisko) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 1, x }); o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: los.szansa(0.3) ? "poprzeczka" : "slupek", sila: 1, x, odleglosc: 45 }), 280); } o.pozniej(() => ak("slupek", nasi), 450); break;
        case "gol": if (o.boisko) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 1.1, x }); o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "siatka", sila: 1, x, odleglosc: 45 }), 300); } break;
        case "faul": ak("faul", !!p.nosnik && domZaw.has(p.nosnik)); break; // fauluje gość → gwizdy; gwizdek przeciw nam → pomruk
        case "spalony": if (!z3d) dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "krotki" }); break;
        case "rozny": ak("rozny", nasi); break;
        case "wolny": if (!z3d) dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "krotki" }); break;
        case "karny": ak("karny", nasi); o.pozniej(() => ak("karnyStrzal", nasi), krok * 0.45); break; // gwizdek, wrzawa, potem cisza przed strzałem
      }
    }, t);
  });
  if (o.boisko && los.szansa(0.08)) o.pozniej(() => dzwiekMeczu.zdarzenie("okrzykTrenera", { klucz: `trener:${m.moja === "dom" ? m.dom.klubId : m.gosc.klubId}`, x: -0.6 }), los.f() * czasMs);
  const w = m.wazne, tKon = Math.max(0, (sek.length - 1) * krok);
  if (w) o.pozniej(() => {
    switch (w.typ) {
      case "gol": if (!z3d) { ak("gol", w.strona === "dom"); dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "krotki" }); } break;
      case "przerwa": ak("przerwa", true); break;
      case "koniec": ak("koniec", true); break;
      case "czerwona": ak("czerwona", w.strona === "dom"); break;
      case "uraz": dzwiekMeczu.akcja("kontuzja", { nasi: w.strona === "dom", wynik, min: m.min }); break; // 3D nie nadaje kontuzji
      case "var": if (/nieuznan|anulowan/i.test(w.tekst)) dzwiekMeczu.akcja("nieuznany", { nasi: w.strona === "dom", wynik, min: m.min }); break; // radość ucięta, gwizdy na sędziego
      case "karny": if (/obronion|zmarnowan/i.test(w.tekst)) ak("karnyPudlo", w.strona === "dom"); else dzwiekMeczu.zdarzenie("uuu"); break;
    }
  }, tKon + 200);
  // emocja trybun: wynik gospodarzy, napięcie pod bramką, końcówka
  const roznica = m.gd - m.gg, koncowka = m.min >= 80 ? 0.15 : 0;
  dzwiekMeczu.napiecie(Math.min(1, napiecie * 0.6 + koncowka + (roznica === 0 ? 0.1 : roznica > 0 ? 0.05 : -0.05)));
  // komentarz kibicowski z przyśpiewką/bębnem → doping młyna
  if (m.komentarz.slice(0, 3).some((c) => c.typ === "kibice" && /🎵|🥁|📣/u.test(c.tekst))) dzwiekMeczu.zdarzenie("doping");
}
