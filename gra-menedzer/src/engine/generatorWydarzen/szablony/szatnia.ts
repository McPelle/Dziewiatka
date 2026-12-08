// Szatnia: konflikty liderów, klika językowa, imprezy przed meczem, pechowe treningi.
import { jezykZawodnika, PO_JEZYKU, type Jezyk } from "../../jezyki";
import type { Zawodnik } from "../../types";
import { kasa, morale, moraleDruzyny, nieobecny, relacja, skutki, uraz, zgranie, kibice, zarzad } from "../efekty";
import { nazwa, wagaLidera } from "../kontekst";
import { dop, narz, ostatniMecz, pelne, zaw } from "../pomoc";
import { kwota, media, zl } from "../teksty";
import type { Kontekst, Szablon } from "../typy";
import { zKlubem } from "../../odmiana";

const POWODY_KLOTNI = [
  "to, kto zawalił przy straconej bramce", "podział premii meczowej", "to, kto ma wykonywać rzuty karne",
  "ton, jakim jeden krzyczał na młodszych w przerwie", "spóźnienia na odprawę", "miejsce w wyjściowej jedenastce",
  "zejście z boiska bez podania ręki", "to, kto „nie biegał” w drugiej połowie",
];
const KTO_ROZDZIELIL = ["kierownik drużyny", "asystent", "kapitan rezerw", "fizjoterapeuta", "magazynier"];

