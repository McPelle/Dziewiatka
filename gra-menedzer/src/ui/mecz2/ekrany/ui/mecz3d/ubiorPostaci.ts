// KOPIA dla nowego meczu — powstaje z src/ui/mecz3d/ubiorPostaci.ts (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// 2.1.24 [postac] (sesja 5): ubiór z generatora ubioru w NOWEJ scenie meczu (MeczGrany3D, właściciel: sesja 4) — przez haki
// sesji 4 (mecz3d/haki.ts), bez edycji sceny. Zasada gracza: podłączamy gotowe — ta sama ścieżka co stara scena (three/Mecz3D:
// pogodaUbioruMeczu → warunkiUbioru → ubiorZawodnika → opcjeModeluUbioru przed budową, warstwyPoUtworzeniu po budowie): długi
// rękaw, termo, lajkry, skarpety i getry (opuszczone, ochraniacze z opaską/taśmą), buty i korki z umowy i murawy, czapka,
// spodnie i ochraniacze bramkarza, ubiór wg pogody, organizatora (UEFA: skarpety w kolorze getrów) i nawyków osoby.
// Koszt: obliczenia na postać przy tworzeniu (bez pracy co klatkę); warunki i organizator raz na mecz (pamięć WeakMap po meczu).
// Hala i plaża: strój dyscypliny ze sceny wygrywa (plaża boso, podeszwa halowa) — scena scala opcje po haku.
// Hak nie woła rnd() silnika (generator ubioru jest deterministyczny z id osoby i klucza meczu); błąd nie zatrzymuje meczu.
import { zKrokami, pora, oddechKroku } from "../../../silnik/obraz/szybkieWczytanie";
import { skompresuj } from "../../../../jakosc4k/kompresjaNaKarcie";
import { dnaOsoby } from "../../../../../engine/dna";
import { oddajPoMeczu } from "../../../silnik/obraz/koniecSceny";
import { sedziaNaZywo } from "../../../../../engine/generatorSedziow/obsada";
import { budowaSedziego } from "../../../../../engine/budowaGra";
import { planSprzetu, sprzetSedziego3d, sprzetSedziego3dKroki } from "../../../../three/sprzetSedziego3d";
import { ustawStanStroju } from "../../../../three/zasoby/tkaniny";
import { czystyKomplet, kontaktZPodlozem, krwawi, poOpatrzeniu, potOsoby, potWlosow, przygotujCialo, sladyZWczesniej, ustawPot, zmieniaWPrzerwie } from "../../../../zabrudzenia3d";
import type { Postac } from "../../../../three/zawodnik3d";
import { zarejestrujHakOpcjiPostaci, zarejestrujHakPostaci, zarejestrujHakZdarzen, zarejestrujHakFazy, zarejestrujHakOtoczenia, zarejestrujHakOpcjiSedziego, zarejestrujHakSedziego, type FazaMeczu, type KontekstPostaci, type KontekstSedziego, type OpcjePostaci } from "../../../../mecz3d/haki";
import { rejestrujKlubSprzetu } from "../../../../../engine/generatorKorkow";
import { numeryMeczowe } from "../../../../../engine/kompletMeczowy/nadruki";
import { napisNaKoszulce } from "../../../../../engine/napisKoszulki";
import { krojNaKoszulce } from "../../../../../engine/wygladDodatki";
import { dzisiaj as dzisiajUrazu } from "../../../../../engine/urazy";
import { maskaZawodnika, ubiorZawodnika, type Ubior, type WarunkiUbioru } from "../../../../../engine/generatorUbioru";
import { wybraneStopyFP } from "../../../../../engine/futsalPlaza/stroje";
import { organizatorUbioru, warunkiUbioru, strojUbioru, opcjeModeluUbioru, warstwyPoUtworzeniu, warstwyPoUtworzeniuKroki, nalozWierzch, zdejmijWierzch, opcjeSedziego3d, warstwySedziego, piasekNaPostaci, mokreSkarpety, opaskiStop3d, opatrunekNaGlowe } from "../../../../ubior3d";
import { koszulkaZapasowa3d } from "../../../../three/pilkarzModel";
import { kolorTasmyNumeru } from "../../../../../engine/generatorUbioru";
import { pogodaUbioruMeczu } from "../../../../three/pogodaSwiatlo/plan";
import { producentKlubu } from "../../../../../engine/generatorReklamStroju/sponsorzyKlubu";
import { rozgrywkiMeczu } from "../../../../../engine/generatorNaszywek/rozgrywki";
import * as THREE from "three";
import { strojMeczu } from "../../../../naszywkiObraz";
import { debiutuje, derbyMeczu, naszywkiDebiutu, sponsorzyNaMecz, zalobaMeczu } from "../../../../mecz3d/realiaMeczu";
import { napisyProjektu } from "../../../../three/nadrukKoszulki"; // 2.3.0
import { malujProjekt, malujRekawy, projektZOpcji, wlaczRekawy } from "../../../../three/wzorStroju";
import type { ProjektTekstura } from "../../../../three/pilkarzModel";
import { bajtyTekstury, parametryAktywne } from "../../../../jakosc4k/profil";
import { anizotropia4k, zarejestrujTeksture, zrodlo4k } from "../../../../jakosc4k/tekstury3d";
import { bokiKompletu } from "../../../../jakosc4k/pamiecKarty";
import { uriHerbu } from "../../../../Herb";
import { dzisiaj } from "../../../../../engine/dzien";
import { TEMP_HALI } from "../../../../../engine/generatorUbioru/wspolne";
import { pogodaZapasowaMeczu, zimnoNaMeczu } from "../../../../three/strojSedziego3d";

