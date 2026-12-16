// 28 — Przesądy i rytuały piłkarza (2.0.6 B). Zawodnik ma do trzech rytuałów (wejście lewą nogą, te same skarpety,
// ten sam posiłek, wyjście z tunelu ostatni, ta sama piosenka, broda w serii zwycięstw…). Każdy ma „wiarę” (0–100):
// rośnie po zwycięstwach i golach (efekt potwierdzenia), maleje po porażkach. Wykonany rytuał przed meczem = impuls
// pewności siebie (szatnia/nastroj: dodajImpuls — ten sam nastrój w obu trybach), złamany (pranie, inny posiłek na
// wyjeździe, nocleg w hotelu) — spadek pewności i więcej presji. Gracz wybiera rytuały sam; AI zawodnika — z DNA.
import type { StanGry, Zawodnik } from "../types";
import { dodajImpuls } from "../szatnia/nastroj";
import { haszDna } from "../dna";
import { cl, decydujeGracz, dzienB, logB, losB, osobaB, pelne } from "./stan";
import { tekstB } from "./rozmowy";
import type { OsobaB } from "./typy";

export const RYTUALY: Record<string, { nazwa: string; opis: string; zlamanie: string; wyjazd?: boolean }> = {
  lewaNoga: { nazwa: "Lewa noga pierwsza", opis: "wchodzi na murawę lewą nogą", zlamanie: "kolega wypycha go z tunelu i wchodzi prawą nogą" },
  skarpety: { nazwa: "Szczęśliwe skarpety", opis: "zakłada te same skarpety co w ostatnim wygranym meczu", zlamanie: "kierownik oddał skarpety do pralni", wyjazd: true },
  posilek: { nazwa: "Ten sam posiłek", opis: "przed meczem je dokładnie to samo: makaron, kurczak, banan", zlamanie: "w hotelu nie ma makaronu, jest tylko ryż", wyjazd: true },
  ostatni: { nazwa: "Ostatni z tunelu", opis: "wychodzi na boisko jako ostatni z drużyny", zlamanie: "sędzia pogania i musi wyjść w środku szeregu" },
  piosenka: { nazwa: "Ta sama piosenka", opis: "słucha tej samej piosenki w słuchawkach w drodze na stadion", zlamanie: "padła bateria w słuchawkach" },
  murawa: { nazwa: "Dotyk murawy", opis: "przed pierwszym gwizdkiem dotyka murawy dłonią i patrzy w niebo", zlamanie: "zapomniał w nerwach przed pierwszym gwizdkiem" },
  broda: { nazwa: "Broda serii", opis: "nie goli się, dopóki drużyna wygrywa", zlamanie: "żona przekonała go do golenia przed rodzinnym weselem" },
  tasma: { nazwa: "Taśma na nadgarstku", opis: "nosi taśmę z wypisanym imieniem bliskiej osoby", zlamanie: "sędzia każe zdjąć taśmę przy kontroli korków" },
  szatnia: { nazwa: "To samo miejsce w szatni", opis: "siada zawsze w tym samym miejscu w szatni", zlamanie: "w szatni gości ktoś zajął jego narożnik", wyjazd: true },
};
export const MAKS_RYTUALOW = 3;

export function dodajRytual(s: StanGry, zid: string, id: string): string {
  const o = osobaB(s, zid); if (!RYTUALY[id]) return "Nieznany rytuał.";
  if (o.rytualy.some((x) => x.id === id)) return "Ten rytuał już masz.";
  if (o.rytualy.length >= MAKS_RYTUALOW) return `Najwyżej ${MAKS_RYTUALOW} rytuały — porzuć któryś.`;
  o.rytualy.push({ id, wiara: 40, od: dzienB(s), zlamane: 0, wykonane: 0 }); return `Nowy rytuał: ${RYTUALY[id].nazwa.toLowerCase()}.`;
}
export function porzucRytual(s: StanGry, zid: string, id: string): string { const o = osobaB(s, zid); o.rytualy = o.rytualy.filter((x) => x.id !== id); return "Rytuał porzucony — trochę dziwnie, ale głowa lżejsza."; }
/** Bonus pewności z wiary w rytuały (0–6). */
export const sila = (o: OsobaB) => Math.min(6, o.rytualy.reduce((a, r) => a + r.wiara / 50, 0));

/** Po meczu (nowy mecz w karierze zawodnika): wiara rośnie/maleje, przed kolejnym — rytuał wykonany albo złamany. */
export function rytualyPoMeczu(s: StanGry, z: Zawodnik, o: OsobaB, wynik: "W" | "R" | "P", gole: number, wyjazdZNoclegiem: boolean): void {
  // AI zawodnika: rytuały z DNA (ok. 45% zawodników ma przynajmniej jeden)
  if (!decydujeGracz(s, z.id) && !o.rytualy.length && (haszDna(`rytual|${z.id}`) % 100) < 45) {
    const ids = Object.keys(RYTUALY); const a = ids[haszDna(`r1|${z.id}`) % ids.length]; dodajRytual(s, z.id, a);
    if (haszDna(`r2|${z.id}`) % 3 === 0) dodajRytual(s, z.id, ids[haszDna(`r2b|${z.id}`) % ids.length]);
  }
  if (!o.rytualy.length) return;
  const r = losB(s, "rytual", z.id, dzienB(s));
  for (const x of o.rytualy) x.wiara = cl(x.wiara + (wynik === "W" ? 6 : wynik === "P" ? -4 : 1) + gole * 4, 5, 100);
  // przed następnym meczem
  const zl = o.rytualy.find((x) => r.szansa((RYTUALY[x.id].wyjazd && wyjazdZNoclegiem ? 0.25 : 0.06)));
  if (zl) {
    zl.zlamane++; dodajImpuls(s, z, -Math.round(2 + zl.wiara / 30), Math.round(2 + zl.wiara / 40), 6);
    logB(s, o, 28, "😬", tekstB(s, "rytual_zlamany", `rytZ|${z.id}|${dzienB(s)}`, { imie: pelne(z), zlamanie: RYTUALY[zl.id].zlamanie }), 2);
  } else {
    for (const x of o.rytualy) x.wykonane++;
    dodajImpuls(s, z, Math.round(sila(o)), -1, 6);
    if (r.szansa(0.25)) { const x = r.wybierz(o.rytualy); logB(s, o, 28, "🍀", tekstB(s, "rytual_wykonany", `rytW|${z.id}|${dzienB(s)}`, { imie: pelne(z), rytual: RYTUALY[x.id].opis })); }
  }
}
