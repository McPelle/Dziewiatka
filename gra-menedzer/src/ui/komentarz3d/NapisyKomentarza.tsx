// Komentarz meczu 3D na ekranie (łatka 1.8): komentator słucha szyny zdarzeń widoku 3D (three/zdarzenia3d) — napis pojawia
// się w tej samej klatce co strzał, parada czy gol; głos (gdy włączony) idzie przez kolejkę bez nakładania się.
// Nakładka siedzi w Mecz3D — każdy mecz 3D (kariera menedżera, powtórka skrótu bez komentarza, w przyszłości zawodnik)
// komentuje ten sam moduł.
// K2: profil transmisji (styl, atmosfera, oprawa) wg rodzaju meczu i szczebla z nazwy ligi (duet/profile, duet/szczebel).
// K1: na każdym meczu DUET (sprawozdawca + ekspert, duet/przydzial). Napis pokazuje, kto mówi (nazwisko i kolor roli).
import { useEffect, useRef, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { sluchajZdarzen3D, type Strona } from "../three/zdarzenia3d";
import { glosMeczu } from "./glosKomentatora";
import { Komentator, type KontekstKomentarza, type Wypowiedz } from "./komentator";
import { hasz } from "./bezPowtorzen";
import { komentarzGlos, komentarzNapisy, subskrybujKomentarz, trybKomentarza } from "./ustawienia";
import { rundaPP, skladObsady } from "../../engine/generatorSedziow/zasady";
import { szczebelLigi } from "../../engine/obsadaSedziowska";
import { duetMeczu, duetMeczuSwiata, faktyKadry, faktyMeczu, hitMeczu, pamiecDuetu, rodzajZMeczu, zapamietajMecz } from "./duet";
import { tabelaLigi } from "../../engine/swiat";
import { skutekZoltejLigowej } from "../../engine/przepisyPzpn/kartki";
import { wieczorPowitania } from "./poraPowitania";
import { wojKlubu } from "../../engine/regiony";
import { useTrwaPrzedmecz } from "../mecz3d/przedmecz/flaga"; // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)

/** Kolor oznaczenia mówiącego: sprawozdawca złoty, ekspert błękitny (napis i lewa krawędź). */
const KOLOR_MOWCY = { sprawozdawca: "#f2c14e", ekspert: "#7cc7ff" } as const;

export interface OpcjeKomentarza { widzow: number; pojemnosc: number; derby?: boolean; uefa?: boolean;
  /** 2.1.27: pora sceny (noc || wieczór — warunki meczu) → „Dobry wieczór” / „Dzień dobry”; brak → poraPowitania (warunki meczu na żywo) */
  wieczor?: boolean }

const CZAS_NAPISU = (w: Wypowiedz) => Math.min(6500, 2200 + w.tekst.length * 55 + (w.prio >= 9 ? 1200 : 0));

/** 2.1.23 (hala i plaża): komentarz meczu, którego drużyny nie są klubami świata gry — kontekst (duet z puli świata, osoby, drużyny)
 *  składa wywołujący (ui/futsalPlaza/komentarzFP); `klucz` — nowy mecz; `podlacz` dostaje komentatora (zdarzenia spoza szyny 3D:
 *  przerwa na żądanie, faule akumulowane z silnika hali) i zwraca odpięcie. Reszta (napisy, głos, szyna zdarzeń 3D) — bez zmian. */
export interface KomentarzWlasny { kontekst: KontekstKomentarza; klucz: string; podlacz?: (k: Komentator) => (() => void) | void }

export function NapisyKomentarza({ s, m, o, wlaczony = true, wlasny }: { s: StanGry; m?: MeczLive; o: OpcjeKomentarza; wlaczony?: boolean; wlasny?: KomentarzWlasny }) {
  const [tryb, setTryb] = useState(trybKomentarza());
  const { height: wys } = useWindowDimensions();
  const cisza = useTrwaPrzedmecz(); // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)
  const [linie, setLinie] = useState<{ w: Wypowiedz; id: number; do: number }[]>([]);
  const nr = useRef(0);
  useEffect(() => subskrybujKomentarz(() => { setTryb(trybKomentarza()); if (!komentarzGlos()) glosMeczu.zatrzymaj(); }), []);
  useEffect(() => {
    if (!wlaczony || tryb === "wyl") return;
    const wyjscie = (w: Wypowiedz) => {
      try { const d = (window as unknown as { __komentarz3d?: { wypowiedzi: string[] } }).__komentarz3d; if (d) { d.wypowiedzi.push(`${Math.round(w.t / 100) / 10}s p${w.prio} ${w.osoba?.nazwisko ?? ""}: ${w.tekst}`); if (d.wypowiedzi.length > 200) d.wypowiedzi.shift(); } } catch { /* */ }
      if (komentarzGlos()) glosMeczu.powiedz(w);
      if (komentarzNapisy()) { const id = ++nr.current; setLinie((l) => [...l.slice(-1), { w, id, do: performance.now() + CZAS_NAPISU(w) }]); }
    };
    const uruchom = (k: Komentator, podlacz?: KomentarzWlasny["podlacz"]) => {
      const diag = { zdarzenia: 0, wypowiedzi: [] as string[], statystyka: k.statystyka, duet: [k.duet.sprawozdawca, k.duet.ekspert].map((x) => `${x.rola}: ${x.imie} ${x.nazwisko}`) }; // diagnostyka (testery na buildzie): window.__komentarz3d
      try { const w = window as unknown as { __komentarz3d?: { instancje: number } & typeof diag }; w.__komentarz3d = { ...diag, instancje: (w.__komentarz3d?.instancje ?? 0) + 1 }; } catch { /* */ }
      if (komentarzGlos()) glosMeczu.przygotujMecz(); // K12: rozgrzanie głosów gry i tryb wg szybkości urządzenia
      const odp = sluchajZdarzen3D((z, t) => { k.przyjmij(z, t); try { const d = (window as unknown as { __komentarz3d: typeof diag }).__komentarz3d; d.zdarzenia++; } catch { /* */ } });
      const zegar = setInterval(() => { const t = performance.now(); k.tik(t); setLinie((l) => (l.some((x) => x.do < t) ? l.filter((x) => x.do >= t) : l)); }, 250);
      let odpZew: (() => void) | void; try { odpZew = podlacz?.(k); } catch { /* */ }
      return () => { odp(); clearInterval(zegar); glosMeczu.zatrzymaj(); try { odpZew?.(); } catch { /* */ } };
    };
    if (wlasny) return uruchom(new Komentator(wlasny.kontekst, wyjscie), wlasny.podlacz);
    if (!m) return;
    const strona = (id: string): Strona | undefined => ([...m.dom.naBoisku, ...m.dom.lawka, ...m.dom.zagrali].includes(id) ? "dom" : [...m.gosc.naBoisku, ...m.gosc.lawka, ...m.gosc.zagrali].includes(id) ? "gosc" : undefined);
    const kD = s.kluby[m.dom.klubId];
    // K2: rodzaj meczu z danych meczu (kadra, UEFA, puchar centralny/wojewódzki, młodzież, sparing) i szczebel z nazwy ligi gospodarza
    const rodzaj = rodzajZMeczu({ dom: m.dom.klubId, gosc: m.gosc.klubId, puchar: m.puchar?.nazwa, uefa: o.uefa, nazwyDruzyn: [kD?.nazwa ?? "", s.kluby[m.gosc.klubId]?.nazwa ?? ""] });
    const ligaD = s.ligi.find((l) => l.kluby.includes(m.dom.klubId));
    // K5: hit kolejki z tabeli silnika (mecz ligowy dwóch drużyn tej samej ligi), derby z danych meczu (jak oprawa 3D)
    const hit = (() => { try { return !m.puchar && !o.uefa && !!ligaD && ligaD.kluby.includes(m.gosc.klubId) && hitMeczu(tabelaLigi(s, ligaD), m.dom.klubId, m.gosc.klubId); } catch { return false; } })();
    const mp = {
      dom: m.dom.klubId, gosc: m.gosc.klubId, poziom: m.poziom ?? 5, ...rodzaj, derby: !!o.derby, hit,
      liga: ligaD?.nazwa, rezerwy: !!kD?.rezerwaDla, woj: kD ? wojKlubu(kD) : undefined,
    };
    // K3/K4: duet z puli świata zapisanej w stanie gry (s.komentatorzy); awaryjnie (uszkodzony stan) — osoby z klucza meczu
    let duet; try { duet = duetMeczuSwiata(s, mp); } catch { duet = duetMeczu(mp); }
    const pm = (() => { try { return pamiecDuetu(s, duet, m.dom.klubId, m.gosc.klubId); } catch { return undefined; } })();
    const bk = duet.ekspert.byly?.klubId;
    const pamiec = pm ? {
      poprzedni: pm.poprzedni && (() => { const [a, b] = pm.poprzedni.w.split(":").map(Number); return pm.poprzedni.d === m.dom.klubId ? { gd: a, gg: b } : { gd: b, gg: a }; })(),
      meczeGospodarza: pm.meczeGospodarza, typy: pm.typy, bylyKlub: bk === m.dom.klubId ? ("dom" as const) : bk === m.gosc.klubId ? ("gosc" as const) : undefined,
    } : undefined;
    const sezonMeczu = s.sezon;
    // K7: kontekst z danych gry (tabela, forma, serie, rewanż, nowi, kariera gracza, taktyka) — stan przed meczem
    // reprezentacje: fakty ze stanu kadr (rozgrywki, tabela grupy, stawka, debiuty, jubileusze, kapitan, dwumecz)
    const kadra = (() => { try {
      if (rodzaj.rozgrywki !== "kadra") return undefined;
      const pl = m.dom.klubId === "kadra-pl" ? "dom" as const : "gosc" as const, ryw = s.kluby[pl === "dom" ? m.gosc.klubId : m.dom.klubId]?.nazwa;
      return ryw ? faktyKadry(s, ryw, pl) : undefined;
    } catch { return undefined; } })();
    const fakty = rodzaj.rozgrywki === "kadra" ? kadra?.fakty : (() => { try { return faktyMeczu(s, m.dom.klubId, m.gosc.klubId, { puchar: !!m.puchar || !!o.uefa }); } catch { return undefined; } })();
    // kadra: runda i rozgrywki mówią fakty kadry; z pucharu zostaje tylko dwumecz (1. mecz / rewanż z bilansem z kalendarza kadr)
    const pucharK = rodzaj.rozgrywki === "kadra"
      ? (kadra?.dwumecz && m.puchar ? { nazwa: m.puchar.nazwa, dogrywka: m.puchar.dogrywka, remis: kadra.dwumecz.pierwszy, bilans: kadra.dwumecz.bilans ?? m.puchar.bilans } : undefined)
      : m.puchar ? { nazwa: m.puchar.nazwa, dogrywka: m.puchar.dogrywka, remis: m.puchar.remis, bilans: m.puchar.bilans } : undefined;
    // K8/K9: VAR wg składu obsady (generatorSedziow/zasady — Konwencja Sędziowska PZPN zał. 6): liga wg szczebla, Puchar Polski wg rundy
    const varMeczu = (() => { try {
      if (o.uefa || rodzaj.rozgrywki === "kadra") return undefined; // UEFA i kadra: bez twierdzeń (brak źródła w danych gry)
      const pn = m.puchar?.nazwa, pp = pn ? (/STS Puchar Polski|Superpuchar Polski/i.test(pn) ? "polski" as const : /Puchar Polski \(ZPN\)|wojewódzk/i.test(pn) ? "woj" as const : undefined) : undefined;
      if (pn && !pp) return undefined;
      return skladObsady(szczebelLigi(ligaD?.nazwa ?? "", m.poziom ?? 5), pp, pp === "polski" ? rundaPP(pn) : undefined).var;
    } catch { return undefined; } })();
    // K8: akumulacja żółtych — tylko mecz ligowy ligi gracza (z jego klubem; bez pucharu/sparingu, UEFA, kadry, młodzieży): ewidencja
    // ligowa silnika (przepisyPzpn/kartki: skutekZoltejLigowej, z.kartki sprzed meczu — mecz na żywo rozlicza kartki po gwizdku)
    const ligaGracza = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
    const ligowy = !m.puchar && !m.juniorzy && !o.uefa && rodzaj.rozgrywki === "liga" && !rodzaj.mlodziez && !!ligaD && ligaD === ligaGracza && ligaD.kluby.includes(m.gosc.klubId)
      && (m.dom.klubId === s.mojKlub || m.gosc.klubId === s.mojKlub);
    const zolteSezonu = ligowy ? (id: string) => (m.kartki.filter((x) => x.id === id && x.typ === "zolta").length <= 1 ? skutekZoltejLigowej(s, id) : null) : undefined;
    const k = new Komentator({ duet, pamiec, fakty, var: varMeczu, puchar: pucharK, zolteSezonu, wieczor: wieczorPowitania(s, m, o.wieczor),
      naKoniec: (w) => { try { zapamietajMecz(s, duet, { s: sezonMeczu, d: m.dom.klubId, g: m.gosc.klubId, w: `${w.gd}:${w.gg}`, ...(w.typ ? { typ: w.typ, ok: !!w.ok } : {}) }); } catch { /* */ } },
      osoba: (id) => { const z = s.zawodnicy[id], sd = strona(id); return z && sd ? { imie: z.imie, nazwisko: z.nazwisko || z.imie, kraj: z.kraj, strona: sd, bramkarz: z.poz === "BR" } : undefined; },
      bramkarz: (sd) => m[sd].naBoisku.find((id) => s.zawodnicy[id]?.poz === "BR"),
      druzyny: { dom: s.kluby[m.dom.klubId]?.nazwa ?? "Gospodarze", gosc: s.kluby[m.gosc.klubId]?.nazwa ?? "Goście" },
      poziom: m.poziom ?? 5, widzow: o.widzow, pojemnosc: o.pojemnosc, uefa: o.uefa, derby: o.derby, liniowi: (m.poziom ?? 5) <= 6,
      ziarno: hasz(`${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}`), gd: m.gd, gg: m.gg, min: m.min, polowa: m.polowa,
    }, wyjscie);
    return uruchom(k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, wlasny?.klucz, wlaczony, tryb === "wyl"]);
  if (!wlaczony || cisza || !komentarzNapisy(tryb) || !linie.length) return null;
  // 2.1.27 (zgłoszenie z 2.1.26: dwa duże pasy zasłaniały środek boiska na telefonie poziomo): na niskim ekranie (telefon
  // poziomo, wysokość < 520 px) — tylko bieżące zdanie, mniejsza czcionka, przy dolnej krawędzi pola napisów (nad mini-mapą,
  // między padem a przyciskami akcji — pole napisów zostawia po 22% z boków), z dala od koła środkowego
  const niski = wys < 520;
  const widoczne = niski ? linie.slice(-1) : linie;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: niski ? 0 : "16%", alignItems: "center", paddingHorizontal: niski ? 4 : 12 }}>
      {widoczne.map(({ w, id }, i) => {
        const wazne = w.prio >= 7, stare = i < widoczne.length - 1, kolor = KOLOR_MOWCY[w.mowca ?? "sprawozdawca"];
        return (
          <View key={id} style={{ maxWidth: niski ? "100%" : "92%", marginTop: niski ? 0 : 4, paddingHorizontal: niski ? 7 : 10, paddingVertical: niski ? 2 : 4, borderRadius: 6, backgroundColor: wazne ? "rgba(8,14,28,0.78)" : "rgba(8,14,28,0.58)", borderLeftWidth: niski ? 2 : 3, borderLeftColor: kolor, opacity: stare ? 0.55 : 1 }}>
            <Text style={{ color: "#fff", fontSize: niski ? (wazne ? 12 : 11) : wazne ? 15 : 13.5, fontWeight: wazne ? "800" : "600", textAlign: "center", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 2 }} numberOfLines={niski ? 1 : 2}>
              {w.osoba ? <Text style={{ color: kolor, fontWeight: "800", fontSize: niski ? 10.5 : 12 }}>{w.osoba.nazwisko}: </Text> : null}{w.tekst}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