export const konfliktLiderow: Szablon = {
  id: "konfliktLiderow", kategoria: "szatnia", ikona: "🗯", cooldownDni: 50, ciezar: 18,
  waga: (c) => c.kadra.length < 14 || c.liderzy.length < 2 ? 0 :
    (c.okres ? 0.3 : 1) * (1 + Math.max(0, -c.seria) * 0.35) * (c.rozczarowanie >= 3 ? 1.5 : 1) * (c.moraleSr < 50 ? 1.5 : 1),
  obsada: (c, r) => {
    const a = c.liderzy[0]; const reszta = c.kadra.filter((z) => z.id !== a.id && z.wiek >= 21 && z.umiej >= a.umiej - 12);
    const b = r.wazone(reszta, (z) => 1 + (z.cechy?.includes("niespokojny") ? 3 : 0) + (z.cechy?.includes("nerwowy") ? 2 : 0) + Math.max(0, 60 - z.morale) / 10 + wagaLidera(c.s, z) / 40);
    return b ? { z1: a.id, z2: b.id, powod: r.wybierz(POWODY_KLOTNI) } : null;
  },
  etapy: {
    start: (c, l, r) => {
      const a = zaw(c, l, "z1"), b = zaw(c, l, "z2"); if (!a || !b) return { koniec: true };
      const m = ostatniMecz(c);
      const kiedy = m && m.my < m.oni ? `po porażce ${m.my}:${m.oni} ${zKlubem(m.rywal)}` : m ? `po meczu ${zKlubem(m.rywal)}` : "po treningu";
      return {
        decyzja: {
          tytul: `Kłótnia w szatni: ${a.nazwisko} kontra ${b.nazwisko}`, etap: "reakcja",
          tekst: `${kiedy[0].toUpperCase() + kiedy.slice(1)} w szatni zrobiło się gorąco. ${pelne(a)}${c.s.kapitan === a.id ? " (kapitan)" : ""} i ${pelne(b)} starli się o ${l.dane.powod}. Poleciały słowa, których nikt nie powtórzy przy dzieciach (k***a padło nie raz), rozdzielał ich ${r.wybierz(KTO_ROZDZIELIL)}. Reszta drużyny czeka, co zrobisz.`,
          opcje: [
            { id: "rozmowa", etykieta: "Rozmowa z oboma w cztery oczy", opis: "Spokojnie, bez publiczności. Może zadziałać, może nie." },
            { id: "lider", etykieta: `Stań po stronie ${dop(a)}`, opis: "Jasny sygnał, kto rządzi w szatni. Drugi poczuje się upokorzony." },
            { id: "kara", etykieta: "Kara regulaminowa dla obu", opis: "Dyscyplina ponad wszystko — obaj płacą." },
            { id: "nic", etykieta: "Niech sami to sobie wyjaśnią", opis: "Dorośli faceci. Ryzyko, że temat wróci." },
          ], domyslna: "nic", terminDni: 3,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const a = zaw(c, l, "z1"), b = zaw(c, l, "z2"); if (!a || !b) return { koniec: true };
      if (o === "rozmowa") {
        const ok = r.szansa(0.35 + ((a.relacja ?? 60) + (b.relacja ?? 60)) / 400);
        if (ok) return { tekst: `🤝 Rozmowa z ${narz(a)} i ${narz(b)} oczyściła atmosferę — na treningu podali sobie ręce.${skutki(morale(a, 3), morale(b, 3), relacja(a, 3), relacja(b, 3))}`, koniec: true };
        return { tekst: `😶 Rozmowa z ${narz(a)} i ${narz(b)} niewiele dała — obaj zostali przy swoim, w szatni wciąż czuć chłód.${skutki(relacja(b, -2))}`, dalej: { etap: "eskalacja", zaDni: r.int(4, 10) } };
      }
      if (o === "lider") {
        const t = `👊 Stanąłeś po stronie ${dop(a)}. Sprawa zamknięta — przynajmniej oficjalnie.${skutki(morale(a, 4), relacja(a, 5), morale(b, -10), relacja(b, -10))}`;
        if (b.morale < 35 && !b.cechy?.includes("lojalny")) { b.prosiOTransfer = true; return { tekst: t + ` ${pelne(b)} przez agenta${c.szczebel === "amatorski" ? " (a raczej przez kolegę z sąsiedniego klubu)" : ""} daje znać, że chętnie zmieniłby otoczenie.`, koniec: true }; }
        return { tekst: t, koniec: true };
      }
      if (o === "kara") {
        const k1 = c.szczebel === "amatorski" ? kwota(r.int(100, 200)) : kwota(Math.max(200, a.pensja * 0.5));
        const k2 = c.szczebel === "amatorski" ? k1 : kwota(Math.max(200, b.pensja * 0.5));
        const gdzie = c.szczebel === "amatorski" ? " do skarbonki drużyny (na wspólną kolację po sezonie)" : " zgodnie z regulaminem wewnętrznym";
        return { tekst: `📋 Obaj ukarani: ${pelne(a)} ${zl(k1)}, ${pelne(b)} ${zl(k2)}${gdzie}. Szatnia przyjęła to ze zrozumieniem.${skutki(c.szczebel === "amatorski" ? "" : kasa(c.s, k1 + k2), morale(a, -5), morale(b, -5), moraleDruzyny(c.s, 1, [a.id, b.id]))}`, koniec: true };
      }
      return r.szansa(0.6) ? { dalej: { etap: "eskalacja", zaDni: r.int(3, 9) } } : { tekst: `🕊 Konflikt ${dop(a)} z ${narz(b)} sam przycichł — czas i kolejne mecze zrobiły swoje.`, koniec: true };
    },
    eskalacja: (c, l, r) => {
      const a = zaw(c, l, "z1"), b = zaw(c, l, "z2"); if (!a || !b) return { koniec: true };
      const ofiara = r.szansa(0.5) ? a : b;
      const u = r.szansa(0.45) ? uraz(c.s, ofiara) : "";
      const wyciek = c.szczebel !== "amatorski" && r.szansa(0.5);
      return {
        tekst: `🥊 Konflikt wrócił: na treningu ${pelne(b)} wjechał w ${dop(a)} spóźnionym wślizgiem, potem była przepychanka i trzeba było przerwać gierkę.${wyciek ? ` Informacja wyciekła — opisał to ${media(c.szczebel, r)}.` : ""}${skutki(u, moraleDruzyny(c.s, -3), wyciek ? kibice(c.s, -2) : "", wyciek ? zarzad(c.s, -2) : "")}`,
        decyzja: {
          tytul: "Przepychanka na treningu — co dalej?", etap: "kara2",
          tekst: `Po bójce na treningu cała drużyna patrzy na Ciebie. ${pelne(b)} twierdzi, że „to była zwykła walka o piłkę”.`,
          opcje: [
            { id: "odsun", etykieta: `Odsuń ${dop(b)} od najbliższego meczu` },
            { id: "obaj", etykieta: "Odsuń obu od najbliższego meczu" },
            { id: "zamknij", etykieta: "Zamknij temat w szatni, gramy dalej" },
          ], domyslna: "zamknij", terminDni: 2,
        },
        moment: { tytul: `Afera w szatni: ${a.nazwisko} – ${b.nazwisko}`, opis: "Konflikt liderów zakończony przepychanką na treningu.", waga: 1 },
      };
    },
    kara2: (c, l, r, o) => {
      const a = zaw(c, l, "z1"), b = zaw(c, l, "z2"); if (!a || !b) return { koniec: true };
      if (o === "odsun") return { tekst: `🚫 ${pelne(b)} odsunięty od meczu.${skutki(nieobecny(c.s, b, "odsunięty przez trenera (bójka na treningu)"), morale(b, -8), relacja(b, -6), morale(a, 3), moraleDruzyny(c.s, 1, [a.id, b.id]))}`, koniec: true };
      if (o === "obaj") return { tekst: `🚫 Obaj poza kadrą meczową — sygnał dla całej szatni.${skutki(nieobecny(c.s, a, "odsunięty przez trenera (bójka na treningu)"), nieobecny(c.s, b, "odsunięty przez trenera (bójka na treningu)"), relacja(a, -5), relacja(b, -5), moraleDruzyny(c.s, 2, [a.id, b.id]))}`, koniec: true };
      return { tekst: `🤐 Temat zamknięty w szatni. Część drużyny uważa, że skończyło się za łagodnie.${skutki(moraleDruzyny(c.s, -1))}`, koniec: true };
    },
  },
};

// ——— Klika językowa: grupa cudzoziemców słabo mówiących po polsku trzyma się osobno ———
function grupaJezykowa(c: Kontekst): { j: Jezyk; zz: Zawodnik[] } | null {
  const g = new Map<Jezyk, Zawodnik[]>();
  for (const z of c.kadra) { if (!z.kraj || z.kraj === "Polska") continue; const j = jezykZawodnika(z); if (j === "pl") continue; (g.get(j) ?? g.set(j, []).get(j)!).push(z); }
  const best = [...g.entries()].filter(([, zz]) => zz.length >= 3 && zz.reduce((a, z) => a + (z.polski ?? 20), 0) / zz.length < 60).sort((a, b) => b[1].length - a[1].length)[0];
  return best ? { j: best[0], zz: best[1] } : null;
}
export const klikaJezykowa: Szablon = {
  id: "klikaJezykowa", kategoria: "szatnia", ikona: "🗣", cooldownDni: 120, ciezar: 12,
  waga: (c) => (grupaJezykowa(c) ? 0.9 * (c.moraleSr < 55 ? 1.5 : 1) * (c.seria < -1 ? 1.3 : 1) : 0),
  obsada: (c) => { const g = grupaJezykowa(c); return g ? { j: g.j, ids: g.zz.map((z) => z.id).join(",") } : null; },
  etapy: {
    start: (c, l) => {
      const zz = String(l.dane.ids).split(",").map((id) => c.s.zawodnicy[id]).filter((z) => z?.klubId === c.k.id);
      if (zz.length < 3) return { koniec: true };
      const j = l.dane.j as Jezyk;
      return {
        decyzja: {
          tytul: "Szatnia podzielona na dwie grupy", etap: "reakcja",
          tekst: `Asystent zwraca uwagę: ${zz.length} zawodników mówiących ${PO_JEZYKU[j]} (${zz.map((z) => z.nazwisko).join(", ")}) trzyma się razem — osobny stolik na stołówce, na odprawach tłumaczą sobie nawzajem, a na boisku brakuje komunikacji. Nikt nie robi nic złego, ale drużyna zaczyna się dzielić na „swoich” i „resztę”.`,
          opcje: [
            { id: "integracja", etykieta: "Wyjazd integracyjny dla całej drużyny", opis: "Kosztuje, ale ludzie poznają się poza boiskiem." },
            { id: "jezyk", etykieta: "Lekcje polskiego opłacone przez klub", opis: "Szybsza nauka języka, lepsza komunikacja na boisku." },
            { id: "pary", etykieta: "Mieszane pary na treningach i w pokojach", opis: "Za darmo, ale nie każdemu się spodoba." },
            { id: "nic", etykieta: "Nie ingeruj — to dorośli ludzie" },
          ], domyslna: "nic", terminDni: 5,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const zz = String(l.dane.ids).split(",").map((id) => c.s.zawodnicy[id]).filter((z) => z?.klubId === c.k.id);
      if (o === "integracja") {
        const k = kwota(c.szczebel === "zawodowy" ? r.int(12000, 30000) : c.szczebel === "polzawodowy" ? r.int(2500, 6000) : r.int(400, 1200));
        const gdzie = c.szczebel === "amatorski" ? "ognisko z kiełbaskami i mecz siatkówki nad zalewem" : c.szczebel === "polzawodowy" ? "paintball i wspólna kolacja" : "dwa dni w górach z warsztatami zespołowymi";
        for (const z of c.kadra) zgranie(z, zz.includes(z) ? 8 : 3);
        return { tekst: `🏕 Integracja: ${gdzie}. Po powrocie przy stole już nie ma podziałów.${skutki(kasa(c.s, -k), moraleDruzyny(c.s, 3))}`, koniec: true };
      }
      if (o === "jezyk") {
        const k = kwota(zz.length * (c.szczebel === "zawodowy" ? 2500 : c.szczebel === "polzawodowy" ? 900 : 300));
        for (const z of zz) z.polski = Math.min(100, (z.polski ?? 20) + 10);
        return { tekst: `📚 Klub opłacił kurs polskiego dla ${zz.length} zawodników (dwa razy w tygodniu po treningu). Po kilku tygodniach na boisku słychać „mam!” i „plecy!”.${skutki(kasa(c.s, -k))}`, koniec: true };
      }
      if (o === "pary") {
        for (const z of c.kadra) zgranie(z, zz.includes(z) ? 5 : 2);
        return { tekst: `🔀 Mieszane pary na treningach i w pokojach na wyjazdach — nie wszystkim się to podoba, ale komunikacja się poprawia.${skutki(...zz.map((z) => morale(z, -3)))}`, koniec: true };
      }
      return r.szansa(0.5) ? { tekst: `🧊 Podział w szatni się pogłębia — po porażce każda z grup szuka winnych w tej drugiej.${skutki(moraleDruzyny(c.s, -4))}`, koniec: true } : { tekst: "🙂 Podział w szatni sam się zatarł — wspólne zwycięstwa robią swoje.", koniec: true };
    },
  },
};

// ——— Impreza przed meczem (z pamięcią recydywy) ———
const GDZIE: Record<string, string[]> = {
  zawodowy: ["w klubie nocnym w centrum miasta", "na prywatnej imprezie w apartamencie kolegi", "na otwarciu lokalu znajomego"],
  polzawodowy: ["na urodzinach kolegi do białego rana", "w dyskotece za miastem", "na grillu u znajomych, który skończył się nad ranem"],
  amatorski: ["na weselu kuzyna w remizie", "na osiemnastce siostrzenicy", "na dożynkach w sąsiedniej wsi", "na kawalerskim kolegi z pracy"],
};
export const imprezaPrzedMeczem: Szablon = {
  id: "imprezaPrzedMeczem", kategoria: "szatnia", ikona: "🍻", cooldownDni: 35, ciezar: 14,
  waga: (c) => (c.okres || c.dniDoMeczu == null || c.dniDoMeczu < 1 || c.dniDoMeczu > 2 ? 0 : 1.1 * (c.moraleSr > 70 ? 0.8 : 1) * (c.seria >= 3 ? 1.3 : 1)),
  obsada: (c, r) => {
    const kand = c.kadra.filter((z) => z.wiek <= 29 && z.kontuzja === 0 && !c.s.niedostepni[z.id]);
    const z = r.wazone(kand, (x) => (x.cechy?.includes("profesjonalista") ? 0.15 : 1) * (x.cechy?.includes("niespokojny") ? 2.5 : 1) * (x.wiek <= 23 ? 1.6 : 1) * (1 + recydywa(c, x.id)));
    return z ? { z1: z.id, gdzie: r.wybierz(GDZIE[c.szczebel]) } : null;
  },
  etapy: {
    start: (c, l, r) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const rec = recydywa(c, z.id);
      if (rec) l.dane.gdzie = r.wybierz(GDZIE[c.szczebel].filter((g) => g !== l.dane.gdzie));
      const jak = c.szczebel === "amatorski" ? "Następnego dnia na treningu ledwo stał na nogach, a filmik z parkietu krąży po wsi" : `Zdjęcia opublikował ${media(c.szczebel, r)}`;
      return {
        decyzja: {
          tytul: `${rec ? "Znowu! " : ""}${z.nazwisko} bawił się ${String(l.dane.gdzie).replace(/^(w|na) /, "$1 ")} przed meczem`, etap: "reakcja",
          tekst: `${pelne(z)} spędził noc ${l.dane.gdzie}, ${c.dniDoMeczu === 1 ? "dzień" : "dwa dni"} przed meczem. ${jak}.${rec ? ` To już ${rec + 1}. taka sytuacja — szatnia patrzy, czy znowu skończy się na pogadance.` : ""}`,
          opcje: [
            { id: "kara", etykieta: rec ? "Kara finansowa — podwójna" : "Kara finansowa" },
            { id: "lawka", etykieta: "Odsunięcie od najbliższego meczu" },
            { id: "rozmowa", etykieta: "Rozmowa w cztery oczy, bez kary" },
            { id: "publicznie", etykieta: "Publiczne upomnienie na konferencji" },
          ], domyslna: "rozmowa", terminDni: c.dniDoMeczu ?? 1,
        },
        pamiec: { [`impreza:${z.id}`]: rec + 1 },
      };
    },
    reakcja: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const rec = recydywa(c, z.id) - 1; const mn = rec > 0 ? 2 : 1;
      if (o === "kara") {
        const k = c.szczebel === "amatorski" ? kwota(r.int(100, 250) * mn) : kwota(Math.max(300, z.pensja * (c.szczebel === "zawodowy" ? 1.5 : 1)) * mn);
        return { tekst: `💰 ${pelne(z)} ukarany: ${zl(k)}${c.szczebel === "amatorski" ? " do skarbonki drużyny" : ""}.${skutki(c.szczebel === "amatorski" ? "" : kasa(c.s, k), morale(z, -6), relacja(z, -4), moraleDruzyny(c.s, 1, [z.id]))}`, koniec: true };
      }
      if (o === "lawka") return { tekst: `🪑 ${pelne(z)} poza kadrą na najbliższy mecz.${skutki(nieobecny(c.s, z, "odsunięty przez trenera (impreza przed meczem)"), morale(z, -10), relacja(z, -6), c.szczebel === "zawodowy" ? kibice(c.s, 2) : "")}`, koniec: true };
      if (o === "publicznie") return { tekst: `🎙 Publicznie skrytykowałeś zachowanie ${dop(z)}. Kibice docenili, zawodnik ma żal.${skutki(kibice(c.s, 3), morale(z, -12), relacja(z, -10), moraleDruzyny(c.s, 1, [z.id]))}`, koniec: true };
      const t = `🗣 Rozmowa z ${narz(z)} w cztery oczy — przeprosił i obiecał, że to się nie powtórzy.${skutki(relacja(z, 3), moraleDruzyny(c.s, rec > 0 ? -3 : 0, [z.id]))}`;
      return r.szansa(0.3 + rec * 0.15) ? { tekst: t, dalej: { etap: "start", zaDni: r.int(18, 45) } } : { tekst: t, koniec: true };
    },
  },
};
function recydywa(c: Kontekst, id: string): number { return ((c.s as unknown as { rezyser?: { pamiec: Record<string, number> } }).rezyser?.pamiec[`impreza:${id}`]) ?? 0; }

// ——— Pechowy trening (z decyzją: prywatna diagnostyka czy kolejka) ———
const OKOL = ["w gierce na małe bramki", "przy ćwiczeniu dośrodkowań", "na rozbieganiu", "w starciu o górną piłkę", "przy strzałach na bramkę", "na zmrożonej części boiska"];
export const urazNaTreningu: Szablon = {
  id: "urazNaTreningu", kategoria: "trening", ikona: "🤕", cooldownDni: 40, ciezar: 10,
  waga: (c) => (c.okres || c.dniDoMeczu == null || c.dniDoMeczu < 1 || c.dzienTyg === 0 ? 0.25 : 0.7) * (c.s.treningIntensywnosc === "intensywny" ? 2 : c.s.treningIntensywnosc === "lekki" ? 0.5 : 1),
  obsada: (c, r) => { const z = r.wazone(c.kadra.filter((x) => x.kontuzja === 0), (x) => (x.podatnosc ?? 1) * (x.cechy?.includes("kontuzjogenny") ? 2 : 1) * (x.kondycja < 70 ? 1.5 : 1)); return z ? { z1: z.id, okol: r.wybierz(OKOL) } : null; },
  etapy: {
    start: (c, l, r) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const ciezki = r.szansa(c.s.treningIntensywnosc === "intensywny" ? 0.12 : 0.05);
      const u = uraz(c.s, z, ciezki); if (!u) return { koniec: true };
      const tekst = `🤕 Pechowy trening: ${pelne(z)} doznał urazu ${l.dane.okol}.${skutki(u)}`;
      if (c.szczebel === "zawodowy" || (z.uraz && z.uraz.do - z.uraz.od < 10)) return { tekst, koniec: true };
      const koszt = kwota(c.szczebel === "polzawodowy" ? r.int(900, 1800) : r.int(500, 1100));
      l.dane.koszt = koszt;
      return {
        tekst,
        decyzja: {
          tytul: `Diagnostyka ${dop(z)}`, etap: "diagnoza",
          tekst: `Lekarz klubowy chce rezonansu. Na NFZ termin za kilka tygodni, prywatnie — jutro, za ${zl(koszt)}.`,
          opcje: [{ id: "prywatnie", etykieta: `Prywatnie (${zl(koszt)})`, opis: "Szybka diagnoza, krótsza przerwa." }, { id: "nfz", etykieta: "Kolejka na NFZ", opis: "Za darmo, ale zawodnik dłużej pauzuje." }],
          domyslna: "nfz", terminDni: 2,
        },
      };
    },
    diagnoza: (c, l, r, o) => {
      const z = zaw(c, l); if (!z?.uraz) return { koniec: true };
      const dl = z.uraz.do - z.uraz.od;
      const zmiana = o === "prywatnie" ? -Math.round(dl * 0.2) : Math.round(r.int(4, 9));
      z.uraz.do += zmiana; z.kontuzja = Math.max(1, Math.ceil((z.uraz.do - z.uraz.od) / 7)); z.uraz.kol = z.kontuzja;
      const koszt = Number(l.dane.koszt ?? 0) || 1000;
      return o === "prywatnie"
        ? { tekst: `🩻 Rezonans prywatnie: diagnoza od ręki, rehabilitacja ruszyła od razu — ${pelne(z)} wróci ok. ${-zmiana} dni szybciej.${skutki(kasa(c.s, -koszt), relacja(z, 3))}`, koniec: true }
        : { tekst: `🏥 ${pelne(z)} czeka w kolejce na rezonans — przerwa wydłuży się o ok. ${zmiana} dni.`, koniec: true };
    },
  },
};
