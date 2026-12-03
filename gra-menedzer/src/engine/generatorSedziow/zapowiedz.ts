// Teksty: zapowiedź obsady (przed meczem), wstęp do relacji na żywo, karta sędziego.
import { KS_PZPN } from "../../data/sedziowieKs";
import { odm } from "../losuj";
import { Los } from "../generatorSwiata/los";
import type { StanGry } from "../types";
import { bilansZSedzia } from "./cykl";
import { kadraSedziow, kolegium, wiekSedziego } from "./kadra";
import { obsadaNaMecz, zpnKlubu, type ObsadaMeczu, type OpcjeObsady } from "./obsada";
import { zrodloListy, zpnMaListe } from "./realniZpn";
import { kosztObsady, ktoPlaci, ryczaltMeczu } from "./ryczalty";
import { rundaPP } from "./zasady";
import { etykietaStylu, opisStylu } from "./styl";
import { DOP_KLASY, type OsobaObsady } from "./typy";

const pelne = (o: { imie: string; nazwisko: string }) => `${o.imie} ${o.nazwisko}`;

/** Krótka „wizytówka” sędziego: skąd, klasa, wiek (generowani) albo ZPN/miasto/FIFA (realni, z list KS PZPN). */
export function wizytowka(s: StanGry, o: OsobaObsady): string {
  if (o.real) {
    for (const l of Object.values(KS_PZPN)) for (const r of Object.values(l)) { const x = r.find((y) => pelne(y) === pelne(o)); if (x) return [x.zpn, x.miasto, x.fifa].filter(Boolean).join(", "); }
    return "szczebel centralny";
  }
  const g = o.gen!; const k = kadraSedziow(s);
  if (g.real != null) { // prawdziwy sędzia z publicznej listy kolegium ZPN (realniZpn.ts) — bez modelowego wieku
    const zr = zrodloListy(g.real);
    return `${kolegium(k, g)}, sędzia ${DOP_KLASY[g.klasa]}${g.rola === "asystent" ? " (asystent)" : ""}${zr ? ` — lista kolegium 2026/27` : ""}`;
  }
  const lat = wiekSedziego(g, s.sezon);
  const staz = s.sezon - g.debiut;
  return `${kolegium(k, g)}, sędzia ${DOP_KLASY[g.klasa]}${zpnMaListe(k.zpn) ? "" : " (osoba generowana — kolegium nie publikuje listy)"}, ${odm(lat, "rok", "lata", "lat")}, ${staz <= 0 ? "pierwszy sezon z gwizdkiem" : `${odm(staz, "sezon", "sezony", "sezonów")} z gwizdkiem`}`;
}

/** Karta sędziego (UI / tester): wizytówka, styl, opis. */
export function kartaSedziego(s: StanGry, o: OsobaObsady): { nazwa: string; wizytowka: string; etykieta: string; opis: string } {
  return { nazwa: pelne(o), wizytowka: wizytowka(s, o), etykieta: etykietaStylu(o.styl), opis: opisStylu(o.dna, o.styl, o.real) };
}

/** Zapowiedź obsady (wiadomość przedmeczowa / Extranet). */
export function zapowiedzObsady(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady = {}): string {
  const ob = obsadaNaMecz(s, domId, goscId, opts);
  const g = ob.glowny; const t: string[] = [];
  t.push(`🧑‍⚖️ Obsada: ${pelne(g)} (${wizytowka(s, g)}).`);
  if (ob.asystenci.length) t.push(`Asystenci: ${ob.asystenci.map(pelne).join(", ")}.`);
  else if (ob.spoleczni) t.push("ZPN delegował tylko sędziego głównego — chorągiewki u przedstawicieli klubów.");
  if (ob.techniczny) t.push(`Techniczny: ${pelne(ob.techniczny)}.`);
  if (ob.varSedzia) t.push(`VAR: ${pelne(ob.varSedzia)}${ob.avarSedzia ? `, AVAR: ${pelne(ob.avarSedzia)}` : ""} (centrum VAR PZPN w Warszawie).`);
  if (ob.spoleczni && ob.klubowi) t.push(`Asystenci klubowi: ${ob.klubowi.join(" i ")} (art. 6 pkt 10 Postanowień PZPN).`);
  {
    const rp = rundaPP(opts.runda);
    const r = ryczaltMeczu(ob.szczebel, { zpn: zpnKlubu(s.kluby[domId]), puchar: opts.puchar, runda: rp });
    const koszt = kosztObsady(r, { asystenciZwiazkowi: ob.spoleczni ? 0 : 2, techniczny: !!ob.techniczny, var: !!ob.varSedzia, avar: !!ob.avarSedzia, obserwator: !!r.obserwator });
    t.push(`Ryczałty obsady: ${koszt.toLocaleString("pl-PL")} zł (płaci ${ktoPlaci(ob.szczebel, opts.puchar)}; ${r.zrodlo}).`);
  }
  t.push(`Styl: ${etykietaStylu(g.styl)} — ${opisStylu(g.dna, g.styl, g.real).replace(/^./, (c) => c.toLowerCase())}`);
  if (domId === s.mojKlub || goscId === s.mojKlub) {
    const b = bilansZSedzia(s, pelne(g));
    if (b.mecze) t.push(`Z Wami: ${odm(b.mecze, "mecz", "mecze", "meczów")} (${b.w}-${b.r}-${b.p}), ${odm(b.zolte, "żółta kartka", "żółte kartki", "żółtych kartek")} dla obu drużyn.`);
    else t.push("Pierwszy mecz Waszej drużyny z tym arbitrem.");
  }
  return t.join(" ");
}

const OPINIA: Record<string, string> = {
  kartkowy: "szybko sięga po kartki", "surowy, ale puszcza grę": "puszcza grę, ale za ostre wejścia karze bez wahania",
  "oszczędny w kartkach": "niechętnie sięga do kieszeni", "pozwala grać": "pozwala grać i nie przerywa bez potrzeby",
  "chętnie stosuje korzyść": "chętnie stosuje korzyść", "dużo gwiżdże": "gwiżdże sporo drobnych fauli", "wyważony": "prowadzi mecze spokojnie",
};

/** Jedna linijka do relacji na żywo (0') — bez ocen i bez kontrowersji przy realnych sędziach. */
export function wstepNaZywo(s: StanGry, ob: ObsadaMeczu): string {
  const g = ob.glowny; const los = new Los(g.dna, "wstep", ob.klucz);
  const b = bilansZSedzia(s, pelne(g));
  const styl = etykietaStylu(g.styl);
  const zdanie = los.z([
    `Arbitrem spotkania jest ${pelne(g)} (${wizytowka(s, g)}) — ${styl}.`,
    `Gwizdek w rękach: ${pelne(g)} (${wizytowka(s, g)}). W środowisku uchodzi za arbitra, który ${OPINIA[styl] ?? "prowadzi mecze spokojnie"}.`,
    `Sędziuje ${pelne(g)} — ${wizytowka(s, g)}.`,
  ]);
  return `🧑‍⚖️ ${zdanie}${b.mecze ? ` Prowadził już ${odm(b.mecze, "mecz", "mecze", "meczów")} Waszej drużyny (${b.w}-${b.r}-${b.p}).` : ""}`;
}
