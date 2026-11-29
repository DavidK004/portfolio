import type { ComponentProps } from "react";
import type { MDXComponents } from "mdx/types";
import { ExternalLink } from "@/components/external-link";
import { isHttpsUrl } from "@/lib/urls";

const LINK_CLASS_NAME = "text-fg underline underline-offset-2 hover:text-primary";

/** `https:` links open in a new tab (SHELL-13); `/…`, `#…` and `mailto:` stay plain. */
export function MdxLink({ href, children, ...props }: ComponentProps<"a">) {
  if (href && isHttpsUrl(href)) {
    return (
      <ExternalLink href={href} className={LINK_CLASS_NAME}>
        {children}
      </ExternalLink>
    );
  }
  return (
    <a href={href} className={LINK_CLASS_NAME} {...props}>
      {children}
    </a>
  );
}

// The keys `p` and `a` are HTML tag names that MDX looks up; they cannot be renamed (D-30).
// Long words and URLs wrap through `break-words` on the `[data-prose]` wrapper, which every element inherits.
/* eslint-disable id-length */
export const MDX_ELEMENTS: MDXComponents = {
  h3: ({ children, ...props }) => (
    <h3 className="mt-4 text-xl/7 font-bold text-fg first:mt-0" {...props}>
      {children}
    </h3>
  ),
  p: (props) => <p className="text-[1rem]/6 text-muted" {...props} />,
  ul: (props) => <ul className="flex list-disc flex-col gap-2 pl-6 marker:text-muted" {...props} />,
  ol: (props) => <ol className="flex list-decimal flex-col gap-2 pl-6 marker:text-muted" {...props} />,
  li: (props) => <li {...props} />,
  a: MdxLink,
  code: (props) => <code className="rounded bg-field px-1.5 py-0.5 font-mono text-[0.875em] text-fg" {...props} />,
  pre: (props) => (
    <pre
      // A scrollable region must be reachable by keyboard so its overflow can be read.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-line bg-field p-4 text-[0.875rem]/6 [&_code]:bg-transparent [&_code]:p-0"
      {...props}
    />
  ),
  strong: (props) => <strong className="font-semibold text-fg" {...props} />,
};
/* eslint-enable id-length */
