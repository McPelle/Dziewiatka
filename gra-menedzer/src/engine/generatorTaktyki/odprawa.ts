// Generator taktyki — ODPRAWA PRZEDMECZOWA asystenta: krótko i po ludzku, jak w szatni. Dlaczego to ustawienie, kto za
// kogo (z powodami), co zmieniło się względem poprzedniego ustawienia (formacja, jedenastka, role, mentalność,
// instrukcje, stałe fragmenty, opaska), na co uważać u rywala (analiza + raport skauta), warunki (pogoda, boisko),
// terminarz (następny mecz, oszczędzanie) i przepisy meczu. Teksty kompozycyjne z pul wariantów, wybór deterministyczny
// z ziarna (sezon, kolejka, tryb, rywal) — kolejne odprawy nie brzmią tak samo.
import { bierOsoby, dopKlubu, imieINazwisko, narzKlubu, zZe } from "../odmiana";
import { nazwaRoli } from "./role";
import { TRYBY, type TrybAsystenta } from "./tryby";
import type { StanGry } from "../types";
import type { PlanAsystenta } from "./typy";
import type { KontekstMeczu } from "./kontekst";
import { ostatnieMecze } from "../taktykaZespolu/odprawa";

/** Ustawienie sprzed planu (do porównania „co zmieniłem”). */
export interface MigawkaTaktyki {
  formacja: string; sklad: string[]; nastawienie: string; role: Record<string, string>;
  pressing?: string; liniaObrony?: string; rozegranie?: string; tempo?: string; szerokosc?: string; kanal?: string;
  karne?: string; wolne?: string; rozne?: string; tryb?: string;
}
export function migawka(s: StanGry): MigawkaTaktyki {
  const t = s.taktyka;
  return { formacja: t.formacja, sklad: [...(t.sklad ?? [])], nastawienie: t.nastawienie, role: { ...(t.role ?? {}) }, pressing: t.pressing, liniaObrony: t.liniaObrony, rozegranie: t.rozegranie, tempo: t.tempo, szerokosc: t.szerokosc, kanal: t.kanal, karne: s.wykonawcy?.karne, wolne: s.wykonawcy?.wolne, rozne: s.wykonawcy?.rozne, tryb: t.asystent?.tryb };
}

export interface Odprawa { tytul: string; sekcje: { naglowek: string; zdania: string[] }[]; zmiany: string[] }

const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const wez = <T>(h: number, l: T[], sol = 0): T => l[((h + sol * 2654435761) >>> 0) % l.length];
const NAST: Record<string, string> = { autobus: "autobus", obronne: "obronne", zrownowazone: "zrównoważone", ofensywne: "ofensywne" };
const PRESS: Record<string, string> = { niski: "niski", sredni: "średni", wysoki: "wysoki" };
const ROZ: Record<string, string> = { krotkie: "krótkie podania", mieszane: "mieszane", dlugie: "długie piłki", bezposrednie: "gra bezpośrednia" };
const bezEmoji = (t: string) => t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s+/g, " ").trim();

