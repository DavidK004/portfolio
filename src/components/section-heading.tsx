import type { ReactNode } from "react";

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
