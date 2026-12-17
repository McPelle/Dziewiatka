// Zgoda na grę 14/15-latka w seniorach (#15) — proces jak w realu: wniosek klubu → pisemna zgoda rodziców →
// opinia przychodni sportowo-lekarskiej (albo lekarza specjalisty medycyny sportowej) → [14 lat: opinia Komisji Technicznej
// PZPN, warunek: mecz w reprezentacji Polski] → uprawnienie przez organ prowadzący rozgrywki (załącznik w Extranecie).
// Przepisy i źródła: zob. mlodzi.ts. Po zgodzie — kontrola obciążeń: zalecenia lekarza (limit minut, jeden mecz seniorów
// w tygodniu), ostrzeżenia i ryzyko urazu przeciążeniowego typowego dla wieku (choroba Osgooda-Schlattera, Severa,
// zapalenie przyczepów) przy łamaniu zaleceń.
//
// UPROSZCZENIA GRY (szacunki, nie cennik): wizyta w poradni medycyny sportowej w ramach NFZ dla młodzieży — bezpłatna,
// termin 7–21 dni; prywatnie (lekarz specjalista medycyny sportowej) 220–380 zł, 2–5 dni; decyzja organu 1–3 dni robocze;
// opinia Komisji Technicznej PZPN 7–14 dni; ważność opinii 6 miesięcy.
import { dataGry, nrDnia, dataZNr } from "../extranet";
import { imieINazwisko, dopOsoby } from "../odmiana";
import { przytnijSkrzynke } from "../skrzynka";
import { zpnSciezki } from "../zpn";
import { rodzinaJuniora, wiekBiologiczny } from "../akademia/zawodnik";
import { nadajUraz } from "../urazy";
import type { StanGry, Zawodnik } from "../types";
import { rng, stanPK, wariant, type ZgodaSeniorska } from "./stan";

