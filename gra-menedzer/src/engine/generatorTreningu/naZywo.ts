// Trening na żywo (TreningNaZywo.tsx): program głównej sesji boiskowej z generatora — nazwy i cele ćwiczeń,
// animacja 3D dla każdego bloku, pogoda i pora (wieczór → światła), miejsce zajęć i lista obecnych.
import type { Dzien } from "../dzien";
import { planTygodnia } from "../dzien";
import { kluczDnia } from "../planDnia";
import type { Cwiczenie } from "../treningLive";
import type { StanGry } from "../types";
import { generujDzien } from "./plan";
import type { DzienTreningu } from "./typy";

export interface SesjaNaZywo {
  bloki: Cwiczenie[]; nazwy: string[]; cele: string[]; minuty: number[];
  pogoda3D?: "slonce" | "deszcz" | "snieg" | "mgla"; noc: boolean;
  miejsce: string; godz: string; faza: string; obecni: string[]; plan: DzienTreningu;
}

export function sesjaNaZywo(s: StanGry, d: Dzien): SesjaNaZywo | null {
  const plan = generujDzien(s, d, planTygodnia(s), { wymus: true, live: kluczDnia(d.data) });
  const ses = [...plan.sesje].filter((x) => x.typ === "boisko" || x.typ === "sala").sort((a, b) => b.obc - a.obc)[0];
  if (!ses) return null;
  const bl = ses.bloki.filter((b) => b.anim && b.grupa !== "bramkarze");
  if (!bl.length) return null;
  const k = plan.pogoda.kod;
  const pod = ses.miejsce.kod === "sala" || ses.miejsce.kod === "hala";
  return {
    bloki: bl.map((b) => b.anim!), nazwy: bl.map((b) => b.nazwa), cele: bl.map((b) => b.cel), minuty: bl.map((b) => b.min),
    pogoda3D: pod ? undefined : k === "deszcz" || k === "ulewa" ? "deszcz" : k === "snieg" ? "snieg" : k === "mgla" ? "mgla" : k === "slonce" || k === "upal" ? "slonce" : undefined,
    noc: plan.ciemno, miejsce: ses.miejsce.nazwa, godz: ses.godz, faza: plan.faza, obecni: plan.obecni, plan,
  };
}
