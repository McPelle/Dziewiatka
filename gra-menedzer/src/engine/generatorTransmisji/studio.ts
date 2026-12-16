// Studio przed meczem (zapowiedź, przewidywane składy, klucz do meczu, typ eksperta) i po meczu (oceny, zawodnik meczu,
// analiza, nagłówki relacji).
import { dopKlubu, narzKlubu, zKlubem, zKlubu } from "../odmiana";
import type { MeczLive } from "../meczNaZywo";
import type { StanGry, Zawodnik } from "../types";
import { fakty, golePilkarzaWMeczu, krotka, liczbaPl, nazwisko, wTabeli } from "./kontekst";
import { ileGoli, Losownik } from "./los";
import type { StanTransmisji, StudioPo, StudioPrzed } from "./typy";

const sr = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const POGODA_ZAP: Record<string, string> = {
  deszcz: "Prognoza: deszcz — śliska murawa może premiować strzały z dystansu.", snieg: "Zapowiadają śnieg — przy zaśnieżonej płycie sędzia da piłkę zimową, technika zejdzie na drugi plan.",
  mroz: "Mróz i twarda murawa — piłka będzie skakać.", wiatr: "Wietrznie — długie podania będą loterią.", sztorm: "Wichura — w takich warunkach wszystko może się zdarzyć.",
  upal: "Upał — kondycja i zmiany z ławki mogą zadecydować.", mgla: "Mgła nad boiskiem — oby sędzia nie musiał przerywać meczu.",
  slonce: "Pogoda idealna, murawa przygotowana.", pochmurno: "Pochmurno, ale sucho — warunki do grania dobre.",
};

