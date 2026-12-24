// 2.1.22 (sesja 2): ekran wczytywania przed startem kariery i meczu — rozgrzewka silnika portretów (pierwszy render
// kompiluje shadery skóry i włosów: ok. 1 s pracy wątku na słabym telefonie, wcześniej trafiało to na pierwszy ekran gry
// jako zacięcie) i pobranie kawałka JS sceny meczu 3D. Najdłużej LIMIT_MS — po nim gra rusza, reszta kończy się w tle
// (wspólny planer: ui/magazyn/planer). Postęp na wspólnym pasku pobierania (PasekPobierania).
// Diagnostyka: window.__dzRozgrzewka (czas, ile zadań skończonych, czy przerwał limit).
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import type { StanGry } from "../../engine/types";
import { dnaZawodnika, portretGotowy, sluchajGotowychPortretow, TwarzZawodnika } from "../Twarz";
import { webglDostepny, zaladujTwarz3d } from "../leniwe/twarz3d";
import { PasekPobierania } from "./PasekPobierania";
import { TLO_OKNA_PELNEGO } from "../styl";

import { LIMIT_MS } from "./rozgrzewkaDane";
export { LIMIT_MS, portretyStartu } from "./rozgrzewkaDane";

/** Ukryte portrety (rozmiar 8 px, niewidoczne, bez dotyku) — silnik twarzy piecze je w tle; ten sam klucz pamięci co karty. */
export function WstepnePortrety({ s, ids }: { s: StanGry; ids: string[] }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, opacity: 0, overflow: "hidden" }}>
      {ids.map((id) => { const zz = s.zawodnicy[id]; return zz ? <TwarzZawodnika key={id} s={s} z={zz} rozmiar={8} /> : null; })}
    </View>
  );
}

/** Obietnica: na ekranie jest duże płótno WebGL sceny (np. meczu) i narysowało dwie klatki — budowa sceny i pierwsza
 *  kompilacja shaderów są już za nami (długie zadania wątku opóźniają klatki). Bez DOM (natywnie) — od razu. */
export function pierwszaKlatkaSceny(): Promise<void> {
  if (typeof document === "undefined" || typeof requestAnimationFrame === "undefined") return Promise.resolve();
  const jest = () => [...document.querySelectorAll("canvas")].some((c) => { const r = c.getBoundingClientRect(); return r.width * r.height > 200 * 150; });
  return new Promise((ok) => {
    const sprawdz = () => { if (jest()) requestAnimationFrame(() => requestAnimationFrame(() => ok())); else setTimeout(sprawdz, 50); };
    sprawdz();
  });
}

const diag: { ms: number; zadan: number; skonczonych: number; limit: boolean; kiedy: string } = { ms: 0, zadan: 0, skonczonych: 0, limit: false, kiedy: "" };
if (typeof window !== "undefined") (window as unknown as { __dzRozgrzewka: typeof diag }).__dzRozgrzewka = diag;

/** Pełnoekranowy ekran wczytywania: zadania (obietnice) + portrety podanych zawodników; koniec po wszystkim albo po limicie. */
export function EkranRozgrzewki({ s, ids, zadania = [], opis = "Przygotowuję grę…", limitMs = LIMIT_MS, kiedy, onGotowe }: {
  s: StanGry; ids: string[]; zadania?: (() => Promise<unknown>)[]; opis?: string; limitMs?: number; kiedy: string; onGotowe: () => void;
}) {
  const [postep, setPostep] = useState(0);
  const koniec = useRef(false);
  useEffect(() => {
    const t0 = Date.now();
    const z3d = webglDostepny();
    const lista = [...(z3d ? [() => zaladujTwarz3d()] : []), ...zadania];
    const dnaa = ids.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => dnaZawodnika(z!));
    const razem = lista.length + dnaa.length;
    let zadaniaGotowe = 0;
    const policz = () => zadaniaGotowe + dnaa.filter(portretGotowy).length;
    const zakoncz = (limit: boolean) => {
      if (koniec.current) return; koniec.current = true;
      Object.assign(diag, { ms: Date.now() - t0, zadan: razem, skonczonych: policz(), limit, kiedy });
      onGotowe();
    };
    const sprawdz = () => { const g = policz(); setPostep(razem ? g / razem : 1); if (g >= razem) zakoncz(false); };
    for (const f of lista) f().catch(() => undefined).then(() => { zadaniaGotowe++; sprawdz(); });
    const odp = sluchajGotowychPortretow(sprawdz);
    const t = setTimeout(() => zakoncz(true), limitMs);
    sprawdz();
    return () => { odp(); clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 80, backgroundColor: TLO_OKNA_PELNEGO, justifyContent: "center", paddingHorizontal: 24 }} accessibilityLabel="Wczytywanie">
      <WstepnePortrety s={s} ids={ids} />
      <View style={{ width: "100%", maxWidth: 480, alignSelf: "center" }}><PasekPobierania postep={postep} opis={opis} /></View>
    </View>
  );
}
