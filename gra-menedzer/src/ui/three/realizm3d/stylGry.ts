// Styl gry zawodnika widoczny w 3D — z umiejętności szczegółowych (engine/umiejetnosci: dryb, podK/podD, wizja, sila, szyb, zwin…),
// nie z losu: drybler prowadzi piłkę blisko nogi, drobnym krokiem i częściej zwodzi; rozgrywający rozgląda się przed przyjęciem
// („skanowanie” — głowa w obie strony), siłowy biega cięższym, szerszym krokiem, pochylony, i wygrywa przepychanki (separacja);
// szybkościowiec — wysokie kolana, mocny wymach rąk. Bramkarz: charakter z gry na przedpolu, sam na sam i ekscentryczności
// (wychodzący — „libero” daleko od bramki, liniowy — trzyma się linii). Czysty moduł (bez three.js) — testowalny w CLI.
import type { Zawodnik } from "../../../engine/types";
import { um } from "../../../engine/umiejetnosci";
import type { StylOsoby } from "../pilkarzModel";

export type TypStylu = "drybler" | "rozgrywajacy" | "silowy" | "szybkosciowiec" | "egzekutor" | "destruktor" | "uniwersalny";

export interface StylGry3D {
  typ: TypStylu; etykieta: string;
  /** szansa zwodu na starcie prowadzenia piłki 0..1 */ zwod: number;
  /** odległość piłki przy prowadzeniu (mnożnik; drybler < 1 — piłka „przyklejona”) */ dotyk: number;
  /** częstotliwość dotknięć piłki (mnożnik) */ rytm: number;
  /** skanowanie boiska przed przyjęciem 0..1 (rozgrywający) */ skan: number;
  /** waga w przepychankach (separacja postaci; siłowy > 1) */ masa: number;
}

export interface CharakterBramkarza {
  typ: "wychodzacy" | "liniowy" | "zrownowazony"; etykieta: string;
  /** jak daleko od linii (m) staje przy piłce na połowie rywala */ wyjscie: number;
  /** skłonność do wyjść do piłek za obronę / dośrodkowań 0..1 */ przedpole: number;
  /** dyryguje obroną (gesty przy stałych fragmentach) 0..1 */ komunikacja: number;
}

const ETYKIETY: Record<TypStylu, string> = {
  drybler: "drybler", rozgrywajacy: "rozgrywający", silowy: "siłowy", szybkosciowiec: "szybkościowiec", egzekutor: "egzekutor", destruktor: "destruktor", uniwersalny: "uniwersalny",
};

/** Styl gry z umiejętności (deterministyczny: te same umiejętności → ten sam styl). Bramkarz — „uniwersalny” (patrz charakterBramkarza). */
export function stylGry(z: Zawodnik | undefined): StylGry3D {
  if (!z || z.poz === "BR") return { typ: "uniwersalny", etykieta: ETYKIETY.uniwersalny, zwod: 0.25, dotyk: 1, rytm: 1, skan: 0.2, masa: 1 };
  const u = (k: Parameters<typeof um>[1]) => um(z, k);
  const sr = (u("dryb") + u("podK") + u("podD") + u("sila") + u("szyb") + u("wyk") + u("odb")) / 7;
  // przewaga cechy nad średnią zawodnika — styl wynika z profilu, nie z poziomu (w B-klasie też jest drybler)
  const w = {
    drybler: (u("dryb") * 0.5 + u("zwin") * 0.25 + u("tech") * 0.25) - sr,
    rozgrywajacy: (u("podK") * 0.3 + u("podD") * 0.2 + u("wizja") * 0.3 + u("dec") * 0.2) - sr,
    silowy: (u("sila") * 0.6 + u("rown") * 0.2 + u("agr") * 0.2) - sr,
    szybkosciowiec: (u("szyb") * 0.6 + u("przysp") * 0.4) - sr,
    egzekutor: (u("wyk") * 0.6 + u("bezP") * 0.4) - sr,
    destruktor: (u("odb") * 0.5 + u("kryc") * 0.3 + u("agr") * 0.2) - sr,
  };
  let typ: TypStylu = "uniwersalny", naj = 7; // wyraźna przewaga (≥ 7 pkt — ok. 1/3 zawodników bez wyrazistego stylu), inaczej uniwersalny
  for (const [k, v] of Object.entries(w) as [TypStylu, number][]) if (v > naj) { naj = v; typ = k; }
  const k01 = (v: number) => Math.max(0, Math.min(1, (v - 30) / 60));
  const dry = k01(u("dryb")), sil = k01(u("sila"));
  return {
    typ, etykieta: ETYKIETY[typ],
    zwod: Math.min(0.75, 0.12 + dry * 0.45 + (typ === "drybler" ? 0.15 : 0)),
    dotyk: typ === "drybler" ? 0.72 : typ === "silowy" ? 1.15 : typ === "szybkosciowiec" ? 1.3 : 1 - dry * 0.15,
    rytm: typ === "drybler" ? 1.45 : typ === "szybkosciowiec" ? 0.8 : 1,
    skan: Math.min(1, k01(u("wizja")) * 0.6 + (typ === "rozgrywajacy" ? 0.4 : 0)),
    masa: 0.85 + sil * 0.35 + (typ === "silowy" ? 0.15 : 0),
  };
}

