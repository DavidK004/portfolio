import type { ReactNode } from "react";

/** The display size shared by the home hero `h1` and the 404 code: 40/46, 48/56 from 640, 64/74 from 1024. */
export const DISPLAY_SIZE_CLASS_NAME =
  "text-[2.5rem]/[2.875rem] font-bold sm:text-[3rem]/[3.5rem] lg:text-[4rem]/[4.625rem]";

/** The `h1` / `h2` size, without alignment. */
export const HEADING_SIZE_CLASS_NAME = "text-[1.75rem]/9 font-bold text-fg sm:text-[2rem]/10";

/** `h1` and `h2` share one style: 32/40, 28/36 below 640 (design-system → Typography). */
export const HEADING_CLASS_NAME = `text-center ${HEADING_SIZE_CLASS_NAME}`;

/** A centered section `h2`; `id` is what the section's `aria-labelledby` points at. */
export function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className={HEADING_CLASS_NAME}>
      {children}
    </h2>
  );
}
