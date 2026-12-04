// Blok drużyny (widoczny pressing): wysokość linii obrony i pierwszej linii pressingu, kompaktowość i szerokość —
// z nastawienia, instrukcji gracza (linia obrony, linia pressingu, pułapka), charakteru trenera AI (styl pressingu),
// wyniku i minuty (prowadzący cofa się, goniący wychodzi wyżej), zmęczenia (zmęczona drużyna nie utrzyma wysokiej
// linii) i szybkości obrońców (wolni stoperzy grają niżej). Realne punkty odniesienia (m od własnej bramki, boisko 105 m):
// niski blok ~20–28 m, średni ~30–38 m, wysoki ~40–50 m; odległość linii obrony od napastników 25–40 m.
import type { StanGry, Zawodnik, Nastawienie } from "../types";
import { detale, IDX } from "../umiejetnosci";
import { charakterTrenera } from "../generatorAkcji/trenerAI";
import type { BlokDruzyny } from "./typy";

interface ZespolMin { klubId: string; naBoisku: string[]; nastawienie: Nastawienie; formacja: string }

const BAZA: Record<Nastawienie, number> = { autobus: 21, obronne: 28, zrownowazone: 34, ofensywne: 40 };
const um = (z: Zawodnik, k: keyof typeof IDX) => detale(z)[IDX[k]];

/** Blok drużyny w danej minucie. `roznica` — bramki tej drużyny minus rywala; `okrzyk` — okrzyk gracza z ławki. */
export function blokDruzyny(s: StanGry, z: ZespolMin, roznica: number, min: number, okrzyk?: string): BlokDruzyny {
  const moj = z.klubId === s.mojKlub;
  const xi = z.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean);
  let linia = BAZA[z.nastawienie] ?? 34;
  let intens = z.nastawienie === "ofensywne" ? 0.6 : z.nastawienie === "obronne" ? 0.35 : z.nastawienie === "autobus" ? 0.15 : 0.45;
  let pulapka = false;
  if (moj) {
    const t = s.taktyka;
    if (t.liniaObrony === "wysoka") linia += 6; else if (t.liniaObrony === "niska") linia -= 6;
    if (t.pressing === "wysoki" || okrzyk === "pressing") intens += 0.3; else if (t.pressing === "niski") intens -= 0.2;
    if (t.liniaPressingu === "wysoka") { linia += 3; intens += 0.1; } else if (t.liniaPressingu === "niska") { linia -= 3; intens -= 0.1; }
    pulapka = !!t.pulapka;
  } else {
    const ch = charakterTrenera(s, z.klubId);
    if (ch.styl === "pressing") { linia += 6; intens += 0.3; } else if (ch.styl2 === "pressing") { linia += 3; intens += 0.15; }
    if (ch.styl === "kontra") { linia -= 5; intens -= 0.15; }
    if (ch.styl === "posiadanie") linia += 3;
    pulapka = ch.styl === "pressing" && ch.ryzyko > 0.55;
  }
  // wynik i minuta: prowadzący w końcówce cofa się, goniący podnosi linię
  if (min >= 60) { if (roznica > 0) { linia -= 2 + (min - 60) / 10; intens -= 0.1; } else if (roznica < 0) { linia += 2 + (min - 60) / 8; intens += 0.15; } }
  // zmęczenie: średnia kondycja < 72 — linia schodzi, blok się rozciąga
  const kond = xi.length ? xi.reduce((a, p) => a + (p.kondycja ?? 90), 0) / xi.length : 90;
  const zmecz = Math.max(0, 72 - kond);
  linia -= zmecz * 0.25; intens -= zmecz * 0.012;
  // szybkość obrońców: wolni stoperzy nie zaryzykują wysokiej linii
  const obr = xi.filter((p) => p.poz === "OBR");
  if (obr.length) { const szyb = obr.reduce((a, p) => a + um(p, "szyb") * 0.6 + um(p, "przysp") * 0.4, 0) / obr.length; linia += (szyb - 55) * 0.08; }
  // dyscyplina pracy w pressingu (praca, wytrzymałość) — wpływa na kompaktowość
  const praca = xi.length ? xi.reduce((a, p) => a + um(p, "prac") * 0.5 + um(p, "zesp") * 0.5, 0) / xi.length : 50;
  linia = Math.max(16, Math.min(52, linia));
  intens = Math.max(0, Math.min(1, intens));
  const dlugosc = Math.max(24, Math.min(44, 38 - intens * 8 - (praca - 50) * 0.08 + zmecz * 0.3));
  const [o, p] = (z.formacja.split("-").map(Number) as number[]);
  const szerokosc = Math.max(36, Math.min(56, 44 + ((o ?? 4) >= 5 ? 4 : 0) - ((p ?? 4) >= 5 ? 2 : 0) + (moj && s.taktyka.szerokosc === "szeroka" ? 6 : moj && s.taktyka.szerokosc === "waska" ? -5 : 0)));
  const pressing = Math.min(100, linia + dlugosc + intens * 10);
  const rodzaj: BlokDruzyny["rodzaj"] = z.nastawienie === "autobus" || linia < 22 ? "autobus" : linia < 30 ? "niski" : linia < 40 ? "sredni" : "wysoki";
  return { linia: Math.round(linia * 10) / 10, pressing: Math.round(pressing * 10) / 10, dlugosc: Math.round(dlugosc * 10) / 10, szerokosc: Math.round(szerokosc), intensywnosc: Math.round(intens * 100) / 100, rodzaj, pulapka };
}

export const NAZWA_BLOKU: Record<BlokDruzyny["rodzaj"], string> = { wysoki: "wysoki pressing", sredni: "średni blok", niski: "niski blok", autobus: "autobus pod własną bramką" };
