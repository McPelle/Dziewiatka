// P33 (audyt listy 150): plan trenera AI na wynik W MECZU — nie tylko nastawienie. Ten sam kształt co plan na wynik
// gracza / asystenta AUTO (`PlanTaktyczny`: nastawienie, formacja, od której minuty) plus pressing i instrukcje:
//   • przegrywamy (od `ofensywaOd` z charakteru trenera — dawny „trener goni wynik”): nastawienie ofensywne, pressing
//     wysoki, a trener elastyczny (tożsamość: elastyczność ≥ 0,55 — ten sam próg co ustawienie na faworyta) przestawia
//     drużynę na najbardziej ofensywne ustawienie repertuaru swojego stylu (starcie kształtów z ustawieniem rywala);
//   • prowadzimy (od `obronaOd` — dawny „trener broni wyniku”): nastawienie obronne, pressing niski, instrukcje
//     oszczędzające siły (dobór `dobierzInstrukcje` z opcją `oszczedzaj` — bez pressingu na sygnał), elastyczny trener
//     przechodzi na ustawienie kryzysowe z tożsamości („więcej asekuracji”).
// JEDEN mechanizm dla obu silników: `zastosujPlanyAI` zmienia nastawienie i formację drużyny (ZespolLive w meczu na żywo /
// tła, ten sam kształt obiektu w symulacji), a `mnoznikPlanuAI` daje efekt pressingu (taktyka.ts: efektPressingu — ta
// sama definicja co instrukcja gracza) i instrukcji (taktykaZespolu/plan: efektPlanu). Symulacja (mecz.ts) liczy to
// minuta po minucie w `przebiegGoli` (`planyAISym`), z tą samą odpowiedzią trenera rywala (P37: kontrTaktykaLive) —
// więc mecz symulowany, na żywo i w tle grają tym samym planem. Bez losowania (plan zależy od stanu przed meczem).
import type { Nastawienie, StanGry, Zawodnik } from "../types";
import { efektPressingu, NAST_MN, starcieKsztaltow } from "../taktyka";
import { FORMACJE } from "../mecz";
import { charakterTrenera } from "../generatorAkcji/trenerAI";
import { formacjeStylu, tozsamoscTrenera } from "../karuzelaTrenerska/tozsamosc";
import { dobierzInstrukcje } from "./instrukcje";
import { efektPlanu, jakoscKlubu, narzedziaKlubu, planZespolu } from "./plan";
import { kontrTaktykaLive } from "./hakiMeczu";

export interface PlanWynikuAI {
  nastawienie: Nastawienie; odMinuty: number; formacja?: string; pressing: "wysoki" | "niski";
  /** instrukcje oszczędzające siły (prowadzimy) */ oszczedzaj?: boolean;
  /** efekt pressingu i instrukcji: mnożnik własnych goli i goli rywala */ mn: { atak: number; przeciek: number };
}
export interface PlanyWynikuAI {
  prowadzimy: PlanWynikuAI; przegrywamy: PlanWynikuAI;
  /** aktywny plan i ustawienie sprzed niego (powrót przy zmianie wyniku) */ akt?: "prow" | "przeg"; baza?: { nastawienie: Nastawienie; formacja: string };
}
/** Drużyna w meczu (ZespolLive i jego odpowiednik w symulacji). */
export interface ZespolPlanuAI { klubId: string; naBoisku: string[]; formacja: string; nastawienie: Nastawienie; planyAI?: PlanyWynikuAI }

const xiZ = (s: StanGry, ids: string[]) => ids.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];

