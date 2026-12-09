// Rozpoznanie źródeł: które oficjalne / publiczne źródła da się czytać legalnie (robots.txt, odpowiedź, zapora) → zrodla.md.
// Jedno zapytanie o robots.txt i jedno o stronę próbną na host (z pamięcią podręczną i odstępami rdzenia). Nic nie jest
// obchodzone: 403/405/429, wyzwanie anty-botowe albo zakaz robots.txt = źródło niedostępne dla programu.
import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { KLIENT, sonda } from "../rdzen/siec";
import { WYJ, SEZON } from "../rdzen/sciezki";
import { konfigSezonu, sezonDaty, type KonfigSezonu } from "../rdzen/konfigSezonu";

const zrodlaSezonu = (z: KonfigSezonu["zrodla"]): { nazwa: string; url: string; do: string; zasada?: string }[] => [
  { nazwa: "90minut.pl — transfery", url: `http://www.90minut.pl/transfery.php?id_sezon=${z.id90}&runda=2`, do: "transfery E/I/II liga (zielony/czerwony = pewne, czarny = przymiarka)" },
  { nazwa: "90minut.pl — karta klubu", url: `http://www.90minut.pl/skarb.php?id_klub=31&id_sezon=${z.id90}`, do: "trenerzy z datami, prezes, adres, pojemność, barwy, rok" },
  { nazwa: "90minut.pl — ligi regionalne", url: `http://www.90minut.pl/ligireg.php?id_sezon=${z.id90}&id_okreg=7`, do: "drugie źródło składów IV liga → klasa C, baraże" },
  { nazwa: "Transfermarkt — transfery ligi", url: `https://www.transfermarkt.pl/${z.ligiTM[0].slug}/transfers/wettbewerb/${z.ligiTM[0].kod}/plus/?saison_id=${z.rokTM}&s_w=w`, do: "transfery, wypożyczenia, powroty, kadry z numerami, sztaby" },
  { nazwa: "regiowyniki.pl — kalendarz", url: `https://regiowyniki.pl/kalendarz/Pilka_Nozna/${z.regio}/Opolskie/`, do: "składy grup IV liga → klasa C (16 woj.), stadiony z protokołów, herby" },
  { nazwa: "pl.wikipedia.org (wikitekst)", url: "https://pl.wikipedia.org/wiki/Ekstraklasa_w_pi%C5%82ce_no%C5%BCnej?action=raw", do: "sztaby, składy lig — TYLKO gdy nie 429", zasada: "429 = wycofanie bez ponawiania" },
  { nazwa: "en.wikipedia.org (wikitekst)", url: `https://en.wikipedia.org/wiki/${encodeURIComponent(z.en)}_UEFA_Conference_League?action=raw`, do: "polskie kluby w pucharach UEFA — TYLKO gdy nie 429", zasada: "429 = wycofanie bez ponawiania" },
  { nazwa: "Wikidata (EntityData)", url: "https://www.wikidata.org/wiki/Special:EntityData/Q181024.json", do: "identyfikatory, rok założenia — TYLKO gdy nie 429" },
  { nazwa: "futbolowo.pl", url: "https://futbolowo.pl/", do: "profile klubów: rok, barwy (pakiet nowego klubu)" },
  { nazwa: "laczynaspilka.pl", url: "https://www.laczynaspilka.pl/", do: "oficjalne rozgrywki PZPN — aplikacja JavaScript (treść ładowana skryptami); bez przeglądarki nie do odczytu" },
  { nazwa: "pzpn.pl", url: "https://www.pzpn.pl/", do: "uchwały i komunikaty (okna, przepisy) — PDF-y do ręcznej lektury" },
  { nazwa: "ekstraklasa.org", url: "https://www.ekstraklasa.org/", do: "oficjalne składy/kadry Ekstraklasy" },
  { nazwa: "1liga.org", url: "https://1liga.org/", do: "oficjalna strona I ligi" },
  { nazwa: "worldfootball.net", url: "https://www.worldfootball.net/", do: "transfery/kadry" },
  { nazwa: "sofascore.com", url: "https://www.sofascore.com/", do: "kadry" },
  { nazwa: "flashscore.pl", url: "https://www.flashscore.pl/", do: "kadry, tabele" },
  { nazwa: "OpenStreetMap Nominatim", url: "https://nominatim.openstreetmap.org/search?q=Opole&format=json&limit=1", do: "położenie stadionów (scripts/stadiony, ≤1 zapytanie/s)" },
];
const ZAKAZANE = ["facebook.com", "instagram.com", "google.com (wyszukiwarka)", "x.com / twitter.com", "tiktok.com"];

