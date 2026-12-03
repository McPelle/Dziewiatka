// Emblematy rozgrywek reprezentacyjnych i federacji — własne stylizowane rysunki (SVG), oddające kształt i barwy prawdziwych
// znaków (puchar, kolorystyka), bez kopiowania plików logo (zasada gry: generatorNaszywek/README „Decyzja o logach” — chronione
// znaki rozgrywek reprezentacyjnych nie są dodawane jako pliki; naszywki na rękawie są tekstowe). Federacja: herbKadryUri() (stroje.ts).
import type { RodzajR } from "./typy";

interface Styl { tlo: string; akcent: string; tekst: string; napis: string; ksztalt: "puchar_uszy" | "puchar_kula" | "puchar_ln" | "gwiazdy" | "pilka" }
const STYL: Partial<Record<RodzajR, Styl>> = {
  LN: { tlo: "#0b1d4f", akcent: "#c0c6d0", tekst: "#ffffff", napis: "LIGA NARODÓW", ksztalt: "puchar_ln" },
  LN_BARAZ: { tlo: "#0b1d4f", akcent: "#c0c6d0", tekst: "#ffffff", napis: "LN BARAŻ", ksztalt: "puchar_ln" },
  LN_KO: { tlo: "#0b1d4f", akcent: "#e5c76b", tekst: "#ffffff", napis: "FINAL FOUR", ksztalt: "puchar_ln" },
  EL_EURO: { tlo: "#143cdb", akcent: "#e8e8ee", tekst: "#ffffff", napis: "EL. EURO", ksztalt: "puchar_uszy" },
  EURO: { tlo: "#143cdb", akcent: "#e8e8ee", tekst: "#ffffff", napis: "EURO", ksztalt: "puchar_uszy" },
  BARAZ: { tlo: "#143cdb", akcent: "#e8e8ee", tekst: "#ffffff", napis: "BARAŻE", ksztalt: "puchar_uszy" },
  EL_MS: { tlo: "#0d0d12", akcent: "#d9b23c", tekst: "#ffffff", napis: "EL. MŚ", ksztalt: "puchar_kula" },
  MS: { tlo: "#0d0d12", akcent: "#d9b23c", tekst: "#ffffff", napis: "MŚ", ksztalt: "puchar_kula" },
  MS_U20: { tlo: "#0d0d12", akcent: "#d9b23c", tekst: "#ffffff", napis: "MŚ U-20", ksztalt: "puchar_kula" },
  MS_U17: { tlo: "#0d0d12", akcent: "#d9b23c", tekst: "#ffffff", napis: "MŚ U-17", ksztalt: "puchar_kula" },
  EL_U21: { tlo: "#1b2a6b", akcent: "#c9ccd6", tekst: "#ffffff", napis: "EL. ME U-21", ksztalt: "puchar_uszy" },
  BARAZ_U21: { tlo: "#1b2a6b", akcent: "#c9ccd6", tekst: "#ffffff", napis: "BARAŻ U-21", ksztalt: "puchar_uszy" },
  ME_U21: { tlo: "#1b2a6b", akcent: "#c9ccd6", tekst: "#ffffff", napis: "ME U-21", ksztalt: "puchar_uszy" },
  U19_R2: { tlo: "#22306e", akcent: "#c9ccd6", tekst: "#ffffff", napis: "ME U-19", ksztalt: "puchar_uszy" },
  U19_R3: { tlo: "#22306e", akcent: "#c9ccd6", tekst: "#ffffff", napis: "ME U-19", ksztalt: "puchar_uszy" },
  ME_U19: { tlo: "#22306e", akcent: "#c9ccd6", tekst: "#ffffff", napis: "ME U-19", ksztalt: "puchar_uszy" },
  U17_R1: { tlo: "#2a3a7a", akcent: "#c9ccd6", tekst: "#ffffff", napis: "ME U-17", ksztalt: "puchar_uszy" },
  U17_R2: { tlo: "#2a3a7a", akcent: "#c9ccd6", tekst: "#ffffff", napis: "ME U-17", ksztalt: "puchar_uszy" },
  ME_U17: { tlo: "#2a3a7a", akcent: "#c9ccd6", tekst: "#ffffff", napis: "ME U-17", ksztalt: "puchar_uszy" },
  EL_U20: { tlo: "#0e4d6b", akcent: "#e8e8ee", tekst: "#ffffff", napis: "ELITE LEAGUE", ksztalt: "gwiazdy" },
  SYRENKA: { tlo: "#d7112b", akcent: "#ffffff", tekst: "#ffffff", napis: "SYRENKA", ksztalt: "pilka" },
  TOW: { tlo: "#d7112b", akcent: "#ffffff", tekst: "#ffffff", napis: "TOWARZYSKI", ksztalt: "pilka" },
};

