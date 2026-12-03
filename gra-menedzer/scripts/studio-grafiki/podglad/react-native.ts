// react-native dla szybkiego podglądu: react-native-web + zaślepki API tylko natywnych (react-native-svg importuje je w module „fabric”).
export * from "react-native-web/dist/index.js";
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => null };
export const codegenNativeComponent = () => "View";
