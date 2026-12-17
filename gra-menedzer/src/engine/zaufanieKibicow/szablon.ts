// Szablon reżysera wydarzeń (generatorWydarzen): sondaż wśród kibiców jako łańcuch z decyzjami.
//   • z inicjatywy zarządu/partnerów (losowany wg żywego stanu): pomysł → „zlecić sondaż / zdecydować sami / odłożyć”;
//   • na żądanie gracza (ekran „Głos trybun”: zlecSondaz) — od razu głosowanie;
//   • po kilku dniach wyniki z podziałem na grupy kibiców → decyzja klubu (domyślnie: zgodnie z wynikiem) → skutki.
import type { Kontekst, Szablon } from "../generatorWydarzen/typy";
import type { Rng } from "../generatorWydarzen/los";
import { stanZaufania, zapisz } from "./model";
import { IKONA_TEMATU, NAZWA_TEMATU, kandydatRywala, nowySondaz, ofertaNaming, opisWynikow, policzSondaz, sondaz, zastosujDecyzje } from "./sondaze";
import type { TematSondazu } from "./typy";

/** Pomysły zarządu / partnerów wg żywego stanu (waga). */
function pomysly(c: Kontekst): [TematSondazu, number][] {
  const s = c.s, k = c.k; const st = stanZaufania(s);
  const niedawno = (t: TematSondazu, sez: number) => st.sondaze.some((x) => x.temat === t && s.sezon - x.sezon < sez);
  const wiek = k.zalozony ? s.sezon - k.zalozony : 0;
  const out: [TematSondazu, number][] = [];
  if (c.okres && !niedawno("karnety", 1)) out.push(["karnety", 0.6]);
  if (!niedawno("bilety", 1) && (c.kasa < 0 || c.kibice > 65 || c.okres)) out.push(["bilety", c.kasa < 0 ? 0.7 : 0.3]);
  if (wiek > 0 && wiek % 25 === 0 && !niedawno("herb", 5)) out.push(["herb", 0.8]);
  else if (!niedawno("herb", 6)) out.push(["herb", 0.04]);
  if (k.poziom <= 5 && !(s.sponsorzy ?? []).some((x) => x.typ === "stadionowy") && !niedawno("naming", 2)) out.push(["naming", 0.18]);
  if (c.okres && !niedawno("barwy", 2)) out.push(["barwy", 0.15]);
  if (!niedawno("stadion", 3)) out.push(["stadion", k.poziom >= 6 ? 0.12 : 0.06]);
  if (kandydatRywala(s) && !niedawno("transfer", 1)) out.push(["transfer", 0.9]);
  return out;
}

function zainicjuj(c: Kontekst, temat: TematSondazu): Record<string, string | number> | null {
  const d: Record<string, string | number> = { temat };
  if (temat === "naming") { const of = ofertaNaming(c.s); if (!of) return null; Object.assign(d, of); }
  if (temat === "transfer") { const kand = kandydatRywala(c.s); if (!kand) return null; d.zawodnik = kand.z.id; d.rywal = kand.rywal; }
  return d;
}

const KTO: Record<TematSondazu, (c: Kontekst, r: Rng) => string> = {
  bilety: (c, r) => r.wybierz([`Dyrektor finansowy przynosi tabelkę: koszty dnia meczowego rosną`, `Zarząd chce dołożyć do budżetu z biletów`, `Prezes pyta, czy „kibic zapłaci więcej za lepszą drużynę”`]) + (c.kasa < 0 ? " — klub jest pod kreską." : "."),
  karnety: (_c, r) => r.wybierz(["Ruszają przygotowania do sprzedaży karnetów.", "Kasy szykują przedsprzedaż karnetów — najpierw dla posiadaczy z prawem pierwokupu miejsca.", "Dział biletowy pyta o pakiet karnetów na nową rundę."]),
  naming: (_c, r) => r.wybierz(["Do klubu zgłosiła się firma zainteresowana nazwą stadionu.", "Agencja marketingowa przyniosła ofertę naming rights.", "Lokalny przedsiębiorca chce widzieć swoją markę w nazwie obiektu."]),
  herb: (c, r) => (c.k.zalozony && (c.s.sezon - c.k.zalozony) % 25 === 0 ? `Zbliża się ${c.s.sezon - c.k.zalozony}-lecie klubu. ` : "") + r.wybierz(["Agencja proponuje „odświeżenie identyfikacji wizualnej”.", "Zarząd chce prostszego znaku do mediów społecznościowych i na gadżety."]),
  barwy: (_c, r) => r.wybierz(["Producent strojów przysłał projekty trzeciego kompletu.", "Sponsor techniczny naciska na „odważny” trzeci komplet."]),
  stadion: (c, r) => c.k.poziom >= 6 ? r.wybierz(["Sołtys i wójt pytają, na co przeznaczyć pieniądze z funduszu na boisko.", "Gmina zbiera wnioski do budżetu obywatelskiego."]) : r.wybierz(["Miasto rozpoczyna konsultacje społeczne w sprawie stadionu.", "Radni pytają klub o stanowisko w sprawie przyszłości stadionu."]),
  transfer: (_c, r) => r.wybierz(["W mediach wyciekło, że klub rozmawia z zawodnikiem z obozu rywala.", "Agent zawodnika z klubu rywala dał znać, że jest otwarty na przenosiny."]),
};