/** Postawa i krok wg stylu: korekta StylOsoby (DNA) — drybler drobniejszy, szybszy krok i niżej, siłowy cięższy i szerszy,
 *  szybkościowiec dłuższy krok i mocny wymach, rozgrywający częściej rozgląda się w staniu. Zwraca NOWY obiekt. */
export function postawaStylu(st: StylOsoby, sg: StylGry3D): StylOsoby {
  switch (sg.typ) {
    case "drybler": return { ...st, krok: st.krok * 0.9, tempo: st.tempo * 1.08, pochylBieg: st.pochylBieg + 0.03, wymach: st.wymach * 1.05 };
    case "silowy": return { ...st, krok: st.krok * 1.05, tempo: st.tempo * 0.95, garb: st.garb + 0.04, pochylBieg: st.pochylBieg + 0.02, bioda: st.bioda * 0.8, skretBarkow: st.skretBarkow * 1.25 };
    case "szybkosciowiec": return { ...st, krok: st.krok * 1.1, wymach: st.wymach * 1.18, pochylBieg: st.pochylBieg + 0.025 };
    case "rozgrywajacy": return { ...st, rozgl: Math.max(st.rozgl, 0.18), glowaX: st.glowaX - 0.03 };
    case "destruktor": return { ...st, garb: st.garb + 0.02, rozgl: Math.max(st.rozgl, 0.1) };
    default: return st;
  }
}

/** Charakter bramkarza z umiejętności: gra na przedpolu („przed”), sam na sam („jeden”), ekscentryczność, komunikacja, szybkość. */
export function charakterBramkarza(z: Zawodnik | undefined): CharakterBramkarza {
  if (!z) return { typ: "zrownowazony", etykieta: "zrównoważony", wyjscie: 9, przedpole: 0.4, komunikacja: 0.5 };
  const przed = um(z, "przed"), jeden = um(z, "jeden"), eks = um(z, "ekscen"), kom = um(z, "kom"), szyb = um(z, "szyb"), ref = um(z, "ref");
  const wych = przed * 0.35 + jeden * 0.25 + eks * 0.25 + szyb * 0.15, lin = ref * 0.6 + (100 - eks) * 0.4;
  // różnica względem typowego bramkarza (refleks u bramkarzy jest z natury wyższy niż ekscentryczność — średnio ok. −16 pkt)
  const r = wych - lin + 16;
  const typ = r > 6 ? "wychodzacy" : r < -6 ? "liniowy" : "zrownowazony";
  const wyjscie = typ === "wychodzacy" ? 14 + (eks / 100) * 8 : typ === "liniowy" ? 5 : 9;
  return { typ, etykieta: typ === "wychodzacy" ? "wychodzący (gra na przedpolu)" : typ === "liniowy" ? "bramkarz z linii" : "zrównoważony",
    wyjscie, przedpole: Math.max(0, Math.min(1, (przed - 35) / 55)), komunikacja: Math.max(0, Math.min(1, (kom - 30) / 60)) };
}
