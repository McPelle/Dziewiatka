// Przełom sezonu w akademii (wołany z engine/sezon.ts → nowySezon, po dokończeniu lig juniorów, przed awansami):
// mistrzostwo Polski juniorów / ligi wojewódzkiej, odejścia „wyciągniętych” przez agentów (ekwiwalent), ocena roczna
// certyfikatu, obóz letni, zdjęcie roczników, złoty rocznik, jubileusz i pożegnanie legendarnego trenera, odwiedziny
// wychowanka, który zrobił karierę, transfery wychowanków (udział ze sprzedaży).
import { haszDna, losDna } from "../dna";
import { odm } from "../losuj";
import { transferyKlubu, wpisyTransferow } from "../rejestrTransferow";
import { rocznikZawodnika } from "../generatorTalentow/kategorie";
import { dopKlubu, imieINazwisko } from "../odmiana";
import type { KatJun, LigaJun, StanGry, WierszJun, Zawodnik } from "../types";
import { kronika, ksiega, legendaAkademii, stanAkademii } from "./stan";
import { odejsciaPoSezonie, type FunkcjaEkwiwalentu } from "./umowy";
import { ocenaRocznaCertyfikatu, druzynyDzieciece } from "./certyfikacja";
import { dzieciWSzkoleniu } from "./finanse";

export interface ZaleznosciRoku {
  ekwiwalent: FunkcjaEkwiwalentu;
  tabelaJun: (liga: LigaJun, kluby: Record<string, { nazwa: string }>) => WierszJun[];
}

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const OBOZY = ["Wisła", "Szczyrk", "Zakopane", "Ustka", "Łeba", "Mielno", "Węgorzewo", "Mrągowo", "Giżycko", "Polańczyk", "Ustrzyki Dolne", "Karpacz", "Szklarska Poręba", "Krynica-Zdrój", "Murzasichle", "Białka Tatrzańska", "Władysławowo", "Sarbinowo", "Dźwirzyno", "Okuninka"];

