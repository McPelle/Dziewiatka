// Karta „Transfery i kontrakt” w profilu zawodnika — wszystkie decyzje transferowe w jednym miejscu, czytelnie na iPhonie:
//  • własny zawodnik: Sprzedaj (wybór klubu + klauzule), Wypożycz (warunki), Lista transferowa / wypożyczeń, Przedłuż,
//    Rozwiąż (jednostronnie / za porozumieniem), Wymiana; wypożyczony: wykup, zakończ / odwołaj,
//  • cudzy zawodnik: Złóż ofertę (negocjacje), Wypożycz (warunki), Wymiana, Obserwuj, klauzula odstępnego, odkup.
// Logika: src/engine/rynekTransferowy (odpowiedzi klubów po 1–2 dniach; kontroferty w tej karcie i w zakładce Transfery).
import { zlMies } from "../../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { useState, type ReactNode } from "react";
import { Platform, Alert, Pressable, Text, View } from "react-native";
import { KOL, ODST, PROM, TYP, DOTYK, Okno, Przycisk, Odznaka, akcentA } from "../ds";
import { maRezerwy, przelaczZgloszenie, przesunDoRezerw, stanKadryLim, PREFIKS_ZGLOSZENIA } from "../../engine/kadryLimity";
import { wycenaTransferowa } from "../../engine/rynekTransferowy/wycena";
import { Herb } from "../Herb";
import { zl } from "../format";
import { potwierdz } from "../okna";
import { NegocjacjeModal } from "../Transfery";
import { przelaczObserwowanego, wykupZWypozyczenia, zlozPrzedluzenie } from "../../engine/transfery";
import { przelaczWypozyczenie } from "../../engine/rynekGracza";
import { przyjmijOferteRynku, profilAgenta } from "../../engine/generatorRynku";
import { latDoKonca, oknoOtwarte, sugerowanaCenaSprzedazy, wykupKlauzula } from "../../engine/sezon";
import { dataKontraktu, wartosc } from "../../engine/swiat";
import { bierOsoby, dopKlubu, imieINazwisko, narzOsoby, zKlubu } from "../../engine/odmiana";
import { odm } from "../../engine/losuj";
import {
  bilansWymiany, chetniNaZawodnika, klubyDoWypozyczenia, naListeTransferowa, odrzucPropozycje, OPIS_WARUNKU, prawoGracza, przyjmijKontre,
  rozwiazZaPorozumieniem, stanRynkuTr, warunkiRozwiazania, wykonajOdkup, zakonczWypozyczenieTeraz, zaproponujSprzedaz, zaproponujWymiane,
  zaproponujWypozyczenie, zaproponujWypozyczenieDoSiebie, gotowoscWypozyczenia, stanOkna, type WarunkiWypozyczenia,
  dataTxt,
} from "../../engine/rynekTransferowy";
import { zwolnijZawodnika } from "../../engine/sezon";
import type { Klub, StanGry, Zawodnik } from "../../engine/types";
import { komunikat as oknoGry } from "../okna";

const komunikat = (t: string) => oknoGry(t, "Transfery"); // okno w stylu gry (ui/okna)
const zaokr = (x: number) => (x >= 100_000 ? Math.round(x / 10_000) * 10_000 : x >= 10_000 ? Math.round(x / 1000) * 1000 : Math.round(x / 100) * 100);
const krokDla = (x: number) => Math.max(100, zaokr(Math.max(x, 1000) * 0.1));

type Arkusz = null | "sprzedaj" | "wypozycz" | "lista" | "rozwiaz" | "wymiana" | "wypIn" | "oferta";

