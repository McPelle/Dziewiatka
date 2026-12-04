// Kronika na bieżąco: detektory zdarzeń z żywego stanu gry (wyniki, serie, liderzy, rocznice założenia, jubileusze
// zawodników, rekordy kroniki, powroty byłych zawodników, transfery, debiuty, zmiany trenerów, awanse/spadki/mistrzostwa,
// tradycje klubu). Idempotentne — można wołać po każdej kolejce, po nowym sezonie i przy otwarciu ekranu.
// Wpisy są zwięzłe (dane + licznik unikalności), tekst powstaje deterministycznie w teksty.ts.
import { jestDerby } from "../derby";
import { odlegloscMiast, wspolrzedneMiasta } from "../../data/miasta";
import { dorobekWKlubie } from "../muzeum";
import { wpisyTransferow } from "../rejestrTransferow";
import { tabelaLigi } from "../swiat";
import type { Klub, StanGry } from "../types";
import { faktyKlubu, mediaKlubu, ogolnaNazwaLigi, rokZalozeniaKlubu } from "./fakty";
import { historiaKlubu, legendyKlubu, rekordWygranej, sez } from "./historia";
import { haszTekstu, Los } from "./los";
import { stanSwiata, type StanKronikiSwiata, type TypWpisu, type WpisKroniki } from "./stan";
import { tekstWpisu } from "./teksty";
import { imieINazwisko } from "../odmiana";

const LIMIT_MOJ = 400;     // wpisów klubu gracza w zapisie
const LIMIT_INNY = 10;     // wpisów każdego innego klubu
const LIMIT_INNI = 600;    // wpisów wszystkich innych klubów łącznie
const LIMIT_HASZY = 3000;

/** Moment dla dziennika kariery (kamienie milowe Twojego klubu) — zapisuje go dziennik.ts (bez cyklu importów). */
export interface MomentSwiata { klucz: string; typ: "inne"; ikona: string; tytul: string; opis: string; waga: 2 | 3 }

type Ctx = { s: StanGry; st: StanKronikiSwiata; nowe: WpisKroniki[]; uzyte: Set<number> };

function dodaj(c: Ctx, k: string, t: TypWpisu, d: WpisKroniki["d"], w: 1 | 2 | 3, kol = c.s.kolejka) {
  const klub = c.s.kluby[k];
  if (!klub) return;
  if (d.m == null) {
    // tylko media klubu (= historiaKlubu(...).media) — bez generowania całej historii, której klucz pamięci zmienia się
    // co kolejkę (rywalizacje, legendy, sezony dla każdego klubu z wpisem: główny koszt dnia meczowego — scripts/wydajnosc)
    const m = mediaKlubu(c.s, faktyKlubu(c.s, klub));
    const los = new Los(c.st.ziarno, "medium", k, c.s.sezon, kol, t);
    d.m = t === "seria" || t === "seriaP" || t === "tradycja" ? los.z([m.kibice, m.portal]) : t === "rocznica" || t === "jubileuszM" ? los.z([m.gazeta, m.radio]) : los.z([m.gazeta, m.portal, m.gazeta]);
  }
  d.kn ??= klub.nazwa;
  const wpis: WpisKroniki = { k, s: c.s.sezon, kol, t, d, n: 0, w };
  for (; wpis.n < 20; wpis.n++) { const h = haszTekstu(tekstWpisu(c.s, wpis).naglowek); if (!c.uzyte.has(h)) { c.uzyte.add(h); break; } }
  c.nowe.push(wpis);
}

/** Kluby „w polu widzenia”: Twoja liga i sąsiednie szczeble (szczegółowe detektory), pozostałe — tylko duże wydarzenia. */
function blisko(s: StanGry, k: Klub): boolean {
  const moj = s.kluby[s.mojKlub];
  return !!moj && Math.abs(k.poziom - moj.poziom) <= 1;
}

/** Derby do kroniki: nazwane derby z danych gry albo sąsiedzi do 15 km (bez etykiet „mecz podwyższonego ryzyka”). */
function derbyMeczu(s: StanGry, a: Klub, b: Klub): string | null {
  const d = jestDerby(s, a.id, b.id);
  if (d && /^Derby/.test(d)) return d;
  if (!wspolrzedneMiasta(a.miasto, a.woj) || !wspolrzedneMiasta(b.miasto, b.woj)) return null;
  const km = odlegloscMiast(a.miasto, b.miasto, a.woj, b.woj);
  return km <= 15 ? (a.miasto === b.miasto ? `Derby ${a.miasto}` : "Derby okolicy") : null;
}

