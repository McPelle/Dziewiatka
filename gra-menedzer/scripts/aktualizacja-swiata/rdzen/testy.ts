// Testy gry po zastosowaniu zmian — istniejące testery projektu, uruchamiane przez KOLEJKĘ CIĘŻKICH POLECEŃ (flock),
// jeśli plik blokady istnieje (DZ_CIEZKIE_LOCK albo domyślny w scratchpadzie sesji); na zwykłym komputerze — bez kolejki.
import { spawnSync } from "child_process";
import { existsSync } from "fs";
import { KORZEN_REPO, naGlownymDrzewie } from "./sciezki";

const LOCK = process.env.DZ_CIEZKIE_LOCK ?? (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/ciezkie.lock";

export interface WynikTestu { nazwa: string; ok: boolean; wynik: string }

function uruchom(nazwa: string, polecenie: string, limitMin = 30): WynikTestu {
  const cmd = existsSync(LOCK) ? `flock ${JSON.stringify(LOCK)} -c ${JSON.stringify(polecenie)}` : polecenie;
  const r = spawnSync("bash", ["-c", cmd], { cwd: KORZEN_REPO, encoding: "utf8", timeout: limitMin * 60e3, env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=3500" } });
  const wyj = ((r.stdout ?? "") + (r.stderr ?? "")).trim().split("\n");
  return { nazwa, ok: r.status === 0, wynik: `kod ${r.status ?? "przerwany"}; ${wyj.slice(-3).join(" ⏎ ").slice(0, 400)}` };
}

/** Zestaw testów po zastosowaniu. `pelne` = także testy-gry (kilka minut). Na kopii danych testy gry nie mają sensu
 *  (testery importują src/ z głównego drzewa) — wtedy zwracamy informację, a walidacja plików i tak się odbywa. */
export function testyGry(pelne: boolean, dodatkowe: { nazwa: string; polecenie: string }[] = []): WynikTestu[] {
  if (!naGlownymDrzewie()) return [{ nazwa: "testy gry", ok: true, wynik: "POMINIĘTE — praca na kopii danych (--gra); testery gry importują główne drzewo. Po decyzji koordynatora uruchom na głównym drzewie." }];
  const out: WynikTestu[] = [];
  out.push(uruchom("tester herbów transferów", "npx tsx scripts/herby-transferow/tester.ts --bez-symulacji", 15));
  out.push(uruchom("osoby generowane od III ligi (nowa gra, 5 ścieżek)", "npx tsx scripts/osoby-generowane/test-nowa-gra.ts 5 2026", 15));
  for (const d of dodatkowe) out.push(uruchom(d.nazwa, d.polecenie, 30));
  if (pelne) out.push(uruchom("testy-gry --szybko", "npx tsx scripts/testy-gry/uruchom.ts --szybko", 40));
  return out;
}
