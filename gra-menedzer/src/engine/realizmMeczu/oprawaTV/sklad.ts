// Plansza składu jak w telewizji: pełna nazwa i barwy klubu, lista numer — imię i nazwisko z oznaczeniami (BR) bramkarz,
// (K) kapitan (opaska z engine/kapitanowie, ta sama co na boisku 3D), (M) młodzieżowiec (tylko tam, gdzie regulamin szczebla go
// wymaga: swiat.liczySieJakoMlodziezowiec przez oprawaRozgrywek.mlodziezowiecWSkladzie), boisko z PRAWDZIWYM ustawieniem
// (formacja i przydział slotów z silnika — engine/mecz.przydzielSloty, ta sama funkcja co silnik i widok 3D), trener, rezerwowi.
// Plansza sędziów z obsady meczu (generatorSedziow: obsadaNaMecz / obsadaUefa w pucharach europejskich).
import { opaskaNaBoisku } from "../../kapitanowie";
import { barwyKlubu } from "../../../data/barwy";
import { nazwaWyswietlana } from "../../../data/aliasyNazwKlubow"; // plansze TV: nazwa wyświetlana (barwy/herb nadal po kluczu i klubId)
import { FORMACJE, FORMACJE_SLOTY, przydzielSloty } from "../../mecz";
import type { MeczLive } from "../../meczNaZywo";
import type { PozycjaSzczegolowa, StanGry } from "../../types";
import { etykietaFormacji } from "../../generatorTaktyki/formacje";
import { sedziaNaZywo } from "../../generatorSedziow/obsada";
import { obsadaUefa } from "../../generatorSedziow/uefa";
import { mlodziezowiecWSkladzie } from "../oprawaRozgrywek";
import { dnaOsoby, haszDna } from "../../dna";
import type { OprawaRozgrywek } from "../oprawaRozgrywek/typy";
import type { KoszulkaTV, PlanszaSedziowTV, PlanszaSkladuTV, ProfilOprawyTV, SedziaPlanszy, ZawodnikPlanszy } from "./typy";

type MeczSkladu = Pick<MeczLive, "dom" | "gosc" | "poziom" | "puchar"> & Partial<Pick<MeczLive, "bezp">>;

/** Ustawienie slotu: [głębokość od własnej bramki 0–100, położenie boczne 0–100] — jak SLOT_XY w widoku 3D (Mecz3D). */
const SLOT_XY: Record<PozycjaSzczegolowa, [number, number]> = {
  BR: [3, 50], LO: [21, 14], SO: [19, 50], PO: [21, 86], LWA: [30, 10], PWA: [30, 90],
  DP: [34, 50], SP: [46, 50], LP: [48, 14], PP: [48, 86], OP: [60, 50], LS: [68, 14], PS: [68, 86], NAP: [76, 50], DN: [66, 50],
};

/** Rozsuwa zawodników na tym samym slocie (dwóch stoperów, dwóch napastników…) symetrycznie wokół osi slotu. */
function rozsun(lista: { slot: PozycjaSzczegolowa; id: string }[]): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>(); const grupy = new Map<string, string[]>();
  for (const r of lista) { const g = grupy.get(r.slot) ?? []; g.push(r.id); grupy.set(r.slot, g); }
  for (const [slot, ids] of grupy) {
    const [d, l] = SLOT_XY[slot as PozycjaSzczegolowa] ?? [50, 50]; const n = ids.length;
    const krok = n === 2 ? 24 : n === 3 ? 22 : 18;
    ids.forEach((id, i) => out.set(id, [Math.max(8, Math.min(92, l + (i - (n - 1) / 2) * krok)), d]));
  }
  return out;
}

/** Numer na koszulce (zawodnicy bez numeru — kolejny wolny, stały w meczu). */
function numery(s: StanGry, ids: string[]): Map<string, number> {
  const out = new Map<string, number>(); const zajete = new Set<number>();
  for (const id of ids) { const n = s.zawodnicy[id]?.numer; if (n && n > 0 && !zajete.has(n)) { out.set(id, n); zajete.add(n); } }
  let w = 1; for (const id of ids) if (!out.has(id)) { while (zajete.has(w)) w++; out.set(id, w); zajete.add(w); }
  return out;
}

/** Linia formacji slotu (kolejność wierszy listy). */
const LINIA: Record<PozycjaSzczegolowa, number> = { BR: 0, LO: 1, SO: 1, PO: 1, LWA: 1, PWA: 1, DP: 2, LP: 3, SP: 3, PP: 3, OP: 4, DN: 4, LS: 5, PS: 5, NAP: 5 };
const KOL_SLOT: PozycjaSzczegolowa[] = ["BR", "LWA", "LO", "SO", "PO", "PWA", "DP", "LP", "SP", "PP", "OP", "LS", "DN", "PS", "NAP"];