type Mecz = KontekstPostaci["m"];
/** 2.2.0: komplet osoby na boisku — od której minuty go nosi i dane do potu (zabrudzenia3d). */
interface KompletOsoby { /** minuta wejścia na boisko — włosy schną inaczej niż koszulka zmieniona w przerwie */ wszedl: number; odMin: number; dna: number; bramkarz: boolean; temp: number; dlugosc: number; rodzaj: "trawa" | "bloto" | "piasek" | null }
interface PamiecMeczu { komplety?: Map<Postac, KompletOsoby>; startMin?: number;  warunki?: WarunkiUbioru; producent: [string | undefined, string | undefined]; ubiory: Map<string, Ubior>;
  /** 2.2.0: postacie plaży (piasek na skórze i stroju) */ plaza?: Set<Postac>;
  /** 2.2.0: zawodnicy z założonym opatrunkiem i zapasową koszulką */ opatrzeni?: Set<string>; /** krwawią, jeszcze w drodze za linię */ krwawia?: Set<string>;
  /** postacie meczu (brud, błoto, mokry strój — jak stara scena Mecz3D.stanStrojow), pogoda z kontekstu */ postacie: Set<Postac>; pogoda?: string;
  /** 2.1.24: dresy na wyjście — kontekst postaci (barwy, bramkarz, lekka) i czy bluza jest założona */ wyjscie: Map<Postac, KontekstPostaci>; wBluzach?: boolean;
  /** projekt kompletu 11 × 11 (sponsorzy, herb, naszywki rozgrywek) — jedna tekstura tułowia + rękawów na drużynę i bramkarza */
  projekty: Map<string, { pt: ProjektTekstura; rekawy: THREE.Texture } | null>; strojSd?: [ReturnType<typeof strojMeczu> | null, ReturnType<typeof strojMeczu> | null];
  /** 2.1.26: numery wg protokołu na drużynę (null — numery z kadry) */ numery?: [Map<string, number> | null | undefined, Map<string, number> | null | undefined] }
const pamiec = new WeakMap<object, PamiecMeczu>();

const klubyMeczu = (m: Mecz): [string, string] => [m.dom.klubId, m.gosc.klubId];

function pamiecMeczu(k: KontekstPostaci): PamiecMeczu {
  let p = pamiec.get(k.m);
  if (!p) {
    const [d, g] = klubyMeczu(k.m);
    p = { producent: [producentKlubu(k.s, k.s.kluby[d]), producentKlubu(k.s, k.s.kluby[g])], ubiory: new Map(), projekty: new Map(), postacie: new Set(), wyjscie: new Map(), pogoda: k.pogoda };
    pamiec.set(k.m, p); const q = p; (p as unknown as { clear(): void }).clear = () => { q.postacie.clear(); q.wyjscie.clear(); q.komplety?.clear(); q.plaza?.clear(); q.projekty.clear(); };
  }
  oddajPoMeczu(p as unknown as { clear(): void }); return p;
}

/** Warunki ubioru meczu (raz na mecz): pogoda z planu pogody stadionu gospodarza (jak stara scena), organizator z rozgrywek meczu. */
function warunkiMeczu(k: KontekstPostaci, p: PamiecMeczu, bezPamieci = false): WarunkiUbioru {
  if (p.warunki) return p.warunki;
  const [d, g] = klubyMeczu(k.m), kd = k.s.kluby[d];
  let pog: Parameters<typeof warunkiUbioru>[0];
  // Poprawka w obszarze ubioru postaci (właściciel: sesja 5) — 2.1.27 (G58, sesja 3): plaża — temperatura dnia meczu z silnika plaży
  // (KontekstPostaci.temp: temperaturaPlazy z terminu) zamiast zapasu miesiąca (16 °C); klubu plaży nie ma w planie pogody 11 × 11
  if (k.temp != null) pog = { temp: k.temp, opad: null };
  // 2.2.0: hala bez terminu w plenerze — ubiór wg temperatury POD DACHEM, nie wg miesiąca na dworze (dotąd zimą rękawiczki i termo na parkiecie).
  // MODEL: TEMP_HALI (brak liczby w Futsal Laws of the Game 2025-26); mecz hali poznaje się po kluczu drużyny mostu (mostFP: „fp|…”), też dla sędziów
  else if (d.startsWith("fp|")) pog = { temp: TEMP_HALI, opad: null };
  else try { if (kd && k.data) pog = pogodaUbioruMeczu(k.s, kd, k.data, k.godz, k.pogoda as never); } catch { pog = undefined; }
  if (k.temp != null && k.temp >= 26 && pog) pog.slonceNisko = true; // 2.2.0 (X88): upalny, słoneczny dzień na plaży — część bramkarzy w czapce z daszkiem (Beach Soccer Laws, Law 4: czapka bramkarza dozwolona; próg 26 °C — MODEL)
  let roz: Parameters<typeof organizatorUbioru>[0];
  try { roz = rozgrywkiMeczu(k.s, k.m as never, d); } catch { roz = undefined; } // te same rozgrywki co naszywki meczu (strojMeczu → naszywkaMeczu)
  // zapas bez planu pogody (gra nie podaje scenie daty): miesiąc z DATY GRY (dawniej z zegara komputera), ta sama reguła co sędziowie
  let dataGry: Date; try { dataGry = k.data ?? dzisiaj(k.s).data; } catch { dataGry = new Date(); }
  const w = warunkiUbioru(pog, organizatorUbioru(roz), `${d}-${g}`, pogodaZapasowaMeczu(dataGry.getMonth() + 1, k.pogoda));
  if (k.temp == null && d.startsWith("fp|")) w.hala = true;
  if (!bezPamieci) p.warunki = w;
  return w;
}

