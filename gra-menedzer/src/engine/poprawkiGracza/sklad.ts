// Trwały skład gracza między meczami: zapisany plan (taktyka.plan) wraca co kolejkę (sezon.ts → przygotujKolejke →
// skladZPlanu). Tu domknięte przypadki brzegowe:
// • zawodnik z zapisanego składu odszedł z klubu (sprzedaż, wypożyczenie, rozwiązanie umowy) — plan dostaje TRWAŁE
//   zastępstwo na tej samej pozycji (asystent informuje), zamiast przechodzić na automat;
// • odejście w trakcie tygodnia — skład dopełniany z planu, nie od nowa automatem;
// • bramkarz tylko w bramce: zawodnik z pola w bramce tylko, gdy gracz świadomie go tam postawił (taktyka.awaryjnyBR)
//   albo nie ma żadnego dostępnego bramkarza; drugi bramkarz w XI nie gra w polu.
import { dostepny, FORMACJE_SLOTY, ocenaNaMecz, skladZPlanu } from "../mecz";
import { dopasowanieDoSlotu } from "../../data/pozycje";
import type { PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";
import { wiadomoscP } from "./stan";
import { imieINazwisko } from "../odmiana";

const nazw = (z: Zawodnik) => imieINazwisko(z); // Audyt 2026 r6: pseudonimy bez podwójnej spacji

/** Najlepszy dostępny zawodnik na slot (bramkarz za bramkarza), spoza `zajeci`. */
function najlepszyNaSlot(s: StanGry, slot: PozycjaSzczegolowa, zajeci: Set<string>): Zawodnik | undefined {
  const k = s.kluby[s.mojKlub];
  const kand = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !zajeci.has(z.id) && dostepny(s, z));
  const zgodni = kand.filter((z) => (z.poz === "BR") === (slot === "BR"));
  return (zgodni.length ? zgodni : slot === "BR" ? [] : kand).sort((a, b) => ocenaNaMecz(b) * dopasowanieDoSlotu(b, slot) - ocenaNaMecz(a) * dopasowanieDoSlotu(a, slot))[0];
}

