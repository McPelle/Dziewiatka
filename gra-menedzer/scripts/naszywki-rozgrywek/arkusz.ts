// Arkusz wszystkich odznak rozgrywek (HTML) — do obejrzenia/zrzutu: npx tsx scripts/naszywki-rozgrywek/arkusz.ts <wyjscie.html>
import { writeFileSync } from "node:fs";
import { uriOdznakiRozgrywek, uriOdznakiTekstowej } from "../../src/ui/odznakaRekawa";
import type { Emblemat } from "../../src/engine/generatorNaszywek";
type O = Extract<Emblemat, { typ: "odznaka" }>;
const lista: [string, O | string][] = [
  ["Puchar Polski", { typ: "odznaka", wzor: "pp" }], ["PP ZPN (WZPN)", { typ: "odznaka", wzor: "ppZpn", podpis: "WZPN" }], ["Superpuchar", { typ: "odznaka", wzor: "superpuchar" }],
  ["Liga Mistrzów", { typ: "odznaka", wzor: "lm" }], ["LM obrońca ×1", { typ: "odznaka", wzor: "lm", wariant: "obronca", liczba: 1 }], ["LM honorowa ×15", { typ: "odznaka", wzor: "lm", wariant: "honor", liczba: 15 }],
  ["Liga Europy", { typ: "odznaka", wzor: "le" }], ["LE obrońca", { typ: "odznaka", wzor: "le", wariant: "obronca", liczba: 1 }], ["Liga Konferencji", { typ: "odznaka", wzor: "lk" }], ["LK obrońca", { typ: "odznaka", wzor: "lk", wariant: "obronca", liczba: 1 }],
  ["Klubowy MŚ", { typ: "odznaka", wzor: "klubowyMS", rok: 2025 }],
  ["Liga Narodów", { typ: "odznaka", wzor: "ln" }], ["LN finały", { typ: "odznaka", wzor: "lnFinaly" }], ["LN obrońca", { typ: "odznaka", wzor: "ln", wariant: "obronca", rok: 2025 }],
  ["El. EURO", { typ: "odznaka", wzor: "elEuro", rok: 2028 }], ["EURO", { typ: "odznaka", wzor: "euro", rok: 2028 }], ["El. MŚ", { typ: "odznaka", wzor: "elMs", rok: 2030 }], ["MŚ", { typ: "odznaka", wzor: "ms", rok: 2030 }],
  ["El. ME U-21", { typ: "odznaka", wzor: "elU21" }], ["ME U-21", { typ: "odznaka", wzor: "u21", rok: 2027 }], ["El. ME U-19", { typ: "odznaka", wzor: "elU19" }], ["ME U-19", { typ: "odznaka", wzor: "u19", rok: 2027 }],
  ["El. ME U-17", { typ: "odznaka", wzor: "elU17" }], ["ME U-17", { typ: "odznaka", wzor: "u17", rok: 2027 }], ["MŚ U-20", { typ: "odznaka", wzor: "msU20", rok: 2027 }], ["MŚ U-17", { typ: "odznaka", wzor: "msU17", rok: 2027 }],
  ["Copa América", { typ: "odznaka", wzor: "kontynentalny", podpis: "Copa América", konf: "CONMEBOL" }], ["El. PNA", { typ: "odznaka", wzor: "elKontynentalny", podpis: "PNA", konf: "CAF" }], ["Puchar Azji", { typ: "odznaka", wzor: "kontynentalny", podpis: "Puchar Azji", konf: "AFC" }],
  ["IO", { typ: "odznaka", wzor: "olimpijski", rok: 2028 }], ["Mistrz świata", { typ: "odznaka", wzor: "mistrzSwiata", rok: 2026 }], ["Gwiazdki ×5", { typ: "odznaka", wzor: "gwiazdki", liczba: 5 }], ["Gwiazdki ×2", { typ: "odznaka", wzor: "gwiazdki", liczba: 2 }],
  ["RESPECT", "RESPECT"], ["NO TO RACISM", "NO TO RACISM"], ["#EQUALGAME", "#EQUALGAME"], ["NO DISCRIMINATION", "NO DISCRIMINATION"],
];
const kom = lista.map(([n, e]) => { const o = typeof e === "string" ? uriOdznakiTekstowej(e, "#ffffff", "#0b1d4f") : uriOdznakiRozgrywek(e);
  return `<div class="k"><div class="i"><img src="${o.uri}" style="height:110px"></div><div class="m"><img src="${o.uri}" style="height:14px"></div><div>${n}</div></div>`; }).join("");
writeFileSync(process.argv[2] ?? "arkusz.html", `<!doctype html><meta charset="utf-8"><style>body{background:#2b2f36;color:#eee;font:12px sans-serif;display:flex;flex-wrap:wrap;gap:8px;padding:8px}.k{width:150px;text-align:center}.i{height:115px;display:flex;align-items:center;justify-content:center}.m{background:#c8102e;padding:4px;margin:3px auto;width:60px}</style>${kom}`);
