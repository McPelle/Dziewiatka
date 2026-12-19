import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { druzynaPrasy, prasaDruzyny, socialDruzyny, type Artykul } from "../engine/zywySwiat";
import type { StanGry } from "../engine/types";
import { felietonTygodnia, zapowiedzMeczu } from "../engine/generatorZywegoSwiata/prasa";
import { coDzisWaznePodsumowanie } from "../engine/generatorZywegoSwiata/dzisiaj";
import { godzinaMeczuRealna } from "../engine/generatorZywegoSwiata/godziny";
import { dzisiaj as dzisiajPlan } from "../engine/dzien";
import { K, st } from "./styl";
import { M } from "./motyw";
import { odm, odmSlowo } from "../engine/losuj";

const RODZAJ: Record<string, string> = { relacja: "Relacja", zapowiedz: "Zapowiedź", felieton: "Felieton" };
/** Jeden artykuł: redakcja i autor, tytuł, lead, po dotknięciu — cały tekst. */
function ArtykulWiersz({ a, pierwszy }: { a: Artykul; pierwszy: boolean }) {
  const [otw, setOtw] = useState(false);
  const wiecej = !!a.tresc?.length;
  return (
    <Pressable disabled={!wiecej} onPress={() => setOtw((x) => !x)} style={{ paddingVertical: 7, borderTopWidth: pierwszy ? 0 : 1, borderTopColor: K.linia }}>
      <Text style={[st.maly, { color: M.akcent, fontWeight: "800" }]}>
        {a.rodzaj ? `${RODZAJ[a.rodzaj]} · ` : ""}{a.gazeta}{a.rodzaj === "relacja" || !a.rodzaj ? ` · kolejka ${a.kolejka + 1}` : ""}{a.ocena ? ` · ocena drużyny ${a.ocena}/10` : ""}
      </Text>
      <Text style={[st.tekst, { fontWeight: "900", fontSize: 15, marginTop: 2 }]}>{a.tytul}</Text>
      <Text style={[st.maly, { marginTop: 2 }]}>{a.lead}</Text>
      {otw && a.tresc?.map((p, i) => <Text key={i} style={[st.tekst, { fontSize: 13.5, marginTop: 4, lineHeight: 19 }]}>{p}</Text>)}
      {(a.autor || wiecej) && <Text style={[st.maly, { marginTop: 3, color: K.szary, fontStyle: "italic" }]}>{a.autor ? `${a.autor}` : ""}{wiecej ? `${a.autor ? " · " : ""}${otw ? "zwiń ▲" : "czytaj dalej ▼"}` : ""}</Text>}
    </Pressable>
  );
}

