// Studio strojów 3D — harness okna 360° (pełny podgląd Stroj360 jak w Okno360) na stanie scripts/zdjecie-druzyny/podglad/stan.json.
// Parametry w adresie: ?br=1 (bramkarz), &kol=okragly|V|polo|guzik, &baza=%237b2fd6&dod=%23d9b8f5&wzor=rekaw, &zaw=<indeks zawodnika>,
// &tryb=postac|stroj, &prod=<marka producenta> (fikcyjna, znak na prawej piersi), &betclic=1 (Betclic 3. Liga: śliniak, naszywka ligi na prawym rękawie, herb, producent, sponsorzy — zgłoszenie Wikęd). Budowany przez zrzuty360.mjs (esbuild, react-native-web). Chipy i kadry klikane z Playwrighta.
import { herbKadryUri } from "../../src/engine/generatorReprezentacji/stroje";
import { maskaOchronna3d } from "../../src/ui/three/maska3d";
import { ustawPozeZdjecia } from "../../src/ui/three/zawodnik3d";
import { czapkaBramkarza, ochraniaczeKolan } from "../../src/ui/ubior3d";
import { ochraniaczeLokci } from "../../src/ui/three/wyglad3d2110";
import { createRoot } from "react-dom/client";
import { Text, View } from "react-native";
import stan from "../zdjecie-druzyny/podglad/stan.json";
import { Stroj360 } from "../../src/ui/stroj360/Stroj360";
import { uriNaszywkiLigi, uriSliniakaBetclic, znakLotto } from "../../src/ui/naszywkiWektorowe";
import { uriOdznakiRozgrywek, uriOdznakiTekstowej } from "../../src/ui/odznakaRekawa";
import { uriZnakuOficjalnego } from "../../src/ui/odznakiOficjalne";
import { zrodloZasobuLigi } from "../../src/ui/LogoLigi";
import { ustawWygladOsoby, wygladOsoby } from "../../src/engine/wygladOsoby";
import EK_BIALY from "../../assets/ligi/ekstraklasa_rekaw_bialy.png";
import EK_GRANAT from "../../assets/ligi/ekstraklasa_rekaw_granat.png";
import EK100_BIALY from "../../assets/ligi/ekstraklasa100_rekaw_bialy.png";
import EK100_GRANAT from "../../assets/ligi/ekstraklasa100_rekaw_granat.png";

const q = new URLSearchParams(location.search);
// &ochr=%23161616 — ochraniacze kolan i łokci bramkarza hali na postaci okna (2.2.0; w grze zakłada je scena meczu hali)
if (q.get("ochr")) (window as any).__ochr = () => { const w = (window as any).__stroj360.widok(); let sk: any; w.scena.traverse((o: any) => { if (!sk && o.isSkinnedMesh && o.userData.czesc === "Skora") sk = o; });
  const kosci: any = {}; for (const b of sk.skeleton.bones) kosci[b.name] = b; let korzen = sk; while (korzen.parent && korzen.parent !== w.scena) korzen = korzen.parent;
  const rig: any = { korzen, kosci }; ochraniaczeKolan(rig, q.get("ochr")); ochraniaczeLokci(rig, q.get("ochr"), false); };
// 2.2.0 UBIÓR: poza z ruchu zamrożona w klatce (bieg, strzał, wślizg, przysiad…) — window.__poza("sprint", 0.3); dopasowanie stroju w zgięciu
(window as any).__poza = (klip: string, faza: number) => { const w = (window as any).__stroj360.widok(), p = w.postac; if (!p?.rig?.akcje[klip]) return false;
  p.g.traverse((o: any) => { if (o.isSkinnedMesh && o.__hak) o.onBeforeRender = o.__hak; }); p.rig.rece = undefined; ustawPozeZdjecia(p, klip as any, faza); p.g.traverse((o: any) => { if (o.isSkinnedMesh) { o.__hak ??= o.onBeforeRender; o.onBeforeRender = () => {}; } }); return true; };