/** Plansza składu jednej drużyny (wyjściowa jedenastka z ustawieniem, rezerwowi, trener). */
export function planszaSkladuTV(s: StanGry, m: MeczSkladu, strona: "dom" | "gosc", o: OprawaRozgrywek, p?: Pick<ProfilOprawyTV, "oznaczenia">): PlanszaSkladuTV {
  const z = strona === "dom" ? m.dom : m.gosc; const k = s.kluby[z.klubId];
  const formacja = FORMACJE[z.formacja] ? z.formacja : "4-4-2";
  const reczne = z.klubId === s.mojKlub && !!s.taktyka?.reczneSloty && z.start.length === 11 && formacja === s.taktyka.formacja;
  const xiIds = z.start.filter((id) => !!s.zawodnicy[id]);
  const nr = numery(s, [...xiIds, ...z.lawka]);
  let sloty: { slot: PozycjaSzczegolowa; id: string }[] = [];
  try { sloty = przydzielSloty(s, xiIds, formacja, reczne).filter((r) => r.id).map((r) => ({ slot: r.slot, id: r.id! })); } catch { /* brak danych */ }
  // zawodnicy bez slotu (np. mniej niż 11) — wg kategorii pozycji
  for (const id of xiIds) if (!sloty.some((r) => r.id === id)) { const pz = s.zawodnicy[id]?.poz; sloty.push({ slot: pz === "BR" ? "BR" : pz === "OBR" ? "SO" : pz === "NAP" ? "NAP" : "SP", id }); }
  const xy = rozsun(sloty);
  const slotId = new Map(sloty.map((r) => [r.id, r.slot]));
  // kapitan wyjściowego składu: opaska z meczu, a gdy przeszła na zmiennika / po czerwonej — hierarchia z engine/kapitanowie dla XI
  let kapitan: string | null = z.opaska && xiIds.includes(z.opaska) ? z.opaska : null;
  if (!kapitan) { try { kapitan = opaskaNaBoisku(s, z.klubId, xiIds); } catch { /* brak hierarchii */ } }
  if (!kapitan) kapitan = [...xiIds].sort((a, b) => (s.zawodnicy[b]?.wiek ?? 0) - (s.zawodnicy[a]?.wiek ?? 0))[0] ?? null;
  const osoba = (id: string, wXI: boolean): ZawodnikPlanszy => {
    const zz = s.zawodnicy[id]; const slot = slotId.get(id) ?? (zz?.poz === "BR" ? "BR" : "");
    const [x, y] = xy.get(id) ?? [50, 50];
    const imie = zz?.imie ?? "", nazwisko = zz?.nazwisko ?? "?";
    return { id, nr: nr.get(id) ?? 0, imie, nazwisko, pelne: [imie, nazwisko].filter(Boolean).join(" "), poz: zz?.poz ?? "", slot,
      br: wXI ? slot === "BR" : zz?.poz === "BR", k: wXI && kapitan === id, m: mlodziezowiecWSkladzie(s, o, id), x, y };
  };
  // kolejność listy jak w TV: bramkarz, obrońcy od lewej, pomocnicy (defensywni, środkowi, ofensywni), napastnicy — w linii od lewej
  const linia = (z: ZawodnikPlanszy) => LINIA[z.slot as PozycjaSzczegolowa] ?? (z.poz === "BR" ? 0 : z.poz === "OBR" ? 1 : z.poz === "NAP" ? 5 : 3);
  const xi = xiIds.map((id) => osoba(id, true)).sort((a, b) => (a.br ? -1 : b.br ? 1 : 0) || linia(a) - linia(b) || a.x - b.x || KOL_SLOT.indexOf(a.slot as PozycjaSzczegolowa) - KOL_SLOT.indexOf(b.slot as PozycjaSzczegolowa));
  const rezerwowi = z.lawka.filter((id) => !!s.zawodnicy[id]).map((id) => osoba(id, false)).sort((a, b) => (a.br === b.br ? a.nr - b.nr : a.br ? -1 : 1));
  // kadry (świat reprezentacji: kluby podmienione na kadry) — selekcjoner z danych kadry, nie trener z kariery gracza
  const trenerKlubu = [k?.trenerImie, k?.trenerNazwisko].filter(Boolean).join(" ");
  const trener = o.rodzaj === "reprezentacja" && trenerKlubu ? trenerKlubu : z.klubId === s.mojKlub && s.trener && s.trener !== "Trener" ? s.trener : trenerKlubu; // „Trener” = imię zastępcze szybkiego meczu (SzybkiMecz: nowaGra("Trener")) — wtedy prawdziwy trener klubu
  const [b1, b2] = barwyKlubu(k?.nazwa ?? "");
  const koszulka: KoszulkaTV = { baza: b1, dodatek: b2, wzor: "jednolity" };
  const koszulkaBr: KoszulkaTV = { baza: "#2b2b2b", dodatek: "#9be15d", wzor: "jednolity" };
  const zas = o.zasady; const ozn = p?.oznaczenia ?? { br: "BR", k: "K", m: "M", kolkoKapitana: false };
  const stopka = zas.mlodziezowcy > 0 && ozn.m ? `(${ozn.m}) młodzieżowiec` : "";
  const fe = etykietaFormacji(formacja);
  return { strona, klubId: z.klubId, nazwa: nazwaWyswietlana(k?.nazwa ?? ""), skrot: (k?.skrot ?? k?.nazwa ?? "").slice(0, 3).toUpperCase(), miasto: k?.miasto,
    barwy: [b1, b2], koszulka, koszulkaBr, formacja, formacjaKrotka: fe.krotka, xi, rezerwowi, trener: trener || "—", stopka };
}

