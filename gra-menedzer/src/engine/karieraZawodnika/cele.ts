// Cele sezonu. Seniorzy: INDYWIDUALNY PLAN ROZWOJU ze wspólnego modułu (statystykiLigowe/plan.ts: propozycjeCelow, ustalPlan,
// postepPlanu; rozliczenie rozliczPlany w codziennym rytmie silnika — morale i relacja z trenerem jak u menedżera). Trener AI
// ustala plan z zawodnikiem na starcie sezonu. Akademia: wspólny plan liczy tylko ligę seniorów (agregaty L), więc juniorzy
// mają cele akademii poniżej (liga juniorów) — IPR juniorów w silniku: łatka 2.0.1.
import type { StanGry } from "../types";
import type { CelSezonu, RozliczenieCelu } from "./typy";
import { kzStan, mojZawodnik } from "./wspolne";
import { suma, wierszeSezonu } from "./statystyki";
import { WIEK_SENIORA } from "./przepisy";
import { odm } from "../losuj";
import { postepPlanu, propozycjeCelow, ustalPlan } from "../statystykiLigowe/plan";

export function noweCeleSezonu(s: StanGry): CelSezonu[] {
  const kz = kzStan(s); const z = mojZawodnik(s);
  const ileKol = (s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.terminarz.length ?? 30);
  if (kz.druzyna === "seniorzy") {
    ustalPlan(s, z, propozycjeCelow(s, z)); // rozmowa z trenerem AI: ten sam IPR co w karierze menedżera (maks. 3 cele)
    return (postepPlanu(s, z)?.cele ?? []).map(({ c }) => ({ id: c.r, rodzaj: "plan" as const, cel: c.cel, tekst: c.tekst }));
  }
  const cele: CelSezonu[] = [];
  const atak = z.poz === "NAP" ? 1 : z.poz === "POM" ? 0.45 : z.poz === "OBR" ? 0.12 : 0;
  cele.push({ id: "mecze", rodzaj: "mecze", cel: 12, tekst: "" });
  cele.push({ id: "xi", rodzaj: "xi", cel: 8, tekst: "" });
  if (z.wiek >= WIEK_SENIORA - 1) cele.push({ id: "debiut", rodzaj: "debiutSeniorzy", cel: 1, tekst: "" });
  if (atak >= 0.4) cele.push({ id: "gole", rodzaj: "gole", cel: Math.max(2, Math.round(10 * atak)), tekst: "" });
  else if (atak > 0) cele.push({ id: "asysty", rodzaj: "asysty", cel: 2, tekst: "" });
  cele.push({ id: "nota", rodzaj: "nota", cel: 6.5, tekst: "" });
  cele.push({ id: "ovr", rodzaj: "ovr", cel: Math.round((z.umiej + 3) * 10) / 10, start: z.umiej, tekst: "" });
  for (const c of cele) c.tekst = tekstCelu(c);
  return cele;
}

function tekstCelu(c: CelSezonu): string {
  switch (c.rodzaj) {
    case "mecze": return `Zagraj w co najmniej ${c.cel} meczach`;
    case "xi": return `Wyjdź w pierwszym składzie co najmniej ${c.cel} razy`;
    case "gole": return `Strzel co najmniej ${odm(c.cel, "gola", "gole", "goli")}`;
    case "asysty": return `Zanotuj co najmniej ${odm(c.cel, "asystę", "asysty", "asyst")}`;
    case "nota": return `Średnia not co najmniej ${String(c.cel).replace(".", ",")}`;
    case "debiutSeniorzy": return "Zadebiutuj w drużynie seniorów";
    case "ovr": return `Podnieś OVR do ${String(c.cel).replace(".", ",")}`;
    case "plan": return c.tekst;
  }
}

/** Postęp celów bieżącego sezonu (selektor dla ekranu). */
export function postepCelow(s: StanGry): RozliczenieCelu[] {
  const kz = kzStan(s); const z = mojZawodnik(s);
  if ((kz.cele ?? []).some((c) => c.rodzaj === "plan")) {
    const pp = postepPlanu(s, z);
    return (pp?.cele ?? []).map(({ c, ok, stan }) => ({ id: c.r, tekst: c.tekst, ok, stan }));
  }
  const t = suma(wierszeSezonu(s));
  return (kz.cele ?? []).map((c) => {
    let ok = false, stan = "";
    switch (c.rodzaj) {
      case "mecze": ok = t.mecze >= c.cel; stan = `${t.mecze}/${c.cel}`; break;
      case "xi": ok = t.wXI >= c.cel; stan = `${t.wXI}/${c.cel}`; break;
      case "gole": ok = t.gole >= c.cel; stan = `${t.gole}/${c.cel}`; break;
      case "asysty": ok = t.asysty >= c.cel; stan = `${t.asysty}/${c.cel}`; break;
      case "nota": ok = t.srNota != null && t.srNota >= c.cel; stan = t.srNota != null ? t.srNota.toFixed(2).replace(".", ",") : "—"; break;
      case "debiutSeniorzy": ok = !!kz.debiutSeniorzy; stan = ok ? kz.debiutSeniorzy!.data : "jeszcze nie"; break;
      case "ovr": ok = z.umiej >= c.cel; stan = z.umiej.toFixed(1).replace(".", ","); break;
    }
    return { id: c.id, tekst: c.tekst, ok, stan };
  });
}
