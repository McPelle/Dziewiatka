// STUDIO GRAFICZNE — wspólne profile urządzeń (Playwright) dla audytu, macierzy responsywności i generatorów.
// Telefony (iOS Safari / Android Chrome, dotyk), tablety (iPad pion/poziom) i komputery (laptop, MacBook, Full HD, mysz).
// `cpu` — spowolnienie procesora przez CDP (Emulation.setCPUThrottlingRate) dla profilu słabszego urządzenia.
const UA_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const UA_IPAD = "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const UA_AND = (model) => `Mozilla/5.0 (Linux; Android 14; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`;
const UA_PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const UA_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PROFILE = {
  // ——— telefony ———
  "iphone-se": { opis: "iPhone SE 375×667", rodzaj: "telefon", viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA_IOS },
  iphone: { opis: "iPhone 15 390×844", rodzaj: "telefon", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA_IOS },
  "iphone-max": { opis: "iPhone 15 Pro Max 430×932", rodzaj: "telefon", viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA_IOS },
  android: { opis: "Pixel 7 412×915", rodzaj: "telefon", viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: UA_AND("Pixel 7") },
  "galaxy-s": { opis: "Galaxy S24 360×780", rodzaj: "telefon", viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA_AND("SM-S921B") },
  "android-slaby": { opis: "Galaxy A14 360×800, CPU ×4", rodzaj: "telefon", viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA_AND("SM-A145F"), cpu: 4 },
  // ——— tablety ———
  ipad: { opis: "iPad Air 820×1180", rodzaj: "tablet", viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA_IPAD },
  "ipad-poziom": { opis: "iPad Air poziomo 1180×820", rodzaj: "tablet", viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA_IPAD },
  // ——— komputery (mysz, bez dotyku) ———
  laptop: { opis: "Laptop 1280×800", rodzaj: "desktop", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, userAgent: UA_PC },
  desktop: { opis: "MacBook 1440×900", rodzaj: "desktop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, isMobile: false, hasTouch: false, userAgent: UA_MAC },
  fullhd: { opis: "Full HD 1920×1080", rodzaj: "desktop", viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, userAgent: UA_PC },
};

/** Opcje kontekstu Playwright z profilu (bez pól własnych studia). */
export function kontekstProfilu(nazwa) {
  const p = PROFILE[nazwa]; if (!p) throw new Error(`nieznany profil: ${nazwa} (dostępne: ${Object.keys(PROFILE).join(", ")})`);
  const { opis, rodzaj, cpu, ...o } = p; return o;
}

/** Lista profili z argumentu „a,b,c” albo grupy: telefony | tablety | komputery | wszystkie. */
export function wybierzProfile(arg, domyslne = ["iphone", "android"]) {
  if (!arg) return domyslne;
  const grupy = { telefony: "telefon", tablety: "tablet", komputery: "desktop" };
  if (arg === "wszystkie") return Object.keys(PROFILE);
  return arg.split(",").map((x) => x.trim()).filter(Boolean).flatMap((x) => (grupy[x] ? Object.keys(PROFILE).filter((k) => PROFILE[k].rodzaj === grupy[x]) : [x]));
}