/** Sędziowie meczu (plansza przedmeczowa): główny, asystenci (związkowi albo klubowi), techniczny / czwarty, VAR i AVAR. */
export function planszaSedziowTV(s: StanGry, m: MeczSkladu, o: OprawaRozgrywek): PlanszaSedziowTV | null {
  const im = (x: { imie: string; nazwisko: string }) => ({ imie: x.imie, nazwisko: x.nazwisko });
  if (o.rodzaj === "uefa") {
    const r = (o.klucz.split(":")[0] || "LM") as "LM" | "LE" | "LK";
    const kraj = (id: string) => (s.kluby[id] as unknown as { kraj?: string })?.kraj ?? "Polska";
    const u = (() => { try { return obsadaUefa({ rozgrywki: r, etap: m.puchar?.nazwa?.replace(/^Liga (Mistrzów|Europy|Konferencji)( UEFA)? — /, "") ?? "Faza ligowa", krajDom: kraj(m.dom.klubId), krajGosc: kraj(m.gosc.klubId), klucz: `tv:${m.dom.klubId}:${m.gosc.klubId}:${s.sezon}` }); } catch { return undefined; } })();
    if (u) {
      const osoby: SedziaPlanszy[] = [{ rola: "SĘDZIA", ...im(u.glowny), skad: u.glowny.kraj }, ...u.asystenci.map((a) => ({ rola: "ASYSTENT", ...im(a), skad: a.kraj })), { rola: "SĘDZIA TECHNICZNY", ...im(u.czwarty), skad: u.czwarty.kraj }];
      if (u.varSedzia) osoby.push({ rola: "VAR", ...im(u.varSedzia), skad: u.varSedzia.kraj });
      if (u.avarSedzia) osoby.push({ rola: "AVAR", ...im(u.avarSedzia), skad: u.avarSedzia.kraj });
      return { naglowek: "SĘDZIOWIE", osoby };
    }
  }
  if (o.rodzaj === "reprezentacja") { const r = sedziowieKadr(s, m, o); if (r) return r; }
  try {
    const ob = sedziaNaZywo(s, { dom: m.dom, gosc: m.gosc, puchar: m.puchar, bezp: m.bezp ? { derby: m.bezp.derby } : undefined }).obsada;
    const osoby: SedziaPlanszy[] = [{ rola: "SĘDZIA", ...im(ob.glowny) }];
    if (ob.spoleczni) {
      const kl = ob.klubowi ?? [m.dom.klubId, m.gosc.klubId];
      kl.forEach((id) => osoby.push({ rola: "ASYSTENT KLUBOWY", imie: "", nazwisko: nazwaWyswietlana(s.kluby[id]?.nazwa ?? "") }));
    } else ob.asystenci.forEach((a) => osoby.push({ rola: "ASYSTENT", ...im(a) }));
    if (ob.techniczny) osoby.push({ rola: "SĘDZIA TECHNICZNY", ...im(ob.techniczny) });
    if (ob.varSedzia) osoby.push({ rola: "VAR", ...im(ob.varSedzia) });
    if (ob.avarSedzia) osoby.push({ rola: "AVAR", ...im(ob.avarSedzia) });
    return { naglowek: "SĘDZIOWIE", osoby, uwaga: ob.spoleczni ? "chorągiewki trzymają asystenci wyznaczeni przez kluby" : undefined };
  } catch { return null; }
}