export function studioPrzed(s: StanGry, m: MeczLive, t: StanTransmisji): StudioPrzed {
  const L = new Losownik(t, s.transmisja);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const D = krotka(s, m, kd.id), G = krotka(s, m, kg.id);
  const liga = s.ligi[Math.min(kd.poziom, kg.poziom) - 1]?.nazwa ?? "";
  const k = t.kontekst;
  const zap: string[] = [];
  zap.push(L.wez("zap.intro", [
    `${k.puchar ?? liga}: ${kd.nazwa} podejmuje ${kg.nazwa}${k.godz ? `, początek o ${k.godz}` : ""}.`,
    `Przed nami ${k.puchar ? `mecz w ramach rozgrywek: ${k.puchar}` : `kolejka ${s.kolejka + 1} — ${liga}`}. Gospodarz: ${kd.nazwa}, gość: ${kg.nazwa}.`,
    `${kd.nazwa} kontra ${kg.nazwa}${k.godz ? ` — start o ${k.godz}` : ""}. ${k.puchar ?? liga}.`,
  ]));
  const td = wTabeli(s, kd.id), tg = wTabeli(s, kg.id);
  if (td && tg) zap.push(`W tabeli: ${D} ${td.miejsce}. (${td.pkt} pkt), ${G} ${tg.miejsce}. (${tg.pkt} pkt).${Math.abs(td.miejsce - tg.miejsce) <= 2 ? " Bezpośredni rywale — mecz za sześć punktów." : td.miejsce < tg.miejsce - 6 ? ` Faworyt jest jeden — ${D}.` : tg.miejsce < td.miejsce - 6 ? ` Na papierze faworytem są goście.` : ""}`);
  const f = fakty(s, m).filter((x) => /^(seria|h2h)/.test(x.id));
  for (const x of f.slice(0, 2)) { zap.push(x.tekst); t.fakty.push(x.id); }
  if (k.derby) zap.push(L.wez("zap.derby", ["To mecz o szczególnym znaczeniu dla kibiców obu drużyn — emocje gwarantowane.", "Spotkanie podwyższonego ryzyka, na trybunach będzie gorąco.", "Mecz z historią — tu nikt nie odpuszcza ani centymetra."]));
  if (k.pogoda && POGODA_ZAP[k.pogoda]) zap.push(POGODA_ZAP[k.pogoda]);
  if (k.widzowie) zap.push(k.widzowie >= kd.pojemnosc * 0.95 ? `Bilety wyprzedane — ${liczbaPl(k.widzowie)} widzów.` : `Spodziewana frekwencja: ok. ${liczbaPl(k.widzowie)} widzów.`);

  const sklady = [m.dom, m.gosc].map((z) => {
    const kl = s.kluby[z.klubId];
    const xi = z.start.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
    const kolej = { BR: 0, OBR: 1, POM: 2, NAP: 3 } as Record<string, number>;
    xi.sort((a, b) => (kolej[a.poz] ?? 2) - (kolej[b.poz] ?? 2));
    const brak = kl.zawodnicy.map((id) => s.zawodnicy[id]).filter((p) => p && (p.kontuzja > 0) && p.umiej >= sr(xi.map((x) => x.umiej))).slice(0, 3);
    const uwagi = brak.map((p) => `brak: ${p.nazwisko} (uraz)`);
    return { klub: kl.nazwa, formacja: z.formacja, xi: xi.map((p) => `${p.numer ?? ""} ${p.nazwisko || p.imie}`.trim()), uwagi };
  });

  // klucz do meczu — porównanie formacji, napastników, bramkarzy, ławki
  const xiD = m.dom.start.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[], xiG = m.gosc.start.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const sila = (xi: Zawodnik[], poz?: string) => sr(xi.filter((p) => !poz || p.poz === poz).map((p) => p.umiej));
  const klucz: string[] = [];
  const rozAtak = sila(xiD, "NAP") - sila(xiG, "OBR"), rozAtakG = sila(xiG, "NAP") - sila(xiD, "OBR");
  if (rozAtak > 4) klucz.push(`Atak ${dopKlubu(D)} kontra obrona ${dopKlubu(G)} — tu gospodarze mają przewagę.`);
  else if (rozAtakG > 4) klucz.push(`Napastnicy ${dopKlubu(G)} mogą zrobić krzywdę defensywie ${dopKlubu(D)}.`);
  const pomD = sila(xiD, "POM"), pomG = sila(xiG, "POM");
  klucz.push(Math.abs(pomD - pomG) < 3 ? "Środek pola wyrównany — kto wygra drugie piłki, ten wygra mecz." : `Druga linia: wyraźnie mocniejsza po stronie ${dopKlubu(pomD > pomG ? D : G)}.`);
  const sn = [...xiD, ...xiG].sort((a, b) => b.gole - a.gole)[0];
  if (sn && sn.gole >= 3) klucz.push(`Pod lupą: ${sn.nazwisko} — ${ileGoli(sn.gole)} w sezonie. Pilnowanie go to zadanie numer jeden.`);
  const brD = xiD.find((p) => p.poz === "BR"), brG = xiG.find((p) => p.poz === "BR");
  if (brD && brG && Math.abs(brD.umiej - brG.umiej) > 6) klucz.push(`Bramkarze: na papierze pewniejszy ${(brD.umiej > brG.umiej ? brD : brG).nazwisko}.`);
  klucz.push(`Ustawienia: ${m.dom.formacja} kontra ${m.gosc.formacja}.`);
  // typ eksperta
  const roz = sila(xiD) - sila(xiG) + 2.5;
  const gd = Math.max(0, Math.round(1.3 + roz / 8 + L.los() * 0.8 - 0.4)), gg = Math.max(0, Math.round(1.1 - roz / 8 + L.los() * 0.8 - 0.4));
  const typ = L.wez("typ", [
    `Mój typ? ${gd}:${gg}. I nie zmienię zdania.`, `Typuję ${gd}:${gg}, choć piłka lubi płatać figle.`, `Stawiam na ${gd}:${gg}.`,
    `${gd === gg ? "Remis" : gd > gg ? "Wygrana gospodarzy" : "Wygrana gości"} — konkretnie ${gd}:${gg}.`, `Biorę ${gd}:${gg}. Zobaczymy za dwie godziny.`,
  ]);
  return { zapowiedz: zap, sklady, klucz: klucz.slice(0, 4), typ };
}

