// Plotki transferowe: zainteresowanie wyższego klubu najlepszym zawodnikiem → rozproszenie → realna oferta w oknie.
import { oknoOtwarte } from "../../sezon";
import { wojKlubu } from "../../regiony";
import { kasa, morale, relacja, skutki, kibice } from "../efekty";
import { bier, dop, pelne, zaw } from "../pomoc";
import { kwota, media, zl } from "../teksty";
import type { Szablon } from "../typy";
import { czTer } from "../../audyt2026/rodzaj";
import { wycenaTransferowa } from "../../rynekTransferowy/wycena";
import { wolneMiejsca } from "../../kadryLimity/zgloszenie";

export const plotkaTransferowa: Szablon = {
  id: "plotkaTransferowa", kategoria: "plotki", ikona: "👀", cooldownDni: 45, ciezar: 9,
  waga: (c) => (c.poziom === 1 ? 0.5 : c.szczebel === "amatorski" ? 0.6 : 0.85) * (c.okres || oknoOtwarte(c.s) ? 1.6 : 0.8),
  obsada: (c, r) => {
    const top = [...c.kadra].filter((z) => !z.macierzysty && z.wiek <= 31).sort((a, b) => b.umiej + (b.gole * 2) - a.umiej - a.gole * 2).slice(0, 4);
    const z = r.wybierz(top); if (!z) return null;
    const woj = wojKlubu(c.k);
    const kl = Object.values(c.s.kluby).filter((k) => k.poziom < c.poziom && k.poziom >= c.poziom - 2 && !k.wycofany && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && k.zawodnicy.length < 28 && wolneMiejsca(c.s, k) > 0);
    const k = r.wazone(kl, (x) => (wojKlubu(x) === woj ? 3 : 1) * (x.kasa > wycenaTransferowa(c.s, z) ? 1.5 : 0.5)); if (!k) return null;
    return { z1: z.id, klub: k.id, zrodlo: r.wybierz(["agent zawodnika", "skaut wypatrzony na trybunie", "dziennikarz", "kolega z szatni rywala"]) };
  },
  etapy: {
    start: (c, l, r) => {
      const z = zaw(c, l); const k = c.s.kluby[String(l.dane.klub)]; if (!z || !k) return { koniec: true };
      const skad = l.dane.zrodlo === "skaut wypatrzony na trybunie" ? `Na ostatnim meczu na trybunie siedział skaut ${k.nazwa} — notował głównie przy akcjach ${dop(z)}.` : l.dane.zrodlo === "dziennikarz" ? `${((m) => m[0].toUpperCase() + m.slice(1))(media(c.szczebel, r))} donosi, że ${k.nazwa} ${czTer(k.nazwa, "pyta", "pytają")} o ${bier(z)}.` : l.dane.zrodlo === "agent zawodnika" ? `Agent ${dop(z)} daje do zrozumienia, że ${k.nazwa} „bardzo konkretnie” pyta o jego klienta.` : `W szatni krąży wieść, że ${k.nazwa} ${czTer(k.nazwa, "chce", "chcą")} ${dop(z)} — chłopak już o tym wie.`;
      return {
        tekst: `👀 Plotka transferowa: ${skad}${skutki(morale(z, 3))}`,
        decyzja: {
          tytul: `${k.nazwa} ${czTer(k.nazwa, "krąży", "krążą")} wokół ${dop(z)}`, etap: "reakcja",
          tekst: `${pelne(z)} chodzi rozkojarzony. Kibice pytają, czy klub sprzeda swojego najlepszego zawodnika.`,
          opcje: [
            { id: "niesprzedajny", etykieta: "Publicznie: „nie jest na sprzedaż”" },
            { id: "podwyzka", etykieta: "Zaproponuj podwyżkę, żeby został" },
            { id: "cena", etykieta: "Daj znać, że za dobrą cenę porozmawiamy" },
            { id: "nic", etykieta: "Bez komentarza" },
          ], domyslna: "nic", terminDni: 4,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      if (o === "niesprzedajny") { l.dane.szansa = 0.3; return { tekst: `🛡 „${z.nazwisko} nie jest na sprzedaż” — kibice zachwyceni, zawodnik mniej.${skutki(kibice(c.s, 2), morale(z, z.cechy?.includes("lojalny") ? 3 : -5))}`, dalej: { etap: "oferta", zaDni: r.int(10, 25) } }; }
      if (o === "podwyzka") { const stara = z.pensja; z.pensja = Math.round(z.pensja * 1.15 + 10); l.dane.szansa = 0.2; return { tekst: `✍️ ${pelne(z)} dostał podwyżkę (${zl(stara)} → ${zl(z.pensja)} na kolejkę) — temat transferu ucichł.${skutki(morale(z, 10), relacja(z, 6))}`, dalej: { etap: "oferta", zaDni: r.int(15, 30) } }; }
      if (o === "cena") { l.dane.szansa = 0.85; z.wystawiony = kwota(wycenaTransferowa(c.s, z) * 1.3); return { tekst: `💬 Sygnał poszedł w świat: za ${zl(z.wystawiony)} można rozmawiać.${skutki(morale(z, 4), kibice(c.s, -2))}`, dalej: { etap: "oferta", zaDni: r.int(5, 15) } }; }
      l.dane.szansa = 0.55; return { dalej: { etap: "oferta", zaDni: r.int(7, 20) } };
    },
    oferta: (c, l, r) => {
      const z = zaw(c, l); const k = c.s.kluby[String(l.dane.klub)]; if (!z || !k) return { koniec: true };
      if (!r.szansa(Number(l.dane.szansa ?? 0.5))) return { tekst: `🌫 Temat transferu ucichł — w klubie ${k.nazwa} wybór padł na innego zawodnika, ${pelne(z)} zostaje u nas.${skutki(morale(z, -3))}`, koniec: true };
      if (!oknoOtwarte(c.s)) return { tekst: `📆 ${k.nazwa} wróci po ${dop(z)} w najbliższym oknie transferowym — tak twierdzi otoczenie zawodnika.`, koniec: true };
      if (c.s.oferty.some((o) => o.zawodnikId === z.id && o.klubId === k.id)) return { koniec: true };
      const kw = kwota(wycenaTransferowa(c.s, z) * (0.9 + r.f() * 0.5)); // rynekTransferowy/wycena
      c.s.oferty.push({ zawodnikId: z.id, klubId: k.id, kwota: kw, waznaDo: c.s.kolejka + 2, odDnia: c.dzien });
      return { tekst: `📨 Plotka stała się faktem: ${k.nazwa} składa oficjalną ofertę za ${bier(z)} — ${zl(kw)}. Decyzja w zakładce Transfery.`, koniec: true };
    },
  },
};
void kasa;
