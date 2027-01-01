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
const jasnosc = (c: string) => { const [r, g, b] = skl(c); return (0.3 * r + 0.55 * g + 0.15 * b) / 255; };
/** Krawat w barwie klubu: głęboki odcień jedwabiu; biel i bardzo jasne barwy — granat albo ciemniejsza barwa klubu (biały krawat na białej koszuli znikał). */
const barwaKrawata = (c: string, klub?: [string, string]) => { const k = jasnosc(c) > 0.66 ? klub?.find((x) => jasnosc(x) <= 0.66) ?? "#1d2f57" : c; return ku(k, "#101218", jasnosc(k) > 0.3 ? 0.22 : 0.06); };
/** 2.4.0: dobór dodatków do garnituru i płaszcza z cech osoby: odcień koszuli, wzór krawata (prążek, pasy, kropki, szeroki pas), poszetka. */
function dodatkiGarnituru(h: number, krawat?: string): Pick<OdziezOsoby, "c2" | "c3" | "krawat2" | "wzorKrawata" | "poszetka"> {
  const koszula = krawat ? ["#eef1f4", "#eef1f4", "#dfe9f5", "#eceff3"][h % 4] : ["#eef1f4", "#dbe6f3", "#eef1f4", "#16181d", "#e9e6e1"][h % 5], w = ((h >>> 5) % 5) as 0 | 1 | 2 | 3 | 4, wz = (w === 4 ? 0 : w) as 0 | 1 | 2 | 3;
  return { c2: koszula, c3: krawat ?? koszula, ...(krawat ? { wzorKrawata: wz, krawat2: wz === 3 ? ku(krawat, "#0d0f14", 0.5) : ku(krawat, "#e8ecf2", 0.62) } : {}), ...((h >>> 9) % 3 === 0 ? { poszetka: (h >>> 11) % 2 || !krawat ? "#eef1f4" : ku(krawat, "#eef1f4", 0.35) } : {}) };
}

