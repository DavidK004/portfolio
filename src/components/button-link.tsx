import Link from "next/link";
import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import type { UmamiEventAttributes } from "@/lib/analytics/events";
import { ExternalLink } from "@/components/external-link";
import { Icon } from "@/components/icon";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[1rem]/6 font-semibold transition-[color,background-color,border-color] duration-150 lg:min-h-10";

const VARIANTS = {
  primary: "bg-primary text-base hover:bg-primary-hover active:translate-y-px",
  secondary: "bg-button border border-line text-fg hover:bg-field hover:border-line-strong",
} as const;

type ButtonVariant = keyof typeof VARIANTS;

export function buttonClassName(variant: ButtonVariant, className?: string): string {
  return [BASE, VARIANTS[variant], className].filter(Boolean).join(" ");
}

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
  variant: ButtonVariant;
  icon?: IconDefinition;
  children: ReactNode;
  className?: string;
  /** Pass `false` for routes that don't exist yet (D-41). */
  prefetch?: boolean;
}) {
  return (
    <Link href={href} prefetch={prefetch} className={buttonClassName(variant, className)}>
      {icon ? <Icon icon={icon} className="size-4 shrink-0" /> : null}
      {children}
    </Link>
  );
}

/** A button-styled `https` link that opens in a new tab (SHELL-13). */
export function ExternalButtonLink({
  href,
  variant,
  icon,
  children,
  className,
  analytics,
}: {
  href: `https://${string}`;
  variant: ButtonVariant;
  icon?: IconDefinition;
  children: ReactNode;
  className?: string;
  analytics?: UmamiEventAttributes;
}) {
  return (
    <ExternalLink href={href} className={buttonClassName(variant, className)} analytics={analytics}>
      {icon ? <Icon icon={icon} className="size-4 shrink-0" /> : null}
      {children}
    </ExternalLink>
  );
}
