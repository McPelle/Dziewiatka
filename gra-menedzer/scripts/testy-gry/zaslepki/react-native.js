// Zaślepka react-native dla testów headless (Node): tylko to, czego używa src/ui/zapis.ts.
module.exports = { Platform: { OS: "node", select: (o) => o.default ?? o.native }, };
