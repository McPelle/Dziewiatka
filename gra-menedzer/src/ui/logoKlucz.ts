// Dobór oryginalnego logo rozgrywek po nazwie ligi/pucharu (bez zależności od React Native — testowalne).
import { wojLigi } from "../engine/regiony";

export type KluczLogo = "futsalEkstra" | "ekstraklasa" | "l1" | "l2" | "l3" | "superpuchar" | "pucharpolski" | "lm" | "le" | "lk" | "zpnPom" | "zpnKp" | "zpnZach" | "zpnMal" | "l4Kp" | "l4Zach" | "zpnWm" | "zpnPod" | "l4Wm" | "ppWm" | "l4Mal" | "zpnLub" | "zpnDol" | "zpnSla" | "l4Sla" | "aZyw" | "bZyw" | "l4Dol" | "okrDol" | "aDol" | "bDol" | "zpnOpo" | "l4Opo" | "okrOpo" | "aOpo" | "bOpo" | "zpnMaz" | "zpnPkr" | "zpnLbl" | "zpnSwk" | "zpnWlkp" | "zpnLdz";
export function kluczLogoLigi(nazwa: string, poziom?: number): KluczLogo | null {
  if (/^futsal:fEkstra\b/.test(nazwa) || /^Futsal Ekstraklasa$/i.test(nazwa)) return "futsalEkstra"; // 2.2.0: własne logo ligi halowej — przed „Ekstraklasa” (11 × 11) i przed poziomem
  if (/^(futsal|plaza):/.test(nazwa)) return null; // pozostałe ligi hali i plaży: bez własnego logo — znak ZPN / PZPN
  if (/Liga Mistrz|Champions/i.test(nazwa) || /\b(LM|UCL)\b/.test(nazwa)) return "lm"; // skróty wielkimi literami („Leśnicy” ≠ LE)
  if (/Liga Europy|Europa League/i.test(nazwa) || /\b(LE|UEL)\b/.test(nazwa)) return "le";
  if (/Liga Konferencji|Conference/i.test(nazwa) || /\b(LK|UECL)\b/.test(nazwa)) return "lk";
  if (/Superpuchar/i.test(nazwa)) return "superpuchar";
  if (/Puchar/i.test(nazwa) && /warmi[ńn]sko|WMZPN/i.test(nazwa)) return "ppWm"; // WMZPN ma własne logo pucharu wojewódzkiego (WPP)
  if (/Puchar Polski/i.test(nazwa)) return "pucharpolski";
  if (/Ekstraklasa/i.test(nazwa) || poziom === 1) return "ekstraklasa";
  if (/(^|\s)1\.?\s*Liga|^I liga/i.test(nazwa) || poziom === 2) return "l1";
  if (/(^|\s)2\.?\s*Liga|^II liga/i.test(nazwa) || poziom === 3) return "l2";
  if (/(^|\s)3\.?\s*Liga|^III liga/i.test(nazwa) || poziom === 4) return "l3";
  if (/Superpuchar/i.test(nazwa)) return "superpuchar";
  if (/Puchar Polski/i.test(nazwa) && !/ZPN|wojewódz|regional/i.test(nazwa)) return "pucharpolski";
  // IV liga → klasa B (i puchary wojewódzkie): rozgrywki wojewódzkich ZPN — oryginalne logo ligi albo herb związku
  // województwa z generatora (scripts/wojewodztwa) — przed regułami starszych województw („Wielkopolska” zawiera „opolsk”)
  const wGen = wojLigi(nazwa)?.[0] ?? (/wielkopolsk|WZPN|MetaLaser|REDBOX|PROTON [AB] Klasa/i.test(nazwa) ? "wielkopolskie" : /Decathlon (IV|V) Liga/i.test(nazwa) ? "mazowieckie" : /Macron 4\. Liga/i.test(nazwa) ? "lubelskie" : /mazowieck/i.test(nazwa) ? "mazowieckie" : /[łl][óo]dzk|ŁZPN/i.test(nazwa) ? "łódzkie" : /lubelsk/i.test(nazwa) ? "lubelskie" : /podkarpack/i.test(nazwa) ? "podkarpackie" : /[śs]wi[ęe]tokrzysk|ŚZPN/i.test(nazwa) ? "świętokrzyskie" : undefined);
  // ligi 6 województw generowanych: herb/logo związku (scripts/herby-logotypy/logotypy.py) — ligi ze sponsorami tytularnymi
  // (Decathlon/KEEZA, MetaLaser/REDBOX/PROTON, Macron, KEEZA ŚZPN) nie mają publicznych logotypów w jakości gry → znak ZPN
  const ZPN_GEN: Partial<Record<string, KluczLogo>> = { "mazowieckie": "zpnMaz", "podkarpackie": "zpnPkr", "lubelskie": "zpnLbl", "świętokrzyskie": "zpnSwk", "wielkopolskie": "zpnWlkp", "łódzkie": "zpnLdz" };
  if (wGen && ZPN_GEN[wGen]) return ZPN_GEN[wGen]!;
  const w = wojLigi(nazwa)?.[0] ?? (/warmi[ńn]sko|WMZPN/i.test(nazwa) ? "warmińsko-mazurskie" : /podlask/i.test(nazwa) ? "podlaskie" : /lubusk|LZPN/i.test(nazwa) ? "lubuskie" : /dolno[śs]l[ąa]sk|DZPN/i.test(nazwa) ? "dolnośląskie" : /(^|[^o])[śs]l[ąa]sk|Śl\. ?ZPN/i.test(nazwa) ? "śląskie" : /(^|[^łl])opolsk|OZPN/i.test(nazwa) ? "opolskie" : /zachodniopomorsk|ZZPN/i.test(nazwa) ? "zachodniopomorskie" : /kujawsko|K-PZPN/i.test(nazwa) ? "kujawsko-pomorskie" : /pomorsk|Pomorski ZPN/i.test(nazwa) ? "pomorskie" : /małopol|MZPN|Krak/i.test(nazwa) ? "małopolskie" : undefined);
  const iv = /\bIV liga/i.test(nazwa);
  if (w === "kujawsko-pomorskie") return iv ? "l4Kp" : "zpnKp";
  if (w === "zachodniopomorskie") return iv ? "l4Zach" : "zpnZach";
  if (w === "warmińsko-mazurskie") return /Puchar/i.test(nazwa) ? "ppWm" : iv ? "l4Wm" : "zpnWm";
  if (w === "podlaskie") return "zpnPod"; // IV liga podlaska i puchar Podlaskiego ZPN nie mają własnego logo — herb związku
  if (w === "lubuskie") return "zpnLub"; // KEEZA IV liga/okręgowa/A/B nie mają własnego logo (tylko sponsor) — herb LZPN
  if (w === "dolnośląskie") return /Puchar/i.test(nazwa) ? "zpnDol" : iv ? "l4Dol" : /okręgow/i.test(nazwa) ? "okrDol" : /klasa A|A-Klasa/i.test(nazwa) ? "aDol" : /klasa B|B-Klasa/i.test(nazwa) ? "bDol" : "zpnDol"; // ligi DZPN — tylko sponsorzy (bez własnych logo w dużej rozdzielczości) → herb DZPN
  if (w === "śląskie") return /Puchar/i.test(nazwa) ? "zpnSla" : iv ? "l4Sla" : /Żywiec/.test(nazwa) && /klasa A/i.test(nazwa) ? "aZyw" : /Żywiec/.test(nazwa) && /klasa B/i.test(nazwa) ? "bZyw" : "zpnSla"; // I/II/III Liga Śląska — brak przezroczystych logo → herb Śl. ZPN
  if (w === "opolskie") return /Puchar/i.test(nazwa) ? "zpnOpo" : iv ? "l4Opo" : /okręgow/i.test(nazwa) ? "okrOpo" : /klasa A/i.test(nazwa) ? "aOpo" : /klasa B/i.test(nazwa) ? "bOpo" : "zpnOpo";
  if (w === "pomorskie") return "zpnPom";
  if (w === "małopolskie") return iv ? "l4Mal" : "zpnMal"; // TEXOM Małopolska 4. Liga — własne logo
  return null;
}

/** Znak wojewódzkiego ZPN (oryginalne logo związku z assets/ligi) dla województwa — organizator PP na szczeblu ZPN i lig bez
 *  własnego logo. Warmińsko-Mazurski: logo jego pucharu wojewódzkiego (WPP). */
const ZNAK_ZPN: Record<string, KluczLogo> = {
  "dolnośląskie": "zpnDol", "kujawsko-pomorskie": "zpnKp", "lubelskie": "zpnLbl", "lubuskie": "zpnLub", "łódzkie": "zpnLdz", "małopolskie": "zpnMal",
  "mazowieckie": "zpnMaz", "opolskie": "zpnOpo", "podkarpackie": "zpnPkr", "podlaskie": "zpnPod", "pomorskie": "zpnPom", "śląskie": "zpnSla",
  "świętokrzyskie": "zpnSwk", "warmińsko-mazurskie": "ppWm", "wielkopolskie": "zpnWlkp", "zachodniopomorskie": "zpnZach",
};
export function kluczZnakuZpn(woj: string | undefined, nazwaLigi?: string): KluczLogo | null {
  const w = woj ?? (nazwaLigi ? wojLigi(nazwaLigi)?.[0] : undefined);
  return (w && ZNAK_ZPN[w]) || null;
}