const ileTrzyma = (s: StanGry, w: WpisKroniki) => (w.k === s.mojKlub || w.d.rid === s.mojKlub ? LIMIT_MOJ : LIMIT_INNY);

/** Główny hook: przetwarza nowy stan gry, dopisuje wpisy, zwraca kamienie milowe dla dziennika kariery. */
export function aktualizujKronikeSwiata(s: StanGry): MomentSwiata[] {
  const st = stanSwiata(s);
  const zimny = st.meta.ost == null; // pierwsze uruchomienie na zapisie — tylko zapamiętaj stan (bez lawiny wpisów)
  const c: Ctx = { s, st, nowe: [], uzyte: new Set(st.meta.uzyte) };
  const moj = s.kluby[s.mojKlub];

  // ——— Nowy sezon: awanse/spadki, rocznice, tradycje ———
  if (st.meta.sezOst !== s.sezon) {
    for (const k of Object.values(s.kluby)) {
      if (k.pozaLiga || k.wycofany || k.polaczonyZ) continue;
      const przed = st.meta.poz[k.id];
      if (!zimny && przed != null && przed !== k.poziom && !k.rezerwaDla) {
        const liga = ogolnaNazwaLigi(s.ligi[k.poziom - 1]?.nazwa, k.poziom);
        if (blisko(s, k) || k.id === s.mojKlub || k.poziom < przed) dodaj(c, k.id, k.poziom < przed ? "awans" : "spadek", { liga }, k.id === s.mojKlub ? 3 : 2, 0);
        const sz = st.meta.sez[k.id]?.find((x) => x[0] === s.sezon - 1);
        if (sz && sz[4] !== 3) sz[4] = k.poziom < przed ? 1 : 2;
      }
      st.meta.poz[k.id] = k.poziom;
      const rok = rokZalozeniaKlubu(k, s.sezon);
      if (rok && st.meta.roc[k.id] !== s.sezon) {
        const lat = s.sezon - rok;
        const wazna = lat > 0 && (lat % 25 === 0 || (lat % 10 === 0 && (blisko(s, k) || k.id === s.mojKlub)) || (lat % 5 === 0 && k.id === s.mojKlub));
        if (wazna) dodaj(c, k.id, "rocznica", { n: lat, rok, liga: ogolnaNazwaLigi(s.ligi[k.poziom - 1]?.nazwa, k.poziom) }, lat % 25 === 0 ? 3 : 2, 0);
        st.meta.roc[k.id] = s.sezon;
      }
    }
    if (moj && !zimny) {
      const h = historiaKlubu(s, moj.id);
      const tr = h?.tradycje[0];
      if (tr) dodaj(c, moj.id, "tradycja", { nazwa: tr.nazwa, opis: tr.opis }, 1, 0);
    }
    st.meta.sezOst = s.sezon;
  }

  // ——— Wyniki (każda liga, od ostatnio przetworzonej kolejki) ———
  if (st.meta.wynSez !== s.sezon) { st.meta.wyn = {}; st.meta.wynSez = s.sezon; }
  for (const liga of s.ligi) {
    const od = st.meta.wyn[liga.nazwa] ?? (zimny ? liga.wyniki.filter((x) => x && x.length).length : 0);
    let i = od;
    for (; i < liga.wyniki.length; i++) {
      const kolejka = liga.wyniki[i];
      if (!kolejka || !kolejka.length) break;
      for (const w of kolejka) {
        if (w.anulowany || w.walkower) continue;
        const kd = s.kluby[w.dom], kg = s.kluby[w.gosc];
        if (!kd || !kg) continue;
        const mojMecz = w.dom === s.mojKlub || w.gosc === s.mojKlub;
        const derbyN = derbyMeczu(s, kd, kg);
        const roz = Math.abs(w.gd - w.gg), suma = w.gd + w.gg;
        const ciekawy = mojMecz || roz >= (blisko(s, kd) ? 4 : 6) || suma >= 9 || (!!derbyN && blisko(s, kd));
        if (ciekawy) {
          // perspektywa: Twój klub, inaczej zwycięzca (remis — gospodarz)
          const persp = mojMecz ? s.mojKlub : w.gg > w.gd ? w.gosc : w.dom;
          const dom = persp === w.dom;
          const a = dom ? w.gd : w.gg, b = dom ? w.gg : w.gd;
          const rid = dom ? w.gosc : w.dom;
          const str = (w.zdarzenia ?? []).filter((z) => z.typ === "gol" && z.klubId === persp).map((z) => { const p = s.zawodnicy[z.zawodnikId]; return p ? `${p.kraj && p.kraj !== "Polska" ? "~" : ""}${imieINazwisko(p)}` : ""; /* „~” = cudzoziemiec (bez odmiany) */ }).filter(Boolean).join(";");
          const pozno = (w.zdarzenia ?? []).some((z) => z.typ === "gol" && z.klubId === persp && z.min >= 85) ? 1 : 0;
          const t: TypWpisu = derbyN ? "derby" : a - b >= 4 ? "pogrom" : "wynik";
          dodaj(c, persp, t, { rn: s.kluby[rid].nazwa, rid, a, b, dom: dom ? 1 : 0, ...(str ? { str } : {}), ...(pozno ? { pozno } : {}), ...(derbyN ? { dn: derbyN } : {}) }, mojMecz ? (t === "wynik" ? 1 : 2) : 1, i + 1);
        }
        // rekord najwyższej wygranej (kronika klubu)
        for (const [kid, my, oni] of [[w.dom, w.gd, w.gg], [w.gosc, w.gg, w.gd]] as [string, number, number][]) {
          if (my - oni < 5) continue;
          const kl = s.kluby[kid];
          if (!kl || !(blisko(s, kl) || kid === s.mojKlub)) continue;
          const rek = rekordWygranej(s, kl);
          if (rek && my - oni > rek.roznica) {
            const rn = s.kluby[kid === w.dom ? w.gosc : w.dom]?.nazwa ?? "";
            dodaj(c, kid, "rekordW", { rn, a: my, b: oni, stary: rek.wynik }, 3, i + 1);
            (st.meta.rek[kid] ??= [0, 0, 0])[2] = my - oni;
            st.meta.rekW[kid] = `${my}:${oni}|z ${rn}, sezon ${sez(s.sezon)}`;
          }
        }
      }
    }
    st.meta.wyn[liga.nazwa] = i;
  }

  // ——— Serie, liderzy, trenerzy ———
  for (const liga of s.ligi) {
    const blizej = liga.kluby.some((id) => s.kluby[id] && blisko(s, s.kluby[id]));
    for (const id of liga.kluby) {
      const k = s.kluby[id]; if (!k) continue;
      const ser = k.seria ?? 0, bylo = st.meta.ser[id] ?? 0;
      if (!zimny && ser !== bylo) {
        if (ser >= 3 && ser > bylo && (ser === 5 || ser === 7 || (ser >= 10 && ser % 5 === 0) || (ser === 3 && (blizej || id === s.mojKlub)))) dodaj(c, id, "seria", { n: ser }, ser >= 7 ? 2 : 1);
        if (ser <= -4 && ser < bylo && (ser === -5 || ser === -8 || (ser <= -10 && ser % 5 === 0) || (ser === -4 && id === s.mojKlub))) dodaj(c, id, "seriaP", { n: -ser }, 1);
      }
      st.meta.ser[id] = ser;
      const tr = k.trenerNazwisko ? `${k.trenerImie ?? ""} ${k.trenerNazwisko}`.trim() : "";
      if (id !== s.mojKlub && tr) {
        const stary = st.meta.tre[id];
        if (!zimny && stary && stary !== tr && blizej) dodaj(c, id, "trener", { tn: tr, st: stary }, 1);
        st.meta.tre[id] = tr;
      }
    }
    if (blizej && liga.wyniki.filter((x) => x && x.length).length >= 3) {
      const tab = tabelaLigi(s, liga);
      const lid = tab[0]?.klubId;
      if (lid && st.meta.lid[liga.nazwa] !== lid) {
        if (!zimny && st.meta.lid[liga.nazwa]) dodaj(c, lid, "lider", { liga: ogolnaNazwaLigi(liga.nazwa, s.kluby[lid]?.poziom ?? 5), pkt: tab[0].pkt }, lid === s.mojKlub ? 2 : 1);
        st.meta.lid[liga.nazwa] = lid;
      }
    } else if (liga.wyniki.filter((x) => x && x.length).length < 3) delete st.meta.lid[liga.nazwa];
  }

  // ——— Jubileusze, rekordy kroniki, debiuty (kluby „w polu widzenia”) ———
  for (const k of Object.values(s.kluby)) {
    if (!blisko(s, k) && k.id !== s.mojKlub) continue;
    if (k.pozaLiga || k.wycofany) continue;
    const legendy = legendyKlubu(s, k);
    const rekM = legendy.find((l) => l.tytul === "rekordzista występów");
    const rekG = [...legendy].sort((x, y) => y.gole - x.gole)[0];
    const rek = (st.meta.rek[k.id] ??= [0, 0, 0]);
    for (const zid of k.zawodnicy) {
      const z = s.zawodnicy[zid]; if (!z) continue;
      const dk = dorobekWKlubie(z, k.nazwa);
      const kar = (z.meczeKariera ?? 0);
      const prev = st.meta.jub[zid];
      st.meta.jub[zid] = [dk.mecze, dk.gole, kar];
      if (!prev || zimny) continue;
      const [pm, pg, pk] = prev;
      const zn = `${z.imie} ${z.nazwisko}`;
      const zo: Record<string, number> = z.kraj && z.kraj !== "Polska" ? { zo: 1 } : {}; // cudzoziemiec — nazwisko bez odmiany
      const moj = k.id === s.mojKlub;
      const progM = (x: number) => (moj ? (x >= 100 ? Math.floor(x / 50) * 50 : x >= 50 ? 50 : 0) : Math.floor(x / 100) * 100);
      const progG = (x: number) => (moj ? (x >= 50 ? Math.floor(x / 25) * 25 : x >= 25 ? 25 : 0) : Math.floor(x / 50) * 50);
      if (progM(dk.mecze) > progM(pm) && progM(dk.mecze) > 0) dodaj(c, k.id, "jubileuszM", { zn, ...zo, n: progM(dk.mecze) }, progM(dk.mecze) >= 200 ? 2 : 1);
      if (progG(dk.gole) > progG(pg) && progG(dk.gole) > 0) dodaj(c, k.id, "jubileuszG", { zn, ...zo, n: progG(dk.gole) }, progG(dk.gole) >= 100 ? 2 : 1);
      const pK = (x: number) => Math.floor(x / 100) * 100;
      if (moj && pK(kar) > pK(pk) && pK(kar) >= 100 && pK(kar) !== progM(dk.mecze)) dodaj(c, k.id, "jubileuszK", { zn, ...zo, n: pK(kar) }, 1);
      if (moj && pm === 0 && dk.mecze >= 1 && z.wiek <= 18) dodaj(c, k.id, "debiut", { zn, ...zo, n: z.wiek }, 1);
      if (rekM && !rek[0] && dk.mecze > rekM.mecze && pm <= rekM.mecze) { rek[0] = 1; dodaj(c, k.id, "rekordM", { zn, ...zo, n: dk.mecze, leg: `${rekM.osoba.imie} ${rekM.osoba.nazwisko}`, stary: rekM.mecze }, 3); }
      if (rekG && rekG.gole > 0 && !rek[1] && dk.gole > rekG.gole && pg <= rekG.gole) { rek[1] = 1; dodaj(c, k.id, "rekordG", { zn, ...zo, n: dk.gole, leg: `${rekG.osoba.imie} ${rekG.osoba.nazwisko}`, stary: rekG.gole }, 3); }
    }
  }

  // ——— Transfery (rejestr wszystkich klubów): przyjścia, odejścia, powroty ———
  const rej = wpisyTransferow(s);
  const odIdx = st.meta.trIdx ?? (zimny ? rej.length : 0);
  if (!zimny) {
    const bezKlubu: string[] = [];
    const poNazwie = new Map<string, Klub>(); for (const k of Object.values(s.kluby)) poNazwie.set(k.nazwa, k);
    for (let i = odIdx; i < rej.length; i++) {
      const t = rej[i];
      const zo: Record<string, number> = (s.zawodnicy[t.z]?.kraj ?? "Polska") !== "Polska" ? { zo: 1 } : {};
      if (t.t === "akademia" || t.t === "nowy" || t.t === "koniec" || t.t === "wyroznienie") continue;
      const doK = t.do ? poNazwie.get(t.do) : undefined, odK = t.od ? poNazwie.get(t.od) : undefined;
      if (doK && (blisko(s, doK) || doK.id === s.mojKlub)) {
        const bylWczesniej = t.t !== "powrot" && rej.slice(0, i).reverse().find((x) => x.z === t.z && x.od === doK.nazwa && x.t !== "wypozyczenie");
        if (bylWczesniej) dodaj(c, doK.id, "powrot", { zn: t.n, ...zo, z: t.od ?? "", lat: Math.max(0, t.s - bylWczesniej.s) }, 2);
        else if (t.t !== "powrot" && (doK.id === s.mojKlub || (t.k ?? 0) > 0)) dodaj(c, doK.id, "transfer", { zn: t.n, ...zo, z: t.od ?? "", poz: t.p, wiek: t.w, ...(t.k ? { kw: t.k } : {}) }, doK.id === s.mojKlub ? 1 : 1);
      }
      if (odK && odK.id === s.mojKlub && t.t !== "powrot") {
        if (t.do) dodaj(c, odK.id, "odejscie", { zn: t.n, ...zo, do: t.do, ...(t.k ? { kw: t.k } : {}) }, 1);
        else bezKlubu.push(t.n);
      }
    }
    // odejścia „w nieznane” (koniec umowy, rozwiązanie) — jeden zbiorczy wpis zamiast lawiny
    if (bezKlubu.length === 1) dodaj(c, s.mojKlub, "odejscie", { zn: bezKlubu[0] }, 1);
    else if (bezKlubu.length > 1) dodaj(c, s.mojKlub, "odejscie", { lista: bezKlubu.join(";"), n: bezKlubu.length }, 1);
  }
  st.meta.trIdx = rej.length;

  // ——— Koniec sezonu: tabele końcowe wszystkich lig + mistrzowie ———
  if (s.koniecSezonu && st.meta.zam !== s.sezon) {
    for (const liga of s.ligi) {
      const tab = tabelaLigi(s, liga);
      tab.forEach((wiersz, idx) => {
        const kl = s.kluby[wiersz.klubId]; if (!kl) return;
        const lista = (st.meta.sez[kl.id] ??= []);
        if (!lista.some((x) => x[0] === s.sezon)) lista.push([s.sezon, kl.poziom, idx + 1, tab.length, idx === 0 ? 3 : 0]);
        if (lista.length > 40) lista.splice(0, lista.length - 40);
      });
      const m = tab[0] && s.kluby[tab[0].klubId];
      if (m && !zimny && (blisko(s, m) || m.id === s.mojKlub || m.poziom <= 3)) dodaj(c, m.id, "mistrz", { liga: ogolnaNazwaLigi(liga.nazwa, m.poziom), pkt: tab[0].pkt }, m.id === s.mojKlub ? 3 : 2);
    }
    st.meta.zam = s.sezon;
  }

  st.meta.ost = `${s.sezon}|${s.kolejka}`;

  // ——— Zapis, przycinanie, wiadomości ———
  const momenty: MomentSwiata[] = [];
  if (c.nowe.length) {
    st.wpisy.push(...c.nowe);
    przytnij(s, st);
    for (const w of c.nowe) {
      if (w.k !== s.mojKlub || w.w < 2 || w.t === "wynik" || w.t === "derby" || w.t === "pogrom") continue;
      const tx = tekstWpisu(s, w);
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `📰 ${tx.medium}: „${tx.naglowek}”` });
      if (w.w === 3) momenty.push({ klucz: `swiat|${w.t}|${w.s}|${w.kol}|${String(w.d.zn ?? w.d.n ?? "")}`, typ: "inne", ikona: tx.ikona, tytul: tx.naglowek, opis: `${tx.medium}: ${tx.lead}`, waga: w.t === "rocznica" ? 3 : 2 });
    }
  }
  st.meta.uzyte = [...c.uzyte].slice(-LIMIT_HASZY);
  // sprzątanie pamięci jubileuszy (zawodnicy, których już nie ma w żadnej kadrze obserwowanych klubów)
  if (Object.keys(st.meta.jub).length > 4000) for (const id of Object.keys(st.meta.jub)) if (!s.zawodnicy[id]) delete st.meta.jub[id];
  return momenty;
}