/** Ubiór zawodnika w tym meczu (ten sam obiekt dla opcji przed budową i warstw po budowie). */
export function ubiorPostaciMeczu(k: KontekstPostaci, o: { /** 2.1.26 [stroje] (G9, ławka rezerwowych — otoczenie sceny budowane
  *  przed zawodnikami i bez godziny meczu): bez zapisu warunków i ubioru w pamięci meczu, żeby nie zmienić ubioru z boiska */ bezPamieci?: boolean } = {}): Ubior | undefined {
  const p = pamiecMeczu(k);
  const juz = p.ubiory.get(k.id); if (juz) return juz;
  const z = k.zawodnik ?? k.s.zawodnicy[k.id];
  if (k.bramkarz && z?.klubId) { try { rejestrujKlubSprzetu(k.s, z.klubId, k.data); } catch { /* bez rejestru klubu — para z DNA */ } } // ta sama para co na karcie „Sprzęt”
  const ub = ubiorZawodnika({ id: k.id, wiek: z?.wiek, dna: z?.dna, wzrost: z?.wzrost, imie: z?.imie, nazwisko: z?.nazwisko, numer: z?.numer, kraj: z?.kraj },
    warunkiMeczu(k, p, o.bezPamieci), strojUbioru({ baza: k.kit.baza, dodatek: k.kit.dodatek, wzor: k.kit.wzor, spodenki: k.kit.spodenki, getry: k.kit.getry }, p.producent[k.sd]),
    k.bramkarz ? "bramkarz" : "pole");
  try { ub.maska = maskaZawodnika(z, dzisiajUrazu(k.s)); } catch { /* bez maski */ } // 2.2.0: maska ochronna po złamaniu nosa
  if (!o.bezPamieci) p.ubiory.set(k.id, ub);
  return ub;
}

/** Strój meczu obu drużyn (naszywki, reklamy, nadruki wg rozgrywek) — raz na mecz. */
function strojeSd(k: KontekstPostaci, p: PamiecMeczu): NonNullable<PamiecMeczu["strojSd"]> {
  if (!p.strojSd) {
    const [d, g] = klubyMeczu(k.m), derby = derbyMeczu(k.s, k.m), zaloba = zalobaMeczu(k.s, k.m); // 2.2.0: derby i żałoba jak stara scena
    const sm = (id: string, uSiebie: boolean) => { try { return strojMeczu(k.s, k.m as never, id, { uSiebie, data: k.data, derby, zaloba }); } catch { return null; } };
    p.strojSd = [sm(d, true), sm(g, false)];
  }
  return p.strojSd;
}
/** 2.1.26 [stroje] (nicNieGinie: „numery wg protokołu, napis i krój nad numerem”) — jak stara scena Mecz3D: numer meczowy wg
 *  zasad drużyny (stałe z kadry / meczowe 1–18 wg protokołu w ligach ZPN), napis nad numerem wybrany przez zawodnika (przepisy
 *  szczebla, UEFA) i krój napisu drużyny. Hala i plaża — numer i nazwisko z protokołu sesji 3 (scena), tu nic. */
function nadrukMeczowy(k: KontekstPostaci, p: PamiecMeczu): Pick<OpcjePostaci, "nr" | "krojNapisu"> & { nazwisko?: string } {
  if (k.hala) { const d = (k.sd === 0 ? k.m.dom : k.m.gosc) as { nazwa?: string; klubId: string }; return { krojNapisu: krojNaKoszulce((k.zawodnik ?? k.s.zawodnicy[k.id])?.dna, { klub: d.nazwa || d.klubId }) }; } // 2.2.0: jeden krój cyfr w drużynie także tu
  const nr = (p.numery ??= [undefined, undefined]);
  if (nr[k.sd] === undefined) {
    try { const d = k.sd === 0 ? k.m.dom : k.m.gosc; nr[k.sd] = numeryMeczowe(strojeSd(k, p)[k.sd]?.nadruki, d.start, d.lawka, (x) => k.s.zawodnicy[x]); } catch { nr[k.sd] = null; }
  }
  const z = k.zawodnik ?? k.s.zawodnicy[k.id], uefa = /Liga (Mistrzów|Europy|Konferencji)/.test((k.m as { puchar?: { nazwa?: string } }).puchar?.nazwa ?? "");
  const o: Pick<OpcjePostaci, "nr" | "krojNapisu"> & { nazwisko?: string } = {};
  const n = nr[k.sd]?.get(k.id); if (n != null) o.nr = n;
  if (z) {
    try { o.nazwisko = napisNaKoszulce(z, { poziom: k.m.poziom, uefa, zawszeNapis: true }); } catch { /* kartoteka */ }
    try { o.krojNapisu = krojNaKoszulce(z.dna, { poziom: k.m.poziom, uefa, klub: k.sd === 0 ? k.m.dom.klubId : k.m.gosc.klubId }); } catch { /* krój z DNA */ }
  }
  return o;
}

/** 2.1.24 [stroje] (zrzuty S3: zaślepka zamiast herbu na bluzie): herb klubu drużyny z danych gry — uriHerbu, ten sam obraz co herb
 *  w UI i na belce przedmeczu (herb własny klubu gracza przed plikiem z HERBY). Jedno źródło dla koszulki (projekt kompletu: lewa
 *  pierś i nogawka — dotąd projekt nowej sceny malował się bez herbu) i dla bluzy przedmeczowej (znak na lewej piersi). */
function herbDruzyny(k: KontekstPostaci): string | undefined {
  const kl = k.s.kluby[k.sd === 0 ? k.m.dom.klubId : k.m.gosc.klubId];
  try { return (kl && uriHerbu(kl)) || undefined; } catch { return undefined; }
}

