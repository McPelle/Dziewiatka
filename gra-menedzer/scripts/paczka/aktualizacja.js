// Aktualizacja gry JEDNYM ZAMACHEM (łatka „punkt 44”) — kod strony, wklejany do index.html przez scripts/paczka/indexHtml.mjs.
// Testy: scripts/latka-aktualizacja/tester.ts (atrapa przeglądarki z prawdziwym sw.js) i przegladarka.mjs (Chromium).
// Zgłoszenie gracza: „Spałem, wyszło kilkanaście łatek, a po włączeniu gra aktualizuje się poprawka po poprawce i muszę ciągle
// klikać »Uruchom ponownie«”. Dawniej o nowej wersji decydował wyłącznie service worker: nawigacja dawała zapamiętaną STARĄ
// wersję, nowa instalowała się w tle, a potem pasek — po każdej łatce osobno (patrz README: „Skąd wielokrotne klikanie”).
// Teraz:
//  1. START (zimny albo wznowienie aplikacji w menu): strona pyta serwer o wersja-gry.json (cache: no-store, ?t=, limit 3,5 s).
//     Jest nowsza niż ta strona → gra NIE startuje w starej wersji: ekran „Aktualizacja do wersji X — pobieranie a / b MB — n%”
//     (bajty liczy service worker), od razu NAJNOWSZA (pośrednie pomijane), potem sama aktywacja i start — zero kliknięć.
//     Wyjdzie jeszcze nowsza w trakcie pobierania → przerwanie i przejście na nią (pobrane pliki zostają).
//  2. Offline / błąd / limit czasu sprawdzenia → start zapamiętanej wersji bez czekania; nowa (jeśli pobrała się wcześniej
//     w tle — reg.waiting) włącza się od razu przy starcie, bez sieci. Po 20 s pobierania — „Zagraj w obecnej wersji”.
//  3. Łatka W TRAKCIE GRY: pasek (scripts/paczka/pasekAktualizacji.js — tylko na zwykłym ekranie, u góry, blokada 1,5 s) pokazuje
//     postęp pobierania, a „Uruchom ponownie” dopiero przy 100% NAJNOWSZEJ wersji; kolejne łatki = ten sam pasek, jedno kliknięcie.
//  4. Zapisy kariery (localStorage/IndexedDB), pamięci głosów i skanera — nietknięte; aktywacja krótka (1.19 A).
(function () {
  var W = window, D = document, N = navigator;
  var CFG = W.__dzAktCfg || {}; // testy skracają czasy
  var LIMIT_MS = CFG.limit || 3500, PRZYCISK_MS = CFG.przycisk || 20000, W_TLE_MS = CFG.wTle || 15 * 60000, W_TRAKCIE_MS = CFG.wTrakcie || 30000, PIERWSZE_MS = CFG.pierwsze || 5000;
  var WLASNA = W.__WERSJA_SW || "", NUMER = W.__WERSJA_NUMER || "";
  var SW = N.serviceWorker;
  var reg = null, cel = null, gotowa = null, prob = 0, ostatniaPonowa = 0, przeladowano = false, chcePrzeladowania = false;
  var A = { etap: "start", cel: null, postep: null, wersja: WLASNA, numer: NUMER, zdarzenia: [], probki: [] };
  W.__dzAktualizacja = A;
  function zd(t) { A.zdarzenia.push([Date.now(), t]); if (A.zdarzenia.length > 200) A.zdarzenia.shift(); }
  var MB = function (b) { return (b / 1048576).toFixed(1).replace(".", ","); };

  // ——— sprawdzenie wersji na serwerze (mały plik, nigdy z pamięci) ———
  function sprawdz(limit) {
    if (!W.fetch || N.onLine === false) return Promise.resolve(null);
    return new Promise(function (ok) {
      var ab = W.AbortController ? new AbortController() : null, koniec = false;
      var t = setTimeout(function () { if (koniec) return; koniec = true; try { if (ab) ab.abort(); } catch (e) { /* */ } ok(null); }, limit);
      fetch("./wersja-gry.json?t=" + Date.now(), { cache: "no-store", signal: ab ? ab.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (koniec) return; koniec = true; clearTimeout(t); ok(j && j.wersja ? j : null); }, function () { if (koniec) return; koniec = true; clearTimeout(t); ok(null); });
    });
  }
  // jaką wersję niesie worker (oczekujący/instalujący się); stary sw.js (sprzed 44) nie odpowiada → null
  function wersjaWorkera(w) {
    return new Promise(function (ok) {
      if (!w || !W.MessageChannel) return ok(null);
      var k = new MessageChannel(), t = setTimeout(function () { ok(null); }, 1500);
      k.port1.onmessage = function (e) { clearTimeout(t); ok(e.data || null); };
      try { w.postMessage({ typ: "WERSJA" }, [k.port2]); } catch (e) { clearTimeout(t); ok(null); }
    });
  }
  function ustawCel(j) { if (!cel || cel.wersja !== j.wersja) prob = 0; cel = A.cel = j; }
  function proby(w) { try { var x = JSON.parse(sessionStorage.getItem("dzAktProby") || "null"); return x && x.w === w ? x.n : 0; } catch (e) { return 0; } }
  function liczProbe(w) { try { sessionStorage.setItem("dzAktProby", JSON.stringify({ w: w, n: proby(w) + 1 })); } catch (e) { /* */ } }

  // ——— postęp z service workera ———
  if (SW) SW.addEventListener("message", function (e) {
    var d = e.data; if (!d || d.typ !== "dz-postep") return;
    if (cel && d.wersja !== cel.wersja) return; // pośrednia (przerywana) — nie miesza się z paskiem najnowszej
    var p = A.postep;
    if (!p || p.wersja !== d.wersja || p.razem !== d.razem) p = A.postep = { wersja: d.wersja, numer: d.numer, bajty: 0, razem: d.razem, t0: Date.now(), stan: d.stan };
    p.bajty = Math.max(p.bajty, d.bajty); p.stan = d.stan; p.t = Date.now(); // nigdy wstecz
    if (!cel) cel = A.cel = { wersja: d.wersja, numer: d.numer };
    A.probki.push([p.t, p.bajty, p.razem, d.wersja]); if (A.probki.length > 2000) A.probki.shift();
    odswiez();
  });

  // ——— śledzenie rejestracji ———
  function obserwuj(r) {
    if (!r || r.__dzObs) return; r.__dzObs = 1; reg = r;
    r.addEventListener("updatefound", function () { var w = r.installing; if (w) sledz(w); });
    if (r.installing) sledz(r.installing);
  }
  function sledz(w) {
    zd("instaluje się worker");
    w.addEventListener("statechange", function () {
      if (w.state === "installed") zainstalowany(w);
      else if (w.state === "redundant" && !gotowa) {
        zd("instalacja przerwana/nieudana");
        // na ekranie aktualizacji: bez sieci nie ma na co czekać — start obecnej wersji (pobrane pliki zostają, dokończy się później)
        if (A.etap === "ekran" && !A.aktywacja) sprawdz(LIMIT_MS).then(function (j) { if (A.etap !== "ekran" || A.aktywacja) return; if (!j) { zd("brak sieci w trakcie pobierania — start obecnej wersji"); zamknijEkran(); graj(); } else { if (j.wersja !== cel.wersja) ustawCel(j); ponow(); } });
        else setTimeout(function () { if (cel && cel.wersja !== WLASNA) ponow(); }, 1500);
      }
    });
  }
  // pełna wersja w pamięci (instalacja atomowa) — przejście tylko na NAJNOWSZĄ
  function zainstalowany(w) {
    wersjaWorkera(w).then(function (v) {
      if (reg && reg.waiting !== w) return; // tymczasem zastąpiona
      var wer = v && v.wersja;
      if (wer && wer === WLASNA) { zd("oczekuje ta sama wersja — bez paska"); return; }
      if (cel && wer && wer !== cel.wersja && prob < 3) { zd("pośrednia " + wer + " — pobieram najnowszą " + cel.wersja); ponow(); return; }
      var dalej = function () {
        gotowa = w; zd("gotowa " + (wer || "?"));
        if (A.postep && (!wer || A.postep.wersja === wer)) A.postep.bajty = A.postep.razem;
        if (!cel && v) cel = A.cel = { wersja: v.wersja, numer: v.numer };
        if (A.etap === "ekran") aktywuj(w); else zglosGotowa();
        odswiez();
      };
      if (cel || !wer) return dalej();
      // nowa wersja pojawiła się sama (np. przeglądarka sprawdziła sw.js) — upewnij się, że to najnowsza
      sprawdz(5000).then(function (j) { if (j && j.wersja !== wer && j.wersja !== WLASNA) { ustawCel(j); zd("jest nowsza niż oczekująca"); ponow(); } else dalej(); });
    });
  }
  // dociągnij (zainstaluj) najnowszą wersję — reg.update(); instalacja innej wersji jest przerywana
  function pobierz() {
    if (!reg) return;
    var i = reg.installing, w = reg.waiting;
    Promise.all([wersjaWorkera(w), wersjaWorkera(i)]).then(function (v) {
      if (w && cel && v[0] && v[0].wersja === cel.wersja) { zainstalowany(w); return; }
      if (i && cel && v[1] && v[1].wersja === cel.wersja) { zd("instalacja najnowszej już trwa"); return; }
      if (i) { zd("przerywam instalację " + (v[1] && v[1].wersja)); try { i.postMessage({ typ: "PRZERWIJ", wersja: cel && cel.wersja }); } catch (e) { /* */ } }
      if (gotowa && cel && gotowa === w && v[0] && v[0].wersja !== cel.wersja) { gotowa = null; if (W.__dzPasekAktualizacji && W.__dzPasekAktualizacji.wycofaj) W.__dzPasekAktualizacji.wycofaj(); }
      aktualizuj();
    });
  }
  function aktualizuj() {
    zd("reg.update()"); ostatniaPonowa = Date.now();
    var r = reg; r.update().catch(function () { /* offline — spróbujemy później */ }).then(function () {
      setTimeout(function () { // nic się nie instaluje, a nie mamy najnowszej (np. sw.js z pamięci serwera) — ponów kilka razy
        if (gotowa || przeladowano || r.installing) return;
        if (++prob <= 3) return setTimeout(aktualizuj, (CFG.ponow || 2000) * prob);
        zd("serwer nie daje nowej wersji (3 próby)");
        if (A.etap === "ekran" && !A.aktywacja) { zamknijEkran(); graj(); } // nie trzymamy gracza na ekranie — spróbujemy w tle
      }, CFG.czekajInst || 1500);
    });
  }
  function ponow() { if (!reg || przeladowano) return; if (Date.now() - ostatniaPonowa < 1000) return setTimeout(ponow, 1000); pobierz(); }

  // ——— przejście na nową wersję (aktywacja + przeładowanie) ———
  function przeladuj() { if (przeladowano) return; przeladowano = true; zd("przeładowanie"); location.reload(); }
  function aktywuj(w) {
    if (A.aktywacja) return; A.aktywacja = true; chcePrzeladowania = true; zd("aktywacja");
    if (cel) liczProbe(cel.wersja);
    odswiez(); // „Uruchamianie nowej wersji…”, pasek 100% — chwilę widoczne, zanim strona się przeładuje
    setTimeout(function () { try { w.postMessage("AKTUALIZUJ"); } catch (e) { /* */ } }, A.etap === "ekran" ? 300 : 0);
    setTimeout(przeladuj, 6000); // gdyby controllerchange nie dotarł
  }
  if (SW) {
    var bylKontroler = !!SW.controller;
    // pierwsza instalacja przejmuje stronę bez przeładowania; przeładowanie tylko na nasze życzenie (aktywacja przy starcie albo
    // „Uruchom ponownie”). Zmiana kontrolera z innego powodu (druga karta) nie restartuje gry — pasek.
    SW.addEventListener("controllerchange", function () {
      if (przeladowano) return;
      if (chcePrzeladowania) return przeladuj();
      if (bylKontroler && W.__dzPasekAktualizacji) W.__dzPasekAktualizacji.zglos(function () { zapisz().then(przeladuj); });
      bylKontroler = true;
    });
  }
  function zapisz() { var z = W.__dzPrzedPrzeladowaniem; return z ? Promise.resolve().then(z).catch(function () { /* */ }) : Promise.resolve(); }

  // ——— ekran aktualizacji (start albo powrót do aplikacji w menu) ———
  var E = null;
  function el(id) { return D.getElementById(id); }
  // wygląd: klasy dz-* (CSS w scripts/paczka/ekranStartu.mjs, kolory z motywu gry); w stylach wpisanych tu tylko „display:none”
  function ekran() {
    if (E) return E;
    var s = el("start");
    if (!s) { // gra już działa (wznowienie w menu) — nakładka jak ekran startowy (ikona z pamięci gry: rdzeń wersji)
      s = D.createElement("div"); s.id = "akt-ekran"; s.className = "dz-ekran";
      s.innerHTML = '<div class="dz-marka"><div class="dz-logo"><img src="./ikona-180.png" width="112" height="112" alt="" /></div><div class="dz-tytul">DZIEWIĄTKA</div><div class="dz-pod">PIŁKARSKI ŚWIAT</div></div><div class="dz-panel" id="aktPanel"></div>';
      D.body.appendChild(s);
    }
    var panel = el("startPanel") || el("aktPanel") || s;
    var dziecko = function (id, klasa, rodzic, tag, styl) { var x = el(id); if (!x) { x = D.createElement(tag || "div"); x.id = id; x.className = klasa; if (styl) x.setAttribute("style", styl); rodzic.appendChild(x); } return x; };
    var k = dziecko("aktKarta", "dz-karta", panel);
    var g = dziecko("aktGlowa", "dz-glowa", k), gl = dziecko("aktGlowaL", "", g);
    dziecko("aktChip", "dz-chip", gl).textContent = "AKTUALIZACJA GRY";
    var z = dziecko("aktZ", "dz-z", gl);
    E = {
      kontener: s, karta: k, z: z,
      wersja: dziecko("aktWersja", "dz-wersja", g),
      napis: dziecko("aktNapis", "dz-sr", k), // pełne teksty (czytnik ekranu, testy); na ekranie — rozbite niżej
      tor: dziecko("aktTor", "dz-tor", k),
    };
    var l1 = dziecko("aktLinia", "dz-linia", k), l2 = dziecko("aktLinia2", "dz-linia dz-male", k);
    E.stan = dziecko("aktStan", "dz-stan", l1); E.proc = dziecko("aktProc", "dz-proc", l1);
    E.mb = dziecko("aktMB", "", l2); E.czas = dziecko("aktCzas", "", l2);
    E.szczegol = dziecko("aktSzczegol", "dz-sr", k);
    E.co = dziecko("aktCo", "dz-co", k, "div", "display:none"); E.coTytul = dziecko("aktCoTytul", "dz-co-tytul", E.co); E.coLista = dziecko("aktCoLista", "", E.co, "ul");
    E.wolno = dziecko("aktWolno", "dz-wolno", k, "div", "display:none");
    E.przycisk = dziecko("aktStara", "dz-przycisk dz-drugi", k, "button", "display:none");
    [l1, l2, E.wersja, g].forEach(function (x) { x.setAttribute("aria-hidden", "true"); });
    if (!el("aktPasek")) { var p = D.createElement("div"); p.id = "aktPasek"; p.className = "dz-wypelnienie"; E.tor.appendChild(p); }
    E.pasek = el("aktPasek");
    E.przycisk.textContent = "Zagraj w obecnej wersji";
    E.przycisk.onclick = function () { zd("gracz: zagraj w obecnej wersji"); zamknijEkran(); graj(); };
    var sn = el("startNapis"); if (sn) sn.style.display = "none";
    return E;
  }
  function zamknijEkran() {
    if (!E) return;
    if (E.kontener.id === "akt-ekran") E.kontener.remove ? E.kontener.remove() : E.kontener.parentNode.removeChild(E.kontener);
    else { ["aktKarta", "aktNapis", "aktSzczegol", "aktTor", "aktWolno", "aktStara"].forEach(function (id) { var x = el(id); if (x) x.style.display = "none"; }); var sn = el("startNapis"); if (sn) sn.style.display = ""; }
    E = null;
  }
  // ekran aktualizacji: numer wersji, stan, %, MB, szacowany czas i „Co nowego” (z wersja-gry.json) — tylko widok, bez logiki
  function widok(t) {
    if (!E.wersja) return;
    var p = A.postep, num = (cel && cel.numer) || (p && p.numer) || "", konczy = t[2] >= 1;
    E.wersja.textContent = num;
    E.z.textContent = NUMER && NUMER !== num ? "z wersji " + NUMER : "";
    var pob = !!(p && p.razem) && !konczy;
    E.stan.textContent = pob ? "Pobieranie" : t[1];
    E.proc.textContent = Math.floor(100 * t[2]) + "%";
    E.mb.textContent = p && p.razem ? MB(Math.min(p.bajty, p.razem)) + " / " + MB(p.razem) + " MB" : "";
    var cz = "";
    if (pob && p.bajty > 0) { var sek = (Date.now() - p.t0) / 1000; if (sek >= 2) { var r = (p.razem - p.bajty) / (p.bajty / sek); cz = r < 60 ? "zostało ok. " + Math.max(5, Math.ceil(r / 5) * 5) + " s" : "zostało ok. " + Math.ceil(r / 60) + " min"; } }
    var wolne = E.wolno.style.display === "block"; if (wolne) cz = ""; // przy wolnym łączu czas podaje komunikat niżej
    if (wolne) E.karta.classList.add("dz-wolne"); else E.karta.classList.remove("dz-wolne");
    E.czas.textContent = cz;
    if (konczy) E.karta.classList.add("dz-gotowa"); else E.karta.classList.remove("dz-gotowa");
    if (E.coDla !== cel) {
      E.coDla = cel; var lista = (cel && cel.coNowego) || [];
      E.coLista.innerHTML = "";
      for (var i = 0; i < lista.length && i < 3; i++) { var li = D.createElement("li"); li.textContent = String(lista[i]); E.coLista.appendChild(li); }
      E.coTytul.textContent = "Co nowego w " + num; E.co.style.display = lista.length ? "block" : "none";
    }
  }
  function tekstPostepu() {
    var p = A.postep, num = (cel && cel.numer) || (p && p.numer) || "";
    var naglowek = "Aktualizacja do wersji " + num;
    if (gotowa || (p && p.stan === "gotowa")) return [naglowek, "Uruchamianie nowej wersji…", 1];
    if (!p) return [naglowek, "Łączenie z serwerem…", 0];
    if (!p.razem) return [naglowek, "Przygotowywanie plików…", 0];
    var u = Math.min(1, p.bajty / p.razem);
    return [naglowek, "Pobieranie " + MB(p.bajty) + " / " + MB(p.razem) + " MB — " + Math.floor(u * 100) + "%", u];
  }
  function odswiez() {
    var t = tekstPostepu();
    A.tekst = t[0] + " — " + t[1];
    if (E && A.etap === "ekran") {
      if (!A.historia) A.historia = []; var h = A.historia[A.historia.length - 1];
      if (!h || h[1] !== t[1]) { A.historia.push([Date.now(), t[1], t[2], t[0]]); if (A.historia.length > 500) A.historia.shift(); }
      E.napis.textContent = t[0]; E.szczegol.textContent = t[1]; E.pasek.style.width = (100 * t[2]).toFixed(1) + "%"; widok(t);
      var p = A.postep, c = N.connection;
      if (p && p.razem && !gotowa) {
        var el2 = Date.now() - p.t0, v = p.bajty / Math.max(1, el2 / 1000), wolne = (c && /(^|-)2g|3g/.test(c.effectiveType || "")) || (el2 > 6000 && v < 200 * 1024);
        if (wolne) { var zost = v > 1 ? Math.ceil((p.razem - p.bajty) / v / 60) : 0; E.wolno.style.display = "block";
          E.wolno.textContent = "Wolne połączenie — to może potrwać" + (zost > 0 ? " ok. " + zost + " min" : " kilka minut") + ". Gra uruchomi się sama, nie zamykaj jej."; }
      }
    }
    var pa = W.__dzPasekAktualizacji;
    if (A.etap === "gra" && pa && pa.postep && cel && cel.wersja !== WLASNA && !gotowa) pa.postep("⚽ Pobieranie nowej wersji " + (cel.numer || "") + " — " + t[1].replace(/^Pobieranie /, ""), t[2]);
  }
  function ekranAktualizacji() {
    A.etap = "ekran"; zd("ekran aktualizacji → " + (cel && cel.wersja)); ekran(); odswiez();
    var t0 = Date.now();
    var tik = setInterval(function () {
      if (A.etap !== "ekran") return clearInterval(tik);
      odswiez();
      if (Date.now() - t0 > PRZYCISK_MS && !A.aktywacja && E) E.przycisk.style.display = "inline-block"; // nikt nie utknie
    }, 500);
    var co = setInterval(function () { // w trakcie pobierania wyszła jeszcze nowsza — przejdź na nią
      if (A.etap !== "ekran" || A.aktywacja) return clearInterval(co);
      sprawdz(8000).then(function (j) { if (j && cel && j.wersja !== cel.wersja && !A.aktywacja) { zd("w trakcie pobierania wyszła " + j.wersja); ustawCel(j); A.postep = null; gotowa = null; pobierz(); } });
    }, W_TRAKCIE_MS);
    if (reg) pobierz(); else SW.getRegistration().then(function (r) { obserwuj(r); if (r) pobierz(); else graj(); }, graj);
  }

  // ——— gra działa: sprawdzanie w tle, pasek ———
  var startuj = null;
  function graj() {
    if (A.etap === "gra") return; A.etap = "gra"; zd("start gry " + WLASNA);
    if (startuj) { var s = startuj; startuj = null; s(); }
    odswiez();
  }
  function zglosGotowa() {
    var pa = W.__dzPasekAktualizacji; if (!pa || !gotowa) return;
    var w = gotowa;
    pa.zglos(function () {
      zd("gracz: uruchom ponownie");
      chcePrzeladowania = true;
      zapisz().then(function () { var x = (reg && reg.waiting) || w; try { x.postMessage("AKTUALIZUJ"); } catch (e) { /* */ } setTimeout(przeladuj, 6000); });
    }, "⚽ Nowa wersja gry " + ((cel && cel.numer) || "") + " jest gotowa. Kariera zapisze się i wróci na ten sam ekran.");
  }
  function naMenu() { // gracz nie jest w karierze ani w żadnym oknie — można przeładować bez pytania
    try { if (D.querySelector('[aria-modal="true"]')) return false; var s = W.__dzSkrzynka; if (s && s.zajety && s.zajety()) return false; } catch (e) { /* */ }
    return W.__dzEkranGry === "menu";
  }
  var sprawdzanie = false, znowu = null, ponowSiec = 0;
  function sprawdzWTle(powod) {
    if (przeladowano || A.etap === "ekran" || !reg) return;
    if (sprawdzanie) { znowu = powod; return; } // trwa (np. zawieszone łącze) — powtórz zaraz po nim
    sprawdzanie = true;
    sprawdz(powod === "powrot" ? LIMIT_MS : 10000).then(function (j) {
      sprawdzanie = false;
      if (znowu) { var zn = znowu; znowu = null; setTimeout(function () { sprawdzWTle(zn); }, 0); }
      if (!j) {
        if (reg.waiting && !gotowa) zainstalowany(reg.waiting);
        if (!ponowSiec) ponowSiec = setTimeout(function () { ponowSiec = 0; sprawdzWTle("ponow"); }, CFG.ponowSiec || 60000); // brak odpowiedzi — znów za minutę
        return;
      }
      if (j.wersja === WLASNA) return;
      var nowyCel = !cel || cel.wersja !== j.wersja; ustawCel(j);
      if (powod === "powrot" && naMenu() && proby(j.wersja) < 2) { zd("powrót do aplikacji w menu — aktualizacja od razu"); gotowa = null; return ekranAktualizacji(); }
      if (nowyCel) { zd("w tle: nowa wersja " + j.wersja); if (gotowa) { gotowa = null; if (W.__dzPasekAktualizacji && W.__dzPasekAktualizacji.wycofaj) W.__dzPasekAktualizacji.wycofaj(); } A.postep = null; }
      if (nowyCel || !gotowa) pobierz(); // także ponowienie wcześniej nieudanego pobierania (pobierz nie przerywa trwającej instalacji celu)
      odswiez();
    });
  }

  /** Wołane przez ładowanie index.html zamiast startu gry: decyduje, czy najpierw aktualizacja. */
  A.start = function (f) {
    startuj = f;
    if (!SW || !SW.controller || !SW.getRegistration) { A.etap = "pierwsza"; zd("bez service workera — zwykły start"); var s = startuj; startuj = null; A.etap = "gra"; s(); return; }
    A.etap = "sprawdzanie"; var t0 = Date.now();
    var limit = setTimeout(function () { if (A.etap === "sprawdzanie") { zd("limit sprawdzenia " + LIMIT_MS + " ms — start obecnej wersji"); graj(); } }, LIMIT_MS);
    Promise.all([sprawdz(LIMIT_MS), SW.getRegistration().catch(function () { return null; })]).then(function (x) {
      var j = x[0]; obserwuj(x[1]);
      if (j && j.wersja !== WLASNA) ustawCel(j);
      if (A.etap !== "sprawdzanie") { if (cel && reg) { A.postep = null; pobierz(); } return; } // za późno — pobieranie w tle, pasek w grze
      A.sprawdzenieMs = Date.now() - t0;
      if (cel && proby(cel.wersja) < 2) { clearTimeout(limit); return ekranAktualizacji(); }
      if (!j && reg && reg.waiting) { // offline, ale nowa wersja pobrała się wcześniej w tle — włącz ją od razu
        var w = reg.waiting;
        return wersjaWorkera(w).then(function (v) {
          if (A.etap !== "sprawdzanie") return;
          clearTimeout(limit);
          if ((v && v.wersja === WLASNA) || proby((v && v.wersja) || "?") >= 2) return graj();
          if (v) cel = A.cel = { wersja: v.wersja, numer: v.numer };
          gotowa = w; A.etap = "ekran"; ekran(); odswiez(); aktywuj(w);
        });
      }
      clearTimeout(limit); graj();
      if (cel && reg) pobierz(); // zbyt wiele prób przejścia (pętla?) — gra w obecnej, nowa w tle
    });
  };
  /** Po rejestracji service workera (index.html, „load”): sprawdzanie w tle i przy powrocie do aplikacji. */
  A.poStarcie = function (r) {
    obserwuj(r);
    if (cel && A.etap === "gra" && !gotowa && !r.installing) pobierz();
    setTimeout(function () { sprawdzWTle("start"); }, PIERWSZE_MS);
    setInterval(function () { if (D.visibilityState !== "hidden") sprawdzWTle("okresowo"); }, W_TLE_MS);
    D.addEventListener("visibilitychange", function () { if (D.visibilityState === "visible") sprawdzWTle("powrot"); });
    W.addEventListener("online", function () { sprawdzWTle("online"); });
  };
  A.sprawdzTeraz = sprawdzWTle; // testy
})();