function figura(k: Styl["ksztalt"], a: string): string {
  switch (k) {
    case "puchar_uszy": // srebrny puchar z dużymi uchwytami (styl trofeum mistrzostw Europy)
      return `<path d="M44 26 H76 L72 62 C70 72 64 76 60 76 C56 76 50 72 48 62 Z" fill="${a}"/><path d="M44 30 C30 30 30 52 47 56 M76 30 C90 30 90 52 73 56" fill="none" stroke="${a}" stroke-width="4"/><rect x="54" y="76" width="12" height="10" fill="${a}"/><rect x="46" y="86" width="28" height="7" rx="2" fill="${a}"/>`;
    case "puchar_kula": // złota statuetka podtrzymująca kulę (styl trofeum mistrzostw świata)
      return `<circle cx="60" cy="30" r="13" fill="${a}"/><path d="M50 40 C46 52 52 60 54 72 H66 C68 60 74 52 70 40 C66 46 54 46 50 40 Z" fill="${a}"/><rect x="50" y="72" width="20" height="8" fill="#2a7a3a"/><rect x="47" y="80" width="26" height="11" rx="2" fill="${a}"/>`;
    case "puchar_ln": // smukły puchar na wysokiej podstawie (styl trofeum Ligi Narodów)
      return `<path d="M48 22 H72 L68 52 C66 60 54 60 52 52 Z" fill="${a}"/><rect x="57" y="58" width="6" height="18" fill="${a}"/><path d="M44 76 H76 L72 92 H48 Z" fill="${a}"/>`;
    case "gwiazdy":
      return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t = (i / 8) * Math.PI * 2, x = 60 + Math.cos(t) * 24, y = 56 + Math.sin(t) * 24; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${a}"/>`; }).join("") + `<circle cx="60" cy="56" r="11" fill="none" stroke="${a}" stroke-width="3"/>`;
    default:
      return `<circle cx="60" cy="56" r="26" fill="#ffffff" stroke="${a}" stroke-width="3"/><path d="M60 42 L71 50 L67 63 H53 L49 50 Z" fill="#1b1b1f"/>`;
  }
}

const pamiec = new Map<string, string>();
/** Emblemat rozgrywek (data URI SVG, 120×140). */
export function emblematRozgrywek(r: RodzajR): string {
  const hit = pamiec.get(r); if (hit) return hit;
  const s = STYL[r] ?? STYL.TOW!;
  const fs = s.napis.length > 10 ? 11 : s.napis.length > 7 ? 13 : 16;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140"><rect x="2" y="2" width="116" height="136" rx="18" fill="${s.tlo}" stroke="${s.akcent}" stroke-width="3"/>${figura(s.ksztalt, s.akcent)}<text x="60" y="122" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${fs}" fill="${s.tekst}" text-anchor="middle">${s.napis}</text></svg>`;
  const u = "data:image/svg+xml;utf8," + encodeURIComponent(svg); pamiec.set(r, u); return u;
}
