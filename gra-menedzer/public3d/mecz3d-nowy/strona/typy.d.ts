// Brak @types/react-dom w projekcie — tylko to, czego używa strona meczu.
declare module "react-dom/client" { export function createRoot(el: Element): { render(n: unknown): void; unmount(): void } }
