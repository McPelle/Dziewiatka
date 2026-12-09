// Punkt 44: pasek nadchodzących terminów (Pulpit) — z istniejących funkcji, bez nowych danych w zapisie:
// mecze (liga, Puchar Polski, UEFA), okno transferowe (kalendarz PZPN wg szczebla), wygasające kontrakty (zawodnicy wolni
// do rozmów z innymi klubami 6 miesięcy przed końcem umowy — przepisy FIFA o statusie i transferach), kontrakt trenera,
// procedura licencyjna (31 marca wniosek, koniec kwietnia decyzja, maj odwołanie), badania lekarskie i ITC (Extranet),
// zgłoszenia UEFA (listy A/B), przerwa na mecze reprezentacji (okna FIFA), pauzy za kartki.
import { dateKolejki, oknaFifa, rokJesieni } from "../kalendarz";
import { dataGry, kartyKadry, nrDnia } from "../extranet";
import { oknoInfo, ileKolejek, kalMojejLigi } from "../sezon";
import { licencjaCyklAktywny } from "../przepisyPzpn/licencjaCykl";
import { przepisyStanBez } from "../przepisyPzpn/typy";
import { terminyZgloszen } from "../generatorPucharowEuropejskich/kadra";
import { meczPucharuGracza } from "../puchar";
import { jestDerby } from "../derby";
import { odm } from "../losuj";
import type { StanGry } from "../types";
import { najblizszeMecze } from "./kartki";

export type RodzajTerminu = "mecz" | "puchar" | "uefa" | "okno" | "kontrakt" | "trener" | "licencja" | "badania" | "zgloszenie" | "kadra" | "pauza";
export interface Termin { rodzaj: RodzajTerminu; ikona: string; tytul: string; opis: string; dni: number; data?: string; pilnosc: 0 | 1 | 2 }

