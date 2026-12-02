// Sprawy prywatne zawodników: narodziny dziecka, choroba w rodzinie, praca na zmiany (amatorzy), ślub w dniu meczu.
import { kasa, morale, moraleDruzyny, nieobecny, relacja, skutki } from "../efekty";
import { dop, narz, pelne, zaw } from "../pomoc";
import { kwota, zl } from "../teksty";
import type { Szablon } from "../typy";

export const sprawaRodzinna: Szablon = {
  id: "sprawaRodzinna", kategoria: "prywatne", ikona: "🏠", cooldownDni: 45, ciezar: 8,
  waga: (c) => (c.okres ? 0.4 : 0.9),
  obsada: (c, r) => {
    const z = r.wybierz(c.kadra.filter((x) => x.wiek >= 22)); if (!z) return null;
    const rodzaj = r.wazone(["dziecko", "choroba", "pogrzeb"] as const, (x) => (x === "dziecko" ? (z.wiek >= 24 && z.wiek <= 36 ? 3 : 0.5) : x === "choroba" ? 2 : 0.8));
    return { z1: z.id, rodzaj: rodzaj ?? "choroba", kto: r.wybierz(["mama", "tata", "babcia", "dziadek", "brat"]) };
  },
  etapy: {
    start: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const r0 = l.dane.rodzaj;
      const blisko = c.dniDoMeczu != null && c.dniDoMeczu <= 3;
      const tekst = r0 === "dziecko" ? `${pelne(z)} zostanie ojcem — termin porodu wypada ${blisko ? "w weekend meczowy" : "w przyszłym tygodniu"}. Prosi o wolne, żeby być przy żonie.`
        : r0 === "choroba" ? `U ${dop(z)} w domu kłopoty: ${l.dane.kto} trafił${l.dane.kto === "mama" || l.dane.kto === "babcia" ? "a" : ""} do szpitala. Zawodnik jest myślami gdzie indziej i prosi o kilka dni wolnego.`
        : `${pelne(z)} stracił bliską osobę (${l.dane.kto}). Pogrzeb wypada ${blisko ? "w dniu meczu" : "w tym tygodniu"}.`;
      return {
        decyzja: {
          tytul: r0 === "dziecko" ? `${z.nazwisko} prosi o wolne — rodzi się dziecko` : r0 === "choroba" ? `${z.nazwisko}: choroba w rodzinie` : `${z.nazwisko}: pogrzeb w rodzinie`, etap: "reakcja", tekst,
          opcje: [
            { id: "wolne", etykieta: "Daj wolne — rodzina najważniejsza", opis: blisko ? "Opuści najbliższy mecz." : "Opuści kilka treningów." },
            { id: "mecz", etykieta: "Poproś, żeby wrócił na mecz", opis: "Klub potrzebuje go w składzie." },
            ...(r0 === "pogrzeb" ? [] : [{ id: "wsparcie", etykieta: "Wolne + wsparcie klubu", opis: r0 === "dziecko" ? "Kosz od drużyny i premia „na wyprawkę”." : "Klub pomaga załatwić konsultację u specjalisty." }]),
          ], domyslna: "wolne", terminDni: 2,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const blisko = c.dniDoMeczu != null && c.dniDoMeczu <= 3;
      const powod = l.dane.rodzaj === "dziecko" ? "urlop — narodziny dziecka" : l.dane.rodzaj === "choroba" ? "sprawy rodzinne (choroba w rodzinie)" : "pogrzeb w rodzinie";
      if (o === "mecz") {
        const zle = l.dane.rodzaj !== "dziecko" || r.szansa(0.5);
        return { tekst: `⚽ ${pelne(z)} wróci na mecz${zle ? ", ale wyraźnie ma Ci to za złe" : " — rodzina zrozumiała"}.${skutki(morale(z, zle ? -12 : -3), relacja(z, zle ? -12 : -2), moraleDruzyny(c.s, zle ? -2 : 0, [z.id]))}`, koniec: true };
      }
      const nb = blisko ? nieobecny(c.s, z, powod) : "";
      if (o === "wsparcie") {
        const k = kwota(c.szczebel === "zawodowy" ? 3000 : c.szczebel === "polzawodowy" ? 1000 : 400);
        return { tekst: l.dane.rodzaj === "dziecko" ? `👶 Gratulacje! ${pelne(z)} został ojcem — drużyna przygotowała kosz z prezentami, klub dorzucił premię na wyprawkę. Na treningu tort i „sto lat”.${skutki(nb, kasa(c.s, -k), morale(z, 12), relacja(z, 10), moraleDruzyny(c.s, 2, [z.id]))}` : `💙 Klub pomógł załatwić konsultację u specjalisty dla bliskiej osoby ${dop(z)}. Zawodnik tego nie zapomni.${skutki(nb, kasa(c.s, -k), morale(z, 8), relacja(z, 12))}`, koniec: true, moment: l.dane.rodzaj === "dziecko" ? { tytul: `${z.nazwisko} został ojcem`, waga: 1, ikona: "👶" } : undefined };
      }
      return { tekst: l.dane.rodzaj === "dziecko" ? `👶 ${pelne(z)} dostał wolne i został ojcem — w szatni gratulacje i obowiązkowy „kołyskowy” cieszynek przy następnym golu.${skutki(nb, morale(z, 8), relacja(z, 6))}` : `🕯 ${pelne(z)} dostał wolne. Drużyna wspiera kolegę.${skutki(nb, morale(z, 4), relacja(z, 7))}`, koniec: true };
    },
  },
};

export const pracaNaZmiany: Szablon = {
  id: "pracaNaZmiany", kategoria: "prywatne", ikona: "🏭", cooldownDni: 60, ciezar: 8,
  waga: (c) => (c.szczebel === "amatorski" ? 0.9 : c.poziom === 4 ? 0.3 : 0),
  obsada: (c, r) => { const z = r.wazone(c.kadra.filter((x) => x.wiek >= 19 && x.wiek <= 34), (x) => x.umiej); return z ? { z1: z.id, gdzie: r.wybierz(["w zakładzie produkcyjnym", "na magazynie centrum logistycznego", "na budowie za granicą (dwa tygodnie tam, tydzień w domu)", "jako kierowca w firmie przewozowej", "w piekarni na nocnej zmianie"]) } : null; },
  etapy: {
    start: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      return {
        decyzja: {
          tytul: `${z.nazwisko} dostał pracę na zmiany`, etap: "reakcja",
          tekst: `${pelne(z)} znalazł lepiej płatną pracę ${l.dane.gdzie}. Grafik się zmienia — na części treningów i meczów go nie będzie. „Trenerze, piłka mnie nie wykarmi.”`,
          opcje: [
            { id: "grafik", etykieta: "Przesuń treningi na wieczór", opis: "Część drużyny będzie niezadowolona." },
            { id: "premia", etykieta: "Premia frekwencyjna z budżetu klubu", opis: "Mała kwota co tydzień, żeby się opłacało przyjechać." },
            { id: "nic", etykieta: "Trudno — gra, kiedy może" },
          ], domyslna: "nic", terminDni: 4,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      if (o === "grafik") return { tekst: `🕖 Treningi przesunięte na 19:00 — ${pelne(z)} zdąży po zmianie. Studenci i ojcowie z małymi dziećmi marudzą.${skutki(morale(z, 6), relacja(z, 5), moraleDruzyny(c.s, -2, [z.id]))}`, koniec: true };
      if (o === "premia") { const k = kwota(r.int(400, 900)); return { tekst: `💵 Premia frekwencyjna dla ${dop(z)}: ${zl(k)} na rundę. Na razie przyjeżdża.${skutki(kasa(c.s, -k), morale(z, 5))}`, koniec: true }; }
      return { tekst: `🏭 ${pelne(z)} będzie grał „jak grafik pozwoli” — w tym tygodniu go nie ma.${skutki(nieobecny(c.s, z, "praca na zmiany"), relacja(z, -2))}`, dalej: { etap: "kolejnaZmiana", zaDni: r.int(12, 20) } };
    },
    kolejnaZmiana: (c, l, r) => {
      const z = zaw(c, l); if (!z || r.szansa(0.4)) return { koniec: true };
      return { tekst: `🏭 ${pelne(z)} znowu na zmianie w weekend — nie zagra.${skutki(nieobecny(c.s, z, "praca na zmiany"))}`, dalej: r.szansa(0.5) ? { etap: "kolejnaZmiana", zaDni: r.int(12, 24) } : undefined, koniec: true };
    },
  },
};

export const slubWDzienMeczu: Szablon = {
  id: "slubWDzienMeczu", kategoria: "prywatne", ikona: "💍", cooldownDni: 90, ciezar: 6,
  waga: (c) => (c.szczebel !== "zawodowy" && !c.okres && [5, 6, 8, 9].includes(c.miesiac) && c.dniDoMeczu != null && c.dniDoMeczu >= 3 ? 0.8 : 0),
  obsada: (c, r) => { const z = r.wybierz(c.kadra.filter((x) => x.wiek >= 23 && x.wiek <= 33)); return z ? { z1: z.id } : null; },
  etapy: {
    start: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      return {
        decyzja: {
          tytul: `${z.nazwisko} bierze ślub w dniu meczu`, etap: "reakcja",
          tekst: `${pelne(z)} żeni się w sobotę — termin sali był zarezerwowany rok temu, zanim ułożono terminarz. Na wesele zaproszona jest połowa drużyny.`,
          opcje: [
            { id: "przeloz", etykieta: "Wniosek do rywala o zmianę godziny meczu", opis: "Za zgodą obu klubów Wydział Gier może przesunąć mecz." },
            { id: "gratulacje", etykieta: "Gratulacje — gramy bez niego" },
            { id: "goscie", etykieta: "Zakaz wesela dla reszty drużyny przed meczem" },
          ], domyslna: "gratulacje", terminDni: 2,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      if (o === "przeloz") return r.szansa(0.5) ? { tekst: `📞 Rywal się zgodził — Wydział Gier zatwierdził zmianę godziny (mecz wcześniej). ${pelne(z)} zagra rano, a wieczorem stanie na ślubnym kobiercu!${skutki(morale(z, 10), relacja(z, 8), moraleDruzyny(c.s, 2))}`, koniec: true } : { tekst: `📞 Rywal odmówił zmiany godziny („regulamin to regulamin”). ${pelne(z)} nie zagra.${skutki(nieobecny(c.s, z, "własny ślub"), morale(z, 4))}`, koniec: true };
      if (o === "goscie") return { tekst: `🚫 Drużyna ma zakaz wesela do końca meczu — pojadą dopiero na poprawiny. ${pelne(z)} trochę urażony.${skutki(nieobecny(c.s, z, "własny ślub"), relacja(z, -5), moraleDruzyny(c.s, -2, [z.id]))}`, koniec: true };
      return { tekst: `💍 ${pelne(z)} nie zagra — drużyna wyśle mu nagranie z szatni z życzeniami${r.szansa(0.5) ? ", a po meczu część chłopaków dojedzie na wesele" : ""}.${skutki(nieobecny(c.s, z, "własny ślub"), morale(z, 6), relacja(z, 4))}`, koniec: true, moment: { tytul: `Ślub ${dop(z).replace(/^\S+ /, "")}`, waga: 1, ikona: "💍" } };
    },
  },
};
void narz;
