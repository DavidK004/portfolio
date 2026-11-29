import type { ReactNode } from "react";
import { uiStrings } from "@/lib/content";

/** An `https` link that opens in a new tab and says so to screen readers. */
export function ExternalLink({
  href,
  children,
  className,
}: {
  href: `https://${string}`;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> {uiStrings.shell.opensInNewTab}</span>
    </a>
  );
}

export function isHttpsUrl(value: string): value is `https://${string}` {
  return value.startsWith("https://");
}