// ——— klocki ———
function Etykieta({ t }: { t: string }) { return <Text style={[TYP.etykieta, { color: KOL.tekst3, marginTop: ODST.m, marginBottom: ODST.xs }]}>{t}</Text>; }
function Chipy<T extends string | number>({ opcje, wart, set }: { opcje: [T, string][]; wart: T; set: (v: T) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: ODST.xs }}>
      {opcje.map(([v, n]) => {
        const akt = v === wart;
        return (
          <Pressable key={String(v)} onPress={() => set(v)} accessibilityRole="button" accessibilityState={{ selected: akt }}
            style={{ minHeight: DOTYK, minWidth: 52, paddingHorizontal: ODST.m, borderRadius: PROM.pelny, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: akt ? KOL.akcent : KOL.liniaMocna, backgroundColor: akt ? akcentA(0.18) : KOL.pow2 }}>
            <Text style={[TYP.trescMocna, { color: akt ? KOL.akcent : KOL.tekst, fontSize: 14 }]}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
function Stepper({ etyk, wart, set, krok, min = 0, pod }: { etyk: string; wart: number; set: (n: number) => void; krok: number; min?: number; pod?: string }) {
  const B = ({ z, f }: { z: string; f: () => void }) => (
    <Pressable onPress={f} accessibilityRole="button" accessibilityLabel={`${etyk} ${z === "−" ? "mniej" : "więcej"}`} style={{ width: DOTYK, height: DOTYK, borderRadius: PROM.m, alignItems: "center", justifyContent: "center", backgroundColor: KOL.pow2, borderWidth: 1, borderColor: KOL.liniaMocna }}>
      <Text style={{ color: KOL.tekst, fontSize: 22, fontWeight: "800" }}>{z}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginTop: ODST.s }}>
      <Text style={[TYP.maly, { color: KOL.tekst2 }]}>{etyk}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, marginTop: ODST.xs }}>
        <B z="−" f={() => set(Math.max(min, wart - krok))} />
        <Text style={[TYP.h3, { color: KOL.tekst, flex: 1, textAlign: "center" }]}>{zl(wart)}</Text>
        <B z="+" f={() => set(wart + krok)} />
      </View>
      {pod ? <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: 2 }]}>{pod}</Text> : null}
    </View>
  );
}
function WierszKlubu({ s, k, akt, onPress, prawy, pod }: { s: StanGry; k: Klub; akt: boolean; onPress: () => void; prawy: string; pod: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: akt }}
      style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, minHeight: 56, paddingVertical: ODST.s, paddingHorizontal: ODST.s, marginTop: ODST.xs, borderRadius: PROM.m, borderWidth: 1, borderColor: akt ? KOL.akcent : KOL.linia, backgroundColor: akt ? akcentA(0.12) : "rgba(255,255,255,0.03)" }}>
      <Herb klub={k} rozmiar={28} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[TYP.trescMocna, { color: KOL.tekst }]} numberOfLines={1}>{k.nazwa}</Text>
        <Text style={[TYP.mikro, { color: KOL.tekst3, fontWeight: "600" }]} numberOfLines={2}>{s.ligi[k.poziom - 1]?.nazwa ?? ""} · {pod}</Text>
      </View>
      <Text style={[TYP.trescMocna, { color: akt ? KOL.akcent : KOL.tekst2 }]}>{prawy}</Text>
    </Pressable>
  );
}
function Przyciski({ children }: { children: ReactNode }) { return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: ODST.s, marginTop: ODST.s }}>{children}</View>; }
function Akcja({ t, ikona, onPress, wariant = "drugi", podpis, wyl }: { t: string; ikona?: string; onPress: () => void; wariant?: "glowny" | "drugi" | "niebezpieczny"; podpis?: string; wyl?: boolean }) {
  return <View style={{ flexBasis: "47%", flexGrow: 1 }}><Przycisk tekst={t} ikona={ikona} onPress={onPress} wariant={wariant} maly podpis={podpis} wylaczony={wyl} /></View>;
}