/** Lokalna prasa (zapowiedź, felieton, relacje) i media społecznościowe kibiców. */
export function PrasaKibice({ s }: { s: StanGry }) {
  // 2.1.12: prasa i kibice o drużynie gracza — kariera zawodnika w akademii widzi swoją drużynę juniorów, nie seniorów
  const prasa = prasaDruzyny(s), social = socialDruzyny(s), junior = !!druzynaPrasy(s);
  const biezace = useMemo(() => {
    const out: Artykul[] = [];
    if (junior) return out; // zapowiedź i felieton dotyczą seniorów klubu
    try {
      const k = s.kluby[s.mojKlub]; const lg = s.ligi[(k?.poziom ?? 1) - 1];
      const para = lg?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
      let godz: string | undefined;
      if (para && !s.okres) { const d = dzisiajPlan(s); const dm = new Date(d.data); godz = godzinaMeczuRealna(s, para[0], s.kolejka, dm).godz; }
      const z = zapowiedzMeczu(s, { godz }); if (z && !s.okres) out.push(z);
      const f = felietonTygodnia(s); if (f) out.push(f);
    } catch { /* prasa milczy */ }
    return out;
  }, [s, s.sezon, s.kolejka, s.dzien, junior]); // eslint-disable-line react-hooks/exhaustive-deps
  const lista = [...biezace, ...prasa.slice(0, 6)];
  return (
    <View style={[st.karta, { marginTop: 10 }]}>
      <Text style={st.naglowek}>📰 Prasa</Text>
      {lista.length === 0 ? <Text style={st.maly}>Pierwszy artykuł po najbliższym meczu.</Text> : lista.map((a, i) => <ArtykulWiersz key={`${a.rodzaj ?? "a"}-${a.sezon}-${a.kolejka}-${i}`} a={a} pierwszy={i === 0} />)}
      <Text style={[st.naglowek, { marginTop: 12 }]}>💬 Kibice w sieci</Text>
      {social.length === 0 ? <Text style={st.maly}>Kibice odezwą się po meczu.</Text> : social.slice(0, 8).map((w, i) => (
        <View key={i} style={{ paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <Text style={[st.maly, { fontWeight: "800", color: K.niebieski }]}>@{w.autor}</Text>
          <Text style={[st.tekst, { fontSize: 13.5 }]}>{w.tekst} <Text style={st.maly}>  ❤️ {w.serca}</Text></Text>
        </View>))}
    </View>
  );
}

/** „Co dziś ważne” — sprawy czekające na decyzję trenera, w jednym miejscu. */
export function CoDzisWazne({ s, onPrzejdz }: { s: StanGry; onPrzejdz?: (gdzie: "transfery" | "sklad" | "klub") => void }) {
  const k = s.kluby[s.mojKlub];
  const wpisy: { ikona: string; tekst: string; gdzie?: "transfery" | "sklad" | "klub"; pilne?: boolean }[] = [];
  const czeka = (s.negocjacje ?? []).filter((n) => n.odpowiedz > (s.licznikDni ?? 0) + 1e6 && n.etap !== "zakonczona" && n.etap !== "zerwana");
  if (czeka.length) wpisy.push({ ikona: "📨", tekst: `Negocjacje czekają na Twoją decyzję: ${czeka.length}`, gdzie: "transfery", pilne: true });
  if (s.oferty?.length) wpisy.push({ ikona: "💰", tekst: `Oferty za Twoich zawodników: ${s.oferty.length}`, gdzie: "transfery", pilne: true });
  const kontuzje = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja > 0);
  if (kontuzje.length) wpisy.push({ ikona: "🚑", tekst: `Kontuzjowani: ${kontuzje.map((z) => `${z.nazwisko} (${z.kontuzja} kol.)`).join(", ")}`, gdzie: "sklad" });
  const zaw = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.zawieszenie > 0);
  if (zaw.length) wpisy.push({ ikona: "⛔", tekst: `Zawieszeni: ${zaw.map((z) => z.nazwisko).join(", ")}`, gdzie: "sklad" });
  const kartki = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kartki % 4 === 3);
  if (kartki.length) wpisy.push({ ikona: "🟨", tekst: `Jedna żółta do pauzy: ${kartki.map((z) => z.nazwisko).join(", ")}`, gdzie: "sklad" });
  const wygasa = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontraktDo <= s.sezon && z.kontraktTyp !== "amator");
  if (wygasa.length) wpisy.push({ ikona: "📝", tekst: `Kontrakty kończą się po sezonie: ${wygasa.length} (np. ${wygasa.slice(0, 3).map((z) => z.nazwisko).join(", ")})`, gdzie: "transfery" });
  const chceOdejsc = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.prosiOTransfer);
  if (chceOdejsc.length) wpisy.push({ ikona: "✈", tekst: `Chcą odejść: ${chceOdejsc.map((z) => z.nazwisko).join(", ")} — porozmawiaj z nimi`, gdzie: "sklad" });
  const niezadowoleni = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.morale < 40);
  if (niezadowoleni.length) wpisy.push({ ikona: "😠", tekst: `Niskie morale: ${niezadowoleni.slice(0, 4).map((z) => z.nazwisko).join(", ")}`, gdzie: "sklad" });
  for (const b of s.budowy ?? []) wpisy.push({ ikona: "🏗", tekst: `${b.nazwa}: ${((n) => `${odmSlowo(n, "został", "zostały", "zostało")} ${odm(n, "dzień", "dni", "dni")}`)(Math.max(0, b.dniRazem + b.opoznienie - b.dniMinelo))}`, gdzie: "klub" });
  if (s.przetarg) wpisy.push({ ikona: "📑", tekst: `Otwarty przetarg: ${s.przetarg.nazwa} — wybierz firmę`, gdzie: "klub", pilne: true });
  if (k.kasa < 0) wpisy.push({ ikona: "⚠️", tekst: `Ujemne saldo klubu — zarząd się niecierpliwi`, pilne: true });
  if (s.taktyka.sklad.length < 11) wpisy.push({ ikona: "👕", tekst: `Skład niekompletny (${s.taktyka.sklad.length}/11)`, gdzie: "sklad", pilne: true });
  // podsumowanie dnia (generator żywego świata): data, pora roku, mecz i wyjazd, pogoda, urodziny, nieobecni, prasa
  let dzis: ReturnType<typeof coDzisWaznePodsumowanie> = null;
  try { dzis = coDzisWaznePodsumowanie(s); } catch { dzis = null; }
  if (dzis) { const pilneDnia = dzis.wpisy.filter((w) => w.pilne); wpisy.unshift(...pilneDnia); wpisy.push(...dzis.wpisy.filter((w) => !w.pilne)); }
  if (!wpisy.length && !dzis) return null;
  return (
    <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
      <Text style={st.naglowek}>📌 Co dziś ważne</Text>
      {dzis && <Text style={[st.maly, { color: K.szary, marginBottom: 2 }]}>{dzis.naglowek} · wschód {dzis.pora.wschod}, zachód {dzis.pora.zachod}</Text>}
      {dzis && <Text style={[st.maly, { marginBottom: 4 }]}>{dzis.pora.opis}</Text>}
      {wpisy.slice(0, 12).map((w, i) => (
        <Pressable key={i} disabled={!w.gdzie || !onPrzejdz} onPress={() => w.gdzie && onPrzejdz?.(w.gdzie)} style={{ paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <Text style={[st.tekst, { fontSize: 13.5, color: w.pilne ? M.akcent : K.tekst }]}>{w.ikona} {w.tekst}{w.gdzie && onPrzejdz ? <Text style={{ color: K.szary }}>  ›</Text> : null}</Text>
        </Pressable>))}
    </View>
  );
}