const dzienTxt = (d: Date) => `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
const roznica = (a: Date, b: Date) => nrDnia(b) - nrDnia(a);
const pilnosc = (dni: number, prog = [3, 10]): 0 | 1 | 2 => (dni <= prog[0] ? 2 : dni <= prog[1] ? 1 : 0);
export const zaIle = (dni: number) => (dni <= 0 ? "dziś" : dni === 1 ? "jutro" : `za ${odm(dni, "dzień", "dni", "dni")}`);

export function terminy(s: StanGry): Termin[] {
  const out: Termin[] = [];
  const k = s.kluby[s.mojKlub]; if (!k || s.zwolniony) return out;
  const dzis = dataGry(s);
  const n = ileKolejek(s); const kal = kalMojejLigi(s);
  // ——— mecz ligowy ———
  const plan = najblizszeMecze(s, s.mojKlub, 2);
  if (plan[0] && !s.koniecSezonu) {
    const m = plan[0]; const d = dateKolejki(s.sezon, n, m.kolejka, kal); const dni = Math.max(0, roznica(dzis, d));
    const ryw = s.kluby[m.rywal];
    const derby = ryw ? jestDerby(s, s.mojKlub, m.rywal) : null;
    out.push({ rodzaj: "mecz", ikona: "⚽", tytul: `${m.dom ? "U siebie" : "Wyjazd"}: ${ryw?.nazwa ?? "rywal"}`, opis: `${m.kolejka + 1}. kolejka${derby ? " · derby" : ""}`, dni, data: dzienTxt(d), pilnosc: dni <= 1 ? 2 : dni <= 4 ? 1 : 0 });
  }
  // ——— puchar ———
  try { const pp = meczPucharuGracza(s); if (pp) { const ryw = s.kluby[pp.para[0] === s.mojKlub ? pp.para[1] : pp.para[0]]; out.push({ rodzaj: "puchar", ikona: "🏆", tytul: `${pp.nazwa}: ${ryw?.nazwa ?? "rywal"}`, opis: pp.dogrywka ? "przy remisie dogrywka i karne" : "przy remisie od razu rzuty karne", dni: 2, pilnosc: 1 }); } } catch { /* puchar opcjonalny */ }
  // ——— UEFA ———
  const uefa = s.uefa as unknown as { mojKlub?: string; rok?: number; mecze?: Record<string, { data: string; godz: string; d: string; g: string }> } | undefined;
  if (uefa?.mojKlub && uefa.mecze) {
    const iso = `${dzis.getFullYear()}-${String(dzis.getMonth() + 1).padStart(2, "0")}-${String(dzis.getDate()).padStart(2, "0")}`;
    const nast = Object.values(uefa.mecze).filter((m) => (m.d === uefa.mojKlub || m.g === uefa.mojKlub) && m.data >= iso).sort((a, b) => a.data.localeCompare(b.data))[0];
    if (nast) { const d = new Date(nast.data); const dni = roznica(dzis, d); out.push({ rodzaj: "uefa", ikona: "⭐", tytul: `Puchary UEFA — ${nast.d === uefa.mojKlub ? "u siebie" : "wyjazd"}`, opis: `godz. ${nast.godz}`, dni, data: dzienTxt(d), pilnosc: pilnosc(dni, [2, 7]) }); }
    if (uefa.rok) for (const t of terminyZgloszen(uefa.rok)) { const d = new Date(t); const dni = roznica(dzis, d); if (dni >= 0 && dni <= 21) { out.push({ rodzaj: "zgloszenie", ikona: "📝", tytul: "Zgłoszenie kadry UEFA (listy A i B)", opis: "25 zawodników na liście A, w tym 8 szkolonych lokalnie", dni, data: dzienTxt(d), pilnosc: pilnosc(dni) }); break; } }
  }
  // ——— okno transferowe ———
  {
    const info = oknoInfo(s); const zaw = info.zawodowe; const rJ = rokJesieni(s.sezon);
    const okna: [Date, Date, string][] = [
      [new Date(rJ, 6, 1), new Date(rJ, 8, zaw ? 8 : 30), "letnie"],
      [new Date(rJ + 1, 1, 1), zaw ? new Date(rJ + 1, 1, 25) : new Date(rJ + 1, 3, 10), "zimowe"],
      [new Date(rJ + 1, 6, 1), new Date(rJ + 1, 8, zaw ? 8 : 30), "letnie"],
    ];
    const otw = okna.find(([a, b]) => dzis >= a && dzis <= b);
    if (otw) { const dni = roznica(dzis, otw[1]); out.push({ rodzaj: "okno", ikona: "🔁", tytul: `Okno ${otw[2]} zamyka się`, opis: `${info.zakres} · rejestracja zawodników w Extranecie do północy ostatniego dnia`, dni, data: dzienTxt(otw[1]), pilnosc: pilnosc(dni, [3, 10]) }); }
    else { const nast = okna.find(([a]) => a > dzis); if (nast) { const dni = roznica(dzis, nast[0]); if (dni <= 45) out.push({ rodzaj: "okno", ikona: "🔁", tytul: `Okno ${nast[2]} otwiera się`, opis: "lista życzeń i rozmowy z agentami — przygotuj je przed otwarciem", dni, data: dzienTxt(nast[0]), pilnosc: 0 }); } }
  }
  // ——— kontrakty zawodników (koniec 30 czerwca; od 1 stycznia wolni do rozmów z innymi klubami) ———
  {
    const rJ = rokJesieni(s.sezon); const koniec = new Date(rJ + 1, 5, 30), stycz = new Date(rJ + 1, 0, 1);
    const wyg = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontraktDo <= s.sezon && z.kontraktTyp !== "amator" && z.macierzysty !== s.mojKlub && !z.przyszlyKlub);
    if (wyg.length) {
      const doStycz = roznica(dzis, stycz);
      if (doStycz > 0) out.push({ rodzaj: "kontrakt", ikona: "📄", tytul: `${odm(wyg.length, "kontrakt wygasa", "kontrakty wygasają", "kontraktów wygasa")} po sezonie`, opis: `od 1 stycznia ${wyg.slice(0, 3).map((z) => z.nazwisko).join(", ")}${wyg.length > 3 ? "…" : ""} mogą podpisać umowę wstępną z innym klubem`, dni: doStycz, data: dzienTxt(stycz), pilnosc: pilnosc(doStycz, [14, 45]) });
      else { const dni = roznica(dzis, koniec); if (dni >= 0) out.push({ rodzaj: "kontrakt", ikona: "📄", tytul: `Koniec umów: ${odm(wyg.length, "zawodnik", "zawodników", "zawodników")}`, opis: `${wyg.slice(0, 3).map((z) => z.nazwisko).join(", ")}${wyg.length > 3 ? "…" : ""} — już wolni do rozmów z innymi klubami`, dni, data: dzienTxt(koniec), pilnosc: pilnosc(dni, [14, 60]) }); }
    }
    if (s.trenerKontraktDo != null && s.trenerKontraktDo <= s.sezon) { const dni = roznica(dzis, koniec); if (dni >= 0) out.push({ rodzaj: "trener", ikona: "🧑‍💼", tytul: "Twój kontrakt wygasa", opis: "porozmawiaj z zarządem o przedłużeniu", dni, data: dzienTxt(koniec), pilnosc: pilnosc(dni, [21, 60]) }); }
  }
  // ——— licencja (szczebel centralny) ———
  if (licencjaCyklAktywny(s)) {
    const rok = s.sezon + 1; const L = przepisyStanBez(s)?.licencja;
    const etapy: [Date, string, string][] = [[new Date(rok, 2, 31), "Wniosek licencyjny", "dokumenty prawne, finansowe, infrastruktura i personel do Komisji ds. Licencji Klubowych"], [new Date(rok, 3, 25), "Decyzja licencyjna", "licencja bez nadzoru, z nadzorem albo odmowa"]];
    for (const [d, t, o] of etapy) {
      const dni = roznica(dzis, d); if (dni < 0 || dni > 75) continue;
      if (t.startsWith("Wniosek") && L && L.sezon === s.sezon && L.etap !== "brak" && L.etap !== "wniosek") continue;
      out.push({ rodzaj: "licencja", ikona: "📑", tytul: t, opis: o, dni, data: dzienTxt(d), pilnosc: pilnosc(dni, [7, 21]) }); break;
    }
  }
  // ——— Extranet: badania lekarskie i ITC ———
  try {
    const karty = kartyKadry(s);
    const bad = karty.filter((x) => x.dniBadan >= 0 && x.dniBadan <= 21).sort((a, b) => a.dniBadan - b.dniBadan);
    if (bad.length) out.push({ rodzaj: "badania", ikona: "🩺", tytul: `Badania lekarskie: ${odm(bad.length, "zawodnik", "zawodników", "zawodników")}`, opis: `kończy się ważność orzeczenia (${bad.slice(0, 3).map((x) => x.z!.nazwisko).join(", ")}) — bez badań nie zagra`, dni: bad[0].dniBadan, pilnosc: pilnosc(bad[0].dniBadan, [3, 10]) });
    const itc = karty.filter((x) => x.k?.itc?.status === "oczekuje");
    if (itc.length) { const dni = Math.max(0, Math.min(...itc.map((x) => (x.k!.itc!.decyzja ?? 0) - nrDnia(dzis)))); out.push({ rodzaj: "zgloszenie", ikona: "🌍", tytul: `Certyfikat ITC: ${odm(itc.length, "zawodnik czeka", "zawodnicy czekają", "zawodników czeka")}`, opis: "międzynarodowy certyfikat transferowy — do decyzji zawodnik nieuprawniony", dni, pilnosc: pilnosc(dni) }); }
  } catch { /* extranet niedostępny w starym zapisie */ }
  // ——— przerwa na mecze reprezentacji (okna FIFA) ———
  for (const [a, b] of oknaFifa(rokJesieni(s.sezon))) { const dni = roznica(dzis, a); if (dni >= 0 && dni <= 14) { out.push({ rodzaj: "kadra", ikona: "🇵🇱", tytul: "Okno reprezentacyjne FIFA", opis: `${dzienTxt(a)}–${dzienTxt(b)} · powołani reprezentanci opuszczą zajęcia${k.poziom <= 4 ? ", możliwy wniosek o przełożenie meczu" : ""}`, dni, data: dzienTxt(a), pilnosc: 0 }); break; } }
  // ——— pauzy w najbliższym meczu ———
  const pauza = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.zawieszenie > 0);
  if (pauza.length && plan[0]) out.push({ rodzaj: "pauza", ikona: "🟥", tytul: `Pauza: ${pauza.slice(0, 3).map((z) => z.nazwisko).join(", ")}${pauza.length > 3 ? "…" : ""}`, opis: `zawieszeni na mecz z ${s.kluby[plan[0].rywal]?.nazwa ?? "rywalem"}`, dni: out.find((t) => t.rodzaj === "mecz")?.dni ?? 0, pilnosc: 1 });
  return out.sort((a, b) => b.pilnosc - a.pilnosc || a.dni - b.dni);
}
