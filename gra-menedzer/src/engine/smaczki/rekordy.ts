// Punkt 6 — nagrody, rekordy, statystyki. Osoba: rekordy kariery (gole w meczu, hat-tricki, najwyższa nota, serie meczów
// z golem i bez porażki), jubileusze (50/100/150/200/250/300/400/500 meczów, 10/25/50/100/150/200 goli, setka w barwach
// klubu), mecze w klubach. Klub (cała kadra — niezależnie od trybu): rekordy klubu (mecze i gole w barwach klubu — wspólne
// dorobekWKlubie z engine/koniecKariery, gole w sezonie, najmłodszy debiutant i strzelec, najstarszy strzelec); pobicie rekordu
// przez śledzoną osobę → wpis i skutki. Statystyki pochodzą z liczników gry (jedno źródło), smaczki ich nie liczą drugi raz.
import type { StanGry, Zawodnik } from "../types";
import { logS, stanSmaczkow } from "./stan";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia, type KontekstOsoby } from "./rejestr";
import type { KlubS, OsobaS, RekordKlubu } from "./typy";
import { dorobekWKlubie } from "../koniecKariery/ceremonia";
import { odm } from "../losuj";
import { klubP } from "../generatorRozmow/odmiana";

const PROGI_MECZE = [50, 100, 150, 200, 250, 300, 400, 500];
const PROGI_GOLE = [10, 25, 50, 100, 150, 200];

function initRekordy(s: StanGry, z: Zawodnik, o: OsobaS) {
  o.rekordy = { goleMecz: 0, serieGol: 0, seriaGolAkt: 0, notaMax: 0, meczeBezPorazki: 0, seriaBezPorAkt: 0, hatTricki: 0, jubileusze: [], meczeKlub: {} };
  // progi osiągnięte przed startem śledzenia nie odpalają się drugi raz
  const j = o.rekordy.jubileusze;
  for (const p of PROGI_MECZE) if ((z.meczeKariera ?? 0) >= p) j.push(`m${p}`);
  for (const p of PROGI_GOLE) if ((z.goleKariera ?? 0) >= p) j.push(`g${p}`);
  const kl = z.klubId ? s.kluby[z.klubId] : undefined;
  if (kl) { const dk = dorobekWKlubie(z, kl, true).mecze; for (const p of [100, 200, 300]) if (dk >= p) j.push(`k${p}|${kl.id}`); }
}

function dzienRekordow(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) {
  const m = k.mecz; if (!m) return;
  const r = o.rekordy; const sl = (x: Record<string, string | number>) => slotyOsoby(z, x);
  const osobiste: string[] = [];
  if (m.gole > r.goleMecz && m.gole >= 2) { r.goleMecz = m.gole; osobiste.push(`${odm(m.gole, "gol", "gole", "goli")} w jednym meczu (${m.wynik} z ${m.rywal})`); }
  if (m.gole >= 3) r.hatTricki++;
  if (m.nota != null && m.nota > r.notaMax) { if (r.notaMax > 0 && m.nota >= 8) osobiste.push(`nota ${m.nota.toFixed(1).replace(".", ",")} — najwyższa w karierze`); r.notaMax = m.nota; }
  r.seriaGolAkt = m.gole > 0 ? r.seriaGolAkt + 1 : 0;
  if (r.seriaGolAkt > r.serieGol) { r.serieGol = r.seriaGolAkt; if (r.serieGol >= 3) osobiste.push(`${r.serieGol}. mecz z rzędu z golem`); }
  r.seriaBezPorAkt = m.rez !== "P" ? r.seriaBezPorAkt + 1 : 0;
  if (r.seriaBezPorAkt > r.meczeBezPorazki) { r.meczeBezPorazki = r.seriaBezPorAkt; if (r.meczeBezPorazki >= 8 && r.meczeBezPorazki % 2 === 0) osobiste.push(`${r.meczeBezPorazki} meczów z rzędu bez porażki`); }
  for (const t of osobiste.slice(0, 1)) {
    logS(s, o, "rekordy", "📈", tekstS(s, "rekord_osobisty", `${z.id}|${c.d}|${t}`, sl({ opis: t, komentarz: m.gole >= 3 ? "Piłka meczowa jedzie do domu." : "W szatni brawa od kolegów." })), 2);
    zastosujSkutki(s, z, o, { morale: 3, pop: 2 }, c.iso, "rekordy");
  }
  // jubileusze kariery i klubu
  r.meczeKlub[m.klubId] = (r.meczeKlub[m.klubId] ?? 0) + 1;
  const mk = z.meczeKariera ?? 0, gk = z.goleKariera ?? 0;
  const jub: string[] = [];
  for (const p of PROGI_MECZE) if (mk >= p && !r.jubileusze.includes(`m${p}`)) { r.jubileusze.push(`m${p}`); jub.push(`${p}. mecz w karierze seniorskiej`); }
  for (const p of PROGI_GOLE) if (gk >= p && !r.jubileusze.includes(`g${p}`)) { r.jubileusze.push(`g${p}`); jub.push(`${p}. gol w karierze`); }
  const kl = s.kluby[m.klubId];
  if (kl) { const dk = dorobekWKlubie(z, kl, true).mecze; for (const p of [100, 200, 300]) if (dk >= p && !r.jubileusze.includes(`k${p}|${m.klubId}`)) { r.jubileusze.push(`k${p}|${m.klubId}`); jub.push(`${p}. mecz w barwach ${kl.nazwa}`); } }
  for (const j of jub) {
    logS(s, o, "rekordy", "🎉", tekstS(s, "rekord_jubileusz", `${z.id}|${j}`, sl({ jubileusz: j, numer: z.numer || 0 })), 3);
    zastosujSkutki(s, z, o, { morale: 4, pop: 2 }, c.iso, "rekordy");
  }
}

