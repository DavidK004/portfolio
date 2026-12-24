// Umami's tracker script (served from /stats/script.js) defines `window.umami` when analytics is on.
export {};

declare global {
  interface Window {
    umami?: { track(event: string, data?: Record<string, string>): void };
  }
}