export function studioPo(s: StanGry, m: MeczLive, t: StanTransmisji, L: Losownik): StudioPo {
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const D = krotka(s, m, kd.id), G = krotka(s, m, kg.id);
  const ids = [...m.dom.zagrali, ...m.gosc.zagrali];
  const oceny = ids.filter((id) => m.oceny[id] != null && s.zawodnicy[id]).map((id) => {
    const z = s.zawodnicy[id]; const kl = m.dom.zagrali.includes(id) ? kd : kg;
    return { id, nazwisko: z.nazwisko || z.imie, klub: krotka(s, m, kl.id), ocena: Math.round(m.oceny[id] * 10) / 10 };
  }).sort((a, b) => b.ocena - a.ocena);
  // zawodnik meczu: najwyższa ocena (przy remisie ocen — z drużyny zwycięskiej)
  const best = oceny[0];
  let zm: StudioPo["zawodnikMeczu"] = null;
  if (best) {
    const z = s.zawodnicy[best.id]; const g = golePilkarzaWMeczu(m, best.id); const a = m.gole.filter((x) => x.asysta === best.id).length;
    const dorobek = [g ? ileGoli(g) : "", a ? `${a} ${a === 1 ? "asysta" : a < 5 ? "asysty" : "asyst"}` : "", z.poz === "BR" ? ((o: number) => `${o} ${o === 1 ? "obrona" : o % 10 >= 2 && o % 10 <= 4 && (o % 100 < 12 || o % 100 > 14) ? "obrony" : "obron"}`)(m.staty.obrony[m.dom.zagrali.includes(best.id) ? 0 : 1]) : ""].filter(Boolean).join(", ");
    zm = { id: best.id, tekst: L.wez("mvp", [
      `Zawodnik meczu: ${z.imie ?? ""} ${z.nazwisko} (${best.klub}) — ocena ${best.ocena.toFixed(1).replace(".", ",")}${dorobek ? `, ${dorobek}` : ""}.`,
      `Nasz wybór na gracza meczu: ${z.nazwisko}${dorobek ? ` — ${dorobek}` : ""}. Nota ${best.ocena.toFixed(1).replace(".", ",")}.`,
      `Najlepszy na boisku: ${z.nazwisko} ${zKlubu(best.klub)}${dorobek ? ` (${dorobek})` : ""}.`,
    ]).replace("  ", " ") };
  }
  // analiza
  const st = m.staty; const an: string[] = [];
  const zw = m.gd > m.gg ? "dom" : m.gg > m.gd ? "gosc" : null;
  const W = zw === "dom" ? D : zw === "gosc" ? G : null, P = zw === "dom" ? G : zw === "gosc" ? D : null;
  // moment kluczowy: gol, który dał ostateczne prowadzenie
  if (zw) {
    let d = 0, g = 0, decyd: (typeof m.gole)[number] | undefined;
    for (const x of m.gole) { const wasLead = zw === "dom" ? d > g : g > d; if (x.klubId === m.dom.klubId) d++; else g++; const isLead = zw === "dom" ? d > g : g > d; if (isLead && !wasLead) decyd = x; }
    if (decyd) { const z = s.zawodnicy[decyd.strzelec]; const n = nazwisko(z); an.push(L.wez("an.klucz", [`Moment kluczowy: ${decyd.min}. minuta i gol ${n.D}${decyd.typ === "samoboj" ? " (samobójczy)" : ""}.`, `Mecz rozstrzygnął się w ${decyd.min}. minucie — trafienie ${n.D}.`, `Decydujący cios: ${n.M}, ${decyd.min}. minuta.`])); }
  } else an.push(m.gd + m.gg === 0 ? L.wez("an.00", ["Bezbramkowy remis — obrony górą nad atakami.", "Zero do zera. Dużo walki, mało futbolu pod bramkami.", "Bez goli, ale nie bez emocji."]) : L.wez("an.rem", ["Remis, z którego żadna ze stron nie będzie w pełni zadowolona.", "Podział punktów — sprawiedliwy, jeśli patrzeć na przebieg gry.", "Remis po meczu z gatunku „kto pierwszy się pomyli”."]));
  const xgW = st.xg[0] - st.xg[1];
  if (Math.abs(xgW) > 0.8) { const lep = xgW > 0 ? D : G; an.push(`Gole oczekiwane ${st.xg[0].toFixed(1).replace(".", ",")} – ${st.xg[1].toFixed(1).replace(".", ",")}: wyraźnie groźniejszy był zespół ${dopKlubu(lep)}${(xgW > 0 && zw !== "dom") || (xgW < 0 && zw !== "gosc") ? " — i to on może żałować skuteczności." : "."}`); }
  const pos = st.posN ? Math.round((st.posD / st.posN) * 100) : 50;
  if (Math.abs(pos - 50) >= 12) an.push(`Posiadanie ${pos}% – ${100 - pos}%. ${pos > 50 ? D : G} przy piłce, ${(pos > 50 ? zw === "dom" : zw === "gosc") ? "i to się opłaciło." : zw ? "ale to nie piłka przy nodze daje punkty." : "bez przełożenia na wynik."}`);
  const czerw = m.kartki.filter((k) => k.typ === "czerwona");
  if (czerw.length) an.push(`Czerwona kartka dla ${nazwisko(s.zawodnicy[czerw[0].id]).D} w ${czerw[0].min}. minucie ustawiła resztę meczu.`);
  const ch = t.ekipa.e.charakter;
  const werdykt: Record<string, string[]> = {
    taktyk: ["Wygrała lepiej zorganizowana drużyna.", "Trener zwycięzców lepiej odczytał mecz.", "Ustawienie i zmiany zrobiły różnicę."],
    zrzeda: ["Poziom? Szału nie było. Ale punkty się liczą.", "Wynik wynikiem, ale ja bym się nad tym meczem nie zachwycał.", "Trochę wstyd za fragmenty tego meczu."],
    luzak: ["Fajny mecz, kibice dostali swoje.", "Nie było nudy, a o to chodzi.", "Dobra robota obu ekip. No, jednej trochę lepsza."],
    byly_napastnik: ["Wygrywa ten, kto strzela. Proste.", "Skuteczność, skuteczność i jeszcze raz skuteczność.", "Napastnicy dziś zrobili różnicę."],
    byly_bramkarz: ["Bramkarze mieli dziś dużo do powiedzenia.", "Mecz pod znakiem interwencji między słupkami.", "Ja patrzę na bramkarzy — i tam był klucz."],
  };
  an.push(L.wez(`an.w.${ch}`, werdykt[ch] ?? werdykt.luzak));
  return { oceny, zawodnikMeczu: zm, analiza: an, naglowki: naglowki(s, m, t, L, W, P) };
}