const wiad = (s: StanGry, t: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); przytnijSkrzynke(s); };
const zl = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} zł`;
export const WAZNOSC_OPINII = 183;

/** Organ prowadzący rozgrywki szczebla klubu gracza. */
export function organRozgrywek(s: StanGry): string {
  const p = s.kluby[s.mojKlub]?.poziom ?? 9;
  if (p <= 1) return "Komisja Ligi Ekstraklasy";
  if (p <= 4) return "Departament Rozgrywek Krajowych PZPN";
  return `Wydział Gier ${zpnSciezki(s.sciezka).dop}`;
}
const dzis = (s: StanGry) => { try { return nrDnia(dataGry(s)); } catch { return 0; } };

/** Czy zawodnik ma występ w reprezentacji Polski (dowolna kategoria) — warunek dla 14-latka. */
export function maMeczWKadrze(z: Zawodnik): boolean {
  if ((z.kadry ?? []).some((k) => /Polska/.test(k.druzyna) && (k.mecze ?? 0) > 0)) return true;
  return !!(z.kadraStat && z.kadraStat.kraj === "Polska" && z.kadraStat.mecze > 0) || /^Polska/.test(z.reprezentant ?? "");
}

/** Kandydaci do zgody: 14–15-latkowie z kadry i akademii gracza. */
export function kandydaciZgody(s: StanGry): Zawodnik[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  return [...k.zawodnicy, ...(k.juniorzy ?? [])].map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.wiek >= 14 && z.wiek <= 15);
}
export const zgoda = (s: StanGry, id: string): ZgodaSeniorska | undefined => stanPK(s).zgody[id];

/** Opis statusu dla UI. */
export function opisZgody(s: StanGry, z: Zawodnik): string {
  const g = zgoda(s, z.id);
  if (!g) return z.wiek === 15 ? "bez zgody — może grać tylko w swojej kategorii wiekowej" : maMeczWKadrze(z) ? "14 lat, z meczem w kadrze — możliwy wniosek (z opinią Komisji Technicznej PZPN)" : "14 lat — w seniorach tylko reprezentant Polski (warunek: mecz w kadrze)";
  const t = dataZNr(g.termin);
  switch (g.etap) {
    case "rodzice": return `czeka na pisemną zgodę rodziców (do ${t})`;
    case "lekarz": return g.tryb === "nfz" ? `termin w przychodni sportowo-lekarskiej: ${t}` : `wizyta u lekarza medycyny sportowej: ${t}`;
    case "komisja": return `opinia Komisji Technicznej PZPN — do ${t}`;
    case "zwiazek": return `wniosek u organu prowadzącego rozgrywki — decyzja do ${t}`;
    case "przyznana": return `uprawniony do gry w seniorach${g.waznaDo ? ` (opinia ważna do ${dataZNr(g.waznaDo)})` : ""}${g.limitMin ? ` · zalecenie: maks. ${g.limitMin} min` : ""}${g.jedenTydz ? " · jeden mecz seniorów w tygodniu" : ""}`;
    case "odmowa": return `odmowa: ${g.powod ?? "—"}`;
    case "wygasla": return "opinia lekarska wygasła — potrzebna nowa";
  }
}

/** Wniosek o zgodę (decyzja gracza). tryb: NFZ (bezpłatnie, dłużej) albo prywatnie (szybciej, płatnie). */
export function wystapOZgode(s: StanGry, id: string, tryb: "nfz" | "prywatnie"): string | null {
  const z = s.zawodnicy[id]; const k = s.kluby[s.mojKlub];
  if (!z || !k || (z.klubId !== k.id && !(k.juniorzy ?? []).includes(id))) return "To nie jest zawodnik Twojego klubu.";
  if (z.wiek >= 16) return `${imieINazwisko(z)} ma już 16 lat — gra w seniorach bez dodatkowej zgody.`;
  if (z.wiek < 14) return "Zawodnik poniżej 14 lat nie może zostać uprawniony do gry w seniorach.";
  if (z.wiek === 14 && !maMeczWKadrze(z)) return `${imieINazwisko(z)} ma 14 lat — wniosek możliwy dopiero po meczu w reprezentacji Polski (dowolna kategoria wiekowa).`;
  const st = stanPK(s); const g = st.zgody[id];
  if (g && g.etap !== "odmowa" && g.etap !== "wygasla") return g.etap === "przyznana" ? "Zgoda już jest." : "Wniosek jest w toku.";
  if (g?.etap === "odmowa" && g.powod?.startsWith("rodzice") && dzis(s) - g.od < 60) return "Rodzice odmówili niedawno — wróć do rozmowy za kilka tygodni.";
  const d = dzis(s); const r = rng(`zg|${id}|${d}`);
  const rod = rodzinaJuniora(s, z);
  const zwloka = rod.typ === "rodzice za granicą" ? 6 + Math.floor(r() * 8) : 1 + Math.floor(r() * 3);
  st.zgody[id] = { etap: "rodzice", wiek: z.wiek, od: d, termin: d + zwloka, tryb, koszt: 0 };
  wiad(s, `📝 Klub występuje o zgodę na grę ${dopOsoby(z)} (${z.wiek} l.) w seniorach. Pierwszy krok: pisemna zgoda rodziców${rod.typ === "rodzice za granicą" ? " — rodzice pracują za granicą, dokument przyjdzie pocztą (potrwa dłużej)" : ""}.`);
  return null;
}

const ODM_RODZICOW: Record<string, number> = { "nadopiekuńcza mama": 0.45, "rodzice za granicą": 0.15, "ambitny ojciec": 0.02, "rodzic-działacz": 0.05, wspierający: 0.08, spokojni: 0.12, "były piłkarz": 0.1 };
const POWODY_RODZICOW = [
  "rodzice odmówili — „najpierw szkoła, w seniorach zdąży”",
  "rodzice odmówili — boją się kontuzji w meczach z dorosłymi",
  "rodzice odmówili — matka nie zgadza się na grę z dorosłymi przed egzaminem ósmoklasisty",
  "rodzice odmówili — „niech spokojnie dojrzeje w swoim roczniku”",
];

/** Codziennie: kolejne etapy wniosków, wygaśnięcia opinii, kontrola obciążeń po meczach. */
export function dzienZgod(s: StanGry): void {
  const st = stanPK(s); const d = dzis(s); if (!d) return;
  const k = s.kluby[s.mojKlub];
  for (const [id, g] of Object.entries(st.zgody)) {
    const z = s.zawodnicy[id];
    if (!z || !k || (z.klubId !== k.id && !(k.juniorzy ?? []).includes(id)) || z.wiek >= 16) { if (!z || z.wiek >= 17 || z.klubId !== k?.id) delete st.zgody[id]; continue; }
    if (g.etap === "przyznana") { kontrolaObciazen(s, z, g, d); if (g.waznaDo && d > g.waznaDo) { g.etap = "wygasla"; if (z.zgodaSeniorzy) z.zgodaSeniorzy = { ...z.zgodaSeniorzy, lekarz: false }; wiad(s, `🩺 Opinia lekarska ${dopOsoby(z)} („zgoda na grę w seniorach”) straciła ważność — do czasu nowej opinii gra tylko w swojej kategorii wiekowej (Extranet).`); } continue; }
    if (g.etap === "odmowa" || g.etap === "wygasla" || d < g.termin) continue;
    const r = rng(`zg|${id}|${g.etap}|${g.od}`);
    if (g.etap === "rodzice") {
      const rod = rodzinaJuniora(s, z);
      if (r() < (ODM_RODZICOW[rod.typ] ?? 0.1)) { g.etap = "odmowa"; g.powod = wariant(s, "zg-rodz", POWODY_RODZICOW, r); wiad(s, `👪 ${imieINazwisko(z)}: ${g.powod}. Wniosek o grę w seniorach wstrzymany.`); continue; }
      g.etap = "lekarz";
      g.termin = d + (g.tryb === "nfz" ? 7 + Math.floor(r() * 15) : 2 + Math.floor(r() * 4));
      if (g.tryb === "prywatnie") { g.koszt = 220 + Math.round(r() * 16) * 10; k.kasa -= g.koszt; }
      wiad(s, `👪 Rodzice ${dopOsoby(z)} podpisali zgodę${rod.typ === "ambitny ojciec" ? " — ojciec od razu pyta, czy syn zagra w najbliższym meczu" : ""}. ${g.tryb === "nfz" ? `Termin w przychodni sportowo-lekarskiej (NFZ): ${dataZNr(g.termin)}` : `Wizyta prywatna u lekarza medycyny sportowej ${dataZNr(g.termin)} (${zl(g.koszt)})`}.`);
      continue;
    }
    if (g.etap === "lekarz") {
      const bio = wiekBiologiczny(z);
      const niedojrz = bio.biologiczny < z.wiek + 0.2; // późno dojrzewający — ryzyko przeciążeń w grze z dorosłymi
      const pOdm = (niedojrz ? 0.35 : 0.08) + ((z.podatnosc ?? 1) > 1.25 ? 0.1 : 0) + ((z.kontuzja ?? 0) > 0 ? 0.3 : 0);
      if (r() < pOdm) {
        g.etap = "odmowa"; g.powod = niedojrz ? `lekarz: niedojrzałość biologiczna (${bio.faza}) — ryzyko przeciążeń w grze z dorosłymi, ponowna ocena za pół roku` : (z.kontuzja ?? 0) > 0 ? "lekarz: najpierw pełne wyleczenie urazu" : "lekarz: przeciwwskazania ortopedyczne (przyczepy ścięgien w okresie wzrostu)";
        wiad(s, `🩺 ${imieINazwisko(z)}: negatywna opinia — ${g.powod.replace(/^lekarz: /, "")}.`); continue;
      }
      const zal = r();
      g.limitMin = niedojrz || zal < 0.35 ? (zal < 0.15 ? 45 : 60) : undefined;
      g.jedenTydz = zal < 0.7;
      g.waznaDo = d + WAZNOSC_OPINII;
      if (g.wiek === 14) { g.etap = "komisja"; g.termin = d + 7 + Math.floor(r() * 8); wiad(s, `🩺 Pozytywna opinia lekarska dla ${dopOsoby(z)}. Zawodnik ma 14 lat — wniosek idzie jeszcze do Komisji Technicznej PZPN (do ${dataZNr(g.termin)}).`); continue; }
      g.etap = "zwiazek"; g.termin = d + 1 + Math.floor(r() * 3);
      wiad(s, `🩺 Pozytywna opinia ${g.tryb === "nfz" ? "przychodni sportowo-lekarskiej" : "lekarza medycyny sportowej"}: ${imieINazwisko(z)} może grać z seniorami${g.limitMin ? `, zalecenie — najwyżej ${g.limitMin} minut w meczu` : ""}${g.jedenTydz ? ", nie częściej niż raz w tygodniu" : ""}. Wniosek z dokumentami trafił do Extranetu (${organRozgrywek(s)}).`);
      continue;
    }
    if (g.etap === "komisja") {
      if (r() < 0.25) { g.etap = "odmowa"; g.powod = "Komisja Techniczna PZPN: zawodnik powinien rozwijać się w swojej kategorii wiekowej i w kadrach młodzieżowych"; wiad(s, `🏛 ${imieINazwisko(z)}: ${g.powod}.`); continue; }
      g.etap = "zwiazek"; g.termin = d + 1 + Math.floor(r() * 3);
      wiad(s, `🏛 Komisja Techniczna PZPN pozytywnie zaopiniowała grę ${dopOsoby(z)} (14 l.) w seniorach — teraz decyzja ${organRozgrywek(s)}.`);
      continue;
    }
    if (g.etap === "zwiazek") {
      g.etap = "przyznana"; g.mecze = z.mecze; g.dniMeczow = [];
      z.zgodaSeniorzy = { rodzice: true, lekarz: true, ...(g.wiek === 14 ? { komisjaTechniczna: true } : {}) }; // jedna reguła: mecz.ts → mozeGracWSeniorach
      wiad(s, `✅ ${organRozgrywek(s)} uprawnił ${dopOsoby(z)} (${z.wiek} l.) do gry w zespole seniorów — w Extranecie załącznik „zgoda na grę w seniorach”.${z.klubId !== k.id ? " Żeby zagrał w lidze, powołaj go z akademii do pierwszego zespołu." : ""}`);
    }
  }
}

/** Po meczach seniorów: zalecenia lekarza (raz w tygodniu, limit minut) — ostrzeżenia i ryzyko urazu przeciążeniowego. */
function kontrolaObciazen(s: StanGry, z: Zawodnik, g: ZgodaSeniorska, d: number): void {
  const m = z.mecze ?? 0;
  if (g.mecze == null || m < g.mecze) { g.mecze = m; return; } // nowy sezon — liczniki od nowa
  if (m === g.mecze) return;
  const nowe = m - g.mecze; g.mecze = m;
  const dni = (g.dniMeczow ??= []);
  for (let i = 0; i < nowe; i++) dni.push(d);
  while (dni.length > 6) dni.shift();
  const w7 = dni.filter((x) => d - x < 7).length, w21 = dni.filter((x) => d - x < 21).length;
  const lamie = (g.jedenTydz && w7 > 1) || w21 > 3;
  const r = rng(`obc|${z.id}|${d}`);
  const ryzyko = (lamie ? 0.12 : 0.01) + (g.limitMin ? 0.03 : 0) + ((z.podatnosc ?? 1) > 1.2 ? 0.03 : 0) + (z.kondycja < 70 ? 0.04 : 0);
  if (r() < ryzyko) {
    const typ = wariant(s, "przec", ["choroba Osgooda-Schlattera (przeciążenie przyczepu więzadła rzepki)", "zapalenie przyczepu ścięgna Achillesa (choroba Severa)", "przeciążeniowe zapalenie przyczepów mięśni przywodzicieli", "bóle wzrostowe kolan — przeciążenie"], r);
    nadajUraz(s, z, typ, 10 + Math.floor(r() * 25));
    wiad(s, `🚑 ${imieINazwisko(z)} (${z.wiek} l.): ${typ}. Lekarz klubowy: „Za dużo meczów z dorosłymi w okresie wzrostu — trzeba było trzymać się zaleceń”.`);
    return;
  }
  if (lamie && (!g.ostrzezony || d - g.ostrzezony > 10)) {
    g.ostrzezony = d;
    wiad(s, `⚠️ Lekarz klubowy o ${dopOsoby(z)} (${z.wiek} l.): ${w7 > 1 ? "dwa mecze seniorów w jednym tygodniu" : `${w21} meczów seniorów w trzy tygodnie`} — wbrew zaleceniom z opinii. Ryzyko urazu przeciążeniowego rośnie, daj mu odpocząć.`);
  }
}
