// Raport różnic do przeglądu: Markdown (dla człowieka) + JSON (dla maszyn/koordynatora). Źródła są TYLKO tutaj — nigdy w UI gry.
import { mkdirSync, writeFileSync } from "fs";
import { dirname } from "path";
import { STAT } from "./siec";
import type { Pewnosc, StanZrodla, Zmiana } from "./typy";

const ETYKIETA: Record<Pewnosc, string> = { potwierdzona: "✅ potwierdzona (2 niezależne źródła lub wpis gracza)", "jedno-zrodlo": "🟡 jedno źródło", sprzeczna: "⛔ sprzeczna", przymiarka: "💬 przymiarka (plotka)" };

export interface Raport {
  tytul: string;
  tryb: "na-sucho" | "zastosuj" | "migawka";
  parametry: Record<string, unknown>;
  zrodla: StanZrodla[];
  zmiany: Zmiana[];
  sekcje?: { tytul: string; linie: string[] }[];
  walidacja?: string[];
  testy?: { nazwa: string; ok: boolean; wynik: string }[];
  migracja?: string[];
  kopia?: string;
  program?: "transfery-roszady" | "nowy-sezon";
}

const esc = (s: string) => s.replace(/\|/g, "\\|");
const zrodlaZmiany = (z: Zmiana) => z.zrodla.map((x) => `${x.zrodlo}${x.pewny === false ? " (przymiarka)" : ""}: ${x.url}`).join("<br>");

export function zapiszRaport(r: Raport, sciezkaBezRozszerzenia: string): { md: string; json: string } {
  mkdirSync(dirname(sciezkaBezRozszerzenia), { recursive: true });
  const md: string[] = [`# ${r.tytul}`, "", `Tryb: **${r.tryb === "na-sucho" ? "na sucho (nic nie zapisano w danych gry)" : r.tryb === "zastosuj" ? "ZASTOSOWANO" : "migawka"}** · ${new Date().toISOString()}`, ""];
  md.push("Parametry: " + Object.entries(r.parametry).map(([k, v]) => `${k}=${typeof v === "string" ? v : JSON.stringify(v)}`).join(", "), "");
  const licz = (p: Pewnosc) => r.zmiany.filter((z) => z.pewnosc === p).length;
  md.push("## Podsumowanie", "", `| pewność | liczba |`, `|---|---|`, ...(["potwierdzona", "jedno-zrodlo", "sprzeczna", "przymiarka"] as Pewnosc[]).map((p) => `| ${ETYKIETA[p]} | ${licz(p)} |`), "",
    `Do zastosowania domyślnie (potwierdzone, bez blokady przepisów): **${r.zmiany.filter((z) => z.stosowana).length}**; do przeglądu: **${r.zmiany.filter((z) => !z.stosowana).length}**.`, "");
  md.push("## Źródła", "", "| źródło | host | stan | uwagi |", "|---|---|---|---|", ...r.zrodla.map((z) => `| ${z.nazwa} | ${z.host} | ${z.stan} | ${esc(z.uwagi)} |`), "");
  const st = Object.entries(STAT);
  if (st.length) md.push("Ruch sieciowy tego przebiegu: " + st.map(([h, s]) => `${h}: ${s.zapytania} zapytań, ${s.pamiec} z pamięci${s.blokada ? `, BLOKADA: ${s.blokada}` : ""}${s.robotsZakaz ? `, robots: ${s.robotsZakaz}` : ""}`).join("; "), "");
  for (const p of ["potwierdzona", "jedno-zrodlo", "sprzeczna", "przymiarka"] as Pewnosc[]) {
    const l = r.zmiany.filter((z) => z.pewnosc === p);
    if (!l.length) continue;
    md.push(`## ${ETYKIETA[p]} — ${l.length}`, "", "| | zmiana | data | przepisy | źródła |", "|---|---|---|---|---|");
    for (const z of l) md.push(`| ${z.stosowana ? "▶" : "·"} | ${esc(z.opis)} | ${z.data ?? ""} | ${esc((z.przepisy ?? []).join("; "))} | ${zrodlaZmiany(z)} |`);
    md.push("");
  }
  for (const s of r.sekcje ?? []) md.push(`## ${s.tytul}`, "", ...s.linie.map((l) => (l.startsWith("|") || l.startsWith("#") ? l : `- ${l}`)), "");
  if (r.walidacja) md.push("## Walidacja spójności", "", ...(r.walidacja.length ? r.walidacja.map((w) => `- ${w}`) : ["- brak problemów"]), "");
  if (r.testy) md.push("## Testy gry", "", ...r.testy.map((t) => `- ${t.ok ? "✅" : "❌"} ${t.nazwa}: ${t.wynik}`), "");
  if (r.migracja) md.push("## Zgodność zapisów kariery (migracja)", "", ...r.migracja.map((m) => `- ${m}`), "");
  if (r.kopia) md.push("## Kopia zapasowa", "", `Poprzednie dane: \`${r.kopia}\` — wycofanie: \`npx tsx scripts/${r.program ?? "transfery-roszady"}/index.ts cofnij --sezon ${r.parametry?.sezon ?? "RRRR/RR"} ${r.kopia}\``, "");
  const pMd = sciezkaBezRozszerzenia + ".md", pJs = sciezkaBezRozszerzenia + ".json";
  writeFileSync(pMd, md.join("\n"));
  writeFileSync(pJs, JSON.stringify({ ...r, ruch: STAT, czas: new Date().toISOString() }, null, 1));
  return { md: pMd, json: pJs };
}