// rysunek na żądanie (bez pętli okna — w programowym WebGL jedna klatka 4K to sekundy): kadr na kość, wynik jako JPEG
(window as any).__maska = (rodzaj: string) => rodzaj.startsWith("#") ? (czapkaBramkarza((window as any).__stroj360.widok().postac.rig, rodzaj), true) : maskaOchronna3d((window as any).__stroj360.widok().postac.rig, rodzaj ? { rodzaj: rodzaj as any } : null);
(window as any).__kadr = (kat: number, kosc: string, zoom: number) => { const w = (window as any).__stroj360.widok(), r = (window as any).__r, o = w.obrotnica, b = w.postac.rig.korzen.getObjectByName(kosc); w.widoczny = false; o.updateMatrixWorld(true);
  const t = o.worldToLocal(b.getWorldPosition(w.tgt.clone())).applyAxisAngle(w.tgt.clone().set(0, 1, 0), kat); w.cel = null; w.v = 0; w.kat = kat; w.zoom = zoom; w.pochyl = 0.08; w.cy = t.y; w.tgt.copy(t); w.rysuj(r); return r.domElement.toDataURL("image/jpeg", 0.92); };
{ const t = setInterval(() => { const w = (window as any).__stroj360?.widok?.(); if (!w || w.__lap) return; w.__lap = 1; clearInterval(t); const rys = w.rysuj; w.rysuj = (r: any) => { (window as any).__r = r; rys.call(w, r); }; }, 20); }
const s: any = (stan as any).stan;
const klub = s.kluby[s.mojKlub];
const kadra = (klub.zawodnicy ?? []).map((id: string) => s.zawodnicy[id]).filter(Boolean);
const br = q.get("br") === "1";
const lista = kadra.filter((z: any) => (z.poz === "BR") === br);
const zaw0 = lista[+(q.get("zaw") ?? "0") % Math.max(1, lista.length)];
// &sk=0..7 — karnacja zawodnika (cechy twarzy: 0 jasna … 7 bardzo ciemna) — pomiar jednolitej skóry (skora360.mjs)
const zaw1 = q.get("sk") != null && zaw0 ? { ...zaw0, twarz: { ...(zaw0.twarz ?? {}), skora: +q.get("sk")! } } : zaw0;
// &waga=98&wzrost=178 — budowa zawodnika (1.6.4: masywni gracze niższych lig — dłonie przy szerokich biodrach, dlonie360.mjs)
const zaw2 = zaw1 && (q.get("waga") || q.get("wzrost")) ? { ...zaw1, ...(q.get("waga") ? { waga: +q.get("waga")! } : {}), ...(q.get("wzrost") ? { wzrost: +q.get("wzrost")! } : {}) } : zaw1;
// &kraj=Japonia&dna=123&opw=1|2 — kraj i DNA zawodnika, opaska na włosy z kreatora (1 frotka, 2 opaska; zgłoszenie: Kobayashi, kropki na skroni)
const zaw = zaw2 && (q.get("kraj") || q.get("dna")) ? { ...zaw2, ...(q.get("kraj") ? { kraj: q.get("kraj") } : {}), ...(q.get("dna") ? { dna: +q.get("dna")! } : {}) } : zaw2;
if (zaw && q.get("opw")) ustawWygladOsoby(zaw.dna, { wersja: 1, ...(wygladOsoby(zaw.dna) ?? {}), v: { ...(wygladOsoby(zaw.dna)?.v ?? {}), opaskaWlosy: +q.get("opw")! } } as any);
if (zaw && q.get("wyg")) ustawWygladOsoby(zaw.dna, { wersja: 1, ...(wygladOsoby(zaw.dna) ?? {}), v: { ...(wygladOsoby(zaw.dna)?.v ?? {}), sprzetWer: 2, ...JSON.parse(q.get("wyg")!) } } as any); // &wyg={"tejpy":3,"ochraniacze":2} — pola kreatora wyglądu
const kit = (window as any).__kit ?? { baza: q.get("baza") ?? "#7b2fd6", dodatek: q.get("dod") ?? "#d9b8f5", wzor: q.get("wzor") ?? "rekaw", spodenki: q.get("spod") ?? undefined, getry: q.get("getry") ?? undefined, kolnierz: q.get("kol") ?? undefined };
const H = window.innerHeight, W = window.innerWidth;
// Betclic 3. Liga (zgłoszenie: Wikęd Luzino, komplet wyjazdowy): śliniak + naszywka ligi + herb + producent + sponsorzy (fikcyjni)
const betclic = q.get("betclic") === "1";
const herbSvg = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><path d="M6 6h88v56c0 30-22 46-44 54C28 108 6 92 6 62z" fill="#d4213d" stroke="#ffffff" stroke-width="6"/><rect x="30" y="34" width="40" height="40" fill="#2e9e4a"/></svg>');
const liga = q.get("liga") ?? "l3"; // l1/l2/l3 = Betclic 1./2./3. Liga, ekstra = PKO BP Ekstraklasa, lm/le = puchary UEFA, repr = reprezentacja (&mecz=elMs|tow, &gw=gwiazdki)
const bez = { obwodka: "transparent", promien: 0 }, odz = (wzor: string, extra: any = {}) => ({ ...uriOdznakiRozgrywek({ typ: "odznaka", wzor, ...extra } as any), ...bez, pole: true });
const respect = { ...uriOdznakiTekstowej("RESPECT", "#ffffff", "#0b1d4f"), obwodka: "#0b1d4f", promien: 2 };
const repr = liga === "repr", uefa = liga === "lm" || liga === "le", meczR = q.get("mecz") ?? "elMs", gw = +(q.get("gw") ?? "0");
// 1.6.6: ekstra = naszywka PKO BP Ekstraklasy jak w grze (bez tła, warianty biały/granat wg rękawa — naszywkiObraz.naszywkaProjektu);
// pp / sp = logo STS PP / Superpucharu (odznakiOficjalne) na prawym rękawie i z przodu; l4 = znak ZPN (Kujawsko-Pomorski, IV liga)
const ofic = (wzor: string) => ({ ...uriZnakuOficjalnego({ typ: "odznaka", wzor } as any)!, ...bez, pole: true });
const zasob = (k: string) => { const z = zrodloZasobuLigi(k as any); return { uri: String(z.src), prop: z.prop, ...bez }; };
const sts = liga === "pp" || liga === "sp", uefa2 = uefa || liga === "lk";
const prawy = repr ? (meczR === "tow" ? [] : [odz(q.get("odz") ?? "elMs")]) : uefa2 ? [q.get("debiut") === "1" ? { ...uriZnakuOficjalnego({ typ: "odznaka", wzor: "lm", debiut: true } as any)!, ...bez, pole: true } : odz(liga), ofic("uefaFundacja")] : sts ? [ofic(liga === "pp" ? "pp" : "superpuchar")] : liga === "l4" ? [zasob("l4Kp")]
  : liga === "ekstra" ? [{ uri: EK_BIALY, prop: 1.795, ...bez, warianty: [{ kolor: "#ffffff", uri: EK_BIALY }, { kolor: "#0e1d45", uri: EK_GRANAT }] }]
  : liga === "ekstra100" ? [{ uri: EK100_BIALY, prop: 1.675, ...bez, warianty: [{ kolor: "#ffffff", uri: EK100_BIALY }, { kolor: "#0e1d45", uri: EK100_GRANAT }] }] // 1.6.6: 100. sezon (2026/27)
  : [{ ...uriNaszywkiLigi(liga as "l1"), ...bez, pole: true }];
