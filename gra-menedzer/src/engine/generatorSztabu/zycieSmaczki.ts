// Smaczki sztabu, etap 2 (łatka 1.7) — wołane z dzienRozbudowy (zycieRozbudowa.ts), deterministycznie z klucza (klub, dzień):
// • czerwona kartka dla trenera → pauza w następnym meczu, drużynę z ławki prowadzi I asystent (osoba funkcyjna ukarana
//   czerwoną kartką pauzuje co najmniej jeden mecz — Regulamin Dyscyplinarny PZPN; od 2019 r. kartki dla osób funkcyjnych
//   na ławce wg Przepisów Gry IFAB, przepis 5.3) — tylko komentarz, w UI bez źródeł;
// • po serii zwycięstw najlepsi ludzie sztabu proszą o podwyżkę (jedna prośba na osobę w sezonie);
// • trener bramkarzy z przeszłością w młodzieżowej reprezentacji — gościnny trening, rękawice z orzełkiem;
// • po odejściu asystenta (kuszenie, wygasła umowa) — propozycja awansu trenera z akademii (akademiaKadra.ts).
import { Los } from "../generatorSwiata/los";
import type { StanGry } from "../types";
import { nazwaRoli } from "./role";
import type { CzlonekSztabu, StanPersonelu } from "./typy";
import { jakoscRobocza } from "./wplyw";

const kto = (c: CzlonekSztabu) => `${c.imie} ${c.nazwisko}`;
const a = (c: CzlonekSztabu, m: string, k: string) => (c.plec === "K" ? k : m);
type Wpis = (t: string, wazne?: boolean) => void;

/** Ostatni wynik ligowy klubu gracza: punkty (3/1/0) i różnica bramek; undefined — jeszcze nie grał. */
function ostatnie(s: StanGry, n: number): { pkt: number; rb: number }[] {
  const k = s.kluby[s.mojKlub]; const h = s.ligi[k.poziom - 1]?.wyniki ?? [];
  const out: { pkt: number; rb: number }[] = [];
  for (let i = s.kolejka - 1; i >= 0 && out.length < n; i--) {
    const w = h[i]?.find((x) => x.dom === k.id || x.gosc === k.id); if (!w) continue;
    const dom = w.dom === k.id; const x = dom ? w.gd : w.gg, y = dom ? w.gg : w.gd;
    out.push({ pkt: x > y ? 3 : x === y ? 1 : 0, rb: x - y });
  }
  return out;
}
const asystentLawki = (st: StanPersonelu) => st.osoby.find((o) => o.rola === "asystent" && !o.staz) ?? st.osoby.find((o) => (o.rola === "asystent2" || o.rola === "kierownik") && !o.staz);

/** Dzień: kartka i pauza trenera; prowadzenie drużyny przez asystenta. */
export function dzienSmaczkow(s: StanGry, st: StanPersonelu, mecz: boolean, wpis: Wpis): void {
  const dz = s.licznikDni ?? 0;
  const k = s.kluby[s.mojKlub];
  const los = new Los("sztab-smaczki", k.id, dz);
  if (mecz) {
    st.pamiec.ostMecz = dz;
    if ((st.pamiec.pauzaTrenera ?? 0) > 0) {
      st.pamiec.pauzaTrenera--;
      const as = asystentLawki(st);
      if (as) {
        as.zadowolenie = Math.min(100, as.zadowolenie + 4); as.relacjaTrener = Math.min(100, as.relacjaTrener + 2);
        wpis(`Dziś oglądasz mecz z trybuny — pauza za czerwoną kartkę. Drużynę z ławki prowadzi ${kto(as)} (${nazwaRoli(as.rola, as.plec).toLowerCase()}); ${los.z([
          "przed meczem ustaliliście, że zmiany idą przez telefon do kierownika — kontakt z ławką w trakcie gry jest zabroniony",
          "odprawę w szatni robicie razem, ale na rozgrzewkę wychodzi już sam" + a(as, "", "a"),
          "w przerwie możesz tylko czekać — do szatni w czasie meczu nie wolno",
          `${a(as, "zapowiedział", "zapowiedziała")}, że niczego nie będzie zmieniać — „gramy swoje, jak na treningu”`,
        ])}.`, true);
      } else wpis("Dziś oglądasz mecz z trybuny — pauza za czerwoną kartkę. Bez asystenta na ławce zespół prowadzi kapitan z kierownikiem drużyny.", true);
    }
    return;
  }
  // dzień po meczu: czy trener „wyleciał” na trybuny (częściej po porażce, w niższych ligach emocje i krótsza ławka)
  if (st.pamiec.ostMecz === dz - 1 && !s.okres) {
    const w = ostatnie(s, 1)[0];
    if (w && w.pkt < 3) {
      const p = (w.pkt === 0 ? 0.03 : 0.018) * (k.poziom >= 5 ? 1.4 : 1) * (Math.abs(w.rb) <= 1 ? 1.3 : 1);
      if (los.szansa(p)) {
        st.pamiec.pauzaTrenera = 1;
        const kara = [3000, 2000, 1500, 1000, 600, 400, 300, 200, 200][Math.min(8, k.poziom - 1)];
        k.kasa -= kara;
        const as = asystentLawki(st);
        wpis(`Wczoraj sędzia pokazał Ci czerwoną kartkę za ${los.z(["protesty po nieuznanym golu", "wyjście ze strefy technicznej", "zbyt głośną dyskusję z sędzią asystentem", "kopnięcie butelki z wodą przy linii", "ironiczne oklaski po decyzji w doliczonym czasie"])}. ${k.poziom === 1 ? "Komisja Ligi" : k.poziom <= 3 ? "Komisja Dyscyplinarna PZPN" : "Wydział Dyscypliny wojewódzkiego związku"}: pauza w następnym meczu i ${kara.toLocaleString("pl")} zł kary. ${as ? `Z ławki poprowadzi ${kto(as)}.` : "Na ławce zostanie kierownik drużyny."}`, true);
      }
    }
  }
}