// ——— karta w profilu ———
export function AkcjeTransferowe({ s, z, odswiez, onClose }: { s: StanGry; z: Zawodnik; odswiez: () => void; onClose: () => void }) {
  const [ark, setArk] = useState<Arkusz>(null);
  const moj = s.kluby[s.mojKlub];
  const mojKlubowicz = z.klubId === s.mojKlub;
  const wypozyczonyDoMnie = mojKlubowicz && !!z.macierzysty;
  const mojNaWypozyczeniu = z.macierzysty === s.mojKlub && z.klubId !== s.mojKlub;
  const wlasny = mojKlubowicz && !z.macierzysty;
  const junior = (moj.juniorzy ?? []).includes(z.id) && !moj.zawodnicy.includes(z.id);
  const okno = stanOkna(s);
  const prop = stanRynkuTr(s).prop.filter((p) => (p.z === z.id || p.z2 === z.id) && (p.st === "czeka" || p.st === "kontra"));
  const odkup = prawoGracza(s, z.id, "odkup");
  const obserw = (s.obserwowani ?? []).includes(z.id);
  const zamknij = () => setArk(null);
  const wynik = (b: string | null, ok: string, zamykaj = false) => { odswiez(); komunikat(b ?? ok); if (!b) { setArk(null); if (zamykaj) onClose(); } };
  if (s.zwolniony || junior) return null;
  const klub = z.klubId ? s.kluby[z.klubId] : undefined;
  if (klub?.pozaLiga && !mojKlubowicz) return null;

  const statusy: [string, string][] = [];
  if (z.klubId) statusy.push([`do ${dataKontraktu(z.kontraktDo)}`, latDoKonca(s, z) <= 0 ? KOL.blad : latDoKonca(s, z) === 1 ? KOL.ostrzezenie : KOL.tekst2]);
  else statusy.push(["wolny zawodnik", KOL.sukces]);
  statusy.push([`wartość ~${zl(zaokr(wartosc(z)))}`, KOL.tekst2]);
  if (z.klubId && z.kontraktTyp !== "amator") statusy.push([`realna kwota ~${zl(zaokr(wycenaTransferowa(s, z)))}`, KOL.tekst2]); // rynekTransferowy/wycena
  if ((s.niedostepni[z.id] ?? "").startsWith(PREFIKS_ZGLOSZENIA)) statusy.push(["poza listą zgłoszeń", KOL.ostrzezenie]);
  if (z.agent) statusy.push([`agent ${profilAgenta(z.agent).agencja}`, KOL.info]);
  if ((z.wystawiony ?? 0) > 0) statusy.push([`lista: ${zl(z.wystawiony!)}`, KOL.akcent]);
  if (z.wystawionyWyp) statusy.push(["lista wypożyczeń", KOL.info]);
  if (z.klauzula) statusy.push([`odstępne ${zl(z.klauzula)}`, KOL.ostrzezenie]);
  if (z.macierzysty) statusy.push([`wypożyczony ${zKlubu(s.kluby[z.macierzysty]?.nazwa ?? "?")}`, KOL.info]);
  if (z.wykup) statusy.push([`${z.wykup.obowiazek ? "obowiązek" : "opcja"} wykupu ${zl(z.wykup.kwota)}`, KOL.akcent]);
  if (z.przyszlyKlub) statusy.push([`umowa wstępna: ${s.kluby[z.przyszlyKlub.klubId]?.nazwa ?? "?"}`, KOL.ostrzezenie]);

  return (
    <View style={{ marginTop: ODST.m, padding: ODST.m, borderRadius: PROM.l, borderWidth: 1, borderColor: akcentA(0.35), backgroundColor: "rgba(255,255,255,0.035)" }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: ODST.s }}>
        <Text style={[TYP.etykieta, { color: KOL.akcent }]} numberOfLines={1}>Transfery i kontrakt</Text>
        <Odznaka tekst={okno.otwarte ? (okno.ostatniDzien ? "ostatni dzień okna" : `okno ${okno.nazwa ?? ""}${okno.dniDoKonca != null ? ` · ${okno.biezace && !okno.ostatniTydzien ? `do ${dataTxt(okno.biezace.do)}: ` : ""}${odm(okno.dniDoKonca, "dzień", "dni", "dni")}` : ""}`) : "okno zamknięte"} kolor={okno.otwarte ? (okno.ostatniTydzien ? KOL.ostrzezenie : KOL.sukces) : KOL.tekst3} puls={okno.ostatniTydzien} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: ODST.xs, marginTop: ODST.s }}>
        {statusy.map(([t, k]) => <Text key={t} style={[TYP.mikro, { color: k, paddingHorizontal: ODST.s, paddingVertical: 3, borderRadius: PROM.pelny, borderWidth: 1, borderColor: KOL.linia }]}>{t}</Text>)}
      </View>

      {prop.map((p) => (
        <View key={p.id} style={{ marginTop: ODST.s, padding: ODST.s, borderRadius: PROM.m, backgroundColor: p.st === "kontra" ? akcentA(0.1) : "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: p.st === "kontra" ? KOL.akcent : KOL.linia }}>
          <Text style={[TYP.maly, { color: KOL.tekst }]}>{p.st === "kontra" ? `↩ ${p.tekst}` : p.typ === "pierwokup" ? `✋ Prawo pierwokupu — wyrównaj ${zl(p.kw)} (zakładka Transfery)` : `⏳ Czekasz na odpowiedź ${s.kluby[p.k]?.nazwa ?? "klubu"} (${({ sprzedaz: "sprzedaż", wypOut: "wypożyczenie", wypIn: "wypożyczenie", wymiana: "wymiana", pierwokup: "pierwokup" })[p.typ]})`}</Text>
          {p.st === "kontra" && <Przyciski>
            <Akcja t="Przyjmij" ikona="✅" wariant="glowny" onPress={() => wynik(przyjmijKontre(s, p.id), "Gotowe — szczegóły w wiadomościach.", p.typ !== "wypIn")} />
            <Akcja t="Odrzuć" ikona="✕" onPress={() => { odrzucPropozycje(s, p.id); odswiez(); }} />
          </Przyciski>}
          {p.st === "czeka" && p.typ !== "pierwokup" && <Pressable onPress={() => { odrzucPropozycje(s, p.id); odswiez(); }} style={{ minHeight: DOTYK, justifyContent: "center" }}><Text style={[TYP.maly, { color: KOL.blad }]}>Wycofaj propozycję</Text></Pressable>}
        </View>
      ))}

      {wlasny && (
        <Przyciski>
          <Akcja t="Sprzedaj" ikona="💰" wariant="glowny" onPress={() => setArk("sprzedaj")} podpis={okno.otwarte ? "wybierz klub" : "tylko w oknie"} />
          <Akcja t="Wypożycz" ikona="🔁" onPress={() => setArk("wypozycz")} podpis="warunki, wykup" />
          <Akcja t={(z.wystawiony ?? 0) > 0 || z.wystawionyWyp ? "Lista (zmień)" : "Lista transferowa"} ikona="🏷" onPress={() => setArk("lista")} podpis="i lista wypożyczeń" />
          <Akcja t="Wymiana" ikona="🔄" onPress={() => setArk("wymiana")} podpis="za zawodnika" />
          <Akcja t="Przedłuż" ikona="✍️" onPress={() => { const b = zlozPrzedluzenie(s, z.id); odswiez(); komunikat(b ?? `📞 Rozpoczęto rozmowy o nowym kontrakcie z ${narzOsoby(z)}${z.agent ? ` (agent: ${z.agent})` : ""}. Oczekiwania jutro — Transfery → Negocjacje.`); }} podpis={latDoKonca(s, z) <= 1 ? "kontrakt się kończy" : "nowa umowa"} />
          <Akcja t="Rozwiąż" ikona="✂️" wariant="niebezpieczny" onPress={() => setArk("rozwiaz")} podpis="umowę" />
          {/* kadryLimity: lista zgłoszeń do rozgrywek */}
          <Akcja t={stanKadryLim(s).wyc.includes(z.id) ? "Zgłoś do gry" : "Wycofaj zgłoszenie"} ikona={stanKadryLim(s).wyc.includes(z.id) ? "📝" : "🚫"} onPress={() => { komunikat(przelaczZgloszenie(s, z.id)); odswiez(); }} podpis="lista do rozgrywek" />
          {maRezerwy(s) && <Akcja t="Do rezerw" ikona="⬇️" onPress={() => potwierdz(`Przesunąć ${imieINazwisko(z)} do drugiego zespołu? Zwolni miejsce w kadrze pierwszej drużyny.`, () => { const b = przesunDoRezerw(s, z.id); odswiez(); komunikat(b ?? `${imieINazwisko(z)} przesunięty do rezerw.`); if (!b) onClose(); }, "Przesuń")} podpis="zwolni miejsce w kadrze" />}
        </Przyciski>
      )}
      {wypozyczonyDoMnie && (
        <Przyciski>
          {z.wykup && <Akcja t={z.wykup.obowiazek ? "Wykup teraz" : "Opcja wykupu"} ikona="🔁" wariant="glowny" podpis={zl(z.wykup.kwota)} onPress={() => { const b = wykupZWypozyczenia(s, z.id); odswiez(); komunikat(b ?? `Wykupiony: ${imieINazwisko(z)} zostaje na stałe.`); }} />}
          <Akcja t="Zakończ wypożyczenie" ikona="↩" onPress={() => potwierdz(`Oddać ${imieINazwisko(z)} wcześniej do ${s.kluby[z.macierzysty!] ? dopKlubu(s.kluby[z.macierzysty!].nazwa) : "klubu macierzystego"}?`, () => { const b = zakonczWypozyczenieTeraz(s, z.id); odswiez(); if (b) komunikat(b); else onClose(); }, "Oddaj")} />
        </Przyciski>
      )}
      {mojNaWypozyczeniu && (
        <Przyciski>
          <Akcja t="Odwołaj z wypożyczenia" ikona="↩" onPress={() => { const b = zakonczWypozyczenieTeraz(s, z.id); odswiez(); if (b) komunikat(b); else onClose(); }} />
        </Przyciski>
      )}
      {!mojKlubowicz && !mojNaWypozyczeniu && (
        <Przyciski>
          <Akcja t="Złóż ofertę" ikona="💼" wariant="glowny" onPress={() => setArk("oferta")} podpis={z.klubId ? (klub?.nazwa ?? "") : "wolny zawodnik"} />
          {z.klubId && !z.macierzysty && <Akcja t="Wypożycz" ikona="🔁" onPress={() => setArk("wypIn")} podpis="do końca sezonu" />}
          {z.klubId && !z.macierzysty && <Akcja t="Wymiana" ikona="🔄" onPress={() => setArk("wymiana")} podpis="+ dopłata" />}
          <Akcja t={obserw ? "Obserwowany" : "Obserwuj"} ikona={obserw ? "⭐" : "☆"} onPress={() => { przelaczObserwowanego(s, z.id); odswiez(); }} podpis={obserw ? "dotknij, by usunąć" : "lista życzeń"} />
          {z.klauzula && z.klubId && <Akcja t="Zapłać odstępne" ikona="💸" podpis={zl(z.klauzula)} wyl={!okno.otwarte} onPress={() => { const b = wykupKlauzula(s, z.id); odswiez(); if (b) komunikat(b); else { komunikat(`Klauzula aktywowana — ${imieINazwisko(z)} dołącza do klubu.`); onClose(); } }} />}
          {odkup && <Akcja t="Odkup" ikona="↩️" podpis={`${zl(odkup.kw ?? 0)} · do ${odkup.doS + 1}`} wyl={!okno.otwarte} onPress={() => potwierdz(`Skorzystać z klauzuli odkupu ${imieINazwisko(z)} za ${zl(odkup.kw ?? 0)}?`, () => { const b = wykonajOdkup(s, z.id); odswiez(); komunikat(b ?? `${imieINazwisko(z)} wraca do klubu.`); }, "Odkup")} />}
        </Przyciski>
      )}
      {!okno.otwarte && (wlasny || (!mojKlubowicz && z.klubId)) && <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.s, fontWeight: "600" }]}>Okno zamknięte{okno.nastepne ? ` — następne od ${okno.nastepne.od.getDate()}.${String(okno.nastepne.od.getMonth() + 1).padStart(2, "0")}` : ""}. Poza oknem podpiszesz tylko wolnego zawodnika.</Text>}

      <NegocjacjeModal s={s} z={ark === "oferta" ? z : null} onClose={zamknij} odswiez={odswiez} />
      {ark === "sprzedaj" && <ArkuszSprzedazy s={s} z={z} onZamknij={zamknij} wynik={wynik} />}
      {ark === "wypozycz" && <ArkuszWypozyczenia s={s} z={z} onZamknij={zamknij} wynik={wynik} />}
      {ark === "wypIn" && <ArkuszWypozyczenia s={s} z={z} doSiebie onZamknij={zamknij} wynik={wynik} />}
      {ark === "lista" && <ArkuszListy s={s} z={z} onZamknij={zamknij} odswiez={odswiez} />}
      {ark === "rozwiaz" && <ArkuszRozwiazania s={s} z={z} onZamknij={zamknij} wynik={wynik} />}
      {ark === "wymiana" && <ArkuszWymiany s={s} z={z} onZamknij={zamknij} wynik={wynik} />}
    </View>
  );
}