/** Zawodnicy zapisanego składu, którzy nie należą już do klubu → trwałe zastępstwo w planie (+ wiadomość). */
export function straznikPlanu(s: StanGry): void {
  const t = s.taktyka; const k = s.kluby[s.mojKlub];
  if (!k || t.auto || !t.plan?.sklad?.length) return;
  const wKlubie = new Set([...k.zawodnicy, ...(s.powolaniKlubowi ?? [])]);
  const odeszli = t.plan.sklad.filter((id) => !wKlubie.has(id));
  if (!odeszli.length) return;
  const sloty = FORMACJE_SLOTY[t.plan.formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const zajeci = new Set(t.plan.sklad.filter((id) => wKlubie.has(id)));
  const zmiany: string[] = [];
  t.plan.sklad = t.plan.sklad.map((id, i) => {
    if (wKlubie.has(id)) return id;
    const byl = s.zawodnicy[id];
    const slot: PozycjaSzczegolowa = t.plan!.reczneSloty ? sloty[i] : (byl?.pozS ?? (byl?.poz === "BR" ? "BR" : "SP"));
    const nowy = najlepszyNaSlot(s, slot, zajeci);
    if (!nowy) return "";
    zajeci.add(nowy.id); zmiany.push(`${byl ? nazw(byl) : "zawodnik, który odszedł"} → ${nazw(nowy)}`);
    if (t.awaryjnyBR === id) t.awaryjnyBR = undefined;
    return nowy.id;
  }).filter(Boolean);
  if (t.plan.sklad.length !== 11) t.plan.reczneSloty = false;
  if (zmiany.length) wiadomoscP(s, `📋 Asystent: z Twojego zapisanego składu odeszli zawodnicy — w planie zastąpieni na tych samych pozycjach: ${zmiany.join("; ")}. Reszta jedenastki bez zmian (zmienisz ją w Składzie).`);
}

/** Odejście w trakcie tygodnia: dopełnij XI z planu gracza (true = zrobione; false — brak planu, niech działa automat). */
export function uzupelnijZPlanu(s: StanGry): boolean {
  const t = s.taktyka; if (t.auto || !t.plan?.sklad?.length) return false;
  straznikPlanu(s);
  const { sklad } = skladZPlanu(s, t.plan);
  if (sklad.length !== 11) return false;
  t.formacja = t.plan.formacja; t.sklad = sklad; t.reczneSloty = !!t.plan.reczneSloty;
  return true;
}

/** Po ustaleniu składu na mecz: bramkarz w bramce, zawodnik z pola w bramce tylko świadomie, maks. jeden bramkarz w XI. */
export function pilnujBramkarza(s: StanGry): void {
  const t = s.taktyka; const k = s.kluby[s.mojKlub];
  if (!k || t.sklad.length !== 11) return;
  const br = (id: string) => s.zawodnicy[id]?.poz === "BR";
  const sloty = FORMACJE_SLOTY[t.formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const iBR = t.reczneSloty ? sloty.indexOf("BR") : -1;
  const lawka = () => k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !t.sklad.includes(z.id) && dostepny(s, z));
  // 1) więcej niż jeden bramkarz w XI — nadmiarowy schodzi, wchodzi najlepszy zawodnik z pola na jego miejsce
  const bramkarze = t.sklad.filter(br);
  if (bramkarze.length > 1) {
    const zostaje = iBR >= 0 && br(t.sklad[iBR]) ? t.sklad[iBR] : bramkarze.sort((a, b) => (s.zawodnicy[b].umiej) - (s.zawodnicy[a].umiej))[0];
    for (const id of bramkarze) {
      if (id === zostaje) continue;
      const i = t.sklad.indexOf(id); const slot: PozycjaSzczegolowa = iBR >= 0 ? sloty[i] : "SP";
      const zm = lawka().filter((z) => z.poz !== "BR").sort((a, b) => ocenaNaMecz(b) * dopasowanieDoSlotu(b, slot) - ocenaNaMecz(a) * dopasowanieDoSlotu(a, slot))[0];
      if (!zm) continue;
      t.sklad[i] = zm.id;
      wiadomoscP(s, `🧤 Asystent: w jedenastce było dwóch bramkarzy — ${nazw(s.zawodnicy[id])} nie zagra w polu; na ${slot} wchodzi ${nazw(zm)}.`);
    }
  }
  if (iBR < 0) return; // bez ręcznych slotów pozycje rozdziela asystent (bramkarz zawsze do bramki)
  const wBramce = s.zawodnicy[t.sklad[iBR]];
  if (!wBramce || wBramce.poz === "BR") { if (t.awaryjnyBR && !t.sklad.includes(t.awaryjnyBR)) t.awaryjnyBR = undefined; return; }
  if (t.awaryjnyBR === wBramce.id) return; // świadoma decyzja gracza
  // 2) bramkarz stoi w polu, a w bramce zawodnik z pola — zamiana miejscami
  const jPola = t.sklad.findIndex((id, j) => j !== iBR && br(id));
  if (jPola >= 0) {
    [t.sklad[iBR], t.sklad[jPola]] = [t.sklad[jPola], t.sklad[iBR]];
    wiadomoscP(s, `🧤 Asystent: ${nazw(s.zawodnicy[t.sklad[iBR]])} wraca do bramki, ${nazw(wBramce)} na swoją pozycję w polu.`);
    return;
  }
  // 3) w bramce zawodnik z pola, a na ławce jest dostępny bramkarz — bramkarz wchodzi
  const zLawki = lawka().filter((z) => z.poz === "BR").sort((a, b) => ocenaNaMecz(b) - ocenaNaMecz(a))[0];
  if (zLawki) {
    t.sklad[iBR] = zLawki.id;
    wiadomoscP(s, `🧤 Asystent: w bramce stał zawodnik z pola (${nazw(wBramce)}) — do bramki wchodzi ${nazw(zLawki)}. Jeśli chcesz zawodnika z pola w bramce, ustaw go świadomie na boisku (opcja „awaryjnie”).`);
  } else t.awaryjnyBR = wBramce.id; // nikogo innego — gra awaryjnie
}
