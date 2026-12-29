// [mecz3d] 2.1.24 — strażnik sterowania w nowej scenie meczu (MeczGrany3D) i jej montażu (MeczNaZywo):
//  (a) przycisk akcji w kluczowym momencie idzie tą samą ścieżką co panel decyzji (decyduj: wybierzDecyzje + wznowienie tempa),
//      a przy tempie 0 scena pokazuje wyraźne „Wznów grę” (pauza przy decyzji nie zawiesza meczu);
//  (b) „Śledź zawodnika” włączone w trakcie meczu od razu steruje (synchronizacja o.sterowany), menedżer bez śledzenia po
//      pierwszym ruchu gałką/przycisku steruje zawodnikiem najbliżej piłki (z histerezą, nie bramkarzem);
//  (c) kariera zawodnika: ZMIANA nie przełącza na kolegę („z oczu zawodnika”);
//  (d) przy oprawie rozgrywek (most sesji 7) scena dalej podpisuje AUT, RZUT ROŻNY, RZUT WOLNY, RZUT OD BRAMKI (PRZERWA, KONIEC, POWTÓRKA, SPALONY, KARNY — oprawa sesji 7).
//   npx tsx scripts/mecz3d/straznikSterowania.ts
import fs from "node:fs"; import path from "node:path";
const GRA = path.resolve(__dirname, "../..");
const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");
const mg = czytaj("src/ui/mecz3d/MeczGrany3D.tsx"), mz = czytaj("src/ui/MeczNaZywo.tsx");
let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
ok(/onDecyzja=\{decyduj\}/.test(mz) && /if \(o\.onDecyzja\) o\.onDecyzja\(d\); else wybierzDecyzje\(m, d\)/.test(mg), "(a) przycisk sceny w kluczowym momencie = panel decyzji (decyduj: wybierzDecyzje + wznowienie)");
ok(/onWznow=\{\(\) => graj\(ostatniaPr \|\| 1\)\}/.test(mz) && /testID="wznow-gre-3d"/.test(mg) && /\(o\.tempo \?\? 1\) === 0/.test(mg), "(a) tempo 0 → wyraźne „Wznów grę” w scenie (MeczNaZywo.graj)");
ok(/useEffect\(\(\) => \{ if \(o\.sterowany\) setSter\(o\.sterowany\); \}, \[o\.sterowany\]\)/.test(mg), "(b) „Śledź zawodnika” w trakcie meczu — sterowanie od razu (synchronizacja o.sterowany)");
ok(/autoSter\.current && !oRef\.current\.sterowany && !s\.karieraZawodnika/.test(mg) && /c\.bramkarz\) continue; const dd = Math\.hypot/.test(mg) && /nd \+ 2 < dObecny/.test(mg), "(b) menedżer bez śledzenia — najbliższy przy piłce (bez bramkarza, histereza 2 m) po pierwszym ruchu");
ok(/if \(a === "zmiana" && s\.karieraZawodnika\) return;/.test(mg), "(c) kariera zawodnika — ZMIANA nie przełącza na kolegę");
const hud = czytaj("src/ui/mecz3d/hud/Hud.tsx"), rz = czytaj("src/ui/mecz3d/rdzen/rezyser.ts");
ok(/<Tabelka t=\{tab\} tylkoNapis=\{mostOprawyAktywny\(\)\}/.test(mg) && /if \(tylkoNapis\) return t\.napis && !NAPISY_MOSTU\.has\(t\.napis\)/.test(hud)
  && ["AUT", "RZUT ROŻNY", "RZUT WOLNY", "RZUT OD BRAMKI"].every((n) => rz.includes(`"${n}"`)) && ["SPALONY", "RZUT KARNY", "PRZERWA", "KONIEC MECZU", "POWTÓRKA"].every((n) => new RegExp(`NAPISY_MOSTU = new Set\\(\\[[^\\]]*"${n}"`).test(hud)), "(d) napisy AUT / ROŻNY / WOLNY / OD BRAMKI także przy oprawie rozgrywek (bez dublowania tego, co daje oprawa sesji 7)");