/** Plany trenera AI na wynik — raz na mecz, z wyjściowych składów i ustawień. */
export function planyNaWynikAI(s: StanGry, klubId: string, rywalId: string, xiIds: string[], rywalXiIds: string[], formacja: string, formacjaRywala: string): PlanyWynikuAI {
  const ch = charakterTrenera(s, klubId);
  let elast = 0, kryzys: string | undefined, repertuar: string[] = [];
  try { const t = tozsamoscTrenera(s, klubId); elast = t.elastycznosc; kryzys = t.kryzys; repertuar = formacjeStylu(t.styl); } catch { /* klub bez trenera — tylko nastawienie i pressing */ }
  const zmienia = elast >= 0.55;
  const fObr = zmienia && kryzys && FORMACJE[kryzys] && kryzys !== formacja ? kryzys : undefined;
  let fAt: string | undefined;
  if (zmienia) {
    const baza = starcieKsztaltow(formacja, formacjaRywala).atak;
    let best = baza;
    for (const f of repertuar) { if (!FORMACJE[f]) continue; const a = starcieKsztaltow(f, formacjaRywala).atak; if (a > best + 1e-9) { best = a; fAt = f; } }
  }
  const xi = xiZ(s, xiIds), xiR = xiZ(s, rywalXiIds);
  const J = jakoscKlubu(s, klubId, xi);
  const pW = efektPressingu(xi, "wysoki", J), pN = efektPressingu(xi, "niski", J);
  // instrukcje oszczędzające siły: ten sam dobór co AI/AUTO (`oszczedzaj`), efekt względem planu meczowego (efektPlanu)
  let insA = 1, insP = 1;
  if (xi.length && xiR.length) {
    const p = planZespolu(s, klubId, xi, xiR), pR = planZespolu(s, rywalId, xiR, xi);
    const alt = dobierzInstrukcje(xi, xiR, narzedziaKlubu(s, klubId), { oszczedzaj: true });
    const e0 = efektPlanu(p, pR, xi, xiR), e1 = efektPlanu({ ...p, instr: alt.instr, kryj: alt.kryj }, pR, xi, xiR);
    insA = e1.atak / e0.atak; insP = e1.przeciek / e0.przeciek;
  }
  return {
    prowadzimy: { nastawienie: "obronne", odMinuty: ch.obronaOd, formacja: fObr, pressing: "niski", oszczedzaj: true, mn: { atak: pN.atak * insA, przeciek: pN.przeciek * insP } },
    przegrywamy: { nastawienie: "ofensywne", odMinuty: ch.ofensywaOd, formacja: fAt, pressing: "wysoki", mn: { atak: pW.atak, przeciek: pW.przeciek } },
  };
}

/** Aktywny plan (różnica bramek z perspektywy drużyny) — jak planNaWynik gracza. */
export function planAktywnyAI(P: PlanyWynikuAI | undefined, roznica: number, min: number): "prow" | "przeg" | undefined {
  if (!P) return undefined;
  const p = roznica > 0 ? P.prowadzimy : roznica < 0 ? P.przegrywamy : undefined;
  return p && min >= p.odMinuty ? (roznica > 0 ? "prow" : "przeg") : undefined;
}
const planWg = (P: PlanyWynikuAI, k: "prow" | "przeg") => (k === "prow" ? P.prowadzimy : P.przegrywamy);

/** Wejście / wyjście planu (raz na zmianę sytuacji): zmienia nastawienie i ustawienie drużyny. Zwraca opis zmian. */
export function zastosujPlanyAI(z: ZespolPlanuAI, roznica: number, min: number): { wszedl?: "prow" | "przeg"; zmiany: string[] } {
  const P = z.planyAI; if (!P) return { zmiany: [] };
  const akt = planAktywnyAI(P, roznica, min);
  if (akt === P.akt) return { zmiany: [] };
  if (P.akt && P.baza) { // koniec planu: powrót do ustawienia sprzed niego (o ile nikt go w międzyczasie nie zmienił)
    const stary = planWg(P, P.akt);
    if (z.nastawienie === stary.nastawienie) z.nastawienie = P.baza.nastawienie;
    if (stary.formacja && z.formacja === stary.formacja) z.formacja = P.baza.formacja;
  }
  P.akt = akt; P.baza = undefined;
  if (!akt) return { zmiany: [] };
  P.baza = { nastawienie: z.nastawienie, formacja: z.formacja };
  const p = planWg(P, akt), zm: string[] = [];
  if (p.nastawienie !== z.nastawienie) { z.nastawienie = p.nastawienie; zm.push(`nastawienie ${p.nastawienie}`); }
  if (p.formacja && FORMACJE[p.formacja] && p.formacja !== z.formacja && z.naBoisku.length >= 10) { z.formacja = p.formacja; zm.push(`ustawienie ${p.formacja}`); }
  zm.push(`pressing ${p.pressing}`);
  if (p.oszczedzaj) zm.push("instrukcje: oszczędzanie sił");
  return { wszedl: akt, zmiany: zm };
}

