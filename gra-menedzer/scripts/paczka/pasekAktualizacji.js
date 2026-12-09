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
(function () {
  var BLOKADA_MS = 1500, SPOKOJ_MS = 2000, POZNIEJ_MS = 600000;
  var el = null, akcja = null, widoczny = false, pokazanoT = 0, dotykT = 0, wolnyOd = 0, odlozonyDo = 0, timer = 0;
  function zajety() {
    try {
      if (document.querySelector('[aria-modal="true"]')) return true;
      var s = window.__dzSkrzynka; if (s && s.zajety && s.zajety()) return true;
    } catch (e) { /* */ }
    return false;
  }
  function przycisk() { return document.getElementById("nw-ok"); }
  function schowaj() { if (!el) return; widoczny = false; el.classList.remove("widoczny"); el.style.display = "none"; }
  function pokazTeraz() {
    widoczny = true; pokazanoT = Date.now(); el.style.display = "block";
    el.classList.add("blokada"); el.classList.remove("widoczny"); void el.offsetWidth; el.classList.add("widoczny");
    setTimeout(function () { if (widoczny && Date.now() - pokazanoT >= BLOKADA_MS - 20) el.classList.remove("blokada"); }, BLOKADA_MS);
  }
  function sprawdz() {
    if (!el || !akcja) return;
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
      if (!widoczny || t - pokazanoT < BLOKADA_MS || (naOk && naOk - pokazanoT < BLOKADA_MS)) { e.preventDefault(); e.stopPropagation(); return; }
      ok.disabled = true; ok.textContent = "Zapisywanie…"; if (pozniej) pozniej.style.display = "none";
      try { var s = window.__dzSkrzynka; if (s && s.przeladowanie) s.przeladowanie("aktualizacja"); } catch (x) { /* */ }
      var a = akcja; akcja = null; clearInterval(timer); timer = 0; a && a(); // timer = 0: kolejne zgłoszenie (np. druga łatka) znów uruchamia sprawdzanie
    });
    if (pozniej) pozniej.addEventListener("click", function () { if (Date.now() - pokazanoT < BLOKADA_MS) return; odlozonyDo = Date.now() + POZNIEJ_MS; schowaj(); });
    return true;
  }
  /** Nowa wersja czeka — `a` przeładowuje grę (po zapisie kariery). Pasek pokaże się, gdy gracz będzie na zwykłym ekranie. */
  window.__dzPasekAktualizacji = {
    zglos: function (a) {
      if (!gotowy) gotowy = uruchom();
      if (!gotowy) return;
      akcja = a; if (!timer) timer = setInterval(sprawdz, 500); sprawdz();
    },
    stan: function () { return { widoczny: widoczny, blokada: !!(el && el.classList && el.classList.contains("blokada")), czeka: !!akcja, zajety: zajety(), pokazanoT: pokazanoT }; },
    BLOKADA_MS: BLOKADA_MS,
  };
})();