/** Klucz projektu: drużyna, bramkarz i wariant debiutanta w Lidze Mistrzów (osobna naszywka na prawym rękawie). */
function kluczProjektu(k: KontekstPostaci, p: PamiecMeczu): string {
  const sm = k.hala ? null : strojeSd(k, p)[k.sd];
  return `${k.sd}|${k.bramkarz}${sm && naszywkiDebiutu(sm) && debiutuje(k.s, k.id, k.data) ? "|deb" : ""}`;
}
/** 2.1.24: projekt kompletu 11 × 11 jak w starej scenie (three/Mecz3D.projektDruzyny): strojMeczu (naszywki rozgrywek, reklamy wg
 *  regulaminu, edycja okolicznościowa) → projektZOpcji → malujProjekt (tułów: sponsor na piersi, herb, producent) + malujRekawy
 *  (naszywka ligi / odznaka, sponsor rękawa). Nowa scena maluje projekt tylko w hali i na plaży — tu go dokładamy hakiem opcji.
 *  2.2.0: zasłony sponsorów UEFA i osobny wariant z naszywką debiutu w LM; opaska kapitana jest bryłą 3D sceny. Lekka scena i hala — bez projektu. */
function projektKompletu(k: KontekstPostaci): { pt: ProjektTekstura; rekawy: THREE.Texture } | null {
  if (k.lekka || k.hala || typeof document === "undefined") return null;
  const p = pamiecMeczu(k), kl = kluczProjektu(k, p);
  if (p.projekty.has(kl)) return p.projekty.get(kl)!;
  let wynik: { pt: ProjektTekstura; rekawy: THREE.Texture } | null = null;
  try {
    const sm = strojeSd(k, p)[k.sd];
    if (sm) {
      const c = document.createElement("canvas"), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.max(4, anizotropia4k());
      const cR = document.createElement("canvas"), texR = new THREE.CanvasTexture(cR); texR.colorSpace = THREE.SRGBColorSpace; texR.anisotropy = tex.anisotropy;
      // sesja 5 (25.12): rozdzielczość atlasu jak stara scena (Mecz3D.projektDruzyny): 4K — źródło 4K (w budżecie tekstur), inne
      // profile 256 → bokPaneluStroju podnosi do 1024 (telefon 768). Dawne stałe 512 nie było podnoszone — atlas 1024² zamiast 2048²:
      // sponsor na piersi rozmyty i nieczytelny, znak producenta jak dwa kwadraty.
      const u4k = parametryAktywne().profil === "ultra", [Rp, Rr] = bokiKompletu(u4k, k.bramkarz, zrodlo4k);
      if (u4k) { zarejestrujTeksture(tex, { nazwa: "stroj-meczu", scena: "mecz", bajty: bajtyTekstury(2 * Rp, 2 * Rp) }); zarejestrujTeksture(texR, { nazwa: "rekawy-meczu", scena: "mecz", bajty: bajtyTekstury(2 * Rr, Rr) }); }
      const pt: ProjektTekstura = { tex, gotowe: { value: 0 } };
      const pr = projektZOpcji({ baza: k.kit.baza, dodatek: k.kit.dodatek, wzor: (k.kit.wzorSvg ?? k.kit.wzor ?? "jednolity") as never, wyglad: k.kit.wyglad as never, spodenki: k.kit.spodenki || k.kit.dodatek, getry: k.kit.getry || k.kit.baza, kolnierz: k.kit.kolnierz,
        bramkarz: k.bramkarz, sponsorzy: sponsorzyNaMecz(k.s, k.m, k.sd, sm), naszywki: (kl.endsWith("|deb") && naszywkiDebiutu(sm)) || sm.projekt, edycja: k.bramkarz ? undefined : sm.edycjaProjektu, herb: sm.herb ?? herbDruzyny(k) ?? null });
      pt.napisy = napisyProjektu(pr); pr.nazwisko = " "; // 2.3.0: numer i nazwisko maluje tkanina każdego zawodnika (nadrukKoszulki); sponsor nad nazwiskiem zostawia na nie miejsce
      void Promise.all([malujProjekt(pr, Rp, c, { rekawy: "osobno" }), malujRekawy(pr, Rr, cR, { opaska3d: true, opaskiDrugie3d: true })])
        .then(async () => { for (const t of [tex, texR]) if (!(await skompresuj(t))) t.needsUpdate = true; pt.gotowe.value = 1; }).catch(() => undefined);
      wynik = { pt, rekawy: texR };
    }
  } catch (e) { console.warn("[postac] projekt kompletu:", e); wynik = null; }
  p.projekty.set(kl, wynik);
  return wynik;
}

/** Opcje modelu z ubioru — przed stworzPostac (długi rękaw, termo, lajkry, skarpety, buty, korki). Plaża boso — bez butów i getrów
 *  (scena i tak nadpisuje strojem dyscypliny); nazwisko na koszulce wg zasad rozgrywek (opcjeModeluUbioru: nadruki). */
export function opcjePostaciMeczu(k: KontekstPostaci): OpcjePostaci | undefined {
  const ub = ubiorPostaciMeczu(k); if (!ub) return undefined;
  const o = { ...(opcjeModeluUbioru(ub) as OpcjePostaci & { nazwisko?: string }), ...nadrukMeczowy(k, pamiecMeczu(k)) } as OpcjePostaci & { nazwisko?: string };
  // rozgrywki bez nazwisk na koszulkach (ub.nadruki.nazwiska = false): pusty napis — scena bierze kartotekę tylko przy braku wartości (??)
  if (ub.nadruki && !ub.nadruki.nazwiska) o.nazwisko = "";
  const hp = k.hala ? wybraneStopyFP(k.s as never, k.id, "futsal") : undefined; if (hp) Object.assign(o, { buty: hp.buty, butyAkcent: hp.butyAkcent, butyWzor: undefined, podeszwaFP: hp.korki }); // H49: buty halowe wybrane przez gracza (na plaży i tak boso)
  const pk = projektKompletu(k); if (pk) o.projekt = pk.pt; // scena 11 × 11 nie podaje projektu (tylko hala) — nasz zostaje
  return o;
}