/** Rekordy klubu z całej kadry (raz w tygodniu) — wynik nie zależy od trybu. Pobicie przez śledzoną osobę → wpis. */
export function rekordyKlubu(s: StanGry, klubId: string, ks: KlubS, c: KontekstDnia) {
  const k = s.kluby[klubId]; if (!k) return;
  const kadra = [...k.zawodnicy, ...(k.juniorzy ?? [])].map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  const kand: RekordKlubu[] = [];
  for (const z of kadra) {
    const d = dorobekWKlubie(z, k, true); const kto = `${z.imie} ${z.nazwisko}`;
    if (d.mecze > 0) kand.push({ kod: "mecze", opis: "Najwięcej meczów w barwach klubu", wartosc: d.mecze, kto, zid: z.id, sezon: s.sezon });
    if (d.gole > 0) kand.push({ kod: "gole", opis: "Najwięcej goli w barwach klubu", wartosc: d.gole, kto, zid: z.id, sezon: s.sezon });
    if (z.gole > 0 && k.zawodnicy.includes(z.id)) kand.push({ kod: "goleSezon", opis: "Najwięcej goli w jednym sezonie", wartosc: z.gole, kto, zid: z.id, sezon: s.sezon });
    if (z.gole > 0 && z.wiek >= 33) kand.push({ kod: "najstarszyStrzelec", opis: "Najstarszy strzelec gola", wartosc: z.wiek, kto, zid: z.id, sezon: s.sezon });
    if (z.mecze > 0 && z.wiek <= 18 && k.zawodnicy.includes(z.id)) kand.push({ kod: "najmlodszyDebiutant", opis: "Najmłodszy zawodnik w meczu seniorów", wartosc: z.wiek, kto, zid: z.id, sezon: s.sezon });
  }
  const st = stanSmaczkow(s); const cicho = !ks.rekInit; ks.rekInit = true;
  for (const n of kand) {
    const i = ks.rekordy.findIndex((x) => x.kod === n.kod);
    const stary = i >= 0 ? ks.rekordy[i] : undefined;
    const mniej = n.kod.startsWith("najm"); // „najmłodszy” — rekordem jest mniejsza wartość
    if (stary && (mniej ? n.wartosc >= stary.wartosc : n.wartosc <= stary.wartosc)) continue;
    if (stary && stary.zid === n.zid) { ks.rekordy[i] = { ...stary, wartosc: n.wartosc, sezon: n.sezon }; continue; }
    if (i >= 0) ks.rekordy[i] = n; else ks.rekordy.push(n);
    if (!stary || cicho) continue; // pierwsze wypełnienie tablicy — bez fanfar
    const o = n.zid ? st.osoby[n.zid] : undefined; const z = n.zid ? s.zawodnicy[n.zid] : undefined;
    if (o && z) {
      const wart = mniej || n.kod === "najstarszyStrzelec" ? `${n.wartosc} lat` : String(n.wartosc);
      logS(s, o, "rekordy", "🏛", tekstS(s, "rekord_klubu", `${n.zid}|${n.kod}|${n.wartosc}`, slotyOsoby(z, { opis: `${n.opis.toLowerCase()} — ${wart}`, poprzedni: `${stary.kto} (${stary.wartosc})`, klubP: klubP(k.nazwa, k.miasto, "Ms", false) ?? k.nazwa /* pkt 47: „w Hutniku Kraków” (bramka LanguageTool) */ })), 3);
      zastosujSkutki(s, z, o, { morale: 5, pop: 4 }, c.iso, "rekordy");
    }
  }
}

function klubRekordy(s: StanGry, klubId: string, ks: KlubS, c: KontekstDnia) { if (c.tydzien || !ks.rekInit) rekordyKlubu(s, klubId, ks, c); }

zarejestrujSmaczek({ kod: "rekordy", nazwa: "Rekordy i statystyki", ikona: "📈", punkt: 6, init: initRekordy, dzien: dzienRekordow, klub: klubRekordy });