/** Nagłówki relacji — styl zależny od medium. Bez orzeczeń zależnych od rodzaju nazwy drużyny. */
export function naglowki(s: StanGry, m: MeczLive, t: StanTransmisji, L: Losownik, W: string | null, P: string | null): string[] {
  const D = krotka(s, m, m.dom.klubId), G = krotka(s, m, m.gosc.klubId);
  const wyn = `${m.gd}:${m.gg}`; const roz = Math.abs(m.gd - m.gg);
  const strzelcy = new Map<string, number>(); for (const g of m.gole) if (g.typ !== "samoboj") strzelcy.set(g.strzelec, (strzelcy.get(g.strzelec) ?? 0) + 1);
  const [topId, topN] = [...strzelcy.entries()].sort((a, b) => b[1] - a[1])[0] ?? [undefined, 0];
  const top = topId ? nazwisko(s.zawodnicy[topId]) : null;
  const ost = m.gole[m.gole.length - 1];
  const pozny = W && ost && ost.min >= 85 && roz === 1;
  const niesp = W && P && (s.kluby[W === D ? m.dom.klubId : m.gosc.klubId].renoma + 0.15 < s.kluby[W === D ? m.gosc.klubId : m.dom.klubId].renoma);
  const kand: string[] = [];
  if (!W) kand.push(m.gd + m.gg === 0 ? `Bez bramek: ${D} – ${G} 0:0` : `Remis ${dopKlubu(D)} ${zKlubem(G)} (${wyn})`, `Podział punktów: ${D} – ${G} ${wyn}`);
  else {
    kand.push(`Trzy punkty dla ${dopKlubu(W)}! ${D} – ${G} ${wyn}`, `${W} górą w meczu ${zKlubem(P!)}`);
    if (roz >= 3) kand.push(`Pogrom! ${D} – ${G} ${wyn}`, `Wysokie zwycięstwo ${dopKlubu(W)} (${wyn})`);
    if (roz === 1) kand.push(`Minimalna wygrana ${dopKlubu(W)}`);
    if (pozny && ost) kand.push(`Rzutem na taśmę! Gol w ${ost.min}. minucie daje wygraną ${dopKlubu(W)}`);
    if (niesp) kand.push(`Niespodzianka! ${W} — sensacyjna wygrana`);
  }
  if (top && topN >= 3) kand.push(`Hat-trick ${top.D}! ${D} – ${G} ${wyn}`);
  else if (top && topN === 2) kand.push(`Dublet ${top.D} w meczu ${dopKlubu(D)} ${zKlubem(G)}`);
  else if (top && W) kand.push(`${top.M} bohaterem ${dopKlubu(W)}`);
  if (t.kontekst.derby) kand.push(W ? `Derby dla ${dopKlubu(W)}!` : `Derby bez zwycięzcy`);
  const czerw = m.kartki.find((k) => k.typ === "czerwona"); if (czerw) kand.push(`Czerwień dla ${nazwisko(s.zawodnicy[czerw.id]).D} zmieniła mecz`);
  // styl medium
  const ek = t.ekipa; const nasz = ek.nasz; const naszWyg = nasz && ((nasz === m.dom.klubId && m.gd > m.gg) || (nasz === m.gosc.klubId && m.gg > m.gd));
  const naszPrz = nasz && ((nasz === m.dom.klubId && m.gd < m.gg) || (nasz === m.gosc.klubId && m.gg < m.gd));
  const ryw = nasz ? (nasz === m.dom.klubId ? G : D) : G;
  const out: string[] = [];
  const pick = (k: string, arr: string[]) => { const x = L.wez(k, arr); if (!out.includes(x)) out.push(x); };
  for (let i = 0; i < Math.min(3, kand.length); i++) pick("ng.og", kand);
  switch (ek.medium) {
    case "tv": out.unshift(`📺 ${ek.stacja}: ${kand[0]}`); break;
    case "region": out.unshift(`📺 ${ek.stacja} — skrót meczu: ${D} – ${G} ${wyn}`); break;
    case "radio": out.unshift(`📻 ${ek.stacja}: ${L.wez("ng.radio", [`Wynik meczu w regionie: ${D} – ${G} ${wyn}`, `Serwis sportowy: ${D} – ${G} ${wyn}`, `Piłkarski weekend w regionie — ${D} – ${G} ${wyn}`])}`); break;
    case "stream": case "tekst": out.unshift(naszWyg ? L.wez("ng.nw", [`WYGRYWAMY! 💪 ${wyn} ${zKlubem(ryw)}`, `Trzy punkty zostają u nas! ${wyn}`, `Zwycięstwo ${zKlubem(ryw)}! Dziękujemy za doping! ${wyn}`]) : naszPrz ? L.wez("ng.np", [`Porażka ${zKlubem(ryw)} (${wyn}). Głowy do góry!`, `Tym razem bez punktów — ${wyn}. Walczymy dalej!`, `Przegrywamy ${wyn}. Za tydzień rewanż za ten wynik!`]) : L.wez("ng.nr", [`Remis ${zKlubem(ryw)} — ${wyn}`, `Punkt ${zKlubem(ryw)} (${wyn})`, `${wyn}. Dzielimy się punktami.`])); break;
    case "kibic": out.unshift(L.wez("ng.kib", [`Nagranie spod barierki: ${D} – ${G} ${wyn} (całość na profilu)`, `Z telefonu kibica: ${wyn}, emocje do końca`, `Live z ławki: ${D} – ${G} ${wyn}. Zostawcie suba!`])); break;
  }
  return out.slice(0, 4);
}
