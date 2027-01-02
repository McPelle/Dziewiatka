// UBRANIE 3D Z UBIORU OSOBY (plan 9.6): rodzaj góry i spodni wprost z danych (ui/ubiorOsob.ts — służby, media, goście, kibice; engine/generatorUbioru — sztab),
// barwy te same co dotąd. Moduł czysty (bez three.js); kształty i materiały: three/odziez4k.ts.
import type { UbiorSztabu } from "../engine/generatorUbioru/lawka";
import type { OdziezOsoby } from "./three/odziez4k";
import type { UbiorOsoby } from "./ubiorOsob";

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const skl = (hex: string) => { const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (v: number[]) => "#" + v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
const ku = (a: string, b: string, t: number) => { const p = skl(a), q = skl(b); return hex(p.map((x, i) => x + (q[i] - x) * t)); };
const niebieski = (c: string) => { const [r, , b] = skl(c); return b > r + 12; };
/** Dżins i spodnie codzienne: przetarcia jaśniejsze, nić ruda na granatowych, w kolorze na pozostałych. */
const jeansy = (sp: string) => ({ spodnie: "jeansy" as const, sp1: niebieski(sp) ? ku(sp, "#4a6a9a", 0.35) : sp, sp2: ku(sp, "#b8c6da", niebieski(sp) ? 0.45 : 0.16), sp3: niebieski(sp) ? "#b98a4a" : ku(sp, "#000000", 0.4) });
const KRAWATY = ["#7a1f2b", "#1d3d7a", "#3a3d45", "#2f5f4f", "#5b4a2a"], CIEMNA_KURTKA = "#1b1f27";

/** Ubranie osoby spoza drużyn: garnitur, kurtka, kamizelka z napisem, mundur, bluza albo sweter; krótki rękaw bez warstw — sama koszulka. */
/** Dwie szafy po scaleniu gałęzi: true — odziez4k (plan 9.6, ta sama siatka na każdym planie), false — bryły odziez3d (sesja ubiorów). Osoba nosi zawsze tylko jedną z nich. */
export const szafa4k = (): boolean => !(globalThis as { __bezSzafy4k?: boolean }).__bezSzafy4k;
export function ubranieOsoby(u: UbiorOsoby): OdziezOsoby | undefined {
  if (!szafa4k()) return undefined;
  const o = ubranieBezSzalika(u); return u.szalik ? { ...o, szalik: u.barwyKlubu ?? [u.kolorCzapki, u.dodatek] } : o;
}
function ubranieBezSzalika(u: UbiorOsoby): OdziezOsoby {
  const h = h32(`${u.rola}|${u.koszulka}|${u.spodnie}|${u.buty}|${u.kolorCzapki}|${u.numerKamizelki ?? ""}`), sluzba = ["steward", "ochrona", "porzadkowy", "ratownik", "robotnik", "greenkeeper"].includes(u.rola), krotki = !u.dlugiRekaw, dresowe = u.rola === "podajacy" || u.rola === "eskorta";
  const dol = u.garnitur ? { spodnie: "garnitur" as const, sp1: u.spodnie } : u.rola === "policjant" || sluzba || u.rola === "operator" ? (u.rola === "steward" || u.rola === "porzadkowy") && h % 5 < 3 ? jeansy(u.spodnie) /* JL1: własne spodnie, nie mundur */ : { spodnie: "bojowki" as const, sp1: u.spodnie, sp3: "#0e0f12" } : dresowe ? { spodnie: "dresy" as const, sp1: u.spodnie, sp2: u.dodatek } : jeansy(u.spodnie);
  if (u.krojVip) { const k = u.krojVip; return { spodnie: "garnitur", sp1: k.spodnie, gora: k.gora === "koszula" ? "mundur" : k.gora, c1: k.c1, c2: k.koszula, c3: k.gora === "marynarka" ? k.krawat ?? k.koszula : k.c1, kobieta: k.kob }; }
  if (u.garnitur && !u.kurtka) { const krawat = ["prezes", "vip", "dyrektor"].includes(u.rola); return { ...dol, gora: "marynarka", c1: u.koszulka, c2: krawat ? "#eef1f4" : u.dodatek, c3: krawat ? u.dodatek : h % 2 ? KRAWATY[(h >>> 3) % KRAWATY.length] : u.dodatek }; }
  if (u.rola === "policjant" && u.czapka === "kask") return { ...dol, gora: "kamizelka", c1: "#1a1f29", c2: u.koszulka, c3: "#0d0e10", tasma: false, krotki }; // prewencja: kamizelka ochronna na rękawach munduru
  if (u.rola === "policjant") return { ...dol, gora: "mundur", c1: u.koszulka, c2: u.dodatek, c3: "#0d0e10", krotki };
  if (u.napis && (sluzba || u.rola === "fotoreporter")) return { ...dol, gora: "kamizelka", c1: u.koszulka, c2: u.dodatek === u.koszulka ? CIEMNA_KURTKA : u.dodatek, krotki, tasma: u.rola !== "fotoreporter" };
  if (u.kurtka) return { ...dol, gora: !u.garnitur && h % 3 === 0 ? "puchowka" : "kurtka", c1: u.koszulka, c2: u.dodatek };
  if (u.dlugiRekaw && u.rola !== "podajacy") return { ...dol, gora: u.rola === "pirotechnik" || (["kibic", "gniazdowy", "rodzina", "skaut", "fotoreporter", "operator"].includes(u.rola) && h % 5 < 3) ? "bluza" : "sweter", c1: u.koszulka, c2: u.dodatek === u.koszulka ? "#e4e4e0" : u.dodatek };
  return { ...dol, gora: null, c1: u.koszulka, c2: u.dodatek };
}
/** Ubranie członka sztabu z generatora ubioru ławki (garnitur, płaszcz, kurtka, dres, bluza, polo, odzież medyczna). */
export function ubranieSztabu(ub: UbiorSztabu): OdziezOsoby | undefined {
  if (!szafa4k()) return undefined;
  const o = ubranieSztabuBezSzalika(ub); return ub.szalik ? { ...o, szalik: ub.barwyKlubu ?? [ub.kolor, ub.dodatek] } : o;
}
function ubranieSztabuBezSzalika(ub: UbiorSztabu): OdziezOsoby {
  const eleg = ub.gora === "garnitur" || ub.gora === "plaszcz", dol = eleg ? { spodnie: "garnitur" as const, sp1: ub.spodnie } : { spodnie: "dresy" as const, sp1: ub.spodnie, sp2: ub.dodatek };
  switch (ub.gora) {
    case "garnitur": return { ...dol, gora: "marynarka", c1: ub.kolor, c2: "#eef1f4", c3: ub.krawat ?? "#eef1f4" };
    case "plaszcz": case "kurtkaMedyczna": case "dres": return { ...dol, gora: "kurtka", c1: ub.kolor, c2: ub.dodatek };
    case "kurtkaSztabu": return { ...dol, gora: "puchowka", c1: ub.kolor, c2: ub.dodatek };
    case "bluzaSztabu": return { ...dol, gora: "sweter", c1: ub.kolor, c2: ub.dodatek };
    case "kamizelkaMedyczna": return { ...dol, gora: "kamizelka", c1: ub.kolor, c2: ub.dodatek, krotki: true };
    default: return { ...dol, gora: null, c1: ub.kolor, c2: ub.dodatek };
  }
}
