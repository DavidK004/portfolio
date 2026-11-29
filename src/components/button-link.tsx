import Link from "next/link";
import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/icon";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-base font-semibold leading-6 transition-[color,background-color,border-color] duration-150 lg:min-h-10";

const VARIANTS = {
  primary: "bg-primary text-base hover:bg-primary-hover active:translate-y-px",
  secondary: "bg-button border border-line text-fg hover:bg-field hover:border-line-strong",
} as const;

/** A link styled as a button (design-system → Buttons). Navigation is an `<a>`; only actions are `<button>`. */
export function ButtonLink({
  href,
  variant,
  icon,
  children,
  className,
  prefetch,
}: {
  href: string;
  variant: keyof typeof VARIANTS;
  icon?: IconDefinition;
  children: ReactNode;
  className?: string;
  /** Pass `false` for routes that don't exist yet (D-41). */
  prefetch?: boolean;
}) {
  return (
    <Link href={href} prefetch={prefetch} className={[BASE, VARIANTS[variant], className].filter(Boolean).join(" ")}>
      {icon ? <Icon icon={icon} className="size-4 shrink-0" /> : null}
      {children}
    </Link>
  );
}