type Wynik = (b: string | null, ok: string, zamykaj?: boolean) => void;

// ——— Sprzedaż ———
function ArkuszSprzedazy({ s, z, onZamknij, wynik }: { s: StanGry; z: Zawodnik; onZamknij: () => void; wynik: Wynik }) {
  const chetni = chetniNaZawodnika(s, z.id);
  const amator = z.kontraktTyp === "amator";
  const [wyb, setWyb] = useState<string | null>(chetni[0]?.klub.id ?? null);
  const baza = chetni.find((c) => c.klub.id === wyb)?.kwota ?? sugerowanaCenaSprzedazy(s, z.id);
  const [kwota, setKwota] = useState(zaokr(baza));
  const [ods, setOds] = useState(0); const [raty, setRaty] = useState(1);
  const [odkup, setOdkup] = useState(false); const [pierwokup, setPierwokup] = useState(false);
  const oferty = s.oferty.map((o, i) => ({ o, i })).filter(({ o }) => o.zawodnikId === z.id && (o.typ ?? "kupno") === "kupno");
  const kwOdkupu = zaokr(Math.max(kwota, wartosc(z)) * 1.8);
  return (
    <Okno widoczny onZamknij={onZamknij} nadtytul="Sprzedaż" tytul={imieINazwisko(z)}
      stopka={<Przycisk tekst={wyb ? `Oferta do ${dopKlubu(s.kluby[wyb]?.nazwa ?? "")}` : "Brak chętnych"} ikona="📨" wylaczony={!wyb || !oknoOtwarte(s)} onPress={() => wynik(zaproponujSprzedaz(s, z.id, wyb!, kwota, { ods, raty, odkup: odkup ? kwOdkupu : undefined, pierwokup }), `📨 Propozycja wysłana do ${s.kluby[wyb!]?.nazwa}. Odpowiedź w ciągu 1–2 dni${stanOkna(s).ostatniDzien ? " (ostatni dzień okna — dziś)" : ""}.`)} />}>
      {oferty.length > 0 && <>
        <Etykieta t="Oferty, które już są" />
        {oferty.map(({ o, i }) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, marginTop: ODST.xs }}>
            <Text style={[TYP.maly, { color: KOL.tekst, flex: 1 }]}>{o.zagr ?? s.kluby[o.klubId]?.nazwa}: {zl(o.kwota)}{o.odsprzedazProc ? ` + ${o.odsprzedazProc}%` : ""}</Text>
            <Przycisk tekst="Przyjmij" maly pelny={false} onPress={() => wynik(przyjmijOferteRynku(s, i), `Sprzedano ${bierOsoby(z)}.`, true)} />
          </View>
        ))}
      </>}
      <Etykieta t={`Zainteresowane kluby (${chetni.length})`} />
      {!chetni.length && <Text style={[TYP.maly, { color: KOL.tekst3 }]}>{oknoOtwarte(s) ? "Nikt teraz nie szuka takiego zawodnika — wystaw go na listę transferową, oferty mogą przyjść później." : "Okno zamknięte — kluby wrócą do rozmów w następnym oknie."}</Text>}
      {chetni.map((c) => <WierszKlubu key={c.klub.id} s={s} k={c.klub} akt={wyb === c.klub.id} onPress={() => { setWyb(c.klub.id); setKwota(zaokr(c.kwota)); }} prawy={`~${zl(c.kwota)}`} pod={c.opis} />)}
      <Stepper etyk={amator ? "Kwota za zgodę na odejście (ekwiwalent / porozumienie)" : "Twoja cena"} wart={kwota} set={setKwota} krok={krokDla(kwota)} pod={`Wartość rynkowa ~${zl(zaokr(wartosc(z)))} · im wyższa cena i więcej klauzul, tym mniejsza szansa na zgodę.`} />
      {!amator && <>
        <Etykieta t="% od następnego transferu" />
        <Chipy opcje={[[0, "brak"], [10, "10%"], [15, "15%"], [20, "20%"], [30, "30%"]]} wart={ods} set={setOds} />
        <Etykieta t="Płatność" />
        <Chipy opcje={[[1, "całość"], [2, "2 raty"], [3, "3 raty"]]} wart={raty} set={setRaty} />
        <Etykieta t="Prawa po sprzedaży" />
        <Chipy opcje={[["n", "bez praw"], ["o", `odkup ${zl(kwOdkupu)}`], ["p", "pierwokup"], ["op", "odkup + pierwokup"]]} wart={`${odkup ? "o" : ""}${pierwokup ? "p" : ""}` || "n"} set={(v) => { setOdkup(v.includes("o")); setPierwokup(v.includes("p")); }} />
        <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs, fontWeight: "600" }]}>Odkup: przez 2 sezony możesz go odkupić za ustaloną kwotę. Pierwokup: gdy nowy klub zechce go sprzedać, możesz wyrównać najlepszą ofertę.</Text>
      </>}
    </Okno>
  );
}