const extra: any = betclic ? { herb: q.get("herbKadr") === "1" ? herbKadryUri() : herbSvg, // &herbKadr=1 — herb z koszulki reprezentacji Polski (G60, sesja 7)
  sponsorzy: { producent: q.get("prod") ?? "Zefirek Sport", ...(repr ? {} : { piers: q.get("piers") ?? "Kamionylan Ogrody", rekaw: q.get("rekaw") ?? "Pizzeria Stolarnia" }) },
  naszywki: { prawy, lewy: repr && meczR !== "tow" ? [respect] : [], nadHerbem: q.get("final") ? [{ ...uriOdznakiTekstowej(q.get("final")!, "transparent", "#c9a227"), ...bez, pole: true, id: "uefa:final" }] : gw ? [odz("gwiazdki", { liczba: gw })] : [], ...(/^ekstra/.test(liga) ? { sliniak: znakLotto() } : /^l[123]$/.test(liga) ? { sliniak: { ...uriSliniakaBetclic(), ...bez, pole: true } } : sts ? { sliniak: ofic(liga === "pp" ? "pp" : "superpuchar") } : {}),
    piersMaxCm2: repr ? 0 : uefa2 ? 200 : 350, numerPrzod: repr } } : {};

// G41: opaska kapitana z gry (scripts/opaska-kapitana/render3d.mjs: window.__kap = strojMeczu(…).opaski(true).kapitan, obrazy jako data URI)
const kapW = (window as any).__kap; if (kapW) extra.opaski = { kapitan: kapW };
if ((window as any).__stroj) Object.assign(extra, (window as any).__stroj); // 2.2.0: herb, naszywki i sponsorzy z gry (scripts/opaska-kapitana/scenariusze.ts)
function Strona() {
  return (
    <View style={{ flex: 1, backgroundColor: "rgba(3,6,10,0.94)", padding: 10 }}>
      <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800", marginBottom: 8 }} numberOfLines={1}>{zaw?.nazwisko ?? "Zawodnik"} — stroje 360°</Text>
      <Stroj360 pelny szer={W - 20} wys={Math.max(240, H - 20 - 30 - (W < 420 ? 190 : 150))} komplety={[{ etykieta: br ? "Bramkarski 1" : "Domowy", kit, bramkarz: br, numer: br ? 12 : 8 }]}
        zawodnik={zaw} nazwisko={zaw?.nazwisko} poziom={q.get("poziom") ? +q.get("poziom")! : klub.poziom} tryb={(q.get("tryb") as any) ?? "postac"} tytul="Stroje" {...(q.get("stopy") ? { stopy: JSON.parse(q.get("stopy")!) } : {})} {...(q.get("pog") ? { pogoda: q.get("pog") as any } : {})} {...(q.get("get") ? { getry: q.get("get") as any } : {})} {...(q.get("rek") ? { rekaw: q.get("rek") as any } : {})} {...extra} />
    </View>
  );
}
// &zwloka=6000 — okno 360° otwierane po chwili (jak w grze: model i pamięci podręczne postaci wczytane w tle po starcie) — pomiar pierwszego otwarcia
if (q.get("zwloka")) import("../../src/ui/three/pilkarzModel"); // moduł z wczytaniem w tle (w grze ładuje go paczka startowa)
setTimeout(() => createRoot(document.getElementById("root")!).render(<Strona />), +(q.get("zwloka") ?? 0));