/** Efekt pressingu i instrukcji aktywnego planu (mnożniki ≈1; ustawienie i nastawienie działają w silniku wprost). */
export function mnoznikPlanuAI(z: ZespolPlanuAI): { atak: number; przeciek: number } {
  const P = z.planyAI; return P?.akt ? planWg(P, P.akt).mn : { atak: 1, przeciek: 1 };
}
/** Pressing aktywnego planu (mecz 3D: intencja taktyczna). */
export const pressingPlanuAI = (z: ZespolPlanuAI): "wysoki" | "niski" | undefined => (z.planyAI?.akt ? planWg(z.planyAI, z.planyAI.akt).pressing : undefined);

/** Mecz symulowany: plany obu trenerów AI minuta po minucie — mnożniki [goli gospodarzy, goli gości] względem ustawień
 *  wyjściowych (nastawienie NAST_MN, starcie kształtów, pressing i instrukcje), z odpowiedzią trenera rywala na zmianę
 *  ustawienia (P37, ta sama funkcja co w meczu na żywo). Kolejność jak w minucie meczu na żywo: plany → gole → kontrtaktyka. */
export function planyAISym(s: StanGry, dom: { klubId: string; sklad: string[]; formacja: string; nastawienie: Nastawienie }, gosc: { klubId: string; sklad: string[]; formacja: string; nastawienie: Nastawienie }):
  ((t: number, gd: number, gg: number) => [number, number]) | undefined {
  const aiD = dom.klubId !== s.mojKlub, aiG = gosc.klubId !== s.mojKlub;
  if (!aiD && !aiG) return undefined;
  const zD: ZespolPlanuAI = { klubId: dom.klubId, naBoisku: [...dom.sklad], formacja: dom.formacja, nastawienie: dom.nastawienie };
  const zG: ZespolPlanuAI = { klubId: gosc.klubId, naBoisku: [...gosc.sklad], formacja: gosc.formacja, nastawienie: gosc.nastawienie };
  if (aiD) zD.planyAI = planyNaWynikAI(s, dom.klubId, gosc.klubId, dom.sklad, gosc.sklad, dom.formacja, gosc.formacja);
  if (aiG) zG.planyAI = planyNaWynikAI(s, gosc.klubId, dom.klubId, gosc.sklad, dom.sklad, gosc.formacja, dom.formacja);
  const m = { dom: zD, gosc: zG, min: 0, gd: 0, gg: 0, komentarz: [] as { min: string; typ: string; tekst: string }[], tlo: true };
  const gracz = dom.klubId === s.mojKlub || gosc.klubId === s.mojKlub;
  const km = `${dom.klubId}|${gosc.klubId}|${s.sezon}|${s.kolejka}`;
  const sk = (a: string, b: string) => starcieKsztaltow(a, b);
  const n0 = [NAST_MN[dom.nastawienie], NAST_MN[gosc.nastawienie]];
  const k0D = sk(dom.formacja, gosc.formacja), k0G = sk(gosc.formacja, dom.formacja);
  const b0D = n0[0].swoje * n0[1].rywala * k0D.atak * k0G.przeciek, b0G = n0[1].swoje * n0[0].rywala * k0G.atak * k0D.przeciek;
  return (t, gd, gg) => {
    if (t > 1) { m.min = t - 1; m.gd = gd; m.gg = gg; kontrTaktykaLive(s, m, (k) => k !== s.mojKlub, (k) => k !== s.mojKlub && gracz, km, ""); m.komentarz.length = 0; }
    if (aiD) zastosujPlanyAI(zD, gd - gg, t);
    if (aiG) zastosujPlanyAI(zG, gg - gd, t);
    const nD = NAST_MN[zD.nastawienie], nG = NAST_MN[zG.nastawienie], kD = sk(zD.formacja, zG.formacja), kG = sk(zG.formacja, zD.formacja);
    const mD = mnoznikPlanuAI(zD), mG = mnoznikPlanuAI(zG);
    return [nD.swoje * nG.rywala * kD.atak * kG.przeciek / b0D * mD.atak * mG.przeciek, nG.swoje * nD.rywala * kG.atak * kD.przeciek / b0G * mG.atak * mD.przeciek];
  };
}