// ——— Wypożyczenie (własny → klub, albo cudzy → do Ciebie) ———
function ArkuszWypozyczenia({ s, z, doSiebie, onZamknij, wynik }: { s: StanGry; z: Zawodnik; doSiebie?: boolean; onZamknij: () => void; wynik: Wynik }) {
  const kluby = doSiebie ? [] : klubyDoWypozyczenia(s, z.id);
  const [wyb, setWyb] = useState<string | null>(kluby[0]?.klub.id ?? null);
  const g = !doSiebie && wyb ? gotowoscWypozyczenia(s, z, s.kluby[wyb]) : null;
  const amator = z.kontraktTyp === "amator";
  const [proc, setProc] = useState(doSiebie ? 50 : g?.proc ?? 50);
  const [oplata, setOplata] = useState(doSiebie ? 0 : g?.oplata ?? 0);
  const [wykup, setWykup] = useState<"brak" | "opcja" | "obowiazek">("brak");
  const [kwWykupu, setKwWykupu] = useState(zaokr(Math.max(1000, wartosc(z) * 1.1)));
  const [warunek, setWarunek] = useState<"bez" | "utrzymanie" | "awans" | "mecze">("bez");
  const [gra, setGra] = useState(0); const [kara, setKara] = useState(zaokr(Math.max(2000, wartosc(z) * 0.05)));
  const w: WarunkiWypozyczenia = { proc, oplata, ...(wykup !== "brak" ? { wykup: kwWykupu, obowiazek: wykup === "obowiazek", ...(wykup === "obowiazek" && warunek !== "bez" ? { warunek } : {}) } : {}), ...(gra ? { gra: { proc: gra, kara } } : {}) };
  const pensjaTy = Math.round(z.pensja * (doSiebie ? proc : 100 - proc) / 100);
  const wyslij = () => doSiebie
    ? wynik(zaproponujWypozyczenieDoSiebie(s, z.id, w), `📨 Propozycja wypożyczenia wysłana do ${dopKlubu(s.kluby[z.klubId!]?.nazwa ?? "")}. Odpowiedź w ciągu 1–2 dni.`)
    : wynik(zaproponujWypozyczenie(s, z.id, wyb!, w), `📨 Propozycja wypożyczenia wysłana do ${dopKlubu(s.kluby[wyb!]?.nazwa ?? "")}. Odpowiedź w ciągu 1–2 dni.`);
  return (
    <Okno widoczny onZamknij={onZamknij} nadtytul={doSiebie ? `Wypożyczenie ${zKlubu(s.kluby[z.klubId!]?.nazwa ?? "")}` : "Wypożyczenie do innego klubu"} tytul={imieINazwisko(z)}
      stopka={<Przycisk tekst="Zaproponuj wypożyczenie" ikona="📨" wylaczony={(!doSiebie && !wyb) || !oknoOtwarte(s)} onPress={wyslij} />}>
      <Text style={[TYP.maly, { color: KOL.tekst2 }]}>Do końca sezonu (wraca po rozgrywkach). {doSiebie ? "Klub macierzysty dopłaca resztę pensji." : "Ty dopłacasz to, czego nie pokryje klub wypożyczający."}</Text>
      {!doSiebie && <>
        <Etykieta t={`Kluby chętne (${kluby.length})`} />
        {!kluby.length && <Text style={[TYP.maly, { color: KOL.tekst3 }]}>Żaden klub nie widzi go teraz w swoim składzie.</Text>}
        {kluby.map(({ klub: k, g: gg }) => <WierszKlubu key={k.id} s={s} k={k} akt={wyb === k.id} onPress={() => { setWyb(k.id); setProc(gg.proc); setOplata(gg.oplata); }} prawy={`do ${gg.proc}%`} pod={`pokryje pensję${gg.oplata ? `, opłata do ${zl(gg.oplata)}` : ""}`} />)}
      </>}
      <Etykieta t={doSiebie ? "Ile pensji płacisz Ty" : "Ile pensji płaci klub wypożyczający"} />
      <Chipy opcje={[[0, "0%"], [25, "25%"], [50, "50%"], [75, "75%"], [100, "100%"]]} wart={proc} set={setProc} />
      <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: 4, fontWeight: "600" }]}>Pensja {zlMies(s, z.pensja)} — {doSiebie ? `Ty: ${zlMies(s, pensjaTy)}` : `Ty dopłacasz: ${zlMies(s, pensjaTy)}`}</Text>
      {!amator && <>
        <Stepper etyk={doSiebie ? "Opłata za wypożyczenie (płacisz)" : "Opłata za wypożyczenie (dostajesz)"} wart={oplata} set={setOplata} krok={krokDla(Math.max(oplata, wartosc(z) * 0.1))} />
        <Etykieta t="Wykup" />
        <Chipy opcje={[["brak", "bez wykupu"], ["opcja", "opcja"], ["obowiazek", "obowiązek"]]} wart={wykup} set={setWykup} />
        {wykup !== "brak" && <Stepper etyk="Kwota wykupu" wart={kwWykupu} set={setKwWykupu} krok={krokDla(kwWykupu)} />}
        {wykup === "obowiazek" && <>
          <Etykieta t="Obowiązek wykupu, gdy…" />
          <Chipy opcje={[["bez", "zawsze"], ["utrzymanie", "utrzymanie"], ["awans", "awans"], ["mecze", "połowa meczów"]]} wart={warunek} set={setWarunek} />
          {warunek !== "bez" && <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: 4, fontWeight: "600" }]}>Obowiązek wejdzie w życie {OPIS_WARUNKU[warunek]}; inaczej zostaje opcja.</Text>}
        </>}
      </>}
      <Etykieta t="Klauzula gry (min. % meczów ligowych)" />
      <Chipy opcje={[[0, "brak"], [30, "30%"], [50, "50%"], [70, "70%"]]} wart={gra} set={setGra} />
      {gra > 0 && <Stepper etyk={`Kara, gdy zagra mniej (${doSiebie ? "płacisz Ty" : "płaci wypożyczający"})`} wart={kara} set={setKara} krok={krokDla(kara)} />}
    </Okno>
  );
}