export const sondazKibicow: Szablon = {
  id: "sondazKibicow", kategoria: "kibice", ikona: "🗳", cooldownDni: 40, ciezar: 4,
  waga: (c) => { if (c.dniDoMeczu === 0) return 0; const p = pomysly(c); return p.length ? 0.35 * Math.max(...p.map((x) => x[1])) : 0; },
  obsada: (c, r) => { const t = r.wazone(pomysly(c), (x) => x[1]); return t ? zainicjuj(c, t[0]) : null; },
  etapy: {
    start: (c, l, r) => {
      const temat = l.dane.temat as TematSondazu;
      if (l.dane.gracz) {
        const p = nowySondaz(c.s, temat, l.dane); l.dane.sid = p.id;
        return { tekst: `🗳 Klub ogłosił sondaż wśród kibiców: ${p.pytanie} Głosowanie: ${p.kanal}. Wyniki za ${p.koniec - p.start} dni.`, dalej: { etap: "wyniki", zaDni: p.koniec - p.start } };
      }
      const pyt = nowySondaz(c.s, temat, { ...l.dane, szkic: 1 }); l.dane.sid = pyt.id;
      return { decyzja: {
        tytul: `${NAZWA_TEMATU[temat]}: zapytać kibiców?`, etap: "wybor", ikona: IKONA_TEMATU[temat],
        tekst: `${KTO[temat](c, r)} ${pyt.pytanie}`,
        opcje: [
          { id: "sondaz", etykieta: "Zlecić sondaż wśród kibiców", opis: `${pyt.kanal}; wyniki za kilka dni` },
          { id: "ruch", etykieta: `Zdecydować bez pytania: ${pyt.opcje[0].t}` },
          { id: "odloz", etykieta: "Odłożyć temat" },
        ], domyslna: "odloz", terminDni: 5,
      } };
    },
    wybor: (c, l, _r, o) => {
      const p = sondaz(c.s, String(l.dane.sid)); if (!p) return { koniec: true };
      if (p.dane) delete p.dane.szkic;
      if (o === "sondaz") {
        const dni = Math.max(3, p.koniec - p.start); p.start = c.dzien; p.koniec = c.dzien + dni;
        zapisz(c.s, stanZaufania(c.s), 0, "sondaz", `Sondaż: ${NAZWA_TEMATU[p.temat].toLowerCase()} — głosowanie trwa`);
        return { tekst: `🗳 Ogłoszono sondaż: ${p.pytanie} (${p.kanal}).`, dalej: { etap: "wyniki", zaDni: p.koniec - p.start } };
      }
      if (o === "ruch") return { tekst: `${IKONA_TEMATU[p.temat]} ${NAZWA_TEMATU[p.temat]}: ${p.opcje[0].t}. ${zastosujDecyzje(c.s, p, p.opcje[0].id)}`, koniec: true };
      p.decyzja = "odlozono";
      return { tekst: `🗂 ${NAZWA_TEMATU[p.temat]}: temat odłożony.`, koniec: true };
    },
    wyniki: (c, l) => {
      const p = sondaz(c.s, String(l.dane.sid)); if (!p) return { koniec: true };
      policzSondaz(c.s, p);
      const zw = p.opcje.find((x) => x.id === p.zwyciezca)!;
      return {
        tekst: `🗳 Wyniki sondażu (${NAZWA_TEMATU[p.temat].toLowerCase()}): wygrywa „${zw.t}”. ${opisWynikow(c.s, p)}`,
        decyzja: {
          tytul: `Sondaż: ${NAZWA_TEMATU[p.temat].toLowerCase()} — decyzja klubu`, etap: "decyzja", ikona: IKONA_TEMATU[p.temat],
          tekst: `${p.pytanie} ${opisWynikow(c.s, p)}`,
          opcje: p.opcje.map((x) => ({ id: x.id, etykieta: x.t, opis: `${Math.round((p.wynik?.[x.id] ?? 0) * 100)}% głosów${x.opis ? ` · ${x.opis}` : ""}` })),
          domyslna: p.zwyciezca!, terminDni: 5,
        },
      };
    },
    decyzja: (c, l, _r, o) => {
      const p = sondaz(c.s, String(l.dane.sid)); if (!p) return { koniec: true };
      const op = p.opcje.find((x) => x.id === o) ?? p.opcje[0];
      const sk = zastosujDecyzje(c.s, p, op.id);
      return { tekst: `${IKONA_TEMATU[p.temat]} Decyzja po sondażu: ${op.t}. ${sk}`, koniec: true,
        moment: { tytul: `Sondaż kibiców: ${NAZWA_TEMATU[p.temat].toLowerCase()}`, opis: `${op.t}${p.zgodna === false ? " (wbrew większości)" : ""}`, waga: 1, ikona: "🗳" } };
    },
  },
};