/** 2.1.26 [stroje] (regresja z kadrów pL/pL2: Lech na ławce bez pasów): rezerwowy na ławce nowej sceny (otoczenieNowejSceny/
 *  ludzie) — ubiór z generatora BEZ zapisu w pamięci meczu (ławka powstaje przed zawodnikami) i PROJEKT KOMPLETU jak na boisku
 *  (pasy, obręcze, sponsorzy, herb — wzór malowany w teksturze; sam materiał koszulki planu bliskiego wzoru „pasy” nie rysuje,
 *  rysowała go tylko scalona bryła planu dalekiego). `poBudowie` — warstwy ubioru i tekstura rękawów po stworzPostac. */
export function strojRezerwowegoMeczu(k: KontekstPostaci): { opcje: OpcjePostaci; poBudowie: (p: Postac) => void } | undefined {
  const ub = ubiorPostaciMeczu(k, { bezPamieci: true }); if (!ub) return undefined;
  const opcje = { ...(opcjeModeluUbioru(ub) as OpcjePostaci) };
  let pk: ReturnType<typeof projektKompletu> = null; try { pk = projektKompletu(k); } catch { pk = null; } if (pk) opcje.projekt = pk.pt;
  return { opcje, poBudowie: zKrokami((p) => { try { warstwyPoUtworzeniu(p.rig, ub); } catch { /* warstwy */ }
    if (pk && p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, pk.rekawy, pk.pt.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" }); }, async (p) => { try { if (pora()) await oddechKroku(); (await warstwyPoUtworzeniuKroki(p.rig, ub)); } catch { /* warstwy */ }
    if (pora()) await oddechKroku(); if (pk && p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, pk.rekawy, pk.pt.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" }); }) };
}

/** Stan stroju (brud, błoto, mokro) wg minuty — ta sama krzywa co stara scena (three/Mecz3D.stanStrojow): rośnie przez mecz,
 *  błoto w deszczu i w niskich ligach na naturalnej murawie. Wołane przy tworzeniu postaci i przy zdarzeniach meczu (nie co klatkę). */
function stanStrojowMeczu(m: Mecz, s: KontekstPostaci["s"], p: PamiecMeczu, tylko?: Postac): void {
  const t = Math.min(1, (m.min ?? 0) / 90), deszcz = p.pogoda === "deszcz", snieg = p.pogoda === "snieg", niska = (m.poziom ?? 1) >= 6;
  const kd = s.kluby[m.dom.klubId];
  const st = { brud: Math.min(1, 0.04 + t * (niska ? 0.3 : 0.16)) /* 2.2.0: ogólne szarzenie; smugi powstają w miejscu kontaktu (zabrudzenia3d) */, bloto: deszcz ? (niska ? 0.15 + 0.7 * t : 0.05 + 0.35 * t) : niska && kd?.murawa !== "sztuczna" ? 0.15 * t : 0,
    mokro: deszcz ? Math.min(1, 0.35 + t * 2.5) : snieg ? Math.min(0.5, 0.1 + t) : 0 };
  for (const x of tylko ? [tylko] : p.postacie) { const sr = x.rig?.stroj; if (!sr) continue; ustawStanStroju(sr.kosz, st); if (sr.spod) ustawStanStroju(sr.spod, st); if (sr.getry) ustawStanStroju(sr.getry, st); mokreSkarpety(x.rig, st.mokro); }
}
/** 2.2.0: piasek na plaży 0,5 (po rozgrzewce) → 1 w 36. minucie. MODEL. */
const iloscPiasku = (m: Mecz): number => Math.min(1, 0.5 + 0.5 * ((m.min ?? 0) / 36));
const stanyMeczow = new WeakMap<object, KontekstPostaci["s"]>();

/** 2.1.24 (sesja 5): bluzy przedmeczowe na wyjście z tunelu (hak faz S4: „wyjscie” nadaje przedmecz S3, „start” scena przy 1. minucie).
 *  Jak w Ekstraklasie zimą: bluza z długim rękawem w barwach kompletu, z herbem i znakiem producenta z umowy, zdejmowana ok. 6 s po „hymn”
 *  (przed losowaniem i zdjęciem drużyn) — najpóźniej przy „start”. Tylko w chłodzie (≤ 10 °C) albo w opadzie; w cieple wychodzą w samych strojach.
 *  Mecz wczytany w trakcie dostaje od razu „start” (bez „wyjscie”) — nic się nie zakłada. Koszt: raz na fazę, kilkanaście postaci. */
function bluzaWyjscia(p: Postac, k: KontekstPostaci, pm: PamiecMeczu): void {
  nalozWierzch(p.rig, { rodzaj: "bluza", kolor: k.kit.baza, dodatek: k.kit.dodatek, herb: true, dlugi: false, rekaw: "dlugi", marka: pm.producent[k.sd] }, k.lekka, herbDruzyny(k));
}
export function fazaUbioru(f: FazaMeczu, m: Mecz): void {
  const pm = pamiec.get(m); if (!pm) return;
  if (f === "wyjscie") {
    const w = pm.warunki; if (!w || !zimnoNaMeczu(w)) return; // ta sama reguła co ubiór zimowy sędziów (strojSedziego3d)
    pm.wBluzach = true; for (const [p, k] of pm.wyjscie) bluzaWyjscia(p, k, pm);
  } else if (f === "hymn" && pm.wBluzach) {
    setTimeout(() => zdejmijBluzy(pm), PO_HYMNIE_MS); // jak w transmisjach: bluzy schodzą po hymnie, przed losowaniem i zdjęciem drużyn
  } else if (f === "drugaPolowa") { // 2.2.0: część zawodników wychodzi po przerwie w czystym komplecie (ten sam numer i nazwisko)
    for (const [p, k] of pm.komplety ?? []) if (zmieniaWPrzerwie({ dna: k.dna, deszcz: pm.pogoda === "deszcz", temp: k.temp })) { k.odMin = m.min ?? k.dlugosc / 2; czystyKomplet(p.rig); }
    potMeczu(m, pm);
  } else if (f === "start") zdejmijBluzy(pm); // najpóźniej przy pierwszym gwizdku (mecz bez fazy „hymn”)
}
const PO_HYMNIE_MS = 6000;
function potMeczu(m: Mecz, pm: PamiecMeczu): void { for (const [p, k] of pm.komplety ?? []) { ustawPot(p.rig, potOsoby({ ...k, min: m.min ?? 0 })); potWlosow(p.rig, potOsoby({ ...k, odMin: k.wszedl, min: m.min ?? 0 })); } }
/** 2.2.0: komplet nowej postaci — rezerwowy wchodzi w czystym; na trawie zielone smugi, w deszczu i na słabej murawie błoto, na plaży piasek, w hali tylko pot. */
function kompletPostaci(p: Postac, k: KontekstPostaci): void {
  const pm = pamiecMeczu(k), min = k.m.min ?? 0; pm.startMin ??= min; const plaza = !!p.rig?.korzen.userData.boso, dl = k.hala ? (plaza ? 36 : 40) : 90, kd = k.s.kluby[k.m.dom.klubId], deszcz = k.pogoda === "deszcz";
  przygotujCialo(p.rig); // skóra, rękawice i włosy: te same plamy i pot co strój
  (pm.komplety ??= new Map()).set(p, { odMin: min > pm.startMin + 0.5 ? min : 0, wszedl: min > pm.startMin + 0.5 ? min : 0, dna: (k.zawodnik?.dna ?? [...k.id].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261)) >>> 0, bramkarz: k.bramkarz, dlugosc: dl,
    temp: k.temp ?? pm.warunki?.temp ?? (k.hala ? 19 : 14), rodzaj: k.hala ? (plaza ? "piasek" : null) : deszcz ? "bloto" : (k.m.poziom ?? 1) >= 6 && kd?.murawa !== "sztuczna" ? "bloto" : kd?.murawa === "sztuczna" ? null : "trawa" });
  { const q = pm.komplety!.get(p)!; if (q.rodzaj && !q.odMin && min > 8) sladyZWczesniej(p.rig, { dna: q.dna, minuty: min, bramkarz: k.bramkarz, rodzaj: q.rodzaj }); }
  potMeczu(k.m, pm);
}
function zdejmijBluzy(pm: PamiecMeczu): void {
  if (!pm.wBluzach) return;
  pm.wBluzach = false; for (const p of pm.wyjscie.keys()) zdejmijWierzch(p.rig);
}

/** 2.1.24 [postac]: warunki dla osób przedmeczu (eskorta: ubiorOsoby("eskorta", id, { barwy, ...warunkiOsobMeczu(m) })) — te same
 *  temperatura i opad meczu co bluzy zawodników (warunki liczone przy budowie postaci). Brak — mecz bez postaci 11 × 11 jeszcze. */
export function warunkiOsobMeczu(m: Mecz): { temp: number; opad: "deszcz" | "snieg" | null; marka?: string } | undefined {
  // 2.1.26 [stroje] (G10): + producent strojów gospodarzy — dzieci z eskorty w stroju akademii z jego logo (jak bluzy zawodników)
  const p = pamiec.get(m), w = p?.warunki; return w ? { temp: w.temp, opad: w.opad === "deszcz" || w.opad === "snieg" ? w.opad : null, ...(p.producent[0] ? { marka: p.producent[0] } : {}) } : undefined;
}

/** 2.2.0 (nicNieGinie „opatrunek na głowie”): zawodnik po krwawiącej ranie wraca w zapasowej koszulce i z opatrunkiem — decyzja silnika
 *  (m.koszulkiZapasowe, engine/generatorUbioru/krew), jak stara scena Mecz3D. Zakładane, gdy jest poza boiskiem (ciała nie ma w scenie). */
export function opatrunkiMeczu(m: Mecz): number {
  const pm = pamiec.get(m), L = m.koszulkiZapasowe; if (!pm || !L?.length || (pm.opatrzeni?.size ?? 0) >= L.length) return 0; let n = 0;
  for (const zk of L) { if (pm.opatrzeni?.has(zk.id)) continue; for (const [p, k] of pm.wyjscie) if (k.id === zk.id && p.rig) { const przy = (globalThis as unknown as { __boisko?: { przerwy?: { krew?: { ma(id: string): boolean; przebrani: ReadonlySet<string> } } } }).__boisko?.przerwy?.krew; if (p.g.parent && p.g.visible && !przy?.przebrani.has(zk.id) && (przy?.ma(zk.id) || (m.min ?? 0) < zk.wraca)) { if (!pm.krwawia?.has(zk.id)) { (pm.krwawia ??= new Set()).add(zk.id); krwawi(p.rig, zk.rana, (Math.imul((pm.komplety?.get(p)?.dna ?? 1) ^ (zk.min * 7919), 2654435761) >>> 0) / 4294967296); } continue; } poOpatrzeniu(p.rig); // jeszcze schodzi — krew widać; przebiera się dopiero poza boiskiem
      (pm.opatrzeni ??= new Set()).add(zk.id); n++;
    koszulkaZapasowa3d(p.rig, { ...zk, kolorTasmy: zk.kolorTasmy ? kolorTasmyNumeru(k.kit.baza) : null }); opatrunekNaGlowe(p.rig, zk.opatrunek); } }
  return n;
}

let zarejestrowane = false;
/** Rejestracja haków (raz). Wołane przy imporcie modułu. */
export function zarejestrujUbiorPostaci(): void {
  if (zarejestrowane) return; zarejestrowane = true;
  zarejestrujHakOpcjiPostaci((k) => opcjePostaciMeczu(k));
  zarejestrujHakPostaci(zKrokami((p, k) => {
    const ub = ubiorPostaciMeczu(k); if (ub) warstwyPoUtworzeniu(p.rig, ub);
    // rękawy: osobna tekstura (naszywka rozgrywek, sponsor rękawa) — jak stara scena (Mecz3D: wlaczRekawy po stworzPostac)
    const pmK = pamiec.get(k.m), pk = pmK?.projekty.get(kluczProjektu(k, pmK));
    if (pk && p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, pk.rekawy, pk.pt.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
    // 2.2.0: plaża (postać boso) — piasek na nogach i stroju od pierwszej minuty (rozgrzewka), dalej rośnie z minutami (hak zdarzeń)
    if (k.hala && p.rig?.korzen.userData.boso) { const pm = pamiecMeczu(k); (pm.plaza ??= new Set()).add(p); piasekNaPostaci(p.rig, iloscPiasku(k.m)); opaskiStop3d(p.rig, { id: k.id, dna: k.zawodnik?.dna, wybor: wybraneStopyFP(k.s as never, k.id, "plaza")?.opaski }); }
    if (p.rig?.stroj) kompletPostaci(p, k);
    if (!k.hala && p.rig?.stroj) { const pm = pamiecMeczu(k); pm.postacie.add(p); stanyMeczow.set(k.m, k.s); stanStrojowMeczu(k.m, k.s, pm, p); potMeczu(k.m, pm); }
    if (!k.hala && p.rig) { const pm = pamiecMeczu(k); pm.wyjscie.set(p, k); if (pm.wBluzach) bluzaWyjscia(p, k, pm); } // postać zbudowana w trakcie wyjścia — też w bluzie
  }, async (p, k) => {
    const ub = ubiorPostaciMeczu(k); if (pora()) await oddechKroku(); if (ub) (await warstwyPoUtworzeniuKroki(p.rig, ub));
    // rękawy: osobna tekstura (naszywka rozgrywek, sponsor rękawa) — jak stara scena (Mecz3D: wlaczRekawy po stworzPostac)
    if (pora()) await oddechKroku(); const pmK = pamiec.get(k.m), pk = pmK?.projekty.get(kluczProjektu(k, pmK));
    if (pora()) await oddechKroku(); if (pk && p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, pk.rekawy, pk.pt.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
    // 2.2.0: plaża (postać boso) — piasek na nogach i stroju od pierwszej minuty (rozgrzewka), dalej rośnie z minutami (hak zdarzeń)
    if (pora()) await oddechKroku(); if (k.hala && p.rig?.korzen.userData.boso) { if (pora()) await oddechKroku(); const pm = pamiecMeczu(k); if (pora()) await oddechKroku(); (pm.plaza ??= new Set()).add(p); if (pora()) await oddechKroku(); piasekNaPostaci(p.rig, iloscPiasku(k.m)); if (pora()) await oddechKroku(); opaskiStop3d(p.rig, { id: k.id, dna: k.zawodnik?.dna, wybor: wybraneStopyFP(k.s as never, k.id, "plaza")?.opaski }); }
    if (pora()) await oddechKroku(); if (p.rig?.stroj) kompletPostaci(p, k);
    if (pora()) await oddechKroku(); if (!k.hala && p.rig?.stroj) { if (pora()) await oddechKroku(); const pm = pamiecMeczu(k); if (pora()) await oddechKroku(); pm.postacie.add(p); if (pora()) await oddechKroku(); stanyMeczow.set(k.m, k.s); if (pora()) await oddechKroku(); stanStrojowMeczu(k.m, k.s, pm, p); if (pora()) await oddechKroku(); potMeczu(k.m, pm); }
    if (pora()) await oddechKroku(); if (!k.hala && p.rig) { if (pora()) await oddechKroku(); const pm = pamiecMeczu(k); if (pora()) await oddechKroku(); pm.wyjscie.set(p, k); if (pora()) await oddechKroku(); if (pm.wBluzach) bluzaWyjscia(p, k, pm); } // postać zbudowana w trakcie wyjścia — też w bluzie
  }));
  // brud i mokry strój narastają z minutą: odświeżenie przy zdarzeniach meczu (gol, strzał, faul…) — kilkanaście materiałów, nie co klatkę
  zarejestrujHakZdarzen((z) => { const pm = pamiec.get(z.m), s = stanyMeczow.get(z.m); if (pm && s) stanStrojowMeczu(z.m, s, pm); if (pm) potMeczu(z.m, pm); if (pm?.plaza) for (const p of pm.plaza) piasekNaPostaci(p.rig, iloscPiasku(z.m)); });
  zarejestrujHakFazy((f, m) => fazaUbioru(f, m));
  zarejestrujHakOtoczenia(() => { let n = 0, czas = 0, odPotu = 0; return { klatka: (_t, dt, o) => { czas += dt; if (++n % 20 === 0) opatrunkiMeczu(o.m); if (czas < 0.08) return; const pm = pamiec.get(o.m), d = czas; czas = 0; if (!pm?.komplety || o.powtorka) return;
    for (const [p, k] of pm.komplety) if (k.rodzaj && p.rig && p.g.parent) kontaktZPodlozem(p.rig, k.rodzaj, k.rodzaj === "trawa" ? 0.55 : 0.8, d, p.g.position.y); if ((odPotu += d) > 10) { odPotu = 0; potMeczu(o.m, pm); } } }; }); // sprawdzenie listy 3 razy na sekundę
  // 2.1.26: zespół sędziowski — ubiór z generatora (jak stara scena: opcjeSedziego3d przed budową, warstwySedziego po budowie)
  zarejestrujHakOpcjiSedziego((k0) => { const k = zOsoba(k0), w = warunkiSedziow(k); // 2.2.0: sędzia hali w butach bez kołków (na plaży scena i tak daje boso)
    return w ? { ...wygladSedziego(k0), ...(opcjeSedziego3d({ id: k.id, dna: k.dna }, w, k.strojS as never, glownySedzia(k)) as OpcjePostaci), ...(k.m.dom.klubId.startsWith("fp|") ? { korki: "TF" as const } : {}) } : undefined; });
  zarejestrujHakSedziego(zKrokami((p, k0) => { const k = zOsoba(k0); if (p.rig?.korzen.userData.boso) piasekNaPostaci(p.rig, 0.45); // sędzia nie pada — piasek głównie na stopach
    const w = warunkiSedziow(k); if (w) warstwySedziego(p.rig, { id: k.id, dna: k.dna }, w, k.strojS as never, glownySedzia(k));
    const boso = !!p.rig?.korzen.userData.boso, ub = !boso && w ? opcjeSedziego3d({ id: k.id, dna: k.dna }, w, k.strojS as never, glownySedzia(k)) : undefined, hala = k.m.dom.klubId.startsWith("fp|");
    sprzetSedziego3d(p.rig, planSprzetu(k.id, { lacznosc: !!k.m.var || w?.organizator === "UEFA", hala }), { lekka: k.lekka, rekawiczki: !!ub?.rekawiczki, dlugi: !!ub?.dlugiRekaw || !!ub?.termo }); }, async (p, k0) => { const k = zOsoba(k0); if (pora()) await oddechKroku(); if (p.rig?.korzen.userData.boso) piasekNaPostaci(p.rig, 0.45); // sędzia nie pada — piasek głównie na stopach
    if (pora()) await oddechKroku(); const w = warunkiSedziow(k); if (pora()) await oddechKroku(); if (w) warstwySedziego(p.rig, { id: k.id, dna: k.dna }, w, k.strojS as never, glownySedzia(k));
    if (pora()) await oddechKroku(); const boso = !!p.rig?.korzen.userData.boso, ub = !boso && w ? opcjeSedziego3d({ id: k.id, dna: k.dna }, w, k.strojS as never, glownySedzia(k)) : undefined, hala = k.m.dom.klubId.startsWith("fp|");
    if (pora()) await oddechKroku(); (await sprzetSedziego3dKroki(p.rig, planSprzetu(k.id, { lacznosc: !!k.m.var || w?.organizator === "UEFA", hala }), { lekka: k.lekka, rekawiczki: !!ub?.rekawiczki, dlugi: !!ub?.dlugiRekaw || !!ub?.termo })); }));
}
/** Warunki ubioru sędziów = warunki meczu zawodników (ten sam plan pogody i organizator). */
function warunkiSedziow(k: KontekstSedziego): WarunkiUbioru | undefined {
  try { const kp = { id: k.id, sd: 0, bramkarz: false, s: k.s, m: k.m, lekka: k.lekka, hala: false, pogoda: k.pogoda, data: k.data, godz: k.godz, ...(k.temp != null ? { temp: k.temp } : {}), noc: false, wieczor: false, kit: { baza: "", dodatek: "", spodenki: "", getry: "" } } as KontekstPostaci;
    return warunkiMeczu(kp, pamiecMeczu(kp)); } catch { return undefined; }
}
/** 2.2.0: osoba z obsady meczu (sędzia główny, asystenci, techniczny) — dotąd nowa scena nie znała obsady i każdy sędzia miał tę samą twarz i sylwetkę. Hala i plaża: DNA z klucza meczu i roli. */
function osobaSedziego(k: KontekstSedziego): { imie: string; nazwisko: string; dna: number; plec?: "M" | "K" } | undefined {
  if (k.m.dom.klubId.startsWith("fp|")) return { imie: "", nazwisko: "", dna: dnaOsoby("sedzia", `${k.m.dom.klubId}|${k.m.gosc.klubId}|${k.id}`), plec: "M" };
  try { const o = sedziaNaZywo(k.s, k.m).obsada; return k.id === "S" ? o.glowny : k.id === "A1" ? o.asystenci[0] : k.id === "A2" ? o.asystenci[1] : o.techniczny ?? undefined; } catch { return undefined; }
}
const zOsoba = (k: KontekstSedziego): KontekstSedziego => (k.dna != null ? k : { ...k, dna: osobaSedziego(k)?.dna });
function wygladSedziego(k: KontekstSedziego): OpcjePostaci {
  const o = osobaSedziego(k); if (!o) return {}; const seed = o.imie ? `${o.imie} ${o.nazwisko}` : `sedzia:${o.dna}`;
  return { dna: o.dna, osoba: `sedzia:${o.dna}`, rola: "sedzia", budowa: budowaSedziego(o, k.s.sezon), twarzOs: { dna: o.dna, seed, rola: "sedzia", plec: o.plec ?? "M" } } as OpcjePostaci;
}
/** Sędzia główny zespołu (wspólny nawyk zespołu w generatorze ubioru) — klucz meczu jak w starej scenie. */
const glownySedzia = (k: KontekstSedziego) => ({ id: `sedzia-${k.m.dom.klubId}-${k.m.gosc.klubId}` });
zarejestrujUbiorPostaci();
