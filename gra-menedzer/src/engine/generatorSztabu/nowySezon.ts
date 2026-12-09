// Przełom sezonu dla personelu klubu gracza (hak w sezon.ts po sztabNowySezon): wygasłe umowy, emerytury, licencje bez
// doszkalania, odejścia niezadowolonych, mistrz typera, uzupełnienie obsady po awansie (nowe wymogi) i odświeżenie rynku.
import { Los } from "../generatorSwiata/los";
import type { StanGry } from "../types";
import { awanseKadryAkademii, kadraAkademii } from "./akademiaKadra";
import { funkcjeLaczone } from "./obsada";
import { nazwaRoli } from "./role";
import { licencjaWazna, personelAktywny, personelOdczyt, przelicz, synchronizuj, uzupelnijWymagane } from "./stan";
import { imieINazwisko } from "../odmiana";

export function personelNowySezon(s: StanGry): void {
  if (!personelAktywny()) return;
  const st = personelOdczyt(s); if (!st) return;
  const k = s.kluby[s.mojKlub]; if (!k) return;
  synchronizuj(s);
  const msg: string[] = [];
  // mistrz typera
  const ranking = Object.entries(st.typer).map(([id, v]) => ({ c: st.osoby.find((o) => o.id === id), ...v })).filter((x) => x.c).sort((a, b) => b.pkt - a.pkt);
  if (ranking.length && ranking[0].pkt > 0) msg.push(`🏆 Mistrz typera sztabu sezonu ${s.sezon - 1}/${String(s.sezon % 100).padStart(2, "0")}: ${imieINazwisko(ranking[0].c!)} (${ranking[0].pkt} pkt, ${ranking[0].trafione} dokładnych). Ostatni (${ranking[ranking.length - 1].c!.nazwisko}) stawia grilla na otwarcie sezonu.`);
  st.typer = {};
  for (const c of [...st.osoby]) {
    if (c.rdzen) continue; // etaty: sztab.ts (sztabNowySezon) — wiek, umowy, emerytury
    c.wiek++;
    const lat = s.sezon - c.od;
    const emeryt = c.wiek >= (c.rola === "kierownik" || c.rola === "kitman" || c.rola === "greenkeeper" ? 74 : 67) && new Los("emer", c.id, s.sezon).szansa(0.5);
    const wygasla = c.umowaDo != null && c.umowaDo < s.sezon;
    const odchodzi = c.zadowolenie < 20 && new Los("odch", c.id, s.sezon).szansa(0.6);
    if (emeryt) { st.osoby = st.osoby.filter((o) => o !== c); st.pamiec[`out:${c.id}`] = s.sezon; msg.push(`🎉 ${imieINazwisko(c)} (${nazwaRoli(c.rola, c.plec).toLowerCase()}) przechodzi na emeryturę po ${lat} latach w klubie — pożegnanie przed pierwszym meczem, kwiaty i pamiątkowa patera.`); continue; }
    if (wygasla) { st.osoby = st.osoby.filter((o) => o !== c); st.pamiec[`out:${c.id}`] = s.sezon; msg.push(`👔 ${imieINazwisko(c)} (${nazwaRoli(c.rola, c.plec).toLowerCase()}): umowa wygasła bez przedłużenia — odchodzi. Następca: Sztab → Rynek.`); continue; }
    if (odchodzi) { st.osoby = st.osoby.filter((o) => o !== c); st.pamiec[`out:${c.id}`] = s.sezon; msg.push(`🚪 ${imieINazwisko(c)} (${nazwaRoli(c.rola, c.plec).toLowerCase()}) odchodzi — od dawna był${c.plec === "K" ? "a" : ""} niezadowolon${c.plec === "K" ? "a" : "y"}.`); continue; }
    c.zadowolenie = Math.round(c.zadowolenie * 0.7 + 60 * 0.3); // nowe otwarcie
  }
  for (const c of st.osoby) if (!licencjaWazna(c, s.sezon)) msg.push(`🪪 ${imieINazwisko(c)}: licencja trenerska wygasła — bez doszkalania nie spełnia wymogów (wyślij na konferencję szkoleniową).`);
  // zmiana szczebla (awans/spadek): zarząd obsadza funkcje wymagane licencją na nowym poziomie
  if (st.pamiec.poziom != null && st.pamiec.poziom !== k.poziom) {
    const nowi = uzupelnijWymagane(s, st);
    if (nowi.length) msg.push(`Zarząd uzupełnił sztab pod wymogi licencyjne ${k.poziom < st.pamiec.poziom ? "wyższej" : "nowej"} ligi — ${nowi.join("; ")}.`);
  }
  st.pamiec.poziom = k.poziom;
  for (const c of st.osoby) c.staz = undefined;
  // trenerzy grup młodzieżowych: awanse z rocznikiem i do pierwszej drużyny, dopełnienie grup po zmianie szczebla
  if (st.kadraAkademii) { msg.push(...awanseKadryAkademii(s, st)); kadraAkademii(s, st); }
  st.wakaty = {}; st.nadzor = undefined;
  // funkcje łączone po zmianie obsady / szczebla
  const fl = funkcjeLaczone(k.poziom, new Set(st.osoby.map((o) => o.rola)));
  for (const o of st.osoby) o.funkcje = fl[o.rola];
  st.rynek = undefined; st.kontrolaSezon = undefined; st.decyzje = st.decyzje.filter((d) => d.kod === "zTrenerem");
  for (const t of msg) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
  przelicz(s, st);
}
