import type { MDXComponents } from "mdx/types";
import { MDX_ELEMENTS } from "@/components/mdx/mdx-elements";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...MDX_ELEMENTS, ...components };
}
