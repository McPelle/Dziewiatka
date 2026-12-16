// Punkt 3 — kontuzje i fizjoterapia. Na wspólnym modelu urazów w dniach (engine/urazy.ts: z.uraz, etapy powrotu, nawroty):
// przy urazie ≥ 10 dni decyzja o programie rehabilitacji (szybki / standardowy / pełny z prywatnym fizjoterapeutą) — zmienia
// datę powrotu i podatność; klub bez fizjoterapeuty → kolejka do poradni albo prywatne wizyty (portfel); sesje rehabilitacji
// w dzienniku; nawyk prewencji (rolowanie, stabilizacja, mobilność) obniża podatność. Historia urazów osoby.
import type { StanGry, Zawodnik } from "../types";
import { cl, dzienS, logS, losS, niedawno, poziomOsoby } from "./stan";
import { FIZJO, PROGRAMY } from "./zasady";
import { hakDecyzji, nowaDecyzja } from "./decyzje";
import { ksiegujS, zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import type { OsobaS, ProgramRehab } from "./typy";
import { um } from "../umiejetnosci";
import { poziomSztabu } from "../sztab";
import { personelOdczyt } from "../generatorSztabu/stan";
import { etapUrazu, dzisiaj as dzisUrazy } from "../urazy";

function initZdrowie(s: StanGry, z: Zawodnik, o: OsobaS) {
  o.zdrowie = { prywatnyFizjo: false, sesje: 0, prewencja: Math.round(20 + um(z, "prof") * 0.5), historia: [] };
}
/** Imię i nazwisko fizjoterapeuty klubu (personel) albo opis. */
export function fizjoKlubu(s: StanGry, z: Zawodnik): { kto: string; jest: boolean } {
  if (z.klubId === s.mojKlub) {
    try { const p = personelOdczyt(s)?.osoby.find((x) => x.rola === "fizjo" || x.funkcje?.includes("fizjo")); if (p) return { kto: `${p.imie} ${p.nazwisko}`, jest: true }; } catch { /* personel */ }
    if (poziomSztabu(s, "fizjo") > 0) return { kto: "Fizjoterapeuta klubu", jest: true };
  }
  return { kto: "Fizjoterapeuta", jest: false };
}

/** Zmiana daty powrotu wg programu (hak decyzji „rehab”). */
export function zastosujProgram(s: StanGry, z: Zawodnik, o: OsobaS, program: ProgramRehab) {
  const u = z.uraz; if (!u) return;
  const p = PROGRAMY[program];
  const dni = Math.max(2, Math.round((u.do - u.od) * p.czas));
  u.do = u.od + dni;
  if (dni >= 10) { u.indyw = u.od + Math.round(dni * 0.6); u.pelny = u.od + Math.round(dni * 0.85); }
  const dzis = dzisUrazy(s);
  z.kontuzja = Math.max(1, Math.ceil(Math.max(1, u.do - dzis) / 7)); u.kol = z.kontuzja;
  o.zdrowie.program = program;
}

hakDecyzji("rehab", (s, z, o, _d, op) => {
  const program = op.kod as ProgramRehab;
  zastosujProgram(s, z, o, program);
  if (program === "pelny") o.zdrowie.prywatnyFizjo = true;
});
hakDecyzji("nfz", (_s, _z, o, _d, op) => { o.zdrowie.prywatnyFizjo = op.kod === "prywatnie"; });

function dzienZdrowia(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia) {
  const zd = o.zdrowie; const u = z.uraz;
  const fz = fizjoKlubu(s, z);
  if (u) {
    const id = `${u.od}|${u.typ}`;
    const dni = u.do - u.od;
    if (zd.urazId !== id) {
      zd.urazId = id; zd.sesje = 0; zd.program = "standard"; zd.prywatnyFizjo = false;
      const sl = slotyOsoby(z, { uraz: u.typ, dni, fizjo: fz.kto, opisFizjo: fz.jest ? `${fz.kto} prowadzi rehabilitację w klubie.` : "W klubie nie ma fizjoterapeuty — trzeba radzić sobie samemu." });
      if (dni >= 10) {
        const pro = poziomOsoby(s, z) <= 3;
        nowaDecyzja(s, z, o, { kod: "zdrowie", rodzaj: "rehab", kto: "klub", dni: 1, tytul: `Plan powrotu po urazie (${u.typ})`, opis: tekstS(s, "zdrowie_start", `${z.id}|${id}`, sl), opcje: [
          { kod: "szybki", tekst: `${PROGRAMY.szybki.nazwa} — ${PROGRAMY.szybki.opis}`, skutki: { morale: 2, podatnosc: 0.03, relTrener: 2 } },
          { kod: "standard", tekst: `${PROGRAMY.standard.nazwa}`, skutki: {} },
          { kod: "pelny", tekst: `${PROGRAMY.pelny.nazwa}${pro ? " (klub pokrywa koszt)" : ` (${PROGRAMY.pelny.koszt} zł)`}`, skutki: { podatnosc: -0.02, kasa: pro ? 0 : -PROGRAMY.pelny.koszt, morale: 1 }, koszt: pro ? 0 : PROGRAMY.pelny.koszt, wymaga: pro ? undefined : "kasa" },
        ] });
        if (!fz.jest) {
          const r = losS(s, "nfz", z.id, id);
          const czek = r.int(FIZJO.nfzMin, FIZJO.nfzMax), cena = r.int(FIZJO.prywatnieMin, FIZJO.prywatnieMax);
          zd.nfz = dzienS(s) + czek;
          nowaDecyzja(s, z, o, { kod: "zdrowie", rodzaj: "nfz", kto: "osoba", dni: 2, tytul: "Fizjoterapia: poradnia czy gabinet prywatny?", opis: tekstS(s, "zdrowie_nfz", `${z.id}|${id}`, { ...sl, dni: czek, cena }), opcje: [
            { kod: "nfz", tekst: `Czekam na termin w poradni (${czek} dni)`, skutki: { stres: 4 } },
            { kod: "prywatnie", tekst: `Gabinet prywatny — ok. ${cena} zł za wizytę`, skutki: { stres: -2 }, koszt: cena * 2, wymaga: "kasa" },
          ] });
        }
      } else logS(s, o, "zdrowie", "🩹", `${u.typ} — krótka przerwa (${dni} dni). ${fz.jest ? `${fz.kto} zajmuje się tym na miejscu.` : "Lód, odpoczynek i domowe ćwiczenia."}`, 1);
      return;
    }
    // sesje rehabilitacji: klubowe, prywatne (płatne) albo czekanie na poradnię
    const czekaNfz = !fz.jest && !zd.prywatnyFizjo && zd.nfz != null && dzienS(s) < zd.nfz;
    if (!czekaNfz && (c.dow === 1 || c.dow === 3 || c.dow === 5)) {
      zd.sesje++;
      if (zd.prywatnyFizjo && !fz.jest) ksiegujS(o, c.iso, "fizjoterapia", -losS(s, "cena", z.id, zd.urazId ?? "").int(FIZJO.prywatnieMin, FIZJO.prywatnieMax));
      if (zd.prywatnyFizjo && fz.jest && c.dow === 3) ksiegujS(o, c.iso, "fizjoterapia", -160);
      if (zd.sesje % 4 === 1) { const e = etapUrazu(s, z); logS(s, o, "zdrowie", "🧊", tekstS(s, "zdrowie_sesja", `${z.id}|${zd.urazId}|${zd.sesje}`, slotyOsoby(z, { fizjo: fz.jest ? fz.kto : "Fizjoterapeuta z przychodni", etap: e ? `${e.etap}, do powrotu ${e.dni > 1 ? `ok. ${e.dni} dni` : "już tylko krok"}` : "ostatnie dni" })), 1); }
    }
    if (czekaNfz && c.tydzien) zastosujSkutki(s, z, o, { morale: -1, stres: 2 }, c.iso, "zdrowie");
    return;
  }
  if (zd.urazId) {
    const [od, typ] = [Number(zd.urazId.split("|")[0]), zd.urazId.split("|").slice(1).join("|")];
    const program = zd.program ?? "standard";
    const dni = Math.max(1, dzisUrazy(s) - od);
    zd.historia.unshift({ sezon: s.sezon, typ, dni: Math.max(dni, zd.sesje * 2), program });
    if (zd.historia.length > 20) zd.historia.length = 20;
    if (zd.sesje >= 3) logS(s, o, "zdrowie", "💪", tekstS(s, "zdrowie_powrot", `${z.id}|${zd.urazId}`, slotyOsoby(z, { dni: Math.max(dni, zd.sesje * 2), program: PROGRAMY[program].nazwa.toLowerCase(), komentarz: program === "szybki" ? "Sztab prosi o ostrożność — ryzyko nawrotu jest wyższe." : program === "pelny" ? "Mięśnie mocniejsze niż przed urazem." : "Wszystko zgodnie z planem." })), 2);
    zd.urazId = undefined; zd.nfz = undefined; zd.sesje = 0;
  }
  // prewencja: nawyk dąży do profesjonalizmu i jakości sztabu; co miesiąc obniża lub podnosi podatność
  const cel = um(z, "prof") * 0.6 + (fz.jest ? 15 : 0) + (o.dieta.jakosc - 50) * 0.2;
  zd.prewencja = cl(Math.round((zd.prewencja + (cel - zd.prewencja) * 0.01) * 10) / 10, 0, 100);
  if (c.nowyMiesiac) zastosujSkutki(s, z, o, { podatnosc: -(zd.prewencja - 45) / 6000 }, c.iso, "zdrowie");
  void niedawno;
}

zarejestrujSmaczek({ kod: "zdrowie", nazwa: "Kontuzje i fizjoterapia", ikona: "🩺", punkt: 3, init: initZdrowie, dzien: dzienZdrowia });
