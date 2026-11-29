import type { ReactNode } from "react";

/** The padded column every page renders inside `<main>`; sections are spaced 80 px apart (design-system → Section gap). */
export function PageContent({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">{children}</div>;
}
