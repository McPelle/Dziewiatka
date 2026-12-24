// Tematy własne osoby (v2 „studio rozmów”): pasje i zainteresowania, sprawy prywatne z biografii, marzenia, lęki,
// relacje w szatni (przyjaciel / konflikt) oraz tematy własne sztabu, prezesa, lekarza i kierownika.
// Menu tematów jest RÓŻNE dla każdej osoby (charakter.ts z DNA i biografii), a rozmowa rozwija się drzewem
// zależnym od odpowiedzi (DefOpcji.dalej → DefWezla) i od pamięci poprzednich rozmów (etap wątku, fakty:
// zaproszenia, obietnice prywatne, żarty, zbycie tematu).
import { przyNowejGrze } from "../resetModulow";
import type { StanGry, Zawodnik } from "../types";
import { haszDna } from "../dna";
import { imieP, nazwiskoP } from "./odmiana";
import { charakterDla, infoOsoby, LEKI, MARZENIA } from "./charakter";
import type { Ctx, DefOpcji, DefTematu, DefWezla } from "./definicje";
import type { Gramatyka } from "./gramatyka";
import { etapTematu, fakt } from "./pamiec";
import { PASJE, pasjeOsoby, TEMATY_ROLI, type Pasja } from "./pasje";
import type { Emocja, RolaRozmowcy } from "./typy";

const ROLE_WSZYSTKIE: RolaRozmowcy[] = ["zawodnik", "asystent", "bramkarzy", "fizjo", "kondycja", "skaut", "analityk", "lekarz", "kierownik", "prezes"];
const formal = (c: Ctx) => c.r.rola === "prezes";
const nieFormal = (c: Ctx) => !formal(c);
const ch = (c: Ctx) => charakterDla(c.s, c.r);
const zaufanie = (c: Ctx) => (c.r.z?.relacja ?? 60);

/** Gramatyka tematów własnych (słowniki pasji + wspólne klocki). */
export const GRAM_OSOBISTE: Gramatyka = {
  og_pytTrenera: ["<a:Ma pan|Ma pani> jakąś odskocznię od piłki? [Pytam z ciekawości.|Bo chyba nie tylko tablica taktyczna 😄]", "A <a:pan|pani> co robi po treningach? [Bo ja to mam swoje sprawy.|Pytam, bo nigdy nie <a:mówił pan|mówiła pani>.]"],
  og_bliscy: ["[W domu|Rodzina] [kibicuje mi w tym.|się śmieje, ale wspiera.|mówi, że przynajmniej wiadomo, gdzie mnie szukać.]"],
  og_przypomnienie: ["[{zwrot}, a pamięta <a:pan|pani>, co <a:obiecał pan|obiecała pani> ostatnio?|[@<a:Obiecał pan|Obiecała pani> coś — ja pamiętam 😄|<a:Obiecał pan|Obiecała pani> coś — nie zapomniałem 😄|Była obietnica — ja pamiętam 😄|<a:Obiecał pan|Obiecała pani> coś, a ja mam dobrą pamięć 😄]] [Trzymam za słowo.|Czekam.|Nie odpuszczę.]"],
  og_zaprNpc: ["[Jak <a:pan|pani> chce, to kiedyś <a:pana|panią> wezmę ze sobą.|Zapraszam kiedyś — serio.]"],
  og_korzysc: ["[To mi czyści głowę.|Dzięki temu wracam na trening z nową energią.] [Bez tego bym zwariował.|Każdy potrzebuje odskoczni.]"],
  og_trenerHist: ["[Ja niestety|U mnie] [poza piłką jest tylko piłka 😄|wolny czas to analiza meczów rywali.]"],
  dygresja: ["[Ale to inna historia.|Zresztą, nieważne.|No, ale o tym kiedy indziej.|Ale ja się rozgaduję.|A, i jeszcze… dobra, nieważne.]"],
  wstepPrywatny: ["[{zwrot}, mogę z innej beczki?|{zwrot}, [@tak prywatnie…|tak całkiem prywatnie…|tak bardziej prywatnie…|tak między nami…]|{zwrot}, [@nie o piłce, dobra?|nie o piłce, okej?|tym razem nie o piłce, dobra?|nie piłkarsko, dobra?]|Wie <a:pan|pani> co, {zwrot}?|{zwrot}, [@mam pytanie, ale nie o piłkę.|mam pytanie, ale nie piłkarskie.|chcę o coś zapytać, ale nie o piłkę.|mam sprawę, ale nie o piłce.]]"],
  otwTrenerPasja0: ["[Słyszałem|Chłopaki mówią|Kierownik mi zdradził|Ktoś mi powiedział|Obiło mi się o uszy], że {s_ty}. [Prawda?|To prawda?|Opowiesz coś?|Opowiadaj.]"],
  otwTrenerPasjaN: ["[No i jak tam|I co tam słychać —|Co nowego, jeśli chodzi o|No, {zdrob}, i jak] {s_temat}?", "[Pamiętam, że {s_ty}.|Nie zapomniałem, że {s_ty}.] [Co nowego?|Jak idzie?]"],
  otwTrenerFormal: ["[{zdrob}|Prezesie], [słyszałem, że poza klubem ma pan swoją pasję:|podobno ma pan swoje zainteresowania:|jak tam] {s_temat}? [Opowie pan?|Jak to wygląda?|Co słychać?]"],
  reakcjaDopytaj: ["[O, to dłuższa historia.|Haha, ma <a:pan|pani> czas?|No to słuchaj… znaczy, niech <a:pan|pani> słucha.|Serio <a:pana|panią> to interesuje?|Mogę o tym gadać godzinami.]"],
  reakcjaZapr: ["[Trzymam za słowo, {zwrot}!|Serio? To jesteśmy umówieni!|Zapisuję w kalendarzu!|No to umowa!|Wszyscy słyszeli 😄] [Nie wykręci się <a:pan|pani>.|Będzie fajnie.|]"],
  reakcjaZaprChl: ["[Zobaczymy, czy <a:pan|pani> znajdzie czas.|Wszyscy tak mówią 😄|Mhm. Trener zawsze zajęty.]"],
  reakcjaDotrzymane: ["[No w końcu!|Nie wierzę — serio?|To jest rozmowa!] [Szykuję wszystko.|Chłopaki nie uwierzą.|Dzięki, {zwrot}, naprawdę.]"],
  reakcjaZart: ["[Haha!|Hehe, dobre.|Haha, no może trochę.|Hahaha, {zwrot}!] [[@Ale serio, to jest super sprawa.|Ale serio, to świetna sprawa.|Ale tak na poważnie — super rzecz.|Ale naprawdę, to jest fajna sprawa.]|Chłopaki mówią to samo 😄|Zapamiętam to sobie 😄|]"],
  reakcjaZartZle: ["[Hm. Dla mnie to ważne, ale okej.|Śmieszne… chyba.|Ha. Ha.] [Nieważne.|Dobra, zostawmy to.]"],
  reakcjaRyzyko: ["[Jasne, wiem.|Spokojnie, pilnuję tego.|Tak jest. Najpierw robota.|[@Wiem, wiem — klub na pierwszym miejscu.|Wiem, wiem — klub jest najważniejszy.|Jasne, klub na pierwszym miejscu.|Wiem — najpierw klub.]]"],
  reakcjaRyzykoChl: ["[No przecież wiem.|Wiem, wiem…|Jakbym był dzieckiem…]"],
  reakcjaZbycieOk: ["[Jasne. Sorry, że zawracam głowę.|Ma <a:pan|pani> rację. Przepraszam.|Dobra, wracam do roboty.]"],
  reakcjaZbycieZle: ["[Aha. No dobra.|Myślałem, że można z <a:panem|panią> pogadać po ludzku.|Okej. Już nie będę zanudzał.|Rozumiem. Tylko piłka.]"],
  trenerOpowiedz: ["[Opowiadaj!|No to opowiadaj.|Ciekawe. I co w tym najbardziej lubisz?|Jak to się zaczęło?|A skąd to się wzięło?|Serio? Mów więcej.]"],
  trenerOpowiedzF: ["[Proszę opowiedzieć.|Jak to się zaczęło, prezesie?|Ciekaw jestem, proszę mówić.|To brzmi ciekawie — od kiedy?]"],
  trenerZbycie: ["[Dobra, dobra — wolałbym, żebyś tyle zapału miał na treningu.|Fajnie, ale skup się lepiej na meczu {zNast}.|Hobby hobby, ale w sobotę mecz.|Super, tylko niech to nie przeszkadza w robocie.]"],
  trenerZbycieF: ["[Rozumiem, ale wróćmy do spraw klubu.|Ciekawe, ale mamy pilniejsze tematy.|Innym razem, prezesie — dziś mam głowę w meczu.]"],
  trenerZaprF: ["[Chętnie kiedyś zobaczę to na własne oczy.|Jeśli pan pozwoli, kiedyś się wproszę.|Kiedyś mi pan to pokaże, dobrze?]"],
  trenerZartF: ["[Mam nadzieję, że w budżecie klubu też tak pan dba o szczegóły 😄|To dlatego tak rzadko odbiera pan telefon w weekendy 😄|Byle nie kosztem premii dla chłopaków 😄]"],
  trenerDotrzymaj: ["[Dobra, w tym tygodniu się umawiamy — słowo.|Masz rację, obiecałem. Ustalmy termin.|W niedzielę jestem twój. Umówmy się.|Pamiętam. Ten tydzień — na pewno.]"],
  trenerWykret: ["[Pamiętam, ale teraz naprawdę nie mam czasu.|Po sezonie, obiecuję.|Jeszcze trochę cierpliwości — terminarz mnie zabija.]"],
  wezelSmiech: ["[Hahaha! Dobre.|Nie wierzę 😄|Haha, to musiało wyglądać!|Przestań, bo nie mogę 😄]"],
  wezelRodzina: ["[A co na to bliscy?|A rodzina to wspiera?|Ktoś cię w tym wspiera?|W domu nie marudzą?]"],
  wezelKoniecF: ["[Piękna historia, prezesie. Wracajmy do spraw klubu?|Dziękuję, prezesie — a teraz do spraw bieżących.]"],
  wezelKoniec: ["[Dobra, piękna historia. Wracamy do roboty?|Super. To teraz do roboty, co?|Fajnie się słucha, ale trening czeka.]"],
  wezelBoisko: ["[To widać na boisku, wiesz?|I wiesz co? To po tobie widać.|Mądre. Przenieś to na sobotę.]"],
  wezelPozdrow: ["[Pozdrów ich ode mnie.|Przekaż ukłony w domu.|Powiedz im, że trener też kibicuje.]"],
  wezelNieZnam: ["[Nie, ja się na tym kompletnie nie znam.|Szczerze? Nie mam pojęcia, jak to działa 😄]"],
  poHistoriiTrenera: ["[Haha, serio?|Nie wierzę, {zwrot} 😄|No proszę, nie wiedziałem!|Hehe, to mamy coś wspólnego.] [[@Muszę to opowiedzieć chłopakom.|Muszę to chłopakom opowiedzieć.|Chłopaki muszą to usłyszeć.|Muszę to powtórzyć w szatni.]|Teraz <a:pana|panią> lepiej rozumiem.|]"],
  poBoisku: ["[Dzięki, {zwrot}.|Miło słyszeć.|Tak myślałem!] [Postaram się.|W sobotę pokażę.|]"],
  poPozdrow: ["[Przekażę!|Będą zachwyceni.|Mama się ucieszy.] [Dzięki.|]"],
  poNieZnam: ["[Nic nie szkodzi.|To kiedyś <a:panu|pani> pokażę.|Ha, to ja tu jestem ekspertem 😄]"],
  poKoniec: ["[Jasne, jasne.|Robota czeka, wiem.|Dobra, lecę.]"],
  // ——— sprawy prywatne ———
  gratulacje: ["[Gratulacje!|Wszystkiego najlepszego!|No to wielkie gratulacje!|Brawo, {zdrob}!] [Cała drużyna się cieszy.|To najważniejsze rzeczy w życiu.|Z serca.]"],
  wsparcieOgolne: ["[Jestem z tobą.|Jak czegoś potrzebujesz — mów.|Klub to też rodzina. Pomożemy.] [Nie zostaniesz z tym sam.|Drzwi mam otwarte.]"],
  stanowczoPryw: ["[Rozumiem, ale w sobotę potrzebuję cię na sto procent.|Sprawy domowe zostaw za bramą stadionu, dobra?|Życie życiem, ale drużyna liczy na ciebie.|Wiem, że jest ciężko, ale na boisku musisz być skupiony.|Prywatne sprawy są ważne, ale trening też.|Pomogę, jak mogę, ale od ciebie wymagam pełnego zaangażowania.]"],
  zartPryw: ["[Tylko nie przychodź na trening z pieluchą zamiast ręcznika 😄|Prezent od klubu: koszulka z numerem i twoim nazwiskiem… dla malucha 😄|Teraz to już nie wymigasz się od odpowiedzialności 😄]"],
  dziekujePryw: ["[Dzięki, {zwrot}.|Dziękuję, naprawdę.|To dużo znaczy.] [Nie spodziewałem się.|Lżej mi.|Chłopaki też dużo pomagają.]"],
  chlodPryw: ["[No… jasne.|Wiem.|Rozumiem.] [Postaram się.|Będę gotowy.]"],
  zalPryw: ["[Myślałem, że <a:pan|pani> zrozumie.|Nie o to mi chodziło.|Szkoda.] [Dobra.|Nieważne.]"],
};