ok(/NAPISY_SCENY_PRZY_OPRAWIE = new Set\(\["aut", "rozny", "wolny", "obok"\]\)/.test(mg) && /mostOprawyAktywny\(\) && warstwaPlanszAktywna\(\)\) \{\s*try \{ pokazPlansze\("napisSytuacji", \{ tekst: napis \}/.test(mg),
  "(d) przy oprawie rozgrywek te 4 napisy idą kolejką plansz sesji 7 (wygląd oprawy, bez nakładania na jej plansze)");
// audyt koordynatora 2.1.24: opaska kapitana i haki dla sesji 5 i 7
ok(/strojMeczu\(s, m, z\.klubId, \{ bezEdycji: true, kit: [^}]*\}\)\.opaski\(true\)\?\.kapitan/.test(mg) && /opaskaKapitana3D\(p\.rig, id === kapitanowie\[c\.sd\] \? opaskaSd\[c\.sd\] : null/.test(mg) && /opaskaKapitana3D\(p\.rig, kap \? opaskaSd\[c\.sd\] : null/.test(mg) && !/opaskaKapitana3D\(p\.rig, \{ kolor: "#f2c418"/.test(mg),
  "opaska kapitana w barwach klubu / wg rozgrywek (strojMeczu jak stara scena), liczona raz na drużynę");
ok(/const aktualizujOpaski = /.test(mg) && /aktualizujOpaski\(\); \/\/ opaska kapitana przechodzi/.test(mg) && /kapitanowie\[sd\] = nowy; if \(stary\) nalozOpaske\(stary, false\); nalozOpaske\(nowy, true\)/.test(mg),
  "opaska przechodzi na nowego kapitana po zmianie / czerwonej / urazie (m[sd].opaska)");
const hk = czytaj("src/ui/mecz3d/haki.ts");
ok(/wywolajHakiPostaci\(p, kh\)/.test(mg) && /const otoczenie = zalozOtoczenie\(/.test(mg) && /otoczenie\.klatka\(teraz \/ 1000, dt/.test(mg) && /otoczenie\.zwolnij\(\); u\?\.zwolnij\(scena\)/.test(mg)
  && /export function zarejestrujHakPostaci/.test(hk) && /export function zarejestrujHakOpcjiPostaci/.test(hk) && /\.\.\.wyglad3D\(z, \{ poziom: m\.poziom \}\), \.\.\.oh, \.\.\.strojDyscypliny/.test(mg) && /export function zarejestrujHakOtoczenia/.test(hk), "haki sceny: postać (sesja 5, generator ubioru) i otoczenie (sesja 7: założenie, klatka, jakość, sprzątanie)");
const sterow = czytaj("src/ui/mecz3d/hud/Sterowanie.tsx");
ok(/const KOPNIECIA: ReadonlySet<Akcja> = new Set<Akcja>\(\["strzal", "podanieZiemia", "prostopadle", "podanieGora"\]\)/.test(mg) && /setKopniecie\(!!m\.oczy\?\.moment \|\| /.test(mg)
  && /nieaktywne=\{kopniecie \? undefined : KOPNIECIA\}/.test(mg) && /onStartShouldSetResponder: \(\) => !nieaktywny/.test(sterow) && /czynny: !nieaktywny/.test(sterow),
  "2.1.x: strzał i podania poza momentem silnika (i poza wznowieniem bramkarza) — przycisk nieaktywny, nie udaje");
ok(/export function zarejestrujHakZdarzen/.test(hk) && /wywolajHakiZdarzen\(\{ rodzaj: rz, id: z\.kto/.test(mg) && /rodzaj: "kontuzja"/.test(mg) && /rodzaj: "koniec"/.test(mg) && /rodzaj: "kartka"/.test(mg),
  "hak zdarzeń (sesja 5 — emocje): gol, strzał obok, obrona, faul, kartka z szyny rdzenia; kontuzja i koniec z silnika");
ok(/const nowaScena = !bez3D && !staraScena/.test(mz) && /testID="powtorka-akcji-3d"/.test(mz) && /<MeczGrany3D key=\{`powt-\$\{powtAkcji\.id\}`\} bezPowloki s=\{s\} m=\{m\} stroje=\{stroje\} tempo=\{1\} powtorkaAkcji=\{powtAkcji\}/.test(mz)
  && (mz.match(/if \(nowaScena\)/g) ?? []).length >= 3 && /wstrzymajRender=\{panelMeczu \|\| !!powtAkcji\}/.test(mz) && /testID="zamknij-powtorke-3d"/.test(mz),
  "(e) „Powtórka gola” i „Skróty” (w meczu, w analizie, po meczu) odtwarzają akcję w nowej scenie; mecz stoi pod spodem, „Wróć do meczu” wznawia");
ok(!/rnd\(|szansa\(|Math\.random\(/.test(mg.slice(mg.indexOf("const akcja = "), mg.indexOf("const mojeSd"))), "sterowanie bez losowania (wynik i strumień losów bez zmian)");
{ const prog = Number(/PROG_SPRINTU = ([\d.]+)/.exec(sterow)?.[1]), rdz = Number(/this\.sprint \|\| w >= ([\d.]+)/.exec(czytaj("src/ui/mecz3d/rdzen/odgrywacz.ts"))?.[1]);
  ok(prog > 0 && prog <= 0.5 && prog === rdz && !/podpis: "SPRINT"|akcja: "sprint"/.test(sterow), `sprint w gałce od połowy wychylenia (HUD ${prog} = rdzeń ${rdz}), bez osobnego przycisku`); }
{ // 2.2.0: pasek siły (przytrzymanie = mocniej i dalej) — strzał i wszystkie podania; wślizg / zwód / zmiana / osłona bez siły
  const st = fs.readFileSync("src/ui/mecz3d/hud/Sterowanie.tsx", "utf8"), zSila = [...st.matchAll(/akcja: "(\w+)", podpis: "[^"]+"(, sila: true)?/g)];
  const ma = (a: string) => !!zSila.find((x) => x[1] === a)?.[2];
  ok(["strzal", "podanieZiemia", "podanieGora", "prostopadle"].every(ma) && !["wslizg", "zwod", "zmiana", "oslona"].some(ma) && /<PasekSily /.test(st), "pasek siły: strzał, podanie, prostopadłe i górą; wślizg, zwód, zmiana i osłona bez siły");
}
console.log(bledy ? `\n✗ ${bledy}` : "\n✓ strażnik sterowania MeczGrany3D");
process.exit(bledy ? 1 : 0);
