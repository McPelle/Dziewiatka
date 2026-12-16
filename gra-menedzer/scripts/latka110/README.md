# Łatka 1.10 — Kibice, część 2 (trybuny)

Tester: `npx tsx scripts/latka110/tester.ts [--sezony 2]` (prawdziwy silnik, wszystkie ligi świata; determinizm w osobnym
procesie — ok. 50 s na sezon na przebieg; parytet z prawdziwą karierą zawodnika 2.0 krok w krok — `scripts/parytet-trybow/krokWKrok.ts`,
ok. 3 min na sezon).

## Co jest w grze

- `src/engine/trybunyKibicow/` — jeden moduł dla obu karier (nie zna trybu gry, bez `Math.random`):
  - `straznik.ts` — hasz projektu oprawy (rodzaj, motyw, hasło, układ, barwy, warstwy, pas, pirotechnika); zbiór haszy w zapisie
    (`s.trybunyKibicow.hasze`) — żadna oprawa nie powtarza się w całej grze;
  - `wedrujaca.ts` — wędrująca oprawa „Do boju Polsko” (własny projekt gry: biało-czerwone fale, serce z szalików klubów z trasy,
    pas „Przystanek N — klub”); przechodzi między pierwszymi drużynami wg zgód, potem układów, potem sojuszy; gdy nie ma komu jej
    dać — wraca na trasę; historia przystanków w zapisie (`s.wedrujacaOprawa.trasa`);
  - `stan.ts` — rejestr zdarzeń i kar (każda kara wskazuje zdarzenie), liczniki sezonu, sankcje UEFA, lista opraw;
  - `sluzby.ts` — służba porządkowa i informacyjna, kierownik ds. bezpieczeństwa, policja, plutony prewencji, konwoje;
  - `zgody.ts` — wsparcie zgody / układu gości na wyjeździe, wspólny doping, układy trójstronne;
  - `uefa.ts` — kary UEFA (grzywny w euro, częściowe zamknięcie trybuny, zakaz wyjazdu kibiców);
  - `ludzie.ts` — gniazdowi, ultrasi, stewardzi, kierownik ochrony, policjanci: istniejące osoby świata (bez nowych twarzy).
- `engine/bezpieczenstwo.ts` — rozróby w meczach całego świata (`rozrobySwiata`, deterministycznie: kosa, kategoria meczu,
  frekwencja), kary tylko za zdarzenia, organ wg szczebla, decyzje wojewody tylko przy imprezach masowych.
- Usunięto dawną „wędrującą” oprawę z orłem w koronie (kopia prawdziwej oprawy) i listę haseł-prowokacji.

## Do weryfikacji (uproszczenia gry — nie są cytatem przepisów)

1. Ustawa o bezpieczeństwie imprez masowych: impreza masowa na stadionie od 1000 udostępnionych miejsc; minimum służb w grze:
   10 członków służby porządkowej i informacyjnej na każde rozpoczęte 300 widzów, 15 na 300 przy meczu podwyższonego ryzyka
   (do sprawdzenia z aktualnym tekstem ustawy i rozporządzenia o wymogach dla służb).
2. Udział służby informacyjnej w obsadzie — w grze 25% (uproszczenie).
3. Policja: pluton prewencji ≈ 30 funkcjonariuszy; konwój kibiców gości od 50 osób na meczu podwyższonego ryzyka,
   1 radiowóz na 150 kibiców (min. 2) — uproszczenia gry.
4. Organy dyscyplinarne wg szczebla gospodarza: Komisja Ligi Ekstraklasy, Komisja Dyscyplinarna PZPN (I–III liga),
   wydział dyscypliny wojewódzkiego ZPN (IV liga i niżej); kwoty grzywien to skala gry, nie taryfikator.
5. Wojewoda (decyzja na wniosek policji): zamknięcie sektora gości / mecz bez publiczności — w grze tylko przy imprezach
   masowych i najcięższych zajściach; kontrola obsady służb — mecz bez publiczności (uproszczenie).
6. UEFA: Komisja Kontroli, Etyki i Dyscypliny UEFA, regulamin dyscyplinarny UEFA (porządek i bezpieczeństwo na stadionie):
   kwoty w euro to skala gry; przeliczenie po kursie 4,25 zł; recydywa w sezonie (+25% za każdą wcześniejszą karę),
   częściowe zamknięcie trybuny i zakaz wyjazdu po trzeciej karze albo za zakazane zachowanie (treści nie zapisujemy).
7. Komisja Licencyjna PZPN — kara za zamknięty sektor gości bez decyzji służb (było w 1.9, teraz w rejestrze).

## Weryfikacja kos z 1.9

1682 kosy to był błąd danych: `scripts/kibice/scal.py` odrzucał niepotwierdzone (przez karty ekip 2026) zgody i układy,
ale nie kosy — hurtowy import z jednego źródła zostawił w grze ponad 500 dawnych kos. Po poprawce: 1167 kos, 210 zgód,
53 układy, 28 sojuszy; Ekstraklasa: 29% par z kosą (było 61%). Niepotwierdzone kosy zostają w danych jako relacje „byłe”.