function przytnij(s: StanGry, st: StanKronikiSwiata) {
  const licz = new Map<string, number>();
  let inni = 0;
  const zostaw: WpisKroniki[] = [];
  for (let i = st.wpisy.length - 1; i >= 0; i--) { // od najnowszych
    const w = st.wpisy[i];
    const n = (licz.get(w.k) ?? 0) + 1;
    const moj = w.k === s.mojKlub || w.d.rid === s.mojKlub;
    if (n > ileTrzyma(s, w) || (!moj && inni >= LIMIT_INNI)) continue;
    licz.set(w.k, n); if (!moj) inni++;
    zostaw.push(w);
  }
  st.wpisy = zostaw.reverse();
}

/** Wpisy kroniki klubu (najnowsze pierwsze) — także mecze, w których był rywalem. */
export function wpisyKlubu(s: StanGry, klubId: string): WpisKroniki[] {
  const st = stanSwiata(s);
  return st.wpisy.filter((w) => w.k === klubId || w.d.rid === klubId).sort((a, b) => b.s - a.s || b.kol - a.kol);
}

/** Najnowsze wpisy całego świata (np. przegląd prasy regionu). */
export function wpisySwiata(s: StanGry, ile = 30): WpisKroniki[] {
  return [...stanSwiata(s).wpisy].sort((a, b) => b.s - a.s || b.kol - a.kol || b.w - a.w).slice(0, ile);
}
