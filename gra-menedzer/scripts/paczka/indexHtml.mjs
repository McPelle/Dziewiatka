// index.html gry (PWA) — szablon wydzielony z scripts/build-strona.mjs (łatka „punkt 44”), żeby testy aktualizacji
// (scripts/latka-aktualizacja/, scripts/konferencja-restart/pasek.mjs) budowały stronę tym samym kodem co wydanie.
// Wklejane skrypty: scripts/paczka/pasekAktualizacji.js (pasek „Nowa wersja”), scripts/paczka/aktualizacja.js (sprawdzanie wersji
// przy starcie, ekran pobierania z postępem, przejście na najnowszą wersję).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TU = dirname(fileURLToPath(import.meta.url));
const skrypt = (kod) => kod.replace(/<\/script/gi, "<\\/script");
export const PASEK_AKTUALIZACJI = () => readFileSync(join(TU, "pasekAktualizacji.js"), "utf8");
export const AKTUALIZACJA = () => readFileSync(join(TU, "aktualizacja.js"), "utf8");

/** @param {{ wIk: string, ikonaStartu: string, skrypty: [string, number][], hash: string, numer: string, wersjaSw: string, pasek?: string, aktualizacja?: string }} o */
export function kodIndexHtml({ wIk, ikonaStartu, skrypty, hash, numer, wersjaSw, pasek = PASEK_AKTUALIZACJI(), aktualizacja = AKTUALIZACJA() }) {
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no, interactive-widget=resizes-content" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black" />
<meta name="apple-mobile-web-app-title" content="Dziewiątka: Piłkarski Świat" />
<meta name="application-name" content="Dziewiątka: Piłkarski Świat" />
<meta name="description" content="Dziewiątka: Piłkarski Świat — polska gra piłkarska: kariera menedżera i kariera zawodnika w jednym świecie, od klasy C po Ekstraklasę." />
<meta property="og:title" content="Dziewiątka: Piłkarski Świat" />
<meta property="og:description" content="Polska gra piłkarska: kariera menedżera i kariera zawodnika — od klasy C po Ekstraklasę." />
<meta name="theme-color" content="#0e1a2e" />
<title>Dziewiątka: Piłkarski Świat</title>
<link rel="manifest" href="./manifest.webmanifest" />
<link rel="apple-touch-icon" href="./ikona-180.png?v=${wIk}" />
<link rel="icon" type="image/png" sizes="512x512" href="./ikona-512.png?v=${wIk}" />
<style id="expo-reset">
  html, body { height: 100%; background: #06130d; overscroll-behavior: none; } /* iOS/Android: bez „gumki” całego dokumentu — gest zostaje w liście, którą przewija palec */
  body { overflow: hidden; margin: 0; }
  #root { display: flex; height: 100%; flex: 1; } /* pasek „home” iPhone’a: odstęp daje SafeAreaView gry (env(safe-area-inset-bottom)) — tu bez drugiego odjęcia, inaczej 34 px pustego pasa */
  /* pasek nowej wersji (scripts/paczka/pasekAktualizacji.js): u GÓRY pod wycięciem — nie na przyciskach gry i dolnym pasku zakładek;
     pierwsze 1,5 s bez dotyku (.blokada: tapnięcie przechodzi do gry), w trakcie meczu/konferencji/rozmowy niewidoczny */
  #nowa-wersja { position: fixed; left: 10px; right: 10px; top: calc(8px + env(safe-area-inset-top)); z-index: 99999; display: none;
    background: #ffce47; color: #15300c; border-radius: 14px; padding: 10px 12px; font: 700 13px -apple-system, system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.45);
    transform: translateY(-140%); opacity: 0; transition: transform .35s ease-out, opacity .35s ease-out; max-width: 560px; margin: 0 auto; }
  #nowa-wersja.widoczny { transform: none; opacity: 1; }
  #nowa-wersja.blokada { pointer-events: none; }
  #nowa-wersja.blokada button { opacity: .55; }
  #nowa-wersja .nw-przyciski { display: flex; gap: 8px; margin-top: 8px; justify-content: flex-end; }
  #nowa-wersja button { min-height: 40px; background: #15300c; color: #ffce47; border: 0; border-radius: 10px; padding: 8px 14px; font: 800 13px -apple-system, system-ui, sans-serif; }
  /* punkt 44: w trakcie pobierania nowej wersji pasek pokazuje postęp — bez przycisków, nie przyjmuje dotyku */
  #nw-postep { display: none; margin-top: 7px; height: 5px; border-radius: 3px; background: rgba(21,48,12,.25); overflow: hidden; }
  #nw-postep-pasek { height: 100%; width: 0; background: #15300c; transition: width .3s; }
  #nowa-wersja.pobieranie { pointer-events: none; padding: 8px 12px; font-size: 12px; opacity: .96; }
  #nowa-wersja.pobieranie #nw-postep { display: block; }
  #nowa-wersja.pobieranie .nw-przyciski { display: none; }
  #nowa-wersja button#nw-pozniej { background: transparent; color: #15300c; border: 1px solid rgba(21,48,12,.45); }
  /* ikona i napis pojawiają się RAZEM: ikona jest w samym HTML (data URI), a napis czeka na jej zdekodowanie (awaryjnie 1,5 s) */
  #start:not(.gotowy) .napis, #start:not(.gotowy) #startIkona { visibility: hidden; }
  #start { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; flex-direction: column; color: #ffce47; font: 800 22px -apple-system, system-ui, sans-serif; background: #06130d; z-index: 1; }
</style>
</head>
<body>
<noscript>Włącz JavaScript, aby uruchomić grę.</noscript>
<div id="start"><img id="startIkona" src="${ikonaStartu}" width="96" height="96" decoding="sync" style="border-radius:22px" alt="" /><div class="napis" style="margin-top:14px">DZIEWIĄTKA</div><div class="napis" style="font-size:11px;letter-spacing:4px;margin-top:4px">PIŁKARSKI ŚWIAT</div><div class="napis" id="startNapis" style="font-size:12px;color:#9fb3a6;margin-top:6px">Ładowanie gry…</div>
  <div id="postep" style="display:none;margin-top:10px;width:220px;height:6px;border-radius:3px;background:#1c3326;overflow:hidden"><div id="postepPasek" style="height:100%;width:0;background:#ffce47;transition:width .3s"></div></div>
  <div id="wolno" style="display:none;margin:10px 26px 0;font:500 11px -apple-system,system-ui,sans-serif;color:#9fb3a6;text-align:center"></div>
  <div id="blad" style="display:none;margin:14px 22px 0;font:600 12px -apple-system,system-ui,sans-serif;color:#ff8a8a;text-align:center;word-break:break-word"></div>
  <button id="napraw" style="display:none;margin-top:16px;background:#ffce47;color:#15300c;border:0;border-radius:12px;padding:12px 16px;font:800 14px -apple-system,system-ui,sans-serif">Napraw i uruchom ponownie</button>
  <div id="naprawOpis" style="display:none;margin:8px 26px 0;font:500 11px -apple-system,system-ui,sans-serif;color:#9fb3a6;text-align:center">Ponawia pobieranie tego, czego brakuje. Twoje zapisy kariery zostają.</div>
</div>
<div id="root"></div>
<div id="nowa-wersja" role="status"><span id="nw-tekst">⚽ Nowa wersja gry jest gotowa. Kariera zapisze się i wróci na ten sam ekran.</span><div id="nw-postep"><div id="nw-postep-pasek"></div></div><div class="nw-przyciski"><button id="nw-pozniej" type="button">Później</button><button id="nw-ok" type="button">Uruchom ponownie</button></div></div>
<script>window.__WERSJA = "${hash.slice(0, 6)}"; window.__WERSJA_NUMER = "${numer}"; window.__WERSJA_SW = "${wersjaSw}";</script>
<script>${skrypt(pasek)}</script>
<script>${skrypt(aktualizacja)}</script>
<script>
  (function () {
    var start = document.getElementById("start");
    (function () { // pokaż ikonę i napis jednocześnie
      var ik = document.getElementById("startIkona"), pokaz = function () { start.classList.add("gotowy"); };
      if (ik.complete && ik.naturalWidth) pokaz(); else { ik.onload = ik.onerror = pokaz; setTimeout(pokaz, 1500); }
      if (ik.decode) ik.decode().then(pokaz, pokaz);
    })();
    // diagnostyka: błąd uruchomienia widoczny na ekranie ładowania + przycisk naprawy
    function pokazBlad(t) { var b = document.getElementById("blad"); if (b && start.isConnected) { b.style.display = "block"; b.textContent = "Błąd: " + t; } pokazNaprawe(); }
    function pokazNaprawe() { if (!start.isConnected) return; document.getElementById("napraw").style.display = "inline-block"; document.getElementById("naprawOpis").style.display = "block"; }
    window.addEventListener("error", function (e) { pokazBlad((e && (e.message || (e.error && e.error.message))) || "nieznany"); });
    window.addEventListener("unhandledrejection", function (e) { if (!document.getElementById("root").children.length) pokazBlad(String(e && e.reason && (e.reason.message || e.reason))); });
    // 1.6.4: ŁADOWANIE Z POSTĘPEM (zgłoszenie: iPhone, PWA, 3G — „Ładowanie gry…” bez końca po aktualizacji). Skrypty startowe
    // pobierane fetch() z licznikiem bajtów („Pobieranie aktualizacji X / Y MB”), zapisywane w pamięci podręcznej (ta sama co
    // service workera) i dopiero potem wstawiane jako <script src> po kolei — drugie zapytanie trafia w pamięć, nie w sieć.
    // Przycisk naprawy: dopiero gdy pobieranie STOI (25 s bez bajtów) albo gra nie wystartowała 20 s po wczytaniu skryptów.
    var L = window.__dzLadowanie = { skrypty: ${JSON.stringify(skrypty)}, bajty: 0, gotowe: false, ostatni: Date.now(), t0: Date.now(), ab: null };
    var MB = function (b) { return (b / 1048576).toFixed(1).replace(".", ","); };
    var RAZEM = L.skrypty.reduce(function (a, s) { return a + s[1]; }, 0);
    var aktualizacja = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    function znacznik(wl) { // znacznik dla instalującego się service workera: strona pobiera — nie konkuruj o łącze
      if (!window.caches) return; caches.open("dz-stan").then(function (c) { return wl ? c.put("./__laduje", new Response(String(Date.now()))) : c.delete("./__laduje"); }).catch(function () {});
    }
    function pokazPostep() {
      if (L.gotowe || !start.isConnected) return;
      var el = Date.now() - L.t0; if (el < 1200) return;
      document.getElementById("postep").style.display = "block";
      document.getElementById("postepPasek").style.width = Math.min(100, 100 * L.bajty / RAZEM).toFixed(1) + "%";
      document.getElementById("startNapis").textContent = (aktualizacja ? "Pobieranie aktualizacji " : "Pobieranie gry ") + MB(L.bajty) + " / " + MB(RAZEM) + " MB";
      var c = navigator.connection, v = L.bajty / Math.max(1, el / 1000), wolne = (c && /(^|-)2g|3g/.test(c.effectiveType || "")) || (el > 6000 && v < 200 * 1024);
      if (wolne) { var w = document.getElementById("wolno"); w.style.display = "block"; var zost = v > 1 ? Math.ceil((RAZEM - L.bajty) / v / 60) : 0;
        w.textContent = "Wolne połączenie — to może potrwać" + (zost > 0 ? " ok. " + zost + " min" : " kilka minut") + ". Gra uruchomi się sama, nie zamykaj jej."; }
      if (Date.now() - L.ostatni > 25000) pokazNaprawe();
    }
    function tykaj() { var tik = setInterval(function () { pokazPostep(); if (L.gotowe || !start.isConnected) clearInterval(tik); else if (Date.now() - L.t0 > 4000) znacznik(true); }, 1000); }
    function pobierz(u, ponow) { // już w pamięci (zwykły start) — bez czytania 18 MB do pamięci strony
      var bez = function () { return pobierzSiec(u, ponow); };
      if (ponow || !window.caches || !(navigator.serviceWorker && navigator.serviceWorker.controller)) return bez();
      return caches.match(new URL(u, location.href).href, { ignoreSearch: true }).then(function (m) { if (!m) return bez(); L.bajty += L.skrypty.filter(function (s) { return s[0] === u; })[0][1]; }, bez);
    }
    function pobierzSiec(u, ponow) {
      var ab = window.AbortController ? new AbortController() : null; L.ab = ab; var mam = 0;
      return fetch(u, { cache: ponow ? "reload" : "default", signal: ab ? ab.signal : undefined }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status + " " + u.split("/").pop());
        if (!r.body || !r.body.getReader || !window.ReadableStream) return r.blob().then(function (b) { L.bajty += b.size; L.ostatni = Date.now(); return b; });
        var rd = r.body.getReader(), kaw = [];
        return (function czytaj() { return rd.read().then(function (x) { if (x.done) return new Blob(kaw, { type: "application/javascript" }); kaw.push(x.value); mam += x.value.length; L.bajty += x.value.length; L.ostatni = Date.now(); return czytaj(); }); })();
      }).then(function (b) {
        // do pamięci podręcznej gry (dz-pliki — pliki z hashem, przeżywają aktualizacje); <script src> trafi w nią przez service workera
        return (window.caches && navigator.serviceWorker && navigator.serviceWorker.controller ? caches.open("dz-pliki").then(function (c) { return c.put(new URL(u, location.href).href, new Response(b, { headers: { "Content-Type": "application/javascript" } })); }).catch(function () {}) : Promise.resolve());
      }, function (e) { L.bajty -= mam; throw e; });
    }
    function wstaw(i) {
      if (i >= L.skrypty.length) { L.gotowe = true; znacznik(false); document.getElementById("postep").style.display = "none"; document.getElementById("wolno").style.display = "none"; document.getElementById("startNapis").textContent = "Uruchamianie gry…"; setTimeout(pokazNaprawe, 20000); return; }
      var s = document.createElement("script"); s.src = L.skrypty[i][0]; s.async = false;
      s.onload = function () { wstaw(i + 1); }; s.onerror = function () { pokazBlad("nie wczytano " + L.skrypty[i][0].split("/").pop()); };
      document.body.appendChild(s);
    }
    function laduj(ponow) {
      L.bajty = 0; L.ostatni = Date.now(); L.t0 = Date.now() - (ponow ? 1200 : 0);
      Promise.all(L.skrypty.map(function (s) { return pobierz(s[0], ponow); })).then(function () { wstaw(0); }, function (e) {
        if (e && e.name === "AbortError") return;
        // pobieranie z postępem nie wyszło (stara przeglądarka, błąd sieci) — zwykłe <script src> (sieć albo pamięć przeglądarki)
        if (!ponow) { L.awaria = String(e && e.message || e); wstaw(0); } else pokazBlad(String(e && e.message || e));
      });
    }
    L.laduj = laduj;
    // punkt 44: zanim gra wystartuje, scripts/paczka/aktualizacja.js sprawdza (maks. 3,5 s), czy na serwerze nie ma nowszej wersji —
    // jeśli jest, najpierw ją pobiera (ekran z postępem) i uruchamia już nową; inaczej (także offline) start od razu
    function startuj() { L.t0 = Date.now(); tykaj(); if (window.fetch && window.Promise && window.Blob) laduj(false); else wstaw(0); }
    if (window.__dzAktualizacja && window.__dzAktualizacja.start) window.__dzAktualizacja.start(startuj); else startuj();
    // NAPRAW (1.6.4): nie wyrzuca działającej pamięci gry. 1) pobieranie stoi → ponów je od razu (bez przeładowania, z postępem);
    // 2) skrypty są, a gra nie startuje → usuń z pamięci tylko skrypty startowe tej wersji (mogły się uszkodzić), wyrejestruj service
    //    workera (strona pójdzie prosto do sieci) i przeładuj; 3) dopiero trzecia próba w tej sesji czyści całą pamięć jak dawniej.
    document.getElementById("napraw").onclick = function () {
      var n = 0; try { n = +(sessionStorage.getItem("dzNaprawa") || 0); sessionStorage.setItem("dzNaprawa", String(n + 1)); } catch (e) { /* */ }
      document.getElementById("napraw").style.display = "none"; document.getElementById("naprawOpis").style.display = "none"; document.getElementById("blad").style.display = "none";
      if (!L.gotowe && n < 2) { try { L.ab && L.ab.abort(); } catch (e) { /* */ } laduj(true); return; }
      var p = [], pelna = n >= 2;
      if ("serviceWorker" in navigator) p.push(navigator.serviceWorker.getRegistrations().then(function (r) { return Promise.all(r.map(function (x) { return x.unregister(); })); }));
      if (window.caches) p.push(caches.keys().then(function (k) { return Promise.all(k.map(function (x) {
        if (pelna) return /glosy|skaner/.test(x) ? null : caches.delete(x);
        return caches.open(x).then(function (c) { return Promise.all(L.skrypty.map(function (s) { return c.delete(new URL(s[0], location.href).href, { ignoreSearch: true }); })); });
      })); }));
      try { var sk = window.__dzSkrzynka; if (sk && sk.przeladowanie) sk.przeladowanie("naprawa"); } catch (e) { /* */ }
      Promise.all(p).catch(function () {}).then(function () { location.reload(); });
    };
    var obs = new MutationObserver(function () { if (document.getElementById("root").children.length) { start.remove(); obs.disconnect(); znacznik(false); try { sessionStorage.removeItem("dzNaprawa"); } catch (e) { /* */ } } });
    obs.observe(document.getElementById("root"), { childList: true });
    if (!("serviceWorker" in navigator)) return;
    // herby i portrety do pracy bez internetu: service worker dociąga je w tle, gdy gra już działa (i przy każdym powrocie do gry)
    // 1.19: porządki w pamięci plików po aktualizacji (dawniej w aktywacji service workera — blokowały przyciski po „Uruchom ponownie”)
    function porzadki() { if (start.isConnected) return; navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage("PORZADKI"); }).catch(function () {}); }
    function dociagnij() { var c = navigator.connection; if (start.isConnected || (c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || "")))) return; navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage("DOCIAGNIJ"); }).catch(function () {}); } // 1.6.4: paczki offline (ok. 90 MB) nie w trakcie startu i nie na wolnym łączu
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").then(function (reg) {
        // punkt 44: nowe wersje wykrywa scripts/paczka/aktualizacja.js (wersja-gry.json przy starcie, przy powrocie do gry, co 15 min);
        // w trakcie gry pasek pokazuje postęp pobierania, a „Uruchom ponownie” dopiero, gdy NAJNOWSZA wersja jest cała w pamięci
        if (window.__dzAktualizacja && window.__dzAktualizacja.poStarcie) window.__dzAktualizacja.poStarcie(reg);
        document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") dociagnij(); });
        window.addEventListener("online", dociagnij);
        setTimeout(dociagnij, 15000); setTimeout(dociagnij, 60000); setTimeout(porzadki, 20000); setTimeout(porzadki, 90000);
      }).catch(function () {});
    });
  })();
</script>
</body>
</html>`;
}