// ——— Lista transferowa / wypożyczeń ———
function ArkuszListy({ s, z, onZamknij, odswiez }: { s: StanGry; z: Zawodnik; onZamknij: () => void; odswiez: () => void }) {
  const [kwota, setKwota] = useState(z.wystawiony ?? sugerowanaCenaSprzedazy(s, z.id));
  const na = (z.wystawiony ?? 0) > 0;
  return (
    <Okno widoczny onZamknij={onZamknij} nadtytul="Lista transferowa" tytul={imieINazwisko(z)}
      stopka={<View style={{ gap: ODST.s }}>
        <Przycisk tekst={na ? "Zmień cenę" : "Wystaw na listę transferową"} ikona="🏷" onPress={() => { const b = naListeTransferowa(s, z.id, kwota); odswiez(); if (b) komunikat(b); else onZamknij(); }} />
        {na && <Przycisk tekst="Zdejmij z listy transferowej" wariant="drugi" onPress={() => { naListeTransferowa(s, z.id, null); odswiez(); onZamknij(); }} />}
        <Przycisk tekst={z.wystawionyWyp ? "Zdejmij z listy wypożyczeń" : "Wystaw na listę wypożyczeń"} ikona="🔁" wariant="drugi" onPress={() => { const b = przelaczWypozyczenie(s, z.id); odswiez(); if (b) komunikat(b); else onZamknij(); }} />
      </View>}>
      <Text style={[TYP.maly, { color: KOL.tekst2 }]}>Zawodnik z listy dostaje oferty od klubów w oknie (także licytacje). Cena powyżej rynkowej zniechęca kupujących; zawodnik na liście może stracić trochę morale.</Text>
      <Stepper etyk="Cena wywoławcza" wart={kwota} set={setKwota} krok={krokDla(kwota)} min={100} pod={`Wartość rynkowa ~${zl(zaokr(wartosc(z)))}`} />
    </Okno>
  );
}