export function odprawaAsystenta(s: StanGry, p: PlanAsystenta, o: { tryb: TrybAsystenta; ktx: KontekstMeczu; przed: MigawkaTaktyki; powodyZ: Map<string, string[]>; powodyTrybu: Map<string, string> }): Odprawa {
  const r = p.rywal; const ktx = o.ktx;
  const h = hasz(`${s.sezon}|${s.kolejka}|${o.tryb}|${r?.klubId ?? ""}|${p.formacja}`);
  const Z = (id?: string) => (id && s.zawodnicy[id] ? s.zawodnicy[id] : undefined);
  const nz = (id?: string) => { const z = Z(id); return z ? z.nazwisko : "—"; };
  const sekcje: Odprawa["sekcje"] = [];
  // ——— otwarcie ———
  const rywalTxt = r ? zZe(narzKlubu(r.nazwa)) : "";
  const otw: string[] = [];
  if (r) {
    const hit = ktx.waga >= 0.7;
    const pule = ktx.rodzaj === "uefa" ? ["Panowie, Europa patrzy. Mecz {r} — gramy o coś więcej niż trzy punkty.", "To jest wieczór, na który pracowaliśmy cały sezon. {R} — pełna koncentracja od pierwszej minuty.", "Mecz pucharowy {r} na arenie międzynarodowej: każdy błąd kosztuje podwójnie."]
      : ktx.derby && /ryzyka/i.test(ktx.derby) ? ["Mecz {r} ma status podwyższonego ryzyka — na trybunach będzie gorąco, na boisku ma być chłodna głowa.", "Kibice obu drużyn za sobą nie przepadają. My nie dajemy się wciągnąć: mecz {r} wygrywa się piłką, nie emocjami.", "Przy takiej atmosferze sędzia szybko sięga po kartki. {R} — żadnych dyskusji, żadnych prowokacji."]
      : ktx.derby ? ["Panowie, derby. Wiecie, co to znaczy dla ludzi z tego miasta — ale głowa ma być zimna.", "Mecz {r} to nie jest zwykłe spotkanie. Emocje zostawiamy kibicom, my gramy swoje.", "Derby wygrywa ten, kto pierwszy przestanie się denerwować. Spokój, konsekwencja, zero dyskusji z sędzią."]
      : ktx.rodzaj === "puchar" ? ["Puchar to jeden mecz — nie ma rewanżu. Mecz {r} gramy na sto procent.", "W pucharze nie ma jutra. {R}: przegrany odpada.", "Pucharowe granie: cierpliwość, zero prezentów pod naszą bramką."]
      : hit ? ["To jest mecz kolejki — gramy {r}. Tabela się dziś trochę wyjaśni.", "Panowie, hit — mecz {r}. Na takie mecze się czeka.", "Mecz {r} może ustawić nam resztę rundy."]
      : r.silaWzgl > 3 ? ["Na papierze jesteśmy faworytem w meczu {r}, ale papier nie gra.", "Mecz {r}: wszyscy oczekują od nas wygranej — trzeba ją wybiegać.", "Z niżej notowanym rywalem najtrudniej o koncentrację. {R} — bez lekceważenia."]
      : r.silaWzgl < -3 ? ["Mecz {r}: rywal mocniejszy, ale to my możemy tylko zyskać.", "Nikt na nas dziś nie stawia. {R} — pokażmy, że niesłusznie.", "Rywal ma lepszy skład, my możemy mieć lepszy plan. Mecz {r}."]
      : ["Mecz {r}: siły wyrównane, zadecydują detale.", "Mecz {r} to gra o centymetry — stałe fragmenty i koncentracja.", "Przed nami mecz {r}. Kto lepiej wykona plan, ten wygra."];
    const zd = wez(h, pule).replace("{r}", rywalTxt).replace("{R}", r.nazwa);
    otw.push(zd, `${ktx.uSiebie ? "Gramy u siebie" : "Gramy na wyjeździe"}${ktx.powodyWagi.length ? ` — ${ktx.powodyWagi.slice(0, 2).join(", ")}` : ""}. Tryb: ${TRYBY[o.tryb].nazwa.toLowerCase()}.`);
  } else otw.push(`Najbliższy mecz bez rozpoznanego rywala — gramy swoje. Tryb: ${TRYBY[o.tryb].nazwa.toLowerCase()}.`);
  sekcje.push({ naglowek: "Odprawa", zdania: otw });
  // ——— ustawienie ———
  const top = p.rankingFormacji[0];
  const ust: string[] = [`Formacja ${p.formacja}${top?.powod ? ` — ${top.powod.replace(/\.$/, "")}` : ""}.`, `Nastawienie ${NAST[p.nastawienie]}, pressing ${PRESS[p.instrukcje.pressing]}, rozegranie: ${ROZ[p.instrukcje.rozegranie]}.`];
  const drugi = p.rankingFormacji[1];
  if (drugi && top && top.wynik - drugi.wynik < 0.6) ust.push(wez(h, [`Rozważałem ${drugi.nazwa}, ale ${p.formacja} daje odrobinę więcej.`, `Druga opcja to ${drugi.nazwa} — trzymam ją na drugą połowę, gdyby coś nie szło.`, `${drugi.nazwa} było blisko; zostajemy przy ${p.formacja}.`], 1));
  sekcje.push({ naglowek: "Dlaczego tak", zdania: ust });
  // ——— zmiany względem poprzedniego ustawienia ———
  const zmiany: string[] = [];
  const pr = o.przed;
  if (pr.tryb && pr.tryb !== o.tryb) zmiany.push(`Tryb asystenta: ${TRYBY[pr.tryb as TrybAsystenta]?.nazwa.toLowerCase() ?? pr.tryb} → ${TRYBY[o.tryb].nazwa.toLowerCase()}.`);
  if (pr.formacja !== p.formacja) zmiany.push(`Formacja: ${pr.formacja} → ${p.formacja}.`);
  const xi = p.xi.map((m) => m.id);
  if (pr.sklad.length === 11) {
    const wchodza = xi.filter((id) => !pr.sklad.includes(id)), schodza = pr.sklad.filter((id) => !xi.includes(id));
    const pary = wchodza.map((id, i) => ({ wch: id, sch: schodza[i] }));
    for (const x of pary.slice(0, 6)) {
      const pw = o.powodyTrybu.get(x.wch) ?? o.powodyZ.get(x.wch)?.[0];
      const ps = x.sch ? (o.powodyTrybu.get(x.sch) ?? (s.zawodnicy[x.sch] && (s.zawodnicy[x.sch].kontuzja > 0 ? "uraz" : s.zawodnicy[x.sch].zawieszenie > 0 ? "pauza za kartki" : s.niedostepni[x.sch] ? s.niedostepni[x.sch] : undefined))) : undefined;
      zmiany.push(`${imieINazwisko(Z(x.wch)!)} za ${x.sch && Z(x.sch) ? bierOsoby(Z(x.sch)!) : "—"}${ps ? ` (${ps})` : ""}${pw ? `; ${pw}` : ""}.`);
    }
    if (pary.length > 6) zmiany.push(`I jeszcze ${pary.length - 6} zmian w składzie.`);
  }
  const rolaZm = p.xi.filter((m) => pr.role[m.id] && pr.role[m.id] !== m.rola && pr.sklad.includes(m.id)).slice(0, 4);
  for (const m of rolaZm) { const z = Z(m.id)!; zmiany.push(`${z.nazwisko}: ${nazwaRoli(z, pr.role[m.id]).toLowerCase()} → ${nazwaRoli(z, m.rola).toLowerCase()}.`); }
  if (pr.nastawienie !== p.nastawienie) zmiany.push(`Nastawienie: ${NAST[pr.nastawienie] ?? pr.nastawienie} → ${NAST[p.nastawienie]}.`);
  if (pr.pressing && pr.pressing !== p.instrukcje.pressing) zmiany.push(`Pressing: ${PRESS[pr.pressing]} → ${PRESS[p.instrukcje.pressing]}.`);
  if (pr.rozegranie && pr.rozegranie !== p.instrukcje.rozegranie) zmiany.push(`Rozegranie: ${ROZ[pr.rozegranie]} → ${ROZ[p.instrukcje.rozegranie]}.`);
  if (pr.liniaObrony && pr.liniaObrony !== p.instrukcje.liniaObrony) zmiany.push(`Linia obrony: ${pr.liniaObrony} → ${p.instrukcje.liniaObrony}.`);
  if (pr.karne && p.sfg.karne[0] && pr.karne !== p.sfg.karne[0]) zmiany.push(`Karne: ${nz(pr.karne)} → ${nz(p.sfg.karne[0])}.`);
  if (pr.rozne && (p.sfg.rozneLewa ?? p.sfg.rozneP) && pr.rozne !== (p.sfg.rozneLewa ?? p.sfg.rozneP)) zmiany.push(`Rożne: ${nz(pr.rozne)} → ${nz(p.sfg.rozneLewa ?? p.sfg.rozneP)}.`);
  if (!zmiany.length && !ostatnieMecze(s, s.mojKlub, 1).length) zmiany.push("Pierwszy mecz sezonu — to nasze ustawienie wyjściowe.");
  if (!zmiany.length) zmiany.push(wez(h, ["Bez zmian względem poprzedniego ustawienia — zespół, który wygrywa się nie rusza.", "Zostajemy przy tym samym ustawieniu i składzie.", "Nic nie zmieniam: ten sam skład, te same zadania."], 2));
  sekcje.push({ naglowek: "Co zmieniłem", zdania: zmiany });
  // ——— kto co robi (role kluczowe) ———
  const role = p.xi.filter((m) => m.slot !== "BR").sort((a, b) => b.ocena - a.ocena).slice(0, 4).map((m) => { const z = Z(m.id)!; const nr = nazwaRoli(z, m.rola).toLowerCase(); return `${z.nazwisko} — ${nr.endsWith(")") ? `${nr.slice(0, -1)}, ${m.zadanie})` : `${nr} (${m.zadanie})`}`; });
  if (role.length) sekcje.push({ naglowek: "Zadania", zdania: [`${role.join("; ")}.`, ...(p.opaska ? [`Opaska: ${imieINazwisko(Z(p.opaska)!)}.`] : [])] });
  // ——— rywal ———
  if (r) {
    const rz: string[] = [];
    const gw = Z(r.gwiazda);
    if (gw) rz.push(p.kryjNaj ? `${nz(p.kryjNaj.kryjacy)} kryje ${bierOsoby(gw)} na całym boisku.` : `Uwaga na ${bierOsoby(gw)} — nie dajemy mu się obrócić z piłką.`);
    for (const ir of p.instrukcjeRywal.filter((x) => x.kod !== "kryjGwiazde").slice(0, 3)) rz.push(ir.tekst);
    if (ktx.raportSkauta?.length) {
      const lin = ktx.raportSkauta.map(bezEmoji).filter((t) => /Najgroźniejsi|Bramkarz|Nie zagrają|formie|formy/.test(t)).slice(0, 2);
      if (lin.length) rz.push(`Z raportu skauta: ${lin.join(" ").replace(/\.\s*$/, "")}.`);
    }
    sekcje.push({ naglowek: `Na co uważać u ${dopKlubu(r.nazwa)}`, zdania: rz.length ? rz : ["Rywal bez wyraźnych atutów — narzucamy swój styl."] });
  }
  // ——— warunki ———
  const war: string[] = [];
  if (ktx.pogoda) war.push(`${ktx.pogoda.nazwa[0].toUpperCase()}${ktx.pogoda.nazwa.slice(1)}, ${ktx.pogoda.temp}°C; boisko: ${ktx.pogoda.boisko.toLowerCase()}.`);
  if (ktx.murawa.opis) war.push(`Nawierzchnia: ${ktx.murawa.opis}.`);
  if (war.length) sekcje.push({ naglowek: "Warunki", zdania: war });
  // ——— terminarz ———
  if (ktx.nastepny) {
    const n = ktx.nastepny; const nr = s.kluby[n.rywalId]?.nazwa;
    const tz = [`Następny mecz: ${n.opis}${nr ? ` z ${narzKlubu(nr)}` : ""}${n.dni ? ` za ${n.dni} ${n.dni === 1 ? "dzień" : "dni"}` : ""}.`];
    if (o.tryb === "rotacja" || o.tryb === "oszczedzanie") tz.push(o.tryb === "oszczedzanie" ? "Dlatego kilku kluczowych dziś odpoczywa — potrzebuję ich świeżych." : "Dlatego rotuję — świeże nogi teraz, najlepsi gotowi na następny mecz.");
    else if (n.waga >= 0.7 && n.waga > ktx.waga) tz.push("Za chwilę ważniejszy mecz — zagrożonych pauzą i zmęczonych pilnuję szczególnie.");
    sekcje.push({ naglowek: "Terminarz", zdania: tz });
  }
  // ——— plan zmian i przepisy ———
  const pz: string[] = [];
  if (p.planZmian.length) pz.push(`Plan zmian: ${p.planZmian.map((z) => `${z.minuta}' ${nz(z.schodzi)} → ${nz(z.wchodzi)}`).join(", ")}.`);
  pz.push(...p.przepisy.slice(0, 2));
  sekcje.push({ naglowek: "Zmiany i przepisy", zdania: pz });
  const tytul = r ? `Odprawa przed meczem ${rywalTxt}` : "Odprawa przed meczem";
  return { tytul, sekcje, zmiany };
}

