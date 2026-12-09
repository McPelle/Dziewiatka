// regiowyniki.pl — grupy IV liga → klasa C wszystkich 16 województw. NIE piszemy nowego parsera: wołamy narzędzia
// wielkiego audytu (scripts/audyt-wojewodztw): zgodnosc_pobierz.py (pobieranie, wspólny moduł scripts/wojewodztwa/wspolne.py:
// uczciwy User-Agent, odstępy, pamięć podręczna, blokady nieobchodzone) i zgodnosc.ts --json (dopasowanie grup gry ↔ źródła).
// Sezon przekazujemy hakiem DZ_SEZON_REGIO (domyślnie 2026/2027 — zachowanie audytu bez zmian).
import { spawnSync } from "child_process";
import { existsSync, mkdirSync, readFileSync } from "fs";
import { join } from "path";
import { KORZEN_REPO } from "../rdzen/sciezki";

export const WOJ_REGIO: Record<string, string> = {
  "dolnośląskie": "Dolnoslaskie", "kujawsko-pomorskie": "Kujawsko-Pomorskie", lubuskie: "Lubuskie", "małopolskie": "Malopolskie",
  opolskie: "Opolskie", podlaskie: "Podlaskie", pomorskie: "Pomorskie", "śląskie": "Slaskie", "warmińsko-mazurskie": "Warminsko-Mazurskie",
  zachodniopomorskie: "Zachodniopomorskie", "łódzkie": "Lodzkie", lubelskie: "Lubelskie", mazowieckie: "Mazowieckie",
  podkarpackie: "Podkarpackie", "świętokrzyskie": "Swietokrzyskie", wielkopolskie: "Wielkopolskie",
};
export const KAT_SZCZEBEL: Record<string, string> = { Superscore_IV_Liga: "IV", "4_Liga": "IV", "5_Liga": "V", Klasa_okregowa: "OKR", Liga_okregowa: "OKR", Liga_Okregowa: "OKR", Klasa_A: "A", Klasa_B: "B", Klasa_C: "C" };

export interface GrupaRegio { kat: string; grupa: string; url: string; tytul: string; n: number; druzyny: { id: string; nazwa: string; bezMeczow?: boolean }[]; notki: string[] }
export interface WierszZgodnosci { liga: string; oficjalna: string; zrodlo: string; nGra: number; nZrodlo: number; brak: string[]; nadmiar: string[] }

/** Pobiera grupy województw (regiowyniki) i dopasowuje je do lig gry. Zwraca źródło, dopasowanie i ewentualną blokadę. */
export function grupyRegio(katalog: string, woj: string[], sezonRegio: string, bezSieci: boolean): {
  zrodlo: Record<string, GrupaRegio[]>; zgodnosc: Record<string, { grupy: WierszZgodnosci[]; bezOdpowiednika: string[] }>; log: string; blad?: string;
} {
  mkdirSync(katalog, { recursive: true });
  const slugi = woj.map((w) => WOJ_REGIO[w] ?? w);
  let log = "";
  if (!bezSieci) {
    const r = spawnSync("python3", ["-I", join(KORZEN_REPO, "scripts/audyt-wojewodztw/zgodnosc_pobierz.py"), katalog, slugi.join(",")],
      { encoding: "utf8", env: { ...process.env, DZ_SEZON_REGIO: sezonRegio }, timeout: 3 * 3600e3, maxBuffer: 64 << 20 });
    log += (r.stdout ?? "").split("\n").slice(-8).join("\n") + (r.stderr ?? "").slice(-1500);
    if (r.status !== 0) return { zrodlo: {}, zgodnosc: {}, log, blad: `zgodnosc_pobierz.py: kod ${r.status}` };
  }
  const pZr = join(katalog, "zrodlo.json");
  if (!existsSync(pZr)) return { zrodlo: {}, zgodnosc: {}, log, blad: "brak zrodlo.json (uruchom bez --bez-sieci)" };
  const z = spawnSync("npx", ["tsx", join(KORZEN_REPO, "scripts/audyt-wojewodztw/zgodnosc.ts"), katalog, "--woj", slugi.join(","), "--json"],
    { cwd: KORZEN_REPO, encoding: "utf8", timeout: 1800e3, maxBuffer: 256 << 20, env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=3500" } });
  if (z.status !== 0) return { zrodlo: {}, zgodnosc: {}, log: log + (z.stderr ?? "").slice(-1500), blad: `zgodnosc.ts: kod ${z.status}` };
  const zrodlo = JSON.parse(readFileSync(pZr, "utf8")) as Record<string, GrupaRegio[]>;
  const zgodnosc = JSON.parse(readFileSync(join(katalog, "zgodnosc.json"), "utf8"));
  return { zrodlo, zgodnosc, log };
}