// ——— Rozwiązanie umowy ———
function ArkuszRozwiazania({ s, z, onZamknij, wynik }: { s: StanGry; z: Zawodnik; onZamknij: () => void; wynik: Wynik }) {
  const w = warunkiRozwiazania(s, z.id);
  return (
    <Okno widoczny onZamknij={onZamknij} nadtytul="Rozwiązanie umowy" tytul={imieINazwisko(z)}
      stopka={<View style={{ gap: ODST.s }}>
        {w.zgoda && w.pelna > 0 && <Przycisk tekst={`Za porozumieniem — ${zl(w.porozumienie)}`} ikona="🤝" onPress={() => wynik(rozwiazZaPorozumieniem(s, z.id), `Umowa rozwiązana za porozumieniem stron.`, true)} />}
        <Przycisk tekst={w.pelna > 0 ? `Jednostronnie — ${zl(w.pelna)}` : "Rozwiąż umowę"} wariant="niebezpieczny" onPress={() => potwierdz(`Rozwiązać umowę z ${narzOsoby(z)}? ${w.pelna ? `Odprawa ${zl(w.pelna)}.` : ""} Tej decyzji nie da się cofnąć.`, () => wynik(zwolnijZawodnika(s, z.id), "Umowa rozwiązana — zawodnik jest wolny.", true), "Rozwiąż")} />
      </View>}>
      <Text style={[TYP.tresc, { color: KOL.tekst }]}>{w.opis}</Text>
      {w.pelna > 0 && <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.s }]}>Pozostała część kontraktu (do {dataKontraktu(z.kontraktDo)}): {zl(w.pelna)}. Po rozwiązaniu zawodnik staje się wolny i może podpisać umowę z każdym klubem — także poza oknem.</Text>}
    </Okno>
  );
}

