// Wygląd ekranu startowego / aktualizacji i paska „Nowa wersja” (index.html) — studio graficzne, poprawka „ekran aktualizacji”.
// Ekran działa ZANIM wczyta się JS gry (jest w samym index.html), więc wszystko tu jest lekkie: czysty CSS + małe SVG w data URI,
// bez obrazów z sieci i bez zewnętrznych czcionek. Kolory, gradienty, cienie, zaokrąglenia i czcionka NIE są tu wpisane na sztywno:
// pochodzą z JEDNEGO źródła motywu gry — src/ui/motywGry.json (to samo czyta src/ui/styl.ts: K, G, CZCIONKA) — i trafiają do
// zmiennych CSS --dzm-* (k- kolory, k-…-rgb składowe do przezroczystości, g- gradienty, c- cienie, r- zaokrąglenia, font).
// Zmiana motywu gry (np. paczka „3D wszędzie”) = zmiana także tego ekranu i paska, bez dotykania tego pliku.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TU = dirname(fileURLToPath(import.meta.url));
export const SCIEZKA_MOTYWU = join(TU, "../../src/ui/motywGry.json");
export const motywGry = () => JSON.parse(readFileSync(SCIEZKA_MOTYWU, "utf8"));

const rgb = (c) => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c); if (!m) return null; const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(","); };
/** :root { --dzm-… } z motywu gry */
export function zmienneMotywu(m = motywGry()) {
  const z = [];
  for (const [k, v] of Object.entries(m.kolory)) { z.push(`--dzm-k-${k}:${v}`); const r = rgb(v); if (r) z.push(`--dzm-k-${k}-rgb:${r}`); }
  for (const [k, v] of Object.entries(m.gradienty)) z.push(`--dzm-g-${k}:${v}`);
  for (const [k, v] of Object.entries(m.cienie)) z.push(`--dzm-c-${k}:${v}`);
  for (const [k, v] of Object.entries(m.zaokraglenia)) z.push(`--dzm-r-${k}:${v}px`);
  z.push(`--dzm-font:${m.czcionka}`, `--dzm-brzeg:${m.przyciskBrzeg}`);
  return `:root{${z.join(";")}}`;
}

const svg = (s) => `url("data:image/svg+xml,${s.replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'")}")`;
// piłka (oryginalny rysunek: pięciokąt w środku, łaty przy brzegu, połysk)
const PILKA = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-50 -50 100 100'><defs><radialGradient id='g' cx='.36' cy='.3' r='.85'><stop offset='0' stop-color='#fff'/><stop offset='.65' stop-color='#e8edf3'/><stop offset='1' stop-color='#8d98a8'/></radialGradient><clipPath id='c'><circle r='47'/></clipPath></defs><circle r='47' fill='url(#g)'/><g clip-path='url(#c)' fill='#1a2230'><path d='M0-17 16.2-5.3 10 13.8H-10L-16.2-5.3ZM0-32-14.3-42.4-8.8-59.1H8.8L14.3-42.4ZM30.4-9.9 35.9-26.7H53.5L59-9.9 44.7.5ZM18.8 25.9H36.4L41.9 42.7 27.6 53 13.4 42.7ZM-18.8 25.9-13.4 42.7-27.6 53-41.9 42.7-36.4 25.9ZM-30.4-9.9-44.7.5-59-9.9-53.5-26.7H-35.9Z'/><path d='M0-17V-32M16.2-5.3 30.4-9.9M10 13.8 18.8 25.9M-10 13.8-18.8 25.9M-16.2-5.3-30.4-9.9M14.3-42.4 35.9-26.7M36.4 25.9 44.7.5M13.4 42.7H-13.4M-36.4 25.9-44.7.5M-35.9-26.7-14.3-42.4' stroke='#1a2230' stroke-width='2.6' fill='none'/></g><circle r='47' fill='none' stroke='rgba(0,0,0,.35)' stroke-width='2'/></svg>`);
// linie boiska (68 × 105) do murawy w perspektywie
const LINIE = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 68 105' preserveAspectRatio='none'><g fill='none' stroke='#fff' stroke-opacity='.5' stroke-width='.45'><rect x='1.5' y='1.5' width='65' height='102'/><path d='M1.5 52.5H66.5M13.85 1.5V18H54.15V1.5M24.84 1.5V7H43.16V1.5M13.85 103.5V87H54.15V103.5M24.84 103.5V98H43.16V103.5M26.7 18A9.15 9.15 0 0 0 41.3 18M26.7 87A9.15 9.15 0 0 1 41.3 87'/><circle cx='34' cy='52.5' r='9.15'/></g><g fill='#fff' fill-opacity='.6'><circle cx='34' cy='52.5' r='.6'/><circle cx='34' cy='12' r='.45'/><circle cx='34' cy='93' r='.45'/></g></svg>`);
// jupiter: panel 4 × 3 lamp z poświatą
const JUPITER = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 40'><defs><radialGradient id='l'><stop offset='0' stop-color='#fff'/><stop offset='.45' stop-color='#fff6d6'/><stop offset='1' stop-color='#fff6d6' stop-opacity='0'/></radialGradient></defs><rect x='10' y='8' width='44' height='24' rx='3' fill='#1a2433' stroke='#3a4a60'/><g fill='url(#l)'><circle cx='17' cy='14' r='5'/><circle cx='27.5' cy='14' r='5'/><circle cx='38' cy='14' r='5'/><circle cx='48.5' cy='14' r='5'/><circle cx='17' cy='26' r='5'/><circle cx='27.5' cy='26' r='5'/><circle cx='38' cy='26' r='5'/><circle cx='48.5' cy='26' r='5'/></g></svg>`);
// słabe łącze: 4 kreski, 1 zapalona
const SYGNAL = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 16'><g fill='#ffce47'><rect x='1' y='11' width='3' height='4' rx='1'/></g><g fill='#ffce47' fill-opacity='.28'><rect x='6' y='8' width='3' height='7' rx='1'/><rect x='11' y='5' width='3' height='10' rx='1'/><rect x='16' y='1' width='3' height='14' rx='1'/></g></svg>`);

