// Skład zespołu sędziowskiego w meczu 3D — z istniejących modułów, bez dublowania reguł:
// • osoby i skład wg szczebla: generatorSedziow/obsada (sedziaNaZywo → obsada.sklad: Konwencja Sędziowska PZPN zał. 5/6);
// • VAR i zachowanie asystentów przy spalonym — DOKŁADNIE jak w szybkim silniku (meczNaZywo: m.var; ocenSpalonego z
//   obsada „var” / „klubowy” / „asystent” wg bledySpalonegoMeczu — obsada TEGO meczu) — jeden organizm: w 3D widać tę samą obsadę, która decyduje w silniku.
import { bledySpalonegoMeczu, sedziaNaZywo, varMeczu } from "../generatorSedziow/obsada";
import type { MeczLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import type { ZespolSedziow3D } from "./typy";

const nazwa = (o?: { imie: string; nazwisko: string }) => (o ? `${o.imie} ${o.nazwisko}` : undefined);

/** Zespół sędziowski meczu na żywo. `stronaLawek` — po której stronie (z) rdzeń stawia ławki (domyślnie +1). */
export function zespolSedziowski3D(s: StanGry, m: MeczLive, opcje: { stronaLawek?: 1 | -1 } = {}): ZespolSedziow3D {
  let ob: ReturnType<typeof sedziaNaZywo>["obsada"] | undefined;
  try { ob = sedziaNaZywo(s, m).obsada; } catch { ob = undefined; }
  // ta sama reguła, co w silniku (meczNaZywo, ocena spalonego): bez VAR i z „samym sędzią” → asystenci klubowi
  const klubowi = !m.var && !!bledySpalonegoMeczu(s, m);
  const techniczny = !!(ob?.sklad?.techniczny && ob.techniczny);
  return {
    asystenci: klubowi ? "klubowi" : "zwiazkowi",
    techniczny,
    var: !!m.var,
    avar: !!m.var,
    glt: false,
    stronaLawek: opcje.stronaLawek ?? 1,
    osoby: {
      S: nazwa(ob?.glowny),
      ...(klubowi ? {} : { A1: nazwa(ob?.asystenci[0]), A2: nazwa(ob?.asystenci[1]) }),
      ...(techniczny ? { T: nazwa(ob?.techniczny) } : {}),
      ...(m.var ? { VAR: nazwa(ob?.varSedzia), AVAR: nazwa(ob?.avarSedzia) } : {}),
    },
    zrodlo: ob?.sklad?.zrodlo ?? "",
  };
}

/** Role obecne na boisku (VAR/AVAR są w centrum VAR). */
export function roleNaBoisku(z: ZespolSedziow3D): ("S" | "A1" | "A2" | "T")[] {
  return z.techniczny ? ["S", "A1", "A2", "T"] : ["S", "A1", "A2"];
}

/** Rozbieżność obsady (osoby z generatora) z zachowaniem silnika — do raportu / parytetu. null = zgodne. */
export function rozbieznoscObsady(s: StanGry, m: MeczLive): string | null {
  let ob; try { ob = sedziaNaZywo(s, m).obsada; } catch { return null; }
  const klubowiSilnik = !m.var && !!bledySpalonegoMeczu(s, m);
  if (!m.var && ob.spoleczni !== klubowiSilnik) return `obsada.spoleczni=${ob.spoleczni}, silnik=${klubowiSilnik}`;
  if (!!ob.sklad.var !== !!m.var || m.var !== varMeczu(s, m.dom.klubId, m.gosc.klubId, m.puchar?.nazwa)) return `obsada.sklad.var=${ob.sklad.var}, silnik m.var=${m.var} (poziom ${m.poziom})`;
  return null;
}
