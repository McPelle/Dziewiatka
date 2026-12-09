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
import { CYKL, edycjeGospodarzy, opisGospodarzy, przytnijGospodarzy, stanGospodarzy } from "./stan";
import type { Decyzja } from "./typy";
import { odm } from "../losuj";
import { dopKlubu } from "../odmiana";
import { doMiejscowosci, wMiejscowosci } from "../audyt2026/miejsce";

// rodzaj organu (zgoda orzeczenia): „UEFA ogłosiła”, „Rada FIFA ogłosiła”, „Kongres FIFA ogłosił”, „MKOl ogłosił”
const ZENSKI = /^(UEFA|CAF|AFC|CONMEBOL|CONCACAF|OFC|Rada|Sesja|Konfederacja)\b/;
const czas = (kto: string, m: string, z: string) => (ZENSKI.test(kto) ? z : m);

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
    ? r.wybierz([`Polska gospodarzem ${nazwa}!`, `${d.k === "lnf" ? `Turniej finałowy Ligi Narodów ${d.rok}` : `${def?.nazwa ?? "Turniej"} ${d.rok}`} w Polsce!`, `Mamy to: ${nazwa} zagrają w Polsce`])
    : r.wybierz([`${kto} ${czas(kto, "wybrał", "wybrała")} ${d.kraje.length > 1 ? "gospodarzy" : "gospodarza"} ${nazwa}: ${gdzie}`, `${d.k === "lnf" ? `Turniej finałowy Ligi Narodów ${d.rok}` : `${def?.nazwa ?? "Turniej"} ${d.rok}`} — ${d.kraje.length > 1 ? "gospodarze" : "gospodarz"}: ${gdzie}` /* audyt r7: było „Klubowych Mistrzostw Świata 2029: gospodarzem Anglia” (dopełniacz jako podmiot) */, `Znamy ${d.kraje.length > 1 ? "gospodarzy" : "gospodarza"} ${nazwa}: ${gdzie}` /* audyt r7: było „odbędą się Klubowych Mistrzostw…” */]);
  const zd: string[] = [];
  // kandydatura wspólna „A i B” wyklucza osobne „A” i „B” w tym samym wyścigu (ta sama federacja nie startuje dwa razy)
  const wspolne = (d.kand ?? []).filter((x) => / i /.test(x));
  const kand = (d.kand ?? []).filter((x, i, a) => a.indexOf(x) === i && (/ i /.test(x) || !wspolne.some((w) => w.split(" i ").includes(x))));
  if (kand.length) zd.push(r.wybierz([`${kand.length > 1 ? "Przegrane kandydatury" : "Przegrana kandydatura"}: ${kand.join("; ")}.`, `W wyścigu ${kand.length > 1 ? "byli też" : "był też"}: ${kand.join("; ")}.`]));
  if (def?.jeden && d.st[0]) zd.push(`Arena: ${d.st[0][0]} (${odm(d.st[0][2], "miejsce", "miejsca", "miejsc")}).`);
  else if (d.st.length > 1) zd.push(`${odm(d.st.length, "stadion", "stadiony", "stadionów")}, największy — ${d.st[0][0]}${d.st[0][1] && d.st[0][0].includes(` w ${(wMiejscowosci(d.st[0][1])).replace(/^we? /, "")}`) ? "" : d.st[0][1] ? ` ${wMiejscowosci(d.st[0][1])}` : ` (${nazwaKraju(d.st[0][3] ?? d.kraje[0])})`} (${odm(d.st[0][2], "miejsce", "miejsca", "miejsc")}).`);
  if (d.kraje.length > 1 && d.auto === "max2") zd.push("Z urzędu najwyżej dwaj gospodarze — pozostali muszą wywalczyć awans w eliminacjach.");
  else if (d.auto === "brak" && def && !def.jeden) zd.push("Gospodarze nie mają zagwarantowanego udziału.");
  if (d.uw) zd.push(d.uw);
  if (polska) {
    const miasta = [...new Set(d.st.filter((x) => (x[3] ?? "POL") === "POL").map((x) => x[1]).filter(Boolean))];
    const moj = s.kluby?.[s.mojKlub];
    if (miasta.length) zd.push(`Polskie areny: ${miasta.join(", ")}.`);
    if (moj && miasta.some((m) => m && moj.miasto && m.includes(moj.miasto))) zd.push(`Turniej zawita także ${doMiejscowosci(moj.miasto)} — miasto ${dopKlubu(moj.nazwa)} na mapie wielkiej piłki.`);
  }
  return { nag, lead: `${kto} ${czas(kto, "ogłosił", "ogłosiła")} decyzję (${d.data.slice(8, 10)}.${d.data.slice(5, 7)}.${d.data.slice(0, 4)}). ${zd.join(" ")}`.trim(), polska };
}

function gospodarzeDnia(s: StanGry, sw: StanSwiata, t: string, cichy: boolean) {
  const st = stanGospodarzy(s); const rok = Number(t.slice(0, 4));
  if (t.endsWith("-08-01")) przytnijGospodarzy(s, rok);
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
    wiadS(s, sw, `${polska ? "🇵🇱" : "🌍"} ${/[!?.]$/.test(nag) ? nag : `${nag}.`} ${lead}`, polska || d.k === "ms" || d.k === "euro");
    if ((polska || d.k === "ms" || d.k === "euro") && s.kluby?.[s.mojKlub]) dodajWpisEpoki(s, s.mojKlub, { e: "gospodarz", a: nag, b: lead }, polska ? 3 : 2);
  }
}
hakiDnia.push(gospodarzeDnia);

export { listaKrajow };
