// Firefox and Safari expose `browser` with promises; Chromium MV3 promises live on `chrome`.
export const api: typeof chrome = (globalThis as any).browser ?? chrome;