const A = (n, a) => `rgba(var(--dzm-k-${n}-rgb),${a})`; // kolor motywu z przezroczystością

/** CSS ekranu startowego (#start), nakładki aktualizacji (#akt-ekran) i paska nowej wersji (#nowa-wersja). */
export function cssEkranu() {
  return `
  :root { --dz-pilka: ${PILKA}; --dz-jupiter: ${JUPITER}; }
  .dz-sr { position: absolute !important; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; }
  /* ——— ekran startowy / aktualizacji: noc meczowa — jupitery, murawa w pasy koszenia z liniami boiska w perspektywie ——— */
  .dz-ekran { position: fixed; inset: 0; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 22px; box-sizing: border-box; overflow: hidden auto;
    padding: max(20px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
    color: var(--dzm-k-tekst); font-family: var(--dzm-font); background-color: var(--dzm-k-tlo); isolation: isolate; -webkit-font-smoothing: antialiased; font-variant-numeric: tabular-nums;
    background-image: radial-gradient(70% 38% at 50% 34%, ${A("akcent", 0.1)} 0%, transparent 65%), var(--dzm-g-tlo); transition: opacity .32s ease-out; }
  .dz-ekran > :first-child { margin-top: auto; } .dz-ekran > :last-child { margin-bottom: auto; }
  .dz-ekran.znika { opacity: 0; pointer-events: none; }
  #akt-ekran { z-index: 100000; }
  .dz-ekran::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
    background: var(--dz-jupiter) 2% 1.5% / 76px auto no-repeat, var(--dz-jupiter) 98% 1.5% / 76px auto no-repeat,
      conic-gradient(from 128deg at 9% 4%, transparent 0deg, rgba(255,248,220,.10) 10deg, rgba(255,248,220,.03) 26deg, transparent 34deg),
      conic-gradient(from 198deg at 91% 4%, transparent 0deg, rgba(255,248,220,.03) 8deg, rgba(255,248,220,.10) 24deg, transparent 34deg),
      radial-gradient(40% 26% at 6% 3%, rgba(255,248,220,.20) 0%, transparent 70%), radial-gradient(40% 26% at 94% 3%, rgba(255,248,220,.20) 0%, transparent 70%),
      linear-gradient(180deg, transparent 70%, ${A("tlo", 0.35)} 100%);
    animation: dz-swiatla 6s ease-in-out infinite alternate; }
  .dz-ekran::after { content: ""; position: fixed; left: -40%; right: -40%; bottom: -2%; height: 74%; z-index: -2; pointer-events: none;
    transform-origin: 50% 100%; transform: perspective(70vh) rotateX(56deg);
    background: ${LINIE} 50% 0 / 100% 100% no-repeat,
      linear-gradient(180deg, ${A("tlo", 0.6)} 0%, transparent 35%), radial-gradient(60% 45% at 50% 60%, rgba(255,255,255,.07), transparent 70%),
      repeating-linear-gradient(90deg, var(--dzm-k-murawa) 0 6.25%, var(--dzm-k-murawaCien) 6.25% 12.5%);
    -webkit-mask-image: linear-gradient(to top, #000 45%, transparent 100%); mask-image: linear-gradient(to top, #000 55%, transparent 100%); }
  .dz-marka { display: flex; flex-direction: column; align-items: center; text-align: center; }
  .dz-logo { position: relative; width: 112px; height: 112px; }
  .dz-logo::before { content: ""; position: absolute; inset: -46px; border-radius: 50%; background: radial-gradient(circle, ${A("akcent", 0.34)} 0%, transparent 64%); animation: dz-oddech 2.6s ease-in-out infinite; }
  .dz-logo img { position: relative; display: block; width: 100%; height: 100%; border-radius: 26px; box-shadow: 0 14px 30px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08); }
  .dz-tytul { margin-top: 16px; font-size: 34px; font-weight: 900; letter-spacing: 1.5px; line-height: 1; background: var(--dzm-g-zloto); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 3px 8px rgba(0,0,0,.8)); }
  .dz-pod { display: flex; align-items: center; gap: 10px; margin-top: 9px; color: var(--dzm-k-akcent); font-size: 12px; font-weight: 900; letter-spacing: 4px; text-shadow: 0 2px 10px rgba(0,0,0,.85); }
  .dz-pod::before, .dz-pod::after { content: ""; width: 26px; height: 1.5px; background: ${A("akcent", 0.7)}; }
  .dz-panel { display: flex; flex-direction: column; align-items: center; width: min(100%, 400px); text-align: center; }
  #start.gotowy .dz-marka { animation: dz-wejscie .6s cubic-bezier(.2,.8,.2,1) both; }
  .dz-status { display: inline-flex; align-items: center; gap: 8px; color: var(--dzm-k-szary); font-size: 13px; font-weight: 600; letter-spacing: .3px; }
  .dz-status::before { content: ""; width: 16px; height: 16px; flex: none; background: var(--dz-pilka) center / contain no-repeat; animation: dz-toczenie 1.1s linear infinite; }
  /* tor paska = mini-murawa z linią środkową; wypełnienie = złoto gry z przesuwającym się połyskiem i piłką na czele */
  .dz-tor { position: relative; width: 100%; height: 18px; border-radius: 999px; box-sizing: border-box; border: 1px solid rgba(255,255,255,.08); box-shadow: var(--dzm-c-pasek);
    background: linear-gradient(90deg, transparent calc(50% - 1px), rgba(255,255,255,.28) calc(50% - 1px) calc(50% + 1px), transparent calc(50% + 1px)),
      repeating-linear-gradient(90deg, ${A("murawa", 0.9)} 0 14px, ${A("murawaCien", 0.9)} 14px 28px); }
  #postep.dz-tor { width: min(100%, 300px); height: 14px; margin-top: 14px; }
  .dz-wypelnienie { position: relative; height: 100%; width: 0; min-width: 0; border-radius: inherit; background: var(--dzm-g-zloto); box-shadow: 0 0 14px ${A("akcent", 0.55)}, inset 0 1px 0 rgba(255,255,255,.6); transition: width .45s cubic-bezier(.2,.8,.2,1); }
  .dz-wypelnienie::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: repeating-linear-gradient(-45deg, rgba(255,255,255,.32) 0 7px, transparent 7px 14px); background-size: 19.8px 19.8px; animation: dz-pasy .8s linear infinite; }
  .dz-wypelnienie::after { content: ""; position: absolute; top: 50%; right: -13px; width: 26px; height: 26px; margin-top: -13px; background: var(--dz-pilka) center / contain no-repeat; filter: drop-shadow(0 2px 3px rgba(0,0,0,.6)); animation: dz-toczenie 1s linear infinite; }
  #postep .dz-wypelnienie::after { width: 20px; height: 20px; margin-top: -10px; right: -10px; }
  .dz-karta { position: relative; width: 100%; box-sizing: border-box; padding: 18px 18px 16px; text-align: left; border-radius: var(--dzm-r-karta); overflow: hidden;
    background: var(--dzm-g-karta), ${A("karta", 0.9)}; border: 1px solid rgba(255,255,255,.10); box-shadow: var(--dzm-c-karta); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
    animation: dz-wejscie .5s .08s cubic-bezier(.2,.8,.2,1) both; }
  .dz-karta::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, transparent, var(--dzm-k-akcent), transparent); }
  .dz-glowa { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
  .dz-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; border-radius: 999px; background: ${A("akcent2", 0.12)}; border: 1px solid ${A("akcent2", 0.35)}; color: var(--dzm-k-akcent2); font-size: 10px; font-weight: 900; letter-spacing: 1.4px; }
  .dz-chip::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; box-shadow: 0 0 8px currentColor; animation: dz-puls 1.4s ease-in-out infinite; }
  .dz-z { margin-top: 8px; color: var(--dzm-k-szary); font-size: 12px; font-weight: 600; }
  .dz-wersja { font-size: 40px; font-weight: 900; line-height: .9; letter-spacing: -.5px; background: var(--dzm-g-zloto); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 2px 6px rgba(0,0,0,.6)); white-space: nowrap; }
  .dz-wersja::before { content: "v"; font-size: 22px; margin-right: 2px; }
  .dz-linia { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .dz-linia + .dz-tor, .dz-tor + .dz-linia { margin-top: 12px; }
  .dz-stan { color: var(--dzm-k-tekst); font-size: 14px; font-weight: 700; }
  .dz-proc { color: var(--dzm-k-akcent); font-size: 26px; font-weight: 900; line-height: 1; text-shadow: 0 0 16px ${A("akcent", 0.35)}; }
  .dz-male { margin-top: 4px; color: var(--dzm-k-szary); font-size: 12px; font-weight: 600; }
  .dz-male:empty, .dz-linia > :empty { display: none; }
  .dz-karta.dz-gotowa .dz-wypelnienie { animation: dz-blysk 1.2s ease-in-out infinite; }
  .dz-co { margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,.08); }
  .dz-co-tytul { color: var(--dzm-k-akcent); font-size: 10.5px; font-weight: 900; letter-spacing: 1.4px; text-transform: uppercase; }
  .dz-co ul { list-style: none; margin: 7px 0 0; padding: 0; }
  .dz-co li { position: relative; padding-left: 20px; margin-top: 5px; color: #d3deea; font-size: 12.5px; line-height: 17px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .dz-co li::before { content: ""; position: absolute; left: 2px; top: 3px; width: 11px; height: 11px; border-radius: 50%; background: ${A("akcent2", 0.18)}; box-shadow: inset 0 0 0 1.5px var(--dzm-k-akcent2); }
  .dz-co li::after { content: ""; position: absolute; left: 5.5px; top: 6px; width: 3px; height: 5px; border: solid var(--dzm-k-akcent2); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
  .dz-wolno { margin-top: 12px; padding: 10px 12px 10px 38px; border-radius: var(--dzm-r-maly); text-align: left; background: ${SYGNAL} 12px 50% / 18px auto no-repeat, ${A("akcent", 0.08)}; border: 1px solid ${A("akcent", 0.25)}; color: #f3e6bf; font-size: 12px; font-weight: 600; line-height: 16px; }
  #wolno.dz-wolno { width: min(100%, 360px); box-sizing: border-box; }
  .dz-przycisk { display: none; width: 100%; min-height: 46px; margin-top: 14px; padding: 12px 16px; border-radius: var(--dzm-r-przycisk); font: 800 14px var(--dzm-font); letter-spacing: .2px; cursor: pointer;
    background: var(--dzm-g-zloto); color: var(--dzm-k-naZlocie); border: 1px solid var(--dzm-brzeg); box-shadow: var(--dzm-c-przycisk); }
  .dz-przycisk.dz-drugi { background: var(--dzm-g-szklo), var(--dzm-k-karta2); color: var(--dzm-k-tekst); border: 1px solid var(--dzm-k-liniaMocna); box-shadow: var(--dzm-c-maly); }
  .dz-przycisk:active { transform: translateY(2px); }
  #napraw.dz-przycisk { width: auto; }
  .dz-blad { margin: 14px 8px 0; color: var(--dzm-k-czerwony); font-size: 12px; font-weight: 600; word-break: break-word; }
  .dz-opis { margin: 8px 10px 0; color: var(--dzm-k-szary); font-size: 11px; font-weight: 500; }
  @media (orientation: portrait) and (max-height: 700px) { .dz-ekran { gap: 16px; } .dz-logo { width: 88px; height: 88px; } .dz-logo img { border-radius: 21px; } .dz-tytul { font-size: 29px; margin-top: 12px; } .dz-karta { padding: 15px 15px 14px; } .dz-glowa { margin-bottom: 12px; } }
  @media (max-height: 760px) { .dz-karta.dz-wolne .dz-co li { -webkit-line-clamp: 1; } }
  @media (orientation: portrait) and (max-height: 600px) { .dz-co li { -webkit-line-clamp: 1; } .dz-wersja { font-size: 34px; } }
  @media (orientation: landscape) and (max-height: 560px) {
    .dz-ekran { flex-direction: row; justify-content: center; gap: 36px; } .dz-ekran > :first-child { margin: auto 0 auto auto; } .dz-ekran > :last-child { margin: auto auto auto 0; }
    .dz-ekran::after { height: 62%; left: -20%; right: -20%; }
    .dz-logo { width: 84px; height: 84px; } .dz-logo img { border-radius: 20px; } .dz-tytul { font-size: 27px; margin-top: 12px; }
    .dz-panel { width: min(420px, 54vw); } .dz-karta { padding: 14px 16px 13px; } .dz-glowa { margin-bottom: 10px; } .dz-co { margin-top: 10px; padding-top: 9px; } .dz-co li { -webkit-line-clamp: 1; margin-top: 3px; }
    .dz-wersja { font-size: 34px; } .dz-przycisk { min-height: 42px; margin-top: 10px; } .dz-wolno { margin-top: 9px; padding-top: 7px; padding-bottom: 7px; } }
  @media (min-width: 700px) and (min-height: 700px) { .dz-ekran { gap: 30px; } .dz-logo { width: 140px; height: 140px; } .dz-logo img { border-radius: 32px; } .dz-tytul { font-size: 46px; } .dz-pod { font-size: 14px; } .dz-panel { width: 460px; } .dz-karta { padding: 22px 24px 20px; } .dz-tor { height: 20px; } .dz-wersja { font-size: 48px; } .dz-co li { font-size: 13.5px; line-height: 19px; } }
  /* ——— pasek nowej wersji w trakcie gry: karta gry (szkło + złoty akcent), piłka, gruby złoty pasek, przyciski jak w menu ——— */
  #nowa-wersja { position: fixed; left: 10px; right: 10px; top: calc(8px + env(safe-area-inset-top)); z-index: 99999; display: none; box-sizing: border-box; max-width: 560px; margin: 0 auto; overflow: hidden;
    padding: 12px 14px 12px; border-radius: var(--dzm-r-karta); color: var(--dzm-k-tekst); font: 600 13px var(--dzm-font); font-variant-numeric: tabular-nums;
    background: var(--dzm-g-karta), var(--dzm-g-ciemny); border: 1px solid ${A("akcent", 0.38)}; box-shadow: var(--dzm-c-karta), 0 0 0 1px rgba(0,0,0,.4), 0 10px 34px rgba(0,0,0,.55);
    transform: translateY(-140%); opacity: 0; transition: transform .38s cubic-bezier(.2,.8,.2,1), opacity .3s ease-out; }
  #nowa-wersja::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px; background: linear-gradient(90deg, transparent, var(--dzm-k-akcent), transparent); }
  #nowa-wersja.widoczny { transform: none; opacity: 1; }
  #nowa-wersja.blokada { pointer-events: none; }
  #nowa-wersja.blokada button { opacity: .55; }
  #nowa-wersja .nw-glowa { display: flex; align-items: center; gap: 11px; }
  /* P10 („stary herb” u samej góry): w pasku nowej wersji obecny znak gry (ikona aplikacji: „9” na tle trzech światów, --dz-logo-gry z index.html),
     a nie dawny emblemat z piłką w złotym kółku; piłka toczy się tylko w trakcie pobierania */
  #nowa-wersja .nw-ikona { position: relative; flex: none; width: 34px; height: 34px; border-radius: 9px; background: var(--dz-logo-gry, var(--dz-pilka)) center / cover no-repeat; box-shadow: 0 2px 6px rgba(0,0,0,.45); }
  #nowa-wersja.pobieranie .nw-ikona { border-radius: 50%; box-shadow: none; background: var(--dz-pilka) center / 26px no-repeat, radial-gradient(circle, ${A("akcent", 0.22)} 0%, transparent 70%); }
  #nowa-wersja:not(.pobieranie) .nw-ikona::after { content: "✓"; position: absolute; right: -2px; bottom: -2px; width: 16px; height: 16px; border-radius: 50%; background: var(--dzm-k-akcent2); color: #04150c; font: 900 11px/16px var(--dzm-font); text-align: center; box-shadow: 0 0 0 2px #111d2e; }
  #nowa-wersja.pobieranie .nw-ikona { animation: dz-toczenie 1.2s linear infinite; }
  #nowa-wersja .nw-teksty { flex: 1; min-width: 0; }
  #nw-tytul { font-size: 14px; font-weight: 800; line-height: 18px; color: var(--dzm-k-tekst); }
  #nw-opis { margin-top: 2px; font-size: 12px; font-weight: 600; line-height: 16px; color: var(--dzm-k-szary); }
  #nw-opis:empty, #nw-proc:empty { display: none; }
  #nw-proc { flex: none; color: var(--dzm-k-akcent); font-size: 20px; font-weight: 900; text-shadow: 0 0 12px ${A("akcent", 0.35)}; }
  #nw-postep { display: none; position: relative; margin: 10px 0 2px; height: 10px; border-radius: 999px; box-shadow: var(--dzm-c-pasek); border: 1px solid rgba(255,255,255,.07);
    background: repeating-linear-gradient(90deg, ${A("murawa", 0.9)} 0 12px, ${A("murawaCien", 0.9)} 12px 24px); }
  #nw-postep-pasek { position: relative; height: 100%; width: 0; border-radius: inherit; background: var(--dzm-g-zloto); box-shadow: 0 0 10px ${A("akcent", 0.5)}; transition: width .45s cubic-bezier(.2,.8,.2,1); }
  #nw-postep-pasek::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: repeating-linear-gradient(-45deg, rgba(255,255,255,.3) 0 6px, transparent 6px 12px); background-size: 17px 17px; animation: dz-pasy .8s linear infinite; }
  #nowa-wersja.pobieranie { pointer-events: none; padding: 10px 14px 10px; }
  #nowa-wersja.pobieranie #nw-postep { display: block; }
  #nowa-wersja.pobieranie .nw-przyciski { display: none; }
  #nowa-wersja .nw-przyciski { display: flex; gap: 8px; margin-top: 11px; justify-content: flex-end; }
  #nowa-wersja button { min-height: 42px; padding: 9px 16px; border-radius: var(--dzm-r-maly); font: 800 13.5px var(--dzm-font); cursor: pointer;
    background: var(--dzm-g-zloto); color: var(--dzm-k-naZlocie); border: 1px solid var(--dzm-brzeg); box-shadow: 0 3px 0 #9c6a07, inset 0 1px 0 rgba(255,255,255,.7); }
  #nowa-wersja button#nw-pozniej { background: var(--dzm-g-szklo), var(--dzm-k-karta2); color: var(--dzm-k-tekst); border: 1px solid var(--dzm-k-liniaMocna); box-shadow: var(--dzm-c-maly); }
  @keyframes dz-wejscie { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: none; } }
  @keyframes dz-oddech { 0%, 100% { opacity: .55; transform: scale(.94); } 50% { opacity: 1; transform: scale(1.05); } }
  @keyframes dz-toczenie { to { transform: rotate(360deg); } }
  @keyframes dz-pasy { to { background-position: 19.8px 0; } }
  @keyframes dz-puls { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
  @keyframes dz-blysk { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.22); } }
  @keyframes dz-swiatla { from { opacity: .82; } to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .dz-ekran *, .dz-ekran *::before, .dz-ekran *::after, .dz-ekran::before, #nowa-wersja, #nowa-wersja *, #nowa-wersja *::before { animation: none !important; transition: none !important; } }`;
}