export function sezonAkademii(s: StanGry, dep: ZaleznosciRoku): void {
  const st = stanAkademii(s); if (!st || st.sezonRozl === s.sezon) return;
  st.sezonRozl = s.sezon;
  const k = s.kluby[s.mojKlub];
  const r = losDna(haszDna(`akadRok|${k.id}|${s.sezon}`));
  const zakonczony = s.sezon - 1;
  const lata = (x: number) => `${x}/${String((x + 1) % 100).padStart(2, "0")}`;

  // 1) mistrzostwa juniorów minionego sezonu
  for (const kat of ["U19", "U17"] as KatJun[]) {
    const liga = s.juniorRozgrywki?.ligi.find((l) => l.kat === kat && l.kluby.includes(k.id));
    if (!liga) continue;
    const tab = dep.tabelaJun(liga, s.kluby);
    if (tab[0]?.klubId !== k.id || (tab[0]?.m ?? 0) < 4) continue;
    const u = kat === "U19" ? "U-19" : "U-17";
    const clj = /Centralna/.test(liga.nazwa);
    for (const id of k.juniorzy ?? []) { const z = s.zawodnicy[id]; if (z) z.morale = Math.min(100, (z.morale ?? 60) + 5); }
    k.renoma = Math.min(1, k.renoma + (clj ? 0.01 : 0.003));
    kronika(s, st, clj ? "🥇" : "🏅", clj
      ? `Mistrzostwo Polski juniorów ${u} (${lata(zakonczony)})! Wygrana Centralna Liga Juniorów${kat === "U19" ? " daje miejsce w UEFA Youth League (ścieżka mistrzów krajowych) — juniorzy zagrają z mistrzami innych federacji" : ""}. Medale wręczał przedstawiciel PZPN, a pierwsza drużyna zrobiła szpaler przed meczem.`
      : `Juniorzy ${u} wygrywają rozgrywki: ${liga.nazwa} (${lata(zakonczony)}) — ${tab[0].pkt} pkt, bramki ${tab[0].bz}:${tab[0].bs}. Puchar i medale na koniec sezonu, a w nowym — wyższy szczebel rozgrywek juniorskich.`);
  }

  // 2) odejścia „wyciągniętych” przez agentów, wygasłe umowy; porządek po absolwentach (juniorzyNowySezon)
  odejsciaPoSezonie(s, st, dep.ekwiwalent);
  st.agenci = st.agenci.filter((a) => s.zawodnicy[a.zid] && k.juniorzy?.includes(a.zid));
  st.wzrostowe = {};
  // 3) ocena roczna certyfikatu
  for (const t of ocenaRocznaCertyfikatu(s, st)) kronika(s, st, "📜", t);
  // 4) nowa księga, obóz letni
  const kk = ksiega(st, s.sezon);
  const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  if (st.polityka.obozy && jun.length) {
    const miejsce = OBOZY[Math.floor(r() * OBOZY.length)];
    const uczestnicy = Math.round(dzieciWSzkoleniu(k) * (0.35 + r() * 0.2));
    const oplata = k.poziom <= 2 ? 2200 : k.poziom <= 4 ? 1600 : 1200;
    const koszt = oplata * (0.93 + r() * 0.14);
    const saldo = Math.round(((oplata - koszt) * uczestnicy) / 100) * 100;
    kk.obozy += saldo; k.kasa += saldo;
    kronika(s, st, "⛺", `Obóz letni akademii — ${miejsce}: ${uczestnicy} dzieci i juniorów, dwa treningi dziennie, wieczorem ognisko i mecz trenerzy kontra rodzice. Rodzice płacą ${zl(oplata)} za turnus; saldo obozu: ${saldo >= 0 ? "+" : ""}${zl(saldo)}.`, false);
  }
  // 5) zdjęcie roczników
  const druz = druzynyDzieciece(k).reduce((a, x) => a + x.druzyny, 0);
  if (!st.zdjecia.includes(s.sezon)) {
    st.zdjecia.push(s.sezon); if (st.zdjecia.length > 12) st.zdjecia = st.zdjecia.slice(-12);
    const kap = [...jun].sort((a, b) => (b.wiek - a.wiek) || (b.umiej - a.umiej))[0];
    kronika(s, st, "📸", `Zdjęcie roczników ${lata(s.sezon)}: ${dzieciWSzkoleniu(k)} dzieci i juniorów, ${druz} ${odm(druz, "drużyna dziecięca", "drużyny dziecięce", "drużyn dziecięcych")} i dwie juniorskie, na trybunie w meczowych strojach${kap ? `; w pierwszym rzędzie kapitan juniorów ${imieINazwisko(kap)}` : ""}. Fotografia zawiśnie w klubowym korytarzu obok poprzednich.`, false);
  }
  // 6) złoty rocznik
  if (!st.zloty || s.sezon - st.zloty.sezon > 4) {
    const prog = k.poziom <= 2 ? 72 : k.poziom <= 4 ? 64 : k.poziom <= 6 ? 56 : 50;
    const roczniki = new Map<number, Zawodnik[]>();
    for (const z of jun) { const rc = rocznikZawodnika(s, z); roczniki.set(rc, [...(roczniki.get(rc) ?? []), z]); }
    for (const [rc, zs] of roczniki) {
      const dobrzy = zs.filter((z) => z.potencjal >= prog);
      if (dobrzy.length >= 3) {
        st.zloty = { rocznik: rc, sezon: s.sezon };
        kronika(s, st, "🌟", `„Złoty rocznik” ${rc}: ${dobrzy.map((z) => `${z.imie} ${z.nazwisko}`).join(", ")} — w klubie mówi się, że takiej grupy nie było od lat. Trenerzy prowadzą ich razem od orlików; kibice już pytają, kiedy zobaczą ich w pierwszej drużynie.`);
        break;
      }
    }
  }
  // 7) legendarny trener: jubileusz, pożegnanie
  const leg = legendaAkademii(st);
  if (leg) {
    leg.wiek++;
    const staz = s.sezon - leg.od;
    if (leg.wiek >= 74 && r() < 0.5) {
      st.osoby = st.osoby.filter((o) => o !== leg);
      kronika(s, st, "🎩", `Trener ${imieINazwisko(leg)} po ${staz} latach kończy pracę z dziećmi. Przed meczem pierwszej drużyny szpaler z kilkunastu roczników, które wychował — od dawnych orlików z wąsami po tegorocznych skrzatów. Prezes zapowiada, że turniej młodzików będzie nosił jego imię.`);
    } else if (staz > 0 && staz % 5 === 0) {
      const wych = Object.values(s.zawodnicy).filter((z) => z.wychowanek === k.nazwa && z.wiek >= 20).length;
      kronika(s, st, "🎂", `${staz} lat pracy trenera ${imieINazwisko(leg)} w akademii. ${wych ? `Przez jego ręce przeszło m.in. ${wych} dzisiejszych seniorów.` : "Wychował kilka pokoleń chłopców z okolicy."} Klub wręczył pamiątkową koszulkę z numerem ${staz}.`, false);
    }
  }
  // 8) wychowanek, który zrobił karierę, odwiedza akademię
  if (r() < 0.45) {
    const gwiazdy = Object.values(s.zawodnicy).filter((z) => z.wychowanek === k.nazwa && z.klubId && z.klubId !== k.id && z.wiek >= 22 && (s.kluby[z.klubId]?.poziom ?? 99) < k.poziom);
    const g = gwiazdy.sort((a, b) => b.umiej - a.umiej)[0];
    if (g) kronika(s, st, "🤝", `${imieINazwisko(g)}, wychowanek, dziś w ${s.kluby[g.klubId!]?.nazwa ?? "większym klubie"}, odwiedził akademię w wakacje: trening z juniorami, autografy dla skrzatów i komplet piłek dla rocznika, w którym sam zaczynał.`, false);
  }
  // 9) transfery wychowanków w minionym sezonie (udział ze sprzedaży, ekwiwalenty)
  const tr = transferyWychowankow(s, k.nazwa, zakonczony).filter((w) => (w.k ?? 0) > 0 && w.od !== k.nazwa);
  if (tr.length) {
    const top = tr.sort((a, b) => (b.k ?? 0) - (a.k ?? 0))[0];
    kronika(s, st, "💸", `Wychowankowie na rynku w sezonie ${lata(zakonczony)}: ${tr.length} ${tr.length === 1 ? "transfer" : "transfery"}; najgłośniejszy — ${top.n} z ${dopKlubu(top.od ?? "?")} do ${dopKlubu(top.do ?? "?")} za ${zl(top.k ?? 0)}. Akademia, w której zaczynał, ma swój udział: mechanizm solidarnościowy przy transferach zagranicznych i zapisane w umowach procenty od dalszej sprzedaży.`, false);
  }
}

/** Wpisy rejestru dotyczące wychowanków klubu (zawodnicy z `wychowanek === nazwa`), opcjonalnie z sezonu. */
export function transferyWychowankow(s: StanGry, nazwa: string, sezon?: number) {
  const wych = new Set(Object.values(s.zawodnicy).filter((z) => z.wychowanek === nazwa).map((z) => z.id));
  return wpisyTransferow(s).filter((w) => wych.has(w.z) && (sezon == null || w.s === sezon) && w.t !== "akademia");
}
/** Bilans klubu z odejść wychowanków (kwoty z rejestru, gdy klub był stroną odchodzącą). */
export function bilansWychowankow(s: StanGry, nazwa: string): { ile: number; kwota: number } {
  let ile = 0, kwota = 0;
  for (const sez of [s.sezon, s.sezon - 1, s.sezon - 2, s.sezon - 3]) for (const w of transferyKlubu(s, nazwa, sez).odeszli) {
    const z = s.zawodnicy[w.z]; if (z?.wychowanek !== nazwa) continue; ile++; kwota += w.k ?? 0;
  }
  return { ile, kwota };
}