export async function rozpoznanie(plik?: string): Promise<number> {
  const wiersze: string[] = [];
  const sez = SEZON() || sezonDaty(new Date().toISOString().slice(0, 10));
  for (const z of zrodlaSezonu(konfigSezonu(sez).zrodla)) {
    const s = await sonda(z.url);
    const stan = s.blokada ? (/robots/.test(s.blokada) ? "⛔ zakaz / brak robots.txt" : /429/.test(s.blokada) ? "⏸ 429 — wycofanie" : `⛔ ${s.blokada}`) : s.status === 200 ? "✅ dostępne" : `⚠ HTTP ${s.status}`;
    wiersze.push(`| ${z.nazwa} | ${new URL(z.url).host} | ${s.robots} | ${stan} | ${z.do}${z.zasada ? ` (${z.zasada})` : ""} |`);
    console.log(`${z.nazwa}: ${stan}`);
  }
  const md = [
    "# Źródła danych programu aktualizacji świata — rozpoznanie", "",
    `Sezon: ${sez} · stan na: ${new Date().toISOString()} · klient: \`${KLIENT}\` (ogólna nazwa, bez podszywania się pod przeglądarkę)`, "",
    "Zasady: tylko publiczne strony bez logowania; robots.txt respektowany (niedostępny robots.txt = brak zgody); odstępy między zapytaniami",
    "i pamięć podręczna; 403/405/429, captcha, Cloudflare, AWS WAF („Human Verification”) = źródło pomijane do końca przebiegu, NIC nie jest",
    "obchodzone (bez czytników, proxy, przeglądarek bezgłowych). Wikipedia/Wikidane tylko bez 429. Źródła są wyłącznie w raportach programu, nigdy w UI gry.", "",
    "| źródło | host | robots.txt | odpowiedź | do czego |", "|---|---|---|---|---|", ...wiersze, "",
    `Nigdy (zasady projektu): ${ZAKAZANE.join(", ")}.`, "",
    "## Czego nie da się pozyskać legalnie automatem — obejście ręczne (pliki CSV w scripts/aktualizacja-swiata/reczne/)", "",
    "- Oficjalne kadry i zgłoszenia do rozgrywek (Extranet PZPN, laczynaspilka.pl — aplikacja JS / logowanie) → `reczne/transfery.csv`, `reczne/numery.csv`.",
    "- Numery na koszulkach, gdy Transfermarkt odpowiada wyzwaniem anty-botowym → `reczne/numery.csv` (albo ponowne uruchomienie następnego dnia — pamięć podręczna dociąga resztę).",
    "- Sztaby szkoleniowe poza pierwszym trenerem przy blokadzie Transfermarktu i 429 Wikipedii → `reczne/sztaby.csv`.",
    "- Nowe przepisy (uchwały PZPN w PDF), nazwy sponsorów lig regionalnych, nowe drużyny klasy C bez tabel w serwisach → `reczne/sezon.csv`.",
    "- Pełne nazwy prawne klubów (KRS) — brak dozwolonego źródła; gra używa nazw z tabel rozgrywek.",
  ];
  const cel = plik ?? join(WYJ(), "zrodla.md");
  mkdirSync(dirname(cel), { recursive: true });
  writeFileSync(cel, md.join("\n"));
  console.log(`Zapisano: ${cel}`);
  return 0;
}
