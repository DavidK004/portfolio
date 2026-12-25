import type { ReactNode } from "react";
import type { UmamiEventAttributes } from "@/lib/analytics/events";
import { uiStrings } from "@/lib/content/shared";

/** An `https` link that opens in a new tab and says so to screen readers. */
export function ExternalLink({
  href,
  children,
  className,
  analytics,
}: {
  href: `https://${string}`;
  children: ReactNode;
  className?: string;
  /** `data-umami-event*` attributes for a tracked click. */
  analytics?: UmamiEventAttributes;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...analytics}>
      {children}
      <span className="sr-only"> {uiStrings.shell.opensInNewTab}</span>
    </a>
  );
}
