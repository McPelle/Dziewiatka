// Futsal i piłka plażowa — wpływ na piłkarza: przyrost umiejętności (z limitem na sezon, przez wspólne
// rozwinUmiejetnosc — szanuje potencjał), nawyki po serii meczów, zmęczenie i ryzyko urazu (więcej przy meczu
// 11-osobowym dzień później). Model oparty na literaturze (README).
import type { StanGry, Zawodnik } from "../types";
import { rozwinUmiejetnosc, type KluczUm } from "../umiejetnosci";
import { urazMeczowyOsoby } from "../urazyMeczu";
import { logB, osobaB, pelne } from "../smaczkiB/stan";
import { tekstFP } from "./rozmowy";
import { losFP } from "./stan";
import type { Dyscyplina, OsobaFP } from "./typy";
import { upal, urazNawierzchni, UPAL } from "./nawierzchnia";

export const BOOST: Record<Dyscyplina, { pole: KluczUm[]; bramkarz: KluczUm[] }> = {
  futsal: { pole: ["przyj", "dryb", "tech", "dec", "zwin", "podK", "opan", "wyk", "przysp"], bramkarz: ["ref", "jeden", "nogi", "wyrz", "przyj"] },
  plaza: { pole: ["rown", "skocz", "sila", "wytrz", "glow", "wyk", "tech", "zwin"], bramkarz: ["ref", "skocz", "rown", "wyrz", "reka"] },
};
export const LIMIT_SEZON = 3.5; // suma punktów umiejętności z drugiej dyscypliny w sezonie (model)
export const NAWYKI: Record<Dyscyplina, { prog: number; nazwa: string; opis: string; klucz: KluczUm }[]> = {
  futsal: [
    { prog: 12, nazwa: "Gra na małej przestrzeni", opis: "pod pressingiem nie panikuje — szuka podania w tłoku", klucz: "opan" },
    { prog: 25, nazwa: "Przyjęcie podeszwą", opis: "przyjmuje piłkę podeszwą i od razu odwraca się z nią", klucz: "przyj" },
    { prog: 40, nazwa: "Szybka decyzja", opis: "decyduje o zagraniu, zanim dostanie piłkę", klucz: "dec" },
  ],
  plaza: [
    { prog: 10, nazwa: "Gra w powietrzu", opis: "podbija piłkę i gra bez kontaktu z ziemią", klucz: "tech" },
    { prog: 20, nazwa: "Nożyce i przewrotki", opis: "nie boi się strzałów z powietrza", klucz: "wyk" },
    { prog: 32, nazwa: "Siła z piasku", opis: "mocny w nogach i stabilny w kontakcie", klucz: "rown" },
  ],
};

export function poMeczuRozwoj(s: StanGry, z: Zawodnik, o: OsobaFP, dysc: Dyscyplina, minuty: number, sezon: number, mecz11Jutro: boolean, temp?: number): void {
  const r = losFP(s, "rozwoj", z.id, dysc, o.licz[dysc]);
  if (o.boostSezon !== sezon) { o.boostSezon = sezon; o.boost = {}; }
  const suma = Object.values(o.boost).reduce((a, b) => a + b, 0);
  const wiekF = z.wiek <= 21 ? 1.4 : z.wiek <= 26 ? 1 : z.wiek <= 31 ? 0.7 : 0.45;
  const pula = z.poz === "BR" ? BOOST[dysc].bramkarz : BOOST[dysc].pole;
  if (suma < LIMIT_SEZON) for (const k of r.tasuj(pula).slice(0, 2)) {
    const d = Math.min(LIMIT_SEZON - suma, 0.09 * (minuty / 40) * wiekF);
    if (d <= 0) break;
    rozwinUmiejetnosc(z, k, d); o.boost[k] = Math.round(((o.boost[k] ?? 0) + d) * 100) / 100;
  }
  o.licz[dysc]++;
  for (const n of NAWYKI[dysc]) if (o.licz[dysc] >= n.prog && !o.nawyki.includes(n.nazwa)) {
    o.nawyki.push(n.nazwa); rozwinUmiejetnosc(z, n.klucz, 0.6);
    logB(s, osobaB(s, z.id), 31, "✨", tekstFP(s, "nawyk", `nw|${z.id}|${n.nazwa}`, { imie: pelne(z), nawyk: `${n.nazwa.toLowerCase()} (${n.opis})` }), 2);
  }
  // zmęczenie i uraz
  const koszt = ((dysc === "futsal" ? 7 : 9) * (minuty / 40) + (mecz11Jutro ? 5 : 0)) * (dysc === "plaza" && temp !== undefined && upal(temp) ? UPAL.mnoznikZmeczenia : 1); // 2.1.19 (H43): upał na plaży
  z.kondycja = Math.max(0, (z.kondycja ?? 100) - koszt);
  if (mecz11Jutro && r.szansa(0.35)) logB(s, osobaB(s, z.id), 31, "🥵", tekstFP(s, "zmeczenie", `zm|${z.id}|${o.licz[dysc]}`, { imie: pelne(z) }), 1);
  // 2.1.20 (sesja 3): uraz w meczu hali i plaży = ten sam model co w meczu 11 × 11 (urazyMeczu.ts: urazMeczowyOsoby — szansa
  // drużyny, waga poszkodowanego z nawrotem, ciężki uraz, typ i długość z urazy.ts: losujUraz, nadajUraz). Dawniej osobna
  // szansa 0,007 / 0,006 na mecz, tylko lekkie urazy, najwyżej 21 dni. Osobny strumień „urazMeczuFP” (los „rozwoj” bez zmian).
  // MODEL GRY (jak dotąd): mecz 11 × 11 nazajutrz × 2, kondycja < 50 × 1,6 (zmęczenie; upał na plaży działa przez kondycję).
  const mnDnia = (mecz11Jutro ? 2 : 1) * ((z.kondycja ?? 100) < 50 ? 1.6 : 1);
  const u = urazMeczowyOsoby(s, z, { minuty, mnMeczu: mnDnia, ziarno: losFP(s, "urazMeczuFP", z.id, dysc, o.licz[dysc]).int(0, 2 ** 31 - 1), opis: (typ) => urazNawierzchni(s, z, dysc, typ, o.licz[dysc]) }); // 2.1.19 (H43): opis wg nawierzchni
  if (u) {
    const typ = u.typ;
    { const x = o as OsobaFP & { urazyFP?: { d: number; typ: string; dni: number; dysc: Dyscyplina; ciezki?: boolean }[] }; (x.urazyFP ??= []).unshift({ d: s.licznikDni ?? 0, typ, dni: u.dni, dysc, ...(u.ciezki ? { ciezki: true } : {}) }); if (x.urazyFP.length > 20) x.urazyFP.length = 20; } // P132: dziennik urazów hali i plaży (uraz — wspólny z.uraz)
    logB(s, osobaB(s, z.id), 31, "🚑", tekstFP(s, "uraz", `ur|${z.id}|${o.licz[dysc]}`, { imie: pelne(z) }) + ` (${typ}, ok. ${u.dni} dni)`, 3);
  }
}
