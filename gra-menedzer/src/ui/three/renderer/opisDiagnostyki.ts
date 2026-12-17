// Ludzkie opisy diagnostyki silnika 3D (Ustawienia → Grafika). Czyste funkcje — bez React i three.js,
// przenośne na Androida/iOS. Bez nazw producentów GPU (dla gracza niezrozumiałe, np. „apple apple”).

export type StanSondyGpu =
  | { stan: "sprawdzam" } | { stan: "brak-api" } | { stan: "brak-adaptera" } | { stan: "blad" }
  | { stan: "dostepne"; programowe?: boolean };

export function opisSondyGpu(s: StanSondyGpu): string {
  switch (s.stan) {
    case "sprawdzam": return "WebGPU: sprawdzam…";
    case "brak-api": return "WebGPU: niedostępne w tej przeglądarce";
    case "brak-adaptera": return "WebGPU: niedostępne na tym urządzeniu (sterownik lub blokada GPU)";
    case "blad": return "WebGPU: nie udało się sprawdzić";
    case "dostepne": return s.programowe ? "WebGPU: dostępne tylko programowo (wolniej niż WebGL)" : "WebGPU: dostępne na tym urządzeniu";
  }
}

/** Powód wyboru silnika w języku gracza (bez nazw adapterów i technicznych skrótów). */
export function opisPowodu(powod: string): string {
  const p = (powod || "").trim();
  if (/scena tylko WebGL|bez portu WebGPU/.test(p)) return "ta scena nie ma jeszcze wersji WebGPU";
  if (/wybór w ustawieniach/.test(p)) return "tak wybrano w ustawieniach";
  if (/niedawna awaria WebGPU/.test(p)) return "po niedawnym problemie z WebGPU na tym urządzeniu";
  if (/tylko programowe/.test(p)) return "WebGPU działa tu tylko programowo, WebGL jest szybszy";
  if (/przeglądarka bez WebGPU/.test(p)) return "przeglądarka nie obsługuje WebGPU";
  if (/bez HTTPS/.test(p)) return "WebGPU wymaga bezpiecznego połączenia";
  if (/brak adaptera/.test(p)) return "WebGPU niedostępne na tym urządzeniu";
  if (/start WebGPU nieudany|sonda WebGPU/.test(p)) return "WebGPU nie wystartowało, gra przełączyła się na WebGL";
  if (/^WebGPU( \(|$)|WebGPU dostępne/.test(p)) return "";
  if (/poza przeglądarką|ścieżka synchroniczna/.test(p)) return "";
  return "";
}

export function opisOstatniejSceny(tryb: "webgpu" | "webgl", powod: string): string {
  const silnik = tryb === "webgpu" ? "WebGPU" : "WebGL";
  const pw = opisPowodu(powod);
  return `Ostatnia scena 3D działała na ${silnik}${pw ? ` (${pw})` : ""}.`;
}
