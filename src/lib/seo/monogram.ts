// The "DK" monogram as stroked paths: a favicon gets no web font, so the letters are drawn.
// src/app/icon.svg is a static copy of these paths; monogram.test.ts fails if they drift apart.
export const MONOGRAM = {
  viewBox: "0 0 32 32",
  paths: [
    "M6.5 9.5V22.5H10C14 22.5 16 19.5 16 16S14 9.5 10 9.5Z",
    "M19.5 9.5V22.5M26.5 9.5L19.5 16.5M22.5 14L26.5 22.5",
  ],
  strokeWidth: 2.6,
  foreground: "#55f284",
  background: "#171725",
} as const;
