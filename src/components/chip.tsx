import type { ReactNode } from "react";
import { SkillIcon } from "@/components/skill-icon";

/** Tag chip / category badge style (design-system → Tag chip). Text is always `fg` on `chip`. */
export const CHIP_CLASS_NAME =
  "inline-flex items-center gap-1.5 rounded-full bg-chip px-2.5 py-1 text-[0.8125rem]/4 font-semibold text-fg";

/** A tag chip with its skill icon (the generic one when the skill has none). The caller renders the `<ul>`. */
export function Chip({ children, icon }: { children: ReactNode; icon: string | undefined }) {
  return (
    <li className={CHIP_CLASS_NAME}>
      <SkillIcon icon={icon} className="size-3 shrink-0" />
      {children}
    </li>
  );
}