/** Ubranie osoby spoza drużyn: garnitur, kurtka, kamizelka z napisem, mundur, bluza albo sweter; krótki rękaw bez warstw — sama koszulka. */
/** Dwie szafy po scaleniu gałęzi: true — odziez4k (plan 9.6, ta sama siatka na każdym planie), false — bryły odziez3d (sesja ubiorów). Osoba nosi zawsze tylko jedną z nich. */
export const szafa4k = (): boolean => !(globalThis as { __bezSzafy4k?: boolean }).__bezSzafy4k;
export function ubranieOsoby(u: UbiorOsoby): OdziezOsoby | undefined {
  if (!szafa4k()) return undefined;
  const o = ubranieBezSzalika(u); return u.szalik ? { ...o, szalik: u.barwyKlubu ?? [u.kolorCzapki, u.dodatek] } : o;
}
function ubranieBezSzalika(u: UbiorOsoby): OdziezOsoby {
  const h = h32(`${u.rola}|${u.koszulka}|${u.spodnie}|${u.buty}|${u.kolorCzapki}|${u.numerKamizelki ?? ""}`), sluzba = ["steward", "ochrona", "porzadkowy", "ratownik", "robotnik", "greenkeeper"].includes(u.rola), krotki = !u.dlugiRekaw, dresowe = u.rola === "podajacy" || u.rola === "eskorta";
  const dol = u.garnitur ? { spodnie: "garnitur" as const, sp1: u.spodnie } : u.rola === "policjant" || sluzba || u.rola === "operator" ? { spodnie: "bojowki" as const, sp1: u.spodnie, sp3: "#0e0f12" } : dresowe ? { spodnie: "dresy" as const, sp1: u.spodnie, sp2: u.dodatek } : jeansy(u.spodnie);
  if (u.garnitur) { const urzad = ["prezes", "vip", "dyrektor"].includes(u.rola), kr = urzad ? barwaKrawata(u.dodatek) : h % 2 ? KRAWATY[(h >>> 3) % KRAWATY.length] : undefined, d = dodatkiGarnituru(h, kr), c2 = urzad || u.kurtka ? d.c2 : u.dodatek; return { ...dol, ...d, gora: u.kurtka ? "plaszcz" : "marynarka", c1: u.koszulka, c2, c3: kr ?? c2 }; } // kobieta: bez krawata (odziez4k.ubierz4k)
  if (u.rola === "policjant" && u.czapka === "kask") return { ...dol, gora: "kamizelka", c1: "#1a1f29", c2: u.koszulka, c3: "#0d0e10", tasma: false, krotki }; // prewencja: kamizelka ochronna na rękawach munduru
  if (u.rola === "policjant") return { ...dol, gora: "mundur", c1: u.koszulka, c2: u.dodatek, c3: "#0d0e10", krotki };
  if (u.napis && (sluzba || u.rola === "fotoreporter")) return { ...dol, gora: "kamizelka", c1: u.koszulka, c2: u.dodatek === u.koszulka ? CIEMNA_KURTKA : u.dodatek, krotki, tasma: u.rola !== "fotoreporter" };
  if (u.kurtka) return { ...dol, gora: h % 3 === 0 ? "puchowka" : "kurtka", c1: u.koszulka, c2: u.dodatek };
  if (u.dlugiRekaw && u.rola !== "podajacy") return { ...dol, gora: u.rola === "pirotechnik" || (["kibic", "gniazdowy", "rodzina", "skaut", "fotoreporter", "operator"].includes(u.rola) && h % 5 < 3) ? "bluza" : "sweter", c1: u.koszulka, c2: u.dodatek === u.koszulka ? "#e4e4e0" : u.dodatek };
  return { ...dol, gora: null, c1: u.koszulka, c2: u.dodatek };
}
/** Ubranie członka sztabu z generatora ubioru ławki (garnitur, płaszcz, kurtka, dres, bluza, polo, odzież medyczna). */
export function ubranieSztabu(ub: UbiorSztabu): OdziezOsoby | undefined {
  if (!szafa4k()) return undefined;
  const o = ubranieSztabuBezSzalika(ub); return ub.szalik ? { ...o, szalik: ub.barwyKlubu ?? [ub.kolor, ub.dodatek] } : o;
}
function ubranieSztabuBezSzalika(ub: UbiorSztabu): OdziezOsoby {
  const eleg = ub.gora === "garnitur" || ub.gora === "plaszcz", h = h32(`${ub.kolor}|${ub.dodatek}|${ub.krawat ?? ""}|${(ub.barwyKlubu ?? []).join("|")}`), dol = eleg ? { spodnie: "garnitur" as const, sp1: ub.gora === "garnitur" ? ub.kolor : ub.spodnie /* garnitur: spodnie z tej samej tkaniny */ } : { spodnie: "dresy" as const, sp1: ub.spodnie, sp2: ub.dodatek };
  switch (ub.gora) {
    case "garnitur": return { ...dol, ...dodatkiGarnituru(h, ub.krawat ? barwaKrawata(ub.krawat, ub.barwyKlubu) : undefined), gora: "marynarka", c1: ub.kolor };
    case "plaszcz": return { ...dol, ...dodatkiGarnituru(h, h % 5 < 3 ? barwaKrawata(ub.dodatek, ub.barwyKlubu) : undefined), gora: "plaszcz", c1: ub.kolor }; // 2.4.0: prawdziwy płaszcz do kolan, dotąd kurtka na zamek
    case "kurtkaMedyczna": case "dres": return { ...dol, gora: "kurtka", c1: ub.kolor, c2: ub.dodatek };
    case "kurtkaSztabu": return { ...dol, gora: "puchowka", c1: ub.kolor, c2: ub.dodatek };
    case "bluzaSztabu": return { ...dol, gora: "sweter", c1: ub.kolor, c2: ub.dodatek };
    case "kamizelkaMedyczna": return { ...dol, gora: "kamizelka", c1: ub.kolor, c2: ub.dodatek, krotki: true };
    default: return { ...dol, gora: null, c1: ub.kolor, c2: ub.dodatek };
  }
}
