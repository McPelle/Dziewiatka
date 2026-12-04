// Hak dnia świata reprezentacji: ogłoszenia wyborów gospodarzy (wiadomość dla gracza + wpis w kronice klubu przy wielkich
// turniejach i przy udziale Polski). Nadrabianie (stary zapis, start kariery) — decyzje sprzed tygodnia oznaczane po cichu.
import { dodajWpisEpoki } from "../generatorEpoki/teksty";
import { hakiDnia, wiadS } from "../generatorSwiataReprezentacji/stan";
import { plus } from "../generatorSwiataReprezentacji/kalendarz";
import { nazwaKraju } from "../generatorSwiataReprezentacji/kraje";
import { rng } from "../generatorWydarzen/los";
import type { StanGry } from "../types";
import type { StanSwiata } from "../generatorSwiataReprezentacji/typy";
import { listaKrajow } from "./generator";
import { CYKL, edycjeGospodarzy, opisGospodarzy, stanGospodarzy } from "./stan";
import type { Decyzja } from "./typy";

const ORGAN: Record<string, [string, string]> = {
  FIFA: ["Kongres FIFA", "Rada FIFA"], MKOl: ["Sesja MKOl", "MKOl"], UEFA: ["Komitet Wykonawczy UEFA", "UEFA"], CAF: ["Komitet Wykonawczy CAF", "CAF"],
  AFC: ["Komitet Wykonawczy AFC", "AFC"], CONMEBOL: ["Rada CONMEBOL", "CONMEBOL"], CONCACAF: ["Rada CONCACAF", "CONCACAF"], OFC: ["Komitet Wykonawczy OFC", "OFC"],
};
const MLODZ = /U-\d\d|Sub-|Preol|kobiet/;

/** Tekst ogłoszenia (deterministyczny z ziarna decyzji). */
export function tekstOgloszenia(s: StanGry, d: Decyzja): { nag: string; lead: string; polska: boolean } {
  const def = CYKL[d.k]; const r = rng(`ogl|${d.k}|${d.rok}|${d.kraje.join(",")}`);
  const polska = d.kraje.includes("POL");
  const nazwa = d.k === "lnf" ? `turnieju finałowego Ligi Narodów ${d.rok}` : `${def?.dop ?? "turnieju"} ${d.rok}`;
  const [duzy, maly] = ORGAN[def?.org ?? "UEFA"];
  const kto = def && (MLODZ.test(def.nazwa) || def.jeden) ? maly : duzy;
  const gdzie = opisGospodarzy(d);
  const nag = polska
    ? r.wybierz([`Polska gospodarzem ${nazwa}!`, `${nazwa[0].toUpperCase()}${nazwa.slice(1)} w Polsce!`, `Mamy to: ${nazwa} zagrają w Polsce`])
    : r.wybierz([`${kto} wybrał gospodarza ${nazwa}: ${gdzie}`, `${nazwa[0].toUpperCase()}${nazwa.slice(1)}: gospodarzem ${gdzie}`, `Wiemy, gdzie odbędą się ${nazwa.startsWith("finał") ? nazwa : nazwa.replace(/^Mistrzostw/, "mistrzostwa")}: ${gdzie}`]);
  const zd: string[] = [];
  if (d.kand?.length) zd.push(r.wybierz([`Przegrane kandydatury: ${d.kand.join("; ")}.`, `W wyścigu ${d.kand.length > 1 ? "byli też" : "był też"}: ${d.kand.join("; ")}.`]));
  if (def?.jeden && d.st[0]) zd.push(`Arena: ${d.st[0][0]} (${d.st[0][2].toLocaleString("pl-PL")} miejsc).`);
  else if (d.st.length > 1) zd.push(`${d.st.length} stadionów, największy — ${d.st[0][0]} w ${d.st[0][1] || nazwaKraju(d.st[0][3] ?? d.kraje[0])} (${d.st[0][2].toLocaleString("pl-PL")} miejsc).`);
  if (d.kraje.length > 1 && d.auto === "max2") zd.push("Z urzędu najwyżej dwaj gospodarze — pozostali muszą wywalczyć awans w eliminacjach.");
  else if (d.auto === "brak" && def && !def.jeden) zd.push("Gospodarze nie mają zagwarantowanego udziału.");
  if (d.uw) zd.push(d.uw);
  if (polska) {
    const miasta = [...new Set(d.st.filter((x) => (x[3] ?? "POL") === "POL").map((x) => x[1]).filter(Boolean))];
    const moj = s.kluby?.[s.mojKlub];
    if (miasta.length) zd.push(`Polskie areny: ${miasta.join(", ")}.`);
    if (moj && miasta.some((m) => m && moj.miasto && m.includes(moj.miasto))) zd.push(`Turniej zawita także do ${moj.miasto} — miasto ${moj.nazwa} na mapie wielkiej piłki.`);
  }
  return { nag, lead: `${kto} ogłosił decyzję (${d.data.slice(8, 10)}.${d.data.slice(5, 7)}.${d.data.slice(0, 4)}). ${zd.join(" ")}`.trim(), polska };
}

function gospodarzeDnia(s: StanGry, sw: StanSwiata, t: string, cichy: boolean) {
  const st = stanGospodarzy(s); const rok = Number(t.slice(0, 4));
  const od = plus(t, -7);
  for (const d of edycjeGospodarzy(s, rok, rok + 12)) {
    const kl = `${d.k}|${d.rok}`;
    if (st.ogl[kl] || d.data > t || !d.kraje.length) continue;
    st.ogl[kl] = 1;
    if (cichy || d.data < od) continue;
    const def = CYKL[d.k];
    const polska = d.kraje.includes("POL");
    if (!polska && (!def || def.wiadomosc === "nie" || (def.wiadomosc === "polska" && !polska)) && d.k !== "lnf") continue;
    const { nag, lead } = tekstOgloszenia(s, d);
    wiadS(s, sw, `${polska ? "🇵🇱" : "🌍"} ${nag}. ${lead}`, polska || d.k === "ms" || d.k === "euro");
    if ((polska || d.k === "ms" || d.k === "euro") && s.kluby?.[s.mojKlub]) dodajWpisEpoki(s, s.mojKlub, { e: "gospodarz", a: nag, b: lead }, polska ? 3 : 2);
  }
}
hakiDnia.push(gospodarzeDnia);

export { listaKrajow };
