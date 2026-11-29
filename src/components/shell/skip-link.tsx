import { uiStrings } from "@/lib/content";

/** First focusable element on every page. Hidden until focused. */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-(--color-base)"
    >
      {uiStrings.shell.skipLink}
    </a>
  );
}