// ——— sędziowie meczów reprezentacji ———
// UEFA i FIFA: realni sędziowie z list UEFA 2026/27 (generatorSedziow/uefa — neutralni wobec obu krajów, zespół z jednej federacji;
// na turniejach FIFA sędziowie europejscy są typową częścią obsady). Inne konfederacje (CAF, AFC, CONMEBOL, CONCACAF): zespół
// z neutralnego kraju tej samej konfederacji — osoby GENEROWANE (pospolite imiona i nazwiska kraju, PULE_SEDZIOW), trwały klucz → DNA.
/** Pule imion i nazwisk sędziów generowanych (pospolite w kraju; bez nazwisk prawdziwych sędziów międzynarodowych). */
const PULE_SEDZIOW: Record<string, Record<string, [string[], string[]]>> = {
  CAF: { Egipt: [["Mahmoud", "Mohamed", "Ahmed", "Omar", "Amr", "Karim"], ["Hassan", "Mostafa", "Ibrahim", "Khalil", "Farouk", "Saad"]],
    Maroko: [["Samir", "Karim", "Youssef", "Hamza", "Adil", "Nabil"], ["Alaoui", "Bennani", "Tazi", "Idrissi", "Berrada", "Chraibi"]],
    Ghana: [["Kwame", "Kofi", "Yaw", "Kwabena", "Emmanuel", "Daniel"], ["Mensah", "Boateng", "Owusu", "Asante", "Darko", "Appiah"]],
    Kamerun: [["Jean-Pierre", "Alain", "Serge", "Patrice", "Hervé", "Joël"], ["Nkoulou", "Mbarga", "Fotso", "Ngono", "Essomba", "Tchoua"]] },
  AFC: { Japonia: [["Kenji", "Hiroki", "Daisuke", "Takuya", "Shota", "Yuki"], ["Tanaka", "Suzuki", "Takahashi", "Watanabe", "Ito", "Nakamura"]],
    "Arabia Saudyjska": [["Khalid", "Faisal", "Mohammed", "Turki", "Fahad", "Saud"], ["Al-Harbi", "Al-Qahtani", "Al-Otaibi", "Al-Zahrani", "Al-Dosari", "Al-Malki"]],
    Australia: [["Chris", "Daniel", "Matthew", "Ben", "Luke", "James"], ["Smith", "Brown", "Wilson", "Taylor", "Anderson", "Walker"]],
    Uzbekistan: [["Rustam", "Timur", "Sardor", "Bekzod", "Jasur", "Aziz"], ["Karimov", "Rakhimov", "Yusupov", "Nazarov", "Tursunov", "Aliev"]] },
  CONMEBOL: { Kolumbia: [["Andrés", "Juan Pablo", "Carlos", "Jhon", "Diego", "Camilo"], ["Rodríguez", "Gómez", "Restrepo", "Moreno", "Castaño", "Ospina"]],
    Urugwaj: [["Gustavo", "Martín", "Nicolás", "Federico", "Matías", "Santiago"], ["Pereira", "Fernández", "Méndez", "Acosta", "Sosa", "Rivero"]],
    Chile: [["Felipe", "Cristián", "Rodrigo", "Matías", "Ignacio", "Pablo"], ["Muñoz", "Rojas", "Díaz", "Soto", "Contreras", "Silva"]],
    Peru: [["Luis", "Miguel", "Jorge", "Víctor", "Raúl", "César"], ["Quispe", "Flores", "Huamán", "Mendoza", "Vargas", "Chávez"]] },
  CONCACAF: { "Stany Zjednoczone": [["Ryan", "Kevin", "Tyler", "Brandon", "Justin", "Eric"], ["Miller", "Johnson", "Davis", "Clark", "Lewis", "Young"]],
    Meksyk: [["José", "Fernando", "Óscar", "Adrián", "Luis", "Héctor"], ["Hernández", "Ramírez", "Torres", "Flores", "Morales", "Ortiz"]],
    Kanada: [["Mathieu", "Drew", "Kyle", "Marc", "Ryan", "Alexandre"], ["Tremblay", "Gagnon", "Roy", "Campbell", "Bouchard", "Stewart"]],
    Kostaryka: [["Henry", "Juan", "Pablo", "Allan", "Keylor", "Randall"], ["Vargas", "Jiménez", "Rojas", "Solano", "Araya", "Mora"]] },
  OFC: { "Nowa Zelandia": [["Matthew", "Nick", "Campbell", "Tim", "Josh", "Sam"], ["Wilson", "Thompson", "Walker", "Harris", "Reid", "King"]],
    Fidżi: [["Ravinesh", "Peni", "Josaia", "Sanjay", "Viliame", "Kamal"], ["Kumar", "Ratu", "Naidu", "Tuilagi", "Prasad", "Vuki"]],
    Tahiti: [["Teva", "Heimana", "Raiarii", "Tamatoa", "Hiro", "Manutea"], ["Teriitahi", "Tehau", "Vairaaroa", "Maitere", "Tetuanui", "Temarii"]],
    "Wyspy Salomona": [["John", "George", "Peter", "Moses", "Henry", "Gideon"], ["Tome", "Kakai", "Faisi", "Maeli", "Sade", "Iro"]],
    Vanuatu: [["Jean", "Brian", "Kalo", "Willie", "Jacky", "Tony"], ["Kalsakau", "Tari", "Bule", "Molisa", "Natapei", "Kalo"]] },
};
function sedziowieKadr(s: StanGry, m: MeczSkladu, o: OprawaRozgrywek): PlanszaSedziowTV | null {
  const kraj = (id: string) => s.kluby[id]?.nazwa ?? "";
  const kd = kraj(m.dom.klubId), kg = kraj(m.gosc.klubId);
  const klucz = `tv:${o.klucz}:${kd}:${kg}`;
  const z = o.zasady;
  if (o.organizator === "UEFA" || o.organizator === "FIFA") {
    const final = /^repr:[^:]+:[^:]+/.test(o.klucz) && o.uroczystosc >= 3;
    const u = (() => { try { return obsadaUefa({ rozgrywki: "LM", etap: final ? "FINAŁ" : o.uroczystosc >= 2 ? "1/8 finału" : "Faza ligowa", krajDom: kd, krajGosc: kg, klucz }); } catch { return undefined; } })();
    if (u) {
      const osoby: SedziaPlanszy[] = [{ rola: "SĘDZIA", imie: u.glowny.imie, nazwisko: u.glowny.nazwisko, skad: u.glowny.kraj }, ...u.asystenci.map((a) => ({ rola: "ASYSTENT", imie: a.imie, nazwisko: a.nazwisko, skad: a.kraj })), { rola: "SĘDZIA TECHNICZNY", imie: u.czwarty.imie, nazwisko: u.czwarty.nazwisko, skad: u.czwarty.kraj }];
      if (z.var && u.varSedzia) osoby.push({ rola: "VAR", imie: u.varSedzia.imie, nazwisko: u.varSedzia.nazwisko, skad: u.varSedzia.kraj });
      if (z.var && u.avarSedzia) osoby.push({ rola: "AVAR", imie: u.avarSedzia.imie, nazwisko: u.avarSedzia.nazwisko, skad: u.avarSedzia.kraj });
      return { naglowek: "SĘDZIOWIE", osoby };
    }
  }
  const pule = PULE_SEDZIOW[o.organizator] ?? PULE_SEDZIOW.CAF;
  const kraje0 = Object.keys(pule).filter((x) => x !== kd && x !== kg);
  // sędziowie zawsze neutralni (regulaminy FIFA/konfederacji): gdy pula ma same kraje grających — inna konfederacja (AFC dla OFC)
  const pulaN = kraje0.length ? pule : (PULE_SEDZIOW[o.organizator === "OFC" ? "AFC" : "CONMEBOL"] ?? PULE_SEDZIOW.CAF);
  const kraje = kraje0.length ? kraje0 : Object.keys(pulaN).filter((x) => x !== kd && x !== kg);
  const h = haszDna(klucz); const krajS = kraje[h % kraje.length] ?? kraje[0];
  const [im, na] = pulaN[krajS];
  const uzyte = new Set<string>();
  const os = (rola: string, i: number): SedziaPlanszy => {
    const id = `sedzia-tv:${klucz}:${i}`; const d = dnaOsoby("sedzia", id); // osoba generowana: trwały klucz → DNA wyglądu
    let j = (d >>> 9) % na.length; while (uzyte.has(na[j]) && uzyte.size < na.length) j = (j + 1) % na.length; uzyte.add(na[j]);
    return { rola, imie: im[(d >>> 3) % im.length], nazwisko: na[j], skad: krajS };
  };
  const osoby = [os("SĘDZIA", 0), os("ASYSTENT", 1), os("ASYSTENT", 2), os("SĘDZIA TECHNICZNY", 3)];
  if (z.var) osoby.push(os("VAR", 4), os("AVAR", 5));
  return { naglowek: "SĘDZIOWIE", osoby };
}

export { SLOT_XY, FORMACJE_SLOTY };