// ——— PASJE: generyczne drzewo z prefiksem ———
function sym(p: Pasja, n: string): string { return p.g[n] ? `#${p.id}_${n}#` : `#og_${n}#`; }
for (const p of [...PASJE, ...TEMATY_ROLI]) for (const [k, v] of Object.entries(p.g)) GRAM_OSOBISTE[`${p.id}_${k}`] = v;

function tematPasji(p: Pasja): DefTematu {
  const id = "p:" + p.id;
  const S = (n: string) => sym(p, n);
  const dane = (c: Ctx) => ch(c).pasje.find((x) => x.id === p.id);
  const etap = (c: Ctx) => etapTematu(c.po, id);
  const zapr = (c: Ctx) => !!fakt(c.po, id, "zapr");
  const wezelKorzysc: DefWezla = {
    id: "korzysc", npc: [S("korzysc")], emocja: "duma", opcje: [
      { id: "boisko", ton: "wspierajacy", sk: { morale: 3, sympatia: 2, relacja: 1 }, t: ["#wezelBoisko#"] },
      { id: "koniec", ton: "stanowczy", sk: { relacja: 1 }, t: ["#wezelKoniec#"] },
    ], reakcje: { przyjal: ["#poBoisku#"], chlodno: ["#poKoniec#"], odrzucil: ["#poKoniec#"], "stanowczy.przyjal": ["#poKoniec#"] },
  };
  const wezelBliscy: DefWezla = {
    id: "bliscy", npc: [S("bliscy")], emocja: "rozbawienie", opcje: [
      { id: "pozdrow", ton: "wspierajacy", sk: { sympatia: 3 }, t: ["#wezelPozdrow#"] },
      { id: "zapr", ton: "obietnica", sk: { sympatia: 4, morale: 1 }, fakt: "zapr", uwaga: "obietnica prywatna — zapamięta", warunek: (c) => !zapr(c) && nieFormal(c), t: [S("zaprTrener")] },
      { id: "koniec", ton: "stanowczy", sk: {}, t: ["#wezelKoniec#"] },
    ], reakcje: { "wspierajacy.przyjal": ["#poPozdrow#"], "obietnica.przyjal": ["#reakcjaZapr#"], "obietnica.chlodno": ["#reakcjaZaprChl#"], przyjal: ["#poKoniec#"], chlodno: ["#poKoniec#"], odrzucil: ["#poKoniec#"] },
  };
  const wezelPytanie: DefWezla = {
    id: "pytanie", npc: [S("pytTrenera")], emocja: "zaskoczenie", opcje: [
      { id: "hist", ton: "wspierajacy", sk: { sympatia: 4 }, t: [S("trenerHist")], dalej: () => wezelKorzysc },
      { id: "nie", ton: "neutralny", sk: { sympatia: 1 }, t: ["#wezelNieZnam#"] },
    ], reakcje: { "wspierajacy.przyjal": ["#poHistoriiTrenera#"], "wspierajacy.chlodno": ["#poHistoriiTrenera#"], przyjal: ["#poNieZnam#"], chlodno: ["#poNieZnam#"], odrzucil: ["#poNieZnam#"] },
  };
  const wezelAnegdota: DefWezla = {
    id: "anegdota", npc: [S("anegdota")], emocja: "rozbawienie", npc2: ["", "", "#dygresja#"], opcje: [
      { id: "smiech", ton: "zartobliwy", sk: { sympatia: 3, morale: 1 }, t: ["#wezelSmiech#"], dalej: (c) => (c.los() < 0.6 ? wezelPytanie : wezelKorzysc) },
      { id: "hist", ton: "wspierajacy", sk: { sympatia: 5, morale: 1 }, t: [S("trenerHist")], dalej: () => wezelKorzysc },
      { id: "rodzina", ton: "neutralny", sk: { sympatia: 2 }, t: ["#wezelRodzina#"], dalej: () => wezelBliscy, warunek: nieFormal },
      { id: "koniec", ton: "stanowczy", sk: {}, warunek: nieFormal, t: ["#wezelKoniec#"] },
      { id: "koniecF", ton: "stanowczy", sk: {}, warunek: formal, t: ["#wezelKoniecF#"] },
    ], reakcje: { "zartobliwy.przyjal": ["#reakcjaZart#"], "zartobliwy.chlodno": ["#reakcjaZart#"], "wspierajacy.przyjal": ["#poHistoriiTrenera#"], "neutralny.przyjal": ["[Hm…|No…|Ha, dobre pytanie.]"], "neutralny.chlodno": ["[Hm… różnie bywa.|No… jakoś to idzie.]"], przyjal: ["#poKoniec#"], chlodno: ["#poKoniec#"], odrzucil: ["#reakcjaZbycieZle#"] },
  };
  const opcje: DefOpcji[] = [
    { id: "dopytaj", ton: "wspierajacy", sk: { morale: 2, sympatia: 4, relacja: 1 }, warunek: nieFormal, t: ["#trenerOpowiedz#"], dalej: (_c, o) => (o === "odrzucil" ? null : wezelAnegdota) },
    { id: "dopytajF", ton: "wspierajacy", sk: { sympatia: 4, zarzad: 1 }, warunek: formal, t: ["#trenerOpowiedzF#"], dalej: (_c, o) => (o === "odrzucil" ? null : wezelAnegdota) },
    { id: "zapr", ton: "obietnica", sk: { sympatia: 5, morale: 2 }, fakt: "zapr", uwaga: "obietnica prywatna — zapamięta", warunek: (c) => !zapr(c) && nieFormal(c), t: [S("zaprTrener")] },
    { id: "zaprF", ton: "obietnica", sk: { sympatia: 4, zarzad: 1 }, fakt: "zapr", uwaga: "prezes zapamięta", warunek: (c) => !zapr(c) && formal(c), t: ["#trenerZaprF#"] },
    { id: "dotrzymaj", ton: "obietnica", sk: { sympatia: 8, morale: 3, relacja: 2 }, fakt: "dotrzymane", uwaga: "dotrzymujesz słowa", warunek: zapr, t: ["#trenerDotrzymaj#"] },
    { id: "wykret", ton: "neutralny", sk: { sympatia: -4 }, warunek: zapr, uwaga: "kolejne odłożenie", t: ["#trenerWykret#"] },
    { id: "zart", ton: "zartobliwy", sk: { sympatia: 3, morale: 1 }, fakt: "zart", warunek: nieFormal, t: [S("zartTrener")] },
    { id: "zartF", ton: "zartobliwy", sk: { sympatia: 2 }, warunek: formal, t: ["#trenerZartF#"] },
    { id: "ryzyko", ton: "stanowczy", sk: { relacja: 1, sympatia: -1 }, warunek: nieFormal, t: [S("ryzyko")] },
    { id: "zbycie", ton: "krytyczny", sk: { sympatia: -5, morale: -2 }, fakt: "zbyl", warunek: nieFormal, t: ["#trenerZbycie#"] },
    { id: "zbycieF", ton: "krytyczny", sk: { sympatia: -4, zarzad: -1 }, fakt: "zbyl", warunek: formal, t: ["#trenerZbycieF#"] },
  ];
  return {
    id, etykieta: p.nazwa({}), ikona: p.ikona, role: p.id.startsWith("r_") ? ROLE_WSZYSTKIE.filter((r) => r !== "zawodnik") : ROLE_WSZYSTKIE, grupa: p.id.startsWith("r_") ? "praca" : "prywatne",
    etykietaF: (c) => { const d = dane(c); return `${p.nazwa(d?.d ?? {})}${zapr(c) ? " · 🤞 obiecane" : etap(c) > 0 ? " · ciąg dalszy" : ""}`; },
    dostepny: (c) => {
      const d = dane(c); if (!d) return false;
      for (const [k, v] of Object.entries(d.d)) c.cel[`s_${p.id}_${k}`] = v;
      const e = etap(c), z = zapr(c), zb = !!fakt(c.po, id, "zbyl");
      c.cel.s_ty = S("ty"); c.cel.s_temat = S("temat");
      c.cel[`s_${p.id}_otwN`] = z ? S("przypomnienie") : e === 0 ? `#wstepPrywatny# ${S("pytTrenera")} [Bo ja|Ja] ${S("ja")} ${p.id.startsWith("r_") ? "[od lat.|już kawał czasu.|— taka moja dola.]" : "[od lat.|od dziecka.|— to moja odskocznia.|i to mi ratuje głowę.]"}` : `[${zb ? "Wiem, że <a:pan|pani> woli o piłce, ale…" : `{zwrot}, a wie <a:pan|pani> co?|{zwrot}, muszę się pochwalić.|{zwrot}, z innej beczki:|Pamięta <a:pan|pani>, jak mówiłem, że ${S("ja")}?`}] ${S("nowina")}`;
      c.cel[`s_${p.id}_otwT`] = formal(c) ? "#otwTrenerFormal#" : e === 0 ? "#otwTrenerPasja0#" : "#otwTrenerPasjaN#";
      c.cel[`s_${p.id}_odp`] = z ? `[No właśnie!|O, dobrze, że <a:pan|pani> pamięta!] ${S("przypomnienie")}` : e === 0 ? `${S("skad")} ${S("detal")}` : `${S("nowina")}`;
      return true;
    },
    pilnosc: (c) => 0.1 + (zapr(c) ? 0.35 : 0) + c.r.os.gadatliwosc * 0.12 + (ch(c).sposob === "gawedziarz" ? 0.1 : 0),
    powaga: 0.12,
    emocja: (c) => { const sp = ch(c).sposob; return sp === "cichy" ? "zawstydzenie" : sp === "zartownis" ? "rozbawienie" : zapr(c) ? "determinacja" : "radosc"; },
    npcZaczyna: [`{s_${p.id}_otwN}`],
    trenerZaczyna: [`{s_${p.id}_otwT}`],
    npcOdp: [`{s_${p.id}_odp}`],
    pamiec: (c) => (fakt(c.po, id, "zart") && c.los() < 0.5 ? ["[Tylko bez żartów jak ostatnio 😄|[@I niech <a:pan|pani> się znowu nie śmieje 😄|Tylko niech <a:pan|pani> się znowu nie śmieje 😄|I tym razem bez śmiechu, proszę 😄|I proszę się znowu nie śmiać 😄]]"] : fakt(c.po, id, "dotrzymane") ? ["[Dalej wspominam, że <a:dotrzymał pan|dotrzymała pani> słowa.|Ostatnio było super, serio.]"] : []),
    opcje,
    reakcje: {
      "wspierajacy.przyjal": ["#reakcjaDopytaj#"], "wspierajacy.chlodno": ["#reakcjaDopytaj#"],
      "obietnica.przyjal": ["#reakcjaZapr#"], "obietnica.chlodno": ["#reakcjaZaprChl#"], "obietnica.odrzucil": ["#reakcjaZaprChl#"],
      "zartobliwy.przyjal": ["#reakcjaZart#"], "zartobliwy.chlodno": ["#reakcjaZartZle#"], "zartobliwy.odrzucil": ["#reakcjaZartZle#"],
      "stanowczy.przyjal": ["#reakcjaRyzyko#"], "stanowczy.chlodno": ["#reakcjaRyzykoChl#"], "stanowczy.odrzucil": ["#reakcjaRyzykoChl#"],
      "krytyczny.przyjal": ["~zawstydzenie~#reakcjaZbycieOk#"], "krytyczny.chlodno": ["#reakcjaZbycieZle#"], "krytyczny.odrzucil": ["#reakcjaZbycieZle#"],
      "neutralny.przyjal": ["#krotkiChlod#"], przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
    odbior: (c, ton) => (ton === "krytyczny" ? -0.15 - c.r.os.ego * 0.2 : ton === "wspierajacy" ? 0.15 : ton === "obietnica" ? 0.1 : 0),
    poboczny: true,
  };
}

// ——— SPRAWY PRYWATNE (z biografii) ———
interface DefPryw { kod: string; ikona: string; nazwa: (a?: string) => string; powaga: number; emocja: Emocja; npc: string[]; trener: string[]; troska: string[]; akcjaPomoc?: string; pomoc: string[]; gratulacje?: boolean; zaufanie?: number; etapN?: string[] }
const dzieckoSl = (a?: string) => { const [p, i] = (a ?? "s").split(":"); return { c: p === "c", i: i || "" }; };
const PRYW: DefPryw[] = [
  { kod: "dziecko", ikona: "👶", nazwa: (a) => { const d = dzieckoSl(a); return d.c ? `Córka${d.i ? " " + d.i : ""} — narodziny` : `Syn${d.i ? " " + d.i : ""} — narodziny`; }, powaga: 0.35, emocja: "radosc", gratulacje: true, akcjaPomoc: "wolne",
    npc: ["[{zwrot}, zostałem ojcem!|{zwrot}, nie śpię od tygodnia, ale jestem najszczęśliwszy na świecie.|{zwrot}, musi <a:pan|pani> to zobaczyć] [{s_pr_kto} {s_pr_imie}, {s_pr_ur} w nocy.|Mam w telefonie zdjęcie — {s_pr_kto}{s_pr_imieSp}.] [Trzy kilo szczęścia.|Ręce mi się trzęsą do dziś.|Żona dzielna jak nikt.]"],
    trener: ["[Słyszałem, że zostałeś ojcem!|Gratulacje, tato!|No i jak się czuje świeżo upieczony tata?] [Jak się czujecie?|Jak mała… znaczy, jak dzieciak?|Śpisz cokolwiek?]"],
    troska: ["[Tylko nie śpię po nocach.|{s_pr_imieM} budzi się co dwie godziny.|Boję się, że na treningu będę jak zombie.] [Nie chcę zawalić drużyny.|Głowa mi trochę lata.]"],
    pomoc: ["[Weź wolne we wtorek — rodzina jest najważniejsza.|Jutro masz luźniejszy trening, wyśpij się.|Dwa dni lżej. Bez dyskusji.]"],
    etapN: ["[{s_pr_imieM} już się uśmiecha!|Pierwszy ząb!|Zaczyna raczkować — dom stoi na głowie.|{s_pr_imieM} mówi już „gol”… no, prawie.] [Pokazać zdjęcie?|Mam nowe zdjęcia.|Niech <a:pan|pani> zobaczy.]"] },
  { kod: "slub", ikona: "💍", nazwa: () => "Ślub i wesele", powaga: 0.3, emocja: "radosc", gratulacje: true,
    npc: ["[{zwrot}, żenię się… znaczy, już się ożeniłem!|{zwrot}, [@było wesele — dwieście osób, do białego rana.|było wesele — dwieście osób, do rana.|było wesele na dwieście osób, do białego rana.|było wesele — dwieście gości, do świtu.]] [[@Chłopaki z drużyny zrobili szpaler.|Chłopaki z drużyny stanęli w szpalerze.|Koledzy z drużyny zrobili szpaler.|Cała drużyna zrobiła szpaler.]|Dzięki, że klub dał wolne.] [[@Jeszcze nie doszedłem do siebie 😄|Jeszcze się nie pozbierałem 😄|Dalej nie mogę dojść do siebie 😄|Jeszcze mnie trzyma 😄]|Najpiękniejszy dzień w życiu.]"],
    trener: ["[Gratulacje, panie młody!|No i jak tam po weselu?|Słyszałem, że było wesele na sto fajerek!]"],
    troska: ["[Teraz kredyt i mieszkanie.|Żona chce, żebym w końcu był więcej w domu.] [Trochę się tego boję.|Wszystko naraz.]"],
    pomoc: ["[Pogadamy o grafiku, żebyś miał więcej czasu dla rodziny.|Jeden wolny weekend na podróż poślubną — załatwię.]"], akcjaPomoc: "wolne",
    etapN: ["[Żona pozdrawia <a:pana|panią>!|Już mieszkamy razem na swoim.|Zdjęcia z wesela przyszły — chce <a:pan|pani> zobaczyć szpaler?]"] },
  { kod: "zareczyny", ikona: "💍", nazwa: () => "Zaręczyny", powaga: 0.3, emocja: "radosc", gratulacje: true,
    npc: ["[{zwrot}, oświadczyłem się!|{zwrot}, powiedziała „tak”!] [Na molo, o zachodzie słońca.|W pizzerii, pierścionek w deserze 😄|[@Przy chłopakach z drużyny na urodzinach.|Przy chłopakach z drużyny, na urodzinach.|Na urodzinach, przy całej drużynie.|Na urodzinach, przy chłopakach z szatni.]] [Ślub w przyszłym roku.|Termin już szukamy.]"],
    trener: ["[Słyszałem, że się zaręczyłeś!|Gratulacje — i jak się oświadczyłeś?]"],
    troska: ["[[@Tylko teraz trzeba odłożyć na wesele.|Tylko teraz trzeba zbierać na wesele.|Tylko teraz odkładamy na wesele.|Tylko teraz każdy grosz idzie na wesele.]|Ślub w sezonie? Nie wiem, jak to ogarnę.]"],
    pomoc: ["[Daj znać z datą — dostosujemy, ile się da.|Jak będzie termin ślubu, wolne masz u mnie.]"], akcjaPomoc: "wolne" },
  { kod: "sesja", ikona: "📚", nazwa: () => "Sesja na uczelni", powaga: 0.45, emocja: "niepokoj", akcjaPomoc: "wolne",
    npc: ["[{zwrot}, mam sesję.|{zwrot}, sprawa: w czwartek egzamin.] [Trzy egzaminy w tydzień.|Nie śpię, uczę się po nocach.] [Mogę opuścić jeden trening?|[@Nie wiem, jak to pogodzę z treningami.|Nie wiem, jak to pogodzić z treningami.|Nie mam pojęcia, jak to zgrać z treningami.|Nie wiem, jak to połączę z treningami.]]"],
    trener: ["[Słyszałem, że masz sesję. Jak idzie?|Sesja? Żyjesz jeszcze?]"],
    troska: ["[Jak obleję, stracę rok.|Rodzice by mnie zabili.] [A nie chcę też odpuszczać tutaj.|Ciągnie mnie w dwie strony.]"],
    pomoc: ["[W czwartek nie przychodź — ucz się.|Dostajesz wolne na egzamin, tylko zdaj.]"] },
  { kod: "dyplom", ikona: "🎓", nazwa: () => "Dyplom", powaga: 0.2, emocja: "duma", gratulacje: true,
    npc: ["[{zwrot}, obroniłem się!|Mam dyplom, {zwrot}!] [Na piątkę!|Promotor kibicuje naszemu klubowi, haha.] [Mama płakała.|Teraz już tylko piłka.]"],
    trener: ["[Słyszałem, że mamy w drużynie magistra!|Gratulacje — obrona za tobą!]"],
    troska: ["[Teraz nie wiem, czy szukać pracy w zawodzie, czy postawić na piłkę.|Trochę mi teraz pusto, serio.]"],
    pomoc: ["[Pogadamy o twoich planach — mam znajomych w okolicy.|Jeśli chcesz pracować w zawodzie, ułożymy treningi.]"] },
  { kod: "utrataPracy", ikona: "📉", nazwa: () => "Stracił pracę", powaga: 0.75, emocja: "smutek", akcjaPomoc: "praca_pomoc", zaufanie: 45,
    npc: ["[{zwrot}, straciłem robotę.|{zwrot}… zakład zwolnił połowę ludzi. Mnie też.] [Kredyt, rachunki…|Nie wiem, co powiem w domu.] [[@Nie wiem, czy będę mógł dalej grać.|Nie wiem, czy dam radę dalej grać.|Nie jestem pewien, czy jeszcze pogram.|Boję się, że to koniec grania.]|[@Może będę musiał wyjechać za pracą.|Możliwe, że będę musiał wyjechać do pracy.|Może będę musiał jechać za robotą.|Kto wie, czy nie będę musiał wyjechać za pracą.]]"],
    trener: ["[Słyszałem o twojej pracy. Przykro mi.|Kierownik mówił, że zwolnili cię z zakładu. Jak się trzymasz?]"],
    troska: ["[[@Najgorzej, że nie wiem, co dalej.|Najgorsze, że nie wiem, co dalej.|Najbardziej boli, że nie wiem, co dalej.|Najgorzej, że nie wiem, co będzie.]|[@Żona mówi, żebym jechał za granicę.|Żona namawia mnie na wyjazd za granicę.|Żona mówi, żebym spróbował za granicą.|Żona chce, żebym jechał za granicę.]] [A ja chcę tu grać.|To jest mój klub.]"],
    pomoc: ["[Popytam sponsorów — ktoś na pewno szuka ludzi.|Prezes zna pół miasta. Załatwimy ci robotę.]"] },
  { kod: "zmiany", ikona: "🌙", nazwa: () => "Nocne zmiany w pracy", powaga: 0.55, emocja: "niepokoj", akcjaPomoc: "wolne",
    npc: ["[{zwrot}, przesunęli mnie na nocki.|Mam teraz nocne zmiany.] [Wracam o szóstej rano.|Śpię po cztery godziny.] [Na treningu nogi jak z waty.|Nie wiem, ile tak wytrzymam.]"],
    trener: ["[Widzę, że jesteś zmęczony. Co jest?|Nocki w pracy, słyszałem?]"],
    troska: ["[Nie chcę stracić miejsca w składzie przez robotę.|Szef nie odpuści.]"],
    pomoc: ["[Lżej w tym tygodniu — jeden trening opuszczasz, bez konsekwencji.|Przyjdź na drugą część zajęć, rozgrzewkę zrobisz sam.]"] },
  { kod: "awansPraca", ikona: "💼", nazwa: () => "Awans w pracy", powaga: 0.3, emocja: "duma", gratulacje: true,
    npc: ["[{zwrot}, dostałem awans w pracy!|Jestem teraz kierownikiem zmiany.] [Więcej kasy.|[@Ale i więcej odpowiedzialności.|Ale i odpowiedzialności więcej.|Ale to też większa odpowiedzialność.|Ale i odpowiedzialność większa.]] [[@Mam nadzieję, że to nie koliduje z piłką.|Mam nadzieję, że to nie gryzie się z piłką.|Liczę, że to nie przeszkodzi w piłce.|Mam nadzieję, że to się da pogodzić z piłką.]|Szef wie, że w sobotę gram.]"],
    trener: ["[Słyszałem, że awansowałeś w pracy. Gratulacje!]"],
    troska: ["[Tylko godziny dłuższe.|[@Czasem mogę się spóźnić na trening.|Czasem mogę się spóźnić na zajęcia.|Może mi się zdarzyć spóźnienie na trening.|Zdarzy się, że spóźnię się na trening.]]"],
    pomoc: ["[Jak trzeba, przesunę ci początek zajęć o kwadrans.|Dogadamy się, spokojnie.]"] },
  { kod: "mieszkanie", ikona: "🏠", nazwa: () => "Własne mieszkanie", powaga: 0.2, emocja: "radosc", gratulacje: true,
    npc: ["[{zwrot}, mam klucze!|Kupiłem pierwsze mieszkanie!] [Kredyt na trzydzieści lat, ale swoje.|Dwa pokoje, balkon na stadion.] [Parapetówka w sobotę po meczu!|Teraz tylko meble skręcić.]"],
    trener: ["[Słyszałem, że jesteś na swoim!|Gratulacje mieszkania!]"],
    troska: ["[Tylko raty mnie przerażają.|Teraz każda złotówka się liczy.]"],
    pomoc: ["[Jakbyś potrzebował pomocy przy przeprowadzce — drużyna pomoże.|Zorganizuję chłopaków do noszenia mebli.]"] },
  { kod: "tesknota", ikona: "🏠", nazwa: () => "Tęsknota za domem", powaga: 0.7, emocja: "smutek", akcjaPomoc: "wizyta_rodziny", zaufanie: 40,
    npc: ["[{zwrot}… ciężko mi.|Tęsknię za domem.|Brakuje mi rodziny.] [[@Wieczorami nie mam do kogo się odezwać.|Wieczorami nie mam z kim pogadać.|Wieczorami nie mam do kogo ust otworzyć.|Wieczorami nie mam do kogo słowa powiedzieć.]|Mama dzwoni i płacze.|Tu jest zimno, inaczej.] [Nie wiem, czy dam radę.|Czasem chcę wracać.]"],
    trener: ["[Widzę, że coś cię gryzie. Tęsknisz za domem?|Jak się czujesz tutaj, tak naprawdę?]"],
    troska: ["[Nie chcę wyjść na słabego.|Chłopaki są fajni, ale to nie to samo.]"],
    pomoc: ["[Ściągniemy twoją rodzinę na mecz — klub pomoże z biletami.|Zorganizujemy przyjazd twoich bliskich.]"] },
  { kod: "odwiedziny", ikona: "👨‍👩‍👦", nazwa: () => "Rodzina w odwiedzinach", powaga: 0.2, emocja: "radosc",
    npc: ["[{zwrot}, przyjechała moja rodzina!|Mama i brat są tu na tydzień!] [Będą na meczu.|[@Pierwszy raz zobaczą mnie tutaj.|Pierwszy raz zobaczą mnie tu.|Po raz pierwszy zobaczą mnie tutaj.|Pierwszy raz zobaczą mnie w tym klubie.]] [Chcę dobrze zagrać.|Jestem taki szczęśliwy.]"],
    trener: ["[Słyszałem, że masz gości z domu!|Rodzina przyjechała? Super!]"],
    troska: ["[Tylko się stresuję, że zagram słabo przy nich.|Chcę, żeby byli dumni.]"],
    pomoc: ["[Załatwię im najlepsze miejsca na trybunie.|Przyprowadź ich po meczu do szatni.]"] },
  { kod: "ofertaPracyZagr", ikona: "✈️", nazwa: (a) => `Praca ${a ?? "za granicą"}?`, powaga: 0.8, emocja: "niepewnosc", zaufanie: 45,
    npc: ["[{zwrot}, [@muszę coś powiedzieć.|muszę coś panu powiedzieć.|mam coś do powiedzenia.|muszę się czymś podzielić.]|{zwrot}, mam dylemat.] [[@Kolega załatwia mi pracę {s_pr_arg}.|Kumpel ma dla mnie robotę {s_pr_arg}.|Znajomy może mi załatwić pracę {s_pr_arg}.|Kolega ma dla mnie pracę {s_pr_arg}.]|Dostałem propozycję roboty {s_pr_arg}.] [Trzy razy tyle, co tutaj.|Rodzina mówi, żebym jechał.] [Nie wiem, co robić.|[@Chciałem, żeby <a:pan|pani> wiedział<a:|a> pierwszy.|Chciałem, żeby <a:pan|pani> dowiedział<a:|a> się pierwsz<a:y|a>.|Wolałem, żeby <a:pan|pani> wiedział<a:|a> pierwszy.|Chciałem, żeby <a:pan|pani> usłyszał<a:|a> to pierwsz<a:y|a>.]]"],
    trener: ["[Słyszałem, że myślisz o wyjeździe do pracy.|Kierownik mówi, że dostałeś ofertę pracy za granicą. Prawda?]"],
    troska: ["[Tu mam drużynę, kolegów.|Ale pieniądze… dzieci rosną.] [Głowa mi pęka.|Nie śpię przez to.]"],
    pomoc: ["[Zostań — pogadam z prezesem o lepszych warunkach.|Pomogę ci znaleźć lepszą pracę tutaj, nie wyjeżdżaj.]"], akcjaPomoc: "praca_pomoc" },
  { kod: "rozstanie", ikona: "💔", nazwa: () => "Rozstanie", powaga: 0.85, emocja: "smutek", zaufanie: 58,
    npc: ["[{zwrot}… rozstaliśmy się.|Nie jest dobrze. Rozstaliśmy się z dziewczyną.] [Po pięciu latach.|Spakowała się w niedzielę.] [Głowa nie tam, gdzie trzeba.|Przepraszam [@za ostatnie treningi.|za te ostatnie treningi.|za to, jak ostatnio trenowałem.|za ostatnie zajęcia.]]"],
    trener: ["[Widzę, że coś się dzieje. Chcesz pogadać?|Słyszałem… przykro mi. Jak się trzymasz?]"],
    troska: ["[[@Wszystko mi o niej przypomina.|Wszystko mi ją przypomina.|Na każdym kroku coś mi o niej przypomina.|Wszędzie widzę coś, co mi o niej przypomina.]|Nie mogę się skupić.] [[@Boję się, że to będzie widać na boisku.|Boję się, że to wyjdzie na boisku.|Martwię się, że to będzie widać w grze.|Obawiam się, że na boisku to wyjdzie.]|[@Nie chcę, żeby chłopaki się litowali.|Nie chcę, żeby chłopaki się nade mną litowali.|Nie potrzebuję litości od chłopaków.|Nie chcę, żeby w szatni mi współczuli.]]"],
    pomoc: ["[Trening to teraz twoja odskocznia — jesteś nam potrzebny.|Jak potrzebujesz dnia wolnego, bierz.]"], akcjaPomoc: "wolne" },
  { kod: "dziadek", ikona: "👴", nazwa: () => "Dziadek na trybunie", powaga: 0.2, emocja: "wdziecznosc",
    npc: ["[{zwrot}, [@widział <a:pan|pani> mojego dziadka na trybunie?|widział <a:pan|pani> dziadka na trybunie?|widział <a:pan|pani>, kto siedział na trybunie? Mój dziadek!|zauważył<a:|a> <a:pan|pani> mojego dziadka na trybunach?]|[@Dziadek pierwszy raz przyjechał na mój mecz.|Dziadek pierwszy raz był na moim meczu.|Pierwszy raz dziadek przyjechał mnie zobaczyć.|Dziadek po raz pierwszy oglądał mnie na żywo.]] [[@Osiemdziesiąt lat, przyjechał autobusem.|Osiemdziesiąt lat, a przyjechał autobusem.|Ma osiemdziesiątkę na karku i przyjechał autobusem.|Osiemdziesiąt lat, a przyjechał sam, autobusem.]|[@Siedział w szaliku z lat siedemdziesiątych.|Siedział w szaliku jeszcze z lat siedemdziesiątych.|Miał na szyi szalik z siedemdziesiątych.|Przyszedł w swoim starym szaliku z lat siedemdziesiątych.]] [Zadedykowałem mu ten mecz.|[@Płakał, jak wyszedłem na boisko.|Jak wybiegłem na boisko, to się popłakał.|Popłakał się, jak wyszedłem na murawę.|Miał łzy w oczach, jak wyszedłem na boisko.]]"],
    trener: ["[Słyszałem, że dziadek był na meczu!|To twój dziadek siedział w pierwszym rzędzie?]"],
    troska: ["[Chciałbym, żeby jeszcze zobaczył, jak gram wyżej.|[@Nie wiem, ile jeszcze takich meczów przed nim.|Nie wiem, ile jeszcze takich meczów zobaczy.|Nie wiadomo, ile jeszcze takich meczów przed nim.|Kto wie, ile jeszcze takich meczów mu zostało.]]"],
    pomoc: ["[Następnym razem zaprosimy go do szatni po meczu.|Załatwię mu stałe miejsce na trybunie.]"] },
  { kod: "weseleBrata", ikona: "🎉", nazwa: () => "Wesele brata", powaga: 0.3, emocja: "rozbawienie", akcjaPomoc: "wolne",
    npc: ["[{zwrot}, w sobotę wieczorem wesele brata.|Brat się żeni w weekend.] [Jestem świadkiem.|[@Mam przemowę, stresuję się bardziej niż przed meczem.|Mam przemowę i stresuję się bardziej niż przed meczem.|Mam wygłosić przemowę — stres większy niż przed meczem.|Mam przemowę i trzęsę się bardziej niż przed meczem.]] [Po meczu lecę prosto na salę.|[@Nie będzie mnie w niedzielę na rozbieganiu.|W niedzielę nie dam rady na rozbieganie.|Nie przyjdę w niedzielę na rozbieganie.|Na niedzielnym rozbieganiu mnie nie będzie.]]"],
    trener: ["[Słyszałem, że brat się żeni!|Jak tam przygotowania do wesela brata?]"],
    troska: ["[Tylko żeby w poniedziałek nie było po mnie widać 😄|Ciocie już pytają, kiedy ja.]"],
    pomoc: ["[Niedzielne rozbieganie zrobisz w poniedziałek.|Baw się dobrze, ale z głową.]"] },
  { kod: "wyroznienie", ikona: "🏅", nazwa: () => "Sportowiec roku w gminie", powaga: 0.2, emocja: "duma", gratulacje: true,
    npc: ["[{zwrot}, [@dostałem wyróżnienie w gminie!|gmina mnie wyróżniła!|dostałem wyróżnienie od gminy!|w gminie mnie wyróżnili!]|[@Wybrali mnie sportowcem roku u mnie w gminie.|Zostałem sportowcem roku w mojej gminie.|W gminie wybrali mnie sportowcem roku.|U mnie w gminie dostałem tytuł sportowca roku.]] [[@Statuetka stoi u mamy na kredensie.|Mama postawiła statuetkę na kredensie.|Statuetka stoi u mamy na honorowym miejscu.|Statuetkę mama trzyma na kredensie.]|Gala była w domu kultury.] [Głupio mi trochę.|Ale miło.]"],
    trener: ["[Sportowiec roku w gminie, słyszałem!|Gratulacje wyróżnienia!]"],
    troska: ["[[@Teraz wszyscy w okolicy będą patrzeć.|Teraz cała okolica będzie patrzeć.|Teraz wszyscy w okolicy będą mnie obserwować.|Teraz wszyscy sąsiedzi będą patrzeć.]|Presja, nie?]"], pomoc: ["[Zasłużyłeś. Graj dalej swoje.]"] },
  { kod: "prawoJazdy", ikona: "🚗", nazwa: () => "Prawo jazdy", powaga: 0.1, emocja: "radosc", gratulacje: true,
    npc: ["[{zwrot}, zdałem prawko!|Mam prawo jazdy!] [[@Za drugim razem, ale się liczy.|Za drugim podejściem, ale zaliczone.|Nie za pierwszym razem, ale jest.|Dopiero za drugim, ale się liczy.]|[@Egzaminator był kibicem rywali, serio.|Egzaminator kibicował rywalom, serio.|Serio, egzaminator był kibicem rywali.|Egzaminator okazał się kibicem rywali, naprawdę.]] [[@Teraz już nie muszę prosić taty o podwózkę.|Teraz już nie muszę prosić taty, żeby mnie podwiózł.|Koniec z proszeniem taty o podwózkę.|Już nie muszę czekać, aż tata mnie podrzuci.]|[@Mogę podwozić chłopaków na trening.|Mogę zabierać chłopaków na trening.|Teraz mogę podrzucać chłopaków na trening.|Mogę wozić kolegów na treningi.]]"],
    trener: ["[Słyszałem, że zdałeś prawko!|Kierowca w drużynie! Gratulacje!]"],
    troska: ["[Tylko auta jeszcze nie mam.|Ubezpieczenie kosztuje więcej niż auto.]"], pomoc: ["[Jeździj ostrożnie — potrzebuję cię całego.]"] },
  { kod: "matura", ikona: "📝", nazwa: () => "Matura", powaga: 0.25, emocja: "ulga", gratulacje: true,
    npc: ["[{zwrot}, zdałem maturę!|Matura zdana!] [Matma na styk, ale jest.|[@Polski poszedł lepiej, niż myślałem.|Z polskiego poszło lepiej, niż się spodziewałem.|Polski poszedł mi lepiej, niż sądziłem.|Z polskiego wyszło lepiej, niż myślałem.]] [Teraz myślę o studiach.|Mama dumna.]"],
    trener: ["[Słyszałem, że matura zdana!|Maturzysta! Gratulacje!]"],
    troska: ["[[@Nie wiem, czy iść na studia, czy postawić na piłkę.|Nie wiem, czy iść na studia, czy wszystko postawić na piłkę.|Waham się: studia czy piłka.|Nie wiem, czy wybrać studia, czy piłkę.]|Wszyscy mi coś radzą.]"], pomoc: ["[Pogadamy o tym spokojnie — da się jedno i drugie.]"] },
  { kod: "uefaC", ikona: "📋", nazwa: () => "Kurs trenerski", powaga: 0.2, emocja: "duma", gratulacje: true,
    npc: ["[{zwrot}, zrobiłem kurs trenerski!|Mam licencję UEFA C.] [[@Teraz rozumiem, ile <a:pan|pani> ma na głowie 😄|Teraz wiem, ile <a:pan|pani> ma na głowie 😄|Dopiero teraz widzę, ile <a:pan|pani> ma na głowie 😄|Teraz rozumiem, ile to roboty 😄]|Prowadziłem już trening dzieciaków.] [Kiedyś chcę iść w tę stronę.|Myślę o przyszłości.]"],
    trener: ["[Słyszałem, że zrobiłeś kurs trenerski. Konkurencja rośnie 😄]"],
    troska: ["[Tylko nie wiem, kiedy przyjdzie czas, żeby skończyć grać.|Głowa już trochę w trenerce.]"], pomoc: ["[Możesz mi pomagać przy juniorach — nauczysz się więcej.]"] },
];
const PRYW_POZYCZ = new Map(PRYW.map((p) => [p.kod, p]));

function tematPrywatny(d: DefPryw): DefTematu {
  const id = "pr:" + d.kod;
  const wpis = (c: Ctx) => [...ch(c).prywatne].reverse().find((w) => w.kod === d.kod);
  const etap = (c: Ctx) => etapTematu(c.po, id);
  const wezelTroska: DefWezla = {
    id: "troska", npc: ["{s_pr_troska}"], emocja: d.powaga > 0.5 ? "smutek" : "niepokoj", powaga: Math.max(0.5, d.powaga), opcje: [
      { id: "pomoc", ton: "obietnica", sk: { morale: 5, relacja: 3, sympatia: 5 }, akcja: d.akcjaPomoc, fakt: "pomoc", uwaga: d.akcjaPomoc === "wolne" ? "dzień wolny: kondycja w górę, mniej treningu" : d.akcjaPomoc === "praca_pomoc" ? "zobowiązanie wobec zawodnika" : d.akcjaPomoc === "wizyta_rodziny" ? "koszt ok. 800 zł" : undefined, t: ["{s_pr_pomoc}"] },
      { id: "wsparcie", ton: "wspierajacy", sk: { morale: 3, relacja: 2, sympatia: 3 }, t: ["#wsparcieOgolne#"] },
      { id: "twardo", ton: "stanowczy", sk: { relacja: -1, morale: -1 }, t: ["#stanowczoPryw#"] },
    ], reakcje: { "obietnica.przyjal": ["#dziekujePryw#"], "wspierajacy.przyjal": ["#dziekujePryw#"], "stanowczy.przyjal": ["#chlodPryw#"], przyjal: ["#dziekujePryw#"], chlodno: ["#chlodPryw#"], odrzucil: ["#zalPryw#"] },
  };
  return {
    id, etykieta: d.nazwa(), ikona: d.ikona, role: ["zawodnik"], grupa: "prywatne",
    etykietaF: (c) => `${d.nazwa(wpis(c)?.arg)}${etap(c) > 0 ? " · ciąg dalszy" : ""}`,
    dostepny: (c) => {
      const w = wpis(c); if (!w || (d.zaufanie && zaufanie(c) < d.zaufanie && etap(c) === 0)) return false;
      const dz = dzieckoSl(w.arg);
      Object.assign(c.cel, {
        s_pr_kto: dz.c ? "Córeczka" : "Synek", s_pr_imie: dz.i, s_pr_imieSp: dz.i ? `, ${dz.i}` : "", s_pr_imieM: dz.i || (dz.c ? "Mała" : "Mały"), s_pr_ur: dz.c ? "urodziła się" : "urodził się",
        s_pr_arg: w.arg ?? "za granicą", s_pr_troska: `[${d.troska.join("|")}]`, s_pr_pomoc: `[${d.pomoc.join("|")}]`,
        s_pr_otwN: etap(c) > 0 && d.etapN ? `[${d.etapN.join("|")}]` : `[${d.npc.join("|")}]`,
        s_pr_odp: etap(c) > 0 && d.etapN ? `[${d.etapN.join("|")}]` : `[${d.npc.join("|")}]`.replace(/\{zwrot\}, /g, ""),
      });
      return true;
    },
    pilnosc: () => 0.35 + d.powaga * 0.4, powaga: d.powaga, emocja: () => d.emocja,
    npcZaczyna: ["{s_pr_otwN}"], trenerZaczyna: d.trener, npcOdp: ["{s_pr_odp}"],
    opcje: [
      ...(d.gratulacje ? [{ id: "grat", ton: "wspierajacy" as const, sk: { morale: 4, relacja: 2, sympatia: 5 }, t: ["#gratulacje#"], dalej: (_c: Ctx, o: string) => (o === "odrzucil" ? null : wezelTroska) }] : []),
      { id: "wysluchaj", ton: "wspierajacy", sk: { morale: 3, relacja: 3, sympatia: 4 }, t: ["[Opowiedz, jak się z tym czujesz.|Mów śmiało — mam czas.|Jak sobie radzisz?|Co ci najbardziej leży na głowie?]"], dalej: (_c, o) => (o === "odrzucil" ? null : wezelTroska) },
      { id: "pomoc", ton: "obietnica", sk: { morale: 5, relacja: 3, sympatia: 5 }, akcja: d.akcjaPomoc, fakt: "pomoc", t: ["{s_pr_pomoc}"], warunek: () => !!d.akcjaPomoc },
      { id: "zart", ton: "zartobliwy", sk: { sympatia: 2, morale: 1 }, t: d.kod === "dziecko" ? ["#zartPryw#"] : ["[No, to teraz zobaczymy, jak to wpłynie na twoją formę 😄|Byle nie kosztem sobotniego meczu 😄|To kiedy kolejka dla całej drużyny? 😄]"] },
      { id: "twardo", ton: "stanowczy", sk: { relacja: -1, morale: -2 }, t: ["#stanowczoPryw#"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["#dziekujePryw#"], "wspierajacy.chlodno": ["[Dzięki…|No… dzięki.]"], "obietnica.przyjal": ["#dziekujePryw#"], "obietnica.chlodno": ["[Zobaczymy… ale dzięki.|Oby się udało.]"],
      "zartobliwy.przyjal": ["#reakcjaZart#"], "zartobliwy.chlodno": ["#reakcjaZartZle#"], "zartobliwy.odrzucil": ["[To nie jest dla mnie śmieszne, {zwrot}.|Serio? Teraz żarty?]"],
      "stanowczy.przyjal": ["#chlodPryw#"], "stanowczy.chlodno": ["#chlodPryw#"], "stanowczy.odrzucil": ["#zalPryw#"],
      przyjal: ["#dziekujePryw#"], chlodno: ["#chlodPryw#"], odrzucil: ["#zalPryw#"],
    },
    odbior: (c, ton) => (ton === "wspierajacy" || ton === "obietnica" ? 0.2 : ton === "zartobliwy" ? (d.powaga > 0.6 ? -0.4 : 0.05) : ton === "stanowczy" ? -0.1 - d.powaga * 0.2 : 0),
    poboczny: true,
  };
}

// ——— rodzina (stan rodzinny z biografii, gdy brak świeżego wydarzenia) ———
const TEMAT_RODZINA: DefTematu = {
  id: "rodzina", etykieta: "Rodzina", ikona: "👨‍👩‍👧", role: ["zawodnik"], grupa: "prywatne",
  etykietaF: (c) => { const r = ch(c).rodzina; const imiona = (r?.dzieci ?? []).map((d) => d.i).filter(Boolean); return imiona.length ? `Dzieciaki: ${imiona.join(", ")}` : (r?.dzieci.length ?? 0) > 0 ? "Dzieciaki" : r?.zw === 3 ? "Żona i dom" : "Dziewczyna i dom"; },
  dostepny: (c) => {
    const r = ch(c).rodzina; if (!r || (r.zw === 0 && !r.dzieci.length) || ch(c).prywatne.some((w) => w.kod === "dziecko" || w.kod === "rozstanie")) return false;
    const im = r.dzieci.map((d) => d.i).filter(Boolean) as string[];
    Object.assign(c.cel, {
      s_rd_dzieci: r.dzieci.length === 0 ? null : im.length ? (im.length === 1 ? im[0] : `${im.slice(0, -1).join(", ")} i ${im[im.length - 1]}`) : r.dzieci.length === 1 ? (r.dzieci[0].p === "c" ? "mała" : "mały") : "dzieciaki",
      s_rd_partnerka: r.zw === 3 ? "żona" : r.zw === 2 ? "narzeczona" : r.zw === 1 ? "dziewczyna" : null,
      s_rd_partnerkaD: r.zw === 3 ? "żony" : r.zw === 2 ? "narzeczonej" : r.zw === 1 ? "dziewczyny" : null,
    });
    return true;
  },
  pilnosc: () => 0.12, powaga: 0.25, emocja: () => "radosc",
  npcZaczyna: ["#wstepPrywatny# [{s_rd_dzieci} [pytają|pyta], kiedy przyjdą na mecz.|{s_rd_dzieci} [ma|mają] w szkole konkurs rysunków — [narysował|narysowali] nasz stadion.|[@{s_rd_partnerka} mówi, że ostatnio jestem w domu tylko ciałem.|{s_rd_partnerka} mówi, że w domu jestem, ale myślami gdzie indziej.|{s_rd_partnerka} narzeka, że w domu jestem tylko ciałem.|{s_rd_partnerka} mówi, że ostatnio głową jestem wciąż na boisku.]] [Pomyślałem, że powiem.|Tak tylko mówię 😄|[@Głupio, ale chciałem się podzielić.|Głupio trochę, ale chciałem się podzielić.|Może to głupie, ale chciałem się pochwalić.|Głupio, ale musiałem komuś powiedzieć.]]"],
  trenerZaczyna: ["[Jak tam w domu?|Co u {s_rd_partnerkaD}?|Jak tam {s_rd_dzieci}?|Wszystko dobrze w domu?]"],
  npcOdp: ["[Dobrze, dzięki.|Wszystko gra.|Jakoś leci.] [{s_rd_dzieci} [rośnie|rosną] jak na drożdżach.|{s_rd_partnerka} pozdrawia.|[@W domu spokój — to najważniejsze.|W domu spokój, a to najważniejsze.|Najważniejsze, że w domu spokój.|W domu jest spokojnie — to się liczy.]] [W sobotę przyjdą na mecz.|[@Tylko mało mnie w domu, przez treningi.|Tylko przez treningi mało bywam w domu.|Tylko w domu jestem rzadko, przez treningi.|Tylko przez treningi rzadko mnie widzą w domu.]]"],
  opcje: [
    { id: "mecz", ton: "obietnica", sk: { morale: 4, sympatia: 5 }, fakt: "zapr", uwaga: "obietnica prywatna", t: ["[Przyprowadź ich na mecz — załatwię miejsca i wejście do szatni.|Niech przyjdą w sobotę, po meczu zdjęcie z całą drużyną.]"] },
    { id: "wazne", ton: "wspierajacy", sk: { morale: 3, sympatia: 4, relacja: 1 }, t: ["[Rodzina to podstawa. Dbaj o nich.|Bez nich nic by nie było, co?|Pozdrów wszystkich ode mnie.]"] },
    { id: "zart", ton: "zartobliwy", sk: { sympatia: 3 }, t: ["[Powiedz w domu, że trener zabiera cię tylko na dziewięćdziesiąt minut 😄|Jak przegramy, to wina tego, że za mało śpisz, tak? 😄]"] },
    { id: "skupienie", ton: "stanowczy", sk: { relacja: 1, sympatia: -2 }, t: ["[Dobrze, ale w tygodniu głowa ma być tutaj.|Pamiętaj, żeby to nie przeszkadzało w treningach.]"] },
  ],
  reakcje: { "obietnica.przyjal": ["#reakcjaZapr#"], "wspierajacy.przyjal": ["#dziekujePryw#"], "zartobliwy.przyjal": ["#reakcjaZart#"], "stanowczy.przyjal": ["#chlodPryw#"], przyjal: ["#dziekujePryw#"], chlodno: ["#chlodPryw#"], odrzucil: ["#zalPryw#"] },
  poboczny: true,
};

// ——— MARZENIE ———
const MZ: Record<string, { co: string[]; krok: string[] }> = {
  zagranica: { co: ["[[@Chcę kiedyś zagrać za granicą.|Kiedyś chcę zagrać za granicą.|Marzy mi się gra za granicą.|Chciałbym kiedyś spróbować za granicą.]|[@Moje marzenie to wyjazd do mocnej ligi za granicą.|Marzę o wyjeździe do mocnej ligi za granicą.|Moje marzenie to mocna liga za granicą.|Chciałbym kiedyś wyjechać do mocnej ligi za granicę.]] [Mam to w głowie od juniorów.|Uczę się nawet języka.]"], krok: ["[Robię dodatkowe siłownie.|Oglądam mecze zagranicznych lig i podpatruję.] [Wiem, że muszę najpierw grać tu regularnie.|Agent mówi, że potrzebuję liczb.]"] },
  ekstraklasa: { co: ["[Chcę zagrać w Ekstraklasie.|[@Marzę o Ekstraklasie — jeden mecz, choćby jeden.|Marzę o Ekstraklasie — choćby jeden mecz.|Moje marzenie to Ekstraklasa, choćby jeden występ.|Chciałbym zagrać w Ekstraklasie — choć raz.]] [Telewizja, pełny stadion…|Od dziecka o tym marzę.]"], krok: ["[Trenuję sam po zajęciach.|Pracuję nad szybkością.] [Wiem, że czas leci.|Mam jeszcze parę lat.]"] },
  wyzej: { co: ["[Chcę zagrać kilka szczebli wyżej.|Chcę sprawdzić się wyżej — póki mam siłę.] [Tu mi dobrze, ale ciągnie mnie.|Chcę wiedzieć, na co mnie stać.]"], krok: ["[Pracuję, żeby ktoś mnie zauważył.|Każdy mecz traktuję jak test.]"] },
  reprezentacja: { co: ["[Chcę zagrać z orzełkiem na piersi.|Reprezentacja — to mój cel.] [Wiem, że to daleko.|Ale bez marzeń nie ma sensu grać.]"], krok: ["[Muszę grać regularnie i strzelać więcej.|Pracuję nad każdym detalem.]"] },
  awans: { co: ["[Chcę awansować z tym klubem.|[@Moim marzeniem jest awans — tu, z tymi chłopakami.|Marzę o awansie — właśnie tu, z tą drużyną.|Moje marzenie to awans, tutaj, z tymi chłopakami.|Chciałbym awansować — tu, z tą ekipą.]] [To mój klub.|[@Ludzie w mieście na to czekają.|W mieście ludzie na to czekają.|Całe miasto na to czeka.|Ludzie w mieście tylko o tym mówią.]]"], krok: ["[[@Dam z siebie wszystko w każdym meczu.|W każdym meczu dam z siebie wszystko.|Będę zasuwał w każdym meczu.|W każdym meczu zostawię serce na boisku.]|Pilnuję młodych, żeby ciągnęli.]"] },
  trener: { co: ["[Kiedyś chcę zostać trenerem.|Myślę o trenerce na przyszłość.] [Podpatruję <a:pana|panią>, nie powiem 😄|Notuję sobie ćwiczenia.]"], krok: ["[Zapisałem się na kurs.|Pomagam przy juniorach.]"] },
  szkolka: { co: ["[Marzę o własnej szkółce dla dzieciaków.|Chcę kiedyś otworzyć szkółkę piłkarską u siebie.] [Tam, gdzie się wychowałem, nie było nic.|Dzieciaki potrzebują boiska.]"], krok: ["[Już rozmawiam z gminą o sali.|Odkładam na to pieniądze.]"] },
  dom: { co: ["[Chcę postawić rodzicom dom.|[@Moje marzenie: kupić rodzicom dom.|Moje marzenie to kupić rodzicom dom.|Marzę, żeby kupić rodzicom dom.|Chciałbym kiedyś kupić rodzicom dom.]] [Harowali na mnie całe życie.|Należy im się.]"], krok: ["[Odkładam każdą premię.|Dlatego tak walczę o kontrakt.]"] },
  setka: { co: ["[[@Chcę zagrać sto meczów w tych barwach.|Chcę zagrać w tych barwach sto meczów.|Marzy mi się setka meczów w tej koszulce.|Chcę dobić do stu meczów w tym klubie.]|Setka meczów w tym klubie — to mój cel.] [Mało kto to ma.|Żeby zostać w historii klubu.]"], krok: ["[Pilnuję zdrowia.|Liczę każdy mecz 😄]"] },
  krol: { co: ["[Chcę zostać królem strzelców.|Korona króla strzelców — o tym marzę.] [Raz w życiu.|Choćby w jednym sezonie.]"], krok: ["[Zostaję po treningu na strzały.|Oglądam swoje pudła na wideo.]"] },
  zero: { co: ["[Chcę zrobić sezon z rekordem czystych kont.|Marzę o sezonie, w którym nikt mnie nie pokona przez kilka meczów z rzędu.]"], krok: ["[Pracuję z trenerem bramkarzy nad wyjściami.|Analizuję każdy stracony gol.]"] },
  syn: { co: ["[Chcę, żeby moje dzieciaki widziały, jak gram.|Marzę, żeby dzieci pamiętały tatę na boisku.] [Zanim skończę karierę.|Żeby były dumne.]"], krok: ["[Dlatego jeszcze nie kończę.|Dla nich gram.]"] },
};
const TEMAT_MARZENIE: DefTematu = {
  id: "marzenie", etykieta: "Marzenie", ikona: "🌟", role: ["zawodnik"], grupa: "prywatne",
  etykietaF: (c) => { const m = MARZENIA.find((x) => x.id === ch(c).marzenie); return `Marzenie: ${m?.nazwa ?? "?"}${fakt(c.po, "marzenie", "wsparcie") ? " · 🤝 wspierasz" : ""}`; },
  dostepny: (c) => { const m = ch(c).marzenie; if (!m || !MZ[m]) return false; c.cel.s_mz_co = `[${MZ[m].co.join("|")}]`; c.cel.s_mz_krok = `[${MZ[m].krok.join("|")}]`; return true; },
  pilnosc: (c) => 0.1 + c.r.os.ambicja * 0.2, powaga: 0.45, emocja: (c) => (c.r.os.ego > 0.6 ? "determinacja" : "niepewnosc"),
  npcZaczyna: ["[{zwrot}, [@mogę o coś bardziej osobistego?|mogę o coś bardziej prywatnego?|mogę zapytać o coś osobistego?|mogę o sprawę bardziej osobistą?]|{zwrot}, [@rzadko o tym mówię, ale…|nie mówię o tym często, ale…|rzadko się tym dzielę, ale…|zwykle o tym nie mówię, ale…]] {s_mz_co}"],
  trenerZaczyna: ["[{zdrob}, a o czym ty właściwie marzysz w piłce?|Powiedz mi szczerze — gdzie się widzisz za kilka lat?|Jaki masz cel? Taki prawdziwy, nie do gazety.]"],
  npcOdp: ["[Szczerze?|Dobre pytanie.|Hm…] {s_mz_co}"],
  pamiec: (c) => (fakt(c.po, "marzenie", "wsparcie") ? ["[Pamiętam, co <a:pan|pani> mi wtedy powiedział<a:|a>.|Od tamtej rozmowy pracuję jeszcze mocniej.]"] : fakt(c.po, "marzenie", "zgaszone") ? ["~chlod~[Wiem, <a:pan|pani> uważa, że to nierealne.|Ostatnio <a:usłyszałem od pana|usłyszałem od pani>, że to bujanie w obłokach.]"] : []),
  opcje: [
    { id: "wsparcie", ton: "wspierajacy", sk: { morale: 5, relacja: 3, sympatia: 4 }, fakt: "wsparcie", t: ["[Pomogę ci w tym. Ale krok po kroku.|To realne, jeśli będziesz harował. Jestem po twojej stronie.|Bez marzeń nie ma piłki. Idziemy w to.]"], dalej: (_c, o) => (o === "odrzucil" ? null : WEZEL_PLAN) },
    { id: "najpierw", ton: "stanowczy", sk: { morale: 1, relacja: 1 }, t: ["[Najpierw udowodnij to tutaj, w każdym meczu.|Dobrze, ale droga do tego wiedzie przez sobotę z {nastRywalN}.]"], dalej: (_c, o) => (o === "przyjal" ? WEZEL_PLAN : null) },
    { id: "nierealne", ton: "krytyczny", sk: { morale: -5, relacja: -3, sympatia: -3 }, fakt: "zgaszone", t: ["[Bądźmy realistami — to daleko.|Szczerze? Na dziś to bujanie w obłokach.]"] },
    { id: "nieblokuje", ton: "obietnica", sk: { morale: 4, relacja: 2 }, fakt: "nieblokuje", uwaga: "zapamięta przy ofercie", warunek: (c) => ["zagranica", "ekstraklasa", "wyzej", "reprezentacja"].includes(ch(c).marzenie ?? ""), t: ["[Jak przyjdzie oferta, która cię rozwinie — nie będę blokował.|Obiecuję: gdy pojawi się szansa wyżej, porozmawiamy uczciwie.]"] },
    { id: "zart", ton: "zartobliwy", sk: { sympatia: 2 }, t: ["[Tylko jak będziesz sławny, nie zapomnij o starym trenerze 😄|Autograf poproszę już teraz, póki tani 😄]"] },
  ],
  reakcje: { "wspierajacy.przyjal": ["[To dla mnie dużo znaczy.|Dzięki, {zwrot}. Naprawdę.|[@Nikt mi tego jeszcze nie powiedział.|Nikt mi jeszcze tego nie mówił.|Jeszcze nikt mi tego nie powiedział.|Pierwszy raz ktoś mi to mówi.]]"], "stanowczy.przyjal": ["[Wiem. Dlatego tu jestem.|Jasne. Krok po kroku.]"], "stanowczy.chlodno": ["#krotkiChlod#"], "krytyczny.przyjal": ["~smutek~[Może ma <a:pan|pani> rację…|Dobra. Przynajmniej szczerze.]"], "krytyczny.odrzucil": ["[Zobaczymy.|Udowodnię, że się <a:pan|pani> myli.|Każdy kiedyś się śmiał.]"], "obietnica.przyjal": ["[Tego chciałem usłyszeć.|Trzymam za słowo, {zwrot}.]"], "zartobliwy.przyjal": ["#reakcjaZart#"], przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"] },
  odbior: (c, ton) => (ton === "krytyczny" ? -0.25 - c.r.os.ambicja * 0.2 : ton === "wspierajacy" ? 0.15 : 0),
  poboczny: true,
};
const WEZEL_PLAN: DefWezla = {
  id: "plan", npc: ["{s_mz_krok}"], npc2: ["", "[Co <a:pan|pani> by doradził<a:|a>?|Dobrze robię?]"], emocja: "determinacja", opcje: [
    { id: "indyw", ton: "obietnica", sk: { morale: 3, relacja: 2 }, akcja: "trening_indyw", t: ["[Ułożymy ci plan indywidualny — dwa razy w tygodniu.|Dodatkowe zajęcia, ja to rozpiszę.]"] },
    { id: "regularnosc", ton: "stanowczy", sk: { morale: 1, relacja: 2 }, t: ["[Dobrze robisz. Teraz regularność — co tydzień.|Klucz to powtarzalność. Bez przestojów.]"] },
    { id: "glowa", ton: "wspierajacy", sk: { morale: 2, sympatia: 2 }, t: ["[I nie zapominaj o głowie — odpoczynek też jest treningiem.|Pamiętaj, żeby się nie spalić po drodze.]"] },
  ], reakcje: { "obietnica.przyjal": ["#reakcjaDotrzymane#"], przyjal: ["#dziekujePryw#"], chlodno: ["#chlodPryw#"], odrzucil: ["#chlodPryw#"] },
};

// ——— LĘK (zwierzenie — tylko przy zaufaniu) ———
const LK: Record<string, { co: string[]; jak: string[] }> = {
  kolano: { co: ["[Boję się poważnej kontuzji.|Każdy wślizg… [@czuję, że kolano kiedyś puści.|mam wrażenie, że kolano kiedyś nie wytrzyma.|boję się, że kolano w końcu puści.|czuję, że to kolano kiedyś mnie zawiedzie.]] [[@Widziałem, jak koledze zerwało więzadła.|Widziałem, jak koledze poszły więzadła.|Na moich oczach koledze zerwało więzadła.|Widziałem, jak kolega zerwał więzadła.]|[@Po urazie w juniorach to siedzi w głowie.|Od urazu w juniorach to siedzi mi w głowie.|Po kontuzji w juniorach to mi zostało w głowie.|To siedzi w głowie od urazu w juniorach.]]"], jak: ["[Odpuszczam pojedynki.|W głowie mam hamulec.] [Wiem, że to widać.|Nie umiem tego wyłączyć.]"] },
  lawka: { co: ["[Boję się, że młodzi mnie wygryzą.|Widzę tych osiemnastolatków — biegają jak szaleni.] [A ja mam swoje lata.|Czuję oddech na plecach.]"], jak: ["[Trenuję ponad siły i potem jestem przemęczony.|Nie śpię przed ogłoszeniem składu.]"] },
  hejt: { co: ["[[@Czytam komentarze w internecie.|Czytam, co piszą w internecie.|Czytam komentarze w sieci.|Widzę, co ludzie piszą w internecie.]|Po ostatnim meczu ktoś napisał o mnie paskudne rzeczy.] [Wiem, że nie powinienem.|To siedzi w głowie.]"], jak: ["[[@Na boisku boję się zaryzykować.|Na boisku boję się ryzyka.|Na boisku nie mam odwagi zaryzykować.|Na boisku wolę nie ryzykować, bo się boję.]|Myślę o tym w trakcie meczu.]"] },
  karne: { co: ["[Boję się karnych.|[@Jak sędzia gwiżdże jedenastkę, chowam się za plecami innych.|Jak jest jedenastka, chowam się za plecami innych.|Kiedy sędzia gwiżdże karnego, chowam się za kolegami.|Jak jest karny, to się chowam za innymi.]] [[@Od czasu, jak spudłowałem w juniorach.|Odkąd spudłowałem w juniorach.|Od tamtego pudła w juniorach.|Od kiedy spudłowałem jeszcze w juniorach.]|Nogi mi się trzęsą.]"], jak: ["[Na treningu strzelam, w meczu — nie podejdę.|W głowie widzę, jak bramkarz broni.]"] },
  koniec: { co: ["[Zaczynam myśleć, co po piłce.|Ile jeszcze pogram? Dwa sezony? Trzy?] [Nie mam planu.|Trochę mnie to przeraża.]"], jak: ["[Każdy mecz traktuję, jakby miał być ostatni.|W nocy liczę lata.]"] },
  tesknota: { co: ["[Tęsknię za domem bardziej, niż pokazuję.|Wieczorami jest ciężko — sam w mieszkaniu.] [Rodzina daleko.|Inna kultura, inne jedzenie.]"], jak: ["[Czasem nie mam siły na trening.|Na boisku zapominam, ale potem wraca.]"] },
  kasa: { co: ["[Mam na głowie raty i rachunki.|Kasa… nie dopinam się.] [Wstydzę się o tym mówić.|Nie chcę, żeby ktoś wiedział.]"], jak: ["[Biorę nadgodziny i jestem zmęczony.|Myślę o tym na treningu.]"] },
  ojciec: { co: ["[Boję się, że zawiodę ojca.|[@Ojciec był piłkarzem — wszyscy mnie z nim porównują.|Ojciec grał w piłkę — wszyscy mnie do niego porównują.|Tata był piłkarzem i każdy mnie z nim zestawia.|Ojciec był piłkarzem, a ja ciągle słyszę porównania.]] [On przychodzi na każdy mecz.|[@Po każdym meczu słyszę, co zrobiłem źle.|Po każdym meczu słucham, co zrobiłem źle.|Po każdym meczu tylko słyszę, co było źle.|Po każdym meczu ktoś mi wytyka błędy.]]"], jak: ["[Gram spięty, kiedy jest na trybunie.|Szukam go wzrokiem w trakcie meczu.]"] },
  autokar: { co: ["[Nie chciałem mówić, ale… w autokarze robi mi się niedobrze.|Mam chorobę lokomocyjną. Wstyd, nie?] [Na wyjazdy jadę jak na ścięcie.|Chłopaki się śmieją.]"], jak: ["[Wychodzę na rozgrzewkę blady jak ściana.|Pierwsze pół godziny meczu dochodzę do siebie.]"] },
  niewidoczny: { co: ["[Boję się, że nikt mnie nie zauważy.|Gram tu, a nikt z wyższych lig tu nie przyjeżdża.] [Lata lecą.|Koledzy z rocznika już grają wyżej.]"], jak: ["[Chcę za bardzo i wychodzi gorzej.|Gram pod skautów, a nie pod drużynę.]"] },
};
const TEMAT_LEK: DefTematu = {
  id: "lek", etykieta: "Coś go gryzie", ikona: "😟", role: ["zawodnik"], grupa: "prywatne",
  etykietaF: (c) => { const m = LEKI.find((x) => x.id === ch(c).lek); return etapTematu(c.po, "lek") > 0 ? `Lęk: ${m?.nazwa ?? "?"} · wracacie do tego` : "Coś go gryzie (zwierzenie)"; },
  dostepny: (c) => { const m = ch(c).lek; if (!m || !LK[m]) return false; if (zaufanie(c) < 66 && (c.po.s ?? 55) < 64 && etapTematu(c.po, "lek") === 0) return false; c.cel.s_lk_co = `[${LK[m].co.join("|")}]`; c.cel.s_lk_jak = `[${LK[m].jak.join("|")}]`; return true; },
  pilnosc: (c) => 0.15 + (1 - c.r.os.ego) * 0.2, powaga: 0.8, emocja: () => "niepokoj",
  npcZaczyna: ["[{zwrot}… mogę zamknąć drzwi?|{zwrot}, nikomu tego nie mówiłem.|{zwrot}, ufam <a:panu|pani>, więc powiem.] {s_lk_co}"],
  trenerZaczyna: ["[{zdrob}, widzę, że coś cię gryzie. Powiesz?|Ostatnio jesteś jakiś nieswój. Co jest grane?|Zamknij drzwi. Co się dzieje — tak naprawdę?]"],
  npcOdp: ["[…|Wie <a:pan|pani>…|Dobra. Powiem.] {s_lk_co}"],
  pamiec: (c) => (fakt(c.po, "lek", "wysmiany") ? ["~chlod~[Ostatnio jak mówiłem, to <a:pan|pani> to zbagatelizował<a:|a>.|Nie wiem, czy powinienem znowu o tym mówić.]"] : fakt(c.po, "lek", "pomoc") ? ["[[@Po ostatniej rozmowie trochę lepiej.|Po ostatniej rozmowie jest trochę lepiej.|Od ostatniej rozmowy trochę lepiej.|Po tamtej rozmowie trochę mi lepiej.]|Dzięki za tamto, serio.]"] : []),
  opcje: [
    { id: "dzieki", ton: "wspierajacy", sk: { morale: 5, relacja: 5, sympatia: 5 }, fakt: "pomoc", t: ["[Dzięki, że mi mówisz. To wymaga odwagi.|Dobrze, że to powiedziałeś. Zostaje między nami.|Każdy się czegoś boi. Ja też.]"], dalej: (_c, o) => (o === "odrzucil" ? null : WEZEL_LEK) },
    { id: "twardy", ton: "krytyczny", sk: { morale: -4, relacja: -3, sympatia: -4 }, fakt: "wysmiany", t: ["[Musisz być twardszy. To jest sport dla mężczyzn.|Nie ma czasu na takie rzeczy — weź się w garść.]"] },
    { id: "lekarz", ton: "stanowczy", sk: { morale: 2, relacja: 2 }, fakt: "pomoc", t: ["[Pogadasz z lekarzem klubowym — on zna ludzi, którzy pomagają w takich sprawach.|Zorganizuję ci rozmowę z kimś, kto się na tym zna. Bez wstydu.]"] },
    { id: "zart", ton: "zartobliwy", sk: { sympatia: -2 }, fakt: "wysmiany", t: ["[Spokojnie, nie taki diabeł straszny 😄|Wszyscy mamy swoje fobie — ja boję się konferencji prasowych 😄]"] },
  ],
  reakcje: { "wspierajacy.przyjal": ["~ulga~[Uff… lżej mi.|Dzięki, {zwrot}. Nie sądziłem, że to tak pomoże.|Bałem się, że <a:pan|pani> mnie wyśmieje.]"], "stanowczy.przyjal": ["~ulga~[Dobrze. Spróbuję.|Okej. Jeśli to ma pomóc…]"], "krytyczny.przyjal": ["~zawstydzenie~[Jasne… przepraszam.|Dobra. Zapomnijmy.]"], "krytyczny.odrzucil": ["[Wiedziałem, że nie powinienem nic mówić.|Okej. Więcej nie powiem.]"], "zartobliwy.przyjal": ["[Hehe… no może.|Dobra, trochę mi lżej 😄]"], "zartobliwy.odrzucil": ["[Pan się śmieje? To dla mnie poważne.|Super. Dzięki.]"], przyjal: ["#dziekujePryw#"], chlodno: ["#chlodPryw#"], odrzucil: ["#zalPryw#"] },
  odbior: (_c, ton) => (ton === "wspierajacy" ? 0.25 : ton === "zartobliwy" ? -0.35 : ton === "krytyczny" ? -0.3 : 0),
  eskalacja: ["[To jest dla pana żart?!|Zaufałem <a:panu|pani>, a <a:pan|pani> tak?!] [Więcej nic nie powiem.|Nie wierzę.]"],
  poboczny: true,
};
const WEZEL_LEK: DefWezla = {
  id: "jak", npc: ["{s_lk_jak}"], npc2: ["", "[Co mam z tym zrobić?|Da się to jakoś wyłączyć?]"], emocja: "niepewnosc", powaga: 0.7, opcje: [
    { id: "razem", ton: "obietnica", sk: { morale: 4, relacja: 3 }, t: ["[Zrobimy to razem — krok po kroku, na treningach.|Będę to obserwował i pomagał. Nie zostajesz z tym sam.]"] },
    { id: "rola", ton: "wspierajacy", sk: { morale: 3, relacja: 2 }, t: ["[Na razie dam ci zadania, w których czujesz się pewnie.|Zdejmę z ciebie trochę presji — w sobotę grasz prosto.]"] },
    { id: "skup", ton: "stanowczy", sk: { morale: 1, relacja: 1 }, t: ["[Skup się na tym, na co masz wpływ: trening, sen, jedzenie.|Rób swoje. Reszta przyjdzie.]"] },
  ], reakcje: { przyjal: ["#dziekujePryw#"], chlodno: ["#chlodPryw#"], odrzucil: ["#chlodPryw#"] },
};

// ——— RELACJE W SZATNI ———
const zz = (s: StanGry, id?: string): Zawodnik | undefined => (id ? s.zawodnicy[id] : undefined);
/** „z Krzysztofem Maciejewskim” / „ze Stanisławem…”; przy niepewnej odmianie: „— Imię Nazwisko”. */
function zNarz(x: Zawodnik): string { const a = imieP(x.imie, "N"), b = nazwiskoP(x.nazwisko, "N"); if (!a || !b) return `— ${x.imie} ${x.nazwisko}`; const t = `${a} ${b}`; return (/^(s|z|ś|ż|ź)[^aeiouyąęó]/i.test(t) || /^mn/i.test(t) ? "ze " : "z ") + t; }
const TEMAT_KUMPEL: DefTematu = {
  id: "rel_kumpel", etykieta: "Kumpel z szatni", ikona: "🤝", role: ["zawodnik"], grupa: "szatnia",
  etykietaF: (c) => { const x = zz(c.s, ch(c).przyjaciel); return x ? `Przyjaźń ${zNarz(x)}` : "Kumpel z szatni"; },
  dostepny: (c) => {
    const x = zz(c.s, ch(c).przyjaciel); if (!x) return false; c.cel.kumpel = x.id;
    const wsp = ch(c).pasje.find((p) => charakterKolegi(c.s, x).some((q) => q.id === p.id));
    const wspN = wsp ? [...PASJE, ...TEMATY_ROLI].find((p) => p.id === wsp.id)?.nazwa(wsp.d).split(" — ")[0].toLowerCase() : undefined;
    c.cel.s_kp_wspolne = wspN ? `[Łączy nas też wspólna pasja: ${wspN}.|I jeszcze jedno nas łączy: ${wspN}.]` : "";
    c.cel.s_kp_skad = c.r.z?.bio?.m && x.bio?.m === c.r.z.bio.m ? "[jesteśmy z jednej miejscowości|znamy się od podstawówki, z jednej wsi]" : x.kraj && x.kraj === c.r.kraj ? "[mówimy tym samym językiem — to dużo daje|on mi tu wszystko pokazał]" : "[[@jeździmy razem na treningi|dojeżdżamy razem na treningi|razem jeździmy na zajęcia]|[@siedzimy obok siebie w szatni od lat|od lat mamy szafki obok siebie|od lat siedzimy w szatni koło siebie]|[@znamy się jeszcze z juniorów|znamy się od juniorów|znamy się jeszcze z czasów juniorskich]]";
    return true;
  },
  pilnosc: (c) => { const x = zz(c.s, c.cel.kumpel ?? ch(c).przyjaciel); return 0.1 + (x && x.morale < 45 ? 0.35 : 0); }, powaga: 0.3, emocja: () => "radosc",
  npcZaczyna: ["[{zwrot}, sprawa o {kumpelMs}.|{zwrot}, chodzi o {kumpelB}.|{zwrot}, chodzi o kumpla — {kumpel}.|{zwrot}, sprawa kolegi: {kumpel}.] [[@Wie <a:pan|pani>, że to mój najlepszy kumpel w drużynie?|Wie <a:pan|pani>, że to mój najlepszy kolega w drużynie?|To mój najbliższy kumpel w szatni, wie <a:pan|pani>?|Wie <a:pan|pani>, że trzymamy się razem jak nikt w drużynie?]|My {s_kp_skad}.] [Ostatnio coś jest nie tak.|Martwię się trochę o niego.|[@Chciałem tylko, żeby <a:pan|pani> wiedział<a:|a>, że on bardzo chce grać.|Chciałem tylko, żeby <a:pan|pani> wiedział<a:|a>, że jemu bardzo zależy na grze.|Chciałem tylko powiedzieć, że on naprawdę chce grać.|Niech <a:pan|pani> wie, że on bardzo chce grać.]]"],
  trenerZaczyna: ["[Widzę, że {zKumpelN} trzymacie się razem.|Ty i {kumpel} — to jakaś stara przyjaźń?|Często widzę cię {zKumpelN}.] [Opowiedz.|Skąd się znacie?]"],
  npcOdp: ["[Haha, no.|A, to długa historia.|Hehe.|No, jasne.] [My {s_kp_skad}.|{zKumpelN} {s_kp_skad}.] [{s_kp_wspolne}|[@Jak jeden gra słabo, drugi go podnosi.|Jak jeden ma gorszy dzień, drugi go podnosi.|Jak jednemu nie idzie, drugi go ciągnie.|Jak jeden słabnie, drugi go podciąga.]|To mój brat, tylko z innej matki 😄]"],
  opcje: [
    { id: "fajnie", ton: "wspierajacy", sk: { morale: 2, sympatia: 3, szatnia: 1 }, t: ["[Fajnie, że trzymacie się razem — taka szatnia wygrywa mecze.|Takie przyjaźnie budują drużynę.]"] },
    { id: "pociagnij", ton: "stanowczy", sk: { relacja: 2, sympatia: 1 }, akcja: "kumpel_morale", uwaga: "kolega: morale w górę", t: ["[To pociągnij go — ostatnio potrzebuje kogoś obok.|Masz na niego wpływ. Pomóż mu wrócić do formy.]"] },
    { id: "klika", ton: "krytyczny", sk: { sympatia: -3, szatnia: 0.5 }, t: ["[Tylko bez klik w szatni — jedna drużyna.|Przyjaźń przyjaźnią, ale na boisku nie ma kumpli.]"] },
    { id: "zart", ton: "zartobliwy", sk: { sympatia: 3 }, t: ["[Wy to jak stare małżeństwo 😄|Następnym razem posadzę was w autokarze osobno, zobaczymy, czy przeżyjecie 😄]"] },
  ],
  reakcje: { "wspierajacy.przyjal": ["[No właśnie!|Dokładnie, {zwrot}.] [Przekażę mu.|On by się ucieszył, słysząc to.]"], "stanowczy.przyjal": ["[Jasne, zajmę się nim.|Ogarnę go, spokojnie.]"], "krytyczny.przyjal": ["#krotkaZgoda#"], "krytyczny.odrzucil": ["[Klika? To jest przyjaźń, nie klika.|Nie rozumiem, o co chodzi.]"], "zartobliwy.przyjal": ["#reakcjaZart#"], przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"] },
  poboczny: true,
};
const charKol = new Map<string, { id: string }[]>();
przyNowejGrze(() => charKol.clear()); // łatka 1.14: bez pamięci poprzedniej gry
function charakterKolegi(s: StanGry, x: Zawodnik): { id: string }[] {
  const k = `${x.id}|${s.sezon}`; let v = charKol.get(k);
  if (!v) { v = x.realny ? [] : pasjeOsoby(x.dna ?? haszDna("zawodnik:" + x.id), infoOsoby(s, { rola: "zawodnik", wiek: x.wiek, kraj: x.kraj, plec: "M", z: x })); if (charKol.size > 3000) charKol.clear(); charKol.set(k, v); }
  return v;
}
const TEMAT_KONFLIKT: DefTematu = {
  id: "rel_konflikt", etykieta: "Spięcie w szatni", ikona: "⚡", role: ["zawodnik"], grupa: "szatnia",
  etykietaF: (c) => { const x = zz(c.s, ch(c).konflikt); return x ? `Spięcie ${zNarz(x)}` : "Spięcie w szatni"; },
  dostepny: (c) => { const x = zz(c.s, ch(c).konflikt); if (!x) return false; c.cel.wrog = x.id; return true; },
  pilnosc: (c) => 0.3 + c.r.os.temperament * 0.35, powaga: 0.6, emocja: (c) => (c.r.os.temperament > 0.6 ? "zlosc" : "frustracja"),
  npcZaczyna: ["[{zwrot}, [@dłużej tego nie wytrzymam.|dłużej tak nie dam rady.|już tego nie wytrzymuję.|dłużej tak nie mogę.]|{zwrot}, muszę coś powiedzieć o {wrogMs}.|Albo coś <a:pan|pani> zrobi {zWrogN}, albo ja coś zrobię.] [{wrogNazw} ciągle mi docina.|[@Na treningu {wrogNazw} wjechał we mnie od tyłu — celowo.|{wrogNazw} wjechał we mnie na treningu od tyłu, specjalnie.|Na treningu {wrogNazw} specjalnie wjechał mi w nogi od tyłu.|Na zajęciach {wrogNazw} wszedł we mnie od tyłu — z premedytacją.]|[@Z nim nie da się grać — wszystko robi pod siebie.|Z nim się nie da grać — wszystko pod siebie.|Nie da się z nim grać, wszystko robi pod siebie.|Z nim się nie gra, on gra tylko dla siebie.]|{wrogNazw} gada o mnie za plecami.] [Wszyscy to widzą.|Mam dość.|Niech <a:pan|pani> coś z tym zrobi.]"],
  trenerZaczyna: ["[Co jest między tobą a {wrogN}?|Widziałem tę scenę {zWrogN} na treningu. O co chodzi?|Ty i {wrog} — mamy problem?]"],
  npcOdp: ["[Niech <a:pan|pani> jego zapyta.|Ja? To on zaczął!|Nic nie ma.] [{wrog} od początku mnie nie trawi.|[@Chodzi o miejsce w składzie, wiadomo.|Chodzi o miejsce w składzie, jasne.|Wiadomo, chodzi o skład.|Chodzi o miejsce w składzie, nie ma co ukrywać.]|Wjeżdża we mnie na każdym treningu.] [[@Ja nie będę udawał, że jest okej.|Nie będę udawał, że wszystko gra.|Nie będę mówił, że jest dobrze.|Ja nie będę udawał, że jest w porządku.]|Mam swoją godność.]"],
  pamiec: (c) => (fakt(c.po, "rel_konflikt", "pogodzeni") ? ["[Myślałem, że po tamtej rozmowie będzie spokój.|Wiem, że podaliśmy sobie ręce, ale…]"] : []),
  opcje: [
    { id: "pogodze", ton: "wspierajacy", sk: { morale: 2, relacja: 2, szatnia: 2 }, akcja: "pogodzenie", fakt: "pogodzeni", uwaga: "rozmowa we trzech — relacja się poprawi", t: ["[Siadamy we trzech — ty, on i ja. Wyjaśnimy to.|Jutro po treningu rozmawiamy we trzech. Bez krzyków.]"], dalej: (_c, o) => (o === "przyjal" || o === "chlodno" ? WEZEL_POGODZENIE : null) },
    { id: "sami", ton: "stanowczy", sk: { relacja: 1, szatnia: 0.5 }, akcja: "sami_wyjasnijcie", t: ["[Jesteście dorośli. Wyjaśnijcie to sami — do piątku.|Nie będę was niańczył. Dogadajcie się.]"] },
    { id: "strona", ton: "obietnica", sk: { morale: 4, relacja: 3, szatnia: -1.5 }, akcja: "biore_strone", uwaga: "kolega to odczuje; szatnia patrzy", t: ["[Masz rację. Porozmawiam z nim ostro.|Wiem, że to on przesadza. Zajmę się tym.]"] },
    { id: "obaj", ton: "grozba", sk: { morale: -2, relacja: -2, szatnia: 1 }, akcja: "sami_wyjasnijcie", t: ["[Jeszcze jedna kłótnia i obaj siadacie na ławce.|Następne spięcie — kara dla obu. Bez dyskusji.]"] },
    { id: "zart", ton: "zartobliwy", sk: { sympatia: 1 }, t: ["[To może rozstrzygniecie to w karnych po treningu? 😄|Zrobię was parą w ćwiczeniach do końca rundy 😄]"] },
  ],
  reakcje: { "wspierajacy.przyjal": ["[Dobra. [@Ale niech on też przyjdzie z otwartą głową.|Ale niech on też przyjdzie z otwartą głową, nie tylko ja.|Ale on też musi przyjść z otwartą głową.|Ale niech on też będzie gotów pogadać.]|Okej, spróbujmy.]"], "wspierajacy.chlodno": ["[No… niech będzie. Ale nic nie obiecuję.|Zobaczymy, czy on w ogóle przyjdzie.]"], "stanowczy.przyjal": ["[Dobra, pogadam z nim.|Jasne. Spróbuję.]"], "stanowczy.odrzucil": ["[Z nim się nie da!|<a:Pan|Pani> nie rozumie.]"], "obietnica.przyjal": ["~ulga~[Dzięki. Wiedziałem, że <a:pan|pani> to widzi.|No. Ktoś w końcu to powiedział.]"], "grozba.przyjal": ["[Rozumiem. Nie będzie problemu.|Jasne. Spokój.]"], "grozba.odrzucil": ["[Czyli ja też dostanę za niego? Super.|Fajnie. Kara za to, że on zaczyna.]"], "zartobliwy.przyjal": ["[Haha… w karnych bym go pokonał 😄|Dobra, może i tak.]"], "zartobliwy.odrzucil": ["[To nie jest śmieszne.|Dla <a:pana|pani> żart, dla mnie codzienność.]"], przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"] },
  odbior: (c, ton) => (ton === "obietnica" ? 0.2 : ton === "grozba" ? -0.1 - c.r.os.ego * 0.2 : 0),
  eskalacja: ["[Czyli to ja jestem winny?!|Nie wierzę! Zawsze ja!] [[@On robi, co chce, a ja mam siedzieć cicho?!|On robi, co mu się podoba, a ja mam siedzieć cicho?!|Jemu wszystko wolno, a ja mam milczeć?!|On sobie robi, co chce, a ja mam nic nie mówić?!]|Super. Niech on gra, ja odpoczywam!]"],
};
const WEZEL_POGODZENIE: DefWezla = {
  id: "pogodzenie", npc: ["[Ale on pierwszy zaczął.|Dobra. [@Ale niech on przeprosi pierwszy.|Ale to on ma przeprosić pierwszy.|Ale niech on pierwszy wyciągnie rękę.|Ale pierwszy krok należy do niego.]|Spróbuję. Ale jak znowu zacznie…]"], emocja: "niepewnosc", opcje: [
    { id: "obaj", ton: "stanowczy", sk: { szatnia: 1, relacja: 1 }, t: ["[Obaj podacie sobie ręce. Nie ma pierwszego i drugiego.|Kto zaczął, to nieważne. Ważne, kto skończy.]"] },
    { id: "ty", ton: "wspierajacy", sk: { morale: 1, relacja: 2, szatnia: 1 }, t: ["[Ty wyciągnij rękę pierwszy — pokaż klasę.|Bądź mądrzejszy. Zrób pierwszy krok.]"] },
  ], reakcje: { przyjal: ["[Dobra. Zrobię to.|Okej. Dla drużyny.]"], chlodno: ["[Zobaczymy.|Mhm.]"], odrzucil: ["[Ja? Pierwszy? Nie ma mowy.|Jeszcze czego.]"] },
};

export const TEMATY_OSOBISTE: DefTematu[] = [
  ...[...PASJE, ...TEMATY_ROLI].map(tematPasji),
  ...PRYW.map(tematPrywatny),
  TEMAT_RODZINA, TEMAT_MARZENIE, TEMAT_LEK, TEMAT_KUMPEL, TEMAT_KONFLIKT,
];
export const defPrywatna = (kod: string) => PRYW_POZYCZ.get(kod);

/** Podpowiedzi o tematach ukrytych (UI): zwierzenie wymaga zaufania. */
export function tematyUkryte(s: StanGry, r: { rola: string; z?: Zawodnik }, c: Ctx): string[] {
  if (r.rola !== "zawodnik" || !r.z) return [];
  const out: string[] = [];
  const h = ch(c);
  if (h.lek && etapTematu(c.po, "lek") === 0 && zaufanie(c) < 66 && (c.po.s ?? 55) < 64) out.push("🔒 Wyczuwasz, że coś go gryzie — zbuduj zaufanie (≥ 66%) albo sympatię, a sam się otworzy.");
  for (const d of PRYW) if (d.zaufanie && zaufanie(c) < d.zaufanie && h.prywatne.some((w) => w.kod === d.kod) && etapTematu(c.po, "pr:" + d.kod) === 0) out.push(`🔒 Sprawa prywatna (${d.ikona}) — powie więcej przy zaufaniu ≥ ${d.zaufanie}%.`);
  void s;
  return out;
}
