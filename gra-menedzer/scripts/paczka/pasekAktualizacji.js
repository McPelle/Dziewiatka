// Pasek „Nowa wersja gry jest gotowa” (index.html, wklejany przez scripts/build-strona.mjs; test: scripts/konferencja-restart/pasek.mjs).
// Zgłoszenie gracza (iPhone, PWA, dzień z kilkoma łatkami): w trakcie konferencji pomeczowej pasek wyskoczył nagle na dole
// ekranu, dokładnie pod palcem — w miejscu przycisków odpowiedzi — i tapnięcie trafiło w „Uruchom ponownie”: ekran „9”,
// wczytanie kariery i powrót do tej samej konferencji. Zasady paska:
//  • przeładowanie TYLKO na wyraźne życzenie gracza (przycisk), nigdy samo;
//  • nie pojawia się w trakcie meczu, konferencji, rozmowy ani żadnego innego okna gry (react-native-web Modal:
//    [aria-modal="true"]; gra może też oznaczyć ekran przez window.__dzSkrzynka.zajety()) — czeka na zwykły ekran
//    i 2 s spokoju (bez dotyku), a gdy okno otworzy się przy widocznym pasku — pasek chowa się i wraca później;
//  • przez 1,5 s po pojawieniu się nie przyjmuje tapnięć (pointer-events: none — tapnięcie przechodzi do gry, w którą gracz
//    celował), a przycisk reaguje tylko na dotyk ZACZĘTY co najmniej 1,5 s po pokazaniu;
//  • stoi u góry ekranu pod wycięciem (safe-area), nie na dolnym pasku zakładek i przyciskach odpowiedzi;
//  • „Później” chowa pasek do następnego powrotu do gry (albo na 10 min).
// Łatka „punkt 44” (scripts/paczka/aktualizacja.js): zanim nowa wersja jest cała w pamięci, pasek pokazuje POSTĘP pobierania
// (te same zasady widoczności; bez przycisków i bez przyjmowania dotyku — tapnięcie przechodzi do gry). „Uruchom ponownie”
// dopiero przy 100% najnowszej wersji; gdy w tym czasie wyjdzie kolejna łatka — pasek wraca do postępu (wycofaj), nigdy drugi pasek.
(function () {
  var BLOKADA_MS = 1500, SPOKOJ_MS = 2000, POZNIEJ_MS = 600000;
  var el = null, akcja = null, tryb = null /* "postep" | "gotowa" */, widoczny = false, pokazanoT = 0, dotykT = 0, wolnyOd = 0, odlozonyDo = 0, timer = 0;
  function zajety() {
    try {
      if (document.querySelector('[aria-modal="true"]')) return true;
      var s = window.__dzSkrzynka; if (s && s.zajety && s.zajety()) return true;
    } catch (e) { /* */ }
    return false;
  }
  function przycisk() { return document.getElementById("nw-ok"); }
  function schowaj() { if (!el) return; widoczny = false; el.classList.remove("widoczny"); el.style.display = "none"; }
  function ustawTryb(t, tekst) {
    if (tryb !== t) { if (widoczny) schowaj(); tryb = t; } // zmiana trybu = pokazanie od nowa (z blokadą 1,5 s, gdy są przyciski)
    if (t === "postep") el.classList.add("pobieranie"); else el.classList.remove("pobieranie");
    var tx = document.getElementById("nw-tekst"); if (tx && tekst) { tx.textContent = tekst; rozloz(tekst); }
  }
  // wygląd (scripts/paczka/ekranStartu.mjs): pełny tekst zostaje w #nw-tekst (czytnik ekranu, stan()), a na ekranie — tytuł,
  // opis i procent osobno: „Pobieranie nowej wersji 2.1.3 — 1,2 / 3,3 MB — 37%” → tytuł | „1,2 / 3,3 MB” | „37%”
  function rozloz(t) {
    var ty = document.getElementById("nw-tytul"), op = document.getElementById("nw-opis"), pr = document.getElementById("nw-proc");
    if (!ty || !op || !pr) return;
    t = String(t).replace(/^\u26bd\s*/, "");
    var proc = "", opis = "", m = /\s—\s(\d+%)$/.exec(t);
    if (m) { proc = m[1]; t = t.slice(0, m.index); }
    var i = t.indexOf(" — "), j = t.indexOf(". ");
    if (i > 0) { opis = t.slice(i + 3); t = t.slice(0, i); } else if (j > 0) { opis = t.slice(j + 2); t = t.slice(0, j); }
    ty.textContent = t; op.textContent = opis; pr.textContent = proc;
  }
  function pokazTeraz() {
    widoczny = true; pokazanoT = Date.now(); el.style.display = "block";
    el.classList.add("blokada"); el.classList.remove("widoczny"); void el.offsetWidth; el.classList.add("widoczny");
    setTimeout(function () { if (widoczny && Date.now() - pokazanoT >= BLOKADA_MS - 20) el.classList.remove("blokada"); }, BLOKADA_MS);
  }
  function sprawdz() {
    if (!el || !tryb) return;
    var t = Date.now();
    if (zajety()) { wolnyOd = 0; if (widoczny) schowaj(); return; }
    if (!wolnyOd) wolnyOd = t;
    if (widoczny || t < odlozonyDo) return;
    if (t - wolnyOd < SPOKOJ_MS || t - dotykT < SPOKOJ_MS) return; // tuż po zamknięciu okna albo palec w ruchu — jeszcze nie
    pokazTeraz();
  }
  var gotowy = false;
  function uruchom() {
    el = document.getElementById("nowa-wersja"); if (!el) return false;
    document.addEventListener("pointerdown", function () { dotykT = Date.now(); }, true);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") odlozonyDo = 0; });
    var ok = przycisk(), pozniej = document.getElementById("nw-pozniej"), naOk = 0;
    ok.addEventListener("pointerdown", function () { naOk = Date.now(); });
    ok.addEventListener("click", function (e) {
      var t = Date.now();
      // dotyk zaczęty przed upływem blokady (albo zanim pasek się pokazał) — to nie była decyzja gracza
      if (!widoczny || tryb !== "gotowa" || !akcja || t - pokazanoT < BLOKADA_MS || (naOk && naOk - pokazanoT < BLOKADA_MS)) { e.preventDefault(); e.stopPropagation(); return; }
      ok.disabled = true; ok.textContent = "Zapisywanie…"; if (pozniej) pozniej.style.display = "none";
      try { var s = window.__dzSkrzynka; if (s && s.przeladowanie) s.przeladowanie("aktualizacja"); } catch (x) { /* */ }
      var a = akcja; akcja = null; tryb = null; clearInterval(timer); timer = 0; a && a(); // timer = 0: kolejne zgłoszenie znów uruchamia sprawdzanie
    });
    if (pozniej) pozniej.addEventListener("click", function () { if (Date.now() - pokazanoT < BLOKADA_MS) return; odlozonyDo = Date.now() + POZNIEJ_MS; schowaj(); });
    return true;
  }
  var zgloszen = 0;
  /** Nowa wersja czeka — `a` przeładowuje grę (po zapisie kariery). Pasek pokaże się, gdy gracz będzie na zwykłym ekranie. */
  window.__dzPasekAktualizacji = {
    zglos: function (a, tekst) {
      if (!gotowy) gotowy = uruchom();
      if (!gotowy) return;
      if (tryb !== "gotowa") zgloszen++;
      akcja = a; ustawTryb("gotowa", tekst || "⚽ Nowa wersja gry jest gotowa. Kariera zapisze się i wróci na ten sam ekran.");
      var ok = przycisk(); if (ok) { ok.disabled = false; ok.textContent = "Uruchom ponownie"; } var pz = document.getElementById("nw-pozniej"); if (pz) pz.style.display = "";
      if (!timer) timer = setInterval(sprawdz, 500); sprawdz();
    },
    /** Pobieranie nowej wersji trwa — `u` od 0 do 1. Bez przycisków; pasek nie przyjmuje dotyku. */
    postep: function (tekst, u) {
      if (!gotowy) gotowy = uruchom();
      if (!gotowy || tryb === "gotowa") return;
      ustawTryb("postep", tekst);
      var p = document.getElementById("nw-postep-pasek"); if (p) p.style.width = (100 * Math.max(0, Math.min(1, u || 0))).toFixed(1) + "%";
      if (!timer) timer = setInterval(sprawdz, 500); sprawdz();
    },
    /** Gotowa wersja okazała się pośrednia (wyszła nowsza) — z powrotem do postępu, bez drugiego paska. */
    wycofaj: function () { if (tryb !== "gotowa") return; akcja = null; ustawTryb("postep", "⚽ Pobieranie nowej wersji…"); },
    stan: function () { return { widoczny: widoczny, tryb: tryb, zgloszen: zgloszen, blokada: !!(el && el.classList && el.classList.contains("blokada")), czeka: tryb === "gotowa" && !!akcja, zajety: zajety(), pokazanoT: pokazanoT, tekst: (document.getElementById("nw-tekst") || {}).textContent }; },
    BLOKADA_MS: BLOKADA_MS,
  };
})();