// ——— Wymiana ———
function ArkuszWymiany({ s, z, onZamknij, wynik }: { s: StanGry; z: Zawodnik; onZamknij: () => void; wynik: Wynik }) {
  const moj = s.kluby[s.mojKlub];
  const wlasny = z.klubId === moj.id;
  // kandydaci: dla własnego — zawodnicy klubów ±1 szczebel na tej samej pozycji; dla cudzego — Twoi na tej samej pozycji
  const kand: Zawodnik[] = wlasny
    ? Object.values(s.kluby).filter((k) => k.id !== moj.id && !k.pozaLiga && !k.rezerwaDla && Math.abs(k.poziom - moj.poziom) <= 1).flatMap((k) => k.zawodnicy.map((id) => s.zawodnicy[id]))
      .filter((x) => x && x.poz === z.poz && !x.macierzysty && x.kontraktTyp === z.kontraktTyp && Math.abs(x.umiej - z.umiej) <= 5).sort((a, b) => b.umiej - a.umiej).slice(0, 10)
    : moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && !x.macierzysty && x.poz === z.poz && x.kontraktTyp === z.kontraktTyp).sort((a, b) => b.umiej - a.umiej).slice(0, 10);
  const [wyb, setWyb] = useState<string | null>(kand[0]?.id ?? null);
  const [mojId, ichId] = wlasny ? [z.id, wyb] : [wyb, z.id];
  const bw = mojId && ichId ? bilansWymiany(s, mojId, ichId) : null;
  const [dop, setDop] = useState(bw?.brakuje ?? 0);
  return (
    <Okno widoczny onZamknij={onZamknij} nadtytul="Wymiana zawodników" tytul={imieINazwisko(z)}
      stopka={<Przycisk tekst="Zaproponuj wymianę" ikona="🔄" wylaczony={!mojId || !ichId || !oknoOtwarte(s)} onPress={() => wynik(zaproponujWymiane(s, mojId!, ichId!, dop), "📨 Propozycja wymiany wysłana. Odpowiedź w ciągu 1–2 dni.")} />}>
      <Text style={[TYP.maly, { color: KOL.tekst2 }]}>{wlasny ? "Wybierz zawodnika, którego chcesz w zamian." : "Wybierz swojego zawodnika, którego oddasz."} Obaj zmieniają kluby od razu po zgodzie (w oknie).</Text>
      {!kand.length && <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: ODST.s }]}>Brak zawodników na tej pozycji o podobnym poziomie.</Text>}
      {kand.map((x) => {
        const k = x.klubId ? s.kluby[x.klubId] : undefined;
        return (
          <Pressable key={x.id} onPress={() => { setWyb(x.id); const b = bilansWymiany(s, wlasny ? z.id : x.id, wlasny ? x.id : z.id); setDop(b.brakuje); }} accessibilityRole="button" accessibilityState={{ selected: wyb === x.id }}
            style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, minHeight: 52, padding: ODST.s, marginTop: ODST.xs, borderRadius: PROM.m, borderWidth: 1, borderColor: wyb === x.id ? KOL.akcent : KOL.linia, backgroundColor: wyb === x.id ? akcentA(0.12) : "rgba(255,255,255,0.03)" }}>
            {k ? <Herb klub={k} rozmiar={24} /> : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[TYP.trescMocna, { color: KOL.tekst }]} numberOfLines={1}>{imieINazwisko(x)}</Text>
              <Text style={[TYP.mikro, { color: KOL.tekst3, fontWeight: "600" }]} numberOfLines={1}>{x.pozS ?? x.poz} · {x.wiek} l. · {k?.nazwa ?? ""}</Text>
            </View>
            <Text style={[TYP.liczba, { color: KOL.tekst }]}>{Math.floor(x.umiej)}</Text>
          </Pressable>
        );
      })}
      {bw && <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.s, fontWeight: "600" }]}>Twój zawodnik jest dla nich wart ~{zl(bw.dlaNich)}, za swojego chcą ~{zl(bw.ich)}{bw.brakuje > 0 ? ` — brakuje ok. ${zl(bw.brakuje)}` : " — wymiana bez dopłaty powinna przejść"}.</Text>}
      <Stepper etyk={dop >= 0 ? "Twoja dopłata" : "Ich dopłata"} wart={Math.abs(dop)} set={(n) => setDop(dop < 0 ? -n : n)} krok={krokDla(Math.max(Math.abs(dop), bw?.ich ?? 1000))} />
      <Chipy opcje={[[1, "dopłacam ja"], [-1, "dopłaca klub"]]} wart={dop < 0 ? -1 : 1} set={(v) => setDop(Math.abs(dop) * v)} />
    </Okno>
  );
}