/** Tydzień: prośby o podwyżkę po sukcesie, trener bramkarzy i goście, następca asystenta z akademii (propozycję robi akademiaKadra). */
export function tydzienSmaczkow(s: StanGry, st: StanPersonelu, wpis: Wpis): void {
  const k = s.kluby[s.mojKlub];
  const dz = s.licznikDni ?? 0;
  const los = new Los("sztab-smaczki-t", k.id, dz);
  // 1) podwyżka po sukcesie: forma ≥ 2,4 pkt/mecz w 5 ostatnich kolejkach
  const ost = ostatnie(s, 5);
  const forma = ost.length >= 5 ? ost.reduce((x, y) => x + y.pkt, 0) / ost.length : 0;
  if (forma >= 2.4 && !st.decyzje.some((d) => d.kod === "podwyzka") && los.szansa(0.25)) {
    const kand = st.osoby.filter((o) => ["asystent", "asystent2", "bramkarzy", "kondycja", "analityk", "fizjo"].includes(o.rola) && o.forma !== "spolecznie" && o.pensja > 0
      && jakoscRobocza(o) >= 3 && st.pamiec[`podwS:${o.id}`] !== s.sezon).sort((x, y) => jakoscRobocza(y) - jakoscRobocza(x));
    const c = kand[0];
    if (c) {
      st.pamiec[`podwS:${c.id}`] = s.sezon; st.pamiec[`podw:${c.id}`] = dz;
      const wyn = ost.filter((x) => x.pkt === 3).length;
      st.decyzje.push({
        id: `podwS:${c.id}:${dz}`, kod: "podwyzka", tytul: `${kto(c)} prosi o rozmowę`,
        tekst: `${wyn} ${wyn >= 5 ? "zwycięstw" : "zwycięstwa"} w pięciu ostatnich meczach i ${kto(c)} (${nazwaRoli(c.rola, c.plec).toLowerCase()}) uważa, że to także ${a(c, "jego", "jej")} zasługa. ${los.z([
          "Prosi o podwyżkę o 15% — „teraz albo latem, kiedy zadzwonią inni”.",
          "Grzecznie, ale stanowczo: podwyżka o 15% i premia za utrzymanie formy.",
          "Mówi, że w klubie obok płacą więcej za mniej — prosi o 15% więcej.",
        ])}`,
        opcje: [{ kod: "tak", tekst: "Daję podwyżkę", skutek: "+15% pensji, zadowolenie w górę" }, { kod: "nie", tekst: "Po sezonie wrócimy do tematu", skutek: "zawód, ryzyko ofert z innych klubów" }],
        domyslna: "nie", doDnia: dz + 5, dane: { osoba: c.id },
      });
      wpis(`${kto(c)} prosi o rozmowę w sprawie pensji — decyzja w Sztab → Sprawy.`, true);
    }
  }
  // 2) trener bramkarzy — były młodzieżowy reprezentant: gościnny trening (raz w sezonie)
  const tb = st.osoby.find((o) => o.rola === "bramkarzy" && o.smaczki.some((x) => x.kod === "reprezentant"));
  if (tb && st.pamiec[`gosc:${tb.id}`] !== s.sezon && !s.okres && los.szansa(0.04)) {
    st.pamiec[`gosc:${tb.id}`] = s.sezon;
    for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z?.poz === "BR") z.morale = Math.min(100, z.morale + 3); }
    wpis(`${kto(tb)} ${a(tb, "zaprosił", "zaprosiła")} na trening bramkarzy kolegę z dawnej młodzieżowej reprezentacji — ${los.z([
      "godzina wyjść do dośrodkowań i opowieści z turniejów, bramkarze wrócili do szatni zachwyceni",
      "po zajęciach podpisywał rękawice juniorom z akademii",
      "pokazał, jak ustawiać się przy rzutach karnych „na cierpliwość” — młodzi notowali w telefonach",
    ])}.`);
  }
}
